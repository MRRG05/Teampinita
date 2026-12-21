-- Usuario secreto de pruebas: oculto en listas y rankings, admin, intentos ilimitados.
alter table players add column if not exists hidden boolean not null default false;

create or replace function list_players() returns table(id int, name text, emoji text)
language sql stable security definer set search_path = public as $$
  select id, name, emoji from players where not hidden order by name
$$;

-- Entrada solo con código (el código es el PIN del usuario oculto)
create or replace function secret_login(p_code text) returns json
language plpgsql stable security definer set search_path = public as $$
declare r players;
begin
  select * into r from players where hidden and pin = trim(p_code);
  if not found then raise exception 'Código incorrecto'; end if;
  return json_build_object('id', r.id, 'name', r.name, 'emoji', r.emoji, 'is_admin', r.is_admin, 'tester', true);
end $$;
grant execute on function secret_login(text) to anon, authenticated;

create or replace function start_attempt(p_id int, p_pin text, p_kind text, p_slot int default 1) returns json
language plpgsql security definer set search_path = public as $$
declare d days; n int; new_id bigint; me players;
begin
  me := tp_auth(p_id, p_pin);
  if p_kind not in ('practice','scored') then raise exception 'Tipo no válido'; end if;
  if p_slot not in (1, 2) then raise exception 'Juego no válido'; end if;
  select * into d from days where day = tp_today() and now() < reveal_at;
  if not found then raise exception 'Hoy no hay juego abierto'; end if;
  if p_slot = 2 and d.game2_key is null then raise exception 'Hoy no hay segundo juego'; end if;
  select count(*) into n from attempts where player_id = p_id and day = d.day and kind = p_kind and slot = p_slot;
  if not me.hidden then
    if p_kind = 'practice' and n >= 1 then raise exception 'Ya hiciste la partida de prueba'; end if;
    if p_kind = 'scored' and n >= 2 then raise exception 'Ya gastaste tus 2 intentos'; end if;
  end if;
  insert into attempts(player_id, day, kind, attempt_no, slot) values (p_id, d.day, p_kind, n + 1, p_slot) returning id into new_id;
  return json_build_object('attempt_id', new_id, 'attempt_no', n + 1, 'slot', p_slot,
    'seed', case when p_kind = 'scored' and not me.hidden then (extract(doy from d.day)::int * 7919 + (n + 1) * 104729 + p_slot * 31337)
                 else (floor(random() * 1000000000))::int end);
end $$;

create or replace function answer_question(p_id int, p_pin text, p_option int) returns void
language plpgsql security definer set search_path = public as $$
declare d days; me players;
begin
  me := tp_auth(p_id, p_pin);
  select * into d from days where day = tp_today() and now() < reveal_at;
  if not found or d.question is null then raise exception 'Hoy no hay pregunta'; end if;
  if me.hidden then delete from answers where player_id = p_id and day = d.day; end if;
  if exists (select 1 from answers where player_id = p_id and day = d.day) then raise exception 'Ya respondiste'; end if;
  insert into answers(player_id, day, option_index, correct) values (p_id, d.day, p_option, p_option = d.correct_index);
end $$;

-- Resultados del día sin el usuario oculto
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
    where not p.hidden
  )
  select pid, best, best2, played, played2, rnk, rnk2, game_pts, play_pts, answered, correct, q_pts,
         game_pts + play_pts + q_pts from per
$$;

-- Quitar al oculto del ranking y del "¿quién ha jugado hoy?"
do $$
declare def text;
begin
  def := pg_get_functiondef('public.get_board(int, text)'::regprocedure);
  if position('where not p.hidden' in def) = 0 then
    execute replace(def, 'left join bon b on b.player_id = p.id) x', 'left join bon b on b.player_id = p.id where not p.hidden) x');
  end if;
  def := pg_get_functiondef('public.get_today(int, text)'::regprocedure);
  if position('where not p.hidden' in def) = 0 then
    execute replace(def, 'order by p.name)
               from players p)', 'order by p.name)
               from players p where not p.hidden)');
  end if;
end $$;
-- El usuario se crea a mano (su código no va al repo):
-- insert into players(name, emoji, pin, is_admin, hidden) values ('Modo pruebas', '🕵️', '<código>', true, true);

-- get_board devuelve también el tema de cada día revelado (para el Salón de juegos desbloqueados)
do $$
declare def text;
begin
  def := pg_get_functiondef('public.get_board(int, text)'::regprocedure);
  if position('rd.game2_key, rd.theme' in def) = 0 then
    execute replace(def, 'rd.game_key, rd.game2_key,', 'rd.game_key, rd.game2_key, rd.theme,');
  end if;
end $$;
