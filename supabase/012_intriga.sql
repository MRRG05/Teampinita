-- Intriga del siguiente juego: qué día viene, a qué hora se abre y su silueta, sin decir a quién está dedicado.
-- "now" sirve para que la cuenta atrás vaya con el reloj del servidor y no con el de cada móvil.
create or replace function get_teaser(p_id int, p_pin text) returns json
language plpgsql stable security definer set search_path = public as $$
declare n days;
begin
  perform tp_auth(p_id, p_pin);
  select * into n from days where day > tp_today() order by day limit 1;
  return json_build_object('now', now(), 'next', case when n.day is null then null else json_build_object(
    'day', n.day, 'opens_at', n.day::timestamp at time zone 'Europe/Madrid', 'k', n.game_key, 'games', case when n.game2_key is null then 1 else 2 end,
    'first', n.counts and not exists (select 1 from days where counts and day < n.day)) end);
end $$;
revoke all on function get_teaser(int, text) from public;
grant execute on function get_teaser(int, text) to anon, authenticated;
