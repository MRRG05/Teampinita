-- Piñatazo, la defensa de torres del grupo, en el Salón (Miguel, 1-ene, tarjeta: «En el Salón, con piñitas»).
-- Se juega cuando se quiera, sin intentos ni puntos para la liga. Solo añade: no redefine ninguna función ni toca partidas, puntos ni mensajes.
--  - Ranking propio en cada mapa y dificultad: las oleadas que ha superado cada uno en su mejor partida. Si empatan, va delante quien acabó con más regalos a salvo.
--  - Unas pocas piñitas al superar las oleadas 10, 20, 30 y 40 (10 + 20 + 30 + 40 por partida), con un tope de 100 por día de juego.
--  - Se juega en el móvil, así que las oleadas las dice el móvil. Por eso hay tope al día y cada premio se paga una sola vez por partida.
--  - Las piñitas son filas 'regalo' de casino_mov, que tp_pinitas y tp_saldo ya suman.
-- Se enciende con la clave 'pinatazo' de app_config (desde cuándo); antes de esa hora solo lo ve «Modo pruebas». Borrarla lo esconde.
set local lock_timeout = '3s';

create table if not exists pinatazo (
  player_id int not null references players(id) on delete cascade,
  game bigint not null, -- lo pone el móvil: la hora a la que empezó esa partida
  mapa text not null check (mapa in ('pinos', 'playa', 'feria')),
  dif text not null check (dif in ('tranqui', 'normal', 'bestia')),
  ola int not null check (ola > 0), -- la última oleada superada
  regalos int not null check (regalos > 0), -- los que quedaban bajo el árbol al superarla
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  primary key (player_id, game)
);
alter table pinatazo enable row level security;
revoke all on pinatazo from public, anon, authenticated;

create or replace function pz_abierto(me players) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from app_config where key = 'pinatazo' and (me.hidden or now() >= value::timestamptz))
$$;

-- Piñitas que da en total una partida que ha superado esa oleada: 10 + 20 + 30 + 40. Las mismas que PREMIOS en src/pinatazo/datos.js
create or replace function pz_vale(p_ola int) returns int language sql immutable as $$
  select case when p_ola >= 40 then 100 when p_ola >= 30 then 60 when p_ola >= 20 then 30 when p_ola >= 10 then 10 else 0 end
$$;

create or replace function pz_hoy(p_player int) returns int language sql stable security definer set search_path = public as $$
  select coalesce(sum(amount), 0)::int from casino_mov where player_id = p_player and created_at > now() - interval '26 hours' and what = 'regalo' and detail ? 'pinatazo' and tp_dia(created_at) = tp_today()
$$;

create or replace function pz_ver(me players) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('on', true, 'hoy', pz_hoy(me.id), 'tope', case when exists (select 1 from app_config where key = 'casino') then 100 else 0 end,
    'rank', (select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'name', x.name, 'emoji', x.emoji, 'mapa', x.mapa, 'dif', x.dif, 'ola', x.ola, 'regalos', x.regalos, 'rank', x.puesto) order by x.mapa, x.dif, x.puesto, x.name), '[]'::jsonb)
      from (select y.id, p.name, p.emoji, y.mapa, y.dif, y.ola, y.regalos, rank() over (partition by y.mapa, y.dif order by y.ola desc, y.regalos desc) as puesto
        from (select distinct on (z.player_id, z.mapa, z.dif) z.player_id as id, z.mapa, z.dif, z.ola, z.regalos from pinatazo z order by z.player_id, z.mapa, z.dif, z.ola desc, z.regalos desc) y
        join players p on p.id = y.id and not p.hidden) x))
$$;

create or replace function get_pinatazo(p_id int, p_pin text) returns json language plpgsql stable security definer set search_path = public as $$
declare me players;
begin
  me := tp_auth(p_id, p_pin);
  if not pz_abierto(me) then return json_build_object('on', false); end if;
  return pz_ver(me)::json;
end $$;

-- Apunta por dónde va una partida. Se puede repetir: se queda con la oleada más alta y cada premio se paga una sola vez por partida
create or replace function save_pinatazo(p_id int, p_pin text, p_game bigint, p_mapa text, p_dif text, p_ola int, p_regalos int) returns json language plpgsql security definer set search_path = public as $$
declare me players; antes pinatazo; pago int := 0;
begin
  me := tp_auth(p_id, p_pin);
  if not pz_abierto(me) then raise exception 'Piñatazo no está abierto'; end if;
  if p_game is null or p_game <= 0 or p_mapa is null or p_mapa not in ('pinos', 'playa', 'feria') or p_dif is null or p_dif not in ('tranqui', 'normal', 'bestia')
    or p_ola is null or p_ola not between 1 and 500 or p_regalos is null or p_regalos not between 1 and 200 then raise exception 'Esa partida no cuadra'; end if;
  perform pg_advisory_xact_lock(724018, p_id); -- el mismo cerrojo que el resto del casino
  select * into antes from pinatazo where player_id = p_id and game = p_game;
  if antes.game is not null and (antes.mapa <> p_mapa or antes.dif <> p_dif) then raise exception 'Esa partida no cuadra'; end if;
  insert into pinatazo(player_id, game, mapa, dif, ola, regalos) values (p_id, p_game, p_mapa, p_dif, p_ola, p_regalos)
    on conflict (player_id, game) do update set ola = excluded.ola, regalos = excluded.regalos, updated_at = now() where excluded.ola > pinatazo.ola;
  if pz_vale(p_ola) > pz_vale(coalesce(antes.ola, 0)) and exists (select 1 from app_config where key = 'casino') then
    pago := greatest(0, least(pz_vale(p_ola) - pz_vale(coalesce(antes.ola, 0)), 100 - pz_hoy(p_id)));
    if pago > 0 then insert into casino_mov(player_id, what, amount, detail) values (p_id, 'regalo', pago, jsonb_build_object('pinatazo', p_game, 'ola', p_ola)); end if;
  end if;
  return (pz_ver(me) || jsonb_build_object('gana', pago))::json;
end $$;

revoke all on function pz_abierto(players), pz_vale(int), pz_hoy(int), pz_ver(players) from public, anon, authenticated;
revoke all on function get_pinatazo(int, text), save_pinatazo(int, text, bigint, text, text, int, int) from public;
grant execute on function get_pinatazo(int, text), save_pinatazo(int, text, bigint, text, text, int, int) to anon, authenticated;
