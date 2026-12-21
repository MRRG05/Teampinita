// Caras redondas del grupo e imágenes SVG para juegos en canvas. Cada una se pinta una sola vez a su tamaño en un canvas
// propio: redibujar un SVG en cada fotograma es lo que hacía caer los FPS en el móvil.
import { bustSrc } from './paulaArt'

export function makeFaces(dpr) {
  const imgs = {}, done = new Map(), sheets = new WeakMap()
  const load = (k, mood) => { const id = k + mood; if (!imgs[id]) { imgs[id] = new Image(); imgs[id].src = bustSrc(k, mood) } return imgs[id] }
  const paint = (w, h, fn) => { const c = document.createElement('canvas'); c.width = Math.ceil(w * dpr); c.height = Math.ceil(h * dpr); const g = c.getContext('2d'); g.scale(dpr, dpr); fn(g); return c }
  return {
    preload: (who, moods = ['happy']) => who.forEach((k) => moods.forEach((m) => load(k, m))),
    // cara en un círculo; fuera del radio de dibujo r se escala, así un "pop" no crea canvas nuevos
    face(ctx, k, x, y, r, { mood = 'happy', ring = '#fff', back = '#ffe9c4', at = r } = {}) {
      const id = `${k}|${mood}|${at}|${ring}|${back}`; let c = done.get(id)
      if (!c) {
        const im = load(k, mood); if (!im.complete || !im.naturalWidth) return false
        const S = at * 2 + 4
        c = paint(S, S, (g) => {
          g.translate(S / 2, S / 2); g.fillStyle = back; g.beginPath(); g.arc(0, 0, at, 0, 6.2832); g.fill()
          g.save(); g.beginPath(); g.arc(0, 0, at - 0.6, 0, 6.2832); g.clip(); g.drawImage(im, -at * 1.12, -at * 1.05, at * 2.24, at * 2.24); g.restore()
          g.strokeStyle = ring; g.lineWidth = Math.max(1.4, at * 0.11); g.beginPath(); g.arc(0, 0, at, 0, 6.2832); g.stroke()
        })
        done.set(id, c)
      }
      const s = (at * 2 + 4) * r / at; ctx.drawImage(c, x - s / 2, y - s / 2, s, s)
      return true
    },
    // imagen SVG ya cargada → canvas de w×h; mientras no está lista devuelve null
    sheet(img, w, h) {
      if (!img || !img.complete || !img.naturalWidth) return null
      let c = sheets.get(img); if (!c || c.w !== w) { c = paint(w, h, (g) => g.drawImage(img, 0, 0, w, h)); c.w = w; sheets.set(img, c) }
      return c
    },
  }
}
