-- Sala de póker: Texas Hold'em sin límite, en directo, con las piñitas de la 017. No toca nada de la liga.
-- La baraja y las cartas tapadas no salen nunca del servidor. No hay procesos de fondo: las mesas avanzan (tiempos, manos nuevas,
-- gente que se ha ido) cuando alguien las mira. Se enciende con: insert into app_config values ('poker', '1');
create table if not exists poker_tables (
  id int primary key,
  name text not null,
  sb int not null default 1,
  bb int not null default 2,
  stage text not null default 'wait' check (stage in ('wait','pre','flop','turn','river','show')),
  hand int not null default 0,
  deck int[] not null default '{}', -- secreta
  board int[] not null default '{}',
  button int,
  turn int,
  turn_ends timestamptz,
  cur_bet int not null default 0,
  min_raise int not null default 0,
  last jsonb, -- cómo acabó la última mano (solo con las cartas que se enseñaron)
  next_at timestamptz,
  called_at timestamptz -- último aviso al grupo
);
create table if not exists poker_seats (
  table_id int not null references poker_tables on delete cascade,
  seat int not null check (seat between 1 and 8),
  player_id int not null unique references players on delete cascade,
  stack int not null check (stack >= 0),
  buyin int not null, -- lo que ha puesto de su saldo; al levantarse se apunta la diferencia en casino_mov
  status text not null default 'out' check (status in ('in','allin','fold','out')),
  cards int[],
  bet int not null default 0, -- en esta ronda
  put int not null default 0, -- en toda la mano
  acted boolean not null default false,
  act text, -- lo último que ha hecho
  leaving boolean not null default false,
  misses int not null default 0,
  seen_at timestamptz not null default now(),
  say text,
  say_at timestamptz,
  primary key (table_id, seat)
);
alter table poker_tables enable row level security;
alter table poker_seats enable row level security;
revoke all on poker_tables, poker_seats from anon, authenticated;
insert into poker_tables(id, name) values (1, 'Mesa del Turrón'), (2, 'Mesa del Mazapán') on conflict (id) do nothing;

-- Saldo: igual que en la 017, apartando además lo que se tiene en una mesa de póker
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
       + coalesce((select sum(stake) from retos r where r.player_a = p.id and status = 'open' and r.created_at > now() - interval '24 hours'), 0)
       + coalesce((select sum(buyin) from poker_seats k where k.player_id = p.id), 0))::int as en_juego
    from players p)
  select id, paga, juegos, trivial, apuestas, retos, mesas, gastado, en_juego, 100 + paga + juegos + trivial + apuestas + retos + mesas - gastado - en_juego from x
$$;

-- Valor de la mejor mano de 5 entre 5, 6 o 7 cartas; a más, mejor. Carta = palo * 13 + número (0 = dos … 12 = as).
-- Categoría: 8 escalera de color, 7 póker, 6 full, 5 color, 4 escalera, 3 trío, 2 doble pareja, 1 pareja, 0 carta alta.
create or replace function pk_straight(r int[]) returns int language sql immutable as $$
  select max(h) from generate_series(3, 12) h where not exists (select 1 from generate_series(h - 4, h) k where not ((case when k < 0 then 12 else k end) = any(r)))
$$;
create or replace function pk_rank(c int[]) returns int language plpgsql immutable set search_path = public as $$
declare rs int[]; ns int[]; fl int[]; s int; cat int; k int[];
begin
  select array_agg(r order by n desc, r desc), array_agg(n order by n desc, r desc) into rs, ns from (select x % 13 as r, count(*)::int as n from unnest(c) x group by 1) q;
  select array_agg(x % 13 order by x % 13 desc) into fl from unnest(c) x group by x / 13 having count(*) >= 5;
  if fl is not null then s := pk_straight(fl); if s is not null then return 8 * 1000000 + s; end if; end if;
  if ns[1] = 4 then cat := 7; k := array[rs[1], (select max(x) from unnest(rs[2:]) x)];
  elsif ns[1] = 3 and coalesce(ns[2], 0) >= 2 then cat := 6; k := array[rs[1], (select max(rs[i]) from generate_subscripts(rs, 1) i where i > 1 and ns[i] >= 2)];
  elsif fl is not null then cat := 5; k := fl[1:5];
  else
    s := pk_straight(rs);
    if s is not null then cat := 4; k := array[s];
    elsif ns[1] = 3 then cat := 3; k := rs[1:3];
    elsif ns[1] = 2 and coalesce(ns[2], 0) = 2 then cat := 2; k := array[rs[1], rs[2], (select max(x) from unnest(rs[3:]) x)];
    elsif ns[1] = 2 then cat := 1; k := rs[1:4];
    else cat := 0; k := rs[1:5]; end if;
  end if;
  s := 0;
  for i in 1..5 loop s := s * 13 + coalesce(k[i], 0); end loop; -- 13^5 = 371.293, cabe de sobra bajo el millón
  return cat * 1000000 + s;
end $$;

-- Siguiente asiento en el sentido de la mesa entre los que se pasan
create or replace function pk_after(p_from int, p_seats int[]) returns int language sql immutable as $$
  select x from unnest(p_seats) x order by (x - p_from + 7) % 8 limit 1
$$;

-- Levanta a alguien de la mesa: se apunta lo ganado o perdido y vuelve a tener sus piñitas
create or replace function pk_cash(p_player int) returns void language plpgsql security definer set search_path = public as $$
declare s poker_seats;
begin
  delete from poker_seats where player_id = p_player returning * into s;
  if found and s.stack <> s.buyin then insert into casino_mov(player_id, what, amount) values (p_player, 'poker', s.stack - s.buyin); end if;
end $$;

create or replace function pk_turno(t_id int, p_seat int) returns void language sql security definer set search_path = public as $$
  update poker_tables set turn = p_seat, turn_ends = now() + case when (select seen_at < now() - interval '15 seconds' from poker_seats where table_id = t_id and seat = p_seat) then interval '8 seconds' else interval '30 seconds' end where id = t_id
$$;

-- Reparte el bote. Con todos a la vista, botes laterales incluidos; si solo queda uno, se lo lleva sin enseñar.
-- p_seguidas: cartas que se han destapado de golpe (todos con todo dentro), para dar tiempo a verlas.
create or replace function pk_fin(t_id int, p_seguidas int) returns void language plpgsql security definer set search_path = public as $$
declare t poker_tables; live int[]; lv int; prev int := 0; pot int; tot int; w int[]; best int; x int; i int; win jsonb := '{}'; topw int[]; n int;
begin
  select * into t from poker_tables where id = t_id;
  select array_agg(seat), sum(put) filter (where true) into live, tot from poker_seats where table_id = t_id and status in ('in','allin');
  select sum(put) into tot from poker_seats where table_id = t_id;
  n := cardinality(live);
  if n = 1 then
    win := jsonb_build_object(live[1], tot);
  else
    for lv in select distinct put from poker_seats where table_id = t_id and seat = any(live) order by put loop
      select sum(least(put, lv) - least(put, prev)) into pot from poker_seats where table_id = t_id;
      select max(pk_rank(cards || t.board)) into best from poker_seats where table_id = t_id and seat = any(live) and put >= lv;
      select array_agg(seat order by (seat - t.button + 7) % 8) into w from poker_seats where table_id = t_id and seat = any(live) and put >= lv and pk_rank(cards || t.board) = best;
      i := 0;
      foreach x in array w loop
        win := jsonb_set(win, array[x::text], to_jsonb(coalesce((win->>x::text)::int, 0) + pot / cardinality(w) + case when i < pot % cardinality(w) then 1 else 0 end)); i := i + 1;
      end loop;
      tot := tot - pot; prev := lv; topw := w;
    end loop;
    if tot > 0 then win := jsonb_set(win, array[topw[1]::text], to_jsonb((win->>topw[1]::text)::int + tot)); end if; -- lo que puso de más quien se retiró
  end if;
  update poker_seats set stack = stack + (win->>seat::text)::int where table_id = t_id and win ? seat::text;
  update poker_tables set stage = 'show', turn = null, turn_ends = null, next_at = now() + make_interval(secs => case when n = 1 then 4 else 8 end + 1.3 * p_seguidas), last = jsonb_build_object('hand', t.hand, 'board', t.board, 'seguidas', p_seguidas, 'solo', n = 1,
    'seats', (select jsonb_agg(jsonb_build_object('seat', seat, 'id', player_id, 'win', coalesce((win->>seat::text)::int, 0), 'net', coalesce((win->>seat::text)::int, 0) - put,
        'cards', case when n > 1 and seat = any(live) then cards end, 'rank', case when n > 1 and seat = any(live) then pk_rank(cards || t.board) / 1000000 end) order by seat) from poker_seats where table_id = t_id and put > 0)) where id = t_id;
end $$;

-- Después de cada jugada: ¿sigue hablando alguien, se destapan cartas o se acaba la mano?
create or replace function pk_next(t_id int) returns void language plpgsql security definer set search_path = public as $$
declare t poker_tables; ins int[]; pend int[]; nlive int; seguidas int := 0; k int;
begin
  loop
    select * into t from poker_tables where id = t_id;
    select count(*) filter (where status in ('in','allin')), array_agg(seat) filter (where status = 'in'), array_agg(seat) filter (where status = 'in' and (not acted or bet < t.cur_bet)) into nlive, ins, pend from poker_seats where table_id = t_id;
    if nlive <= 1 then perform pk_fin(t_id, 0); return; end if;
    -- si solo queda uno con fichas y ya ha igualado, no tiene con quién apostar
    if cardinality(ins) = 1 and not exists (select 1 from poker_seats where table_id = t_id and seat = ins[1] and bet < t.cur_bet) then pend := null; end if;
    if pend is not null then perform pk_turno(t_id, pk_after(t.turn, pend)); return; end if;
    if t.stage = 'river' then perform pk_fin(t_id, seguidas); return; end if;
    k := case when t.stage = 'pre' then 3 else 1 end;
    update poker_seats set bet = 0, acted = false, act = case when status = 'in' then null else act end where table_id = t_id;
    update poker_tables set board = board || deck[1:k], deck = deck[k + 1:], stage = case stage when 'pre' then 'flop' when 'flop' then 'turn' else 'river' end, cur_bet = 0, min_raise = bb, turn = button where id = t_id;
    if coalesce(cardinality(ins), 0) <= 1 then
      seguidas := seguidas + 1;
      update poker_seats set acted = true where table_id = t_id;
    end if;
  end loop;
end $$;

-- fold | check | call | raise (p_to = hasta cuánto sube su apuesta de la ronda)
create or replace function pk_act(t_id int, p_seat int, p_act text, p_to int) returns void language plpgsql security definer set search_path = public as $$
declare t poker_tables; s poker_seats; pay int;
begin
  select * into t from poker_tables where id = t_id;
  select * into s from poker_seats where table_id = t_id and seat = p_seat;
  if p_act = 'fold' then update poker_seats set status = 'fold', act = 'fold' where table_id = t_id and seat = p_seat;
  elsif p_act = 'check' then
    if s.bet < t.cur_bet then raise exception 'Hay una apuesta: iguala, sube o retírate'; end if;
    update poker_seats set acted = true, act = 'check' where table_id = t_id and seat = p_seat;
  elsif p_act = 'call' then
    pay := least(s.stack, t.cur_bet - s.bet);
    if pay <= 0 then raise exception 'No hay nada que igualar'; end if;
    update poker_seats set stack = stack - pay, bet = bet + pay, put = put + pay, acted = true, act = case when stack = pay then 'allin' else 'call' end, status = case when stack = pay then 'allin' else 'in' end where table_id = t_id and seat = p_seat;
  elsif p_act = 'raise' then
    pay := p_to - s.bet;
    if p_to is null or p_to <= t.cur_bet or pay > s.stack then raise exception 'Esa subida no vale'; end if;
    if p_to < t.cur_bet + t.min_raise and pay < s.stack then raise exception 'Tienes que subir al menos hasta %', t.cur_bet + t.min_raise; end if;
    update poker_tables set min_raise = greatest(min_raise, p_to - cur_bet), cur_bet = p_to where id = t_id;
    update poker_seats set acted = false where table_id = t_id and seat <> p_seat;
    update poker_seats set stack = stack - pay, bet = p_to, put = put + pay, acted = true, act = case when stack = pay then 'allin' when t.cur_bet = 0 then 'bet' else 'raise' end, status = case when stack = pay then 'allin' else 'in' end where table_id = t_id and seat = p_seat;
  else raise exception 'Jugada no válida'; end if;
  perform pk_next(t_id);
end $$;

create or replace function pk_deal(t_id int) returns void language plpgsql security definer set search_path = public as $$
declare t poker_tables; ss int[]; b int; s1 int; s2 int; d int[]; x int; i int := 0;
begin
  select * into t from poker_tables where id = t_id;
  select array_agg(seat) into ss from poker_seats where table_id = t_id and stack > 0 and not leaving;
  b := pk_after(coalesce(t.button, 0), ss);
  s1 := case when cardinality(ss) = 2 then b else pk_after(b, ss) end; s2 := pk_after(s1, ss); -- de dos en dos, quien reparte pone la pequeña
  select array_agg(c order by gen_random_uuid()) into d from generate_series(0, 51) c;
  update poker_seats set cards = null, bet = 0, put = 0, acted = false, act = null, status = 'out' where table_id = t_id;
  foreach x in array ss loop update poker_seats set cards = array[d[2 * i + 1], d[2 * i + 2]], status = 'in' where table_id = t_id and seat = x; i := i + 1; end loop;
  update poker_seats set stack = stack - v, bet = v, put = v, status = case when stack = v then 'allin' else 'in' end, act = q
    from (select seat as st, least(stack, case when seat = s1 then t.sb else t.bb end) as v, case when seat = s1 then 'sb' else 'bb' end as q from poker_seats where table_id = t_id and seat in (s1, s2)) z where table_id = t_id and seat = z.st;
  update poker_tables set stage = 'pre', hand = hand + 1, deck = d[2 * i + 1:], board = '{}', button = b, turn = s2, cur_bet = bb, min_raise = bb, next_at = null where id = t_id;
  perform pk_next(t_id);
end $$;

-- Pone la mesa al día: turnos agotados, gente que se ha ido, mano siguiente
create or replace function pk_tick(t_id int) returns void language plpgsql security definer set search_path = public as $$
declare t poker_tables; s poker_seats; p int;
begin
  select * into t from poker_tables where id = t_id for update;
  if t.stage in ('pre','flop','turn','river') then
    if now() < t.turn_ends + interval '1 second' then return; end if;
    select * into s from poker_seats where table_id = t_id and seat = t.turn;
    update poker_seats set misses = misses + 1, leaving = leaving or misses >= 1 where table_id = t_id and seat = t.turn; -- a la segunda, se levanta
    perform pk_act(t_id, t.turn, case when s.bet < t.cur_bet or s.leaving then 'fold' else 'check' end, null);
    return;
  end if;
  if t.stage = 'show' and now() < t.next_at then return; end if;
  -- entre manos: fuera quien se va, quien lleva un rato sin aparecer y quien no ha vuelto a poner piñitas
  for p in select player_id from poker_seats where table_id = t_id and (leaving or seen_at < now() - (case when stack = 0 then interval '20 seconds' else interval '60 seconds' end) or (stack = 0 and t.next_at < now() - interval '45 seconds')) loop perform pk_cash(p); end loop;
  if (select count(*) from poker_seats where table_id = t_id and stack > 0) >= 2 then perform pk_deal(t_id);
  elsif t.stage <> 'wait' then
    update poker_seats set cards = null, bet = 0, put = 0, act = null, status = 'out' where table_id = t_id;
    update poker_tables set stage = 'wait', board = '{}', deck = '{}', turn = null, next_at = coalesce(next_at, now()) where id = t_id;
  end if;
end $$;
create or replace function tp_casino_al_dia() returns void language plpgsql volatile security definer set search_path = public as $$
declare i int;
begin
  perform tp_pagar_apuestas();
  for i in select t.id from poker_tables t where exists (select 1 from poker_seats where table_id = t.id) order by t.id loop perform pk_tick(i); end loop;
end $$;
create or replace function tp_casino_poker() returns json language sql stable security definer set search_path = public as $$
  select case when exists (select 1 from app_config where key = 'poker') then (select coalesce(json_agg(player_id), '[]'::json) from poker_seats) end
$$;

-- Lo que ve cada uno: sus cartas, y las de los demás solo si se han enseñado
create or replace function get_poker(p_id int, p_pin text, p_table int) returns json language plpgsql volatile security definer set search_path = public as $$
declare t poker_tables;
begin
  perform tp_auth(p_id, p_pin);
  update poker_seats set seen_at = now() where player_id = p_id and seen_at < now() - interval '4 seconds';
  if exists (select 1 from poker_seats where table_id = p_table) then perform pk_tick(p_table); end if;
  select * into t from poker_tables where id = p_table;
  if not found then raise exception 'Esa mesa no existe'; end if;
  return json_build_object('id', t.id, 'name', t.name, 'sb', t.sb, 'bb', t.bb, 'stage', t.stage, 'hand', t.hand, 'board', t.board, 'button', t.button, 'turn', t.turn, 'cur', t.cur_bet, 'min', t.cur_bet + t.min_raise,
    'left', greatest(0, extract(epoch from t.turn_ends - now())), 'next', greatest(0, extract(epoch from t.next_at - now())), 'last', case when t.stage = 'show' then t.last end,
    'pot', (select coalesce(sum(put), 0) from poker_seats where table_id = t.id),
    'mesas', (select json_agg(json_build_object('id', x.id, 'name', x.name, 'gente', (select coalesce(json_agg(player_id order by seat), '[]'::json) from poker_seats where table_id = x.id)) order by x.id) from poker_tables x),
    'saldo', (select saldo from tp_pinitas() where player_id = p_id),
    'avisable', t.called_at is null or t.called_at < now() - interval '1 hour',
    'seats', (select coalesce(json_agg(json_build_object('seat', s.seat, 'id', s.player_id, 'stack', s.stack, 'buyin', s.buyin, 'status', s.status, 'bet', s.bet, 'act', s.act, 'leaving', s.leaving, 'lejos', s.seen_at < now() - interval '15 seconds',
        'cards', case when s.player_id = p_id then s.cards end, 'say', case when s.say_at > now() - interval '6 seconds' then s.say end) order by s.seat), '[]'::json) from poker_seats s where s.table_id = t.id));
end $$;

-- Sentarse, o recargar entre manos. De 20 a 200 piñitas.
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
    if s.table_id <> p_table then raise exception 'Ya estás en la otra mesa'; end if;
    if s.status in ('in','allin') and t.stage not in ('wait','show') then raise exception 'Espera a que acabe la mano'; end if;
    if p_amount < 1 or s.stack + p_amount not between 20 and 200 then raise exception 'En la mesa se puede tener de 20 a 200 al recargar'; end if;
    update poker_seats set stack = stack + p_amount, buyin = buyin + p_amount, leaving = false, misses = 0, seen_at = now() where player_id = p_id;
    return;
  end if;
  if p_amount not between 20 and 200 then raise exception 'Se entra con entre 20 y 200 piñitas'; end if;
  select x into f from unnest(array[1,5,3,7,2,6,4,8]) with ordinality u(x, o) where not exists (select 1 from poker_seats where table_id = p_table and seat = x) order by o limit 1;
  if f is null then raise exception 'La mesa está llena'; end if;
  insert into poker_seats(table_id, seat, player_id, stack, buyin) values (p_table, f, p_id, p_amount, p_amount);
end $$;

create or replace function poker_act(p_id int, p_pin text, p_hand int, p_act text, p_to int default null) returns void language plpgsql security definer set search_path = public as $$
declare t poker_tables; s poker_seats;
begin
  perform tp_auth(p_id, p_pin);
  select t2.* into t from poker_tables t2 where t2.id = (select table_id from poker_seats where player_id = p_id) for update;
  select * into s from poker_seats where player_id = p_id;
  if t.id is null or t.stage in ('wait','show') or t.hand <> p_hand or t.turn is distinct from s.seat then raise exception 'Ahora no te toca'; end if;
  update poker_seats set misses = 0, seen_at = now() where player_id = p_id;
  perform pk_act(t.id, s.seat, p_act, p_to);
end $$;

-- Levantarse: entre manos, al momento; en plena mano, se retira y se va al acabar
create or replace function poker_leave(p_id int, p_pin text) returns void language plpgsql security definer set search_path = public as $$
declare t poker_tables; s poker_seats;
begin
  perform tp_auth(p_id, p_pin);
  select t2.* into t from poker_tables t2 where t2.id = (select table_id from poker_seats where player_id = p_id) for update;
  select * into s from poker_seats where player_id = p_id;
  if s.player_id is null then return; end if;
  if t.stage in ('wait','show') or s.put = 0 and s.status = 'out' then perform pk_cash(p_id); return; end if;
  update poker_seats set leaving = true where player_id = p_id;
  if s.status = 'in' then
    if t.turn = s.seat then perform pk_act(t.id, s.seat, 'fold', null);
    else
      update poker_seats set status = 'fold', act = 'fold' where player_id = p_id;
      if (select count(*) from poker_seats where table_id = t.id and status in ('in','allin')) = 1 then perform pk_fin(t.id, 0); end if;
    end if;
  end if;
end $$;

create or replace function poker_say(p_id int, p_pin text, p_say text) returns void language plpgsql security definer set search_path = public as $$
begin
  perform tp_auth(p_id, p_pin);
  if char_length(trim(coalesce(p_say, ''))) not between 1 and 30 then raise exception 'Muy largo'; end if;
  update poker_seats set say = trim(p_say), say_at = now() where player_id = p_id;
end $$;

-- "Venid a la mesa": aviso al móvil de los que no están jugando. Una vez por hora y mesa.
create or replace function poker_call(p_id int, p_pin text) returns void language plpgsql security definer set search_path = public as $$
declare me players; t poker_tables;
begin
  me := tp_auth(p_id, p_pin);
  select t2.* into t from poker_tables t2 where t2.id = (select table_id from poker_seats where player_id = p_id) for update;
  if t.id is null then raise exception 'Siéntate primero'; end if;
  if t.called_at > now() - interval '1 hour' then raise exception 'Ya se ha avisado hace poco'; end if;
  update poker_tables set called_at = now() where id = t.id;
  perform tp_casino_aviso(p.id, '🃏 ' || me.name || ' ha abierto mesa de póker', 'Está en la ' || t.name || ' esperando gente. ¿Te sientas?', 'poker') from players p where not p.hidden and not exists (select 1 from poker_seats where player_id = p.id);
end $$;

revoke all on function pk_straight(int[]), pk_rank(int[]), pk_after(int, int[]), pk_cash(int), pk_turno(int, int), pk_fin(int, int), pk_next(int), pk_act(int, int, text, int), pk_deal(int), pk_tick(int), tp_casino_al_dia(), tp_casino_poker(), tp_pinitas() from public, anon, authenticated;
revoke all on function get_poker(int, text, int), poker_sit(int, text, int, int), poker_act(int, text, int, text, int), poker_leave(int, text), poker_say(int, text, text), poker_call(int, text) from public;
grant execute on function get_poker(int, text, int), poker_sit(int, text, int, int), poker_act(int, text, int, text, int), poker_leave(int, text), poker_say(int, text, text), poker_call(int, text) to anon, authenticated;
