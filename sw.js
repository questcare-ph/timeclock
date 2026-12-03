// Service worker: lets the attendance page open without internet
const CACHE = 'attendance-v1';
const FILES = ['./', './index.html', './logo.png'];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => Promise.all(FILES.map(f => c.add(f).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Network first (so updates show right away), cache if offline or very slow
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(new Promise(resolve => {
    let done = false;
    const finish = res => { if (!done && res) { done = true; resolve(res); } };
    const fromCache = () => caches.match(req, { ignoreSearch: true })
      .then(m => m || caches.match('./index.html'));
    const timer = setTimeout(() => fromCache().then(finish), 4000);
    fetch(req).then(res => {
      clearTimeout(timer);
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(req, copy));
      finish(res);
    }).catch(() => {
      clearTimeout(timer);
      fromCache().then(m => { if (m) finish(m); else if (!done) { done = true; resolve(Response.error()); } });
    });
  }));
});
