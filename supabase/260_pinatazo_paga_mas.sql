-- Piñatazo da más piñitas (Miguel, 2-ene: «Piñatazo tiene que dar más piñas»). Va detrás de la 245.
--  - Antes: 10, 20, 30 y 40 al superar las oleadas 10, 20, 30 y 40, y 100 al día como mucho. Con una sola partida buena ya no daba más.
--  - Ahora: premio cada cinco oleadas, que es cuando vienen los jefes: 250 hasta la 40 y otras 310 hasta la 60; después, 100 cada cinco.
--    En Tranqui, la mitad; en Bestia, la mitad más. En ninguna se gana menos que antes. Tope: 500 por día de juego.
--  - Cada premio se sigue pagando una sola vez por partida, y lo ya pagado no se toca: una partida a medias cobra lo nuevo desde donde iba.
-- Para cambiar las cifras basta con pz_premios(): la app las recibe de aquí (pz_ver) y las de src/pinatazo/datos.js son solo para el ensayo.
-- Redefine pz_ver y save_pinatazo, que son de la 245, partiendo de la versión en vivo. pz_vale(int) se queda sin usar.
set local lock_timeout = '3s';

create or replace function pz_premios() returns jsonb language sql immutable as $$
  select '{"olas": [[5, 10], [10, 20], [15, 20], [20, 30], [25, 30], [30, 40], [35, 40], [40, 60], [45, 60], [50, 70], [55, 80], [60, 100]], "luego": 100, "por": {"tranqui": 0.5, "normal": 1, "bestia": 1.5}, "tope": 500}'::jsonb
$$;

-- Piñitas que da en total una partida que ha superado esa oleada en esa dificultad
create or replace function pz_vale(p_ola int, p_dif text) returns int language sql immutable as $$
  select round((coalesce((select sum((x ->> 1)::int) from jsonb_array_elements(p -> 'olas') x where (x ->> 0)::int <= p_ola), 0)
    + greatest(0, (p_ola - (p -> 'olas' -> -1 ->> 0)::int) / 5) * (p ->> 'luego')::int) * (p -> 'por' ->> p_dif)::numeric)::int
  from (select pz_premios() as p) q
$$;

create or replace function pz_ver(me players) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('on', true, 'hoy', pz_hoy(me.id), 'tope', case when exists (select 1 from app_config where key = 'casino') then (pz_premios() ->> 'tope')::int else 0 end, 'premios', pz_premios(),
    'rank', (select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'name', x.name, 'emoji', x.emoji, 'mapa', x.mapa, 'dif', x.dif, 'ola', x.ola, 'regalos', x.regalos, 'rank', x.puesto) order by x.mapa, x.dif, x.puesto, x.name), '[]'::jsonb)
      from (select y.id, p.name, p.emoji, y.mapa, y.dif, y.ola, y.regalos, rank() over (partition by y.mapa, y.dif order by y.ola desc, y.regalos desc) as puesto
        from (select distinct on (z.player_id, z.mapa, z.dif) z.player_id as id, z.mapa, z.dif, z.ola, z.regalos from pinatazo z order by z.player_id, z.mapa, z.dif, z.ola desc, z.regalos desc) y
        join players p on p.id = y.id and not p.hidden) x))
$$;

create or replace function save_pinatazo(p_id int, p_pin text, p_game bigint, p_mapa text, p_dif text, p_ola int, p_regalos int) returns json language plpgsql security definer set search_path = public as $$
declare me players; antes pinatazo; pago int := 0; da int;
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
  da := pz_vale(p_ola, p_dif) - pz_vale(coalesce(antes.ola, 0), p_dif);
  if da > 0 and exists (select 1 from app_config where key = 'casino') then
    pago := greatest(0, least(da, (pz_premios() ->> 'tope')::int - pz_hoy(p_id)));
    if pago > 0 then insert into casino_mov(player_id, what, amount, detail) values (p_id, 'regalo', pago, jsonb_build_object('pinatazo', p_game, 'ola', p_ola)); end if;
  end if;
  return (pz_ver(me) || jsonb_build_object('gana', pago))::json;
end $$;

revoke all on function pz_premios(), pz_vale(int, text) from public, anon, authenticated;
