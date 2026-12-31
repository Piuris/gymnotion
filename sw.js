/* GymNotion — cache offline */
/* Ao publicar, suba este número e o ?v= de index.html juntos. */
const VERSAO = '57';
const CACHE = 'gymnotion-v' + VERSAO;

const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest?v=3',
  './css/style.css?v=' + VERSAO,
  './js/exercises.js?v=' + VERSAO,
  './js/bonecos.js?v=' + VERSAO,
  './js/movimentos.js?v=' + VERSAO,
  './js/firebase-config.js?v=' + VERSAO,
  './js/store.js?v=' + VERSAO,
  './js/cloud.js?v=' + VERSAO,
  './js/progressao.js?v=' + VERSAO,
  './js/ui.js?v=' + VERSAO,
  './js/paineis.js?v=' + VERSAO,
  './js/app.js?v=' + VERSAO,
  './icons/icon-180.png?v=3',
  './icons/icon-192.png?v=3',
  './icons/icon-512.webp?v=3',
];

/* Cada recurso é guardado por conta própria: com addAll(), um único arquivo
   que falhe descarta o lote inteiro e o app fica sem nada em cache. */
self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const falhas = [];
    await Promise.all(ASSETS.map(async (url) => {
      try {
        const res = await fetch(new Request(url, { cache: 'reload' }));
        if (!res.ok) throw new Error('HTTP ' + res.status);
        await cache.put(url, res);
      } catch (err) {
        falhas.push(url + ' (' + err.message + ')');
      }
    }));
    if (falhas.length) console.warn('[sw] não foi possível guardar:', falhas.join(', '));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* Rede primeiro para o próprio app, cache como reserva. O `no-cache` obriga a
   conferir com o servidor: o GitHub Pages deixa o navegador reaproveitar cada
   arquivo por 10 minutos, e logo depois de publicar isso misturava versões. */
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (new URL(req.url).origin !== self.location.origin) return;

  e.respondWith(
    fetch(req, { cache: 'no-cache' })
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        return res;
      })
      .catch(() => caches.match(req).then((r) => r || caches.match('./index.html')))
  );
});
