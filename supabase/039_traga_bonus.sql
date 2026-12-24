-- Tragaperras: ronda bonus y cofre (Miguel, 24-dic: «a la tragaperras hay que hacer que se enganchen»)
--  - Tres BONUS: 6 tiradas gratis con premios dobles, en los rodillos de siempre. Dos BONUS devuelven lo apostado.
--  - Cofre: cada 30 tiradas, entre 2 y 10 veces la apuesta media de esas 30. Lo que lleva la barra no caduca.
--  - De media devuelve 114,6 de cada 100 (antes 114,5): por eso el rodillo lleva menos de lo demás. Sigue el tope de 25 al día.
-- Se enciende con la clave 'traga_bonus' de app_config (momento de apertura); antes, solo «Modo pruebas». Sin la clave, todo como estaba.
set local lock_timeout = '3s'; -- si algo está ocupado, que falle la migración y no la app
create or replace function tp_traga_bonus(p_player int) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from app_config c where c.key = 'traga_bonus' and (now() >= c.value::timestamptz or (select hidden from players where id = p_player)))
$$;
create or replace function tp_traga_lleva(p_player int) returns int language sql stable security definer set search_path = public as $$
  select (count(*) % 30)::int from casino_mov where player_id = p_player and what = 'tragaperras' and detail ? 'b'
$$;
create or replace function tp_traga_tira(rodillo text[]) returns text[] language sql volatile as $$
  select array[rodillo[1 + floor(random() * 20)::int], rodillo[1 + floor(random() * 20)::int], rodillo[1 + floor(random() * 20)::int]]
$$;

create or replace function play_tragaperras(p_id int, p_pin text, p_stake int) returns json language plpgsql security definer set search_path = public as $$
declare
  normal text[] := '{pina,pina,cara,cara,cara,estrella,estrella,estrella,estrella,regalo,regalo,regalo,regalo,campana,campana,campana,campana,carbon,carbon,carbon}';
  conbonus text[] := '{pina,pina,cara,cara,estrella,estrella,estrella,regalo,regalo,regalo,campana,campana,campana,carbon,carbon,bonus,bonus,bonus,bonus,bonus}';
  b boolean; r text[]; g text[]; pays int; ronda jsonb; cofre int; det jsonb; x numeric;
begin
  perform tp_auth(p_id, p_pin);
  if not exists (select 1 from app_config where key = 'casino') then raise exception 'El casino está cerrado'; end if;
  if not tp_abierto(p_id, 'tragaperras') then raise exception 'La tragaperras aún no ha abierto'; end if;
  if p_stake is null or p_stake not in (5, 10, 20) then raise exception 'Apuesta no válida'; end if;
  perform pg_advisory_xact_lock(724018, p_id); -- el mismo cerrojo que el resto del casino
  if (tp_traga(p_id)->>'quedan')::int < 1 then raise exception 'No te quedan tiradas. Gana más jugando, o espera a mañana.'; end if;
  if p_stake > (select saldo from tp_pinitas() where player_id = p_id) then raise exception 'No te llegan las piñitas'; end if;
  b := tp_traga_bonus(p_id);
  r := tp_traga_tira(case when b then conbonus else normal end);
  pays := p_stake * tp_traga_paga(r);
  if b and (select count(*) from unnest(r) s where s = 'bonus') = 2 then pays := p_stake; end if;
  if r = '{bonus,bonus,bonus}' then
    ronda := '[]';
    for i in 1..6 loop
      g := tp_traga_tira(normal); ronda := ronda || jsonb_build_object('r', g, 'pays', 2 * p_stake * tp_traga_paga(g)); pays := pays + 2 * p_stake * tp_traga_paga(g);
    end loop;
  end if;
  det := jsonb_build_object('r', r, 'stake', p_stake, 'pays', pays);
  if b then
    det := det || jsonb_build_object('b', 1);
    if tp_traga_lleva(p_id) = 29 then
      x := random();
      select ceil((p_stake + sum(s)) / 30.0 * case when x < 0.5 then 2 when x < 0.8 then 4 when x < 0.95 then 6 else 10 end)::int into cofre
        from (select (detail->>'stake')::int as s from casino_mov where player_id = p_id and what = 'tragaperras' and detail ? 'b' order by id desc limit 29) y;
      det := det || jsonb_build_object('cofre', cofre);
    end if;
    if ronda is not null then det := det || jsonb_build_object('ronda', ronda); end if;
  end if;
  insert into casino_mov(player_id, what, amount, detail) values (p_id, 'tragaperras', pays + coalesce(cofre, 0) - p_stake, det);
  return det::json;
end $$;

do $$
declare f text := pg_get_functiondef('tp_traga(int)'::regprocedure);
begin
  if position('tp_traga_lleva' in f) = 0 then
    if position('json_build_object(' in f) = 0 then raise exception 'La función tp_traga no es como se esperaba'; end if;
    execute regexp_replace(f, 'json_build_object\(', 'json_build_object(''bonus'', case when tp_traga_bonus(p_player) then json_build_object(''lleva'', tp_traga_lleva(p_player), ''tope'', 30) end,');
  end if;
end $$;
revoke all on function tp_traga_bonus(int), tp_traga_lleva(int), tp_traga_tira(text[]) from public, anon, authenticated;
