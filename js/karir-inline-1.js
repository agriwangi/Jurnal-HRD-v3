(function () {
  var K = window.__KARIR_URL__ || { kode: '', perusahaan: '', tes: '' };
  var info = null, lowongan = [], keluar = 0, timerId = null, soalAktif = null, kirimJalan = false, rekam = null;
  var $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function tgl(s) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || '')); return m ? m[3] + '/' + m[2] + '/' + m[1] : ''; }
  function panggil(fn, args, ok, gagal) {
    if (!window.google || !google.script) { (gagal || pesanGagal)('Halaman harus dibuka dari link resmi perusahaan.'); return; }
    google.script.run.withSuccessHandler(function (r) {
      if (r && r.success) ok(r.data, r.message); else (gagal || pesanGagal)((r && r.message) || 'Terjadi kesalahan.');
    }).withFailureHandler(function (e) { (gagal || pesanGagal)(navigator.onLine === false ? 'Koneksi internet terputus. Coba lagi.' : (e && e.message) || 'Gagal menghubungi server.'); })
      .mtKarirCall(K.kode, fn, args || []);
  }
  function pesanGagal(m) { var el = $('pesan'); if (el) { el.className = 'pesan err'; el.textContent = m; el.scrollIntoView({ block: 'center' }); } else tampil('<div class="kartu"><div class="pesan err">' + esc(m) + '</div></div>'); }
  function tampil(h) { $('isi').innerHTML = h; window.scrollTo(0, 0); }
  window.addEventListener('online', function () { $('offline').style.display = 'none'; });
  window.addEventListener('offline', function () { $('offline').style.display = 'block'; });
  if (navigator.onLine === false) $('offline').style.display = 'block';
  if (K.perusahaan) { $('hNama').textContent = K.perusahaan; document.title = 'Karir — ' + K.perusahaan; }
  if (!K.kode) { tampil('<div class="kartu"><div class="pesan err">Halaman karir tidak ditemukan atau sedang tidak aktif. Periksa kembali link dari perusahaan.</div></div>'); return; }
  if (window.JHRD_API && JHRD_API.info) JHRD_API.info(K.kode).then(function (r) { if (r && r.success && r.data && r.data.perusahaan) { $('hNama').textContent = r.data.perusahaan; document.title = 'Karir — ' + r.data.perusahaan; } }).catch(function () {});

  // ─────────────── LOWONGAN ───────────────
  function menu(aktif) {
    return '<div class="tab"><button id="tL" class="' + (aktif === 'L' ? 'aktif' : '') + '">Lowongan</button><button id="tS" class="' + (aktif === 'S' ? 'aktif' : '') + '">Cek Status Lamaran</button></div>';
  }
  function seoKarir_(d, daftarLow) {
    try {
      var nama = d.perusahaan || 'Perusahaan';
      var desk = 'Lowongan kerja di ' + nama + (d.kota ? ' (' + d.kota + ')' : '') + ': ' + daftarLow.length + ' posisi dibuka. Daftar online sekarang.';
      var meta = document.querySelector('meta[name="description"]'); if (meta) meta.setAttribute('content', desk);
      document.title = 'Lowongan Kerja di ' + nama + ' — Jurnal HRD';
      var lama = document.getElementById('jsonLdKarir'); if (lama) lama.remove();
      if (!daftarLow.length) return;
      var posting = daftarLow.slice(0, 20).map(function (l) {
        var o = { '@type': 'JobPosting', title: String(l.Posisi || 'Lowongan'), description: String(l.Deskripsi || l.Posisi || 'Lowongan kerja'),
          hiringOrganization: { '@type': 'Organization', name: nama }, employmentType: 'FULL_TIME' };
        if (l.Area || d.kota) o.jobLocation = { '@type': 'Place', address: { '@type': 'PostalAddress', addressLocality: String(l.Area || d.kota), addressCountry: 'ID' } };
        if (l.Batas_Tanggal) { var t = new Date(l.Batas_Tanggal); if (!isNaN(t)) o.validThrough = t.toISOString(); }
        return o;
      });
      var sc = document.createElement('script'); sc.type = 'application/ld+json'; sc.id = 'jsonLdKarir';
      sc.textContent = JSON.stringify(posting);
      document.head.appendChild(sc);
    } catch (e) { /* SEO bersifat tambahan; kegagalan tidak boleh mengganggu halaman */ }
  }
  function pasangMenu() { $('tL').onclick = daftar; $('tS').onclick = cekStatus; }
  function daftar() {
    tampil(menu('L') + '<div class="kartu">Memuat lowongan…</div>'); pasangMenu();
    panggil('rekPubInfo', [], function (d) {
      info = d; lowongan = d.lowongan || [];
      if (d.perusahaan) { $('hNama').textContent = d.perusahaan; }
      seoKarir_(d, lowongan);
      $('hSub').textContent = lowongan.length + ' lowongan dibuka' + (d.kota ? ' · ' + d.kota : '');
      var h = menu('L');
      if (!lowongan.length) h += '<div class="kartu"><div class="pesan info">Belum ada lowongan yang dibuka saat ini. Silakan kunjungi lagi nanti.</div></div>';
      lowongan.forEach(function (l, i) {
        h += '<div class="kartu"><h2>' + esc(l.Posisi) + '</h2><div class="meta">' + esc([l.Divisi, l.Area].filter(Boolean).join(' · ')) + (l.Batas_Tanggal ? ' · Batas ' + tgl(l.Batas_Tanggal) : '') + '</div>' +
          (l.Gaji ? '<div class="meta">Gaji: ' + esc(l.Gaji) + '</div>' : '') + '<div class="baris"><button class="utama" data-lihat="' + i + '">Lihat & Lamar</button></div></div>';
      });
      tampil(h); pasangMenu();
      Array.prototype.forEach.call(document.querySelectorAll('[data-lihat]'), function (b) { b.onclick = function () { detail(lowongan[Number(b.getAttribute('data-lihat'))]); }; });
    });
  }
  function teksSyarat(s) {
    var a = [];
    if (s.pendidikanMin) a.push('Pendidikan minimal ' + s.pendidikanMin);
    if (s.usiaMin || s.usiaMaks) a.push('Usia ' + (s.usiaMin || '…') + '–' + (s.usiaMaks || '…') + ' tahun');
    if (s.pengalamanMin) a.push('Pengalaman minimal ' + s.pengalamanMin + ' tahun');
    if (s.domisili) a.push('Domisili ' + s.domisili);
    if (s.lainnya) a.push(s.lainnya);
    return a;
  }
  function detail(l) {
    var sy = teksSyarat(l.Syarat || {});
    tampil('<div class="kartu"><button id="kembali">← Semua lowongan</button><h2 style="margin-top:12px">' + esc(l.Posisi) + '</h2><div class="meta">' + esc([l.Divisi, l.Area].filter(Boolean).join(' · ')) + '</div>' +
      (l.Gaji ? '<div class="meta">Gaji: ' + esc(l.Gaji) + '</div>' : '') + (l.Batas_Tanggal ? '<div class="meta">Batas lamaran: ' + tgl(l.Batas_Tanggal) + '</div>' : '') +
      '<h3>Deskripsi pekerjaan</h3><div class="pre">' + esc(l.Deskripsi || '-') + '</div>' +
      (sy.length ? '<h3>Persyaratan</h3><ul>' + sy.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') +
      '<h3>Cara melamar</h3><div class="baris"><button class="utama" id="bCepat">Lamar Cepat (CV saja)</button><button id="bDetail">Lamar Lengkap (riwayat + dokumen)</button></div></div>');
    $('kembali').onclick = daftar; $('bCepat').onclick = function () { form(l, 'CEPAT'); }; $('bDetail').onclick = function () { form(l, 'DETAIL'); };
  }

  // ─────────────── FORM LAMARAN ───────────────
  var DOK_DETAIL = ['CV', 'KTP', 'Ijazah', 'Transkrip Nilai', 'Pas Foto', 'Kartu Keluarga', 'SKCK', 'Surat Keterangan Sehat', 'Sertifikat', 'Dokumen Lain'];
  function form(l, jenis) {
    var pend = (info && info.pendidikan) || ['SD', 'SMP', 'SMA', 'D3', 'S1', 'S2'];
    var dok = jenis === 'DETAIL' ? DOK_DETAIL : ['CV'];
    var h = '<div class="kartu"><button id="kembali">← ' + esc(l.Posisi) + '</button><h2 style="margin-top:12px">' + (jenis === 'DETAIL' ? 'Lamar Lengkap' : 'Lamar Cepat') + ' — ' + esc(l.Posisi) + '</h2>' +
      '<div class="meta">Kolom bertanda * wajib diisi. File PDF/JPG/PNG/DOCX, maksimal 5 MB per file.</div><div id="pesan"></div>' +
      '<div class="grid2"><div><label>Nama lengkap *</label><input id="fNama" maxlength="100" autocomplete="name"></div>' +
      '<div><label>No. HP / WhatsApp *</label><input id="fHp" inputmode="tel" maxlength="16" placeholder="08…" autocomplete="tel"></div>' +
      '<div><label>Email</label><input id="fEmail" type="email" maxlength="120" autocomplete="email"></div>' +
      '<div><label>Tanggal lahir' + (jenis === 'DETAIL' ? ' *' : '') + '</label><input id="fLahir" type="date"></div>' +
      '<div><label>Pendidikan terakhir *</label><select id="fPend"><option value="">— pilih —</option>' + pend.map(function (p) { return '<option>' + esc(p) + '</option>'; }).join('') + '</select></div>' +
      '<div><label>Pengalaman kerja (tahun)</label><input id="fPeng" type="number" min="0" max="50" value="0"></div>' +
      '<div><label>Domisili (kota/kabupaten) *</label><input id="fDom" maxlength="120"></div>';
    if (jenis === 'DETAIL') {
      h += '<div><label>NIK (16 digit) *</label><input id="fNik" inputmode="numeric" maxlength="16"></div>' +
        '<div><label>Tempat lahir</label><input id="fTmp" maxlength="60"></div>' +
        '<div><label>Jenis kelamin</label><select id="fJk"><option value="">— pilih —</option><option>Laki-laki</option><option>Perempuan</option></select></div></div>' +
        '<label>Alamat sesuai KTP</label><input id="fAlamat" maxlength="200">' +
        '<label>Riwayat pendidikan</label><textarea id="fRPend" maxlength="2000" placeholder="Contoh: SMA Negeri 1 (2015–2018), D3 Akuntansi Politeknik X (2018–2021)"></textarea>' +
        '<label>Riwayat pekerjaan</label><textarea id="fRKerja" maxlength="3000" placeholder="Perusahaan, jabatan, tahun, tugas utama"></textarea>' +
        '<label>Keahlian / sertifikat</label><textarea id="fAhli" maxlength="1500"></textarea>';
    } else h += '</div>';
    (l.Pertanyaan_Tambahan || []).forEach(function (q, i) { h += '<label>' + esc(q) + '</label><textarea data-tanya="' + i + '" maxlength="2000" style="min-height:70px"></textarea>'; });
    h += '<h3>Dokumen</h3>';
    dok.forEach(function (d, i) { h += '<div class="berkas"><label style="margin-top:0">' + esc(d) + (i === 0 ? ' *' : '') + '</label><input type="file" data-dok="' + esc(d) + '" accept=".pdf,.jpg,.jpeg,.png,.docx"><div class="st" id="st' + i + '"></div></div>'; });
    h += '<label>Dari mana Anda tahu lowongan ini?</label><select id="fSumber"><option>Langsung</option><option>Media sosial</option><option>Teman / keluarga</option><option>Portal lowongan</option><option>Lainnya</option></select>' +
      '<label class="cek"><input type="checkbox" id="fSetuju"> <span>Saya menyetujui data pribadi & dokumen saya diproses oleh ' + esc((info && info.perusahaan) || K.perusahaan || 'perusahaan') +
      ' untuk keperluan rekrutmen, disimpan paling lama sesuai kebijakan perusahaan, dan dapat dinilai dengan bantuan sistem/AI (keputusan akhir tetap oleh HR). Saya menyatakan data yang saya isi benar.</span></label>' +
      '<div class="baris"><button class="utama" id="kirim">Kirim Lamaran</button></div></div>';
    tampil(h);
    $('kembali').onclick = function () { detail(l); };
    $('kirim').onclick = function () { kirimLamaran(l, jenis); };
  }
  function nilai(id) { var el = $(id); return el ? String(el.value || '').trim() : ''; }
  function kirimLamaran(l, jenis) {
    var err = function (m) { $('pesan').className = 'pesan err'; $('pesan').textContent = m; $('pesan').scrollIntoView({ block: 'center' }); };
    var d = { jobId: l.Job_ID, jenis: jenis, nama: nilai('fNama'), hp: nilai('fHp'), email: nilai('fEmail'), tglLahir: nilai('fLahir'), pendidikan: nilai('fPend'),
      pengalaman: Number(nilai('fPeng')) || 0, domisili: nilai('fDom'), nik: nilai('fNik'), sumber: nilai('fSumber'), setuju: $('fSetuju').checked, jawaban: [], riwayat: {} };
    Array.prototype.forEach.call(document.querySelectorAll('[data-tanya]'), function (t) { d.jawaban[Number(t.getAttribute('data-tanya'))] = t.value; });
    if (jenis === 'DETAIL') d.riwayat = { tempatLahir: nilai('fTmp'), jenisKelamin: nilai('fJk'), alamatKtp: nilai('fAlamat'), pendidikan: nilai('fRPend'), pekerjaan: nilai('fRKerja'), keahlian: nilai('fAhli') };
    if (d.nama.length < 3) return err('Nama lengkap wajib diisi.');
    if (!/^(\+?62|0)\d{8,13}$/.test(d.hp.replace(/[\s\-]/g, ''))) return err('Nomor HP/WhatsApp tidak valid.');
    if (d.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email)) return err('Email tidak valid.');
    if (!d.pendidikan) return err('Pilih pendidikan terakhir.');
    if (!d.domisili) return err('Domisili wajib diisi.');
    if (jenis === 'DETAIL' && !/^\d{16}$/.test(d.nik)) return err('NIK harus 16 digit angka.');
    if (jenis === 'DETAIL' && !d.tglLahir) return err('Tanggal lahir wajib diisi.');
    var files = [];
    var input = document.querySelectorAll('[data-dok]');
    for (var i = 0; i < input.length; i++) {
      var f = input[i].files && input[i].files[0];
      if (!f) { if (i === 0) return err('Unggah ' + input[i].getAttribute('data-dok') + ' Anda.'); continue; }
      if (f.size > 5 * 1024 * 1024) return err(input[i].getAttribute('data-dok') + ': ukuran file maksimal 5 MB.');
      if (!/\.(pdf|jpe?g|png|docx)$/i.test(f.name)) return err(input[i].getAttribute('data-dok') + ': format harus PDF, JPG, PNG, atau DOCX.');
      files.push({ file: f, label: input[i].getAttribute('data-dok'), st: 'st' + i });
    }
    if (!d.setuju) return err('Centang persetujuan pemrosesan data pribadi untuk melanjutkan.');
    $('kirim').disabled = true; $('kirim').textContent = 'Mengirim…';
    $('pesan').className = 'pesan info'; $('pesan').textContent = 'Mengirim data lamaran…';
    panggil('rekPubLamar', [d], function (r) {
      unggahBerurutan(r, files, 0, function (gagal) { selesaiLamar(l, r, gagal); });
    }, function (m) { $('kirim').disabled = false; $('kirim').textContent = 'Kirim Lamaran'; err(m); });
  }
  function unggahBerurutan(r, files, i, akhir, gagal) {
    gagal = gagal || [];
    if (i >= files.length) return akhir(gagal);
    var x = files[i];
    $('pesan').className = 'pesan info'; $('pesan').textContent = 'Mengunggah dokumen ' + (i + 1) + ' dari ' + files.length + ' (' + x.label + ')…';
    $(x.st).textContent = 'Mengunggah…';
    var fr = new FileReader();
    fr.onload = function () {
      var b64 = String(fr.result).replace(/^data:[^,]*,/, '');
      panggil('rekPubUnggah', [r.kodeLamaran, r.tiket, { base64: b64, nama: x.file.name, label: x.label }], function () { $(x.st).textContent = '✓ Terunggah'; unggahBerurutan(r, files, i + 1, akhir, gagal); },
        function (m) { $(x.st).textContent = '✗ ' + m; gagal.push(x.label + ': ' + m); unggahBerurutan(r, files, i + 1, akhir, gagal); });
    };
    fr.onerror = function () { gagal.push(x.label + ': file tidak terbaca'); unggahBerurutan(r, files, i + 1, akhir, gagal); };
    fr.readAsDataURL(x.file);
  }
  function selesaiLamar(l, r, gagal) {
    tampil('<div class="kartu"><h2>Lamaran terkirim</h2><p>Terima kasih telah melamar posisi <b>' + esc(l.Posisi) + '</b>. Simpan kode lamaran berikut untuk mengecek status:</p>' +
      '<div class="kode" id="kodeL">' + esc(r.kodeLamaran) + '</div>' +
      (gagal.length ? '<div class="pesan warn">Sebagian dokumen gagal terunggah: ' + esc(gagal.join('; ')) + '. Lamaran tetap tercatat — HR dapat meminta dokumen menyusul.</div>' : '<div class="pesan ok">Semua dokumen terunggah.</div>') +
      '<p class="meta">Cek status: menu "Cek Status Lamaran" → masukkan kode di atas + 4 digit terakhir nomor HP Anda. Undangan psikotes/interview dikirim lewat WhatsApp/email.</p>' +
      '<div class="baris"><button id="kembali">Kembali ke daftar lowongan</button></div></div>');
    $('kembali').onclick = daftar;
  }

  // ─────────────── CEK STATUS ───────────────
  function cekStatus() {
    tampil(menu('S') + '<div class="kartu"><h2>Cek status lamaran</h2><div id="pesan"></div><label>Kode lamaran</label><input id="sKode" maxlength="12" placeholder="L-XXXXXXXX" style="text-transform:uppercase">' +
      '<label>4 digit terakhir nomor HP</label><input id="sHp" inputmode="numeric" maxlength="4"><div class="baris"><button class="utama" id="sCek">Cek</button></div><div id="sHasil"></div></div>');
    pasangMenu();
    $('sCek').onclick = function () {
      $('pesan').className = ''; $('pesan').textContent = '';
      panggil('rekPubStatus', [nilai('sKode').toUpperCase(), nilai('sHp')], function (d) {
        $('sHasil').innerHTML = '<div class="pesan ' + (d.tahap === 'Ditolak' ? 'warn' : 'ok') + '"><b>' + esc(d.posisi) + '</b> — tahap: <b>' + esc(d.tahap) + '</b><br>' + esc(d.keterangan) + '<br><span class="meta">Melamar: ' + tgl(d.tanggal) + '</span></div>';
      });
    };
  }

  // ─────────────── TES ONLINE (psikotes / interview mandiri) ───────────────
  function tes() {
    $('hSub').textContent = 'Tes online';
    panggil('rekPubTesInfo', [K.tes], function (d) {
      var judul = d.jenis === 'INTERVIEW' ? 'Interview Online' : 'Psikotes Online';
      $('hSub').textContent = judul + (d.posisi ? ' · ' + d.posisi : '');
      if (d.status === 'SELESAI' || d.status === 'PERLU_NILAI') return tampil('<div class="kartu"><h2>' + judul + '</h2><div class="pesan ok">Tes ini sudah selesai dikerjakan. Terima kasih — HR akan menghubungi Anda.</div></div>');
      if (d.status === 'KADALUARSA') return tampil('<div class="kartu"><h2>' + judul + '</h2><div class="pesan err">Link tes sudah kedaluwarsa. Hubungi HR untuk meminta link baru.</div></div>');
      tampil('<div class="kartu"><h2>' + judul + (d.posisi ? ' — ' + esc(d.posisi) : '') + '</h2><p>Halo ' + esc(d.nama) + ', ada <b>' + d.jumlah + '</b> ' + (d.jenis === 'INTERVIEW' ? 'pertanyaan' : 'soal') + '.</p><ul>' +
        '<li>Soal tampil satu per satu dan <b>setiap soal punya batas waktu</b>. Saat waktu habis, jawaban terkirim otomatis.</li>' +
        '<li>Soal yang sudah lewat tidak bisa diulang.</li><li>Jangan berpindah aplikasi/tab selama tes — jumlah keluar halaman tercatat.</li>' +
        (d.jenis === 'INTERVIEW' ? '<li>Jawab dengan tulisan, atau rekam suara bila perangkat mendukung (maks. 3 menit per jawaban).</li>' : '') +
        '<li>Pastikan koneksi internet stabil.</li></ul>' + (d.posisiSoal ? '<div class="pesan info">Anda melanjutkan dari soal ke-' + (d.posisiSoal + 1) + '.</div>' : '') +
        '<div id="pesan"></div><div class="baris"><button class="utama" id="mulai">' + (d.status === 'BERJALAN' ? 'Lanjutkan' : 'Mulai Tes') + '</button></div></div>');
      $('mulai').onclick = function () { $('mulai').disabled = true; panggil('rekPubTesMulai', [K.tes], function () { pasangPengawas(); soalBerikut(); }, function (m) { $('mulai').disabled = false; pesanGagal(m); }); };
    });
  }
  function pasangPengawas() {
    document.addEventListener('visibilitychange', function () { if (document.hidden && soalAktif) keluar++; });
    window.addEventListener('beforeunload', function (e) { if (soalAktif) { e.preventDefault(); e.returnValue = ''; } });
  }
  function soalBerikut() {
    hentiTimer(); soalAktif = null;
    tampil('<div class="kartu">Memuat soal…</div>');
    panggil('rekPubTesSoal', [K.tes], function (q) {
      if (q.selesai) return selesaiTes();
      soalAktif = q; kirimJalan = false;
      var h = '<div class="kartu"><div class="meta">Soal ' + q.nomor + ' dari ' + q.jumlah + '</div><div class="timer" id="timer"></div><div class="bar"><i id="barW" style="width:100%"></i></div>' +
        '<div class="pre" style="font-weight:600;font-size:16px">' + esc(q.pertanyaan) + '</div><div id="pesan"></div>';
      if (q.jenis === 'PG' || q.jenis === 'SKALA') q.pilihan.forEach(function (p) { h += '<label class="opsi"><input type="radio" name="jw" value="' + esc(p.v) + '">' + esc(p.t) + '</label>'; });
      else {
        h += '<textarea id="jwT" maxlength="4000" placeholder="Tulis jawaban Anda…"></textarea>';
        if (q.bolehSuara && window.MediaRecorder && navigator.mediaDevices) h += '<div class="baris"><button id="rek">🎙 Rekam suara</button><span class="meta" id="rekSt"></span></div>';
      }
      h += '<div class="baris"><button class="utama" id="kirimJw">' + (q.nomor >= q.jumlah ? 'Kirim & Selesai' : 'Kirim & Lanjut') + '</button></div></div>';
      tampil(h);
      Array.prototype.forEach.call(document.querySelectorAll('.opsi input'), function (r) { r.onchange = function () { Array.prototype.forEach.call(document.querySelectorAll('.opsi'), function (o) { o.classList.toggle('pilih', o.querySelector('input').checked); }); }; });
      if ($('rek')) $('rek').onclick = toggleRekam;
      $('kirimJw').onclick = function () { kirimJawaban(false); };
      mulaiTimer(q.sisa, q.detik);
    }, function (m) { tampil('<div class="kartu"><div class="pesan err">' + esc(m) + '</div><div class="baris"><button id="ulang">Coba lagi</button></div></div>'); $('ulang').onclick = soalBerikut; });
  }
  function mulaiTimer(sisa, total) {
    var akhir = Date.now() + sisa * 1000;
    var jalan = function () {
      var s = Math.max(0, Math.round((akhir - Date.now()) / 1000));
      var el = $('timer'); if (!el) return;
      el.textContent = Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2);
      el.className = 'timer' + (s <= 10 ? ' kritis' : '');
      $('barW').style.width = (total ? Math.max(0, s / total * 100) : 0) + '%';
      if (s <= 0) { hentiTimer(); kirimJawaban(true); }
    };
    jalan(); timerId = setInterval(jalan, 500);
  }
  function hentiTimer() { if (timerId) { clearInterval(timerId); timerId = null; } }
  function toggleRekam() {
    if (rekam && rekam.mr && rekam.mr.state === 'recording') { rekam.mr.stop(); return; }
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
      var mr = new MediaRecorder(stream), potong = [];
      rekam = { mr: mr, blob: null, mulai: Date.now() };
      mr.ondataavailable = function (e) { if (e.data && e.data.size) potong.push(e.data); };
      mr.onstop = function () { stream.getTracks().forEach(function (t) { t.stop(); }); rekam.blob = new Blob(potong, { type: mr.mimeType || 'audio/webm' }); if ($('rekSt')) $('rekSt').textContent = '✓ Rekaman siap (' + Math.round(rekam.blob.size / 1024) + ' KB)'; if ($('rek')) $('rek').textContent = '🎙 Rekam ulang'; if (rekam.kirimSetelah) { rekam.kirimSetelah(); } };
      mr.start(); $('rek').textContent = '■ Berhenti merekam'; $('rekSt').textContent = 'Merekam…';
      setTimeout(function () { if (mr.state === 'recording') mr.stop(); }, 180000);
    }).catch(function () { $('rekSt').textContent = 'Mikrofon tidak diizinkan — jawab dengan tulisan.'; });
  }
  function kirimJawaban(otomatis) {
    if (kirimJalan || !soalAktif) return;
    var q = soalAktif, jw = '';
    if (rekam && rekam.mr && rekam.mr.state === 'recording') { rekam.kirimSetelah = function () { rekam.kirimSetelah = null; kirimJawaban(otomatis); }; rekam.mr.stop(); return; }
    if (q.jenis === 'PG' || q.jenis === 'SKALA') { var c = document.querySelector('.opsi input:checked'); jw = c ? c.value : ''; }
    else jw = $('jwT') ? $('jwT').value : '';
    if (!otomatis && jw === '' && !(rekam && rekam.blob) && !confirm('Jawaban masih kosong. Tetap kirim?')) return;
    kirimJalan = true; hentiTimer();
    if ($('kirimJw')) { $('kirimJw').disabled = true; $('kirimJw').textContent = 'Mengirim…'; }
    var lanjut = function (audio) {
      var coba = 0;
      var kirim = function () {
        panggil('rekPubTesJawab', [K.tes, q.soalId, jw, { keluar: keluar }, audio], function (r) {
          rekam = null;
          if (r.selesai) return selesaiTes();
          soalBerikut();
        }, function (m) {
          if (/sudah lewat/i.test(m)) { rekam = null; return soalBerikut(); }
          if (++coba <= 3 && navigator.onLine !== false) return setTimeout(kirim, 1500 * coba);
          kirimJalan = false; var el = $('pesan'); if (el) { el.className = 'pesan err'; el.textContent = m + ' — tekan Kirim lagi.'; }
          if ($('kirimJw')) { $('kirimJw').disabled = false; $('kirimJw').textContent = 'Kirim lagi'; }
        });
      };
      kirim();
    };
    if (rekam && rekam.blob) {
      if (rekam.blob.size > 3 * 1024 * 1024) { rekam = null; return lanjut(null); }
      var fr = new FileReader(); var mime = rekam.blob.type || 'audio/webm';
      fr.onload = function () { lanjut({ base64: String(fr.result).replace(/^data:[^,]*,/, ''), mime: mime.split(';')[0] }); };
      fr.onerror = function () { lanjut(null); };
      fr.readAsDataURL(rekam.blob);
    } else lanjut(null);
  }
  function selesaiTes() {
    hentiTimer(); soalAktif = null;
    tampil('<div class="kartu"><h2>Terima kasih!</h2><div class="pesan ok">Semua jawaban Anda sudah tersimpan. HR akan menghubungi Anda untuk tahap berikutnya.</div><p class="meta">Halaman ini boleh ditutup.</p></div>');
  }

  if (K.tes) tes(); else daftar();
})();

