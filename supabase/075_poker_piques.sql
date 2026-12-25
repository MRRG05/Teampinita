-- Más póker (Miguel, 25-dic: «está siendo el juego estrella de estas navidades»). No cambia las reglas del juego ni toca la liga.
--  - Dos mesas nuevas con la ciega más alta: la del Jamón (2 y 5), abierta, y la Gran Mesa del Marisco (5 y 10), bloqueada: se ve con un candado.
--    Se abre con: update poker_tables set bloqueada = false where id = 5; Las del Turrón y el Mazapán siguen igual: 1 y 2, de 20 a 200.
--  - En la Gran Mesa Piñita (la del 26) las ciegas suben solas hasta un tope: columnas escalones ([pequeña, grande, máximo para sentarse]) y cada (minutos de juego).
--    Solo cuenta el tiempo en que se reparte; tras una hora parada, vuelve al primer escalón. Para dejarla fija: update poker_tables set escalones = null, sb = 1, bb = 2, hasta = 200 where id = 3;
--  - Cada mesa dice con cuánto se entra (desde y hasta), como ya decía sus ciegas.
--  - Enseñar tus cartas al acabar una mano, aunque nadie te las haya pedido (el farol de toda la vida).
--  - Tirarle algo a alguien de la mesa: un tomate, un beso, una bola de nieve…
--  - Se guarda cómo acabó cada mano, solo con las cartas que se enseñaron, para el ranking del póker.
-- La app sin actualizar sigue funcionando igual: lo nuevo va en datos que no mira.
set local lock_timeout = '3s';
alter table poker_tables add column if not exists desde int not null default 20, add column if not exists hasta int not null default 200, add column if not exists bloqueada boolean not null default false,
  add column if not exists escalones jsonb, add column if not exists cada int not null default 10 check (cada > 0), add column if not exists jugado int not null default 0, add column if not exists repartida timestamptz; -- jugado: segundos de juego que lleva la mesa
insert into poker_tables(id, name, cap, secs, sb, bb, desde, hasta, bloqueada) values (4, 'Mesa del Jamón', 8, 30, 2, 5, 50, 400, false), (5, 'Gran Mesa del Marisco', 14, 20, 5, 10, 100, 500, true) on conflict (id) do nothing;
alter table poker_seats add column if not exists tiro jsonb, add column if not exists tiro_at timestamptz;
create table if not exists poker_manos (
  table_id int not null references poker_tables,
  hand int not null,
  at timestamptz not null default now(),
  bb int not null,
  fin jsonb not null, -- lo mismo que poker_tables.last
  primary key (table_id, hand)
);
create index if not exists poker_manos_at on poker_manos (at);
alter table poker_manos enable row level security;
revoke all on poker_manos from anon, authenticated;

-- Apunta cada mano al acabar. Si algo falla aquí, la partida sigue como si nada
create or replace function pk_apunta() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into poker_manos(table_id, hand, bb, fin) values (new.id, new.hand, new.bb, new.last) on conflict do nothing;
  return null;
exception when others then return null;
end $$;
create or replace trigger pk_apunta after update of stage on poker_tables for each row when (new.stage = 'show' and old.stage <> 'show') execute function pk_apunta();

-- Cuando se retiran todos, seis segundos en vez de cuatro: hay que poder enseñar el farol
do $$
declare f text := pg_get_functiondef('pk_fin(int,int)'::regprocedure); a text := 'case when n = 1 then 4 else 8 end';
begin
  if position('then 6 else 8 end' in f) > 0 then return; end if;
  if position(a in f) = 0 then raise exception 'La función pk_fin no es como se esperaba'; end if;
  execute replace(f, a, 'case when n = 1 then 6 else 8 end');
end $$;

-- Las ciegas que suben: se mira al repartir, nunca a mitad de mano. Si algo falla, se reparte con las que haya
create or replace function pk_sube(t_id int) returns void language plpgsql security definer set search_path = public as $$
declare t poker_tables; j int; e jsonb;
begin
  select * into t from poker_tables where id = t_id;
  if t.escalones is null then return; end if;
  j := case when t.repartida is null or t.repartida < now() - interval '1 hour' then 0 else t.jugado + least(180, extract(epoch from now() - t.repartida))::int end; -- una mano no pasa de tres minutos
  e := t.escalones->least(jsonb_array_length(t.escalones) - 1, j / (t.cada * 60));
  update poker_tables set jugado = j, repartida = now(), sb = (e->>0)::int, bb = (e->>1)::int, hasta = (e->>2)::int where id = t_id;
exception when others then return;
end $$;
do $$
declare f text := pg_get_functiondef('pk_deal(int)'::regprocedure); a text := '  select * into t from poker_tables where id = t_id;';
begin
  if position('pk_sube' in f) > 0 then return; end if;
  if position(a in f) = 0 then raise exception 'La función pk_deal no es como se esperaba'; end if;
  execute replace(f, a, '  perform pk_sube(t_id);' || chr(10) || a);
end $$;
-- Cuánto falta para la siguiente subida y a cuánto, o nada si la mesa es fija, ya está en el tope o no se está jugando
create or replace function pk_subida(t poker_tables) returns json language sql stable set search_path = public as $$
  select json_build_object('en', greatest(0, (n + 1) * t.cada * 60 - t.jugado - least(180, extract(epoch from now() - t.repartida)))::int, 'sb', t.escalones->(n + 1)->0, 'bb', t.escalones->(n + 1)->1)
    from (select t.jugado / (t.cada * 60) as n) x where t.escalones is not null and t.repartida > now() - interval '1 hour' and n + 1 < jsonb_array_length(t.escalones)
$$;
update poker_tables set escalones = '[[1,2,200],[2,4,300],[3,6,400],[5,10,500],[10,20,600]]', cada = 10 where id = 3 and escalones is null;

create or replace function get_poker(p_id int, p_pin text, p_table int) returns json language plpgsql volatile security definer set search_path = public as $$
declare me players; yo poker_seats; ids int[]; i int; r json;
begin
  me := tp_auth(p_id, p_pin);
  select * into yo from poker_seats where player_id = p_id;
  -- mesas con algo pendiente: un turno agotado, una mano que toca repartir o gente esperando
  select array_agg(t.id order by t.id) into ids from poker_tables t where (t.id = p_table or p_table = 0) and exists (select 1 from poker_seats where table_id = t.id)
    and case t.stage when 'wait' then true when 'show' then now() >= t.next_at else now() >= t.turn_ends + interval '1 second' end;
  if ids is not null or yo.seen_at < now() - interval '5 seconds' then
    perform 1 from poker_tables where id = any(ids) or id = yo.table_id order by id for update; -- primero la mesa y después el asiento
    update poker_seats set seen_at = now() where player_id = p_id;
    if ids is not null then foreach i in array ids loop perform pk_tick(i); end loop; end if;
  end if;
  if p_table = 0 then
    return json_build_object('saldo', (select saldo from tp_pinitas() where player_id = p_id),
      'mesas', (select json_agg(json_build_object('id', x.id, 'name', x.name, 'cap', x.cap, 'secs', x.secs, 'sb', x.sb, 'bb', x.bb, 'desde', x.desde, 'hasta', x.hasta, 'bloqueada', x.bloqueada, 'tope', case when x.escalones is not null then x.escalones->-1 end, 'gente', (select coalesce(json_agg(player_id order by seat), '[]'::json) from poker_seats where table_id = x.id)) order by x.bloqueada, x.cap desc, x.id)
        from poker_tables x where pk_abierta(x, me.hidden) or exists (select 1 from poker_seats where table_id = x.id)));
  end if;
  -- en una sola consulta, para que la mesa y los asientos sean del mismo instante
  select json_build_object('id', t.id, 'name', t.name, 'cap', t.cap, 'secs', t.secs, 'desde', t.desde, 'hasta', t.hasta, 'sube', pk_subida(t), 'sb', t.sb, 'bb', t.bb, 'stage', t.stage, 'hand', t.hand, 'board', t.board, 'button', t.button, 'turn', t.turn, 'cur', t.cur_bet, 'min', t.cur_bet + t.min_raise,
    'left', greatest(0, extract(epoch from t.turn_ends - now())), 'next', greatest(0, extract(epoch from t.next_at - now())), 'last', case when t.stage = 'show' then t.last end,
    'pot', (select coalesce(sum(put), 0) from poker_seats where table_id = t.id),
    'mesas', case when t.cap <= 8 then (select json_agg(json_build_object('id', x.id, 'name', x.name, 'gente', (select coalesce(json_agg(player_id order by seat), '[]'::json) from poker_seats where table_id = x.id)) order by x.id) from poker_tables x where x.cap <= 8) end,
    -- el saldo solo hace falta para recargar, o en la sala de la app sin actualizar
    'saldo', case when case when yo.table_id = t.id then exists (select 1 from poker_seats where player_id = p_id and stack < greatest(t.desde, 10 * t.bb)) else t.cap <= 8 end then (select saldo from tp_pinitas() where player_id = p_id) end,
    'avisable', t.called_at is null or t.called_at < now() - interval '1 hour',
    'seats', (select coalesce(json_agg(json_build_object('seat', s.seat, 'id', s.player_id, 'stack', s.stack, 'buyin', s.buyin, 'status', s.status, 'bet', s.bet, 'act', s.act, 'leaving', s.leaving, 'lejos', s.seen_at < now() - interval '15 seconds',
        'cards', case when s.player_id = p_id then s.cards end, 'say', case when s.say_at > now() - interval '6 seconds' then s.say end,
        'tiro', case when s.tiro_at > now() - interval '6 seconds' then s.tiro end) order by s.seat), '[]'::json) from poker_seats s where s.table_id = t.id))
    into r from poker_tables t where t.id = p_table;
  if r is null then raise exception 'Esa mesa no existe'; end if;
  return r;
end $$;

create or replace function poker_sit(p_id int, p_pin text, p_table int, p_amount int) returns void language plpgsql security definer set search_path = public as $$
declare me players; t poker_tables; s poker_seats; f int;
begin
  me := tp_auth(p_id, p_pin);
  if not exists (select 1 from app_config where key = 'poker') then raise exception 'La sala de póker está cerrada'; end if;
  if me.hidden then raise exception 'Modo pruebas solo puede mirar'; end if;
  select * into t from poker_tables where id = p_table for update;
  if not found then raise exception 'Esa mesa no existe'; end if;
  perform pg_advisory_xact_lock(724018, p_id);
  if p_amount is null or p_amount > (select saldo from tp_pinitas() where player_id = p_id) then raise exception 'No te llegan las piñitas'; end if;
  select * into s from poker_seats where player_id = p_id;
  if found then
    if s.table_id <> p_table then raise exception 'Ya estás en otra mesa'; end if;
    if s.status in ('in','allin') and t.stage not in ('wait','show') then raise exception 'Espera a que acabe la mano'; end if;
    if p_amount < 1 or s.stack + p_amount not between t.desde and t.hasta then raise exception 'En la mesa se puede tener de % a % al recargar', t.desde, t.hasta; end if;
    update poker_seats set stack = stack + p_amount, buyin = buyin + p_amount, leaving = false, misses = 0, seen_at = now() where player_id = p_id;
    return;
  end if;
  if t.bloqueada then raise exception 'Esa mesa todavía está bloqueada'; end if;
  if not pk_abierta(t, false) then raise exception 'Esa mesa no está abierta'; end if;
  if p_amount not between t.desde and t.hasta then raise exception 'Se entra con entre % y % piñitas', t.desde, t.hasta; end if;
  select x into f from unnest(case when t.cap > 8 then array[1,8,5,12,3,10,7,14,2,9,6,13,4,11] else array[1,5,3,7,2,6,4,8] end) with ordinality u(x, o) where not exists (select 1 from poker_seats where table_id = p_table and seat = x) order by o limit 1;
  if f is null then raise exception 'La mesa está llena'; end if;
  insert into poker_seats(table_id, seat, player_id, stack, buyin) values (p_table, f, p_id, p_amount, p_amount);
end $$;

-- Enseñar mis cartas mientras se ve el final de la mano. Van aparte de las del reparto (last.ensena), que quien se retiró no puede ganar
create or replace function poker_ensena(p_id int, p_pin text, p_hand int) returns void language plpgsql security definer set search_path = public as $$
declare t poker_tables; s poker_seats; l jsonb;
begin
  perform tp_auth(p_id, p_pin);
  select t2.* into t from poker_tables t2 where t2.id = (select table_id from poker_seats where player_id = p_id) for update;
  select * into s from poker_seats where player_id = p_id;
  if t.id is null or t.stage <> 'show' or t.hand <> p_hand or s.cards is null or s.status = 'out' then raise exception 'Ya se han recogido las cartas'; end if;
  if t.last->'ensena' ? s.seat::text or exists (select 1 from jsonb_array_elements(t.last->'seats') x where (x->>'seat')::int = s.seat and jsonb_typeof(x->'cards') = 'array') then return; end if;
  l := t.last || jsonb_build_object('ensena', coalesce(t.last->'ensena', '{}') || jsonb_build_object(s.seat::text, jsonb_build_object('id', p_id, 'cards', s.cards)));
  -- la primera vez se da tiempo a verlas; las siguientes ya no alargan la espera
  update poker_tables set last = l, next_at = case when t.last ? 'ensena' then next_at else greatest(next_at, now() + interval '4.5 seconds') end where id = t.id;
  update poker_manos set fin = l where table_id = t.id and hand = t.hand;
end $$;

create or replace function poker_tira(p_id int, p_pin text, p_seat int, p_what text) returns void language plpgsql security definer set search_path = public as $$
declare s poker_seats;
begin
  perform tp_auth(p_id, p_pin);
  select * into s from poker_seats where player_id = p_id;
  if s.player_id is null then raise exception 'Siéntate primero'; end if;
  if p_what is null or p_what not in ('tomate','nieve','beso','brindis','pina','carbon') then raise exception 'Eso no se puede tirar'; end if;
  if p_seat = s.seat or not exists (select 1 from poker_seats where table_id = s.table_id and seat = p_seat) then raise exception 'Ahí ya no hay nadie'; end if;
  if s.tiro_at > now() - interval '2 seconds' then raise exception 'Espera, que te embalas'; end if;
  update poker_seats set tiro = jsonb_build_object('a', p_seat, 'k', p_what, 'n', coalesce((tiro->>'n')::int, 0) + 1), tiro_at = now() where player_id = p_id;
end $$;

-- Quién gana más al póker. Se pide solo al abrirlo. El día va de seis a seis de la mañana, como en el blackjack.
-- Lo ganado desde el primer día sale de casino_mov (y de lo que se lleve en la mesa); las manos se cuentan desde esta migración
create or replace function get_poker_marca(p_id int, p_pin text) returns json language plpgsql stable security definer set search_path = public set jit = off as $$
declare d0 timestamptz := (date_trunc('day', now() at time zone 'Europe/Madrid' - interval '6 hours') + interval '6 hours') at time zone 'Europe/Madrid';
begin
  perform tp_auth(p_id, p_pin);
  return (
    with x as (select (s->>'id')::int as id, (s->>'net')::int as net, (s->>'win')::int as win, m.at >= d0 as hoy,
        (m.fin->>'solo')::boolean and (s->>'win')::int > 0 and jsonb_array_length(m.fin->'board') >= 3 and jsonb_typeof(m.fin->'ensena'->(s->>'seat')->'cards') = 'array'
          and pk_rank((select array_agg(c::int) from jsonb_array_elements_text((m.fin->'ensena'->(s->>'seat')->'cards') || (m.fin->'board')) c)) < 1000000 as farol
      from poker_manos m, jsonb_array_elements(m.fin->'seats') s),
    a as (select id, count(*) as manos, count(*) filter (where net > 0) as ganadas, max(net) filter (where net > 0) as bote, count(*) filter (where farol) as faroles, coalesce(sum(net) filter (where hoy), 0) as hoy from x group by id),
    n as (select id, sum(v) as neto from (
      select player_id as id, amount as v from casino_mov where what = 'poker'
      union all select k.player_id, k.stack - k.buyin + case when t.stage in ('wait','show') then 0 else k.put end from poker_seats k join poker_tables t on t.id = k.table_id) z group by id)
    select coalesce(json_agg(json_build_object('id', p.id, 'neto', coalesce(n.neto, 0), 'hoy', coalesce(a.hoy, 0), 'manos', coalesce(a.manos, 0), 'ganadas', coalesce(a.ganadas, 0), 'bote', a.bote, 'faroles', coalesce(a.faroles, 0)) order by coalesce(n.neto, 0) desc, p.id), '[]'::json)
      from players p left join a on a.id = p.id left join n on n.id = p.id where not p.hidden and (a.id is not null or n.id is not null));
end $$;

revoke all on function pk_apunta(), pk_sube(int), pk_subida(poker_tables) from public, anon, authenticated;
revoke all on function poker_ensena(int, text, int), poker_tira(int, text, int, text), get_poker_marca(int, text) from public;
grant execute on function poker_ensena(int, text, int), poker_tira(int, text, int, text), get_poker_marca(int, text) to anon, authenticated;
