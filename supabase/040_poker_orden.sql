-- Póker: primero se bloquea la mesa y después el asiento, como en el resto de funciones. Al revés, dos consultas a la vez
-- podían esperarse la una a la otra (pasó una vez, 23-dic 23:01; se repite sola al segundo y medio).
set local lock_timeout = '3s';
do $$
declare f text := pg_get_functiondef('get_poker(int,text,int)'::regprocedure); a text := '  update poker_seats set seen_at = now() where player_id = p_id';
begin
  if position('primero la mesa' in f) > 0 then return; end if;
  if position(a in f) = 0 then raise exception 'La función get_poker no es como se esperaba'; end if;
  execute replace(f, a, '  perform 1 from poker_tables where id = p_table for update; -- primero la mesa
' || a);
end $$;
