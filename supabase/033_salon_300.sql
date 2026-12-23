-- Volver a jugar en el Salón: 30 piñitas por partida y 300 al día como mucho (Miguel, 24-dic). Antes, 10 y 100.
-- Retoques sobre las funciones que haya en ese momento. Lo ya cobrado no cambia. Se puede repetir.
-- La columna solo dejaba apuntar de 0 a 10 por partida
alter table salon_plays drop constraint if exists salon_plays_paid_check, add constraint salon_plays_paid_check check (paid between 0 and 30);

do $$
declare
  def text;
  f text[]; -- función, texto de antes, texto nuevo
begin
  foreach f slice 1 in array array[
    array['public.get_salon(int, text)', '''paga'', 10, ''tope'', 100', '''paga'', 30, ''tope'', 300'],
    array['public.finish_salon(int, text, bigint, int)', 'llevo >= 100', 'llevo >= 300'],
    array['public.finish_salon(int, text, bigint, int)', 'pago := 10;', 'pago := least(30, 300 - llevo);']] loop
    def := pg_get_functiondef(f[1]::regprocedure);
    if position(f[3] in def) > 0 then continue; end if;
    if position(f[2] in def) = 0 then raise exception '%: no encuentro «%»', f[1], f[2]; end if;
    execute replace(def, f[2], f[3]);
  end loop;
end $$;
