/* Jurnal HRD v3.0.0 — pemuat pustaka berat sesuai kebutuhan.
   xlsx, Chart.js, jsPDF, dan html2canvas TIDAK dimuat di landing/login.
   Dimuat di latar belakang setelah pengguna masuk (lihat bootPengguna/ownerBoot di app.js),
   atau saat fungsi terkait dipanggil. Muat hanya sekali per halaman. */
(function () {
  var SUMBER = {
    xlsx: 'js/vendor/xlsx.full.min.js',
    chart: 'js/vendor/chart.umd.min.js',
    jspdf: 'js/vendor/jspdf.umd.min.js',
    html2canvas: 'js/vendor/html2canvas.min.js'
  };
  var ADA = {
    xlsx: function () { return typeof window.XLSX !== 'undefined'; },
    chart: function () { return typeof window.Chart !== 'undefined'; },
    jspdf: function () { return typeof window.jspdf !== 'undefined'; },
    html2canvas: function () { return typeof window.html2canvas !== 'undefined'; }
  };
  var janji = {};
  function muat(nama) {
    if (!SUMBER[nama]) return Promise.reject(new Error('Pustaka tidak dikenal: ' + nama));
    if (ADA[nama]()) return Promise.resolve();
    if (!janji[nama]) {
      janji[nama] = new Promise(function (ok, gagal) {
        var s = document.createElement('script');
        s.src = SUMBER[nama];
        s.async = true;
        s.onload = function () { if (nama === 'chart' && window.JHRD_TAMPILAN && JHRD_TAMPILAN.pasangGrafik) JHRD_TAMPILAN.pasangGrafik(); ok(); };
        s.onerror = function () { delete janji[nama]; gagal(new Error('Gagal memuat modul ' + nama)); };
        document.head.appendChild(s);
      });
    }
    return janji[nama];
  }
  window.JHRD_LIB = {
    muat: muat,
    siapkan: function (daftar) { return Promise.all(daftar.map(muat)); }
  };
})();
