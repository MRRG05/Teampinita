-- «Ruleta calentita» (Miguel, 24-dic): una parte de lo que se pierde en la ruleta y la tragaperras va a un bote común que salta al girar la ruleta.
-- Lo que paga la ruleta no cambia: el bote es un sorteo aparte en cada tirada.
--  - Va al bote 1 de cada 5 piñitas perdidas, hasta 100 por persona y día.
--  - Se puede ganar cuando llega a 500 y apostando 20 o más en la tirada (Miguel: «hasta que no haya cierta cantidad no se puede ganar y si se apuesta poco tampoco»).
--  - A más apuesta, más opciones: 100 piñitas tienen cinco veces las de 20. Y cuanto más lleno, más fácil que salte.
--  - Cada uno opta con sus 20 primeras tiradas de 20 o más de cada día: sin tope, compensaría girar sin parar para inflar el bote y quedárselo.
-- Cuándo se abre (Miguel, 24-dic: «lo metemos a las 18:00»); antes solo lo ve «Modo pruebas». Borrar la clave lo esconde y deja de sortearse
insert into app_config(key, value) values ('bote', '2026-12-24 18:00 Europe/Madrid') on conflict (key) do nothing;
create or replace function tp_bote_abierto() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from app_config where key = 'bote' and now() >= value::timestamptz)
$$;

create or replace function tp_bote() returns int language sql stable security definer set search_path = public as $$
  select coalesce(floor(sum(least(100, x.perdido * 0.2))), 0)::int from (
    select -sum(m.amount) as perdido from casino_mov m join players p on p.id = m.player_id and not p.hidden
    where m.what in ('ruleta', 'tragaperras') and m.amount < 0 and m.id > coalesce((select max(id) from casino_mov where what = 'bote'), 0)
    group by m.player_id, tp_dia(m.created_at)) x
$$;
-- Apostando 20, salta una de cada tantas tiradas; null, aún no puede saltar
create or replace function tp_bote_uno(b int) returns int language sql immutable as $$
  select case when b < 500 then null when b < 750 then 150 when b < 1000 then 80 when b < 1500 then 40 else 20 end
$$;
create or replace function tp_bote_tiradas(p_player int) returns int language sql stable security definer set search_path = public as $$
  select greatest(0, 20 - count(*))::int from casino_mov m where player_id = p_player and what = 'ruleta' and tp_dia(created_at) = tp_today()
    and created_at >= (select value::timestamptz from app_config where key = 'bote') -- lo girado antes de abrirse no gasta opciones
    and (select sum(value::int) from jsonb_each_text(m.detail->'bets')) >= 20
$$;
create or replace function tp_bote_json(p_player int) returns json language sql stable security definer set search_path = public as $$
  select case when tp_bote_abierto() or exists (select 1 from app_config c, players p where c.key = 'bote' and p.id = p_player and p.hidden) then (select json_build_object('hay', b, 'minimo', 500, 'apuesta', 20, 'uno', tp_bote_uno(b), 'quedan', tp_bote_tiradas(p_player),
    'ult', (select json_agg(x order by x.id desc) from (select id, player_id as who, amount as n, created_at as at from casino_mov where what = 'bote' order by id desc limit 5) x)) from (select tp_bote() as b) y) end
$$;

do $$
declare f text;
begin
  f := pg_get_functiondef('spin_ruleta(int,text,jsonb)'::regprocedure);
  if position('tp_bote' in f) = 0 then
    if position('18,19,21,23,25,27,30,32,34,36}'';' in f) = 0 or position('  insert into casino_mov(player_id, what, amount, detail) values (p_id, ''ruleta''' in f) = 0 or position('return json_build_object(''n'', n, ''stake'', tot, ''pays'', pays);' in f) = 0 then
      raise exception 'La función spin_ruleta no es como se esperaba';
    end if;
    f := replace(f, '18,19,21,23,25,27,30,32,34,36}'';', '18,19,21,23,25,27,30,32,34,36}''; salta boolean := false; bote int := 0;');
    f := replace(f, '  insert into casino_mov(player_id, what, amount, detail) values (p_id, ''ruleta''', '  -- el bote se sortea aparte: no cambia ni el número ni lo que paga
  if tot >= 20 and tp_bote_abierto() and tp_bote_tiradas(p_id) > 0 and not (select hidden from players where id = p_id) then
    salta := coalesce(random() < tot / 20.0 / tp_bote_uno(tp_bote()), false);
  end if;
  insert into casino_mov(player_id, what, amount, detail) values (p_id, ''ruleta''');
    f := replace(f, 'return json_build_object(''n'', n, ''stake'', tot, ''pays'', pays);', 'if salta then
    perform pg_advisory_xact_lock(724037); -- si dos lo sacan a la vez, se lo lleva el primero
    bote := tp_bote();
    if tp_bote_uno(bote) is not null then insert into casino_mov(player_id, what, amount, detail) values (p_id, ''bote'', bote, jsonb_build_object(''n'', n)); else bote := 0; end if;
  end if;
  return json_build_object(''n'', n, ''stake'', tot, ''pays'', pays, ''bote'', bote);');
    execute f;
  end if;
  f := pg_get_functiondef('get_casino(int,text)'::regprocedure);
  if position('tp_bote_json' in f) = 0 then
    if position('''extra'', tp_extras(p_id),' in f) = 0 then raise exception 'La función get_casino no es como se esperaba'; end if;
    execute replace(f, '''extra'', tp_extras(p_id),', '''bote'', tp_bote_json(p_id), ''extra'', tp_extras(p_id),');
  end if;
end $$;
revoke all on function tp_bote(), tp_bote_abierto(), tp_bote_uno(int), tp_bote_tiradas(int), tp_bote_json(int) from public, anon, authenticated;
