-- Regalo de estreno (Miguel, 25-dic: «regala unas pocas monedas cuando entren por primera vez en la tragaperras nueva y en el blackjack»).
-- 50 piñitas por persona y juego, una sola vez, y solo cuando el juego está abierto. Es una fila 'regalo' de casino_mov, que tp_pinitas ya suma.
-- Devuelve lo que se acaba de regalar, o 0. No toca partidas, puntos ni mensajes.
set local lock_timeout = '3s';
create or replace function casino_estreno(p_id int, p_pin text, p_juego text) returns int language plpgsql security definer set search_path = public as $$
declare me players;
begin
  me := tp_auth(p_id, p_pin);
  if not exists (select 1 from app_config where key = 'casino') or not coalesce(case p_juego when 'blackjack' then bj_abierto(me) when 'traga' then tp_traga_bonus(p_id) end, false) then return 0; end if;
  perform pg_advisory_xact_lock(724018, p_id); -- el mismo cerrojo que el resto del casino
  if exists (select 1 from casino_mov where player_id = p_id and what = 'regalo' and detail->>'estreno' = p_juego) then return 0; end if;
  insert into casino_mov(player_id, what, amount, detail) values (p_id, 'regalo', 50, jsonb_build_object('estreno', p_juego));
  return 50;
end $$;
revoke all on function casino_estreno(int, text, text) from public;
grant execute on function casino_estreno(int, text, text) to anon, authenticated;
