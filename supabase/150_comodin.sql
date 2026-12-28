-- El comodín (Miguel, 28-dic): cada persona tiene uno gratis en toda la liga y puede comprar otro por 1000 piñitas.
--  * Con un juego sin jugar de un día ya cerrado: se juega ahora, con los 3 intentos de siempre.
--  * Con todo jugado: un intento más en el juego que se elija. Solo cuenta si mejora; nunca resta.
-- Los puntos son los que habría dado esa marca aquel día. A los demás no se les mueve nada: ni puesto, ni puntos, ni juegos ganados.
-- Por eso no se toca attempts ni tp_day_results: lo que se gana va aparte y get_board lo suma como un extra.
-- Se suma en la gala del día en que se juega, para no destripar el ranking antes de tiempo.
-- No hace nada hasta que exista la clave 'comodin' en app_config, con la hora a la que se abre: '2026-12-29 22:00+01'.

create table if not exists comodines (
  id bigserial primary key,
  player_id int not null references players on delete cascade,
  n int not null check (n in (1, 2)), -- 1, el gratis; 2, el comprado
  day date not null references days,
  slot int not null check (slot in (1, 2)),
  recupera boolean not null, -- true: no lo había jugado
  price int not null,
  created_at timestamptz not null default now(),
  unique (player_id, n),
  unique (player_id, day, slot)
);
create table if not exists comodin_plays (
  id bigserial primary key,
  comodin_id bigint not null references comodines on delete cascade,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  score int,
  rnk int, -- el puesto que habría dado aquel día
  pts int  -- lo que suma de más
);
create index if not exists comodin_plays_comodin on comodin_plays (comodin_id);
alter table comodines enable row level security;
alter table comodin_plays enable row level security;
revoke all on comodines, comodin_plays from anon, authenticated;
revoke all on sequence comodines_id_seq, comodin_plays_id_seq from anon, authenticated;

create or replace function tp_comodin_precio(p_n int) returns int language sql immutable set search_path = public as $$ select case p_n when 1 then 0 else 1000 end $$;

-- Hasta cuándo se puede empezar una partida: el cierre del último día de la liga
create or replace function tp_comodin_fin() returns timestamptz
language sql stable security definer set search_path = public as $$
  select tp_cierre(day, reveal_at) from days where counts order by day desc limit 1
$$;
create or replace function tp_comodin_abierto() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from app_config where key = 'comodin' and value::timestamptz <= now()) and now() < tp_comodin_fin()
$$;

-- Juegos de días ya revelados, con lo que sacó en cada uno. puntos = los del puesto + 2 por jugar
create or replace function tp_comodin_juegos(p_player int)
returns table(day date, slot int, jugado boolean, score int, rnk int, puntos int)
language sql stable security definer set search_path = public as $$
  select d.day, s.slot, x.jugado, case when x.jugado then x.score end, case when x.jugado then x.rnk end, case when x.jugado then tp_rank_points(x.rnk) + 2 else 0 end
  from days d cross join (values (1), (2)) s(slot)
    left join lateral (select * from tp_day_results(d.day) r where r.player_id = p_player) r on true
    cross join lateral (select coalesce(case s.slot when 1 then r.played else r.played2 end, false) as jugado,
      case s.slot when 1 then r.best else r.best2 end as score, case s.slot when 1 then r.rnk else r.rnk2 end as rnk) x
  where d.counts and now() >= d.reveal_at and case s.slot when 1 then d.game_key else d.game2_key end is not null
$$;

-- El puesto que habría sacado una marca aquel día, entre las de los demás
create or replace function tp_comodin_puesto(p_player int, p_day date, p_slot int, p_score int) returns int
language sql stable security definer set search_path = public as $$
  select 1 + count(*)::int from tp_day_results(p_day) r
  where r.player_id <> p_player and case p_slot when 1 then r.played and r.best > p_score else r.played2 and r.best2 > p_score end
$$;

-- Intentos de un comodín: 3 si no lo había jugado y 1 si es para mejorar. Si se corta una partida se devuelve, como mucho una vez
create or replace function tp_comodin_quedan(p_comodin bigint) returns int
language sql stable security definer set search_path = public as $$
  select greatest(0, case when c.recupera then 3 else 1 end
      + (exists (select 1 from comodin_plays where comodin_id = c.id and finished_at is null))::int
      - (select count(*)::int from comodin_plays where comodin_id = c.id))
  from comodines c where c.id = p_comodin
$$;

-- Lo que suma cada comodín en el ranking: la mejor partida de las que ya han pasado por una gala. gala = el día en que entró
create or replace function tp_comodin_cuenta() returns table(player_id int, day date, slot int, recupera boolean, pts int, gala date)
language sql stable security definer set search_path = public as $$
  select distinct on (c.id) c.player_id, c.day, c.slot, c.recupera, p.pts, g.day
  from comodines c join comodin_plays p on p.comodin_id = c.id and p.finished_at is not null and p.pts > 0
    join days g on g.day = least(tp_dia(p.finished_at), (select max(z.day) from days z where z.counts)) and now() >= g.reveal_at
  order by c.id, p.pts desc, p.id
$$;

create or replace function get_comodin(p_id int, p_pin text) returns json
language plpgsql stable security definer set search_path = public as $$
declare llevo int;
begin
  perform tp_auth(p_id, p_pin);
  if not tp_comodin_abierto() then return json_build_object('on', false); end if;
  select count(*) into llevo from comodines where player_id = p_id;
  return json_build_object('on', true, 'now', now(), 'hasta', tp_comodin_fin(), 'saldo', tp_saldo(p_id),
    'usados', llevo, 'precio', case when llevo < 2 then tp_comodin_precio(llevo + 1) end, 'caro', tp_comodin_precio(2),
    -- los que ya se han abierto, con sus partidas
    'mios', (select coalesce(json_agg(json_build_object('id', c.id, 'n', c.n, 'day', c.day, 'slot', c.slot, 'recupera', c.recupera, 'quedan', tp_comodin_quedan(c.id),
        'mejor', (select json_build_object('score', p.score, 'rnk', p.rnk, 'pts', p.pts) from comodin_plays p where p.comodin_id = c.id and p.finished_at is not null order by p.score desc, p.id limit 1),
        'sumado', coalesce((select t.pts from tp_comodin_cuenta() t where t.player_id = c.player_id and t.day = c.day and t.slot = c.slot), 0)) order by c.n), '[]'::json)
      from comodines c where c.player_id = p_id),
    'juegos', (select coalesce(json_agg(json_build_object('day', j.day, 'slot', j.slot, 'key', case j.slot when 1 then d.game_key else d.game2_key end,
        'title', case j.slot when 1 then d.title else d.title2 end, 'honoree', case j.slot when 1 then d.honoree end,
        'jugado', j.jugado, 'score', j.score, 'rnk', j.rnk, 'puntos', j.puntos) order by j.day desc, j.slot), '[]'::json)
      from tp_comodin_juegos(p_id) j join days d on d.day = j.day));
end $$;

-- Empieza una partida. Si ese juego aún no tenía comodín, lo gasta (y cobra, si es el segundo).
-- p_precio: lo que ponía en la pantalla. Si ya no es eso, no se cobra nada por sorpresa.
create or replace function comodin_empezar(p_id int, p_pin text, p_day date, p_slot int, p_precio int) returns json
language plpgsql security definer set search_path = public as $$
declare c comodines; j record; d days; llevo int; k int; v bigint;
begin
  perform tp_auth(p_id, p_pin);
  if not tp_comodin_abierto() then raise exception 'Los comodines están cerrados'; end if;
  perform pg_advisory_xact_lock(724018, p_id); -- el mismo cerrojo que el resto del casino: aquí se gastan piñitas
  select * into c from comodines where player_id = p_id and day = p_day and slot = p_slot;
  if not found then
    select * into j from tp_comodin_juegos(p_id) x where x.day = p_day and x.slot = p_slot;
    if not found then raise exception 'Ese juego todavía no se puede rehacer'; end if;
    select count(*) into llevo from comodines where player_id = p_id;
    if llevo >= 2 then raise exception 'Ya has gastado tus dos comodines'; end if;
    if j.jugado and exists (select 1 from tp_comodin_juegos(p_id) x where not x.jugado and not exists (select 1 from comodines y where y.player_id = p_id and y.day = x.day and y.slot = x.slot))
      then raise exception 'Primero tienes que recuperar el juego que te falta'; end if;
    k := tp_comodin_precio(llevo + 1);
    if p_precio is distinct from k then raise exception 'El precio ha cambiado. Vuelve a entrar en el comodín.'; end if;
    if k > 0 then
      if tp_saldo(p_id) < k then raise exception 'No te llegan las piñitas'; end if;
      insert into casino_mov(player_id, what, amount, detail) values (p_id, 'comodin', -k, jsonb_build_object('day', p_day, 'slot', p_slot));
    end if;
    insert into comodines(player_id, n, day, slot, recupera, price) values (p_id, llevo + 1, p_day, p_slot, not j.jugado, k) returning * into c;
  end if;
  if tp_comodin_quedan(c.id) <= 0 then raise exception 'Ya no te quedan intentos con este comodín'; end if;
  select * into d from days where day = p_day;
  insert into comodin_plays(comodin_id) values (c.id) returning id into v;
  select count(*) into k from comodin_plays where comodin_id = c.id;
  return json_build_object('play', v, 'n', k, 'recupera', c.recupera, 'theme', coalesce(case p_slot when 1 then d.theme else d.theme2 end, '{}'::jsonb),
    'seed', extract(doy from p_day)::int * 7919 + (k + 10) * 104729 + p_slot * 31337); -- igual para todos, y distinta de las de la liga
end $$;

create or replace function comodin_acabar(p_id int, p_pin text, p_play bigint, p_score int) returns json
language plpgsql security definer set search_path = public as $$
declare p comodin_plays; c comodines; s int := greatest(0, least(coalesce(p_score, 0), 100000)); r int; suma int; antes int;
begin
  perform tp_auth(p_id, p_pin);
  select x.* into p from comodin_plays x join comodines y on y.id = x.comodin_id where x.id = p_play and y.player_id = p_id for update of x;
  if not found then raise exception 'Partida no encontrada'; end if;
  select * into c from comodines where id = p.comodin_id;
  if p.finished_at is null then
    if now() > (select greatest(reveal_at, tp_comodin_fin() + interval '20 minutes') from days where counts order by day desc limit 1) then raise exception 'La liga ya se ha cerrado'; end if;
    select x.puntos into antes from tp_comodin_juegos(p_id) x where x.day = c.day and x.slot = c.slot;
    r := tp_comodin_puesto(p_id, c.day, c.slot, s);
    suma := greatest(0, tp_rank_points(r) + 2 - coalesce(antes, 0));
    update comodin_plays set finished_at = now(), score = s, rnk = r, pts = suma where id = p.id returning * into p;
  end if; -- si ya estaba guardada (el móvil lo ha mandado dos veces), se contesta lo mismo
  return json_build_object('score', p.score, 'rnk', p.rnk, 'pts', p.pts, 'quedan', tp_comodin_quedan(c.id),
    'mejor', (select max(x.pts) from comodin_plays x where x.comodin_id = c.id));
end $$;

revoke all on function tp_comodin_precio(int), tp_comodin_fin(), tp_comodin_abierto(), tp_comodin_juegos(int), tp_comodin_puesto(int, date, int, int), tp_comodin_quedan(bigint), tp_comodin_cuenta() from public, anon, authenticated;
revoke all on function get_comodin(int, text), comodin_empezar(int, text, date, int, int), comodin_acabar(int, text, bigint, int) from public;
grant execute on function get_comodin(int, text), comodin_empezar(int, text, date, int, int), comodin_acabar(int, text, bigint, int) to anon, authenticated;

-- El ranking suma los comodines y los enseña en «Puntos extra» (con su gala, para saber quién se ha movido esa noche). El resto de la cuenta no cambia.
-- get_varios aprende a traer get_comodin. Se parchean sobre lo que haya, para no pisar otros cambios.
do $$
declare def text; x record;
begin
  for x in select * from (values
    ('public.get_board(int, text)', 'tp_comodin_cuenta', 'sum(points) as pts from bonuses group by player_id',
      'sum(points) as pts from (select player_id, points from bonuses union all select player_id, pts from tp_comodin_cuenta()) todo group by player_id'),
    ('public.get_board(int, text)', '''comodines''', '''bonuses'', (select',
      '''comodines'', (select coalesce(json_agg(json_build_object(''name'', p.name, ''points'', c.pts, ''day'', c.day, ''gala'', c.gala, ''recupera'', c.recupera, ''title'', coalesce(case c.slot when 1 then d.title else d.title2 end, ''un juego'')) order by c.gala, p.name), ''[]''::json)
                from tp_comodin_cuenta() c join players p on p.id = c.player_id and not p.hidden join days d on d.day = c.day),
    ''bonuses'', (select'),
    ('public.get_varios(int, text, text[])', '''get_comodin''', '''get_gran_premio''', '''get_gran_premio'', ''get_comodin''')
  ) v(f, ya, de, a)
  loop
    def := pg_get_functiondef(x.f::regprocedure);
    if position(x.ya in def) > 0 then continue; end if;
    if position(x.de in def) = 0 then raise exception '150: no encuentro en % el texto %', x.f, x.de; end if;
    execute replace(def, x.de, x.a);
  end loop;
end $$;
