/* Jurnal HRD v3.0.0 — pendaftaran service worker (agar bisa dipasang di laptop, tablet, dan HP).
   Tidak menyimpan data pengguna. Gagal diam-diam bila browser tidak mendukung. */
(function () {
  if (!('serviceWorker' in navigator)) return;
  var aman = location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  if (!aman) return;
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('sw.js', { scope: './' }).catch(function () { /* abaikan */ });
  });
})();
