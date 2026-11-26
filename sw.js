/* Jurnal HRD v3.0.0 — service worker: cache kerangka aplikasi agar bisa dibuka cepat dan
   saat sinyal lemah. TIDAK PERNAH menyimpan respons dari backend (permintaan POST/GAS). */
const VERSI = 'jhrd-v3.0.0';
const KERANGKA = [
 "/assets/icons/apple-touch-icon-180.png",
 "/assets/icons/favicon-32.png",
 "/assets/icons/icon-192.png",
 "/assets/icons/icon-512.png",
 "/assets/icons/icon-maskable-512.png",
 "/css/a11y.css",
 "/css/tema.css",
 "/css/vendor/bootstrap-icons.css",
 "/css/vendor/bootstrap.min.css",
 "/css/vendor/images/layers-2x.png",
 "/css/vendor/images/layers.png",
 "/css/vendor/images/marker-icon-2x.png",
 "/css/vendor/images/marker-icon.png",
 "/css/vendor/images/marker-shadow.png",
 "/css/vendor/leaflet.css",
 "/index.html",
 "/js/api.js",
 "/js/app.js",
 "/js/boot.js",
 "/js/config.js",
 "/js/jurnal-inline-1.js",
 "/js/karir-boot.js",
 "/js/karir-inline-1.js",
 "/js/modul/Absensi.js",
 "/js/modul/Rekrutmen.js",
 "/js/modul/Skema.js",
 "/js/pwa.js",
 "/js/slip-inline-1.js",
 "/js/slip-inline-2.js",
 "/js/vendor/bootstrap.bundle.min.js",
 "/karir.html",
 "/manifest.webmanifest",
 "/slip.html"
];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSI).then(function (c) {
    return Promise.all(KERANGKA.map(function (u) { return c.add(new Request(u, { cache: 'reload' })).catch(function () {}); }));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== VERSI; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;          /* font, backend, dll: langsung ke jaringan */
  if (req.mode === 'navigate') {                              /* halaman: jaringan dulu, cadangan cache */
    e.respondWith(fetch(req).then(function (r) {
      var salin = r.clone(); caches.open(VERSI).then(function (c) { c.put(req, salin); }); return r;
    }).catch(function () { return caches.match(req).then(function (m) { return m || caches.match('/index.html'); }); }));
    return;
  }
  e.respondWith(caches.match(req).then(function (m) {          /* aset: cache dulu, perbarui di latar */
    var jaringan = fetch(req).then(function (r) {
      if (r && r.ok) { var salin = r.clone(); caches.open(VERSI).then(function (c) { c.put(req, salin); }); }
      return r;
    }).catch(function () { return m; });
    return m || jaringan;
  }));
});
