// Envía avisos push. Lo llama pg_cron con la cabecera x-cron-secret.
// kind: "morning" (nuevo juego + resultados), "reminder" (a quien le falta algo de hoy), "hype" (al cerrarse los juegos, una hora antes de la gala), "final" (resultados finales del 2 de enero)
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

  // día de juego, que no siempre es el del calendario: desde el 24 de diciembre el siguiente se abre a las 22:00
  const { data: dia } = await sb.rpc("tp_today");
  const today = dia ?? new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Madrid" });
  const hora = (ts: string) => new Date(ts).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" });
  const { data: day } = await sb.from("days").select("*").eq("day", today).maybeSingle();
  const { data: subs } = await sb.from("push_subs").select("endpoint,player_id,sub");
  let targets = subs ?? [];
  let payload: Record<string, string> | null = null;
  let payloadFor = (_s: { player_id: number }) => payload!;

  if (kind === "morning") {
    if (day) {
      const ded = day.honoree ? ` · dedicado a ${day.honoree}` : "";
      const extra = day.game2_key && day.title2 ? ` + ${day.title2}` : "";
      payload = { title: `🎮 Nuevo juego: ${day.title}${extra}`, body: `Ya puedes jugar${ded}. ¡Y mira cómo va el ranking! 🏆`, url: "/", tag: "morning" };
    } else {
      payload = { title: "🏆 Ranking actualizado", body: "Ya están los resultados.", url: "/?tab=ranking", tag: "morning" };
    }
  } else if (kind === "reminder") {
    // Cada uno recibe lo que le falta: juego 1, juego 2 y/o trivial. Quien lo tiene todo hecho no recibe nada.
    if (!day) return new Response("no day");
    const { data: att } = await sb.from("attempts").select("player_id,slot").eq("day", today).eq("kind", "scored");
    const { data: ans } = await sb.from("answers").select("player_id").eq("day", today);
    const nTriv = Array.isArray(day.trivia) && day.trivia.length ? day.trivia.length : (day.question ? 1 : 0);
    const played = (pid: number, slot: number) => (att ?? []).some((a) => a.player_id === pid && (a.slot ?? 1) === slot);
    const answered = (pid: number) => (ans ?? []).filter((a) => a.player_id === pid).length;
    const { data: c } = await sb.rpc("tp_cierre", { p_day: day.day, p_reveal: day.reveal_at }); // hora a la que se cierra el día
    const hasta = c ? ` Tienes hasta las ${hora(c)}.` : "";
    const perPlayer = new Map<number, Record<string, string> | null>();
    for (const s of targets) {
      if (perPlayer.has(s.player_id)) continue;
      const left: string[] = [];
      if (!played(s.player_id, 1)) left.push(day.title);
      if (day.game2_key && !played(s.player_id, 2)) left.push(day.title2 || "el juego extra");
      if (nTriv && answered(s.player_id) < nTriv) left.push("el trivial");
      const list = left.length > 1 ? `${left.slice(0, -1).join(", ")} y ${left[left.length - 1]}` : left[0];
      perPlayer.set(s.player_id, !left.length ? null : !played(s.player_id, 1) && (!day.game2_key || !played(s.player_id, 2))
        ? { title: "⏰ ¡Que no se te pase!", body: `Hoy aún no has jugado. Te falta${left.length > 1 ? "n" : ""} ${list}.${hasta} Si no juegas, 0 puntos 😱`, url: "/", tag: "reminder" }
        : { title: "⏰ ¡Casi lo tienes!", body: `Te falta${left.length > 1 ? "n" : ""} ${list}.${hasta} ¡Que son puntos gratis! 🎁`, url: "/", tag: "reminder" });
    }
    targets = targets.filter((s) => perPlayer.get(s.player_id));
    payloadFor = (s) => perPlayer.get(s.player_id)!;
    payload = { title: "", body: "" };
  } else if (kind === "hype") {
    if (!day) return new Response("no day");
    // Si hay frase del día con votación (3 respuestas o más), el aviso lo dice
    const { data: frase } = await sb.from("frases").select("day").eq("day", today).eq("active", true).maybeSingle();
    const { count } = frase ? await sb.from("frase_answers").select("id", { count: "exact", head: true }).eq("day", today).not("body", "is", null) : { count: 0 };
    const body = (count ?? 0) >= 3
      ? `Los juegos están cerrados y el podio, tapado hasta la gala. Hay ${count} frases del día esperando tu voto ✍️`
      : `Los juegos de hoy están cerrados y el podio, tapado hasta las ${hora(day.reveal_at)}. Entra a ver qué viene 👀`;
    payload = { title: "🔥 Empieza la hora del hype", body, url: "/", tag: "hype" };
  } else if (kind === "final") {
    payload = { title: "🏆 ¡RESULTADOS FINALES!", body: "Ya se sabe quién se lleva los regalos. Abre el ranking 🎁", url: "/?tab=ranking", tag: "final" };
  }
  if (!payload) return new Response("nothing");

  let sent = 0, gone = 0;
  await Promise.all(targets.map(async (s) => {
    try { await webpush.sendNotification(s.sub, JSON.stringify(payloadFor(s))); sent++; }
    catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) { gone++; await sb.from("push_subs").delete().eq("endpoint", s.endpoint); }
    }
  }));
  return new Response(JSON.stringify({ kind, sent, gone, total: targets.length }), { headers: { "Content-Type": "application/json" } });
});
