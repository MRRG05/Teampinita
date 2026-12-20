import { VAPID_PUBLIC } from './api'

function urlB64(b64) {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4)
  const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from([...raw].map(c => c.charCodeAt(0)))
}
export const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
export const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent)
export const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true

export async function enablePush(A) {
  if (!pushSupported()) throw new Error(isIOS() && !isStandalone()
    ? 'En iPhone primero añade la app a la pantalla de inicio (Compartir → Añadir a pantalla de inicio) y ábrela desde ahí.'
    : 'Este navegador no admite avisos.')
  const perm = await Notification.requestPermission()
  if (perm !== 'granted') throw new Error('No has dado permiso para los avisos.')
  const reg = await navigator.serviceWorker.ready
  let sub = await reg.pushManager.getSubscription()
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlB64(VAPID_PUBLIC) })
  await A.savePush(sub.toJSON())
  return true
}
