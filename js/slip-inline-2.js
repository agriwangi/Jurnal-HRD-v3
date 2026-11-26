/* =====================================================================
   PAYROLL — PayrollSlipJS.html (logika portal "Slip Saya", ?app=slip)
   Login NIK/No. Reg + PIN, wajib ganti PIN, shell 4 tab (isi Tahap 2).
   Memanggil fungsi server berawalan "payroll…" di Payroll.gs.
   ===================================================================== */

/* ---------- 1. STATE GLOBAL ---------- */
const App = {
  mode: 'slip',
  token: null,          // token sesi dari server
  user: null,           // profil pengguna kantor
  menu: [],             // menu hasil filter peran (dari server)
  periodes: [],
  periodeAktif: null,
  currentPage: null,
  slip: { profil: null, pin: '', empOk: false }
};

const $ = (sel, root) => (root || document).querySelector(sel);
const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

/* Penyimpanan token per tab. Dibungkus try-catch karena storage bisa diblokir di iframe. */
const store = {
  get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} },
  del(k) { try { sessionStorage.removeItem(k); } catch (e) {} }
};
const prefs = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
};

/* ---------- 2. JEMBATAN KE SERVER ----------
   api('namaFungsi', arg1, arg2) → Promise berisi data.
   - Token sesi otomatis disisipkan sebagai argumen pertama (kecuali opsi noToken).
   - Semua error (server/jaringan) berubah jadi Error dengan pesan jelas.
   - "SESI_HABIS" → kembali ke layar login otomatis.                       */
function api(fn, ...args) { return callServer(fn, args, false); }
function apiPublic(fn, ...args) { return callServer(fn, args, true); }

function callServer(fn, args, noToken) {
  return new Promise((resolve, reject) => {
    const payload = noToken ? args : [App.token].concat(args);
    google.script.run
      .withSuccessHandler((res) => {
        if (!res || typeof res !== 'object') return reject(new Error('Respons server tidak dikenali.'));
        if (!res.success) {
          if (String(res.message).indexOf('SESI_HABIS') === 0) { handleSessionExpired(); }
          const err = new Error(String(res.message || 'Terjadi kesalahan.').replace(/^SESI_HABIS:\s*/, ''));
          err.data = res.data;
          return reject(err);
        }
        resolve(res.data);
      })
      .withFailureHandler((e) => reject(new Error((e && e.message) || 'Gagal terhubung ke server. Periksa koneksi internet.')))
      .mtSlipCall(window.__APP__.kode || '', fn, payload);   // MULTI-PERUSAHAAN: perusahaan dari kode di link
  });
}

function handleSessionExpired() {
  store.del('pr_token_' + App.mode);
  App.token = null;
  toast('Sesi berakhir, silakan login kembali.', 'warning');
  showSlipScreen('slipLogin');
}

/* ---------- 3. UTILITAS UI ---------- */
function icons() { if (window.lucide) lucide.createIcons(); }

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/** Format Rupiah: 1234567 → "Rp 1.234.567" */
function rupiah(n) {
  const v = Math.round(Number(n) || 0);
  return (v < 0 ? '-Rp ' : 'Rp ') + Math.abs(v).toLocaleString('id-ID');
}

function initials(name) {
  return String(name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
}

/** Toast notifikasi: type = success | error | info | warning (hilang otomatis 4 detik) */
function toast(message, type) {
  const host = $('#toastHost');
  const el = document.createElement('div');
  el.className = 'toast ' + (type || 'info');
  const ic = { success: 'check-circle-2', error: 'alert-circle', warning: 'alert-triangle', info: 'info' }[type || 'info'];
  el.innerHTML = `<i data-lucide="${ic}"></i><div>${esc(message)}</div>`;
  host.appendChild(el);
  icons();
  setTimeout(() => { el.style.opacity = '0'; setTimeout(() => el.remove(), 250); }, 4000);
}

/** Tombol loading: setBusy(btn, true) → spinner & nonaktif */
function setBusy(btn, busy, label) {
  if (!btn) return;
  if (busy) {
    btn.dataset.html = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = `<span class="spin"></span> ${esc(label || 'Memproses...')}`;
  } else {
    btn.disabled = false;
    if (btn.dataset.html) btn.innerHTML = btn.dataset.html;
    icons();
  }
}

/** Modal umum. openModal({ title, html, buttons:[{label, cls, onClick}] }) */
function openModal(opt) {
  $('#modalTitle').textContent = opt.title || '';
  $('#modalBody').innerHTML = opt.html || '';
  const foot = $('#modalFoot');
  foot.innerHTML = '';
  (opt.buttons || []).forEach((b) => {
    const btn = document.createElement('button');
    btn.className = 'btn ' + (b.cls || 'btn-outline');
    btn.innerHTML = b.label;
    btn.addEventListener('click', () => b.onClick ? b.onClick(btn) : closeModal());
    foot.appendChild(btn);
  });
  $('#modal').classList.remove('hidden');
  $('#modal').dataset.locked = opt.locked ? '1' : '';
  icons();
}
function closeModal() {
  if ($('#modal').dataset.locked === '1') return;
  $('#modal').classList.add('hidden');
}
document.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) closeModal(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });

/** Kartu error standar dengan tombol "Coba Lagi" (tidak pernah loading tanpa akhir) */
function errorCard(message, retryFnName) {
  return `<div class="card" style="text-align:center;padding:32px">
    <div class="h3">Gagal memuat data</div>
    <p class="muted">${esc(message)}</p>
    ${retryFnName ? `<button class="btn btn-outline" onclick="${retryFnName}()"><i data-lucide="rotate-ccw"></i> Coba Lagi</button>` : ''}
  </div>`;
}

/* ---------- 4. MODE GELAP (tersimpan per perangkat) ---------- */
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  const b = $('#btnTheme');
  if (b) { b.innerHTML = `<i data-lucide="${theme === 'dark' ? 'sun' : 'moon'}"></i>`; icons(); }
}
function toggleTheme() {
  const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
  prefs.set('pr_theme', next);
  applyTheme(next);
}

async function doLogout() {
  try { await api('payrollLogout'); } catch (e) {}
  store.del('pr_token_slip');
  App.token = null;
  resetPin(); showSlipScreen('slipLogin');
  toast('Anda telah keluar.', 'info');
}

/* =====================================================================
   6. PORTAL KARYAWAN "SLIP SAYA"
   ===================================================================== */
function showSlipScreen(id) {
  ['slipLogin', 'slipChangePin', 'slipShell'].forEach((s) => $('#' + s).classList.toggle('hidden', s !== id));
  window.scrollTo(0, 0);
}

/** Kotak PIN 6 digit + keypad angka besar (ramah jempol mandor di kebun) */
function renderPinUI() {
  // 8 kotak: 6 untuk PIN biasa, 2 tambahan muncul otomatis untuk PIN awal tanggal lahir (DDMMYYYY)
  $('#pinBoxes').innerHTML = Array.from({ length: 8 }, (_, i) => `<div class="pin-box${i > 5 ? ' extra' : ''}" data-i="${i}"></div>`).join('');
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'HAPUS', '0', 'DEL'];
  $('#keypad').innerHTML = keys.map((k) =>
    k === 'DEL' ? `<button data-k="DEL" aria-label="Hapus satu"><i data-lucide="delete"></i></button>`
      : k === 'HAPUS' ? `<button data-k="CLR" class="kp-sm">HAPUS</button>`
        : `<button data-k="${k}">${k}</button>`).join('');
  updatePinBoxes();
  icons();
}

function updatePinBoxes() {
  const n = App.slip.pin.length;
  $$('.pin-box').forEach((b, i) => {
    b.classList.toggle('filled', i < n);
    b.classList.toggle('active', i === n);
    if (i > 5) b.classList.toggle('hidden', n < 6); // kotak ke-7 & 8 hanya saat mengetik tanggal lahir
  });
}

function resetPin() { App.slip.pin = ''; updatePinBoxes(); }

function onKeypad(k) {
  if (k === 'DEL') App.slip.pin = App.slip.pin.slice(0, -1);
  else if (k === 'CLR') App.slip.pin = '';
  else if (App.slip.pin.length < 8) App.slip.pin += k; // 8 digit untuk PIN awal tanggal lahir
  updatePinBoxes();
  $('#pinError').classList.add('hidden');
}

/* Cek nomor registrasi saat diketik (jeda 500 ms) → tampilkan nama & jabatan */
let empTimer = null;
function onEmpIdInput() {
  clearTimeout(empTimer);
  const v = $('#empIdInput').value.replace(/\D/g, '');
  $('#empConfirm').classList.add('hidden');
  App.slip.empOk = false;
  if (v.length < 6) return;
  empTimer = setTimeout(async () => {
    try {
      const d = await apiPublic('payrollCekNomor', v);
      App.slip.empOk = true;
      $('#empConfirm').innerHTML = `<b>${esc(d.nama)}</b><br>${esc(d.jabatan)} · ${esc(d.org)}`;
      $('#empConfirm').classList.remove('hidden');
    } catch (err) {
      $('#empConfirm').innerHTML = esc(err.message);
      $('#empConfirm').classList.remove('hidden');
    }
  }, 500);
}

async function submitSlipLogin() {
  const empId = $('#empIdInput').value.replace(/\D/g, '');
  const pin = App.slip.pin;
  const errBox = $('#pinError');
  errBox.classList.add('hidden');
  if (!empId) { errBox.textContent = 'Isi nomor registrasi terlebih dahulu.'; errBox.classList.remove('hidden'); return; }
  if (pin.length !== 6 && pin.length !== 8) { errBox.textContent = 'Masukkan 6 digit PIN (atau 8 digit tanggal lahir untuk login pertama).'; errBox.classList.remove('hidden'); return; }
  const btn = $('#btnLoginSlip');
  setBusy(btn, true, 'Memeriksa...');
  try {
    const d = await apiPublic('payrollLoginKaryawan', empId, pin);
    App.token = d.token;
    store.set('pr_token_slip', d.token);
    App.slip.profil = d.profil;
    resetPin();
    if (d.mustChangePin) { showSlipScreen('slipChangePin'); }
    else { await loadSlipShell(); }
  } catch (err) {
    errBox.textContent = err.message;
    errBox.classList.remove('hidden');
    $('#pinBoxes').classList.add('shake');
    setTimeout(() => $('#pinBoxes').classList.remove('shake'), 400);
    resetPin();
  } finally { setBusy(btn, false); }
}

/* Checklist aturan PIN berubah hijau saat terpenuhi */
function checkPinRules() {
  const p = $('#pinBaru').value, p2 = $('#pinBaru2').value;
  const rules = {
    len: /^\d{6}$/.test(p),
    seq: p.length === 6 && '0123456789'.indexOf(p) < 0 && '9876543210'.indexOf(p) < 0,
    same: p.length === 6 && !/^(\d)\1{5}$/.test(p),
    match: p.length === 6 && p === p2
  };
  $$('#pinRules li').forEach((li) => li.classList.toggle('ok', !!rules[li.dataset.rule]));
  return Object.values(rules).every(Boolean);
}

async function submitGantiPin() {
  const err = $('#pinChangeError');
  err.classList.add('hidden');
  if (!checkPinRules()) { err.textContent = 'Lengkapi semua syarat PIN terlebih dahulu.'; err.classList.remove('hidden'); return; }
  const btn = $('#btnSimpanPin');
  setBusy(btn, true, 'Menyimpan...');
  try {
    await api('payrollGantiPin', $('#pinLama').value, $('#pinBaru').value);
    ['pinLama', 'pinBaru', 'pinBaru2'].forEach((id) => { $('#' + id).value = ''; });
    toast('PIN baru berhasil dibuat.', 'success');
    await loadSlipShell();
  } catch (e) { err.textContent = e.message; err.classList.remove('hidden'); }
  finally { setBusy(btn, false); }
}

async function loadSlipShell() {
  const d = await api('payrollSlipBootstrap');
  App.slip.profil = d.profil;
  if (d.mustChangePin) { showSlipScreen('slipChangePin'); return; }
  $('#slipUnit').textContent = [d.perusahaan, d.unit].filter(Boolean).join(' · ');
  showSlipScreen('slipShell');
  // Dibuka dari link WA/email (?app=slip&t=...) → langsung tampilkan slip periode tsb
  const t = window.__APP__ && window.__APP__.slipToken;
  if (t && !App.slip.tokenDipakai) { App.slip.tokenDipakai = true; showSlipTab('beranda', { token: t }); }
  else showSlipTab('beranda');
}

/* Tab bawah portal: Slip Gaji · Riwayat · Pinjaman · Profil */
function kepala() {
  const p = App.slip.profil || {};
  return `<div class="card"><div class="kpi-label">${esc(p.org || '')}</div><div class="h2">Halo, ${esc(p.nama || '')}</div>
    <div class="muted mono">${esc(p.empId || '')} · ${esc(p.jabatan || '')}</div></div>`;
}
function tampilSlip(host, d) {
  host.innerHTML = kepala() + `<div class="card"><div class="kpi-label">Slip gaji ${esc(d.periode.nama)}</div>
    <div class="h2 mono">${rupiah(d.ringkas.thp)}</div><div class="muted">Upah kotor ${rupiah(d.ringkas.bruto)} · potongan ${rupiah(d.ringkas.potongan)}</div>
    <iframe id="slipFrame" title="Slip" style="width:100%;border:1px solid var(--c-border);border-radius:8px;min-height:380px;margin-top:10px;background:#fff"></iframe>
    <button class="btn btn-primary btn-block" id="btnUnduhPdf" style="margin-top:10px"><i data-lucide="download"></i> Unduh PDF</button></div>`;
  const f = $('#slipFrame'), doc = f.contentWindow.document;
  doc.open(); doc.write('<html><head><meta charset="utf-8"><style>' + d.css + 'body{margin:6px}.slip{font-size:11px}</style></head><body>' + d.html + '</body></html>'); doc.close();
  setTimeout(() => { try { f.style.height = (doc.body.scrollHeight + 16) + 'px'; } catch (e) {} }, 60);
  $('#btnUnduhPdf').onclick = async (e) => {
    const btn = e.currentTarget; setBusy(btn, true, 'Menyiapkan PDF...');
    try { const x = await api('payrollSlipSayaPdf', d.periode.id); unduhPdf(x.base64, x.nama); }
    catch (er) { toast(er.message, 'error'); } finally { setBusy(btn, false); }
  };
  icons();
}
function unduhPdf(b64, nama) {
  const bin = atob(b64), arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([arr], { type: 'application/pdf' })); a.download = nama;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}
async function showSlipTab(tab, opt) {
  opt = opt || {};
  $$('#bottomNav button').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
  const host = $('#slipHost');
  host.innerHTML = kepala() + '<div class="card"><div class="skel" style="height:80px"></div></div>';
  try {
    if (tab === 'beranda') {
      if (opt.token || opt.periode) { tampilSlip(host, await api('payrollSlipSayaDetail', opt.periode || '', opt.token || '')); return; }
      const list = await api('payrollSlipSayaDaftar');
      if (!list.length) { host.innerHTML = kepala() + '<div class="page-placeholder"><div class="h3">Belum ada slip</div><p>Slip tampil setelah gaji periode berjalan disetujui dan dibayarkan.</p></div>'; return; }
      tampilSlip(host, await api('payrollSlipSayaDetail', list[0].id, ''));
    } else if (tab === 'riwayat') {
      const list = await api('payrollSlipSayaDaftar');
      host.innerHTML = kepala() + (list.length ? list.map((r) => `<div class="card" style="display:flex;justify-content:space-between;align-items:center;gap:8px">
        <div><b>${esc(r.nama)}</b><div class="muted">Dibayar ${esc(r.tglBayar || '-')}</div></div>
        <div style="text-align:right"><div class="mono" style="font-weight:700">${rupiah(r.thp)}</div><button class="btn btn-outline btn-sm" data-per="${esc(r.id)}">Lihat</button></div></div>`).join('')
        : '<div class="page-placeholder"><div class="h3">Belum ada riwayat slip</div></div>');
      host.onclick = (e) => { const b = e.target.closest('[data-per]'); if (b) { host.onclick = null; showSlipTab('beranda', { periode: b.dataset.per }); } };
    } else if (tab === 'pinjaman') {
      const rows = await api('payrollSlipSayaMotor');
      host.innerHTML = kepala() + (rows.length ? rows.map((m) => `<div class="card"><div class="kpi-label">${esc(m.noSurat || m.id)} · ${esc(m.status)}</div>
        <div class="h3">${esc(m.merk)} ${esc(m.nopol)}</div><div class="muted">Angsuran ${rupiah(m.angsuran)} × ${m.tenor} bln · sisa potongan Anda <b>${rupiah(m.sisa)}</b></div>
        <table style="width:100%;font-size:12px;margin-top:8px">${m.jadwal.map((j) => `<tr><td>${j.ke === 0 ? 'DP' : 'Ke-' + j.ke}</td><td>${esc(j.periode)}</td><td style="text-align:right">${rupiah(j.kary)}</td><td>${esc(j.status)}</td></tr>`).join('')}</table></div>`).join('')
        : '<div class="page-placeholder"><div class="h3">Tidak ada pinjaman / cicilan</div></div>');
    } else {
      const p = App.slip.profil || {};
      host.innerHTML = kepala() + `<div class="card"><div class="kpi-label">Profil</div><p>No. Reg: <b class="mono">${esc(p.empId || '')}</b><br>Jabatan: ${esc(p.jabatan || '-')}<br>Bagian: ${esc(p.org || '-')}</p>
        <button class="btn btn-outline btn-block" id="btnKeGantiPin"><i data-lucide="key-round"></i> Ganti PIN</button>
        <button class="btn btn-outline btn-block" id="btnKeluar2" style="margin-top:8px"><i data-lucide="log-out"></i> Keluar</button></div>`;
      $('#btnKeGantiPin').onclick = () => showSlipScreen('slipChangePin');
      $('#btnKeluar2').onclick = doLogout;
      icons();
    }
  } catch (e) {
    host.innerHTML = kepala() + errorCard(e.message);
  }
}

function showLupaPin() {
  openModal({
    title: 'Lupa PIN',
    html: `<p>Silakan datang ke <b>Loket HRBP</b> dengan membawa KTP, atau hubungi HRBP lewat WhatsApp.
           PIN akan direset menjadi tanggal lahir Anda (DDMMYYYY) dan wajib diganti saat login.</p>
           <p class="muted">Jika salah PIN 5 kali, akun terbuka otomatis setelah 15 menit.</p>`,
    buttons: [{ label: 'Mengerti', cls: 'btn-primary' }]
  });
}

function bindSlipEvents() {
  renderPinUI();
  $('#empIdInput').addEventListener('input', onEmpIdInput);
  $('#keypad').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) onKeypad(b.dataset.k); });
  // Keyboard fisik juga bisa dipakai untuk mengetik PIN
  document.addEventListener('keydown', (e) => {
    if ($('#slipLogin').classList.contains('hidden') || document.activeElement === $('#empIdInput')) return;
    if (/^\d$/.test(e.key)) onKeypad(e.key);
    else if (e.key === 'Backspace') onKeypad('DEL');
    else if (e.key === 'Enter') submitSlipLogin();
  });
  $('#btnLoginSlip').addEventListener('click', submitSlipLogin);
  $('#btnLupaPin').addEventListener('click', showLupaPin);
  ['pinBaru', 'pinBaru2'].forEach((id) => $('#' + id).addEventListener('input', checkPinRules));
  $('#btnSimpanPin').addEventListener('click', submitGantiPin);
  $('#btnSlipLogout').addEventListener('click', doLogout);
  $('#bottomNav').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) showSlipTab(b.dataset.tab); });
}

/* =====================================================================
   7. START — jalan sekali saat halaman selesai dimuat
   ===================================================================== */
document.addEventListener('DOMContentLoaded', async () => {
  applyTheme(prefs.get('pr_theme') || 'light');
  $$('.js-version').forEach((el) => { el.textContent = (window.__APP__ && window.__APP__.version) || ''; });

  const saved = store.get('pr_token_slip');
  try {
    $('#slipApp').classList.remove('hidden');
    bindSlipEvents();
    if (saved) { App.token = saved; await loadSlipShell(); } else { showSlipScreen('slipLogin'); }
  } catch (err) {
    // Token lama tidak berlaku → tampilkan login
    store.del('pr_token_slip');
    App.token = null;
    showSlipScreen('slipLogin');
  } finally {
    icons();
    $('#bootLoader').classList.add('hidden');
  }
});

