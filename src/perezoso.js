import { lazy } from 'react'

// Pantallas que se descargan al abrirlas. Si no llegan es que se ha publicado otra versión con la app abierta (ese archivo ya no existe) o que no hay cobertura:
// se recarga la app, como mucho una vez por minuto, y sin conexión se espera a que vuelva
export const perezoso = (trae) => lazy(() => trae().catch((e) => {
  let antes = 0
  try { antes = Number(sessionStorage.getItem('recarga')) || 0; sessionStorage.setItem('recarga', Date.now()) } catch { throw e }
  if (Date.now() - antes < 60000) throw e
  if (navigator.onLine === false) addEventListener('online', () => location.reload(), { once: true })
  else location.reload()
  return new Promise(() => {})
}))
