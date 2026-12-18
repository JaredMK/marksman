// Turkey Bowl '94: the service worker exists only to show "it's your move" notifications for games by turns.
// The push carries no text (see analysis/ONLINE.md), so the message is a fixed one; a tap opens Your games.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => e.waitUntil(self.registration.showNotification("Turkey Bowl '94", { body: 'News from the backyard: one of your games is waiting.', tag: 'turkeybowl', renotify: true })));
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(all => {
    const open = all.find(c => c.url.startsWith(self.registration.scope));
    if (!open) return self.clients.openWindow(self.registration.scope + '?games=1');
    open.postMessage({ type: 'open-games' });
    return open.focus();
  }));
});
