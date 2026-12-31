-- Aligerar la base de datos (Miguel, 31-dic: «Intenta optimizar todo lo que se pueda»). No cambia ninguna cuenta: las respuestas salen idénticas.
--  1. Lo que es igual para todos (clasificación, trofeos, medallas y cuotas) se calcula una vez y se guarda en tp_guardado. La «huella» cambia en cuanto se toca una partida, una respuesta, un día o una clave, así que nunca se enseña nada viejo.
--  2. Las piñitas de los 14 (tp_pinitas) se suman de una pasada, no persona a persona. La cuenta es la misma que la de tp_saldo.
--  3. Las funciones pequeñas pasan de sql a plpgsql: así Postgres guarda el plan y no lo rehace en cada llamada. El texto de la consulta no cambia.
set local lock_timeout = '3s';

create table if not exists tp_guardado (k text primary key, huella text not null, at timestamptz not null, v json);
alter table tp_guardado enable row level security;
revoke all on tp_guardado from public, anon, authenticated;

-- xmin cambia con cada fila que se escribe: sirve para saber si algo se ha tocado sin mirar qué
create or replace function tp_huella() returns text language plpgsql stable security definer set search_path = public as $$
begin
  return concat_ws('|', tp_today(),
    (select concat(count(*), ',', sum(xmin::text::bigint), ',', count(*) filter (where now() >= reveal_at), ',', count(*) filter (where now() >= reveal_at + interval '20 minutes')) from days),
    (select concat(count(*), ',', sum(xmin::text::bigint)) from attempts), (select concat(count(*), ',', sum(xmin::text::bigint)) from answers),
    (select concat(count(*), ',', sum(xmin::text::bigint)) from players), (select concat(count(*), ',', sum(xmin::text::bigint)) from bonuses),
    (select concat(count(*), ',', sum(xmin::text::bigint)) from comodines), (select concat(count(*), ',', sum(xmin::text::bigint)) from comodin_plays),
    (select concat(count(*), ',', sum(xmin::text::bigint)) from app_config));
end $$;

create or replace function tp_guarda(p_k text, p_huella text, p_v json) returns void language plpgsql security definer set search_path = public as $$
begin
  if current_setting('transaction_read_only') = 'on' then return; end if;
  -- si otro lo está guardando a la vez, no se espera
  if not pg_try_advisory_xact_lock(7198, hashtext(p_k)) then return; end if;
  insert into tp_guardado values (p_k, p_huella, clock_timestamp(), p_v) on conflict (k) do update set huella = excluded.huella, at = excluded.at, v = excluded.v;
end $$;

-- Las cuotas que se enseñan. Al apostar (place_bet) se siguen calculando en el momento
create or replace function tp_cuotas_ya() returns table(player_id int, w numeric, gana numeric, podio numeric, ultimo numeric, olvida numeric) language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
declare h text := tp_huella(); r json;
begin
  select g.v into r from tp_guardado g where g.k = 'cuotas' and g.huella = h and g.at > now() - interval '5 minutes';
  if r is null then
    select json_agg(c) into r from tp_cuotas() c;
    perform tp_guarda('cuotas', h, r);
  end if;
  return query select x.player_id, x.w, x.gana, x.podio, x.ultimo, x.olvida from json_to_recordset(r) x(player_id int, w numeric, gana numeric, podio numeric, ultimo numeric, olvida numeric);
end $$;

-- get_board, get_trophy_stats y get_medal_stats: lo de siempre pasa a …_calc y delante se mira si ya está hecho
do $$
declare f text; d text; n text; extra text;
begin
  foreach n in array array['get_board', 'get_trophy_stats', 'get_medal_stats'] loop
    if to_regprocedure(n || '_calc(int,text)') is not null then continue; end if;
    d := pg_get_functiondef((n || '(int,text)')::regprocedure);
    execute replace(d, 'FUNCTION public.' || n || '(', 'FUNCTION public.' || n || '_calc(');
    execute format('revoke all on function %I(int, text) from public, anon, authenticated', n || '_calc');
    -- trofeos y medallas miran además el muro; lo perdido al blackjack, para el trofeo, puede tardar un minuto
    extra := case n when 'get_board' then '' else ' || (select concat(''|'', count(*), '','', sum(xmin::text::bigint)) from messages) || (select concat(''|'', count(*), '','', sum(xmin::text::bigint)) from reactions) || (select concat(''|'', count(*), '','', sum(xmin::text::bigint)) from trophy_worn)' end;
    execute format($f$create or replace function %1$I(p_id int, p_pin text) returns json language plpgsql volatile security definer set search_path = public set jit = off as $b$
declare h text; r json;
begin
  perform tp_auth(p_id, p_pin);
  h := tp_huella()%2$s;
  select g.v into r from tp_guardado g where g.k = %1$L and g.huella = h and g.at > now() - interval '1 minute' * %3$s;
  if r is null then r := %4$I(p_id, p_pin); perform tp_guarda(%1$L, h, r); end if;
  return r;
end $b$;
$f$, n, extra, case n when 'get_trophy_stats' then 1 else 5 end, n || '_calc');
  end loop;
end $$;

-- Las piñitas de todos. Misma cuenta que tp_saldo (la de una persona): si se cambia una, se cambia la otra
create or replace function tp_pinitas() returns table(player_id int, paga int, juegos int, trivial int, apuestas int, retos int, mesas int, gastado int, en_juego int, saldo int)
  language plpgsql stable security definer set search_path = public set jit = off as $$
#variable_conflict use_column
begin
  return query
  with ds as materialized (select day, jsonb_array_length(tp_trivia(trivia, question, options, correct_index, question_honoree)) as nq from days where counts and day <= tp_today()),
  nds as materialized (select count(*) as n from ds),
  -- «¿Quién es más probable que…?»: quien acierta cobra el triple; con menos de 3 votos se devuelve lo apostado
  qr as materialized (select v.day, v.vote as target, rank() over (partition by v.day order by count(*) desc) as pos, sum(count(*)) over (partition by v.day) as total
    from quien_votes v join players p on p.id = v.player_id and not p.hidden group by v.day, v.vote),
  qd as materialized (select y.day, now() < tp_quien_cierre(y.day) as vivo, coalesce((select max(qr.total) from qr where qr.day = y.day), 0) as total from (select distinct day from quien_votes) y),
  qs as (select v.player_id, count(*) as n, sum(v.stake) filter (where v.stake > 0 and d.vivo) as abierta,
      sum(case when d.vivo or v.stake = 0 or d.total < 3 then 0
        when exists (select 1 from qr where qr.day = v.day and qr.target = v.bet and qr.pos = 1) then 2 * v.stake else -v.stake end) as neto
    from quien_votes v join qd d on d.day = v.day group by v.player_id),
  jug as (select a.player_id, count(*) as n from (select distinct player_id, day, slot from attempts where kind = 'scored') a join ds on ds.day = a.day group by a.player_id),
  sal as (select player_id, sum(paid) as n from salon_plays group by player_id),
  mov as (select player_id, sum(amount) filter (where what in ('frase', 'regalo', 'rasca')) as j, sum(amount) filter (where what not in ('frase', 'regalo', 'rasca')) as m from casino_mov group by player_id),
  tri as (select a.player_id, count(*) as n from (select player_id, day, count(*) as n from answers group by player_id, day) a join ds on ds.day = a.day and ds.nq > 0 and a.n >= ds.nq group by a.player_id),
  ap as (select player_id, sum(payout - stake) filter (where settled_at is not null) as hecho, sum(stake) filter (where settled_at is null) as vivo from bets group by player_id),
  re as (select u.id, sum(case when r.winner = u.id then r.stake else -r.stake end) filter (where r.status = 'done' and r.winner is not null) as hecho,
      sum(r.stake) filter (where u.id = r.player_a and r.status = 'open' and r.created_at > now() - interval '24 hours') as vivo
    from retos r cross join lateral (select r.player_a as id union select r.player_b) u where u.id is not null group by u.id),
  co as (select player_id, sum(price) as n from purchases group by player_id),
  me as (select player_id, sum(buyin) as n from poker_seats group by player_id),
  x as (select p.id, (20 * nds.n)::int as paga,
      (10 * coalesce(jug.n, 0) + coalesce(sal.n, 0) + 5 * coalesce(qs.n, 0) + coalesce(mov.j, 0))::int as juegos,
      (10 * coalesce(tri.n, 0))::int as trivial,
      (coalesce(ap.hecho, 0) + coalesce(qs.neto, 0))::int as apuestas,
      coalesce(re.hecho, 0)::int as retos, coalesce(mov.m, 0)::int as mesas, coalesce(co.n, 0)::int as gastado,
      -- lo que se juega en un reto se aparta al lanzarlo; a las 24 h sin respuesta, vuelve
      (coalesce(ap.vivo, 0) + coalesce(re.vivo, 0) + coalesce(qs.abierta, 0) + coalesce(me.n, 0))::int as en_juego
    from players p cross join nds left join jug on jug.player_id = p.id left join sal on sal.player_id = p.id left join qs on qs.player_id = p.id left join mov on mov.player_id = p.id
      left join tri on tri.player_id = p.id left join ap on ap.player_id = p.id left join re on re.id = p.id left join co on co.player_id = p.id left join me on me.player_id = p.id)
  select id, paga, juegos, trivial, apuestas, retos, mesas, gastado, en_juego, 100 + paga + juegos + trivial + apuestas + retos + mesas - gastado - en_juego from x order by id;
end $$;

-- Cambios de una línea dentro de funciones que se quedan como están en lo demás
create or replace function pg_temp.cambia(f regprocedure, a text, b text) returns void language plpgsql as $$
declare d text := pg_get_functiondef(f);
begin
  if position(b in d) > 0 then return; end if;
  if position(a in d) = 0 then raise exception 'La función % no es como se esperaba', f; end if;
  execute replace(d, a, b);
end $$;
do $$
begin
  perform pg_temp.cambia('get_casino(int,text)', 'from tp_cuotas() c join', 'from tp_cuotas_ya() c join');
  perform pg_temp.cambia('cv_json(int)', 'x.at >= tp_abre(tp_today())', 'x.at >= (select tp_abre(tp_today()))'); -- una vez, no una por apuesta
  perform pg_temp.cambia('cv_jugadas()', 'm.created_at >= tp_abre(tp_today())', 'm.created_at >= (select tp_abre(tp_today()))');
  perform pg_temp.cambia('tp_bote_json(int)', 'from (select tp_bote() as b) y', 'from (select tp_bote() as b offset 0) y'); -- si no, el bote se cuenta cinco veces
  perform pg_temp.cambia('tp_saldo(int)', 'quien_votes) y) c on c.day = v.day where v.player_id = p_player', 'quien_votes) y offset 0) c on c.day = v.day where v.player_id = p_player');
end $$;

do $$
declare x record; d text;
begin
  for x in select oid, prosrc, proretset, pg_get_functiondef(oid) as d from pg_proc where pronamespace = 'public'::regnamespace and prolang = (select oid from pg_language where lanname = 'sql')
      and proname in ('tp_saldo', 'tp_cuotas', 'cv_json', 'cv_jugadas', 'tp_bote_json', 'tp_bote', 'tp_extras', 'tp_traga', 'tp_rasca', 'tp_day_results', 'tp_racha', 'tp_extra', 'tp_bote_casa', 'tp_bote_tiradas', 'tp_quien_cierre', 'tp_abre', 'tp_traga_lleva', 'tp_quien_res') loop
    d := replace(replace(x.d, 'LANGUAGE sql', 'LANGUAGE plpgsql'), x.prosrc, E'\n#variable_conflict use_column\nbegin\n  return ' || case when x.proretset then 'query ' || x.prosrc || ';' else '(' || x.prosrc || ');' end || E'\nend ');
    execute d;
  end loop;
end $$;

revoke all on function tp_huella(), tp_guarda(text, text, json), tp_cuotas_ya() from public, anon, authenticated;
