-- Hora de hype y ranking provisional (Miguel, 23-dic).
-- 1) Los juegos y el trivial se cierran a las 23:00. reveal_at no se mueve: la gala, el topo y las apuestas siguen a las 00:00.
-- 2) El ranking se actualiza a unas horas fijas con lo jugado hasta entonces y se tapa al cerrar.
-- Solo cambia funciones: no toca partidas, puntos ni mensajes. No hace nada hasta que existan estas claves en app_config:
--   cierre = 'primer día que se cierra a las 23:00'      cortes = '12:00,18:00,20:00'

-- Cuándo deja de poderse jugar una jornada. Las que no acaban a medianoche (la última, a las 13:00) cierran al revelarse, como siempre.
create or replace function tp_cierre(p_day date, p_reveal timestamptz) returns timestamptz
language sql stable security definer set search_path = public as $$
  select case when p_day >= (select value::date from app_config where key = 'cierre') and (p_reveal at time zone 'Europe/Madrid')::time = '00:00'
    then p_reveal - interval '1 hour' else p_reveal end
$$;
revoke all on function tp_cierre(date, timestamptz) from public, anon, authenticated;
grant execute on function tp_cierre(date, timestamptz) to service_role; -- la usa el aviso de las 20:00

create or replace function start_attempt(p_id int, p_pin text, p_kind text, p_slot int default 1) returns json
language plpgsql security definer set search_path = public as $$
declare d days; n int; lim int; new_id bigint; me players;
begin
  me := tp_auth(p_id, p_pin);
  if p_kind not in ('practice','scored') then raise exception 'Tipo no válido'; end if;
  if p_slot not in (1, 2) then raise exception 'Juego no válido'; end if;
  select * into d from days where day = tp_today() and now() < reveal_at;
  if not found then raise exception 'Hoy no hay juego abierto'; end if;
  if now() >= tp_cierre(d.day, d.reveal_at) then raise exception 'Los juegos de hoy se han cerrado a las 23:00. A las 00:00 se abre el siguiente.'; end if;
  if p_slot = 2 and d.game2_key is null then raise exception 'Hoy no hay segundo juego'; end if;
  select count(*) into n from attempts where player_id = p_id and day = d.day and kind = p_kind and slot = p_slot;
  if not me.hidden then
    lim := tp_tries(p_id, d.day, p_slot);
    if p_kind = 'practice' and n >= 1 then raise exception 'Ya hiciste la partida de prueba'; end if;
    if p_kind = 'scored' and n >= lim then raise exception 'Ya gastaste tus % intentos', lim; end if;
  end if;
  insert into attempts(player_id, day, kind, attempt_no, slot) values (p_id, d.day, p_kind, n + 1, p_slot) returning id into new_id;
  return json_build_object('attempt_id', new_id, 'attempt_no', n + 1, 'slot', p_slot,
    'seed', case when p_kind = 'scored' and not me.hidden then (extract(doy from d.day)::int * 7919 + (n + 1) * 104729 + p_slot * 31337)
                 else (floor(random() * 1000000000))::int end);
end $$;

-- Quien empezó antes del cierre puede acabar (y enviar si se quedó sin internet) hasta la gala, que así ya es definitiva.
-- En la última jornada, que se cierra y se revela a la vez, siguen los 20 minutos de margen.
create or replace function finish_attempt(p_id int, p_pin text, p_attempt bigint, p_score int) returns void
language plpgsql security definer set search_path = public as $$
declare a attempts; d days; c timestamptz;
begin
  perform tp_auth(p_id, p_pin);
  select * into a from attempts where id = p_attempt and player_id = p_id;
  if not found then raise exception 'Intento no encontrado'; end if;
  if a.finished_at is not null then raise exception 'Ese intento ya terminó'; end if;
  select * into d from days where day = a.day;
  c := tp_cierre(d.day, d.reveal_at);
  if a.started_at >= c or now() > greatest(c + interval '20 minutes', d.reveal_at) then raise exception 'Se acabó el tiempo de este día'; end if;
  update attempts set finished_at = now(), score = greatest(0, least(p_score, 100000)) where id = p_attempt;
end $$;

create or replace function answer_question(p_id int, p_pin text, p_option int, p_qn int) returns void
language plpgsql security definer set search_path = public as $$
declare d days; me players; tv jsonb; item jsonb;
begin
  me := tp_auth(p_id, p_pin);
  select * into d from days where day = tp_today() and now() < reveal_at;
  if not found then raise exception 'Hoy no hay trivial'; end if;
  if now() >= tp_cierre(d.day, d.reveal_at) then raise exception 'El trivial de hoy se ha cerrado a las 23:00.'; end if;
  tv := tp_trivia(d.trivia, d.question, d.options, d.correct_index, d.question_honoree);
  if p_qn < 0 or p_qn >= jsonb_array_length(tv) then raise exception 'Pregunta no válida'; end if;
  item := tv -> p_qn;
  if me.hidden then delete from answers where player_id = p_id and day = d.day and qn = p_qn; end if;
  if exists (select 1 from answers where player_id = p_id and day = d.day and qn = p_qn) then raise exception 'Ya respondiste esa pregunta'; end if;
  insert into answers(player_id, day, qn, option_index, correct) values (p_id, d.day, p_qn, p_option, p_option = (item->>'c')::int);
end $$;

-- get_today dice a qué hora se cierra el día: "close_at". Y los piques callan durante la hora de hype.
do $$
declare def text;
begin
  def := pg_get_functiondef('public.get_today(int, text)'::regprocedure);
  if position('''close_at''' in def) = 0 then
    if position('''reveal_at'', d.reveal_at)' in def) = 0 then raise exception 'get_today: patrón no encontrado'; end if;
    execute replace(def, '''reveal_at'', d.reveal_at)', '''reveal_at'', d.reveal_at, ''close_at'', tp_cierre(d.day, d.reveal_at))');
  end if;
  def := pg_get_functiondef('public.tp_pique()'::regprocedure);
  if position('tp_cierre' in def) = 0 then
    if position('and day = tp_today() and counts;' in def) = 0 then raise exception 'tp_pique: patrón no encontrado'; end if;
    execute replace(def, 'and day = tp_today() and counts;', 'and day = tp_today() and counts and now() < tp_cierre(day, reveal_at);');
  end if;
end $$;

-- Puntos de los juegos de un día contando solo lo que había a una hora (una partida a medias a esa hora vale 0, como en el reparto final).
-- El trivial no entra: así no se sabe cuántas ha acertado cada uno antes de la gala.
create or replace function tp_vivo(p_day date, p_at timestamptz)
returns table(player_id int, pts int, wins int, juegos int)
language sql stable security definer set search_path = public as $$
  with best as (
    select a.player_id, a.slot, max(case when a.finished_at <= p_at then coalesce(a.score, 0) else 0 end) as best
    from attempts a join players p on p.id = a.player_id and not p.hidden
    where a.day = p_day and a.kind = 'scored' and a.started_at <= p_at group by a.player_id, a.slot
  ), ranked as (
    select b.player_id, (1 + (select count(*) from best x where x.slot = b.slot and x.best > b.best))::int as rnk from best b
  )
  select r.player_id, sum(tp_rank_points(r.rnk) + 2)::int, (count(*) filter (where r.rnk = 1))::int, count(*)::int from ranked r group by r.player_id
$$;
revoke all on function tp_vivo(date, timestamptz) from public, anon, authenticated;

-- Ranking provisional. state: 'no' (no toca: vale get_board), 'espera' (aún no ha llegado la primera hora), 'vivo' y 'tapado' (hora de hype).
-- La última jornada no lleva provisional: a una hora del final ya no habría sorpresa.
create or replace function get_live(p_id int, p_pin text) returns json
language plpgsql stable security definer set search_path = public as $$
declare d days; horas time[]; ya timestamptz[]; sig timestamptz; corte timestamptz; previo timestamptz; base json;
begin
  perform tp_auth(p_id, p_pin);
  select * into d from days where day = tp_today() and counts and now() < reveal_at;
  if d.day is null then return json_build_object('state', 'no', 'now', now()); end if;
  if now() >= tp_cierre(d.day, d.reveal_at) then return json_build_object('state', 'tapado', 'now', now(), 'next', d.reveal_at); end if;
  select string_to_array(value, ',')::time[] into horas from app_config where key = 'cortes';
  if horas is null or not exists (select 1 from days where counts and day > d.day) then return json_build_object('state', 'no', 'now', now()); end if;
  select array_agg(t order by t desc) filter (where t <= now()), min(t) filter (where t > now()) into ya, sig
    from (select (d.day + h) at time zone 'Europe/Madrid' as t from unnest(horas) h) x;
  corte := ya[1]; previo := ya[2];
  if corte is null then return json_build_object('state', 'espera', 'now', now(), 'next', sig); end if;
  base := get_board(p_id, p_pin) -> 'ranking'; -- la liga hasta anoche, con la misma cuenta de siempre
  return (
    with b as (select * from json_to_recordset(base) as x(id int, name text, emoji text, total int, wins int, days_played int)),
    s as (select b.id, b.name, b.emoji, b.total + coalesce(v.pts, 0) as total, b.wins + coalesce(v.wins, 0) as wins, coalesce(v.pts, 0) as hoy, coalesce(v.juegos, 0) as juegos,
                 b.total + coalesce(a.pts, 0) as t0, b.wins + coalesce(a.wins, 0) as w0
          from b left join tp_vivo(d.day, corte) v on v.player_id = b.id left join tp_vivo(d.day, previo) a on a.player_id = b.id),
    r as (select s.*, row_number() over (order by total desc, wins desc, name) as pos, row_number() over (order by t0 desc, w0 desc, name) as pos0 from s)
    select json_build_object('state', 'vivo', 'now', now(), 'at', corte, 'next', sig, 'close_at', tp_cierre(d.day, d.reveal_at), 'games', case when d.game2_key is null then 1 else 2 end,
      'ranking', json_agg(json_build_object('id', id, 'name', name, 'emoji', emoji, 'total', total, 'wins', wins, 'hoy', hoy, 'juegos', juegos,
        'move', case when t0 > 0 then pos0 - pos else 0 end) order by pos)) from r);
end $$;
revoke all on function get_live(int, text) from public, anon, authenticated;
grant execute on function get_live(int, text) to anon, authenticated;
