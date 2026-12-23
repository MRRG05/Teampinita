-- Volver a jugar da piñitas (Miguel, 23-dic): los juegos de días ya cerrados siguen en el Salón, sin puntos para la liga.
-- Va aparte de attempts a propósito: nada de esto entra en el ranking, los trofeos ni las medallas. Solo añade.
-- 10 piñitas por partida acabada y 100 como mucho al día, repitiendo los juegos que se quiera.
create table if not exists salon_plays (
  id bigint generated always as identity primary key,
  player_id int not null references players(id),
  day date not null, slot int not null check (slot in (1, 2)),
  started_at timestamptz not null default now(),
  finished_at timestamptz, score int,
  paid int not null default 0 check (paid between 0 and 10)
);
create index if not exists salon_plays_player on salon_plays(player_id, finished_at);
alter table salon_plays enable row level security;
revoke all on salon_plays from anon, authenticated;

-- Lo cobrado hoy (día de Madrid)
create or replace function tp_salon_hoy(p_player int) returns int
language sql stable security definer set search_path = public as $$
  select coalesce(sum(paid), 0)::int from salon_plays where player_id = p_player and (finished_at at time zone 'Europe/Madrid')::date = tp_today()
$$;
revoke all on function tp_salon_hoy(int) from public, anon, authenticated;

create or replace function get_salon(p_id int, p_pin text) returns json
language plpgsql stable security definer set search_path = public as $$
begin
  perform tp_auth(p_id, p_pin);
  if not exists (select 1 from app_config where key = 'casino') then return json_build_object('on', false); end if;
  return json_build_object('on', true, 'paga', 10, 'tope', 100, 'hoy', tp_salon_hoy(p_id));
end $$;

-- Devuelve el número de partida, o null si hoy ya no se puede ganar más
create or replace function start_salon(p_id int, p_pin text, p_day date, p_slot int) returns bigint
language plpgsql security definer set search_path = public as $$
declare v bigint;
begin
  perform tp_auth(p_id, p_pin);
  if not exists (select 1 from app_config where key = 'casino') then return null; end if;
  if not exists (select 1 from days where day = p_day and counts and now() >= reveal_at and case p_slot when 1 then game_key when 2 then game2_key end is not null) then raise exception 'Ese juego aún no está en el Salón'; end if;
  if tp_salon_hoy(p_id) >= 100 then return null; end if;
  -- la que se dejó a medias se reutiliza
  update salon_plays set day = p_day, slot = p_slot, started_at = now() where id = (select max(id) from salon_plays where player_id = p_id and finished_at is null) returning id into v;
  if v is null then insert into salon_plays(player_id, day, slot) values (p_id, p_day, p_slot) returning id into v; end if;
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
  if llevo >= 100 then por := 'tope';
  elsif now() < s.started_at + interval '15 seconds' or coalesce(p_score, 0) <= 0 then por := 'corta';
  elsif now() > s.started_at + interval '2 hours' then por := 'tarde';
  else pago := 10; end if;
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
