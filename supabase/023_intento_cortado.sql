-- Si una partida que puntúa se queda a medias (se cierra el juego, el móvil…), se devuelve el intento solo (Miguel, 23-dic).
-- Como mucho uno por juego y día, para que nadie cierre a propósito cuando va perdiendo: nunca hay más de 3 partidas acabadas.
-- Si ese día ya se le regaló uno a mano (extra_tries) no se suman: vale el mayor. No toca ninguna partida.
create or replace function tp_tries(p_player int, p_day date, p_slot int) returns int
language sql stable security definer set search_path = public as $$
  select 3 + greatest(
    coalesce((select n from extra_tries where player_id = p_player and day = p_day and slot = p_slot), 0),
    case when exists (select 1 from attempts where player_id = p_player and day = p_day and slot = p_slot and kind = 'scored' and finished_at is null) then 1 else 0 end)
$$;
