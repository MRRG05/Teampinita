-- Los avisos: pg_net cortaba la llamada a la función notify a los 5 s (el aviso de las 20:00 del 22-dic se cortó al arrancar en frío).
create or replace function public.tp_notify(p_kind text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform net.http_post(
    url := 'https://rjjfeqijmxgwfekjopkp.supabase.co/functions/v1/notify',
    headers := jsonb_build_object('Content-Type','application/json','x-cron-secret',(select value from app_config where key='cron_secret')),
    body := jsonb_build_object('kind', p_kind),
    timeout_milliseconds := 60000);
end $$;
