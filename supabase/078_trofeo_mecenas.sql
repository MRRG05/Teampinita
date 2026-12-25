-- Trofeo secreto «Mecenas de la banca» (Miguel, 25-dic): para quien llega a ir perdiendo 500 piñitas en un día de blackjack.
-- get_trophy_stats da un dato más por persona, 'bj': lo peor que ha ido en un solo día (de seis a seis de la mañana, como el marcador).
-- Se mira cómo iba tras cada ronda y no solo al acabar el día: así, quien remonta luego no pierde el trofeo.
-- Solo lee: no toca partidas, puntos, saldos ni muro.
set local lock_timeout = '3s';
do $$
declare f text := pg_get_functiondef('get_trophy_stats(int,text)'::regprocedure); a text := '        ''wear'', (select trophy from trophy_worn w where w.player_id = p.id)'; b text;
begin
  if position('blackjack' in f) > 0 then return; end if;
  b := replace(f, a, '        ''bj'', (select greatest(0, max(-y.va)) from (select sum(m.amount) over (partition by ((m.created_at at time zone ''Europe/Madrid'') - interval ''6 hours'')::date order by m.id) as va
          from casino_mov m where m.player_id = p.id and m.what = ''blackjack'' and m.detail is not null) y),' || chr(10) || a);
  if b = f then raise exception 'La función get_trophy_stats no es como se esperaba'; end if;
  execute b;
end $$;
