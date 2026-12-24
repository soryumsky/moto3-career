// Service worker: simpan file game agar bisa dimainkan offline setelah di-install.
// Naikkan VERSION setiap kali file game diubah supaya pemain mendapat versi terbaru,
// dan samakan dengan angka ?v= pada file CSS/JS di index.html.
const VERSION = 'rtm-v15';
const APP_SHELL = [
  './', './index.html', './style.css', './race.css', './data.js', './flags.js', './script.js', './career.js', './pwa.js', './audio.js', './weather.js', './pitlane.js', './layout.js', './records.js', './goals.js', './replay.js', './quali.js',
  './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png',
];

self.addEventListener('install', (e) => {
  // cache: 'reload' → ambil langsung dari server, bukan dari cache HTTP browser yang mungkin basi
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(APP_SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;
  const isFont = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!sameOrigin && !isFont) return;

  // Network dulu (agar update cepat terlihat), fallback ke cache saat offline.
  e.respondWith(
    // file game: selalu cek ke server (no-cache) agar HTML, CSS dan JS tidak tercampur versi lama/baru
    fetch(sameOrigin ? req.url : req, sameOrigin ? { cache: 'no-cache', credentials: 'same-origin' } : undefined).then(res => {
      if (res && (res.ok || res.type === 'opaque')) {
        const copy = res.clone();
        caches.open(VERSION).then(c => c.put(req, copy));
      }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || (req.mode === 'navigate' ? caches.match('./index.html') : undefined)))
  );
});
