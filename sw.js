// SyllabusPal Service Worker for PWA install, mobile reminders & live timer notifications
self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

async function notifyClients(msg, focusWindow, fallbackUrl) {
  const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  for (const client of clients) {
    try { client.postMessage(msg); } catch (e) {}
  }
  if (focusWindow) {
    for (const client of clients) {
      if ('focus' in client) return client.focus();
    }
    if (self.clients.openWindow) return self.clients.openWindow(fallbackUrl || './');
  }
}

self.addEventListener('notificationclick', (event) => {
  const act = event.action || '';
  const data = event.notification.data || {};
  const target = data.url || './';

  if (act === 'timer-dismiss') {
    event.notification.close();
    return;
  }
  if (act === 'timer-stop') {
    event.notification.close();
    event.waitUntil(notifyClients({ type: 'TIMER_ACTION', action: 'stop' }, false, target));
    return;
  }
  if (act === 'timer-pause' || act === 'timer-resume' || act === 'timer-plus1') {
    const cmd = act.replace('timer-', '');
    event.waitUntil(notifyClients({ type: 'TIMER_ACTION', action: cmd }, false, target));
    return;
  }

  // Tapping the notification body opens/focuses SyllabusPal
  if (event.notification.tag !== 'syllabuspal-timer') {
    event.notification.close();
  }
  event.waitUntil(
    notifyClients(data.view ? { type: 'OPEN_VIEW', view: data.view } : { type: 'PING' }, true, target)
  );
});

// Required pass-through fetch handler so Android Chrome enables PWA install
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(fetch(event.request));
});
