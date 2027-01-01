-- La tragaperras, un poco a favor de quien juega (Miguel, 23-dic): dos regalos pagan el doble en vez de devolver lo apostado.
-- De media pasa de 95,3 a 104,9 por cada 100. Solo cuenta para las tiradas nuevas; las hechas guardan lo que pagaron.
create or replace function tp_traga_paga(r text[]) returns int language sql immutable as $$
  select case
    when r[1] = r[2] and r[2] = r[3] then case r[1] when 'pina' then 50 when 'cara' then 20 when 'estrella' then 12 when 'regalo' then 10 when 'campana' then 8 else 0 end
    when r[1] = r[2] or r[1] = r[3] then case r[1] when 'pina' then 5 when 'cara' then 3 when 'estrella' then 2 when 'regalo' then 2 else 0 end
    when r[2] = r[3] then case r[2] when 'pina' then 5 when 'cara' then 3 when 'estrella' then 2 when 'regalo' then 2 else 0 end
    else 0 end
$$;
