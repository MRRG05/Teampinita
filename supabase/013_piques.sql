-- Piques: si alguien te quita el primer puesto de un juego de hoy, te llega un aviso (sin decir quién ha sido).
-- De 01:00 a 09:00 no se manda nada. Si algo falla aquí, la partida se guarda igual.
create or replace function tp_pique() returns trigger
language plpgsql security definer set search_path = public as $$
declare d days; top int; mine int; game text; msgs jsonb; h int := extract(hour from now() at time zone 'Europe/Madrid');
begin
  begin
    if new.kind <> 'scored' or new.finished_at is null or old.finished_at is not null or coalesce(new.score, 0) <= 0 then return new; end if;
    if h between 1 and 8 or exists (select 1 from players where id = new.player_id and hidden) then return new; end if;
    select * into d from days where day = new.day and day = tp_today() and counts;
    if not found then return new; end if;
    -- mejor marca de los demás, y la mía antes de esta partida
    select max(a.score) into top from attempts a join players p on p.id = a.player_id and not p.hidden
      where a.day = new.day and a.slot = new.slot and a.kind = 'scored' and a.player_id <> new.player_id;
    select coalesce(max(score), -1) into mine from attempts where day = new.day and slot = new.slot and kind = 'scored' and player_id = new.player_id and id <> new.id;
    if coalesce(top, 0) <= 0 or new.score <= top or mine > top then return new; end if;
    game := case when new.slot = 2 then coalesce(d.title2, 'el juego extra') else d.title end;
    select jsonb_agg(jsonb_build_object('player_id', x.player_id, 'title', '😱 ¡Te han quitado el primer puesto!', 'url', '/', 'tag', 'pique-' || new.slot,
        'body', 'Alguien acaba de superarte en ' || game || '. ' || case when x.used < tp_tries(x.player_id, d.day, new.slot) then '¡Aún te quedan intentos para recuperarlo!' else 'Ya no te quedan intentos: a por el siguiente.' end))
      into msgs
      from (select a.player_id, count(*) as used, max(a.score) as best from attempts a join players p on p.id = a.player_id and not p.hidden
            where a.day = new.day and a.slot = new.slot and a.kind = 'scored' and a.player_id <> new.player_id group by a.player_id) x
      where x.best = top;
    if msgs is not null then
      perform net.http_post(url := 'https://rjjfeqijmxgwfekjopkp.supabase.co/functions/v1/avisar',
        headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', (select value from app_config where key = 'cron_secret')),
        body := jsonb_build_object('msgs', msgs), timeout_milliseconds := 60000);
    end if;
  exception when others then raise warning 'tp_pique: %', sqlerrm;
  end;
  return new;
end $$;
revoke all on function tp_pique() from public, anon, authenticated;
drop trigger if exists tp_pique on attempts;
create trigger tp_pique after update of finished_at on attempts for each row execute function tp_pique();
