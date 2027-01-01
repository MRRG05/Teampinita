-- La ruleta, sin límite de tiradas al día (Miguel, 23-dic). Siguen los topes por tirada: de 5 a 100 piñitas y 10 por número.
-- Son dos retoques sobre las funciones que haya en ese momento, para no pisar otros cambios. Se puede repetir.
do $$
declare def text := pg_get_functiondef('public.spin_ruleta(int, text, jsonb)'::regprocedure); nueva text;
begin
  if position('Se acabaron las 20 tiradas' in def) > 0 then
    nueva := regexp_replace(def, '\n[^\n]*Se acabaron las 20 tiradas[^\n]*', '');
    if position('pg_advisory_xact_lock' in nueva) = 0 or position('No te llegan las piñitas' in nueva) = 0 then raise exception 'spin_ruleta: el retoque se lleva más de la cuenta'; end if;
    execute nueva;
  end if;
  -- quien tenga abierta la app de antes deja de ver el botón bloqueado; la nueva ya no mira este número
  def := pg_get_functiondef('public.get_casino(int, text)'::regprocedure);
  if position('''ruleta'', json_build_object(''quedan'', 20 - (' in def) > 0 then
    execute replace(def, '''ruleta'', json_build_object(''quedan'', 20 - (', '''ruleta'', json_build_object(''quedan'', 999 - (');
  elsif position('''ruleta'', json_build_object(''quedan'', 999 - (' in def) = 0 then raise exception 'get_casino: patrón no encontrado';
  end if;
end $$;
