-- Más cosas que tirar en el póker (26-dic): chancla, huevo, tarta, gallina, billetes y abrazo. Es la función de la 075 con la lista más larga; no toca datos.
set local lock_timeout = '3s';
create or replace function poker_tira(p_id int, p_pin text, p_seat int, p_what text) returns void language plpgsql security definer set search_path = public as $$
declare s poker_seats;
begin
  perform tp_auth(p_id, p_pin);
  select * into s from poker_seats where player_id = p_id;
  if s.player_id is null then raise exception 'Siéntate primero'; end if;
  if p_what is null or p_what not in ('tomate','nieve','beso','brindis','pina','carbon','chancla','huevo','tarta','gallina','billetes','abrazo') then raise exception 'Eso no se puede tirar'; end if;
  if p_seat = s.seat or not exists (select 1 from poker_seats where table_id = s.table_id and seat = p_seat) then raise exception 'Ahí ya no hay nadie'; end if;
  if s.tiro_at > now() - interval '2 seconds' then raise exception 'Espera, que te embalas'; end if;
  update poker_seats set tiro = jsonb_build_object('a', p_seat, 'k', p_what, 'n', coalesce((tiro->>'n')::int, 0) + 1), tiro_at = now() where player_id = p_id;
end $$;
