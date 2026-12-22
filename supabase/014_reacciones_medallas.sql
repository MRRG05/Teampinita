-- Reacciones en el muro: una por persona y mensaje, como en WhatsApp.
create table if not exists reactions (
  message_id bigint not null references messages on delete cascade,
  player_id int not null references players on delete cascade,
  emoji text not null check (emoji in ('❤️','😂','🔥','👏','😱','🤡')),
  created_at timestamptz not null default now(),
  primary key (message_id, player_id)
);
alter table reactions enable row level security;
revoke all on reactions from anon, authenticated;

-- p_emoji null = quitar la mía
create or replace function react_message(p_id int, p_pin text, p_message bigint, p_emoji text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform tp_auth(p_id, p_pin);
  if p_emoji is null then delete from reactions where message_id = p_message and player_id = p_id; return; end if;
  insert into reactions(message_id, player_id, emoji) values (p_message, p_id, p_emoji)
    on conflict (message_id, player_id) do update set emoji = excluded.emoji, created_at = now();
end $$;
create or replace function get_reactions(p_id int, p_pin text) returns json
language plpgsql stable security definer set search_path = public as $$
begin
  perform tp_auth(p_id, p_pin);
  return (select coalesce(json_agg(json_build_object('m', r.message_id, 'e', r.emoji, 'name', p.name, 'mine', r.player_id = p_id) order by r.created_at), '[]'::json)
    from reactions r join players p on p.id = r.player_id where r.message_id in (select id from messages order by id desc limit 150));
end $$;

-- Datos para las medallas graciosas que no salen del ranking. Solo de jornadas ya reveladas (el muro, siempre).
create or replace function get_medal_stats(p_id int, p_pin text) returns json
language plpgsql stable security definer set search_path = public as $$
begin
  perform tp_auth(p_id, p_pin);
  return (with rd as (select day from days where counts and now() >= reveal_at + interval '20 minutes'),
    a as (select x.*, (x.started_at at time zone 'Europe/Madrid') - x.day::timestamp as t from attempts x join rd on rd.day = x.day where x.kind = 'scored'),
    pr as (select f.player_id, max(round(100.0 * (s.score - f.score) / f.score))::int as up from a f join a s on s.player_id = f.player_id and s.day = f.day and s.slot = f.slot and s.attempt_no = 2
           where f.attempt_no = 1 and f.score > 0 and s.score > f.score group by f.player_id)
    select coalesce(json_agg(json_build_object('name', p.name,
      'first', (select extract(epoch from min(t))::int from a where a.player_id = p.id),
      'last', (select extract(epoch from max(t))::int from a where a.player_id = p.id),
      'quit', (select count(*) from a where a.player_id = p.id and finished_at is null),
      'up', (select up from pr where pr.player_id = p.id),
      'msgs', (select count(*) from messages m where m.player_id = p.id),
      'likes', (select count(*) from reactions r join messages m on m.id = r.message_id where m.player_id = p.id and r.player_id <> p.id)) order by p.name), '[]'::json)
    from players p where not p.hidden);
end $$;
revoke all on function react_message(int, text, bigint, text), get_reactions(int, text), get_medal_stats(int, text) from public;
grant execute on function react_message(int, text, bigint, text), get_reactions(int, text), get_medal_stats(int, text) to anon, authenticated;
