-- Bingo en directo: cartones de 90 bolas, un bombo para todos a la vez y premios en piñitas. No toca nada de la liga ni redefine nada del casino.
-- El orden de las bolas y quién gana se deciden al empezar, y desde ahí todo depende solo de la hora: cada móvil pide de golpe las
-- bolas del próximo minuto y las va sacando con su reloj. Así 14 personas hacen un puñado de consultas por partida, nadie pierde
-- por tener peor conexión y un parón de unos segundos no se nota.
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
  opened_at timestamptz not null default now(),
  called_at timestamptz,
  starts_at timestamptz,
  ends_at timestamptz,
  bolas int[], -- las 90, en orden; secretas hasta que les toca
  linea int, -- en qué bola se canta línea
  bingo int
);
create unique index if not exists bingo_una on bingo_games(prueba) where estado in ('sala', 'juego'); -- una partida cada vez
create table if not exists bingo_cards (
  game_id bigint not null references bingo_games,
  player_id int not null references players,
  n int not null check (n in (1, 2)),
  nums int[] not null, -- 3 filas de 9 casillas seguidas; 0 = hueco
  at timestamptz not null default clock_timestamp(),
  linea int, -- con qué bola completa su primera fila
  bingo int,
  primary key (game_id, player_id, n)
);
alter table bingo_games enable row level security;
alter table bingo_cards enable row level security;
revoke all on bingo_games, bingo_cards from public, anon, authenticated;
revoke all on sequence bingo_games_id_seq from public, anon, authenticated;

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

-- Segundos desde starts_at hasta que sale la bola i. Tras la línea hay una pausa para celebrarla. La misma cuenta que cuando() en src/bingo.js
create or replace function bg_t(i int, p_secs numeric, p_linea int) returns numeric language sql immutable as $$
  select 4 + (i - 1) * p_secs + case when i > p_linea then 12 else 0 end
$$;

create or replace function bg_bote(p_game bigint, out linea int, out bingo int) language sql stable security definer set search_path = public as $$
  select round(t * 0.25)::int, (t - round(t * 0.25))::int
  from (select g.casa * count(*) filter (where c.n = 1) + g.precio * count(*) filter (where c.n = 2) as t from bingo_games g left join bingo_cards c on c.game_id = g.id where g.id = p_game group by g.id) x
$$;

-- ¿Lo puede ver ya?
create or replace function bg_abierto(me players) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from app_config where key = 'bingo' and (me.hidden or now() >= value::timestamptz))
$$;

-- Paga los premios cuando ha salido la última bola. La llama cualquiera que mire; solo paga la primera vez.
create or replace function bg_pagar(p_game bigint) returns void language plpgsql security definer set search_path = public as $$
declare g bingo_games; b record;
begin
  update bingo_games set estado = 'fin' where id = p_game and estado = 'juego' and ends_at <= now() returning * into g;
  if not found then return; end if;
  select * into b from bg_bote(g.id);
  -- si varios cartones cantan con la misma bola, se reparte a partes iguales (redondeando a favor)
  insert into casino_mov(player_id, what, amount, detail)
    select player_id, 'bingo', ceil(b.linea::numeric / count(*) over ())::int, jsonb_build_object('g', g.id, 'por', 'linea') from bingo_cards where game_id = g.id and linea = g.linea;
  insert into casino_mov(player_id, what, amount, detail)
    select player_id, 'bingo', ceil(b.bingo::numeric / count(*) over ())::int, jsonb_build_object('g', g.id, 'por', 'bingo') from bingo_cards where game_id = g.id and bingo = g.bingo;
end $$;

-- Lo que ve cada uno. p_con: partida cuyos cartones ya tiene el móvil, para no mandarlos otra vez.
create or replace function get_bingo(p_id int, p_pin text, p_con bigint default null) returns json
language plpgsql volatile security definer set search_path = public set jit = off as $$
declare me players; g bingo_games; pl int; pb int;
begin
  me := tp_auth(p_id, p_pin);
  if not bg_abierto(me) then return json_build_object('on', false, 'now', clock_timestamp()); end if;
  select * into g from bingo_games where prueba = me.hidden and estado <> 'nula' order by id desc limit 1;
  if g.estado = 'juego' and g.ends_at <= now() then perform bg_pagar(g.id); g.estado := 'fin'; end if;
  if g.id is not null then select linea, bingo into pl, pb from bg_bote(g.id); end if;
  return json_build_object('on', true, 'mando', me.is_admin,
    'precio', coalesce((select value::int from app_config where key = 'bingo_precio'), 20), 'casa', coalesce((select value::int from app_config where key = 'bingo_casa'), 10),
    'juego', case when g.id is not null then json_build_object('id', g.id, 'estado', g.estado, 'opener', g.opener, 'secs', g.secs, 'precio', g.precio, 'starts_at', g.starts_at, 'avisado', g.called_at is not null,
      'linea', pl, 'bingo', pb,
      'gente', (select coalesce(json_agg(json_build_object('id', x.player_id, 'n', x.n) order by x.at), '[]'::json) from (select player_id, count(*) as n, min(at) as at from bingo_cards where game_id = g.id group by player_id) x),
      'mios', case when g.estado = 'sala' then (select coalesce(json_agg(nums order by n), '[]'::json) from bingo_cards where game_id = g.id and player_id = p_id) end,
      'cartas', case when g.estado <> 'sala' and p_con is distinct from g.id then (select json_agg(json_build_object('p', player_id, 'n', n, 'nums', nums) order by player_id, n) from bingo_cards where game_id = g.id) end,
      -- lo que ha salido y lo que saldrá en el próximo minuto; después de la bola del bingo no hay más
      'bolas', case when g.estado <> 'sala' then to_json(g.bolas[1:(select count(*) from generate_series(1, g.bingo) i where g.estado = 'fin' or g.starts_at + make_interval(secs => bg_t(i, g.secs, g.linea)::float8) <= now() + interval '60 seconds')::int]) end) end,
    'now', clock_timestamp());
end $$;

create or replace function bingo_abrir(p_id int, p_pin text, p_secs numeric default 6) returns void language plpgsql security definer set search_path = public as $$
declare me players; v bigint;
begin
  me := tp_admin(p_id, p_pin);
  if not bg_abierto(me) then raise exception 'El bingo todavía no está abierto'; end if;
  select id into v from bingo_games where prueba = me.hidden and estado = 'juego' and ends_at <= now();
  if v is not null then perform bg_pagar(v); end if;
  if exists (select 1 from bingo_games where prueba = me.hidden and estado in ('sala', 'juego')) then raise exception 'Ya hay una partida en marcha'; end if;
  insert into bingo_games(opener, prueba, secs, casa, precio) values (p_id, me.hidden, p_secs,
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

-- ¡Que empiece! Se cierran los cartones, se baraja el bombo y queda decidido quién gana. La primera bola sale tras la cuenta atrás.
create or replace function bingo_empezar(p_id int, p_pin text, p_game bigint) returns void language plpgsql security definer set search_path = public as $$
declare me players; g bingo_games; bs int[]; l int; b int; t0 timestamptz;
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
  select min(linea), min(bingo) into l, b from bingo_cards where game_id = g.id;
  t0 := clock_timestamp() + interval '20 seconds';
  update bingo_games set estado = 'juego', bolas = bs, linea = l, bingo = b, starts_at = t0, ends_at = t0 + make_interval(secs => (bg_t(b, g.secs, l) + 6)::float8) where id = g.id;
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

revoke all on function bg_carton(), bg_t(int, numeric, int), bg_bote(bigint), bg_abierto(players), bg_pagar(bigint) from public, anon, authenticated;
revoke all on function get_bingo(int, text, bigint), bingo_abrir(int, text, numeric), bingo_carton(int, text, bigint), bingo_empezar(int, text, bigint), bingo_anular(int, text, bigint), bingo_avisar(int, text, bigint) from public;
grant execute on function get_bingo(int, text, bigint), bingo_abrir(int, text, numeric), bingo_carton(int, text, bigint), bingo_empezar(int, text, bigint), bingo_anular(int, text, bigint), bingo_avisar(int, text, bigint) to anon, authenticated;
