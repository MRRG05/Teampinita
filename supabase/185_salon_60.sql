-- Volver a jugar en el Salón: 60 piñitas por partida (antes, 30), para llegar con 5 partidas al tope de 300 al día, que no cambia (Miguel, 30-dic).
-- Retoques sobre las funciones que haya en ese momento. Lo ya cobrado no cambia. Se puede repetir.
set local lock_timeout = '3s';
alter table salon_plays drop constraint if exists salon_plays_paid_check, add constraint salon_plays_paid_check check (paid between 0 and 60);

do $$
declare
  def text;
  f text[]; -- función, texto de antes, texto nuevo
begin
  foreach f slice 1 in array array[
    array['public.get_salon(int, text)', '''paga'', 30,', '''paga'', 60,'],
    array['public.finish_salon(int, text, bigint, int)', 'pago := least(30, 300 - llevo);', 'pago := least(60, 300 - llevo);']] loop
    def := pg_get_functiondef(f[1]::regprocedure);
    if position(f[3] in def) > 0 then continue; end if;
    if position(f[2] in def) = 0 then raise exception '%: no encuentro «%»', f[1], f[2]; end if;
    execute replace(def, f[2], f[3]);
  end loop;
end $$;
