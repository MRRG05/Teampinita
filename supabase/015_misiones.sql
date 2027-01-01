-- Misiones secretas: cada día una persona del grupo (el topo) recibe una misión del malo y el resto intenta pillarla en el muro.
-- Solo añade tablas y funciones: no toca partidas, puntos ni mensajes, y no da puntos de la liga.
-- Quién es el topo y su misión solo salen de aquí hacia el propio topo, hasta que se cierra el día. Admin tampoco lo ve.
-- El repositorio es público: las misiones y las fechas NO van aquí, se cargan a mano. Sin la clave 'misiones' en app_config no se activa nada.
create table if not exists missions (
  id serial primary key,
  text text not null,                       -- admite {palabra} (una al azar de words) y {alguien} (otra persona del grupo)
  words text[] not null default '{}',
  proof text not null default 'mine' check (proof in ('mine', 'any')), -- 'any': la prueba puede ser un mensaje de otra persona
  active boolean not null default true
);
create table if not exists mission_days (
  day date primary key references days on delete cascade,
  player_id int not null references players on delete cascade,
  mission_id int not null references missions,
  text text not null,
  proof text not null,
  swapped boolean not null default false,
  message_id bigint references messages on delete set null, -- mensaje del muro con el que dice haberla cumplido
  created_at timestamptz not null default now()
);
create table if not exists mission_votes (
  day date not null references days on delete cascade,
  player_id int not null references players on delete cascade,
  suspect_id int not null references players on delete cascade,
  created_at timestamptz not null default now(),
  primary key (day, player_id)
);
alter table missions enable row level security;
alter table mission_days enable row level security;
alter table mission_votes enable row level security;
revoke all on missions, mission_days, mission_votes from anon, authenticated;
revoke all on sequence missions_id_seq from anon, authenticated;

create or replace function tp_mission_text(p_mission missions, p_player int) returns text
language plpgsql volatile security definer set search_path = public as $$
declare t text := p_mission.text; n int := coalesce(array_length(p_mission.words, 1), 0);
begin
  if n > 0 then t := replace(t, '{palabra}', p_mission.words[1 + floor(random() * n)::int]); end if;
  return replace(t, '{alguien}', (select split_part(name, ' ', 1) from players where id <> p_player and not hidden order by random() limit 1));
end $$;

-- Día abierto con misiones (vacío si están apagadas o fuera de fechas). app_config: misiones = 'primer día,último día'
create or replace function tp_mission_day() returns days
language sql stable security definer set search_path = public as $$
  select d.* from days d join app_config c on c.key = 'misiones'
  where d.day = tp_today() and d.counts and now() < d.reveal_at and d.day between split_part(c.value, ',', 1)::date and split_part(c.value, ',', 2)::date
$$;

-- Sorteo: se hace solo, la primera vez que alguien abre la app ese día. Primero quien menos veces lo haya sido y ayer jugara.
create or replace function tp_mission_draw(p_day date) returns void
language plpgsql volatile security definer set search_path = public as $$
declare who int; m missions;
begin
  if exists (select 1 from mission_days where day = p_day) then return; end if;
  select p.id into who from players p where not p.hidden
    order by (select count(*) from mission_days x where x.player_id = p.id),
             exists (select 1 from attempts a where a.player_id = p.id and a.day = p_day - 1 and a.kind = 'scored') desc, random() limit 1;
  select * into m from missions where active order by id in (select mission_id from mission_days), random() limit 1;
  if who is null or m.id is null then return; end if;
  insert into mission_days(day, player_id, mission_id, text, proof) values (p_day, who, m.id, tp_mission_text(m, who), m.proof) on conflict (day) do nothing;
end $$;

create or replace function get_mission(p_id int, p_pin text) returns json
language plpgsql volatile security definer set search_path = public as $$
declare d days; md mission_days; td json;
begin
  perform tp_auth(p_id, p_pin);
  if not exists (select 1 from app_config where key = 'misiones' and tp_today() >= split_part(value, ',', 1)::date) then return json_build_object('on', false); end if;
  d := tp_mission_day();
  if d.day is not null then
    perform tp_mission_draw(d.day);
    select * into md from mission_days where day = d.day;
  end if;
  if md.day is not null then
    td := case when md.player_id = p_id then json_build_object(
        'day', d.day, 'closes_at', d.reveal_at, 'topo', true, 'acted', md.message_id is not null,
        'text', md.text, 'proof', md.proof, 'message_id', md.message_id, 'can_swap', not md.swapped and md.message_id is null,
        'suspected', (select count(*) from mission_votes where day = d.day and suspect_id = p_id))
      else json_build_object(
        'day', d.day, 'closes_at', d.reveal_at, 'topo', false, 'acted', md.message_id is not null,
        'vote', (select suspect_id from mission_votes where day = d.day and player_id = p_id)) end;
  end if;
  return json_build_object('on', true, 'today', td,
    'people', (select json_agg(json_build_object('id', id, 'name', name, 'emoji', emoji) order by name) from players where not hidden and id <> p_id),
    -- expedientes: solo días ya cerrados
    'past', (select coalesce(json_agg(json_build_object('day', x.day, 'who', p.name, 'emoji', p.emoji, 'text', x.text, 'done', x.message_id is not null,
        'message', (select json_build_object('name', mp.name, 'body', m.body) from messages m join players mp on mp.id = m.player_id where m.id = x.message_id),
        'votes', (select coalesce(json_agg(json_build_object('name', v.name, 'n', v.n) order by v.n desc, v.name), '[]'::json)
                  from (select sp.name, count(*) as n from mission_votes mv join players sp on sp.id = mv.suspect_id where mv.day = x.day group by sp.name) v),
        'hits', (select coalesce(json_agg(hp.name order by mv.created_at), '[]'::json) from mission_votes mv join players hp on hp.id = mv.player_id where mv.day = x.day and mv.suspect_id = x.player_id)
      ) order by x.day desc), '[]'::json)
      from mission_days x join days xd on xd.day = x.day and now() >= xd.reveal_at join players p on p.id = x.player_id));
end $$;

create or replace function vote_mission(p_id int, p_pin text, p_suspect int) returns void
language plpgsql volatile security definer set search_path = public as $$
declare d days := tp_mission_day(); me players;
begin
  me := tp_auth(p_id, p_pin);
  if me.hidden then raise exception 'En Modo pruebas no se puede señalar a nadie'; end if;
  if d.day is null then raise exception 'Hoy ya no se puede señalar a nadie'; end if;
  if p_suspect = p_id or not exists (select 1 from players where id = p_suspect and not hidden) then raise exception 'Elige a otra persona'; end if;
  if exists (select 1 from mission_days where day = d.day and player_id = p_id) then raise exception 'Hoy el topo eres tú'; end if;
  insert into mission_votes(day, player_id, suspect_id) values (d.day, p_id, p_suspect)
    on conflict (day, player_id) do update set suspect_id = excluded.suspect_id, created_at = now();
end $$;

-- El topo dice con qué mensaje de hoy la ha cumplido (null = deshacer)
create or replace function finish_mission(p_id int, p_pin text, p_message bigint) returns void
language plpgsql volatile security definer set search_path = public as $$
declare d days := tp_mission_day(); md mission_days;
begin
  perform tp_auth(p_id, p_pin);
  select * into md from mission_days where day = d.day and player_id = p_id;
  if not found then raise exception 'No tienes ninguna misión abierta'; end if;
  if p_message is not null and not exists (select 1 from messages where id = p_message and (created_at at time zone 'Europe/Madrid')::date = d.day and (md.proof = 'any' or player_id = p_id))
    then raise exception 'Ese mensaje no vale como prueba'; end if;
  update mission_days set message_id = p_message where day = d.day;
end $$;

-- Cambiar la misión por otra, una sola vez
create or replace function swap_mission(p_id int, p_pin text) returns void
language plpgsql volatile security definer set search_path = public as $$
declare d days := tp_mission_day(); md mission_days; m missions;
begin
  perform tp_auth(p_id, p_pin);
  select * into md from mission_days where day = d.day and player_id = p_id for update;
  if not found then raise exception 'No tienes ninguna misión abierta'; end if;
  if md.swapped or md.message_id is not null then raise exception 'Ya no puedes cambiar de misión'; end if;
  select * into m from missions where active and id <> md.mission_id order by id in (select mission_id from mission_days), random() limit 1;
  if m.id is null then raise exception 'No quedan más misiones'; end if;
  update mission_days set mission_id = m.id, text = tp_mission_text(m, p_id), proof = m.proof, swapped = true where day = d.day;
end $$;

revoke all on function tp_mission_text(missions, int), tp_mission_day(), tp_mission_draw(date),
  get_mission(int, text), vote_mission(int, text, int), finish_mission(int, text, bigint), swap_mission(int, text) from public, anon, authenticated;
grant execute on function get_mission(int, text), vote_mission(int, text, int), finish_mission(int, text, bigint), swap_mission(int, text) to anon, authenticated;
