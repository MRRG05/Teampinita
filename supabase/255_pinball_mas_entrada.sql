-- Piñaball: se puede meter más y paga un poco más (Miguel, 2-ene: «el piñaball piden poder meter más de entrada (y que dé un poco más
-- de mínimo a máximo) dicen que 5M es imposible»). Entrada nueva de 100. Todos los premios llegan antes: x0,5 desde 25.000 (antes
-- 30.000), x1 desde 60.000 (75.000) y x1,5 desde 150.000 (200.000); hay uno más, x2 desde 500.000; el del millón sube de x3 a x4, y el
-- x10 baja de 4.000.000 a 2.500.000, que ya se ha pasado una vez. Nadie cobra menos que antes y lo ya cobrado no se toca.
-- Los mismos escalones, en ESCALONES de src/pinball/premios.js, y las mismas entradas, en FICHAS.
set local lock_timeout = '3s';
alter table pinball_plays drop constraint if exists pinball_plays_stake_check;
alter table pinball_plays add constraint pinball_plays_stake_check check (stake in (10, 20, 50, 100));

create or replace function pb_veces(p_puntos bigint) returns numeric language sql immutable as $$
  select case when p_puntos >= 2500000 then 10 when p_puntos >= 1000000 then 4 when p_puntos >= 500000 then 2 when p_puntos >= 150000 then 1.5 when p_puntos >= 60000 then 1 when p_puntos >= 25000 then 0.5 else 0 end
$$;

-- Como la de 235_pinball_sin_tope.sql, con la entrada de 100
create or replace function pinball_empieza(p_id int, p_pin text, p_stake int) returns json
language plpgsql security definer set search_path = public as $$
declare me players; k bigint;
begin
  me := tp_auth(p_id, p_pin);
  if not pb_abierto(me) then raise exception 'El Piñaball aún no ha abierto'; end if;
  if p_stake is null or p_stake not in (10, 20, 50, 100) then raise exception 'Apuesta no válida'; end if;
  perform pg_advisory_xact_lock(724018, p_id); -- el mismo cerrojo que el resto del casino
  if p_stake > tp_saldo(p_id) then raise exception 'No te llegan las piñitas'; end if;
  insert into pinball_plays(player_id, day, stake) values (p_id, tp_today(), p_stake) returning id into k;
  insert into casino_mov(player_id, what, amount, detail) values (p_id, 'pinball', -p_stake, jsonb_build_object('id', k));
  return json_build_object('id', k);
end $$;
