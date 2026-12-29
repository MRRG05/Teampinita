-- EL ROBO DE PIÑITAS (Miguel, 29-dic): 200 a cada uno el día 1 y 100 más los días 2, 3 y 4, para «lo de la lona».
-- A nadie se le deja con menos de 50 libres: quien tenga menos, pierde menos (o nada). Lo que esté apostado o en una mesa no se toca.
-- Cada robo es una fila 'regalo' NEGATIVA de casino_mov con detail.robo, que tp_pinitas y tp_saldo ya suman. No toca partidas, puntos ni mensajes.
--
-- Aplicar este archivo no quita nada. Se arma con la clave (se pueden cambiar horas y cifras hasta que llegue cada una) y el reloj:
--   insert into app_config values ('robo', '[{"at":"2027-01-01T13:00:00+01:00","n":200},{"at":"2027-01-02T13:00:00+01:00","n":100},{"at":"2027-01-03T13:00:00+01:00","n":100},{"at":"2027-01-04T13:00:00+01:00","n":100}]');
--   select cron.schedule('tp-robo', '*/5 * 1-4 1 *', 'select tp_robo()');
-- Pararlo: select cron.unschedule('tp-robo');  Esconderlo en la app: borrar la clave robo.
-- Devolverlo todo: insert into casino_mov(player_id, what, amount, detail) select player_id, 'regalo', -sum(amount), '{"robo_vuelta":1}' from casino_mov where what = 'regalo' and detail ? 'robo' group by 1 having sum(amount) < 0;
set local lock_timeout = '3s';
create unique index if not exists casino_mov_robo on casino_mov(player_id, (detail->>'robo')) where what = 'regalo' and detail ? 'robo';

create or replace function tp_robo() returns int language plpgsql security definer set search_path = public set jit = off as $$
declare g record; p record; s int; quita int; hechos int := 0; vuelta int; faltan boolean;
begin
  for g in select x.i::int as i, (x.j->>'at')::timestamptz as at, (x.j->>'n')::int as n
    from app_config c, jsonb_array_elements(c.value::jsonb) with ordinality x(j, i) where c.key = 'robo' and (x.j->>'at')::timestamptz <= now() order by 2
  loop
    for vuelta in 1..3 loop
      faltan := false;
      for p in select id from players where not exists (select 1 from casino_mov m where m.player_id = players.id and m.what = 'regalo' and m.detail ? 'robo' and m.detail->>'robo' = g.i::text) order by id loop
        -- el mismo cerrojo que el resto del casino. Sin esperar: si esa persona está jugando justo ahora, se prueba otra vez enseguida, o a los 5 minutos
        if not pg_try_advisory_xact_lock(724018, p.id) then faltan := true; continue; end if;
        s := tp_saldo(p.id);
        quita := greatest(0, least(g.n, s - 50));
        insert into casino_mov(player_id, what, amount, detail) values (p.id, 'regalo', -quita, jsonb_build_object('robo', g.i, 'antes', s)) on conflict do nothing;
        hechos := hechos + 1;
      end loop;
      exit when not faltan;
      perform pg_sleep(0.1);
    end loop;
  end loop;
  return hechos;
end $$;
revoke all on function tp_robo() from public, anon, authenticated;

-- Lo que ve la app: los robos que ya me han hecho y lo que lleva tragado entre todos. Nunca dice si habrá más
create or replace function get_robo(p_id int, p_pin text) returns json language plpgsql stable security definer set search_path = public set jit = off as $$
begin
  perform tp_auth(p_id, p_pin);
  if not exists (select 1 from app_config where key = 'robo') then return json_build_object('on', false); end if;
  return (with r as (select m.player_id, (m.detail->>'robo')::int as g, -m.amount as n, (m.detail->>'antes')::int as antes, m.created_at, pl.hidden
      from casino_mov m join players pl on pl.id = m.player_id where m.what = 'regalo' and m.detail ? 'robo')
    select json_build_object('on', exists (select 1 from r where player_id = p_id),
      'total', (select coalesce(sum(n), 0) from r where not hidden),
      'golpes', (select coalesce(json_agg(json_build_object('g', g, 'n', n, 'antes', antes, 'at', created_at) order by g), '[]'::json) from r where player_id = p_id)));
end $$;
revoke all on function get_robo(int, text) from public;
grant execute on function get_robo(int, text) to anon, authenticated;

-- get_varios aprende a traer get_robo. Se parchea sobre lo que haya, para no pisar otros cambios
do $$
declare def text := pg_get_functiondef('public.get_varios(int, text, text[])'::regprocedure);
begin
  if position('''get_robo''' in def) > 0 then return; end if;
  if position('''get_casino'',' in def) = 0 then raise exception '160: no encuentro get_casino en get_varios'; end if;
  execute replace(def, '''get_casino'',', '''get_casino'', ''get_robo'',');
end $$;
