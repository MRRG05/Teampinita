-- Gran Mesa Piñita: una mesa de póker para los 14 a la vez (Miguel, 24-dic: «una mesa más grande para el poker especial para ese día», el 26).
--  - Cada mesa tiene ahora sus plazas, sus segundos por turno y, si hace falta, cuándo abre y cuándo cierra. Las dos de siempre siguen igual.
--  - Con tanta gente mirando a la vez, get_poker solo bloquea la mesa cuando hay algo que mover y solo calcula el saldo cuando se va a enseñar.
-- Para cambiar la hora: update poker_tables set abre = '…' where id = 3. Antes, solo la ve «Modo pruebas».
set local lock_timeout = '3s'; -- si algo está ocupado, que falle la migración y no la app
alter table poker_tables add column if not exists cap int not null default 8, add column if not exists secs int not null default 30, add column if not exists abre timestamptz, add column if not exists cierra timestamptz;
alter table poker_seats drop constraint if exists poker_seats_seat_check;
alter table poker_seats add constraint poker_seats_seat_check check (seat between 1 and 14);
insert into poker_tables(id, name, cap, secs, abre, cierra) values (3, 'Gran Mesa Piñita', 14, 20, '2026-12-26 11:00 Europe/Madrid', '2026-12-27 06:00 Europe/Madrid') on conflict (id) do nothing;

create or replace function pk_abierta(t poker_tables, p_hidden boolean) returns boolean language sql stable as $$
  select (coalesce(now() >= t.abre, true) or p_hidden) and coalesce(now() < t.cierra, true)
$$;

create or replace function pk_after(p_from int, p_seats int[]) returns int language sql immutable as $$
  select x from unnest(p_seats) x order by (x - p_from + 99) % 100 limit 1
$$;
create or replace function pk_turno(t_id int, p_seat int) returns void language sql security definer set search_path = public as $$
  update poker_tables set turn = p_seat, turn_ends = now() + case when (select seen_at < now() - interval '15 seconds' from poker_seats where table_id = t_id and seat = p_seat) then interval '8 seconds' else make_interval(secs => secs) end where id = t_id
$$;
do $$
declare f text := pg_get_functiondef('pk_fin(int,int)'::regprocedure); a text := '(seat - t.button + 7) % 8';
begin
  if position('% 100' in f) = 0 then
    if position(a in f) = 0 then raise exception 'La función pk_fin no es como se esperaba'; end if;
    execute replace(f, a, '(seat - t.button + 99) % 100');
  end if;
  f := pg_get_functiondef('pk_tick(int)'::regprocedure); a := 'leaving = leaving or misses >= 1';
  if position('t.cap' in f) = 0 then
    if position(a in f) = 0 then raise exception 'La función pk_tick no es como se esperaba'; end if;
    execute replace(f, a, 'leaving = leaving or misses >= case when t.cap > 8 then 2 else 1 end'); -- en la grande, con turnos cortos, a la tercera
  end if;
end $$;

-- p_table = 0: solo la lista de mesas y mi saldo (la sala). Las mesas 1 y 2 siguen trayendo su lista para quien tenga la app sin actualizar.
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
      'mesas', (select json_agg(json_build_object('id', x.id, 'name', x.name, 'cap', x.cap, 'secs', x.secs, 'gente', (select coalesce(json_agg(player_id order by seat), '[]'::json) from poker_seats where table_id = x.id)) order by x.cap desc, x.id)
        from poker_tables x where pk_abierta(x, me.hidden) or exists (select 1 from poker_seats where table_id = x.id)));
  end if;
  -- en una sola consulta, para que la mesa y los asientos sean del mismo instante
  select json_build_object('id', t.id, 'name', t.name, 'cap', t.cap, 'secs', t.secs, 'sb', t.sb, 'bb', t.bb, 'stage', t.stage, 'hand', t.hand, 'board', t.board, 'button', t.button, 'turn', t.turn, 'cur', t.cur_bet, 'min', t.cur_bet + t.min_raise,
    'left', greatest(0, extract(epoch from t.turn_ends - now())), 'next', greatest(0, extract(epoch from t.next_at - now())), 'last', case when t.stage = 'show' then t.last end,
    'pot', (select coalesce(sum(put), 0) from poker_seats where table_id = t.id),
    'mesas', case when t.cap <= 8 then (select json_agg(json_build_object('id', x.id, 'name', x.name, 'gente', (select coalesce(json_agg(player_id order by seat), '[]'::json) from poker_seats where table_id = x.id)) order by x.id) from poker_tables x where x.cap <= 8) end,
    -- el saldo solo hace falta para recargar, o en la sala de la app sin actualizar
    'saldo', case when case when yo.table_id = t.id then exists (select 1 from poker_seats where player_id = p_id and stack < 20) else t.cap <= 8 end then (select saldo from tp_pinitas() where player_id = p_id) end,
    'avisable', t.called_at is null or t.called_at < now() - interval '1 hour',
    'seats', (select coalesce(json_agg(json_build_object('seat', s.seat, 'id', s.player_id, 'stack', s.stack, 'buyin', s.buyin, 'status', s.status, 'bet', s.bet, 'act', s.act, 'leaving', s.leaving, 'lejos', s.seen_at < now() - interval '15 seconds',
        'cards', case when s.player_id = p_id then s.cards end, 'say', case when s.say_at > now() - interval '6 seconds' then s.say end) order by s.seat), '[]'::json) from poker_seats s where s.table_id = t.id))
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
    if p_amount < 1 or s.stack + p_amount not between 20 and 200 then raise exception 'En la mesa se puede tener de 20 a 200 al recargar'; end if;
    update poker_seats set stack = stack + p_amount, buyin = buyin + p_amount, leaving = false, misses = 0, seen_at = now() where player_id = p_id;
    return;
  end if;
  if not pk_abierta(t, false) then raise exception 'Esa mesa no está abierta'; end if;
  if p_amount not between 20 and 200 then raise exception 'Se entra con entre 20 y 200 piñitas'; end if;
  select x into f from unnest(case when t.cap > 8 then array[1,8,5,12,3,10,7,14,2,9,6,13,4,11] else array[1,5,3,7,2,6,4,8] end) with ordinality u(x, o) where not exists (select 1 from poker_seats where table_id = p_table and seat = x) order by o limit 1;
  if f is null then raise exception 'La mesa está llena'; end if;
  insert into poker_seats(table_id, seat, player_id, stack, buyin) values (p_table, f, p_id, p_amount, p_amount);
end $$;

revoke all on function pk_abierta(poker_tables, boolean), pk_after(int, int[]), pk_turno(int, int) from public, anon, authenticated;
