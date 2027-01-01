-- Que se vea quién ha gastado comodines (Miguel, 31-dic). Solo lee: no toca comodines, partidas ni ranking.
-- De los que aún no han pasado por la gala se dice que están gastados, pero no en qué juego ni cuánto suman.
set local lock_timeout = '3s';

create or replace function tp_comodin_todos() returns json
language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object('name', x.name, 'n', x.n, 'gala', x.gala, 'pts', case when x.gala is not null then x.pts end,
      'title', case when x.gala is not null then x.title end) order by x.id), '[]'::json)
  from (
    select c.id, q.name, c.n, coalesce(p.pts, 0) as pts, coalesce(case c.slot when 1 then d.title else d.title2 end, 'un juego') as title,
      (select g.day from days g where g.day = tp_dia(coalesce(p.finished_at, c.created_at)) and now() >= g.reveal_at) as gala
    from comodines c join players q on q.id = c.player_id and not q.hidden join days d on d.day = c.day
      left join lateral (select * from comodin_plays y where y.comodin_id = c.id and y.finished_at is not null order by y.pts desc, y.id limit 1) p on true
  ) x
$$;
revoke all on function tp_comodin_todos() from public, anon, authenticated;

-- get_comodin lo trae también con los comodines ya cerrados, para la última gala. Se parchea sobre lo que haya
do $$
declare def text := pg_get_functiondef('public.get_comodin(int, text)'::regprocedure); v record;
begin
  if position('tp_comodin_todos' in def) > 0 then return; end if;
  for v in select * from (values
    ('json_build_object(''on'', false)', 'json_build_object(''on'', false, ''max'', 4, ''todos'', tp_comodin_todos())'),
    ('json_build_object(''on'', true,', 'json_build_object(''on'', true, ''max'', (select count(*) from generate_series(1, 4) i where tp_comodin_precio(i) is not null), ''todos'', tp_comodin_todos(),')
  ) x(de, a) loop
    if position(v.de in def) = 0 then raise exception '225: no encuentro %', v.de; end if;
    def := replace(def, v.de, v.a);
  end loop;
  execute def;
end $$;
