-- Dos juegos por día: slot 1 (juego principal) y slot 2 (juego de los alumnos)
alter table days add column if not exists game2_key text;
alter table days add column if not exists title2 text;
alter table attempts add column if not exists slot int not null default 1;
drop index if exists attempts_uniq;
create unique index attempts_uniq2 on attempts(player_id, day, slot, kind, attempt_no);

drop function if exists start_attempt(int, text, text);
create or replace function start_attempt(p_id int, p_pin text, p_kind text, p_slot int default 1) returns json
language plpgsql security definer set search_path = public as $$
declare d days; n int; new_id bigint;
begin
  perform tp_auth(p_id, p_pin);
  if p_kind not in ('practice','scored') then raise exception 'Tipo no válido'; end if;
  if p_slot not in (1, 2) then raise exception 'Juego no válido'; end if;
  select * into d from days where day = tp_today() and now() < reveal_at;
  if not found then raise exception 'Hoy no hay juego abierto'; end if;
  if p_slot = 2 and d.game2_key is null then raise exception 'Hoy no hay segundo juego'; end if;
  select count(*) into n from attempts where player_id = p_id and day = d.day and kind = p_kind and slot = p_slot;
  if p_kind = 'practice' and n >= 1 then raise exception 'Ya hiciste la partida de prueba'; end if;
  if p_kind = 'scored' and n >= 2 then raise exception 'Ya gastaste tus 2 intentos'; end if;
  insert into attempts(player_id, day, kind, attempt_no, slot) values (p_id, d.day, p_kind, n + 1, p_slot) returning id into new_id;
  return json_build_object('attempt_id', new_id, 'attempt_no', n + 1, 'slot', p_slot,
    'seed', case when p_kind = 'scored' then (extract(doy from d.day)::int * 7919 + (n + 1) * 104729 + p_slot * 31337)
                 else (floor(random() * 1000000000))::int end);
end $$;
grant execute on function start_attempt(int, text, text, int) to anon, authenticated;

drop function if exists tp_day_results(date);
create or replace function tp_day_results(p_day date)
returns table(player_id int, best int, best2 int, played boolean, played2 boolean, rnk int, rnk2 int,
              game_pts int, play_pts int, answered boolean, correct boolean, q_pts int, total int)
language sql stable security definer set search_path = public as $$
  with best as (
    select a.player_id, a.slot, max(coalesce(a.score,0)) as best
    from attempts a where a.day = p_day and a.kind = 'scored'
    group by a.player_id, a.slot
  ), ranked as (
    select b.player_id, b.slot, b.best,
           (1 + (select count(*) from best b2 where b2.slot = b.slot and b2.best > b.best))::int as rnk
    from best b
  ), per as (
    select p.id as pid,
      r1.best as best, r2.best as best2, r1.player_id is not null as played, r2.player_id is not null as played2,
      r1.rnk as rnk, r2.rnk as rnk2,
      (case when r1.player_id is null then 0 else tp_rank_points(r1.rnk) end) + (case when r2.player_id is null then 0 else tp_rank_points(r2.rnk) end) as game_pts,
      (case when r1.player_id is null then 0 else 2 end) + (case when r2.player_id is null then 0 else 2 end) as play_pts,
      an.player_id is not null as answered, coalesce(an.correct,false) as correct,
      case when an.correct then 5 else 0 end as q_pts
    from players p
    left join ranked r1 on r1.player_id = p.id and r1.slot = 1
    left join ranked r2 on r2.player_id = p.id and r2.slot = 2
    left join answers an on an.player_id = p.id and an.day = p_day
  )
  select pid, best, best2, played, played2, rnk, rnk2, game_pts, play_pts, answered, correct, q_pts,
         game_pts + play_pts + q_pts from per
$$;
revoke all on function tp_day_results(date) from public, anon, authenticated;

create or replace function get_today(p_id int, p_pin text) returns json
language plpgsql stable security definer set search_path = public as $$
declare d days; me players; t date := tp_today(); res json;
begin
  me := tp_auth(p_id, p_pin);
  select * into d from days where day = t and now() < reveal_at;
  if not found then
    return json_build_object(
      'today', null,
      'next', (select min(day) from days where day > t),
      'last', (select max(day) from days),
      'season_over', not exists (select 1 from days where day >= t and now() < reveal_at));
  end if;
  select json_build_object(
    'today', json_build_object(
      'day', d.day, 'counts', d.counts, 'game_key', d.game_key, 'game2_key', d.game2_key, 'title2', d.title2,
      'honoree', d.honoree, 'title', d.title, 'theme', d.theme,
      'question', d.question, 'question_honoree', d.question_honoree, 'options', d.options,
      'reveal_at', d.reveal_at),
    'my_attempts', coalesce((select json_agg(json_build_object('id',a.id,'kind',a.kind,'n',a.attempt_no,'slot',a.slot,'score',a.score,'finished',a.finished_at is not null) order by a.id)
                    from attempts a where a.player_id = p_id and a.day = d.day), '[]'::json),
    'my_answer', (select option_index from answers where player_id = p_id and day = d.day),
    'status', (select json_agg(json_build_object('name', p.name, 'emoji', p.emoji,
                  'played', exists(select 1 from attempts a where a.player_id = p.id and a.day = d.day and a.kind='scored' and a.slot = 1),
                  'played2', exists(select 1 from attempts a where a.player_id = p.id and a.day = d.day and a.kind='scored' and a.slot = 2),
                  'answered', exists(select 1 from answers an where an.player_id = p.id and an.day = d.day)) order by p.name)
               from players p),
    'next', (select min(day) from days where day > d.day),
    'last', (select max(day) from days)
  ) into res;
  return res;
end $$;

create or replace function get_board(p_id int, p_pin text) returns json
language plpgsql stable security definer set search_path = public as $$
declare res json;
begin
  perform tp_auth(p_id, p_pin);
  with rd as (select * from days where now() >= reveal_at and counts),
  res_all as (select rd.day, r.* from rd, lateral tp_day_results(rd.day) r),
  wins as (select player_id, count(*) filter (where played and rnk = 1) + count(*) filter (where played2 and rnk2 = 1) as wins,
                  count(*) filter (where played or played2) as days_played,
                  count(*) filter (where correct) as right_answers,
                  sum(total) as pts
           from res_all group by player_id),
  bon as (select player_id, sum(points) as pts from bonuses group by player_id)
  select json_build_object(
    'revealed_days', (select count(*) from rd),
    'ranking', (select coalesce(json_agg(x order by x.total desc, x.wins desc, x.name), '[]'::json) from (
        select p.id, p.name, p.emoji,
               coalesce(w.pts,0) + coalesce(b.pts,0) as total,
               coalesce(w.wins,0) as wins, coalesce(w.days_played,0) as days_played,
               coalesce(w.right_answers,0) as right_answers, coalesce(b.pts,0) as bonus
        from players p left join wins w on w.player_id = p.id left join bon b on b.player_id = p.id) x),
    'days', (select coalesce(json_agg(dd order by dd.day desc), '[]'::json) from (
        select rd.day, rd.title, rd.title2, rd.honoree, rd.game_key, rd.game2_key, rd.question, rd.question_honoree, rd.options, rd.correct_index,
          (select json_agg(json_build_object('name', p.name, 'emoji', p.emoji, 'best', r.best, 'best2', r.best2, 'played', r.played, 'played2', r.played2,
                   'rank', r.rnk, 'rank2', r.rnk2,
                   'game_pts', r.game_pts + r.play_pts, 'q_pts', r.q_pts, 'answered', r.answered, 'correct', r.correct, 'total', r.total)
                   order by r.total desc, p.name)
           from res_all r join players p on p.id = r.player_id where r.day = rd.day) as results
        from rd) dd),
    'bonuses', (select coalesce(json_agg(json_build_object('name', p.name, 'points', b.points, 'reason', b.reason) order by b.id), '[]'::json)
                from bonuses b join players p on p.id = b.player_id)
  ) into res;
  return res;
end $$;

create or replace function admin_overview(p_id int, p_pin text) returns json
language plpgsql stable security definer set search_path = public as $$
begin
  perform tp_admin(p_id, p_pin);
  return json_build_object(
    'players', (select json_agg(json_build_object('id',id,'name',name,'pin',pin,'emoji',emoji,'is_admin',is_admin) order by name) from players),
    'days', (select json_agg(to_json(d) order by d.day) from days d),
    'today_results', (select json_agg(json_build_object('name', p.name, 'best', r.best, 'best2', r.best2, 'rank', r.rnk, 'rank2', r.rnk2, 'answered', r.answered, 'correct', r.correct, 'total', r.total) order by r.total desc)
                      from tp_day_results(tp_today()) r join players p on p.id = r.player_id));
end $$;

create or replace function admin_save_day(p_id int, p_pin text, p_day jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform tp_admin(p_id, p_pin);
  update days set
    honoree = p_day->>'honoree',
    title = p_day->>'title',
    theme = coalesce(p_day->'theme', theme),
    question = nullif(p_day->>'question',''),
    question_honoree = p_day->>'question_honoree',
    options = p_day->'options',
    correct_index = (p_day->>'correct_index')::int,
    game_key = coalesce(p_day->>'game_key', game_key),
    game2_key = case when p_day ? 'game2_key' then nullif(p_day->>'game2_key','') else game2_key end,
    title2 = case when p_day ? 'title2' then p_day->>'title2' else title2 end,
    reveal_at = coalesce((p_day->>'reveal_at')::timestamptz, reveal_at)
  where day = (p_day->>'day')::date;
  if not found then raise exception 'Día no encontrado'; end if;
end $$;

update days set game2_key = 'regalo-o-carbon', title2 = '¡Regalo o Carbón!' where day = '2026-12-22';
update days set game2_key = 'regalo-express', title2 = 'Regalo Express' where day = '2026-12-23';
update days set game2_key = 'santa-bros', title2 = 'Santa Bros' where day = '2026-12-24';
update days set game2_key = 'defensa-polo-norte', title2 = 'Defensa del Polo Norte' where day = '2026-12-25';
update days set game2_key = 'ventanilla-del-taller', title2 = 'Ventanilla del Taller' where day = '2026-12-26';
update days set game2_key = 'regalo-o-carbon', title2 = '¡Regalo o Carbón! (prueba)' where day = '2026-12-20';
