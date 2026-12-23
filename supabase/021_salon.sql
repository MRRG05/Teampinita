-- Volver a jugar da piñitas (Miguel, 23-dic): los juegos de días ya cerrados siguen en el Salón, sin puntos para la liga.
-- Va aparte de attempts a propósito: nada de esto entra en el ranking, los trofeos ni las medallas. Solo añade.
-- 5 piñitas por partida acabada, 2 partidas pagadas de cada juego y 20 piñitas como mucho al día.
create table if not exists salon_plays (
  id bigint generated always as identity primary key,
  player_id int not null references players(id),
  day date not null, slot int not null check (slot in (1, 2)),
  game text not null, -- el mismo juego con el mismo tema cuenta como uno, aunque haya salido varios días
  started_at timestamptz not null default now(),
  finished_at timestamptz, score int,
  paid int not null default 0 check (paid between 0 and 5)
);
create index if not exists salon_plays_player on salon_plays(player_id, finished_at);
alter table salon_plays enable row level security;
revoke all on salon_plays from anon, authenticated;

create or replace function tp_salon_juegos() returns table(day date, slot int, game text)
language sql stable security definer set search_path = public as $$
  select d.day, s, case s when 1 then d.game_key || ':' || coalesce(d.theme::text, '{}') else d.game2_key end
  from days d, generate_series(1, 2) s where d.counts and now() >= d.reveal_at and case s when 1 then d.game_key else d.game2_key end is not null
$$;
-- Lo cobrado hoy (día de Madrid) por cada juego
create or replace function tp_salon_hoy(p_player int) returns table(game text, n int, paid int)
language sql stable security definer set search_path = public as $$
  select game, count(*)::int, sum(paid)::int from salon_plays
  where player_id = p_player and paid > 0 and (finished_at at time zone 'Europe/Madrid')::date = tp_today() group by game
$$;
revoke all on function tp_salon_juegos(), tp_salon_hoy(int) from public, anon, authenticated;

create or replace function get_salon(p_id int, p_pin text) returns json
language plpgsql stable security definer set search_path = public as $$
begin
  perform tp_auth(p_id, p_pin);
  if not exists (select 1 from app_config where key = 'casino') then return json_build_object('on', false); end if;
  return json_build_object('on', true, 'paga', 5, 'veces', 2, 'tope', 20, 'segundos', 15,
    'hoy', (select coalesce(sum(paid), 0) from tp_salon_hoy(p_id)),
    'cobradas', (select coalesce(json_object_agg(j.day || '-' || j.slot, h.n), '{}'::json) from tp_salon_juegos() j join tp_salon_hoy(p_id) h using (game)));
end $$;

-- Devuelve el número de partida, o null si esa partida ya no va a dar nada
create or replace function start_salon(p_id int, p_pin text, p_day date, p_slot int) returns bigint
language plpgsql security definer set search_path = public as $$
declare g text; nuevo bigint;
begin
  perform tp_auth(p_id, p_pin);
  if not exists (select 1 from app_config where key = 'casino') then return null; end if;
  select game into g from tp_salon_juegos() where day = p_day and slot = p_slot;
  if g is null then raise exception 'Ese juego aún no está en el Salón'; end if;
  if (select coalesce(sum(paid), 0) from tp_salon_hoy(p_id)) >= 20 or exists (select 1 from tp_salon_hoy(p_id) h where h.game = g and h.n >= 2) then return null; end if;
  -- la que se dejó a medias se reutiliza
  update salon_plays set day = p_day, slot = p_slot, game = g, started_at = now() where id = (select max(id) from salon_plays where player_id = p_id and finished_at is null) returning id into nuevo;
  if nuevo is not null then return nuevo; end if;
  insert into salon_plays(player_id, day, slot, game) values (p_id, p_day, p_slot, g) returning id into nuevo;
  return nuevo;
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
  select coalesce(sum(paid), 0) into llevo from tp_salon_hoy(p_id);
  if llevo >= 20 then por := 'tope';
  elsif exists (select 1 from tp_salon_hoy(p_id) h where h.game = s.game and h.n >= 2) then por := 'juego';
  elsif now() < s.started_at + interval '15 seconds' or coalesce(p_score, 0) <= 0 then por := 'corta';
  elsif now() > s.started_at + interval '2 hours' then por := 'tarde';
  else pago := 5; end if;
  update salon_plays set finished_at = now(), score = greatest(0, least(coalesce(p_score, 0), 100000)), paid = pago where id = p_play;
  return json_build_object('gana', pago, 'hoy', llevo + pago, 'por', por);
end $$;

-- Igual que en la 018, sumando en "juegos" lo ganado en el Salón
create or replace function tp_pinitas() returns table(player_id int, paga int, juegos int, trivial int, apuestas int, retos int, mesas int, gastado int, en_juego int, saldo int)
language sql stable security definer set search_path = public set jit = off as $$
  with ds as (select day, jsonb_array_length(tp_trivia(trivia, question, options, correct_index, question_honoree)) as nq from days where counts and day <= tp_today()),
  x as (select p.id,
      (20 * (select count(*) from ds))::int as paga,
      (10 * (select count(distinct (a.day, a.slot)) from attempts a join ds on ds.day = a.day where a.player_id = p.id and a.kind = 'scored')
       + coalesce((select sum(s.paid) from salon_plays s where s.player_id = p.id), 0))::int as juegos,
      (10 * (select count(*) from ds where nq > 0 and (select count(*) from answers an where an.player_id = p.id and an.day = ds.day) >= nq))::int as trivial,
      coalesce((select sum(payout - stake) from bets b where b.player_id = p.id and settled_at is not null), 0)::int as apuestas,
      coalesce((select sum(case when r.winner = p.id then stake else -stake end) from retos r where p.id in (r.player_a, r.player_b) and status = 'done' and winner is not null), 0)::int as retos,
      coalesce((select sum(amount) from casino_mov m where m.player_id = p.id), 0)::int as mesas,
      coalesce((select sum(price) from purchases c where c.player_id = p.id), 0)::int as gastado,
      -- lo que se juega en un reto se aparta al lanzarlo; a las 24 h sin respuesta, vuelve
      (coalesce((select sum(stake) from bets b where b.player_id = p.id and settled_at is null), 0)
       + coalesce((select sum(stake) from retos r where r.player_a = p.id and status = 'open' and r.created_at > now() - interval '24 hours'), 0)
       + coalesce((select sum(buyin) from poker_seats k where k.player_id = p.id), 0))::int as en_juego
    from players p)
  select id, paga, juegos, trivial, apuestas, retos, mesas, gastado, en_juego, 100 + paga + juegos + trivial + apuestas + retos + mesas - gastado - en_juego from x
$$;
