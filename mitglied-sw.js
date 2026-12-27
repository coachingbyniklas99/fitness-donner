/* Dienst-Worker des Mitgliederbereichs: zeigt Mitteilungen an und eine Hinweisseite, wenn das Netz oder der Server fehlt.
   Er speichert keine Seiten und keine Kundendaten. */
var OFFLINE = '<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
  + '<title>Keine Verbindung</title><style>body{margin:0;min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;'
  + 'background:#15171C;color:#ECE9E2;font:17px/1.5 system-ui,sans-serif;text-align:center;padding:24px;box-sizing:border-box}h1{font-size:26px;margin:0 0 8px}'
  + 'p{margin:0 0 26px;color:#C9CBD0;max-width:32ch}button{font:inherit;font-weight:700;background:#EFB92E;color:#15171C;border:0;padding:14px 28px;min-height:48px}</style></head>'
  + '<body><h1>Keine Verbindung</h1><p>Pr\u00fcf kurz dein Internet und versuch es dann noch einmal.</p>'
  + '<button type="button" onclick="location.reload()">Erneut versuchen</button></body></html>';
function hinweis() { return new Response(OFFLINE, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } }); }

self.addEventListener('fetch', function (e) {
  if (e.request.mode !== 'navigate' || e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then(function (r) { return r.status >= 500 ? hinweis() : r; }, hinweis));
});

self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });

self.addEventListener('push', function (e) {
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Fitness Donner', {
    body: d.body || '',
    icon: '/icon-192.png',
    badge: '/badge-96.png',
    data: { url: d.url || '/mitglied.html' }
  }));
});

self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var url = (e.notification.data && e.notification.data.url) || '/mitglied.html';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      if (c.url.indexOf('/mitglied') !== -1 && 'focus' in c) {
        if ('navigate' in c) return c.navigate(url).then(function (x) { return (x || c).focus(); }).catch(function () { return c.focus(); });
        return c.focus();
      }
    }
    return self.clients.openWindow(url);
  }));
});
