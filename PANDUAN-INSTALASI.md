# Panduan Instalasi Frontend Jurnal HRD v3.0.0 (PowerShell, Windows)

Folder kerja: folder hasil ekstraksi `jurnalhrd-frontend`. Di sinilah `git init` dijalankan, **bukan** di folder induknya.

## Langkah 1 — Pastikan `index.html` ada di folder kerja
Buka PowerShell, lalu pindah ke folder ini (ganti path sesuai komputer Anda):

    cd "C:\Users\NamaAnda\Documents\jurnalhrd-frontend"
    dir

Wajib terlihat `index.html`, `slip.html`, `karir.html`, `_headers`, `css`, dan `js`. Jika yang terlihat hanya folder `frontend`, Anda satu tingkat terlalu tinggi; jalankan `cd frontend` lalu `dir` lagi.

## Langkah 2 — Isi URL backend
Buka `js\config.js` dengan Notepad, ganti `GANTI_DENGAN_URL_EXEC_V3` dengan URL Web App dari backend (lihat PANDUAN backend, langkah Deploy), lalu simpan. Contoh:

    GAS_URL: "https://script.google.com/macros/s/AKFxxxx/exec"

## Langkah 3 — Inisialisasi Git
    git init
    git add .
    git commit -m "Jurnal HRD v3.0.0 frontend"
    git branch -M main

Setiap perintah berhasil bila tidak ada pesan error. Untuk `git commit`, jika muncul pesan meminta identitas, jalankan dulu:

    git config --global user.name "Nama Anda"
    git config --global user.email "email-github-anda@contoh.com"

## Langkah 4 — Buat repo privat di GitHub
Di github.com: tombol + → New repository → nama `jurnalhrd-frontend` → pilih **Private** → jangan centang README atau .gitignore → Create repository. Salin URL-nya.

## Langkah 5 — Hubungkan dan push
    git remote add origin https://github.com/USERNAME/jurnalhrd-frontend.git
    git push -u origin main

Saat diminta password, masukkan **Personal Access Token** (bukan password akun). Layar tidak menampilkan karakter saat mengetik; itu normal. Jika ditolak, buat token di github.com/settings/tokens dengan centang `repo`.

## Langkah 6 — Hubungkan ke Cloudflare Pages
Cloudflare dashboard → Workers & Pages → Create → Pages → Connect to Git → pilih repo `jurnalhrd-frontend`. Build command: kosong. Build output directory: `/` (root). Save and Deploy. Situs akan tersedia di alamat `*.pages.dev`.

Alamat `*.pages.dev` bersifat sementara. Custom domain dipasang sebelum rilis publik dan tidak mengubah kode.

## Langkah 7 — Uji
Buka alamat `*.pages.dev`, lalu tekan Ctrl+Shift+R. Jika muncul "konfigurasi belum lengkap", `GAS_URL` belum diisi atau masih placeholder. Buka F12 → Console; tidak boleh ada error merah.

## Memperbarui setelah perubahan
    git add .
    git commit -m "Deskripsi perubahan"
    git push

Cloudflare memperbarui situs dalam beberapa detik sampai satu menit.

## Rollback
Untuk kembali ke versi sebelumnya, pakai `git log` untuk melihat riwayat, lalu `git revert` pada commit yang ingin dibatalkan, dan `git push`. Versi v2.5.1 dan v2.6.0 tersedia sebagai arsip di folder `JurnalHRD_v2.0` dan `JurnalHRD_v2.6.0`.

## Memasang Jurnal HRD di HP, tablet, dan laptop
Aplikasi dapat dipasang seperti aplikasi biasa (ikon di layar utama, tanpa bilah alamat). Syaratnya: dibuka lewat alamat `https://` (alamat `*.pages.dev` atau domain Cloudflare), bukan file lokal.

- **Android (Chrome):** buka alamat aplikasi → ketuk ⋮ (titik tiga) → **Instal aplikasi** / **Tambahkan ke layar utama**. Atau ikuti banner "Tambahkan Jurnal HRD ke Layar Utama" yang muncul di HP.
- **iPhone / iPad (Safari):** buka alamat → ketuk tombol **Bagikan** (kotak dengan panah) → **Tambah ke Layar Utama**.
- **Laptop / PC (Chrome atau Edge):** buka alamat → klik ikon **Instal** (monitor dengan panah) di kanan bilah alamat → **Instal**. Aplikasi lalu terbuka di jendela sendiri dan ada di Start Menu.
- **Tablet Android:** sama seperti Android (Chrome). **Tablet iPad:** sama seperti iPhone (Safari).

Setelah dipasang, aplikasi tetap bisa membuka kerangka halaman saat sinyal lemah. Data tetap diambil dari server saat tersambung.

Jika ikon Instal tidak muncul: pastikan memakai Chrome/Edge (laptop) atau Chrome/Safari (HP), dan sudah membuka situs minimal sekali. Setelah pembaruan, tutup lalu buka ulang aplikasi yang sudah terpasang.

## Saat custom domain dipasang (SEO)
1. Buka `robots.txt` dan `sitemap.xml`, ganti `GANTI-DOMAIN-ANDA` dengan domain Cloudflare Anda (misalnya `https://hrd.contoh.co.id`), lalu `git add . && git commit -m "Domain" && git push`.
2. Daftarkan situs di Google Search Console (search.google.com/search-console), pilih **Awalan URL**, verifikasi lewat **Tag HTML** atau DNS, lalu kirim `sitemap.xml`.
3. Halaman slip (`slip.html`) sengaja tidak diindeks. Halaman karir (`karir.html`) diindeks; lowongan dari setiap perusahaan dikirim otomatis sebagai data terstruktur JobPosting.

## Performa
- Skrip non-kritis dimuat dengan `defer`, sehingga tidak lagi memblokir tampilan. Urutan eksekusi tetap sama.
- Header cache: aset `js/`, `css/`, dan `assets/` disimpan lama di browser; halaman HTML selalu diperiksa ulang sehingga pembaruan langsung terlihat.
- Service worker menyimpan kerangka aplikasi. Pustaka besar (xlsx, jsPDF, Chart.js) disimpan saat pertama kali dipakai.
- Pemanasan backend tetap berjalan saat halaman dibuka dan setiap 4 menit, untuk mengurangi jeda "dingin" Apps Script.

Batas yang perlu diketahui: kecepatan respons data tetap bergantung pada Google Apps Script, sehingga jeda 1–3 detik pada permintaan pertama setelah lama tidak dipakai masih mungkin terjadi.
