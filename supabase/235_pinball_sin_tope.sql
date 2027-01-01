-- Piñaball sin tope de partidas (Miguel, 1-ene: «Quitale el limite al piñaball»). Parte de la 215: solo cambia pinball_empieza,
-- que ya no cuenta las partidas del día. Premios, bote y tope de puntos por segundo siguen igual.
set local lock_timeout = '3s';
create or replace function pinball_empieza(p_id int, p_pin text, p_stake int) returns json
language plpgsql security definer set search_path = public as $$
declare me players; k bigint;
begin
  me := tp_auth(p_id, p_pin);
  if not pb_abierto(me) then raise exception 'El Piñaball aún no ha abierto'; end if;
  if p_stake is null or p_stake not in (10, 20, 50) then raise exception 'Apuesta no válida'; end if;
  perform pg_advisory_xact_lock(724018, p_id); -- el mismo cerrojo que el resto del casino
  if p_stake > tp_saldo(p_id) then raise exception 'No te llegan las piñitas'; end if;
  insert into pinball_plays(player_id, day, stake) values (p_id, tp_today(), p_stake) returning id into k;
  insert into casino_mov(player_id, what, amount, detail) values (p_id, 'pinball', -p_stake, jsonb_build_object('id', k));
  return json_build_object('id', k);
end $$;
