-- Tres intentos por juego en vez de dos (Miguel, 23-dic), e intentos de regalo para quien haya perdido uno por un corte.
-- No toca ninguna partida: solo cambia cuántas se pueden empezar. Sigue valiendo la mejor.
create table if not exists extra_tries (
  player_id int not null references players on delete cascade,
  day date not null references days on delete cascade,
  slot int not null check (slot in (1, 2)),
  n int not null check (n between 1 and 5),
  reason text,
  created_at timestamptz not null default now(),
  primary key (player_id, day, slot)
);
alter table extra_tries enable row level security;
revoke all on extra_tries from anon, authenticated;

create or replace function tp_tries(p_player int, p_day date, p_slot int) returns int
language sql stable security definer set search_path = public as $$
  select 3 + coalesce((select n from extra_tries where player_id = p_player and day = p_day and slot = p_slot), 0)
$$;
revoke all on function tp_tries(int, date, int) from public, anon, authenticated;

create or replace function start_attempt(p_id int, p_pin text, p_kind text, p_slot int default 1) returns json
language plpgsql security definer set search_path = public as $$
declare d days; n int; lim int; new_id bigint; me players;
begin
  me := tp_auth(p_id, p_pin);
  if p_kind not in ('practice','scored') then raise exception 'Tipo no válido'; end if;
  if p_slot not in (1, 2) then raise exception 'Juego no válido'; end if;
  select * into d from days where day = tp_today() and now() < reveal_at;
  if not found then raise exception 'Hoy no hay juego abierto'; end if;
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

-- get_today dice cuántos intentos tiene cada uno en cada juego: "tries": [3, 3]
do $$
declare def text;
begin
  def := pg_get_functiondef('public.get_today(int, text)'::regprocedure);
  if position('''tries''' in def) = 0 then
    if position('''my_answer'',' in def) = 0 then raise exception 'get_today: patrón no encontrado'; end if;
    execute replace(def, '''my_answer'',', '''tries'', json_build_array(tp_tries(p_id, d.day, 1), tp_tries(p_id, d.day, 2)),
    ''my_answer'',');
  end if;
end $$;
