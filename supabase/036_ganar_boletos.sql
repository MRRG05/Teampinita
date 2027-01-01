-- Rascas y tiradas que se ganan usando la app (Miguel, 24-dic: «Yo veo bien todos»). No dan ni quitan puntos de la liga.
--  A jugar cada juego del día: 1 rasca y 5 tiradas      B cada acierto del trivial: 1 rasca, al salir los resultados
--  C batir tu marca en el Salón: 1 rasca, 3 al día      D racha jugándolo todo: a los 3 días, 10 tiradas; a los 5, un rasca dorado; y vuelta a empezar
--  E podio del día: 3, 2 y 1 rascas                     F con menos de 20 piñitas: 1 rasca al día
-- Lo gratis de cada día (3 rascas y 25 tiradas) se gasta primero y no se guarda; lo ganado no caduca.
create table if not exists casino_extra (
  id bigserial primary key,
  player_id int not null references players on delete cascade,
  what text not null check (what in ('rasca', 'traga', 'dorado')),
  n int not null check (n > 0),
  why text not null check (why in ('juego', 'trivial', 'marca', 'racha', 'podio', 'rescate')),
  ref text not null, -- el día, el juego o la partida que lo dio: no se da dos veces por lo mismo
  created_at timestamptz not null default now(),
  unique (player_id, why, ref, what)
);
alter table casino_extra enable row level security;
revoke all on casino_extra from public, anon, authenticated;

-- Primer día que da boletos. Si se borra la clave, dejan de darse (los ya ganados siguen valiendo)
insert into app_config(key, value) values ('extras', '2026-12-24') on conflict (key) do nothing;

-- Días de la liga en los que ha jugado todos los juegos, y cuántos seguidos lleva en cada uno
create or replace function tp_racha(p_player int) returns table(day date, n int) language sql stable security definer set search_path = public as $$
  with ds as (select d.day, row_number() over (order by d.day) as i, (d.game_key is not null)::int + (d.game2_key is not null)::int as juegos from days d where d.counts and d.day <= tp_today()),
  ok as (select ds.day, ds.i, ds.i - row_number() over (order by ds.i) as g from ds
    where (select count(distinct a.slot) from attempts a where a.player_id = p_player and a.day = ds.day and a.kind = 'scored' and a.finished_at is not null) >= ds.juegos)
  select ok.day, (row_number() over (partition by ok.g order by ok.i))::int from ok
$$;

-- Apunta lo que se haya ganado y aún no esté apuntado
create or replace function tp_ganar(p_player int) returns void language plpgsql security definer set search_path = public as $$
declare desde date := (select value::date from app_config where key = 'extras'); hoy date := tp_today();
begin
  if desde is null or hoy < desde then return; end if;
  insert into casino_extra(player_id, what, n, why, ref)
    select p_player, x.what, x.n, 'juego', to_char(a.day, 'YYYY-MM-DD') || '-' || a.slot
      from (select distinct a.day, a.slot from attempts a join days d on d.day = a.day and d.counts where a.player_id = p_player and a.day >= desde and a.kind = 'scored' and a.finished_at is not null) a
      cross join (values ('rasca', 1), ('traga', 5)) x(what, n)
    union all -- los aciertos no se dan hasta que salen los resultados: antes chivarían las respuestas
    select p_player, 'rasca', count(*)::int, 'trivial', to_char(d.day, 'YYYY-MM-DD')
      from days d join answers an on an.day = d.day and an.player_id = p_player and an.correct where d.counts and d.day >= desde and now() >= d.reveal_at group by d.day
    union all
    select p_player, case when r.n % 5 = 0 then 'dorado' else 'traga' end, case when r.n % 5 = 0 then 1 else 10 end, 'racha', to_char(r.day, 'YYYY-MM-DD')
      from tp_racha(p_player) r where r.day >= desde and r.n % 5 in (0, 3)
  on conflict do nothing;
  -- El podio se reparte de una vez para todos, cuando ya no puede entrar ninguna partida
  insert into casino_extra(player_id, what, n, why, ref)
    select r.player_id, 'rasca', 4 - r.pos, 'podio', to_char(d.day, 'YYYY-MM-DD')
      from days d cross join lateral (select t.player_id, (rank() over (order by t.total desc))::int as pos from tp_day_results(d.day) t where t.played or t.played2) r
      where d.counts and d.day >= desde and now() >= greatest(d.reveal_at, tp_cierre(d.day, d.reveal_at) + interval '20 minutes') and r.pos <= 3
        and not exists (select 1 from casino_extra e where e.why = 'podio' and e.ref = to_char(d.day, 'YYYY-MM-DD'))
  on conflict do nothing;
  if not exists (select 1 from casino_extra where player_id = p_player and why = 'rescate' and ref = to_char(hoy, 'YYYY-MM-DD'))
    and (select saldo from tp_pinitas() where player_id = p_player) < 20 then
    insert into casino_extra(player_id, what, n, why, ref) values (p_player, 'rasca', 1, 'rescate', to_char(hoy, 'YYYY-MM-DD')) on conflict do nothing;
  end if;
end $$;

-- Lo ganado que queda por usar: lo gastado cada día por encima de lo gratis sale de aquí
create or replace function tp_extra(p_player int, p_what text) returns int language sql stable security definer set search_path = public as $$
  select greatest(0, coalesce((select sum(n) from casino_extra where player_id = p_player and what = p_what), 0)
    - case p_what when 'dorado' then (select count(*) from casino_mov where player_id = p_player and what = 'rasca' and detail ? 'dorado')
      when 'rasca' then coalesce((select sum(greatest(0, c - 3)) from (select count(*) as c from casino_mov where player_id = p_player and what = 'rasca' and not coalesce(detail ? 'dorado', false) group by tp_dia(created_at)) x), 0)
      else coalesce((select sum(greatest(0, c - 25)) from (select count(*) as c from casino_mov where player_id = p_player and what = 'tragaperras' group by tp_dia(created_at)) x), 0) end)::int
$$;

create or replace function tp_rasca(p_player int) returns int language sql stable security definer set search_path = public as $$
  select case when not tp_abierto(p_player, 'rasca') then null when (select hidden from players where id = p_player) then 3
    else greatest(0, 3 - (select count(*)::int from casino_mov where player_id = p_player and what = 'rasca' and not coalesce(detail ? 'dorado', false) and tp_dia(created_at) = tp_today())) + tp_extra(p_player, 'rasca') end
$$;

-- Lo que enseña la app: qué queda, cómo va hoy y lo último ganado (solo lo suyo)
create or replace function tp_extras(p_player int) returns json language sql stable security definer set search_path = public as $$
  select case when tp_abierto(p_player, 'extras') then json_build_object('rasca', tp_extra(p_player, 'rasca'), 'traga', tp_extra(p_player, 'traga'), 'dorado', tp_extra(p_player, 'dorado'),
    'juegos', (select count(distinct a.slot) from attempts a where a.player_id = p_player and a.day = tp_today() and a.kind = 'scored' and a.finished_at is not null),
    'dejuegos', (select (game_key is not null)::int + (game2_key is not null)::int from days where day = tp_today() and counts),
    'marcas', (select count(*) from casino_extra where player_id = p_player and why = 'marca' and tp_dia(created_at) = tp_today()),
    'racha', coalesce((select r.n from tp_racha(p_player) r where r.day >= (select max(day) from days where counts and day < tp_today()) order by r.day desc limit 1), 0),
    'rescate', exists (select 1 from casino_extra where player_id = p_player and why = 'rescate' and ref = to_char(tp_today(), 'YYYY-MM-DD')),
    'ult', (select coalesce(json_agg(x order by x.id desc), '[]'::json) from (select id, what, n, why, created_at as at from casino_extra where player_id = p_player order by id desc limit 15) x)) end
$$;

-- El rasca dorado toca siempre, de 100 para arriba (150 de media)
create or replace function play_dorado(p_id int, p_pin text) returns json language plpgsql security definer set search_path = public as $$
declare premio int; r float8 := random();
begin
  perform tp_auth(p_id, p_pin);
  if not exists (select 1 from app_config where key = 'casino') then raise exception 'El casino está cerrado'; end if;
  perform pg_advisory_xact_lock(724018, p_id); -- el mismo cerrojo que el resto del casino
  if tp_extra(p_id, 'dorado') < 1 then raise exception 'No tienes ningún rasca dorado'; end if;
  premio := case when r < 0.5 then 100 when r < 0.75 then 150 when r < 0.9 then 200 when r < 0.97 then 250 else 500 end;
  insert into casino_mov(player_id, what, amount, detail) values (p_id, 'rasca', premio, '{"dorado":true}');
  return json_build_object('premio', premio, 'quedan', tp_extra(p_id, 'dorado'));
end $$;

-- Cambios pequeños sobre las funciones tal y como están ahora
do $$
declare f text;
begin
  f := pg_get_functiondef('get_casino(int,text)'::regprocedure);
  if position('tp_ganar' in f) = 0 then
    if position('perform tp_casino_al_dia();' in f) = 0 or position('''rasca'', tp_rasca(p_id),' in f) = 0 then raise exception 'La función get_casino no es como se esperaba'; end if;
    f := replace(f, 'perform tp_casino_al_dia();', 'perform tp_casino_al_dia();' || chr(10) || '  perform tp_ganar(p_id);');
    execute replace(f, '''rasca'', tp_rasca(p_id),', '''extra'', tp_extras(p_id), ''rasca'', tp_rasca(p_id),');
  end if;

  f := pg_get_functiondef('tp_traga(int)'::regprocedure);
  if position('tp_extra' in f) = 0 then
    if position('tp_dia(created_at) = tp_today())),' in f) = 0 then raise exception 'La función tp_traga no es como se esperaba'; end if;
    execute replace(f, 'tp_dia(created_at) = tp_today())),', 'tp_dia(created_at) = tp_today())) + tp_extra(p_player, ''traga''),');
  end if;

  f := pg_get_functiondef('play_rasca(int,text)'::regprocedure);
  if position('Ya has rascado tus 3 boletos de hoy. Mañana, más.' in f) > 0 then execute replace(f, 'Ya has rascado tus 3 boletos de hoy. Mañana, más.', 'No te quedan boletos. Gana más jugando, o espera a mañana.'); end if;
  f := pg_get_functiondef('play_tragaperras(int,text,int)'::regprocedure);
  if position('Se acabaron las 25 tiradas de hoy. Mañana, más.' in f) > 0 then execute replace(f, 'Se acabaron las 25 tiradas de hoy. Mañana, más.', 'No te quedan tiradas. Gana más jugando, o espera a mañana.'); end if;

  -- Batir tu propia marca: la de la liga o la del Salón, la mejor de las dos. La primera vez en un juego no hay marca que batir
  f := pg_get_functiondef('finish_salon(int,text,bigint,int)'::regprocedure);
  if position('casino_extra' in f) = 0 then
    if position('por text;' in f) = 0 or position('  update salon_plays set' in f) = 0 or position('''por'', por);' in f) = 0 then raise exception 'La función finish_salon no es como se esperaba'; end if;
    f := replace(f, 'por text;', 'por text; antes int; van int; boleto int := 0;');
    f := replace(f, '  update salon_plays set', '  if (por is null or por = ''tope'') and tp_today() >= (select value::date from app_config where key = ''extras'') then
    select max(x.score) into antes from (select a.score from attempts a where a.player_id = p_id and a.day = s.day and a.slot = s.slot and a.kind = ''scored''
      union all select o.score from salon_plays o where o.player_id = p_id and o.day = s.day and o.slot = s.slot and o.finished_at is not null) x;
    select count(*) into van from casino_extra where player_id = p_id and why = ''marca'' and tp_dia(created_at) = tp_today();
    if antes > 0 and least(p_score, 100000) > antes and van < 3 then
      insert into casino_extra(player_id, what, n, why, ref) values (p_id, ''rasca'', 1, ''marca'', p_play::text) on conflict do nothing;
      boleto := 1;
    end if;
  end if;
  update salon_plays set');
    execute replace(f, '''por'', por);', '''por'', por, ''rasca'', boleto);');
  end if;
end $$;

revoke all on function tp_racha(int), tp_ganar(int), tp_extra(int, text), tp_extras(int) from public, anon, authenticated;
revoke all on function play_dorado(int, text) from public;
grant execute on function play_dorado(int, text) to anon, authenticated;
