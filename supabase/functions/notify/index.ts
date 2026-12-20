// Envía avisos push. Lo llama pg_cron con la cabecera x-cron-secret.
// kind: "morning" (nuevo juego + resultados), "reminder" (a quien no ha jugado hoy), "final" (resultados finales del 26)
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

Deno.serve(async (req) => {
  const { data: cfg } = await sb.from("app_config").select("key,value");
  const conf = Object.fromEntries((cfg ?? []).map((r) => [r.key, r.value]));
  if (!conf.cron_secret || req.headers.get("x-cron-secret") !== conf.cron_secret) {
    return new Response("forbidden", { status: 403 });
  }
  webpush.setVapidDetails("mailto:noreply@example.com", conf.vapid_public, conf.vapid_private);
  const { kind = "morning" } = await req.json().catch(() => ({}));

  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Madrid" });
  const { data: day } = await sb.from("days").select("*").eq("day", today).maybeSingle();
  const { data: subs } = await sb.from("push_subs").select("endpoint,player_id,sub");
  let targets = subs ?? [];
  let payload: Record<string, string> | null = null;

  if (kind === "morning") {
    if (day) {
      const ded = day.honoree ? ` · dedicado a ${day.honoree}` : "";
      payload = { title: `🎮 Nuevo juego: ${day.title}`, body: `Ya puedes jugar${ded}. ¡Y mira cómo va el ranking de ayer! 🏆`, url: "/", tag: "morning" };
    } else {
      payload = { title: "🏆 Ranking actualizado", body: "Ya están los resultados de ayer.", url: "/?tab=ranking", tag: "morning" };
    }
  } else if (kind === "reminder") {
    if (!day) return new Response("no day");
    const { data: played } = await sb.from("attempts").select("player_id").eq("day", today).eq("kind", "scored");
    const done = new Set((played ?? []).map((r) => r.player_id));
    targets = targets.filter((s) => !done.has(s.player_id));
    payload = { title: "⏰ ¡Que no se te pase!", body: `Aún no has jugado a ${day.title}. Si no juegas hoy, 0 puntos 😱`, url: "/", tag: "reminder" };
  } else if (kind === "final") {
    payload = { title: "🏆 ¡RESULTADOS FINALES!", body: "Ya se sabe quién se lleva los regalos. Abre el ranking 🎁", url: "/?tab=ranking", tag: "final" };
  }
  if (!payload) return new Response("nothing");

  let sent = 0, gone = 0;
  await Promise.all(targets.map(async (s) => {
    try { await webpush.sendNotification(s.sub, JSON.stringify(payload)); sent++; }
    catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) { gone++; await sb.from("push_subs").delete().eq("endpoint", s.endpoint); }
    }
  }));
  return new Response(JSON.stringify({ kind, sent, gone, total: targets.length }), { headers: { "Content-Type": "application/json" } });
});
