-- Piñaball, el pinball del casino (Miguel, 31-dic: «Yo lo pondría hoy a las 20:00 como regalo de fin de año»).
-- Desde el 1-ene ya no hay tope de partidas: pinball_empieza vigente, en 235_pinball_sin_tope.sql. Los escalones de pb_veces vigentes, en 240_pinball_paga_mas.sql. Y get_pinball vigente, con el ranking de siempre, en 250_pinball_ranking_global.sql.
-- Solo añade: no redefine ninguna función ni toca partidas, puntos de la liga ni mensajes.
--  - 10, 20 o 50 piñitas por partida, 10 partidas por día de juego. Se cobra según los puntos (pb_veces, igual que ESCALONES en src/pinball/premios.js).
--  - El 10 % de lo apostado cada día va al bote del día, que se lleva la mejor marca. Lo pone la casa: no se descuenta de lo que se cobra.
--  - La partida se juega en el móvil, así que los puntos los dice el móvil. Por eso hay tope de partidas y de puntos por segundo.
--  - El dinero son filas 'pinball' de casino_mov (tp_saldo y tp_pinitas ya las suman): una al empezar, otra al cobrar y otra con el bote.
-- Se enciende con la clave 'pinball' de app_config (desde cuándo); antes solo lo ve «Modo pruebas». Borrarla lo esconde.
set local lock_timeout = '3s';

create table if not exists pinball_plays (
  id bigint generated always as identity primary key,
  player_id int not null references players on delete cascade,
  day date not null,
  stake int not null check (stake in (10, 20, 50)),
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  puntos bigint check (puntos >= 0),
  paid int not null default 0 check (paid >= 0)
);
create index if not exists pinball_plays_dia on pinball_plays (day, player_id);
create table if not exists pinball_botes (
  day date primary key,
  player_id int references players on delete set null, -- nulo: ese día no acabó nadie ninguna partida
  puntos bigint,
  n int not null default 0,
  paid_at timestamptz not null default now()
);
alter table pinball_plays enable row level security;
alter table pinball_botes enable row level security;
revoke all on pinball_plays, pinball_botes from public, anon, authenticated;

create or replace function pb_abierto(p players) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from app_config where key = 'pinball' and (p.hidden or now() >= value::timestamptz)) and exists (select 1 from app_config where key = 'casino')
$$;
create or replace function pb_veces(p_puntos bigint) returns numeric language sql immutable as $$
  select case when p_puntos >= 4000000 then 10 when p_puntos >= 1500000 then 3 when p_puntos >= 400000 then 1.5 when p_puntos >= 90000 then 1 when p_puntos >= 30000 then 0.5 else 0 end
$$;
create or replace function pb_bote(p_day date) returns int
language sql stable security definer set search_path = public as $$
  select coalesce(floor(sum(y.stake) * 0.1), 0)::int from pinball_plays y join players p on p.id = y.player_id and not p.hidden where y.day = p_day
$$;
-- La mejor marca de cada persona en un día. Si empatan, va delante quien la hizo antes
create or replace function pb_rank(p_day date) returns table(player_id int, puntos bigint, at timestamptz)
language sql stable security definer set search_path = public as $$
  select * from (select distinct on (y.player_id) y.player_id, y.puntos, y.finished_at from pinball_plays y join players p on p.id = y.player_id and not p.hidden
    where y.day = p_day and y.puntos > 0 order by y.player_id, y.puntos desc, y.finished_at) x order by x.puntos desc, x.finished_at
$$;

-- El bote se paga solo cuando alguien entra media hora después del cierre: hasta entonces puede acabar quien estuviera jugando
create or replace function pb_pagar() returns void
language plpgsql volatile security definer set search_path = public as $$
declare d date; g record; b int;
begin
  for d in select distinct y.day from pinball_plays y where y.day < tp_today() and y.day >= tp_today() - 8 and now() >= tp_abre(y.day + 1) + interval '30 minutes'
      and not exists (select 1 from pinball_botes z where z.day = y.day) order by 1 loop
    select * into g from pb_rank(d) limit 1; b := pb_bote(d);
    insert into pinball_botes(day, player_id, puntos, n) values (d, g.player_id, g.puntos, case when g.player_id is null then 0 else b end) on conflict do nothing;
    if not found then continue; end if; -- lo acaba de pagar otra persona que ha entrado a la vez
    if g.player_id is not null and b > 0 then
      insert into casino_mov(player_id, what, amount, detail) values (g.player_id, 'pinball', b, jsonb_build_object('bote', d, 'puntos', g.puntos));
    end if;
  end loop;
end $$;

create or replace function get_pinball(p_id int, p_pin text) returns json
language plpgsql volatile security definer set search_path = public as $$
declare me players; hoy date := tp_today();
begin
  me := tp_auth(p_id, p_pin);
  if not pb_abierto(me) then return json_build_object('on', false, 'now', clock_timestamp(), 'abre', (select value::timestamptz from app_config where key = 'pinball')); end if;
  perform pb_pagar();
  return json_build_object('on', true, 'now', clock_timestamp(), 'day', hoy,
    'hoy', (select count(*) from pinball_plays where player_id = p_id and day = hoy),
    'mejor', coalesce((select max(puntos) from pinball_plays where player_id = p_id and day = hoy), 0),
    'bote', pb_bote(hoy),
    'rank', (select coalesce(json_agg(json_build_object('id', r.player_id, 'puntos', r.puntos) order by r.puntos desc, r.at), '[]'::json) from pb_rank(hoy) r),
    'ayer', (select json_build_object('id', z.player_id, 'puntos', z.puntos, 'n', z.n) from pinball_botes z where z.day = hoy - 1 and z.player_id is not null),
    'record', (select json_build_object('id', y.player_id, 'puntos', y.puntos) from pinball_plays y join players p on p.id = y.player_id and not p.hidden where y.puntos > 0 order by y.puntos desc, y.finished_at limit 1));
end $$;

create or replace function pinball_empieza(p_id int, p_pin text, p_stake int) returns json
language plpgsql security definer set search_path = public as $$
declare me players; hoy date := tp_today(); n int; k bigint;
begin
  me := tp_auth(p_id, p_pin);
  if not pb_abierto(me) then raise exception 'El Piñaball aún no ha abierto'; end if;
  if p_stake is null or p_stake not in (10, 20, 50) then raise exception 'Apuesta no válida'; end if;
  perform pg_advisory_xact_lock(724018, p_id); -- el mismo cerrojo que el resto del casino
  select count(*) into n from pinball_plays where player_id = p_id and day = hoy;
  if n >= 10 then raise exception 'Por hoy ya está. Mañana, más.'; end if;
  if p_stake > tp_saldo(p_id) then raise exception 'No te llegan las piñitas'; end if;
  insert into pinball_plays(player_id, day, stake) values (p_id, hoy, p_stake) returning id into k;
  insert into casino_mov(player_id, what, amount, detail) values (p_id, 'pinball', -p_stake, jsonb_build_object('id', k));
  return json_build_object('id', k, 'quedan', 9 - n);
end $$;

-- Cobrar. Si se corta la conexión y se manda dos veces, vale la primera y no se cobra otra vez
create or replace function pinball_acaba(p_id int, p_pin text, p_play bigint, p_puntos bigint) returns json
language plpgsql security definer set search_path = public as $$
declare y pinball_plays; s numeric; g int;
begin
  perform tp_auth(p_id, p_pin);
  perform pg_advisory_xact_lock(724018, p_id);
  select * into y from pinball_plays where id = p_play and player_id = p_id for update;
  if not found then raise exception 'Esa partida no es tuya'; end if;
  if y.finished_at is not null then return json_build_object('paga', y.paid, 'puntos', y.puntos); end if;
  if p_puntos is null or p_puntos < 0 then raise exception 'Puntos no válidos'; end if;
  if now() >= tp_abre(y.day + 1) + interval '30 minutes' then raise exception 'Esa partida ya se ha cerrado'; end if;
  s := extract(epoch from now() - y.started_at);
  if p_puntos > 30000 + 30000 * s then raise exception 'Esa marca no puede ser'; end if;
  g := round(y.stake * pb_veces(p_puntos))::int;
  update pinball_plays set finished_at = now(), puntos = p_puntos, paid = g where id = p_play;
  if g > 0 then insert into casino_mov(player_id, what, amount, detail) values (p_id, 'pinball', g, jsonb_build_object('id', p_play, 'puntos', p_puntos)); end if;
  return json_build_object('paga', g, 'puntos', p_puntos);
end $$;

revoke all on function pb_abierto(players), pb_veces(bigint), pb_bote(date), pb_rank(date), pb_pagar(), get_pinball(int, text), pinball_empieza(int, text, int), pinball_acaba(int, text, bigint, bigint) from public, anon, authenticated;
grant execute on function get_pinball(int, text), pinball_empieza(int, text, int), pinball_acaba(int, text, bigint, bigint) to anon, authenticated;
