-- Los avisos del casino vivo cuentan también lo de antes, del mismo día (Miguel, 30-dic): además de los 12 últimos, los 5 más gordos de cada persona.
-- Retoca solo la lista «ult» de cv_json, tal como esté en la base de datos (130 y 141). Solo lee. Se puede repetir; si se vuelve a aplicar la 130, detrás van la 141 y esta.
set local lock_timeout = '3s';
do $$
declare f text := pg_get_functiondef('cv_json(int)'::regprocedure); a text := 'from (select * from e where tipo is not null order by id desc limit 12) x'; b text;
begin
  if strpos(f, 'rp <= 5') > 0 then return; end if;
  if strpos(f, a) = 0 then raise exception 'cv_json ha cambiado: revisar la 190'; end if;
  b := 'from (select * from (select *, row_number() over (order by id desc) as rn, row_number() over (partition by who order by abs(case when tipo in (''bien'', ''mal'') then va else n end) desc, id desc) as rp from e where tipo is not null) z where rn <= 12 or rp <= 5) x';
  execute replace(f, a, b);
end $$;
