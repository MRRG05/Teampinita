import { KEY, URL } from '../api'

// Avisos al momento entre los móviles de una mesa (Supabase Realtime), sin librería y sin pasar por la base de datos.
// El servidor avisa de que hay jugada nueva («v») y los móviles se mandan reacciones («r»). Si se corta, se vuelve a conectar solo; mientras tanto, la mesa pregunta cada poco.
export function abreCanal(nombre, { alAvisar, alCambiar }) {
  const topic = `realtime:${nombre}`
  let ws = null, ref = 0, late = null, otra = null, intento = 0, fin = false, dentro = false
  const manda = (t, event, payload) => { if (ws?.readyState === 1) ws.send(JSON.stringify({ topic: t, event, payload, ref: String(++ref), join_ref: '1' })) }
  const pon = (x) => { if (dentro !== x) { dentro = x; alCambiar?.(x) } }
  const suelta = () => { clearInterval(late); clearTimeout(otra); pon(false) }
  function conecta() {
    if (fin) return
    let w
    try { w = ws = new WebSocket(`${URL.replace(/^http/, 'ws')}/realtime/v1/websocket?apikey=${KEY}&vsn=1.0.0`) } catch { return }
    let vivo = true
    w.onopen = () => {
      manda(topic, 'phx_join', { config: { broadcast: { self: false, ack: false }, presence: { key: '' }, private: false } })
      late = setInterval(() => { if (!vivo) return w.close(); vivo = false; manda('phoenix', 'heartbeat', {}) }, 20000)
    }
    w.onmessage = (m) => {
      vivo = true
      let d; try { d = JSON.parse(m.data) } catch { return }
      if (d.topic === topic && d.event === 'phx_reply' && !dentro) { if (d.payload?.status === 'ok') { intento = 0; pon(true) } else w.close() }
      else if (d.topic === topic && d.event === 'broadcast') alAvisar(d.payload.event, d.payload.payload)
      else if (d.topic === topic && (d.event === 'phx_close' || d.event === 'phx_error')) w.close()
    }
    w.onclose = () => { if (ws !== w) return; suelta(); if (!fin) otra = setTimeout(conecta, Math.min(15000, 800 * 2 ** intento++) * (0.7 + Math.random() * 0.6)) }
  }
  const vuelve = () => { if (document.visibilityState === 'visible' && !fin && !(ws?.readyState <= 1)) { clearTimeout(otra); intento = 0; conecta() } }
  document.addEventListener('visibilitychange', vuelve)
  conecta()
  return {
    di: (event, payload) => manda(topic, 'broadcast', { type: 'broadcast', event, payload }),
    cierra: () => { fin = true; document.removeEventListener('visibilitychange', vuelve); clearInterval(late); clearTimeout(otra); ws?.close() },
  }
}
