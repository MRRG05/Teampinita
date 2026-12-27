-- Murdokupiña: diez casos de lógica con ??? de por medio. Se abre uno por día de juego. No toca la liga: solo da piñitas.
-- Clave 'murdoku' de app_config = primer día de juego (AAAA-MM-DD). Ese día se abre el caso 1; borrarla lo esconde. «Modo pruebas» los ve todos.
-- Los casos no están en el repositorio, para no destriparlos: datos es lo que ve cualquiera; secreto (dónde estaba cada uno, quién era y el final) solo sale al resolverlo.
set local lock_timeout = '3s';

create table if not exists mk_casos (k int primary key, datos jsonb not null, secreto jsonb not null);
create table if not exists mk_partidas (
  player_id int not null references players(id) on delete cascade, k int not null references mk_casos(k) on delete cascade,
  pistas jsonb not null default '[]', fallos int not null default 0, premio int, empezado timestamptz not null default now(), resuelto timestamptz,
  primary key (player_id, k));
alter table mk_casos enable row level security;
alter table mk_partidas enable row level security;
revoke all on mk_casos, mk_partidas from public, anon, authenticated;

-- Cuántos casos hay abiertos para esta persona
create or replace function mk_abiertos(me players) returns int language sql stable security definer set search_path = public as $$
  select case when me.hidden then 99 else greatest(0, coalesce(tp_today() - (select value::date from app_config where key = 'murdoku') + 1, 0)) end
$$;

create or replace function get_murdoku(p_id int, p_pin text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare me players; ini date; n int; total int;
begin
  me := tp_auth(p_id, p_pin);
  select value::date into ini from app_config where key = 'murdoku';
  n := mk_abiertos(me); select count(*) into total from mk_casos;
  if (ini is null and not me.hidden) or total = 0 then return jsonb_build_object('on', false); end if;
  return jsonb_build_object('on', true, 'total', total, 'abre', case when n < total then tp_abre(ini + n) end,
    'casos', coalesce((select jsonb_agg(c.datos || jsonb_build_object('k', c.k,
        'yo', (select jsonb_build_object('pistas', m.pistas, 'fallos', m.fallos, 'premio', m.premio, 'resuelto', m.resuelto) from mk_partidas m where m.player_id = p_id and m.k = c.k),
        'final', case when exists (select 1 from mk_partidas m where m.player_id = p_id and m.k = c.k and m.resuelto is not null) then c.secreto end,
        'gente_ok', coalesce((select jsonb_agg(p.name order by m.resuelto) from mk_partidas m join players p on p.id = m.player_id where m.k = c.k and m.resuelto is not null and not p.hidden), '[]')) order by c.k)
      from mk_casos c where c.k <= n), '[]'));
end $$;

-- Una pista: coloca a alguien que falte o esté mal puesto. Quien estaba con la víctima, el último. Tres por caso como mucho
create or replace function murdoku_pista(p_id int, p_pin text, p_k int, p_pos jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare me players; c mk_casos; m mk_partidas; r jsonb;
begin
  me := tp_auth(p_id, p_pin);
  select * into c from mk_casos where k = p_k;
  if c.k is null or p_k > mk_abiertos(me) then raise exception 'Ese caso todavía no se ha abierto'; end if;
  insert into mk_partidas(player_id, k) values (p_id, p_k) on conflict do nothing;
  select * into m from mk_partidas where player_id = p_id and k = p_k for update;
  if m.resuelto is not null then raise exception 'Este caso ya lo tienes resuelto'; end if;
  if jsonb_array_length(m.pistas) >= 3 then raise exception 'El becario ya no sabe más: eran tres pistas'; end if;
  select jsonb_build_object('p', s.key, 'i', s.value) into r from jsonb_each(c.secreto->'sol') s
    where (p_pos->s.key) is distinct from s.value
    order by s.key in (c.secreto->>'q', c.datos->>'v'), exists (select 1 from jsonb_array_elements(m.pistas) x where x->>'p' = s.key), md5(s.key || p_id || p_k) limit 1;
  if r is null then raise exception 'Están todos bien puestos. ¡Acusa!'; end if;
  update mk_partidas set pistas = pistas || jsonb_build_array(r) where player_id = p_id and k = p_k returning * into m;
  return r || jsonb_build_object('pistas', m.pistas);
end $$;

-- Acusar: hay que tener a todo el mundo en su sitio y señalar a quien estaba a solas con la víctima.
-- Premio: 50 piñitas, 10 menos por cada pista o fallo y nunca menos de 10. Es una fila 'regalo' de casino_mov, que tp_pinitas y tp_saldo ya suman.
create or replace function murdoku_acusa(p_id int, p_pin text, p_k int, p_pos jsonb, p_quien text) returns jsonb language plpgsql security definer set search_path = public as $$
declare me players; c mk_casos; m mk_partidas; bien boolean; pr int;
begin
  me := tp_auth(p_id, p_pin);
  select * into c from mk_casos where k = p_k;
  if c.k is null or p_k > mk_abiertos(me) then raise exception 'Ese caso todavía no se ha abierto'; end if;
  insert into mk_partidas(player_id, k) values (p_id, p_k) on conflict do nothing;
  select * into m from mk_partidas where player_id = p_id and k = p_k for update;
  if m.resuelto is not null then return jsonb_build_object('ok', true, 'premio', m.premio, 'final', c.secreto); end if;
  bien := p_pos = c.secreto->'sol';
  if not coalesce(bien and p_quien = c.secreto->>'q', false) then
    update mk_partidas set fallos = fallos + 1 where player_id = p_id and k = p_k returning * into m;
    return jsonb_build_object('ok', false, 'sitios', coalesce(bien, false), 'fallos', m.fallos);
  end if;
  pr := case when exists (select 1 from app_config where key = 'casino') then greatest(10, 50 - 10 * (m.fallos + jsonb_array_length(m.pistas))) else 0 end;
  update mk_partidas set resuelto = clock_timestamp(), premio = pr where player_id = p_id and k = p_k;
  if pr > 0 then insert into casino_mov(player_id, what, amount, detail) values (p_id, 'regalo', pr, jsonb_build_object('murdoku', p_k)); end if;
  return jsonb_build_object('ok', true, 'premio', pr, 'final', c.secreto);
end $$;

revoke all on function mk_abiertos(players) from public, anon, authenticated;
revoke all on function get_murdoku(int, text), murdoku_pista(int, text, int, jsonb), murdoku_acusa(int, text, int, jsonb, text) from public;
grant execute on function get_murdoku(int, text), murdoku_pista(int, text, int, jsonb), murdoku_acusa(int, text, int, jsonb, text) to anon, authenticated;
