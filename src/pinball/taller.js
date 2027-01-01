// La mesa pintada. Hay una sola para la portada y las partidas, que va cambiando de sitio: así la máquina no se vuelve a montar cada vez.
// En 3D si el aparato puede con ella, bajándole la calidad si va justo; si no puede, la mesa plana de siempre.
import { lee as leeBola, tipoDe } from './bolas.js'
import { Pintor } from './pinta.js'

const CLAVE = 'tp_pb3d', DIAS = 3 * 864e5 // lo que se aprende de cada aparato se guarda unos días
const lee = () => { try { const [n, t] = localStorage.getItem(CLAVE).split('|').map(Number); return Date.now() - t < DIAS ? n : 2 } catch { return 2 } }
const guarda = (n) => { try { localStorage.setItem(CLAVE, `${n}|${Date.now()}`) } catch { /* sin almacenamiento */ } }

export class Taller {
  constructor(caras, quieto) { this.caras = caras; this.quieto = quieto; this.bola = tipoDe(leeBola()); this.p = null; this.cv = null; this.caja = null; this.nuevo = null; this.olvida(); this.listo = this.abre() }
  olvida() { this.l = []; this.s = this.malas = 0; this.calma = 1.5; this.prueba = null }
  async abre() {
    const n = lee()
    if (n >= 0) try {
      const { Pintor3D, hayWebGL } = await import('./tres/escena.js')
      if (hayWebGL()) {
        const cv = document.createElement('canvas'), p = new Pintor3D(cv, this.caras, this.quieto); p.calidad = n; await p.listo()
        if (this.cerrado) return p.libera()
        cv.addEventListener('webglcontextlost', () => { clearTimeout(this.tm); this.tm = setTimeout(() => this.p === p && !this.cerrado && this.plana(), 1800) }); cv.addEventListener('webglcontextrestored', () => clearTimeout(this.tm)) // si el móvil le quita la memoria y no se la devuelve
        return this.estrena(cv, p, true)
      }
    } catch (e) { console.warn('Piñaball sin 3D:', e?.message) }
    if (!this.cerrado) await this.plana()
  }
  async plana() { const cv = document.createElement('canvas'), p = new Pintor(cv, this.caras, this.quieto); await p.listo(); if (!this.cerrado) this.estrena(cv, p, false) }
  estrena(cv, p, en3d) { const v = this.p; this.cv?.remove(); this.cv = cv; this.p = p; p.tipo = this.bola; this.en3d = en3d; if (this.caja) this.caja.append(cv); this.mide(); this.nuevo?.(p); v?.libera?.() }
  // de la portada a la partida y vuelta: se lleva el lienzo y empieza de limpio
  coloca(caja, medidas, nuevo) { this.caja = caja; this.medidas = medidas; this.nuevo = nuevo; this.olvida(); if (this.p) { caja.append(this.cv); this.p.limpia?.(); this.p.libre = null; this.p.quieta = false; this.mide(); nuevo?.(this.p) } }
  cambiaBola(k) { this.bola = tipoDe(k); if (this.p) this.p.tipo = this.bola }
  quita(caja) { if (this.caja === caja) { this.caja = this.nuevo = null; this.cv?.remove() } }
  mide() { if (this.p && this.caja?.clientWidth) this.p.medida(...this.medidas(this.en3d)) }
  ritmo(ms) { // milisegundos de cada imagen: se mira la mediana de un rato, que un tirón suelto no dice nada
    if (!this.en3d || window.__pbVer) return
    if (this.calma > 0) { this.calma -= ms / 1000; return }
    this.l.push(ms); this.s += ms; if (this.l.length < 45 && (this.l.length < 6 || this.s < 2500)) return
    const m = (this.va = this.l.sort((a, b) => a - b)[this.l.length >> 1]), a = this.prueba; this.l = []; this.s = 0; this.prueba = null
    if (m > 46 && !this.p.calidad && ++this.malas > (m > 150 ? 0 : 2)) { guarda(-1); this.plana(); return }
    if (m > 150) { this.cambia(0); return } // no puede ni de lejos: a lo más bajo, y si sigue igual, la plana
    if (a && m > a.m * 0.85 && m < 46) { this.cambia(a.de); this.tope = true } // bajarla no ha servido: es el aparato, que va a 30 por segundo para ahorrar batería
    else if (m > 23 && this.p.calidad && (!this.tope || m > 46)) { this.prueba = { de: this.p.calidad, m }; this.cambia(this.p.calidad - 1) }
  }
  cambia(n) { this.p.calidad = n; guarda(n); this.mide(); this.calma = 0.6 }
  cierra() { this.cerrado = true; clearTimeout(this.tm); this.cv?.remove(); this.p?.libera?.(); this.p = null }
}
