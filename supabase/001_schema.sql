-- Team Piñita: esquema. Todo el acceso pasa por funciones RPC (security definer); las tablas están cerradas.
create table players (
  id serial primary key,
  name text not null unique,
  pin text not null,
  emoji text not null default '🎄',
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

create table days (
  day date primary key,
  game_key text not null,
  honoree text,
  title text,
  theme jsonb not null default '{}'::jsonb,
  question text,
  question_honoree text,
  options jsonb,
  correct_index int,
  reveal_at timestamptz not null
);

create table attempts (
  id bigserial primary key,
  player_id int not null references players on delete cascade,
  day date not null references days on delete cascade,
  kind text not null check (kind in ('practice','scored')),
  attempt_no int not null,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  score int
);
create unique index attempts_uniq on attempts(player_id, day, kind, attempt_no);

create table answers (
  player_id int not null references players on delete cascade,
  day date not null references days on delete cascade,
  option_index int not null,
  correct boolean not null,
  answered_at timestamptz not null default now(),
  primary key (player_id, day)
);

create table messages (
  id bigserial primary key,
  player_id int not null references players on delete cascade,
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now()
);

create table bonuses (
  id bigserial primary key,
  player_id int not null references players on delete cascade,
  points int not null,
  reason text,
  created_at timestamptz not null default now()
);

create table push_subs (
  endpoint text primary key,
  player_id int not null references players on delete cascade,
  sub jsonb not null,
  created_at timestamptz not null default now()
);

alter table players enable row level security;
alter table days enable row level security;
alter table attempts enable row level security;
alter table answers enable row level security;
alter table messages enable row level security;
alter table bonuses enable row level security;
alter table push_subs enable row level security;
revoke all on players, days, attempts, answers, messages, bonuses, push_subs from anon, authenticated;
alter table days add column if not exists counts boolean not null default true;

-- Configuración privada (claves VAPID y secreto del cron): se rellena a mano, no va en el repo.
create table app_config (key text primary key, value text not null);
alter table app_config enable row level security;
revoke all on app_config from anon, authenticated;
