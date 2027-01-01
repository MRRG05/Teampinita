import { faceSrc } from '../caras'
import { trofeoSrc } from './trofeoArt'
import { lienzo, load } from './Compartir'

// Imagen de la vitrina de uno (1080×1350) para mandarla por WhatsApp: nivel y sus mejores trofeos
export async function vitrinaImage(name, emoji, d) {
  const W = 1080, H = 1350
  const got = d.list.filter((t) => t.tier).sort((a, b) => (b.id === d.wear?.id) - (a.id === d.wear?.id) || b.tier - a.tier).slice(0, 9), more = d.count - got.length
  const [logo, face, , ...arts] = await Promise.all([load('/logo.svg'), load(faceSrc(name, 'happy')), document.fonts.load("400 60px 'Lilita'").catch(() => {}), ...got.map((t) => load(trofeoSrc(t.tier, t.cat)))])
  const { c, g, F, txt, box } = lienzo(W, H)
  const bg = g.createRadialGradient(W / 2, 120, 60, W / 2, 500, H); bg.addColorStop(0, '#2c8a58'); bg.addColorStop(0.55, '#125233'); bg.addColorStop(1, '#062a19'); g.fillStyle = bg; g.fillRect(0, 0, W, H)
  g.fillStyle = 'rgba(255,255,255,.45)'; for (let i = 0; i < 100; i++) { g.beginPath(); g.arc((i * 397.3) % W, (i * 211.7) % H, 1.5 + (i % 4), 0, 7); g.fill() }
  // cabecera
  if (face) g.drawImage(face, 40, 24, 300, 300); else txt(emoji, 190, 240, '190px system-ui', '#000')
  txt(name, 360, 128, F(86), '#ffd45a', { align: 'left', stroke: '#062a19', max: 560 })
  txt(d.level.name, 362, 190, F(46), '#fff', { align: 'left', max: 640 })
  txt(`⭐ ${d.stars} · ${d.count} de ${d.list.length} trofeos`, 362, 246, '800 36px system-ui, sans-serif', '#d8f3e3', { align: 'left', max: 640 })
  if (logo) { g.save(); g.beginPath(); g.roundRect(936, 40, 104, 104, 24); g.clip(); g.drawImage(logo, 936, 40, 104, 104); g.restore() }
  // vitrina
  box(36, 318, W - 72, 916, 34, '#5b2a16'); box(56, 338, W - 112, 876, 22, '#2b0d16')
  const cols = got.length <= 4 ? 2 : 3, rows = Math.ceil(got.length / cols), rh = 876 / rows, s = Math.min(250, (rh - 92) / 1.18)
  for (let r = 0; r < rows; r++) {
    const row = got.slice(r * cols, r * cols + cols), y = 338 + rh * (r + 1) - 76
    const wood = g.createLinearGradient(0, y, 0, y + 18); wood.addColorStop(0, '#b06a38'); wood.addColorStop(1, '#6d381a'); g.fillStyle = wood; g.fillRect(56, y, W - 112, 18)
    row.forEach((t, k) => {
      const w = (W - 112) / row.length, x = 56 + w * (k + 0.5)
      if (arts[r * cols + k]) g.drawImage(arts[r * cols + k], x - s / 2, y - s * 1.17, s, s * 1.18)
      txt(t.icon, x, y - s * 0.72 + s * 0.125, `${s * 0.34}px system-ui`, '#000')
      txt(t.name, x, y + 56, F(33), '#ffe9c4', { max: w - 26 })
    })
  }
  txt(more > 0 ? `y ${more} más · ¿Quién lo supera?` : '¿Quién lo supera?', W / 2, 1302, F(42), '#ffd45a', { max: 1000 })
  return new Promise((ok) => c.toBlob(ok, 'image/png'))
}
