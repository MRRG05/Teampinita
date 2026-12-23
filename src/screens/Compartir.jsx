import { useEffect, useState } from 'react'
import { faceSrc } from '../caras'
import { listNames } from '../liga'
import { fmtDay } from '../util'

// Imagen del ranking (1080×1350) para mandarla por WhatsApp
const W = 1080, H = 1350, INK = '#35241a'
export const load = (src) => new Promise((ok) => { if (!src) return ok(null); const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src })
// Lienzo con lo que comparten las imágenes para mandar: tipografía, texto con borde y cajas
export function lienzo(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h
  const g = c.getContext('2d'), F = (s) => `400 ${s}px Lilita, system-ui, sans-serif`
  const txt = (t, x, y, font, fill, { align = 'center', stroke, max } = {}) => { g.font = font; g.textAlign = align; g.lineJoin = 'round'; if (stroke) { g.strokeStyle = stroke; g.lineWidth = parseInt(font.split(' ')[1]) * 0.2; g.strokeText(t, x, y, max) } g.fillStyle = fill; g.fillText(t, x, y, max) }
  const box = (x, y, w, h, r, fill) => { g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill() }
  return { c, g, F, txt, box }
}
export async function rankingImage(b) {
  const list = b.ranking, day = b.days[0]
  const [logo, , ...faces] = await Promise.all([load('/logo.svg'), document.fonts.load("400 60px 'Lilita'").catch(() => {}), ...list.map((p, i) => load(faceSrc(p.name, i < 5 ? 'happy' : 'idle')))])
  const { c, g, F, txt, box } = lienzo(W, H)
  const face = (i, x, y, s) => { // cuadrado s×s con el pie en y
    if (faces[i]) g.drawImage(faces[i], x - s / 2, y - s, s, s); else txt(list[i].emoji, x, y - s * 0.25, `${s * 0.6}px system-ui`, '#000')
  }
  // fondo
  const bg = g.createRadialGradient(W * 0.3, 0, 60, W * 0.4, H * 0.4, H); bg.addColorStop(0, '#cf2440'); bg.addColorStop(0.5, '#8a1226'); bg.addColorStop(1, '#4d0913'); g.fillStyle = bg; g.fillRect(0, 0, W, H)
  g.save(); g.translate(W / 2, 560); g.fillStyle = 'rgba(255,212,90,.10)'; for (let i = 0; i < 16; i++) { g.rotate(Math.PI / 8); g.beginPath(); g.moveTo(0, 0); g.lineTo(1100, -100); g.lineTo(1100, 100); g.fill() } g.restore()
  g.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 110; i++) { g.beginPath(); g.arc((i * 397.3) % W, (i * 211.7) % H, 1.5 + (i % 4), 0, 7); g.fill() }
  // cabecera
  if (logo) { g.save(); g.beginPath(); g.roundRect(54, 48, 120, 120, 28); g.clip(); g.drawImage(logo, 54, 48, 120, 120); g.restore() }
  txt('Así va la liga', 200, 118, F(78), '#ffd45a', { align: 'left', stroke: '#4d0913' })
  txt(`${b.revealed_days} ${b.revealed_days === 1 ? 'jornada' : 'jornadas'} · ${fmtDay(day.day)}`, 202, 164, '700 32px system-ui, sans-serif', '#fff', { align: 'left', max: 820 })
  // podio
  const base = 700, POD = [[3, 122, 96, ['#8ccdf5', '#3d7fb5'], 180], [1, 324, 176, ['#eef2f7', '#8f9bab'], 214], [0, 540, 238, ['#ffd45a', '#c98a10'], 256], [2, 756, 140, ['#eaa266', '#a5602a'], 204], [4, 958, 78, ['#bda6fa', '#6e52bd'], 176]]
  for (const [i, x, h, [c1, c2], s] of POD) {
    const p = list[i]; if (!p?.total) continue
    face(i, x, base - h + 8, s)
    const gr = g.createLinearGradient(0, base - h, 0, base); gr.addColorStop(0, c1); gr.addColorStop(1, c2); g.fillStyle = gr; g.beginPath(); g.roundRect(x - 98, base - h, 196, h, [22, 22, 0, 0]); g.fill()
    txt(String(i + 1), x, base - h + 62, F(60), '#fff', { stroke: 'rgba(40,15,20,.45)' })
    box(x - 98, base, 196, 92, 0, '#fffaf0')
    txt(p.name.split(' ')[0], x, base + 40, F(35), INK, { max: 182 }); txt(`${p.total} pts`, x, base + 76, '800 27px system-ui, sans-serif', '#a5122c')
  }
  // el resto, en dos columnas
  const rest = list.map((p, i) => ({ p, i })).filter(({ p, i }) => i > 4 || !p.total), rows = Math.ceil(rest.length / 2), rh = Math.min(82, 420 / Math.max(1, rows))
  rest.forEach(({ p, i }, k) => {
    const x = k < rows ? 24 : W / 2 + 8, y = 826 + (k % rows) * rh, w = W / 2 - 32, h = rh - 10
    box(x, y, w, h, 20, 'rgba(255,250,240,.95)')
    txt(p.total ? `${i + 1}.º` : '—', x + 18, y + h / 2 + 12, F(33), '#a5122c', { align: 'left' })
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); face(i, x + 122, y + h + 12, h + 16); g.restore()
    txt(p.name, x + 172, y + h / 2 + 11, '800 31px system-ui, sans-serif', INK, { align: 'left', max: w - 272 }); txt(String(p.total), x + w - 20, y + h / 2 + 13, F(38), INK, { align: 'right' })
  })
  // pie
  const best = day.results.filter((r) => r.total > 0 && r.total === day.results[0].total).map((r) => r.name.split(' ')[0])
  if (best.length) txt(`🏆 La última jornada ${best.length > 1 ? 'la ganan' : 'la gana'} ${listNames(best)}`, W / 2, 1298, F(38), '#ffd45a', { max: 1020 })
  return new Promise((ok) => c.toBlob(ok, 'image/png'))
}

// make: función que dibuja la imagen; por defecto, la del ranking de b
export default function Compartir({ b, make = () => rankingImage(b), alt = 'Ranking de la liga', file: fname = `ranking-team-pinita-${b?.days[0].day}.png`, onClose }) {
  const [img, setImg] = useState(null) // la imagen se prepara antes: iPhone solo deja compartir justo al pulsar
  const [err, setErr] = useState('')
  useEffect(() => {
    let url, alive = true
    make().then((blob) => {
      if (!alive) return
      const file = new File([blob], fname, { type: 'image/png' }); url = URL.createObjectURL(blob)
      setImg({ url, file, can: !!navigator.canShare?.({ files: [file] }) })
    }).catch(() => alive && setErr('No se ha podido crear la imagen.'))
    return () => { alive = false; if (url) URL.revokeObjectURL(url) }
  }, [])
  async function share() {
    try { await navigator.share({ files: [img.file] }); onClose() }
    catch (e) { if (e.name !== 'AbortError') setErr('No se ha podido abrir el menú de compartir. Mantén pulsada la imagen para guardarla.') }
  }
  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="modal sh" onClick={(e) => e.stopPropagation()}>
        {img ? <img src={img.url} alt={alt} /> : !err && <p className="hint center">Preparando la imagen…</p>}
        {err && <div className="err">{err}</div>}
        <div className="row center">
          <button className="btn" onClick={onClose}>Cerrar</button>
          {img && (img.can ? <button className="btn primary" onClick={share}>📲 Compartir</button> : <a className="btn primary" href={img.url} download={img.file.name}>⬇️ Descargar</a>)}
        </div>
      </div>
    </div>
  )
}
