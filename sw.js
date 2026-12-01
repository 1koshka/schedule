// Офлайн и быстрый запуск. Меняйте VERSION при каждом обновлении файлов приложения.
//
// Стратегия: приложение стартует из кэша текущей версии — мгновенно и без сети.
// Новая версия ставится целиком: браузер замечает изменённый sw.js, новый воркер
// скачивает все файлы мимо HTTP-кэша в отдельный кэш и только потом заменяет старый.
// Поэтому файлы разных версий никогда не смешиваются.
const VERSION = 'smena-v30';
const SHELL = ['./', 'index.html', 'style.css', 'app.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(VERSION)
      .then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.searchParams.has('check')) return; // проверка версии — всегда напрямую в сеть
  const own = url.origin === location.origin;

  e.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const hit = await cache.match(req, { ignoreSearch: own });
    if (hit) return hit;
    try {
      // своего файла нет в кэше — берём из сети мимо HTTP-кэша и запоминаем
      const res = await fetch(own ? new Request(req.url, { cache: 'no-cache' }) : req);
      if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone());
      return res;
    } catch (err) {
      const any = await caches.match(req, { ignoreSearch: true });
      if (any) return any;
      if (req.mode === 'navigate') return (await cache.match('index.html')) || Response.error();
      return Response.error();
    }
  })());
});
