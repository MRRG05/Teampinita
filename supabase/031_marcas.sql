-- Ranking de cada juego ya cerrado (Miguel, 23-dic): la mejor marca de cada uno, sumando las partidas de la liga y las que se
-- repiten después en el Salón. Es solo para picarse: no da puntos y no cambia partidas, ranking, trofeos ni mensajes.
create or replace function get_marcas(p_id int, p_pin text) returns json
language plpgsql stable security definer set search_path = public as $$
begin
  perform tp_auth(p_id, p_pin);
  return (
    with d as (select day from days where counts and now() >= reveal_at),
    t as (
      select a.player_id, a.day, a.slot, coalesce(a.score, 0) as score, false as salon from attempts a join d on d.day = a.day where a.kind = 'scored'
      union all
      select s.player_id, s.day, s.slot, s.score, true from salon_plays s join d on d.day = s.day where s.finished_at is not null and s.score > 0),
    m as (select t.day, t.slot, t.player_id, max(t.score) as score, max(t.score) filter (where not t.salon) as liga from t group by 1, 2, 3)
    -- score = su mejor marca; liga = la que hizo el día del juego (null si no jugó)
    select coalesce(json_agg(json_build_object('day', x.day, 'slot', x.slot, 'id', x.player_id, 'name', x.name, 'emoji', x.emoji, 'score', x.score, 'liga', x.liga, 'rank', x.rank)
      order by x.day desc, x.slot, x.rank, x.name), '[]'::json)
    from (select m.*, p.name, p.emoji, rank() over (partition by m.day, m.slot order by m.score desc) as rank from m join players p on p.id = m.player_id and not p.hidden) x);
end $$;
revoke all on function get_marcas(int, text) from public;
grant execute on function get_marcas(int, text) to anon, authenticated;

-- Como en la 021, pero la partida se apunta siempre: con el tope de piñitas del día, o con el casino apagado, cuenta para la marca y no paga
create or replace function start_salon(p_id int, p_pin text, p_day date, p_slot int) returns bigint
language plpgsql security definer set search_path = public as $$
declare v bigint;
begin
  perform tp_auth(p_id, p_pin);
  if not exists (select 1 from days where day = p_day and counts and now() >= reveal_at and case p_slot when 1 then game_key when 2 then game2_key end is not null) then raise exception 'Ese juego aún no está en el Salón'; end if;
  -- siempre una partida nueva: si se reutilizara la que está a medias, una marca que aún se está enviando acabaría en otro juego
  insert into salon_plays(player_id, day, slot) values (p_id, p_day, p_slot) returning id into v;
  return v;
end $$;

create or replace function finish_salon(p_id int, p_pin text, p_play bigint, p_score int) returns json
language plpgsql security definer set search_path = public as $$
declare s salon_plays; llevo int; pago int := 0; por text;
begin
  perform tp_auth(p_id, p_pin);
  perform pg_advisory_xact_lock(724021, p_id);
  select * into s from salon_plays where id = p_play and player_id = p_id;
  if not found then raise exception 'Partida no encontrada'; end if;
  if s.finished_at is not null then raise exception 'Esa partida ya se ha cobrado'; end if;
  llevo := tp_salon_hoy(p_id);
  if not exists (select 1 from app_config where key = 'casino') then por := 'apagado';
  elsif llevo >= 100 then por := 'tope';
  elsif now() < s.started_at + interval '15 seconds' or coalesce(p_score, 0) <= 0 then por := 'corta';
  elsif now() > s.started_at + interval '2 hours' then por := 'tarde';
  else pago := 10; end if;
  update salon_plays set finished_at = now(), score = greatest(0, least(coalesce(p_score, 0), 100000)), paid = pago where id = p_play;
  return json_build_object('gana', pago, 'hoy', llevo + pago, 'por', por);
end $$;
