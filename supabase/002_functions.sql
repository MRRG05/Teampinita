create or replace function tp_today() returns date language sql stable as $$
  select (now() at time zone 'Europe/Madrid')::date
$$;

create or replace function tp_auth(p_id int, p_pin text) returns players
language plpgsql stable security definer set search_path = public as $$
declare r players;
begin
  select * into r from players where id = p_id and pin = p_pin;
  if not found then raise exception 'PIN incorrecto'; end if;
  return r;
end $$;

create or replace function tp_admin(p_id int, p_pin text) returns players
language plpgsql stable security definer set search_path = public as $$
declare r players;
begin
  r := tp_auth(p_id, p_pin);
  if not r.is_admin then raise exception 'Solo el admin'; end if;
  return r;
end $$;

-- puntos por puesto en el juego del día
create or replace function tp_rank_points(r int) returns int language sql immutable as $$
  select coalesce((array[30,20,15,12,10,9,8,7,6,5,4,3,2,1])[r], 1)
$$;

-- resultados de un día (sin comprobar si está revelado)
create or replace function tp_day_results(p_day date)
returns table(player_id int, best int, played boolean, rnk int, game_pts int, play_pts int, answered boolean, correct boolean, q_pts int, total int)
language sql stable security definer set search_path = public as $$
  with best as (
    select a.player_id, max(coalesce(a.score,0)) as best
    from attempts a where a.day = p_day and a.kind = 'scored'
    group by a.player_id
  ), ranked as (
    select b.player_id, b.best,
           (1 + (select count(*) from best b2 where b2.best > b.best))::int as rnk
    from best b
  )
  select p.id,
         r.best,
         r.player_id is not null,
         r.rnk,
         case when r.player_id is null then 0 else tp_rank_points(r.rnk) end,
         case when r.player_id is null then 0 else 2 end,
         an.player_id is not null,
         coalesce(an.correct,false),
         case when an.correct then 5 else 0 end,
         (case when r.player_id is null then 0 else tp_rank_points(r.rnk) + 2 end) + (case when an.correct then 5 else 0 end)
  from players p
  left join ranked r on r.player_id = p.id
  left join answers an on an.player_id = p.id and an.day = p_day
$$;

-- ===== públicas =====
create or replace function list_players()
returns table(id int, name text, emoji text)
language sql stable security definer set search_path = public as $$
  select id, name, emoji from players order by name
$$;

create or replace function login(p_name text, p_pin text) returns json
language plpgsql stable security definer set search_path = public as $$
declare r players;
begin
  select * into r from players where lower(name) = lower(trim(p_name)) and pin = trim(p_pin);
  if not found then raise exception 'Nombre o PIN incorrecto'; end if;
  return json_build_object('id', r.id, 'name', r.name, 'emoji', r.emoji, 'is_admin', r.is_admin);
end $$;

create or replace function set_profile(p_id int, p_pin text, p_emoji text, p_new_pin text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform tp_auth(p_id, p_pin);
  if p_new_pin is not null and p_new_pin !~ '^[0-9]{4}$' then raise exception 'El PIN debe tener 4 cifras'; end if;
  update players set emoji = coalesce(nullif(p_emoji,''), emoji), pin = coalesce(p_new_pin, pin) where id = p_id;
end $$;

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
      'day', d.day, 'counts', d.counts, 'game_key', d.game_key, 'honoree', d.honoree, 'title', d.title, 'theme', d.theme,
      'question', d.question, 'question_honoree', d.question_honoree, 'options', d.options,
      'reveal_at', d.reveal_at),
    'my_attempts', coalesce((select json_agg(json_build_object('id',a.id,'kind',a.kind,'n',a.attempt_no,'score',a.score,'finished',a.finished_at is not null) order by a.id)
                    from attempts a where a.player_id = p_id and a.day = d.day), '[]'::json),
    'my_answer', (select option_index from answers where player_id = p_id and day = d.day),
    'status', (select json_agg(json_build_object('name', p.name, 'emoji', p.emoji,
                  'played', exists(select 1 from attempts a where a.player_id = p.id and a.day = d.day and a.kind='scored'),
                  'answered', exists(select 1 from answers an where an.player_id = p.id and an.day = d.day)) order by p.name)
               from players p),
    'next', (select min(day) from days where day > d.day),
    'last', (select max(day) from days)
  ) into res;
  return res;
end $$;

create or replace function start_attempt(p_id int, p_pin text, p_kind text) returns json
language plpgsql security definer set search_path = public as $$
declare d days; n int; new_id bigint;
begin
  perform tp_auth(p_id, p_pin);
  select * into d from days where day = tp_today() and now() < reveal_at;
  if not found then raise exception 'Hoy no hay juego abierto'; end if;
  select count(*) into n from attempts where player_id = p_id and day = d.day and kind = p_kind;
  if p_kind = 'practice' and n >= 1 then raise exception 'Ya hiciste la partida de prueba'; end if;
  if p_kind = 'scored' and n >= 2 then raise exception 'Ya gastaste tus 2 intentos'; end if;
  if p_kind not in ('practice','scored') then raise exception 'Tipo no válido'; end if;
  insert into attempts(player_id, day, kind, attempt_no) values (p_id, d.day, p_kind, n + 1) returning id into new_id;
  return json_build_object('attempt_id', new_id, 'attempt_no', n + 1,
    'seed', case when p_kind = 'scored' then (extract(doy from d.day)::int * 7919 + (n + 1) * 104729)
                 else (floor(random() * 1000000000))::int end);
end $$;

create or replace function finish_attempt(p_id int, p_pin text, p_attempt bigint, p_score int) returns void
language plpgsql security definer set search_path = public as $$
declare a attempts; d days;
begin
  perform tp_auth(p_id, p_pin);
  select * into a from attempts where id = p_attempt and player_id = p_id;
  if not found then raise exception 'Intento no encontrado'; end if;
  if a.finished_at is not null then raise exception 'Ese intento ya terminó'; end if;
  select * into d from days where day = a.day;
  if now() > d.reveal_at + interval '10 minutes' then raise exception 'Se acabó el tiempo de este día'; end if;
  update attempts set finished_at = now(), score = greatest(0, least(p_score, 100000)) where id = p_attempt;
end $$;

create or replace function answer_question(p_id int, p_pin text, p_option int) returns void
language plpgsql security definer set search_path = public as $$
declare d days;
begin
  perform tp_auth(p_id, p_pin);
  select * into d from days where day = tp_today() and now() < reveal_at;
  if not found or d.question is null then raise exception 'Hoy no hay pregunta'; end if;
  if exists (select 1 from answers where player_id = p_id and day = d.day) then raise exception 'Ya respondiste'; end if;
  insert into answers(player_id, day, option_index, correct) values (p_id, d.day, p_option, p_option = d.correct_index);
end $$;

-- ranking + histórico (solo días revelados)
create or replace function get_board(p_id int, p_pin text) returns json
language plpgsql stable security definer set search_path = public as $$
declare res json;
begin
  perform tp_auth(p_id, p_pin);
  with rd as (select * from days where now() >= reveal_at and counts),
  res_all as (select rd.day, r.* from rd, lateral tp_day_results(rd.day) r),
  wins as (select player_id, count(*) filter (where played and rnk = 1) as wins,
                  count(*) filter (where played) as days_played,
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
        select rd.day, rd.title, rd.honoree, rd.game_key, rd.question, rd.question_honoree, rd.options, rd.correct_index,
          (select json_agg(json_build_object('name', p.name, 'emoji', p.emoji, 'best', r.best, 'played', r.played, 'rank', r.rnk,
                   'game_pts', r.game_pts + r.play_pts, 'q_pts', r.q_pts, 'answered', r.answered, 'correct', r.correct, 'total', r.total)
                   order by r.played desc, r.best desc nulls last, p.name)
           from res_all r join players p on p.id = r.player_id where r.day = rd.day) as results
        from rd) dd),
    'bonuses', (select coalesce(json_agg(json_build_object('name', p.name, 'points', b.points, 'reason', b.reason) order by b.id), '[]'::json)
                from bonuses b join players p on p.id = b.player_id)
  ) into res;
  return res;
end $$;

-- muro
create or replace function post_message(p_id int, p_pin text, p_body text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform tp_auth(p_id, p_pin);
  insert into messages(player_id, body) values (p_id, trim(p_body));
end $$;

create or replace function get_messages(p_id int, p_pin text) returns json
language plpgsql stable security definer set search_path = public as $$
begin
  perform tp_auth(p_id, p_pin);
  return (select coalesce(json_agg(x order by x.id), '[]'::json) from (
    select m.id, m.body, m.created_at, p.name, p.emoji, m.player_id = p_id as mine
    from messages m join players p on p.id = m.player_id order by m.id desc limit 150) x);
end $$;

create or replace function save_push_sub(p_id int, p_pin text, p_sub jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform tp_auth(p_id, p_pin);
  insert into push_subs(endpoint, player_id, sub) values (p_sub->>'endpoint', p_id, p_sub)
  on conflict (endpoint) do update set player_id = excluded.player_id, sub = excluded.sub;
end $$;

-- ===== admin =====
create or replace function admin_overview(p_id int, p_pin text) returns json
language plpgsql stable security definer set search_path = public as $$
begin
  perform tp_admin(p_id, p_pin);
  return json_build_object(
    'players', (select json_agg(json_build_object('id',id,'name',name,'pin',pin,'emoji',emoji,'is_admin',is_admin) order by name) from players),
    'days', (select json_agg(to_json(d) order by d.day) from days d),
    'today_results', (select json_agg(json_build_object('name', p.name, 'best', r.best, 'rank', r.rnk, 'answered', r.answered, 'correct', r.correct, 'total', r.total) order by r.best desc nulls last)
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
    reveal_at = coalesce((p_day->>'reveal_at')::timestamptz, reveal_at)
  where day = (p_day->>'day')::date;
  if not found then raise exception 'Día no encontrado'; end if;
end $$;

create or replace function admin_add_player(p_id int, p_pin text, p_name text, p_new_pin text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform tp_admin(p_id, p_pin);
  insert into players(name, pin) values (trim(p_name), p_new_pin);
end $$;

create or replace function admin_set_pin(p_id int, p_pin text, p_player int, p_new_pin text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform tp_admin(p_id, p_pin);
  update players set pin = p_new_pin where id = p_player;
end $$;

create or replace function admin_add_bonus(p_id int, p_pin text, p_player int, p_points int, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform tp_admin(p_id, p_pin);
  insert into bonuses(player_id, points, reason) values (p_player, p_points, p_reason);
end $$;

create or replace function admin_reveal_now(p_id int, p_pin text, p_day date) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform tp_admin(p_id, p_pin);
  update days set reveal_at = now() where day = p_day;
end $$;

revoke all on all functions in schema public from public, anon, authenticated;
grant execute on function list_players, login, set_profile, get_today, start_attempt, finish_attempt, answer_question,
  get_board, post_message, get_messages, save_push_sub, admin_overview, admin_save_day, admin_add_player,
  admin_set_pin, admin_add_bonus, admin_reveal_now to anon, authenticated;
