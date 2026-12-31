-- Mesas en las que se vota la ciega: con 15 minutos sin repartir vuelve al principio (pk_sube), pero la sala seguía enseñando la última (10 y 20) hasta que se repartía. Ahora se pone a cero al mirar la sala.
set local lock_timeout = '3s';
do $$
declare f text := pg_get_functiondef('get_poker(int,text,int)'::regprocedure); a text := E'  if p_table = 0 then\n';
begin
  if position('t2.vota is not null' in f) > 0 then return; end if;
  if position(a in f) = 0 then raise exception 'La función get_poker no es como se esperaba'; end if;
  execute replace(f, a, a || $x$    update poker_tables t2 set nivel = 0, manos = 0, voto = null, sb = (t2.escalones->0->>0)::int, bb = (t2.escalones->0->>1)::int, hasta = (t2.escalones->0->>2)::int
      where t2.vota is not null and t2.id in (select id from poker_tables where vota is not null and stage = 'wait' and bb <> (escalones->0->>1)::int and coalesce(repartida, '-infinity') < now() - interval '15 minutes' for update skip locked);
$x$);
end $$;
