-- Premios por méritos (Miguel, 31-dic: «deberíamos hacer quizás premios exclusivos para algunos jugadores», por méritos que cualquiera podía haber ganado).
-- No se venden: se entregan solos en la gala final. No toca partidas, puntos, ranking, muro ni piñitas: solo lee, y al entregar apunta compras a 0.
-- Empieza a verse en la tienda («Se ganan») en cuanto existen los artículos. Los nombres y los dibujos están en src/casino.js (MERITOS), src/meritosArt.js y src/muneco.js.
--   meritos_fin en app_config: hasta cuándo cuentan las mesas del casino. Las apuestas de la liga cuentan todas las de sus días, que se pagan 20 minutos después de la gala.
-- Quitarlo: select cron.unschedule('meritos'); delete from purchases / shop_items de estos artículos. Mientras no se entregue, no hay nada que deshacer.
set local lock_timeout = '3s';

-- Precio imposible: así no se pueden comprar sin tocar buy_item
insert into shop_items(id, kind, price) values
  ('trono-campeon','trono',1000000), ('gorro-campeon','gorro',1000000), ('t-campeon','titulo',1000000),
  ('marco-plata','marco',1000000), ('t-plata','titulo',1000000), ('marco-bronce','marco',1000000), ('t-bronce','titulo',1000000), ('marco-pleno','marco',1000000), ('t-pleno','titulo',1000000),
  ('marco-poker','marco',1000000), ('t-poker','titulo',1000000), ('marco-bj','marco',1000000), ('t-bj','titulo',1000000), ('marco-ruleta','marco',1000000), ('t-ruleta','titulo',1000000),
  ('marco-oraculo','marco',1000000), ('t-oraculo','titulo',1000000), ('marco-salon','marco',1000000), ('t-salon','titulo',1000000), ('ropa-barril','ropa',1000000), ('t-ruina','titulo',1000000)
on conflict (id) do nothing;
insert into app_config(key, value) values ('meritos_fin', '2027-01-06 22:00+01') on conflict (key) do nothing;

-- Quién se llevó cada cosa y con qué marca. Se escribe una sola vez, en la entrega
create table if not exists meritos (
  k text not null,
  player_id int not null references players on delete cascade,
  n int not null,
  at timestamptz not null default now(),
  primary key (k, player_id)
);
alter table meritos enable row level security;
revoke all on meritos from anon, authenticated;

-- La marca de cada persona en cada mérito que se puede ir contando sin destripar la liga. vale: si llega al mínimo para llevárselo
create or replace function tp_meritos_marcas() returns table(k text, player_id int, n int, vale boolean) language plpgsql stable security definer set search_path = public set jit to off as $$
#variable_conflict use_column
declare fin timestamptz := coalesce((select value::timestamptz from app_config where key = 'meritos_fin'), 'infinity');
begin
  return query
  with mov as materialized (select m.player_id as id, m.what, sum(m.amount)::int as n, count(*)::int as c from casino_mov m
      where m.created_at < fin and m.what in ('blackjack','poker','elfos','ruleta','bote','tragaperras','doble','carrera','futbol','bingo','ajedrez') group by 1, 2),
  ap as (select b.player_id as id, sum(b.payout - b.stake)::int as n, count(*)::int as c from bets b where b.settled_at is not null group by 1),
  re as (select u.id, sum(case when r.winner = u.id then r.stake else -r.stake end)::int as n from retos r cross join lateral (values (r.player_a), (r.player_b)) u(id)
      where r.status = 'done' and r.winner is not null and r.done_at < fin group by 1),
  todo as (
    select 'poker', id, n, c >= 5 from mov where what = 'poker'
    union all select 'bj', id, n, c >= 30 from mov where what = 'blackjack'
    union all select 'ruleta', id, sum(n)::int, sum(c) filter (where what = 'ruleta') >= 30 from mov where what in ('ruleta', 'bote') group by id
    union all select 'oraculo', id, n, c >= 5 from ap
    union all select 'salon', s.player_id, count(*)::int, true from salon_plays s where s.finished_at < fin and s.score > 0 group by 2
    union all select 'ruina', x.id, sum(x.n)::int, sum(x.n) < 0 from (select id, n from mov union all select id, n from ap union all select id, n from re) x group by 2)
  select t.k, t.id, t.n, coalesce(t.vale, false) from todo t(k, id, n, vale) join players p on p.id = t.id and not p.hidden
    where t.k in ('salon', 'ruina') or t.n <> 0;
end $$;

-- Quién va delante: el más alto (en la ruina, el más bajo) y ganando algo. Si hay empate, todos
create or replace function tp_meritos_top() returns table(k text, player_id int, n int) language sql stable security definer set search_path = public as $$
  select k, player_id, n from (select m.*, rank() over (partition by m.k order by case when m.k = 'ruina' then -m.n else m.n end desc) as r from tp_meritos_marcas() m where m.vale and (m.k = 'ruina' or m.n > 0)) x where r = 1
$$;

-- Juegos de la liga hechos por cada persona, sobre los que ya se han cerrado. Uno recuperado con el comodín cuenta como hecho
create or replace function tp_meritos_pleno() returns table(player_id int, hechos int, de int) language sql stable security definer set search_path = public as $$
  with js as (select day, 1 as slot from days where counts and now() >= reveal_at union all select day, 2 from days where counts and now() >= reveal_at and game2_key is not null)
  select p.id, (select count(*)::int from js where exists (select 1 from attempts a where a.player_id = p.id and a.day = js.day and a.slot = js.slot and a.kind = 'scored')
      or exists (select 1 from comodines c join comodin_plays cp on cp.comodin_id = c.id where c.player_id = p.id and c.day = js.day and c.slot = js.slot and cp.finished_at is not null)), (select count(*)::int from js)
  from players p where not p.hidden
$$;

-- La vitrina. De la liga no dice nada hasta la entrega: el ranking de verdad se descubre en la gala
create or replace function get_meritos(p_id int, p_pin text) returns json language plpgsql stable security definer set search_path = public as $$
declare me players; v json;
begin
  me := tp_auth(p_id, p_pin);
  if exists (select 1 from meritos) then
    return json_build_object('cerrado', true, 'm', (select json_object_agg(k, json_build_object('top', top)) from (select k, json_agg(json_build_object('id', player_id, 'n', n) order by player_id) as top from meritos group by k) x));
  end if;
  select json_object_agg(k, json_build_object('top', (select json_agg(json_build_object('id', t.player_id, 'n', t.n) order by t.player_id) from tp_meritos_top() t where t.k = x.k), 'yo', x.yo)) into v
    from (select k, max(n) filter (where player_id = p_id) as yo from tp_meritos_marcas() group by k) x;
  return json_build_object('cerrado', false, 'm', (coalesce(v, '{}')::jsonb || coalesce((select jsonb_build_object('pleno', jsonb_build_object('yo', hechos, 'de', de,
    'puede', de - hechos <= 2 - (select count(*) from comodines c where c.player_id = p_id))) from tp_meritos_pleno() where player_id = p_id), '{}'))::json);
end $$;

-- La entrega. Solo con la liga acabada y todas las apuestas pagadas, y una sola vez. No quita ni pone nada más
create or replace function tp_meritos_entrega() returns int language plpgsql security definer set search_path = public as $$
declare hay int;
begin
  perform pg_advisory_xact_lock(724210);
  perform tp_casino_al_dia(); -- paga las apuestas que falten, por si aún no ha entrado nadie
  if exists (select 1 from meritos) or exists (select 1 from days where counts and now() < reveal_at + interval '20 minutes') or not exists (select 1 from days where counts) or exists (select 1 from bets b join days d on d.day = b.day where b.settled_at is null and d.counts)
    or now() < coalesce((select value::timestamptz from app_config where key = 'meritos_fin'), 'infinity') then return 0; end if;
  insert into meritos(k, player_id, n) select k, player_id, n from tp_meritos_top();
  -- el podio, con el mismo orden que el ranking: puntos y, si empatan, días ganados
  insert into meritos(k, player_id, n)
    select (array['campeon', 'plata', 'bronce'])[r], id, total from (select x.id, x.total, rank() over (order by x.total desc, x.wins desc) as r
      from json_to_recordset(get_board_calc((select id from players where is_admin order by id limit 1), (select pin from players where is_admin order by id limit 1))->'ranking') as x(id int, total int, wins int)) y where r <= 3;
  insert into meritos(k, player_id, n) select 'pleno', player_id, hechos from tp_meritos_pleno() where hechos = de and de > 0;
  insert into purchases(player_id, item, price) select m.player_id, i.item, 0 from meritos m join (values
      ('campeon', 'trono-campeon'), ('campeon', 'gorro-campeon'), ('campeon', 't-campeon'), ('plata', 'marco-plata'), ('plata', 't-plata'), ('bronce', 'marco-bronce'), ('bronce', 't-bronce'), ('pleno', 'marco-pleno'), ('pleno', 't-pleno'),
      ('poker', 'marco-poker'), ('poker', 't-poker'), ('bj', 'marco-bj'), ('bj', 't-bj'), ('ruleta', 'marco-ruleta'), ('ruleta', 't-ruleta'), ('oraculo', 'marco-oraculo'), ('oraculo', 't-oraculo'),
      ('salon', 'marco-salon'), ('salon', 't-salon'), ('ruina', 'ropa-barril'), ('ruina', 't-ruina')) i(k, item) on i.k = m.k
    where not exists (select 1 from purchases c where c.player_id = m.player_id and c.item = i.item);
  select count(*) into hay from meritos;
  return hay;
end $$;

revoke all on function tp_meritos_marcas(), tp_meritos_top(), tp_meritos_pleno(), tp_meritos_entrega() from public, anon, authenticated;
revoke all on function get_meritos(int, text) from public;
grant execute on function get_meritos(int, text) to anon, authenticated;

-- El 6 de enero desde las 22:25, cada cinco minutos hasta las 23:00; la que entrega es la primera y las demás no hacen nada
select cron.schedule('meritos', '25-59/5 21 6 1 *', 'select public.tp_meritos_entrega()');
