-- Trivial a contrarreloj: las preguntas no llegan al móvil hasta que cada uno las abre, de una en una, y el tiempo lo cuenta el servidor.
-- Solo vale desde app_config.trivial_desde; los días anteriores siguen como estaban. Para volver atrás, basta con poner ahí una fecha lejana.
-- app_config.trivial_segundos = segundos por pregunta. No toca respuestas ni puntos ya guardados.
set local lock_timeout = '3s';

create table if not exists trivia_turnos (
  player_id int not null references players(id) on delete cascade,
  day date not null references days(day) on delete cascade,
  qn int not null,
  shown_at timestamptz not null default clock_timestamp(), -- cuándo la abrió: salir y volver a entrar no lo cambia
  primary key (player_id, day, qn)
);
alter table trivia_turnos enable row level security;
revoke all on trivia_turnos from anon, authenticated;

insert into app_config(key, value) values ('trivial_desde', '2026-12-27'), ('trivial_segundos', '20') on conflict (key) do nothing;

-- Segundos por pregunta de ese día, o null si ese día no va con reloj
create or replace function tp_trivial_secs(p_day date) returns int
language sql stable security definer set search_path = public as $$
  select case when p_day >= (select value::date from app_config where key = 'trivial_desde')
    then coalesce((select value::int from app_config where key = 'trivial_segundos'), 20) end
$$;

-- Preguntas que le tocan a esa persona. El modo pruebas ve las del último día ya destapado: así no sirve para mirar las de hoy.
create or replace function tp_trivial_de(p_hidden boolean, p_day date) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(
    (select tp_trivia(trivia, question, options, correct_index, question_honoree) from days where p_hidden and day < p_day and reveal_at <= now() order by day desc limit 1),
    (select tp_trivia(trivia, question, options, correct_index, question_honoree) from days where day = p_day),
    '[]'::jsonb)
$$;
revoke all on function tp_trivial_secs(date), tp_trivial_de(boolean, date) from public, anon, authenticated;

-- Abre la pregunta p_qn (o la vuelve a dar, con el tiempo que le quede). Van en orden; las anteriores a las que se les pasó el tiempo quedan sin contestar (-1).
create or replace function trivia_abrir(p_id int, p_pin text, p_qn int) returns json
language plpgsql security definer set search_path = public as $$
declare d days; me players; tv jsonb; secs int; k int; desde timestamptz; queda numeric;
begin
  me := tp_auth(p_id, p_pin);
  select * into d from days where day = tp_today() and now() < reveal_at;
  secs := tp_trivial_secs(d.day);
  if secs is null then raise exception 'Hoy no hay trivial a contrarreloj'; end if;
  tv := tp_trivial_de(me.hidden, d.day);
  if p_qn is null or p_qn < 0 or p_qn >= jsonb_array_length(tv) then raise exception 'Pregunta no válida'; end if;
  if me.hidden and p_qn = 0 then
    delete from answers where player_id = p_id and day = d.day;
    delete from trivia_turnos where player_id = p_id and day = d.day;
  end if;
  for k in 0..p_qn loop
    if exists (select 1 from answers where player_id = p_id and day = d.day and qn = k) then
      if k = p_qn then raise exception 'Ya respondiste esa pregunta'; end if;
      continue;
    end if;
    select shown_at into desde from trivia_turnos where player_id = p_id and day = d.day and qn = k;
    if desde is null then
      if k < p_qn then raise exception 'Contesta antes la pregunta %', k + 1; end if;
      if now() >= tp_cierre(d.day, d.reveal_at) then raise exception 'El trivial de hoy ya se ha cerrado.'; end if;
      insert into trivia_turnos(player_id, day, qn) values (p_id, d.day, k) on conflict do nothing;
      select shown_at into desde from trivia_turnos where player_id = p_id and day = d.day and qn = k;
    end if;
    queda := round(greatest(0, secs - extract(epoch from clock_timestamp() - desde)), 1);
    if queda <= 0 then
      insert into answers(player_id, day, qn, option_index, correct) values (p_id, d.day, k, -1, false) on conflict do nothing;
    elsif k < p_qn then raise exception 'Contesta antes la pregunta %', k + 1;
    end if;
  end loop;
  if queda <= 0 then return json_build_object('n', p_qn, 'secs', secs, 'left', 0); end if;
  return json_build_object('n', p_qn, 'secs', secs, 'left', queda, 'q', tv->p_qn->>'q', 'o', tv->p_qn->'o', 'h', tv->p_qn->>'h');
end $$;
revoke all on function trivia_abrir(int, text, int) from public;
grant execute on function trivia_abrir(int, text, int) to anon, authenticated;

-- Con reloj: hace falta haber abierto la pregunta y llegar a tiempo, con 10 segundos de margen por mala cobertura. p_option -1 = se acabó el tiempo.
create or replace function answer_question(p_id int, p_pin text, p_option int, p_qn int) returns void
language plpgsql security definer set search_path = public as $$
declare d days; me players; tv jsonb; item jsonb; secs int; desde timestamptz; op int := p_option;
begin
  me := tp_auth(p_id, p_pin);
  select * into d from days where day = tp_today() and now() < reveal_at;
  if not found then raise exception 'Hoy no hay trivial'; end if;
  secs := tp_trivial_secs(d.day);
  if secs is null and now() >= tp_cierre(d.day, d.reveal_at) then raise exception 'El trivial de hoy ya se ha cerrado.'; end if;
  tv := case when secs is null then tp_trivia(d.trivia, d.question, d.options, d.correct_index, d.question_honoree) else tp_trivial_de(me.hidden, d.day) end;
  if p_qn < 0 or p_qn >= jsonb_array_length(tv) then raise exception 'Pregunta no válida'; end if;
  item := tv -> p_qn;
  if me.hidden and secs is null then delete from answers where player_id = p_id and day = d.day and qn = p_qn; end if;
  if exists (select 1 from answers where player_id = p_id and day = d.day and qn = p_qn) then raise exception 'Ya respondiste esa pregunta'; end if;
  if secs is not null then
    select shown_at into desde from trivia_turnos where player_id = p_id and day = d.day and qn = p_qn;
    if desde is null then raise exception 'Abre antes la pregunta. Si no ves cómo, cierra la app y vuelve a abrirla.'; end if;
    if op is null or op < 0 or op >= jsonb_array_length(item->'o') or clock_timestamp() > desde + make_interval(secs => secs + 10) then op := -1; end if;
  end if;
  insert into answers(player_id, day, qn, option_index, correct) values (p_id, d.day, p_qn, op, op = (item->>'c')::int);
end $$;

-- get_today: con reloj no viaja ninguna pregunta, solo cuántas hay y si se ha quedado una a medias
do $$
declare def text; antes text;
begin
  def := pg_get_functiondef('public.get_today(int, text)'::regprocedure);
  if position('trivia_reloj' in def) > 0 then return; end if;
  antes := def;
  def := replace(def, '''question'', d.question, ''question_honoree'', d.question_honoree, ''options'', d.options,',
    '''question'', case when secs is null then d.question end, ''question_honoree'', case when secs is null then d.question_honoree end, ''options'', case when secs is null then d.options end,');
  if def = antes then raise exception 'get_today: patrón 1 no encontrado'; end if;
  antes := def;
  def := replace(def, 'declare d days; me players;', 'declare d days; me players; secs int;');
  if def = antes then raise exception 'get_today: patrón 2 no encontrado'; end if;
  antes := def;
  def := replace(def, 'select json_build_object(
    ''today'',', 'secs := tp_trivial_secs(d.day);
  select json_build_object(
    ''today'',');
  if def = antes then raise exception 'get_today: patrón 3 no encontrado'; end if;
  antes := def;
  -- el texto es para quien tenga abierta la versión antigua de la app
  def := replace(def, '''trivia'', (select coalesce(jsonb_agg(jsonb_build_object(''q'', x->>''q'', ''o'', x->''o'', ''h'', x->>''h'') order by i), ''[]''::jsonb)
                 from jsonb_array_elements(tp_trivia(d.trivia, d.question, d.options, d.correct_index, d.question_honoree)) with ordinality as t(x, i)),',
    '''trivia'', (select coalesce(jsonb_agg(case when secs is null then jsonb_build_object(''q'', x->>''q'', ''o'', x->''o'', ''h'', x->>''h'')
                   else jsonb_build_object(''q'', ''Pregunta oculta. Cierra la app y vuelve a abrirla para jugar.'', ''o'', ''[]''::jsonb) end order by i), ''[]''::jsonb)
                 from jsonb_array_elements(case when secs is null then tp_trivia(d.trivia, d.question, d.options, d.correct_index, d.question_honoree) else tp_trivial_de(me.hidden, d.day) end) with ordinality as t(x, i)),
    ''trivia_reloj'', case when secs is not null then json_build_object(''secs'', secs, ''open'', (select min(tu.qn) from trivia_turnos tu where tu.player_id = p_id and tu.day = d.day
                 and not exists (select 1 from answers an where an.player_id = p_id and an.day = d.day and an.qn = tu.qn))) end,');
  if def = antes then raise exception 'get_today: patrón 4 no encontrado'; end if;
  execute def;
end $$;
