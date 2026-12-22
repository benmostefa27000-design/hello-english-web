/* Hors ligne : tous les fichiers de l'appli sont gardÃ©s en cache.
   Changer VERSION Ã  chaque mise Ã  jour pour que les tablettes la rÃ©cupÃ¨rent. */
const VERSION = 'he-web-12';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png',
  'css/app.css', 'css/world.css', 'fonts/nunito-latin-wght-normal.woff2', 'fonts/nunito-latin-ext-wght-normal.woff2',
  'js/data.js', 'js/android.js', 'js/store.js', 'js/sync-config.js', 'js/sync.js', 'js/audio-index.js', 'js/audio.js', 'js/emoji-index.js', 'js/emoji3d.js', 'js/ui.js', 'js/games.js', 'js/lessons.js', 'js/screens.js', 'js/talks.js', 'js/world-data.js', 'js/world.js', 'js/world-host.js', 'js/guided.js', 'js/app.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES).then(() => images(c)))); self.skipWaiting(); });
// images 3D et photos d'animaux : une image manquante ne bloque pas la mise a jour
async function images(c) {
  const txt = async f => (await c.match(f)).text();
  const emoji = [...(await txt('js/emoji-index.js')).matchAll(/"([0-9a-f-]+)"/g)].map(m => `emoji/${m[1]}.webp`);
  const world = [...(await txt('js/world-data.js')).matchAll(/"([a-z]+)": \{"w"/g)].map(m => `world/${m[1]}.webp`);
  const all = [...emoji, ...world, ...['bg_farm', 'bg_safari', 'bg_forest', 'th_farm', 'th_safari', 'th_forest', 'pano_safari'].map(n => `world/${n}.webp`)];
  for (let i = 0; i < all.length; i += 12) await Promise.allSettled(all.slice(i, i + 12).map(u => c.add(u)));
}
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  // rÃ©seau d'abord (pour les mises Ã  jour), cache si hors ligne
  e.respondWith(fetch(e.request).then(r => {
    const copy = r.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
