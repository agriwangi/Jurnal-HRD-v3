/* Jurnal HRD v3.0.0 — tampilan yang diatur Owner: tema, model landing, model absensi selfie,
   dan gaya grafik. Pilihan dibaca dari rute publik 'tampilan' (tanpa data pribadi).
   Nilai terakhir disimpan di perangkat agar halaman langsung tampil sesuai sejak awal. */
(function () {
  var OPSI = {
    grafik: ['bawaan', 'batang', 'batang_horizontal', 'batang_tumpuk', 'garis', 'area', 'donat', 'pie', 'polar', 'radar'],
    landing: ['klasik', 'modern', 'minimal'],
    tema: ['default', 'laut', 'hutan', 'hangat', 'ungu'],
    absensi: ['klasik', 'modern', 'elegan']
  };
  var DEF = { grafik: 'bawaan', landing: 'klasik', tema: 'default', absensi: 'klasik' };
  var KUNCI_CACHE = 'jhrd_tampilan_v1';
  var WARNA = ['#2563EB', '#0D9488', '#D97706', '#9333EA', '#DB2777', '#65A30D', '#0891B2', '#EA580C'];
  var RADIAL = ['pie', 'doughnut', 'polarArea', 'radar'];

  function bersih(k, v) { return OPSI[k].indexOf(v) >= 0 ? v : DEF[k]; }

  function terapkan(c) {
    c = c || {};
    var akar = document.documentElement;
    akar.setAttribute('data-tema', bersih('tema', c.tema));
    akar.setAttribute('data-landing', bersih('landing', c.landing));
    akar.setAttribute('data-absensi', bersih('absensi', c.absensi));
    window.JHRD_TAMPILAN_CFG = {
      grafik: bersih('grafik', c.grafik), landing: bersih('landing', c.landing),
      tema: bersih('tema', c.tema), absensi: bersih('absensi', c.absensi)
    };
  }

  /* Ubah konfigurasi grafik Chart.js sesuai gaya yang dipilih. Data tidak diubah. */
  function gayakan(cfg) {
    var gaya = (window.JHRD_TAMPILAN_CFG || {}).grafik || 'bawaan';
    if (!cfg || !cfg.data || gaya === 'bawaan') return cfg;
    var asal = cfg.type;
    var sumber = cfg.data.datasets || [];
    var labels = cfg.data.labels || [];
    var target = { batang: 'bar', batang_horizontal: 'bar', batang_tumpuk: 'bar', garis: 'line', area: 'line',
      donat: 'doughnut', pie: 'pie', polar: 'polarArea', radar: 'radar' }[gaya];
    if (!target) return cfg;
    var keRadial = RADIAL.indexOf(target) >= 0;
    var dariRadial = RADIAL.indexOf(asal) >= 0;
    var ds = sumber.map(function (d) { return Object.assign({}, d); });
    var opt = Object.assign({}, cfg.options || {});
    if (keRadial) {
      /* pie/donat/polar: satu seri saja. Radar boleh banyak seri. */
      if (target !== 'radar' && ds.length > 1) ds = ds.slice(0, 1);
      ds = ds.map(function (d) {
        var n = (d.data || []).length;
        var warna = []; for (var i = 0; i < n; i++) warna.push(WARNA[i % WARNA.length]);
        if (target !== 'radar') d.backgroundColor = warna;
        else { d.borderColor = d.borderColor || WARNA[0]; d.backgroundColor = 'rgba(37,99,235,.2)'; }
        return d;
      });
      delete opt.scales; delete opt.indexAxis;
      if (target === 'doughnut') opt.cutout = '55%'; else delete opt.cutout;
    } else {
      delete opt.cutout;
      ds = ds.map(function (d, idx) {
        d.backgroundColor = d.backgroundColor || WARNA[idx % WARNA.length];
        d.borderColor = d.borderColor || WARNA[idx % WARNA.length];
        if (gaya === 'area') d.fill = true;
        if (gaya === 'garis' || gaya === 'area') { d.tension = 0.3; d.pointRadius = 3; }
        return d;
      });
      if (dariRadial || !opt.scales) opt.scales = { x: { beginAtZero: true }, y: { beginAtZero: true } };
      if (gaya === 'batang_horizontal') opt.indexAxis = 'y'; else delete opt.indexAxis;
      if (gaya === 'batang_tumpuk') { opt.scales.x = Object.assign({}, opt.scales.x, { stacked: true }); opt.scales.y = Object.assign({}, opt.scales.y, { stacked: true }); }
    }
    return Object.assign({}, cfg, { type: target, data: Object.assign({}, cfg.data, { labels: labels, datasets: ds }), options: opt });
  }

  /* Bungkus konstruktor Chart sekali: semua grafik (termasuk yang dibuat langsung) ikut gaya. */
  var sudahBungkus = false;
  function pasangGrafik() {
    if (sudahBungkus || typeof window.Chart === 'undefined') return;
    sudahBungkus = true;
    var Asli = window.Chart;
    var Bungkus = new Proxy(Asli, {
      construct: function (t, args) {
        if (args.length >= 2) args = [args[0], gayakan(args[1])].concat(args.slice(2));
        return Reflect.construct(t, args);
      }
    });
    window.Chart = Bungkus;
  }

  var cache = null;
  try { cache = JSON.parse(localStorage.getItem(KUNCI_CACHE) || 'null'); } catch (e) { cache = null; }
  terapkan(cache || {});

  function muat() {
    if (!window.JHRD_API || !JHRD_API.tampilan) return;
    JHRD_API.tampilan().then(function (r) {
      if (!r || !r.success || !r.data) return;
      terapkan(r.data);
      try { localStorage.setItem(KUNCI_CACHE, JSON.stringify(r.data)); } catch (e) {}
    }).catch(function () {});
  }

  window.JHRD_TAMPILAN = { OPSI: OPSI, DEF: DEF, bersih: bersih, terapkan: terapkan, gayakan: gayakan, pasangGrafik: pasangGrafik, muat: muat };
  muat();
})();
