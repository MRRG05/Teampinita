-- PiñaNews, el telediario: los datos de una jornada ya cerrada. El guion lo escribe la app (src/noticias.js) a partir de esto y de get_board.
-- La edición de cada día sale 30 minutos después de su gala, con las apuestas ya pagadas, y dura hasta la siguiente.
-- Se enciende con la hora de la primera emisión: insert into app_config values ('noticias', '2026-12-30 22:00+01'). Antes solo la ve «Modo pruebas»; sin la clave, nadie.
-- Solo LEE partidas, apuestas y mesas, y nunca del día en curso. Lo único que guarda es su propia tabla: una fila por jornada, que hace quien llega primero.
set local lock_timeout = '3s';

create table if not exists noticias (dia date primary key, datos jsonb not null, at timestamptz not null default now());
alter table noticias enable row level security;
revoke all on noticias from public, anon, authenticated;

-- Lo del Gran Premio (140), si ya está puesto: las apuestas pagadas, las piñitas que se ponen para abrir la pista y el bote de quien acierta la final
create or replace function nt_gp(p_dia date) returns table(who int, juego text, puesto int, n int, suelta boolean) language plpgsql stable security definer set search_path = public set jit = off as $$
begin
  if to_regclass('public.gp_bets') is null then return; end if;
  return query execute $q$ with v as (select tp_abre($1) as a, tp_abre($1 + 1) as b)
    select x.player_id, 'carreras', x.stake, x.payout - x.stake, true from gp_bets x, v where not x.prueba and x.payout is not null and x.at >= v.a and x.at < v.b
    union all select h.player_id, 'carreras', h.n, -h.n, false from gp_hucha h, v where h.at >= v.a and h.at < v.b
    union all select q, 'carreras', 0, d.bote / cardinality(d.para), false from gp_dias d, unnest(d.para) q where d.dia = $1 and d.bote is not null $q$ using p_dia;
exception when undefined_table or undefined_column then return;
end $$;

-- El ajedrez con piñitas (115), si ya está puesto: cada partida entre dos, cuando acaba
create or replace function nt_ajedrez(p_dia date) returns table(who int, juego text, puesto int, n int, suelta boolean) language plpgsql stable security definer set search_path = public set jit = off as $$
begin
  if to_regclass('public.ajedrez') is null then return; end if;
  return query execute $q$ select q.id, 'ajedrez', g.stake, case when g.ganador is null then 0 when g.ganador = q.id then g.stake else -g.stake end, false
    from ajedrez g, lateral (values (g.player_a), (g.player_b)) q(id) where g.status = 'fin' and g.maquina is null and g.stake > 0 and g.motivo <> 'anulada' and g.fin_at >= tp_abre($1) and g.fin_at < tp_abre($1 + 1) $q$ using p_dia;
exception when undefined_table or undefined_column then return;
end $$;

-- Todo lo que se jugó en el casino durante una jornada: quién, a qué, cuánto puso y cuánto ganó o perdió (n, con signo).
-- No están los regalos, los rascas ni la frase: no son apuestas. Carreras y fútbol salen de sus tablas, una fila por apuesta ya pagada.
create or replace function nt_jugadas(p_dia date) returns table(who int, juego text, puesto int, n int, suelta boolean) language sql stable security definer set search_path = public set jit = off as $$
  with v as (select tp_abre(p_dia) as a, tp_abre(p_dia + 1) as b), g as (select id from players where not hidden),
  m as (select m.* from casino_mov m, v where m.created_at >= v.a and m.created_at < v.b and m.player_id in (select id from g))
  select player_id, case what when 'tragaperras' then 'traga' when 'doble' then 'traga' when 'bote' then 'ruleta' when 'elfos' then 'poker' else what end,
    case what when 'doble' then abs(amount) when 'ruleta' then (select sum(e.value::int) from jsonb_each_text(detail->'bets') e) when 'tragaperras' then (detail->>'stake')::int
      when 'blackjack' then (select sum((e->>'a')::int) from jsonb_array_elements(detail->'m') e) when 'bote' then 0 else greatest(0, -amount) end::int,
    amount, what in ('ruleta', 'tragaperras', 'doble', 'blackjack')
  from m where what in ('ruleta', 'tragaperras', 'doble', 'bote', 'poker', 'elfos', 'bingo') or (what = 'blackjack' and detail is not null)
  union all select x.player_id, 'carreras', x.stake, x.payout - x.stake, true from carrera_bets x, v where not x.prueba and x.payout is not null and x.at >= v.a and x.at < v.b and x.player_id in (select id from g)
  union all select * from nt_gp(p_dia) x where x.who in (select id from g)
  union all select * from nt_ajedrez(p_dia) x where x.who in (select id from g)
  union all select x.player_id, 'futbol', x.stake, x.payout - x.stake, true from futbol_bets x, v where not x.prueba and x.payout is not null and x.at >= v.a and x.at < v.b and x.player_id in (select id from g)
  union all select b.player_id, 'apuestas', b.stake, b.payout - b.stake, false from bets b where b.day = p_dia and b.settled_at is not null and b.player_id in (select id from g)
  union all select y.id, 'retos', r.stake, case when r.winner is null then 0 when r.winner = y.id then r.stake else -r.stake end, false
    from retos r, v, lateral (values (r.player_a), (r.player_b)) y(id) where r.status = 'done' and r.done_at >= v.a and r.done_at < v.b and y.id in (select id from g)
$$;

-- El Salón: el podio del sudoku del día (110), la mejor partida de 2048 (105) y las de ajedrez entre dos (115). Cada cosa, solo si existe
create or replace function nt_salon(p_dia date) returns jsonb language plpgsql stable security definer set search_path = public set jit = off as $$
declare r jsonb := '{}'; j jsonb;
begin
  begin
    execute $q$ select jsonb_agg(jsonb_build_object('who', player_id, 'secs', secs, 'puesto', puesto) order by puesto, player_id) from su_puestos($1) where puesto <= 3 $q$ into j using p_dia;
    if j is not null then r := r || jsonb_build_object('sudoku', j); end if;
  exception when others then null; end;
  begin -- récord: gana a todo lo que había antes de esa jornada
    execute $q$ with d as (select x.* from dosmil x join players p on p.id = x.player_id and not p.hidden)
      select jsonb_build_object('who', d.player_id, 'n', d.score, 'ficha', d.tile, 'record', coalesce(d.score > (select max(a.score) from d a where a.updated_at < tp_abre($1)), false))
      from d where d.updated_at >= tp_abre($1) and d.updated_at < tp_abre($1 + 1) order by d.score desc, d.updated_at limit 1 $q$ into j using p_dia;
    if j is not null then r := r || jsonb_build_object('dosmil', j); end if;
  exception when others then null; end;
  begin
    execute $q$ select jsonb_agg(jsonb_build_object('a', coalesce(g.ganador, g.player_a), 'b', case when g.ganador = g.player_b then g.player_a else g.player_b end, 'tablas', g.ganador is null) order by g.fin_at)
      from ajedrez g where g.status = 'fin' and g.maquina is null and g.motivo <> 'anulada' and g.fin_at >= tp_abre($1) and g.fin_at < tp_abre($1 + 1)
        and not exists (select 1 from players p where p.id in (g.player_a, g.player_b) and p.hidden) $q$ into j using p_dia;
    if j is not null then r := r || jsonb_build_object('ajedrez', j); end if;
  exception when others then null; end;
  return r;
end $$;

-- El Gran Premio y la Piñampions tienen sus propias tablas y puede que aún no estén: cada una se pregunta solo si existe, y si algo falla ahí, el telediario sale sin ello.
create or replace function nt_torneos(p_dia date) returns jsonb language plpgsql stable security definer set search_path = public set jit = off as $$
declare r jsonb := '{}'; j jsonb;
begin
  if to_regclass('public.gp_carreras') is not null then -- los tres primeros de la final
    begin
      execute $q$ select jsonb_build_object('podio', jsonb_agg((select (e->>'quien')::int from jsonb_array_elements(c.corren) e where (e->>'n')::int = o.n) order by o.i))
        from gp_carreras c, unnest(c.orden) with ordinality o(n, i) where c.dia = $1 and c.ronda = 4 and c.dia >= gp_desde() and o.i <= 3 having count(*) = 3 $q$ into j using p_dia;
      if j is not null then r := r || jsonb_build_object('gp', j); end if;
    exception when others then null; end;
    begin -- y el bote de quien acierta la final
      execute $q$ select jsonb_build_object('bote', bote, 'para', to_jsonb(para)) from gp_dias where dia = $1 and bote is not null $q$ into j using p_dia;
      if j is not null and r ? 'gp' then r := jsonb_set(r, '{gp}', (r->'gp') || j); end if;
    exception when others then null; end;
  end if;
  if to_regclass('public.futbol_dia') is not null then
    begin
      execute $q$ with c as (select e, quien from fb_clubes())
        select jsonb_build_object('liga', (select quien from c where e = d.liga), 'copa', (select quien from c where e = d.copa), 'final', (select jsonb_agg(c.quien order by i) from unnest(d.final) with ordinality u(e, i) join c on c.e = u.e),
          'marcador', (select jsonb_build_array(cardinality(f.a), cardinality(f.b)) from fb_resultado(d.h + 6) f),
          'pichichi', (select jsonb_build_object('who', y.q, 'n', count(*)) from jsonb_array_elements(d.res) p, lateral (select x::int as q from jsonb_array_elements_text(p->2) x) y group by y.q order by count(*) desc, y.q limit 1),
          'clubes', (select jsonb_agg(quien order by e) from c))
        from futbol_dia d where d.dia = $1 and d.copa is not null $q$ into j using p_dia;
      if j is not null then r := r || jsonb_build_object('furbo', j); end if;
    exception when others then null; end;
  end if;
  return r;
end $$;

create or replace function nt_datos(p_dia date) returns jsonb language sql stable security definer set search_path = public set jit = off as $$
  with j as materialized (select * from nt_jugadas(p_dia)),
  v as (select tp_abre(p_dia) as a, tp_abre(p_dia + 1) as b),
  mesas as (select juego, count(*) as veces, sum(puesto) as puesto, count(distinct who) as gente from j group by 1),
  gente as (select who, sum(n)::int as n, count(*) as veces from j group by 1),
  -- por persona y mesa, para saber en cuál ganó o perdió cada una
  donde as (select who, juego, sum(n)::int as n from j group by 1, 2),
  dep as (select who, sum(n)::int as n, count(*) filter (where suelta) as veces, count(*) filter (where suelta and n > 0) as aciertos from j where juego in ('carreras', 'futbol') group by 1),
  -- la carrera de coches con más apuestas: ahí corre la gente del grupo
  car as (select x.slot, count(*) as apuestas, count(distinct x.player_id) as gente, count(*) filter (where x.payout > 0) as aciertos from carrera_bets x, v where not x.prueba and x.payout is not null and x.slot % 2 = 1 and x.at >= v.a and x.at < v.b group by 1 order by 2 desc, 1 desc limit 1)
  select jsonb_build_object(
    'salon', nt_salon(p_dia),
    'casino', jsonb_build_object(
      'puesto', (select coalesce(sum(puesto), 0) from j), 'veces', (select count(*) from j), 'gente', (select count(*) from gente),
      'mesas', (select coalesce(jsonb_agg(jsonb_build_object('juego', juego, 'veces', veces, 'puesto', puesto, 'gente', gente) order by puesto desc, juego), '[]') from mesas),
      'neto', (select coalesce(jsonb_agg(jsonb_build_object('who', g.who, 'n', g.n, 'veces', g.veces,
          'en', (select d.juego from donde d where d.who = g.who and d.n <> 0 and (d.n > 0) = (g.n > 0) order by abs(d.n) desc, d.juego limit 1)) order by g.n desc, g.who), '[]') from gente g),
      'golpe', (select jsonb_build_object('who', who, 'juego', juego, 'n', n) from j where suelta and n >= 100 order by n desc, who limit 1),
      'bote', (select jsonb_agg(jsonb_build_object('who', m.player_id, 'n', m.amount) order by m.amount desc) from casino_mov m, v where m.what = 'bote' and m.created_at >= v.a and m.created_at < v.b and m.player_id in (select id from players where not hidden)),
      'olfato', (select jsonb_build_object('who', player_id, 'kind', kind, 'target', target, 'rival', rival, 'stake', stake, 'payout', payout) from bets where day = p_dia and payout > stake and player_id in (select id from players where not hidden) order by payout - stake desc, id limit 1)),
    'deportes', nt_torneos(p_dia) || jsonb_build_object(
      'apuestas', (select coalesce(sum(veces), 0) from dep), 'gente', (select count(*) from dep),
      'top', (select jsonb_build_object('who', who, 'n', n, 'aciertos', aciertos) from dep where n > 0 order by n desc, who limit 1),
      'carrera', (select jsonb_build_object('apuestas', car.apuestas, 'gente', car.gente, 'aciertos', car.aciertos, 'podio', (select jsonb_agg(p.quien order by o.i) from unnest(cr_orden(car.slot)) with ordinality o(n, i) join cr_parrilla(car.slot) p on p.n = o.n where o.i <= 3)) from car)))
$$;

create or replace function get_noticias(p_id int, p_pin text) returns json language plpgsql volatile security definer set search_path = public set jit = off as $$
declare me players; desde timestamptz; d days; j jsonb;
begin
  me := tp_auth(p_id, p_pin);
  select value::timestamptz into desde from app_config where key = 'noticias';
  if desde is null then return json_build_object('on', false); end if;
  select * into d from days where counts and now() >= reveal_at + interval '30 minutes' order by day desc limit 1;
  if d.day is null or (d.reveal_at + interval '30 minutes' < desde and not me.hidden) then return json_build_object('on', false); end if;
  select datos into j from noticias where dia = d.day;
  if j is null then
    perform pg_advisory_xact_lock(724035); -- de uno en uno; quien espera se la encuentra hecha
    select datos into j from noticias where dia = d.day;
    if j is null then
      -- por si nadie ha abierto el casino desde la gala: se paga lo que quede y se cierra la liga de fútbol, si la hay
      perform tp_pagar_apuestas(), cr_pagar(), fb_pagar();
      if to_regprocedure('public.fb_al_dia()') is not null then begin execute 'select fb_al_dia()'; exception when others then null; end; end if;
      if to_regprocedure('public.gp_pagar()') is not null then begin execute 'select gp_pagar()'; exception when others then null; end; end if;
      j := nt_datos(d.day); insert into noticias(dia, datos) values (d.day, j);
    end if;
  end if;
  return json_build_object('on', true, 'dia', d.day, 'sale', d.reveal_at + interval '30 minutes', 'gente', (select json_agg(json_build_object('id', id, 'name', name, 'emoji', emoji) order by id) from players where not hidden), 'datos', j);
end $$;

-- get_varios, sobre lo que haya puesto: solo se añade a la lista. La 098 la escribe entera: si va después, hay que volver a aplicar este archivo (se puede)
do $$
declare f text := pg_get_functiondef('get_varios(int, text, text[])'::regprocedure);
begin
  if position('get_noticias' in f) > 0 then return; end if;
  if position('''get_casino''' in f) = 0 then raise exception 'get_varios no es como se esperaba'; end if;
  execute replace(f, '''get_casino''', '''get_casino'', ''get_noticias''');
end $$;

revoke all on function nt_gp(date), nt_ajedrez(date), nt_salon(date), nt_jugadas(date), nt_torneos(date), nt_datos(date) from public, anon, authenticated;
revoke all on function get_noticias(int, text) from public;
grant execute on function get_noticias(int, text) to anon, authenticated;
