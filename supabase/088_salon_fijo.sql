-- Ingreso diario del Salón sin rejugar, para la cuenta que diga la clave 'salon_fijo' de app_config (su número de jugador).
-- Es un sustituto: se ingresa lo que falte hasta el tope del día (300) y cuenta como cobrado, así que ese día ya no se gana más rejugando.
-- Solo piñitas: no crea partidas ni marcas, no da rascas y no toca la liga. Un ingreso por día de juego, a las 22:05.
-- Se apaga borrando la clave (lo ya ingresado se queda). Sin la clave, nadie recibe nada.
create unique index if not exists casino_mov_salon_fijo on casino_mov(player_id, (detail->>'salon')) where what = 'regalo' and detail ? 'salon';

create or replace function tp_salon_hoy(p_player int) returns int
language sql stable security definer set search_path = public as $$
  select (coalesce((select sum(paid) from salon_plays where player_id = p_player and tp_dia(finished_at) = tp_today()), 0)
    + coalesce((select sum(amount) from casino_mov where player_id = p_player and what = 'regalo' and detail->>'salon' = tp_today()::text), 0))::int
$$;

create or replace function tp_salon_fijo(p_day date default tp_today()) returns void
language plpgsql security definer set search_path = public as $$
declare v int; falta int;
begin
  select p.id into v from app_config c join players p on p.id::text = c.value where c.key = 'salon_fijo' and not p.hidden;
  if v is null or not exists (select 1 from app_config where key = 'casino') then return; end if;
  perform pg_advisory_xact_lock(724021, v); -- el mismo cerrojo que al cobrar una partida
  select 300 - coalesce(sum(paid), 0) into falta from salon_plays where player_id = v and tp_dia(finished_at) = p_day;
  if falta > 0 then
    insert into casino_mov(player_id, what, amount, detail) values (v, 'regalo', falta, jsonb_build_object('salon', p_day)) on conflict do nothing;
  end if;
end $$;
revoke all on function tp_salon_hoy(int), tp_salon_fijo(date) from public, anon, authenticated;

select cron.schedule('tp-salon-fijo', '5 21 * * *', 'select tp_salon_fijo()');
