-- Encuestas del muro. La encuesta es un mensaje normal («📊 pregunta» y una línea «▫️ opción» por respuesta); aquí solo se guardan los votos.
-- Solo añade: no toca mensajes, reacciones, partidas ni puntos. Van aparte de las reacciones para no regalar trofeos de «fans».
set local lock_timeout = '3s';

create table if not exists poll_votes (
  message_id bigint not null references messages(id) on delete cascade,
  player_id int not null references players(id) on delete cascade,
  opt smallint not null check (opt between 0 and 3),
  created_at timestamptz not null default now(),
  primary key (message_id, player_id)
);
alter table poll_votes enable row level security;
revoke all on poll_votes from anon, authenticated;

-- Votar o cambiar el voto; con p_opt = null se quita
create or replace function vote_poll(p_id int, p_pin text, p_message bigint, p_opt int) returns void
language plpgsql security definer set search_path = public as $$
declare b text;
begin
  perform tp_auth(p_id, p_pin);
  select body into b from messages where id = p_message;
  if b is null or b not like '📊 %' then raise exception 'Esa encuesta ya no está'; end if;
  if p_opt is null then delete from poll_votes where message_id = p_message and player_id = p_id; return; end if;
  if p_opt < 0 or p_opt >= least(4, (length(b) - length(replace(b, E'\n▫️ ', ''))) / length(E'\n▫️ ')) then raise exception 'Esa respuesta no existe'; end if;
  insert into poll_votes(message_id, player_id, opt) values (p_message, p_id, p_opt)
    on conflict (message_id, player_id) do update set opt = excluded.opt, created_at = now();
end $$;

create or replace function get_poll_votes(p_id int, p_pin text) returns json
language plpgsql stable security definer set search_path = public as $$
begin
  perform tp_auth(p_id, p_pin);
  return (select coalesce(json_agg(json_build_object('m', v.message_id, 'o', v.opt, 'name', p.name, 'mine', v.player_id = p_id) order by v.created_at), '[]'::json)
    from poll_votes v join players p on p.id = v.player_id where v.message_id in (select id from messages order by id desc limit 150));
end $$;

revoke all on function vote_poll(int, text, bigint, int), get_poll_votes(int, text) from public;
grant execute on function vote_poll(int, text, bigint, int), get_poll_votes(int, text) to anon, authenticated;
