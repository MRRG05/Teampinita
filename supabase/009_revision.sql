-- Revisión general (21-dic)
-- 1) Admin solo desde la cuenta secreta "Modo pruebas" (código largo): la cuenta de juego de Miguel
--    tenía un PIN de 4 cifras sin bloqueo por fallos.
update players set is_admin = false where name = 'Miguel' and not hidden;

-- 2) Admin ve cada intento de hoy con su duración, y puede anular uno (se queda en 0).
create or replace function admin_overview(p_id int, p_pin text) returns json
language plpgsql stable security definer set search_path = public as $$
begin
  perform tp_admin(p_id, p_pin);
  return json_build_object(
    'players', (select json_agg(json_build_object('id',id,'name',name,'pin',pin,'emoji',emoji,'is_admin',is_admin) order by name) from players),
    'days', (select json_agg(to_json(d) order by d.day) from days d),
    'today_results', (select json_agg(json_build_object('name', p.name, 'best', r.best, 'best2', r.best2, 'rank', r.rnk, 'rank2', r.rnk2, 'answered', r.answered, 'correct', r.correct, 'total', r.total) order by r.total desc)
                      from tp_day_results(tp_today()) r join players p on p.id = r.player_id),
    'today_attempts', (select coalesce(json_agg(json_build_object('id', a.id, 'name', p.name, 'emoji', p.emoji, 'slot', a.slot, 'n', a.attempt_no,
                          'score', a.score, 'finished', a.finished_at is not null,
                          'secs', case when a.finished_at is not null then extract(epoch from a.finished_at - a.started_at)::int end)
                          order by a.slot, a.score desc nulls last), '[]'::json)
                       from attempts a join players p on p.id = a.player_id and not p.hidden
                       where a.day = tp_today() and a.kind = 'scored'));
end $$;

create or replace function admin_void_attempt(p_id int, p_pin text, p_attempt bigint) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform tp_admin(p_id, p_pin);
  update attempts set score = 0, finished_at = coalesce(finished_at, now()) where id = p_attempt and kind = 'scored';
  if not found then raise exception 'Intento no encontrado'; end if;
end $$;
revoke all on function admin_void_attempt from public, anon, authenticated;
grant execute on function admin_void_attempt to anon, authenticated;

-- 3) Icono propio para quien seguía con el 🎄 por defecto (cada uno lo puede cambiar en "Yo")
update players p set emoji = v.e from (values
  ('Alvarito','⚡'), ('Andrea Zapico','💉'), ('Antonio','🚒'), ('Camille','🥐'), ('Carmen','🏖️'),
  ('Claudia','📣'), ('Cristi','👶'), ('Esther','✈️'), ('Mabel','💊'), ('Mario','🪖'),
  ('Michel','📜'), ('Pablo','🧠'), ('Paula','🍎')
) as v(n, e) where p.name = v.n and p.emoji = '🎄';
