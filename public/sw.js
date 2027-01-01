// Service worker: permite instalar la app y recibir avisos.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))
self.addEventListener('fetch', () => {})

self.addEventListener('push', (e) => {
  let d = {}
  try { d = e.data.json() } catch { d = { title: 'Team Piñita', body: e.data ? e.data.text() : '' } }
  e.waitUntil(self.registration.showNotification(d.title || 'Team Piñita', {
    body: d.body || '', icon: '/icon2-192.png', badge: '/badge-96.png', data: { url: d.url || '/' }, tag: d.tag || 'tp',
  }))
})

self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  const url = e.notification.data?.url || '/'
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    // Con la app ya abierta decide ella adónde ir: navegar desde aquí la recargaría y cortaría la partida en curso
    for (const c of list) { if ('focus' in c) { c.postMessage({ type: 'abrir', url }); return c.focus() } }
    return self.clients.openWindow(url)
  }))
})
