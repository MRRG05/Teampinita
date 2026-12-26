// De dónde salen los textos y los dibujos del barrio. En el repositorio solo está la versión de muestra: la de verdad va cifrada en
// public/qw y la llave la da el servidor (get_zonas) a quien puede entrar. El ensayo suelto la recibe por globalThis.
import maqueta from './arte/tablero.webp'
import demo from './contenidoDemo'

const F = import.meta.glob('./arte/escenas/*.webp', { eager: true, query: '?url', import: 'default' })
const sitio = { T: globalThis.ZONAS_CONTENIDO || demo, tablero: maqueta, fondos: null, fechas: null }
export const contenido = () => sitio.T
// Cuándo se juega: { empieza, acaba, horas }, o null mientras no esté decidido. Sin fechas, la app no dice ninguna
export const fechas = () => sitio.fechas
export const ponFechas = (f) => { sitio.fechas = f || null }
export const tablero = () => sitio.tablero
export const fondoDe = (d) => sitio.fondos?.[d] || (globalThis.ZONAS_ESCENAS ? `${globalThis.ZONAS_ESCENAS}${d}.webp` : F[`./arte/escenas/${d}.webp`])

let hecho = null
// Baja y descifra lo de verdad, una vez por visita. Los fondos de los combates llegan después, sin hacer esperar
export function descifra(llave) {
  return (hecho ||= (async () => {
    const k = await crypto.subtle.importKey('raw', Uint8Array.from(atob(llave), (c) => c.charCodeAt(0)), 'AES-GCM', false, ['decrypt'])
    const baja = async (n) => { const r = await fetch(`/qw/${n}.bin?v=2`); if (!r.ok) throw new Error('No se ha podido cargar QuintoWar'); const x = new Uint8Array(await r.arrayBuffer()); return crypto.subtle.decrypt({ name: 'AES-GCM', iv: x.slice(0, 12) }, k, x.slice(12)) }
    const imagen = async (n) => URL.createObjectURL(new Blob([await baja(n)], { type: 'image/webp' }))
    const [t, m] = await Promise.all([baja('contenido'), imagen('tablero')])
    sitio.T = JSON.parse(new TextDecoder().decode(t)); sitio.tablero = m; sitio.fondos = {}
    ;(async () => { for (const z of sitio.T.zonas) if (z.base == null) try { sitio.fondos[z.d] = await imagen(z.d) } catch { /* se queda el de muestra */ } })()
    return sitio.T
  })().catch((e) => { hecho = null; throw e }))
}
