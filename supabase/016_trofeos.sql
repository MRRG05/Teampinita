-- Trofeos: solo LEE partidas, respuestas y muro (los calcula la app en src/trofeos.js). No dan puntos de la liga.
-- Lo único que se guarda es qué trofeo quiere lucir cada uno junto a su nombre. Necesita la 014 (reactions).
create table if not exists trophy_worn (
  player_id int primary key references players on delete cascade,
  trophy text not null check (trophy ~ '^[a-z0-9]{2,20}$'),
  updated_at timestamptz not null default now()
);
alter table trophy_worn enable row level security;
revoke all on trophy_worn from anon, authenticated;

-- p_trophy null = no lucir ninguno
create or replace function wear_trophy(p_id int, p_pin text, p_trophy text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform tp_auth(p_id, p_pin);
  if p_trophy is null then delete from trophy_worn where player_id = p_id; return; end if;
  insert into trophy_worn(player_id, trophy) values (p_id, p_trophy)
    on conflict (player_id) do update set trophy = excluded.trophy, updated_at = now();
end $$;

-- days: jornadas que puntúan, hasta hoy. "ok" = ya cerrada del todo (20 min después de revelarse, por si alguien acababa una partida).
-- De una jornada sin cerrar solo sale quién ha jugado y a qué hora, y cuántas preguntas ha contestado: nada de puntos ni aciertos.
-- La apuesta "de quién es mañana" se comprueba cuando ese día ya se ha abierto; cuenta la primera de cada día.
create or replace function get_trophy_stats(p_id int, p_pin text) returns json
language plpgsql stable security definer set search_path = public as $$
begin
  perform tp_auth(p_id, p_pin);
  return (with ds as (
      select day, honoree, game2_key is not null as two, jsonb_array_length(tp_trivia(trivia, question, options, correct_index, question_honoree)) as nq,
             now() >= reveal_at + interval '20 minutes' as ok
      from days where counts and day <= tp_today()),
    a as (select x.player_id, x.day, x.slot, x.attempt_no, x.score, ds.ok, extract(epoch from (x.started_at at time zone 'Europe/Madrid') - x.day::timestamp)::int as t
          from attempts x join ds on ds.day = x.day where x.kind = 'scored'),
    pl as (select player_id, day, bool_or(slot = 1) as g1, bool_or(slot = 2) as g2, json_agg(t order by t) as t from a group by player_id, day),
    up as (select f.player_id, f.day, count(*) as n from a f join a s on s.player_id = f.player_id and s.day = f.day and s.slot = f.slot and s.attempt_no = 2
           where f.ok and f.attempt_no = 1 and f.score > 0 and s.score > f.score group by f.player_id, f.day),
    an as (select player_id, day, count(*) as n from answers join ds using (day) group by player_id, day),
    pd as (select p.id, ds.day, coalesce(pl.g1, false) as g1, coalesce(pl.g2, false) as g2, coalesce(an.n, 0) as n, coalesce(pl.t, '[]'::json) as t, coalesce(up.n, 0) as up
           from players p cross join ds
           left join pl on pl.player_id = p.id and pl.day = ds.day
           left join an on an.player_id = p.id and an.day = ds.day
           left join up on up.player_id = p.id and up.day = ds.day
           where not p.hidden and (pl.day is not null or an.day is not null)),
    ms as (select m.id, m.player_id, m.body, (m.created_at at time zone 'Europe/Madrid')::date as d, m.body like '🔮 Mi apuesta:%' as bet from messages m),
    bets as (select distinct on (player_id, d) player_id, d, lower(split_part(regexp_replace(body, '^.* es de ', ''), ' ', 1)) as who from ms where bet order by player_id, d, id)
    select json_build_object(
      'days', (select coalesce(json_agg(json_build_object('d', day, 'ok', ok, 'two', two, 'nq', nq) order by day), '[]'::json) from ds),
      'over', not exists (select 1 from days where counts and now() < reveal_at + interval '20 minutes'),
      'players', (select coalesce(json_agg(json_build_object('name', p.name,
        'days', (select coalesce(json_agg(json_build_object('d', pd.day, 'g1', pd.g1, 'g2', pd.g2, 'n', pd.n, 't', pd.t, 'up', pd.up) order by pd.day), '[]'::json) from pd where pd.id = p.id),
        'wrote', (select count(distinct ms.d) from ms where ms.player_id = p.id and not ms.bet),
        'likes', (select count(*) from reactions r join ms on ms.id = r.message_id where ms.player_id = p.id and r.player_id <> p.id),
        'bets', (select count(*) from bets b join ds on ds.day = b.d + 1 where b.player_id = p.id and length(b.who) > 2 and position(b.who in lower(ds.honoree)) > 0),
        'wear', (select trophy from trophy_worn w where w.player_id = p.id)) order by p.name), '[]'::json)
        from players p where not p.hidden)));
end $$;
revoke all on function wear_trophy(int, text, text), get_trophy_stats(int, text) from public;
grant execute on function wear_trophy(int, text, text), get_trophy_stats(int, text) to anon, authenticated;
