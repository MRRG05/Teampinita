-- El Lobo: noches más cortas. Se ve cuántos faltan por elegir (sin nombres) y, cuando solo quedan uno o dos, ya no se espera hasta el límite.
-- La espera es la misma sea quien sea; la bruja conserva su rato desde que sabe a por quién van. El reloj solo lo ve quien aún no ha elegido.
-- Lo que se manda a cada móvil (get_lobo) va en 099_lobo_cupido.sql.
set local lock_timeout = '3s';

create or replace function lo_anochecer(p_game bigint) returns void language plpgsql security definer set search_path = public as $$
begin
  update lo_players set hecho = false, elige = null, salva = false, mata = null where game_id = p_game;
  update lo_games set estado = 'noche', presa = null, fijada = false, limite = clock_timestamp() + case when ronda = 1 then interval '90 seconds' else interval '60 seconds' end where id = p_game;
end $$;

-- Cada vez que alguien termina: si ya están todos, amanece; si quedan uno o dos, se les mete prisa
create or replace function lo_mira_noche(p_game bigint) returns void language plpgsql security definer set search_path = public as $$
declare g lo_games; n int; b boolean;
begin
  select * into g from lo_games where id = p_game;
  if g.estado <> 'noche' then return; end if;
  select count(*), coalesce(bool_or(lo_tarea(p) = 'bruja'), false) into n, b from lo_players p where game_id = g.id and dentro and muerto is null and not hecho;
  if n = 0 and g.fijada then
    perform lo_amanecer(g.id);
    update lo_games set v = v + 1, changed_at = now() where id = g.id;
  elsif n <= 2 then
    update lo_games set limite = least(limite, clock_timestamp() + case when b and g.fijada then interval '35 seconds' else interval '20 seconds' end) where id = g.id;
  end if;
end $$;
