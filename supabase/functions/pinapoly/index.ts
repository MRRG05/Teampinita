// Piñapoly: aplica cada jugada de una mesa. La llama la app con { id, pin, mesa, a }; la base de datos comprueba quién es y si juega ahí.
// Las reglas son las mismas que usa la app: motor.js sale de src/mono/servidor.js con «npm run motor:pinapoly». No se edita a mano.
import { estrena, resuelve } from "./motor.js";

const URL = Deno.env.get("SUPABASE_URL")!, KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "POST, OPTIONS", "Content-Type": "application/json" };
const manda = (ruta: string, x: unknown) => fetch(`${URL}${ruta}`, { method: "POST", headers: { "Content-Type": "application/json", apikey: KEY, Authorization: `Bearer ${KEY}` }, body: JSON.stringify(x) });
class Aviso extends Error {} // lo que se le puede enseñar a quien juega
async function rpc(fn: string, args: Record<string, unknown>) {
  const r = await manda(`/rest/v1/rpc/${fn}`, args), t = await r.text(), d = t ? JSON.parse(t) : null;
  if (!r.ok) throw d?.code === "P0001" ? new Aviso(d.message) : new Error(`${fn}: ${r.status} ${t.slice(0, 200)}`);
  return d;
}
let mazos: unknown = null; // no cambian: se piden una vez
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const di = (x: unknown, status = 200) => new Response(JSON.stringify(x), { status, headers: CORS });
  try {
    const { id, pin, mesa, a } = await req.json();
    if (!a?.k) return di({ message: "Falta la jugada" }, 400);
    mazos ??= (await rpc("mn_textos", {})).mazos;
    for (let n = 0; n < 14; n++) { // si otra persona guarda a la vez, se carga otra vez y se repite. En una subasta pueden ser los ocho
      if (n) await new Promise((ok) => setTimeout(ok, Math.random() * 30 * n));
      const m = await rpc("mn_carga", { p_id: id, p_pin: pin, p_mesa: mesa }), ahora = Date.now();
      let r;
      try { r = a.k === "empieza" ? estrena(m, id, mazos, ahora) : resuelve(m, id, a, mazos, ahora); } catch (e) { throw new Aviso((e as Error).message); }
      if (!r) return di({ nada: true, now: ahora });
      const v = await rpc("mn_guarda", { p_mesa: m.id, p_v: m.v, p_estado: r.estado, p_s: r.s, p_pub: r.pub, p_ev: r.ev, p_meta: r.meta, p_ganan: r.ganan });
      if (v == null) continue;
      const aviso = manda("/realtime/v1/api/broadcast", { messages: [{ topic: m.canal, event: "v", payload: { v, ev: r.ev, S: r.pub, meta: r.meta, estado: r.estado } }] }).catch(() => {});
      // deno-lint-ignore no-explicit-any
      (globalThis as any).EdgeRuntime?.waitUntil?.(aviso);
      return di({ v, ev: r.ev, S: r.pub, meta: r.meta, estado: r.estado, now: Date.now() });
    }
    throw new Aviso("Ha jugado alguien a la vez. Prueba otra vez.");
  } catch (e) {
    if (e instanceof Aviso) return di({ message: e.message, code: "P0001" }, 400);
    console.error(e);
    return di({ message: "Error de conexión" }, 500);
  }
});
