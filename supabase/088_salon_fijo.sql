-- Ingreso diario del Salón sin rejugar, para la cuenta que diga la clave 'salon_fijo' de app_config (su número de jugador).
-- Son 200 piñitas por día de juego, a las 22:05 (la clave opcional 'salon_fijo_n' cambia la cifra), y ese día el cupo de 300 cuenta como completo:
-- rejugar ya no suma más. Si ya se había cobrado algo ese día, nunca se pasa de 300 entre las dos cosas.
-- Solo piñitas: no crea partidas ni marcas, no da rascas y no toca la liga. Se apaga borrando la clave (lo ya ingresado se queda). Sin la clave, nadie recibe nada.
create unique index if not exists casino_mov_salon_fijo on casino_mov(player_id, (detail->>'salon')) where what = 'regalo' and detail ? 'salon';

create or replace function tp_salon_hoy(p_player int) returns int
language sql stable security definer set search_path = public as $$
  select case when exists (select 1 from casino_mov where player_id = p_player and what = 'regalo' and detail->>'salon' = tp_today()::text) then 300
    else (select coalesce(sum(paid), 0)::int from salon_plays where player_id = p_player and tp_dia(finished_at) = tp_today()) end
$$;

create or replace function tp_salon_fijo(p_day date default tp_today()) returns void
language plpgsql security definer set search_path = public as $$
declare v int; toca int;
begin
  select p.id into v from app_config c join players p on p.id::text = c.value where c.key = 'salon_fijo' and not p.hidden;
  if v is null or not exists (select 1 from app_config where key = 'casino') then return; end if;
  perform pg_advisory_xact_lock(724021, v); -- el mismo cerrojo que al cobrar una partida
  select least(coalesce((select value::int from app_config where key = 'salon_fijo_n'), 200), 300 - coalesce(sum(paid), 0)) into toca from salon_plays where player_id = v and tp_dia(finished_at) = p_day;
  if toca > 0 then
    insert into casino_mov(player_id, what, amount, detail) values (v, 'regalo', toca, jsonb_build_object('salon', p_day)) on conflict do nothing;
  end if;
end $$;
revoke all on function tp_salon_hoy(int), tp_salon_fijo(date) from public, anon, authenticated;

select cron.schedule('tp-salon-fijo', '5 21 * * *', 'select tp_salon_fijo()');
