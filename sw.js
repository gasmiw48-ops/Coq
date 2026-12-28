/* Le Coq : fonctionne hors ligne. La page passe d'abord par le réseau (toujours la
   dernière version), et la copie gardée sert quand il n'y a pas de réseau. */
const CACHE = 'coq-v2';
const FICHIERS = ['/', '/index.html', '/vendor/three.min.js', '/manifest.webmanifest', '/icones/icone-192.png', '/icones/icone-512.png',
  '/accueil/bande2.webp', '/accueil/haut2.webp', '/accueil/sol2.webp', '/accueil/choix-affiche2.webp', '/accueil/choix-bd2.webp', '/accueil/choix-mer.webp', '/accueil/choix-stade.webp', '/accueil/choix-panier.webp', '/accueil/choix-nuit.webp'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  if (e.request.mode === 'navigate' || u.pathname === '/' || u.pathname.endsWith('.html')) {
    e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(CACHE).then(k => k.put('/index.html', c)); return r; })
      .catch(() => caches.match('/index.html')));
    return;
  }
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(rep => {
    if (rep.ok) { const c = rep.clone(); caches.open(CACHE).then(k => k.put(e.request, c).then(() => ranger3d(k, u.pathname))); }
    return rep;
  })));
});
/* une nouvelle version d'un fichier 3D remplace l'ancienne dans la réserve du téléphone */
const nu = p => p.replace(/\.[0-9a-f]{8}(?=\.)/, '');
function ranger3d(k, chemin) {
  if (!chemin.startsWith('/3d/')) return;
  return k.keys().then(l => Promise.all(l.filter(q => { const p = new URL(q.url).pathname; return p !== chemin && p.startsWith('/3d/') && nu(p) === nu(chemin); }).map(q => k.delete(q))));
}
