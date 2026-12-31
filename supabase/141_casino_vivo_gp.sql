-- El casino vivo (130) también cuenta las apuestas del Gran Premio (140): lo que se gana con ellas y cómo va hoy cada uno.
-- Va después de las dos. Se puede volver a aplicar; si se vuelve a aplicar la 130, detrás va esta.
set local lock_timeout = '3s';

-- Igual que en la 130, salvo lo apostado: una fila de carreras puede ser del Gran Premio (gp_bets) o de las de cada 3 minutos (carrera_bets), que no comparten carrera
create or replace function cv_jugadas() returns table(id bigint, who int, juego text, what text, n int, at timestamptz, suelta boolean)
language sql stable security definer set search_path = public set jit = off as $$
  select m.id, m.player_id, case m.what when 'tragaperras' then 'traga' when 'doble' then 'traga' when 'elfos' then 'poker' when 'carrera' then 'carreras' when 'bote' then 'ruleta' else m.what end, m.what,
    m.amount - coalesce(case m.what when 'carrera' then coalesce((select b.stake from gp_bets b where b.id = (m.detail->>'bet')::bigint and b.slot = (m.detail->>'c')::bigint and b.player_id = m.player_id),
        (select b.stake from carrera_bets b where b.id = (m.detail->>'bet')::bigint))
      when 'futbol' then (select b.stake from futbol_bets b where b.id = (m.detail->>'bet')::bigint) end, 0),
    m.created_at, m.what in ('ruleta', 'tragaperras', 'doble', 'blackjack', 'bingo', 'carrera', 'futbol')
  from casino_mov m join players p on p.id = m.player_id and not p.hidden
  where m.created_at >= tp_abre(tp_today())
    and (m.what in ('ruleta', 'tragaperras', 'doble', 'bote', 'poker', 'elfos', 'bingo') or (m.what = 'blackjack' and m.detail is not null) or (m.what in ('carrera', 'futbol') and m.detail ? 'bet'))
$$;

-- En «cómo va hoy cada uno», las del Gran Premio se suman a las de carreras y fútbol
do $do$
declare f text := pg_get_functiondef('cv_json(int)'::regprocedure); a text := 'from carrera_bets where not prueba union all';
begin
  if strpos(f, 'from gp_bets') > 0 then return; end if;
  if strpos(f, a) = 0 then raise exception 'cv_json ha cambiado: revisar la 141'; end if;
  execute replace(f, a, a || ' select player_id, payout, stake, at from gp_bets where not prueba union all');
end $do$;
