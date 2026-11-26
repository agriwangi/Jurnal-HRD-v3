/* Jurnal HRD v3.0 — lapisan transport.
 * Menggantikan google.script.run (v2.5.1) dengan panggilan fetch ke REST API Apps Script.
 * Kontrak tetap: google.script.run.withSuccessHandler(f).withFailureHandler(g).namaFungsi(args...)
 * sehingga seluruh kode UI lama (app.js, karir, slip) tidak perlu diubah pemanggilannya.
 * Tidak ada rahasia di sini. Hanya URL /exec dari config.js.
 */
(function () {
  "use strict";
  var CFG = window.JHRD_CONFIG || {};
  var URL_EXEC = String(CFG.GAS_URL || "");
  var TIMEOUT_MS = 60000;

  // Peta pemanggilan lama → rute server
  var RUTE = { mtCall: "jurnal", mtSlipCall: "slip", mtKarirCall: "karir" };
  // Fungsi publik (tanpa sesi) dikirim ke rute "publik"; daftar harus sama dengan MT_FN_PUBLIK_ di backend
  var PUBLIK = ["mtInfoPublik", "mtLogin", "mtMintaKodeAkun", "mtSetPasswordAkun", "mtOwnerLogin", "mtOwnerVerifikasi",
    "mtInfoTarif", "mtKebijakan", "mtDaftar", "mtKirimUlangKodeDaftar", "mtVerifikasiDaftar", "mtStatusPendaftaran",
    "mtBuatTagihanDaftar", "mtKirimBuktiDaftar"];

  function kirim(body) {
    if (!URL_EXEC || /GANTI_/.test(URL_EXEC)) {
      return Promise.reject(new Error("Konfigurasi belum lengkap: alamat server belum diisi di js/config.js."));
    }
    var ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, TIMEOUT_MS) : null;
    return fetch(URL_EXEC, {
      method: "POST",
      // text/plain menghindari preflight CORS; Apps Script membaca isi sebagai teks JSON
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(body),
      redirect: "follow",
      cache: "no-store",
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) {
      if (!r.ok) throw new Error("Server merespons " + r.status + ". Coba lagi.");
      return r.text();
    }).then(function (t) {
      try { return JSON.parse(t); } catch (e) { throw new Error("Respons server tidak dikenali."); }
    }).catch(function (e) {
      if (e && e.name === "AbortError") throw new Error("Server terlalu lama merespons. Coba lagi.");
      throw new Error((e && e.message) || "Gagal terhubung ke server. Periksa koneksi internet.");
    }).finally(function () { if (timer) clearTimeout(timer); });
  }

  function muatModul(nama) {
    var file = "js/modul/" + encodeURIComponent(String(nama)) + ".js";
    return fetch(file, { cache: "force-cache" }).then(function (r) {
      if (!r.ok) throw new Error("Modul " + nama + " tidak tersedia.");
      return r.text();
    }).then(function (kode) {
      return { success: true, data: { nama: nama, kode: kode }, message: "OK" };
    });
  }

  function panggil(metode, args) {
    if (metode === "getModulKlien") return muatModul(args[0]);
    if (PUBLIK.indexOf(metode) >= 0) return kirim({ route: "publik", fn: metode, args: args || [] });
    var rute = RUTE[metode];
    if (!rute) return Promise.reject(new Error("Fungsi tidak tersedia di v3.0: " + metode));
    var body;
    if (rute === "jurnal") body = { route: "jurnal", token: args[0] || null, fn: args[1], args: args[2] || [] };
    else body = { route: rute, kode: String(args[0] || ""), fn: args[1], args: args[2] || [] };
    return kirim(body);
  }

  // Pelaksana ala google.script.run: setiap pemanggilan dijalankan asinkron, hasilnya diteruskan ke handler.
  function buatRunner(ok, gagal) {
    return new Proxy({}, {
      get: function (_, nama) {
        if (nama === "withSuccessHandler") return function (f) { return buatRunner(f, gagal); };
        if (nama === "withFailureHandler") return function (f) { return buatRunner(ok, f); };
        if (typeof nama !== "string" || nama === "then") return undefined;
        return function () {
          var args = Array.prototype.slice.call(arguments);
          panggil(nama, args).then(function (res) {
            if (ok) ok(res);
          }, function (err) {
            if (gagal) gagal(err);
            else console.error("[api] " + nama + ":", err);
          });
          return undefined;
        };
      }
    });
  }

  window.google = window.google || {};
  window.google.script = window.google.script || {};
  window.google.script.run = buatRunner(null, null);

  // Pemanasan server: ping ringan saat halaman terlihat (menjaga cold start tetap rendah)
  var terakhirPanas = 0;
  function panaskan() {
    if (!URL_EXEC || /GANTI_/.test(URL_EXEC)) return;
    if (document.visibilityState !== "visible") return;
    if (Date.now() - terakhirPanas < 4 * 60000) return;
    terakhirPanas = Date.now();
    fetch(URL_EXEC + "?health=1", { cache: "no-store" }).catch(function () {});
  }
  window.JHRD_API = {
    panggil: panggil,
    info: function (kode) { return kirim({ route: "info", kode: String(kode || "") }); },
    tampilan: function () { return kirim({ route: "tampilan" }); },
    panaskan: panaskan
  };
  document.addEventListener("visibilitychange", panaskan);
  panaskan();
})();
