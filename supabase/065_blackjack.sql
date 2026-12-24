-- Mesa de blackjack: todo el grupo a la vez contra la banca, con las piñitas del casino. No toca nada de la liga ni redefine nada del casino.
-- Nadie espera turno: se apuesta, se reparte y cada uno juega lo suyo a la vez que los demás. No hay procesos de fondo: la mesa avanza cuando alguien la mira.
-- Cada carta sale de una baraja completa y recién mezclada, así que contar cartas o mirar las de los demás no sirve de nada. Jugando perfecto
-- se recuperan de media 99,3 de cada 100 piñitas: no se pueden fabricar. Cada ronda es una sola fila de casino_mov (what = 'blackjack') por persona.
-- Se enciende con: insert into app_config values ('blackjack', '2026-12-25 12:00+01'); antes de esa hora solo lo ve «Modo pruebas», en su propia mesa.
set local lock_timeout = '3s'; -- si algo está ocupado, que falle la migración y no la app

create table if not exists bj_mesas (
  id int primary key, -- 1 la del grupo, 2 la de «Modo pruebas»
  v int not null default 1, -- sube con cada cambio: si el móvil ya tiene esa versión, no se le manda nada
  ronda int not null default 0,
  estado text not null default 'apuestas' check (estado in ('apuestas', 'juego', 'banca')),
  ends_at timestamptz, -- en 'apuestas', vacío hasta que apuesta alguien
  banca int[] not null default '{}', -- la segunda carta es secreta hasta que juega la banca
  neto int not null default 0, -- lo que lleva ganado la banca desde el estreno
  called_at timestamptz -- último aviso al grupo
);
create table if not exists bj_manos ( -- solo las de la ronda en marcha
  mesa int not null references bj_mesas on delete cascade,
  player_id int not null references players on delete cascade,
  n int not null check (n in (1, 2)), -- 2 = la que sale de separar
  cards int[] not null default '{}', -- como en el póker: palo * 13 + número (0 = dos … 12 = as)
  bet int not null check (bet > 0),
  estado text not null default 'apuesta' check (estado in ('apuesta', 'juega', 'planta', 'pasa', 'bj')),
  doble boolean not null default false,
  pago int, -- lo que vuelve, con lo apostado incluido
  mov bigint not null, -- su fila de casino_mov
  primary key (mesa, player_id, n)
);
create table if not exists bj_gente (
  player_id int primary key references players on delete cascade,
  mesa int not null references bj_mesas on delete cascade,
  seen_at timestamptz not null default now(),
  racha int not null default 0, -- rondas seguidas ganando (o perdiendo, en negativo)
  -- el marcador del día, que se pone a cero solo con la primera ronda del día siguiente
  dia date,
  hoy int not null default 0, -- lo que le ha sacado hoy a la banca (o lo que se ha dejado, en negativo)
  rondas int not null default 0,
  mejor int not null default 0, -- la racha ganadora más larga
  golpe int not null default 0, -- lo máximo que ha ganado en una ronda
  say text,
  say_at timestamptz
);
alter table bj_mesas enable row level security;
alter table bj_manos enable row level security;
alter table bj_gente enable row level security;
revoke all on bj_mesas, bj_manos, bj_gente from public, anon, authenticated;
insert into bj_mesas(id) values (1), (2) on conflict (id) do nothing;

create or replace function bj_abierto(me players) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from app_config where key = 'blackjack' and (me.hidden or now() >= value::timestamptz))
$$;

create or replace function bj_carta() returns int language sql volatile set search_path = public as $$
  select ('x' || substr(md5(gen_random_uuid()::text), 1, 7))::bit(28)::int % 52
$$;

-- Cuánto vale una carta y cuánto suma una mano, con los ases a 11 mientras quepan. La misma cuenta que suma() en src/blackjack.js
create or replace function bj_vale(c int) returns int language sql immutable as $$
  select case when c % 13 = 12 then 11 else least(c % 13 + 2, 10) end
$$;
create or replace function bj_suma(p_cards int[]) returns int language sql immutable set search_path = public as $$
  select (s - 10 * least(ases, greatest(0, ceil((s - 21) / 10.0))))::int from (select coalesce(sum(bj_vale(c)), 0) as s, count(*) filter (where c % 13 = 12) as ases from unnest(p_cards) c) x
$$;

-- El día del marcador va de seis a seis de la mañana, para que una noche larga no se parta en dos
create or replace function bj_dia() returns date language sql stable as $$
  select ((now() at time zone 'Europe/Madrid') - interval '6 hours')::date
$$;

-- Juega la banca (pide hasta 16 y se planta con 17), paga y apunta. La mesa ya viene bloqueada.
create or replace function bj_banca(p_mesa int) returns void language plpgsql security definer set search_path = public as $$
declare m bj_mesas; b int[]; sb int; natural21 boolean; g record; total int := 0;
begin
  select * into m from bj_mesas where id = p_mesa;
  b := m.banca; natural21 := bj_suma(b) = 21;
  update bj_manos set estado = 'planta' where mesa = p_mesa and estado = 'juega';
  if not natural21 and exists (select 1 from bj_manos where mesa = p_mesa and estado = 'planta') then
    while bj_suma(b) < 17 loop b := b || bj_carta(); end loop;
  end if;
  sb := bj_suma(b);
  update bj_manos set pago = case
      when estado = 'pasa' then 0
      when natural21 then case when estado = 'bj' then bet else 0 end
      when estado = 'bj' then bet + bet * 3 / 2
      when sb > 21 or bj_suma(cards) > sb then 2 * bet
      when bj_suma(cards) = sb then bet
      else 0 end where mesa = p_mesa;
  for g in select player_id, min(mov) as mov, (sum(pago) - sum(bet))::int as net, jsonb_agg(jsonb_build_object('c', to_jsonb(cards), 'a', bet, 'p', pago) order by n) as manos from bj_manos where mesa = p_mesa group by player_id loop
    update casino_mov set amount = g.net, detail = jsonb_build_object('r', m.ronda, 'b', to_jsonb(b), 'm', g.manos) where id = g.mov;
    update bj_gente x set racha = y.racha, dia = bj_dia(), hoy = y.hoy + g.net, rondas = y.rondas + 1, mejor = greatest(y.mejor, y.racha), golpe = greatest(y.golpe, g.net)
      from (select case when g.net > 0 then greatest(racha, 0) + 1 when g.net < 0 then least(racha, 0) - 1 else racha end as racha,
          case when dia = bj_dia() then hoy else 0 end as hoy, case when dia = bj_dia() then rondas else 0 end as rondas,
          case when dia = bj_dia() then mejor else 0 end as mejor, case when dia = bj_dia() then golpe else 0 end as golpe
        from bj_gente where player_id = g.player_id) y where x.player_id = g.player_id;
    total := total - g.net;
  end loop;
  -- da tiempo a destapar la carta, sacar las demás de una en una y mirar cómo ha quedado cada uno
  update bj_mesas set estado = 'banca', banca = b, neto = neto + total, v = v + 1, ends_at = now() + make_interval(secs => 7 + (cardinality(b) - 2)) where id = p_mesa;
end $$;

create or replace function bj_repartir(p_mesa int) returns void language plpgsql security definer set search_path = public as $$
declare b int[] := array[bj_carta(), bj_carta()];
begin
  update bj_manos set cards = array[bj_carta(), bj_carta()] where mesa = p_mesa;
  update bj_manos set estado = case when bj_suma(cards) = 21 then 'bj' else 'juega' end where mesa = p_mesa;
  update bj_mesas set estado = 'juego', ronda = ronda + 1, banca = b, v = v + 1, ends_at = now() + interval '22 seconds' where id = p_mesa;
  if bj_suma(b) = 21 or not exists (select 1 from bj_manos where mesa = p_mesa and estado = 'juega') then perform bj_banca(p_mesa); end if; -- con blackjack de la banca no se deja doblar ni separar
end $$;

-- ¿Hay algo que mover?
create or replace function bj_toca(m bj_mesas) returns boolean language sql stable as $$
  select coalesce(now() >= m.ends_at + case when m.estado = 'juego' then interval '1 second' else interval '0' end, false)
$$;
create or replace function bj_tick(p_mesa int) returns void language plpgsql security definer set search_path = public as $$
declare m bj_mesas;
begin
  select * into m from bj_mesas where id = p_mesa for update;
  if not bj_toca(m) then return; end if;
  if m.estado = 'apuestas' then perform bj_repartir(p_mesa);
  elsif m.estado = 'juego' then perform bj_banca(p_mesa); -- a quien no ha contestado se le planta
  else
    delete from bj_manos where mesa = p_mesa;
    update bj_mesas set estado = 'apuestas', ends_at = null, banca = '{}', v = v + 1 where id = p_mesa;
  end if;
end $$;

-- Lo que se ve en la mesa. Todas las cartas menos la tapada de la banca. p_saldo: solo cuando el móvil lo necesita, que calcularlo cuesta.
create or replace function bj_ver(p_mesa int, p_id int, p_saldo boolean) returns json language sql volatile security definer set search_path = public as $$
  select json_build_object('on', true, 'v', m.v, 'ronda', m.ronda, 'estado', m.estado, 'left', greatest(0, extract(epoch from m.ends_at - now())), 'neto', m.neto,
    'banca', case when m.estado = 'juego' then to_json(m.banca[1:1]) else to_json(m.banca) end,
    'avisable', m.called_at is null or m.called_at < now() - interval '3 hours',
    'saldo', case when p_saldo then (select saldo from tp_pinitas() where player_id = p_id) - (select coalesce(sum(pago), 0) from bj_manos where mesa = m.id and player_id = p_id) end, -- sin lo que se cobra en esta ronda, que el móvil suma al destaparse la banca
    'manos', (select coalesce(json_agg(json_build_object('p', player_id, 'n', n, 'cards', cards, 'bet', bet, 'est', estado, 'doble', doble, 'pago', pago) order by mov, n), '[]'::json) from bj_manos where mesa = m.id),
    'gente', (select coalesce(json_agg(json_build_object('id', g.player_id, 'racha', g.racha, 'say', case when g.say_at > now() - interval '6 seconds' then g.say end, 'at', extract(epoch from g.say_at)) order by g.player_id), '[]'::json)
      from bj_gente g where g.mesa = m.id and (g.seen_at > now() - interval '25 seconds' or exists (select 1 from bj_manos where mesa = m.id and player_id = g.player_id))))
  from bj_mesas m where m.id = p_mesa
$$;

-- p_v vacío: un vistazo desde la sala (si está abierta, quién hay y el marcador de hoy). 0: acabo de llegar a la mesa. Otro número: la versión que ya tengo. -1: me voy.
create or replace function get_blackjack(p_id int, p_pin text, p_v int default null) returns json language plpgsql volatile security definer set search_path = public set jit = off as $$
declare me players; m bj_mesas; k int; visto timestamptz;
begin
  me := tp_auth(p_id, p_pin);
  if not bj_abierto(me) then return json_build_object('on', false); end if;
  k := case when me.hidden then 2 else 1 end;
  select * into m from bj_mesas where id = k;
  if bj_toca(m) then perform bj_tick(k); end if; -- la mesa siempre se bloquea antes que lo de cada jugador
  if p_v = -1 then
    update bj_gente set seen_at = '-infinity' where player_id = p_id;
    return null;
  elsif p_v is not null then
    select seen_at into visto from bj_gente where player_id = p_id and mesa = k;
    if visto is null or visto < now() - interval '8 seconds' then
      if visto is null or visto < now() - interval '25 seconds' then update bj_mesas set v = v + 1 where id = k; end if; -- que los demás vean que ha llegado
      insert into bj_gente(player_id, mesa) values (p_id, k) on conflict (player_id) do update set mesa = k, seen_at = now();
    end if;
  end if;
  select * into m from bj_mesas where id = k;
  if p_v is null then
    return json_build_object('on', true, 'estado', m.estado, 'neto', m.neto,
      'hoy', (select coalesce(json_agg(json_build_object('id', player_id, 'n', hoy, 'rondas', rondas, 'mejor', mejor, 'golpe', golpe) order by hoy desc, player_id), '[]'::json) from bj_gente where mesa = k and dia = bj_dia()),
      'gente', (select coalesce(json_agg(player_id order by player_id), '[]'::json) from bj_gente g where g.mesa = k and (g.seen_at > now() - interval '25 seconds' or exists (select 1 from bj_manos where mesa = k and player_id = g.player_id))));
  end if;
  if p_v = m.v then return json_build_object('v', m.v, 'left', greatest(0, extract(epoch from m.ends_at - now()))); end if;
  return bj_ver(k, p_id, p_v = 0);
end $$;

-- Apostar, cambiar la apuesta o quitarla (0) mientras no se haya repartido
create or replace function blackjack_bet(p_id int, p_pin text, p_amount int) returns json language plpgsql security definer set search_path = public set jit = off as $$
declare me players; k int; m bj_mesas; h bj_manos; id_mov bigint; faltan int;
begin
  me := tp_auth(p_id, p_pin);
  if not bj_abierto(me) then raise exception 'La mesa de blackjack está cerrada'; end if;
  k := case when me.hidden then 2 else 1 end;
  perform bj_tick(k); -- bloquea la mesa
  select * into m from bj_mesas where id = k;
  if m.estado <> 'apuestas' then raise exception 'Ya se han repartido las cartas. Entras en la siguiente'; end if;
  if p_amount is null or p_amount <> 0 and p_amount not between 5 and 100 then raise exception 'Se apuesta de 5 a 100 piñitas'; end if;
  perform pg_advisory_xact_lock(724018, p_id);
  select * into h from bj_manos where mesa = k and player_id = p_id and n = 1;
  if p_amount > coalesce(h.bet, 0) and p_amount - coalesce(h.bet, 0) > (select saldo from tp_pinitas() where player_id = p_id) then raise exception 'No te llegan las piñitas'; end if;
  if p_amount = 0 then
    delete from bj_manos where mesa = k and player_id = p_id;
    delete from casino_mov where id = h.mov and player_id = p_id and what = 'blackjack';
  elsif h.mov is not null then
    update bj_manos set bet = p_amount where mesa = k and player_id = p_id;
    update casino_mov set amount = -p_amount where id = h.mov;
  else
    insert into casino_mov(player_id, what, amount) values (p_id, 'blackjack', -p_amount) returning id into id_mov;
    insert into bj_manos(mesa, player_id, n, bet, mov) values (k, p_id, 1, p_amount, id_mov);
  end if;
  insert into bj_gente(player_id, mesa) values (p_id, k) on conflict (player_id) do update set mesa = k, seen_at = now();
  -- el primero pone en marcha la cuenta atrás; si ya han apostado todos los que están en la mesa, se reparte
  select count(*) into faltan from bj_gente g where g.mesa = k and g.seen_at > now() - interval '15 seconds' and not exists (select 1 from bj_manos where mesa = k and player_id = g.player_id);
  update bj_mesas set v = v + 1, ends_at = case when not exists (select 1 from bj_manos where mesa = k) then null when faltan = 0 then least(coalesce(ends_at, 'infinity'), now() + interval '1.5 seconds') else coalesce(ends_at, now() + interval '12 seconds') end where id = k;
  return bj_ver(k, p_id, true);
end $$;

-- otra | planto | doblo | separo
create or replace function blackjack_play(p_id int, p_pin text, p_ronda int, p_n int, p_act text) returns json language plpgsql security definer set search_path = public set jit = off as $$
declare me players; k int; m bj_mesas; h bj_manos; c int[]; s int; sola boolean;
begin
  me := tp_auth(p_id, p_pin);
  k := case when me.hidden then 2 else 1 end;
  select * into m from bj_mesas where id = k for update;
  select * into h from bj_manos where mesa = k and player_id = p_id and n = p_n;
  if m.estado <> 'juego' or m.ronda is distinct from p_ronda or bj_toca(m) or h.estado is distinct from 'juega' then raise exception 'Esa mano ya está cerrada'; end if;
  if p_act = 'planto' then
    update bj_manos set estado = 'planta' where mesa = k and player_id = p_id and n = p_n;
  elsif p_act = 'otra' then
    c := h.cards || bj_carta(); s := bj_suma(c);
    update bj_manos set cards = c, estado = case when s > 21 then 'pasa' when s = 21 then 'planta' else 'juega' end where mesa = k and player_id = p_id and n = p_n;
  elsif p_act in ('doblo', 'separo') then
    sola := (select count(*) from bj_manos where mesa = k and player_id = p_id) = 1;
    if cardinality(h.cards) <> 2 or not sola then raise exception 'Eso solo se puede con las dos primeras cartas'; end if;
    if p_act = 'separo' and bj_vale(h.cards[1]) <> bj_vale(h.cards[2]) then raise exception 'Solo se separan dos cartas que valgan lo mismo'; end if;
    perform pg_advisory_xact_lock(724018, p_id);
    if h.bet > (select saldo from tp_pinitas() where player_id = p_id) then raise exception 'No te llegan las piñitas'; end if;
    update casino_mov set amount = amount - h.bet where id = h.mov;
    if p_act = 'doblo' then
      c := h.cards || bj_carta();
      update bj_manos set cards = c, bet = 2 * h.bet, doble = true, estado = case when bj_suma(c) > 21 then 'pasa' else 'planta' end where mesa = k and player_id = p_id;
    else
      update bj_manos set cards = array[h.cards[1], bj_carta()] where mesa = k and player_id = p_id;
      insert into bj_manos(mesa, player_id, n, cards, bet, estado, mov) values (k, p_id, 2, array[h.cards[2], bj_carta()], h.bet, 'juega', h.mov);
      -- a los ases separados les toca una sola carta, y con 21 no hay nada que pedir
      update bj_manos set estado = 'planta' where mesa = k and player_id = p_id and (h.cards[1] % 13 = 12 or bj_suma(cards) = 21);
    end if;
  else raise exception 'Jugada no válida'; end if;
  update bj_mesas set v = v + 1, ends_at = case when p_act in ('otra', 'separo') then greatest(ends_at, now() + interval '9 seconds') else ends_at end where id = k; -- quien sigue pidiendo no se queda sin tiempo
  if not exists (select 1 from bj_manos where mesa = k and estado = 'juega') then perform bj_banca(k); end if;
  update bj_gente set seen_at = now() where player_id = p_id;
  return bj_ver(k, p_id, p_act in ('doblo', 'separo'));
end $$;

create or replace function blackjack_say(p_id int, p_pin text, p_say text) returns void language plpgsql security definer set search_path = public as $$
declare k int;
begin
  perform tp_auth(p_id, p_pin);
  if char_length(trim(coalesce(p_say, ''))) not between 1 and 30 then raise exception 'Muy largo'; end if;
  select mesa into k from bj_gente where player_id = p_id;
  update bj_mesas set v = v + 1 where id = k;
  update bj_gente set say = trim(p_say), say_at = now(), seen_at = now() where player_id = p_id;
end $$;

-- «Venid a la mesa»: aviso al móvil de los que no están. Una vez cada tres horas.
create or replace function blackjack_call(p_id int, p_pin text) returns void language plpgsql security definer set search_path = public as $$
declare me players; m bj_mesas;
begin
  me := tp_auth(p_id, p_pin);
  if me.hidden or not bj_abierto(me) then raise exception 'Ahora no se puede avisar'; end if;
  select * into m from bj_mesas where id = 1 for update;
  if m.called_at > now() - interval '3 hours' then raise exception 'Ya se ha avisado hace poco'; end if;
  update bj_mesas set called_at = now(), v = v + 1 where id = 1;
  perform tp_casino_aviso(p.id, '🂡 ' || me.name || ' está en la mesa de blackjack', 'Todos a la vez contra la banca. ¿Le echas una mano?', 'blackjack')
    from players p where not p.hidden and p.id <> p_id and not exists (select 1 from bj_gente where player_id = p.id and seen_at > now() - interval '25 seconds');
end $$;

revoke all on function bj_abierto(players), bj_carta(), bj_vale(int), bj_suma(int[]), bj_dia(), bj_banca(int), bj_repartir(int), bj_toca(bj_mesas), bj_tick(int), bj_ver(int, int, boolean) from public, anon, authenticated;
revoke all on function get_blackjack(int, text, int), blackjack_bet(int, text, int), blackjack_play(int, text, int, int, text), blackjack_say(int, text, text), blackjack_call(int, text) from public;
grant execute on function get_blackjack(int, text, int), blackjack_bet(int, text, int), blackjack_play(int, text, int, int, text), blackjack_say(int, text, text), blackjack_call(int, text) to anon, authenticated;
