-- Bingo en directo: cartones de 90 bolas, un bombo para todos a la vez y premios en piñitas. No toca nada de la liga ni redefine nada del casino.
-- El orden de las bolas se decide al empezar y cuándo sale cada una depende solo de la hora: cada móvil pide de golpe las del próximo
-- minuto y las va sacando con su reloj. Nadie avisa de que se tiene línea o bingo: cada uno marca a mano y canta con un botón. Vale el
-- momento en que se pulsa (lo dice el móvil), así que una conexión lenta no quita el premio. Quien no se da cuenta, lo pierde.
-- Al cantar, el bombo se para, se comprueba el cartón a la vista de todos y sigue. Quien canta en falso no puede volver a cantar en 5 bolas.
-- Se enciende con: insert into app_config values ('bingo', '2026-12-26 10:00+01'); antes de esa hora solo lo ve «Modo pruebas».
-- Se ajusta con bingo_precio (el 2.º cartón, 20) y bingo_casa (lo que pone la casa por persona, 10). Quien lleva el bombo es el admin.
set local lock_timeout = '3s';

create table if not exists bingo_games (
  id bigserial primary key,
  opener int not null references players,
  prueba boolean not null default false, -- las de «Modo pruebas» van aparte: el grupo no las ve
  estado text not null default 'sala' check (estado in ('sala', 'juego', 'fin', 'nula')),
  secs numeric not null check (secs between 4 and 12), -- de una bola a la siguiente
  casa int not null,
  precio int not null,
  extra int not null default 0, -- lo que quedó sin cantar en la partida anterior
  opened_at timestamptz not null default now(),
  called_at timestamptz,
  starts_at timestamptz,
  ends_at timestamptz,
  bolas int[], -- las 90, en orden; secretas hasta que les toca
  -- por dónde va: han salido `base` y la siguiente sale en t0; si alguien ha cantado, el bombo se para en para_at
  base int not null default 0,
  t0 timestamptz,
  para_at timestamptz,
  v int not null default 0, -- cambia con cada canto y cada veredicto: es lo único que miran los móviles a cada poco
  linea int, -- en qué bola se cantó
  bingo int
);
create unique index if not exists bingo_una on bingo_games(prueba) where estado in ('sala', 'juego'); -- una partida cada vez
create table if not exists bingo_cards (
  game_id bigint not null references bingo_games,
  player_id int not null references players,
  n int not null check (n in (1, 2)),
  nums int[] not null, -- 3 filas de 9 casillas seguidas; 0 = hueco
  at timestamptz not null default clock_timestamp(),
  linea int, -- con qué bola completa su primera fila (no se manda a nadie hasta el final)
  bingo int,
  primary key (game_id, player_id, n)
);
-- Cada vez que se para el bombo es un canto; dentro va la voz de cada persona que ha cantado antes de que se parase
create table if not exists bingo_cantos (
  id bigserial primary key,
  game_id bigint not null references bingo_games,
  para_at timestamptz not null,
  resuelve_at timestamptz not null,
  sigue_at timestamptz, -- cuándo sale la bola siguiente; vacío mientras no hay veredicto
  bola int -- las que habían salido
);
create index if not exists bingo_cantos_g on bingo_cantos(game_id);
create table if not exists bingo_voces (
  canto_id bigint not null references bingo_cantos,
  player_id int not null references players,
  que text not null check (que in ('linea', 'bingo')),
  pulsado timestamptz not null,
  bola int not null, -- las que habían salido al pulsar
  ok boolean, -- lo tenía de verdad
  gana boolean,
  n int, -- con qué cartón
  primary key (canto_id, player_id, que)
);
alter table bingo_games enable row level security;
alter table bingo_cards enable row level security;
alter table bingo_cantos enable row level security;
alter table bingo_voces enable row level security;
revoke all on bingo_games, bingo_cards, bingo_cantos, bingo_voces from public, anon, authenticated;
revoke all on sequence bingo_games_id_seq, bingo_cantos_id_seq from public, anon, authenticated;

-- Un cartón de los de siempre: 5 números por fila, columnas por decenas (1-9, 10-19 … 80-90) y ninguna vacía
create or replace function bg_carton() returns int[] language plpgsql volatile set search_path = public as $$
declare f int[]; r int[]; c int; ns int[]; i int; k int;
begin
  loop
    f := array_fill(0, array[27]);
    for i in 0..2 loop
      for c in select x from generate_series(1, 9) x order by random() limit 5 loop f[i * 9 + c] := 1; end loop;
    end loop;
    exit when not exists (select 1 from generate_series(1, 9) x where f[x] + f[x + 9] + f[x + 18] = 0);
  end loop;
  r := f;
  for c in 1..9 loop
    select array_agg(x order by x) into ns from (select x from generate_series(case c when 1 then 1 else (c - 1) * 10 end, case c when 9 then 90 else c * 10 - 1 end) x order by random() limit f[c] + f[c + 9] + f[c + 18]) q;
    k := 0;
    for i in 0..2 loop if f[i * 9 + c] = 1 then k := k + 1; r[i * 9 + c] := ns[k]; end if; end loop;
  end loop;
  return r;
end $$;

-- Cuántas bolas han salido en un momento dado. La misma cuenta que van() en src/bingo.js
create or replace function bg_van(g bingo_games, ts timestamptz) returns int language sql immutable as $$
  select case when g.t0 is null or least(ts, g.para_at) < g.t0 then g.base else least(90, g.base + 1 + floor(extract(epoch from least(ts, g.para_at) - g.t0) / g.secs)::int) end
$$;
-- Cuándo se acaba si nadie canta: 25 s después de la última bola
create or replace function bg_limite(g bingo_games) returns timestamptz language sql immutable as $$
  select g.t0 + make_interval(secs => (greatest(0, 89 - g.base) * g.secs + 25)::float8)
$$;

create or replace function bg_bote(p_game bigint, out linea int, out bingo int) language sql stable security definer set search_path = public as $$
  select round(t * 0.25)::int, (t - round(t * 0.25))::int
  from (select g.extra + g.casa * count(*) filter (where c.n = 1) + g.precio * count(*) filter (where c.n = 2) as t from bingo_games g left join bingo_cards c on c.game_id = g.id where g.id = p_game group by g.id) x
$$;

-- ¿Lo puede ver ya?
create or replace function bg_abierto(me players) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from app_config where key = 'bingo' and (me.hidden or now() >= value::timestamptz))
$$;

-- Pone la partida al día: da el veredicto del canto que toque y la cierra si se acaba. La llama cualquiera que mire; solo hace algo la primera vez.
create or replace function bg_al_dia(p_game bigint) returns bingo_games language plpgsql security definer set search_path = public as $$
declare g bingo_games; c bingo_cantos; b record; mb int; ml int;
begin
  select * into g from bingo_games where id = p_game;
  if g.estado is distinct from 'juego' or clock_timestamp() < coalesce(g.para_at + interval '4.5 seconds', bg_limite(g)) then return g; end if;
  select * into g from bingo_games where id = p_game for update;
  if g.estado <> 'juego' or clock_timestamp() < coalesce(g.para_at + interval '4.5 seconds', bg_limite(g)) then return g; end if;
  if g.para_at is null then -- han salido las 90, se ha dado un rato y nadie ha cantado bingo
    update bingo_games set estado = 'fin', ends_at = bg_limite(g), v = v + 1 where id = g.id returning * into g;
    return g;
  end if;
  select * into c from bingo_cantos where game_id = g.id and sigue_at is null;
  update bingo_voces z set ok = q.n is not null, n = q.n from (
    select y.player_id, y.que, (select k.n from bingo_cards k where k.game_id = g.id and k.player_id = y.player_id and case y.que when 'linea' then k.linea else k.bingo end <= y.bola order by case y.que when 'linea' then k.linea else k.bingo end, k.n limit 1) as n
      from bingo_voces y where y.canto_id = c.id) q
    where z.canto_id = c.id and z.player_id = q.player_id and z.que = q.que;
  -- ganan los que cantan con la misma bola que el primero; se reparte a partes iguales (redondeando a favor)
  select min(bola) filter (where que = 'bingo'), min(bola) filter (where que = 'linea') into mb, ml from bingo_voces where canto_id = c.id and ok;
  update bingo_voces set gana = ok and bola = case que when 'bingo' then mb else ml end where canto_id = c.id;
  select * into b from bg_bote(g.id);
  if ml is not null and g.linea is null then
    insert into casino_mov(player_id, what, amount, detail)
      select player_id, 'bingo', ceil(b.linea::numeric / count(*) over ())::int, jsonb_build_object('g', g.id, 'por', 'linea') from bingo_voces where canto_id = c.id and gana and que = 'linea';
  end if;
  if mb is not null then -- quien canta bingo sin que nadie haya cantado línea se lleva las dos cosas
    insert into casino_mov(player_id, what, amount, detail)
      select player_id, 'bingo', ceil((b.bingo + case when coalesce(g.linea, ml) is null then b.linea else 0 end)::numeric / count(*) over ())::int, jsonb_build_object('g', g.id, 'por', 'bingo') from bingo_voces where canto_id = c.id and gana and que = 'bingo';
  end if;
  update bingo_cantos set bola = bg_van(g, g.para_at), sigue_at = resuelve_at + case when mb is not null then interval '0' when ml is not null then interval '9 seconds' else interval '5.5 seconds' end where id = c.id returning * into c;
  update bingo_games set base = c.bola, t0 = c.sigue_at, para_at = null, v = v + 1, linea = coalesce(linea, ml), bingo = mb,
    estado = case when mb is null then 'juego' else 'fin' end, ends_at = case when mb is not null then c.resuelve_at end where id = g.id returning * into g;
  return g;
end $$;

-- Lo que ve cada uno. p_con: partida cuyos cartones (los de todos, al acabar) ya tiene el móvil, para no mandarlos otra vez.
create or replace function get_bingo(p_id int, p_pin text, p_con bigint default null) returns json
language plpgsql volatile security definer set search_path = public set jit = off as $$
declare me players; g bingo_games; pl int; pb int;
begin
  me := tp_auth(p_id, p_pin);
  if not bg_abierto(me) then return json_build_object('on', false, 'now', clock_timestamp()); end if;
  select * into g from bingo_games where prueba = me.hidden and estado <> 'nula' order by id desc limit 1;
  if g.estado = 'juego' then g := bg_al_dia(g.id); end if;
  if g.id is not null then select linea, bingo into pl, pb from bg_bote(g.id); end if;
  return json_build_object('on', true, 'mando', me.is_admin,
    'precio', coalesce((select value::int from app_config where key = 'bingo_precio'), 20), 'casa', coalesce((select value::int from app_config where key = 'bingo_casa'), 10),
    'juego', case when g.id is not null then json_build_object('id', g.id, 'estado', g.estado, 'opener', g.opener, 'secs', g.secs, 'precio', g.precio, 'extra', g.extra, 'starts_at', g.starts_at, 'avisado', g.called_at is not null, 'v', g.v,
      'base', g.base, 't0', g.t0, 'para_at', g.para_at, 'linea', pl, 'bingo', pb, 'dada', g.linea, 'cantado', g.bingo,
      'gente', (select coalesce(json_agg(json_build_object('id', x.player_id, 'n', x.n) order by x.at), '[]'::json) from (select player_id, count(*) as n, min(at) as at from bingo_cards where game_id = g.id group by player_id) x),
      'mios', (select coalesce(json_agg(nums order by n), '[]'::json) from bingo_cards where game_id = g.id and player_id = p_id),
      -- de cada voz se dice si era buena y con qué cartón cuando ya hay veredicto; hasta entonces solo quién ha cantado, y desde que se para el bombo
      'cantos', (select coalesce(json_agg(json_build_object('id', c.id, 'para', c.para_at, 'resuelve', c.resuelve_at, 'sigue', c.sigue_at, 'bola', c.bola,
          'voces', (select json_agg(json_build_object('p', z.player_id, 'que', z.que, 'bola', z.bola, 'ok', z.ok, 'gana', z.gana, 'nums', case when c.sigue_at is not null then (select k.nums from bingo_cards k where k.game_id = g.id and k.player_id = z.player_id and (z.n is null or k.n = z.n) order by case z.que when 'linea' then k.linea else k.bingo end, k.n limit 1) end) order by z.pulsado) from bingo_voces z where z.canto_id = c.id)) order by c.id), '[]'::json) from bingo_cantos c where c.game_id = g.id),
      'cartas', case when g.estado = 'fin' and p_con is distinct from g.id then (select json_agg(json_build_object('p', player_id, 'n', n, 'nums', nums) order by player_id, n) from bingo_cards where game_id = g.id) end,
      -- lo que ha salido y lo que saldrá en el próximo minuto
      'bolas', case g.estado when 'juego' then to_json(g.bolas[1:bg_van(g, clock_timestamp() + interval '60 seconds')]) when 'fin' then to_json(g.bolas[1:bg_van(g, g.ends_at - interval '0.1 seconds')]) end) end,
    'now', clock_timestamp());
end $$;

-- ¿Ha cambiado algo? Es lo que se pregunta cada par de segundos durante la partida, así que solo devuelve un número
create or replace function bingo_pulso(p_id int, p_pin text, p_game bigint) returns int language plpgsql volatile security definer set search_path = public set jit = off as $$
declare me players; g bingo_games;
begin
  me := tp_auth(p_id, p_pin);
  g := bg_al_dia(p_game);
  return case when g.prueba = me.hidden then g.v end;
end $$;

create or replace function bingo_abrir(p_id int, p_pin text, p_secs numeric default 6) returns void language plpgsql security definer set search_path = public as $$
declare me players; v bigint; w bingo_games; s int := 0; b record;
begin
  me := tp_admin(p_id, p_pin);
  if not bg_abierto(me) then raise exception 'El bingo todavía no está abierto'; end if;
  select id into v from bingo_games where prueba = me.hidden and estado = 'juego';
  if v is not null then perform bg_al_dia(v); end if;
  if exists (select 1 from bingo_games where prueba = me.hidden and estado in ('sala', 'juego')) then raise exception 'Ya hay una partida en marcha'; end if;
  -- lo que no cantó nadie en la última se suma a esta
  select * into w from bingo_games where prueba = me.hidden and estado = 'fin' order by id desc limit 1;
  if w.id is not null and w.bingo is null then select * into b from bg_bote(w.id); s := b.bingo + case when w.linea is null then b.linea else 0 end; end if;
  insert into bingo_games(opener, prueba, secs, extra, casa, precio) values (p_id, me.hidden, p_secs, s,
    coalesce((select value::int from app_config where key = 'bingo_casa'), 10), coalesce((select value::int from app_config where key = 'bingo_precio'), 20));
end $$;

-- Coger cartón: el primero es gratis y el segundo se paga
create or replace function bingo_carton(p_id int, p_pin text, p_game bigint) returns void language plpgsql security definer set search_path = public as $$
declare me players; g bingo_games; k int; c int[];
begin
  me := tp_auth(p_id, p_pin);
  select * into g from bingo_games where id = p_game and prueba = me.hidden for share; -- quien empieza la partida espera a los que están cogiendo cartón
  if g.id is null or g.estado <> 'sala' then raise exception 'Esta partida ya ha empezado. ¡A la siguiente!'; end if;
  perform pg_advisory_xact_lock(724018, p_id);
  select count(*) into k from bingo_cards where game_id = g.id and player_id = p_id;
  if k >= 2 then raise exception 'Como mucho, 2 cartones por persona'; end if;
  if k = 1 then
    if (select saldo from tp_pinitas() where player_id = p_id) < g.precio then raise exception 'No te llegan las piñitas'; end if;
    insert into casino_mov(player_id, what, amount, detail) values (p_id, 'bingo', -g.precio, jsonb_build_object('g', g.id, 'por', 'carton'));
  end if;
  c := bg_carton();
  insert into bingo_cards(game_id, player_id, n, nums) values (g.id, p_id, k + 1, c);
end $$;

-- ¡Que empiece! Se cierran los cartones y se baraja el bombo. La primera bola sale tras la cuenta atrás.
create or replace function bingo_empezar(p_id int, p_pin text, p_game bigint) returns void language plpgsql security definer set search_path = public as $$
declare me players; g bingo_games; bs int[]; s0 timestamptz;
begin
  me := tp_admin(p_id, p_pin);
  select * into g from bingo_games where id = p_game and prueba = me.hidden for update;
  if g.id is null or g.estado <> 'sala' then raise exception 'Esa partida ya no está esperando'; end if;
  if (select count(distinct player_id) from bingo_cards where game_id = g.id) < (case when g.prueba then 1 else 2 end) then raise exception 'Hacen falta al menos dos personas con cartón'; end if;
  select array_agg(x order by gen_random_uuid()) into bs from generate_series(1, 90) x;
  update bingo_cards c set linea = q.l, bingo = q.b from (
    select player_id, n, min(m) as l, max(m) as b from (
      select k.player_id, k.n, (o - 1) / 9 as fila, max(array_position(bs, x)) as m from bingo_cards k, unnest(k.nums) with ordinality u(x, o) where k.game_id = g.id and x > 0 group by 1, 2, 3) f group by 1, 2) q
    where c.game_id = g.id and c.player_id = q.player_id and c.n = q.n;
  s0 := clock_timestamp() + interval '20 seconds';
  update bingo_games set estado = 'juego', bolas = bs, starts_at = s0, t0 = s0 + interval '4 seconds' where id = g.id;
end $$;

-- ¡Línea! o ¡Bingo! p_at: cuándo se ha pulsado, según el móvil. Los errores son para quien canta; el veredicto llega con la partida.
create or replace function bingo_cantar(p_id int, p_pin text, p_game bigint, p_que text, p_at timestamptz) returns void language plpgsql security definer set search_path = public as $$
declare me players; g bingo_games; ts timestamptz; b int; c bigint; k int;
begin
  me := tp_auth(p_id, p_pin);
  perform bg_al_dia(p_game);
  select * into g from bingo_games where id = p_game and prueba = me.hidden for update;
  if g.id is null or p_que not in ('linea', 'bingo') then raise exception 'Esa partida no existe'; end if;
  ts := least(greatest(p_at, clock_timestamp() - interval '20 seconds'), clock_timestamp());
  if exists (select 1 from bingo_voces z join bingo_cantos x on x.id = z.canto_id where x.game_id = g.id and z.player_id = p_id and z.que = p_que and z.pulsado = p_at) then return; end if; -- el mismo aviso, repetido por la conexión
  if g.estado <> 'juego' then raise exception 'La partida ya ha terminado'; end if;
  if not exists (select 1 from bingo_cards where game_id = g.id and player_id = p_id) then raise exception 'No tienes cartón en esta partida'; end if;
  if p_que = 'linea' and g.linea is not null then raise exception 'La línea ya está cantada'; end if;
  b := bg_van(g, ts + interval '0.4 seconds');
  if b < (case p_que when 'linea' then 5 else 15 end) then raise exception 'Todavía es imposible: no han salido bolas suficientes'; end if;
  select min(least(90, x.bola + 5)) into k from bingo_cantos x join bingo_voces z on z.canto_id = x.id where x.game_id = g.id and z.player_id = p_id and not z.ok and least(90, x.bola + 5) > b;
  if k is not null then raise exception 'Por la falsa alarma, no puedes cantar hasta la bola %', k; end if;
  if g.para_at is null then
    -- tres segundos para que se enteren todos los móviles antes de parar el bombo
    update bingo_games set para_at = greatest(clock_timestamp() + interval '3 seconds', t0 - interval '0.2 seconds'), v = v + 1 where id = g.id returning * into g;
    insert into bingo_cantos(game_id, para_at, resuelve_at) values (g.id, g.para_at, g.para_at + interval '4.5 seconds') returning id into c;
  else
    if ts > g.para_at then raise exception 'Están comprobando otro cartón. Espera a que siga el bombo'; end if;
    select id into c from bingo_cantos where game_id = g.id and sigue_at is null;
    update bingo_games set v = v + 1 where id = g.id;
  end if;
  insert into bingo_voces(canto_id, player_id, que, pulsado, bola) values (c, p_id, p_que, p_at, b) on conflict do nothing;
end $$;

-- Quitar una partida que no ha empezado: se devuelve lo pagado
create or replace function bingo_anular(p_id int, p_pin text, p_game bigint) returns void language plpgsql security definer set search_path = public as $$
declare me players; g bingo_games;
begin
  me := tp_admin(p_id, p_pin);
  update bingo_games set estado = 'nula' where id = p_game and prueba = me.hidden and estado = 'sala' returning * into g;
  if not found then raise exception 'Esa partida ya no está esperando'; end if;
  insert into casino_mov(player_id, what, amount, detail) select player_id, 'bingo', g.precio, jsonb_build_object('g', g.id, 'por', 'anulada') from bingo_cards where game_id = g.id and n = 2;
end $$;

-- «Venid al bingo»: aviso al móvil de quien aún no tiene cartón. Una vez por partida y como mucho cada media hora.
create or replace function bingo_avisar(p_id int, p_pin text, p_game bigint) returns void language plpgsql security definer set search_path = public as $$
declare me players; g bingo_games;
begin
  me := tp_admin(p_id, p_pin);
  select * into g from bingo_games where id = p_game and prueba = me.hidden for update;
  if g.id is null or g.estado <> 'sala' or g.prueba then raise exception 'Ahora no se puede avisar'; end if;
  if exists (select 1 from bingo_games where not prueba and called_at > now() - interval '30 minutes') then raise exception 'Ya se ha avisado hace poco'; end if;
  update bingo_games set called_at = now() where id = g.id;
  perform tp_casino_aviso(p.id, '🎱 ¡Bingo en Team Piñita!', me.name || ' ha sacado el bombo. Entra a por tu cartón, que es gratis.', 'bingo')
    from players p where not p.hidden and p.id <> p_id and not exists (select 1 from bingo_cards where game_id = g.id and player_id = p.id);
end $$;

revoke all on function bg_carton(), bg_van(bingo_games, timestamptz), bg_limite(bingo_games), bg_bote(bigint), bg_abierto(players), bg_al_dia(bigint) from public, anon, authenticated;
revoke all on function get_bingo(int, text, bigint), bingo_pulso(int, text, bigint), bingo_abrir(int, text, numeric), bingo_carton(int, text, bigint), bingo_empezar(int, text, bigint), bingo_cantar(int, text, bigint, text, timestamptz), bingo_anular(int, text, bigint), bingo_avisar(int, text, bigint) from public;
grant execute on function get_bingo(int, text, bigint), bingo_pulso(int, text, bigint), bingo_abrir(int, text, numeric), bingo_carton(int, text, bigint), bingo_empezar(int, text, bigint), bingo_cantar(int, text, bigint, text, timestamptz), bingo_anular(int, text, bigint), bingo_avisar(int, text, bigint) to anon, authenticated;
