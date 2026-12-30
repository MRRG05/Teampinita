-- Atasco del 31-dic a las 00:12, con 11 en la mesa: mirar la mesa (get_poker) esperaba su turno detrás de quien la tuviera cogida. Con el servidor lento, todas las conexiones acababan en esa cola y se paraba la app entera.
-- Ahora, si alguien ya está moviendo la mesa, los demás solo la miran, sin esperar: lo pendiente lo hace quien la tiene cogida o la siguiente consulta. Jugar, sentarse y levantarse siguen igual.
set local lock_timeout = '3s';
do $$
declare f text := pg_get_functiondef('get_poker(int,text,int)'::regprocedure);
  a text := 'perform 1 from poker_tables where id = any(ids) or id = yo.table_id order by id for update; -- primero la mesa y después el asiento';
  b text := 'update poker_seats set seen_at = now() where player_id = p_id;';
  c text := 'if ids is not null then foreach i in array ids loop perform pk_tick(i); end loop; end if;';
begin
  if position('skip locked' in f) > 0 then return; end if;
  if position(a in f) = 0 or position(b in f) = 0 or position(c in f) = 0 or position('ids int[]; i int;' in f) = 0 then raise exception 'La función get_poker no es como se esperaba'; end if;
  f := replace(f, 'ids int[]; i int;', 'ids int[]; mias int[]; i int;');
  f := replace(f, a, 'select coalesce(array_agg(x.id order by x.id), ''{}'') into mias from (select id from poker_tables where id = any(ids) or id = yo.table_id order by id for update skip locked) x; -- primero la mesa y después el asiento; si está ocupada, no se espera');
  f := replace(f, b, 'if yo.table_id = any(mias) then update poker_seats set seen_at = now() where player_id = p_id; end if;');
  f := replace(f, c, 'if ids is not null then foreach i in array ids loop if i = any(mias) then perform pk_tick(i); end if; end loop; end if;');
  execute f;
end $$;
