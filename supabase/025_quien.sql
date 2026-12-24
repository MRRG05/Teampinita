-- «¿Quién es más probable que…?» (Miguel, 23-dic): una pregunta al día en el casino. Se vota y, si se quiere, se apuesta a quién saldrá.
-- Abre a las 00:00 y se destapa a las 23:00, con la hora de hype. Nunca se dice quién ha votado a quién. Solo añade.
-- No sale nada hasta que haya preguntas en quien_days; se cargan aparte, porque el repo es público y son sorpresa.
create table if not exists quien_days (day date primary key, q text not null); -- lo que va detrás de «más probable que»
create table if not exists quien_votes (
  day date not null references quien_days(day),
  player_id int not null references players(id),
  vote int not null references players(id),
  bet int references players(id), stake int not null default 0 check (stake between 0 and 50),
  created_at timestamptz not null default now(),
  primary key (day, player_id), check ((stake = 0) = (bet is null))
);
alter table quien_days enable row level security; alter table quien_votes enable row level security;
revoke all on quien_days, quien_votes from anon, authenticated;

create or replace function tp_quien_cierre(p_day date) returns timestamptz language sql immutable set search_path = public as $$
  select (p_day + time '23:00') at time zone 'Europe/Madrid'
$$;
-- Votos de un día; los de «Modo pruebas» no cuentan
create or replace function tp_quien_res(p_day date) returns table(target int, n int, pos int, total int)
language sql stable security definer set search_path = public as $$
  select v.vote, count(*)::int, (rank() over (order by count(*) desc))::int, (sum(count(*)) over ())::int
  from quien_votes v join players p on p.id = v.player_id and not p.hidden where v.day = p_day group by v.vote
$$;
-- Si empatan varios arriba, valen todos
create or replace function tp_quien_neto(p_day date, p_bet int, p_stake int) returns int
language sql stable security definer set search_path = public as $$
  select case when p_stake = 0 or coalesce((select max(total) from tp_quien_res(p_day)), 0) < 3 then 0
    when exists (select 1 from tp_quien_res(p_day) where target = p_bet and pos = 1) then 2 * p_stake else -p_stake end
$$;
revoke all on function tp_quien_cierre(date), tp_quien_res(date), tp_quien_neto(date, int, int) from public, anon, authenticated;

create or replace function get_quien(p_id int, p_pin text) returns json
language plpgsql stable security definer set search_path = public as $$
declare h quien_days; u quien_days;
begin
  perform tp_auth(p_id, p_pin);
  if not exists (select 1 from app_config where key = 'casino') then return null; end if;
  select * into h from quien_days where day = tp_today() and now() < tp_quien_cierre(day);
  -- el último destapado se enseña hasta el siguiente; sin pregunta nueva, solo un par de días
  select * into u from quien_days where now() >= tp_quien_cierre(day) and day > tp_today() - 3 order by day desc limit 1;
  if h.day is null and u.day is null then return null; end if;
  return json_build_object(
    'hoy', case when h.day is not null then json_build_object('day', h.day, 'q', h.q, 'closes_at', tp_quien_cierre(h.day),
      'votos', (select count(*) from quien_votes v join players p on p.id = v.player_id and not p.hidden where v.day = h.day),
      'yo', (select json_build_object('vote', vote, 'bet', bet, 'stake', stake) from quien_votes where day = h.day and player_id = p_id)) end,
    'res', case when u.day is not null then json_build_object('day', u.day, 'q', u.q,
      'total', (select coalesce(max(total), 0) from tp_quien_res(u.day)),
      'top', (select coalesce(json_agg(json_build_object('id', target, 'n', n, 'pos', pos) order by pos, target), '[]'::json) from (select * from tp_quien_res(u.day) where pos <= 3 order by pos, target limit 6) t),
      'aciertan', (select coalesce(json_agg(v.player_id order by v.stake desc, v.player_id), '[]'::json) from quien_votes v join players p on p.id = v.player_id and not p.hidden where v.day = u.day and tp_quien_neto(v.day, v.bet, v.stake) > 0),
      'yo', (select json_build_object('vote', vote, 'bet', bet, 'stake', stake, 'neto', tp_quien_neto(day, bet, stake)) from quien_votes where day = u.day and player_id = p_id)) end);
end $$;

-- Guarda voto y apuesta de una vez; hasta el cierre se puede cambiar todo. Con p_stake = 0, sin apuesta.
create or replace function play_quien(p_id int, p_pin text, p_day date, p_vote int, p_bet int default null, p_stake int default 0) returns void
language plpgsql security definer set search_path = public as $$
declare antes int; s int := coalesce(p_stake, 0);
begin
  perform tp_auth(p_id, p_pin);
  if not exists (select 1 from app_config where key = 'casino') then raise exception 'El casino está cerrado'; end if;
  if p_day is distinct from tp_today() or not exists (select 1 from quien_days where day = p_day) or now() >= tp_quien_cierre(p_day) then raise exception 'Esta votación ya se ha cerrado'; end if;
  if not exists (select 1 from players where id = p_vote and not hidden) or (s <> 0 and not exists (select 1 from players where id = p_bet and not hidden)) then raise exception 'Esa persona no existe'; end if;
  if s <> 0 and s not between 5 and 50 then raise exception 'Se apuesta de 5 a 50 piñitas'; end if;
  perform pg_advisory_xact_lock(724018, p_id); -- el mismo cerrojo que el resto del casino
  select stake into antes from quien_votes where day = p_day and player_id = p_id;
  if s > 0 and s > (select saldo from tp_pinitas() where player_id = p_id) + coalesce(antes, 5) then raise exception 'No te llegan las piñitas'; end if;
  insert into quien_votes(day, player_id, vote, bet, stake) values (p_day, p_id, p_vote, case when s > 0 then p_bet end, s)
  on conflict (day, player_id) do update set vote = excluded.vote, bet = excluded.bet, stake = excluded.stake;
end $$;

-- Como en la 021, con lo de esta pregunta y la frase del día (filas 'frase' de casino_mov) en su sitio
create or replace function tp_pinitas() returns table(player_id int, paga int, juegos int, trivial int, apuestas int, retos int, mesas int, gastado int, en_juego int, saldo int)
language sql stable security definer set search_path = public set jit = off as $$
  with ds as (select day, jsonb_array_length(tp_trivia(trivia, question, options, correct_index, question_honoree)) as nq from days where counts and day <= tp_today()),
  -- «¿Quién es más probable que…?»: quien acierta cobra el triple; con menos de 3 votos se devuelve lo apostado
  qs as (select v.player_id, v.stake, v.stake > 0 and now() < tp_quien_cierre(v.day) as abierta,
      case when now() < tp_quien_cierre(v.day) then 0 else tp_quien_neto(v.day, v.bet, v.stake) end as neto from quien_votes v),
  x as (select p.id,
      (20 * (select count(*) from ds))::int as paga,
      (10 * (select count(distinct (a.day, a.slot)) from attempts a join ds on ds.day = a.day where a.player_id = p.id and a.kind = 'scored')
       + coalesce((select sum(s.paid) from salon_plays s where s.player_id = p.id), 0)
       + 5 * (select count(*) from qs where qs.player_id = p.id)
       + coalesce((select sum(m.amount) from casino_mov m where m.player_id = p.id and m.what = 'frase'), 0))::int as juegos,
      (10 * (select count(*) from ds where nq > 0 and (select count(*) from answers an where an.player_id = p.id and an.day = ds.day) >= nq))::int as trivial,
      (coalesce((select sum(payout - stake) from bets b where b.player_id = p.id and settled_at is not null), 0)
       + coalesce((select sum(neto) from qs where qs.player_id = p.id), 0))::int as apuestas,
      coalesce((select sum(case when r.winner = p.id then stake else -stake end) from retos r where p.id in (r.player_a, r.player_b) and status = 'done' and winner is not null), 0)::int as retos,
      coalesce((select sum(amount) from casino_mov m where m.player_id = p.id and m.what <> 'frase'), 0)::int as mesas,
      coalesce((select sum(price) from purchases c where c.player_id = p.id), 0)::int as gastado,
      -- lo que se juega en un reto se aparta al lanzarlo; a las 24 h sin respuesta, vuelve
      (coalesce((select sum(stake) from bets b where b.player_id = p.id and settled_at is null), 0)
       + coalesce((select sum(stake) from retos r where r.player_a = p.id and status = 'open' and r.created_at > now() - interval '24 hours'), 0)
       + coalesce((select sum(qs.stake) from qs where qs.player_id = p.id and abierta), 0)
       + coalesce((select sum(buyin) from poker_seats k where k.player_id = p.id), 0))::int as en_juego
    from players p)
  select id, paga, juegos, trivial, apuestas, retos, mesas, gastado, en_juego, 100 + paga + juegos + trivial + apuestas + retos + mesas - gastado - en_juego from x
$$;
