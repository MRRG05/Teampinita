// La mesa pintada. Hay una sola para la portada y las partidas, que va cambiando de sitio: así la máquina no se vuelve a montar cada vez.
// Cada cual elige 2D o 3D. En 3D, tan nítida como aguante el aparato; si no puede con ella, la plana.
import { lee as leeBola, tipoDe } from './bolas.js'
import { Pintor } from './pinta.js'

// Nitidez: puntos de dibujo por cada punto de la web. Se empieza en 2 y se va subiendo hasta la de la pantalla si el aparato va suelto, o bajando si va justo; 0 es lo mínimo, sin reflejos.
// Lo aprendido se guarda unos días, pero nunca es para siempre: en cuanto el aparato respira, vuelve a subir.
const PASOS = [1, 1.25, 1.5, 1.75, 2, 2.5, 3], CLAVE = 'tp_pb3n', DIA = 864e5
export const pantalla = () => Math.max(1, Math.min(3, window.devicePixelRatio || 1))
const pasos = () => { const t = pantalla(); return [...PASOS.filter((x) => x < t * 0.92), t] }
const lee = () => { try { const [n, t, fijo] = localStorage.getItem(CLAVE).split('|').map(Number); if (Date.now() - t < (n < 0 ? DIA / 2 : DIA * 3)) return [Math.min(n, pantalla()), !!fijo] } catch { /* la primera vez, o sin almacenamiento */ } return [Math.min(2, pantalla()), false] }

// Qué mesa quiere cada uno: la de 3D o la de 2D. Se guarda en el aparato
const MESA = 'tp_pbmesa'
export const mesaElegida = () => { try { return localStorage.getItem(MESA) === '2d' ? '2d' : '3d' } catch { return '3d' } }

// Si el móvil no aguanta la de 3D y la app se cierra de golpe, sin salirse ni pasar a otra cosa, se queda puesta esta marca: la próxima vez se abre en 2D, que va en cualquiera.
// Devuelve si ha hecho falta, para contarlo
const GOLPE = 'tp_pb3x', marca = (si) => { try { if (si) localStorage.setItem(GOLPE, 1); else localStorage.removeItem(GOLPE) } catch { /* sin almacenamiento */ } }
export const seCayo = () => { try { const se = !!localStorage.getItem(GOLPE) && mesaElegida() === '3d'; marca(false); if (se) localStorage.setItem(MESA, '2d'); return se } catch { return false } }

export class Taller {
  constructor(caras, quieto) { this.caras = caras; this.quieto = quieto; this.bola = tipoDe(leeBola()); [this.n, this.fijo] = lee(); this.tic = 99; this.espera = 0; this.castigo = 15e3; this.p = null; this.cv = null; this.caja = null; this.nuevo = null; this.turno = 0; this.modo = mesaElegida(); this.olvida(); this.vela = () => marca(!!this.tres && !this.cerrado && document.visibilityState === 'visible'); document.addEventListener('visibilitychange', this.vela); this.sale = () => marca(false); window.addEventListener('pagehide', this.sale); this.listo = this.abre() }
  olvida() { this.l = []; this.s = this.malas = this.lentas = this.bien = 0; this.calma = 1.5; this.prueba = null }
  vale(z) { return !this.cerrado && z === this.turno } // si entretanto ha cambiado de idea, lo que estaba cargando se tira
  async abre() {
    const z = ++this.turno
    if (this.modo === '3d' && this.n >= 0) try {
      const { Pintor3D, hayWebGL } = await import('./tres/escena.js')
      if (this.vale(z) && hayWebGL()) {
        this.tres = true; this.vela()
        const cv = document.createElement('canvas'), p = new Pintor3D(cv, this.caras, this.quieto); await p.listo()
        if (!this.vale(z)) return p.libera()
        cv.addEventListener('webglcontextlost', () => { clearTimeout(this.tm); this.tm = setTimeout(() => this.p === p && !this.cerrado && this.plana(), 1800) }); cv.addEventListener('webglcontextrestored', () => clearTimeout(this.tm)) // si el móvil le quita la memoria y no se la devuelve
        return this.estrena(cv, p, true)
      }
    } catch (e) { console.warn('Piñaball sin 3D:', e?.message) }
    if (this.vale(z)) await this.plana()
  }
  async plana() { const z = ++this.turno, cv = document.createElement('canvas'), p = new Pintor(cv, this.caras, this.quieto); await p.listo(); if (this.vale(z)) { this.estrena(cv, p, false); this.tres = false; this.vela() } }
  cambiaMesa(k) { // en la portada: de 2D a 3D o al revés
    if (k === this.modo) return
    this.modo = k; try { localStorage.setItem(MESA, k) } catch { /* sin almacenamiento */ }
    if (this.p && this.en3d === (k === '3d')) { this.turno++; this.avisa?.(this.en3d); return } // ya está puesta: o no le ha dado tiempo a cambiar, o era la plana
    if (k === '3d' && this.n < 0) this.n = 1 // este aparato no pudo la otra vez: si la pide, se prueba de nuevo
    this.olvida(); this.listo = this.abre()
  }
  estrena(cv, p, en3d) { const v = this.p; this.cv?.remove(); this.cv = cv; this.p = p; this.afina(); p.tipo = this.bola; this.en3d = en3d; if (this.caja) this.caja.append(cv); this.mide(); this.nuevo?.(p); v?.libera?.(); this.avisa?.(en3d) }
  // de la portada a la partida y vuelta: se lleva el lienzo y empieza de limpio
  coloca(caja, medidas, nuevo) { this.caja = caja; this.medidas = medidas; this.nuevo = nuevo; this.olvida(); if (this.p) { caja.append(this.cv); this.p.limpia?.(); this.p.libre = null; this.p.quieta = this.p.sigue = false; this.mide(); nuevo?.(this.p) } }
  cambiaBola(k) { this.bola = tipoDe(k); if (this.p) this.p.tipo = this.bola }
  quita(caja) { if (this.caja === caja) { this.caja = this.nuevo = null; this.cv?.remove() } }
  mide() { if (this.p && this.caja?.clientWidth) this.p.medida(...this.medidas(this.en3d)) }
  paso(d) { const l = pasos(), i = this.n ? l.findIndex((x) => x > this.n - 0.01) : -1, j = (this.n && i < 0 ? l.length - 1 : i) + d; return j < 0 ? 0 : l[Math.min(j, l.length - 1)] }
  // Lo que tarda cada imagen, en milisegundos: se mira la mediana de un rato, que un tirón suelto no dice nada. Devuelve si ha cambiado la nitidez, que borra el lienzo y hay que pintarlo otra vez
  ritmo(ms, jugando = true) {
    if (window.__pbVer) return false
    if (!this.en3d) { if (jugando) this.p.ritmo(ms); return false } // la plana se ajusta ella sola
    if (this.calma > 0) { this.calma -= ms / 1000; return false }
    this.l.push(ms); this.s += ms; if (this.l.length < 45 && (this.l.length < 6 || this.s < 2500)) return false
    const l = this.l.sort((a, b) => a - b), m = (this.va = l[l.length >> 1]), a = this.prueba, ya = performance.now(); this.tic = Math.min(this.tic, l[l.length >> 2]); this.l = []; this.s = 0; this.prueba = null
    const u = l.length > 20 ? l.slice(0, -2) : l, x = u.reduce((s, v) => s + v, 0) / u.length // y la media sin los dos peores, que dice cuántas imágenes se salta
    const suelto = m < 19 && x < this.tic * 1.12, fijo = this.fijo && m > 30 && m < 37, justo = m > 24 || (this.n > 2 && x > this.tic * 1.35)
    if (!this.n && m > 46) { if (++this.malas > (m > 150 ? 0 : 2)) { this.guarda(-1); this.plana() } return false }
    if (m > 150) return this.cambia(0) // no puede ni de lejos: a lo mínimo, y si sigue igual, la plana
    if (justo && !fijo) {
      if (a?.sube) { this.castiga(ya); return this.cambia(a.de) }
      if (!a && ++this.lentas < 2) return false
      const q = a || { de: this.n, m }; this.lentas = this.bien = 0; if (!a) this.castiga(ya)
      if (this.n) { this.prueba = q; return this.cambia(this.n > 2 ? 2 : this.paso(-2)) }
      if (q.de && m > q.m * 0.85) { this.fijo = true; return this.cambia(q.de) } // bajarla no ha servido de nada: es el aparato, que va a 30 por segundo para ahorrar batería
      return false
    }
    this.malas = this.lentas = 0
    if (a?.sube) { if (!suelto) { this.castiga(ya); return this.cambia(a.de) } this.guarda(this.n) }
    if (!jugando || !suelto || ya < this.espera || this.paso(1) <= this.n) { this.bien = 0; return false }
    if (++this.bien < 3) return false
    this.bien = 0; this.prueba = { sube: true, de: this.n, m }; return this.cambia(this.paso(1))
  }
  castiga(ya) { this.espera = ya + this.castigo; this.castigo = Math.min(24e4, this.castigo * 2) } // cuánto se espera para volver a probar a subirla: cada vez más
  cambia(n) { if (n === this.n) return false; this.n = n; this.afina(); if (!this.prueba?.sube) this.guarda(n); this.mide(); this.calma = 0.6; return true }
  afina() { this.p.nitidez = this.n || 1; this.p.espejo = this.n > 0 }
  guarda(n) { try { localStorage.setItem(CLAVE, `${n}|${Date.now()}|${this.fijo ? 1 : 0}`) } catch { /* sin almacenamiento */ } }
  cierra() { this.cerrado = true; this.vela(); document.removeEventListener('visibilitychange', this.vela); window.removeEventListener('pagehide', this.sale); clearTimeout(this.tm); this.cv?.remove(); this.p?.libera?.(); this.p = null }
}
