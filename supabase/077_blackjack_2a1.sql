-- Miguel, 25-dic: el blackjack de salida paga 2 a 1 (antes 3 a 2) y lo que se pierde en la mesa también llena el bote de la ruleta.
-- Las demás manos ganadas siguen pagando lo apostado. Con esto, jugando perfecto se ganan de media 1,6 de cada 100 piñitas; jugando como se juega, la banca aguanta.
-- Solo cambia dos funciones: ni partidas ni saldos ya hechos. Lo perdido al blackjack desde el último bote cuenta también.
set local lock_timeout = '3s';

-- La misma de la 065, con el nuevo pago
create or replace function bj_banca(p_mesa int) returns void language plpgsql security definer set search_path = public as $$
declare m bj_mesas; b int[]; sb int; natural21 boolean; g record; total int := 0;
begin
  select * into m from bj_mesas where id = p_mesa;
  b := m.banca; natural21 := bj_suma(b) = 21;
  update bj_manos set estado = 'planta' where mesa = p_mesa and estado = 'juega';
  if not natural21 and exists (select 1 from bj_manos where mesa = p_mesa and estado = 'planta') then
    while bj_suma(b) < 17 loop b := b || bj_carta(); end loop;
  end if;
  sb := bj_suma(b);
  update bj_manos set pago = case
      when estado = 'pasa' then 0
      when natural21 then case when estado = 'bj' then bet else 0 end
      when estado = 'bj' then 3 * bet -- recupera lo suyo y gana el doble
      when sb > 21 or bj_suma(cards) > sb then 2 * bet
      when bj_suma(cards) = sb then bet
      else 0 end where mesa = p_mesa;
  for g in select player_id, min(mov) as mov, (sum(pago) - sum(bet))::int as net, jsonb_agg(jsonb_build_object('c', to_jsonb(cards), 'a', bet, 'p', pago) order by n) as manos from bj_manos where mesa = p_mesa group by player_id loop
    update casino_mov set amount = g.net, detail = jsonb_build_object('r', m.ronda, 'b', to_jsonb(b), 'm', g.manos) where id = g.mov;
    update bj_gente x set racha = y.racha, dia = bj_dia(), hoy = y.hoy + g.net, rondas = y.rondas + 1, mejor = greatest(y.mejor, y.racha), golpe = greatest(y.golpe, g.net)
      from (select case when g.net > 0 then greatest(racha, 0) + 1 when g.net < 0 then least(racha, 0) - 1 else racha end as racha,
          case when dia = bj_dia() then hoy else 0 end as hoy, case when dia = bj_dia() then rondas else 0 end as rondas,
          case when dia = bj_dia() then mejor else 0 end as mejor, case when dia = bj_dia() then golpe else 0 end as golpe
        from bj_gente where player_id = g.player_id) y where x.player_id = g.player_id;
    total := total - g.net;
  end loop;
  -- da tiempo a destapar la carta, sacar las demás de una en una y mirar cómo ha quedado cada uno
  update bj_mesas set estado = 'banca', banca = b, neto = neto + total, v = v + 1, ends_at = now() + make_interval(secs => 7 + (cardinality(b) - 2)) where id = p_mesa;
end $$;

-- La misma de la 038, con el blackjack. Las rondas en marcha (sin detail) no cuentan: hasta que acaban figuran como perdidas
create or replace function tp_bote() returns int language sql stable security definer set search_path = public as $$
  select coalesce(floor(sum(least(100, x.perdido / greatest(1, tp_bote_cifra('parte'))))), 0)::int + coalesce(tp_bote_casa(), 0) from (
    select -sum(m.amount) as perdido from casino_mov m join players p on p.id = m.player_id and not p.hidden
    where (m.what in ('ruleta', 'tragaperras') or m.what = 'blackjack' and m.detail is not null) and m.amount < 0 and m.id > coalesce((select max(id) from casino_mov where what = 'bote'), 0)
    group by m.player_id, tp_dia(m.created_at)) x
$$;
