-- Rasca y gana gratis (Miguel, 23-dic): 3 boletos al día, trucados a propósito para que toque siempre a quien casi no tiene piñitas.
-- Cada boleto es una fila de casino_mov (what = 'rasca', también las de 0). No toca partidas, puntos ni mensajes.
-- Se abre solo: app_config 'rasca' = primer día. Hasta entonces solo lo ve «Modo pruebas».
create or replace function tp_abierto(p_player int, p_key text) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from app_config where key = p_key and case when key = p_key then value::date <= tp_today() or (select hidden from players where id = p_player) end)
$$;
-- Boletos que quedan hoy (día de Madrid); null si aún no ha abierto. A «Modo pruebas» no se le acaban.
create or replace function tp_rasca(p_player int) returns int language sql stable security definer set search_path = public as $$
  select case when not tp_abierto(p_player, 'rasca') then null when (select hidden from players where id = p_player) then 3
    else greatest(0, 3 - (select count(*)::int from casino_mov where player_id = p_player and what = 'rasca' and (created_at at time zone 'Europe/Madrid')::date = tp_today())) end
$$;
revoke all on function tp_abierto(int, text), tp_rasca(int) from public, anon, authenticated;

create or replace function play_rasca(p_id int, p_pin text) returns json
language plpgsql security definer set search_path = public as $$
declare tengo int; premio int; r float8 := random();
begin
  perform tp_auth(p_id, p_pin);
  if not exists (select 1 from app_config where key = 'casino') then raise exception 'El casino está cerrado'; end if;
  perform pg_advisory_xact_lock(724018, p_id); -- el mismo cerrojo que el resto del casino
  if tp_rasca(p_id) is null then raise exception 'El rasca y gana aún no ha abierto'; end if;
  if tp_rasca(p_id) < 1 then raise exception 'Ya has rascado tus 3 boletos de hoy. Mañana, más.'; end if;
  select saldo into tengo from tp_pinitas() where player_id = p_id;
  if tengo < 20 then premio := case when r < 0.6 then 30 when r < 0.9 then 50 else 100 end; -- ni para sentarse al póker: toca siempre
  else premio := case when r < 0.4 then 0 when r < 0.7 then 10 when r < 0.88 then 20 when r < 0.98 then 50 else 100 end; end if;
  insert into casino_mov(player_id, what, amount) values (p_id, 'rasca', premio);
  return json_build_object('premio', premio, 'quedan', tp_rasca(p_id));
end $$;

-- get_casino dice cuántos boletos quedan: "rasca"
do $$
declare def text := pg_get_functiondef('public.get_casino(int, text)'::regprocedure); a text := '''ruleta'', json_build_object(''quedan''';
begin
  if position('tp_rasca' in def) = 0 then
    if position(a in def) = 0 then raise exception 'get_casino: patrón no encontrado'; end if;
    execute replace(def, a, '''rasca'', tp_rasca(p_id), ' || a);
  end if;
end $$;

-- Como en la 025, con los regalos y el rasca fuera de «mesas»: no son ganancias de juego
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
       + coalesce((select sum(m.amount) from casino_mov m where m.player_id = p.id and m.what in ('frase', 'regalo', 'rasca')), 0))::int as juegos,
      (10 * (select count(*) from ds where nq > 0 and (select count(*) from answers an where an.player_id = p.id and an.day = ds.day) >= nq))::int as trivial,
      (coalesce((select sum(payout - stake) from bets b where b.player_id = p.id and settled_at is not null), 0)
       + coalesce((select sum(neto) from qs where qs.player_id = p.id), 0))::int as apuestas,
      coalesce((select sum(case when r.winner = p.id then stake else -stake end) from retos r where p.id in (r.player_a, r.player_b) and status = 'done' and winner is not null), 0)::int as retos,
      coalesce((select sum(amount) from casino_mov m where m.player_id = p.id and m.what not in ('frase', 'regalo', 'rasca')), 0)::int as mesas,
      coalesce((select sum(price) from purchases c where c.player_id = p.id), 0)::int as gastado,
      -- lo que se juega en un reto se aparta al lanzarlo; a las 24 h sin respuesta, vuelve
      (coalesce((select sum(stake) from bets b where b.player_id = p.id and settled_at is null), 0)
       + coalesce((select sum(stake) from retos r where r.player_a = p.id and status = 'open' and r.created_at > now() - interval '24 hours'), 0)
       + coalesce((select sum(qs.stake) from qs where qs.player_id = p.id and abierta), 0)
       + coalesce((select sum(buyin) from poker_seats k where k.player_id = p.id), 0))::int as en_juego
    from players p)
  select id, paga, juegos, trivial, apuestas, retos, mesas, gastado, en_juego, 100 + paga + juegos + trivial + apuestas + retos + mesas - gastado - en_juego from x
$$;
