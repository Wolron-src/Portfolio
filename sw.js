// Service worker : toujours servir la dernière version publiée du site.
// GitHub Pages autorise le navigateur à garder les fichiers 10 min en cache : sans ce script,
// un simple rechargement peut afficher d'anciens JS/CSS après une publication.
// Stratégie « réseau d'abord » avec revalidation (cache: 'no-cache') : le navigateur demande
// au serveur si le fichier a changé (réponse 304 de quelques octets s'il est identique).
// Copie de secours en cache local uniquement pour un usage hors ligne.
const CACHE = 'gj-portfolio-v1';
const HANDLED = new Set(['document', 'script', 'style', 'image', 'font', 'manifest', '']);

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;           // API GitHub, polices externes… : non concernés
  if (!HANDLED.has(req.destination)) return;                  // vidéos, audio, PDF intégrés : comportement normal
  if (req.headers.has('range')) return;                       // lecture partielle (médias)

  event.respondWith((async () => {
    try {
      const fresh = req.mode === 'navigate'
        ? await fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' })
        : await fetch(req, { cache: 'no-cache' });
      if (fresh.ok && (req.mode === 'navigate' || ['script', 'style'].includes(req.destination))) {
        const copy = fresh.clone();
        caches.open(CACHE).then((c) => c.put(req.mode === 'navigate' ? req.url : req, copy)).catch(() => {});
      }
      return fresh;
    } catch (err) {
      const cached = await caches.match(req.mode === 'navigate' ? req.url : req);
      if (cached) return cached;
      throw err;
    }
  })());
});
