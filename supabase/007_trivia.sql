-- Trivial diario: hasta 3 preguntas por día (days.trivia = [{q, o:[...], c, h}]), 2 puntos por acierto.
-- Los días sin trivia usan la pregunta antigua (question/options/correct_index) como una sola pregunta.
alter table days add column if not exists trivia jsonb;
alter table answers add column if not exists qn int not null default 0;
alter table answers drop constraint if exists answers_pkey;
alter table answers add primary key (player_id, day, qn);

create or replace function tp_trivia(p_trivia jsonb, p_q text, p_o jsonb, p_c int, p_h text) returns jsonb
language sql immutable as $$
  select coalesce(p_trivia, case when p_q is not null then jsonb_build_array(jsonb_build_object('q', p_q, 'o', p_o, 'c', p_c, 'h', p_h)) end, '[]'::jsonb)
$$;

create or replace function answer_question(p_id int, p_pin text, p_option int, p_qn int) returns void
language plpgsql security definer set search_path = public as $$
declare d days; me players; tv jsonb; item jsonb;
begin
  me := tp_auth(p_id, p_pin);
  select * into d from days where day = tp_today() and now() < reveal_at;
  if not found then raise exception 'Hoy no hay trivial'; end if;
  tv := tp_trivia(d.trivia, d.question, d.options, d.correct_index, d.question_honoree);
  if p_qn < 0 or p_qn >= jsonb_array_length(tv) then raise exception 'Pregunta no válida'; end if;
  item := tv -> p_qn;
  if me.hidden then delete from answers where player_id = p_id and day = d.day and qn = p_qn; end if;
  if exists (select 1 from answers where player_id = p_id and day = d.day and qn = p_qn) then raise exception 'Ya respondiste esa pregunta'; end if;
  insert into answers(player_id, day, qn, option_index, correct) values (p_id, d.day, p_qn, p_option, p_option = (item->>'c')::int);
end $$;
grant execute on function answer_question(int, text, int, int) to anon, authenticated;
-- la versión antigua (3 argumentos) responde a la pregunta 0
create or replace function answer_question(p_id int, p_pin text, p_option int) returns void
language sql security definer set search_path = public as $$ select answer_question(p_id, p_pin, p_option, 0) $$;

-- Resultados: answered = respondió alguna, correct = acertó alguna, q_pts = 2 por acierto
create or replace function tp_day_results(p_day date)
returns table(player_id int, best int, best2 int, played boolean, played2 boolean, rnk int, rnk2 int, game_pts int, play_pts int, answered boolean, correct boolean, q_pts int, total int)
language sql stable security definer set search_path = public as $$
  with best as (
    select a.player_id, a.slot, max(coalesce(a.score,0)) as best
    from attempts a join players pp on pp.id = a.player_id and not pp.hidden
    where a.day = p_day and a.kind = 'scored'
    group by a.player_id, a.slot
  ), ranked as (
    select b.player_id, b.slot, b.best,
           (1 + (select count(*) from best b2 where b2.slot = b.slot and b2.best > b.best))::int as rnk
    from best b
  ), ans as (
    select player_id, count(*) as n, count(*) filter (where correct) as ok from answers where day = p_day group by player_id
  ), per as (
    select p.id as pid,
      r1.best as best, r2.best as best2, r1.player_id is not null as played, r2.player_id is not null as played2,
      r1.rnk as rnk, r2.rnk as rnk2,
      (case when r1.player_id is null then 0 else tp_rank_points(r1.rnk) end) + (case when r2.player_id is null then 0 else tp_rank_points(r2.rnk) end) as game_pts,
      (case when r1.player_id is null then 0 else 2 end) + (case when r2.player_id is null then 0 else 2 end) as play_pts,
      coalesce(an.n, 0) > 0 as answered, coalesce(an.ok, 0) > 0 as correct,
      (2 * coalesce(an.ok, 0))::int as q_pts
    from players p
    left join ranked r1 on r1.player_id = p.id and r1.slot = 1
    left join ranked r2 on r2.player_id = p.id and r2.slot = 2
    left join ans an on an.player_id = p.id
    where not p.hidden
  )
  select pid, best, best2, played, played2, rnk, rnk2, game_pts, play_pts, answered, correct, q_pts,
         game_pts + play_pts + q_pts from per
$$;

do $$
declare def text;
begin
  -- get_today: trivia sin la respuesta + mis respuestas
  def := pg_get_functiondef('public.get_today(int, text)'::regprocedure);
  if position('''trivia''' in def) = 0 then
    def := replace(def, '''my_answer'', (select option_index from answers where player_id = p_id and day = d.day),',
      '''my_answer'', (select option_index from answers where player_id = p_id and day = d.day and qn = 0),
    ''trivia'', (select coalesce(jsonb_agg(jsonb_build_object(''q'', x->>''q'', ''o'', x->''o'', ''h'', x->>''h'') order by i), ''[]''::jsonb)
                 from jsonb_array_elements(tp_trivia(d.trivia, d.question, d.options, d.correct_index, d.question_honoree)) with ordinality as t(x, i)),
    ''my_answers'', (select coalesce(jsonb_object_agg(qn::text, option_index), ''{}''::jsonb) from answers where player_id = p_id and day = d.day),');
    if position('''trivia''' in def) = 0 then raise exception 'get_today: patrón no encontrado'; end if;
    execute def;
  end if;
  -- get_board: trivia de cada día revelado y aciertos totales
  def := pg_get_functiondef('public.get_board(int, text)'::regprocedure);
  if position('tp_trivia' in def) = 0 then
    def := replace(def, 'rd.question, rd.question_honoree, rd.options, rd.correct_index,',
      'rd.question, rd.question_honoree, rd.options, rd.correct_index, tp_trivia(rd.trivia, rd.question, rd.options, rd.correct_index, rd.question_honoree) as trivia,');
    def := replace(def, 'count(*) filter (where correct) as right_answers', '(sum(q_pts) / 2)::int as right_answers');
    if position('tp_trivia' in def) = 0 or position('sum(q_pts)' in def) = 0 then raise exception 'get_board: patrón no encontrado'; end if;
    execute def;
  end if;
end $$;
