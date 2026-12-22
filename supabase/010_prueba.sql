-- Prueba general antes del lanzamiento (21-dic)
-- Margen para terminar una partida empezada antes de medianoche: 20 min (Ventanilla dura 10-15 min).
create or replace function finish_attempt(p_id int, p_pin text, p_attempt bigint, p_score int) returns void
language plpgsql security definer set search_path = public as $$
declare a attempts; d days;
begin
  perform tp_auth(p_id, p_pin);
  select * into a from attempts where id = p_attempt and player_id = p_id;
  if not found then raise exception 'Intento no encontrado'; end if;
  if a.finished_at is not null then raise exception 'Ese intento ya terminó'; end if;
  select * into d from days where day = a.day;
  if a.started_at >= d.reveal_at then raise exception 'Se acabó el tiempo de este día'; end if;
  if now() > d.reveal_at + interval '20 minutes' then raise exception 'Se acabó el tiempo de este día'; end if;
  update attempts set finished_at = now(), score = greatest(0, least(p_score, 100000)) where id = p_attempt;
end $$;
