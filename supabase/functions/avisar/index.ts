// Envía avisos push ya redactados: { msgs: [{ player_id, title, body, url, tag }] }. La llama la base de datos
// (cabecera x-cron-secret). Va aparte de "notify" para no tocar los avisos diarios.
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
type Msg = { player_id: number; title: string; body: string; url?: string; tag?: string };

Deno.serve(async (req) => {
  const { data: cfg } = await sb.from("app_config").select("key,value");
  const conf = Object.fromEntries((cfg ?? []).map((r) => [r.key, r.value]));
  if (!conf.cron_secret || req.headers.get("x-cron-secret") !== conf.cron_secret) return new Response("forbidden", { status: 403 });
  webpush.setVapidDetails("mailto:noreply@example.com", conf.vapid_public, conf.vapid_private);
  const { msgs = [] } = (await req.json().catch(() => ({}))) as { msgs?: Msg[] };
  if (!msgs.length) return new Response("nothing");
  const { data: subs } = await sb.from("push_subs").select("endpoint,player_id,sub").in("player_id", msgs.map((m) => m.player_id));
  let sent = 0, gone = 0;
  await Promise.all((subs ?? []).map(async (s) => {
    const m = msgs.find((x) => x.player_id === s.player_id)!;
    try { await webpush.sendNotification(s.sub, JSON.stringify({ title: m.title, body: m.body, url: m.url || "/", tag: m.tag || "tp" })); sent++; }
    catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) { gone++; await sb.from("push_subs").delete().eq("endpoint", s.endpoint); }
    }
  }));
  return new Response(JSON.stringify({ sent, gone }), { headers: { "Content-Type": "application/json" } });
});
