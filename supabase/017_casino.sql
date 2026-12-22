-- Casino Piñita: apuestas y retos con monedas de mentira (piñitas) y tienda de adornos. No da puntos ni ventaja en la liga:
-- de partidas, respuestas y resultados solo LEE. Necesita la 007 (trivial). Solo añade tablas y funciones nuevas.
-- Se enciende con: insert into app_config values ('casino', '2026-12-24'); (primer día por el que se puede apostar). Sin esa clave la app no enseña nada.
create table if not exists bets (
  id bigserial primary key,
  player_id int not null references players on delete cascade,
  day date not null references days on delete cascade,
  kind text not null check (kind in ('gana','podio','duelo','ultimo','olvida')),
  target int not null references players on delete cascade,
  rival int references players on delete cascade, -- solo en los duelos: target queda por delante de rival
  stake int not null check (stake >= 5),
  odds numeric(5,1) not null check (odds > 1),
  created_at timestamptz not null default now(),
  settled_at timestamptz,
  payout int, -- lo que cobra (0 si falla, lo apostado si un duelo queda en empate)
  check ((kind = 'duelo') = (rival is not null) and rival is distinct from target)
);
create unique index if not exists bets_uniq on bets(player_id, day, kind, target, coalesce(rival, 0));

create table if not exists shop_items (id text primary key, kind text not null check (kind in ('gorro','marco','titulo','muro','broma','limpiar')), price int not null check (price > 0));
insert into shop_items(id, kind, price) values
  ('santa','gorro',50), ('reno','gorro',50), ('cotillon','gorro',60), ('elfo','gorro',80), ('gafas','gorro',100), ('cordobes','gorro',130), ('pina','gorro',200), ('corona','gorro',400),
  ('nieve','marco',40), ('espumillon','marco',70), ('luces','marco',110), ('fuego','marco',180), ('oro','marco',300),
  ('polvoron','titulo',30), ('cunado','titulo',40), ('siesta','titulo',40), ('gambas','titulo',50), ('vip','titulo',60), ('ludopata','titulo',70), ('leyenda','titulo',80), ('jeque','titulo',150), ('lobo','titulo',250),
  ('caramelo','muro',60), ('nevada','muro',60), ('noche','muro',100), ('neon','muro',140), ('dorado','muro',250),
  ('beso','broma',15), ('carbon','broma',25), ('tomate','broma',25), ('payaso','broma',30), ('rotulador','broma',40),
  ('limpiar','limpiar',10)
on conflict (id) do nothing;

create table if not exists purchases (
  id bigserial primary key,
  player_id int not null references players on delete cascade,
  item text not null references shop_items,
  price int not null,
  target int references players on delete cascade, -- a quién va la broma
  created_at timestamptz not null default now(),
  cleared_at timestamptz -- broma que la víctima se ha limpiado
);
create index if not exists purchases_target on purchases(target, created_at) where target is not null;

create table if not exists worn (
  player_id int not null references players on delete cascade,
  kind text not null check (kind in ('gorro','marco','titulo','muro')),
  item text not null references shop_items,
  primary key (player_id, kind)
);

-- Retos entre dos: uno lo lanza con su jugada (oculta), el otro contesta cuando entra y ahí se resuelve todo en el servidor.
-- move_a/move_b: ppt = tres manos de p/a/t (piedra, papel, tijera) · pares = p o n y los dedos ('p3'), quien contesta solo los dedos · moneda = c o x · dado = nada
create table if not exists retos (
  id bigserial primary key,
  player_a int not null references players on delete cascade,
  player_b int references players on delete cascade, -- null: para el primero que pique
  game text not null check (game in ('dado','ppt','pares','moneda')),
  stake int not null check (stake >= 5),
  move_a text not null default '',
  move_b text,
  status text not null default 'open' check (status in ('open','done','no')), -- no = rechazado o retirado
  result jsonb,
  winner int references players on delete cascade, -- null con status done: empate, cada uno recupera lo suyo
  created_at timestamptz not null default now(),
  done_at timestamptz,
  check (player_a is distinct from player_b)
);
create index if not exists retos_a on retos(player_a);
create index if not exists retos_b on retos(player_b);
alter table retos enable row level security;

-- Lo que se gana o se pierde en las mesas (ruleta, póker…): amount es el neto, con signo
create table if not exists casino_mov (
  id bigserial primary key,
  player_id int not null references players on delete cascade,
  what text not null,
  amount int not null,
  detail jsonb,
  created_at timestamptz not null default now()
);
create index if not exists casino_mov_player on casino_mov(player_id, created_at);
alter table casino_mov enable row level security;
alter table bets enable row level security;
alter table shop_items enable row level security;
alter table purchases enable row level security;
alter table worn enable row level security;
revoke all on bets, retos, casino_mov, shop_items, purchases, worn from anon, authenticated;

-- Ingresos: 100 de salida, 20 al día para todos (así nadie se queda fuera), 10 por juego jugado y 10 por contestar el trivial entero.
-- (jit apagado: compilar estas consultas tardaba veinte veces más que hacerlas.)
-- Cuentan jugar y contestar, nunca puntos ni aciertos: el saldo no puede destripar el ranking antes de medianoche.
create or replace function tp_pinitas() returns table(player_id int, paga int, juegos int, trivial int, apuestas int, retos int, mesas int, gastado int, en_juego int, saldo int)
language sql stable security definer set search_path = public set jit = off as $$
  with ds as (select day, jsonb_array_length(tp_trivia(trivia, question, options, correct_index, question_honoree)) as nq from days where counts and day <= tp_today()),
  x as (select p.id,
      (20 * (select count(*) from ds))::int as paga,
      (10 * (select count(distinct (a.day, a.slot)) from attempts a join ds on ds.day = a.day where a.player_id = p.id and a.kind = 'scored'))::int as juegos,
      (10 * (select count(*) from ds where nq > 0 and (select count(*) from answers an where an.player_id = p.id and an.day = ds.day) >= nq))::int as trivial,
      coalesce((select sum(payout - stake) from bets b where b.player_id = p.id and settled_at is not null), 0)::int as apuestas,
      coalesce((select sum(case when r.winner = p.id then stake else -stake end) from retos r where p.id in (r.player_a, r.player_b) and status = 'done' and winner is not null), 0)::int as retos,
      coalesce((select sum(amount) from casino_mov m where m.player_id = p.id), 0)::int as mesas,
      coalesce((select sum(price) from purchases c where c.player_id = p.id), 0)::int as gastado,
      -- lo que se juega en un reto se aparta al lanzarlo; a las 24 h sin respuesta, vuelve
      (coalesce((select sum(stake) from bets b where b.player_id = p.id and settled_at is null), 0)
       + coalesce((select sum(stake) from retos r where r.player_a = p.id and status = 'open' and r.created_at > now() - interval '24 hours'), 0))::int as en_juego
    from players p)
  select id, paga, juegos, trivial, apuestas, retos, mesas, gastado, en_juego, 100 + paga + juegos + trivial + apuestas + retos + mesas - gastado - en_juego from x
$$;

-- Cuotas: solo con jornadas cerradas del todo (20 min después de revelarse), así que no dan pistas del día en curso.
-- w = nota media por día, tirando a 30 mientras hay pocos días.
create or replace function tp_cuotas() returns table(player_id int, w numeric, gana numeric, podio numeric, ultimo numeric, olvida numeric)
language sql stable security definer set search_path = public set jit = off as $$
  with ds as (select day from days where counts and now() >= reveal_at + interval '20 minutes'),
  r as (select t.player_id, sum(t.total) as pts, count(*) filter (where not t.played and not t.played2) as falta from ds, lateral tp_day_results(ds.day) t group by t.player_id),
  n as (select count(*) as n from ds),
  s as (select p.id, power((60 + coalesce(r.pts, 0)) / (2.0 + n.n), 1.5) as w, (coalesce(r.falta, 0) + 1) / (n.n + 6.0) as pf from players p cross join n left join r on r.player_id = p.id where not p.hidden),
  q as (select id, w, pf, w / sum(w) over () as pg, (1 / w) / sum(1 / w) over () as pu from s)
  select id, round(w, 4), c.*
  from q, lateral (select
    round(least(25, greatest(1.2, 0.9 / pg)), 1), round(least(12, greatest(1.2, 0.9 / (1 - power(1 - pg, 3)))), 1),
    round(least(25, greatest(1.2, 0.9 / pu)), 1), round(least(15, greatest(1.2, 0.9 / pf)), 1)) c
$$;
create or replace function tp_cuota_duelo(a numeric, b numeric) returns numeric language sql immutable as $$ select round(least(6, greatest(1.1, 0.95 * (a + b) / a)), 1) $$;

-- Paga las apuestas de los días ya cerrados. La llama la propia app al abrir el casino; repetirla no cambia nada.
create or replace function tp_pagar_apuestas() returns void
language plpgsql volatile security definer set search_path = public as $$
declare dd date;
begin
  if not exists (select 1 from bets b join days d on d.day = b.day where b.settled_at is null and now() >= d.reveal_at + interval '20 minutes') then return; end if;
  perform pg_advisory_xact_lock(724017);
  for dd in select distinct b.day from bets b join days d on d.day = b.day where b.settled_at is null and now() >= d.reveal_at + interval '20 minutes' loop
    with r as materialized (select t.player_id as id, t.total, t.played or t.played2 as jugo from tp_day_results(dd) t),
    m as (select max(total) as top, min(total) as bot, count(*) as n from r where jugo),
    f as (select b.id, case b.kind
        when 'gana' then x.jugo and x.total = m.top
        when 'podio' then x.jugo and (select count(*) from r where jugo and r.total > x.total) < 3
        when 'ultimo' then x.jugo and x.total = m.bot and m.n > 1
        when 'olvida' then not x.jugo
        else x.total > y.total end as ok,
        b.kind = 'duelo' and x.total = y.total as empate
      from bets b cross join m join r x on x.id = b.target left join r y on y.id = b.rival where b.day = dd and b.settled_at is null)
    update bets b set settled_at = now(), payout = case when f.empate then b.stake when f.ok then round(b.stake * b.odds)::int else 0 end from f where f.id = b.id;
  end loop;
end $$;

-- Lo que hay que poner al día al abrir el casino (la 018 le añade las mesas de póker)
create or replace function tp_casino_al_dia() returns void language sql volatile security definer set search_path = public as $$ select tp_pagar_apuestas() $$;
-- Quién está jugando al póker: null mientras no haya sala (la cambia la 018)
create or replace function tp_casino_poker() returns json language sql stable set search_path = public as $$ select null::json $$;

-- El día por el que se apuesta: mañana, si puntúa. Se cierra a las 00:00, antes de que nadie pueda jugarlo.
create or replace function tp_casino_dia() returns date language sql stable security definer set search_path = public as $$
  select d.day from days d, app_config c where c.key = 'casino' and d.counts and d.day = tp_today() + 1 and d.day >= c.value::date
$$;

create or replace function tp_reto_json(r retos) returns json language sql stable set search_path = public as $$
  select json_build_object('id', r.id, 'a', r.player_a, 'b', r.player_b, 'game', r.game, 'stake', r.stake, 'ma', r.move_a, 'mb', r.move_b, 'result', r.result, 'winner', r.winner, 'at', r.done_at)
$$;
-- Aviso al móvil (función edge "avisar", la de la 013). De 01:00 a 09:00 no se manda nada. Si falla, no pasa nada.
create or replace function tp_casino_aviso(p_to int, p_title text, p_body text, p_tag text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if extract(hour from now() at time zone 'Europe/Madrid') between 1 and 8 then return; end if;
  perform net.http_post(url := 'https://rjjfeqijmxgwfekjopkp.supabase.co/functions/v1/avisar',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', (select value from app_config where key = 'cron_secret')),
    body := jsonb_build_object('msgs', jsonb_build_array(jsonb_build_object('player_id', p_to, 'title', p_title, 'body', p_body, 'url', '/?tab=casino', 'tag', p_tag))), timeout_milliseconds := 60000);
exception when others then raise warning 'tp_casino_aviso: %', sqlerrm;
end $$;

create or replace function get_casino(p_id int, p_pin text) returns json
language plpgsql volatile security definer set search_path = public set jit = off as $$
declare me players; nd date; ld date; hoy date := tp_today();
begin
  me := tp_auth(p_id, p_pin);
  if not exists (select 1 from app_config where key = 'casino') then return json_build_object('on', false); end if;
  perform tp_casino_al_dia();
  nd := tp_casino_dia();
  select max(b.day) into ld from bets b join players p on p.id = b.player_id where b.settled_at is not null and (not p.hidden or p.id = p_id);
  return json_build_object('on', true, 'now', now(), 'poker', tp_casino_poker(),
    'next', case when nd is null then null else json_build_object('day', nd, 'closes_at', nd::timestamp at time zone 'Europe/Madrid') end,
    -- de las apuestas abiertas de los demás solo se sabe cuánta gente ha apostado
    'mesa', (select count(distinct b.player_id) from bets b join players p on p.id = b.player_id where b.day = nd and not p.hidden),
    'yo', (select row_to_json(x) from tp_pinitas() x where x.player_id = p_id),
    'gente', (select json_agg(json_build_object('id', p.id, 'name', p.name, 'emoji', p.emoji, 'w', c.w, 'gana', c.gana, 'podio', c.podio, 'ultimo', c.ultimo, 'olvida', c.olvida) order by p.name) from tp_cuotas() c join players p on p.id = c.player_id),
    'mias', (select coalesce(json_agg(json_build_object('id', id, 'kind', kind, 'target', target, 'rival', rival, 'stake', stake, 'odds', odds) order by id), '[]'::json) from bets where player_id = p_id and day = nd),
    -- cerradas: ya se ven todas
    'mesas', (select coalesce(json_agg(json_build_object('day', d.day, 'reveal_at', d.reveal_at, 'done', d.day = ld, 'bets', (
          select json_agg(json_build_object('id', b.id, 'who', b.player_id, 'kind', b.kind, 'target', b.target, 'rival', b.rival, 'stake', b.stake, 'odds', b.odds, 'payout', b.payout) order by b.payout desc nulls last, b.id)
          from bets b join players p on p.id = b.player_id where b.day = d.day and (not p.hidden or p.id = p_id))) order by d.day desc), '[]'::json)
        from days d where d.day <= hoy and exists (select 1 from bets b join players p on p.id = b.player_id where b.day = d.day and (b.settled_at is null or b.day = ld) and (not p.hidden or p.id = p_id))),
    -- lo apostado y sin resolver sigue contando como suyo: si no, el saldo diría quién ha apostado y cuánto
    'ricos', (select json_agg(json_build_object('id', p.id, 'total', x.saldo + x.en_juego, 'apuestas', x.apuestas + x.retos + x.mesas) order by x.saldo + x.en_juego desc, p.name) from tp_pinitas() x join players p on p.id = x.player_id where not p.hidden),
    -- retos abiertos: la jugada solo la ve quien la hizo (de pares o nones se sabe qué lado ha cogido)
    'retos', (select coalesce(json_agg(json_build_object('id', r.id, 'a', r.player_a, 'b', r.player_b, 'game', r.game, 'stake', r.stake, 'hasta', r.created_at + interval '24 hours',
          'lado', case when r.game in ('pares','moneda') then left(r.move_a, 1) end, 'move', case when r.player_a = p_id then r.move_a end) order by r.id desc), '[]'::json)
        from retos r where r.status = 'open' and r.created_at > now() - interval '24 hours' and (r.player_a = p_id or r.player_b = p_id or (r.player_b is null and not me.hidden))),
    'jugados', (select coalesce(json_agg(tp_reto_json(r) order by r.done_at desc), '[]'::json) from (
        (select * from retos where status = 'done' order by done_at desc limit 12)
        union (select * from retos where status = 'done' and p_id in (player_a, player_b) order by done_at desc limit 12)) r),
    'ruleta', json_build_object('quedan', 20 - (select count(*) from casino_mov where player_id = p_id and what = 'ruleta' and (created_at at time zone 'Europe/Madrid')::date = hoy),
      'ultimas', (select coalesce(json_agg(x order by x.id desc), '[]'::json) from (select m.id, m.player_id as who, (m.detail->>'n')::int as n, m.amount from casino_mov m join players p on p.id = m.player_id where m.what = 'ruleta' and not p.hidden order by m.id desc limit 10) x)),
    'items', (select json_object_agg(id, price) from shop_items),
    'tengo', (select coalesce(json_agg(c.item), '[]'::json) from purchases c join shop_items s on s.id = c.item where c.player_id = p_id and s.kind not in ('broma','limpiar')),
    'looks', (select coalesce(json_object_agg(p.name, l.j), '{}'::json) from players p, lateral (select jsonb_strip_nulls(
          coalesce((select jsonb_object_agg(w.kind, w.item) from worn w where w.player_id = p.id), '{}'::jsonb)
          || jsonb_build_object('broma', (select jsonb_build_object('id', c.id, 'item', c.item, 'de', q.name, 'hasta', c.created_at + interval '24 hours') from purchases c join players q on q.id = c.player_id
               where c.target = p.id and c.cleared_at is null and c.created_at > now() - interval '24 hours' order by c.id desc limit 1))) as j) l
        where (not p.hidden or p.id = p_id) and l.j <> '{}'::jsonb),
    'bromas', (select coalesce(json_agg(x order by x.id desc), '[]'::json) from (select id, player_id as de, target as a, item, created_at as at from purchases where target is not null order by id desc limit 8) x));
end $$;

-- p_odds: la cuota que se estaba viendo; si ha cambiado (pasa a las 00:20, con la jornada nueva), se avisa en vez de apostar a otra
create or replace function place_bet(p_id int, p_pin text, p_day date, p_kind text, p_target int, p_rival int, p_stake int, p_odds numeric) returns void
language plpgsql security definer set search_path = public as $$
declare o numeric;
begin
  perform tp_auth(p_id, p_pin);
  perform pg_advisory_xact_lock(724018, p_id);
  if p_day is distinct from tp_casino_dia() then raise exception 'Las apuestas de ese día ya están cerradas'; end if;
  if p_kind = 'duelo' and (p_rival is null or p_rival = p_target) then raise exception 'Elige a dos personas distintas'; end if;
  if (p_kind in ('ultimo','olvida') and p_target = p_id) or (p_kind = 'duelo' and p_rival = p_id) then raise exception 'No puedes apostar en tu contra'; end if;
  select case p_kind when 'gana' then c.gana when 'podio' then c.podio when 'ultimo' then c.ultimo when 'olvida' then c.olvida
      when 'duelo' then (select tp_cuota_duelo(c.w, r.w) from tp_cuotas() r where r.player_id = p_rival) end
    into o from tp_cuotas() c where c.player_id = p_target;
  if o is null then raise exception 'Esa apuesta no existe'; end if;
  if p_odds is null or abs(o - p_odds) > 0.11 then raise exception 'Las cuotas acaban de cambiar: míralas otra vez'; end if;
  if (select count(*) from bets where player_id = p_id and day = p_day) >= 5 then raise exception 'Máximo 5 apuestas por día'; end if;
  if exists (select 1 from bets where player_id = p_id and day = p_day and kind = p_kind and target = p_target and rival is not distinct from (case when p_kind = 'duelo' then p_rival end)) then raise exception 'Esa ya la tienes apostada'; end if;
  if p_stake is null or p_stake < 5 then raise exception 'Lo mínimo son 5 piñitas'; end if;
  if p_stake > (select saldo from tp_pinitas() where player_id = p_id) then raise exception 'No te llegan las piñitas'; end if;
  insert into bets(player_id, day, kind, target, rival, stake, odds) values (p_id, p_day, p_kind, p_target, case when p_kind = 'duelo' then p_rival end, p_stake, o);
end $$;

create or replace function cancel_bet(p_id int, p_pin text, p_bet bigint) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform tp_auth(p_id, p_pin);
  delete from bets where id = p_bet and player_id = p_id and day = tp_casino_dia();
  if not found then raise exception 'Esa apuesta ya no se puede quitar'; end if;
end $$;

create or replace function buy_item(p_id int, p_pin text, p_item text, p_target int default null) returns void
language plpgsql security definer set search_path = public as $$
declare me players; s shop_items;
begin
  me := tp_auth(p_id, p_pin);
  if not exists (select 1 from app_config where key = 'casino') then raise exception 'La tienda está cerrada'; end if;
  perform pg_advisory_xact_lock(724018, p_id);
  select * into s from shop_items where id = p_item;
  if not found then raise exception 'Eso no está en la tienda'; end if;
  if s.price > (select saldo from tp_pinitas() where player_id = p_id) then raise exception 'No te llegan las piñitas'; end if;
  if s.kind = 'broma' then
    if me.hidden then raise exception 'Modo pruebas no puede gastar bromas a gente de verdad'; end if;
    if p_target is null or p_target = p_id or not exists (select 1 from players where id = p_target and not hidden) then raise exception 'Elige a quién se la gastas'; end if;
    if (select count(*) from purchases where player_id = p_id and target is not null and created_at > now() - interval '24 hours') >= 3 then raise exception 'Máximo 3 bromas cada 24 horas'; end if;
    insert into purchases(player_id, item, price, target) values (p_id, s.id, s.price, p_target);
    perform tp_casino_aviso(p_target, '🤡 ¡Te han gastado una broma!', me.name || ' te ha dejado un regalito en la cara. Entra a verte.', 'broma');
  elsif s.kind = 'limpiar' then
    update purchases set cleared_at = now() where target = p_id and cleared_at is null and created_at > now() - interval '24 hours';
    if not found then raise exception 'No tienes nada que limpiarte'; end if;
    insert into purchases(player_id, item, price) values (p_id, s.id, s.price);
  else
    if exists (select 1 from purchases where player_id = p_id and item = s.id) then raise exception 'Eso ya lo tienes'; end if;
    insert into purchases(player_id, item, price) values (p_id, s.id, s.price);
    insert into worn(player_id, kind, item) values (p_id, s.kind, s.id) on conflict (player_id, kind) do update set item = excluded.item; -- se estrena puesto
  end if;
end $$;

create or replace function send_reto(p_id int, p_pin text, p_game text, p_to int, p_stake int, p_move text) returns void
language plpgsql security definer set search_path = public as $$
declare me players; mv text := coalesce(p_move, '');
begin
  me := tp_auth(p_id, p_pin);
  if not exists (select 1 from app_config where key = 'casino') then raise exception 'El casino está cerrado'; end if;
  if me.hidden then raise exception 'Modo pruebas no puede retar a gente de verdad'; end if;
  perform pg_advisory_xact_lock(724018, p_id);
  if p_to = p_id or (p_to is not null and not exists (select 1 from players where id = p_to and not hidden)) then raise exception 'Elige a quién retas'; end if;
  if not coalesce(case p_game when 'dado' then mv = '' when 'ppt' then mv ~ '^[pat]{3}$' when 'pares' then mv ~ '^[pn][0-5]$' when 'moneda' then mv ~ '^[cx]$' end, false) then raise exception 'Te falta elegir tu jugada'; end if;
  if (select count(*) from retos where player_a = p_id and status = 'open' and created_at > now() - interval '24 hours') >= 3 then raise exception 'Máximo 3 retos esperando respuesta'; end if;
  if p_stake is null or p_stake < 5 then raise exception 'Lo mínimo son 5 piñitas'; end if;
  if p_stake > (select saldo from tp_pinitas() where player_id = p_id) then raise exception 'No te llegan las piñitas'; end if;
  insert into retos(player_a, player_b, game, stake, move_a) values (p_id, p_to, p_game, p_stake, mv);
  if p_to is not null then
    perform tp_casino_aviso(p_to, '⚔️ ' || me.name || ' te reta', 'Se juega ' || p_stake || ' piñitas contigo a ' || case p_game when 'dado' then 'los dados' when 'ppt' then 'piedra, papel o tijera' when 'pares' then 'pares o nones' else 'cara o cruz' end || '. ¿Te atreves?', 'reto');
  end if;
end $$;

create or replace function play_reto(p_id int, p_pin text, p_reto bigint, p_move text) returns json
language plpgsql security definer set search_path = public as $$
declare me players; r retos; mv text := coalesce(p_move, ''); res jsonb := '{}'; win int; x int; y int; a1 int; a2 int; b1 int; b2 int;
begin
  me := tp_auth(p_id, p_pin);
  if me.hidden then raise exception 'Modo pruebas no puede jugar contra gente de verdad'; end if;
  perform pg_advisory_xact_lock(724018, p_id);
  select * into r from retos where id = p_reto for update;
  if not found or r.status <> 'open' or r.created_at <= now() - interval '24 hours' then raise exception 'Ese reto ya no está'; end if;
  if r.player_a = p_id or (r.player_b is not null and r.player_b <> p_id) then raise exception 'Ese reto no es para ti'; end if;
  if r.stake > (select saldo from tp_pinitas() where player_id = p_id) then raise exception 'No te llegan las piñitas'; end if;
  if not (case r.game when 'ppt' then mv ~ '^[pat]{3}$' when 'pares' then mv ~ '^[0-5]$' else mv = '' end) then raise exception 'Te falta elegir tu jugada'; end if;
  if r.game = 'dado' then
    loop -- con empate se vuelve a tirar
      a1 := 1 + floor(random() * 6); a2 := 1 + floor(random() * 6); b1 := 1 + floor(random() * 6); b2 := 1 + floor(random() * 6);
      exit when a1 + a2 <> b1 + b2;
    end loop;
    res := jsonb_build_object('a', jsonb_build_array(a1, a2), 'b', jsonb_build_array(b1, b2));
    win := case when a1 + a2 > b1 + b2 then r.player_a else p_id end;
  elsif r.game = 'ppt' then
    select count(*) filter (where m in ('pt','ap','ta')), count(*) filter (where m in ('tp','pa','at')) into x, y
      from (select substr(r.move_a, i, 1) || substr(mv, i, 1) as m from generate_series(1, 3) i) q;
    res := jsonb_build_object('a', x, 'b', y);
    win := case when x > y then r.player_a when y > x then p_id end;
  elsif r.game = 'pares' then
    x := substr(r.move_a, 2, 1)::int + mv::int; res := jsonb_build_object('suma', x);
    win := case when (x % 2 = 0) = (left(r.move_a, 1) = 'p') then r.player_a else p_id end;
  else
    res := jsonb_build_object('sale', case when random() < 0.5 then 'c' else 'x' end);
    win := case when res->>'sale' = r.move_a then r.player_a else p_id end;
  end if;
  update retos set player_b = p_id, move_b = mv, status = 'done', result = res, winner = win, done_at = now() where id = p_reto returning * into r;
  perform tp_casino_aviso(r.player_a, case when win is null then '🤝 ¡Empate!' when win = p_id then '💸 Has perdido el reto' else '🤑 ¡Has ganado el reto!' end,
    me.name || ' ha contestado a tu reto de ' || r.stake || ' piñitas. Entra a ver cómo ha sido.', 'reto-' || r.id);
  return tp_reto_json(r);
end $$;

-- Retirar el mío o rechazar el que me han mandado
create or replace function drop_reto(p_id int, p_pin text, p_reto bigint) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform tp_auth(p_id, p_pin);
  update retos set status = 'no', done_at = now() where id = p_reto and status = 'open' and p_id in (player_a, player_b);
  if not found then raise exception 'Ese reto ya no está'; end if;
end $$;

-- Ruleta europea: {"7": 5, "rojo": 20, …}. Paga 36 veces un número, 3 una docena y 2 el resto (con lo apostado dentro).
-- Topes para que nadie se funda todo de golpe: 100 por tirada, 10 por número y 20 tiradas al día.
create or replace function spin_ruleta(p_id int, p_pin text, p_bets jsonb) returns json
language plpgsql security definer set search_path = public as $$
declare k text; v int; n int := floor(random() * 37); tot int := 0; pays int := 0; rojos int[] := '{1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36}';
begin
  perform tp_auth(p_id, p_pin);
  if not exists (select 1 from app_config where key = 'casino') then raise exception 'El casino está cerrado'; end if;
  perform pg_advisory_xact_lock(724018, p_id);
  if (select count(*) from casino_mov where player_id = p_id and what = 'ruleta' and (created_at at time zone 'Europe/Madrid')::date = tp_today()) >= 20 then raise exception 'Se acabaron las 20 tiradas de hoy. ¡A la cama!'; end if;
  for k, v in select key, value::int from jsonb_each_text(p_bets) loop
    if v is null or v < 1 or not (k ~ '^([0-9]|[12][0-9]|3[0-6])$' or k in ('rojo','negro','par','impar','baja','alta','d1','d2','d3')) then raise exception 'Apuesta no válida'; end if;
    tot := tot + v;
    if k ~ '^[0-9]' then
      if v > 10 then raise exception 'Máximo 10 piñitas por número'; end if;
      if k::int = n then pays := pays + v * 36; end if;
    elsif n > 0 then
      if k like 'd_' then
        if (n + 11) / 12 = right(k, 1)::int then pays := pays + v * 3; end if;
      elsif (case k when 'rojo' then n = any(rojos) when 'negro' then n <> all(rojos) when 'par' then n % 2 = 0 when 'impar' then n % 2 = 1 when 'baja' then n <= 18 else n > 18 end) then pays := pays + v * 2;
      end if;
    end if;
  end loop;
  if tot < 5 then raise exception 'Lo mínimo son 5 piñitas'; end if;
  if tot > 100 then raise exception 'Máximo 100 piñitas por tirada'; end if;
  if tot > (select saldo from tp_pinitas() where player_id = p_id) then raise exception 'No te llegan las piñitas'; end if;
  insert into casino_mov(player_id, what, amount, detail) values (p_id, 'ruleta', pays - tot, jsonb_build_object('n', n, 'bets', p_bets));
  return json_build_object('n', n, 'stake', tot, 'pays', pays);
end $$;

-- p_item null = quitárselo
create or replace function wear_item(p_id int, p_pin text, p_kind text, p_item text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform tp_auth(p_id, p_pin);
  if p_item is null then delete from worn where player_id = p_id and kind = p_kind; return; end if;
  if not exists (select 1 from purchases c join shop_items s on s.id = c.item where c.player_id = p_id and c.item = p_item and s.kind = p_kind) then raise exception 'Eso no lo tienes'; end if;
  insert into worn(player_id, kind, item) values (p_id, p_kind, p_item) on conflict (player_id, kind) do update set item = excluded.item;
end $$;

revoke all on function tp_pinitas(), tp_cuotas(), tp_cuota_duelo(numeric, numeric), tp_pagar_apuestas(), tp_casino_al_dia(), tp_casino_poker(), tp_casino_dia(), tp_reto_json(retos), tp_casino_aviso(int, text, text, text) from public, anon, authenticated;
revoke all on function get_casino(int, text), place_bet(int, text, date, text, int, int, int, numeric), cancel_bet(int, text, bigint), buy_item(int, text, text, int), wear_item(int, text, text, text), send_reto(int, text, text, int, int, text), play_reto(int, text, bigint, text), drop_reto(int, text, bigint), spin_ruleta(int, text, jsonb) from public;
grant execute on function get_casino(int, text), place_bet(int, text, date, text, int, int, int, numeric), cancel_bet(int, text, bigint), buy_item(int, text, text, int), wear_item(int, text, text, text), send_reto(int, text, text, int, int, text), play_reto(int, text, bigint, text), drop_reto(int, text, bigint), spin_ruleta(int, text, jsonb) to anon, authenticated;
