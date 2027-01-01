-- Bote de la Ruleta calentita (Miguel, 24-dic: «regala el primer bote… mete las 500», «cada día nosotros ponemos unas pocas», «súbelo a 1 de cada 4»)
--  - bote_parte: va al bote 1 de cada tantas piñitas perdidas (sigue el tope de 100 por persona y día).
--  - bote_regalo: lo que pone la casa en el primer bote. - bote_diario: lo que añade cada día nuevo, a las 22:00.
insert into app_config(key, value) values ('bote_parte', '4'), ('bote_regalo', '500'), ('bote_diario', '100') on conflict (key) do nothing;
create or replace function tp_bote_cifra(k text) returns numeric language sql stable security definer set search_path = public as $$
  select coalesce((select value::numeric from app_config where key = 'bote_' || k), 0)
$$;
-- Lo que lleva puesto la casa en el bote de ahora: el regalo, si aún no se ha ganado ninguno, y lo de cada día desde que empezó
create or replace function tp_bote_casa() returns int language sql stable security definer set search_path = public as $$
  select coalesce((case when u.at is null then tp_bote_cifra('regalo') else 0 end + tp_bote_cifra('diario') * greatest(0, tp_today() - tp_dia(coalesce(u.at, c.value::timestamptz))))::int, 0)
  from app_config c, (select max(created_at) as at from casino_mov where what = 'bote') u where c.key = 'bote'
$$;
create or replace function tp_bote() returns int language sql stable security definer set search_path = public as $$
  select coalesce(floor(sum(least(100, x.perdido / greatest(1, tp_bote_cifra('parte'))))), 0)::int + coalesce(tp_bote_casa(), 0) from (
    select -sum(m.amount) as perdido from casino_mov m join players p on p.id = m.player_id and not p.hidden
    where m.what in ('ruleta', 'tragaperras') and m.amount < 0 and m.id > coalesce((select max(id) from casino_mov where what = 'bote'), 0)
    group by m.player_id, tp_dia(m.created_at)) x
$$;
create or replace function tp_bote_json(p_player int) returns json language sql stable security definer set search_path = public as $$
  select case when tp_bote_abierto() or exists (select 1 from app_config c, players p where c.key = 'bote' and p.id = p_player and p.hidden) then (select json_build_object('hay', b, 'minimo', 500, 'apuesta', 20, 'uno', tp_bote_uno(b), 'quedan', tp_bote_tiradas(p_player),
    'parte', tp_bote_cifra('parte'), 'diario', tp_bote_cifra('diario'), 'regalo', case when exists (select 1 from casino_mov where what = 'bote') then 0 else tp_bote_cifra('regalo') end,
    'ult', (select json_agg(x order by x.id desc) from (select id, player_id as who, amount as n, created_at as at from casino_mov where what = 'bote' order by id desc limit 5) x)) from (select tp_bote() as b) y) end
$$;
revoke all on function tp_bote_cifra(text), tp_bote_casa() from public, anon, authenticated;
