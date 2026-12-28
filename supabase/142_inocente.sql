-- Regalo de los Inocentes (Miguel, 28-dic 17:10: «99 piñitas está bien»), guiño a los 9,99 € del Premium de mentira.
-- 99 piñitas por persona, una sola vez, haya picado o no: se cobran con el botón del «¡Inocente!», desde las 17:30 del 28 y hasta que acabe la liga.
-- Es una fila 'regalo' de casino_mov, que tp_pinitas y tp_saldo ya suman. Devuelve lo que se acaba de regalar, o 0. No toca partidas, puntos ni mensajes.
set local lock_timeout = '3s';
create or replace function casino_inocente(p_id int, p_pin text) returns int language plpgsql security definer set search_path = public as $$
begin
  perform tp_auth(p_id, p_pin);
  if now() < '2026-12-28T17:30:00+01:00' or now() >= '2027-01-07T00:00:00+01:00' then return 0; end if;
  perform pg_advisory_xact_lock(724018, p_id); -- el mismo cerrojo que el resto del casino
  if exists (select 1 from casino_mov where player_id = p_id and what = 'regalo' and detail ? 'inocente') then return 0; end if;
  insert into casino_mov(player_id, what, amount, detail) values (p_id, 'regalo', 99, jsonb_build_object('inocente', 2026));
  return 99;
end $$;
revoke all on function casino_inocente(int, text) from public;
grant execute on function casino_inocente(int, text) to anon, authenticated;
