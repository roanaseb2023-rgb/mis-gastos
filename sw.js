// Permite abrir Mis Gastos sin conexión. Debe estar en la misma carpeta que index.html.
// No toca tus gastos: esos viven en localStorage.
const CACHE = 'mis-gastos-v1';
const CDN = 'https://cdn.jsdelivr.net/';
// Mismas versiones que en index.html.
const LIBS = [
  CDN + 'npm/@tailwindcss/browser@4.3.5/dist/index.global.js',
  CDN + 'npm/chart.js@4.6.4/dist/chart.umd.min.js',
];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll([new Request('./', { cache: 'no-cache' }), ...LIBS])));
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('mis-gastos-') && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

async function refresh(key, request) {
  const res = await fetch(request);
  if (res.ok) await (await caches.open(CACHE)).put(key, res.clone());
  return res;
}

self.addEventListener('fetch', e => {
  const { request } = e;
  if (request.method !== 'GET') return;

  // La página: abre al instante la copia guardada y busca la versión nueva para la próxima vez.
  if (request.mode === 'navigate') {
    const fresh = refresh('./', new Request('./', { cache: 'no-cache' }));
    e.waitUntil(fresh.catch(() => {}));
    e.respondWith(caches.match('./').then(hit => hit || fresh));
    return;
  }
  // Las librerías llevan la versión en la dirección: nunca cambian.
  if (request.url.startsWith(CDN)) {
    e.respondWith(caches.match(request.url).then(hit => hit || refresh(request.url, request.url)));
  }
});
