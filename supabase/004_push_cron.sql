create extension if not exists pg_cron;
create extension if not exists pg_net;
create or replace function tp_notify(p_kind text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform net.http_post(
    url := 'https://rjjfeqijmxgwfekjopkp.supabase.co/functions/v1/notify',
    headers := jsonb_build_object('Content-Type','application/json','x-cron-secret',(select value from app_config where key='cron_secret')),
    body := jsonb_build_object('kind', p_kind));
end $$;
revoke all on function tp_notify(text) from public, anon, authenticated;
select cron.schedule('tp-morning', '1 23 20-25 12 *', $$select tp_notify('morning')$$);
select cron.schedule('tp-reminder', '0 19 21-25 12 *', $$select tp_notify('reminder')$$);
select cron.schedule('tp-reminder-26', '0 9 26 12 *', $$select tp_notify('reminder')$$);
select cron.schedule('tp-final', '1 12 26 12 *', $$select tp_notify('final')$$);
