// Generado por tools/build_sw.py
const CACHE = 'amigo-fighter-20261215184811';
const FILES = [
  "./",
  "./css/style.css",
  "./fonts/press-start-2p.woff2",
  "./icons/apple-touch-icon.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./index.html",
  "./lib/peerjs.min.js",
  "./lib/phaser.min.js",
  "./lib/qrcode.js",
  "./manifest.webmanifest",
  "./src/audio/sound.js",
  "./src/config/roster.js",
  "./src/game/AI.js",
  "./src/game/Controls.js",
  "./src/game/Fighter.js",
  "./src/game/progress.js",
  "./src/gfx/sprites.js",
  "./src/gfx/stages.js",
  "./src/main.js",
  "./src/net/Net.js",
  "./src/net/netui.js",
  "./src/scenes/Boot.js",
  "./src/scenes/Cuadro.js",
  "./src/scenes/Ending.js",
  "./src/scenes/Fight.js",
  "./src/scenes/Gallery.js",
  "./src/scenes/Intro.js",
  "./src/scenes/Mapa.js",
  "./src/scenes/Online.js",
  "./src/scenes/Opciones.js",
  "./src/scenes/Sala.js",
  "./src/scenes/Title.js",
  "./src/scenes/Versus.js",
  "./src/scenes/VersusSelect.js",
  "./src/ui.js"
];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => { if (e.request.method !== 'GET') return; e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request))); });
