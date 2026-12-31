import { useSyncExternalStore } from 'react'

// Lo que lleva puesto cada uno (tienda del casino) y la broma que le hayan plantado: { Mabel: { gorro, marco, titulo, muro, broma, y las piezas de su muñeco (muneco.js) } }.
// Vive aquí para que cualquier cara de la app salga vestida sin pasar datos de pantalla en pantalla.
let looks = {}
const subs = new Set()
export function setLooks(l) { looks = l || {}; subs.forEach((f) => f()) }
export const useLook = (name) => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => looks[name])
export const useLooks = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => looks)
export const lookDe = (name) => looks[name]
export const todosLooks = () => looks
export const bromaDe = (look) => (look?.broma && new Date(look.broma.hasta) > Date.now() ? look.broma : null)
