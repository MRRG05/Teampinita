-- El impostor puede parar la partida cuando crea saber la palabra: queda descubierto y la dice, una sola vez.
-- Si acierta ganan los impostores; si falla está fuera (con otro impostor suelto se sigue; si era el único, gana el grupo).
-- Solo añade una función: lo de después (decir la palabra, rendirse, seguir o acabar) es lo mismo que cuando lo pillan en una votación.
set local lock_timeout = '3s';

create or replace function impostor_parar(p_id int, p_pin text, p_game bigint) returns void language plpgsql security definer set search_path = public as $$
declare g im_games;
begin
  perform tp_auth(p_id, p_pin);
  select * into g from im_games where id = p_game for update;
  if g.id is null or g.estado not in ('pistas', 'votar') then raise exception 'Ahora no se puede parar la partida'; end if;
  if not exists (select 1 from im_players where game_id = g.id and player_id = p_id and impostor and fuera is null) then raise exception 'Solo puede pararla el impostor'; end if;
  -- si se estaba votando, esa votación no vale: ni cuenta como fallo ni da puntos
  delete from im_votos where game_id = g.id and ronda = g.ronda;
  update im_players set fuera = g.ronda where game_id = g.id and player_id = p_id;
  update im_games set estado = 'adivina', adivina = p_id, turno = null, v = v + 1, changed_at = now(),
    rondas = rondas || jsonb_build_object('r', g.ronda, 'sale', p_id, 'imp', true, 'para', true, 'at', clock_timestamp(), 'votos', '[]'::jsonb) where id = g.id;
end $$;

revoke all on function impostor_parar(int, text, bigint) from public;
grant execute on function impostor_parar(int, text, bigint) to anon, authenticated;
