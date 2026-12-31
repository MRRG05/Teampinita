-- Sudokupiña (Miguel, 27-dic): un sudoku al día, de dificultad normal, y gana quien antes lo resuelva. No da puntos de la liga:
-- tiene su propio ranking y reparte unas pocas piñitas. Solo añade: no toca partidas, puntos ni mensajes, ni redefine nada.
-- Cada sudoku dura un día de juego, de 22:00 a 22:00. El reloj es del servidor: corre desde que se abre y no se para, porque con el
-- sudoku ya visto se podría seguir en un papel. Es el mismo para todos, pero a cada uno le salen los números cambiados
-- (donde uno tiene los 3, otro tiene los 8), así que una foto del de otra persona no sirve.
-- Se enciende con la clave 'sudoku' de app_config (desde cuándo); antes de esa hora solo lo ve «Modo pruebas». Borrarla lo esconde.
-- El repositorio es público: los sudokus NO van aquí. Se fabrican con scripts/sudokus.mjs y se cargan a mano.
set local lock_timeout = '3s';

create table if not exists sudokus (
  day date primary key,
  pistas text not null check (pistas ~ '^[0-9]{81}$'), -- 0 = casilla vacía
  sol text not null check (sol ~ '^[1-9]{81}$'),
  paid_at timestamptz -- cuándo se repartieron los premios del podio
);
create table if not exists sudoku_plays (
  day date not null references sudokus,
  player_id int not null references players on delete cascade,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  secs int check (secs >= 0),
  primary key (day, player_id)
);
alter table sudokus enable row level security;
alter table sudoku_plays enable row level security;
revoke all on sudokus, sudoku_plays from anon, authenticated;

create or replace function su_abierto(p players) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from app_config where key = 'sudoku' and (p.hidden or now() >= value::timestamptz))
$$;
create or replace function su_cierre(p_day date) returns timestamptz
language sql stable security definer set search_path = public as $$ select tp_abre(p_day + 1) $$;

-- Los números de cada persona: en qué se convierte el 1, el 2… El 0 se queda igual
create or replace function su_clave(p_day date, p_player int) returns text language sql immutable as $$
  select string_agg(n::text, '' order by md5(p_day::text || '/' || p_player || '/' || n)) from generate_series(1, 9) n
$$;

-- Puestos de un día. Quien tarda lo mismo comparte puesto (y premio)
create or replace function su_puestos(p_day date) returns table(player_id int, secs int, puesto int)
language sql stable security definer set search_path = public as $$
  select s.player_id, s.secs, (rank() over (order by s.secs))::int from sudoku_plays s join players p on p.id = s.player_id and not p.hidden
  where s.day = p_day and s.secs is not null
$$;

-- Premios del podio: 50, 30 y 20. Se reparten solos, una vez, cuando alguien entra media hora después del cierre
-- (hasta entonces puede acabar quien lo tuviera a medias). Son filas 'regalo' de casino_mov, que tp_pinitas y tp_saldo ya suman.
create or replace function su_pagar() returns void
language plpgsql volatile security definer set search_path = public as $$
declare d date;
begin
  for d in select s.day from sudokus s where s.paid_at is null and s.day < tp_today() and now() >= su_cierre(s.day) + interval '30 minutes' order by s.day loop
    update sudokus set paid_at = now() where day = d and paid_at is null;
    if not found then continue; end if; -- lo acaba de pagar otra persona que ha entrado a la vez
    insert into casino_mov(player_id, what, amount, detail)
      select r.player_id, 'regalo', (array[50, 30, 20])[r.puesto], jsonb_build_object('sudoku', d, 'puesto', r.puesto) from su_puestos(d) r where r.puesto <= 3;
  end loop;
end $$;

create or replace function get_sudoku(p_id int, p_pin text) returns json
language plpgsql volatile security definer set search_path = public as $$
declare me players; hoy date := tp_today(); s sudokus; y sudoku_plays; k text;
begin
  me := tp_auth(p_id, p_pin);
  if not su_abierto(me) then return json_build_object('on', false); end if;
  perform su_pagar();
  select * into s from sudokus where day = hoy;
  select * into y from sudoku_plays where day = hoy and player_id = p_id;
  k := su_clave(hoy, p_id);
  return json_build_object('on', true, 'now', clock_timestamp(), 'day', hoy, 'hay', s.day is not null, 'cierra', su_cierre(hoy),
    'premios', json_build_object('hecho', 30, 'podio', array[50, 30, 20]),
    -- sin empezar no se manda el sudoku, solo que lo hay
    'yo', case when y.day is not null then json_build_object('desde', y.started_at, 'secs', y.secs, 'pistas', translate(s.pistas, '123456789', k),
      'sol', case when y.secs is not null then translate(s.sol, '123456789', k) end) end,
    'hoy', (select coalesce(json_agg(json_build_object('id', p.id, 'name', p.name, 'emoji', p.emoji, 'secs', x.secs, 'puesto', r.puesto) order by r.puesto nulls last, p.name), '[]'::json)
      from sudoku_plays x join players p on p.id = x.player_id and not p.hidden left join su_puestos(hoy) r on r.player_id = x.player_id where x.day = hoy),
    'ayer', (select json_agg(json_build_object('id', p.id, 'name', p.name, 'emoji', p.emoji, 'secs', r.secs, 'puesto', r.puesto) order by r.puesto, p.name)
      from su_puestos(hoy - 1) r join players p on p.id = r.player_id where r.puesto <= 3),
    -- general: como un medallero. Las medallas cuentan cuando el día ya está cerrado; los hechos y la mejor marca, al momento
    'general', (select coalesce(json_agg(json_build_object('id', p.id, 'name', p.name, 'emoji', p.emoji, 'oro', g.oro, 'plata', g.plata, 'bronce', g.bronce, 'hechos', g.hechos, 'mejor', g.mejor)
        order by g.oro desc, g.plata desc, g.bronce desc, g.hechos desc, g.mejor, p.name), '[]'::json)
      from (select r.player_id, count(*)::int as hechos, min(r.secs) as mejor, (count(*) filter (where r.puesto = 1 and d.paid_at is not null))::int as oro,
          (count(*) filter (where r.puesto = 2 and d.paid_at is not null))::int as plata, (count(*) filter (where r.puesto = 3 and d.paid_at is not null))::int as bronce
        from sudokus d cross join lateral su_puestos(d.day) r where d.day <= hoy group by r.player_id) g join players p on p.id = g.player_id));
end $$;

-- Abrir el de hoy: a partir de aquí corre el reloj. Repetir la llamada no lo reinicia
create or replace function sudoku_empezar(p_id int, p_pin text, p_day date) returns json
language plpgsql security definer set search_path = public as $$
declare me players;
begin
  me := tp_auth(p_id, p_pin);
  if not su_abierto(me) then raise exception 'El sudoku no está abierto'; end if;
  if p_day is distinct from tp_today() then raise exception 'Ya hay un sudoku nuevo. Vuelve a entrar.'; end if;
  if not exists (select 1 from sudokus where day = p_day) then raise exception 'Hoy no hay sudoku'; end if;
  insert into sudoku_plays(day, player_id) values (p_day, p_id) on conflict do nothing;
  return get_sudoku(p_id, p_pin);
end $$;

-- Entregarlo. Si se corta la conexión y se manda dos veces, vale el primero y no se cobra otra vez
create or replace function sudoku_acabar(p_id int, p_pin text, p_day date, p_grid text) returns json
language plpgsql security definer set search_path = public as $$
declare me players; y sudoku_plays; t int; premio int := 0;
begin
  me := tp_auth(p_id, p_pin);
  select * into y from sudoku_plays where day = p_day and player_id = p_id for update;
  if not found then raise exception 'No has empezado ese sudoku'; end if;
  if y.secs is null then
    if now() >= su_cierre(p_day) + interval '30 minutes' then raise exception 'Ese sudoku ya se ha cerrado'; end if;
    if translate(p_grid, su_clave(p_day, p_id), '123456789') is distinct from (select sol from sudokus where day = p_day) then raise exception 'Hay algún número mal'; end if;
    t := floor(extract(epoch from now() - y.started_at))::int;
    update sudoku_plays set finished_at = now(), secs = t where day = p_day and player_id = p_id;
    if not me.hidden then
      premio := 30;
      insert into casino_mov(player_id, what, amount, detail) values (p_id, 'regalo', premio, jsonb_build_object('sudoku', p_day));
    end if;
  end if;
  return json_build_object('secs', coalesce(y.secs, t), 'gana', premio, 'puesto', (select r.puesto from su_puestos(p_day) r where r.player_id = p_id));
end $$;

revoke all on function su_abierto(players), su_cierre(date), su_clave(date, int), su_puestos(date), su_pagar(),
  get_sudoku(int, text), sudoku_empezar(int, text, date), sudoku_acabar(int, text, date, text) from public, anon, authenticated;
grant execute on function get_sudoku(int, text), sudoku_empezar(int, text, date), sudoku_acabar(int, text, date, text) to anon, authenticated;
