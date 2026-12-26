-- Menos trabajo para la base de datos sin que cambie ningún número (26 de diciembre, tras el atasco de las 17:04).
-- 1. Lo de «¿Quién es más probable que…?» se contaba entero por cada voto, y crecía cada día: ahora, una vez por día.
-- 2. Quien solo necesita el saldo de una persona usa tp_saldo(id) (092) en vez de calcular el de los 14.
-- 3. get_casino calculaba las piñitas de todos dos veces seguidas: ahora, una.
-- Si se cambia la cuenta de tp_pinitas(), cambiar también la de tp_saldo().
create or replace function tp_pinitas() returns table(player_id int, paga int, juegos int, trivial int, apuestas int, retos int, mesas int, gastado int, en_juego int, saldo int)
language sql stable security definer set search_path = public set jit = off as $$
  with ds as (select day, jsonb_array_length(tp_trivia(trivia, question, options, correct_index, question_honoree)) as nq from days where counts and day <= tp_today()),
  -- «¿Quién es más probable que…?»: quien acierta cobra el triple; con menos de 3 votos se devuelve lo apostado
  -- el resultado de cada día se calcula una vez, no una por voto
  qr as materialized (select v.day, v.vote as target, rank() over (partition by v.day order by count(*) desc) as pos, sum(count(*)) over (partition by v.day) as total
    from quien_votes v join players p on p.id = v.player_id and not p.hidden group by v.day, v.vote),
  qs as materialized (select v.player_id, v.stake, v.stake > 0 and now() < c.cierra as abierta,
      case when now() < c.cierra or v.stake = 0 or coalesce((select max(qr.total) from qr where qr.day = v.day), 0) < 3 then 0
        when exists (select 1 from qr where qr.day = v.day and qr.target = v.bet and qr.pos = 1) then 2 * v.stake else -v.stake end as neto
    from quien_votes v join (select day, tp_quien_cierre(day) as cierra from (select distinct day from quien_votes) y) c on c.day = v.day),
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

create or replace function tp_saldo(p_player int) returns int language sql stable security definer set search_path = public set jit = off as $$
  with ds as (select day, jsonb_array_length(tp_trivia(trivia, question, options, correct_index, question_honoree)) as nq from days where counts and day <= tp_today()),
  -- «¿Quién es más probable que…?»: quien acierta cobra el triple; con menos de 3 votos se devuelve lo apostado
  -- el resultado de cada día se calcula una vez, no una por voto
  qr as materialized (select v.day, v.vote as target, rank() over (partition by v.day order by count(*) desc) as pos, sum(count(*)) over (partition by v.day) as total
    from quien_votes v join players p on p.id = v.player_id and not p.hidden group by v.day, v.vote),
  qs as materialized (select v.player_id, v.stake, v.stake > 0 and now() < c.cierra as abierta,
      case when now() < c.cierra or v.stake = 0 or coalesce((select max(qr.total) from qr where qr.day = v.day), 0) < 3 then 0
        when exists (select 1 from qr where qr.day = v.day and qr.target = v.bet and qr.pos = 1) then 2 * v.stake else -v.stake end as neto
    from quien_votes v join (select day, tp_quien_cierre(day) as cierra from (select distinct day from quien_votes) y) c on c.day = v.day where v.player_id = p_player),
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
    from players p where p.id = p_player)
  select 100 + paga + juegos + trivial + apuestas + retos + mesas - gastado - en_juego from x
$$;

-- Se cambia solo esa consulta en las funciones que ya hay, sobre lo que esté puesto. Si algo no es como se espera, no se cambia nada.
do $do$
declare f record; d text; n int := 0;
begin
  for f in select oid, proname, prosrc from pg_proc where pronamespace = 'public'::regnamespace and prokind = 'f' and prosrc ~ 'tp_pinitas\(\) where player_id = ' loop
    d := pg_get_functiondef(f.oid);
    d := regexp_replace(d, '\(select saldo from tp_pinitas\(\) where player_id = (\w+)\)', 'tp_saldo(\1)', 'g');
    d := regexp_replace(d, 'select saldo into tengo from tp_pinitas\(\) where player_id = p_id;', 'tengo := tp_saldo(p_id);', 'g');
    if d like '%tp_pinitas()%' then raise exception 'Queda algo sin cambiar en %', f.proname; end if;
    execute d; n := n + 1;
  end loop;
  d := pg_get_functiondef('get_casino(int,text)'::regprocedure);
  if (length(d) - length(replace(d, 'tp_pinitas()', ''))) / length('tp_pinitas()') <> 2 or d not like '%return json_build_object(''on'', true, ''now'',%' or d !~ 'limit 8\) x\)\);\s*end' then raise exception 'get_casino no es como se esperaba'; end if;
  d := replace(d, 'tp_pinitas()', 'pin');
  d := replace(d, 'return json_build_object(''on'', true, ''now'',', 'return (with pin as materialized (select * from tp_pinitas()) select json_build_object(''on'', true, ''now'',');
  d := regexp_replace(d, 'limit 8\) x\)\);(\s*end)', 'limit 8) x)));\1');
  execute d;
  if n <> 17 then raise exception 'Se esperaban 17 funciones y han salido %', n; end if;
  if exists (select 1 from tp_pinitas() t where t.saldo is distinct from tp_saldo(t.player_id)) then raise exception 'tp_saldo no cuadra con tp_pinitas'; end if;
end $do$;
