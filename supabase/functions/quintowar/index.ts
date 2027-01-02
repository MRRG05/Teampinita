// Resuelve los turnos de QuintoWar. La llama la base de datos (qw_reloj, con la cabecera x-cron-secret) cuando se cumple la hora.
// Las reglas son las mismas que usa la app: motor.js sale de src/zonas/servidor.js con «npm run motor:quintowar». No se edita a mano.
import { estrena, juega } from "./motor.js";

const URL = Deno.env.get("SUPABASE_URL")!, KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
async function rpc(fn: string, args: Record<string, unknown>) {
  const r = await fetch(`${URL}/rest/v1/rpc/${fn}`, { method: "POST", headers: { "Content-Type": "application/json", apikey: KEY, Authorization: `Bearer ${KEY}` }, body: JSON.stringify(args) });
  if (!r.ok) throw new Error(`${fn}: ${r.status} ${(await r.text()).slice(0, 200)}`);
  return r.json();
}
Deno.serve(async (req) => {
  const p_secreto = req.headers.get("x-cron-secret");
  if (!p_secreto) return new Response("forbidden", { status: 403 });
  try {
    const p = await rpc("qw_pendiente", { p_secreto });
    let ok = false;
    if (p.que === "estrena") {
      const x = estrena(p.jugadores);
      ok = await rpc("qw_estrena", { p_secreto, p_s: x.s, p_vistas: x.vistas, p_gente: x.gente, p_lideres: x.lideres });
    } else if (p.que === "juega") {
      const x = juega(p.s, p.ordenes, p.ap, p.vistas);
      ok = await rpc("qw_guarda", { p_secreto, p_partida: p.id, p_turno: p.turno, p_s: x.s, p_vistas: x.vistas, p_planes: x.planes, p_r: x.r, p_lideres: x.lideres });
    }
    return new Response(JSON.stringify({ que: p.que, turno: p.turno, ok }), { headers: { "Content-Type": "application/json" } });
  } catch (e) {
    console.error(e);
    return new Response(String((e as Error).message), { status: 500 });
  }
});
