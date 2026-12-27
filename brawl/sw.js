// Keeps one full copy of the game, so it opens without internet. A new version gets a new name and the old copy is removed.
const NAME = 'brawl-985e88e4d3', FILES = ["./","fonts/anton.woff2","fonts/saira500.woff2","fonts/saira700.woff2","icon-192.png","icon-512.png","icon-mask.png","js/ai.js?v=985e88e4d3","js/anim.js?v=985e88e4d3","js/audio.js?v=985e88e4d3","js/body.js?v=985e88e4d3","js/config.js?v=985e88e4d3","js/data/carcino.js?v=985e88e4d3","js/data/cyto.js?v=985e88e4d3","js/data/faces.js?v=985e88e4d3","js/data/hair.js?v=985e88e4d3","js/data/light.js?v=985e88e4d3","js/data/meta.js?v=985e88e4d3","js/data/neura.js?v=985e88e4d3","js/data/teacher.js?v=985e88e4d3","js/fight.js?v=985e88e4d3","js/fighters.js?v=985e88e4d3","js/gfx.js?v=985e88e4d3","js/main.js?v=985e88e4d3","js/moves.js?v=985e88e4d3","js/net.js?v=985e88e4d3","js/progress.js?v=985e88e4d3","js/props.js?v=985e88e4d3","js/questions.js?v=985e88e4d3","js/site.js?v=985e88e4d3","js/stage.js?v=985e88e4d3","manifest.webmanifest","style.css?v=985e88e4d3","vendor/three.bundle.js?v=985e88e4d3"];
addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES)).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('brawl-') && n !== NAME).map(n => caches.delete(n)))).then(() => clients.claim())));
addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith('/brawl/')) return;
  if (e.request.mode === 'navigate') return e.respondWith(fetch(e.request).catch(() => caches.match('./', { cacheName: NAME })));
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});
