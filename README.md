# Jurnal HRD — Frontend (v3.0.0)

Repo ini berisi seluruh tampilan Jurnal HRD: `index.html` (aplikasi utama), `slip.html` (portal slip), dan `karir.html` (halaman lowongan publik). Repo ini disajikan oleh Cloudflare Pages dan **tidak boleh memuat berkas backend (`.gs`)**.

Struktur: `css/` (tema dan pustaka lokal), `js/` (logika, `config.js`, `api.js`, modul), `_headers` (header keamanan Cloudflare).

Tidak ada rahasia di repo ini. Satu-satunya nilai konfigurasi adalah URL Web App di `js/config.js` (`GAS_URL`), dan URL itu bersifat publik. Kunci, token, sandi, dan hash disimpan di Script Properties backend.

Pemasangan: lihat `PANDUAN-INSTALASI.md`.
