-- El saldo de una sola persona. La misma cuenta que tp_pinitas(), que siempre calcula la de los 14 aunque solo se mire una: si cambia una, cambiar la otra.
create or replace function tp_saldo(p_player int) returns int language sql stable security definer set search_path = public set jit = off as $$
with ds as (select day, jsonb_array_length(tp_trivia(trivia, question, options, correct_index, question_honoree)) as nq from days where counts and day <= tp_today()),
  -- «¿Quién es más probable que…?»: quien acierta cobra el triple; con menos de 3 votos se devuelve lo apostado
  qs as (select v.player_id, v.stake, v.stake > 0 and now() < tp_quien_cierre(v.day) as abierta,
      case when now() < tp_quien_cierre(v.day) then 0 else tp_quien_neto(v.day, v.bet, v.stake) end as neto from quien_votes v),
  x as (select p.id,
      (20 * (select count(*) from ds))::int as paga,
      (10 * (select count(distinct (a.day, a.slot)) from attempts a join ds on ds.day = a.day where a.player_id = p.id and a.kind = 'scored')
       + coalesce((select sum(s.paid) from salon_plays s where s.player_id = p.id), 0)
       + 5 * (select count(*) from qs where qs.player_id = p.id)
       + coalesce((select sum(m.amount) from casino_mov m where m.player_id = p.id and m.what in ('frase', 'regalo', 'rasca')), 0))::int as juegos,
      (10 * (select count(*) from ds where nq > 0 and (select count(*) from answers an where an.player_id = p.id and an.day = ds.day) >= nq))::int as trivial,
      (coalesce((select sum(payout - stake) from bets b where b.player_id = p.id and settled_at is not null), 0)
       + coalesce((select sum(neto) from qs where qs.player_id = p.id), 0))::int as apuestas,
      coalesce((select sum(case when r.winner = p.id then stake else -stake end) from retos r where p.id in (r.player_a, r.player_b) and status = 'done' and winner is not null), 0)::int as retos,
      coalesce((select sum(amount) from casino_mov m where m.player_id = p.id and m.what not in ('frase', 'regalo', 'rasca')), 0)::int as mesas,
      coalesce((select sum(price) from purchases c where c.player_id = p.id), 0)::int as gastado,
      -- lo que se juega en un reto se aparta al lanzarlo; a las 24 h sin respuesta, vuelve
      (coalesce((select sum(stake) from bets b where b.player_id = p.id and settled_at is null), 0)
       + coalesce((select sum(stake) from retos r where r.player_a = p.id and status = 'open' and r.created_at > now() - interval '24 hours'), 0)
       + coalesce((select sum(qs.stake) from qs where qs.player_id = p.id and abierta), 0)
       + coalesce((select sum(buyin) from poker_seats k where k.player_id = p.id), 0))::int as en_juego
    from players p where p.id = p_player)
  select 100 + paga + juegos + trivial + apuestas + retos + mesas - gastado - en_juego from x
$$;
revoke all on function tp_saldo(int) from public, anon, authenticated;

-- get_poker: usa tp_saldo, y a quien juega solo se le calcula cuando puede recargar (entre mano y mano, retirado o sin entrar en ella).
-- Antes, con menos de 10 ciegas grandes, se calculaba el de todos en cada consulta de la mesa (unos 27 ms de los 28 que tardaba) y al subir las ciegas les tocaba a casi todos.
-- El 26 de diciembre, con unos diez móviles a la vez, la base de datos se atascó cuatro minutos. Lo demás es igual que en la 075.
create or replace function get_poker(p_id int, p_pin text, p_table int) returns json language plpgsql volatile security definer set search_path = public as $$
declare me players; yo poker_seats; ids int[]; i int; r json;
begin
  me := tp_auth(p_id, p_pin);
  select * into yo from poker_seats where player_id = p_id;
  -- mesas con algo pendiente: un turno agotado, una mano que toca repartir o gente esperando
  select array_agg(t.id order by t.id) into ids from poker_tables t where (t.id = p_table or p_table = 0) and exists (select 1 from poker_seats where table_id = t.id)
    and case t.stage when 'wait' then true when 'show' then now() >= t.next_at else now() >= t.turn_ends + interval '1 second' end;
  if ids is not null or yo.seen_at < now() - interval '5 seconds' then
    perform 1 from poker_tables where id = any(ids) or id = yo.table_id order by id for update; -- primero la mesa y después el asiento
    update poker_seats set seen_at = now() where player_id = p_id;
    if ids is not null then foreach i in array ids loop perform pk_tick(i); end loop; end if;
  end if;
  if p_table = 0 then
    return json_build_object('saldo', tp_saldo(p_id),
      'mesas', (select json_agg(json_build_object('id', x.id, 'name', x.name, 'cap', x.cap, 'secs', x.secs, 'sb', x.sb, 'bb', x.bb, 'desde', x.desde, 'hasta', x.hasta, 'bloqueada', x.bloqueada, 'tope', case when x.escalones is not null then x.escalones->-1 end, 'gente', (select coalesce(json_agg(player_id order by seat), '[]'::json) from poker_seats where table_id = x.id)) order by x.bloqueada, x.cap desc, x.id)
        from poker_tables x where pk_abierta(x, me.hidden) or exists (select 1 from poker_seats where table_id = x.id)));
  end if;
  -- en una sola consulta, para que la mesa y los asientos sean del mismo instante
  select json_build_object('id', t.id, 'name', t.name, 'cap', t.cap, 'secs', t.secs, 'desde', t.desde, 'hasta', t.hasta, 'sube', pk_subida(t), 'sb', t.sb, 'bb', t.bb, 'stage', t.stage, 'hand', t.hand, 'board', t.board, 'button', t.button, 'turn', t.turn, 'cur', t.cur_bet, 'min', t.cur_bet + t.min_raise,
    'left', greatest(0, extract(epoch from t.turn_ends - now())), 'next', greatest(0, extract(epoch from t.next_at - now())), 'last', case when t.stage = 'show' then t.last end,
    'pot', (select coalesce(sum(put), 0) from poker_seats where table_id = t.id),
    'mesas', case when t.cap <= 8 then (select json_agg(json_build_object('id', x.id, 'name', x.name, 'gente', (select coalesce(json_agg(player_id order by seat), '[]'::json) from poker_seats where table_id = x.id)) order by x.id) from poker_tables x where x.cap <= 8) end,
    -- el saldo solo hace falta para recargar, que no se puede en mitad de una mano, y calcularlo es lo más caro de esta función; o en la sala de la app sin actualizar
    'saldo', case when case when yo.table_id = t.id then exists (select 1 from poker_seats where player_id = p_id and stack < greatest(t.desde, 10 * t.bb) and (t.stage in ('wait', 'show') or status not in ('in', 'allin'))) else t.cap <= 8 end then tp_saldo(p_id) end,
    'avisable', t.called_at is null or t.called_at < now() - interval '1 hour',
    'seats', (select coalesce(json_agg(json_build_object('seat', s.seat, 'id', s.player_id, 'stack', s.stack, 'buyin', s.buyin, 'status', s.status, 'bet', s.bet, 'act', s.act, 'leaving', s.leaving, 'lejos', s.seen_at < now() - interval '15 seconds',
        'cards', case when s.player_id = p_id then s.cards end, 'say', case when s.say_at > now() - interval '6 seconds' then s.say end,
        'tiro', case when s.tiro_at > now() - interval '6 seconds' then s.tiro end) order by s.seat), '[]'::json) from poker_seats s where s.table_id = t.id))
    into r from poker_tables t where t.id = p_table;
  if r is null then raise exception 'Esa mesa no existe'; end if;
  return r;
end $$;
