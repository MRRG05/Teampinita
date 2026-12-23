-- Tragaperras (Miguel, 24-dic): 25 tiradas al día y dos campanas devuelven lo apostado. De media devuelve 114,5 de cada 100.
-- Solo cuenta para las tiradas nuevas. Las otras dos funciones se retocan sobre lo que haya. Se puede repetir.
create or replace function tp_traga_paga(r text[]) returns int language sql immutable as $$
  select case
    when r[1] = r[2] and r[2] = r[3] then case r[1] when 'pina' then 50 when 'cara' then 20 when 'estrella' then 12 when 'regalo' then 10 when 'campana' then 8 else 0 end
    when r[1] = r[2] or r[1] = r[3] then case r[1] when 'pina' then 5 when 'cara' then 3 when 'estrella' then 2 when 'regalo' then 2 when 'campana' then 1 else 0 end
    when r[2] = r[3] then case r[2] when 'pina' then 5 when 'cara' then 3 when 'estrella' then 2 when 'regalo' then 2 when 'campana' then 1 else 0 end
    else 0 end
$$;

do $$
declare
  def text;
  f text[]; -- función, texto de antes, texto nuevo
begin
  foreach f slice 1 in array array[
    array['public.tp_traga(int)', 'greatest(0, 20 - (', 'greatest(0, 25 - ('],
    array['public.play_tragaperras(int, text, int)', 'Se acabaron las 20 tiradas', 'Se acabaron las 25 tiradas']] loop
    def := pg_get_functiondef(f[1]::regprocedure);
    if position(f[3] in def) > 0 then continue; end if;
    if position(f[2] in def) = 0 then raise exception '%: no encuentro «%»', f[1], f[2]; end if;
    execute replace(def, f[2], f[3]);
  end loop;
end $$;
