-- Ganar más jugando (Miguel, 31-dic, tarjeta: «Las dos cosas»). Todo desde el 31-dic a las 22:00, cuando se abre el día 1; lo de antes no cambia.
--  1. Cada juego del día da 50 piñitas en vez de 10, desde los del 1 de enero. Va en tp_saldo (una persona) y en tp_pinitas (todos): las dos cuentas tienen que decir lo mismo.
--  2. Tragaperras: dos estrellas pagan 3 veces lo apostado (antes 2) y dos campanas, 2 (antes 1). De media devuelve el 130 % (antes, el 115 %). Los mismos premios están en src/casino.js (tragaPremios).
set local lock_timeout = '3s';
do $$
declare d text; a text; b text;
begin
  d := pg_get_functiondef('tp_saldo(int)'::regprocedure);
  if position('2027-01-01' in d) = 0 then
    a := $x$(10 * (select count(distinct (a.day, a.slot)) from attempts a join ds on ds.day = a.day where a.player_id = p.id and a.kind = 'scored')$x$;
    b := $x$((select coalesce(sum(case when g.day >= '2027-01-01' then 50 else 10 end), 0) from (select distinct a.day, a.slot from attempts a join ds on ds.day = a.day where a.player_id = p.id and a.kind = 'scored') g)$x$;
    if position(a in d) = 0 then raise exception 'tp_saldo no es como se esperaba'; end if;
    execute replace(d, a, b);
  end if;
  d := pg_get_functiondef('tp_pinitas()'::regprocedure);
  if position('2027-01-01' in d) = 0 then
    a := $x$jug as (select a.player_id, count(*) as n from$x$;
    b := $x$jug as (select a.player_id, sum(case when a.day >= '2027-01-01' then 50 else 10 end) as n from$x$;
    if position(a in d) = 0 or position('10 * coalesce(jug.n, 0)' in d) = 0 then raise exception 'tp_pinitas no es como se esperaba'; end if;
    execute replace(replace(d, a, b), '10 * coalesce(jug.n, 0)', 'coalesce(jug.n, 0)');
  end if;
end $$;

create or replace function tp_traga_paga(r text[]) returns int language sql stable as $$
  select case
    when r[1] = r[2] and r[2] = r[3] then case r[1] when 'pina' then 50 when 'cara' then 20 when 'estrella' then 12 when 'regalo' then 10 when 'campana' then 8 else 0 end
    when r[1] = r[2] or r[1] = r[3] or r[2] = r[3] then case (case when r[2] = r[3] then r[2] else r[1] end)
      when 'pina' then 5 when 'cara' then 3 when 'estrella' then 2 + mas when 'regalo' then 2 when 'campana' then 1 + mas else 0 end
    else 0 end
  from (select (now() >= '2026-12-31 22:00+01')::int as mas) x
$$;
