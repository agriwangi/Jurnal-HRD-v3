const STATE = {
 user: null,
 currentAdminPage: "dashboard",
 currentEmpPage: "home",
 isMobile: window.innerWidth < 1025,
 formulaCache: {}
};

document.addEventListener("DOMContentLoaded", function() {
 try {
  stdPasangXlsx_();
 } catch (eStd) {}
 window.addEventListener("load", function() {
  try {
   stdPasangXlsx_();
  } catch (eStd2) {}
 });
 applyStoredTheme();
 bindGlobalUI();
 if (window.MTX) MTX.mulai(); else showLoginScreen();
 initTambahKeLayarUtama_();
});

let a2hsDeferredPrompt_ = null;

window.addEventListener("beforeinstallprompt", function(e) {
 e.preventDefault();
 a2hsDeferredPrompt_ = e;
 if (STATE.isMobile) tampilkanBannerTambahLayarUtama_("android");
});

window.addEventListener("appinstalled", function() {
 const b = document.getElementById("a2hsBanner");
 if (b) b.remove();
 try {
  localStorage.setItem("a2hsDismissed", "1");
 } catch (e) {}
});

function sudahDismissTambahLayarUtama_() {
 try {
  return localStorage.getItem("a2hsDismissed") === "1";
 } catch (e) {
  return false;
 }
}

function tampilkanBannerTambahLayarUtama_(mode) {
 if (document.getElementById("a2hsBanner")) return;
 const banner = document.createElement("div");
 banner.id = "a2hsBanner";
 banner.className = "a2hs-banner";
 if (mode === "ios") {
  banner.innerHTML = '<div class="a2hs-banner-text"><i class="bi bi-phone"></i> Tambahkan Jurnal HRD ke Layar Utama: ketuk tombol <b>Bagikan</b> <i class="bi bi-box-arrow-up"></i> lalu pilih <b>"Tambah ke Layar Utama"</b>.</div>' + '<button type="button" class="a2hs-banner-close" id="a2hsBannerClose" aria-label="Tutup">&times;</button>';
 } else {
  banner.innerHTML = '<div class="a2hs-banner-text"><i class="bi bi-phone"></i> Sematkan Jurnal HRD di layar utama HP supaya tidak perlu ketik alamat link lagi.</div>' + '<button type="button" class="a2hs-banner-btn" id="a2hsBannerInstall">Tambahkan</button>' + '<button type="button" class="a2hs-banner-close" id="a2hsBannerClose" aria-label="Tutup">&times;</button>';
 }
 document.body.appendChild(banner);
 document.getElementById("a2hsBannerClose").onclick = function() {
  banner.remove();
  try {
   localStorage.setItem("a2hsDismissed", "1");
  } catch (e) {}
 };
 const installBtn = document.getElementById("a2hsBannerInstall");
 if (installBtn) {
  installBtn.onclick = function() {
   if (!a2hsDeferredPrompt_) return;
   a2hsDeferredPrompt_.prompt();
   a2hsDeferredPrompt_.userChoice.finally(function() {
    a2hsDeferredPrompt_ = null;
    banner.remove();
   });
  };
 }
}

function initTambahKeLayarUtama_() {
 const sudahStandalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
 if (sudahStandalone) return;
 if (sudahDismissTambahLayarUtama_()) return;
 if (!STATE.isMobile) return;
 const ua = navigator.userAgent || "";
 const isIOS = /iPhone|iPad|iPod/i.test(ua) && !window.MSStream;
 if (isIOS) {
  tampilkanBannerTambahLayarUtama_("ios");
 }
}

function resetLoginForm_() {}

function showLoginScreen() {
 if (window.MTX) MTX.masuk();
}

function bootApp() {
 document.getElementById("view-login").classList.add("d-none");
 const isEmployee = STATE.user.role === "Karyawan";
 if (isEmployee) {
  document.getElementById("view-employee-shell").classList.remove("d-none");
  initEmployeeAvatar();
  if (STATE.user.employeeId) {
   runServer("getKaryawanDenganKeluarga", [ STATE.user.employeeId ], function(res) {
    if (res && res.success && res.data && res.data.karyawan) {
     STATE.user.jabatan = res.data.karyawan.JobPosition;
     STATE.user.divisi = res.data.karyawan.Divisi;
    }
    navigateToEmp("home");
   }, {
    silent: true,
    onError: function() {
     navigateToEmp("home");
    }
   });
  } else {
   navigateToEmp("home");
  }
 } else {
  document.getElementById("view-admin-shell").classList.remove("d-none");
  initAdminSidebarUser();
  if (STATE.user.role !== "Super Admin") {
   const pengaturanNav = document.querySelector(".nav-item-admin-only");
   if (pengaturanNav) pengaturanNav.classList.add("d-none");
  }
  applyModuleAccessNav_();
  const landingPage = resolveLandingAdminPage_(PAGE_TITLES.administrasi ? "administrasi" : "dashboard");
  if (landingPage) {
   navigateTo(landingPage);
  } else {
   showNoAccessState_();
  }
 }
}

function hasModuleAccess_(page) {
 if (!STATE.user || STATE.user.role === "Super Admin" || !STATE.user.accessMap) return true;
 return STATE.user.accessMap[page] !== "tanpa_akses";
}

function applyModuleAccessNav_() {
 if (!STATE.user || STATE.user.role === "Super Admin" || !STATE.user.accessMap) return;
 document.querySelectorAll("#sidebarNav .nav-item[data-page]").forEach(function(el) {
  if (!hasModuleAccess_(el.dataset.page)) el.classList.add("d-none");
 });
}

function resolveLandingAdminPage_(preferred) {
 if (!STATE.user || STATE.user.role === "Super Admin" || !STATE.user.accessMap) return preferred;
 if (hasModuleAccess_(preferred)) return preferred;
 const firstAllowed = Object.keys(STATE.user.accessMap).find(function(k) {
  return STATE.user.accessMap[k] !== "tanpa_akses";
 });
 return firstAllowed || null;
}

function getModuleAccessLevel_(page) {
 if (!STATE.user || STATE.user.role === "Super Admin" || !STATE.user.accessMap) return "kelola";
 return STATE.user.accessMap[page] || "tanpa_akses";
}

function nonaktifkanSemuaTombol_(container) {
 if (!container) return;
 container.querySelectorAll("button").forEach(function(btn) {
  if (!btn.disabled) btn.disabled = true;
 });
}

function terapkanModeLihatSaja_(page, target) {
 if (getModuleAccessLevel_(page) !== "lihat") return;
 nonaktifkanSemuaTombol_(target);
 if (target._lihatSajaObserver) return;
 const observer = new MutationObserver(function() {
  nonaktifkanSemuaTombol_(target);
 });
 observer.observe(target, {
  childList: true,
  subtree: true,
  attributes: true,
  attributeFilter: [ "disabled" ]
 });
 target._lihatSajaObserver = observer;
}

function terapkanModeLihatSajaOverlay_() {
 if (getModuleAccessLevel_(STATE.currentAdminPage) !== "lihat") return;
 const modalEl = document.getElementById("genericModal");
 const slideoverEl = document.getElementById("genericSlideover");
 nonaktifkanSemuaTombol_(modalEl);
 nonaktifkanSemuaTombol_(slideoverEl);
 [ modalEl, slideoverEl ].forEach(function(el) {
  if (!el || el._lihatSajaObserver) return;
  const observer = new MutationObserver(function() {
   if (getModuleAccessLevel_(STATE.currentAdminPage) === "lihat") nonaktifkanSemuaTombol_(el);
  });
  observer.observe(el, {
   childList: true,
   subtree: true,
   attributes: true,
   attributeFilter: [ "disabled" ]
  });
  el._lihatSajaObserver = observer;
 });
}

function showNoAccessState_() {
 document.getElementById("topbarTitle").textContent = "Akses Belum Diatur";
 document.getElementById("topbarFilters").innerHTML = "";
 document.querySelectorAll(".app-main .page-section").forEach(function(el) {
  el.classList.add("d-none");
 });
 let msgEl = document.getElementById("noAccessMessage");
 if (!msgEl) {
  msgEl = document.createElement("div");
  msgEl.id = "noAccessMessage";
  document.getElementById("contentArea").appendChild(msgEl);
 }
 msgEl.innerHTML = '<div class="empty-state" style="min-height:60vh;">' + '<i class="bi bi-shield-lock" style="font-size:40px;"></i>' + '<p class="fw-600" style="margin:0;">Akun Anda belum diberi akses ke menu apa pun</p>' + '<p class="text-sm" style="margin:0;">Hubungi Super Admin untuk mengatur Hak Akses Staf HRD di menu Pengaturan.</p></div>';
}

function initAdminSidebarUser() {
 const initials = (STATE.user.nama || "?").split(" ").map(w => w[0]).slice(0, 2).join("").toUpperCase();
 document.getElementById("sidebarAvatar").textContent = initials;
 document.getElementById("topbarAvatar").textContent = initials;
 document.getElementById("sidebarUserName").textContent = STATE.user.nama || "-";
 document.getElementById("sidebarUserRole").textContent = STATE.user.role || "-";
}

function initEmployeeAvatar() {
 const initials = (STATE.user.nama || "?").split(" ").map(w => w[0]).slice(0, 2).join("").toUpperCase();
 document.getElementById("empTopbarAvatar").textContent = initials;
}

function bindGlobalUI() {
 document.getElementById("sidebarNav").addEventListener("click", function(e) {
  const item = e.target.closest(".nav-item");
  if (!item) return;
  e.preventDefault();
  navigateTo(item.dataset.page);
  closeSidebarMobile();
 });
 document.querySelectorAll(".emp-nav-item").forEach(function(item) {
  item.addEventListener("click", function(e) {
   e.preventDefault();
   navigateToEmp(item.dataset.empPage);
  });
 });
 document.getElementById("btnHamburger").addEventListener("click", openSidebarMobile);
 document.getElementById("sidebarOverlay").addEventListener("click", closeSidebarMobile);
 document.getElementById("btnDarkMode").addEventListener("click", toggleDarkMode);
 document.getElementById("btnLogout").addEventListener("click", function(e) {
  e.preventDefault();
  window.top.location.href = "https://accounts.google.com/Logout";
 });
 document.getElementById("btnCloseSlideover").addEventListener("click", closeSlideover);
 document.getElementById("btnCloseModal").addEventListener("click", closeModal);
 document.getElementById("modalBackdrop").addEventListener("click", function() {
  closeSlideover();
  closeModal();
 });
}

function openSidebarMobile() {
 document.getElementById("sidebar").classList.add("show");
 document.getElementById("sidebarOverlay").classList.add("show");
}

function closeSidebarMobile() {
 document.getElementById("sidebar").classList.remove("show");
 document.getElementById("sidebarOverlay").classList.remove("show");
}

function applyStoredTheme() {
 try {
  const saved = localStorage.getItem("jurnalhrd_theme");
  if (saved === "dark") document.documentElement.setAttribute("data-theme", "dark");
 } catch (e) {}
}

function toggleDarkMode() {
 const isDark = document.documentElement.getAttribute("data-theme") === "dark";
 if (isDark) {
  document.documentElement.removeAttribute("data-theme");
  try {
   localStorage.setItem("jurnalhrd_theme", "light");
  } catch (e) {}
 } else {
  document.documentElement.setAttribute("data-theme", "dark");
  try {
   localStorage.setItem("jurnalhrd_theme", "dark");
  } catch (e) {}
 }
}

function showToast(type, message) {
 const icons = {
  success: "bi-check-circle-fill",
  error: "bi-x-circle-fill",
  info: "bi-info-circle-fill",
  warning: "bi-exclamation-triangle-fill"
 };
 const el = document.createElement("div");
 el.className = "toast-custom toast-" + type;
 el.innerHTML = '<i class="bi ' + (icons[type] || icons.info) + '"></i><span>' + escapeHtml(message) + "</span>";
 document.getElementById("toastContainer").appendChild(el);
 setTimeout(function() {
  el.remove();
 }, 3e3);
}

function showLoader() {
 document.getElementById("globalLoader").classList.remove("d-none");
}

function hideLoader() {
 document.getElementById("globalLoader").classList.add("d-none");
}

const MODUL_KLIEN_CACHE_ = {};

function muatModulKlien_(nama, api) {
 if (MODUL_KLIEN_CACHE_[nama]) return Promise.resolve(MODUL_KLIEN_CACHE_[nama]);
 return new Promise(function(resolve, reject) {
  google.script.run.withSuccessHandler(function(res) {
   if (!res || !res.success || !res.data || !res.data.kode) return reject(new Error(res && res.message || "Modul " + nama + " tidak tersedia."));
   try {
    window.__JHRD_MODUL = window.__JHRD_MODUL || {};
    const el = document.createElement("script");
    el.textContent = res.data.kode;
    document.head.appendChild(el);
    const pabrik = window.__JHRD_MODUL[nama];
    if (typeof pabrik !== "function") throw new Error("Modul " + nama + " rusak.");
    MODUL_KLIEN_CACHE_[nama] = pabrik(api || {});
    resolve(MODUL_KLIEN_CACHE_[nama]);
   } catch (e) {
    reject(e);
   }
  }).withFailureHandler(function(e) {
   reject(new Error(e && e.message || "Gagal memuat modul."));
  }).mtCall(window.MTX ? MTX.token() : null, "getModulKlien", [ nama ]);
 });
}

function runServer(fnName, args, onSuccess, opts) {
 opts = opts || {};
 if (!opts.silent) showLoader();
 let settled = false;
 let timeoutId = null;
 if (opts.timeoutMs > 0) {
  timeoutId = setTimeout(function() {
   if (settled) return;
   settled = true;
   if (!opts.silent) hideLoader();
   showToast("error", "Server terlalu lama merespons. Coba lagi.");
   if (opts.onError) opts.onError({
    message: "Timeout menunggu respons server."
   });
  }, opts.timeoutMs);
 }
 let call = google.script.run.withSuccessHandler(function(res) {
  if (settled) return;
  settled = true;
  if (timeoutId) clearTimeout(timeoutId);
  if (!opts.silent) hideLoader();
  if (res && res.success === false) {
   if (window.MTX && MTX.cobaUlangAbsen(fnName, args || [], onSuccess, opts, res.message)) return;
   if (window.MTX && MTX.tanganiKode(res)) {
    if (opts.onError) opts.onError(res);
    return;
   }
   showToast(res.kode === "HANYA_LIHAT" || res.kode === "BATAS_KARYAWAN" ? "warning" : "error", res.message || "Terjadi kesalahan.");
   if (opts.onError) opts.onError(res);
   return;
  }
  onSuccess(res);
 }).withFailureHandler(function(err) {
  if (settled) return;
  settled = true;
  if (timeoutId) clearTimeout(timeoutId);
  if (!opts.silent) hideLoader();
  if (window.MTX && MTX.cobaUlangAbsen(fnName, args || [], onSuccess, opts, err && err.message || "Gagal terhubung ke server.")) return;
  showToast("error", err && err.message ? err.message : "Gagal terhubung ke server.");
  if (opts.onError) opts.onError(err);
 });
 call.mtCall(window.MTX ? MTX.token() : null, fnName, args || []);
}

function openSlideover(title, bodyHtml, footerHtml) {
 document.getElementById("slideoverTitle").textContent = title;
 document.getElementById("slideoverBody").innerHTML = bodyHtml;
 document.getElementById("slideoverFooter").innerHTML = footerHtml || "";
 document.getElementById("modalBackdrop").classList.remove("d-none");
 document.getElementById("genericSlideover").classList.add("show");
 terapkanModeLihatSajaOverlay_();
}

function closeSlideover() {
 document.getElementById("genericSlideover").classList.remove("show");
 if (!document.getElementById("genericModal").classList.contains("show")) {
  document.getElementById("modalBackdrop").classList.add("d-none");
 }
}

function openModal(title, bodyHtml, footerHtml) {
 document.getElementById("modalTitle").textContent = title;
 document.getElementById("modalBody").innerHTML = bodyHtml;
 document.getElementById("modalFooter").innerHTML = footerHtml || "";
 document.getElementById("modalBackdrop").classList.remove("d-none");
 document.getElementById("genericModal").classList.add("show");
 terapkanModeLihatSajaOverlay_();
}

function closeModal() {
 document.getElementById("genericModal").classList.remove("show");
 if (!document.getElementById("genericSlideover").classList.contains("show")) {
  document.getElementById("modalBackdrop").classList.add("d-none");
 }
}

function escapeHtml(str) {
 if (str === null || str === undefined) return "";
 return String(str).replace(/[&<>"']/g, function(c) {
  return {
   "&": "&amp;",
   "<": "&lt;",
   ">": "&gt;",
   '"': "&quot;",
   "'": "&#39;"
  }[c];
 });
}

function fmtCurrency(n) {
 n = Number(n) || 0;
 return "Rp " + n.toLocaleString("id-ID");
}

function stdKunciIdKlien_(v) {
 if (v === null || v === undefined) return "";
 let t = typeof v === "number" ? Number.isInteger(v) ? v.toFixed(0) : String(v) : String(v);
 t = t.trim().toUpperCase().replace(/[\s.\-]/g, "");
 return /^\d+$/.test(t) ? t.replace(/^0+/, "") || "0" : t;
}

function stdSamaIdKlien_(a, b) {
 const x = stdKunciIdKlien_(a);
 return !!x && x === stdKunciIdKlien_(b);
}

const STD_DUA_ = n => ("0" + n).slice(-2);

function stdKeDate_(d) {
 if (d === null || d === undefined || d === "") return null;
 if (d instanceof Date) return isNaN(d.getTime()) ? null : d;
 const s = String(d).trim();
 let m = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?(Z|[+-]\d{2}:?\d{2})?)?$/.exec(s);
 if (m) {
  if (m[7]) {
   const z = new Date(s);
   return isNaN(z.getTime()) ? null : z;
  }
  return new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0));
 }
 m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?: (\d{1,2}):(\d{2})(?::(\d{2}))?)?$/.exec(s);
 if (m) return new Date(+m[3], +m[2] - 1, +m[1], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0));
 return null;
}

function fmtDate(d) {
 if (!d) return "-";
 const dt = stdKeDate_(d) || (/^\d{4}-\d{2}-\d{2}T/.test(String(d)) ? new Date(d) : null);
 if (!dt || isNaN(dt.getTime())) return d;
 return STD_DUA_(dt.getDate()) + "/" + STD_DUA_(dt.getMonth() + 1) + "/" + dt.getFullYear();
}

function fmtTanggalJam(d) {
 const dt = stdKeDate_(d);
 if (!dt) return d ? String(d) : "-";
 return fmtDate(dt) + " " + STD_DUA_(dt.getHours()) + ":" + STD_DUA_(dt.getMinutes());
}

function stdTampilNilai_(v) {
 if (v instanceof Date) return fmtDate(v);
 if (typeof v !== "string") return v;
 if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return fmtDate(v);
 if (/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(:\d{2})?(\.\d+)?(Z|[+-]\d{2}:?\d{2})?$/.test(v)) {
  const dt = stdKeDate_(v);
  if (!dt) return v;
  return dt.getHours() || dt.getMinutes() ? fmtTanggalJam(dt) : fmtDate(dt);
 }
 return v;
}

function stdJenisKolomKlien_(judul) {
 const s = String(judul == null ? "" : judul).trim().toLowerCase().replace(/\s+/g, " ");
 if (!s || /tempat/.test(s)) return "";
 if (/^(employee ?id|employeeid|id karyawan|reg\.?|no\.? ?reg\.?|nomor reg(ister)?|nik|nik ktp|no\.? ?ktp|npwp|kk|no_kk|hp|nohp|no_hp|telepon|telp|handphone|whatsapp|mobile phone|mobilephone|phone)$/.test(s)) return "teks";
 if (/\b(no|nomor)\.?[\s._]*(kk|kartu keluarga|rek(ening)?|hp|telp|telepon|handphone|wa|whatsapp|kpj|bpjs[\w ]*|npwp|ktp|reg|nik)\b/.test(s)) return "teks";
 if (/^no[._ ]?(bpjs|rek|kk|hp|telp)/.test(s) || /(rekening|account number|bank account)$/.test(s) || /^(bankaccount|bpjsketenagakerjaan|bpjskesehatan|nokk|npwp)$/.test(s)) return "teks";
 return "";
}

function stdPasangXlsx_() {
 if (typeof XLSX === "undefined" || !XLSX.utils || XLSX.utils.__stdTerpasang) return;
 const U = XLSX.utils;
 const asliToJson = U.sheet_to_json, asliAoa = U.aoa_to_sheet, asliJson = U.json_to_sheet;
 function rapikanSheet(ws) {
  if (!ws || !ws["!ref"] || ws.__stdRapi) return;
  let r;
  try {
   r = U.decode_range(ws["!ref"]);
  } catch (e) {
   return;
  }
  const kolomTeks = {};
  for (let R = r.s.r; R <= Math.min(r.e.r, r.s.r + 15); R++) {
   for (let C = r.s.c; C <= r.e.c; C++) {
    const c = ws[U.encode_cell({
     r: R,
     c: C
    })];
    if (c && c.t === "s" && kolomTeks[C] === undefined && stdJenisKolomKlien_(c.v) === "teks") kolomTeks[C] = R;
   }
  }
  Object.keys(ws).forEach(function(addr) {
   if (addr.charAt(0) === "!") return;
   const c = ws[addr];
   if (!c) return;
   let pos;
   try {
    pos = U.decode_cell(addr);
   } catch (e) {
    return;
   }
   if (c.t === "d" && c.v instanceof Date && !isNaN(c.v.getTime())) {
    const d = c.v;
    c.w = d.getHours() || d.getMinutes() ? fmtTanggalJam(d) : fmtDate(d);
    return;
   }
   if (c.t !== "n" || typeof c.v !== "number") return;
   const diTeks = kolomTeks[pos.c] !== undefined && pos.r > kolomTeks[pos.c];
   if (diTeks) {
    const w = String(c.w == null ? "" : c.w).trim();
    const digitUtuh = Number.isInteger(c.v) ? c.v.toFixed(0) : String(c.v);
    c.t = "s";
    c.v = /^\d+$/.test(w) && w.length >= digitUtuh.length ? w : digitUtuh;
    c.w = c.v;
    delete c.z;
   } else if (Number.isInteger(c.v) && Math.abs(c.v) >= 1e9 && /e/i.test(String(c.w || ""))) {
    c.w = c.v.toFixed(0);
   }
  });
  try {
   Object.defineProperty(ws, "__stdRapi", {
    value: true,
    enumerable: false
   });
  } catch (e) {}
 }
 function tglKeluar(v) {
  if (v instanceof Date) return isNaN(v.getTime()) ? "" : v.getHours() || v.getMinutes() ? fmtTanggalJam(v) : fmtDate(v);
  if (typeof v === "string" && /^\d{4}-\d{2}-\d{2}([ T]\d{2}:\d{2}(:\d{2})?(\.\d+)?(Z|[+-]\d{2}:?\d{2})?)?$/.test(v)) return stdTampilNilai_(v);
  return v;
 }
 U.sheet_to_json = function(ws, opts) {
  try {
   rapikanSheet(ws);
  } catch (e) {}
  return asliToJson.apply(this, arguments);
 };
 U.aoa_to_sheet = function(aoa, opts) {
  const baru = Array.isArray(aoa) ? aoa.map(row => Array.isArray(row) ? row.map(tglKeluar) : row) : aoa;
  return asliAoa.call(this, baru, opts);
 };
 if (asliJson) U.json_to_sheet = function(arr, opts) {
  const baru = Array.isArray(arr) ? arr.map(function(o) {
   if (!o || typeof o !== "object") return o;
   const x = {};
   Object.keys(o).forEach(k => {
    x[k] = tglKeluar(o[k]);
   });
   return x;
  }) : arr;
  return asliJson.call(this, baru, opts);
 };
 U.__stdTerpasang = true;
}

function skeletonRows(n, cols) {
 let html = "";
 for (let i = 0; i < n; i++) {
  html += "<tr>";
  for (let j = 0; j < cols; j++) html += '<td><div class="skeleton" style="height:14px;width:' + (60 + Math.random() * 30) + '%"></div></td>';
  html += "</tr>";
 }
 return html;
}

function emptyState(message, ctaHtml) {
 return '<div class="empty-state"><div class="placeholder-box" style="width:80px;height:80px;"></div>' + "<div>" + escapeHtml(message) + "</div>" + (ctaHtml || "") + "</div>";
}

function badgeFor(status) {
 const map = {
  Aktif: "badge-solid",
  "Tetap (PKWTT)": "badge-solid",
  Disetujui: "badge-solid",
  Terverifikasi: "badge-solid",
  Tercapai: "badge-solid",
  Nonaktif: "badge-outline",
  Menunggu: "badge-outline",
  Draft: "badge-outline",
  Pending: "badge-outline",
  Berjalan: "badge-outline",
  Direncanakan: "badge-outline",
  Ditolak: "badge-error",
  Rusak: "badge-error",
  Hilang: "badge-slate",
  "Lewat Tenggat": "badge-error",
  "Mengirim...": "badge-outline pending-badge",
  "Gagal Kirim": "badge-error"
 };
 const cls = map[status] || "badge-outline";
 return '<span class="badge-pill ' + cls + '">' + escapeHtml(status || "-") + "</span>";
}

function pendingKey(sheetName) {
 return "jurnalhrd_pending_" + sheetName;
}

function loadPending(sheetName) {
 try {
  return JSON.parse(localStorage.getItem(pendingKey(sheetName)) || "[]");
 } catch (e) {
  return [];
 }
}

function savePending(sheetName, arr) {
 try {
  localStorage.setItem(pendingKey(sheetName), JSON.stringify(arr));
 } catch (e) {}
}

function addPending(sheetName, record) {
 const arr = loadPending(sheetName);
 arr.unshift(record);
 savePending(sheetName, arr);
 return record;
}

function removePending(sheetName, tempId) {
 savePending(sheetName, loadPending(sheetName).filter(r => r._tempId !== tempId));
}

function markPendingFailed(sheetName, tempId, message) {
 const arr = loadPending(sheetName);
 const item = arr.find(r => r._tempId === tempId);
 if (item) {
  item.StatusApproval = "Gagal Kirim";
  item._errorMsg = message || "Gagal terhubung ke server";
  savePending(sheetName, arr);
 }
}

function submitOptimistic(opts) {
 const tempId = "tmp_" + Date.now() + "_" + Math.floor(Math.random() * 1e6);
 const record = Object.assign({
  _tempId: tempId,
  StatusApproval: "Mengirim..."
 }, opts.tempRecord);
 addPending(opts.sheetName, record);
 if (opts.onSettled) opts.onSettled();
 syncPendingToServer(opts.sheetName, tempId, opts.serverFn, opts.serverArgs, opts.onSettled);
}

function syncPendingToServer(sheetName, tempId, serverFn, serverArgs, onSettled) {
 runServer(serverFn, serverArgs, function() {
  removePending(sheetName, tempId);
  if (onSettled) onSettled();
 }, {
  silent: true,
  onError: function(err) {
   markPendingFailed(sheetName, tempId, err && err.message || "Gagal terhubung ke server");
   if (onSettled) onSettled();
  }
 });
}

function retryPendingItem(sheetName, tempId, serverFn, serverArgsBuilder, onSettled) {
 const item = loadPending(sheetName).find(r => r._tempId === tempId);
 if (!item) return;
 const arr = loadPending(sheetName);
 const found = arr.find(r => r._tempId === tempId);
 if (found) {
  found.StatusApproval = "Mengirim...";
  savePending(sheetName, arr);
 }
 if (onSettled) onSettled();
 syncPendingToServer(sheetName, tempId, serverFn, serverArgsBuilder(item), onSettled);
}

const PAGE_TITLES = {
 dashboard: "Dashboard",
 karyawan: "Data Karyawan",
 aset: "Data Aset",
 absensi: "Absensi & Cuti",
 disiplin: "Riwayat SP / Pelanggaran",
 payroll: "Kalkulator Payroll",
 surat: "Generator Surat",
 laporan: "Laporan & Target",
 headline: "Dokumentasi Kegiatan HRD",
 struktur: "Struktur Organisasi",
 flowchart: "Flowchart Builder",
 direktori: "Direktori Fungsi Lintas Departemen",
 pengaturan: "Pengaturan",
 audittrail: "Audit Trail & Tanda Terima",
 panduan: "Panduan Penggunaan",
 titikarea: "Titik Area Kerja"
};

const PAGE_RENDERERS = {
 dashboard: renderDashboard,
 karyawan: renderKaryawan,
 aset: renderAset,
 absensi: renderAbsensi,
 disiplin: renderDisiplin,
 payroll: renderPayroll,
 surat: renderSurat,
 laporan: renderLaporan,
 headline: renderHeadline,
 struktur: renderStruktur,
 flowchart: renderFlowchart,
 direktori: renderDirektori,
 pengaturan: renderPengaturan,
 audittrail: renderAuditTrail,
 panduan: renderPanduan,
 titikarea: renderTitikAreaKerja
};

function navigateTo(page) {
 if (!PAGE_TITLES[page]) return;
 if (!hasModuleAccess_(page)) {
  showToast("error", "Anda tidak punya akses ke menu ini.");
  return;
 }
 STATE.currentAdminPage = page;
 document.querySelectorAll("#sidebarNav .nav-item").forEach(function(el) {
  el.classList.toggle("active", el.dataset.page === page);
 });
 document.querySelectorAll(".app-main .page-section").forEach(function(el) {
  el.classList.add("d-none");
 });
 const target = document.getElementById("page-" + page);
 target.classList.remove("d-none");
 document.getElementById("topbarTitle").textContent = PAGE_TITLES[page];
 document.getElementById("topbarFilters").innerHTML = "";
 if (target.dataset.loaded !== "true" || target.dataset.reload === "true") {
  PAGE_RENDERERS[page](target);
  target.dataset.loaded = "true";
  target.dataset.reload = "false";
  terapkanModeLihatSaja_(page, target);
 }
}

function reloadCurrentAdminPage() {
 const target = document.getElementById("page-" + STATE.currentAdminPage);
 if (target) {
  target.dataset.reload = "true";
  navigateTo(STATE.currentAdminPage);
 }
}

const EMP_PAGE_TITLES = {
 home: "Dashboard Saya",
 absensi: "Absensi Selfie",
 cuti: "Cuti & Izin",
 slip: "Slip Gaji & Absensi",
 profil: "Profil Saya"
};

const EMP_PAGE_RENDERERS = {
 home: renderEmpHome,
 absensi: renderEmpAbsensiSelfie,
 cuti: renderEmpCuti,
 slip: renderEmpSlip,
 profil: renderEmpProfil
};

function navigateToEmp(page) {
 if (!EMP_PAGE_TITLES[page]) return;
 STATE.currentEmpPage = page;
 document.querySelectorAll(".emp-nav-item").forEach(function(el) {
  el.classList.toggle("active", el.dataset.empPage === page);
 });
 document.querySelectorAll(".emp-content .page-section").forEach(function(el) {
  el.classList.add("d-none");
 });
 const target = document.getElementById("emp-page-" + page);
 target.classList.remove("d-none");
 document.getElementById("empTopbarTitle").textContent = EMP_PAGE_TITLES[page];
 if (target.dataset.loaded !== "true" || target.dataset.reload === "true") {
  EMP_PAGE_RENDERERS[page](target);
  target.dataset.loaded = "true";
  target.dataset.reload = "false";
 }
}

function reloadCurrentEmpPage() {
 const target = document.getElementById("emp-page-" + STATE.currentEmpPage);
 if (target) {
  target.dataset.reload = "true";
  navigateToEmp(STATE.currentEmpPage);
 }
}

function wireSyncButton(btnId, sheetNames, reloadFn) {
 const btn = document.getElementById(btnId);
 if (!btn) return;
 const originalHtml = btn.innerHTML;
 btn.onclick = function() {
  if (btn.disabled) return;
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner-border spinner-border-sm"></span> Menyinkronkan...';
  const names = Array.isArray(sheetNames) ? sheetNames : [ sheetNames ];
  let remaining = names.length;
  let anyFailed = false;
  function finish() {
   remaining--;
   if (remaining > 0) return;
   btn.disabled = false;
   btn.innerHTML = originalHtml;
   if (anyFailed) {
    showToast("error", "Sebagian data gagal disinkronkan, coba lagi.");
   } else {
    showToast("success", "Data berhasil disinkronkan dari spreadsheet.");
   }
   reloadFn();
  }
  names.forEach(function(name) {
   runServer("syncSheetData", [ name ], function() {
    finish();
   }, {
    silent: true,
    onError: function() {
     anyFailed = true;
     finish();
    }
   });
  });
 };
}

const SYNC_BUTTON_HTML = '<button class="btn-outline-custom" id="{ID}" title="Ambil ulang data terbaru dari spreadsheet, termasuk perubahan yang ditambahkan langsung di spreadsheet"><i class="bi bi-arrow-repeat"></i> Sinkronkan Data</button>';

function syncButtonHtml(id) {
 return SYNC_BUTTON_HTML.replace("{ID}", id);
}

const OPEN_SHEET_BUTTON_HTML = '<button class="btn-outline-custom" id="{ID}" title="Buka sheet ini langsung di Google Sheets (tab baru)"><i class="bi bi-box-arrow-up-right"></i> Buka Sheet</button>';

function openSheetButtonHtml(id) {
 return OPEN_SHEET_BUTTON_HTML.replace("{ID}", id);
}

function wireOpenSheetButton(btnId, sheetName) {
 const btn = document.getElementById(btnId);
 if (!btn) return;
 const originalHtml = btn.innerHTML;
 btn.onclick = function() {
  if (btn.disabled) return;
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner-border spinner-border-sm"></span> Membuka...';
  runServer("getSheetDirectUrl", [ sheetName ], function(res) {
   btn.disabled = false;
   btn.innerHTML = originalHtml;
   const url = res.data && res.data.url;
   if (url) window.open(url, "_blank"); else showToast("error", "URL sheet tidak ditemukan.");
  }, {
   onError: function() {
    btn.disabled = false;
    btn.innerHTML = originalHtml;
   }
  });
 };
}

function renderDataTable(container, columns, rows, opts) {
 opts = opts || {};
 const isServerPaged = opts.totalOverride !== undefined && opts.totalOverride !== null;
 const total = isServerPaged ? opts.totalOverride : rows ? rows.length : 0;
 const pageSize = opts.pageSize && opts.pageSize > 0 ? opts.pageSize : total;
 const totalPages = pageSize > 0 ? Math.max(1, Math.ceil(total / pageSize)) : 1;
 const page = Math.min(Math.max(1, opts.page || 1), totalPages);
 const startIdx = (page - 1) * pageSize;
 const pageRows = isServerPaged ? rows : pageSize > 0 && pageSize < total ? rows.slice(startIdx, startIdx + pageSize) : rows;
 let thead = "<tr>" + columns.map(c => "<th>" + c.label + "</th>").join("") + "</tr>";
 let tbody;
 if (!pageRows || pageRows.length === 0) {
  tbody = '<tr><td colspan="' + columns.length + '"><div class="table-empty">' + (opts.emptyMessage || "Belum ada data") + "</div></td></tr>";
 } else {
  tbody = pageRows.map(function(row) {
   return "<tr>" + columns.map(c => "<td>" + (c.render ? c.render(row) : escapeHtml(stdTampilNilai_(row[c.key]))) + "</td>").join("") + "</tr>";
  }).join("");
 }
 let html = '<div class="table-wrap"><table class="data-table"><thead>' + thead + "</thead><tbody>" + tbody + "</tbody></table></div>";
 if (totalPages > 1) {
  html += '<div class="pagination-custom">' + "<span>Menampilkan " + (total === 0 ? 0 : startIdx + 1) + "–" + Math.min(startIdx + pageSize, total) + " dari " + total + " data</span>" + '<div class="pagination-pills">' + buildPaginationPills(page, totalPages) + "</div>" + "</div>";
 }
 container.innerHTML = html;
 if (totalPages > 1 && opts.onPageChange) {
  container.querySelectorAll("[data-page-num]").forEach(function(btn) {
   btn.onclick = function() {
    if (!btn.disabled) opts.onPageChange(parseInt(btn.dataset.pageNum, 10));
   };
  });
 }
}

function buildPaginationPills(page, totalPages) {
 const windowSize = 5;
 let start = Math.max(1, page - Math.floor(windowSize / 2));
 let end = Math.min(totalPages, start + windowSize - 1);
 start = Math.max(1, end - windowSize + 1);
 let html = '<button data-page-num="' + Math.max(1, page - 1) + '" aria-label="Halaman sebelumnya"' + (page === 1 ? " disabled" : "") + ">&laquo;</button>";
 for (let p = start; p <= end; p++) {
  html += '<button data-page-num="' + p + '" class="' + (p === page ? "active" : "") + '" aria-label="Halaman ' + p + '">' + p + "</button>";
 }
 html += '<button data-page-num="' + Math.min(totalPages, page + 1) + '" aria-label="Halaman berikutnya"' + (page === totalPages ? " disabled" : "") + ">&raquo;</button>";
 return html;
}

function mountPagedTable(cfg) {
 const pageSize = cfg.pageSize > 0 ? cfg.pageSize : 10;
 let page = 1, total = 0, searchQuery = "", requestSeq = 0, currentRows = [];
 const retryId = "btnRetryPaged_" + cfg.sheetName.replace(/[^a-zA-Z0-9]/g, "");
 function showLoading() {
  cfg.containerEl.innerHTML = '<div class="table-empty"><span class="spinner-border spinner-border-sm"></span> ' + (cfg.loadingMessage || "Memuat data...") + "</div>";
 }
 function showError(retryFn) {
  cfg.containerEl.innerHTML = '<div class="table-empty">Gagal memuat data.<br><button class="btn-outline-custom" id="' + retryId + '" style="margin-top:10px;">Coba Lagi</button></div>';
  const btn = document.getElementById(retryId);
  if (btn) btn.onclick = retryFn;
 }
 function fetchPage(p) {
  const seq = ++requestSeq;
  const filters = cfg.extraFilters ? cfg.extraFilters() : [];
  runServer("getSheetDataPaged", [ cfg.sheetName, {
   page: p,
   pageSize: pageSize,
   search: searchQuery,
   filters: filters,
   searchKeys: cfg.searchKeys || [],
   reverse: !!cfg.reverse
  } ], function(res) {
   if (seq !== requestSeq) return;
   const d = res.data || {};
   currentRows = d.rows || [];
   page = d.page || 1;
   total = d.total || 0;
   paint();
  }, {
   silent: true,
   timeoutMs: 25e3,
   onError: function() {
    if (seq !== requestSeq) return;
    showError(function() {
     fetchPage(p);
    });
   }
  });
 }
 function paint() {
  renderDataTable(cfg.containerEl, cfg.columns, currentRows, {
   emptyMessage: cfg.emptyMessage || "Belum ada data",
   totalOverride: total,
   page: page,
   pageSize: pageSize,
   onPageChange: function(p) {
    showLoading();
    fetchPage(p);
   }
  });
  if (cfg.afterRender) cfg.afterRender(currentRows);
 }
 function reload() {
  searchQuery = cfg.searchInputEl ? cfg.searchInputEl.value.toLowerCase() : searchQuery;
  showLoading();
  fetchPage(1);
 }
 if (cfg.searchInputEl) {
  let debounceTimer = null;
  cfg.searchInputEl.addEventListener("input", function(e) {
   clearTimeout(debounceTimer);
   const v = e.target.value;
   debounceTimer = setTimeout(function() {
    searchQuery = v.toLowerCase();
    showLoading();
    fetchPage(1);
   }, 300);
  });
 }
 showLoading();
 fetchPage(1);
 return {
  reload: reload
 };
}

function mountPagedCards(cfg) {
 const pageSize = cfg.pageSize > 0 ? cfg.pageSize : 9;
 let page = 1, total = 0, searchQuery = "", requestSeq = 0;
 const retryId = "btnRetryCards_" + cfg.sheetName.replace(/[^a-zA-Z0-9]/g, "");
 function showLoading() {
  cfg.containerEl.innerHTML = '<div class="table-empty"><span class="spinner-border spinner-border-sm"></span> ' + (cfg.loadingMessage || "Memuat data...") + "</div>";
 }
 function showError(retryFn) {
  cfg.containerEl.innerHTML = '<div class="table-empty">Gagal memuat data.<br><button class="btn-outline-custom" id="' + retryId + '" style="margin-top:10px;">Coba Lagi</button></div>';
  const btn = document.getElementById(retryId);
  if (btn) btn.onclick = retryFn;
 }
 function fetchPage(p) {
  const seq = ++requestSeq;
  const filters = cfg.extraFilters ? cfg.extraFilters() : [];
  runServer("getSheetDataPaged", [ cfg.sheetName, {
   page: p,
   pageSize: pageSize,
   search: searchQuery,
   filters: filters,
   searchKeys: cfg.searchKeys || []
  } ], function(res) {
   if (seq !== requestSeq) return;
   const d = res.data || {};
   const rows = d.rows || [];
   page = d.page || 1;
   total = d.total || 0;
   const totalPages = Math.max(1, Math.ceil(total / pageSize));
   cfg.containerEl.innerHTML = rows.length ? cfg.cardRenderer(rows) : emptyState(cfg.emptyMessage || "Belum ada data");
   if (totalPages > 1) {
    cfg.containerEl.innerHTML += '<div class="pagination-custom" style="grid-column:1/-1;"><span>Menampilkan ' + ((page - 1) * pageSize + 1) + "–" + Math.min(page * pageSize, total) + " dari " + total + " data</span>" + '<div class="pagination-pills">' + buildPaginationPills(page, totalPages) + "</div></div>";
    cfg.containerEl.querySelectorAll("[data-page-num]").forEach(function(btn) {
     btn.onclick = function() {
      if (!btn.disabled) {
       showLoading();
       fetchPage(parseInt(btn.dataset.pageNum, 10));
      }
     };
    });
   }
   if (cfg.afterRender) cfg.afterRender(rows);
  }, {
   silent: true,
   timeoutMs: 25e3,
   onError: function() {
    if (seq !== requestSeq) return;
    showError(function() {
     fetchPage(p);
    });
   }
  });
 }
 function reload() {
  searchQuery = cfg.searchInputEl ? cfg.searchInputEl.value.toLowerCase() : searchQuery;
  showLoading();
  fetchPage(1);
 }
 if (cfg.searchInputEl) {
  let debounceTimer = null;
  cfg.searchInputEl.addEventListener("input", function(e) {
   clearTimeout(debounceTimer);
   const v = e.target.value;
   debounceTimer = setTimeout(function() {
    searchQuery = v.toLowerCase();
    showLoading();
    fetchPage(1);
   }, 300);
  });
 }
 showLoading();
 fetchPage(1);
 return {
  reload: reload
 };
}

function renderDashboard(container) {
 container.innerHTML = '<div class="page-header"><h2>Dashboard</h2><div class="page-header-actions">' + syncButtonHtml("btnSyncDashboard") + "</div></div>" + '<div class="grid-4" id="dashStats">' + [ 1, 2, 3, 4 ].map(() => '<div class="stat-card"><div class="skeleton" style="height:12px;width:60%;margin-bottom:10px;"></div><div class="skeleton" style="height:28px;width:40%;"></div></div>').join("") + "</div>" + '<div class="grid-2" style="margin-top:16px;">' + '<div class="card-panel"><div class="card-panel-header"><h3>Tren Absensi per Divisi (%)</h3></div><div id="chartAbsensiWrap" class="chart-wrap"><canvas id="chartAbsensi"></canvas></div></div>' + '<div class="card-panel"><div class="card-panel-header"><h3>Status Aset per Kategori</h3></div><div id="chartAsetWrap" class="chart-wrap"><canvas id="chartAset"></canvas></div></div>' + "</div>" + '<div class="card-panel" style="margin-top:16px;"><div class="card-panel-header"><h3>Capaian Target Kinerja</h3></div><div id="chartTargetWrap" class="chart-wrap"><canvas id="chartTarget"></canvas></div></div>' + '<div class="card-panel" style="margin-top:16px;"><div class="card-panel-header"><h3>Ringkasan & Insight</h3></div><div id="dashTable"></div></div>';
 const btnSyncDashboard = document.getElementById("btnSyncDashboard");
 const syncOriginalHtml = btnSyncDashboard.innerHTML;
 btnSyncDashboard.onclick = function() {
  if (btnSyncDashboard.disabled) return;
  btnSyncDashboard.disabled = true;
  btnSyncDashboard.innerHTML = '<span class="spinner-border spinner-border-sm"></span> Menyinkronkan...';
  runServer("syncDashboardData", [], function() {
   btnSyncDashboard.disabled = false;
   btnSyncDashboard.innerHTML = syncOriginalHtml;
   showToast("success", "Dashboard disinkronkan dari spreadsheet.");
   loadDashboardData();
  }, {
   silent: true,
   onError: function() {
    btnSyncDashboard.disabled = false;
    btnSyncDashboard.innerHTML = syncOriginalHtml;
    showToast("error", "Gagal menyinkronkan dashboard, coba lagi.");
   }
  });
 };
 loadDashboardData();
 function loadDashboardData() {
  runServer("getDashboardData", [], function(res) {
   const d = res.data || {};
   document.getElementById("dashStats").innerHTML = statCard("Total Karyawan Aktif", d.totalKaryawanAktif || 0) + statCard("Aset Aktif", d.asetAktif || 0) + statCard("Cuti Pending", d.cutiPending || 0) + statCard("Kontrak Habis < 30 Hari", d.kontrakHabis30 || 0);
   const insights = d.insights || [];
   document.getElementById("dashTable").innerHTML = insights.length ? '<ul style="margin:0;padding-left:18px;">' + insights.map(i => '<li class="text-sm text-secondary" style="margin-bottom:6px;">' + escapeHtml(i) + "</li>").join("") + "</ul>" : emptyState("Belum ada insight — data masih kosong");
   const absLabels = Object.keys(d.trenAbsensi || {});
   const absValues = absLabels.map(k => d.trenAbsensi[k]);
   drawChart("chartAbsensiWrap", "chartAbsensi", "bar", absLabels, absValues, "% Ketidakhadiran", {
    suffix: "%",
    barColors: absValues.map(warnaTrenAbsensi_)
   });
   const asetLabels = Object.keys(d.asetStatusCounts || {});
   const asetValues = asetLabels.map(k => d.asetStatusCounts[k]);
   drawChart("chartAsetWrap", "chartAset", "bar", asetLabels, asetValues, "Jumlah Aset");
   const targetLabels = Object.keys(d.capaianTarget || {});
   const targetValues = targetLabels.map(k => d.capaianTarget[k]);
   drawChart("chartTargetWrap", "chartTarget", "bar", targetLabels, targetValues, "% Capaian");
  });
 }
}

function statCard(label, value) {
 return '<div class="stat-card"><div class="stat-card-label">' + escapeHtml(label) + '</div><div class="stat-card-value">' + value + "</div></div>";
}

function warnaTrenAbsensi_(persen) {
 const v = Number(persen) || 0;
 if (v > 15) return "#EF4444";
 if (v > 8) return "#F59E0B";
 return "#94A3B8";
}

function drawChart(wrapId, canvasId, type, labels, values, label, opts) {
 opts = opts || {};
 const suffix = opts.suffix || "";
 const wrap = document.getElementById(wrapId);
 if (!wrap) return;
 if (!labels.length) {
  wrap.innerHTML = emptyState("Belum ada data");
  return;
 }
 wrap.classList.add("chart-wrap");
 wrap.innerHTML = '<canvas id="' + canvasId + '"></canvas>';
 const ctx = document.getElementById(canvasId);
 new Chart(ctx, {
  type: type,
  data: {
   labels: labels,
   datasets: [ {
    label: label,
    data: values,
    borderColor: "#2563EB",
    backgroundColor: opts.barColors && type === "bar" ? opts.barColors : type === "bar" ? "#94A3B8" : "transparent",
    tension: .3
   } ]
  },
  options: {
   responsive: true,
   maintainAspectRatio: false,
   plugins: {
    legend: {
     display: false
    },
    tooltip: suffix ? {
     callbacks: {
      label: function(ctx2) {
       return (ctx2.dataset.label || "") + ": " + ctx2.parsed.y + suffix;
      }
     }
    } : {}
   },
   scales: {
    y: {
     beginAtZero: true,
     ticks: suffix ? {
      callback: function(v) {
       return v + suffix;
      }
     } : {}
    }
   }
  }
 });
}

const KARYAWAN_TEMPLATE_EXAMPLE_VALUES = {
 EmployeeID: "091906790099",
 "Nama Lengkap": "CONTOH NAMA KARYAWAN",
 Divisi: "HO",
 Cabang: "HO2",
 Jabatan: "STAFF ADMIN",
 "Level Jabatan": "STAFF",
 "Atasan / Foreman": "",
 "Tanggal Masuk": "01/09/2024",
 "Tanggal Resign": "",
 "Status Karyawan": "TETAP",
 "Jenis Kontrak": "PKWTT",
 "Tanggal Mulai Kontrak": "",
 "Tanggal Akhir Kontrak": "",
 Email: "contoh.karyawan@perusahaan.co.id",
 "Tanggal Lahir": "17/08/1995",
 "Tempat Lahir": "BANDUNG",
 "Alamat KTP": "Jl. Contoh No. 1, Bandung",
 "Alamat Domisili": "Jl. Contoh No. 1, Bandung",
 NIK: "3273011234567890",
 "No. KK": "3273010000000000",
 NPWP: "00.000.000.0-000.000",
 "Status PTKP": "TK/0",
 "Nama Bank": "BCA",
 "No. Rekening": "1234567890",
 "Nama Pemilik Rekening": "CONTOH NAMA KARYAWAN",
 "No. BPJS Ketenagakerjaan": "20012345678",
 "No. BPJS Kesehatan": "0001234567890",
 "No. HP": "081234567890",
 "Jenis Kelamin": "Laki-laki",
 "Status Pernikahan": "Menikah",
 Pendidikan: "S1",
 "Aktif/Tidak Aktif": "Aktif"
};

function downloadKaryawanTemplate() {
 if (typeof XLSX === "undefined") {
  showToast("error", "Pustaka pembuat file Excel belum termuat, muat ulang halaman.");
  return;
 }
 runServer("getKaryawanSchema", [], function(res) {
  const INTERNAL_COLS = [ "Role", "FotoURL" ];
  const headers = (res.data && res.data.headers || []).filter(function(h) {
   return INTERNAL_COLS.indexOf(h) === -1;
  });
  if (!headers.length) {
   showToast("error", "Belum ada kolom Data Karyawan untuk dijadikan template.");
   return;
  }
  const displayHeaders = headers.map(function(h) {
   const role = roleForHeaderText(h);
   return role ? fieldLabel(role) : h;
  });
  const titleRow = [ "TEMPLATE DATA KARYAWAN — ikuti persis nama & urutan kolom di baris header di bawah ini" ];
  const instrRow = [ "Petunjuk: Baris 3 = header (JANGAN diubah/diurutkan ulang). Baris 4 = CONTOH data (boleh dihapus). Mulai isi data karyawan dari baris 5 ke bawah. Kolom tanggal pakai format DD/MM/YYYY." ];
  const exampleRow = headers.map(function(h) {
   return KARYAWAN_TEMPLATE_EXAMPLE_VALUES[h] || "";
  });
  const aoa = [ titleRow, instrRow, displayHeaders, exampleRow ];
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws["!cols"] = headers.map(function() {
   return {
    wch: 18
   };
  });
  ws["!merges"] = [ {
   s: {
    r: 0,
    c: 0
   },
   e: {
    r: 0,
    c: Math.max(headers.length - 1, 0)
   }
  }, {
   s: {
    r: 1,
    c: 0
   },
   e: {
    r: 1,
    c: Math.max(headers.length - 1, 0)
   }
  } ];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Data Karyawan");
  try {
   XLSX.writeFile(wb, "Template_Data_Karyawan.xlsx");
   showToast("success", "Template berhasil diunduh — cek folder unduhan browser kang.");
  } catch (err) {
   showToast("error", "Gagal membuat file template: " + err.message);
  }
 });
}

function renderKaryawan(container) {
 container.innerHTML = '<div class="page-header"><h2>Data Karyawan</h2><div class="page-header-actions">' + openSheetButtonHtml("btnBukaSheetKaryawan") + syncButtonHtml("btnSyncKaryawan") + '<button class="btn-outline-custom" id="btnBersihkanKolomKaryawan" title="Hapus kolom & baris kosong tersisa di sheet Karyawan (misal sisa file Excel/import lama) yang bisa memperlambat pembacaan data"><i class="bi bi-eraser"></i> Bersihkan Kolom &amp; Baris Kosong</button>' + '<button class="btn-outline-custom" id="btnSelaraskanHeaderKaryawan" title="Hapus kolom di luar 34 kolom baku Data Karyawan & selaraskan sisanya (data lama dicadangkan otomatis)"><i class="bi bi-list-check"></i> Selaraskan ke Header Baku</button>' + '<button class="btn-outline-custom" id="btnDownloadTemplateKaryawan" title="Unduh template Excel kosong dengan header sama persis seperti sheet Data Karyawan saat ini"><i class="bi bi-file-earmark-spreadsheet"></i> Download Template</button>' + '<button class="btn-outline-custom" id="btnImportKaryawan"><i class="bi bi-upload"></i> Import</button>' + '<input type="file" id="fileImportKaryawan" accept=".csv,.xlsx,.xls" style="display:none;">' + '<button class="btn-outline-custom" id="btnExportKaryawan"><i class="bi bi-download"></i> Export</button>' + '<button class="btn-primary-custom" id="btnAddKaryawan"><i class="bi bi-plus-lg"></i> Tambah Karyawan</button>' + "</div></div>" + '<div class="toolbar">' + '<input class="field-input" id="searchKaryawan" placeholder="Cari nama/NIK..." style="min-width:220px;">' + '<button class="btn-outline-custom" id="btnAddKaryawanFilter"><i class="bi bi-funnel"></i> Tambah Filter Kolom</button>' + "</div>" + '<div class="toolbar" id="karyawanFilterBar" style="display:none;"></div>' + '<div id="karyawanTable"></div>';
 document.getElementById("btnAddKaryawan").onclick = () => openKaryawanForm(null);
 wireOpenSheetButton("btnBukaSheetKaryawan", SHEET_NAMES.KARYAWAN);
 wireSyncButton("btnSyncKaryawan", SHEET_NAMES.KARYAWAN, loadKaryawanData);
 document.getElementById("btnBersihkanKolomKaryawan").onclick = function() {
  const btn = this;
  openModal("Bersihkan Kolom & Baris Kosong", '<p class="text-sm text-secondary">Sistem akan memeriksa sheet Karyawan dan menghapus kolom di ujung kanan MAUPUN baris di ujung bawah yang benar-benar kosong di semua sel (header maupun data). Kolom/baris yang masih punya isi TIDAK akan disentuh. Ini membantu mempercepat pembacaan data kalau sheet-nya sudah "melebar/memanjang" karena sisa file Excel lama. Lanjutkan?</p>', '<button class="btn-outline-custom" onclick="closeModal()">Batal</button>' + '<button class="btn-primary-custom" id="btnConfirmBersihkanKolom">Ya, Periksa & Bersihkan</button>');
  document.getElementById("btnConfirmBersihkanKolom").onclick = function() {
   const cbtn = this;
   cbtn.disabled = true;
   cbtn.innerHTML = '<span class="spinner-border spinner-border-sm"></span> Memeriksa sheet...';
   runServer("cleanupKaryawanEmptyColumns", [], function(res) {
    closeModal();
    const d = res.data || {};
    const totalRemoved = (d.removedCols || 0) + (d.removedRows || 0);
    showToast("success", res.message || totalRemoved + " kolom/baris kosong dihapus.");
    if (totalRemoved > 0) loadKaryawanData();
   }, {
    onError: function() {
     cbtn.disabled = false;
     cbtn.innerHTML = "Ya, Periksa & Bersihkan";
    }
   });
  };
 };
 document.getElementById("btnSelaraskanHeaderKaryawan").onclick = function() {
  openModal("Selaraskan ke Header Baku", '<p class="text-sm text-secondary">Sistem akan menyamakan header Data Karyawan menjadi persis 34 kolom baku. Kolom yang sudah dikenali (lewat pemetaan sebelumnya) akan dipindahkan datanya ke kolom baku yang sesuai; kolom di luar 34 kolom baku akan <b>dihapus</b> dari sheet Karyawan. Seluruh struktur & data yang ada SAAT INI akan dicadangkan otomatis ke sheet backup terpisah sebelum diubah. Lanjutkan?</p>', '<button class="btn-outline-custom" onclick="closeModal()">Batal</button>' + '<button class="btn-danger-custom" id="btnConfirmSelaraskanHeader">Ya, Selaraskan</button>');
  document.getElementById("btnConfirmSelaraskanHeader").onclick = function() {
   const cbtn = this;
   cbtn.disabled = true;
   cbtn.innerHTML = '<span class="spinner-border spinner-border-sm"></span> Menyelaraskan header...';
   runServer("restrictKaryawanColumnsToCanonical", [], function(res) {
    closeModal();
    showToast("success", res.message || "Header Data Karyawan berhasil diselaraskan.");
    loadKaryawanData();
   }, {
    onError: function() {
     cbtn.disabled = false;
     cbtn.innerHTML = "Ya, Selaraskan";
    }
   });
  };
 };
 document.getElementById("btnExportKaryawan").onclick = function() {
  exportKaryawanData(currentSearchQuery, activeKaryawanFilters, karyawanSchemaHeaders);
 };
 document.getElementById("btnDownloadTemplateKaryawan").onclick = () => downloadKaryawanTemplate();
 document.getElementById("btnImportKaryawan").onclick = () => document.getElementById("fileImportKaryawan").click();
 document.getElementById("fileImportKaryawan").addEventListener("change", function(e) {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  if (typeof XLSX === "undefined") {
   showToast("error", "Pustaka pembaca file belum termuat, muat ulang halaman.");
   return;
  }
  const reader = new FileReader;
  reader.onload = function(evt) {
   try {
    const wb = XLSX.read(new Uint8Array(evt.target.result), {
     type: "array",
     cellDates: true
    });
    const sheet = wb.Sheets[wb.SheetNames[0]];
    const aoa = XLSX.utils.sheet_to_json(sheet, {
     header: 1,
     defval: "",
     raw: false
    });
    handleImportKaryawanFile(file.name, aoa, function() {
     document.getElementById("page-karyawan").dataset.reload = "true";
     navigateTo("karyawan");
    });
   } catch (err) {
    showToast("error", "Gagal membaca file: " + err.message);
   }
  };
  reader.onerror = () => showToast("error", "Gagal membaca file yang dipilih.");
  reader.readAsArrayBuffer(file);
 });
 const KARYAWAN_PAGE_SIZE = 10;
 let karyawanSchemaHeaders = [];
 let currentFilteredKaryawanData = [];
 let karyawanPage = 1;
 let karyawanTotalRows = 0;
 let currentSearchQuery = "";
 const activeKaryawanFilters = [];
 const filterValueCache = {};
 let karyawanRequestSeq = 0;
 function showKaryawanLoadError() {
  document.getElementById("karyawanTable").innerHTML = '<div class="table-empty">Gagal memuat data karyawan.<br><button class="btn-outline-custom" id="btnRetryKaryawan" style="margin-top:10px;">Coba Lagi</button></div>';
  const retryBtn = document.getElementById("btnRetryKaryawan");
  if (retryBtn) retryBtn.onclick = loadKaryawanData;
 }
 function showKaryawanFetchError(retryFn) {
  document.getElementById("karyawanTable").innerHTML = '<div class="table-empty">Gagal memuat data karyawan.<br><button class="btn-outline-custom" id="btnRetryKaryawan" style="margin-top:10px;">Coba Lagi</button></div>';
  const retryBtn = document.getElementById("btnRetryKaryawan");
  if (retryBtn) retryBtn.onclick = retryFn || loadKaryawanData;
 }
 function loadKaryawanData() {
  document.getElementById("karyawanTable").innerHTML = '<div class="table-empty"><span class="spinner-border spinner-border-sm"></span> Memuat data karyawan...</div>';
  let schemaDone = false, dataDone = false, failed = false;
  function checkBothDone() {
   if (!failed && schemaDone && dataDone) renderKaryawanTablePage();
  }
  runServer("getKaryawanSchema", [], function(res) {
   karyawanSchemaHeaders = res.data && res.data.headers || [];
   schemaDone = true;
   checkBothDone();
  }, {
   silent: true,
   onError: function() {
    failed = true;
    showKaryawanLoadError();
   }
  });
  fetchKaryawanPage(1, function() {
   dataDone = true;
   checkBothDone();
  }, function() {
   failed = true;
   showKaryawanLoadError();
  });
 }
 loadKaryawanData();
 function fetchKaryawanPage(page, onDone, onFail) {
  const seq = ++karyawanRequestSeq;
  runServer("getKaryawanPaged", [ {
   page: page,
   pageSize: KARYAWAN_PAGE_SIZE,
   search: currentSearchQuery,
   filters: activeKaryawanFilters
  } ], function(res) {
   if (seq !== karyawanRequestSeq) return;
   const d = res.data || {};
   currentFilteredKaryawanData = d.rows || [];
   karyawanPage = d.page || 1;
   karyawanTotalRows = d.total || 0;
   renderKaryawanTablePage();
   if (onDone) onDone();
  }, {
   onError: function(err) {
    if (seq !== karyawanRequestSeq) return;
    if (onFail) {
     onFail(err);
     return;
    }
    showKaryawanFetchError(function() {
     fetchKaryawanPage(page, onDone, onFail);
    });
   }
  });
 }
 let searchDebounceTimer = null;
 document.getElementById("searchKaryawan").addEventListener("input", function(e) {
  clearTimeout(searchDebounceTimer);
  const val = e.target.value;
  searchDebounceTimer = setTimeout(function() {
   currentSearchQuery = val.toLowerCase();
   applyKaryawanFilters();
  }, 300);
 });
 document.getElementById("btnAddKaryawanFilter").onclick = function() {
  if (!karyawanSchemaHeaders.length) {
   showToast("info", "Daftar kolom masih dimuat, coba lagi sebentar.");
   return;
  }
  const usedKeys = activeKaryawanFilters.map(f => f.key);
  const nextKey = karyawanSchemaHeaders.find(h => usedKeys.indexOf(h) === -1) || karyawanSchemaHeaders[0];
  activeKaryawanFilters.push({
   key: nextKey,
   value: ""
  });
  renderKaryawanFilterBar();
 };
 function renderKaryawanFilterBar() {
  const bar = document.getElementById("karyawanFilterBar");
  bar.style.display = activeKaryawanFilters.length ? "flex" : "none";
  bar.style.flexWrap = "wrap";
  bar.innerHTML = activeKaryawanFilters.map(function(f, idx) {
   const uniqueValues = filterValueCache[f.key] || [];
   return '<div style="display:flex;gap:6px;align-items:center;">' + '<select class="field-select" data-filter-key="' + idx + '" aria-label="Kolom filter">' + karyawanSchemaHeaders.map(h => '<option value="' + h + '"' + (h === f.key ? " selected" : "") + ">" + escapeHtml(fieldLabel(h)) + "</option>").join("") + "</select>" + '<select class="field-select" data-filter-value="' + idx + '" aria-label="Nilai filter">' + '<option value="">Semua</option>' + uniqueValues.map(v => '<option value="' + escapeHtml(v) + '"' + (v === f.value ? " selected" : "") + ">" + escapeHtml(v) + "</option>").join("") + "</select>" + '<button class="btn-icon" data-filter-remove="' + idx + '" title="Hapus filter ini" aria-label="Hapus filter ini"><i class="bi bi-x-lg"></i></button>' + "</div>";
  }).join("");
  activeKaryawanFilters.forEach(function(f) {
   if (!f.key || filterValueCache[f.key]) return;
   runServer("getKaryawanFilterValues", [ f.key ], function(res) {
    filterValueCache[f.key] = res.data && res.data.values || [];
    renderKaryawanFilterBar();
   }, {
    silent: true
   });
  });
  bar.querySelectorAll("[data-filter-key]").forEach(function(sel) {
   sel.onchange = function() {
    const idx = parseInt(sel.dataset.filterKey, 10);
    activeKaryawanFilters[idx].key = sel.value;
    activeKaryawanFilters[idx].value = "";
    renderKaryawanFilterBar();
    applyKaryawanFilters();
   };
  });
  bar.querySelectorAll("[data-filter-value]").forEach(function(sel) {
   sel.onchange = function() {
    activeKaryawanFilters[parseInt(sel.dataset.filterValue, 10)].value = sel.value;
    applyKaryawanFilters();
   };
  });
  bar.querySelectorAll("[data-filter-remove]").forEach(function(btn) {
   btn.onclick = function() {
    activeKaryawanFilters.splice(parseInt(btn.dataset.filterRemove, 10), 1);
    renderKaryawanFilterBar();
    applyKaryawanFilters();
   };
  });
 }
 function applyKaryawanFilters() {
  document.getElementById("karyawanTable").innerHTML = '<div class="table-empty"><span class="spinner-border spinner-border-sm"></span> Memuat data karyawan...</div>';
  fetchKaryawanPage(1);
 }
 function renderKaryawanTablePage() {
  const data = currentFilteredKaryawanData;
  const hasActiveSearchOrFilter = !!currentSearchQuery || activeKaryawanFilters.some(f => f.key && f.value);
  renderDataTable(document.getElementById("karyawanTable"), buildKaryawanTableColumns(karyawanSchemaHeaders), data, {
   emptyMessage: hasActiveSearchOrFilter ? "Tidak ada data yang cocok dengan pencarian/filter" : "Belum ada data karyawan",
   page: karyawanPage,
   pageSize: karyawanTotalRows > 0 ? KARYAWAN_PAGE_SIZE : Math.max(data.length, 1),
   totalOverride: karyawanTotalRows,
   onPageChange: function(p) {
    document.getElementById("karyawanTable").innerHTML = '<div class="table-empty"><span class="spinner-border spinner-border-sm"></span> Memuat data karyawan...</div>';
    fetchKaryawanPage(p);
   }
  });
  container.querySelectorAll("[data-edit-id]").forEach(btn => btn.onclick = () => {
   const rec = data.find(x => x.ID === btn.dataset.editId);
   openKaryawanForm(rec);
  });
  container.querySelectorAll("[data-del-id]").forEach(btn => btn.onclick = () => confirmDelete(SHEET_NAMES.KARYAWAN, btn.dataset.delId, () => {
   document.getElementById("page-karyawan").dataset.reload = "true";
   navigateTo("karyawan");
  }));
 }
}

function roleForHeaderText(h) {
 if (h === "EmployeeID") return "EmployeeID";
 const hit = KARYAWAN_ROLE_KEYS.find(function(k) {
  return KARYAWAN_FIELD_LABELS[k] === h;
 });
 return hit || null;
}

function buildKaryawanTableColumns(headers) {
 const list = headers && headers.length ? headers : KARYAWAN_CANONICAL_ORDER.map(fieldLabel);
 const cols = list.map(function(key) {
  const role = roleForHeaderText(key);
  const label = role ? fieldLabel(role) : key;
  if (role === "StatusEmployee" || role === "AktifTidakAktif") return {
   label: label,
   key: key,
   render: r => badgeFor(r[key])
  };
  if (role === "EmployeeID") return {
   label: label,
   key: key,
   render: r => '<span class="mono">' + escapeHtml(r[key] || "") + "</span>"
  };
  return {
   label: label,
   key: key
  };
 });
 cols.push({
  label: "Aksi",
  key: "ID",
  render: r => actionIcons(r)
 });
 return cols;
}

function cleanKaryawanExportValue(v) {
 if (v === undefined || v === null) return "";
 if (typeof v === "string") {
  const m = /^(\d{4}-\d{2}-\d{2})T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/.exec(v);
  if (m) return m[1];
 }
 return v;
}

function exportKaryawanData(search, filters, headers) {
 showToast("info", "Menyiapkan file export...");
 runServer("getKaryawanExportAll", [ {
  search: search,
  filters: filters
 } ], function(res) {
  const rows = res.data && res.data.rows || [];
  doExportKaryawanXlsx(rows, headers);
 }, {
  onError: function() {
   showToast("error", "Gagal mengambil data untuk export.");
  }
 });
}

function doExportKaryawanXlsx(rows, headers) {
 if (!rows || !rows.length) {
  showToast("error", "Tidak ada data untuk diekspor (sesuai pencarian/filter saat ini).");
  return;
 }
 if (typeof XLSX === "undefined") {
  showToast("error", "Pustaka pembuat file Excel belum termuat, muat ulang halaman.");
  return;
 }
 const cols = headers && headers.length ? headers : Object.keys(rows[0]);
 const aoa = [ cols.map(fieldLabel) ];
 rows.forEach(function(r) {
  aoa.push(cols.map(function(c) {
   return cleanKaryawanExportValue(r[c]);
  }));
 });
 const ws = XLSX.utils.aoa_to_sheet(aoa);
 ws["!cols"] = cols.map(function() {
  return {
   wch: 18
  };
 });
 const wb = XLSX.utils.book_new();
 XLSX.utils.book_append_sheet(wb, ws, "Data Karyawan");
 const filename = "data-karyawan-" + (new Date).toISOString().slice(0, 10) + ".xlsx";
 try {
  XLSX.writeFile(wb, filename);
  showToast("success", rows.length + " data karyawan berhasil diunduh.");
 } catch (err) {
  showToast("error", "Gagal membuat file export: " + err.message);
 }
}

const IMPORT_KARYAWAN_ALIASES = {
 "nama lengkap": "NamaLengkap",
 namalengkap: "NamaLengkap",
 nama: "NamaLengkap",
 nik: "NIK",
 "no kk": "NoKK",
 nokk: "NoKK",
 npwp: "NPWP",
 divisi: "Divisi",
 department: "Divisi",
 departemen: "Divisi",
 cabang: "Cabang",
 jabatan: "JobPosition",
 "job position": "JobPosition",
 jobposition: "JobPosition",
 posisi: "JobPosition",
 level: "JobLevel",
 "job level": "JobLevel",
 joblevel: "JobLevel",
 atasan: "Foreman",
 foreman: "Foreman",
 "tanggal masuk": "JoinDate",
 joindate: "JoinDate",
 tanggalmasuk: "JoinDate",
 "tanggal resign": "ResignDate",
 resigndate: "ResignDate",
 status: "StatusEmployee",
 "status karyawan": "StatusEmployee",
 statusemployee: "StatusEmployee",
 "jenis kontrak": "JenisKontrak",
 jeniskontrak: "JenisKontrak",
 email: "Email",
 "no hp": "MobilePhone",
 nohp: "MobilePhone",
 telepon: "MobilePhone",
 mobilephone: "MobilePhone",
 "no telepon": "MobilePhone",
 "jenis kelamin": "Gender",
 gender: "Gender",
 "status pernikahan": "MaritalStatus",
 maritalstatus: "MaritalStatus",
 pendidikan: "Pendidikan",
 "tempat lahir": "BirthPlace",
 birthplace: "BirthPlace",
 "tanggal lahir": "BirthDate",
 birthdate: "BirthDate",
 "alamat ktp": "AlamatKTP",
 "alamat domisili": "AlamatDomisili",
 bank: "BankName",
 bankname: "BankName",
 "no rekening": "BankAccount",
 bankaccount: "BankAccount",
 "nama pemilik rekening": "BankAccountHolder",
 "bpjs ketenagakerjaan": "BPJSKetenagakerjaan",
 "bpjs kesehatan": "BPJSKesehatan",
 dept: "Divisi",
 departement: "Divisi",
 "join date": "JoinDate",
 "tanggal join": "JoinDate",
 "tgl lahir": "BirthDate",
 "tempat, tanggal lahir": "BirthDate",
 "no kpj": "BPJSKetenagakerjaan",
 kpj: "BPJSKetenagakerjaan",
 "no bpjs ketenagakerjaan": "BPJSKetenagakerjaan",
 "no bpjs kesehatan": "BPJSKesehatan",
 "status aktif": "AktifTidakAktif",
 "status aktif tidak aktif": "AktifTidakAktif",
 "aktif tidak aktif": "AktifTidakAktif",
 domisili: "AlamatDomisili",
 "domisili emplachement": "AlamatDomisili",
 emplacement: "AlamatDomisili",
 hp: "MobilePhone",
 "no telp": "MobilePhone",
 whatsapp: "MobilePhone",
 "no wa": "MobilePhone",
 "employee id": "EmployeeID",
 employeeid: "EmployeeID",
 "id karyawan": "EmployeeID",
 reg: "EmployeeID",
 "reg.": "EmployeeID",
 "no reg": "EmployeeID",
 "no. reg": "EmployeeID",
 "nomor reg": "EmployeeID",
 "nomor register": "EmployeeID",
 "no register": "EmployeeID",
 "no. register": "EmployeeID"
};

function normalizeImportHeader(h) {
 return String(h || "").trim().toLowerCase().replace(/[_\-./]+/g, " ").replace(/\s+/g, " ").trim();
}

function normalizeDateForStorage(v) {
 if (v == null) return "";
 if (v instanceof Date && !isNaN(v.getTime())) {
  return v.getFullYear() + "-" + String(v.getMonth() + 1).padStart(2, "0") + "-" + String(v.getDate()).padStart(2, "0");
 }
 const s = String(v).trim();
 if (!s) return "";
 let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
 if (m) return m[1] + "-" + m[2].padStart(2, "0") + "-" + m[3].padStart(2, "0");
 m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})$/);
 if (m) {
  let a = parseInt(m[1], 10), b = parseInt(m[2], 10), y = parseInt(m[3], 10);
  if (y < 100) y += y >= 50 ? 1900 : 2e3;
  let day, month;
  if (a > 12) {
   day = a;
   month = b;
  } else if (b > 12) {
   day = b;
   month = a;
  } else {
   day = a;
   month = b;
  }
  if (month < 1 || month > 12 || day < 1 || day > 31) return s;
  return y + "-" + String(month).padStart(2, "0") + "-" + String(day).padStart(2, "0");
 }
 return s;
}

const KARYAWAN_FIELD_LABELS = {
 NamaLengkap: "Nama Lengkap",
 EmployeeID: "Employee ID",
 NIK: "NIK",
 Divisi: "Divisi",
 Cabang: "Cabang",
 JobPosition: "Jabatan",
 JobLevel: "Level Jabatan",
 Foreman: "Atasan / Foreman",
 JoinDate: "Tanggal Masuk",
 ResignDate: "Tanggal Resign",
 StatusEmployee: "Status Karyawan",
 JenisKontrak: "Jenis Kontrak",
 TanggalMulaiKontrak: "Tanggal Mulai Kontrak",
 TanggalAkhirKontrak: "Tanggal Akhir Kontrak",
 Email: "Email",
 MobilePhone: "No. HP",
 BirthDate: "Tanggal Lahir",
 BirthPlace: "Tempat Lahir",
 Gender: "Jenis Kelamin",
 MaritalStatus: "Status Pernikahan",
 Pendidikan: "Pendidikan",
 AlamatKTP: "Alamat KTP",
 AlamatDomisili: "Alamat Domisili",
 NoKK: "No. KK",
 NPWP: "NPWP",
 PTKPStatus: "Status PTKP",
 BankName: "Nama Bank",
 BankAccount: "No. Rekening",
 BankAccountHolder: "Nama Pemilik Rekening",
 BPJSKetenagakerjaan: "No. BPJS Ketenagakerjaan",
 BPJSKesehatan: "No. BPJS Kesehatan",
 AktifTidakAktif: "Aktif/Tidak Aktif",
 Role: "Role Akses",
 FotoURL: "Foto (URL)"
};

const KARYAWAN_ROLE_KEYS = Object.keys(KARYAWAN_FIELD_LABELS);

const KARYAWAN_CANONICAL_ORDER = [ "EmployeeID", "NamaLengkap", "Divisi", "Cabang", "JobPosition", "JobLevel", "Foreman", "JoinDate", "ResignDate", "StatusEmployee", "JenisKontrak", "TanggalMulaiKontrak", "TanggalAkhirKontrak", "Email", "BirthDate", "BirthPlace", "AlamatKTP", "AlamatDomisili", "NIK", "NoKK", "NPWP", "PTKPStatus", "BankName", "BankAccount", "BankAccountHolder", "BPJSKetenagakerjaan", "BPJSKesehatan", "MobilePhone", "Gender", "MaritalStatus", "Pendidikan", "AktifTidakAktif", "FotoURL", "Role" ];

function prettifyFieldKey(key) {
 return String(key || "").replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/_/g, " ").trim();
}

function fieldLabel(key) {
 return KARYAWAN_FIELD_LABELS[key] || prettifyFieldKey(key);
}

function guessRoleFromExistingMap(headerText, existingRoleMap) {
 if (!existingRoleMap) return "";
 const norm = normalizeImportHeader(headerText);
 const roleHit = Object.keys(existingRoleMap).find(function(role) {
  return normalizeImportHeader(existingRoleMap[role]) === norm;
 });
 return roleHit || "";
}

function guessImportFieldForColumn(headerText, schemaHeaders) {
 const norm = normalizeImportHeader(headerText);
 if (IMPORT_KARYAWAN_ALIASES[norm]) return IMPORT_KARYAWAN_ALIASES[norm];
 const labelHit = KARYAWAN_ROLE_KEYS.find(function(key) {
  return normalizeImportHeader(KARYAWAN_FIELD_LABELS[key]) === norm;
 });
 if (labelHit) return labelHit;
 return "";
}

function dedupeColTargetRoles(colTarget, headerRow, authoritativeCols) {
 const claimedRoles = {};
 function downgrade(c) {
  const headerText = String(headerRow && headerRow[c] || "").trim();
  colTarget[c] = headerText || "Kolom" + (c + 1);
 }
 const colIdxsSorted = Object.keys(colTarget).map(Number).sort(function(a, b) {
  return a - b;
 });
 colIdxsSorted.forEach(function(c) {
  const t = colTarget[c];
  if (KARYAWAN_ROLE_KEYS.indexOf(t) === -1) return;
  const isAuth = !!(authoritativeCols && authoritativeCols[c]);
  if (!claimedRoles.hasOwnProperty(t)) {
   claimedRoles[t] = {
    col: c,
    auth: isAuth
   };
   return;
  }
  const holder = claimedRoles[t];
  if (isAuth && !holder.auth) {
   downgrade(holder.col);
   claimedRoles[t] = {
    col: c,
    auth: true
   };
  } else {
   downgrade(c);
  }
 });
 return colTarget;
}

function guessImportHeaderRow(aoa) {
 let bestIdx = 0, bestScore = -1;
 const scanLimit = Math.min(aoa.length, 20);
 for (let i = 0; i < scanLimit; i++) {
  const row = aoa[i] || [];
  const nonEmpty = row.filter(c => String(c).trim() !== "");
  if (nonEmpty.length < 2) continue;
  const numericCount = nonEmpty.filter(c => !isNaN(Number(c)) && String(c).trim() !== "").length;
  const textRatio = (nonEmpty.length - numericCount) / nonEmpty.length;
  const nextRow = aoa[i + 1] || [];
  const nextNonEmpty = nextRow.filter(c => String(c).trim() !== "").length;
  const score = nonEmpty.length * (.5 + textRatio) + (nextNonEmpty >= nonEmpty.length - 1 ? 2 : 0);
  if (score > bestScore) {
   bestScore = score;
   bestIdx = i;
  }
 }
 return bestIdx;
}

function computeRealColumnIndexes(aoa, headerIdx) {
 const hasContent = {};
 function markRow(row) {
  (row || []).forEach(function(v, c) {
   if (String(v == null ? "" : v).trim() !== "") hasContent[c] = true;
  });
 }
 markRow(aoa[headerIdx]);
 for (let r = headerIdx + 1; r < aoa.length; r++) markRow(aoa[r]);
 return Object.keys(hasContent).map(Number).sort(function(a, b) {
  return a - b;
 });
}

function handleImportKaryawanFile(fileName, aoa, onImported) {
 if (!aoa || aoa.length === 0) {
  showToast("error", 'File "' + fileName + '" kosong atau formatnya tidak dikenali.');
  return;
 }
 runServer("getKaryawanSchema", [], function(res) {
  openImportKaryawanMapping(fileName, aoa, res.data && res.data.headers || [], onImported, res.data && res.data.roleMap || {});
 });
}

function openImportKaryawanMapping(fileName, aoa, schemaHeaders, onImported, existingRoleMap) {
 const state = {
  headerIdx: guessImportHeaderRow(aoa),
  schemaHeaders: schemaHeaders.slice(),
  colMapOverrides: {},
  excludedCols: {},
  existingRoleMap: existingRoleMap || {}
 };
 renderStep();
 function fieldOptionsHtml(selectedValue, headerText) {
  const roleOptions = KARYAWAN_ROLE_KEYS.map(function(key) {
   return '<option value="' + key + '"' + (key === selectedValue ? " selected" : "") + ">" + escapeHtml(fieldLabel(key)) + (key === "NamaLengkap" ? " *" : "") + "</option>";
  }).join("");
  return '<option value=""' + (!selectedValue ? " selected" : "") + ">-- Abaikan kolom ini --</option>" + '<optgroup label="34 Kolom Baku Data Karyawan">' + roleOptions + "</optgroup>";
 }
 function renderStep() {
  const headerRow = aoa[state.headerIdx] || [];
  const sampleRows = aoa.slice(state.headerIdx + 1, state.headerIdx + 4);
  const allColIdxs = computeRealColumnIndexes(aoa, state.headerIdx);
  const colIdxs = allColIdxs.filter(function(c) {
   return !state.excludedCols.hasOwnProperty(c);
  });
  const excludedCount = allColIdxs.length - colIdxs.length;
  let rowOptions = "";
  for (let i = 0; i < Math.min(aoa.length, 20); i++) {
   const preview = (aoa[i] || []).slice(0, 4).map(c => String(c || "").trim()).filter(Boolean).join(", ");
   rowOptions += '<option value="' + i + '"' + (i === state.headerIdx ? " selected" : "") + ">Baris " + (i + 1) + (preview ? " — " + escapeHtml(preview.slice(0, 60)) : " (kosong)") + "</option>";
  }
  let colRows = "";
  colIdxs.forEach(function(c) {
   const headerText = String(headerRow[c] || "").trim();
   const sampleText = sampleRows.map(r => String(r[c] || "").trim()).filter(Boolean).slice(0, 2).join(", ");
   const currentValue = state.colMapOverrides.hasOwnProperty(c) ? state.colMapOverrides[c] : guessRoleFromExistingMap(headerText, state.existingRoleMap) || guessImportFieldForColumn(headerText, state.schemaHeaders) || "";
   colRows += "<tr>" + "<td>" + (headerText ? "<b>" + escapeHtml(headerText) + "</b>" : '<span class="text-secondary">(Kolom ' + (c + 1) + ", tanpa nama)</span>") + (sampleText ? '<div class="text-sm text-secondary">Contoh: ' + escapeHtml(sampleText.slice(0, 60)) + "</div>" : "") + "</td>" + '<td><select class="field-select" data-map-col="' + c + '" style="width:100%;">' + fieldOptionsHtml(currentValue, headerText) + "</select></td>" + '<td style="text-align:center;"><button type="button" class="btn-outline-custom" style="height:30px;padding:0 10px;font-size:12px;" data-delete-col="' + c + '" title="Hapus kolom ini dari pemetaan — tidak akan ikut diimpor">🗑 Hapus</button></td>' + "</tr>";
  });
  const restoreBar = excludedCount > 0 ? '<p class="text-sm text-secondary" style="margin-top:8px;">' + excludedCount + " kolom disembunyikan dari pemetaan (tidak akan diimpor). " + '<button type="button" class="btn-outline-custom" style="height:30px;padding:0 10px;font-size:12px;" id="btnRestoreExcludedCols">Tampilkan &amp; Kembalikan Semua</button></p>' : "";
  const body = '<p class="text-sm text-secondary">Sesuaikan baris header dan pemetaan kolom sesuai format file <b>' + escapeHtml(fileName) + '</b>. Data Karyawan sekarang hanya punya <b>34 kolom baku</b> (lihat dropdown di tiap baris) — kolom file yang tidak cocok dengan salah satu dari 34 kolom itu otomatis diarahkan ke <b>"-- Abaikan kolom ini --"</b> dan tidak ikut diimpor. Kalau kolom itu sebenarnya perlu, petakan manual ke field baku yang paling sesuai lewat dropdown-nya.</p>' + '<div class="field-group" style="margin-bottom:14px;"><label class="field-label">Baris nama kolom (header) ada di</label>' + '<select class="field-select" id="selHeaderRowIdx" style="width:100%;">' + rowOptions + "</select>" + "</div>" + '<div class="table-wrap" style="max-height:360px;overflow-y:auto;"><table class="data-table"><thead><tr><th>Kolom di File</th><th style="min-width:220px;">Dipetakan ke Field</th><th>Aksi</th></tr></thead><tbody>' + colRows + "</tbody></table></div>" + restoreBar + '<p class="text-sm text-secondary" style="margin-top:8px;">* Nama Lengkap wajib dipetakan agar baris bisa diimpor.</p>';
  openSlideover("Pemetaan Kolom Import — Data Karyawan", body, '<button class="btn-outline-custom" onclick="closeSlideover()">Batal</button>' + '<button class="btn-outline-custom" id="btnImportApaAdanya" title="Masukkan semua header dan data persis seperti di file, tanpa pemilihan/pemetaan manual">Impor Apa Adanya</button>' + '<button class="btn-primary-custom" id="btnLanjutMapping">Lanjut ke Pratinjau</button>');
  document.getElementById("btnImportApaAdanya").onclick = function() {
   const btn = this;
   const originalLabel = btn.innerHTML;
   btn.disabled = true;
   btn.innerHTML = '<span class="spinner-border spinner-border-sm"></span> Memproses...';
   const colTarget = {};
   const authoritativeCols = {};
   colIdxs.forEach(function(c) {
    const headerText = String(headerRow[c] || "").trim();
    const authRole = guessRoleFromExistingMap(headerText, state.existingRoleMap);
    if (authRole) {
     colTarget[c] = authRole;
     authoritativeCols[c] = true;
     return;
    }
    const guessed = guessImportFieldForColumn(headerText, state.schemaHeaders);
    if (guessed) colTarget[c] = guessed;
   });
   dedupeColTargetRoles(colTarget, headerRow, authoritativeCols);
   const roleMap = {};
   Object.keys(colTarget).forEach(function(c) {
    const t = colTarget[c];
    if (KARYAWAN_ROLE_KEYS.indexOf(t) !== -1) roleMap[t] = fieldLabel(t);
   });
   const resolvedTarget = colTarget;
   const dataRows = aoa.slice(state.headerIdx + 1);
   const mapped = dataRows.map(function(row) {
    const rec = {};
    Object.keys(resolvedTarget).forEach(function(cStr) {
     const c = parseInt(cStr, 10);
     const v = row[c];
     const targetKey = resolvedTarget[c];
     if (v === undefined || String(v).trim() === "") return;
     rec[targetKey] = KARYAWAN_FIELD_DATE_KEYS.indexOf(targetKey) !== -1 ? normalizeDateForStorage(v) : String(v).trim();
    });
    return rec;
   }).filter(rec => Object.keys(rec).length > 0);
   btn.disabled = false;
   btn.innerHTML = originalLabel;
   closeSlideover();
   openImportKaryawanPreview(fileName, mapped, onImported, roleMap);
  };
  document.getElementById("selHeaderRowIdx").onchange = function(e) {
   state.headerIdx = parseInt(e.target.value, 10);
   renderStep();
  };
  document.querySelectorAll("[data-delete-col]").forEach(function(btn) {
   btn.onclick = function() {
    const idx = parseInt(btn.dataset.deleteCol, 10);
    state.excludedCols[idx] = true;
    delete state.colMapOverrides[idx];
    renderStep();
   };
  });
  const btnRestoreExcludedCols = document.getElementById("btnRestoreExcludedCols");
  if (btnRestoreExcludedCols) {
   btnRestoreExcludedCols.onclick = function() {
    state.excludedCols = {};
    renderStep();
   };
  }
  document.querySelectorAll("[data-map-col]").forEach(function(sel) {
   sel.onchange = function() {
    const idx = parseInt(sel.dataset.mapCol, 10);
    state.colMapOverrides[idx] = sel.value;
   };
  });
  document.getElementById("btnLanjutMapping").onclick = function() {
   const btn = this;
   const originalLabel = btn.innerHTML;
   const colTarget = {};
   const authoritativeCols = {};
   colIdxs.forEach(function(c) {
    const headerText = String(headerRow[c] || "").trim();
    if (state.colMapOverrides.hasOwnProperty(c)) {
     const ov = state.colMapOverrides[c];
     if (!ov) return;
     colTarget[c] = ov;
     authoritativeCols[c] = true;
     return;
    }
    const authRole = guessRoleFromExistingMap(headerText, state.existingRoleMap);
    if (authRole) {
     colTarget[c] = authRole;
     authoritativeCols[c] = true;
     return;
    }
    const guessedField = guessImportFieldForColumn(headerText, state.schemaHeaders);
    if (guessedField) colTarget[c] = guessedField;
   });
   dedupeColTargetRoles(colTarget, headerRow, authoritativeCols);
   if (!Object.values(colTarget).includes("NamaLengkap")) {
    showToast("error", 'Petakan minimal kolom "Nama Lengkap" sebelum melanjutkan.');
    return;
   }
   const roleMap = {};
   Object.keys(colTarget).forEach(function(c) {
    const t = colTarget[c];
    if (KARYAWAN_ROLE_KEYS.indexOf(t) !== -1) roleMap[t] = fieldLabel(t);
   });
   const dataRows = aoa.slice(state.headerIdx + 1);
   const mapped = dataRows.map(function(row) {
    const rec = {};
    Object.keys(colTarget).forEach(function(cStr) {
     const c = parseInt(cStr, 10);
     const v = row[c];
     const targetKey = colTarget[c];
     if (v === undefined || String(v).trim() === "") return;
     rec[targetKey] = KARYAWAN_FIELD_DATE_KEYS.indexOf(targetKey) !== -1 ? normalizeDateForStorage(v) : String(v).trim();
    });
    return rec;
   }).filter(rec => Object.keys(rec).length > 0);
   btn.disabled = false;
   btn.innerHTML = originalLabel;
   closeSlideover();
   openImportKaryawanPreview(fileName, mapped, onImported, roleMap);
  };
 }
}

function openImportKaryawanPreview(fileName, mappedRows, onImported, roleMap) {
 const validRows = mappedRows.filter(r => Object.keys(r).length > 0);
 const noNameCount = validRows.filter(r => !r.NamaLengkap || String(r.NamaLengkap).trim() === "").length;
 const previewRows = validRows.slice(0, 8);
 const previewKeys = function() {
  const preferred = [ "NamaLengkap", "Divisi", "JobPosition", "NIK" ];
  const present = preferred.filter(k => previewRows.some(r => r[k] !== undefined && String(r[k]).trim() !== ""));
  if (present.length > 0) return present;
  const allKeys = [];
  previewRows.forEach(r => Object.keys(r).forEach(function(k) {
   if (allKeys.indexOf(k) === -1) allKeys.push(k);
  }));
  return allKeys.slice(0, 4);
 }();
 const previewHtml = previewRows.length ? '<div class="table-wrap"><table class="data-table"><thead><tr>' + previewKeys.map(k => "<th>" + escapeHtml(fieldLabel(k)) + "</th>").join("") + "</tr></thead><tbody>" + previewRows.map(r => "<tr>" + previewKeys.map(k => "<td>" + escapeHtml(r[k] || "-") + "</td>").join("") + "</tr>").join("") + "</tbody></table></div>" : emptyState("Tidak ada baris valid untuk diimpor");
 const moreNote = validRows.length > previewRows.length ? '<p class="text-sm text-secondary">+' + (validRows.length - previewRows.length) + " baris lainnya tidak ditampilkan di pratinjau ini.</p>" : "";
 const warnNote = noNameCount > 0 ? '<p class="text-sm" style="color:#B45309;"><i class="bi bi-exclamation-triangle"></i> ' + noNameCount + " baris tidak memiliki kolom Nama Lengkap terisi, tapi tetap akan diimpor apa adanya sesuai kolom yang tersedia di file.</p>" : "";
 openModal("Pratinjau Import — " + escapeHtml(fileName), '<p class="text-sm text-secondary">Ditemukan <b>' + validRows.length + "</b> baris data karyawan siap diimpor.</p>" + '<p class="text-sm" style="color:#B91C1C;"><i class="bi bi-exclamation-octagon"></i> <b>Mode Generate Ulang Total:</b> seluruh isi sheet Karyawan yang ADA SAAT INI — <b>termasuk baris header/kolomnya</b> — akan <b>dihapus total</b> dan digantikan sepenuhnya oleh header & ' + validRows.length + " data dari file ini. Struktur & data lama akan dicadangkan otomatis ke sheet backup terpisah sebelum dihapus.</p>" + warnNote + previewHtml + moreNote, '<button class="btn-outline-custom" onclick="closeModal()">Batal</button>' + '<button class="btn-danger-custom" id="btnConfirmImportKaryawan"' + (validRows.length === 0 ? " disabled" : "") + ">Hapus Data Lama & Ganti dengan " + validRows.length + " Data</button>");
 const btn = document.getElementById("btnConfirmImportKaryawan");
 if (btn) {
  btn.onclick = function() {
   btn.disabled = true;
   btn.innerHTML = '<span class="spinner-border spinner-border-sm"></span> Menghapus struktur & data lama, lalu mengimpor...';
   runServer("importKaryawanBatch", [ validRows, roleMap || {} ], function(res) {
    closeModal();
    const d = res.data || {};
    showToast("success", (d.imported || validRows.length) + " data karyawan berhasil diimpor, menggantikan total struktur & isi lama (" + (d.replaced || 0) + " baris data)." + (d.skipped ? " (" + d.skipped + " duplikat NIK dalam file dilewati)" : "") + (d.backupSheet ? ' Struktur & data lama dicadangkan di sheet "' + d.backupSheet + '".' : ""));
    if (onImported) onImported();
   }, {
    onError: function() {
     btn.disabled = false;
     btn.innerHTML = "Hapus Data Lama & Ganti dengan " + validRows.length + " Data";
    }
   });
  };
 }
}

function actionIcons(row) {
 return '<div style="display:flex;gap:4px;">' + '<button class="btn-icon" data-edit-id="' + row.ID + '" title="Edit" aria-label="Edit"><i class="bi bi-pencil"></i></button>' + '<button class="btn-icon" data-del-id="' + row.ID + '" title="Hapus" aria-label="Hapus"><i class="bi bi-trash"></i></button>' + "</div>";
}

function confirmDelete(sheetName, id, onDone) {
 openModal("Hapus Data", "<p>Yakin ingin menghapus data ini? Tindakan ini tidak dapat dibatalkan.</p>", '<button class="btn-outline-custom" onclick="closeModal()">Batal</button>' + '<button class="btn-danger-custom" id="btnConfirmDelete">Hapus</button>');
 document.getElementById("btnConfirmDelete").onclick = function() {
  runServer("deleteRecord", [ sheetName, id ], function() {
   showToast("success", "Data berhasil dihapus");
   closeModal();
   if (onDone) onDone();
  });
 };
}

const KARYAWAN_FIELD_SELECTS = {
 StatusEmployee: [ "Tetap", "PKWT", "PKWTT", "Harian Lepas", "Magang", "Kontrak" ],
 AktifTidakAktif: [ "Aktif", "Nonaktif" ],
 Gender: [ "Laki-laki", "Perempuan" ],
 MaritalStatus: [ "Menikah", "Belum Menikah", "Cerai" ],
 Role: [ "Karyawan", "Staf HRD", "Super Admin" ],
 JenisKontrak: [ "PKWT", "PKWTT", "Harian Lepas", "Magang" ]
};

const KARYAWAN_FIELD_DATE_KEYS = [ "JoinDate", "ResignDate", "TanggalMulaiKontrak", "TanggalAkhirKontrak", "BirthDate" ];

function openKaryawanForm(rec) {
 const isEdit = !!rec;
 rec = rec || {};
 runServer("getKaryawanSchema", [], function(res) {
  renderKaryawanFormBody(res.data && res.data.headers || [], isEdit, rec, res.data && res.data.roleMap || {});
 });
}

function renderKaryawanFormBody(headers, isEdit, rec, roleMap) {
 roleMap = roleMap || {};
 const headerToRole = {};
 Object.keys(roleMap).forEach(function(role) {
  if (roleMap[role]) headerToRole[roleMap[role]] = role;
 });
 headers.forEach(function(h) {
  if (!headerToRole[h] && KARYAWAN_ROLE_KEYS.indexOf(h) !== -1) headerToRole[h] = h;
 });
 function roleOf(h) {
  return headerToRole[h] || null;
 }
 const priorityRoles = [ "EmployeeID", "NamaLengkap", "Divisi", "JobPosition" ];
 const priority = headers.filter(function(h) {
  return priorityRoles.indexOf(roleOf(h)) !== -1;
 }).sort(function(a, b) {
  return priorityRoles.indexOf(roleOf(a)) - priorityRoles.indexOf(roleOf(b));
 });
 const requiredKeys = headers.filter(function(h) {
  return roleOf(h) === "NamaLengkap";
 });
 const restKeys = headers.filter(h => priority.indexOf(h) === -1);
 const orderedKeys = priority.concat(restKeys);
 const fieldsHtml = orderedKeys.map(function(key) {
  const role = roleOf(key);
  const label = role ? fieldLabel(role) : key;
  const required = requiredKeys.indexOf(key) !== -1;
  if (role && KARYAWAN_FIELD_SELECTS[role]) return selectField(label, "f_dyn_" + key, KARYAWAN_FIELD_SELECTS[role], rec[key]);
  if (role && KARYAWAN_FIELD_DATE_KEYS.indexOf(role) !== -1) return field(label, "f_dyn_" + key, rec[key], required, "date");
  return field(label, "f_dyn_" + key, rec[key], required);
 }).join("");
 const empIdKeyForm = headers.find(function(h) {
  return roleOf(h) === "EmployeeID";
 });
 const body = '<div class="section-title">Data Karyawan</div>' + '<div class="field-grid-2">' + fieldsHtml + "</div>" + '<div class="section-title">Area Kerja</div>' + '<p class="text-sm text-tertiary" style="margin-top:-6px;">Karyawan boleh terhubung ke lebih dari satu area (mis. berpindah blok kebun). Kelola daftar areanya di menu <b>Titik Area Kerja</b>.</p>' + '<div id="areaKerjaCheckboxWrap" class="text-sm text-secondary">Memuat daftar area kerja...</div>';
 openSlideover(isEdit ? "Ubah Karyawan" : "Tambah Karyawan", body, '<button class="btn-outline-custom" onclick="closeSlideover()">Batal</button>' + '<button class="btn-primary-custom" id="btnSaveKaryawan">Simpan</button>');
 runServer("getAreaKerjaList", [], function(resArea) {
  const areaAktif = (resArea.data || []).filter(function(a) {
   return a["Status Aktif"] === "Aktif";
  });
  const wrap = document.getElementById("areaKerjaCheckboxWrap");
  if (!areaAktif.length) {
   wrap.innerHTML = "Belum ada area kerja aktif — tambahkan lewat menu Titik Area Kerja.";
   return;
  }
  function gambarCheckbox(areaIdTerpilih) {
   wrap.innerHTML = areaAktif.map(function(a) {
    const checked = areaIdTerpilih.indexOf(a.ID) !== -1 ? " checked" : "";
    return '<label style="display:flex;align-items:center;gap:8px;margin-bottom:6px;font-weight:400;">' + '<input type="checkbox" class="cb-area-kerja" value="' + a.ID + '"' + checked + "> " + escapeHtml(a["Nama Area"]) + ' <span class="text-tertiary">(' + escapeHtml(a.Jenis || "") + ", radius " + (Number(a["Radius (m)"]) || 100) + "m)</span></label>";
   }).join("");
  }
  const empIdSaatIni = isEdit && empIdKeyForm ? rec[empIdKeyForm] : "";
  if (isEdit && empIdSaatIni) {
   runServer("getAreaKaryawan", [ empIdSaatIni ], function(resRel) {
    gambarCheckbox((resRel.data || []).map(function(r) {
     return r.AreaID;
    }));
   }, {
    silent: true,
    onError: function() {
     gambarCheckbox([]);
    }
   });
  } else {
   gambarCheckbox([]);
  }
 }, {
  silent: true,
  onError: function() {
   document.getElementById("areaKerjaCheckboxWrap").innerHTML = "Gagal memuat daftar area kerja.";
  }
 });
 document.getElementById("btnSaveKaryawan").onclick = function() {
  const payload = {
   ID: rec.ID
  };
  orderedKeys.forEach(function(key) {
   payload[key] = val("f_dyn_" + key);
  });
  const missing = requiredKeys.filter(k => !payload[k]);
  if (missing.length) {
   showToast("error", "Mohon lengkapi field wajib: " + missing.map(k => roleOf(k) ? fieldLabel(roleOf(k)) : k).join(", "));
   return;
  }
  const areaIdsTerpilih = Array.from(document.querySelectorAll(".cb-area-kerja:checked")).map(function(c) {
   return c.value;
  });
  runServer(isEdit ? "updateRecord" : "addRecord", [ SHEET_NAMES.KARYAWAN, payload ], function() {
   const employeeIdBaru = empIdKeyForm ? payload[empIdKeyForm] : "";
   function selesai() {
    showToast("success", "Data karyawan berhasil disimpan");
    closeSlideover();
    document.getElementById("page-karyawan").dataset.reload = "true";
    navigateTo("karyawan");
   }
   if (employeeIdBaru) {
    runServer("simpanAreaKaryawan", [ employeeIdBaru, areaIdsTerpilih ], selesai, {
     silent: true,
     onError: selesai
    });
   } else {
    selesai();
   }
  });
 };
}

function field(label, id, value, required, type, readonly) {
 return '<div class="field-group"><label class="field-label">' + label + (required ? ' <span class="req">*</span>' : "") + '</label><input class="field-input" id="' + id + '" type="' + (type || "text") + '" value="' + escapeHtml(value || "") + '"' + (readonly ? " readonly" : "") + "></div>";
}

function selectField(label, id, options, value) {
 return '<div class="field-group"><label class="field-label">' + label + '</label><select class="field-select" id="' + id + '">' + options.map(o => '<option value="' + o + '"' + (o === value ? " selected" : "") + ">" + o + "</option>").join("") + "</select></div>";
}

function textareaField(label, id, value) {
 return '<div class="field-group"><label class="field-label">' + label + '</label><textarea class="field-textarea" id="' + id + '">' + escapeHtml(value || "") + "</textarea></div>";
}

function val(id) {
 const el = document.getElementById(id);
 return el ? el.value : "";
}

const SHEET_NAMES = {
 KARYAWAN: "Karyawan",
 ASET: "Aset",
 MUTASI_ASET: "RiwayatMutasiAset",
 ABSENSI: "Absensi",
 CUTI: "CutiIzin",
 SP: "RiwayatSP",
 KELUARGA: "DataKeluarga",
 PAYROLL_HISTORY: "PayrollHistory",
 SURAT: "SuratMenyurat",
 TARGET: "TargetKinerja",
 HEADLINE: "HeadlineNews",
 FLOWCHART: "FlowchartData",
 DIREKTORI_FUNGSI: "DirektoriFungsi",
 HAK_AKSES: "HakAksesStaf",
 LIBUR: "KalenderLibur",
 CONFIG: "AppConfig",
 LEMBUR: "PengajuanLembur",
 KLAIM: "PengajuanKlaim",
 AUDIT_LOG: "AuditTrail",
 DISPATCH_LOG: "LogDistribusiDokumen",
 REKAP_ABSENSI: "RekapAbsensiBulanan",
 AREA_KERJA: "Master_Area",
 KARYAWAN_AREA: "Master_KaryawanArea"
};

const ASET_IMPORT_FIELD_OPTIONS_ = [ {
 value: "KodeRegistrasi",
 label: "Kode Registrasi"
}, {
 value: "NamaAset",
 label: "Nama Aset"
}, {
 value: "Kategori",
 label: "Kategori"
}, {
 value: "TanggalPerolehan",
 label: "Tanggal Perolehan"
}, {
 value: "NilaiPerolehan",
 label: "Nilai Perolehan"
}, {
 value: "Lokasi",
 label: "Lokasi"
}, {
 value: "PemegangID",
 label: "Pemegang (Employee ID)"
}, {
 value: "PemegangNama",
 label: "Pemegang (Nama)"
}, {
 value: "Status",
 label: "Status"
}, {
 value: "MasaGaransi",
 label: "Masa Garansi"
}, {
 value: "FotoURL",
 label: "Foto (URL)"
} ];

const ASET_IMPORT_ALIASES_ = {
 "kode registrasi": "KodeRegistrasi",
 koderegistrasi: "KodeRegistrasi",
 "kode aset": "KodeRegistrasi",
 "no aset": "KodeRegistrasi",
 "nama aset": "NamaAset",
 namaaset: "NamaAset",
 nama: "NamaAset",
 kategori: "Kategori",
 jenis: "Kategori",
 "jenis aset": "Kategori",
 "tanggal perolehan": "TanggalPerolehan",
 tanggalperolehan: "TanggalPerolehan",
 "tgl perolehan": "TanggalPerolehan",
 "nilai perolehan": "NilaiPerolehan",
 nilaiperolehan: "NilaiPerolehan",
 harga: "NilaiPerolehan",
 nilai: "NilaiPerolehan",
 lokasi: "Lokasi",
 penempatan: "Lokasi",
 "pemegang id": "PemegangID",
 pemegangid: "PemegangID",
 "employee id": "PemegangID",
 "nik pemegang": "PemegangID",
 "pemegang nama": "PemegangNama",
 pemegangnama: "PemegangNama",
 pemegang: "PemegangNama",
 "penanggung jawab": "PemegangNama",
 status: "Status",
 kondisi: "Status",
 "masa garansi": "MasaGaransi",
 masagaransi: "MasaGaransi",
 garansi: "MasaGaransi",
 foto: "FotoURL",
 "foto url": "FotoURL",
 fotourl: "FotoURL",
 "foto (url)": "FotoURL"
};

function asetFieldLabel_(headerKey) {
 const hit = ASET_IMPORT_FIELD_OPTIONS_.find(function(o) {
  return o.value === headerKey;
 });
 return hit ? hit.label : headerKey;
}

function guessAsetFieldForColumn_(headerText) {
 const norm = String(headerText || "").trim().toLowerCase();
 if (!norm) return "";
 if (ASET_IMPORT_ALIASES_[norm]) return ASET_IMPORT_ALIASES_[norm];
 const hit = ASET_IMPORT_FIELD_OPTIONS_.find(function(o) {
  return o.label.toLowerCase() === norm;
 });
 return hit ? hit.value : "";
}

function openImportAsetMapping(fileName, aoa, onImported) {
 const headerRow = (aoa[0] || []).map(function(h) {
  return String(h == null ? "" : h).trim();
 });
 const dataRows = aoa.slice(1).filter(function(row) {
  return row.some(function(c) {
   return String(c == null ? "" : c).trim() !== "";
  });
 });
 if (!headerRow.length || !dataRows.length) {
  showToast("error", "File tidak berisi data yang bisa dibaca (baris pertama harus header, baris berikutnya data).");
  return;
 }
 const optionsHtml = function(selected) {
  let html = '<option value="">-- Abaikan kolom ini --</option>';
  ASET_IMPORT_FIELD_OPTIONS_.forEach(function(o) {
   html += '<option value="' + o.value + '"' + (o.value === selected ? " selected" : "") + ">" + o.label + "</option>";
  });
  html += '<option value="__custom__"' + (selected === "__custom__" ? " selected" : "") + ">+ Buat kolom baru (nama asli)</option>";
  return html;
 };
 const rowsHtml = headerRow.map(function(h, idx) {
  const guess = guessAsetFieldForColumn_(h) || (h ? "__custom__" : "");
  const contoh = dataRows[0] ? dataRows[0][idx] : "";
  return "<tr>" + '<td class="text-sm">' + escapeHtml(h || "(kolom " + (idx + 1) + ")") + "</td>" + '<td class="text-sm text-secondary">' + escapeHtml(String(contoh == null ? "" : contoh)) + "</td>" + '<td><select class="field-select import-aset-col-map" data-col="' + idx + '" data-original="' + escapeHtml(h) + '">' + optionsHtml(guess) + "</select></td>" + "</tr>";
 }).join("");
 const body = '<p class="text-sm text-secondary">File: <b>' + escapeHtml(fileName) + "</b> — " + dataRows.length + " baris data terdeteksi. Cocokkan tiap kolom file ke field Data Aset, atau biarkan jadi kolom baru.</p>" + '<div style="max-height:360px; overflow:auto;"><table class="data-table"><thead><tr><th>Kolom di File</th><th>Contoh Data</th><th>Dipetakan ke</th></tr></thead><tbody>' + rowsHtml + "</tbody></table></div>";
 openModal("Impor Data Aset — Pemetaan Kolom", body, '<button class="btn-outline-custom" onclick="closeModal()">Batal</button>' + '<button class="btn-primary-custom" id="btnKonfirmasiImportAset">Impor ' + dataRows.length + " Data</button>");
 document.getElementById("btnKonfirmasiImportAset").onclick = function() {
  const selects = Array.from(document.querySelectorAll(".import-aset-col-map"));
  const seen = {};
  const activeCols = [];
  selects.forEach(function(sel) {
   const chosen = sel.value;
   if (!chosen) return;
   const header = chosen === "__custom__" ? sel.dataset.original : chosen;
   if (!header || seen[header]) return;
   seen[header] = true;
   activeCols.push({
    col: parseInt(sel.dataset.col, 10),
    header: header
   });
  });
  if (!activeCols.some(function(t) {
   return t.header === "NamaAset";
  })) {
   showToast("error", 'Minimal kolom "Nama Aset" harus dipetakan.');
   return;
  }
  const records = dataRows.map(function(row) {
   const rec = {};
   activeCols.forEach(function(t) {
    rec[t.header] = row[t.col] != null ? row[t.col] : "";
   });
   return rec;
  });
  const btn = document.getElementById("btnKonfirmasiImportAset");
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner-border spinner-border-sm"></span> Mengimpor...';
  runServer("importAsetBatch", [ records ], function(res) {
   closeModal();
   showToast("success", res.message || "Data aset berhasil diimpor.");
   if (onImported) onImported();
  }, {
   onError: function() {
    btn.disabled = false;
    btn.innerHTML = "Impor " + dataRows.length + " Data";
   }
  });
 };
}

function exportAsetData(search) {
 showToast("info", "Menyiapkan file export...");
 runServer("getAsetExportAll", [ {
  search: search
 } ], function(res) {
  const rows = res.data && res.data.rows || [];
  doExportAsetXlsx(rows);
 }, {
  onError: function() {
   showToast("error", "Gagal mengambil data untuk export.");
  }
 });
}

function doExportAsetXlsx(rows) {
 if (!rows || !rows.length) {
  showToast("error", "Tidak ada data untuk diekspor (sesuai pencarian saat ini).");
  return;
 }
 if (typeof XLSX === "undefined") {
  showToast("error", "Pustaka pembuat file Excel belum termuat, muat ulang halaman.");
  return;
 }
 const cols = Object.keys(rows[0]).filter(function(c) {
  return c !== "ID";
 });
 const aoa = [ cols.map(asetFieldLabel_) ];
 rows.forEach(function(r) {
  aoa.push(cols.map(function(c) {
   return r[c] != null ? r[c] : "";
  }));
 });
 const ws = XLSX.utils.aoa_to_sheet(aoa);
 ws["!cols"] = cols.map(function() {
  return {
   wch: 18
  };
 });
 const wb = XLSX.utils.book_new();
 XLSX.utils.book_append_sheet(wb, ws, "Data Aset");
 const filename = "data-aset-" + (new Date).toISOString().slice(0, 10) + ".xlsx";
 try {
  XLSX.writeFile(wb, filename);
  showToast("success", rows.length + " data aset berhasil diunduh — cek folder unduhan browser kang.");
 } catch (err) {
  showToast("error", "Gagal membuat file export: " + err.message);
 }
}

function openAsetTemplateBuilder() {
 runServer("getAsetSchema", [], function(res) {
  const currentHeaders = (res.data && res.data.headers || ASET_FIXED_FIELDS_).filter(function(h) {
   return h !== "ID";
  });
  const rowsHtml = currentHeaders.map(function(h) {
   return '<label style="display:flex; align-items:center; gap:8px; margin-bottom:8px;">' + '<input type="checkbox" class="tpl-aset-col" value="' + escapeHtml(h) + '" checked> ' + escapeHtml(asetFieldLabel_(h)) + "</label>";
  }).join("");
  const body = '<p class="text-sm text-secondary">Pilih kolom yang ingin dimasukkan ke template (semua tercentang secara default). Bisa juga menambah header baru sendiri di bawah.</p>' + '<div id="tplAsetColList">' + rowsHtml + "</div>" + '<div class="field-group" style="margin-top:10px;"><label class="field-label">Tambah Header Baru (pisahkan dengan koma)</label>' + '<input class="field-input" id="tplAsetNewHeaders" placeholder="Contoh: Nomor Polisi, Merek"></div>';
  openModal("Buat Template Baru — Data Aset", body, '<button class="btn-outline-custom" onclick="closeModal()">Batal</button>' + '<button class="btn-primary-custom" id="btnBuatTemplateAset">Unduh Template</button>');
  document.getElementById("btnBuatTemplateAset").onclick = function() {
   const chosen = Array.from(document.querySelectorAll(".tpl-aset-col:checked")).map(function(cb) {
    return cb.value;
   });
   const extra = (val("tplAsetNewHeaders") || "").split(",").map(function(s) {
    return s.trim();
   }).filter(Boolean);
   const headers = chosen.concat(extra.filter(function(h) {
    return chosen.indexOf(h) === -1;
   }));
   if (!headers.length) {
    showToast("error", "Pilih atau tambahkan minimal satu kolom.");
    return;
   }
   downloadAsetTemplateXlsx(headers);
   closeModal();
  };
 });
}

function downloadAsetTemplateXlsx(headers) {
 if (typeof XLSX === "undefined") {
  showToast("error", "Pustaka pembuat file Excel belum termuat, muat ulang halaman.");
  return;
 }
 const displayHeaders = headers.map(asetFieldLabel_);
 const titleRow = [ "TEMPLATE DATA ASET — ikuti persis nama & urutan kolom di baris header di bawah ini" ];
 const instrRow = [ "Petunjuk: Baris 3 = header (JANGAN diubah/diurutkan ulang). Mulai isi data aset dari baris 4 ke bawah." ];
 const aoa = [ titleRow, instrRow, displayHeaders ];
 const ws = XLSX.utils.aoa_to_sheet(aoa);
 ws["!cols"] = headers.map(function() {
  return {
   wch: 20
  };
 });
 ws["!merges"] = [ {
  s: {
   r: 0,
   c: 0
  },
  e: {
   r: 0,
   c: Math.max(headers.length - 1, 0)
  }
 }, {
  s: {
   r: 1,
   c: 0
  },
  e: {
   r: 1,
   c: Math.max(headers.length - 1, 0)
  }
 } ];
 const wb = XLSX.utils.book_new();
 XLSX.utils.book_append_sheet(wb, ws, "Data Aset");
 try {
  XLSX.writeFile(wb, "Template_Data_Aset.xlsx");
  showToast("success", "Template berhasil diunduh — cek folder unduhan browser kang.");
 } catch (err) {
  showToast("error", "Gagal membuat file template: " + err.message);
 }
}

function renderAset(container) {
 container.innerHTML = '<div class="page-header"><h2>Data Aset</h2><div class="page-header-actions">' + openSheetButtonHtml("btnBukaSheetAset") + syncButtonHtml("btnSyncAset") + '<button class="btn-outline-custom" id="btnBersihkanKolomAset" title="Hapus kolom & baris kosong tersisa di sheet Aset yang bisa memperlambat pembacaan data"><i class="bi bi-eraser"></i> Bersihkan Kolom &amp; Baris Kosong</button>' + '<button class="btn-outline-custom" id="btnSelaraskanHeaderAset" title="Selaraskan nama header ke format baku (kolom tambahan/custom tidak dihapus)"><i class="bi bi-list-check"></i> Selaraskan ke Header Baku</button>' + '<button class="btn-outline-custom" id="btnTemplateBaruAset" title="Buat template Excel dengan header yang bisa dipilih/disesuaikan sendiri"><i class="bi bi-file-earmark-plus"></i> Buat Template Baru</button>' + '<button class="btn-outline-custom" id="btnImportAset"><i class="bi bi-upload"></i> Import</button>' + '<input type="file" id="fileImportAset" accept=".csv,.xlsx,.xls" style="display:none;">' + '<button class="btn-outline-custom" id="btnExportAset"><i class="bi bi-download"></i> Export</button>' + '<button class="btn-primary-custom" id="btnAddAset"><i class="bi bi-plus-lg"></i> Tambah Aset</button>' + "</div></div>" + '<div class="toolbar"><input class="field-input" id="searchAset" placeholder="Cari kode/nama aset..." style="min-width:220px;"></div>' + '<div id="asetTable"></div>';
 document.getElementById("btnAddAset").onclick = () => openAsetForm(null);
 wireOpenSheetButton("btnBukaSheetAset", SHEET_NAMES.ASET);
 document.getElementById("btnImportAset").onclick = () => document.getElementById("fileImportAset").click();
 document.getElementById("fileImportAset").addEventListener("change", function(e) {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  if (typeof XLSX === "undefined") {
   showToast("error", "Pustaka pembaca file belum termuat, muat ulang halaman.");
   return;
  }
  const reader = new FileReader;
  reader.onload = function(evt) {
   try {
    const wb = XLSX.read(new Uint8Array(evt.target.result), {
     type: "array",
     cellDates: true
    });
    const sheet = wb.Sheets[wb.SheetNames[0]];
    const aoa = XLSX.utils.sheet_to_json(sheet, {
     header: 1,
     defval: "",
     raw: false
    });
    openImportAsetMapping(file.name, aoa, function() {
     document.getElementById("page-aset").dataset.reload = "true";
     navigateTo("aset");
    });
   } catch (err) {
    showToast("error", "Gagal membaca file: " + err.message);
   }
  };
  reader.readAsArrayBuffer(file);
 });
 document.getElementById("btnExportAset").onclick = function() {
  exportAsetData(val("searchAset"));
 };
 document.getElementById("btnTemplateBaruAset").onclick = () => openAsetTemplateBuilder();
 document.getElementById("btnBersihkanKolomAset").onclick = function() {
  openModal("Bersihkan Kolom & Baris Kosong", '<p class="text-sm text-secondary">Sistem akan memeriksa sheet Aset dan menghapus kolom di ujung kanan maupun baris di ujung bawah yang benar-benar kosong di semua sel (header maupun data). Kolom/baris yang masih punya isi TIDAK akan disentuh. Lanjutkan?</p>', '<button class="btn-outline-custom" onclick="closeModal()">Batal</button>' + '<button class="btn-primary-custom" id="btnConfirmBersihkanKolomAset">Ya, Periksa &amp; Bersihkan</button>');
  document.getElementById("btnConfirmBersihkanKolomAset").onclick = function() {
   const cbtn = this;
   cbtn.disabled = true;
   cbtn.innerHTML = '<span class="spinner-border spinner-border-sm"></span> Memeriksa sheet...';
   runServer("cleanupAsetEmptyColumns", [], function(res) {
    closeModal();
    const d = res.data || {};
    const totalRemoved = (d.removedCols || 0) + (d.removedRows || 0);
    showToast("success", res.message || totalRemoved + " kolom/baris kosong dihapus.");
    if (totalRemoved > 0) {
     document.getElementById("page-aset").dataset.reload = "true";
     navigateTo("aset");
    }
   }, {
    onError: function() {
     cbtn.disabled = false;
     cbtn.innerHTML = "Ya, Periksa & Bersihkan";
    }
   });
  };
 };
 document.getElementById("btnSelaraskanHeaderAset").onclick = function() {
  openModal("Selaraskan ke Header Baku", '<p class="text-sm text-secondary">Sistem akan menyamakan penulisan nama header Data Aset ke format baku (mis. "nama_aset" menjadi field "Nama Aset"), dan menambahkan header baku yang belum ada. <b>Kolom tambahan/custom yang sudah kang buat lewat "+ Tambah Kolom Isian" TIDAK akan dihapus</b> — beda dengan Data Karyawan, kolom bebas memang bagian dari fitur Data Aset. Lanjutkan?</p>', '<button class="btn-outline-custom" onclick="closeModal()">Batal</button>' + '<button class="btn-primary-custom" id="btnConfirmSelaraskanAset">Ya, Selaraskan</button>');
  document.getElementById("btnConfirmSelaraskanAset").onclick = function() {
   const cbtn = this;
   cbtn.disabled = true;
   cbtn.innerHTML = '<span class="spinner-border spinner-border-sm"></span> Menyelaraskan...';
   runServer("restrictAsetColumnsToCanonical", [], function(res) {
    closeModal();
    showToast("success", res.message || "Header Data Aset berhasil diselaraskan.");
    document.getElementById("page-aset").dataset.reload = "true";
    navigateTo("aset");
   }, {
    onError: function() {
     cbtn.disabled = false;
     cbtn.innerHTML = "Ya, Selaraskan";
    }
   });
  };
 };
 const table = mountPagedTable({
  containerEl: document.getElementById("asetTable"),
  sheetName: SHEET_NAMES.ASET,
  searchInputEl: document.getElementById("searchAset"),
  searchKeys: [ "NamaAset", "KodeRegistrasi" ],
  loadingMessage: "Memuat data aset...",
  emptyMessage: "Belum ada data aset",
  columns: [ {
   label: "Kode Registrasi",
   key: "KodeRegistrasi",
   render: r => '<span class="mono">' + escapeHtml(r.KodeRegistrasi) + "</span>"
  }, {
   label: "Nama Aset",
   key: "NamaAset"
  }, {
   label: "Kategori",
   key: "Kategori"
  }, {
   label: "Pemegang",
   key: "PemegangNama"
  }, {
   label: "Status",
   key: "Status",
   render: r => badgeFor(r.Status)
  }, {
   label: "Aksi",
   key: "ID",
   render: r => actionIcons(r)
  } ],
  afterRender: function(rows) {
   container.querySelectorAll("[data-edit-id]").forEach(btn => btn.onclick = () => openAsetForm(rows.find(x => x.ID === btn.dataset.editId)));
   container.querySelectorAll("[data-del-id]").forEach(btn => btn.onclick = () => confirmDelete(SHEET_NAMES.ASET, btn.dataset.delId, () => table.reload()));
  }
 });
 wireSyncButton("btnSyncAset", SHEET_NAMES.ASET, () => table.reload());
}

const ASET_FIXED_FIELDS_ = [ "ID", "KodeRegistrasi", "NamaAset", "Kategori", "TanggalPerolehan", "NilaiPerolehan", "Lokasi", "PemegangID", "PemegangNama", "Status", "MasaGaransi", "FotoURL" ];

function asetCustomFieldRowHtml(header, value, isExisting) {
 const hAttr = escapeHtml(header || "");
 return '<div class="field-grid-2 custom-field-row" style="align-items:flex-end;">' + '<div class="field-group"><label class="field-label">Nama Header</label>' + '<input class="field-input custom-field-header" type="text" placeholder="Contoh: Nomor Polisi" value="' + hAttr + '"' + (isExisting ? " readonly" : "") + "></div>" + '<div class="field-group" style="display:flex; gap:8px; align-items:flex-end;">' + '<div style="flex:1;"><label class="field-label">Nilai</label><input class="field-input custom-field-value" type="text" value="' + escapeHtml(value || "") + '"></div>' + '<button type="button" class="btn-outline-custom btn-remove-custom-field" title="Hapus dari form ini"><i class="bi bi-x-lg"></i></button>' + "</div>" + "</div>";
}

function wireCustomFieldRemoveButtons_(containerEl) {
 containerEl.querySelectorAll(".btn-remove-custom-field").forEach(function(btn) {
  btn.onclick = function() {
   btn.closest(".custom-field-row").remove();
  };
 });
}

function openBarcodeAsetModal(kodeRegistrasi, namaAset) {
 if (!kodeRegistrasi || kodeRegistrasi === "(otomatis)") {
  showToast("error", "Kode Registrasi belum tersedia untuk aset ini. Simpan dulu datanya.");
  return;
 }
 openModal("Label Barcode Aset", '<div class="text-center">' + '<canvas id="barcodeAsetCanvas"></canvas>' + '<div class="text-sm text-secondary mt-2">' + escapeHtml(namaAset || "") + "</div>" + "</div>", '<button class="btn-outline-custom" onclick="closeModal()">Tutup</button>' + '<button class="btn-outline-custom" id="btnCetakBarcodeAset"><i class="bi bi-printer"></i> Cetak</button>' + '<button class="btn-primary-custom" id="btnUnduhBarcodeAset"><i class="bi bi-download"></i> Unduh</button>');
 try {
  JsBarcode("#barcodeAsetCanvas", kodeRegistrasi, {
   format: "CODE128",
   displayValue: true,
   fontSize: 14,
   height: 60,
   margin: 10
  });
 } catch (e) {
  showToast("error", "Gagal membuat barcode: " + e.message);
  return;
 }
 document.getElementById("btnUnduhBarcodeAset").onclick = function() {
  const canvas = document.getElementById("barcodeAsetCanvas");
  const link = document.createElement("a");
  link.download = kodeRegistrasi + ".png";
  link.href = canvas.toDataURL("image/png");
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  showToast("success", "Barcode berhasil diunduh ke perangkat.");
 };
 document.getElementById("btnCetakBarcodeAset").onclick = function() {
  const dataUrl = document.getElementById("barcodeAsetCanvas").toDataURL("image/png");
  const win = window.open("", "_blank");
  win.document.write("<html><head><title>Cetak Label Aset - " + escapeHtml(kodeRegistrasi) + "</title></head>" + '<body style="text-align:center; margin-top:40px;">' + '<img src="' + dataUrl + '" onload="window.print(); window.close();">' + '<p style="font-family:sans-serif;">' + escapeHtml(namaAset || "") + "</p>" + "</body></html>");
  win.document.close();
 };
}

let asetFotoUrlSaatIni_ = "";

function openAsetForm(rec) {
 const isEdit = !!rec;
 rec = rec || {};
 asetFotoUrlSaatIni_ = rec.FotoURL || "";
 const existingCustomFields = Object.keys(rec).filter(k => ASET_FIXED_FIELDS_.indexOf(k) === -1);
 const body = '<div class="dropzone" id="dropzoneFotoAset" style="margin-bottom:14px; cursor:pointer;">' + (asetFotoUrlSaatIni_ ? '<img src="' + escapeHtml(asetFotoUrlSaatIni_) + '" style="max-height:80px; border-radius:8px; margin-bottom:6px;">' : '<i class="bi bi-camera" style="font-size:20px;"></i>') + "<div>Foto Aset (opsional) — klik untuk upload/ambil foto</div>" + "</div>" + '<input type="file" id="inputFotoAsetUpload" accept="image/*" class="d-none">' + '<input type="file" id="inputFotoAsetKamera" accept="image/*" capture="environment" class="d-none">' + '<div class="field-grid-2">' + field("Nama Aset", "f_NamaAset", rec.NamaAset, true) + field("Kategori", "f_Kategori", rec.Kategori, true) + field("Tanggal Perolehan", "f_TglPerolehan", rec.TanggalPerolehan, false, "date") + field("Nilai Perolehan", "f_Nilai", rec.NilaiPerolehan, false, "number") + field("Lokasi", "f_Lokasi", rec.Lokasi) + field("Pemegang (Nama)", "f_PemegangNama", rec.PemegangNama) + field("Pemegang (Employee ID)", "f_PemegangID", rec.PemegangID) + selectField("Status", "f_StatusAset", [ "Aktif", "Rusak", "Hilang", "Diperbaiki" ], rec.Status) + field("Masa Garansi", "f_MasaGaransi", rec.MasaGaransi, false, "date") + field("Kode Registrasi", "f_KodeReg", rec.KodeRegistrasi || "(otomatis, terisi setelah disimpan)", false, "text", true) + "</div>" + '<div class="section-title">Kolom Isian Tambahan</div>' + '<div id="asetCustomFieldsContainer">' + existingCustomFields.map(h => asetCustomFieldRowHtml(h, rec[h], true)).join("") + "</div>" + '<button type="button" class="btn-outline-custom" id="btnTambahKolomAset" style="margin-bottom:14px;"><i class="bi bi-plus-lg"></i> Tambah Kolom Isian</button>' + (isEdit ? '<div class="section-title">Riwayat Mutasi</div><div id="mutasiTimeline" class="timeline">' + emptyState("Memuat riwayat...") + "</div>" : "");
 openSlideover(isEdit ? "Ubah Aset" : "Tambah Aset", body, '<button class="btn-outline-custom" onclick="closeSlideover()">Batal</button>' + (isEdit ? '<button class="btn-outline-custom" id="btnUnduhLabel"><i class="bi bi-upc-scan"></i> Cetak/Unduh Barcode</button>' : "") + '<button class="btn-primary-custom" id="btnSaveAset">Simpan</button>');
 wireCustomFieldRemoveButtons_(document.getElementById("asetCustomFieldsContainer"));
 document.getElementById("btnTambahKolomAset").onclick = function() {
  const wrap = document.getElementById("asetCustomFieldsContainer");
  const holder = document.createElement("div");
  holder.innerHTML = asetCustomFieldRowHtml("", "", false);
  wrap.appendChild(holder.firstElementChild);
  wireCustomFieldRemoveButtons_(wrap);
 };
 document.getElementById("dropzoneFotoAset").onclick = function() {
  openModal("Foto Aset", '<p class="text-sm text-secondary">Pilih sumber foto aset:</p>', '<button class="btn-outline-custom" onclick="closeModal()">Batal</button>' + '<button class="btn-outline-custom" id="btnPilihUploadFoto"><i class="bi bi-images"></i> Upload dari Galeri</button>' + '<button class="btn-primary-custom" id="btnPilihAmbilFoto"><i class="bi bi-camera"></i> Ambil Foto (Kamera)</button>');
  document.getElementById("btnPilihUploadFoto").onclick = function() {
   closeModal();
   document.getElementById("inputFotoAsetUpload").click();
  };
  document.getElementById("btnPilihAmbilFoto").onclick = function() {
   closeModal();
   document.getElementById("inputFotoAsetKamera").click();
  };
 };
 const handleFotoAsetFile_ = function(file) {
  if (!file) return;
  const reader = new FileReader;
  reader.onload = function(e) {
   const dataUrl = e.target.result;
   const base64 = dataUrl.split(",")[1];
   const dropzone = document.getElementById("dropzoneFotoAset");
   dropzone.innerHTML = '<img src="' + dataUrl + '" style="max-height:80px; border-radius:8px; margin-bottom:6px;"><div>Mengunggah foto...</div>';
   runServer("uploadFileToDrive", [ base64, "aset_" + Date.now() + "_" + file.name, file.type || "image/jpeg" ], function(res) {
    asetFotoUrlSaatIni_ = res.data && res.data.fileUrl || "";
    dropzone.innerHTML = '<img src="' + dataUrl + '" style="max-height:80px; border-radius:8px; margin-bottom:6px;"><div>Foto Aset (opsional) — klik untuk ganti</div>';
    showToast("success", "Foto aset berhasil diunggah.");
   }, {
    onError: function() {
     dropzone.innerHTML = '<i class="bi bi-camera" style="font-size:20px;"></i><div>Foto Aset (opsional) — klik untuk upload/ambil foto</div>';
    }
   });
  };
  reader.readAsDataURL(file);
 };
 document.getElementById("inputFotoAsetUpload").onchange = function(e) {
  handleFotoAsetFile_(e.target.files[0]);
 };
 document.getElementById("inputFotoAsetKamera").onchange = function(e) {
  handleFotoAsetFile_(e.target.files[0]);
 };
 if (isEdit) {
  runServer("getRiwayatMutasiAset", [ rec.ID ], function(res) {
   const rows = res.data || [];
   document.getElementById("mutasiTimeline").innerHTML = rows.length ? rows.map(m => '<div class="timeline-item"><div class="text-sm text-tertiary mono">' + fmtDate(m.TanggalMutasi) + "</div><div>" + escapeHtml(m.DariPemegang) + " → " + escapeHtml(m.KePemegang) + '</div><div class="text-sm text-secondary">' + escapeHtml(m.Keterangan || "") + "</div></div>").join("") : emptyState("Belum ada riwayat mutasi");
  }, {
   silent: true
  });
  document.getElementById("btnUnduhLabel").onclick = function() {
   openBarcodeAsetModal(rec.KodeRegistrasi, rec.NamaAset);
  };
 }
 document.getElementById("btnSaveAset").onclick = function() {
  const customFields = Array.from(document.querySelectorAll("#asetCustomFieldsContainer .custom-field-row")).map(function(row) {
   const headerInput = row.querySelector(".custom-field-header");
   const valueInput = row.querySelector(".custom-field-value");
   return {
    header: (headerInput.value || "").trim(),
    value: valueInput.value
   };
  }).filter(function(f) {
   return f.header;
  });
  const payload = {
   ID: rec.ID,
   NamaAset: val("f_NamaAset"),
   Kategori: val("f_Kategori"),
   TanggalPerolehan: val("f_TglPerolehan"),
   NilaiPerolehan: val("f_Nilai"),
   Lokasi: val("f_Lokasi"),
   PemegangNama: val("f_PemegangNama"),
   PemegangID: val("f_PemegangID"),
   Status: val("f_StatusAset"),
   MasaGaransi: val("f_MasaGaransi"),
   FotoURL: asetFotoUrlSaatIni_
  };
  if (!payload.NamaAset || !payload.Kategori) {
   showToast("error", "Mohon lengkapi field wajib");
   return;
  }
  runServer("saveAset", [ payload, customFields ], function() {
   showToast("success", "Data aset berhasil disimpan");
   closeSlideover();
   document.getElementById("page-aset").dataset.reload = "true";
   navigateTo("aset");
  });
 };
}

function renderAbsensi(container) {
 container.innerHTML = '<div class="page-header"><h2>Absensi & Cuti</h2><div class="page-header-actions">' + syncButtonHtml("btnSyncAbsensi") + "</div></div>" + '<div class="tabs-underline">' + '<div class="tab-item active" data-tab="kalender">Kalender Absensi</div>' + '<div class="tab-item" data-tab="approval">Antrean Persetujuan</div>' + '<div class="tab-item" data-tab="selfie">Absensi Selfie</div>' + '<div class="tab-item" data-tab="harian">Absen Harian</div>' + '<div class="tab-item" data-tab="universal">Absensi Universal</div>' + "</div>" + '<div id="tabKalender"></div>' + '<div id="tabHarian" class="d-none"></div>' + '<div id="tabUniversal" class="d-none"></div>' + '<div id="tabSelfie" class="d-none"></div>' + '<div id="tabApproval" class="d-none">' + '<div class="tabs-underline">' + '<div class="tab-item active" data-atab="cuti">Cuti / Izin</div>' + '<div class="tab-item" data-atab="lembur">Lembur</div>' + '<div class="tab-item" data-atab="klaim">Klaim</div>' + "</div>" + '<div id="atabCuti"><div id="approvalTable"></div></div>' + '<div id="atabLembur" class="d-none"><div id="lemburTable"></div></div>' + '<div id="atabKlaim" class="d-none"><div id="klaimTable"></div></div>' + "</div>";
 let selfieTabDimuat_ = false;
 let approvalTabDimuat_ = false;
 let harianTabDimuat_ = false;
 let universalTabDimuat_ = false;
 container.querySelectorAll(":scope > .tabs-underline > .tab-item").forEach(t => t.onclick = function() {
  container.querySelectorAll(":scope > .tabs-underline > .tab-item").forEach(x => x.classList.remove("active"));
  this.classList.add("active");
  document.getElementById("tabKalender").classList.toggle("d-none", this.dataset.tab !== "kalender");
  document.getElementById("tabApproval").classList.toggle("d-none", this.dataset.tab !== "approval");
  document.getElementById("tabSelfie").classList.toggle("d-none", this.dataset.tab !== "selfie");
  document.getElementById("tabHarian").classList.toggle("d-none", this.dataset.tab !== "harian");
  document.getElementById("tabUniversal").classList.toggle("d-none", this.dataset.tab !== "universal");
  if (this.dataset.tab === "harian" && !harianTabDimuat_) {
   harianTabDimuat_ = true;
   renderAbsenHarian(document.getElementById("tabHarian"));
  }
  if (this.dataset.tab === "universal" && !universalTabDimuat_) {
   universalTabDimuat_ = true;
   const elU = document.getElementById("tabUniversal");
   elU.innerHTML = '<div class="text-sm text-secondary" style="padding:10px">Memuat Absensi Universal…</div>';
   muatModulKlien_("Absensi", {}).then(function(m) {
    m.renderAbsensiUniversal(elU);
   }).catch(function(er) {
    universalTabDimuat_ = false;
    elU.innerHTML = '<div class="text-sm text-secondary" style="padding:10px">' + escapeHtml(er.message) + "</div>";
   });
  }
  if (this.dataset.tab === "selfie" && !selfieTabDimuat_) {
   selfieTabDimuat_ = true;
   renderAbsensiSelfie(document.getElementById("tabSelfie"));
  }
  if (this.dataset.tab === "approval" && !approvalTabDimuat_) {
   loadAbsensiData();
  }
 });
 document.getElementById("tabApproval").querySelectorAll("[data-atab]").forEach(t => t.onclick = function() {
  document.getElementById("tabApproval").querySelectorAll("[data-atab]").forEach(x => x.classList.remove("active"));
  this.classList.add("active");
  document.getElementById("atabCuti").classList.toggle("d-none", this.dataset.atab !== "cuti");
  document.getElementById("atabLembur").classList.toggle("d-none", this.dataset.atab !== "lembur");
  document.getElementById("atabKlaim").classList.toggle("d-none", this.dataset.atab !== "klaim");
 });
 let karyawanMap = {};
 let cutiTable, lemburTable, klaimTable;
 function loadKaryawanMap(onDone) {
  runServer("getKaryawanIdNameMap", [], function(res) {
   karyawanMap = {};
   (res.data || []).forEach(k => {
    karyawanMap[k.EmployeeID] = k.NamaLengkap;
   });
   if (onDone) onDone();
  }, {
   silent: true,
   onError: function() {
    if (onDone) onDone();
   }
  });
 }
 function mountApprovalTables() {
  cutiTable = mountPagedTable({
   containerEl: document.getElementById("approvalTable"),
   sheetName: SHEET_NAMES.CUTI,
   loadingMessage: "Memuat data cuti...",
   emptyMessage: "Belum ada pengajuan cuti",
   columns: [ {
    label: "Nama Karyawan",
    key: "EmployeeID",
    render: r => escapeHtml(karyawanMap[r.EmployeeID] || r.EmployeeID)
   }, {
    label: "Jenis Cuti",
    key: "JenisCuti"
   }, {
    label: "Tanggal",
    key: "TanggalMulai",
    render: r => fmtDate(r.TanggalMulai) + " - " + fmtDate(r.TanggalSelesai)
   }, {
    label: "Status",
    key: "StatusApproval",
    render: r => badgeFor(r.StatusApproval)
   }, {
    label: "Aksi",
    key: "ID",
    render: r => '<button class="btn-outline-custom" data-detail-id="' + r.ID + '" style="height:32px;padding:0 12px;">Detail</button>'
   } ],
   afterRender: function(rows) {
    document.getElementById("approvalTable").querySelectorAll("[data-detail-id]").forEach(btn => btn.onclick = () => openCutiDetail(rows.find(c => c.ID === btn.dataset.detailId), karyawanMap));
   }
  });
  lemburTable = mountPagedTable({
   containerEl: document.getElementById("lemburTable"),
   sheetName: SHEET_NAMES.LEMBUR,
   loadingMessage: "Memuat data lembur...",
   emptyMessage: "Belum ada pengajuan lembur",
   columns: [ {
    label: "Nama Karyawan",
    key: "EmployeeID",
    render: r => escapeHtml(karyawanMap[r.EmployeeID] || r.EmployeeID)
   }, {
    label: "Tanggal",
    key: "Tanggal",
    render: r => fmtDate(r.Tanggal)
   }, {
    label: "Jam",
    key: "JamMulai",
    render: r => r.JamMulai + " - " + r.JamSelesai + " (" + r.JumlahJam + " jam)"
   }, {
    label: "Status",
    key: "StatusApproval",
    render: r => badgeFor(r.StatusApproval)
   }, {
    label: "Aksi",
    key: "ID",
    render: r => r.StatusApproval === "Menunggu" ? '<button class="btn-outline-custom" data-approve-lembur="' + r.ID + '" style="height:32px;padding:0 12px;margin-right:6px;">Setujui</button>' + '<button class="btn-danger-custom" data-reject-lembur="' + r.ID + '" style="height:32px;padding:0 12px;">Tolak</button>' : "-"
   } ],
   afterRender: function() {
    document.getElementById("lemburTable").querySelectorAll("[data-approve-lembur]").forEach(btn => btn.onclick = () => runServer("approveLembur", [ btn.dataset.approveLembur, STATE.user.email, true, "" ], function() {
     showToast("success", "Lembur disetujui");
     lemburTable.reload();
    }));
    document.getElementById("lemburTable").querySelectorAll("[data-reject-lembur]").forEach(btn => btn.onclick = () => runServer("approveLembur", [ btn.dataset.rejectLembur, STATE.user.email, false, "" ], function() {
     showToast("success", "Lembur ditolak");
     lemburTable.reload();
    }));
   }
  });
  klaimTable = mountPagedTable({
   containerEl: document.getElementById("klaimTable"),
   sheetName: SHEET_NAMES.KLAIM,
   loadingMessage: "Memuat data klaim...",
   emptyMessage: "Belum ada pengajuan klaim",
   columns: [ {
    label: "Nama Karyawan",
    key: "EmployeeID",
    render: r => escapeHtml(karyawanMap[r.EmployeeID] || r.EmployeeID)
   }, {
    label: "Jenis Klaim",
    key: "JenisKlaim"
   }, {
    label: "Nominal",
    key: "Nominal",
    render: r => fmtCurrency(r.Nominal)
   }, {
    label: "Status",
    key: "StatusApproval",
    render: r => badgeFor(r.StatusApproval)
   }, {
    label: "Aksi",
    key: "ID",
    render: r => r.StatusApproval === "Menunggu" ? '<button class="btn-outline-custom" data-approve-klaim="' + r.ID + '" style="height:32px;padding:0 12px;margin-right:6px;">Setujui</button>' + '<button class="btn-danger-custom" data-reject-klaim="' + r.ID + '" style="height:32px;padding:0 12px;">Tolak</button>' : "-"
   } ],
   afterRender: function() {
    document.getElementById("klaimTable").querySelectorAll("[data-approve-klaim]").forEach(btn => btn.onclick = () => runServer("approveKlaim", [ btn.dataset.approveKlaim, STATE.user.email, true, "" ], function() {
     showToast("success", "Klaim disetujui");
     klaimTable.reload();
    }));
    document.getElementById("klaimTable").querySelectorAll("[data-reject-klaim]").forEach(btn => btn.onclick = () => runServer("approveKlaim", [ btn.dataset.rejectKlaim, STATE.user.email, false, "" ], function() {
     showToast("success", "Klaim ditolak");
     klaimTable.reload();
    }));
   }
  });
 }
 function loadAbsensiData() {
  approvalTabDimuat_ = true;
  loadKaryawanMap(function() {
   if (!cutiTable) {
    mountApprovalTables();
    return;
   }
   cutiTable.reload();
   lemburTable.reload();
   klaimTable.reload();
  });
 }
 wireSyncButton("btnSyncAbsensi", [ SHEET_NAMES.KARYAWAN, SHEET_NAMES.CUTI, SHEET_NAMES.LEMBUR, SHEET_NAMES.KLAIM, SHEET_NAMES.REKAP_ABSENSI ], loadAbsensiData);
 renderKalenderAbsensi(document.getElementById("tabKalender"));
}

function openCutiDetail(rec, karyawanMap) {
 const body = '<div class="field-grid-2">' + infoRow("Nama", karyawanMap && karyawanMap[rec.EmployeeID] || rec.EmployeeID) + infoRow("Jenis Cuti", rec.JenisCuti) + infoRow("Tanggal", fmtDate(rec.TanggalMulai) + " - " + fmtDate(rec.TanggalSelesai)) + infoRow("Status", rec.StatusApproval) + "</div>" + '<div class="section-title">Alasan</div><p class="text-secondary text-sm">' + escapeHtml(rec.Alasan || "-") + "</p>" + '<div class="section-title">Approval Stepper</div>' + '<div class="stepper-mini">Atasan <div class="stepper-dot done"></div><div class="stepper-line"></div>HRD <div class="stepper-dot ' + (Number(rec.JenjangSaatIni) >= 1 ? "current" : "") + '"></div><div class="stepper-line"></div>Head of HR <div class="stepper-dot"></div></div>';
 openModal("Detail Pengajuan Cuti", body, '<button class="btn-danger-custom" id="btnRejectCuti">Reject</button>' + '<button class="btn-primary-custom" id="btnApproveCuti">Approve</button>');
 document.getElementById("btnApproveCuti").onclick = () => processApproval(rec.ID, true, "");
 document.getElementById("btnRejectCuti").onclick = () => {
  openModal("Alasan Penolakan", textareaField("Catatan", "f_rejectNote", ""), '<button class="btn-outline-custom" onclick="closeModal()">Batal</button><button class="btn-danger-custom" id="btnConfirmReject">Kirim</button>');
  document.getElementById("btnConfirmReject").onclick = () => processApproval(rec.ID, false, val("f_rejectNote"));
 };
}

function processApproval(cutiId, disetujui, catatan) {
 runServer("approveCuti", [ cutiId, STATE.user.email, disetujui, catatan ], function() {
  showToast("success", disetujui ? "Pengajuan disetujui" : "Pengajuan ditolak/revisi dikirim");
  closeModal();
  document.getElementById("page-absensi").dataset.reload = "true";
  navigateTo("absensi");
 });
}

function infoRow(label, value) {
 return '<div><div class="field-label">' + label + '</div><div class="fw-600">' + escapeHtml(value || "-") + "</div></div>";
}

let absensiSelfieFotoBase64_ = null;

let absensiSelfieFotoMime_ = "image/jpeg";

let absensiSelfieGPS_ = null;

function googleMapsEmbedUrlAbsensi_(lat, lng, zoom) {
 return "https://www.google.com/maps?q=" + lat + "," + lng + "&z=" + (zoom || 17) + "&output=embed";
}

function haversineMeterAbsensi_(lat1, lon1, lat2, lon2) {
 const R = 6371e3;
 const toRad = d => d * Math.PI / 180;
 const dLat = toRad(lat2 - lat1), dLon = toRad(lon2 - lon1);
 const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
 return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function badgeAbsensiStatus_(status) {
 const s = String(status || "");
 let cls = "badge-outline";
 if (s.indexOf("Terverifikasi") === 0) cls = "badge-solid"; else if (s.indexOf("Di Luar Radius") === 0) cls = "badge-error";
 return '<span class="badge-pill ' + cls + '">' + escapeHtml(s || "-") + "</span>";
}

function renderBadgeLokasiArea_(badgeEl, employeeId, lat, long) {
 runServer("getStatusLokasiAreaKerja", [ employeeId, lat, long ], function(res) {
  const d = res.data || {};
  if (d.mode === "none" || !d.mode) {
   badgeEl.style.display = "none";
   return;
  }
  const namaLokasi = d.nama || "kantor";
  badgeEl.style.display = "block";
  badgeEl.innerHTML = '<span class="badge-pill ' + (d.dalamRadius ? "badge-solid" : "badge-error") + '">' + d.jarak + "m dari " + escapeHtml(namaLokasi) + (d.dalamRadius ? " (dalam radius)" : " (DI LUAR radius " + d.radius + "m)") + "</span>";
 }, {
  silent: true,
  onError: function() {
   badgeEl.style.display = "none";
  }
 });
}

const AH_KODE_ = [ "K", "KL", "MG", "HB", "C", "S1", "H1", "H2", "P3", "P4", "P1", "M", "OUT", "NEW" ];

const AH_IDENT_KEY_ = [ "reg", "nama", "status", "dept", "deptGaji", "pangkat", "jabatan", "mandor", "asisten", "askep", "subWil", "join", "tLahir", "tglLahir", "usia", "masaKerja", "gender", "nikah", "divisi", "telp", "nik", "kpj", "bpjsks", "domisili", "pend" ];

const AH_HARI_ = [ "MIN", "SEN", "SEL", "RAB", "KAM", "JUM", "SAB" ];

function ahUnduhBase64_(b64, nama) {
 const bin = atob(b64), arr = new Uint8Array(bin.length);
 for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
 const url = URL.createObjectURL(new Blob([ arr ], {
  type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
 }));
 const a = document.createElement("a");
 a.href = url;
 a.download = nama;
 document.body.appendChild(a);
 a.click();
 a.remove();
 setTimeout(() => URL.revokeObjectURL(url), 4e3);
}

function renderAbsenHarian(el) {
 const now = new Date;
 const st = {
  tahun: now.getFullYear(),
  bulan: now.getMonth() + 1,
  data: null,
  hal: 1,
  ubah: {},
  sub: "bulan"
 };
 const fg = 'style="margin-bottom:0;"';
 el.innerHTML = '<div class="card-panel" style="margin-bottom:12px;">' + '<div class="page-header-actions" style="flex-wrap:wrap;">' + '<button class="btn-outline-custom" id="ahBtnSiapkan" title="Buat sheet bulan & tambahkan karyawan aktif yang belum tercantum"><i class="bi bi-person-plus"></i> Siapkan Bulan</button>' + '<button class="btn-outline-custom" id="ahBtnImpor" title="Import file Excel Absensi (format sama dengan file Absensi Tahun …)"><i class="bi bi-upload"></i> Import</button>' + '<input type="file" id="ahFileImpor" accept=".xlsx,.xls" style="display:none;">' + '<button class="btn-outline-custom" id="ahBtnEksporBulan"><i class="bi bi-download"></i> Export Bulan</button>' + '<button class="btn-outline-custom" id="ahBtnEksporTahun"><i class="bi bi-download"></i> Export Setahun</button>' + '<button class="btn-outline-custom" id="ahBtnSinkron" title="Perbarui Rekap Absensi bulan ini dari Absen Harian"><i class="bi bi-arrow-repeat"></i> Sinkron ke Rekap</button>' + '<a class="btn-outline-custom d-none" id="ahLinkDb" target="_blank" rel="noopener"><i class="bi bi-box-arrow-up-right"></i> Buka DB</a>' + '<button class="btn-primary-custom d-none" id="ahBtnSimpan"><i class="bi bi-save"></i> Simpan Perubahan</button>' + "</div>" + '<div class="toolbar" style="margin-top:10px;flex-wrap:wrap;align-items:flex-end;">' + '<div class="field-group" ' + fg + '><label class="field-label">Bulan</label><select class="field-select" id="ahBulan">' + BULAN_NAMA_.map((n, i) => '<option value="' + (i + 1) + '"' + (i + 1 === st.bulan ? " selected" : "") + ">" + n + "</option>").join("") + "</select></div>" + '<div class="field-group" ' + fg + '><label class="field-label">Tahun</label><input class="field-input" id="ahTahun" type="number" value="' + st.tahun + '" style="max-width:100px;"></div>' + '<div class="field-group" ' + fg + '><label class="field-label">Hari Kerja</label><div style="display:flex;gap:6px;"><input class="field-input" id="ahHk" type="number" min="1" max="31" style="max-width:80px;"><button class="btn-outline-custom" id="ahBtnHk" title="Simpan hari kerja (pembagi % absensi)"><i class="bi bi-check2"></i> Simpan</button></div></div>' + '<div class="field-group" style="flex:1;min-width:160px;margin-bottom:0;"><label class="field-label">Cari</label><input class="field-input" id="ahCari" placeholder="Nama / REG..."></div>' + '<div class="field-group" ' + fg + '><label class="field-label">Departemen</label><select class="field-select" id="ahDept"><option value="">Semua</option></select></div>' + "</div>" + '<div class="text-sm text-secondary" id="ahInfo" style="margin-top:8px;"></div>' + "</div>" + '<div class="tabs-underline" id="ahSubTab">' + '<div class="tab-item active" data-ah="bulan">Absen Bulanan</div><div class="tab-item" data-ah="persen">Rekap % Absensi</div><div class="tab-item" data-ah="resign">Resign &amp; Recruit</div>' + "</div>" + '<div id="ahIsi"></div>';
 const $ah = id => document.getElementById(id);
 function muat() {
  st.tahun = Number(val("ahTahun"));
  st.bulan = Number(val("ahBulan"));
  st.ubah = {};
  st.hal = 1;
  tombolSimpan();
  if (st.sub !== "bulan") return muatRekap();
  $ah("ahIsi").innerHTML = '<div class="card-panel"><div class="skeleton" style="height:14px;width:60%;"></div></div>';
  runServer("getAbsenHarianBulan", [ st.tahun, st.bulan ], function(res) {
   st.data = res.data || {};
   $ah("ahHk").value = st.data.hariKerja || "";
   const link = $ah("ahLinkDb");
   link.classList.toggle("d-none", !st.data.url);
   if (st.data.url) link.href = st.data.url;
   const dept = [];
   (st.data.rows || []).forEach(r => {
    if (r.dept && dept.indexOf(r.dept) < 0) dept.push(r.dept);
   });
   $ah("ahDept").innerHTML = '<option value="">Semua</option>' + dept.sort().map(d => "<option>" + escapeHtml(d) + "</option>").join("");
   $ah("ahInfo").innerHTML = st.data.dbAda ? "DB Absen Harian " + st.tahun + " — sheet bulan tersedia: <b>" + ((st.data.bulanAda || []).join(", ") || "-") + "</b>" + (st.data.ada ? " · " + (st.data.rows || []).length + " karyawan" : "") : "DB Absen Harian " + st.tahun + " belum dibuat — klik <b>Siapkan Bulan</b> atau <b>Import</b>.";
   gambar();
  }, {
   silent: true,
   onError: function() {
    $ah("ahIsi").innerHTML = '<div class="card-panel">' + emptyState("Gagal memuat Absen Harian.") + "</div>";
   }
  });
 }
 function baris() {
  const q = val("ahCari").toLowerCase(), d = val("ahDept");
  return (st.data.rows || []).filter(r => (!d || r.dept === d) && (!q || String(r.nama).toLowerCase().indexOf(q) > -1 || String(r.reg).toLowerCase().indexOf(q) > -1));
 }
 function gambar() {
  const d = st.data;
  if (!d.ada) {
   $ah("ahIsi").innerHTML = '<div class="card-panel">' + emptyState("Sheet bulan " + BULAN_NAMA_[st.bulan - 1] + " " + st.tahun + " belum ada.") + '<p class="text-sm text-secondary" style="text-align:center;">Klik <b>Siapkan Bulan</b> untuk membuat sheet (karyawan diambil dari bulan sebelumnya / Data Karyawan, Minggu otomatis MG), atau <b>Import</b> file Excel absensi.</p></div>';
   return;
  }
  const semua = baris(), per = 25, hal = Math.max(1, Math.min(st.hal, Math.ceil(semua.length / per) || 1));
  st.hal = hal;
  const tampil = semua.slice((hal - 1) * per, hal * per);
  let h = '<div class="table-wrap"><table class="data-table ah-tabel"><thead><tr><th>NO</th><th>REG.</th><th>NAMA</th><th>DEPT</th><th>KEMANDORAN</th>';
  for (let t = 1; t <= d.jmlHari; t++) h += '<th class="' + (d.hariNama[t - 1] === 0 ? "ah-min" : "") + '" style="text-align:center;">' + t + "<br><small>" + AH_HARI_[d.hariNama[t - 1]] + "</small></th>";
  h += "<th>K</th><th>KL</th><th>Total Kerja</th><th>HK Dibayar</th><th>P1</th><th>M</th><th>MG</th><th>% Absensi</th></tr></thead><tbody>";
  tampil.forEach((r, i) => {
   h += "<tr><td>" + ((hal - 1) * per + i + 1) + '</td><td class="mono">' + escapeHtml(r.reg) + "</td><td>" + escapeHtml(r.nama || "") + "</td><td>" + escapeHtml(r.dept || "") + "</td><td>" + escapeHtml(r.mandor || "") + "</td>";
   for (let t = 1; t <= d.jmlHari; t++) {
    const k = st.ubah[r.reg + "|" + t] !== undefined ? st.ubah[r.reg + "|" + t] : r.kode[t - 1] || "";
    h += '<td class="ah-sel' + (k === "MG" ? " ah-mg" : "") + (st.ubah[r.reg + "|" + t] !== undefined ? " ah-ubah" : "") + '" data-reg="' + escapeHtml(r.reg) + '" data-t="' + t + '">' + escapeHtml(k) + "</td>";
   }
   const x = r.r;
   h += "<td>" + x.K + "</td><td>" + x.KL + "</td><td>" + x.TK + "</td><td>" + x.HKB + "</td><td>" + x.P1 + "</td><td>" + x.M + "</td><td>" + x.MG + "</td><td>" + Math.round(x.persen * 100) + "%</td></tr>";
  });
  if (!tampil.length) h += '<tr><td colspan="' + (13 + d.jmlHari) + '" class="table-empty">Tidak ada karyawan yang cocok.</td></tr>';
  h += "</tbody></table></div>";
  const jmlHal = Math.ceil(semua.length / per) || 1;
  h += '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;" class="text-sm text-secondary"><span>Menampilkan ' + (semua.length ? (hal - 1) * per + 1 : 0) + "–" + Math.min(hal * per, semua.length) + " dari " + semua.length + " karyawan · klik sel tanggal untuk mengubah kode</span>" + '<div class="pagination-pills"><button data-ahhal="' + (hal - 1) + '"' + (hal <= 1 ? " disabled" : "") + '>&laquo;</button><button class="active">' + hal + '</button><button data-ahhal="' + (hal + 1) + '"' + (hal >= jmlHal ? " disabled" : "") + ">&raquo;</button></div></div>";
  $ah("ahIsi").innerHTML = h;
  $ah("ahIsi").querySelectorAll("[data-ahhal]").forEach(b => b.onclick = function() {
   st.hal = Number(this.dataset.ahhal);
   gambar();
  });
 }
 function tombolSimpan() {
  const n = Object.keys(st.ubah).length;
  $ah("ahBtnSimpan").classList.toggle("d-none", !n);
  $ah("ahBtnSimpan").innerHTML = '<i class="bi bi-save"></i> Simpan Perubahan (' + n + ")";
 }
 $ah("ahIsi").addEventListener("click", function(e) {
  const td = e.target.closest("td.ah-sel");
  if (!td || td.querySelector("select")) return;
  const lama = td.textContent.trim();
  td.innerHTML = '<select class="field-select" style="height:26px;padding:0 2px;min-width:58px;font-size:12px;"><option value=""></option>' + AH_KODE_.map(k => "<option" + (k === lama ? " selected" : "") + ">" + k + "</option>").join("") + "</select>";
  const sel = td.querySelector("select");
  sel.focus();
  const selesai = function() {
   const baru = sel.value, asli = (st.data.rows.find(r => r.reg === td.dataset.reg) || {
    kode: []
   }).kode[Number(td.dataset.t) - 1] || "";
   const kunci = td.dataset.reg + "|" + td.dataset.t;
   if (baru === asli) delete st.ubah[kunci]; else st.ubah[kunci] = baru;
   td.textContent = baru;
   td.classList.toggle("ah-mg", baru === "MG");
   td.classList.toggle("ah-ubah", st.ubah[kunci] !== undefined);
   tombolSimpan();
  };
  sel.onchange = function() {
   sel.onblur = null;
   selesai();
  };
  sel.onblur = selesai;
 });
 $ah("ahBtnSimpan").onclick = function() {
  const list = Object.keys(st.ubah).map(k => {
   const p = k.split("|");
   return {
    reg: p[0],
    tgl: Number(p[1]),
    kode: st.ubah[k]
   };
  });
  if (!list.length) return;
  runServer("absenHarianSimpanKode", [ st.tahun, st.bulan, list ], function(res) {
   showToast("success", res.message || "Tersimpan.");
   muat();
  });
 };
 $ah("ahBtnHk").onclick = function() {
  const hk = Number(val("ahHk"));
  if (!(hk > 0 && hk <= 31)) {
   showToast("error", "Hari kerja harus 1–31.");
   return;
  }
  runServer("absenHarianSimpanHariKerja", [ st.tahun, st.bulan, hk ], function(res) {
   showToast("success", res.message);
   muat();
  });
 };
 $ah("ahBtnSiapkan").onclick = function() {
  runServer("absenHarianSiapkanBulan", [ Number(val("ahTahun")), Number(val("ahBulan")) ], function(res) {
   showToast("success", res.message);
   muat();
  });
 };
 $ah("ahBtnSinkron").onclick = function() {
  runServer("absenHarianSinkronRekap", [ st.tahun, st.bulan ], function(res) {
   showToast("success", res.message);
  });
 };
 const ekspor = function(bulan) {
  showToast("info", "Menyiapkan file Excel...");
  runServer("getAbsenHarianEkspor", [ Number(val("ahTahun")), bulan ], function(res) {
   ahUnduhBase64_(res.data.base64, res.data.nama);
   showToast("success", res.data.nama + " diunduh.");
  });
 };
 $ah("ahBtnEksporBulan").onclick = () => ekspor(Number(val("ahBulan")));
 $ah("ahBtnEksporTahun").onclick = () => ekspor(0);
 $ah("ahBtnImpor").onclick = () => $ah("ahFileImpor").click();
 $ah("ahFileImpor").addEventListener("change", function(e) {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  if (typeof XLSX === "undefined") {
   showToast("error", "Pustaka pembaca file belum termuat, muat ulang halaman.");
   return;
  }
  const reader = new FileReader;
  reader.onload = function(ev) {
   try {
    ahKonfirmasiImpor_(ahBacaFileExcel_(XLSX.read(new Uint8Array(ev.target.result), {
     type: "array"
    }), Number(val("ahTahun"))), file.name, muat);
   } catch (err) {
    showToast("error", "Gagal membaca file: " + err.message);
   }
  };
  reader.readAsArrayBuffer(file);
 });
 [ "ahBulan", "ahTahun" ].forEach(id => $ah(id).onchange = function() {
  if (Object.keys(st.ubah).length && !confirm("Perubahan yang belum disimpan akan hilang. Lanjutkan?")) return;
  muat();
 });
 $ah("ahCari").oninput = function() {
  st.hal = 1;
  if (st.data) gambar();
 };
 $ah("ahDept").onchange = function() {
  st.hal = 1;
  if (st.data) gambar();
 };
 $ah("ahSubTab").querySelectorAll(".tab-item").forEach(t => t.onclick = function() {
  $ah("ahSubTab").querySelectorAll(".tab-item").forEach(x => x.classList.remove("active"));
  this.classList.add("active");
  st.sub = this.dataset.ah;
  muat();
 });
 function muatRekap() {
  $ah("ahIsi").innerHTML = '<div class="card-panel"><div class="skeleton" style="height:14px;width:60%;"></div></div>';
  runServer("getAbsenHarianRekapTahun", [ st.tahun ], function(res) {
   const d = res.data || {};
   if (!d.ada) {
    $ah("ahIsi").innerHTML = '<div class="card-panel">' + emptyState("DB Absen Harian " + st.tahun + " belum ada.") + "</div>";
    return;
   }
   const B = [ "JAN", "FEB", "MAR", "APR", "MEI", "JUN", "JUL", "AGU", "SEP", "OKT", "NOV", "DES" ];
   if (st.sub === "persen") {
    let h = '<div class="card-panel"><div class="card-panel-header"><h3>Persentase Absensi per Departemen ' + st.tahun + '</h3></div><p class="text-sm text-secondary">Rumus sama dengan sheet "% Absensi": TK Absensi (P1 + M) ÷ (Jumlah TK × Hari Kerja bulan itu). Departemen dicocokkan dari awal nama (HARVEST = HARVEST 1, HARVEST 2, dst.).</p>' + '<div class="table-wrap"><table class="data-table"><thead><tr><th>NO</th><th>DEPARTEMEN</th>' + B.map(b => "<th>" + b + "</th>").join("") + "<th>RATA-RATA</th></tr></thead><tbody>";
    (d.persen || []).forEach((x, i) => {
     const nilai = x.bulan.map(b => b && b.p !== null ? b.p : null), ada = nilai.filter(v => v !== null);
     h += "<tr><td>" + (i + 1) + "</td><td>" + escapeHtml(x.dept) + "</td>" + nilai.map((v, j) => '<td title="TK ' + (x.bulan[j] ? x.bulan[j].tk + ", absensi " + x.bulan[j].abs + " hari" : "-") + '">' + (v === null ? "-" : (v * 100).toFixed(1) + "%") + "</td>").join("") + '<td class="fw-600">' + (ada.length ? (ada.reduce((a, v) => a + v, 0) / ada.length * 100).toFixed(1) + "%" : "-") + "</td></tr>";
    });
    $ah("ahIsi").innerHTML = h + "</tbody></table></div></div>";
   } else {
    let h = '<div class="card-panel"><div class="card-panel-header"><h3>Detail Resign Recruit ' + st.tahun + '</h3><button class="btn-outline-custom" id="ahBtnHitungRR" title="Isi ulang semua bulan dari data Absen Harian (kode OUT & JOIN DATE)"><i class="bi bi-calculator"></i> Hitung Ulang Otomatis</button></div>' + '<p class="text-sm text-secondary">Bulan yang masih kosong terisi otomatis: resign = kode OUT pertama kali di bulan itu, recruit = JOIN DATE di bulan itu. Angka hasil import tidak ditimpa kecuali klik Hitung Ulang Otomatis.</p>' + '<div class="table-wrap"><table class="data-table"><thead><tr><th rowspan="2">NO</th><th rowspan="2">BULAN</th><th colspan="2">RESIGN</th><th colspan="2">PENSIUN</th><th colspan="2">MENINGGAL DUNIA</th><th rowspan="2">TOTAL</th><th colspan="2">RECRUIT</th><th rowspan="2">TOTAL</th></tr>' + "<tr><th>L</th><th>P</th><th>L</th><th>P</th><th>L</th><th>P</th><th>L</th><th>P</th></tr></thead><tbody>";
    const tot = [ 0, 0, 0, 0, 0, 0, 0, 0, 0, 0 ];
    (d.resign || []).forEach((r, i) => {
     const v = [ 0, 1, 2, 3, 4, 5 ].map(j => Number(r[j]) || 0), rec = [ Number(r[7]) || 0, Number(r[8]) || 0 ];
     const tr = v.reduce((a, b) => a + b, 0), tc = rec[0] + rec[1];
     v.concat([ tr ], rec, [ tc ]).forEach((x, j) => tot[j] += x);
     h += "<tr><td>" + (i + 1) + "</td><td>" + BULAN_NAMA_[i].toUpperCase() + "</td>" + v.map(x => "<td>" + (x || "-") + "</td>").join("") + '<td class="fw-600">' + (tr || "-") + "</td><td>" + (rec[0] || "-") + "</td><td>" + (rec[1] || "-") + '</td><td class="fw-600">' + (tc || "-") + "</td></tr>";
    });
    h += '<tr class="fw-600"><td colspan="2">TOTAL</td>' + tot.map(x => "<td>" + x + "</td>").join("") + "</tr>";
    $ah("ahIsi").innerHTML = h + "</tbody></table></div></div>";
    $ah("ahBtnHitungRR").onclick = function() {
     runServer("absenHarianHitungResignRecruit", [ st.tahun ], function(r2) {
      showToast("success", r2.message);
      muatRekap();
     });
    };
   }
  }, {
   silent: true
  });
 }
 muat();
}

function ahBacaFileExcel_(wb, tahunDefault) {
 const hasil = {
  bulan: [],
  dept: null,
  kulir: [],
  ganti: [],
  resign: null
 };
 const tgl = v => {
  if (typeof v === "number" && v > 2e4 && XLSX.SSF) {
   const p = XLSX.SSF.parse_date_code(v);
   return p ? p.y + "-" + ("0" + p.m).slice(-2) + "-" + ("0" + p.d).slice(-2) : "";
  }
  if (v instanceof Date) return v.getFullYear() + "-" + ("0" + (v.getMonth() + 1)).slice(-2) + "-" + ("0" + v.getDate()).slice(-2);
  return v == null ? "" : String(v).trim();
 };
 const teks = v => v == null ? "" : String(v).trim();
 wb.SheetNames.forEach(function(nama) {
  const aoa = XLSX.utils.sheet_to_json(wb.Sheets[nama], {
   header: 1,
   raw: true,
   defval: ""
  });
  const n = nama.trim();
  if (/^\d{1,2}$/.test(n)) {
   let hdr = -1;
   for (let i = 0; i < Math.min(aoa.length, 20); i++) {
    if (teks(aoa[i][1]).toUpperCase() === "NO" && teks(aoa[i][3]).toUpperCase() === "NAMA") {
     hdr = i;
     break;
    }
   }
   if (hdr < 0) return;
   const bulan = Number((aoa[2] || [])[3]) || Number(n), tahun = Number((aoa[3] || [])[3]) || tahunDefault;
   const baris = [];
   for (let i = hdr + 1; i < aoa.length; i++) {
    const r = aoa[i], reg = teks(r[2]);
    if (!reg || /^REG\.?$/i.test(reg) || /^Column\d+/.test(reg) || !teks(r[3])) continue;
    const o = {};
    AH_IDENT_KEY_.forEach((k, j) => {
     if (k === "usia" || k === "masaKerja") return;
     o[k] = k === "join" || k === "tglLahir" ? tgl(r[2 + j]) : teks(r[2 + j]);
    });
    o.kode = [];
    for (let t = 0; t < 31; t++) o.kode.push(teks(r[27 + t]).toUpperCase());
    o.alamat = teks(r[74]);
    baris.push(o);
   }
   if (baris.length && bulan >= 1 && bulan <= 12) hasil.bulan.push({
    bulan: bulan,
    tahun: tahun,
    hariKerja: Number((aoa[1] || [])[3]) || 0,
    baris: baris
   });
  } else if (/%/.test(n) && /absensi/i.test(n)) {
   const dept = [];
   for (let i = 3; i < aoa.length; i++) {
    const b = teks(aoa[i][1]);
    if (/^JUMLAH HARI DINAS$/i.test(b)) break;
    if (b) dept.push(b);
   }
   aoa.forEach(r => {
    const b = teks(r[1]).toUpperCase();
    if (b === "JUMLAH KULIR") hasil.kulir = r.slice(2, 14).map(x => Number(x) || "");
    if (b === "JUMLAH GANTI HARI") hasil.ganti = r.slice(2, 14).map(x => Number(x) || "");
   });
   if (dept.length) hasil.dept = dept;
  } else if (/resign/i.test(n)) {
   const BL = [ "JANUARI", "FEBRUARI", "MARET", "APRIL", "MEI", "JUNI", "JULI", "AGUSTUS", "SEPTEMBER", "OKTOBER", "NOVEMBER", "DESEMBER" ];
   const res = BL.map(() => [ "", "", "", "", "", "", "", "", "" ]);
   aoa.forEach(r => {
    const i = BL.indexOf(teks(r[1]).toUpperCase());
    if (i > -1) res[i] = r.slice(2, 11).map(x => x === "" ? "" : Number(x) || 0);
   });
   hasil.resign = res;
  }
 });
 hasil.bulan.sort((a, b) => a.bulan - b.bulan);
 return hasil;
}

function ahKonfirmasiImpor_(h, namaFile, onSelesai) {
 if (!h.bulan.length) {
  showToast("error", "Tidak ada sheet bulan (1–12) berformat Absensi Harian di file ini.");
  return;
 }
 openModal("Import Absen Harian", '<p class="text-sm text-secondary">File: <b>' + escapeHtml(namaFile) + "</b></p>" + '<div class="table-wrap"><table class="data-table"><thead><tr><th>Bulan</th><th>Tahun</th><th>Karyawan</th><th>Hari Kerja</th></tr></thead><tbody>' + h.bulan.map(b => "<tr><td>" + BULAN_NAMA_[b.bulan - 1] + "</td><td>" + b.tahun + "</td><td>" + b.baris.length + "</td><td>" + (b.hariKerja || "-") + "</td></tr>").join("") + "</tbody></table></div>" + (h.dept ? '<p class="text-sm" style="margin-top:8px;">Sheet <b>% Absensi</b>: ' + h.dept.length + " departemen.</p>" : "") + (h.resign ? '<p class="text-sm">Sheet <b>Resign Recruit</b> ikut diimpor.</p>' : "") + '<div class="text-sm" style="margin-top:10px;padding:10px 12px;border-radius:8px;background:var(--info-bg);color:var(--info-text);"><i class="bi bi-arrow-repeat"></i> Data bulan di atas pada Absen Harian akan <b>diganti</b> dengan isi file, lalu Rekap Absensi, SP otomatis & data resign ikut diperbarui.</div>' + '<div class="text-sm fw-600" id="ahProgres" style="margin-top:10px;"></div>', '<button class="btn-outline-custom" onclick="closeModal()">Batal</button><button class="btn-primary-custom" id="ahBtnMulaiImpor">Import ' + h.bulan.length + " Bulan</button>");
 document.getElementById("ahBtnMulaiImpor").onclick = function() {
  const btn = this;
  btn.disabled = true;
  let i = 0;
  const gagal = [];
  const lanjut = function() {
   if (i >= h.bulan.length) {
    const akhir = function() {
     closeModal();
     showToast(gagal.length ? "warning" : "success", h.bulan.length - gagal.length + " bulan diimpor" + (gagal.length ? ", gagal: " + gagal.join("; ") : "."));
     if (onSelesai) onSelesai();
    };
    if (h.dept || h.resign) runServer("absenHarianImporRekapTahun", [ h.bulan[0].tahun, {
     dept: h.dept,
     kulir: h.kulir,
     ganti: h.ganti,
     resign: h.resign
    } ], akhir, {
     silent: true,
     onError: akhir
    }); else akhir();
    return;
   }
   const b = h.bulan[i];
   document.getElementById("ahProgres").textContent = "Mengimpor " + BULAN_NAMA_[b.bulan - 1] + " (" + (i + 1) + "/" + h.bulan.length + ")...";
   runServer("absenHarianImporBulan", [ b ], function() {
    i++;
    lanjut();
   }, {
    silent: true,
    onError: function(e) {
     gagal.push(BULAN_NAMA_[b.bulan - 1] + ": " + (e && e.message || "gagal"));
     i++;
     lanjut();
    }
   });
  };
  lanjut();
 };
}

function renderAbsensiSelfie(container) {
 const bisaKelola = getModuleAccessLevel_("absensi") === "kelola";
 container.innerHTML = '<div class="grid-2" style="align-items:start;">' + '<div class="card-panel">' + '<div class="card-panel-header"><h3>Absen Sekarang</h3></div>' + '<div class="dropzone" id="dropzoneSelfieAbsensi" style="margin-bottom:14px; cursor:pointer;">' + '<i class="bi bi-camera" style="font-size:22px;"></i>' + "<div>Ketuk untuk ambil foto selfie</div>" + "</div>" + '<input type="file" id="inputSelfieAbsensi" accept="image/*" capture="user" class="d-none">' + '<div class="field-group" style="margin-bottom:10px;">' + '<label class="field-label">Status Lokasi</label>' + '<div id="gpsStatusAbsensi" class="text-sm text-secondary"><i class="bi bi-geo-alt"></i> Mendeteksi lokasi...</div>' + '<div id="jarakKantorBadgeAbsensi" style="margin-top:6px; display:none;"></div>' + '<button type="button" class="btn-outline-custom" id="btnInputLokasiManual" style="margin-top:8px;height:32px;padding:0 12px;font-size:12px;">Input Manual</button>' + '<div id="inputLokasiManualWrapAbsensi" style="display:none; margin-top:10px;" class="field-grid-2">' + '<div class="field-group"><label class="field-label">Latitude</label><input class="field-input" id="manualLatAbsensi" type="text" placeholder="-6.200000"></div>' + '<div class="field-group"><label class="field-label">Longitude</label><input class="field-input" id="manualLngAbsensi" type="text" placeholder="106.816666"></div>' + '<button type="button" class="btn-primary-custom" id="btnPakaiLokasiManual" style="grid-column:1 / -1;">Pakai Koordinat Ini</button>' + "</div>" + '<div id="absensiMapWrap" style="margin-top:10px;"><iframe id="absensiMapFrame" style="width:100%;height:160px;border:0;border-radius:8px;" src=""></iframe></div>' + "</div>" + selectField("Jenis Absen", "jenisAbsenSelfie", [ "Masuk", "Pulang", "Lembur Masuk (wajib Absen Pulang dulu)", "Lembur Pulang" ], "Masuk") + '<button type="button" class="btn-primary-custom" id="btnSubmitAbsenSelfie" style="width:100%;margin-top:6px;"><i class="bi bi-cloud-arrow-up"></i> Kirim Absen Sekarang</button>' + "</div>" + '<div class="card-panel">' + '<div class="card-panel-header"><h3>Riwayat Absensi Selfie</h3><div class="page-header-actions">' + (bisaKelola ? '<button class="btn-outline-custom" id="btnAturLokasiKantorAbsensi" style="height:32px;padding:0 12px;font-size:12px;"><i class="bi bi-geo"></i> Atur Lokasi Kantor</button>' : "") + "</div></div>" + '<div class="toolbar"><select class="field-select" id="filterAreaRiwayatAbsensi" style="max-width:220px;"><option value="">Semua Area</option></select></div>' + '<div id="riwayatAbsensiSelfieTable"></div>' + "</div>" + "</div>";
 let karyawanMapSelfie_ = {};
 let riwayatAbsensiSelfieTable_ = null;
 runServer("getKaryawanIdNameMap", [], function(res) {
  (res.data || []).forEach(k => {
   karyawanMapSelfie_[k.EmployeeID] = k.NamaLengkap;
  });
  riwayatAbsensiSelfieTable_ = mountPagedTable({
   containerEl: document.getElementById("riwayatAbsensiSelfieTable"),
   sheetName: SHEET_NAMES.ABSENSI,
   reverse: true,
   loadingMessage: "Memuat riwayat absensi...",
   emptyMessage: "Belum ada riwayat absensi selfie",
   extraFilters: function() {
    const v = val("filterAreaRiwayatAbsensi");
    return v ? [ {
     key: "Area",
     value: v
    } ] : [];
   },
   columns: [ {
    label: "Nama",
    key: "EmployeeID",
    render: r => escapeHtml(karyawanMapSelfie_[r.EmployeeID] || r.EmployeeID)
   }, {
    label: "Tanggal",
    key: "Tanggal",
    render: r => fmtDate(r.Tanggal)
   }, {
    label: "Jenis",
    key: "JenisAbsen"
   }, {
    label: "Jam",
    key: "Jam"
   }, {
    label: "Area",
    key: "Area",
    render: r => r.Area ? escapeHtml(r.Area) + (r.JarakMeter !== "" && r.JarakMeter != null ? " (" + r.JarakMeter + "m)" : "") : "-"
   }, {
    label: "Lembur",
    key: "TotalLemburJam",
    render: r => Number(r.TotalLemburJam) > 0 ? Number(r.TotalLemburJam).toFixed(1) + " jam" : "-"
   }, {
    label: "Status",
    key: "Status",
    render: r => badgeAbsensiStatus_(r.Status)
   } ]
  });
 }, {
  silent: true,
  onError: function() {}
 });
 runServer("getAreaKerjaList", [], function(res) {
  const sel = document.getElementById("filterAreaRiwayatAbsensi");
  (res.data || []).forEach(a => {
   sel.innerHTML += '<option value="' + escapeHtml(a["Nama Area"]) + '">' + escapeHtml(a["Nama Area"]) + "</option>";
  });
 }, {
  silent: true,
  onError: function() {}
 });
 document.getElementById("filterAreaRiwayatAbsensi").addEventListener("change", function() {
  if (riwayatAbsensiSelfieTable_) riwayatAbsensiSelfieTable_.reload();
 });
 function terapkanLokasiAbsensi_(lat, long, sumberTeks) {
  absensiSelfieGPS_ = {
   lat: lat,
   long: long,
   akurasi: sumberTeks
  };
  document.getElementById("gpsStatusAbsensi").innerHTML = '<i class="bi bi-geo-alt-fill"></i> Lokasi ' + escapeHtml(sumberTeks);
  document.getElementById("absensiMapFrame").src = googleMapsEmbedUrlAbsensi_(lat, long);
  renderBadgeLokasiArea_(document.getElementById("jarakKantorBadgeAbsensi"), STATE.user.employeeId, lat, long);
 }
 function deteksiGPSAbsensi_() {
  const status = document.getElementById("gpsStatusAbsensi");
  if (!navigator.geolocation) {
   status.innerHTML = '<i class="bi bi-exclamation-triangle"></i> GPS tidak didukung browser ini.';
   return;
  }
  if (!window.isSecureContext) {
   status.innerHTML = '<i class="bi bi-exclamation-triangle"></i> Akses lokasi butuh koneksi HTTPS.';
   return;
  }
  status.innerHTML = '<i class="bi bi-geo-alt"></i> Mendeteksi lokasi...';
  navigator.geolocation.getCurrentPosition(function(pos) {
   terapkanLokasiAbsensi_(pos.coords.latitude, pos.coords.longitude, "valid (akurasi ±" + pos.coords.accuracy.toFixed(1) + "m)");
  }, function(err) {
   let pesan = "Gagal mendapatkan lokasi.";
   if (err.code === 1) pesan = "Akses lokasi otomatis diblokir. Silakan pakai <b>Input Manual</b> di bawah."; else if (err.code === 2) pesan = "Lokasi GPS tidak dapat dideteksi. Pastikan GPS aktif, atau pakai Input Manual."; else if (err.code === 3) pesan = "Waktu deteksi lokasi habis. Coba lagi atau pakai Input Manual.";
   status.innerHTML = '<i class="bi bi-exclamation-triangle"></i> ' + pesan + ' <button class="btn-outline-custom" id="btnCobaLagiGPS" style="padding:3px 10px;font-size:11px;margin-left:6px;height:auto;"><i class="bi bi-arrow-clockwise"></i> Coba Lagi</button>';
   const btn = document.getElementById("btnCobaLagiGPS");
   if (btn) btn.onclick = deteksiGPSAbsensi_;
  }, {
   enableHighAccuracy: true,
   timeout: 15e3,
   maximumAge: 0
  });
 }
 deteksiGPSAbsensi_();
 document.getElementById("btnInputLokasiManual").onclick = function() {
  const wrap = document.getElementById("inputLokasiManualWrapAbsensi");
  wrap.style.display = wrap.style.display === "none" ? "block" : "none";
 };
 document.getElementById("btnPakaiLokasiManual").onclick = function() {
  const lat = parseFloat(val("manualLatAbsensi"));
  const lng = parseFloat(val("manualLngAbsensi"));
  if (isNaN(lat) || isNaN(lng)) {
   showToast("error", "Masukkan angka Latitude & Longitude yang benar (contoh: -6.200000).");
   return;
  }
  terapkanLokasiAbsensi_(lat, lng, "(input manual)");
  document.getElementById("inputLokasiManualWrapAbsensi").style.display = "none";
  showToast("success", "Koordinat manual berhasil dipakai untuk absensi ini.");
 };
 document.getElementById("dropzoneSelfieAbsensi").onclick = function() {
  document.getElementById("inputSelfieAbsensi").click();
 };
 document.getElementById("inputSelfieAbsensi").onchange = function(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader;
  reader.onload = function(ev) {
   absensiSelfieFotoBase64_ = ev.target.result.split(",")[1];
   absensiSelfieFotoMime_ = file.type || "image/jpeg";
   document.getElementById("dropzoneSelfieAbsensi").innerHTML = '<img src="' + ev.target.result + '" style="max-height:160px;border-radius:8px;">';
  };
  reader.readAsDataURL(file);
 };
 document.getElementById("btnSubmitAbsenSelfie").onclick = function() {
  if (!absensiSelfieFotoBase64_) {
   showToast("error", "Silakan ambil foto selfie terlebih dahulu.");
   return;
  }
  if (!absensiSelfieGPS_) {
   showToast("error", "Menunggu deteksi lokasi, coba lagi sesaat atau pakai Input Manual.");
   return;
  }
  const jenisRaw = val("jenisAbsenSelfie");
  const jenisAbsen = jenisRaw.indexOf("Lembur Masuk") === 0 ? "Lembur Masuk" : jenisRaw;
  const btn = this;
  const originalHtml = btn.innerHTML;
  btn.innerHTML = '<span class="spinner-border spinner-border-sm"></span> Mengirim...';
  btn.disabled = true;
  runServer("submitAbsensiSelfie", [ {
   employeeId: STATE.user.employeeId,
   jenisAbsen: jenisAbsen,
   fotoBase64: absensiSelfieFotoBase64_,
   fotoMime: absensiSelfieFotoMime_,
   lat: absensiSelfieGPS_.lat,
   long: absensiSelfieGPS_.long,
   akurasi: absensiSelfieGPS_.akurasi
  } ], function(res) {
   btn.innerHTML = originalHtml;
   btn.disabled = false;
   showToast("success", res.message || "Absensi berhasil dicatat.");
   absensiSelfieFotoBase64_ = null;
   document.getElementById("dropzoneSelfieAbsensi").innerHTML = '<i class="bi bi-camera" style="font-size:22px;"></i><div>Ketuk untuk ambil foto selfie</div>';
   const tbl = document.getElementById("riwayatAbsensiSelfieTable");
   if (tbl) renderAbsensiSelfie(document.getElementById("tabSelfie"));
  }, {
   onError: function() {
    btn.innerHTML = originalHtml;
    btn.disabled = false;
   }
  });
 };
 if (bisaKelola) {
  document.getElementById("btnAturLokasiKantorAbsensi").onclick = function() {
   runServer("getLokasiKantorAbsensi", [], function(res) {
    const lokasi = res.data || {};
    const modeLok = lokasi.mode || "KANTOR";
    const areasLok = lokasi.areas || [];
    const opsiLok = '<option value="KANTOR"' + (modeLok === "KANTOR" ? " selected" : "") + ">Lokasi Kantor (titik koordinat di bawah)</option>" + '<option value="SEMUA_AREA"' + (modeLok === "SEMUA_AREA" ? " selected" : "") + ">Semua Area — otomatis area terdekat (" + areasLok.length + " area aktif)</option>" + areasLok.map(a => '<option value="AREA:' + escapeHtml(a.id) + '"' + (modeLok === "AREA:" + a.id ? " selected" : "") + ">Area: " + escapeHtml(a.nama) + " (radius " + a.radius + " m)</option>").join("");
    openModal("Atur Lokasi Kantor (Geofencing Absensi Selfie)", '<div class="field-group"><label class="field-label">Pilihan Lokasi</label><select class="field-select" id="f_lokModeAbsensi">' + opsiLok + "</select>" + '<div class="text-sm text-secondary" id="f_lokModeInfo" style="margin-top:4px;"></div></div>' + '<div id="f_lokKantorBlok">' + '<div class="field-grid-2">' + field("Latitude", "f_lokKantorLat", lokasi.lat || "") + field("Longitude", "f_lokKantorLng", lokasi.lng || "") + "</div>" + field("Radius Toleransi (meter)", "f_lokKantorRadius", lokasi.radius || 100, false, "number") + '<button type="button" class="btn-outline-custom" id="btnPakaiLokasiSayaSekarang" style="margin-bottom:10px;"><i class="bi bi-crosshair"></i> Pakai Lokasi Saya Sekarang</button>' + '<iframe id="lokasiKantorMapFrame" style="width:100%;height:200px;border:0;border-radius:8px;" src="' + (lokasi.lat ? googleMapsEmbedUrlAbsensi_(lokasi.lat, lokasi.lng) : "") + '"></iframe>' + "</div>", '<button class="btn-outline-custom" onclick="closeModal()">Batal</button><button class="btn-primary-custom" id="btnSimpanLokasiKantor">Simpan</button>');
    function updateLokasiKantorMap_() {
     const lat = val("f_lokKantorLat"), lng = val("f_lokKantorLng");
     if (lat && lng) document.getElementById("lokasiKantorMapFrame").src = googleMapsEmbedUrlAbsensi_(lat, lng);
    }
    function updateModeLok_() {
     const m = val("f_lokModeAbsensi");
     document.getElementById("f_lokKantorBlok").style.display = m === "KANTOR" ? "" : "none";
     document.getElementById("f_lokModeInfo").textContent = m === "SEMUA_AREA" ? "Absen selfie otomatis dicatat ke Titik Area Kerja TERDEKAT dari posisi karyawan; koordinat asli dan jarak ke titik area itu tetap tersimpan." : m === "KANTOR" ? "Jarak absen dihitung ke titik kantor di bawah." : "Jarak absen dihitung ke area yang dipilih.";
    }
    document.getElementById("f_lokModeAbsensi").onchange = updateModeLok_;
    updateModeLok_();
    document.getElementById("f_lokKantorLat").oninput = updateLokasiKantorMap_;
    document.getElementById("f_lokKantorLng").oninput = updateLokasiKantorMap_;
    document.getElementById("btnPakaiLokasiSayaSekarang").onclick = function() {
     if (!navigator.geolocation) {
      showToast("error", "Browser ini tidak mendukung GPS.");
      return;
     }
     navigator.geolocation.getCurrentPosition(function(pos) {
      document.getElementById("f_lokKantorLat").value = pos.coords.latitude.toFixed(6);
      document.getElementById("f_lokKantorLng").value = pos.coords.longitude.toFixed(6);
      updateLokasiKantorMap_();
      showToast("success", "Koordinat lokasi Anda saat ini sudah diisi.");
     }, function() {
      showToast("error", "Tidak bisa mendapatkan lokasi. Izinkan akses GPS.");
     });
    };
    document.getElementById("btnSimpanLokasiKantor").onclick = function() {
     runServer("setLokasiKantorAbsensi", [ val("f_lokKantorLat"), val("f_lokKantorLng"), val("f_lokKantorRadius"), val("f_lokModeAbsensi") ], function(res2) {
      showToast("success", res2.message || "Lokasi kantor disimpan.");
      closeModal();
      deteksiGPSAbsensi_();
     });
    };
   }, {
    silent: true,
    onError: function() {}
   });
  };
 }
}

let titikAreaLeafletMap_ = null;

let titikAreaLeafletMarker_ = null;

let titikAreaLeafletCircle_ = null;

function renderTitikAreaKerja(container) {
 const bisaKelola = getModuleAccessLevel_("titikarea") === "kelola";
 container.innerHTML = '<div class="page-header"><h2>Titik Area Kerja</h2><div class="page-header-actions">' + openSheetButtonHtml("btnBukaSheetTitikArea") + syncButtonHtml("btnSyncTitikArea") + (bisaKelola ? '<button class="btn-primary-custom" id="btnTambahAreaKerja"><i class="bi bi-plus-lg"></i> Tambah Area</button>' : "") + "</div></div>" + '<p class="text-sm text-secondary" style="margin-top:-8px;margin-bottom:14px;">Setiap area kerja (kantor maupun sub area/blok kebun) punya satu titik pusat + radius sendiri. Karyawan divalidasi terhadap area yang terhubung dengannya sendiri lewat form Data Karyawan — lihat menu <b>Data Karyawan</b>.</p>' + '<div class="card-panel"><div id="areaKerjaTable"></div></div>';
 wireOpenSheetButton("btnBukaSheetTitikArea", SHEET_NAMES.AREA_KERJA);
 runServer("getAreaKerjaList", [], function() {
  let areaTable;
  areaTable = mountPagedTable({
   containerEl: document.getElementById("areaKerjaTable"),
   sheetName: SHEET_NAMES.AREA_KERJA,
   pageSize: 20,
   loadingMessage: "Memuat daftar area kerja...",
   emptyMessage: 'Belum ada area kerja — klik "Tambah Area" untuk menandai titik pertama.',
   columns: [ {
    label: "Nama Area",
    key: "Nama Area"
   }, {
    label: "Jenis",
    key: "Jenis",
    render: r => '<span class="badge-pill badge-outline">' + escapeHtml(r.Jenis || "-") + "</span>"
   }, {
    label: "Koordinat",
    key: "Latitude",
    render: r => r.Latitude && r.Longitude ? Number(r.Latitude).toFixed(6) + ", " + Number(r.Longitude).toFixed(6) : "-"
   }, {
    label: "Radius",
    key: "Radius (m)",
    render: r => (Number(r["Radius (m)"]) || 100) + " m"
   }, {
    label: "Status",
    key: "Status Aktif",
    render: r => '<span class="badge-pill ' + (r["Status Aktif"] === "Aktif" ? "badge-solid" : "badge-slate") + '">' + escapeHtml(r["Status Aktif"] || "-") + "</span>"
   }, {
    label: "Aksi",
    key: "ID",
    render: r => bisaKelola ? '<button class="btn-outline-custom" data-ubah-area="' + r.ID + '" style="height:32px;padding:0 12px;margin-right:6px;">Ubah</button>' + '<button class="btn-outline-custom" data-toggle-area="' + r.ID + '" style="height:32px;padding:0 12px;">' + (r["Status Aktif"] === "Aktif" ? "Nonaktifkan" : "Aktifkan") + "</button>" : "-"
   } ],
   afterRender: function(rows) {
    if (!bisaKelola) return;
    document.getElementById("areaKerjaTable").querySelectorAll("[data-ubah-area]").forEach(btn => btn.onclick = function() {
     const rec = rows.find(r => r.ID === this.dataset.ubahArea);
     if (rec) openAreaKerjaForm(rec, function() {
      areaTable.reload();
     });
    });
    document.getElementById("areaKerjaTable").querySelectorAll("[data-toggle-area]").forEach(btn => btn.onclick = function() {
     const rec = rows.find(r => r.ID === this.dataset.toggleArea);
     if (!rec) return;
     const statusBaru = rec["Status Aktif"] === "Aktif" ? "Nonaktif" : "Aktif";
     runServer("updateRecord", [ SHEET_NAMES.AREA_KERJA, Object.assign({}, rec, {
      "Status Aktif": statusBaru
     }) ], function() {
      showToast("success", 'Status area "' + rec["Nama Area"] + '" diubah jadi ' + statusBaru + ".");
      areaTable.reload();
     });
    });
   }
  });
  wireSyncButton("btnSyncTitikArea", SHEET_NAMES.AREA_KERJA, function() {
   areaTable.reload();
  });
  if (bisaKelola) {
   document.getElementById("btnTambahAreaKerja").onclick = function() {
    openAreaKerjaForm(null, function() {
     areaTable.reload();
    });
   };
  }
 }, {
  silent: true,
  onError: function() {
   document.getElementById("areaKerjaTable").innerHTML = '<div class="table-empty">Gagal memuat daftar area kerja.</div>';
  }
 });
}

function openAreaKerjaForm(rec, onDone) {
 const isEdit = !!rec;
 rec = rec || {};
 const body = field("Nama Area", "f_areaNama", rec["Nama Area"] || "", true) + selectField("Jenis", "f_areaJenis", [ "Kantor", "Sub Area" ], rec.Jenis || "Sub Area") + field("Radius Toleransi (meter)", "f_areaRadius", rec["Radius (m)"] || 100, true, "number") + '<div class="field-grid-2">' + field("Latitude", "f_areaLat", rec.Latitude || "", true) + field("Longitude", "f_areaLng", rec.Longitude || "", true) + "</div>" + '<button type="button" class="btn-outline-custom" id="btnAreaAmbilLokasiSaya" style="margin-bottom:10px;"><i class="bi bi-crosshair"></i> Ambil Lokasi Saya</button>' + '<p class="text-sm text-tertiary" style="margin:-4px 0 8px;">Klik/geser marker pada peta untuk menandai titik pusat area, atau pakai tombol di atas kalau Anda sedang berdiri di lokasinya.</p>' + '<div id="areaKerjaMapContainer" style="width:100%;height:260px;border-radius:8px;overflow:hidden;"></div>' + textareaField("Keterangan", "f_areaKeterangan", rec.Keterangan || "");
 openSlideover(isEdit ? "Ubah Area Kerja" : "Tambah Area Kerja", body, '<button class="btn-outline-custom" onclick="closeSlideover()">Batal</button>' + '<button class="btn-primary-custom" id="btnSimpanAreaKerja">Simpan</button>');
 const latAwal = Number(rec.Latitude) || -2.5;
 const lngAwal = Number(rec.Longitude) || 118;
 const zoomAwal = rec.Latitude && rec.Longitude ? 16 : 5;
 setTimeout(function() {
  initAreaKerjaLeafletMap_(latAwal, lngAwal, zoomAwal, Number(rec["Radius (m)"]) || 100);
 }, 50);
 document.getElementById("f_areaRadius").addEventListener("input", function() {
  const r = Number(val("f_areaRadius")) || 0;
  if (titikAreaLeafletCircle_) titikAreaLeafletCircle_.setRadius(r);
 });
 document.getElementById("btnAreaAmbilLokasiSaya").onclick = function() {
  if (!navigator.geolocation) {
   showToast("error", "Browser ini tidak mendukung GPS.");
   return;
  }
  navigator.geolocation.getCurrentPosition(function(pos) {
   setAreaKerjaTitik_(pos.coords.latitude, pos.coords.longitude);
   showToast("success", "Koordinat lokasi Anda saat ini sudah dipakai.");
  }, function() {
   showToast("error", "Tidak bisa mendapatkan lokasi. Izinkan akses GPS.");
  });
 };
 document.getElementById("btnSimpanAreaKerja").onclick = function() {
  const lat = parseFloat(val("f_areaLat")), lng = parseFloat(val("f_areaLng"));
  const nama = val("f_areaNama").trim();
  if (!nama) {
   showToast("error", "Nama Area wajib diisi.");
   return;
  }
  if (isNaN(lat) || isNaN(lng)) {
   showToast("error", "Titik area wajib ditandai lewat peta atau tombol Ambil Lokasi Saya.");
   return;
  }
  const payload = {
   ID: rec.ID,
   "Nama Area": nama,
   Jenis: val("f_areaJenis"),
   Latitude: lat,
   Longitude: lng,
   "Radius (m)": Number(val("f_areaRadius")) || 100,
   "Status Aktif": rec["Status Aktif"] || "Aktif",
   Keterangan: val("f_areaKeterangan")
  };
  const btn = this;
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner-border spinner-border-sm"></span> Menyimpan...';
  runServer(isEdit ? "updateRecord" : "addRecord", [ SHEET_NAMES.AREA_KERJA, payload ], function() {
   showToast("success", 'Area kerja "' + nama + '" berhasil disimpan.');
   closeSlideover();
   if (onDone) onDone();
  }, {
   onError: function() {
    btn.disabled = false;
    btn.innerHTML = "Simpan";
   }
  });
 };
}

function setAreaKerjaTitik_(lat, lng) {
 document.getElementById("f_areaLat").value = lat.toFixed(6);
 document.getElementById("f_areaLng").value = lng.toFixed(6);
 if (titikAreaLeafletMap_ && titikAreaLeafletMarker_ && titikAreaLeafletCircle_) {
  const latlng = [ lat, lng ];
  titikAreaLeafletMarker_.setLatLng(latlng);
  titikAreaLeafletCircle_.setLatLng(latlng);
  titikAreaLeafletMap_.setView(latlng, Math.max(titikAreaLeafletMap_.getZoom(), 15));
 }
}

function initAreaKerjaLeafletMap_(lat, lng, zoom, radius) {
 const mapEl = document.getElementById("areaKerjaMapContainer");
 if (!mapEl || typeof L === "undefined") return;
 if (titikAreaLeafletMap_) {
  titikAreaLeafletMap_.remove();
  titikAreaLeafletMap_ = null;
 }
 titikAreaLeafletMap_ = L.map(mapEl).setView([ lat, lng ], zoom);
 L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  attribution: "&copy; OpenStreetMap contributors",
  maxZoom: 19
 }).addTo(titikAreaLeafletMap_);
 titikAreaLeafletMarker_ = L.marker([ lat, lng ], {
  draggable: true
 }).addTo(titikAreaLeafletMap_);
 titikAreaLeafletCircle_ = L.circle([ lat, lng ], {
  radius: radius || 100,
  color: "#2563EB",
  fillOpacity: .12
 }).addTo(titikAreaLeafletMap_);
 titikAreaLeafletMarker_.on("dragend", function(e) {
  const p = e.target.getLatLng();
  setAreaKerjaTitik_(p.lat, p.lng);
 });
 titikAreaLeafletMap_.on("click", function(e) {
  setAreaKerjaTitik_(e.latlng.lat, e.latlng.lng);
 });
 if (!val("f_areaLat") && !val("f_areaLng")) {}
 setTimeout(function() {
  if (titikAreaLeafletMap_) titikAreaLeafletMap_.invalidateSize();
 }, 100);
}

const BULAN_NAMA_ = [ "Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember" ];

const HARI_NAMA_PENDEK_ = [ "Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab" ];

let ABSENSI_LEGEND_CACHE_ = null;

function loadAbsensiLegend_(cb) {
 if (ABSENSI_LEGEND_CACHE_) {
  cb(ABSENSI_LEGEND_CACHE_);
  return;
 }
 runServer("getAbsensiKodeLegend", [], function(res) {
  ABSENSI_LEGEND_CACHE_ = res.data || [];
  cb(ABSENSI_LEGEND_CACHE_);
 }, {
  silent: true,
  onError: function() {
   ABSENSI_LEGEND_CACHE_ = [];
   cb([]);
  }
 });
}

function absensiKodeBadgeClass_(kelompok) {
 return {
  kerja: "badge-solid",
  libur: "badge-slate",
  dibayar: "badge-outline",
  alpa: "badge-error",
  nonaktif: "badge-slate"
 }[kelompok] || "badge-outline";
}

let ABSENSI_PENGATURAN_ = {
 ambang: 8,
 kode: [ "M" ]
};

function loadAbsensiPengaturan_(cb) {
 runServer("getAbsensiPengaturan", [], function(res) {
  if (res && res.data) ABSENSI_PENGATURAN_ = res.data;
  if (cb) cb(ABSENSI_PENGATURAN_);
 }, {
  silent: true,
  onError: function() {
   if (cb) cb(ABSENSI_PENGATURAN_);
  }
 });
}

function absensiLabelKodePeringatan_() {
 return (ABSENSI_PENGATURAN_.kode || [ "M" ]).join("+");
}

function absensiJumlahKodePeringatan_(obj) {
 return (ABSENSI_PENGATURAN_.kode || [ "M" ]).reduce(function(a, k) {
  return a + (Number(obj[k]) || 0);
 }, 0);
}

function absensiRekomendasiTindakan_(persenAbsensi) {
 const p = (Number(persenAbsensi) || 0) * 100;
 if (p <= (Number(ABSENSI_PENGATURAN_.ambang) || 8)) return null;
 if (p <= 10) return {
  label: "Teguran Lisan",
  cls: "badge-outline"
 };
 if (p <= 15) return {
  label: "Rekomendasi SP1",
  cls: "badge-error"
 };
 return {
  label: "Rekomendasi SP2",
  cls: "badge-error"
 };
}

function absensiJumlahHariBulan_(bulan, tahun) {
 return new Date(Number(tahun), Number(bulan), 0).getDate();
}

function absensiHariKerjaDefault_(bulan, tahun) {
 const jml = absensiJumlahHariBulan_(bulan, tahun);
 let hk = 0;
 for (let t = 1; t <= jml; t++) {
  if (new Date(Number(tahun), Number(bulan) - 1, t).getDay() !== 0) hk++;
 }
 return hk;
}

function computeRekapAbsensiLive_(kodeHarian, hariKerjaSebulan) {
 const kosong = {};
 (ABSENSI_LEGEND_CACHE_ || []).forEach(function(l) {
  kosong[l.kode] = 0;
 });
 Object.keys(kodeHarian || {}).forEach(function(t) {
  const k = String(kodeHarian[t] || "").trim().toUpperCase();
  if (k && kosong[k] !== undefined) kosong[k]++;
 });
 const totalKerja = (kosong.K || 0) + (kosong.KL || 0);
 const jmlHkDibayar = totalKerja + (kosong.H1 || 0) + (kosong.H2 || 0) + (kosong.S1 || 0) + (kosong.P3 || 0) + (kosong.P4 || 0) + (kosong.C || 0) + (kosong.HB || 0);
 const jml = jmlHkDibayar + (kosong.P1 || 0) + (kosong.M || 0) + (kosong.MG || 0);
 const hk = Number(hariKerjaSebulan) || 0;
 const persen = hk > 0 ? absensiJumlahKodePeringatan_(kosong) / hk : 0;
 return {
  totalKerja: totalKerja,
  jmlHkDibayar: jmlHkDibayar,
  jml: jml,
  persen: persen,
  hitung: kosong
 };
}

function renderKalenderAbsensi(container) {
 const now = new Date;
 let rekapTable;
 container.innerHTML = '<div class="card-panel" style="margin-bottom:14px;">' + '<div class="page-header-actions" style="flex-wrap:wrap;">' + '<button class="btn-outline-custom" id="btnLegendaAbsensi"><i class="bi bi-info-circle"></i> Keterangan Kode</button>' + '<button class="btn-outline-custom" id="btnPengaturanPeringatanAbsensi" title="Atur ambang % Absensi & kode yang dihitung untuk rekomendasi peringatan"><i class="bi bi-sliders"></i> Pengaturan Peringatan</button>' + '<button class="btn-outline-custom" id="btnTemplateAbsensi" title="Unduh template Excel rekap absensi bulanan untuk diisi lalu diimpor kembali"><i class="bi bi-file-earmark-plus"></i> Unduh Template</button>' + '<button class="btn-outline-custom" id="btnImportAbsensi"><i class="bi bi-upload"></i> Import</button>' + '<input type="file" id="fileImportAbsensi" accept=".csv,.xlsx,.xls" style="display:none;">' + '<button class="btn-outline-custom" id="btnExportAbsensi"><i class="bi bi-download"></i> Export</button>' + '<button class="btn-primary-custom" id="btnTambahRekapAbsensi"><i class="bi bi-plus-lg"></i> Tambah Rekap Karyawan</button>' + "</div>" + '<div class="toolbar" id="toolbarFilterAbsensi" style="margin-top:10px;flex-wrap:wrap;align-items:flex-end;">' + '<div class="field-group" style="min-width:150px;"><label class="field-label">Bulan</label><select class="field-select" id="filterBulanAbsensi">' + BULAN_NAMA_.map(function(n, i) {
  return '<option value="' + (i + 1) + '"' + (i + 1 === now.getMonth() + 1 ? " selected" : "") + ">" + n + "</option>";
 }).join("") + "</select></div>" + '<div class="field-group" style="min-width:100px;"><label class="field-label">Tahun</label><input class="field-input" id="filterTahunAbsensi" type="number" value="' + now.getFullYear() + '"></div>' + '<div class="field-group" style="flex:1;min-width:180px;"><label class="field-label">Cari</label><input class="field-input" id="searchRekapAbsensi" placeholder="Cari nama karyawan..."></div>' + '<div style="display:flex;align-items:flex-end;gap:10px;flex-wrap:wrap;border-left:1px solid var(--border-default);padding-left:12px;">' + '<label class="text-sm" style="display:flex;align-items:center;gap:6px;font-weight:600;min-height:32px;white-space:nowrap;margin:0;">' + '<input type="checkbox" id="chkFilterAbsensi7Persen"> <span>Tampilkan hanya Absensi &gt; <span id="lblAmbangAbsensi">' + ABSENSI_PENGATURAN_.ambang + "</span>%</span>" + "</label>" + '<div class="field-group" style="min-width:160px;" id="wrapFilterDivisiAbsensi7Persen">' + '<label class="field-label">Divisi</label><select class="field-select" id="filterDivisiAbsensi7Persen" disabled><option value="">Semua Divisi</option></select>' + "</div>" + "</div>" + "</div>" + "</div>" + '<div id="rekapAbsensiTable"></div>' + '<div id="absensi7PersenTable" class="d-none"></div>';
 function mountTable() {
  rekapTable = mountPagedTable({
   containerEl: document.getElementById("rekapAbsensiTable"),
   sheetName: SHEET_NAMES.REKAP_ABSENSI,
   loadingMessage: "Memuat rekap absensi...",
   emptyMessage: "Belum ada rekap absensi untuk bulan/tahun ini",
   searchInputEl: document.getElementById("searchRekapAbsensi"),
   extraFilters: function() {
    return [ {
     key: "Bulan",
     value: val("filterBulanAbsensi")
    }, {
     key: "Tahun",
     value: val("filterTahunAbsensi")
    } ];
   },
   columns: [ {
    label: "Nama Karyawan",
    key: "NamaKaryawan"
   }, {
    label: "Periode",
    key: "Bulan",
    render: r => BULAN_NAMA_[Number(r.Bulan) - 1] + " " + r.Tahun
   }, {
    label: "Hari Kerja",
    key: "TotalKerja"
   }, {
    label: "Hari Dibayar",
    key: "JmlHkDibayar"
   }, {
    label: "Absen (" + absensiLabelKodePeringatan_() + ")",
    key: "M",
    render: r => absensiJumlahKodePeringatan_(r)
   }, {
    label: "% Absensi",
    key: "PersenAbsensi",
    render: r => ((Number(r.PersenAbsensi) || 0) * 100).toFixed(1) + "%"
   }, {
    label: "Aksi",
    key: "ID",
    render: r => {
     const rekom = absensiRekomendasiTindakan_(r.PersenAbsensi);
     return (rekom ? '<div style="margin-bottom:6px;"><span class="badge ' + rekom.cls + '" title="% Absensi ' + ((Number(r.PersenAbsensi) || 0) * 100).toFixed(1) + "% (di atas " + ABSENSI_PENGATURAN_.ambang + '%)">' + rekom.label + "</span></div>" : "") + '<button class="btn-outline-custom" data-edit-rekap="' + r.ID + '" style="height:32px;padding:0 12px;margin-right:6px;">Ubah</button>' + '<button class="btn-danger-custom" data-hapus-rekap="' + r.ID + '" style="height:32px;padding:0 12px;">Hapus</button>';
    }
   } ],
   afterRender: function() {
    document.getElementById("rekapAbsensiTable").querySelectorAll("[data-edit-rekap]").forEach(btn => btn.onclick = function() {
     runServer("getRekapAbsensiDetail", [ btn.dataset.editRekap ], function(res) {
      openRekapAbsensiForm(res.data, mountTable);
     }, {
      silent: true
     });
    });
    document.getElementById("rekapAbsensiTable").querySelectorAll("[data-hapus-rekap]").forEach(btn => btn.onclick = function() {
     const id = this.dataset.hapusRekap;
     openModal("Hapus Rekap Absensi", '<p class="text-sm text-secondary">Yakin hapus rekap absensi ini? Tindakan tidak bisa dibatalkan.</p>', '<button class="btn-outline-custom" onclick="closeModal()">Batal</button><button class="btn-danger-custom" id="btnConfirmHapusRekap">Ya, Hapus</button>');
     document.getElementById("btnConfirmHapusRekap").onclick = () => runServer("deleteRecord", [ SHEET_NAMES.REKAP_ABSENSI, id ], function() {
      closeModal();
      showToast("success", "Rekap absensi dihapus.");
      rekapTable.reload();
     });
    });
   }
  });
 }
 function terapkanLabelAmbang_() {
  const l = document.getElementById("lblAmbangAbsensi");
  if (l) l.textContent = ABSENSI_PENGATURAN_.ambang;
 }
 loadAbsensiPengaturan_(function() {
  terapkanLabelAmbang_();
  mountTable();
 });
 let daftarDivisiDimuat_ = false;
 function muatDaftarDivisiAbsensi7Persen_() {
  if (daftarDivisiDimuat_) return;
  daftarDivisiDimuat_ = true;
  runServer("getDaftarDivisiKaryawan", [], function(res) {
   const sel = document.getElementById("filterDivisiAbsensi7Persen");
   (res.data || []).forEach(function(d) {
    const opt = document.createElement("option");
    opt.value = d;
    opt.textContent = d;
    sel.appendChild(opt);
   });
  }, {
   silent: true
  });
 }
 function muatAbsensi7Persen_() {
  const wrap = document.getElementById("absensi7PersenTable");
  wrap.innerHTML = '<p class="text-sm text-secondary" style="padding:12px 0;">Memuat data...</p>';
  runServer("getRekapAbsensiLebihDari7Persen", [ val("filterBulanAbsensi"), val("filterTahunAbsensi"), val("filterDivisiAbsensi7Persen") ], function(res) {
   const rows = res.data || [];
   if (!rows.length) {
    wrap.innerHTML = '<p class="text-sm text-secondary" style="padding:12px 0;">Tidak ada karyawan dengan % Absensi di atas ' + ABSENSI_PENGATURAN_.ambang + "% untuk periode/divisi ini.</p>";
    return;
   }
   let html = '<table class="data-table"><thead><tr><th>Nama Karyawan</th><th>Divisi</th><th>Periode</th><th>% Absensi</th><th>Rekomendasi Tindakan</th><th>Aksi</th></tr></thead><tbody>';
   rows.forEach(function(r) {
    const rekom = absensiRekomendasiTindakan_(r.PersenAbsensi);
    html += "<tr>" + "<td>" + escapeHtml(r.NamaKaryawan || "-") + "</td>" + "<td>" + escapeHtml(r.Divisi || "-") + "</td>" + "<td>" + BULAN_NAMA_[Number(r.Bulan) - 1] + " " + r.Tahun + "</td>" + "<td>" + ((Number(r.PersenAbsensi) || 0) * 100).toFixed(1) + "%</td>" + "<td>" + (rekom ? '<span class="badge ' + rekom.cls + '">' + rekom.label + "</span>" : "-") + "</td>" + '<td><button class="btn-outline-custom" data-edit-rekap7="' + r.ID + '" style="height:32px;padding:0 12px;">Ubah</button></td>' + "</tr>";
   });
   html += "</tbody></table>";
   wrap.innerHTML = html;
   wrap.querySelectorAll("[data-edit-rekap7]").forEach(function(btn) {
    btn.onclick = function() {
     runServer("getRekapAbsensiDetail", [ btn.dataset.editRekap7 ], function(res2) {
      openRekapAbsensiForm(res2.data, function() {
       mountTable();
       muatAbsensi7Persen_();
      });
     }, {
      silent: true
     });
    };
   });
  }, {
   silent: true,
   onError: function() {
    wrap.innerHTML = '<p class="text-sm text-secondary" style="padding:12px 0;">Gagal memuat data.</p>';
   }
  });
 }
 document.getElementById("chkFilterAbsensi7Persen").onchange = function() {
  const aktif = this.checked;
  document.getElementById("filterDivisiAbsensi7Persen").disabled = !aktif;
  document.getElementById("rekapAbsensiTable").classList.toggle("d-none", aktif);
  document.getElementById("absensi7PersenTable").classList.toggle("d-none", !aktif);
  if (aktif) {
   muatDaftarDivisiAbsensi7Persen_();
   muatAbsensi7Persen_();
  }
 };
 document.getElementById("filterDivisiAbsensi7Persen").onchange = function() {
  if (document.getElementById("chkFilterAbsensi7Persen").checked) muatAbsensi7Persen_();
 };
 document.getElementById("filterBulanAbsensi").onchange = function() {
  rekapTable.reload();
  if (document.getElementById("chkFilterAbsensi7Persen").checked) muatAbsensi7Persen_();
 };
 document.getElementById("filterTahunAbsensi").onchange = function() {
  rekapTable.reload();
  if (document.getElementById("chkFilterAbsensi7Persen").checked) muatAbsensi7Persen_();
 };
 document.getElementById("btnLegendaAbsensi").onclick = () => openAbsensiLegendModal();
 document.getElementById("btnPengaturanPeringatanAbsensi").onclick = () => openPengaturanPeringatanAbsensi(function() {
  terapkanLabelAmbang_();
  mountTable();
  if (document.getElementById("chkFilterAbsensi7Persen").checked) muatAbsensi7Persen_();
 });
 document.getElementById("btnTambahRekapAbsensi").onclick = () => openRekapAbsensiForm(null, mountTable);
 document.getElementById("btnTemplateAbsensi").onclick = () => openAbsensiTemplateBuilder();
 document.getElementById("btnExportAbsensi").onclick = () => exportAbsensiData(val("filterBulanAbsensi"), val("filterTahunAbsensi"), val("searchRekapAbsensi"));
 document.getElementById("btnImportAbsensi").onclick = () => document.getElementById("fileImportAbsensi").click();
 document.getElementById("fileImportAbsensi").addEventListener("change", function(e) {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  if (typeof XLSX === "undefined") {
   showToast("error", "Pustaka pembaca file belum termuat, muat ulang halaman.");
   return;
  }
  const reader = new FileReader;
  reader.onload = function(evt) {
   try {
    const wb = XLSX.read(new Uint8Array(evt.target.result), {
     type: "array",
     cellDates: true
    });
    const sheet = wb.Sheets[wb.SheetNames[0]];
    const aoa = XLSX.utils.sheet_to_json(sheet, {
     header: 1,
     defval: "",
     raw: false
    });
    openImportAbsensiMapping(file.name, aoa, function() {
     rekapTable.reload();
    }, {
     bulan: val("filterBulanAbsensi"),
     tahun: val("filterTahunAbsensi")
    });
   } catch (err) {
    showToast("error", "Gagal membaca file: " + err.message);
   }
  };
  reader.readAsArrayBuffer(file);
 });
}

function openPengaturanPeringatanAbsensi(onSaved) {
 loadAbsensiLegend_(function(legend) {
  loadAbsensiPengaturan_(function(peng) {
   const pilih = peng.kode || [ "M" ];
   const daftar = legend.filter(l => l.kode !== "MG").map(l => '<label class="text-sm" style="display:flex;align-items:center;gap:8px;padding:5px 0;">' + '<input type="checkbox" class="chk-kode-peringatan" value="' + escapeHtml(l.kode) + '"' + (pilih.indexOf(l.kode) > -1 ? " checked" : "") + ">" + '<span class="badge ' + absensiKodeBadgeClass_(l.kelompok) + '" style="min-width:40px;text-align:center;">' + escapeHtml(l.kode) + "</span> " + escapeHtml(l.label) + "</label>").join("");
   openModal("Pengaturan Peringatan Absensi", '<div class="field-group"><label class="field-label">Ambang % Absensi untuk rekomendasi peringatan</label>' + '<div style="display:flex;align-items:center;gap:8px;"><input class="field-input" id="f_ambangAbsensi" type="number" min="0.1" max="100" step="0.1" value="' + escapeHtml(String(peng.ambang)) + '" style="max-width:120px;"><span class="text-sm">%</span></div>' + '<p class="text-sm text-secondary" style="margin:6px 0 0;">Karyawan dengan % Absensi <b>di atas</b> nilai ini mendapat rekomendasi peringatan & tercatat otomatis di Disiplin/SP. Bawaan: 8%.</p></div>' + '<div class="field-group"><label class="field-label">Kode absen yang dihitung untuk peringatan</label>' + '<p class="text-sm text-secondary" style="margin:0 0 6px;">% Absensi = jumlah hari kode yang dicentang ÷ Hari Kerja Sebulan. Bawaan: hanya <b>M (Mangkir)</b>.</p>' + '<div style="max-height:260px;overflow:auto;border:1px solid var(--border-default);border-radius:8px;padding:6px 10px;">' + daftar + "</div></div>", '<button class="btn-outline-custom" onclick="closeModal()">Batal</button><button class="btn-primary-custom" id="btnSimpanPengaturanAbsensi">Simpan</button>');
   document.getElementById("btnSimpanPengaturanAbsensi").onclick = function() {
    const ambang = val("f_ambangAbsensi");
    const kode = Array.prototype.slice.call(document.querySelectorAll(".chk-kode-peringatan:checked")).map(c => c.value);
    if (!(Number(ambang) > 0 && Number(ambang) <= 100)) {
     showToast("error", "Ambang % harus angka lebih dari 0 dan maksimal 100.");
     return;
    }
    if (!kode.length) {
     showToast("error", "Centang minimal satu kode absen.");
     return;
    }
    const btn = this;
    btn.disabled = true;
    btn.innerHTML = "Menyimpan...";
    runServer("simpanAbsensiPengaturan", [ {
     ambang: ambang,
     kode: kode
    } ], function(res) {
     if (res && res.data) ABSENSI_PENGATURAN_ = {
      ambang: res.data.ambang,
      kode: res.data.kode
     };
     closeModal();
     showToast("success", "Pengaturan disimpan: ambang " + ABSENSI_PENGATURAN_.ambang + "%, kode " + ABSENSI_PENGATURAN_.kode.join(", ") + ".");
     if (onSaved) onSaved();
    }, {
     onError: function() {
      btn.disabled = false;
      btn.innerHTML = "Simpan";
     }
    });
   };
  });
 });
}

function openAbsensiLegendModal() {
 loadAbsensiLegend_(function(legend) {
  const rows = legend.map(l => '<tr><td><span class="badge ' + absensiKodeBadgeClass_(l.kelompok) + '">' + escapeHtml(l.kode) + '</span></td><td class="text-sm">' + escapeHtml(l.label) + "</td></tr>").join("");
  openModal("Keterangan Kode Absensi", '<p class="text-sm text-secondary">Kode ini dipakai untuk mengisi absensi harian tiap karyawan, mengikuti templat absensi yang kang lampirkan. Kalau ada arti yang perlu dikoreksi, kabari kang — tinggal disesuaikan.</p>' + '<table class="data-table"><thead><tr><th>Kode</th><th>Arti</th></tr></thead><tbody>' + rows + "</tbody></table>", '<button class="btn-primary-custom" onclick="closeModal()">Tutup</button>');
 });
}

function openRekapAbsensiForm(rec, onSaved) {
 loadAbsensiLegend_(function(legend) {
  const isEdit = !!(rec && rec.ID);
  const kodeHarianAwal = rec && rec.kodeHarian || {};
  const bulanAwal = rec ? Number(rec.Bulan) : (new Date).getMonth() + 1;
  const tahunAwal = rec ? Number(rec.Tahun) : (new Date).getFullYear();
  const hariKerjaAwal = rec ? Number(rec.HariKerjaSebulan) : absensiHariKerjaDefault_(bulanAwal, tahunAwal);
  function optionsKode(selected, mingguKah) {
   let html = '<option value=""' + (!selected ? " selected" : "") + ">-</option>";
   legend.forEach(l => {
    if (l.kode === "MG" && !mingguKah && selected !== "MG") return;
    html += '<option value="' + l.kode + '"' + (l.kode === selected ? " selected" : "") + ">" + l.kode + "</option>";
   });
   return html;
  }
  function buildDayGrid(bulan, tahun, kodeHarian) {
   const jml = absensiJumlahHariBulan_(bulan, tahun);
   let html = '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px;max-height:280px;overflow:auto;padding:4px;">';
   for (let t = 1; t <= jml; t++) {
    const hariKe = new Date(tahun, bulan - 1, t).getDay();
    const namaHari = HARI_NAMA_PENDEK_[hariKe];
    const minggu = hariKe === 0;
    const kodeTgl = kodeHarian[t] || (minggu ? "MG" : "");
    html += '<div class="field-group" style="margin:0;"><label class="field-label" style="font-size:11px;' + (minggu ? "color:var(--error);" : "") + '">' + t + " (" + namaHari + ")</label>" + '<select class="field-select rekap-hari-select" data-tgl="' + t + '" style="height:32px;padding:2px 6px;">' + optionsKode(kodeTgl, minggu) + "</select></div>";
   }
   return html + "</div>";
  }
  function renderKaryawanPicker(cb) {
   if (isEdit) {
    cb('<div class="field-group"><label class="field-label">Karyawan</label><input class="field-input" value="' + escapeHtml(rec.NamaKaryawan) + '" disabled></div>');
    return;
   }
   runServer("getKaryawanIdNameMap", [], function(res) {
    const opts = (res.data || []).map(k => '<option value="' + escapeHtml(k.EmployeeID) + '">' + escapeHtml(k.NamaLengkap || k.EmployeeID) + "</option>").join("");
    cb('<div class="field-group"><label class="field-label">Karyawan <span class="req">*</span></label><select class="field-select" id="f_rekapEmployeeId"><option value="">-- Pilih Karyawan --</option>' + opts + "</select></div>");
   }, {
    silent: true,
    onError: function() {
     cb('<div class="field-group"><label class="field-label">Karyawan</label><input class="field-input" id="f_rekapEmployeeId" placeholder="EmployeeID"></div>');
    }
   });
  }
  renderKaryawanPicker(function(karyawanPickerHtml) {
   const body = karyawanPickerHtml + '<div class="field-grid-2">' + '<div class="field-group"><label class="field-label">Bulan</label><select class="field-select" id="f_rekapBulan"' + (isEdit ? " disabled" : "") + ">" + BULAN_NAMA_.map((n, i) => '<option value="' + (i + 1) + '"' + (i + 1 === bulanAwal ? " selected" : "") + ">" + n + "</option>").join("") + "</select></div>" + '<div class="field-group"><label class="field-label">Tahun</label><input class="field-input" id="f_rekapTahun" type="number" value="' + tahunAwal + '"' + (isEdit ? " disabled" : "") + "></div>" + "</div>" + '<div class="field-group"><label class="field-label">Hari Kerja Sebulan</label><input class="field-input" id="f_rekapHariKerja" type="number" value="' + hariKerjaAwal + '"></div>' + '<div class="field-group"><label class="field-label">Kode Absen Harian</label><div id="rekapDayGrid">' + buildDayGrid(bulanAwal, tahunAwal, kodeHarianAwal) + "</div></div>" + '<div id="rekapLivePreview" class="card-panel" style="margin-top:10px;background:var(--surface-canvas);"></div>' + textareaField("Keterangan (opsional)", "f_rekapKeterangan", rec ? rec.Keterangan : "");
   openSlideover(isEdit ? "Ubah Rekap Absensi" : "Tambah Rekap Absensi", body, '<button class="btn-outline-custom" onclick="closeSlideover()">Batal</button>' + '<button class="btn-primary-custom" id="btnSimpanRekapAbsensi">Simpan</button>');
   function bacaKodeHarianDariForm() {
    const kode = {};
    document.querySelectorAll(".rekap-hari-select").forEach(sel => {
     if (sel.value) kode[sel.dataset.tgl] = sel.value;
    });
    return kode;
   }
   function updateLivePreview() {
    const hasil = computeRekapAbsensiLive_(bacaKodeHarianDariForm(), val("f_rekapHariKerja"));
    document.getElementById("rekapLivePreview").innerHTML = '<div class="field-grid-2"><div><div class="field-label">Total Kerja</div><div class="fw-600">' + hasil.totalKerja + " hari</div></div>" + '<div><div class="field-label">Hari Kerja Dibayar</div><div class="fw-600">' + hasil.jmlHkDibayar + " hari</div></div>" + '<div><div class="field-label">Absen (' + absensiLabelKodePeringatan_() + ')</div><div class="fw-600">' + absensiJumlahKodePeringatan_(hasil.hitung) + " hari</div></div>" + '<div><div class="field-label">% Absensi</div><div class="fw-600">' + (hasil.persen * 100).toFixed(1) + "%</div></div></div>";
   }
   document.getElementById("rekapDayGrid").addEventListener("change", updateLivePreview);
   document.getElementById("f_rekapHariKerja").addEventListener("input", updateLivePreview);
   updateLivePreview();
   function regenDayGrid() {
    const bulan = Number(val("f_rekapBulan")), tahun = Number(val("f_rekapTahun"));
    if (!bulan || !tahun) return;
    document.getElementById("rekapDayGrid").innerHTML = buildDayGrid(bulan, tahun, {});
    document.getElementById("f_rekapHariKerja").value = absensiHariKerjaDefault_(bulan, tahun);
    updateLivePreview();
   }
   if (!isEdit) {
    document.getElementById("f_rekapBulan").onchange = regenDayGrid;
    document.getElementById("f_rekapTahun").onchange = regenDayGrid;
   }
   document.getElementById("btnSimpanRekapAbsensi").onclick = function() {
    const employeeId = isEdit ? rec.EmployeeID : val("f_rekapEmployeeId");
    if (!employeeId) {
     showToast("error", "Pilih karyawan terlebih dahulu.");
     return;
    }
    let namaKaryawan = rec ? rec.NamaKaryawan : "";
    const picker = document.getElementById("f_rekapEmployeeId");
    if (picker && picker.tagName === "SELECT") namaKaryawan = picker.options[picker.selectedIndex].text;
    const payload = {
     ID: isEdit ? rec.ID : undefined,
     EmployeeID: employeeId,
     NamaKaryawan: namaKaryawan,
     Bulan: val("f_rekapBulan"),
     Tahun: val("f_rekapTahun"),
     HariKerjaSebulan: val("f_rekapHariKerja"),
     Keterangan: val("f_rekapKeterangan"),
     kodeHarian: bacaKodeHarianDariForm(),
     __aktor: STATE.user ? STATE.user.email : ""
    };
    const rekomendasiSaatSimpan = absensiRekomendasiTindakan_(computeRekapAbsensiLive_(payload.kodeHarian, payload.HariKerjaSebulan).persen);
    const btn = this;
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner-border spinner-border-sm"></span> Menyimpan...';
    runServer("saveRekapAbsensiBulanan", [ payload ], function() {
     closeSlideover();
     showToast("success", rekomendasiSaatSimpan ? "Rekap absensi tersimpan — % Absensi di atas " + ABSENSI_PENGATURAN_.ambang + "%, pelanggaran otomatis tercatat di Disiplin/SP (" + rekomendasiSaatSimpan.label + ")." : "Rekap absensi tersimpan.");
     if (onSaved) onSaved();
    }, {
     onError: function() {
      btn.disabled = false;
      btn.innerHTML = "Simpan";
     }
    });
   };
  });
 });
}

function openAbsensiTemplateBuilder() {
 const now = new Date;
 const body = '<p class="text-sm text-secondary">Pilih bulan & tahun yang mau dibuatkan template pengisiannya.</p>' + '<div class="field-grid-2">' + '<div class="field-group"><label class="field-label">Bulan</label><select class="field-select" id="tplAbsensiBulan">' + BULAN_NAMA_.map((n, i) => '<option value="' + (i + 1) + '"' + (i + 1 === now.getMonth() + 1 ? " selected" : "") + ">" + n + "</option>").join("") + "</select></div>" + '<div class="field-group"><label class="field-label">Tahun</label><input class="field-input" id="tplAbsensiTahun" type="number" value="' + now.getFullYear() + '"></div>' + "</div>";
 openModal("Unduh Template Absensi Bulanan", body, '<button class="btn-outline-custom" onclick="closeModal()">Batal</button><button class="btn-primary-custom" id="btnBuatTemplateAbsensi">Unduh Template</button>');
 document.getElementById("btnBuatTemplateAbsensi").onclick = function() {
  const bulan = Number(val("tplAbsensiBulan")), tahun = Number(val("tplAbsensiTahun"));
  loadAbsensiLegend_(function(legend) {
   downloadAbsensiTemplateXlsx(bulan, tahun, legend);
   closeModal();
  });
 };
}

function downloadAbsensiTemplateXlsx(bulan, tahun, legend) {
 if (typeof XLSX === "undefined") {
  showToast("error", "Pustaka pembuat file Excel belum termuat, muat ulang halaman.");
  return;
 }
 runServer("getKaryawanIdNameMap", [], function(res) {
  const daftarKaryawan = res.data || [];
  const jmlHari = absensiJumlahHariBulan_(bulan, tahun);
  const hariKerja = absensiHariKerjaDefault_(bulan, tahun);
  const headerRow = [ "EmployeeID", "Nama", "Bulan", "Tahun", "HariKerjaSebulan" ];
  for (let t = 1; t <= jmlHari; t++) headerRow.push("Tgl " + t + " (" + HARI_NAMA_PENDEK_[new Date(tahun, bulan - 1, t).getDay()] + ")");
  const aoa = [ [ "ABSENSI BULANAN — " + BULAN_NAMA_[bulan - 1] + " " + tahun ], [ 'Petunjuk: isi kolom tanggal dengan salah satu KODE di sheet "Keterangan Kode". Baris header (baris 3) JANGAN diubah/diurutkan ulang. Kolom Hari Kerja Sebulan boleh disesuaikan manual.' ], headerRow ];
  daftarKaryawan.forEach(function(k) {
   const row = [ k.EmployeeID, k.NamaLengkap || "", bulan, tahun, hariKerja ];
   for (let t = 1; t <= jmlHari; t++) row.push(new Date(tahun, bulan - 1, t).getDay() === 0 ? "MG" : "");
   aoa.push(row);
  });
  if (!daftarKaryawan.length) aoa.push([ "(belum ada data karyawan — isi manual dari baris ini)" ]);
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws["!cols"] = headerRow.map(function(h, i) {
   return {
    wch: i < 2 ? 22 : 10
   };
  });
  XLSX.utils.book_append_sheet(wb, ws, "Absensi Bulanan");
  const legendAoa = [ [ "Kode", "Arti" ] ].concat((legend || []).map(l => [ l.kode, l.label ]));
  const wsLegend = XLSX.utils.aoa_to_sheet(legendAoa);
  XLSX.utils.book_append_sheet(wb, wsLegend, "Keterangan Kode");
  try {
   XLSX.writeFile(wb, "Template_Absensi_" + BULAN_NAMA_[bulan - 1] + "_" + tahun + ".xlsx");
   showToast("success", "Template berhasil diunduh — cek folder unduhan browser kang.");
  } catch (err) {
   showToast("error", "Gagal membuat file template: " + err.message);
  }
 }, {
  onError: function() {
   showToast("error", "Gagal mengambil daftar karyawan untuk template.");
  }
 });
}

function openImportAbsensiMapping(fileName, aoa, onImported, periodeTerpilih) {
 let headerRowIdx = -1;
 for (let i = 0; i < Math.min(aoa.length, 10); i++) {
  const row = (aoa[i] || []).map(c => String(c == null ? "" : c).trim());
  if (row.indexOf("EmployeeID") !== -1 && row.some(c => c.indexOf("Tgl ") === 0)) {
   headerRowIdx = i;
   break;
  }
 }
 if (headerRowIdx === -1) {
  showToast("error", 'Format file tidak dikenali. Gunakan file hasil "Unduh Template" di halaman ini (jangan ubah baris header).');
  return;
 }
 const headerRow = aoa[headerRowIdx].map(c => String(c == null ? "" : c).trim());
 const dataRows = aoa.slice(headerRowIdx + 1).filter(row => row.some(c => String(c == null ? "" : c).trim() !== ""));
 const idxEmployeeId = headerRow.indexOf("EmployeeID");
 const idxNama = headerRow.indexOf("Nama");
 const idxBulan = headerRow.indexOf("Bulan");
 const idxTahun = headerRow.indexOf("Tahun");
 const idxHariKerja = headerRow.indexOf("HariKerjaSebulan");
 const dayCols = [];
 headerRow.forEach((h, idx) => {
  if (h.indexOf("Tgl ") === 0) {
   const m = h.match(/^Tgl (\d+)/);
   if (m) dayCols.push({
    idx: idx,
    tgl: m[1]
   });
  }
 });
 if (!dataRows.length) {
  showToast("error", "Tidak ada baris data pada file ini.");
  return;
 }
 const pt = periodeTerpilih || {};
 const bulanBaris = function(row) {
  const v = idxBulan !== -1 ? String(row[idxBulan] == null ? "" : row[idxBulan]).trim() : "";
  return v || String(pt.bulan || "");
 };
 const tahunBaris = function(row) {
  const v = idxTahun !== -1 ? String(row[idxTahun] == null ? "" : row[idxTahun]).trim() : "";
  return v || String(pt.tahun || "");
 };
 const periodeFile = {};
 dataRows.forEach(function(row) {
  const b = Number(bulanBaris(row)), t = tahunBaris(row);
  if (b >= 1 && b <= 12 && t) periodeFile[BULAN_NAMA_[b - 1] + " " + t] = true;
 });
 const daftarPeriode = Object.keys(periodeFile);
 openModal("Impor Absensi Bulanan", '<p class="text-sm text-secondary">File: <b>' + escapeHtml(fileName) + "</b> — " + dataRows.length + " baris karyawan terdeteksi, " + dayCols.length + " kolom tanggal. Rekap (Total Kerja, JML HK Dibayar, % Absensi, dst.) akan dihitung ulang otomatis mengikuti rumus yang sama seperti input manual.</p>" + '<div class="text-sm" style="margin-top:10px;padding:10px 12px;border-radius:8px;background:var(--info-bg);color:var(--info-text);"><i class="bi bi-arrow-repeat"></i> Periode: <b>' + escapeHtml(daftarPeriode.join(", ") || "-") + "</b>. Jika data karyawan di bulan tersebut <b>sudah ada</b>, datanya akan <b>diperbarui (diganti)</b> dengan data dari file ini. Karyawan yang belum ada akan ditambahkan.</div>", '<button class="btn-outline-custom" onclick="closeModal()">Batal</button><button class="btn-primary-custom" id="btnKonfirmasiImportAbsensi">Impor ' + dataRows.length + " Baris</button>");
 document.getElementById("btnKonfirmasiImportAbsensi").onclick = function() {
  const rows = dataRows.map(function(row) {
   const kodeHarian = {};
   dayCols.forEach(function(dc) {
    const v = String(row[dc.idx] == null ? "" : row[dc.idx]).trim().toUpperCase();
    if (v) kodeHarian[dc.tgl] = v;
   });
   return {
    EmployeeID: row[idxEmployeeId],
    NamaKaryawan: idxNama !== -1 ? row[idxNama] : "",
    Bulan: bulanBaris(row),
    Tahun: tahunBaris(row),
    HariKerjaSebulan: idxHariKerja !== -1 ? row[idxHariKerja] : "",
    kodeHarian: kodeHarian
   };
  }).filter(r => r.EmployeeID);
  const btn = this;
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner-border spinner-border-sm"></span> Mengimpor...';
  runServer("importAbsensiBulananBatch", [ rows ], function(res) {
   closeModal();
   const d = res.data || {};
   showToast("success", res.message || "Impor selesai.");
   if (d.dilewati && d.dilewati.length) {
    console.warn("Baris dilewati saat impor absensi:", d.dilewati);
    showToast("warning", "Dilewati: " + d.dilewati.slice(0, 3).join("; ") + (d.dilewati.length > 3 ? " (+" + (d.dilewati.length - 3) + " lainnya)" : ""));
   }
   if (onImported) onImported();
  }, {
   onError: function() {
    btn.disabled = false;
    btn.innerHTML = "Impor " + dataRows.length + " Baris";
   }
  });
 };
}

function exportAbsensiData(bulan, tahun, search) {
 showToast("info", "Menyiapkan file export...");
 runServer("getRekapAbsensiExportAll", [ {
  bulan: bulan,
  tahun: tahun,
  search: search
 } ], function(res) {
  doExportAbsensiXlsx(res.data || [], bulan, tahun);
 }, {
  onError: function() {
   showToast("error", "Gagal mengambil data untuk export.");
  }
 });
}

function doExportAbsensiXlsx(rows, bulan, tahun) {
 if (!rows || !rows.length) {
  showToast("error", "Tidak ada data rekap absensi untuk diekspor (sesuai filter saat ini).");
  return;
 }
 if (typeof XLSX === "undefined") {
  showToast("error", "Pustaka pembuat file Excel belum termuat, muat ulang halaman.");
  return;
 }
 const cols = [ "NamaKaryawan", "Bulan", "Tahun", "HariKerjaSebulan", "K", "KL", "TotalKerja", "H1", "H2", "S1", "P3", "P4", "C", "HB", "JmlHkDibayar", "P1", "M", "MG", "Jml", "PersenAbsensi" ];
 const aoa = [ cols ];
 rows.forEach(r => aoa.push(cols.map(c => c === "PersenAbsensi" ? ((Number(r[c]) || 0) * 100).toFixed(1) + "%" : r[c] != null ? r[c] : "")));
 const ws = XLSX.utils.aoa_to_sheet(aoa);
 ws["!cols"] = cols.map(() => ({
  wch: 14
 }));
 const wb = XLSX.utils.book_new();
 XLSX.utils.book_append_sheet(wb, ws, "Rekap Absensi");
 const filename = "rekap-absensi-" + (bulan ? BULAN_NAMA_[Number(bulan) - 1] : "semua") + "-" + (tahun || "") + ".xlsx";
 try {
  XLSX.writeFile(wb, filename);
  showToast("success", rows.length + " data rekap absensi berhasil diunduh — cek folder unduhan browser kang.");
 } catch (err) {
  showToast("error", "Gagal membuat file export: " + err.message);
 }
}

function spTingkatBadge_(tingkat) {
 const map = {
  1: {
   label: "SP1",
   cls: "badge-outline"
  },
  2: {
   label: "SP2",
   cls: "badge-solid"
  },
  3: {
   label: "SP3",
   cls: "badge-error"
  },
  Teguran: {
   label: "Teguran Lisan",
   cls: "badge-slate"
  }
 };
 const m = map[String(tingkat == null ? "" : tingkat).trim()] || {
  label: "SP1",
  cls: "badge-outline"
 };
 return '<span class="badge-pill ' + m.cls + '">' + escapeHtml(m.label) + "</span>";
}

function renderDisiplin(container) {
 let modeSP = "pelanggaran";
 container.innerHTML = '<div class="page-header"><h2>Riwayat SP / Pelanggaran</h2><div class="page-header-actions">' + syncButtonHtml("btnSyncDisiplin") + '<button class="btn-outline-custom" id="btnResetPelanggaran" title="Tampilkan hanya data pelanggaran terbaru yang belum ditindaklanjuti"><i class="bi bi-arrow-counterclockwise"></i> Reset</button>' + '<button class="btn-primary-custom" id="btnAddSP"><i class="bi bi-plus-lg"></i> Catat Pelanggaran Baru</button></div></div>' + '<div class="sp-tabs" style="display:flex;gap:6px;margin-bottom:12px;flex-wrap:wrap;">' + '<button class="btn-primary-custom" data-sp-mode="pelanggaran" id="tabSPPelanggaran"><i class="bi bi-exclamation-triangle"></i> Data Pelanggaran <span class="badge-pill badge-outline" id="cntSPPelanggaran">0</span></button>' + '<button class="btn-outline-custom" data-sp-mode="riwayat" id="tabSPRiwayat"><i class="bi bi-journal-check"></i> Riwayat SP <span class="badge-pill badge-outline" id="cntSPRiwayat">0</span></button>' + "</div>" + '<div class="grid-2" style="grid-template-columns:300px 1fr;">' + '<div class="card-panel" id="listKaryawanSP"></div>' + '<div class="card-panel" id="detailSP">' + emptyState("Pilih karyawan untuk melihat data") + "</div>" + "</div>";
 document.getElementById("btnAddSP").onclick = () => openSPForm();
 container.querySelectorAll("[data-sp-mode]").forEach(b => b.onclick = function() {
  modeSP = this.dataset.spMode;
  container.querySelectorAll("[data-sp-mode]").forEach(x => {
   x.className = x.dataset.spMode === modeSP ? "btn-primary-custom" : "btn-outline-custom";
  });
  document.getElementById("detailSP").innerHTML = emptyState("Pilih karyawan untuk melihat data");
  loadDisiplinData();
 });
 document.getElementById("btnResetPelanggaran").onclick = function() {
  const btn = this;
  if (!confirm("Reset Data Pelanggaran?\n\nData yang sudah diterbitkan suratnya akan pindah ke Riwayat SP, dan data lama yang tidak sinkron dengan database terbaru tidak akan ditampilkan lagi (tidak dihapus).")) return;
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner-border spinner-border-sm"></span> Reset...';
  runServer("resetDataPelanggaran", [], function(res) {
   btn.disabled = false;
   btn.innerHTML = '<i class="bi bi-arrow-counterclockwise"></i> Reset';
   showToast("success", res.message || "Reset selesai.");
   document.getElementById("detailSP").innerHTML = emptyState("Pilih karyawan untuk melihat data");
   loadDisiplinData();
  }, {
   onError: function() {
    btn.disabled = false;
    btn.innerHTML = '<i class="bi bi-arrow-counterclockwise"></i> Reset';
   }
  });
 };
 function loadDisiplinData() {
  runServer("getDisiplinRingkas", [ modeSP ], function(res) {
   const d = res.data || {
    daftar: [],
    total: {}
   };
   const t = d.total || {};
   const c1 = document.getElementById("cntSPPelanggaran"), c2 = document.getElementById("cntSPRiwayat");
   if (c1) c1.textContent = t.pelanggaran || 0;
   if (c2) c2.textContent = t.riwayat || 0;
   const daftar = d.daftar || [];
   document.getElementById("listKaryawanSP").innerHTML = daftar.length ? daftar.map(k => '<div class="nav-item" data-emp="' + escapeHtml(k.EmployeeID) + '" style="color:var(--text-primary);cursor:pointer;">' + '<span><span class="mono">' + escapeHtml(k.EmployeeID) + "</span>" + (k.Nama ? '<br><span class="text-sm text-secondary">' + escapeHtml(k.Nama) + "</span>" : "") + "</span>" + '<span class="badge-pill badge-outline">' + k.count + "</span></div>").join("") : emptyState(modeSP === "riwayat" ? "Belum ada riwayat SP" : "Tidak ada data pelanggaran yang belum ditindaklanjuti");
   document.getElementById("listKaryawanSP").querySelectorAll("[data-emp]").forEach(el => el.onclick = function() {
    const empId = this.dataset.emp;
    document.getElementById("detailSP").innerHTML = '<div class="skeleton" style="height:14px;width:60%;margin-bottom:8px;"></div><div class="skeleton" style="height:14px;width:40%;"></div>';
    runServer("getDisiplinDetail", [ empId, modeSP ], function(rres) {
     paintDetail(empId, rres.data || []);
    }, {
     silent: true
    });
   });
  });
  function paintDetail(employeeId, records) {
   const riwayat = modeSP === "riwayat";
   document.getElementById("detailSP").innerHTML = (riwayat ? "" : '<div id="spRekomendasi" class="card-panel" style="margin-bottom:14px;background:var(--surface-canvas);"><div class="skeleton" style="height:14px;width:70%;"></div></div>') + (records.length ? "" : emptyState("Tidak ada data")) + '<div class="timeline">' + records.map(r => '<div class="timeline-item"><div class="text-sm text-tertiary mono">' + fmtDate(r.TanggalKejadian) + (r.SumberOtomatis === "Ya" ? ' <span class="badge-pill badge-outline" title="Dicatat otomatis oleh sistem dari modul Absensi & Cuti"><i class="bi bi-robot"></i> Otomatis</span>' : "") + "</div>" + '<div class="fw-600">' + escapeHtml(r.JenisPelanggaran) + "</div>" + '<div class="text-sm text-secondary">' + escapeHtml((r.Kronologi || "").slice(0, 160)) + "</div>" + (r.TindakLanjut ? '<div class="text-sm" style="margin-top:2px;"><b>Tindak Lanjut:</b> ' + escapeHtml(r.TindakLanjut) + "</div>" : "") + (riwayat ? '<div class="text-sm" style="margin-top:2px;"><b>Surat:</b> ' + escapeHtml(r.JenisSuratTerbit || r.TingkatSP || "-") + (r.NomorSurat ? ' · No. <span class="mono">' + escapeHtml(r.NomorSurat) + "</span>" : "") + (r.TanggalSurat ? " · " + fmtDate(r.TanggalSurat) : "") + (r.DokumenSuratURL ? ' · <a href="' + escapeHtml(r.DokumenSuratURL) + '" target="_blank" rel="noopener">Lihat PDF</a>' : "") + "</div>" : "") + spTingkatBadge_(r.TingkatSP) + "</div>").join("") + "</div>";
   if (riwayat) return;
   runServer("getRekomendasiSP", [ employeeId ], function(res) {
    const d = res.data || {};
    const el = document.getElementById("spRekomendasi");
    if (!el) return;
    el.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;">' + '<div><div class="text-sm fw-600" style="margin-bottom:2px;"><i class="bi bi-info-circle"></i> Rekomendasi Sistem: ' + escapeHtml(d.rekomendasi || "-") + "</div>" + '<div class="text-sm text-secondary">' + escapeHtml(d.alasan || "") + "</div></div>" + '<button class="btn-primary-custom" id="btnTerbitkanSuratTindakan" style="height:34px;padding:0 14px;white-space:nowrap;"><i class="bi bi-file-earmark-text"></i> Terbitkan Surat Tindakan</button>' + "</div>";
    document.getElementById("btnTerbitkanSuratTindakan").onclick = () => openTerbitkanSuratTindakan(employeeId, d.rekomendasi, records);
   }, {
    silent: true
   });
  }
 }
 window.__muatUlangDisiplin = function() {
  if (document.getElementById("listKaryawanSP")) {
   document.getElementById("detailSP").innerHTML = emptyState("Pilih karyawan untuk melihat data");
   loadDisiplinData();
  }
 };
 loadDisiplinData();
 wireSyncButton("btnSyncDisiplin", SHEET_NAMES.SP, loadDisiplinData);
}

function openTerbitkanSuratTindakan(employeeId, rekomendasi, records) {
 if (!rekomendasi) {
  showToast("error", "Rekomendasi sistem belum tersedia untuk karyawan ini.");
  return;
 }
 const jenisSurat = rekomendasi.indexOf("PHK") === 0 ? "Surat Pemutusan Hubungan Kerja (PHK)" : rekomendasi;
 const terakhir = records && records.length ? records[records.length - 1] : null;
 const isiSurat = terakhir ? 'Sehubungan dengan catatan pelanggaran "' + terakhir.JenisPelanggaran + '" pada tanggal ' + fmtDate(terakhir.TanggalKejadian) + ":\n\n" + (terakhir.Kronologi || "") + "\n\n" + "Maka perusahaan menerbitkan tindak lanjut berupa: " + jenisSurat + "." + (terakhir.TindakLanjut ? " (" + terakhir.TindakLanjut + ")" : "") : "Surat ini diterbitkan sebagai tindak lanjut atas rekomendasi sistem (" + jenisSurat + ") berdasarkan riwayat pelanggaran karyawan yang bersangkutan.";
 runServer("getKaryawanIdNameMap", [], function(res) {
  const daftarKaryawan = res.data || [];
  const cocok = daftarKaryawan.find(k => stdSamaIdKlien_(k.EmployeeID, employeeId));
  const namaTerdeteksi = cocok ? cocok.NamaLengkap || "" : "";
  const optionsHtml = daftarKaryawan.map(function(k) {
   const optValue = k.EmployeeID + " - " + (k.NamaLengkap || "(tanpa nama)");
   const isSelected = cocok && k === cocok;
   return '<option value="' + escapeHtml(optValue) + '"' + (isSelected ? " selected" : "") + ">" + escapeHtml(optValue) + "</option>";
  }).join("");
  openModal("Terbitkan Surat Tindakan", '<p class="text-sm text-secondary">Sistem akan menerbitkan <b>' + escapeHtml(jenisSurat) + "</b> untuk karyawan ini sesuai Rekomendasi Sistem, lalu menyimpannya sebagai PDF — catatan penerbitan ini otomatis muncul juga di riwayat halaman Generator Surat.</p>" + '<div class="field-group" style="background:var(--surface-canvas);border-radius:8px;padding:10px 12px;">' + '<div class="text-sm"><b>EmployeeID Terdeteksi Otomatis:</b> ' + escapeHtml(String(employeeId || "-")) + "</div>" + '<div class="text-sm"><b>Nama Karyawan:</b> ' + (namaTerdeteksi ? escapeHtml(namaTerdeteksi) : '<span class="text-tertiary">Tidak terdeteksi otomatis — silakan pilih manual di bawah</span>') + "</div>" + "</div>" + '<div class="field-group"><label class="field-label">Karyawan Tujuan Surat' + (cocok ? "" : ' <span class="req">*</span>') + ' <span class="text-tertiary" style="font-weight:400;">(bisa dipilih/diubah manual)</span></label>' + '<select class="field-select" id="f_karyawanTujuanSurat">' + (cocok ? "" : '<option value="">— Pilih karyawan —</option>') + optionsHtml + "</select>" + "</div>" + '<div class="field-group"><label class="field-label">Isi Surat (bisa disunting sebelum diterbitkan)</label><textarea class="field-textarea" id="f_isiSuratTindakan" style="min-height:160px;">' + escapeHtml(isiSurat) + "</textarea></div>", '<button class="btn-outline-custom" onclick="closeModal()">Batal</button>' + '<button class="btn-primary-custom" id="btnKonfirmasiTerbitkanSurat">Ya, Terbitkan</button>');
  document.getElementById("btnKonfirmasiTerbitkanSurat").onclick = function() {
   const targetEmployeeId = val("f_karyawanTujuanSurat").split(" - ")[0];
   if (!targetEmployeeId) {
    showToast("error", "Pilih dulu karyawan tujuan surat.");
    return;
   }
   const btn = this;
   btn.disabled = true;
   btn.innerHTML = '<span class="spinner-border spinner-border-sm"></span> Menerbitkan...';
   runServer("generateSurat", [ jenisSurat, targetEmployeeId, {
    isi: val("f_isiSuratTindakan")
   } ], function(res) {
    closeModal();
    showToast("success", "Surat " + jenisSurat + " berhasil diterbitkan (Nomor: " + (res.data && res.data.nomorSurat) + ") dan otomatis masuk ke riwayat Generator Surat.");
    const pageSurat = document.getElementById("page-surat");
    if (pageSurat) pageSurat.dataset.reload = "true";
    if (window.__muatUlangDisiplin) window.__muatUlangDisiplin();
    if (res.data && res.data.fileUrl) window.open(res.data.fileUrl, "_blank");
   }, {
    onError: function() {
     btn.disabled = false;
     btn.innerHTML = "Ya, Terbitkan";
    }
   });
  };
 }, {
  silent: true
 });
}

function openSPForm() {
 runServer("getKaryawanIdNameMap", [], function(res) {
  const karyawan = res.data || [];
  const body = '<div class="field-grid-2">' + selectField("Karyawan", "f_EmployeeID", karyawan.map(k => k.EmployeeID + " - " + k.NamaLengkap), "") + field("Tanggal Kejadian", "f_TglKejadian", "", true, "date") + field("Jenis Pelanggaran", "f_JenisPelanggaran", "", true) + selectField("Tingkat SP", "f_TingkatSP", [ "1", "2", "3" ], "1") + "</div>" + textareaField("Kronologi", "f_Kronologi", "") + textareaField("Tindak Lanjut", "f_TindakLanjut", "");
  openSlideover("Catat Pelanggaran Baru", body, '<button class="btn-outline-custom" onclick="closeSlideover()">Batal</button>' + '<button class="btn-primary-custom" id="btnSaveSP">Simpan</button>');
  document.getElementById("btnSaveSP").onclick = function() {
   const empSel = val("f_EmployeeID").split(" - ")[0];
   const payload = {
    EmployeeID: empSel,
    TanggalKejadian: val("f_TglKejadian"),
    JenisPelanggaran: val("f_JenisPelanggaran"),
    TingkatSP: val("f_TingkatSP"),
    Kronologi: val("f_Kronologi"),
    TindakLanjut: val("f_TindakLanjut")
   };
   runServer("addRecord", [ SHEET_NAMES.SP, payload ], function() {
    showToast("success", "Data pelanggaran berhasil disimpan");
    closeSlideover();
    document.getElementById("page-disiplin").dataset.reload = "true";
    navigateTo("disiplin");
   });
  };
 }, {
  silent: true
 });
}

const PAYROLL_TABS = [ "Pesangon PKWTT", "Kompensasi PKWT", "BPJS Ketenagakerjaan", "BPJS Kesehatan", "PPh21" ];

function renderPayroll(container) {
 container.innerHTML = '<div class="page-header"><h2>Kalkulator Payroll</h2><div class="page-header-actions">' + syncButtonHtml("btnSyncPayroll") + "</div></div>" + '<div class="tabs-underline">' + PAYROLL_TABS.map((t, i) => '<div class="tab-item' + (i === 0 ? " active" : "") + '" data-ptab="' + i + '">' + t + "</div>").join("") + "</div>" + '<div class="grid-2">' + '<div class="card-panel"><div class="field-group"><label class="field-label">Pilih Karyawan</label><select class="field-select" id="pKaryawan"><option value="">(Umum, tanpa memilih karyawan)</option></select></div>' + '<div class="field-group"><label class="field-label">Masa Kerja (Tahun)</label><input class="field-input" id="pMasaKerja" type="number" value="2"></div>' + '<div class="field-group"><label class="field-label">Upah/Gaji</label><input class="field-input" id="pUpah" type="number" value="5000000"></div>' + '<div class="field-group" id="pAlasanWrap"><label class="field-label">Alasan PHK</label><select class="field-select" id="pAlasan">' + "<option>Efisiensi/Penutupan Perusahaan Rugi</option>" + "<option>Perusahaan Pailit</option>" + "<option>Karyawan Meninggal Dunia</option>" + "<option>Pensiun</option>" + "<option>PHK karena Kesalahan Berat/Pelanggaran</option>" + "<option>Perusahaan Merger/Pengambilalihan (karyawan menolak)</option>" + "</select></div>" + '<button class="btn-primary-custom btn-full" id="btnHitung">Hitung</button></div>' + '<div class="card-panel" id="payrollResult">' + emptyState("Hasil perhitungan akan tampil di sini") + "</div>" + "</div>" + '<p class="disclaimer-note">Formula bersifat referensi dan perlu diverifikasi terhadap regulasi terbaru sebelum digunakan untuk payroll resmi.</p>' + '<div class="card-panel" style="margin-top:16px;"><div class="card-panel-header"><h3>Riwayat Perhitungan</h3></div><div id="payrollRiwayat"></div></div>';
 function loadPayrollKaryawanOptions() {
  runServer("getKaryawanIdNameMap", [], function(res) {
   const sel = document.getElementById("pKaryawan");
   const opts = (res.data || []).map(k => '<option value="' + k.EmployeeID + '">' + k.EmployeeID + " - " + escapeHtml(k.NamaLengkap) + "</option>").join("");
   sel.innerHTML = '<option value="">(Umum, tanpa memilih karyawan)</option>' + opts;
  }, {
   silent: true
  });
 }
 loadPayrollKaryawanOptions();
 let activeTab = 0;
 container.querySelectorAll("[data-ptab]").forEach(t => t.onclick = function() {
  container.querySelectorAll("[data-ptab]").forEach(x => x.classList.remove("active"));
  this.classList.add("active");
  activeTab = Number(this.dataset.ptab);
  document.getElementById("pAlasanWrap").style.display = activeTab === 0 ? "block" : "none";
 });
 document.getElementById("btnHitung").onclick = function() {
  const masaKerja = Number(document.getElementById("pMasaKerja").value) || 0;
  const upah = Number(document.getElementById("pUpah").value) || 0;
  const fnMap = [ "hitungPesangonPKWTT", "hitungKompensasiPKWT", "hitungBPJSKetenagakerjaan", "hitungBPJSKesehatan", "hitungPPh21" ];
  const argsMap = [ [ masaKerja, upah, val("pAlasan") ], [ masaKerja * 12, upah ], [ upah, 2 ], [ upah, 2 ], [ upah, "K/0" ] ];
  runServer(fnMap[activeTab], argsMap[activeTab], function(res) {
   const d = res.data || {};
   let rowsHtml = "", totalVal = 0, jenisPerhitungan = PAYROLL_TABS[activeTab];
   if (activeTab === 0) {
    rowsHtml = payrollRow("Uang Pesangon", d.bulanPesangon + " bulan x upah x " + d.faktor, d.uangPesangon) + payrollRow("Uang Penghargaan Masa Kerja", d.bulanPenghargaan + " bulan x upah", d.uangPenghargaan) + payrollRow("Uang Penggantian Hak", "15% x (pesangon + penghargaan)", d.uangPenggantianHak);
    totalVal = d.total;
   } else if (activeTab === 1) {
    rowsHtml = payrollRow("Kompensasi PKWT", "(masa kerja bulan / 12) x upah", d.kompensasi);
    totalVal = d.kompensasi;
   } else if (activeTab === 2) {
    const r = d.rincian || {};
    [ "JHT", "JKK", "JKM", "JP" ].forEach(k => {
     if (r[k]) rowsHtml += payrollRow(k + " (Perusahaan)", "-", r[k].perusahaan) + (r[k].karyawan ? payrollRow(k + " (Karyawan)", "-", r[k].karyawan) : "");
    });
    totalVal = d.total;
   } else if (activeTab === 3) {
    rowsHtml = payrollRow("Iuran Perusahaan (4%)", "-", d.perusahaan) + payrollRow("Iuran Karyawan (1%)", "-", d.karyawan);
    totalVal = d.total;
   } else {
    rowsHtml = payrollRow("Kategori TER", d.kategori, 0).replace(/Rp\s0/, "-") + payrollRow("Tarif Efektif", (d.tarifEfektif * 100).toFixed(2) + "%", 0).replace(/Rp\s0/, "-") + payrollRow("PPh 21 Terutang", "Upah Bruto x Tarif Efektif", d.pph21);
    totalVal = d.pph21;
   }
   document.getElementById("payrollResult").innerHTML = '<div class="table-wrap"><table class="data-table"><thead><tr><th>Komponen</th><th>Formula</th><th style="text-align:right;">Nilai</th></tr></thead><tbody>' + rowsHtml + '<tr style="font-weight:700;border-top:2px solid var(--border-dark);"><td colspan="2">Total</td><td class="mono" style="text-align:right;">' + fmtCurrency(totalVal) + "</td></tr></tbody></table></div>" + '<button class="btn-outline-custom" id="btnSimpanRiwayat" style="margin-top:10px;">Simpan ke Riwayat</button>';
   document.getElementById("btnSimpanRiwayat").onclick = function() {
    const empId = val("pKaryawan") || "(umum)";
    runServer("simpanRiwayatPayroll", [ empId, jenisPerhitungan, d, totalVal ], function() {
     showToast("success", "Riwayat perhitungan disimpan");
     loadRiwayatPayroll();
    });
   };
  });
 };
 let riwayatTable = mountPagedTable({
  containerEl: document.getElementById("payrollRiwayat"),
  sheetName: SHEET_NAMES.PAYROLL_HISTORY,
  loadingMessage: "Memuat riwayat perhitungan...",
  emptyMessage: "Belum ada riwayat perhitungan",
  columns: [ {
   label: "Karyawan",
   key: "EmployeeID"
  }, {
   label: "Jenis",
   key: "JenisPerhitungan"
  }, {
   label: "Tanggal Hitung",
   key: "TanggalHitung",
   render: r => fmtDate(r.TanggalHitung)
  }, {
   label: "Total",
   key: "Total",
   render: r => fmtCurrency(r.Total)
  } ]
 });
 function loadRiwayatPayroll() {
  riwayatTable.reload();
 }
 wireSyncButton("btnSyncPayroll", [ SHEET_NAMES.KARYAWAN, SHEET_NAMES.PAYROLL_HISTORY ], function() {
  loadPayrollKaryawanOptions();
  loadRiwayatPayroll();
 });
}

function payrollRow(label, formula, nilai) {
 return "<tr><td>" + escapeHtml(label) + '</td><td class="mono text-sm">' + escapeHtml(String(formula)) + '</td><td class="mono" style="text-align:right;">' + fmtCurrency(nilai) + "</td></tr>";
}

const SURAT_TEMPLATES = [ "SP1", "SP2", "SP3", "Paklaring", "Surat Keterangan Kerja", "Kontrak", "Promosi", "Mutasi", "Demosi" ];

function renderSurat(container) {
 container.innerHTML = '<div class="page-header"><h2>Generator Surat</h2><div class="page-header-actions">' + syncButtonHtml("btnSyncSurat") + "</div></div>" + '<div class="card-panel" style="margin-bottom:16px;"><div class="card-panel-header"><h3>Upload Form Surat</h3></div>' + '<p class="disclaimer-note">Punya form/surat siap pakai buatan sendiri (PDF atau hasil scan JPG/PNG)? Unggah di sini dan beri nama jenis suratnya — form ini akan muncul sebagai kartu tambahan di bawah, dan bisa langsung dipakai menerbitkan surat resmi (dapat Nomor Surat & tercatat di Riwayat Surat Terbit) persis seperti jenis surat baku di bawahnya.</p>' + '<div class="field-grid-2">' + field("Nama Jenis Surat", "f_namaFormSurat", "") + "<div>" + '<label class="field-label">File Form Surat (PDF/JPG/PNG)</label>' + '<div class="dropzone" id="dropzoneFormSurat" style="cursor:pointer;">' + '<div id="previewFormSurat"><i class="bi bi-file-earmark-arrow-up" style="font-size:20px;"></i></div>' + "<div>Klik untuk pilih file</div>" + "</div>" + '<input type="file" id="inputFormSurat" accept=".pdf,image/jpeg,image/png" class="d-none">' + "</div>" + "</div>" + '<button class="btn-primary-custom" id="btnUploadFormSurat" style="margin-top:10px;" disabled>Unggah Form Surat</button>' + "</div>" + '<div class="grid-3" id="templateGrid">' + SURAT_TEMPLATES.map(t => '<div class="card-panel" data-tpl="' + t + '" style="cursor:pointer;text-align:center;padding:24px 12px;"><i class="bi bi-file-earmark-text" style="font-size:24px;"></i><div style="margin-top:8px;">' + t + "</div></div>").join("") + "</div>" + '<div id="templateUploadGrid" class="grid-3" style="margin-top:12px;"></div>' + '<div class="section-title" style="margin-top:20px;">Riwayat Surat Terbit</div>' + '<p class="text-sm text-secondary" style="margin-top:-6px;">Termasuk surat yang diterbitkan lewat tombol "Terbitkan Surat Tindakan" di halaman Disiplin/SP — tersinkron otomatis ke sini, tidak perlu dicatat ulang.</p>' + '<div id="riwayatSuratTable"></div>';
 container.querySelectorAll("[data-tpl]").forEach(el => el.onclick = () => openSuratWizard(el.dataset.tpl));
 let fileFormSuratDipilih_ = null;
 document.getElementById("dropzoneFormSurat").onclick = function() {
  document.getElementById("inputFormSurat").click();
 };
 document.getElementById("inputFormSurat").onchange = function(e) {
  const file = e.target.files[0];
  if (!file) return;
  const mimeDiizinkan = [ "application/pdf", "image/png", "image/jpeg" ];
  if (mimeDiizinkan.indexOf(file.type) === -1) {
   showToast("error", "Format file tidak didukung. Gunakan PDF atau gambar (JPG/PNG).");
   return;
  }
  fileFormSuratDipilih_ = file;
  document.getElementById("previewFormSurat").innerHTML = '<i class="bi bi-file-earmark-check" style="font-size:20px;"></i>';
  document.getElementById("previewFormSurat").nextElementSibling.textContent = "Terpilih: " + file.name;
  document.getElementById("btnUploadFormSurat").disabled = false;
 };
 document.getElementById("btnUploadFormSurat").onclick = function() {
  const nama = val("f_namaFormSurat").trim();
  if (!nama) {
   showToast("error", "Nama jenis surat wajib diisi.");
   return;
  }
  if (!fileFormSuratDipilih_) {
   showToast("error", "Pilih file form surat terlebih dahulu.");
   return;
  }
  const file = fileFormSuratDipilih_;
  const reader = new FileReader;
  const btn = this;
  btn.disabled = true;
  btn.innerHTML = "Mengunggah...";
  reader.onload = function(ev) {
   const base64 = ev.target.result.split(",")[1];
   runServer("simpanFormSuratUpload", [ nama, base64, file.name, file.type ], function() {
    showToast("success", 'Form surat "' + nama + '" berhasil diunggah dan siap dipakai.');
    btn.innerHTML = "Unggah Form Surat";
    btn.disabled = true;
    document.getElementById("f_namaFormSurat").value = "";
    document.getElementById("previewFormSurat").innerHTML = '<i class="bi bi-file-earmark-arrow-up" style="font-size:20px;"></i>';
    document.getElementById("previewFormSurat").nextElementSibling.textContent = "Klik untuk pilih file";
    fileFormSuratDipilih_ = null;
    loadTemplateUploadGrid();
   }, {
    onError: function() {
     btn.disabled = false;
     btn.innerHTML = "Unggah Form Surat";
    }
   });
  };
  reader.readAsDataURL(file);
 };
 function loadTemplateUploadGrid() {
  runServer("getFormSuratUploadList", [], function(res) {
   const list = res.data || [];
   const gridEl = document.getElementById("templateUploadGrid");
   if (!list.length) {
    gridEl.innerHTML = "";
    return;
   }
   gridEl.innerHTML = list.map(t => '<div class="card-panel" style="cursor:pointer;text-align:center;padding:24px 12px;position:relative;" data-tplupload="' + escapeHtml(t.ID) + '" data-tplnama="' + escapeHtml(t.Nama) + '">' + '<button type="button" class="btn-icon" data-hapustplupload="' + escapeHtml(t.ID) + '" style="position:absolute;top:4px;right:4px;" title="Hapus form surat ini"><i class="bi bi-x-lg"></i></button>' + '<i class="bi bi-file-earmark-richtext" style="font-size:24px;"></i><div style="margin-top:8px;">' + escapeHtml(t.Nama) + "</div>" + '<div class="text-sm text-tertiary" style="margin-top:2px;">Form Unggahan</div>' + "</div>").join("");
   gridEl.querySelectorAll("[data-tplupload]").forEach(el => el.onclick = function(e) {
    if (e.target.closest("[data-hapustplupload]")) return;
    openSuratWizardUpload(this.dataset.tplupload, this.dataset.tplnama);
   });
   gridEl.querySelectorAll("[data-hapustplupload]").forEach(el => el.onclick = function(e) {
    e.stopPropagation();
    if (!confirm("Hapus form surat ini? Surat yang sudah pernah diterbitkan dari form ini tidak ikut terhapus.")) return;
    runServer("hapusFormSuratUpload", [ this.dataset.hapustplupload ], function() {
     showToast("success", "Form surat berhasil dihapus.");
     loadTemplateUploadGrid();
    });
   });
  }, {
   silent: true
  });
 }
 loadTemplateUploadGrid();
 let karyawanMapSurat = {};
 let riwayatSuratTable;
 function loadRiwayatSurat() {
  runServer("getKaryawanIdNameMap", [], function(res) {
   karyawanMapSurat = {};
   (res.data || []).forEach(k => {
    karyawanMapSurat[k.EmployeeID] = k.NamaLengkap;
   });
   if (!riwayatSuratTable) {
    mountRiwayatSuratTable();
    return;
   }
   riwayatSuratTable.reload();
  }, {
   silent: true,
   onError: function() {
    if (!riwayatSuratTable) mountRiwayatSuratTable(); else riwayatSuratTable.reload();
   }
  });
 }
 function mountRiwayatSuratTable() {
  riwayatSuratTable = mountPagedTable({
   containerEl: document.getElementById("riwayatSuratTable"),
   sheetName: SHEET_NAMES.SURAT,
   loadingMessage: "Memuat riwayat surat...",
   emptyMessage: "Belum ada surat yang diterbitkan",
   reverse: true,
   columns: [ {
    label: "Nomor Surat",
    key: "NomorSurat"
   }, {
    label: "Jenis Surat",
    key: "JenisSurat"
   }, {
    label: "Karyawan",
    key: "EmployeeID",
    render: r => escapeHtml(karyawanMapSurat[r.EmployeeID] || r.EmployeeID)
   }, {
    label: "Tanggal Terbit",
    key: "TanggalTerbit",
    render: r => fmtDate(r.TanggalTerbit)
   }, {
    label: "Diterbitkan Oleh",
    key: "DibuatOleh"
   }, {
    label: "Aksi",
    key: "ID",
    render: r => r.FileURL ? '<a class="btn-outline-custom" href="' + escapeHtml(r.FileURL) + '" target="_blank" style="height:32px;padding:0 12px;display:inline-flex;align-items:center;text-decoration:none;">Lihat/Unduh PDF</a>' : "-"
   } ]
  });
 }
 loadRiwayatSurat();
 wireSyncButton("btnSyncSurat", SHEET_NAMES.SURAT, loadRiwayatSurat);
}

function openSuratWizard(jenisSurat) {
 if (jenisSurat === "Paklaring") return openPaklaringWizard();
 runServer("getKaryawanIdNameMap", [], function(res) {
  const karyawan = res.data || [];
  const body = selectField("Pilih Karyawan", "f_suratEmp", karyawan.map(k => k.EmployeeID + " - " + k.NamaLengkap), "");
  openModal("Generator Surat — " + jenisSurat, body, '<button class="btn-outline-custom" onclick="closeModal()">Batal</button>' + '<button class="btn-primary-custom" id="btnGenerateSurat">Terbitkan & Simpan PDF</button>');
  document.getElementById("btnGenerateSurat").onclick = function() {
   const empId = val("f_suratEmp").split(" - ")[0];
   if (!empId) {
    showToast("error", "Pilih karyawan terlebih dahulu.");
    return;
   }
   const btn = this;
   btn.disabled = true;
   btn.innerHTML = "Memproses...";
   runServer("generateSurat", [ jenisSurat, empId, {} ], function(res2) {
    showToast("success", "Surat berhasil diterbitkan.");
    closeModal();
    simpanPdfDenganDialogSimpan_(res2.data, jenisSurat);
    const pageSurat = document.getElementById("page-surat");
    if (pageSurat) {
     pageSurat.dataset.reload = "true";
     if (STATE.currentAdminPage === "surat") navigateTo("surat");
    }
   }, {
    onError: function() {
     btn.disabled = false;
     btn.innerHTML = "Terbitkan & Simpan PDF";
    }
   });
  };
 }, {
  silent: true
 });
}

function openPaklaringWizard() {
 runServer("getDaftarResign", [], function(res) {
  const list = res.data || [];
  if (!list.length) {
   openModal("Generator Surat — Paklaring", emptyState("Belum ada karyawan resign.") + '<p class="text-sm text-secondary" style="margin-top:10px;">Karyawan otomatis masuk daftar ini (sheet <b>KaryawanResign</b>) bila <b>Tanggal Resign</b> atau <b>Status Karyawan</b> (resign/keluar/PHK/pensiun) diisi di Data Karyawan, atau ada kode <b>OUT</b> di Absensi & Cuti.</p>', '<button class="btn-primary-custom" onclick="closeModal()">Tutup</button>');
   return;
  }
  const opsi = list.map((r, i) => '<option value="' + i + '">' + escapeHtml(r.EmployeeID + " - " + (r.NamaLengkap || "-") + (r.TanggalResign ? " (keluar " + r.TanggalResign + ")" : "") + (r.NomorPaklaring ? " — sudah terbit" : "")) + "</option>").join("");
  openModal("Generator Surat — Paklaring", '<div class="field-group"><label class="field-label">Karyawan Resign</label><select class="field-select" id="f_paklaringIdx">' + opsi + "</select>" + '<p class="text-sm text-secondary" style="margin:6px 0 0;">Daftar diambil otomatis dari sheet <b>KaryawanResign</b> (' + list.length + " karyawan).</p></div>" + '<div id="paklaringInfo" class="card-panel" style="background:var(--surface-canvas);margin-bottom:12px;"></div>' + '<div class="field-group"><label class="field-label">Isi Surat (boleh diedit)</label><textarea class="field-textarea" id="f_paklaringIsi" rows="8"></textarea></div>', '<button class="btn-outline-custom" onclick="closeModal()">Batal</button><button class="btn-primary-custom" id="btnGenerateSurat">Terbitkan & Simpan PDF</button>');
  function tampilkan() {
   const r = list[Number(val("f_paklaringIdx"))] || {};
   document.getElementById("paklaringInfo").innerHTML = '<div class="field-grid-2 text-sm">' + '<div><div class="field-label">Tanggal Masuk</div><div class="fw-600">' + escapeHtml(r.TanggalMasuk || "-") + "</div></div>" + '<div><div class="field-label">Tanggal Keluar</div><div class="fw-600">' + escapeHtml(r.TanggalResign || "-") + "</div></div>" + '<div><div class="field-label">Masa Kerja</div><div class="fw-600">' + escapeHtml(r.MasaKerja || "-") + "</div></div>" + '<div><div class="field-label">Jabatan / Divisi</div><div class="fw-600">' + escapeHtml([ r.Jabatan, r.Divisi ].filter(Boolean).join(" / ") || "-") + "</div></div>" + "</div>" + '<div class="text-sm text-secondary" style="margin-top:6px;">Sumber: ' + escapeHtml(r.Sumber || "-") + (r.NomorPaklaring ? " · Paklaring terakhir: <b>" + escapeHtml(r.NomorPaklaring) + "</b> (" + escapeHtml(r.TanggalPaklaring || "") + ")" : "") + "</div>";
   document.getElementById("f_paklaringIsi").value = r.isiPaklaring || "";
  }
  document.getElementById("f_paklaringIdx").onchange = tampilkan;
  tampilkan();
  document.getElementById("btnGenerateSurat").onclick = function() {
   const r = list[Number(val("f_paklaringIdx"))];
   if (!r) {
    showToast("error", "Pilih karyawan terlebih dahulu.");
    return;
   }
   const btn = this;
   btn.disabled = true;
   btn.innerHTML = "Memproses...";
   runServer("generateSurat", [ "Paklaring", r.EmployeeID, {
    isi: val("f_paklaringIsi")
   } ], function(res2) {
    showToast("success", "Surat Paklaring berhasil diterbitkan & dicatat di sheet KaryawanResign.");
    closeModal();
    simpanPdfDenganDialogSimpan_(res2.data, "Paklaring");
    const pageSurat = document.getElementById("page-surat");
    if (pageSurat) {
     pageSurat.dataset.reload = "true";
     if (STATE.currentAdminPage === "surat") navigateTo("surat");
    }
   }, {
    onError: function() {
     btn.disabled = false;
     btn.innerHTML = "Terbitkan & Simpan PDF";
    }
   });
  };
 }, {
  silent: true
 });
}

function openSuratWizardUpload(templateId, namaJenisSurat) {
 runServer("getKaryawanIdNameMap", [], function(res) {
  const karyawan = res.data || [];
  const body = selectField("Pilih Karyawan", "f_suratEmpUpload", karyawan.map(k => k.EmployeeID + " - " + k.NamaLengkap), "");
  openModal("Generator Surat — " + namaJenisSurat, body, '<button class="btn-outline-custom" onclick="closeModal()">Batal</button>' + '<button class="btn-primary-custom" id="btnGenerateSuratUpload">Terbitkan & Simpan PDF</button>');
  document.getElementById("btnGenerateSuratUpload").onclick = function() {
   const empId = val("f_suratEmpUpload").split(" - ")[0];
   if (!empId) {
    showToast("error", "Pilih karyawan terlebih dahulu.");
    return;
   }
   const btn = this;
   btn.disabled = true;
   btn.innerHTML = "Memproses...";
   runServer("terbitkanSuratDariUpload", [ templateId, empId ], function(res2) {
    showToast("success", "Surat berhasil diterbitkan.");
    closeModal();
    simpanPdfDenganDialogSimpan_(res2.data, namaJenisSurat);
    const pageSurat = document.getElementById("page-surat");
    if (pageSurat) {
     pageSurat.dataset.reload = "true";
     if (STATE.currentAdminPage === "surat") navigateTo("surat");
    }
   }, {
    onError: function() {
     btn.disabled = false;
     btn.innerHTML = "Terbitkan & Simpan PDF";
    }
   });
  };
 }, {
  silent: true
 });
}

async function simpanPdfDenganDialogSimpan_(data, namaUntukFile) {
 if (!data || !data.pdfBase64) return;
 try {
  const byteChars = atob(data.pdfBase64);
  const byteArray = new Uint8Array(byteChars.length);
  for (let i = 0; i < byteChars.length; i++) byteArray[i] = byteChars.charCodeAt(i);
  const blob = new Blob([ byteArray ], {
   type: "application/pdf"
  });
  const namaFile = (data.nomorSurat ? data.nomorSurat.replace(/\//g, "-") : namaUntukFile || "Surat") + ".pdf";
  if (window.showSaveFilePicker) {
   const handle = await window.showSaveFilePicker({
    suggestedName: namaFile,
    types: [ {
     description: "Dokumen PDF",
     accept: {
      "application/pdf": [ ".pdf" ]
     }
    } ]
   });
   const writable = await handle.createWritable();
   await writable.write(blob);
   await writable.close();
  } else {
   const url = URL.createObjectURL(blob);
   const a = document.createElement("a");
   a.href = url;
   a.download = namaFile;
   document.body.appendChild(a);
   a.click();
   document.body.removeChild(a);
   setTimeout(() => URL.revokeObjectURL(url), 4e3);
  }
 } catch (e) {
  if (e && e.name !== "AbortError") {
   showToast("error", "Surat sudah tersimpan di Drive, tapi gagal diunduh ke perangkat: " + e.message);
  }
 }
}

const TARGET_IMPORT_FIELD_OPTIONS_ = [ {
 value: "TipeTarget",
 label: "Tipe Target"
}, {
 value: "DivisiAtauEmployeeID",
 label: "Divisi/Individu"
}, {
 value: "NamaTarget",
 label: "Nama Target"
}, {
 value: "Periode",
 label: "Periode"
}, {
 value: "Target",
 label: "Target"
}, {
 value: "Pencapaian",
 label: "Pencapaian"
}, {
 value: "Tenggat",
 label: "Tenggat/Deadline"
}, {
 value: "CatatanEvaluasi",
 label: "Catatan Evaluasi"
} ];

const TARGET_FIXED_FIELDS_ = [ "ID", "TipeTarget", "DivisiAtauEmployeeID", "NamaTarget", "Periode", "Target", "Pencapaian", "Persentase", "Tenggat", "CatatanEvaluasi" ];

function guessTargetFieldForColumn_(headerText) {
 const norm = normalizeImportHeader(headerText);
 const found = TARGET_IMPORT_FIELD_OPTIONS_.find(function(o) {
  return normalizeImportHeader(o.label) === norm || normalizeImportHeader(o.value) === norm;
 });
 return found ? found.value : "";
}

function statusTarget_(r) {
 const persen = Number(r.Persentase) || 0;
 if (persen >= 100) return "Tercapai";
 if (r.Tenggat) {
  const tgl = new Date(r.Tenggat);
  if (!isNaN(tgl.getTime()) && tgl < new Date) return "Lewat Tenggat";
 }
 return "Berjalan";
}

function renderLaporan(container) {
 container.innerHTML = '<div class="page-header"><h2>Laporan & Target</h2><div class="page-header-actions">' + openSheetButtonHtml("btnBukaSheetTarget") + syncButtonHtml("btnSyncLaporan") + '<button class="btn-outline-custom" id="btnTemplateTarget"><i class="bi bi-file-earmark-arrow-down"></i> Download Template</button>' + '<button class="btn-outline-custom" id="btnImportTarget"><i class="bi bi-upload"></i> Import</button>' + '<input type="file" id="fileImportTarget" accept=".csv,.xlsx,.xls" style="display:none;">' + '<button class="btn-outline-custom" id="btnExportLaporan"><i class="bi bi-download"></i> Export</button>' + '<button class="btn-primary-custom" id="btnAddTarget"><i class="bi bi-plus-lg"></i> Input Target Baru</button>' + "</div></div>" + '<div class="grid-4" id="targetStatCards" style="margin-bottom:16px;"></div>' + '<div class="grid-2" style="margin-bottom:16px;align-items:start;">' + '<div class="card-panel"><div class="card-panel-header"><h3>Progres: Target vs Pencapaian</h3></div>' + '<div id="chartTargetProgresWrap"><canvas id="chartTargetProgres" height="220"></canvas></div>' + "</div>" + '<div class="card-panel"><div class="card-panel-header"><h3>Tenggat Terdekat</h3></div>' + '<div id="targetDeadlineList"></div>' + "</div>" + "</div>" + '<div class="section-title">Riwayat Target & Kinerja</div>' + '<div class="toolbar"><input class="field-input" id="searchLaporan" placeholder="Cari nama target/divisi..." style="min-width:220px;"></div>' + '<div id="laporanTable"></div>';
 document.getElementById("btnAddTarget").onclick = () => openTargetForm();
 wireOpenSheetButton("btnBukaSheetTarget", SHEET_NAMES.TARGET);
 document.getElementById("btnTemplateTarget").onclick = function() {
  if (typeof XLSX === "undefined") {
   showToast("error", "Pustaka pembuat file Excel belum termuat, muat ulang halaman.");
   return;
  }
  const aoa = [ TARGET_IMPORT_FIELD_OPTIONS_.map(o => o.label), [ "Individu", "Tim Marketing", "Jumlah Leads Bulanan", "Sep 2026", 100, 0, "30/09/2026", "" ] ];
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws["!cols"] = TARGET_IMPORT_FIELD_OPTIONS_.map(() => ({
   wch: 20
  }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Target Kinerja");
  try {
   XLSX.writeFile(wb, "Template_Target_Kinerja.xlsx");
   showToast("success", "Template berhasil diunduh.");
  } catch (err) {
   showToast("error", "Gagal membuat file template: " + err.message);
  }
 };
 document.getElementById("btnImportTarget").onclick = () => document.getElementById("fileImportTarget").click();
 document.getElementById("fileImportTarget").addEventListener("change", function(e) {
  const file = e.target.files[0];
  if (!file) return;
  if (typeof XLSX === "undefined") {
   showToast("error", "Pustaka pembaca file belum termuat, muat ulang halaman.");
   return;
  }
  const reader = new FileReader;
  reader.onload = function(evt) {
   try {
    const wb = XLSX.read(new Uint8Array(evt.target.result), {
     type: "array",
     cellDates: true
    });
    const sheet = wb.Sheets[wb.SheetNames[0]];
    const aoa = XLSX.utils.sheet_to_json(sheet, {
     header: 1,
     defval: "",
     raw: false
    });
    openImportTargetMapping(file.name, aoa, function() {
     document.getElementById("page-laporan").dataset.reload = "true";
     navigateTo("laporan");
    });
   } catch (err) {
    showToast("error", "Gagal membaca file: " + err.message);
   }
   e.target.value = "";
  };
  reader.readAsArrayBuffer(file);
 });
 document.getElementById("btnExportLaporan").onclick = function() {
  showToast("info", "Menyiapkan file export...");
  runServer("getTargetExportAll", [], function(res) {
   const rows = res.data && res.data.rows || [];
   if (!rows.length) {
    showToast("error", "Belum ada data target untuk diekspor.");
    return;
   }
   if (typeof XLSX === "undefined") {
    showToast("error", "Pustaka pembuat file Excel belum termuat, muat ulang halaman.");
    return;
   }
   const cols = Object.keys(rows[0]).filter(c => c !== "ID");
   const labelMap = {};
   TARGET_IMPORT_FIELD_OPTIONS_.forEach(o => labelMap[o.value] = o.label);
   const aoa = [ cols.map(c => labelMap[c] || c) ];
   rows.forEach(r => aoa.push(cols.map(c => r[c] != null ? r[c] : "")));
   const ws = XLSX.utils.aoa_to_sheet(aoa);
   ws["!cols"] = cols.map(() => ({
    wch: 20
   }));
   const wb = XLSX.utils.book_new();
   XLSX.utils.book_append_sheet(wb, ws, "Target Kinerja");
   try {
    XLSX.writeFile(wb, "laporan-target-" + (new Date).toISOString().slice(0, 10) + ".xlsx");
    showToast("success", rows.length + " data target berhasil diunduh.");
   } catch (err) {
    showToast("error", "Gagal membuat file export: " + err.message);
   }
  }, {
   onError: function() {
    showToast("error", "Gagal mengambil data untuk export.");
   }
  });
 };
 function loadTargetDashboard() {
  runServer("getTargetDashboardData", [], function(res) {
   const d = res.data || {};
   const s = d.summary || {};
   document.getElementById("targetStatCards").innerHTML = statCard("Total Target", s.totalTarget || 0) + statCard("Rata-rata Capaian", (s.rataRataPersentase || 0) + "%") + statCard("Tercapai", s.tercapai || 0) + statCard("Lewat Tenggat", s.lewatTenggat || 0);
   const chartData = d.chart || {
    labels: [],
    target: [],
    pencapaian: []
   };
   const chartWrap = document.getElementById("chartTargetProgresWrap");
   if (chartWrap && typeof Chart !== "undefined") {
    if (!chartData.labels.length) {
     chartWrap.innerHTML = emptyState("Belum ada data target untuk ditampilkan");
    } else {
     chartWrap.innerHTML = '<canvas id="chartTargetProgres" height="220"></canvas>';
     new Chart(document.getElementById("chartTargetProgres"), {
      type: "bar",
      data: {
       labels: chartData.labels,
       datasets: [ {
        label: "Target",
        data: chartData.target,
        backgroundColor: "#94A3B8"
       }, {
        label: "Pencapaian",
        data: chartData.pencapaian,
        backgroundColor: "#2563EB"
       } ]
      },
      options: {
       plugins: {
        legend: {
         display: true,
         position: "bottom"
        }
       },
       scales: {
        y: {
         beginAtZero: true
        }
       }
      }
     });
    }
   }
   const deadlineList = d.deadlineTerdekat || [];
   document.getElementById("targetDeadlineList").innerHTML = deadlineList.length ? deadlineList.map(t => '<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid var(--border-default);">' + '<div><div class="fw-600">' + escapeHtml(t.NamaTarget || "-") + '</div><div class="text-sm text-tertiary">' + escapeHtml(t.DivisiAtauEmployeeID || "-") + "</div></div>" + '<div class="text-sm text-secondary mono">' + fmtDate(t.Tenggat) + "</div>" + "</div>").join("") : emptyState("Tidak ada tenggat yang mendekat dalam waktu dekat");
  }, {
   silent: true,
   timeoutMs: 25e3,
   onError: function() {
    document.getElementById("targetStatCards").innerHTML = "";
    const chartWrap = document.getElementById("chartTargetProgresWrap");
    if (chartWrap) chartWrap.innerHTML = emptyState("Gagal memuat data target.", '<button class="btn-outline-custom" id="btnRetryTargetDash" style="margin-top:8px;">Coba Lagi</button>');
    document.getElementById("targetDeadlineList").innerHTML = "";
    const retryBtn = document.getElementById("btnRetryTargetDash");
    if (retryBtn) retryBtn.onclick = loadTargetDashboard;
   }
  });
 }
 loadTargetDashboard();
 const laporanTable = mountPagedTable({
  containerEl: document.getElementById("laporanTable"),
  sheetName: SHEET_NAMES.TARGET,
  searchInputEl: document.getElementById("searchLaporan"),
  searchKeys: [ "NamaTarget", "DivisiAtauEmployeeID" ],
  loadingMessage: "Memuat data target...",
  emptyMessage: "Belum ada data target",
  columns: [ {
   label: "Divisi/Individu",
   key: "DivisiAtauEmployeeID"
  }, {
   label: "Nama Target",
   key: "NamaTarget"
  }, {
   label: "Target",
   key: "Target"
  }, {
   label: "Pencapaian",
   key: "Pencapaian"
  }, {
   label: "Persentase",
   key: "Persentase",
   render: r => '<div class="progress-track" style="width:100px;"><div class="progress-fill" style="width:' + Math.min(r.Persentase || 0, 100) + '%"></div></div>'
  }, {
   label: "Tenggat",
   key: "Tenggat",
   render: r => r.Tenggat ? fmtDate(r.Tenggat) : "-"
  }, {
   label: "Status",
   key: "Status",
   render: r => badgeFor(statusTarget_(r))
  }, {
   label: "Aksi",
   key: "ID",
   render: r => actionIcons(r)
  } ],
  afterRender: function(rows) {
   container.querySelectorAll("[data-edit-id]").forEach(btn => btn.onclick = () => openTargetForm(rows.find(x => x.ID === btn.dataset.editId)));
   container.querySelectorAll("[data-del-id]").forEach(btn => btn.onclick = () => confirmDelete(SHEET_NAMES.TARGET, btn.dataset.delId, function() {
    laporanTable.reload();
    loadTargetDashboard();
   }));
  }
 });
 function loadLaporanData() {
  laporanTable.reload();
  loadTargetDashboard();
 }
 wireSyncButton("btnSyncLaporan", SHEET_NAMES.TARGET, loadLaporanData);
}

function openTargetForm(rec) {
 rec = rec || {};
 const isEdit = !!rec.ID;
 const existingCustomFields = Object.keys(rec).filter(k => TARGET_FIXED_FIELDS_.indexOf(k) === -1);
 const body = '<div class="field-grid-2">' + selectField("Tipe Target", "f_tipeTarget", [ "Individu", "Tim/Divisi", "Perusahaan" ], rec.TipeTarget || "Individu") + field("Divisi/Individu", "f_divTarget", rec.DivisiAtauEmployeeID, true) + field("Nama Target", "f_namaTarget", rec.NamaTarget, true) + field("Periode", "f_periodeTarget", rec.Periode) + field("Target", "f_nilaiTarget", rec.Target, true, "number") + field("Pencapaian", "f_pencapaianTarget", rec.Pencapaian || 0, false, "number") + field("Tenggat/Deadline", "f_tenggatTarget", rec.Tenggat, false, "date") + "</div>" + textareaField("Catatan Evaluasi", "f_catatanTarget", rec.CatatanEvaluasi) + '<div class="section-title">Kolom Isian Tambahan</div>' + '<div id="targetCustomFieldsContainer">' + existingCustomFields.map(h => asetCustomFieldRowHtml(h, rec[h], true)).join("") + "</div>" + '<button type="button" class="btn-outline-custom" id="btnTambahKolomTarget" style="margin-bottom:14px;"><i class="bi bi-plus-lg"></i> Tambah Kolom Isian</button>';
 openModal(isEdit ? "Ubah Target" : "Input Target Baru", body, '<button class="btn-outline-custom" onclick="closeModal()">Batal</button><button class="btn-primary-custom" id="btnSaveTarget">Simpan</button>');
 wireCustomFieldRemoveButtons_(document.getElementById("targetCustomFieldsContainer"));
 document.getElementById("btnTambahKolomTarget").onclick = function() {
  const wrap = document.getElementById("targetCustomFieldsContainer");
  const holder = document.createElement("div");
  holder.innerHTML = asetCustomFieldRowHtml("", "", false);
  wrap.appendChild(holder.firstElementChild);
  wireCustomFieldRemoveButtons_(wrap);
 };
 document.getElementById("btnSaveTarget").onclick = function() {
  const customFields = Array.from(document.querySelectorAll("#targetCustomFieldsContainer .custom-field-row")).map(function(row) {
   const headerInput = row.querySelector(".custom-field-header");
   const valueInput = row.querySelector(".custom-field-value");
   return {
    header: (headerInput.value || "").trim(),
    value: valueInput.value
   };
  }).filter(function(f) {
   return f.header;
  });
  const payload = {
   ID: rec.ID,
   TipeTarget: val("f_tipeTarget"),
   DivisiAtauEmployeeID: val("f_divTarget"),
   NamaTarget: val("f_namaTarget"),
   Periode: val("f_periodeTarget"),
   Target: val("f_nilaiTarget"),
   Pencapaian: val("f_pencapaianTarget"),
   Tenggat: val("f_tenggatTarget"),
   CatatanEvaluasi: val("f_catatanTarget")
  };
  if (!payload.DivisiAtauEmployeeID || !payload.NamaTarget || !payload.Target) {
   showToast("error", "Mohon lengkapi field wajib");
   return;
  }
  const btn = this;
  btn.disabled = true;
  btn.innerHTML = "Menyimpan...";
  runServer("saveTargetKinerja", [ payload, customFields ], function() {
   showToast("success", "Target berhasil disimpan");
   closeModal();
   document.getElementById("page-laporan").dataset.reload = "true";
   navigateTo("laporan");
  }, {
   onError: function() {
    btn.disabled = false;
    btn.innerHTML = "Simpan";
   }
  });
 };
}

function openImportTargetMapping(fileName, aoa, onImported) {
 const headerRow = (aoa[0] || []).map(function(h) {
  return String(h == null ? "" : h).trim();
 });
 const dataRows = aoa.slice(1).filter(function(row) {
  return row.some(function(c) {
   return String(c == null ? "" : c).trim() !== "";
  });
 });
 if (!headerRow.length || !dataRows.length) {
  showToast("error", "File tidak berisi data yang bisa dibaca (baris pertama harus header, baris berikutnya data).");
  return;
 }
 const optionsHtml = function(selected) {
  let html = '<option value="">-- Abaikan kolom ini --</option>';
  TARGET_IMPORT_FIELD_OPTIONS_.forEach(function(o) {
   html += '<option value="' + o.value + '"' + (o.value === selected ? " selected" : "") + ">" + o.label + "</option>";
  });
  html += '<option value="__custom__"' + (selected === "__custom__" ? " selected" : "") + ">+ Buat kolom baru (nama asli)</option>";
  return html;
 };
 const rowsHtml = headerRow.map(function(h, idx) {
  const guess = guessTargetFieldForColumn_(h) || (h ? "__custom__" : "");
  const contoh = dataRows[0] ? dataRows[0][idx] : "";
  return "<tr>" + '<td class="text-sm">' + escapeHtml(h || "(kolom " + (idx + 1) + ")") + "</td>" + '<td class="text-sm text-secondary">' + escapeHtml(String(contoh == null ? "" : contoh)) + "</td>" + '<td><select class="field-select import-target-col-map" data-col="' + idx + '" data-original="' + escapeHtml(h) + '">' + optionsHtml(guess) + "</select></td>" + "</tr>";
 }).join("");
 const body = '<p class="text-sm text-secondary">File: <b>' + escapeHtml(fileName) + "</b> — " + dataRows.length + " baris data terdeteksi. Cocokkan tiap kolom file ke field Target & Kinerja, atau biarkan jadi kolom baru.</p>" + '<div style="max-height:360px; overflow:auto;"><table class="data-table"><thead><tr><th>Kolom di File</th><th>Contoh Data</th><th>Dipetakan ke</th></tr></thead><tbody>' + rowsHtml + "</tbody></table></div>";
 openModal("Impor Target & Kinerja — Pemetaan Kolom", body, '<button class="btn-outline-custom" onclick="closeModal()">Batal</button>' + '<button class="btn-primary-custom" id="btnKonfirmasiImportTarget">Impor ' + dataRows.length + " Data</button>");
 document.getElementById("btnKonfirmasiImportTarget").onclick = function() {
  const selects = Array.from(document.querySelectorAll(".import-target-col-map"));
  const seen = {};
  const activeCols = [];
  selects.forEach(function(sel) {
   const chosen = sel.value;
   if (!chosen) return;
   const header = chosen === "__custom__" ? sel.dataset.original : chosen;
   if (!header || seen[header]) return;
   seen[header] = true;
   activeCols.push({
    col: parseInt(sel.dataset.col, 10),
    header: header
   });
  });
  if (!activeCols.some(function(t) {
   return t.header === "NamaTarget";
  })) {
   showToast("error", 'Minimal kolom "Nama Target" harus dipetakan.');
   return;
  }
  const records = dataRows.map(function(row) {
   const rec = {};
   activeCols.forEach(function(t) {
    rec[t.header] = row[t.col] != null ? row[t.col] : "";
   });
   return rec;
  });
  const btn = document.getElementById("btnKonfirmasiImportTarget");
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner-border spinner-border-sm"></span> Mengimpor...';
  runServer("importTargetBatch", [ records ], function(res) {
   closeModal();
   showToast("success", res.message || "Data target berhasil diimpor.");
   if (onImported) onImported();
  }, {
   onError: function() {
    btn.disabled = false;
    btn.innerHTML = "Impor " + dataRows.length + " Data";
   }
  });
 };
}

function renderHeadline(container) {
 container.innerHTML = '<div class="page-header"><h2>Dokumentasi Kegiatan HRD</h2><div class="page-header-actions">' + syncButtonHtml("btnSyncHeadline") + '<button class="btn-primary-custom" id="btnAddKegiatan"><i class="bi bi-plus-lg"></i> Tambah Kegiatan</button></div></div>' + '<div id="headlineFeed" class="grid-3"></div>';
 document.getElementById("btnAddKegiatan").onclick = () => openKegiatanForm();
 const headlineFeed = mountPagedCards({
  containerEl: document.getElementById("headlineFeed"),
  sheetName: SHEET_NAMES.HEADLINE,
  pageSize: 9,
  loadingMessage: "Memuat dokumentasi kegiatan...",
  emptyMessage: "Belum ada dokumentasi kegiatan",
  cardRenderer: rows => rows.map(r => '<div class="card-panel">' + (r.FotoURL ? '<img src="' + escapeHtml(r.FotoURL) + '" loading="lazy" decoding="async" ' + 'style="width:100%;height:120px;object-fit:cover;border-radius:8px;margin-bottom:10px;background:var(--surface-alt, #f1f1f1);" ' + "onerror=\"this.onerror=null;this.outerHTML='<div class=&quot;placeholder-box&quot; style=&quot;height:120px;margin-bottom:10px;&quot;></div>';\">" : '<div class="placeholder-box" style="height:120px;margin-bottom:10px;"></div>') + '<div class="fw-600">' + escapeHtml(r.Judul) + '</div><div class="text-sm text-tertiary mono">' + fmtDate(r.Tanggal) + "</div>" + '<div class="text-sm text-secondary">' + escapeHtml((r.Deskripsi || "").slice(0, 90)) + "</div></div>").join("")
 });
 function loadHeadlineData() {
  headlineFeed.reload();
 }
 wireSyncButton("btnSyncHeadline", SHEET_NAMES.HEADLINE, loadHeadlineData);
}

let kegiatanFotoUrlSaatIni_ = "";

function openKegiatanForm() {
 kegiatanFotoUrlSaatIni_ = "";
 const body = field("Judul Kegiatan", "f_judul", "", true) + field("Tanggal", "f_tglKegiatan", "", true, "date") + field("Divisi Terkait", "f_divisiKegiatan", "") + textareaField("Deskripsi", "f_deskKegiatan", "") + '<div class="dropzone" id="dropzoneFotoKegiatan" style="cursor:pointer;">' + '<i class="bi bi-images"></i><div>Upload Foto/Dokumentasi (opsional)</div>' + "</div>" + '<input type="file" id="inputFotoKegiatanUpload" accept="image/*" class="d-none">';
 openModal("Tambah Kegiatan", body, '<button class="btn-outline-custom" onclick="closeModal()">Batal</button><button class="btn-primary-custom" id="btnSaveKegiatan">Simpan</button>');
 document.getElementById("dropzoneFotoKegiatan").onclick = function() {
  document.getElementById("inputFotoKegiatanUpload").click();
 };
 document.getElementById("inputFotoKegiatanUpload").onchange = function(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader;
  reader.onload = function(ev) {
   const dataUrl = ev.target.result;
   const base64 = dataUrl.split(",")[1];
   const dropzone = document.getElementById("dropzoneFotoKegiatan");
   dropzone.innerHTML = '<img src="' + dataUrl + '" style="max-height:80px; border-radius:8px; margin-bottom:6px;"><div>Mengunggah foto...</div>';
   runServer("uploadFileToDrive", [ base64, "kegiatan_" + Date.now() + "_" + file.name, file.type || "image/jpeg" ], function(res) {
    kegiatanFotoUrlSaatIni_ = res.data && (res.data.thumbnailUrl || res.data.fileUrl) || "";
    dropzone.innerHTML = '<img src="' + dataUrl + '" style="max-height:80px; border-radius:8px; margin-bottom:6px;"><div>Foto/Dokumentasi — klik untuk ganti</div>';
    showToast("success", "Foto/dokumentasi berhasil diunggah.");
   }, {
    onError: function() {
     dropzone.innerHTML = '<i class="bi bi-images"></i><div>Upload Foto/Dokumentasi (opsional)</div>';
    }
   });
  };
  reader.readAsDataURL(file);
 };
 document.getElementById("btnSaveKegiatan").onclick = function() {
  const payload = {
   Judul: val("f_judul"),
   Tanggal: val("f_tglKegiatan"),
   DivisiTerkait: val("f_divisiKegiatan"),
   Deskripsi: val("f_deskKegiatan"),
   FotoURL: kegiatanFotoUrlSaatIni_
  };
  if (!payload.Judul) {
   showToast("error", "Judul wajib diisi");
   return;
  }
  runServer("saveKegiatanHeadline", [ payload ], function() {
   showToast("success", "Kegiatan berhasil disimpan");
   closeModal();
   document.getElementById("page-headline").dataset.reload = "true";
   navigateTo("headline");
  });
 };
}

const STRUKTUR_KASTEM_KATEGORI_ = "Struktur Organisasi (Kastem)";

let strukturMode_ = "otomatis";

let strukturZoom_ = 1;

let strukturAllRows_ = [];

let strukturDivisiFilter_ = "Semua";

let strukturKastemListLoaded_ = false;

let strukturKastemList_ = [];

let strukturKastemState_ = null;

let strukturKastemConnectMode_ = false;

let strukturKastemConnectFrom_ = null;

let strukturKastemHapusGarisMode_ = false;

let strukturKastemSelectedId_ = null;

let strukturKastemClipboard_ = null;

function renderStruktur(container) {
 container.innerHTML = '<div class="page-header"><h2>Struktur Organisasi</h2><div class="page-header-actions">' + syncButtonHtml("btnSyncStruktur") + '<button class="btn-outline-custom" id="btnStrukturDownload"><i class="bi bi-download"></i> Unduh</button>' + "</div></div>" + '<div class="toolbar" id="strukturToolbar">' + '<div class="tabs-underline" style="margin:0; border-bottom:none;">' + '<div class="tab-item active" data-smode="otomatis">Otomatis</div>' + '<div class="tab-item" data-smode="kastem">Kastem</div>' + "</div>" + '<div class="struktur-zoom-controls" id="strukturDivisiFilterWrap">' + '<select class="field-select" id="selectStrukturDivisi" style="min-width:180px;" title="Filter berdasarkan Divisi">' + '<option value="Semua">Semua Divisi</option>' + "</select>" + "</div>" + '<div class="struktur-zoom-controls">' + '<button class="btn-icon" id="btnStrukturZoomOut" title="Perkecil"><i class="bi bi-dash-lg"></i></button>' + '<span id="strukturZoomLabel">100%</span>' + '<button class="btn-icon" id="btnStrukturZoomIn" title="Perbesar"><i class="bi bi-plus-lg"></i></button>' + '<button class="btn-outline-custom" id="btnStrukturZoomReset" title="Kembalikan ke 100%">Reset</button>' + "</div>" + '<div class="struktur-kastem-controls d-none" id="strukturKastemControls">' + '<select class="field-select" id="selectStrukturKastem" style="min-width:180px;"></select>' + '<button class="btn-outline-custom" id="btnStrukturKastemBaru"><i class="bi bi-file-earmark-plus"></i> Struktur Baru</button>' + '<button class="btn-outline-custom" id="btnStrukturKastemTambahKotak"><i class="bi bi-plus-square"></i> Tambah Kotak</button>' + '<button class="btn-outline-custom" id="btnStrukturKastemSalin" title="Pilih (klik) satu kotak dulu, baru klik ini untuk menyalinnya"><i class="bi bi-copy"></i> Salin Kotak</button>' + '<button class="btn-outline-custom" id="btnStrukturKastemTempel" title="Tempelkan kotak yang sudah disalin"><i class="bi bi-clipboard-check"></i> Tempel Kotak</button>' + '<button class="btn-outline-custom" id="btnStrukturKastemHubungkan"><i class="bi bi-arrow-left-right"></i> Hubungkan Garis</button>' + '<button class="btn-outline-custom" id="btnStrukturKastemHapusGaris" title="Klik garis penghubung yang mau dihapus"><i class="bi bi-scissors"></i> Hapus Garis</button>' + '<button class="btn-outline-custom" id="btnStrukturKastemRapikan" title="Susun ulang semua kotak & garis otomatis jadi rapi, presisi, dan simetris"><i class="bi bi-magic"></i> Rapikan Otomatis</button>' + '<button class="btn-primary-custom" id="btnStrukturKastemSimpan"><i class="bi bi-save"></i> Simpan</button>' + '<button class="btn-danger-custom" id="btnStrukturKastemHapus"><i class="bi bi-trash"></i> Hapus</button>' + "</div>" + "</div>" + '<div class="card-panel org-zoom-viewport" id="strukturZoomViewport">' + '<div class="org-zoom-layer" id="strukturZoomLayer">' + '<div id="strukturCanvas"></div>' + '<div id="strukturKastemCanvas" class="d-none"></div>' + "</div>" + "</div>" + '<div class="card-panel kastem-keterangan-panel d-none" id="kastemKeteranganPanel">' + '<div class="kastem-keterangan-title"><i class="bi bi-info-circle"></i> Keterangan Jalur Koordinasi</div>' + '<div class="kastem-keterangan-body" id="kastemKeteranganBody"></div>' + "</div>";
 loadStrukturData_();
 strukturWireToolbar_();
 strukturApplyZoom_();
 wireSyncButton("btnSyncStruktur", SHEET_NAMES.KARYAWAN, loadStrukturData_);
}

function loadStrukturData_() {
 runServer("getStrukturOrganisasi", [ "Semua" ], function(res) {
  strukturAllRows_ = res.data || [];
  strukturIsiOpsiDivisi_();
  strukturRenderDenganFilter_();
 });
}

function strukturIsiOpsiDivisi_() {
 const select = document.getElementById("selectStrukturDivisi");
 if (!select) return;
 const daftarDivisi = [];
 const seen = {};
 strukturAllRows_.forEach(function(n) {
  const d = (n.divisi || "").trim();
  if (d && !seen[d]) {
   seen[d] = true;
   daftarDivisi.push(d);
  }
 });
 daftarDivisi.sort(function(a, b) {
  return a.localeCompare(b);
 });
 if (strukturDivisiFilter_ !== "Semua" && daftarDivisi.indexOf(strukturDivisiFilter_) === -1) {
  strukturDivisiFilter_ = "Semua";
 }
 select.innerHTML = '<option value="Semua">Semua Divisi</option>' + daftarDivisi.map(function(d) {
  return '<option value="' + escapeHtml(d) + '"' + (d === strukturDivisiFilter_ ? " selected" : "") + ">" + escapeHtml(d) + "</option>";
 }).join("");
 select.value = strukturDivisiFilter_;
}

function strukturRenderDenganFilter_() {
 const canvas = document.getElementById("strukturCanvas");
 if (!canvas) return;
 const rows = strukturDivisiFilter_ === "Semua" ? strukturAllRows_ : strukturAllRows_.filter(function(n) {
  return (n.divisi || "").trim() === strukturDivisiFilter_;
 });
 canvas.innerHTML = rows.length ? renderStrukturBagan_(rows) : emptyState(strukturDivisiFilter_ === "Semua" ? "Struktur organisasi belum tersedia" : 'Tidak ada karyawan aktif di Divisi "' + strukturDivisiFilter_ + '"');
 wireOrgToggle_(canvas);
}

function strukturWireToolbar_() {
 document.querySelectorAll("#strukturToolbar .tab-item").forEach(function(t) {
  t.onclick = function() {
   strukturSwitchMode_(t.dataset.smode);
  };
 });
 document.getElementById("btnStrukturZoomIn").onclick = function() {
  strukturZoom_ = Math.min(2, Math.round((strukturZoom_ + .1) * 100) / 100);
  strukturApplyZoom_();
 };
 document.getElementById("btnStrukturZoomOut").onclick = function() {
  strukturZoom_ = Math.max(.4, Math.round((strukturZoom_ - .1) * 100) / 100);
  strukturApplyZoom_();
 };
 document.getElementById("btnStrukturZoomReset").onclick = function() {
  strukturZoom_ = 1;
  strukturApplyZoom_();
 };
 const viewport = document.getElementById("strukturZoomViewport");
 viewport.addEventListener("wheel", function(ev) {
  if (!ev.ctrlKey && !ev.metaKey) return;
  ev.preventDefault();
  strukturZoom_ = Math.min(2, Math.max(.4, Math.round((strukturZoom_ + (ev.deltaY < 0 ? .1 : -.1)) * 100) / 100));
  strukturApplyZoom_();
 }, {
  passive: false
 });
 document.getElementById("btnStrukturDownload").onclick = strukturBukaPilihanUnduh_;
 document.getElementById("selectStrukturDivisi").onchange = function() {
  strukturDivisiFilter_ = this.value;
  strukturRenderDenganFilter_();
 };
 strukturKastemWireControls_();
}

function strukturApplyZoom_() {
 const layer = document.getElementById("strukturZoomLayer");
 if (layer) layer.style.transform = "scale(" + strukturZoom_ + ")";
 const label = document.getElementById("strukturZoomLabel");
 if (label) label.textContent = Math.round(strukturZoom_ * 100) + "%";
}

function strukturSwitchMode_(mode) {
 strukturMode_ = mode;
 document.querySelectorAll("#strukturToolbar .tab-item").forEach(function(t) {
  t.classList.toggle("active", t.dataset.smode === mode);
 });
 document.getElementById("strukturCanvas").classList.toggle("d-none", mode !== "otomatis");
 document.getElementById("strukturKastemCanvas").classList.toggle("d-none", mode !== "kastem");
 document.getElementById("strukturKastemControls").classList.toggle("d-none", mode !== "kastem");
 document.getElementById("strukturDivisiFilterWrap").classList.toggle("d-none", mode !== "otomatis");
 document.getElementById("kastemKeteranganPanel").classList.toggle("d-none", mode !== "kastem");
 if (mode === "kastem" && !strukturKastemListLoaded_) {
  strukturKastemListLoaded_ = true;
  strukturKastemLoadList_(function() {
   strukturKastemRenderSelect_();
   if (strukturKastemList_.length) {
    strukturKastemBuka_(strukturKastemList_[0].ID);
   } else {
    strukturKastemState_ = strukturKastemKosong_("Struktur Baru");
    strukturKastemRenderCanvas_();
   }
  });
 }
}

function strukturBukaPilihanUnduh_() {
 openModal("Unduh Bagan", '<p style="margin:0 0 4px;color:var(--text-secondary);font-size:13px;">Pilih format file yang ingin diunduh:</p>', '<button class="btn-outline-custom" onclick="closeModal()">Batal</button>' + '<button class="btn-outline-custom" id="btnUnduhPng"><i class="bi bi-file-earmark-image"></i> PNG</button>' + '<button class="btn-outline-custom" id="btnUnduhJpg"><i class="bi bi-file-earmark-image"></i> JPG</button>' + '<button class="btn-primary-custom" id="btnUnduhPdf"><i class="bi bi-file-earmark-pdf"></i> PDF</button>');
 document.getElementById("btnUnduhPdf").onclick = function() {
  closeModal();
  strukturUnduh_("pdf");
 };
 document.getElementById("btnUnduhPng").onclick = function() {
  closeModal();
  strukturUnduh_("png");
 };
 document.getElementById("btnUnduhJpg").onclick = function() {
  closeModal();
  strukturUnduh_("jpg");
 };
}

function strukturUnduh_(format, sudahCoba) {
 const butuh = format === "pdf" ? [ "html2canvas", "jspdf" ] : [ "html2canvas" ];
 const kurang = (typeof html2canvas === "undefined") || (format === "pdf" && typeof window.jspdf === "undefined");
 if (kurang) {
  if (sudahCoba) {
   showToast("error", "Modul unduh gagal dimuat — periksa koneksi lalu coba lagi.");
   return;
  }
  JHRD_LIB.siapkan(butuh).then(function() { strukturUnduh_(format, true); }, function() {
   showToast("error", "Modul unduh gagal dimuat — periksa koneksi lalu coba lagi.");
  });
  return;
 }
 const layer = document.getElementById("strukturZoomLayer");
 const viewport = document.getElementById("strukturZoomViewport");
 if (!layer || !viewport) return;
 showLoader();
 const prevTransform = layer.style.transform;
 const prevOverflow = viewport.style.overflow;
 const prevMaxHeight = viewport.style.maxHeight;
 const wraps = layer.querySelectorAll(".org-tree-wrap");
 const savedWrapStyles = [];
 wraps.forEach(function(w) {
  savedWrapStyles.push({
   el: w,
   overflow: w.style.overflow,
   width: w.style.width
  });
  w.style.overflow = "visible";
  w.style.width = "max-content";
 });
 layer.style.transform = "scale(1)";
 viewport.style.overflow = "visible";
 viewport.style.maxHeight = "none";
 function pulihkanStyle_() {
  layer.style.transform = prevTransform;
  viewport.style.overflow = prevOverflow;
  viewport.style.maxHeight = prevMaxHeight;
  savedWrapStyles.forEach(function(s) {
   s.el.style.overflow = s.overflow;
   s.el.style.width = s.width;
  });
 }
 setTimeout(function() {
  const naturalW = layer.scrollWidth, naturalH = layer.scrollHeight;
  const captureScale = naturalW * naturalH > 4e6 ? 1 : 2;
  html2canvas(layer, {
   scale: captureScale,
   backgroundColor: "#FFFFFF",
   onclone: function(clonedDoc) {
    clonedDoc.querySelectorAll(".org-node-avatar img").forEach(function(img) {
     const holder = img.closest(".org-node-avatar");
     if (holder) holder.textContent = holder.getAttribute("data-initial") || "";
    });
   }
  }).then(function(canvas) {
   pulihkanStyle_();
   const namaFile = "Struktur-Organisasi-" + (new Date).toISOString().slice(0, 10);
   if (format === "pdf") {
    const imgData = canvas.toDataURL("image/png");
    const pxToPt = 72 / 96;
    const wPt = canvas.width / captureScale * pxToPt;
    const hPt = canvas.height / captureScale * pxToPt;
    const jsPDFCtor = window.jspdf.jsPDF;
    const doc = new jsPDFCtor({
     orientation: wPt > hPt ? "l" : "p",
     unit: "pt",
     format: [ wPt, hPt ]
    });
    doc.addImage(imgData, "PNG", 0, 0, wPt, hPt);
    doc.save(namaFile + ".pdf");
   } else {
    const mime = format === "jpg" ? "image/jpeg" : "image/png";
    const dataUrl = format === "jpg" ? canvas.toDataURL(mime, .92) : canvas.toDataURL(mime);
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = namaFile + "." + format;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
   }
   hideLoader();
   showToast("success", "Bagan berhasil diunduh (" + format.toUpperCase() + ").");
  }).catch(function(err) {
   pulihkanStyle_();
   hideLoader();
   showToast("error", "Gagal mengunduh: " + (err && err.message ? err.message : "terjadi kesalahan."));
  });
 }, 60);
}

function strukturKastemKosong_(nama) {
 return {
  ID: null,
  Nama: nama || "Struktur Baru",
  nodes: [],
  edges: []
 };
}

function strukturKastemLoadList_(afterLoad) {
 runServer("getAllData", [ SHEET_NAMES.FLOWCHART ], function(res) {
  const all = res.data || [];
  strukturKastemList_ = all.filter(function(r) {
   return r.Kategori === STRUKTUR_KASTEM_KATEGORI_;
  });
  if (afterLoad) afterLoad();
 }, {
  silent: true
 });
}

function strukturKastemRenderSelect_() {
 const sel = document.getElementById("selectStrukturKastem");
 if (!sel) return;
 const currentId = strukturKastemState_ && strukturKastemState_.ID;
 sel.innerHTML = strukturKastemList_.length ? strukturKastemList_.map(function(r) {
  return '<option value="' + r.ID + '"' + (r.ID === currentId ? " selected" : "") + ">" + escapeHtml(r.Nama) + "</option>";
 }).join("") : '<option value="">(belum ada struktur kastem)</option>';
}

function strukturKastemBuka_(id) {
 const rec = strukturKastemList_.find(function(r) {
  return r.ID === id;
 });
 if (!rec) return;
 let data = {};
 try {
  data = JSON.parse(rec.DataJSON || "{}");
 } catch (e) {
  data = {};
 }
 strukturKastemState_ = {
  ID: rec.ID,
  Nama: rec.Nama,
  nodes: data.nodes || [],
  edges: data.edges || []
 };
 strukturKastemConnectFrom_ = null;
 strukturKastemConnectMode_ = false;
 strukturKastemHapusGarisMode_ = false;
 strukturKastemSelectedId_ = null;
 strukturKastemRenderSelect_();
 strukturKastemRenderCanvas_();
}

function strukturKastemWireControls_() {
 document.getElementById("selectStrukturKastem").onchange = function(e) {
  if (e.target.value) strukturKastemBuka_(e.target.value);
 };
 document.getElementById("btnStrukturKastemBaru").onclick = function() {
  openModal("Struktur Kastem Baru", field("Nama Struktur", "f_kastemNamaBaru", "Struktur Baru"), '<button class="btn-outline-custom" onclick="closeModal()">Batal</button>' + '<button class="btn-primary-custom" id="btnKastemBuatSimpan">Buat</button>');
  document.getElementById("btnKastemBuatSimpan").onclick = function() {
   const nama = val("f_kastemNamaBaru") || "Struktur Baru";
   strukturKastemState_ = strukturKastemKosong_(nama);
   strukturKastemConnectFrom_ = null;
   strukturKastemConnectMode_ = false;
   strukturKastemHapusGarisMode_ = false;
   strukturKastemSelectedId_ = null;
   closeModal();
   strukturKastemRenderCanvas_();
   showToast("info", "Struktur baru dibuat — tambah kotak, lalu klik Simpan supaya tidak hilang.");
  };
 };
 document.getElementById("btnStrukturKastemTambahKotak").onclick = function() {
  if (!strukturKastemState_) strukturKastemState_ = strukturKastemKosong_("Struktur Baru");
  openModal("Tambah Kotak", field("Nama / Jabatan", "f_kastemBoxLabel", "") + field("Keterangan (opsional)", "f_kastemBoxSub", ""), '<button class="btn-outline-custom" onclick="closeModal()">Batal</button>' + '<button class="btn-primary-custom" id="btnKastemBoxSimpan">Tambah</button>');
  document.getElementById("btnKastemBoxSimpan").onclick = function() {
   const label = val("f_kastemBoxLabel");
   if (!label) {
    showToast("error", "Nama/jabatan wajib diisi");
    return;
   }
   const n = strukturKastemState_.nodes.length;
   strukturKastemState_.nodes.push({
    id: "n" + Date.now() + "_" + n,
    label: label,
    sub: val("f_kastemBoxSub"),
    x: 40 + n % 5 * 190,
    y: 40 + Math.floor(n / 5) * 110
   });
   closeModal();
   strukturKastemRenderCanvas_();
  };
 };
 document.getElementById("btnStrukturKastemHubungkan").onclick = function() {
  strukturKastemAturModeGaris_("connect");
  showToast("info", strukturKastemConnectMode_ ? "Mode Hubungkan aktif — klik dua kotak berurutan untuk membuat garis, klik lagi tombol ini untuk mematikan." : "Mode Hubungkan dimatikan.");
  strukturKastemRenderCanvas_();
 };
 document.getElementById("btnStrukturKastemHapusGaris").onclick = function() {
  strukturKastemAturModeGaris_("hapus");
  showToast("info", strukturKastemHapusGarisMode_ ? "Mode Hapus Garis aktif — klik garis penghubung yang mau dihapus, klik lagi tombol ini untuk mematikan." : "Mode Hapus Garis dimatikan.");
  strukturKastemRenderCanvas_();
 };
 document.getElementById("btnStrukturKastemSalin").onclick = function() {
  if (!strukturKastemState_ || !strukturKastemSelectedId_) {
   showToast("error", "Klik salah satu kotak dulu untuk memilihnya, baru klik Salin Kotak.");
   return;
  }
  const src = strukturKastemState_.nodes.find(function(n) {
   return n.id === strukturKastemSelectedId_;
  });
  if (!src) {
   showToast("error", "Kotak yang dipilih tidak ditemukan.");
   return;
  }
  strukturKastemClipboard_ = {
   label: src.label,
   sub: src.sub
  };
  showToast("success", 'Kotak "' + src.label + '" disalin — klik Tempel Kotak untuk menempelkannya.');
 };
 document.getElementById("btnStrukturKastemTempel").onclick = function() {
  if (!strukturKastemState_) strukturKastemState_ = strukturKastemKosong_("Struktur Baru");
  if (!strukturKastemClipboard_) {
   showToast("error", "Belum ada kotak yang disalin. Klik Salin Kotak dulu.");
   return;
  }
  const src = strukturKastemState_.nodes.find(function(n) {
   return n.id === strukturKastemSelectedId_;
  });
  const n = strukturKastemState_.nodes.length;
  const newId = "n" + Date.now() + "_" + n;
  strukturKastemState_.nodes.push({
   id: newId,
   label: strukturKastemClipboard_.label,
   sub: strukturKastemClipboard_.sub,
   x: (src ? src.x : 40) + 30,
   y: (src ? src.y : 40) + 30
  });
  strukturKastemSelectedId_ = newId;
  strukturKastemRenderCanvas_();
  showToast("success", "Kotak berhasil ditempel.");
 };
 document.getElementById("btnStrukturKastemRapikan").onclick = strukturKastemRapikan_;
 document.getElementById("btnStrukturKastemSimpan").onclick = function() {
  if (!strukturKastemState_ || !strukturKastemState_.nodes.length) {
   showToast("error", "Tambahkan minimal satu kotak sebelum menyimpan.");
   return;
  }
  const payload = {
   Nama: strukturKastemState_.Nama,
   Kategori: STRUKTUR_KASTEM_KATEGORI_,
   data: {
    nodes: strukturKastemState_.nodes,
    edges: strukturKastemState_.edges
   }
  };
  if (strukturKastemState_.ID) payload.ID = strukturKastemState_.ID;
  runServer("saveFlowchart", [ payload ], function(res) {
   strukturKastemState_.ID = res.data && res.data.ID || strukturKastemState_.ID;
   showToast("success", 'Struktur "' + strukturKastemState_.Nama + '" berhasil disimpan.');
   strukturKastemLoadList_(function() {
    strukturKastemRenderSelect_();
    const sel = document.getElementById("selectStrukturKastem");
    if (sel) {
     sel.scrollIntoView({
      behavior: "smooth",
      block: "center"
     });
     sel.classList.remove("kastem-select-highlight");
     void sel.offsetWidth;
     sel.classList.add("kastem-select-highlight");
     setTimeout(function() {
      sel.classList.remove("kastem-select-highlight");
     }, 1500);
    }
   });
  });
 };
 document.getElementById("btnStrukturKastemHapus").onclick = function() {
  if (!strukturKastemState_ || !strukturKastemState_.ID) {
   showToast("error", "Struktur ini belum disimpan, tidak ada yang perlu dihapus.");
   return;
  }
  confirmDelete(SHEET_NAMES.FLOWCHART, strukturKastemState_.ID, function() {
   strukturKastemLoadList_(function() {
    strukturKastemRenderSelect_();
    if (strukturKastemList_.length) {
     strukturKastemBuka_(strukturKastemList_[0].ID);
    } else {
     strukturKastemState_ = strukturKastemKosong_("Struktur Baru");
     strukturKastemRenderCanvas_();
    }
   });
  });
 };
}

function strukturKastemAturModeGaris_(mode) {
 if (mode === "connect") {
  strukturKastemConnectMode_ = !strukturKastemConnectMode_;
  strukturKastemHapusGarisMode_ = false;
 } else if (mode === "hapus") {
  strukturKastemHapusGarisMode_ = !strukturKastemHapusGarisMode_;
  strukturKastemConnectMode_ = false;
 }
 strukturKastemConnectFrom_ = null;
 const btnHubung = document.getElementById("btnStrukturKastemHubungkan");
 const btnHapusGaris = document.getElementById("btnStrukturKastemHapusGaris");
 if (btnHubung) {
  btnHubung.classList.toggle("btn-primary-custom", strukturKastemConnectMode_);
  btnHubung.classList.toggle("btn-outline-custom", !strukturKastemConnectMode_);
 }
 if (btnHapusGaris) {
  btnHapusGaris.classList.toggle("btn-primary-custom", strukturKastemHapusGarisMode_);
  btnHapusGaris.classList.toggle("btn-outline-custom", !strukturKastemHapusGarisMode_);
 }
}

function strukturKastemRapikan_() {
 if (!strukturKastemState_ || !strukturKastemState_.nodes.length) {
  showToast("error", "Belum ada kotak untuk dirapikan.");
  return;
 }
 const nodes = strukturKastemState_.nodes;
 const edges = strukturKastemState_.edges;
 const BOX_W = 160, GAP_X = 40, ROW_H = 130, MARGIN = 40;
 const SLOT_W = BOX_W + GAP_X;
 const childrenOf = {}, hasParent = {};
 nodes.forEach(function(n) {
  childrenOf[n.id] = [];
 });
 edges.forEach(function(e) {
  if (childrenOf[e.from] !== undefined && childrenOf[e.to] !== undefined) {
   childrenOf[e.from].push(e.to);
   hasParent[e.to] = true;
  }
 });
 let roots = nodes.filter(function(n) {
  return !hasParent[n.id];
 });
 if (!roots.length) roots = [ nodes[0] ];
 const level = {};
 function sebarLevel_(startId) {
  const queue = [ startId ];
  level[startId] = level[startId] === undefined ? 0 : level[startId];
  while (queue.length) {
   const id = queue.shift();
   (childrenOf[id] || []).forEach(function(cid) {
    if (level[cid] === undefined) {
     level[cid] = level[id] + 1;
     queue.push(cid);
    }
   });
  }
 }
 roots.forEach(function(r) {
  if (level[r.id] === undefined) sebarLevel_(r.id);
 });
 nodes.forEach(function(n) {
  if (level[n.id] === undefined) sebarLevel_(n.id);
 });
 const rows = {};
 nodes.forEach(function(n) {
  const lv = level[n.id];
  if (!rows[lv]) rows[lv] = [];
  rows[lv].push(n);
 });
 const levelKeys = Object.keys(rows).map(Number).sort(function(a, b) {
  return a - b;
 });
 const maxRowCount = Math.max.apply(null, levelKeys.map(function(lv) {
  return rows[lv].length;
 }));
 const maxRowWidth = maxRowCount * SLOT_W - GAP_X;
 levelKeys.forEach(function(lv) {
  const rowNodes = rows[lv];
  const rowWidth = rowNodes.length * SLOT_W - GAP_X;
  const offsetX = MARGIN + (maxRowWidth - rowWidth) / 2;
  rowNodes.forEach(function(n, i) {
   n.x = Math.round(offsetX + i * SLOT_W);
   n.y = Math.round(MARGIN + lv * ROW_H);
  });
 });
 const totalWidth = maxRowWidth + MARGIN * 2;
 const viewportWidth = strukturKastemLebarViewport_();
 const centerOffset = Math.max(0, Math.round((viewportWidth - totalWidth) / 2));
 if (centerOffset > 0) {
  nodes.forEach(function(n) {
   n.x += centerOffset;
  });
 }
 strukturKastemConnectFrom_ = null;
 strukturKastemConnectMode_ = false;
 strukturKastemHapusGarisMode_ = false;
 strukturKastemRenderCanvas_();
 showToast("success", "Tata letak berhasil dirapikan otomatis.");
}

function strukturKastemLebarViewport_() {
 const el = document.getElementById("strukturZoomViewport");
 return el && el.clientWidth ? el.clientWidth : 1200;
}

function strukturKastemRenderCanvas_() {
 const canvas = document.getElementById("strukturKastemCanvas");
 if (!canvas) return;
 if (!strukturKastemState_) strukturKastemState_ = strukturKastemKosong_("Struktur Baru");
 const st = strukturKastemState_;
 let maxX = strukturKastemLebarViewport_(), maxY = 600;
 st.nodes.forEach(function(n) {
  maxX = Math.max(maxX, n.x + 220);
  maxY = Math.max(maxY, n.y + 140);
 });
 canvas.innerHTML = '<div class="kastem-canvas-wrap" id="kastemCanvasWrap" style="width:' + maxX + "px;height:" + maxY + 'px;">' + '<svg class="kastem-edge-svg" id="kastemEdgeSvg"></svg>' + (st.nodes.length ? "" : '<div class="kastem-empty-hint">Klik "Tambah Kotak" untuk mulai membuat struktur kastem.</div>') + "</div>";
 const wrap = document.getElementById("kastemCanvasWrap");
 st.nodes.forEach(function(node) {
  const box = document.createElement("div");
  box.className = "kastem-box" + (strukturKastemConnectFrom_ === node.id ? " connect-from" : "") + (strukturKastemSelectedId_ === node.id ? " selected" : "");
  box.style.left = node.x + "px";
  box.style.top = node.y + "px";
  box.innerHTML = '<div class="kastem-box-del" title="Hapus kotak">&times;</div>' + '<div class="kastem-box-label">' + escapeHtml(node.label) + "</div>" + (node.sub ? '<div class="kastem-box-sub">' + escapeHtml(node.sub) + "</div>" : "");
  wrap.appendChild(box);
  box.querySelector(".kastem-box-del").onclick = function(ev) {
   ev.stopPropagation();
   strukturKastemState_.nodes = strukturKastemState_.nodes.filter(function(n) {
    return n.id !== node.id;
   });
   strukturKastemState_.edges = strukturKastemState_.edges.filter(function(ed) {
    return ed.from !== node.id && ed.to !== node.id;
   });
   if (strukturKastemSelectedId_ === node.id) strukturKastemSelectedId_ = null;
   strukturKastemRenderCanvas_();
  };
  box.ondblclick = function(ev) {
   ev.stopPropagation();
   openModal("Ubah Kotak", field("Nama / Jabatan", "f_kastemBoxLabel", node.label) + field("Keterangan (opsional)", "f_kastemBoxSub", node.sub), '<button class="btn-outline-custom" onclick="closeModal()">Batal</button>' + '<button class="btn-primary-custom" id="btnKastemBoxSimpan">Simpan</button>');
   document.getElementById("btnKastemBoxSimpan").onclick = function() {
    node.label = val("f_kastemBoxLabel") || node.label;
    node.sub = val("f_kastemBoxSub");
    closeModal();
    strukturKastemRenderCanvas_();
   };
  };
  box.onclick = function(ev) {
   if (strukturKastemConnectMode_) {
    ev.stopPropagation();
    if (!strukturKastemConnectFrom_) {
     strukturKastemConnectFrom_ = node.id;
     strukturKastemRenderCanvas_();
    } else if (strukturKastemConnectFrom_ === node.id) {
     strukturKastemConnectFrom_ = null;
     strukturKastemRenderCanvas_();
    } else {
     const from = strukturKastemConnectFrom_;
     const exists = strukturKastemState_.edges.some(function(ed) {
      return ed.from === from && ed.to === node.id || ed.from === node.id && ed.to === from;
     });
     if (!exists) strukturKastemState_.edges.push({
      from: from,
      to: node.id
     });
     strukturKastemConnectFrom_ = null;
     strukturKastemRenderCanvas_();
    }
    return;
   }
   if (strukturKastemHapusGarisMode_) return;
   ev.stopPropagation();
   strukturKastemSelectedId_ = strukturKastemSelectedId_ === node.id ? null : node.id;
   strukturKastemRenderCanvas_();
  };
  box.addEventListener("mousedown", function(ev) {
   if (strukturKastemConnectMode_ || ev.target.closest(".kastem-box-del")) return;
   ev.preventDefault();
   const startX = ev.clientX, startY = ev.clientY;
   const origX = node.x, origY = node.y;
   let sudahGeser = false;
   function onMove(mv) {
    const z = strukturZoom_ || 1;
    const dx = mv.clientX - startX, dy = mv.clientY - startY;
    if (!sudahGeser && Math.abs(dx) < 3 && Math.abs(dy) < 3) return;
    sudahGeser = true;
    node.x = origX + dx / z;
    node.y = origY + dy / z;
    box.style.left = node.x + "px";
    box.style.top = node.y + "px";
    strukturKastemRedrawEdges_();
   }
   function onUp() {
    document.removeEventListener("mousemove", onMove);
    document.removeEventListener("mouseup", onUp);
    if (sudahGeser) strukturKastemRenderCanvas_();
   }
   document.addEventListener("mousemove", onMove);
   document.addEventListener("mouseup", onUp);
  });
 });
 strukturKastemRedrawEdges_();
 strukturKastemRenderKeterangan_();
}

function strukturKastemRedrawEdges_() {
 const svg = document.getElementById("kastemEdgeSvg");
 const wrap = document.getElementById("kastemCanvasWrap");
 if (!svg || !wrap || !strukturKastemState_) return;
 svg.setAttribute("width", wrap.offsetWidth);
 svg.setAttribute("height", wrap.offsetHeight);
 const boxW = 160;
 const hapusMode = strukturKastemHapusGarisMode_;
 svg.innerHTML = strukturKastemState_.edges.map(function(ed, idx) {
  const a = strukturKastemState_.nodes.find(function(n) {
   return n.id === ed.from;
  });
  const b = strukturKastemState_.nodes.find(function(n) {
   return n.id === ed.to;
  });
  if (!a || !b) return "";
  const ax = a.x + boxW / 2, ay = a.y + 28, bx = b.x + boxW / 2, by = b.y + 28;
  const hit = hapusMode ? '<line data-edge-idx="' + idx + '" x1="' + ax + '" y1="' + ay + '" x2="' + bx + '" y2="' + by + '" class="kastem-edge-hit" style="stroke:transparent;stroke-width:14;cursor:pointer;pointer-events:stroke;" />' : "";
  return hit + '<line x1="' + ax + '" y1="' + ay + '" x2="' + bx + '" y2="' + by + '" style="stroke:var(--border-strong);stroke-width:1.5;pointer-events:none;" />';
 }).join("");
 if (hapusMode) {
  svg.querySelectorAll(".kastem-edge-hit").forEach(function(hitLine) {
   const garisAsli = hitLine.nextElementSibling;
   hitLine.addEventListener("mouseenter", function() {
    if (garisAsli) {
     garisAsli.style.stroke = "var(--error)";
     garisAsli.style.strokeWidth = "2.5";
    }
   });
   hitLine.addEventListener("mouseleave", function() {
    if (garisAsli) {
     garisAsli.style.stroke = "var(--border-strong)";
     garisAsli.style.strokeWidth = "1.5";
    }
   });
   hitLine.addEventListener("click", function(ev) {
    ev.stopPropagation();
    const idx = parseInt(hitLine.getAttribute("data-edge-idx"), 10);
    strukturKastemState_.edges.splice(idx, 1);
    strukturKastemRenderCanvas_();
    showToast("success", "Garis penghubung berhasil dihapus.");
   });
  });
 }
}

function strukturKastemRenderKeterangan_() {
 const body = document.getElementById("kastemKeteranganBody");
 if (!body || !strukturKastemState_) return;
 const st = strukturKastemState_;
 if (!st.edges.length) {
  body.innerHTML = '<span style="color:var(--text-tertiary);">Belum ada garis penghubung — deskripsi jalur koordinasi akan muncul otomatis di sini setelah kotak-kotak dihubungkan (tombol "Hubungkan Garis").</span>';
  return;
 }
 const byFrom = {};
 const urutanFrom = [];
 st.edges.forEach(function(ed) {
  const a = st.nodes.find(function(n) {
   return n.id === ed.from;
  });
  const b = st.nodes.find(function(n) {
   return n.id === ed.to;
  });
  if (!a || !b) return;
  if (!byFrom[a.id]) {
   byFrom[a.id] = {
    label: a.label,
    children: []
   };
   urutanFrom.push(a.id);
  }
  byFrom[a.id].children.push(b.label);
 });
 const baris = urutanFrom.map(function(fromId) {
  const grup = byFrom[fromId];
  const anak = grup.children.map(function(c) {
   return escapeHtml(c);
  });
  const daftar = anak.length > 1 ? anak.slice(0, -1).join(", ") + " dan " + anak[anak.length - 1] : anak[0];
  return "<li><b>" + escapeHtml(grup.label) + "</b> berkoordinasi langsung dengan " + daftar + ".</li>";
 });
 body.innerHTML = "<ul>" + baris.join("") + "</ul>";
}

function orgInitials_(nama) {
 return String(nama || "?").trim().split(/\s+/).map(function(w) {
  return w[0] || "";
 }).slice(0, 2).join("").toUpperCase() || "?";
}

const JABATAN_TIER_KEYWORDS_ = [ {
 tier: 0,
 kw: [ "direktur utama", "presiden direktur", "presdir", "ceo", "owner", "pemilik perusahaan", "founder" ]
}, {
 tier: 1,
 kw: [ "wakil direktur", "wakil presiden direktur", "vice president", "deputy director", "direktur" ]
}, {
 tier: 2,
 kw: [ "general manager", "gm ", " gm" ]
}, {
 tier: 3,
 kw: [ "senior manager", "kepala divisi", "kepala departemen", "kepala bagian", "kabag", "kadiv", "manager", "manajer" ]
}, {
 tier: 4,
 kw: [ "asisten manager", "asisten manajer", "deputy manager", "wakil manager", "wakil manajer" ]
}, {
 tier: 5,
 kw: [ "supervisor", "spv", "koordinator", "foreman", "mandor", "kepala regu", "team leader", "ketua tim", "asisten kepala" ]
}, {
 tier: 6,
 kw: [ "staff", "karyawan", "admin", "operator", "pelaksana", "helper", "teknisi", "driver", "satpam", "security" ]
} ];

function taksirTierJabatan_(node) {
 const teks = (String(node.level || "") + " " + String(node.jabatan || "")).trim().toLowerCase();
 if (!teks) return null;
 for (let i = 0; i < JABATAN_TIER_KEYWORDS_.length; i++) {
  const grup = JABATAN_TIER_KEYWORDS_[i];
  for (let j = 0; j < grup.kw.length; j++) {
   if (teks.indexOf(grup.kw[j]) !== -1) return grup.tier;
  }
 }
 return null;
}

function bangunPohonStruktur_(nodes) {
 const byNamaKey = {};
 nodes.forEach(function(n) {
  const key = String(n.nama || "").trim().toLowerCase();
  if (key && !byNamaKey[key]) byNamaKey[key] = n;
 });
 const childrenMap = {};
 const roots = [];
 nodes.forEach(function(n) {
  const namaKey = String(n.nama || "").trim().toLowerCase();
  const atasanKey = String(n.atasan || "").trim().toLowerCase();
  const atasanValid = atasanKey && atasanKey !== namaKey && byNamaKey[atasanKey];
  if (atasanValid) {
   if (!childrenMap[atasanKey]) childrenMap[atasanKey] = [];
   childrenMap[atasanKey].push(n);
  } else {
   roots.push(n);
  }
 });
 const terjangkau = {};
 function telusuri(list) {
  list.forEach(function(n) {
   const key = String(n.nama || "").trim().toLowerCase();
   if (terjangkau[key]) return;
   terjangkau[key] = true;
   telusuri(childrenMap[key] || []);
  });
 }
 telusuri(roots);
 nodes.forEach(function(n) {
  const key = String(n.nama || "").trim().toLowerCase();
  if (!terjangkau[key]) {
   roots.push(n);
   const atasanKey = String(n.atasan || "").trim().toLowerCase();
   if (childrenMap[atasanKey]) {
    const idx = childrenMap[atasanKey].indexOf(n);
    if (idx !== -1) childrenMap[atasanKey].splice(idx, 1);
   }
   telusuri([ n ]);
  }
 });
 const inferredKeys = {};
 const tierByKey = {};
 nodes.forEach(function(n) {
  const key = String(n.nama || "").trim().toLowerCase();
  tierByKey[key] = taksirTierJabatan_(n);
 });
 if (roots.length > 1) {
  function kumpulkanKeturunan_(rootKey) {
   const hasil = {};
   const stack = [ rootKey ];
   while (stack.length) {
    const k = stack.pop();
    (childrenMap[k] || []).forEach(function(c) {
     const ck = String(c.nama || "").trim().toLowerCase();
     if (!hasil[ck]) {
      hasil[ck] = true;
      stack.push(ck);
     }
    });
   }
   return hasil;
  }
  function cariTerdekat_(n, tierN, wajibDivisiSama) {
   const nKey = String(n.nama || "").trim().toLowerCase();
   const keturunanN = kumpulkanKeturunan_(nKey);
   let terbaik = null, terbaikTier = null;
   nodes.forEach(function(c) {
    const cKey = String(c.nama || "").trim().toLowerCase();
    if (cKey === nKey) return;
    if (keturunanN[cKey]) return;
    const cTier = tierByKey[cKey];
    if (cTier == null || cTier >= tierN) return;
    if (wajibDivisiSama && c.divisi !== n.divisi) return;
    if (terbaikTier == null || cTier > terbaikTier) {
     terbaik = c;
     terbaikTier = cTier;
    }
   });
   return terbaik;
  }
  roots.slice().forEach(function(n) {
   const key = String(n.nama || "").trim().toLowerCase();
   const tierN = tierByKey[key];
   if (tierN == null || tierN === 0) return;
   let kandidat = cariTerdekat_(n, tierN, true) || cariTerdekat_(n, tierN, false);
   if (kandidat) {
    const kandidatKey = String(kandidat.nama || "").trim().toLowerCase();
    const idxRoot = roots.indexOf(n);
    if (idxRoot !== -1) roots.splice(idxRoot, 1);
    if (!childrenMap[kandidatKey]) childrenMap[kandidatKey] = [];
    childrenMap[kandidatKey].push(n);
    inferredKeys[key] = true;
   }
  });
 }
 function urutkanByTier(list) {
  list.sort(function(a, b) {
   const ta = tierByKey[String(a.nama || "").trim().toLowerCase()];
   const tb = tierByKey[String(b.nama || "").trim().toLowerCase()];
   return (ta == null ? 99 : ta) - (tb == null ? 99 : tb);
  });
 }
 urutkanByTier(roots);
 Object.keys(childrenMap).forEach(function(k) {
  urutkanByTier(childrenMap[k]);
 });
 return {
  roots: roots,
  childrenMap: childrenMap,
  inferredKeys: inferredKeys
 };
}

function renderOrgNodeLi_(node, childrenMap, jalurTerpakai, inferredKeys) {
 const namaKey = String(node.nama || "").trim().toLowerCase();
 const anak = jalurTerpakai.indexOf(namaKey) !== -1 ? [] : childrenMap[namaKey] || [];
 const jalurBaru = jalurTerpakai.concat([ namaKey ]);
 const inisial = escapeHtml(orgInitials_(node.nama));
 const avatarHtml = node.foto ? '<img src="' + escapeHtml(node.foto) + '" loading="lazy" decoding="async" onerror="this.parentElement.textContent=\'' + inisial + "';this.remove();\">" : inisial;
 const isInferred = inferredKeys && inferredKeys[namaKey];
 let html = "<li" + (isInferred ? ' class="org-inferred-link"' : "") + '><div class="org-node-card">' + '<div class="org-node-avatar" data-initial="' + inisial + '">' + avatarHtml + "</div>" + '<div class="org-node-name">' + escapeHtml(node.nama || "(Tanpa nama)") + "</div>" + '<div class="org-node-jabatan">' + escapeHtml(node.jabatan || "-") + "</div>" + (node.divisi ? '<div class="org-node-divisi">' + escapeHtml(node.divisi) + "</div>" : "") + (isInferred ? '<div class="org-node-taksiran" title="Garis putus-putus: posisi atasan ditaksir otomatis dari Level Jabatan, bukan dari data Atasan/Foreman yang diisi manual">≈ taksiran</div>' : "") + (anak.length ? '<button type="button" class="org-toggle" title="Sembunyikan/tampilkan bawahan">−</button>' : "") + "</div>";
 if (anak.length) {
  const anakTunggalTaksiran = anak.length === 1 && inferredKeys && inferredKeys[String(anak[0].nama || "").trim().toLowerCase()];
  html += "<ul" + (anakTunggalTaksiran ? ' class="org-inferred-only"' : "") + ">" + anak.map(function(a) {
   return renderOrgNodeLi_(a, childrenMap, jalurBaru, inferredKeys);
  }).join("") + "</ul>";
 }
 html += "</li>";
 return html;
}

function renderStrukturBagan_(rows) {
 const pohon = bangunPohonStruktur_(rows);
 const grupDivisi = {}, urutanDivisi = [];
 pohon.roots.forEach(function(r) {
  const d = r.divisi || "Tanpa Divisi";
  if (!grupDivisi[d]) {
   grupDivisi[d] = [];
   urutanDivisi.push(d);
  }
  grupDivisi[d].push(r);
 });
 urutanDivisi.sort(function(a, b) {
  if (a === "Tanpa Divisi") return 1;
  if (b === "Tanpa Divisi") return -1;
  return a.localeCompare(b);
 });
 const adaTaksiran = Object.keys(pohon.inferredKeys).length > 0;
 let html = '<div class="org-legend">' + rows.length + " karyawan aktif ditampilkan" + (pohon.roots.length > 1 ? " — dikelompokkan per Divisi karena ada " + pohon.roots.length + ' posisi puncak (kolom "Atasan / Foreman"-nya kosong, atau atasannya tidak ditemukan di antara karyawan aktif). Lengkapi kolom "Atasan / Foreman" di Data Karyawan supaya bagan tersambung makin utuh.' : ".") + (adaTaksiran ? ' <span class="org-legend-taksiran">Garis solid = Atasan/Foreman resmi. Garis putus-putus (≈) = posisi atasan ditaksir otomatis dari "Level Jabatan" karena kolom Atasan/Foreman belum diisi — cek &amp; lengkapi datanya kalau taksirannya kurang tepat.</span>' : "") + "</div>";
 html += urutanDivisi.map(function(d) {
  return '<div class="org-divisi-section">' + (urutanDivisi.length > 1 ? '<div class="org-divisi-title">' + escapeHtml(d) + "</div>" : "") + '<div class="org-tree-wrap"><div class="org-root-group">' + grupDivisi[d].map(function(r) {
   return '<ul class="org-tree">' + renderOrgNodeLi_(r, pohon.childrenMap, [], pohon.inferredKeys) + "</ul>";
  }).join("") + "</div></div></div>";
 }).join("");
 return html;
}

function wireOrgToggle_(container) {
 container.querySelectorAll(".org-toggle").forEach(function(btn) {
  btn.onclick = function() {
   const li = btn.closest("li");
   const nowCollapsed = li.classList.toggle("org-collapsed");
   btn.textContent = nowCollapsed ? "+" : "−";
  };
 });
}

const FLOWCHART_KATEGORI_OPSI_ = [ "Alur Rekrutmen", "Alur Cuti", "Alur Disiplin-SP", "Alur Pengadaan Aset" ];

const FLOWCHART_SHAPE_META_ = {
 mulai: {
  label: "Mulai/Selesai",
  w: 140,
  h: 56,
  cls: "flowchart-shape-mulai"
 },
 proses: {
  label: "Proses",
  w: 160,
  h: 60,
  cls: "flowchart-shape-proses"
 },
 keputusan: {
  label: "Keputusan",
  w: 170,
  h: 110,
  cls: "flowchart-shape-keputusan"
 },
 input: {
  label: "Input/Output",
  w: 160,
  h: 60,
  cls: "flowchart-shape-input"
 }
};

let flowchartListLoaded_ = false;

let flowchartList_ = [];

let flowchartState_ = null;

let flowchartConnectMode_ = false;

let flowchartConnectFrom_ = null;

let flowchartHapusGarisMode_ = false;

function renderFlowchart(container) {
 container.innerHTML = '<div class="page-header"><h2>Flowchart Builder</h2><div class="page-header-actions">' + '<select class="field-select" id="selectFlowchart" style="min-width:200px;"></select>' + '<button class="btn-outline-custom" id="btnFlowchartBaru"><i class="bi bi-file-earmark-plus"></i> Flowchart Baru</button>' + "</div></div>" + '<div class="toolbar" id="flowchartToolbar" style="flex-wrap:wrap;gap:10px;align-items:flex-start;">' + '<div class="flowchart-palet" id="flowchartPalet">' + '<span class="flowchart-palet-label">Seret ke kanvas (atau klik):</span>' + '<div class="flowchart-palet-item" draggable="true" data-type="mulai"><i class="bi bi-play-circle"></i> Mulai/Selesai</div>' + '<div class="flowchart-palet-item" draggable="true" data-type="proses"><i class="bi bi-square"></i> Proses</div>' + '<div class="flowchart-palet-item" draggable="true" data-type="keputusan"><i class="bi bi-diamond"></i> Keputusan</div>' + '<div class="flowchart-palet-item" draggable="true" data-type="input"><i class="bi bi-file-earmark-text"></i> Input/Output</div>' + "</div>" + '<div class="flowchart-aksi">' + '<button class="btn-outline-custom" id="btnFlowchartHubungkan"><i class="bi bi-arrow-left-right"></i> Hubungkan Garis</button>' + '<button class="btn-outline-custom" id="btnFlowchartHapusGaris" title="Klik garis panah yang mau dihapus"><i class="bi bi-scissors"></i> Hapus Garis</button>' + '<button class="btn-outline-custom" id="btnFlowchartRapikan" title="Rapikan tata letak, jarak, dan posisi (ditengahkan) otomatis"><i class="bi bi-magic"></i> Rapikan Otomatis</button>' + '<button class="btn-primary-custom" id="btnFlowchartSimpan"><i class="bi bi-save"></i> Simpan</button>' + '<button class="btn-danger-custom" id="btnFlowchartHapus"><i class="bi bi-trash"></i> Hapus</button>' + "</div>" + "</div>" + '<div class="card-panel flowchart-viewport" id="flowchartViewport">' + '<div id="flowchartCanvasWrap"></div>' + "</div>";
 flowchartWireControls_();
}

function flowchartKosong_(nama, kategori) {
 return {
  ID: null,
  Nama: nama || "Flowchart Baru",
  Kategori: kategori || FLOWCHART_KATEGORI_OPSI_[0],
  nodes: [],
  edges: []
 };
}

function flowchartLoadList_(afterLoad) {
 runServer("getAllData", [ SHEET_NAMES.FLOWCHART ], function(res) {
  const all = res.data || [];
  flowchartList_ = all.filter(function(r) {
   return r.Kategori !== STRUKTUR_KASTEM_KATEGORI_;
  });
  if (afterLoad) afterLoad();
 }, {
  silent: true
 });
}

function flowchartRenderSelect_() {
 const sel = document.getElementById("selectFlowchart");
 if (!sel) return;
 const currentId = flowchartState_ && flowchartState_.ID;
 sel.innerHTML = flowchartList_.length ? flowchartList_.map(function(r) {
  return '<option value="' + r.ID + '"' + (r.ID === currentId ? " selected" : "") + ">" + escapeHtml(r.Nama) + " (" + escapeHtml(r.Kategori) + ")</option>";
 }).join("") : '<option value="">(belum ada flowchart tersimpan)</option>';
}

function flowchartBuka_(id) {
 const rec = flowchartList_.find(function(r) {
  return r.ID === id;
 });
 if (!rec) return;
 let data = {};
 try {
  data = JSON.parse(rec.DataJSON || "{}");
 } catch (e) {
  data = {};
 }
 flowchartState_ = {
  ID: rec.ID,
  Nama: rec.Nama,
  Kategori: rec.Kategori,
  nodes: data.nodes || [],
  edges: data.edges || []
 };
 flowchartConnectFrom_ = null;
 flowchartConnectMode_ = false;
 flowchartHapusGarisMode_ = false;
 flowchartRenderSelect_();
 flowchartRenderCanvas_();
}

function flowchartTambahElemen_(type, x, y) {
 const meta = FLOWCHART_SHAPE_META_[type];
 if (!meta) return;
 if (!flowchartState_) flowchartState_ = flowchartKosong_("Flowchart Baru");
 const n = flowchartState_.nodes.length;
 const posisiDefault = {
  x: 40 + n % 4 * 200,
  y: 40 + Math.floor(n / 4) * 140
 };
 flowchartState_.nodes.push({
  id: "f" + Date.now() + "_" + n,
  type: type,
  label: meta.label,
  x: x === null || x === undefined ? posisiDefault.x : x,
  y: y === null || y === undefined ? posisiDefault.y : y
 });
 flowchartRenderCanvas_();
 showToast("success", 'Elemen "' + meta.label + '" ditambahkan — klik dua kali untuk mengubah teksnya.');
}

function flowchartAturModeGaris_(mode) {
 if (mode === "connect") {
  flowchartConnectMode_ = !flowchartConnectMode_;
  flowchartHapusGarisMode_ = false;
 } else if (mode === "hapus") {
  flowchartHapusGarisMode_ = !flowchartHapusGarisMode_;
  flowchartConnectMode_ = false;
 }
 flowchartConnectFrom_ = null;
 const btnHubung = document.getElementById("btnFlowchartHubungkan");
 const btnHapusGaris = document.getElementById("btnFlowchartHapusGaris");
 if (btnHubung) {
  btnHubung.classList.toggle("btn-primary-custom", flowchartConnectMode_);
  btnHubung.classList.toggle("btn-outline-custom", !flowchartConnectMode_);
 }
 if (btnHapusGaris) {
  btnHapusGaris.classList.toggle("btn-primary-custom", flowchartHapusGarisMode_);
  btnHapusGaris.classList.toggle("btn-outline-custom", !flowchartHapusGarisMode_);
 }
}

function flowchartWireControls_() {
 document.querySelectorAll(".flowchart-palet-item").forEach(function(item) {
  item.addEventListener("dragstart", function(ev) {
   ev.dataTransfer.setData("text/plain", item.dataset.type);
   ev.dataTransfer.effectAllowed = "copy";
  });
  item.addEventListener("click", function() {
   flowchartTambahElemen_(item.dataset.type, null, null);
  });
 });
 const viewport = document.getElementById("flowchartViewport");
 viewport.addEventListener("dragover", function(ev) {
  ev.preventDefault();
  ev.dataTransfer.dropEffect = "copy";
 });
 viewport.addEventListener("drop", function(ev) {
  ev.preventDefault();
  const type = ev.dataTransfer.getData("text/plain");
  if (!type) return;
  const inner = document.getElementById("flowchartCanvasInner");
  if (!inner) return;
  const rect = inner.getBoundingClientRect();
  const x = ev.clientX - rect.left - 60;
  const y = ev.clientY - rect.top - 25;
  flowchartTambahElemen_(type, Math.max(10, Math.round(x)), Math.max(10, Math.round(y)));
 });
 document.getElementById("selectFlowchart").onchange = function(e) {
  if (e.target.value) flowchartBuka_(e.target.value);
 };
 document.getElementById("btnFlowchartBaru").onclick = function() {
  openModal("Flowchart Baru", field("Nama Flowchart", "f_flowchartNamaBaru", "Flowchart Baru") + selectField("Kategori / Jenis Alur", "f_flowchartKategoriBaru", FLOWCHART_KATEGORI_OPSI_, FLOWCHART_KATEGORI_OPSI_[0]), '<button class="btn-outline-custom" onclick="closeModal()">Batal</button>' + '<button class="btn-primary-custom" id="btnFlowchartBuatSimpan">Buat</button>');
  document.getElementById("btnFlowchartBuatSimpan").onclick = function() {
   const nama = val("f_flowchartNamaBaru") || "Flowchart Baru";
   const kategori = val("f_flowchartKategoriBaru") || FLOWCHART_KATEGORI_OPSI_[0];
   flowchartState_ = flowchartKosong_(nama, kategori);
   flowchartConnectFrom_ = null;
   flowchartConnectMode_ = false;
   flowchartHapusGarisMode_ = false;
   closeModal();
   flowchartRenderCanvas_();
   showToast("info", "Flowchart baru dibuat — seret elemen ke kanvas, lalu klik Simpan supaya tidak hilang.");
  };
 };
 document.getElementById("btnFlowchartHubungkan").onclick = function() {
  flowchartAturModeGaris_("connect");
  showToast("info", flowchartConnectMode_ ? "Mode Hubungkan aktif — klik dua elemen berurutan untuk membuat garis panah, klik lagi tombol ini untuk mematikan." : "Mode Hubungkan dimatikan.");
  flowchartRenderCanvas_();
 };
 document.getElementById("btnFlowchartHapusGaris").onclick = function() {
  flowchartAturModeGaris_("hapus");
  showToast("info", flowchartHapusGarisMode_ ? "Mode Hapus Garis aktif — klik garis panah yang mau dihapus, klik lagi tombol ini untuk mematikan." : "Mode Hapus Garis dimatikan.");
  flowchartRenderCanvas_();
 };
 document.getElementById("btnFlowchartRapikan").onclick = flowchartRapikan_;
 document.getElementById("btnFlowchartSimpan").onclick = function() {
  if (!flowchartState_ || !flowchartState_.nodes.length) {
   showToast("error", "Seret minimal satu elemen ke kanvas sebelum menyimpan.");
   return;
  }
  const payload = {
   Nama: flowchartState_.Nama,
   Kategori: flowchartState_.Kategori,
   data: {
    nodes: flowchartState_.nodes,
    edges: flowchartState_.edges
   }
  };
  if (flowchartState_.ID) payload.ID = flowchartState_.ID;
  runServer("saveFlowchart", [ payload ], function(res) {
   flowchartState_.ID = res.data && res.data.ID || flowchartState_.ID;
   showToast("success", 'Flowchart "' + flowchartState_.Nama + '" berhasil disimpan.');
   flowchartLoadList_(function() {
    flowchartRenderSelect_();
    const sel = document.getElementById("selectFlowchart");
    if (sel) {
     sel.scrollIntoView({
      behavior: "smooth",
      block: "center"
     });
     sel.classList.remove("kastem-select-highlight");
     void sel.offsetWidth;
     sel.classList.add("kastem-select-highlight");
     setTimeout(function() {
      sel.classList.remove("kastem-select-highlight");
     }, 1500);
    }
   });
  });
 };
 document.getElementById("btnFlowchartHapus").onclick = function() {
  if (!flowchartState_ || !flowchartState_.ID) {
   showToast("error", "Flowchart ini belum disimpan, tidak ada yang perlu dihapus.");
   return;
  }
  confirmDelete(SHEET_NAMES.FLOWCHART, flowchartState_.ID, function() {
   flowchartLoadList_(function() {
    flowchartRenderSelect_();
    if (flowchartList_.length) {
     flowchartBuka_(flowchartList_[0].ID);
    } else {
     flowchartState_ = flowchartKosong_("Flowchart Baru");
     flowchartRenderCanvas_();
    }
   });
  });
 };
 flowchartLoadList_(function() {
  flowchartRenderSelect_();
  if (flowchartList_.length) {
   flowchartBuka_(flowchartList_[0].ID);
  } else {
   flowchartState_ = flowchartKosong_("Flowchart Baru");
   flowchartRenderCanvas_();
  }
 });
}

function flowchartRapikan_() {
 if (!flowchartState_ || !flowchartState_.nodes.length) {
  showToast("error", "Belum ada elemen untuk dirapikan.");
  return;
 }
 const nodes = flowchartState_.nodes;
 const edges = flowchartState_.edges;
 const GAP_X = 40, ROW_H = 140, MARGIN = 40;
 function lebar_(n) {
  return (FLOWCHART_SHAPE_META_[n.type] || FLOWCHART_SHAPE_META_.proses).w;
 }
 function tinggi_(n) {
  return (FLOWCHART_SHAPE_META_[n.type] || FLOWCHART_SHAPE_META_.proses).h;
 }
 const childrenOf = {}, hasParent = {};
 nodes.forEach(function(n) {
  childrenOf[n.id] = [];
 });
 edges.forEach(function(e) {
  if (childrenOf[e.from] !== undefined && childrenOf[e.to] !== undefined) {
   childrenOf[e.from].push(e.to);
   hasParent[e.to] = true;
  }
 });
 let roots = nodes.filter(function(n) {
  return !hasParent[n.id];
 });
 if (!roots.length) roots = [ nodes[0] ];
 const level = {};
 function sebarLevel_(startId) {
  const queue = [ startId ];
  level[startId] = level[startId] === undefined ? 0 : level[startId];
  while (queue.length) {
   const id = queue.shift();
   (childrenOf[id] || []).forEach(function(cid) {
    if (level[cid] === undefined) {
     level[cid] = level[id] + 1;
     queue.push(cid);
    }
   });
  }
 }
 roots.forEach(function(r) {
  if (level[r.id] === undefined) sebarLevel_(r.id);
 });
 nodes.forEach(function(n) {
  if (level[n.id] === undefined) sebarLevel_(n.id);
 });
 const rows = {};
 nodes.forEach(function(n) {
  const lv = level[n.id];
  if (!rows[lv]) rows[lv] = [];
  rows[lv].push(n);
 });
 const levelKeys = Object.keys(rows).map(Number).sort(function(a, b) {
  return a - b;
 });
 const rowWidths = {};
 levelKeys.forEach(function(lv) {
  let w = 0;
  rows[lv].forEach(function(n, i) {
   w += lebar_(n) + (i > 0 ? GAP_X : 0);
  });
  rowWidths[lv] = w;
 });
 const maxRowWidth = Math.max.apply(null, levelKeys.map(function(lv) {
  return rowWidths[lv];
 }));
 levelKeys.forEach(function(lv) {
  const rowNodes = rows[lv];
  let cursorX = MARGIN + (maxRowWidth - rowWidths[lv]) / 2;
  let tinggiBarisMax = 0;
  rowNodes.forEach(function(n) {
   tinggiBarisMax = Math.max(tinggiBarisMax, tinggi_(n));
  });
  rowNodes.forEach(function(n) {
   n.x = Math.round(cursorX);
   n.y = Math.round(MARGIN + lv * ROW_H + (tinggiBarisMax - tinggi_(n)) / 2);
   cursorX += lebar_(n) + GAP_X;
  });
 });
 const totalWidth = maxRowWidth + MARGIN * 2;
 const viewportWidth = flowchartLebarViewport_();
 const centerOffset = Math.max(0, Math.round((viewportWidth - totalWidth) / 2));
 if (centerOffset > 0) {
  nodes.forEach(function(n) {
   n.x += centerOffset;
  });
 }
 flowchartConnectFrom_ = null;
 flowchartConnectMode_ = false;
 flowchartHapusGarisMode_ = false;
 flowchartRenderCanvas_();
 showToast("success", "Flowchart berhasil dirapikan otomatis.");
}

function flowchartLebarViewport_() {
 const el = document.getElementById("flowchartViewport");
 return el && el.clientWidth ? el.clientWidth : 1200;
}

function flowchartRenderCanvas_() {
 const canvas = document.getElementById("flowchartCanvasWrap");
 if (!canvas) return;
 if (!flowchartState_) flowchartState_ = flowchartKosong_("Flowchart Baru");
 const st = flowchartState_;
 let maxX = flowchartLebarViewport_(), maxY = 500;
 st.nodes.forEach(function(n) {
  const meta = FLOWCHART_SHAPE_META_[n.type] || FLOWCHART_SHAPE_META_.proses;
  maxX = Math.max(maxX, n.x + meta.w + 60);
  maxY = Math.max(maxY, n.y + meta.h + 60);
 });
 canvas.innerHTML = '<div class="kastem-canvas-wrap" id="flowchartCanvasInner" style="width:' + maxX + "px;height:" + maxY + 'px;">' + '<svg class="kastem-edge-svg" id="flowchartEdgeSvg"></svg>' + (st.nodes.length ? "" : '<div class="kastem-empty-hint">Seret elemen dari palet di atas ke sini untuk mulai membuat flowchart.</div>') + "</div>";
 const wrap = document.getElementById("flowchartCanvasInner");
 st.nodes.forEach(function(node) {
  const meta = FLOWCHART_SHAPE_META_[node.type] || FLOWCHART_SHAPE_META_.proses;
  const box = document.createElement("div");
  box.className = "flowchart-box " + meta.cls + (flowchartConnectFrom_ === node.id ? " connect-from" : "");
  box.style.left = node.x + "px";
  box.style.top = node.y + "px";
  box.style.width = meta.w + "px";
  box.style.height = meta.h + "px";
  box.innerHTML = node.type === "keputusan" ? '<div class="kastem-box-del" title="Hapus elemen">&times;</div>' + '<div class="flowchart-diamond-inner"><div class="flowchart-box-label">' + escapeHtml(node.label) + "</div></div>" : '<div class="kastem-box-del" title="Hapus elemen">&times;</div>' + '<div class="flowchart-box-label">' + escapeHtml(node.label) + "</div>";
  wrap.appendChild(box);
  box.querySelector(".kastem-box-del").onclick = function(ev) {
   ev.stopPropagation();
   flowchartState_.nodes = flowchartState_.nodes.filter(function(n) {
    return n.id !== node.id;
   });
   flowchartState_.edges = flowchartState_.edges.filter(function(ed) {
    return ed.from !== node.id && ed.to !== node.id;
   });
   flowchartRenderCanvas_();
  };
  box.ondblclick = function(ev) {
   ev.stopPropagation();
   openModal("Ubah Teks Elemen", field("Teks", "f_flowchartLabel", node.label), '<button class="btn-outline-custom" onclick="closeModal()">Batal</button>' + '<button class="btn-primary-custom" id="btnFlowchartLabelSimpan">Simpan</button>');
   document.getElementById("btnFlowchartLabelSimpan").onclick = function() {
    node.label = val("f_flowchartLabel") || node.label;
    closeModal();
    flowchartRenderCanvas_();
   };
  };
  box.onclick = function(ev) {
   if (!flowchartConnectMode_) return;
   ev.stopPropagation();
   if (!flowchartConnectFrom_) {
    flowchartConnectFrom_ = node.id;
    flowchartRenderCanvas_();
   } else if (flowchartConnectFrom_ === node.id) {
    flowchartConnectFrom_ = null;
    flowchartRenderCanvas_();
   } else {
    const from = flowchartConnectFrom_;
    const exists = flowchartState_.edges.some(function(ed) {
     return ed.from === from && ed.to === node.id;
    });
    if (!exists) flowchartState_.edges.push({
     from: from,
     to: node.id
    });
    flowchartConnectFrom_ = null;
    flowchartRenderCanvas_();
   }
  };
  box.addEventListener("mousedown", function(ev) {
   if (flowchartConnectMode_ || flowchartHapusGarisMode_ || ev.target.closest(".kastem-box-del")) return;
   ev.preventDefault();
   const startX = ev.clientX, startY = ev.clientY;
   const origX = node.x, origY = node.y;
   let sudahGeser = false;
   function onMove(mv) {
    const dx = mv.clientX - startX, dy = mv.clientY - startY;
    if (!sudahGeser && Math.abs(dx) < 3 && Math.abs(dy) < 3) return;
    sudahGeser = true;
    node.x = origX + dx;
    node.y = origY + dy;
    box.style.left = node.x + "px";
    box.style.top = node.y + "px";
    flowchartRedrawEdges_();
   }
   function onUp() {
    document.removeEventListener("mousemove", onMove);
    document.removeEventListener("mouseup", onUp);
    if (sudahGeser) flowchartRenderCanvas_();
   }
   document.addEventListener("mousemove", onMove);
   document.addEventListener("mouseup", onUp);
  });
 });
 flowchartRedrawEdges_();
}

function flowchartRedrawEdges_() {
 const svg = document.getElementById("flowchartEdgeSvg");
 const wrap = document.getElementById("flowchartCanvasInner");
 if (!svg || !wrap || !flowchartState_) return;
 svg.setAttribute("width", wrap.offsetWidth);
 svg.setAttribute("height", wrap.offsetHeight);
 const hapusMode = flowchartHapusGarisMode_;
 const defs = '<defs><marker id="flowchartArrowHead" markerWidth="10" markerHeight="10" refX="8" refY="3" orient="auto"><path d="M0,0 L0,6 L9,3 z" fill="var(--border-strong)" /></marker></defs>';
 const garis = flowchartState_.edges.map(function(ed, idx) {
  const a = flowchartState_.nodes.find(function(n) {
   return n.id === ed.from;
  });
  const b = flowchartState_.nodes.find(function(n) {
   return n.id === ed.to;
  });
  if (!a || !b) return "";
  const metaA = FLOWCHART_SHAPE_META_[a.type] || FLOWCHART_SHAPE_META_.proses;
  const metaB = FLOWCHART_SHAPE_META_[b.type] || FLOWCHART_SHAPE_META_.proses;
  const ax = a.x + metaA.w / 2, ay = a.y + metaA.h / 2;
  const bxTengah = b.x + metaB.w / 2, byTengah = b.y + metaB.h / 2;
  const dx = bxTengah - ax, dy = byTengah - ay;
  const jarak = Math.sqrt(dx * dx + dy * dy) || 1;
  const tarikMundur = Math.min(metaB.w, metaB.h) / 2.3;
  const bx = bxTengah - dx / jarak * tarikMundur;
  const by = byTengah - dy / jarak * tarikMundur;
  const hit = hapusMode ? '<line data-edge-idx="' + idx + '" x1="' + ax + '" y1="' + ay + '" x2="' + bx + '" y2="' + by + '" class="kastem-edge-hit" style="stroke:transparent;stroke-width:14;cursor:pointer;pointer-events:stroke;" />' : "";
  return hit + '<line x1="' + ax + '" y1="' + ay + '" x2="' + bx + '" y2="' + by + '" style="stroke:var(--border-strong);stroke-width:1.5;pointer-events:none;" marker-end="url(#flowchartArrowHead)" />';
 }).join("");
 svg.innerHTML = defs + garis;
 if (hapusMode) {
  svg.querySelectorAll(".kastem-edge-hit").forEach(function(hitLine) {
   const garisAsli = hitLine.nextElementSibling;
   hitLine.addEventListener("mouseenter", function() {
    if (garisAsli) {
     garisAsli.style.stroke = "var(--error)";
     garisAsli.style.strokeWidth = "2.5";
    }
   });
   hitLine.addEventListener("mouseleave", function() {
    if (garisAsli) {
     garisAsli.style.stroke = "var(--border-strong)";
     garisAsli.style.strokeWidth = "1.5";
    }
   });
   hitLine.addEventListener("click", function(ev) {
    ev.stopPropagation();
    const idx = parseInt(hitLine.getAttribute("data-edge-idx"), 10);
    flowchartState_.edges.splice(idx, 1);
    flowchartRenderCanvas_();
    showToast("success", "Garis panah berhasil dihapus.");
   });
  });
 }
}

const DIREKTORI_STATUS_OPSI_ = [ "Direncanakan", "Aktif" ];

function renderDirektori(container) {
 container.innerHTML = '<div class="page-header"><h2>Direktori Fungsi Lintas Departemen</h2><div class="page-header-actions">' + syncButtonHtml("btnSyncDirektori") + '<button class="btn-primary-custom" id="btnAddDirektori"><i class="bi bi-plus-lg"></i> Tambah Fungsi</button>' + "</div></div>" + '<div class="toolbar" style="flex-wrap:wrap;">' + '<div class="field-group" style="flex:1;min-width:200px;"><label class="field-label">Cari</label><input class="field-input" id="searchDirektori" placeholder="Cari nama/deskripsi fungsi..."></div>' + '<div class="field-group" style="min-width:200px;"><label class="field-label">Departemen</label><select class="field-select" id="filterDepartemenDirektori"><option value="">Semua Departemen</option></select></div>' + '<div class="field-group" style="min-width:170px;"><label class="field-label">Status</label><select class="field-select" id="filterStatusDirektori"><option value="">Semua Status</option>' + DIREKTORI_STATUS_OPSI_.map(s => '<option value="' + s + '">' + s + "</option>").join("") + "</select></div>" + "</div>" + '<div class="grid-3" id="direktoriGrid"></div>';
 document.getElementById("btnAddDirektori").onclick = () => openDirektoriForm(null, loadDirektoriData);
 const direktoriGrid = mountPagedCards({
  containerEl: document.getElementById("direktoriGrid"),
  sheetName: SHEET_NAMES.DIREKTORI_FUNGSI,
  pageSize: 9,
  loadingMessage: "Memuat direktori fungsi...",
  emptyMessage: "Belum ada data direktori fungsi",
  searchInputEl: document.getElementById("searchDirektori"),
  searchKeys: [ "NamaFungsi", "Deskripsi" ],
  extraFilters: function() {
   return [ {
    key: "Departemen",
    value: val("filterDepartemenDirektori")
   }, {
    key: "Status",
    value: val("filterStatusDirektori")
   } ];
  },
  cardRenderer: rows => rows.map(r => '<div class="card-panel">' + '<div class="text-sm text-tertiary" style="margin-bottom:2px;"><i class="bi bi-building"></i> ' + escapeHtml(r.Departemen || "-") + "</div>" + '<div class="fw-600">' + escapeHtml(r.NamaFungsi) + "</div>" + '<div class="text-sm text-secondary" style="margin-bottom:8px;">' + escapeHtml(r.Deskripsi || "") + "</div>" + badgeFor(r.Status) + '<div style="margin-top:10px;display:flex;gap:6px;">' + '<button class="btn-outline-custom" data-edit-direktori="' + r.ID + '" style="height:32px;padding:0 12px;">Ubah</button>' + '<button class="btn-danger-custom" data-hapus-direktori="' + r.ID + '" style="height:32px;padding:0 12px;">Hapus</button>' + "</div>" + "</div>").join(""),
  afterRender: function(rows) {
   document.getElementById("direktoriGrid").querySelectorAll("[data-edit-direktori]").forEach(btn => btn.onclick = function() {
    const rec = rows.find(r => r.ID === this.dataset.editDirektori);
    if (rec) openDirektoriForm(rec, loadDirektoriData);
   });
   document.getElementById("direktoriGrid").querySelectorAll("[data-hapus-direktori]").forEach(btn => btn.onclick = function() {
    confirmDelete(SHEET_NAMES.DIREKTORI_FUNGSI, this.dataset.hapusDirektori, loadDirektoriData);
   });
  }
 });
 function loadDirektoriDeptOptions() {
  const sel = document.getElementById("filterDepartemenDirektori");
  const current = sel ? sel.value : "";
  runServer("getSheetFilterValues", [ SHEET_NAMES.DIREKTORI_FUNGSI, "Departemen" ], function(res) {
   const values = res.data && res.data.values || [];
   if (!sel) return;
   sel.innerHTML = '<option value="">Semua Departemen</option>' + values.map(v => '<option value="' + escapeHtml(v) + '">' + escapeHtml(v) + "</option>").join("");
   if (current && values.indexOf(current) !== -1) sel.value = current;
  }, {
   silent: true
  });
 }
 function loadDirektoriData() {
  direktoriGrid.reload();
  loadDirektoriDeptOptions();
 }
 wireSyncButton("btnSyncDirektori", SHEET_NAMES.DIREKTORI_FUNGSI, loadDirektoriData);
 loadDirektoriDeptOptions();
 document.getElementById("filterDepartemenDirektori").onchange = () => direktoriGrid.reload();
 document.getElementById("filterStatusDirektori").onchange = () => direktoriGrid.reload();
}

function openDirektoriForm(rec, onDone) {
 const isEdit = !!rec;
 const body = field("Departemen", "f_direktoriDept", rec ? rec.Departemen : "", true) + field("Nama Fungsi", "f_direktoriNama", rec ? rec.NamaFungsi : "", true) + textareaField("Deskripsi", "f_direktoriDesk", rec ? rec.Deskripsi : "") + selectField("Status", "f_direktoriStatus", DIREKTORI_STATUS_OPSI_, rec ? rec.Status : "Direncanakan");
 openModal(isEdit ? "Ubah Fungsi" : "Tambah Fungsi", body, '<button class="btn-outline-custom" onclick="closeModal()">Batal</button>' + '<button class="btn-primary-custom" id="btnSaveDirektori">Simpan</button>');
 document.getElementById("btnSaveDirektori").onclick = function() {
  const dept = val("f_direktoriDept").trim();
  const nama = val("f_direktoriNama").trim();
  if (!dept || !nama) {
   showToast("error", "Departemen dan Nama Fungsi wajib diisi.");
   return;
  }
  const payload = {
   Departemen: dept,
   NamaFungsi: nama,
   Deskripsi: val("f_direktoriDesk").trim(),
   Status: val("f_direktoriStatus")
  };
  if (isEdit) payload.ID = rec.ID;
  const btn = this;
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner-border spinner-border-sm"></span> Menyimpan...';
  runServer(isEdit ? "updateRecord" : "addRecord", [ SHEET_NAMES.DIREKTORI_FUNGSI, payload ], function(res) {
   closeModal();
   showToast("success", res.message || "Data berhasil disimpan.");
   if (onDone) onDone();
  }, {
   onError: function() {
    btn.disabled = false;
    btn.innerHTML = "Simpan";
   }
  });
 };
}

const HAK_AKSES_MODUL_OPSI_ = [ {
 value: "dashboard",
 label: "Dashboard"
}, {
 value: "karyawan",
 label: "Data Karyawan"
}, {
 value: "aset",
 label: "Data Aset"
}, {
 value: "absensi",
 label: "Absensi & Cuti"
}, {
 value: "disiplin",
 label: "Disiplin / SP"
}, {
 value: "payroll",
 label: "Payroll"
}, {
 value: "surat",
 label: "Generator Surat"
}, {
 value: "laporan",
 label: "Laporan & Target"
}, {
 value: "headline",
 label: "Headline News"
}, {
 value: "struktur",
 label: "Struktur Organisasi"
}, {
 value: "flowchart",
 label: "Flowchart Builder"
}, {
 value: "direktori",
 label: "Direktori Fungsi"
}, {
 value: "audittrail",
 label: "Audit Trail"
}, {
 value: "panduan",
 label: "Panduan Penggunaan"
}, {
 value: "pengaturan",
 label: "Pengaturan"
}, {
 value: "titikarea",
 label: "Titik Area Kerja"
} ];

const HAK_AKSES_LEVEL_OPSI_ = [ {
 value: "tanpa_akses",
 label: "Tanpa Akses"
}, {
 value: "lihat",
 label: "Lihat Saja"
}, {
 value: "kelola",
 label: "Kelola (penuh)"
} ];

const HAK_AKSES_JABATAN_OPSI_ = [ "Super Admin", "Direktur", "Manager", "SPV", "Admin", "Karyawan" ];

const HAK_AKSES_PRESET_ = {
 "Super Admin": {
  dashboard: "kelola",
  karyawan: "kelola",
  aset: "kelola",
  absensi: "kelola",
  disiplin: "kelola",
  payroll: "kelola",
  surat: "kelola",
  laporan: "kelola",
  headline: "kelola",
  struktur: "kelola",
  flowchart: "kelola",
  direktori: "kelola",
  audittrail: "kelola",
  panduan: "kelola",
  pengaturan: "kelola"
 },
 Direktur: {
  dashboard: "lihat",
  karyawan: "lihat",
  aset: "lihat",
  absensi: "lihat",
  disiplin: "lihat",
  payroll: "lihat",
  surat: "lihat",
  laporan: "kelola",
  headline: "lihat",
  struktur: "lihat",
  flowchart: "lihat",
  direktori: "lihat",
  audittrail: "lihat",
  panduan: "lihat",
  pengaturan: "tanpa_akses"
 },
 Manager: {
  dashboard: "kelola",
  karyawan: "kelola",
  aset: "kelola",
  absensi: "kelola",
  disiplin: "kelola",
  payroll: "kelola",
  surat: "kelola",
  laporan: "kelola",
  headline: "kelola",
  struktur: "kelola",
  flowchart: "kelola",
  direktori: "kelola",
  audittrail: "lihat",
  panduan: "lihat",
  pengaturan: "tanpa_akses"
 },
 SPV: {
  dashboard: "lihat",
  karyawan: "lihat",
  aset: "lihat",
  absensi: "lihat",
  disiplin: "lihat",
  payroll: "tanpa_akses",
  surat: "tanpa_akses",
  laporan: "lihat",
  headline: "lihat",
  struktur: "tanpa_akses",
  flowchart: "tanpa_akses",
  direktori: "tanpa_akses",
  audittrail: "tanpa_akses",
  panduan: "lihat",
  pengaturan: "tanpa_akses"
 },
 Admin: {
  dashboard: "kelola",
  karyawan: "kelola",
  aset: "kelola",
  absensi: "kelola",
  disiplin: "lihat",
  payroll: "lihat",
  surat: "kelola",
  laporan: "lihat",
  headline: "lihat",
  struktur: "lihat",
  flowchart: "lihat",
  direktori: "kelola",
  audittrail: "lihat",
  panduan: "lihat",
  pengaturan: "tanpa_akses"
 },
 Karyawan: {
  dashboard: "tanpa_akses",
  karyawan: "tanpa_akses",
  aset: "tanpa_akses",
  absensi: "tanpa_akses",
  disiplin: "tanpa_akses",
  payroll: "tanpa_akses",
  surat: "tanpa_akses",
  laporan: "tanpa_akses",
  headline: "tanpa_akses",
  struktur: "tanpa_akses",
  flowchart: "tanpa_akses",
  direktori: "tanpa_akses",
  audittrail: "tanpa_akses",
  panduan: "tanpa_akses",
  pengaturan: "tanpa_akses"
 }
};

function renderPengaturan(container) {
 container.innerHTML = '<div class="page-header"><h2>Pengaturan</h2><div class="page-header-actions">' + syncButtonHtml("btnSyncPengaturan") + "</div></div>" + '<div class="tabs-underline">' + '<div class="tab-item active" data-stab="akses">Hak Akses Staf HRD</div>' + '<div class="tab-item" data-stab="logo">Logo Perusahaan</div>' + '<div class="tab-item" data-stab="surat">Identitas Surat</div>' + '<div class="tab-item" data-stab="param">Parameter BPJS & Pesangon</div>' + '<div class="tab-item" data-stab="integrasi">Integrasi Lanjutan</div>' + "</div>" + '<div id="stabAkses">' + '<div class="toolbar" style="margin-bottom:10px;"><button class="btn-primary-custom" id="btnKelolaAkses"><i class="bi bi-shield-lock"></i> Kelola Hak Akses Staf</button></div>' + '<div id="aksesTable"></div>' + "</div>" + '<div id="stabLogo" class="d-none">' + '<p class="disclaimer-note">Logo perusahaan tampil di sidebar, portal karyawan, layar Masuk (perangkat yang sudah mengingat perusahaan), kop slip gaji Payroll, dan kop surat. Format JPG/PNG, maksimal 2 MB, disarankan gambar persegi.</p>' + '<div class="card-panel"><div class="card-panel-header"><h3>Logo Perusahaan</h3></div>' + '<div class="dropzone" id="dropzoneLogoAplikasi" style="margin-bottom:14px; cursor:pointer;">' + '<div id="previewLogoAplikasi"><i class="bi bi-image" style="font-size:20px;"></i></div>' + "<div>Klik untuk upload logo perusahaan (disarankan gambar persegi, PNG/JPG maks. 2 MB)</div>" + "</div>" + '<input type="file" id="inputLogoAplikasi" accept="image/png,image/jpeg" class="d-none">' + '<button type="button" class="btn-danger-custom" id="btnHapusLogoAplikasi" style="margin-bottom:14px; padding:6px 12px; font-size:13px;">' + '<i class="bi bi-trash"></i> Hapus Logo Perusahaan (kembali ke inisial nama perusahaan)</button>' + '<button class="btn-primary-custom" id="btnSaveLogoAplikasi" style="display:block;">Simpan</button>' + "</div>" + "</div>" + '<div id="stabSurat" class="d-none">' + '<p class="disclaimer-note">Kop surat, header, dan footer pada semua surat yang diterbitkan (Generator Surat & tombol "Terbitkan Surat Tindakan" di Disiplin/SP) mengikuti identitas di bawah ini. Kosongkan bagian yang tidak perlu — surat tetap terbit meski belum lengkap.</p>' + '<div class="card-panel"><div class="card-panel-header"><h3>Logo Perusahaan</h3></div>' + '<div class="dropzone" id="dropzoneLogoPerusahaan" style="margin-bottom:14px; cursor:pointer;">' + '<div id="previewLogoPerusahaan"><i class="bi bi-image" style="font-size:20px;"></i></div>' + "<div>Logo Perusahaan (opsional) — klik untuk upload, tampil di kop surat</div>" + "</div>" + '<input type="file" id="inputLogoPerusahaan" accept="image/*" class="d-none">' + '<div class="section-title">Page Layout Logo</div>' + '<div class="field-grid-2">' + selectField("Posisi Logo di Kop Surat", "f_suratLogoPosisi", [ "Kiri", "Tengah", "Kanan" ], "Kiri") + selectField("Ukuran Logo", "f_suratLogoUkuran", [ "Kecil", "Sedang", "Besar" ], "Sedang") + "</div>" + "</div>" + '<div class="card-panel" style="margin-top:14px;"><div class="card-panel-header"><h3>Identitas & Alamat Perusahaan</h3></div>' + '<div class="field-grid-2">' + field("Nama Perusahaan", "f_appName", "") + field("Kota (untuk tanggal surat, cth: Cianjur)", "f_companyCity", "") + field("Telepon", "f_companyPhone", "") + field("Email", "f_companyEmail", "") + "</div>" + textareaField("Alamat Perusahaan", "f_companyAddress", "") + "</div>" + '<div class="card-panel" style="margin-top:14px;"><div class="card-panel-header"><h3>Penandatangan & Footer Surat</h3></div>' + '<div class="field-grid-2">' + field("Nama Penandatangan Default", "f_suratPenandatanganNama", "") + field("Jabatan Penandatangan", "f_suratPenandatanganJabatan", "Manajer HRD") + "</div>" + field("Teks Footer Surat (opsional, kosongkan untuk teks bawaan)", "f_suratFooterText", "") + "</div>" + '<div class="card-panel" style="margin-top:14px;"><div class="card-panel-header"><h3>Tanda Tangan & Stempel Perusahaan</h3></div>' + '<p class="disclaimer-note">Opsional. Kalau diunggah, gambar tanda tangan & stempel akan otomatis disisipkan di ruang tanda tangan pada setiap surat yang diterbitkan (menggantikan ruang kosong untuk tanda tangan manual). Fitur "Hapus latar belakang otomatis" mengubah warna putih/terang di sekitar tinta tanda tangan/stempel menjadi transparan langsung di browser Kang (bukan API berbayar) — hasil terbaik untuk foto/scan di atas kertas putih polos; kalau latar belakangnya tidak polos, hasilnya mungkin kurang rapi, matikan centangnya kalau begitu.</p>' + '<div class="field-grid-2">' + "<div>" + '<div class="dropzone" id="dropzoneTandaTangan" style="margin-bottom:6px; cursor:pointer;">' + '<div id="previewTandaTangan"><i class="bi bi-pen" style="font-size:20px;"></i></div>' + "<div>Tanda Tangan — klik untuk upload</div>" + "</div>" + '<input type="file" id="inputTandaTangan" accept="image/*" class="d-none">' + '<label class="text-sm text-secondary" style="display:flex; align-items:center; gap:6px; margin-top:4px;">' + '<input type="checkbox" id="chkHapusBgTandaTangan" checked> Hapus latar belakang otomatis' + "</label>" + '<button type="button" class="btn-danger-custom" id="btnHapusTandaTangan" style="margin-top:6px; padding:6px 12px; font-size:13px;">' + '<i class="bi bi-trash"></i> Hapus Tanda Tangan</button>' + "</div>" + "<div>" + '<div class="dropzone" id="dropzoneStempel" style="margin-bottom:6px; cursor:pointer;">' + '<div id="previewStempel"><i class="bi bi-patch-check" style="font-size:20px;"></i></div>' + "<div>Stempel Perusahaan — klik untuk upload</div>" + "</div>" + '<input type="file" id="inputStempel" accept="image/*" class="d-none">' + '<label class="text-sm text-secondary" style="display:flex; align-items:center; gap:6px; margin-top:4px;">' + '<input type="checkbox" id="chkHapusBgStempel" checked> Hapus latar belakang otomatis' + "</label>" + '<button type="button" class="btn-danger-custom" id="btnHapusStempel" style="margin-top:6px; padding:6px 12px; font-size:13px;">' + '<i class="bi bi-trash"></i> Hapus Stempel</button>' + "</div>" + "</div>" + '<div class="section-title">Page Layout Tanda Tangan & Stempel</div>' + '<div class="field-grid-2">' + selectField("Ukuran Tanda Tangan", "f_suratTandaTanganUkuran", [ "Kecil", "Sedang", "Besar" ], "Sedang") + selectField("Ukuran Stempel", "f_suratStempelUkuran", [ "Kecil", "Sedang", "Besar" ], "Sedang") + selectField("Posisi Stempel terhadap Tanda Tangan", "f_suratStempelPosisi", [ "Kanan", "Kiri", "Tumpang Tindih" ], "Kanan") + "</div>" + "</div>" + '<div class="card-panel" style="margin-top:14px;"><div class="card-panel-header"><h3>Page Layout Surat</h3></div>' + '<p class="disclaimer-note">Mengatur ukuran kertas, margin, ukuran font, dan spasi baris pada surat yang diterbitkan (Generator Surat & Terbitkan Surat Tindakan). Surat pendek akan otomatis muat 1 halaman mengikuti pengaturan ini — surat yang isinya memang panjang tetap melebar ke halaman berikutnya secara wajar.</p>' + '<div class="field-grid-2">' + selectField("Ukuran Kertas", "f_suratUkuranKertas", [ "A4", "Letter", "Legal", "F4" ], "A4") + selectField("Orientasi", "f_suratOrientasi", [ "Portrait", "Landscape" ], "Portrait") + field("Ukuran Font Isi Surat (pt)", "f_suratUkuranFont", "11", false, "number") + field("Spasi Baris (cth: 1, 1.15, 1.5)", "f_suratSpasiBaris", "1.15", false, "number") + "</div>" + '<div class="section-title">Margin Halaman (mm)</div>' + '<div class="field-grid-2">' + field("Margin Atas", "f_suratMarginAtas", "15", false, "number") + field("Margin Bawah", "f_suratMarginBawah", "15", false, "number") + field("Margin Kiri", "f_suratMarginKiri", "20", false, "number") + field("Margin Kanan", "f_suratMarginKanan", "20", false, "number") + "</div>" + "</div>" + '<button class="btn-primary-custom" id="btnSaveIdentitasSurat" style="margin-top:10px;">Simpan</button>' + "</div>" + '<div id="stabIntegrasi" class="d-none">' + '<p class="disclaimer-note">Opsional. Selama kolom di bawah dikosongkan, aplikasi tetap memakai jalur manual (link WhatsApp wa.me & checksum SHA-256 internal) — tidak ada perubahan perilaku. Isi hanya jika Kang sudah punya akun resmi dari provider terkait.</p>' + '<div class="card-panel"><div class="card-panel-header"><h3>WhatsApp Business API (Pengiriman Otomatis)</h3></div>' + '<div class="field-group"><label class="field-label">Provider</label><select class="field-select" id="f_waProvider">' + '<option value="">(Belum dipakai — manual wa.me)</option><option value="twilio">Twilio</option><option value="meta">Meta Cloud API</option>' + "</select></div>" + '<div class="field-grid-2">' + field("Twilio Account SID", "f_waAccountSid", "") + field("Twilio Auth Token", "f_waAuthToken", "") + "</div>" + field("Twilio WhatsApp From Number (cth 14155238886)", "f_waFromNumber", "") + '<div class="field-grid-2">' + field("Meta Phone Number ID", "f_waPhoneNumberId", "") + field("Meta Access Token", "f_waAccessToken", "") + "</div>" + "</div>" + '<div class="card-panel" style="margin-top:14px;"><div class="card-panel-header"><h3>Tanda Tangan Elektronik Tersertifikasi PSE</h3></div>' + '<div class="field-group"><label class="field-label">Provider</label><select class="field-select" id="f_esignProvider">' + '<option value="">(Belum dipakai — checksum internal)</option><option value="privy">Privy</option><option value="digisign">Digisign</option><option value="vida">VIDA</option>' + "</select></div>" + '<div class="field-grid-2">' + field("API Key", "f_esignApiKey", "") + field("API Secret (jika ada)", "f_esignApiSecret", "") + "</div>" + field("Base URL API Provider", "f_esignBaseUrl", "https://...") + '<p class="disclaimer-note">Endpoint internal memakai template umum <span class="mono">/v1/documents/sign</span> — wajib dicocokkan dengan dokumentasi resmi provider terpilih sebelum dipakai untuk dokumen yang butuh kekuatan hukum.</p>' + "</div>" + '<button class="btn-primary-custom" id="btnSaveIntegrasi" style="margin-top:10px;">Simpan</button>' + "</div>" + '<div id="stabParam" class="d-none">' + '<div class="card-panel"><div class="card-panel-header"><h3>BPJS Ketenagakerjaan</h3></div>' + '<div class="field-grid-2">' + field("JHT — Iuran Perusahaan (desimal, cth 0.037)", "f_bpjsJHTPerusahaan", "0.037") + field("JHT — Iuran Karyawan (desimal)", "f_bpjsJHTKaryawan", "0.02") + field("JKK — Iuran Perusahaan (desimal)", "f_bpjsJKK", "0.0024") + field("JKM — Iuran Perusahaan (desimal)", "f_bpjsJKM", "0.003") + field("JP — Iuran Perusahaan (desimal)", "f_bpjsJPPerusahaan", "0.02") + field("JP — Iuran Karyawan (desimal)", "f_bpjsJPKaryawan", "0.01") + field("JP — Batas Upah (Rp)", "f_bpjsJPBatasUpah", "10547400") + "</div></div>" + '<div class="card-panel" style="margin-top:14px;"><div class="card-panel-header"><h3>BPJS Kesehatan</h3></div>' + '<div class="field-grid-2">' + field("Iuran Perusahaan (desimal, cth 0.04)", "f_bpjsKesehatanPerusahaan", "0.04") + field("Iuran Karyawan (desimal)", "f_bpjsKesehatanKaryawan", "0.01") + field("Batas Upah (Rp)", "f_bpjsKesehatanBatasUpah", "12000000") + "</div></div>" + '<div class="card-panel" style="margin-top:14px;"><div class="card-panel-header"><h3>Pesangon & Kompensasi</h3></div>' + '<div class="field-grid-2">' + field("Pesangon Maks (bulan upah)", "f_pesangonMaksBulan", "9") + field("Penghargaan Masa Kerja Maks (bulan upah)", "f_penghargaanMasaKerjaMaksBulan", "10") + field("Uang Penggantian Hak (desimal, cth 0.15)", "f_uangPenggantianHakPersen", "0.15") + "</div></div>" + '<p class="disclaimer-note">Nilai desimal (bukan persen) — misalnya 3.7% ditulis 0.037. Nilai ini adalah acuan umum dan HARUS diverifikasi terhadap regulasi BPJS/Ketenagakerjaan terbaru sebelum dipakai untuk payroll resmi.</p>' + '<button class="btn-primary-custom" id="btnSaveParam" style="margin-top:10px;">Simpan</button>' + "</div>";
 const PARAM_KEYS = [ "bpjsJHTPerusahaan", "bpjsJHTKaryawan", "bpjsJKK", "bpjsJKM", "bpjsJPPerusahaan", "bpjsJPKaryawan", "bpjsJPBatasUpah", "bpjsKesehatanPerusahaan", "bpjsKesehatanKaryawan", "bpjsKesehatanBatasUpah", "pesangonMaksBulan", "penghargaanMasaKerjaMaksBulan", "uangPenggantianHakPersen" ];
 const INTEGRASI_KEYS = [ "waProvider", "waAccountSid", "waAuthToken", "waFromNumber", "waPhoneNumberId", "waAccessToken", "esignProvider", "esignApiKey", "esignApiSecret", "esignBaseUrl" ];
 const SURAT_IDENTITY_KEYS = [ "appName", "companyCity", "companyPhone", "companyEmail", "companyAddress", "suratPenandatanganNama", "suratPenandatanganJabatan", "suratFooterText", "suratUkuranKertas", "suratOrientasi", "suratMarginAtas", "suratMarginBawah", "suratMarginKiri", "suratMarginKanan", "suratUkuranFont", "suratSpasiBaris", "suratLogoPosisi", "suratLogoUkuran", "suratTandaTanganUkuran", "suratStempelUkuran", "suratStempelPosisi" ];
 let logoAplikasiUrlSaatIni_ = "";
 let logoPerusahaanUrlSaatIni_ = "";
 let tandaTanganUrlSaatIni_ = "";
 let stempelUrlSaatIni_ = "";
 function hapusBackgroundOtomatis_(dataUrl, callback) {
  const imgEl = new Image;
  imgEl.onload = function() {
   try {
    const canvas = document.createElement("canvas");
    canvas.width = imgEl.naturalWidth || imgEl.width;
    canvas.height = imgEl.naturalHeight || imgEl.height;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(imgEl, 0, 0);
    const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const px = frame.data;
    const AMBANG = 235;
    for (let i = 0; i < px.length; i += 4) {
     const r = px[i], g = px[i + 1], b = px[i + 2];
     const kecerahan = (r + g + b) / 3;
     if (kecerahan >= AMBANG) {
      px[i + 3] = 0;
     } else if (kecerahan >= AMBANG - 25) {
      px[i + 3] = Math.round(255 * ((AMBANG - kecerahan) / 25));
     }
    }
    ctx.putImageData(frame, 0, 0);
    callback(canvas.toDataURL("image/png"));
   } catch (e) {
    callback(dataUrl);
   }
  };
  imgEl.onerror = function() {
   callback(dataUrl);
  };
  imgEl.src = dataUrl;
 }
 function pasangUploadGambarSurat_(opts) {
  document.getElementById(opts.dropzoneId).onclick = function() {
   document.getElementById(opts.inputId).click();
  };
  document.getElementById(opts.inputId).onchange = function(e) {
   const file = e.target.files[0];
   if (!file) return;
   const reader = new FileReader;
   reader.onload = function(ev) {
    const dataUrlAsli = ev.target.result;
    const preview = document.getElementById(opts.previewId);
    const chk = document.getElementById(opts.checkboxId);
    const prosesUpload = function(dataUrlUpload) {
     const base64 = dataUrlUpload.split(",")[1];
     preview.innerHTML = '<img src="' + dataUrlUpload + '" style="max-height:60px;border-radius:6px;"><div class="text-sm text-tertiary" style="margin-top:4px;">Mengunggah...</div>';
     runServer("uploadFileToDrive", [ base64, opts.namaFile + "_" + Date.now() + ".png", "image/png" ], function(res) {
      opts.setUrl(res.data && res.data.fileUrl || "");
      preview.innerHTML = '<img src="' + dataUrlUpload + '" style="max-height:60px;border-radius:6px;">';
      showToast("success", 'Berhasil diunggah. Klik "Simpan" di bawah supaya tersimpan permanen.');
     }, {
      onError: function() {
       preview.innerHTML = '<i class="bi bi-image" style="font-size:20px;"></i>';
      }
     });
    };
    if (chk && chk.checked) {
     preview.innerHTML = '<div class="text-sm text-tertiary">Memproses hapus latar belakang...</div>';
     hapusBackgroundOtomatis_(dataUrlAsli, prosesUpload);
    } else {
     prosesUpload(dataUrlAsli);
    }
   };
   reader.readAsDataURL(file);
  };
 }
 container.querySelectorAll(".tab-item").forEach(t => t.onclick = function() {
  container.querySelectorAll(".tab-item").forEach(x => x.classList.remove("active"));
  this.classList.add("active");
  document.getElementById("stabAkses").classList.toggle("d-none", this.dataset.stab !== "akses");
  document.getElementById("stabLogo").classList.toggle("d-none", this.dataset.stab !== "logo");
  document.getElementById("stabSurat").classList.toggle("d-none", this.dataset.stab !== "surat");
  document.getElementById("stabParam").classList.toggle("d-none", this.dataset.stab !== "param");
  document.getElementById("stabIntegrasi").classList.toggle("d-none", this.dataset.stab !== "integrasi");
 });
 document.getElementById("btnSaveParam").onclick = function() {
  const payload = {};
  PARAM_KEYS.forEach(k => {
   payload[k] = val("f_" + k);
  });
  runServer("saveSettingsBatch", [ payload ], function() {
   showToast("success", "Parameter berhasil disimpan");
  });
 };
 document.getElementById("btnSaveIntegrasi").onclick = function() {
  const payload = {};
  INTEGRASI_KEYS.forEach(k => {
   payload[k] = val("f_" + k);
  });
  runServer("saveSettingsBatch", [ payload ], function() {
   showToast("success", "Konfigurasi integrasi disimpan. Jalur manual (wa.me & checksum internal) tetap tersedia sebagai fallback.");
  });
 };
 document.getElementById("btnSaveIdentitasSurat").onclick = function() {
  const payload = {};
  SURAT_IDENTITY_KEYS.forEach(k => {
   payload[k] = val("f_" + k);
  });
  payload.logoUrl = logoPerusahaanUrlSaatIni_;
  payload.tandaTanganUrl = tandaTanganUrlSaatIni_;
  payload.stempelUrl = stempelUrlSaatIni_;
  const btn = this;
  btn.disabled = true;
  btn.innerHTML = "Menyimpan...";
  runServer("saveSettingsBatch", [ payload ], function() {
   btn.disabled = false;
   btn.innerHTML = "Simpan";
   showToast("success", "Identitas surat berhasil disimpan — kop surat, header & footer akan mengikuti pengaturan ini pada surat berikutnya.");
  }, {
   onError: function() {
    btn.disabled = false;
    btn.innerHTML = "Simpan";
   }
  });
 };
 let logoPerusahaanBaru_ = null;
 document.getElementById("dropzoneLogoAplikasi").onclick = function() {
  document.getElementById("inputLogoAplikasi").click();
 };
 document.getElementById("inputLogoAplikasi").onchange = function(e) {
  const file = e.target.files[0];
  if (!file) return;
  if (!/^image\/(png|jpeg)$/.test(file.type)) {
   showToast("error", "Gunakan gambar JPG atau PNG.");
   e.target.value = "";
   return;
  }
  if (file.size > 2 * 1024 * 1024) {
   showToast("error", "Ukuran logo maksimal 2 MB.");
   e.target.value = "";
   return;
  }
  const reader = new FileReader;
  reader.onload = function(ev) {
   const dataUrl = ev.target.result;
   logoPerusahaanBaru_ = {
    base64: dataUrl.split(",")[1],
    name: file.name
   };
   document.getElementById("previewLogoAplikasi").innerHTML = '<img src="' + dataUrl + '" style="max-height:60px;border-radius:6px;"><div class="text-sm text-tertiary" style="margin-top:4px;">Klik "Simpan" untuk memakai logo ini.</div>';
  };
  reader.readAsDataURL(file);
 };
 document.getElementById("btnSaveLogoAplikasi").onclick = function() {
  if (!logoPerusahaanBaru_) {
   showToast("error", "Pilih file logo perusahaan terlebih dahulu.");
   return;
  }
  const btn = this;
  btn.disabled = true;
  btn.innerHTML = "Menyimpan...";
  MTX.simpanLogo({
   logo: logoPerusahaanBaru_
  }).then(function(p) {
   btn.disabled = false;
   btn.innerHTML = "Simpan";
   logoPerusahaanBaru_ = null;
   document.getElementById("previewLogoAplikasi").innerHTML = p.logo ? '<img src="' + escapeHtml(p.logo) + '" style="max-height:60px;border-radius:6px;">' : '<i class="bi bi-image" style="font-size:20px;"></i>';
   showToast("success", "Logo perusahaan berhasil disimpan.");
  }).catch(function(er) {
   btn.disabled = false;
   btn.innerHTML = "Simpan";
   showToast("error", er.message);
  });
 };
 document.getElementById("btnHapusLogoAplikasi").onclick = function() {
  if (!confirm("Hapus logo perusahaan? Sidebar, portal karyawan, slip & surat akan kembali memakai inisial nama perusahaan.")) return;
  const btn = this;
  btn.disabled = true;
  MTX.simpanLogo({
   hapus: true
  }).then(function() {
   btn.disabled = false;
   logoPerusahaanBaru_ = null;
   document.getElementById("previewLogoAplikasi").innerHTML = '<i class="bi bi-image" style="font-size:20px;"></i>';
   showToast("success", "Logo perusahaan berhasil dihapus.");
  }).catch(function(er) {
   btn.disabled = false;
   showToast("error", er.message);
  });
 };
 document.getElementById("dropzoneLogoPerusahaan").onclick = function() {
  document.getElementById("inputLogoPerusahaan").click();
 };
 document.getElementById("inputLogoPerusahaan").onchange = function(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader;
  reader.onload = function(ev) {
   const dataUrl = ev.target.result;
   const base64 = dataUrl.split(",")[1];
   const preview = document.getElementById("previewLogoPerusahaan");
   preview.innerHTML = '<img src="' + dataUrl + '" style="max-height:60px;border-radius:6px;"><div class="text-sm text-tertiary" style="margin-top:4px;">Mengunggah logo...</div>';
   runServer("uploadFileToDrive", [ base64, "logo_perusahaan_" + Date.now() + "_" + file.name, file.type || "image/png" ], function(res) {
    logoPerusahaanUrlSaatIni_ = res.data && res.data.fileUrl || "";
    preview.innerHTML = '<img src="' + dataUrl + '" style="max-height:60px;border-radius:6px;">';
    showToast("success", 'Logo berhasil diunggah. Klik "Simpan" di bawah supaya tersimpan permanen.');
   }, {
    onError: function() {
     preview.innerHTML = '<i class="bi bi-image" style="font-size:20px;"></i>';
    }
   });
  };
  reader.readAsDataURL(file);
 };
 pasangUploadGambarSurat_({
  dropzoneId: "dropzoneTandaTangan",
  inputId: "inputTandaTangan",
  previewId: "previewTandaTangan",
  checkboxId: "chkHapusBgTandaTangan",
  namaFile: "tanda_tangan_perusahaan",
  setUrl: function(url) {
   tandaTanganUrlSaatIni_ = url;
  }
 });
 pasangUploadGambarSurat_({
  dropzoneId: "dropzoneStempel",
  inputId: "inputStempel",
  previewId: "previewStempel",
  checkboxId: "chkHapusBgStempel",
  namaFile: "stempel_perusahaan",
  setUrl: function(url) {
   stempelUrlSaatIni_ = url;
  }
 });
 function pasangHapusGambarSurat_(opts) {
  document.getElementById(opts.tombolId).onclick = function() {
   if (!confirm("Hapus " + opts.labelKonfirmasi + " dari surat? Surat berikutnya akan diterbitkan tanpa gambar ini sampai diunggah ulang.")) return;
   const btn = this;
   btn.disabled = true;
   const payload = {};
   payload[opts.configKey] = "";
   runServer("saveSettingsBatch", [ payload ], function() {
    opts.setUrl("");
    document.getElementById(opts.previewId).innerHTML = opts.iconHtml;
    btn.disabled = false;
    showToast("success", opts.labelKonfirmasi + " berhasil dihapus.");
   }, {
    onError: function() {
     btn.disabled = false;
    }
   });
  };
 }
 pasangHapusGambarSurat_({
  tombolId: "btnHapusTandaTangan",
  previewId: "previewTandaTangan",
  configKey: "tandaTanganUrl",
  labelKonfirmasi: "Tanda Tangan",
  iconHtml: '<i class="bi bi-pen" style="font-size:20px;"></i>',
  setUrl: function(url) {
   tandaTanganUrlSaatIni_ = url;
  }
 });
 pasangHapusGambarSurat_({
  tombolId: "btnHapusStempel",
  previewId: "previewStempel",
  configKey: "stempelUrl",
  labelKonfirmasi: "Stempel Perusahaan",
  iconHtml: '<i class="bi bi-patch-check" style="font-size:20px;"></i>',
  setUrl: function(url) {
   stempelUrlSaatIni_ = url;
  }
 });
 runServer("getAllConfig", [], function(res) {
  const cfg = res.data || {};
  PARAM_KEYS.concat(INTEGRASI_KEYS).concat(SURAT_IDENTITY_KEYS).forEach(k => {
   const el = document.getElementById("f_" + k);
   if (el && cfg[k] != null && cfg[k] !== "") el.value = cfg[k];
  });
  const logoPt = window.MTX ? MTX.logoPerusahaan() : "";
  if (logoPt) document.getElementById("previewLogoAplikasi").innerHTML = '<img src="' + escapeHtml(logoPt) + '" style="max-height:60px;border-radius:6px;">';
  if (cfg.logoUrl) {
   logoPerusahaanUrlSaatIni_ = cfg.logoUrl;
   document.getElementById("previewLogoPerusahaan").innerHTML = '<img src="' + escapeHtml(cfg.logoUrl) + '" style="max-height:60px;border-radius:6px;">';
  }
  if (cfg.tandaTanganUrl) {
   tandaTanganUrlSaatIni_ = cfg.tandaTanganUrl;
   document.getElementById("previewTandaTangan").innerHTML = '<img src="' + escapeHtml(cfg.tandaTanganUrl) + '" style="max-height:60px;border-radius:6px;">';
  }
  if (cfg.stempelUrl) {
   stempelUrlSaatIni_ = cfg.stempelUrl;
   document.getElementById("previewStempel").innerHTML = '<img src="' + escapeHtml(cfg.stempelUrl) + '" style="max-height:60px;border-radius:6px;">';
  }
 }, {
  silent: true
 });
 const aksesTable = mountPagedTable({
  containerEl: document.getElementById("aksesTable"),
  sheetName: SHEET_NAMES.HAK_AKSES,
  loadingMessage: "Memuat data hak akses...",
  emptyMessage: 'Belum ada data hak akses — klik "Kelola Hak Akses Staf" untuk menambahkan.',
  columns: [ {
   label: "Email Staf",
   key: "StafEmail"
  }, {
   label: "Jabatan",
   key: "Jabatan",
   render: r => escapeHtml(r.Jabatan || "-")
  }, {
   label: "Modul",
   key: "Modul",
   render: r => escapeHtml((HAK_AKSES_MODUL_OPSI_.find(m => m.value === r.Modul) || {}).label || r.Modul)
  }, {
   label: "Level Akses",
   key: "LevelAkses",
   render: r => hakAksesLevelBadge_(r.LevelAkses)
  }, {
   label: "Aksi",
   key: "ID",
   render: r => '<button class="btn-outline-custom" data-kelola-akses="' + escapeHtml(r.StafEmail) + '" style="height:32px;padding:0 12px;margin-right:6px;">Kelola</button>' + '<button class="btn-danger-custom" data-hapus-akses="' + r.ID + '" style="height:32px;padding:0 12px;">Hapus</button>'
  } ],
  afterRender: function() {
   document.getElementById("aksesTable").querySelectorAll("[data-kelola-akses]").forEach(btn => btn.onclick = function() {
    openHakAksesForm(this.dataset.kelolaAkses, loadHakAksesData);
   });
   document.getElementById("aksesTable").querySelectorAll("[data-hapus-akses]").forEach(btn => btn.onclick = function() {
    confirmDelete(SHEET_NAMES.HAK_AKSES, this.dataset.hapusAkses, loadHakAksesData);
   });
  }
 });
 function loadHakAksesData() {
  aksesTable.reload();
 }
 wireSyncButton("btnSyncPengaturan", SHEET_NAMES.HAK_AKSES, loadHakAksesData);
 document.getElementById("btnKelolaAkses").onclick = () => openHakAksesForm(null, loadHakAksesData);
}

function hakAksesLevelBadge_(level) {
 const map = {
  kelola: {
   label: "Kelola (penuh)",
   cls: "badge-solid"
  },
  lihat: {
   label: "Lihat Saja",
   cls: "badge-outline"
  },
  tanpa_akses: {
   label: "Tanpa Akses",
   cls: "badge-slate"
  }
 };
 const m = map[level] || {
  label: level || "-",
  cls: "badge-outline"
 };
 return '<span class="badge-pill ' + m.cls + '">' + escapeHtml(m.label) + "</span>";
}

function openHakAksesForm(email, onDone) {
 const isEdit = !!email;
 const moduleRowsHtml = HAK_AKSES_MODUL_OPSI_.map(m => '<div class="field-grid-2" style="align-items:center;margin-bottom:4px;"><div class="text-sm">' + escapeHtml(m.label) + "</div>" + '<select class="field-select hak-akses-level" data-modul="' + m.value + '">' + HAK_AKSES_LEVEL_OPSI_.map(l => '<option value="' + l.value + '">' + l.label + "</option>").join("") + "</select></div>").join("");
 const jabatanSelectHtml = '<div class="field-group"><label class="field-label">Jabatan / Pejabat Pengelola</label>' + '<select class="field-select" id="f_aksesJabatan"><option value="">-- Pilih Jabatan --</option>' + HAK_AKSES_JABATAN_OPSI_.map(j => '<option value="' + j + '">' + j + "</option>").join("") + "</select></div>";
 const body = field("Email Staf", "f_aksesEmail", email || "", true, "email", isEdit) + jabatanSelectHtml + '<p class="text-sm text-tertiary" style="margin:-6px 0 10px;">Memilih jabatan otomatis mengisi saran Level Akses per modul di bawah — masih bisa diubah manual sebelum disimpan.</p>' + '<div class="section-title">Level Akses per Modul</div>' + '<div id="hakAksesModuleRows">' + moduleRowsHtml + "</div>";
 openModal(isEdit ? "Kelola Hak Akses — " + email : "Tambah Hak Akses Staf", body, '<button class="btn-outline-custom" onclick="closeModal()">Batal</button>' + '<button class="btn-primary-custom" id="btnSaveAkses">Simpan</button>');
 function terapkanPresetJabatan_(jabatan) {
  const preset = HAK_AKSES_PRESET_[jabatan];
  if (!preset) return;
  document.querySelectorAll("#hakAksesModuleRows select[data-modul]").forEach(function(sel) {
   if (preset[sel.dataset.modul]) sel.value = preset[sel.dataset.modul];
  });
 }
 document.getElementById("f_aksesJabatan").addEventListener("change", function() {
  terapkanPresetJabatan_(this.value);
 });
 function isiDariData(rows) {
  (rows || []).forEach(function(r) {
   const sel = document.querySelector('#hakAksesModuleRows select[data-modul="' + r.Modul + '"]');
   if (sel) sel.value = r.LevelAkses;
  });
  const jabatanTersimpan = (rows || []).map(r => r.Jabatan).find(j => j);
  if (jabatanTersimpan) document.getElementById("f_aksesJabatan").value = jabatanTersimpan;
 }
 if (isEdit) {
  runServer("getRecordsByKey", [ SHEET_NAMES.HAK_AKSES, "StafEmail", email ], function(res) {
   isiDariData(res.data || []);
  }, {
   silent: true
  });
 }
 document.getElementById("btnSaveAkses").onclick = function() {
  const emailVal = val("f_aksesEmail").trim();
  if (!emailVal) {
   showToast("error", "Email Staf wajib diisi.");
   return;
  }
  const jabatanVal = val("f_aksesJabatan");
  const records = [];
  document.querySelectorAll("#hakAksesModuleRows select[data-modul]").forEach(function(sel) {
   const level = sel.value;
   if (level && level !== "tanpa_akses") records.push({
    StafEmail: emailVal,
    Jabatan: jabatanVal,
    Modul: sel.dataset.modul,
    LevelAkses: level
   });
  });
  const btn = this;
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner-border spinner-border-sm"></span> Menyimpan...';
  runServer("saveHakAksesStaf", [ records, emailVal ], function(res) {
   closeModal();
   showToast("success", res.message || "Hak akses berhasil disimpan.");
   if (onDone) onDone();
  }, {
   onError: function() {
    btn.disabled = false;
    btn.innerHTML = "Simpan";
   }
  });
 };
}

function renderAuditTrail(container) {
 container.innerHTML = '<div class="page-header"><h2>Audit Trail & Tanda Terima</h2><div class="page-header-actions">' + syncButtonHtml("btnSyncAudit") + '<button class="btn-outline-custom" id="btnVerifyAudit"><i class="bi bi-shield-check"></i> Verifikasi Integritas</button>' + '<button class="btn-primary-custom" id="btnBuatTandaTerima"><i class="bi bi-file-earmark-plus"></i> Buat Tanda Terima</button>' + "</div></div>" + '<p class="disclaimer-note">Log ini memakai checksum SHA-256 berantai untuk mendeteksi perubahan data (bukan blockchain publik). ' + "Tanda terima yang diterbitkan adalah catatan internal ber-checksum, bukan tanda tangan elektronik tersertifikasi PSE. " + "Link WhatsApp dibuka manual (wa.me), tidak ada pengiriman otomatis via API pihak ketiga.</p>" + '<div id="auditVerifyResult"></div>' + '<div class="card-panel" style="margin-top:12px;"><div class="card-panel-header"><h3>Riwayat Aktivitas (100 Terbaru)</h3></div><div id="auditTable"></div></div>' + '<div class="card-panel" style="margin-top:14px;"><div class="card-panel-header"><h3>Log Distribusi Dokumen</h3></div><div id="dispatchTable"></div></div>';
 let integrationStatus = {
  waConfigured: false,
  esignConfigured: false
 };
 runServer("getIntegrationStatus", [], function(res) {
  integrationStatus = res.data || integrationStatus;
 }, {
  silent: true
 });
 document.getElementById("btnVerifyAudit").onclick = function() {
  runServer("verifyAuditIntegrity", [], function(res) {
   const d = res.data || {};
   document.getElementById("auditVerifyResult").innerHTML = '<div class="card-panel" style="border-color:' + (d.valid ? "var(--border-default)" : "#FFB4AB") + ';">' + '<div class="fw-600">' + (d.valid ? "✅ Rantai hash utuh — tidak ada perubahan terdeteksi" : "⚠️ Rantai hash rusak, kemungkinan ada data yang diubah manual") + "</div>" + '<div class="text-sm text-tertiary">Total baris diperiksa: ' + d.totalBaris + (d.rusakPadaBaris ? " — rusak mulai baris ke-" + d.rusakPadaBaris : "") + "</div></div>";
  });
 };
 document.getElementById("btnBuatTandaTerima").onclick = function() {
  const body = field("Perihal / Judul Dokumen", "f_ttJudul", "Contoh: Penyerahan SP-1 a.n. Ahmad Fauzi") + textareaField("Ringkasan Isi", "f_ttRingkasan", "") + '<div class="field-grid-2">' + field("Nama Penerima", "f_ttPenerima", "") + field("No. WhatsApp Penerima (opsional)", "f_ttWA", "08xxxxxxxxxx") + "</div>";
  openModal("Buat Tanda Terima Elektronik", body, '<button class="btn-outline-custom" onclick="closeModal()">Batal</button>' + '<button class="btn-primary-custom" id="btnKirimTandaTerima">Terbitkan</button>');
  document.getElementById("btnKirimTandaTerima").onclick = function() {
   const judul = val("f_ttJudul"), ringkasan = val("f_ttRingkasan"), penerima = val("f_ttPenerima"), noWA = val("f_ttWA");
   if (!judul) {
    showToast("error", "Perihal wajib diisi");
    return;
   }
   runServer("generateTandaTerimaPDF", [ judul, ringkasan, penerima ], function(res) {
    const d = res.data || {};
    let waLink = "";
    if (noWA) {
     runServer("buildWhatsAppShareLink", [ noWA, 'Tanda terima "' + judul + '" — unduh: ' + (d.downloadUrl || d.fileUrl), judul, d.fileUrl, penerima ], function(wr) {
      waLink = (wr.data || {}).link;
      document.getElementById("btnBukaWA").onclick = () => window.open(waLink, "_blank");
      document.getElementById("btnBukaWA").classList.remove("d-none");
     }, {
      silent: true
     });
    }
    document.getElementById("modalBody").innerHTML = '<div class="fw-600" style="margin-bottom:6px;">Tanda terima berhasil diterbitkan</div>' + '<div class="text-sm">No. Registrasi: <span class="mono">' + escapeHtml(d.nomorRegistrasi) + "</span></div>" + '<div class="text-sm" style="word-break:break-all;">SHA-256: <span class="mono">' + escapeHtml(d.hash) + "</span></div>" + (d.fileUrl ? '<div style="margin-top:10px;"><a class="btn-outline-custom" href="' + d.fileUrl + '" target="_blank"><i class="bi bi-file-earmark-pdf"></i> Buka PDF</a></div>' : "");
    document.getElementById("modalFooter").innerHTML = '<button class="btn-outline-custom" onclick="closeModal()">Tutup</button>' + (integrationStatus.esignConfigured ? '<button class="btn-outline-custom" id="btnAjukanEsign"><i class="bi bi-patch-check"></i> Ajukan E-Sign PSE</button>' : "") + (integrationStatus.waConfigured && noWA ? '<button class="btn-outline-custom" id="btnKirimWaOtomatis"><i class="bi bi-lightning-charge"></i> Kirim Otomatis (API)</button>' : "") + '<button class="btn-primary-custom d-none" id="btnBukaWA"><i class="bi bi-whatsapp"></i> Buka WhatsApp</button>';
    document.getElementById("page-audittrail").dataset.reload = "true";
    const btnEsign = document.getElementById("btnAjukanEsign");
    if (btnEsign) btnEsign.onclick = function() {
     runServer("requestElectronicSignaturePSE", [ d.fileUrl, {
      nama: penerima
     } ], function() {
      showToast("success", "Permintaan tanda tangan elektronik terkirim ke provider.");
     });
    };
    const btnWaApi = document.getElementById("btnKirimWaOtomatis");
    if (btnWaApi) btnWaApi.onclick = function() {
     runServer("sendWhatsAppBusinessMessage", [ noWA, 'Tanda terima "' + judul + '" — unduh: ' + (d.downloadUrl || d.fileUrl) ], function() {
      showToast("success", "Pesan WhatsApp terkirim otomatis via API.");
     });
    };
   });
  };
 };
 function loadAuditTableData() {
  runServer("getAuditTrail", [ 100 ], function(res) {
   renderDataTable(document.getElementById("auditTable"), [ {
    label: "Waktu",
    key: "Timestamp",
    render: r => fmtDate(r.Timestamp)
   }, {
    label: "Aktor",
    key: "Aktor"
   }, {
    label: "Aksi",
    key: "AksiTipe"
   }, {
    label: "Modul",
    key: "Modul"
   }, {
    label: "Ringkasan",
    key: "Ringkasan"
   }, {
    label: "Hash SHA-256",
    key: "HashSHA256",
    render: r => '<span class="mono text-sm">' + String(r.HashSHA256 || "").slice(0, 16) + "…</span>"
   } ], res.data || [], {
    emptyMessage: "Belum ada aktivitas tercatat"
   });
  }, {
   silent: true
  });
 }
 const dispatchTable = mountPagedTable({
  containerEl: document.getElementById("dispatchTable"),
  sheetName: SHEET_NAMES.DISPATCH_LOG,
  reverse: true,
  loadingMessage: "Memuat log distribusi dokumen...",
  emptyMessage: "Belum ada dokumen yang dibagikan",
  columns: [ {
   label: "Waktu",
   key: "Timestamp",
   render: r => fmtDate(r.Timestamp)
  }, {
   label: "Dokumen",
   key: "DokumenNama"
  }, {
   label: "Penerima",
   key: "PenerimaNama"
  }, {
   label: "Metode",
   key: "Metode"
  } ]
 });
 function loadDispatchTableData() {
  dispatchTable.reload();
 }
 loadAuditTableData();
 wireSyncButton("btnSyncAudit", SHEET_NAMES.DISPATCH_LOG, function() {
  loadAuditTableData();
  loadDispatchTableData();
 });
}

function renderPanduan(container) {
 const toc = [ [ "pnd-1", "1. Cara Login & Akses Aplikasi" ], [ "pnd-2", "2. Dashboard & Data Master" ], [ "pnd-3", "3. Absensi & Cuti — Approval Center" ], [ "pnd-4", "4. SP/Disiplin, Payroll, Generator Surat" ], [ "pnd-5", "5. Laporan, Dokumentasi HRD, Struktur, Flowchart, Direktori" ], [ "pnd-6", "6. Audit Trail & Tanda Terima Elektronik" ], [ "pnd-7", "7. Pengaturan" ], [ "pnd-8", "8. Employee Portal (Karyawan)" ], [ "pnd-9", "9. Catatan Penting & Batasan" ], [ "pnd-10", "10. FAQ & Troubleshooting" ] ];
 container.innerHTML = '<div class="page-header"><h2>Panduan Penggunaan</h2></div>' + '<div class="card-panel" style="margin-bottom:16px;"><div class="card-panel-header"><h3>Daftar Isi</h3></div>' + '<div class="grid-2">' + toc.map(t => '<a href="#" class="text-sm" data-toc="' + t[0] + '" style="display:block;padding:4px 0;">' + escapeHtml(t[1]) + "</a>").join("") + "</div></div>" + panduanSection("pnd-1", "1. Cara Login & Akses Aplikasi", '<p class="text-sm">Jurnal HRD punya dua tampilan berbeda tergantung peran akun Google yang dipakai login — tidak ada halaman login terpisah, sistem otomatis mendeteksi dari email Google yang sedang aktif di browser.</p>' + '<ol class="text-sm">' + "<li>Buka URL Web App yang diberikan Admin (hasil Deploy di Apps Script).</li>" + "<li>Login otomatis pakai akun Google yang sedang aktif di browser. Jika diminta pilih akun, pilih akun kantor.</li>" + '<li>Sistem mengecek email tersebut di sheet <span class="mono">Karyawan</span>: jika <b>Role</b> = Super Admin/Staf HRD → masuk ke <b>Panel Admin</b>; selain itu → masuk ke <b>Employee Portal</b>.</li>' + '<li>Jika muncul halaman kosong/akses ditolak: email belum terdaftar di sheet <span class="mono">Karyawan</span> — minta Admin menambahkan data diri dengan Role yang sesuai.</li>' + "</ol>" + '<div class="table-wrap"><table class="data-table"><thead><tr><th>Role</th><th>Akses</th></tr></thead><tbody>' + "<tr><td>Super Admin</td><td>Seluruh menu Panel Admin, termasuk Pengaturan & Hak Akses</td></tr>" + "<tr><td>Staf HRD</td><td>Panel Admin sesuai hak akses yang diberikan Super Admin di menu Pengaturan</td></tr>" + "<tr><td>Karyawan (default)</td><td>Employee Portal saja — Home, Cuti/Lembur/Klaim, Slip Gaji, Profil</td></tr>" + "</tbody></table></div>") + panduanSection("pnd-2", "2. Dashboard & Data Master", '<p class="text-sm fw-600">Dashboard</p><p class="text-sm">Halaman pertama setelah login Admin — 4 kartu KPI (Total Karyawan Aktif, Aset Aktif, Cuti Pending, Kontrak Habis &lt;30 Hari), grafik tren absensi & status aset, dan panel Insight otomatis. Tidak ada input di sini, murni ringkasan.</p>' + '<p class="text-sm fw-600">Data Karyawan</p><ol class="text-sm">' + "<li>Buka menu <b>Data Karyawan</b>.</li><li>Klik <b>+ Tambah</b>, atau ikon pensil (edit) / tempat sampah (hapus) di baris tabel.</li>" + "<li>Isi field wajib (Nama, NIK, Divisi, Jabatan, Tanggal Masuk, dll), klik <b>Simpan</b>.</li>" + "<li>Gunakan kolom pencarian/filter di atas tabel untuk mencari karyawan tertentu.</li></ol>" + '<p class="text-sm fw-600">Data Aset</p><ol class="text-sm">' + "<li>Buka menu <b>Data Aset</b> — tambah/edit/hapus sama seperti Data Karyawan.</li>" + "<li>Setiap aset punya riwayat mutasi (perpindahan pemegang) di detail baris.</li>" + "<li>Status aset (Aktif/Nonaktif/Rusak/Hilang) ditandai badge warna di tabel.</li></ol>") + panduanSection("pnd-3", "3. Absensi & Cuti — Approval Center", '<p class="text-sm">Menu <b>Absensi & Cuti</b> → tab <b>Approval</b> punya 3 sub-tab: <b>Cuti/Izin</b>, <b>Lembur</b>, <b>Klaim/Reimbursement</b>.</p>' + '<p class="text-sm fw-600">Menyetujui/Menolak</p><ol class="text-sm">' + "<li>Pilih sub-tab sesuai jenis pengajuan.</li><li>Klik baris untuk lihat detail (tanggal, alasan, lampiran).</li>" + "<li>Klik <b>Setujui</b>/<b>Tolak</b> (Cuti/Izin bisa isi catatan).</li>" + "<li>Status berubah seketika di tabel, email notifikasi terkirim otomatis.</li></ol>" + '<p class="text-sm"><b>Cuti/Izin</b> pakai jenjang approval berlapis (Atasan Langsung → Staf HRD → Head of HR). <b>Lembur & Klaim</b> approval satu langkah oleh Admin/Staf HRD.</p>' + '<p class="text-sm text-tertiary">Pengajuan dari karyawan langsung muncul di sini secara instan (Optimistic UI) begitu mereka klik Ajukan di Employee Portal.</p>') + panduanSection("pnd-4", "4. SP/Disiplin, Payroll, Generator Surat", '<p class="text-sm fw-600">Riwayat SP / Pelanggaran</p><ol class="text-sm">' + "<li>Klik <b>+ Tambah</b> — pilih karyawan, jenis (SP1/SP2/SP3/Teguran), tanggal, kronologi.</li>" + "<li>Sistem menampilkan rekomendasi otomatis berdasarkan riwayat SP karyawan tersebut sebagai bahan pertimbangan — keputusan akhir tetap di tangan Admin.</li></ol>" + '<p class="text-sm fw-600">Kalkulator Payroll</p><ol class="text-sm">' + "<li>Pilih karyawan & periode — gaji pokok/tunjangan/potongan BPJS ditarik otomatis dari Parameter BPJS (menu Pengaturan, wajib diverifikasi dulu).</li>" + "<li>Cek hasil, klik <b>Simpan ke Riwayat Payroll</b> — inilah yang muncul di Slip Gaji karyawan.</li></ol>" + '<p class="text-sm fw-600">Generator Surat</p><ol class="text-sm">' + "<li>Pilih jenis surat & karyawan tujuan — template terisi otomatis, cek/edit sebelum diterbitkan.</li>" + "<li>Klik <b>Terbitkan</b> — PDF tersimpan otomatis ke folder Drive Surat.</li></ol>") + panduanSection("pnd-5", "5. Laporan, Dokumentasi HRD, Struktur, Flowchart, Direktori", '<p class="text-sm fw-600">Laporan & Target Kinerja</p><p class="text-sm">Set target per karyawan/periode; laporan pencapaian vs target tampil otomatis.</p>' + '<p class="text-sm fw-600">Dokumentasi Kegiatan HRD</p><p class="text-sm">Publikasikan berita/kegiatan HRD internal (judul, isi, foto) sebagai arsip kegiatan.</p>' + '<p class="text-sm fw-600">Struktur Organisasi</p><p class="text-sm">Susun hierarki jabatan lewat form tambah/edit node — otomatis tervisualisasi sebagai diagram.</p>' + '<p class="text-sm fw-600">Flowchart Builder</p><p class="text-sm">Buat alur kerja/SOP visual drag-and-drop, simpan & bisa dibuka/diedit lagi kapan saja.</p>' + '<p class="text-sm fw-600">Direktori Fungsi Lintas Departemen</p><p class="text-sm">Referensi fungsi/skill lintas departemen (status Direncanakan/Aktif) — peta kapabilitas internal, bukan modul transaksional.</p>') + panduanSection("pnd-6", "6. Audit Trail & Tanda Terima Elektronik", '<p class="text-sm">Mencatat setiap aksi penting (pengajuan, approve, tolak, terbitkan dokumen, share) sebagai log ber-checksum SHA-256 berantai.</p>' + '<p class="text-sm fw-600">Verifikasi Integritas Log</p><p class="text-sm">Klik <b>Verifikasi Integritas</b> — hasilnya "Rantai hash utuh" atau "Rantai hash rusak" beserta baris bermasalah.</p>' + '<p class="text-sm fw-600">Membuat Tanda Terima Elektronik</p><ol class="text-sm">' + "<li>Klik <b>Buat Tanda Terima</b> — isi Perihal, Ringkasan, Nama & No. WhatsApp Penerima (opsional).</li>" + "<li>Klik <b>Terbitkan</b> — PDF berisi nomor registrasi & checksum, tersimpan otomatis ke Drive.</li>" + "<li>Jika No. WhatsApp diisi, tombol <b>Buka WhatsApp</b> muncul untuk share manual via wa.me.</li>" + "<li>Jika Integrasi Lanjutan sudah dikonfigurasi, tombol <b>Kirim Otomatis (API)</b> & <b>Ajukan E-Sign PSE</b> ikut muncul.</li></ol>" + '<p class="disclaimer-note">Checksum SHA-256 di sini mendeteksi perubahan data secara nyata, tapi bukan blockchain publik dan bukan tanda tangan elektronik tersertifikasi PSE.</p>') + panduanSection("pnd-7", "7. Pengaturan", '<p class="text-sm fw-600">Hak Akses Staf HRD</p><p class="text-sm">Atur menu yang boleh diakses tiap akun Staf HRD (Super Admin selalu akses penuh).</p>' + '<p class="text-sm fw-600">Parameter BPJS & Pesangon</p><p class="text-sm">Wajib diisi/diverifikasi sebelum Kalkulator Payroll dipakai resmi — isi nilai desimal (3,7% = <span class="mono">0.037</span>), lalu Simpan. Nilai default hanya acuan umum.</p>' + '<p class="text-sm fw-600">Integrasi Lanjutan (opsional)</p><p class="text-sm">Untuk mengaktifkan WhatsApp otomatis (Twilio/Meta) atau E-Sign PSE (Privy/Digisign/VIDA) di Audit Trail. Boleh dikosongkan — selama kosong, aplikasi tetap pakai jalur manual seperti biasa.</p>') + panduanSection("pnd-8", "8. Employee Portal (Karyawan)", '<p class="text-sm">Tampilan mobile dengan 4 menu bottom navigation: <b>Home</b>, <b>Cuti</b>, <b>Slip Gaji</b>, <b>Profil</b>.</p>' + '<p class="text-sm fw-600">Cuti (Cuti, Lembur, Klaim)</p><ol class="text-sm">' + "<li>Pilih tab sesuai jenis pengajuan, isi form Ajukan Baru, klik <b>Ajukan</b>.</li>" + '<li>Pengajuan langsung tampil di Riwayat dengan badge "Mengirim..." — form otomatis kosong lagi.</li>' + '<li>Setelah tersinkron, badge berubah jadi "Menunggu"; jika gagal, badge "Gagal Kirim" + tombol <b>Kirim Ulang</b>.</li>' + "<li>Setelah diproses Admin, status jadi Disetujui/Ditolak, email notifikasi otomatis terkirim.</li></ol>" + '<p class="text-sm fw-600">Slip Gaji & Profil</p><p class="text-sm">Slip Gaji: lihat gaji bersih & unduh PDF. Profil: Data Pribadi (read-only), Data Keluarga (tambah anggota), Dokumen pribadi.</p>') + panduanSection("pnd-9", "9. Catatan Penting & Batasan", '<div class="table-wrap"><table class="data-table"><thead><tr><th>Fitur</th><th>Apa sebenarnya</th><th>Bukan apa</th></tr></thead><tbody>' + "<tr><td>Audit Trail</td><td>Nyata mendeteksi perubahan data manual</td><td>Bukan blockchain publik</td></tr>" + "<tr><td>Tanda Terima Elektronik</td><td>Catatan internal ber-checksum</td><td>Bukan e-sign tersertifikasi PSE (bisa diaktifkan via Integrasi Lanjutan)</td></tr>" + "<tr><td>Bagikan WhatsApp</td><td>Link wa.me, dikirim manual</td><td>Bukan dispatch otomatis API (bisa diaktifkan via Integrasi Lanjutan)</td></tr>" + "<tr><td>Download PDF</td><td>Unduh ke browser</td><td>Bukan kontrol printer fisik/jaringan</td></tr>" + "</tbody></table></div>" + '<p class="disclaimer-note">Parameter BPJS, pesangon, dan template surat adalah acuan umum — wajib diverifikasi ke regulasi resmi terbaru sebelum dipakai untuk keputusan/perhitungan resmi perusahaan.</p>') + panduanSection("pnd-10", "10. FAQ & Troubleshooting", '<p class="text-sm"><b>Halaman kosong/tidak bisa masuk setelah login?</b><br>Email belum terdaftar di sheet Karyawan. Minta Super Admin menambahkan data diri dengan Role yang sesuai.</p>' + '<p class="text-sm"><b>Perubahan kode tidak muncul di aplikasi?</b><br>Wajib buat <b>New Deployment</b> baru (Deploy → Manage deployments → ikon pensil → New version → Deploy) setiap selesai mengubah kode.</p>' + '<p class="text-sm"><b>Pengajuan Cuti/Lembur/Klaim tidak muncul di Approval Center?</b><br>Refresh halaman Admin — data tersinkron di latar belakang. Jika status "Gagal Kirim", karyawan perlu klik Kirim Ulang dulu.</p>' + '<p class="text-sm"><b>Perhitungan payroll terasa salah?</b><br>Cek dulu Parameter BPJS & Pesangon di Pengaturan sudah diisi/diverifikasi sesuai regulasi terbaru.</p>' + '<p class="text-sm"><b>Butuh bantuan lebih lanjut?</b><br>Hubungi Admin/pengembang aplikasi dengan menyertakan menu, langkah, dan pesan error (jika ada).</p>');
 container.querySelectorAll("[data-toc]").forEach(a => a.onclick = function(e) {
  e.preventDefault();
  const target = document.getElementById(this.dataset.toc);
  if (target) target.scrollIntoView({
   behavior: "smooth",
   block: "start"
  });
 });
}

function panduanSection(id, title, bodyHtml) {
 return '<div class="card-panel" id="' + id + '" style="margin-bottom:14px;scroll-margin-top:80px;">' + '<div class="card-panel-header"><h3>' + escapeHtml(title) + "</h3></div>" + bodyHtml + "</div>";
}

function renderEmpHome(container) {
 container.innerHTML = '<div class="card-panel" style="display:flex;gap:12px;align-items:center;">' + '<div class="avatar-circle" style="width:48px;height:48px;">' + ((STATE.user.nama || "?")[0] || "?") + "</div>" + '<div><div class="fw-600">' + escapeHtml(STATE.user.nama) + '</div><div class="text-sm text-tertiary">' + escapeHtml(STATE.user.jabatan || "-") + " — " + escapeHtml(STATE.user.divisi || "-") + "</div>" + '<div class="mono text-sm">' + escapeHtml(STATE.user.employeeId || "-") + "</div></div></div>" + '<div class="grid-3" style="margin-top:14px;">' + statCard("Sisa Cuti", '<span id="empSisaCuti">-</span>') + statCard("Kehadiran", '<span id="empKehadiran">-</span>') + statCard("Pending", '<span id="empPending">-</span>') + "</div>" + '<div class="card-panel" style="margin-top:14px;"><div class="card-panel-header"><h3>Aksi Cepat</h3></div>' + '<div class="grid-2">' + quickAction("Ajukan Cuti", "bi-calendar-plus", "navigateToEmp('cuti')") + quickAction("Lihat Slip Gaji", "bi-receipt", "navigateToEmp('slip')") + quickAction("Update Data", "bi-person-gear", "navigateToEmp('profil')") + quickAction("Presensi", "bi-clock-history", "navigateToEmp('absensi')") + "</div></div>";
 runServer("getSisaCutiTahunan", [ STATE.user.employeeId ], function(res) {
  const d = res.data || {};
  document.getElementById("empSisaCuti").textContent = (d.sisa != null ? d.sisa : "-") + " hari";
 }, {
  silent: true
 });
}

function quickAction(label, icon, onclick) {
 return '<div class="card-panel" style="text-align:center;cursor:pointer;padding:16px 8px;" onclick="' + onclick + '"><i class="bi ' + icon + '" style="font-size:20px;"></i><div class="text-sm" style="margin-top:6px;">' + label + "</div></div>";
}

let empAbsensiFotoBase64_ = null;

let empAbsensiFotoMime_ = "image/jpeg";

let empAbsensiGPS_ = null;

function renderEmpAbsensiSelfie(container) {
 container.innerHTML = '<div class="card-panel">' + '<div class="card-panel-header"><h3>Absen Sekarang</h3></div>' + '<div class="dropzone" id="empDropzoneSelfie" style="margin-bottom:14px; cursor:pointer;">' + '<i class="bi bi-camera" style="font-size:22px;"></i>' + "<div>Ketuk untuk ambil foto selfie</div>" + "</div>" + '<input type="file" id="empInputSelfie" accept="image/*" capture="user" class="d-none">' + '<div class="field-group" style="margin-bottom:10px;">' + '<label class="field-label">Status Lokasi</label>' + '<div id="empGpsStatus" class="text-sm text-secondary"><i class="bi bi-geo-alt"></i> Mendeteksi lokasi...</div>' + '<div id="empJarakKantorBadge" style="margin-top:6px; display:none;"></div>' + '<button type="button" class="btn-outline-custom" id="empBtnInputLokasiManual" style="margin-top:8px;height:32px;padding:0 12px;font-size:12px;">Input Manual</button>' + '<div id="empInputLokasiManualWrap" style="display:none; margin-top:10px;" class="field-grid-2">' + '<div class="field-group"><label class="field-label">Latitude</label><input class="field-input" id="empManualLat" type="text" placeholder="-6.200000"></div>' + '<div class="field-group"><label class="field-label">Longitude</label><input class="field-input" id="empManualLng" type="text" placeholder="106.816666"></div>' + '<button type="button" class="btn-primary-custom" id="empBtnPakaiLokasiManual" style="grid-column:1 / -1;">Pakai Koordinat Ini</button>' + "</div>" + '<div style="margin-top:10px;"><iframe id="empAbsensiMapFrame" style="width:100%;height:160px;border:0;border-radius:8px;" src=""></iframe></div>' + "</div>" + selectField("Jenis Absen", "empJenisAbsen", [ "Masuk", "Pulang", "Lembur Masuk (wajib Absen Pulang dulu)", "Lembur Pulang" ], "Masuk") + '<button type="button" class="btn-primary-custom btn-full" id="empBtnSubmitAbsen" style="margin-top:6px;"><i class="bi bi-cloud-arrow-up"></i> Kirim Absen Sekarang</button>' + "</div>" + '<div class="card-panel" style="margin-top:14px;">' + '<div class="card-panel-header"><h3>Riwayat Absensi Saya</h3></div>' + '<div id="empRiwayatAbsensi">' + emptyState("Memuat riwayat...") + "</div>" + "</div>";
 function muatRiwayatEmpAbsensi_() {
  runServer("getRecordsByKey", [ SHEET_NAMES.ABSENSI, "EmployeeID", STATE.user.employeeId ], function(res) {
   const rows = (res.data || []).slice().reverse();
   const wrap = document.getElementById("empRiwayatAbsensi");
   if (!rows.length) {
    wrap.innerHTML = emptyState("Belum ada riwayat absensi");
    return;
   }
   wrap.innerHTML = rows.slice(0, 15).map(function(r) {
    return '<div class="card-panel" style="margin-bottom:8px;">' + '<div style="display:flex;justify-content:space-between;"><div class="fw-600">' + escapeHtml(r.JenisAbsen) + "</div>" + badgeAbsensiStatus_(r.Status) + "</div>" + '<div class="text-sm text-tertiary">' + fmtDate(r.Tanggal) + " — " + escapeHtml(r.Jam) + (Number(r.TotalLemburJam) > 0 ? " · Lembur " + Number(r.TotalLemburJam).toFixed(1) + " jam" : "") + "</div>" + "</div>";
   }).join("");
  }, {
   silent: true,
   onError: function() {
    document.getElementById("empRiwayatAbsensi").innerHTML = emptyState("Gagal memuat riwayat");
   }
  });
 }
 muatRiwayatEmpAbsensi_();
 function terapkanLokasiEmpAbsensi_(lat, long, sumberTeks) {
  empAbsensiGPS_ = {
   lat: lat,
   long: long,
   akurasi: sumberTeks
  };
  document.getElementById("empGpsStatus").innerHTML = '<i class="bi bi-geo-alt-fill"></i> Lokasi ' + escapeHtml(sumberTeks);
  document.getElementById("empAbsensiMapFrame").src = googleMapsEmbedUrlAbsensi_(lat, long);
  renderBadgeLokasiArea_(document.getElementById("empJarakKantorBadge"), STATE.user.employeeId, lat, long);
 }
 function deteksiGPSEmpAbsensi_() {
  const status = document.getElementById("empGpsStatus");
  if (!navigator.geolocation) {
   status.innerHTML = '<i class="bi bi-exclamation-triangle"></i> GPS tidak didukung browser ini.';
   return;
  }
  if (!window.isSecureContext) {
   status.innerHTML = '<i class="bi bi-exclamation-triangle"></i> Akses lokasi butuh koneksi HTTPS.';
   return;
  }
  status.innerHTML = '<i class="bi bi-geo-alt"></i> Mendeteksi lokasi...';
  navigator.geolocation.getCurrentPosition(function(pos) {
   terapkanLokasiEmpAbsensi_(pos.coords.latitude, pos.coords.longitude, "valid (akurasi ±" + pos.coords.accuracy.toFixed(1) + "m)");
  }, function(err) {
   let pesan = "Gagal mendapatkan lokasi.";
   if (err.code === 1) pesan = "Akses lokasi otomatis diblokir. Silakan pakai <b>Input Manual</b> di bawah."; else if (err.code === 2) pesan = "Lokasi GPS tidak dapat dideteksi. Pastikan GPS aktif, atau pakai Input Manual."; else if (err.code === 3) pesan = "Waktu deteksi lokasi habis. Coba lagi atau pakai Input Manual.";
   status.innerHTML = '<i class="bi bi-exclamation-triangle"></i> ' + pesan + ' <button class="btn-outline-custom" id="empBtnCobaLagiGPS" style="padding:3px 10px;font-size:11px;margin-left:6px;height:auto;"><i class="bi bi-arrow-clockwise"></i> Coba Lagi</button>';
   const btn = document.getElementById("empBtnCobaLagiGPS");
   if (btn) btn.onclick = deteksiGPSEmpAbsensi_;
  }, {
   enableHighAccuracy: true,
   timeout: 15e3,
   maximumAge: 0
  });
 }
 deteksiGPSEmpAbsensi_();
 document.getElementById("empBtnInputLokasiManual").onclick = function() {
  const wrap = document.getElementById("empInputLokasiManualWrap");
  wrap.style.display = wrap.style.display === "none" ? "block" : "none";
 };
 document.getElementById("empBtnPakaiLokasiManual").onclick = function() {
  const lat = parseFloat(val("empManualLat"));
  const lng = parseFloat(val("empManualLng"));
  if (isNaN(lat) || isNaN(lng)) {
   showToast("error", "Masukkan angka Latitude & Longitude yang benar (contoh: -6.200000).");
   return;
  }
  terapkanLokasiEmpAbsensi_(lat, lng, "(input manual)");
  document.getElementById("empInputLokasiManualWrap").style.display = "none";
  showToast("success", "Koordinat manual berhasil dipakai untuk absensi ini.");
 };
 document.getElementById("empDropzoneSelfie").onclick = function() {
  document.getElementById("empInputSelfie").click();
 };
 document.getElementById("empInputSelfie").onchange = function(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader;
  reader.onload = function(ev) {
   const pakai = function(dataUrl, mime) {
    empAbsensiFotoBase64_ = dataUrl.split(",")[1];
    empAbsensiFotoMime_ = mime || file.type || "image/jpeg";
    document.getElementById("empDropzoneSelfie").innerHTML = '<img src="' + dataUrl + '" style="max-height:160px;border-radius:8px;">';
   };
   if (window.mtKompresFoto) window.mtKompresFoto(ev.target.result, pakai); else pakai(ev.target.result, "");
  };
  reader.readAsDataURL(file);
 };
 document.getElementById("empBtnSubmitAbsen").onclick = function() {
  if (!empAbsensiFotoBase64_) {
   showToast("error", "Silakan ambil foto selfie terlebih dahulu.");
   return;
  }
  if (!empAbsensiGPS_) {
   showToast("error", "Menunggu deteksi lokasi, coba lagi sesaat atau pakai Input Manual.");
   return;
  }
  const jenisRaw = val("empJenisAbsen");
  const jenisAbsen = jenisRaw.indexOf("Lembur Masuk") === 0 ? "Lembur Masuk" : jenisRaw;
  const btn = this;
  const originalHtml = btn.innerHTML;
  btn.innerHTML = '<span class="spinner-border spinner-border-sm"></span> Mengirim...';
  btn.disabled = true;
  runServer("submitAbsensiSelfie", [ {
   employeeId: STATE.user.employeeId,
   jenisAbsen: jenisAbsen,
   fotoBase64: empAbsensiFotoBase64_,
   fotoMime: empAbsensiFotoMime_,
   lat: empAbsensiGPS_.lat,
   long: empAbsensiGPS_.long,
   akurasi: empAbsensiGPS_.akurasi
  } ], function(res) {
   btn.innerHTML = originalHtml;
   btn.disabled = false;
   showToast("success", res.message || "Absensi berhasil dicatat.");
   empAbsensiFotoBase64_ = null;
   document.getElementById("empDropzoneSelfie").innerHTML = '<i class="bi bi-camera" style="font-size:22px;"></i><div>Ketuk untuk ambil foto selfie</div>';
   muatRiwayatEmpAbsensi_();
  }, {
   onError: function() {
    btn.innerHTML = originalHtml;
    btn.disabled = false;
   }
  });
 };
}

function renderEmpCuti(container) {
 container.innerHTML = '<div class="tabs-underline">' + '<div class="tab-item active" data-jtab="cuti">Cuti / Izin</div>' + '<div class="tab-item" data-jtab="lembur">Lembur</div>' + '<div class="tab-item" data-jtab="klaim">Klaim</div>' + "</div>" + '<div id="jtabCuti"></div><div id="jtabLembur" class="d-none"></div><div id="jtabKlaim" class="d-none"></div>';
 container.querySelectorAll("[data-jtab]").forEach(t => t.onclick = function() {
  container.querySelectorAll("[data-jtab]").forEach(x => x.classList.remove("active"));
  this.classList.add("active");
  document.getElementById("jtabCuti").classList.toggle("d-none", this.dataset.jtab !== "cuti");
  document.getElementById("jtabLembur").classList.toggle("d-none", this.dataset.jtab !== "lembur");
  document.getElementById("jtabKlaim").classList.toggle("d-none", this.dataset.jtab !== "klaim");
 });
 renderEmpCutiSub(document.getElementById("jtabCuti"));
 renderEmpLemburSub(document.getElementById("jtabLembur"));
 renderEmpKlaimSub(document.getElementById("jtabKlaim"));
}

function renderEmpCutiSub(el) {
 el.innerHTML = '<div class="tabs-underline"><div class="tab-item active" data-etab="baru">Ajukan Baru</div><div class="tab-item" data-etab="riwayat">Riwayat Pengajuan</div></div>' + '<div id="etabBaru" class="card-panel">' + '<div class="text-sm text-tertiary" id="empSisaCutiInfo" style="margin-bottom:10px;">Memuat sisa kuota cuti...</div>' + selectField("Jenis Cuti/Izin", "f_jenisCuti", [ "Cuti Tahunan", "Sakit", "Izin Khusus" ], "") + '<div class="field-grid-2">' + field("Tanggal Mulai", "f_tglMulai", "", true, "date") + field("Tanggal Selesai", "f_tglSelesai", "", true, "date") + "</div>" + textareaField("Alasan", "f_alasanCuti", "") + '<div class="dropzone" style="margin-bottom:14px;"><i class="bi bi-paperclip"></i><div>Lampiran (opsional)</div></div>' + '<button class="btn-primary-custom btn-full" id="btnAjukanCuti">Ajukan</button></div>' + '<div id="etabRiwayat" class="d-none" id="riwayatCutiList"></div>';
 runServer("getSisaCutiTahunan", [ STATE.user.employeeId ], function(res) {
  const d = res.data || {};
  document.getElementById("empSisaCutiInfo").textContent = "Sisa Cuti Tahunan: " + (d.sisa != null ? d.sisa : "-") + " hari (dari jatah " + (d.jatah != null ? d.jatah : "-") + " hari)";
 }, {
  silent: true
 });
 el.querySelectorAll("[data-etab]").forEach(t => t.onclick = function() {
  el.querySelectorAll("[data-etab]").forEach(x => x.classList.remove("active"));
  this.classList.add("active");
  document.getElementById("etabBaru").classList.toggle("d-none", this.dataset.etab !== "baru");
  document.getElementById("etabRiwayat").classList.toggle("d-none", this.dataset.etab !== "riwayat");
 });
 document.getElementById("btnAjukanCuti").onclick = function() {
  const payload = {
   EmployeeID: STATE.user.employeeId,
   JenisCuti: val("f_jenisCuti"),
   TanggalMulai: val("f_tglMulai"),
   TanggalSelesai: val("f_tglSelesai"),
   Alasan: val("f_alasanCuti")
  };
  if (!payload.TanggalMulai || !payload.TanggalSelesai) {
   showToast("error", "Mohon lengkapi tanggal");
   return;
  }
  submitOptimistic({
   sheetName: SHEET_NAMES.CUTI,
   tempRecord: Object.assign({}, payload),
   serverFn: "ajukanCuti",
   serverArgs: [ payload ],
   onSettled: reloadEmpCutiList
  });
  showToast("success", "Pengajuan dikirim — menunggu sinkron & persetujuan Atasan");
  document.querySelector('#jtabCuti [data-etab="riwayat"]').click();
  [ "f_jenisCuti", "f_tglMulai", "f_tglSelesai", "f_alasanCuti" ].forEach(id => {
   const e = document.getElementById(id);
   if (e) e.value = "";
  });
 };
 reloadEmpCutiList();
 function reloadEmpCutiList() {
  const pending = loadPending(SHEET_NAMES.CUTI);
  runServer("getRecordsByKey", [ SHEET_NAMES.CUTI, "EmployeeID", STATE.user.employeeId ], function(res) {
   const rows = res.data || [];
   document.getElementById("etabRiwayat").innerHTML = renderPendingCards(pending, cutiCardHtml) + (rows.length ? rows.map(r => cutiCardHtml(r)).join("") : pending.length ? "" : emptyState("Belum ada pengajuan cuti"));
  }, {
   silent: true
  });
 }
 function cutiCardHtml(r) {
  const failed = r.StatusApproval === "Gagal Kirim";
  return '<div class="card-panel' + (r._tempId ? " pending-card" : "") + '" style="margin-bottom:10px;" ' + (failed ? 'data-retry-cuti="' + r._tempId + '"' : "") + ">" + '<div style="display:flex;justify-content:space-between;"><div class="fw-600">' + escapeHtml(r.JenisCuti) + "</div>" + badgeFor(r.StatusApproval) + "</div>" + '<div class="text-sm text-tertiary">' + fmtDate(r.TanggalMulai) + " - " + fmtDate(r.TanggalSelesai) + "</div>" + (failed ? '<button class="btn-outline-custom text-sm" style="margin-top:6px;height:32px;" data-retry-btn-cuti="' + r._tempId + '"><i class="bi bi-arrow-clockwise"></i> Kirim Ulang</button>' : "") + "</div>";
 }
 el.addEventListener("click", function(e) {
  const btn = e.target.closest("[data-retry-btn-cuti]");
  if (!btn) return;
  const tempId = btn.dataset.retryBtnCuti;
  const item = loadPending(SHEET_NAMES.CUTI).find(r => r._tempId === tempId);
  if (!item) return;
  retryPendingItem(SHEET_NAMES.CUTI, tempId, "ajukanCuti", it => [ {
   EmployeeID: it.EmployeeID,
   JenisCuti: it.JenisCuti,
   TanggalMulai: it.TanggalMulai,
   TanggalSelesai: it.TanggalSelesai,
   Alasan: it.Alasan
  } ], reloadEmpCutiList);
 });
}

function renderPendingCards(pending, cardFn) {
 return pending.map(p => cardFn(p)).join("");
}

function renderEmpLemburSub(el) {
 el.innerHTML = '<div class="tabs-underline"><div class="tab-item active" data-letab="baru">Ajukan Baru</div><div class="tab-item" data-letab="riwayat">Riwayat Pengajuan</div></div>' + '<div id="letabBaru" class="card-panel">' + field("Tanggal Lembur", "f_tglLembur", "", true, "date") + '<div class="field-grid-2">' + field("Jam Mulai", "f_jamMulaiLembur", "", true, "time") + field("Jam Selesai", "f_jamSelesaiLembur", "", true, "time") + "</div>" + textareaField("Alasan Lembur", "f_alasanLembur", "") + '<button class="btn-primary-custom btn-full" id="btnAjukanLembur">Ajukan</button></div>' + '<div id="letabRiwayat" class="d-none"></div>';
 el.querySelectorAll("[data-letab]").forEach(t => t.onclick = function() {
  el.querySelectorAll("[data-letab]").forEach(x => x.classList.remove("active"));
  this.classList.add("active");
  document.getElementById("letabBaru").classList.toggle("d-none", this.dataset.letab !== "baru");
  document.getElementById("letabRiwayat").classList.toggle("d-none", this.dataset.letab !== "riwayat");
 });
 document.getElementById("btnAjukanLembur").onclick = function() {
  const payload = {
   EmployeeID: STATE.user.employeeId,
   Tanggal: val("f_tglLembur"),
   JamMulai: val("f_jamMulaiLembur"),
   JamSelesai: val("f_jamSelesaiLembur"),
   Alasan: val("f_alasanLembur")
  };
  if (!payload.Tanggal || !payload.JamMulai || !payload.JamSelesai) {
   showToast("error", "Mohon lengkapi tanggal & jam");
   return;
  }
  const estJam = estimateJam(payload.JamMulai, payload.JamSelesai);
  submitOptimistic({
   sheetName: SHEET_NAMES.LEMBUR,
   tempRecord: Object.assign({
    JumlahJam: estJam
   }, payload),
   serverFn: "ajukanLembur",
   serverArgs: [ payload ],
   onSettled: reload
  });
  showToast("success", "Pengajuan lembur dikirim — menunggu sinkron & persetujuan");
  el.querySelector('[data-letab="riwayat"]').click();
  [ "f_tglLembur", "f_jamMulaiLembur", "f_jamSelesaiLembur", "f_alasanLembur" ].forEach(id => {
   const e = document.getElementById(id);
   if (e) e.value = "";
  });
 };
 reload();
 function estimateJam(mulai, selesai) {
  if (!mulai || !selesai) return 0;
  const [h1, m1] = mulai.split(":").map(Number), [h2, m2] = selesai.split(":").map(Number);
  const diff = h2 * 60 + m2 - (h1 * 60 + m1);
  return diff > 0 ? Math.round(diff / 60 * 10) / 10 : 0;
 }
 function reload() {
  const pending = loadPending(SHEET_NAMES.LEMBUR);
  runServer("getRecordsByKey", [ SHEET_NAMES.LEMBUR, "EmployeeID", STATE.user.employeeId ], function(res) {
   const rows = res.data || [];
   document.getElementById("letabRiwayat").innerHTML = renderPendingCards(pending, lemburCardHtml) + (rows.length ? rows.map(r => lemburCardHtml(r)).join("") : pending.length ? "" : emptyState("Belum ada pengajuan lembur"));
  }, {
   silent: true
  });
 }
 function lemburCardHtml(r) {
  const failed = r.StatusApproval === "Gagal Kirim";
  return '<div class="card-panel' + (r._tempId ? " pending-card" : "") + '" style="margin-bottom:10px;">' + '<div style="display:flex;justify-content:space-between;"><div class="fw-600">' + fmtDate(r.Tanggal) + "</div>" + badgeFor(r.StatusApproval) + "</div>" + '<div class="text-sm text-tertiary">' + escapeHtml(r.JamMulai) + " - " + escapeHtml(r.JamSelesai) + " (" + r.JumlahJam + " jam)</div>" + (failed ? '<button class="btn-outline-custom text-sm" style="margin-top:6px;height:32px;" data-retry-btn-lembur="' + r._tempId + '"><i class="bi bi-arrow-clockwise"></i> Kirim Ulang</button>' : "") + "</div>";
 }
 el.addEventListener("click", function(e) {
  const btn = e.target.closest("[data-retry-btn-lembur]");
  if (!btn) return;
  const tempId = btn.dataset.retryBtnLembur;
  const item = loadPending(SHEET_NAMES.LEMBUR).find(r => r._tempId === tempId);
  if (!item) return;
  retryPendingItem(SHEET_NAMES.LEMBUR, tempId, "ajukanLembur", it => [ {
   EmployeeID: it.EmployeeID,
   Tanggal: it.Tanggal,
   JamMulai: it.JamMulai,
   JamSelesai: it.JamSelesai,
   Alasan: it.Alasan
  } ], reload);
 });
}

function renderEmpKlaimSub(el) {
 el.innerHTML = '<div class="tabs-underline"><div class="tab-item active" data-ktab="baru">Ajukan Baru</div><div class="tab-item" data-ktab="riwayat">Riwayat Pengajuan</div></div>' + '<div id="ktabBaru" class="card-panel">' + selectField("Jenis Klaim", "f_jenisKlaim", [ "Transportasi", "Kesehatan (non-BPJS)", "Makan Dinas", "Lainnya" ], "") + '<div class="field-grid-2">' + field("Nominal (Rp)", "f_nominalKlaim", "0", true, "number") + field("Tanggal", "f_tglKlaim", "", true, "date") + "</div>" + textareaField("Keterangan", "f_ketKlaim", "") + '<div class="dropzone" style="margin-bottom:14px;"><i class="bi bi-paperclip"></i><div>Bukti/Kuitansi (opsional)</div></div>' + '<button class="btn-primary-custom btn-full" id="btnAjukanKlaim">Ajukan</button></div>' + '<div id="ktabRiwayat" class="d-none"></div>';
 el.querySelectorAll("[data-ktab]").forEach(t => t.onclick = function() {
  el.querySelectorAll("[data-ktab]").forEach(x => x.classList.remove("active"));
  this.classList.add("active");
  document.getElementById("ktabBaru").classList.toggle("d-none", this.dataset.ktab !== "baru");
  document.getElementById("ktabRiwayat").classList.toggle("d-none", this.dataset.ktab !== "riwayat");
 });
 document.getElementById("btnAjukanKlaim").onclick = function() {
  const payload = {
   EmployeeID: STATE.user.employeeId,
   JenisKlaim: val("f_jenisKlaim"),
   Nominal: val("f_nominalKlaim"),
   Tanggal: val("f_tglKlaim"),
   Keterangan: val("f_ketKlaim")
  };
  if (!payload.Nominal || !payload.Tanggal) {
   showToast("error", "Mohon lengkapi nominal & tanggal");
   return;
  }
  submitOptimistic({
   sheetName: SHEET_NAMES.KLAIM,
   tempRecord: Object.assign({}, payload),
   serverFn: "ajukanKlaim",
   serverArgs: [ payload ],
   onSettled: reload
  });
  showToast("success", "Pengajuan klaim dikirim — menunggu sinkron & persetujuan");
  el.querySelector('[data-ktab="riwayat"]').click();
  [ "f_jenisKlaim", "f_nominalKlaim", "f_tglKlaim", "f_ketKlaim" ].forEach(id => {
   const e = document.getElementById(id);
   if (e) e.value = "";
  });
 };
 reload();
 function reload() {
  const pending = loadPending(SHEET_NAMES.KLAIM);
  runServer("getRecordsByKey", [ SHEET_NAMES.KLAIM, "EmployeeID", STATE.user.employeeId ], function(res) {
   const rows = res.data || [];
   document.getElementById("ktabRiwayat").innerHTML = renderPendingCards(pending, klaimCardHtml) + (rows.length ? rows.map(r => klaimCardHtml(r)).join("") : pending.length ? "" : emptyState("Belum ada pengajuan klaim"));
  }, {
   silent: true
  });
 }
 function klaimCardHtml(r) {
  const failed = r.StatusApproval === "Gagal Kirim";
  return '<div class="card-panel' + (r._tempId ? " pending-card" : "") + '" style="margin-bottom:10px;">' + '<div style="display:flex;justify-content:space-between;"><div class="fw-600">' + escapeHtml(r.JenisKlaim) + "</div>" + badgeFor(r.StatusApproval) + "</div>" + '<div class="text-sm text-tertiary">' + fmtCurrency(r.Nominal) + " — " + fmtDate(r.Tanggal) + "</div>" + (failed ? '<button class="btn-outline-custom text-sm" style="margin-top:6px;height:32px;" data-retry-btn-klaim="' + r._tempId + '"><i class="bi bi-arrow-clockwise"></i> Kirim Ulang</button>' : "") + "</div>";
 }
 el.addEventListener("click", function(e) {
  const btn = e.target.closest("[data-retry-btn-klaim]");
  if (!btn) return;
  const tempId = btn.dataset.retryBtnKlaim;
  const item = loadPending(SHEET_NAMES.KLAIM).find(r => r._tempId === tempId);
  if (!item) return;
  retryPendingItem(SHEET_NAMES.KLAIM, tempId, "ajukanKlaim", it => [ {
   EmployeeID: it.EmployeeID,
   JenisKlaim: it.JenisKlaim,
   Nominal: it.Nominal,
   Tanggal: it.Tanggal,
   Keterangan: it.Keterangan
  } ], reload);
 });
}

function renderEmpSlip(container) {
 container.innerHTML = '<div class="card-panel"><div class="field-group"><label class="field-label">Periode</label><select class="field-select" id="slipPeriode"><option>September 2026</option></select></div>' + '<div id="slipDetail">' + emptyState("Memuat slip gaji...") + "</div>" + '<button class="btn-outline-custom btn-full" id="btnUnduhSlip" style="margin-top:10px;"><i class="bi bi-download"></i> Download PDF Slip Gaji</button></div>' + '<div class="card-panel" style="margin-top:14px;"><div class="card-panel-header"><h3>Riwayat Absensi</h3></div>' + emptyState("Kalender kehadiran bulan ini") + "</div>";
 runServer("getRecordsByKey", [ SHEET_NAMES.PAYROLL_HISTORY, "EmployeeID", STATE.user.employeeId ], function(res) {
  const rows = res.data || [];
  const latest = rows[rows.length - 1];
  if (!latest) {
   document.getElementById("slipDetail").innerHTML = emptyState("Belum ada slip gaji");
   return;
  }
  document.getElementById("slipDetail").innerHTML = '<div style="text-align:center;padding:10px 0;"><div class="text-sm text-tertiary">Gaji Bersih</div><div style="font-size:26px;font-weight:700;" class="mono">' + fmtCurrency(latest.Total) + "</div></div>";
 }, {
  silent: true
 });
 document.getElementById("btnUnduhSlip").onclick = () => showToast("success", "Slip gaji berhasil diunduh");
}

function renderEmpProfil(container) {
 container.innerHTML = '<div class="tabs-underline"><div class="tab-item active" data-eptab="pribadi">Data Pribadi</div><div class="tab-item" data-eptab="keluarga">Data Keluarga</div><div class="tab-item" data-eptab="dokumen">Dokumen</div></div>' + '<div id="eptabPribadi" class="card-panel">' + emptyState("Memuat data...") + "</div>" + '<div id="eptabKeluarga" class="d-none"><div class="page-header"><span></span><button class="btn-primary-custom" id="btnAddKeluarga" style="height:36px;">+ Tambah</button></div><div id="keluargaList"></div></div>' + '<div id="eptabDokumen" class="d-none card-panel">' + emptyState("Belum ada dokumen diunggah") + "</div>";
 let keluargaTabDimuat_ = false;
 container.querySelectorAll("[data-eptab]").forEach(t => t.onclick = function() {
  container.querySelectorAll("[data-eptab]").forEach(x => x.classList.remove("active"));
  this.classList.add("active");
  [ "pribadi", "keluarga", "dokumen" ].forEach(k => document.getElementById("eptab" + k[0].toUpperCase() + k.slice(1)).classList.toggle("d-none", this.dataset.eptab !== k));
  if (this.dataset.eptab === "keluarga" && !keluargaTabDimuat_) {
   keluargaTabDimuat_ = true;
   loadKeluarga();
  }
 });
 document.getElementById("btnAddKeluarga").onclick = function() {
  const body = field("Nama", "f_namaKeluarga", "", true) + selectField("Hubungan", "f_hubungan", [ "Istri", "Suami", "Anak" ], "") + field("Tanggal Lahir", "f_tglLahirKeluarga", "", false, "date");
  openModal("Tambah Anggota Keluarga", body, '<button class="btn-outline-custom" onclick="closeModal()">Batal</button><button class="btn-primary-custom" id="btnSaveKeluarga">Simpan</button>');
  document.getElementById("btnSaveKeluarga").onclick = function() {
   runServer("addRecord", [ SHEET_NAMES.KELUARGA, {
    EmployeeID: STATE.user.employeeId,
    NamaAnggota: val("f_namaKeluarga"),
    Hubungan: val("f_hubungan"),
    TanggalLahir: val("f_tglLahirKeluarga")
   } ], function() {
    showToast("success", "Data keluarga berhasil disimpan");
    closeModal();
    keluargaTabDimuat_ = true;
    loadKeluarga();
   });
  };
 };
 function loadKeluarga() {
  runServer("getRecordsByKey", [ SHEET_NAMES.KELUARGA, "EmployeeID", STATE.user.employeeId ], function(res) {
   const rows = res.data || [];
   document.getElementById("keluargaList").innerHTML = rows.length ? rows.map(r => '<div class="card-panel" style="margin-bottom:8px;"><div class="fw-600">' + escapeHtml(r.NamaAnggota) + '</div><div class="text-sm text-tertiary">' + escapeHtml(r.Hubungan) + " • " + fmtDate(r.TanggalLahir) + "</div></div>").join("") : emptyState("Belum ada data keluarga");
  }, {
   silent: true
  });
 }
 runServer("getKaryawanDenganKeluarga", [ STATE.user.employeeId ], function(res) {
  const k = res.data && res.data.karyawan || {};
  document.getElementById("eptabPribadi").innerHTML = '<div class="field-grid-2">' + infoRow("Nama Lengkap", k.NamaLengkap) + infoRow("NIK", k.NIK) + infoRow("NPWP", k.NPWP) + infoRow("Status PTKP", k.PTKPStatus) + infoRow("Divisi", k.Divisi) + infoRow("Jabatan", k.JobPosition) + infoRow("No. HP", k.MobilePhone) + infoRow("Bank & Rekening", (k.BankName || "-") + " — " + (k.BankAccount || "-")) + infoRow("Tanggal Masuk", fmtDate(k.JoinDate)) + infoRow("Status", k.JenisKontrak) + "</div>";
 }, {
  silent: true
 });
}

(function() {
 "use strict";
 const S = {
  token: null,
  user: null,
  menu: [],
  periodes: [],
  periodeAktif: null,
  boot: null,
  sub: "dashboard",
  root: null,
  slipToken: null,
  slipProfil: null
 };
 const KEY_OFFICE = "prx_office_v1";
 const KEY_SLIP = "prx_slip_v1";
 const ss = {
  get(k) {
   try {
    return JSON.parse(sessionStorage.getItem(k) || "null");
   } catch (e) {
    return null;
   }
  },
  set(k, v) {
   try {
    sessionStorage.setItem(k, JSON.stringify(v));
   } catch (e) {}
  },
  del(k) {
   try {
    sessionStorage.removeItem(k);
   } catch (e) {}
  }
 };
 const esc = s => escapeHtml(s);
 function jurnalState() {
  return typeof STATE !== "undefined" && STATE ? STATE : {};
 }
 const emailJurnal = () => String((jurnalState().user || {}).email || "").toLowerCase();
 function call(fn, args, opt) {
  opt = opt || {};
  return new Promise(function(resolve, reject) {
   const payload = opt.auth ? [ opt.slip ? S.slipToken : S.token ].concat(args || []) : args || [];
   google.script.run.withSuccessHandler(function(res) {
    if (!res || typeof res !== "object") return reject(new Error("Respons server tidak dikenali."));
    if (!res.success) {
     const msg = String(res.message || "Terjadi kesalahan.");
     if (window.MTX && (res.kode === "SESI_HABIS" || res.kode === "PERAWATAN" || res.kode === "DUKUNGAN_HABIS")) {
      MTX.tanganiKode(res);
     } else if (msg.indexOf("SESI_HABIS") === 0) {
      if (opt.slip) {
       clearSlip();
      } else {
       clearOffice();
      }
     }
     const err = new Error(msg.replace(/^SESI_HABIS:\s*/, ""));
     err.data = res.data;
     err.sesiHabis = msg.indexOf("SESI_HABIS") === 0;
     return reject(err);
    }
    resolve(res.data);
   }).withFailureHandler(function(e) {
    reject(new Error(e && e.message || "Gagal terhubung ke server."));
   }).mtCall(window.MTX ? MTX.token() : null, fn, payload);
  });
 }
 function busy(btn, on, label) {
  if (!btn) return;
  if (on) {
   btn.dataset.html = btn.innerHTML;
   btn.disabled = true;
   btn.innerHTML = '<span class="spinner-border spinner-border-sm"></span> ' + esc(label || "Memproses...");
  } else {
   btn.disabled = false;
   if (btn.dataset.html) btn.innerHTML = btn.dataset.html;
  }
 }
 function errBox(msg, retryId) {
  return '<div class="card-panel" style="text-align:center;padding:24px;"><div class="fw-600" style="margin-bottom:6px;">Gagal memuat data</div>' + '<div class="prx-muted">' + esc(msg) + "</div>" + (retryId ? '<button class="btn-outline-custom" id="' + retryId + '" style="margin-top:10px;"><i class="bi bi-arrow-repeat"></i> Coba Lagi</button>' : "") + "</div>";
 }
 function isMoneyKey(k) {
  return /(Gaji|THP|Total|Nilai|Nominal|Upah|Pot_|Tunj|PPh|KS_|JHT|JP_|JKK|JKM|Bruto|Harga|Angsuran|Uang|Insentif|Borong|Bagian|Kompensasi|Subsidi|Cicilan|THR|Rapel|Perjalanan)/.test(k);
 }
 function cell(k, v) {
  if (v === "" || v === null || v === undefined) return '<span class="prx-muted">-</span>';
  if (typeof v === "number" && isMoneyKey(k)) return '<span class="prx-num">' + esc(fmtCurrency(Math.round(v))) + "</span>";
  return esc(v);
 }
 const PENYIAP = [ "STAF_HR", "ADMIN" ];
 const bisa = function(roles) {
  return S.user && roles.indexOf(S.user.role) >= 0;
 };
 const rp = function(n) {
  return fmtCurrency(Math.round(Number(n) || 0));
 };
 const angka = function(n, d) {
  return (Number(n) || 0).toLocaleString("id-ID", {
   maximumFractionDigits: d === undefined ? 0 : d
  });
 };
 const pid = function() {
  return S.periodeAktif ? S.periodeAktif.id : "";
 };
 const $id = function(x) {
  return document.getElementById(x);
 };
 const CHARTS = [];
 function hapusChart() {
  while (CHARTS.length) {
   try {
    CHARTS.pop().destroy();
   } catch (e) {}
  }
 }
 function buatChart(canvasId, cfg) {
  if (!$id(canvasId)) return null;
  if (typeof Chart === "undefined") {
   JHRD_LIB.muat("chart").then(function() {
    const el = $id(canvasId);
    if (el) CHARTS.push(new Chart(el.getContext("2d"), cfg));
   }).catch(function() {});
   return null;
  }
  const c = new Chart($id(canvasId).getContext("2d"), cfg);
  CHARTS.push(c);
  return c;
 }
 const WARNA = [ "#2563EB", "#0D9488", "#D97706", "#9333EA", "#DB2777", "#65A30D", "#0891B2", "#EA580C" ];
 const KODE_MERAH = [ "W01", "W02", "W03", "W06" ];
 function badgeFlag(f) {
  const kode = (String(f || "").match(/W\d\d/g) || []).filter(function(x, i, a) {
   return a.indexOf(x) === i;
  });
  if (!kode.length) return '<span class="prx-muted">-</span>';
  return kode.map(function(k) {
   return '<span class="badge-pill ' + (KODE_MERAH.indexOf(k) >= 0 ? "badge-error" : "badge-outline") + '" title="' + esc(f) + '">' + k + "</span>";
  }).join(" ");
 }
 function badgeStatus(s) {
  const solid = [ "Disetujui", "Dibayar", "Terkunci" ], err = [ "Ditolak", "Dikembalikan untuk Revisi" ];
  return '<span class="badge-pill ' + (solid.indexOf(s) >= 0 ? "badge-solid" : err.indexOf(s) >= 0 ? "badge-error" : "badge-outline") + '">' + esc(s || "-") + "</span>";
 }
 function persen(ini, lalu) {
  if (lalu === null || lalu === undefined || !Number(lalu)) return "";
  const p = (ini - lalu) / Math.abs(lalu) * 100;
  return (p >= 0 ? "▲ " : "▼ ") + Math.abs(p).toFixed(1) + "% vs bulan lalu";
 }
 function perluPeriode(host) {
  if (pid()) return false;
  host.innerHTML = '<div class="prx-callout prx-warn"><i class="bi bi-calendar-x"></i><div><b>Belum ada periode gaji.</b><br>' + (bisa(PENYIAP) ? "Buat periode dulu di sub-menu <b>Periode Gaji</b>." : "Tunggu Staf HR membuat periode gaji.") + "</div></div>";
  return true;
 }
 function statusPeriode() {
  return S.periodeAktif ? S.periodeAktif.status : "";
 }
 function bisaEditPeriode() {
  return bisa(PENYIAP) && [ "Draft", "Dikembalikan untuk Revisi", "Ditolak" ].indexOf(statusPeriode()) >= 0;
 }
 function infoKunci(host) {
  if (bisaEditPeriode() || !bisa(PENYIAP)) return "";
  return '<div class="prx-callout"><i class="bi bi-lock"></i><div>Periode <b>' + esc(S.periodeAktif.nama) + "</b> berstatus <b>" + esc(statusPeriode()) + "</b> — data hanya bisa dilihat.</div></div>";
 }
 function muat(el, fn, args, render) {
  el.innerHTML = '<div class="table-wrap"><table class="data-table"><tbody>' + skeletonRows(4, 5) + "</tbody></table></div>";
  const my = el._seq = (el._seq || 0) + 1;
  return call(fn, args, {
   auth: true
  }).then(function(d) {
   if (my === el._seq) render(d);
   return d;
  }).catch(function(e) {
   if (my !== el._seq || e.sesiHabis) return;
   const rid = "prxRetry" + Math.floor(Math.random() * 1e6);
   el.innerHTML = errBox(e.message, rid);
   $id(rid).onclick = function() {
    muat(el, fn, args, render);
   };
  });
 }
 function unduhBlob(blob, nama) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = nama;
  document.body.appendChild(a);
  a.click();
  setTimeout(function() {
   URL.revokeObjectURL(a.href);
   a.remove();
  }, 1500);
 }
 function unduhBase64(b64, nama, mime) {
  const bin = atob(b64), arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  unduhBlob(new Blob([ arr ], {
   type: mime || "application/pdf"
  }), nama);
 }
 function eksporExcel(nama, judul, kolom, rows, angkaKeys) {
  if (typeof XLSX === "undefined") {
   showToast("error", "Library Excel belum termuat. Periksa koneksi internet.");
   return;
  }
  const aoa = [ [ judul ], [ "Dicetak: " + (new Date).toLocaleString("id-ID") ], [], kolom.map(function(k) {
   return k.label || k;
  }) ];
  rows.forEach(function(r) {
   aoa.push(kolom.map(function(k) {
    const key = k.key || k;
    const v = r[key];
    return (angkaKeys || []).indexOf(key) >= 0 ? Number(v) || 0 : v === undefined || v === null ? "" : v;
   }));
  });
  if (angkaKeys && angkaKeys.length) {
   aoa.push(kolom.map(function(k, i) {
    const key = k.key || k;
    if (i === 0) return "TOTAL";
    return angkaKeys.indexOf(key) >= 0 ? rows.reduce(function(a, r) {
     return a + (Number(r[key]) || 0);
    }, 0) : "";
   }));
  }
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws["!cols"] = kolom.map(function(k) {
   return {
    wch: Math.max(10, String(k.label || k).length + 2)
   };
  });
  const range = XLSX.utils.decode_range(ws["!ref"]);
  for (let R = 4; R <= range.e.r; R++) for (let C = 0; C <= range.e.c; C++) {
   const c = ws[XLSX.utils.encode_cell({
    r: R,
    c: C
   })];
   if (c && typeof c.v === "number") c.z = "#,##0";
  }
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Data");
  XLSX.writeFile(wb, nama);
 }
 function bacaExcel(file) {
  return new Promise(function(resolve, reject) {
   if (typeof XLSX === "undefined") return JHRD_LIB.muat("xlsx").then(function() {
    bacaExcel(file).then(resolve, reject);
   }, reject);
   const fr = new FileReader;
   fr.onload = function() {
    try {
     const wb = XLSX.read(new Uint8Array(fr.result), {
      type: "array",
      cellDates: true
     });
     const ws = wb.Sheets[wb.SheetNames[0]];
     resolve(XLSX.utils.sheet_to_json(ws, {
      defval: "",
      raw: false
     }));
    } catch (e) {
     reject(e);
    }
   };
   fr.onerror = function() {
    reject(new Error("File tidak bisa dibaca."));
   };
   fr.readAsArrayBuffer(file);
  });
 }
 function pilihFile(accept, cb) {
  const i = document.createElement("input");
  i.type = "file";
  i.accept = accept;
  i.onchange = function() {
   if (i.files && i.files[0]) cb(i.files[0]);
  };
  i.click();
 }
 function fileKeBase64(file) {
  return new Promise(function(resolve, reject) {
   const fr = new FileReader;
   fr.onload = function() {
    resolve(String(fr.result).split(",")[1] || "");
   };
   fr.onerror = function() {
    reject(new Error("File tidak bisa dibaca."));
   };
   fr.readAsDataURL(file);
  });
 }
 function cetakHtml(html) {
  const f = document.createElement("iframe");
  f.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;";
  document.body.appendChild(f);
  const d = f.contentWindow.document;
  d.open();
  d.write(html);
  d.close();
  setTimeout(function() {
   try {
    f.contentWindow.focus();
    f.contentWindow.print();
   } catch (e) {
    showToast("error", "Browser menolak mencetak: " + e.message);
   }
   setTimeout(function() {
    f.remove();
   }, 6e4);
  }, 600);
 }
 function tabelSederhana(kolom, rows, opts) {
  opts = opts || {};
  let h = '<div class="table-wrap"><table class="data-table"><thead><tr>' + kolom.map(function(k) {
   return "<th" + (k.num ? ' style="text-align:right"' : "") + ">" + esc(k.label) + "</th>";
  }).join("") + "</tr></thead><tbody>";
  if (!rows.length) h += '<tr><td colspan="' + kolom.length + '"><div class="table-empty">' + esc(opts.kosong || "Belum ada data") + "</div></td></tr>";
  rows.forEach(function(r) {
   h += "<tr" + (r._cls ? ' class="' + r._cls + '"' : "") + ">" + kolom.map(function(k) {
    const v = k.render ? k.render(r) : k.num ? '<span class="prx-num">' + (k.rp === false ? angka(r[k.key], 2) : rp(r[k.key])) + "</span>" : esc(r[k.key]);
    return "<td" + (k.num ? ' style="text-align:right"' : "") + ">" + v + "</td>";
   }).join("") + "</tr>";
  });
  if (opts.total) h += '<tr class="prx-total">' + kolom.map(function(k, i) {
   if (i === 0) return "<td><b>TOTAL</b></td>";
   if (!k.num || k.noTotal) return "<td></td>";
   const t = rows.reduce(function(a, r) {
    return a + (Number(r[k.key]) || 0);
   }, 0);
   return '<td style="text-align:right"><b>' + (k.rp === false ? angka(t, 2) : rp(t)) + "</b></td>";
  }).join("") + "</tr>";
  return h + "</tbody></table></div>";
 }
 function formField(label, id, val, opt) {
  opt = opt || {};
  if (opt.options) return '<div class="field-group"><label class="field-label" for="' + id + '">' + esc(label) + '</label><select class="field-select" id="' + id + '">' + opt.options.map(function(o) {
   const v = typeof o === "object" ? o.v : o, l = typeof o === "object" ? o.l : o;
   return '<option value="' + esc(v) + '"' + (String(val) === String(v) ? " selected" : "") + ">" + esc(l) + "</option>";
  }).join("") + "</select></div>";
  return '<div class="field-group"><label class="field-label" for="' + id + '">' + esc(label) + '</label><input class="field-input' + (opt.mono ? " mono" : "") + '" id="' + id + '" type="' + (opt.type || "text") + '" value="' + esc(val === undefined || val === null ? "" : val) + '"' + (opt.ph ? ' placeholder="' + esc(opt.ph) + '"' : "") + (opt.dis ? " disabled" : "") + "></div>";
 }
 function nilaiForm(ids) {
  const o = {};
  Object.keys(ids).forEach(function(k) {
   const el = $id(ids[k]);
   if (el) o[k] = el.value;
  });
  return o;
 }
 function segarkanPeriode(pilihId) {
  return call("payrollBootstrap", [], {
   auth: true
  }).then(function(d) {
   S.boot = d;
   S.periodes = d.periodes || [];
   S.periodeAktif = S.periodes.find(function(p) {
    return p.id === (pilihId || pid());
   }) || d.periodeAktif;
   const sel = $id("prxPeriode");
   if (sel) sel.innerHTML = S.periodes.length ? S.periodes.map(function(p) {
    return '<option value="' + esc(p.id) + '"' + (S.periodeAktif && S.periodeAktif.id === p.id ? " selected" : "") + ">" + esc(p.nama) + " (" + esc(p.status || "-") + ")</option>";
   }).join("") : '<option value="">Belum ada periode gaji</option>';
  });
 }
 function clearOffice() {
  S.token = null;
  S.user = null;
  ss.del(KEY_OFFICE);
  if (S.root) renderUnlock();
 }
 function renderHitungPayroll(container) {
  S.root = container;
  const saved = ss.get(KEY_OFFICE) || (S.token ? {
   token: S.token,
   email: S.tokenEmail
  } : null);
  if (saved && saved.token && saved.email === emailJurnal()) {
   S.token = saved.token;
   container.innerHTML = '<div class="card-panel">' + emptyState("Memuat workspace Payroll...") + "</div>";
   loadWorkspace().catch(function() {
    clearOffice();
   });
  } else {
   ss.del(KEY_OFFICE);
   container.innerHTML = '<div class="card-panel">' + emptyState("Membuka workspace Payroll...") + "</div>";
   call("mtPayrollSso", []).then(function(d) {
    S.token = d.token;
    S.tokenEmail = emailJurnal();
    ss.set(KEY_OFFICE, {
     email: emailJurnal(),
     token: d.token
    });
    return loadWorkspace();
   }).catch(function(e) {
    renderUnlock();
    const n = document.querySelector(".prx-unlock .prx-note");
    if (n && e && e.message) n.insertAdjacentHTML("beforebegin", '<div class="prx-note" style="margin-bottom:8px">' + esc(e.message) + "</div>");
   });
  }
 }
 function renderUnlock() {
  const el = S.root;
  if (!el) return;
  el.innerHTML = '<div class="page-header"><h2>Hitung Payroll</h2></div>' + '<div class="card-panel prx-unlock">' + '<div class="prx-lock-ic"><i class="bi bi-shield-lock"></i></div>' + "<h3>Buka Workspace Payroll</h3>" + '<p class="prx-muted">Data gaji bersifat rahasia, jadi menu ini memakai akun Payroll tersendiri (username/email + password). ' + "Khusus Staf HR, HRBP, Manager, Direksi, Finance, dan Admin Payroll.</p>" + '<div id="prxLoginErr" class="prx-form-error d-none"></div>' + '<form id="prxLoginForm" autocomplete="on" novalidate>' + '<div class="field-group"><label class="field-label" for="prxUser">Username / Email <span class="req">*</span></label>' + '<input class="field-input" id="prxUser" autocomplete="username" value="' + esc(emailJurnal()) + '"></div>' + '<div class="field-group"><label class="field-label" for="prxPass">Password Payroll <span class="req">*</span></label>' + '<input class="field-input" id="prxPass" type="password" autocomplete="current-password"></div>' + '<button class="btn-primary-custom btn-full" id="prxBtnLogin" type="submit"><i class="bi bi-unlock"></i> Buka Payroll</button>' + "</form>" + '<div class="prx-note">Belum punya akun? Minta Admin Payroll membuatkan di sub-menu <b>Pengguna &amp; Log</b> memakai email Jurnal HRD Anda — ' + "setelah itu menu ini terbuka otomatis tanpa password kedua.</div>" + "</div>";
  const f = document.getElementById("prxLoginForm");
  f.addEventListener("submit", function(e) {
   e.preventDefault();
   submitLogin();
  });
  setTimeout(function() {
   const p = document.getElementById("prxPass");
   if (p) p.focus();
  }, 50);
 }
 function showErr(id, msg) {
  const b = document.getElementById(id);
  if (!b) return;
  b.textContent = msg;
  b.classList.toggle("d-none", !msg);
 }
 function submitLogin() {
  const u = document.getElementById("prxUser").value.trim();
  const p = document.getElementById("prxPass").value;
  showErr("prxLoginErr", "");
  if (!u || !p) {
   showErr("prxLoginErr", "Username dan password wajib diisi.");
   return;
  }
  const btn = document.getElementById("prxBtnLogin");
  busy(btn, true, "Memeriksa... (login pertama bisa ±30 detik: menyiapkan database)");
  call("payrollLogin", [ u, p ]).then(function(d) {
   S.token = d.token;
   S.tokenEmail = emailJurnal();
   ss.set(KEY_OFFICE, {
    email: emailJurnal(),
    token: d.token
   });
   if (d.mustChangePassword) renderChangePassword(true); else return loadWorkspace();
  }).catch(function(e) {
   showErr("prxLoginErr", e.message);
   busy(btn, false);
  });
 }
 function renderChangePassword(wajib) {
  const html = '<div class="page-header"><h2>Hitung Payroll</h2></div>' + '<div class="card-panel prx-unlock">' + '<div class="prx-lock-ic"><i class="bi bi-key"></i></div>' + "<h3>" + (wajib ? "Wajib Ganti Password Sementara" : "Ganti Password Payroll") + "</h3>" + '<p class="prx-muted">Minimal 8 karakter, berisi huruf dan angka. Jangan samakan dengan password email.</p>' + '<div id="prxCpErr" class="prx-form-error d-none"></div>' + '<div class="field-group"><label class="field-label">Password lama / sementara</label><input class="field-input" id="prxCpOld" type="password" autocomplete="current-password"></div>' + '<div class="field-group"><label class="field-label">Password baru</label><input class="field-input" id="prxCpNew" type="password" autocomplete="new-password"></div>' + '<div class="field-group"><label class="field-label">Ulangi password baru</label><input class="field-input" id="prxCpNew2" type="password" autocomplete="new-password"></div>' + '<button class="btn-primary-custom btn-full" id="prxCpSave"><i class="bi bi-check2"></i> Simpan Password</button>' + (wajib ? "" : '<button class="btn-outline-custom btn-full" id="prxCpCancel" style="margin-top:8px;">Batal</button>') + "</div>";
  S.root.innerHTML = html;
  document.getElementById("prxCpSave").onclick = function() {
   const o = document.getElementById("prxCpOld").value, n = document.getElementById("prxCpNew").value, n2 = document.getElementById("prxCpNew2").value;
   showErr("prxCpErr", "");
   if (n !== n2) {
    showErr("prxCpErr", "Ulangan password tidak cocok.");
    return;
   }
   const btn = this;
   busy(btn, true, "Menyimpan...");
   call("payrollGantiPassword", [ o, n ], {
    auth: true
   }).then(function() {
    showToast("success", "Password Payroll berhasil diganti.");
    return loadWorkspace();
   }).catch(function(e) {
    if (!e.sesiHabis) {
     showErr("prxCpErr", e.message);
     busy(btn, false);
    }
   });
  };
  const c = document.getElementById("prxCpCancel");
  if (c) c.onclick = function() {
   loadWorkspace();
  };
 }
 function loadWorkspace() {
  return call("payrollBootstrap", [], {
   auth: true
  }).then(function(d) {
   S.boot = d;
   S.user = d.user;
   S.menu = d.menu || [];
   S.periodes = d.periodes || [];
   if (!S.periodeAktif || !S.periodes.some(function(p) {
    return p.id === S.periodeAktif.id;
   })) S.periodeAktif = d.periodeAktif;
   if (!S.menu.some(function(m) {
    return m.id === S.sub;
   })) S.sub = S.menu.length ? S.menu[0].id : null;
   renderShell();
   if (d.skema && d.skema.perluPilih && bisa([ "ADMIN" ])) muatModul("Skema").then(function(m) {
    m.pilihTemplateSkemaPertama(function() {
     loadWorkspace();
    });
   }).catch(function() {});
  });
 }
 function renderShell() {
  const el = S.root;
  if (!el) return;
  const groups = [];
  S.menu.forEach(function(m) {
   let g = groups.find(function(x) {
    return x.name === m.group;
   });
   if (!g) {
    g = {
     name: m.group,
     items: []
    };
    groups.push(g);
   }
   g.items.push(m);
  });
  const perOpts = S.periodes.length ? S.periodes.map(function(p) {
   return '<option value="' + esc(p.id) + '"' + (S.periodeAktif && S.periodeAktif.id === p.id ? " selected" : "") + ">" + esc(p.nama) + " (" + esc(p.status || "-") + ")</option>";
  }).join("") : '<option value="">Belum ada periode gaji</option>';
  el.innerHTML = '<div class="page-header"><h2>Hitung Payroll</h2><div class="page-header-actions">' + '<select class="field-select" id="prxPeriode" style="width:auto;min-width:220px;" aria-label="Periode gaji">' + perOpts + "</select>" + '<button class="btn-outline-custom" id="prxSync" title="Ambil ulang data terbaru dari spreadsheet Payroll & sheet Karyawan Jurnal HRD"><i class="bi bi-arrow-repeat"></i> Sinkronkan Data</button>' + "</div></div>" + '<div class="prx-userstrip" style="margin-bottom:12px;">' + '<span class="badge-pill badge-solid">' + esc(S.user.roleLabel) + "</span>" + '<span class="prx-who">Masuk Payroll sebagai <b>' + esc(S.user.nama) + "</b> (" + esc(S.user.username) + ")</span>" + '<button class="btn-ghost-custom" id="prxBell" style="height:30px;font-size:12px;"><i class="bi bi-bell"></i> Notifikasi</button>' + '<button class="btn-ghost-custom" id="prxBtnPass" style="height:30px;font-size:12px;"><i class="bi bi-key"></i> Ganti Password</button>' + '<button class="btn-ghost-custom" id="prxBtnLock" style="height:30px;font-size:12px;"><i class="bi bi-lock"></i> Kunci Payroll</button>' + "</div>" + '<nav class="prx-subnav" id="prxSubnav" aria-label="Sub-menu Payroll">' + groups.map(function(g) {
   return '<div class="prx-subnav-group"><div class="prx-subnav-label">' + esc(g.name) + '</div><div class="prx-subnav-items">' + g.items.map(function(m) {
    return '<button class="prx-chip' + (m.id === S.sub ? " active" : "") + '" data-sub="' + esc(m.id) + '"><i class="bi ' + esc(m.icon) + '"></i>' + esc(m.title) + "</button>";
   }).join("") + "</div></div>";
  }).join("") + "</nav>" + '<div id="prxBody"></div>';
  document.getElementById("prxSubnav").addEventListener("click", function(e) {
   const b = e.target.closest("[data-sub]");
   if (!b) return;
   S.sub = b.dataset.sub;
   el.querySelectorAll(".prx-chip").forEach(function(c) {
    c.classList.toggle("active", c.dataset.sub === S.sub);
   });
   renderSub();
  });
  document.getElementById("prxPeriode").addEventListener("change", function() {
   S.periodeAktif = S.periodes.find(function(p) {
    return p.id === this.value;
   }, this) || null;
   renderSub();
  });
  document.getElementById("prxSync").onclick = doSync;
  document.getElementById("prxBell").onclick = bukaLonceng;
  segarkanLonceng();
  document.getElementById("prxBtnPass").onclick = function() {
   renderChangePassword(false);
  };
  document.getElementById("prxBtnLock").onclick = function() {
   const t = S.token;
   clearOffice();
   if (t) call("payrollLogout", [ t ]).catch(function() {});
   showToast("info", "Workspace Payroll dikunci.");
  };
  renderSub();
 }
 function doSync() {
  const btn = document.getElementById("prxSync");
  busy(btn, true, "Menyinkronkan...");
  call("payrollSync", [ [] ], {
   auth: true
  }).then(function() {
   showToast("success", "Data Payroll & Karyawan disinkronkan.");
   return loadWorkspace();
  }).catch(function(e) {
   if (!e.sesiHabis) {
    showToast("error", e.message);
    busy(btn, false);
   }
  });
 }
 function renderSub() {
  const host = document.getElementById("prxBody");
  if (!host) return;
  hapusChart();
  const page = S.menu.find(function(m) {
   return m.id === S.sub;
  });
  if (!page) {
   host.innerHTML = emptyState("Peran Anda belum punya menu Payroll.");
   return;
  }
  const R = {
   dashboard: renderDashboard,
   periode: renderPeriode,
   karyawan: renderKaryawanPR,
   variabel: renderVariabel,
   produksi: renderProduksi,
   salary: renderSalary,
   pph21: renderPPh21,
   bpjs: renderBPJS,
   motor: renderMotor,
   approval: renderApproval,
   transfer: renderTransfer,
   slip: renderSlipAdmin,
   "lap-direksi": renderLapDireksi,
   "lap-banding": renderLapBanding,
   riwayat: renderRiwayat,
   impor: renderImpor,
   pengaturan: renderPengaturan,
   pengguna: renderPengguna,
   panduan: renderPanduanPR
  };
  (R[S.sub] || function(h) {
   h.innerHTML = emptyState("Menu tidak dikenal.");
  })(host, page);
 }
 function segarkanLonceng() {
  call("payrollNotifikasi", [], {
   auth: true
  }).then(function(d) {
   S.notif = d.items || [];
   const b = $id("prxBell");
   if (!b) return;
   b.innerHTML = '<i class="bi bi-bell"></i> Notifikasi' + (d.unread ? ' <span class="badge-pill badge-error">' + d.unread + "</span>" : "");
  }).catch(function() {});
 }
 function bukaLonceng() {
  const items = S.notif || [];
  openModal("Notifikasi Payroll", items.length ? items.map(function(n) {
   return '<div class="card-panel" style="margin-bottom:8px;' + (n.Dibaca === "YA" ? "opacity:.65" : "") + '"><b>' + esc(n.Judul) + '</b><div class="prx-muted">' + esc(n.Pesan) + '</div><div class="prx-note mono">' + esc(n.Waktu) + "</div>" + (n.Link ? '<button class="btn-ghost-custom" data-go="' + esc(n.Link) + '" style="height:28px;font-size:12px;margin-top:6px;">Buka</button>' : "") + "</div>";
  }).join("") : emptyState("Belum ada notifikasi."), '<button class="btn-primary-custom" id="prxNotifOk">Tandai semua dibaca</button>');
  $id("modalBody").onclick = function(e) {
   const g = e.target.closest("[data-go]");
   if (!g) return;
   if (S.menu.some(function(m) {
    return m.id === g.dataset.go;
   })) {
    closeModal();
    pindahSub(g.dataset.go);
   }
  };
  $id("prxNotifOk").onclick = function() {
   call("payrollTandaiNotif", [], {
    auth: true
   }).then(function() {
    closeModal();
    segarkanLonceng();
   });
  };
 }
 function pindahSub(id) {
  S.sub = id;
  document.querySelectorAll(".prx-chip").forEach(function(c) {
   c.classList.toggle("active", c.dataset.sub === id);
  });
  renderSub();
 }
 function renderDashboard(host) {
  const b = S.boot || {}, r = b.ringkas || {};
  host.innerHTML = (r.errorKaryawan ? '<div class="prx-callout prx-warn"><i class="bi bi-exclamation-triangle"></i><div><b>Data karyawan belum terbaca.</b><br>' + esc(r.errorKaryawan) + "</div></div>" : "") + '<div id="prxDash">' + emptyState("Memuat ringkasan...") + "</div>";
  const el = $id("prxDash");
  muat(el, "payrollDashboard", [ pid() ], function(d) {
   if (d.kosong) {
    el.innerHTML = '<div class="grid-4" style="margin-bottom:14px;">' + stat("Karyawan terbaca", r.karyawan, b.sumberKaryawan) + stat("Karyawan aktif", r.karyawanAktif, "tanpa tanggal resign") + stat("Sudah ada data gaji", r.sudahSetup, "PR_KaryawanPayroll") + stat("Akun Payroll aktif", r.pengguna, "") + "</div>" + kartuPortal(b) + '<div class="prx-callout" style="margin-top:14px;"><i class="bi bi-signpost"></i><div>Mulai dari <b>Database Karyawan</b> (lengkapi grade, tipe gaji, PTKP, BPJS, rekening) → <b>Periode Gaji</b> → <b>Input Upah Variabel</b> → <b>Salary Detail</b> (Hitung Gaji) → <b>Approval</b>.</div></div>';
    return;
   }
   const k = d.kpi;
   const langkah = [ "Dibuat Staf HR", "SPV HRBP", "Manager HRBP", "Mgr Ops/FAM", "Direktur", "Transfer Finance", "Slip Terbit" ];
   el.innerHTML = '<div class="grid-4" style="margin-bottom:14px;">' + statRp("Total Gaji (THP)", k.thp, persen(k.thp, k.thpLalu)) + statRp("Total Beban Perusahaan", k.beban, persen(k.beban, k.bebanLalu)) + stat("Karyawan Dibayar", k.jumlah, persen(k.jumlah, k.jumlahLalu)) + stat("Total Produksi (kg)", k.produksi, persen(k.produksi, k.produksiLalu)) + "</div>" + '<div class="card-panel" style="margin-bottom:14px;"><div class="card-panel-header"><h3>Status proses ' + esc(d.periode.Nama) + "</h3>" + badgeStatus(d.periode.Status) + "</div>" + '<div class="prx-stepper">' + langkah.map(function(l, i) {
    return '<div class="prx-step' + (i < d.langkah ? " done" : i === d.langkah ? " now" : "") + '"><span>' + (i < d.langkah ? "✓" : i + 1) + "</span>" + esc(l) + "</div>";
   }).join("") + "</div>" + (d.menunggu ? '<div class="prx-note">Sedang menunggu: <b>' + esc(d.menunggu) + "</b></div>" : "") + "</div>" + '<div class="grid-2">' + '<div class="card-panel"><div class="card-panel-header"><h3>THP per departemen</h3><select class="field-select" id="prxDashJenis" style="width:auto;height:32px;"><option value="bar">Batang</option><option value="stack">Bertumpuk</option><option value="doughnut">Donat</option></select></div><div style="height:260px"><canvas id="prxChDept"></canvas></div><div class="prx-note">Bulan ini vs ' + esc(d.periodeLalu || "—") + "</div></div>" + '<div class="card-panel"><div class="card-panel-header"><h3>Tren gaji & produksi (12 periode)</h3></div><div style="height:260px"><canvas id="prxChTren"></canvas></div></div>' + '</div><div style="margin-top:14px;">' + kartuPortal(b) + "</div>";
   const gambarDept = function(jenis) {
    CHARTS.filter(function(c) {
     return c.canvas && c.canvas.id === "prxChDept";
    }).forEach(function(c) {
     c.destroy();
     CHARTS.splice(CHARTS.indexOf(c), 1);
    });
    if (jenis === "doughnut") return buatChart("prxChDept", {
     type: "doughnut",
     data: {
      labels: d.dept.map(function(x) {
       return x.dept;
      }),
      datasets: [ {
       data: d.dept.map(function(x) {
        return x.ini;
       }),
       backgroundColor: WARNA
      } ]
     },
     options: {
      maintainAspectRatio: false
     }
    });
    buatChart("prxChDept", {
     type: "bar",
     data: {
      labels: d.dept.map(function(x) {
       return x.dept;
      }),
      datasets: [ {
       label: "Bulan ini",
       data: d.dept.map(function(x) {
        return x.ini;
       }),
       backgroundColor: "#2563EB"
      }, {
       label: "Bulan lalu",
       data: d.dept.map(function(x) {
        return x.lalu;
       }),
       backgroundColor: "#94A3B8"
      } ]
     },
     options: {
      maintainAspectRatio: false,
      scales: {
       x: {
        stacked: jenis === "stack"
       },
       y: {
        stacked: jenis === "stack",
        ticks: {
         callback: function(v) {
          return angka(v / 1e6, 1) + " jt";
         }
        }
       }
      }
     }
    });
   };
   gambarDept("bar");
   $id("prxDashJenis").onchange = function() {
    gambarDept(this.value);
   };
   buatChart("prxChTren", {
    type: "line",
    data: {
     labels: d.tren.map(function(x) {
      return x.nama;
     }),
     datasets: [ {
      label: "THP (Rp)",
      data: d.tren.map(function(x) {
       return x.thp;
      }),
      borderColor: "#2563EB",
      yAxisID: "y"
     }, {
      label: "Produksi (kg)",
      data: d.tren.map(function(x) {
       return x.produksi;
      }),
      borderColor: "#94A3B8",
      borderDash: [ 4, 4 ],
      yAxisID: "y1"
     } ]
    },
    options: {
     maintainAspectRatio: false,
     scales: {
      y: {
       position: "left",
       ticks: {
        callback: function(v) {
         return angka(v / 1e6, 1) + " jt";
        }
       }
      },
      y1: {
       position: "right",
       grid: {
        drawOnChartArea: false
       }
      }
     }
    }
   });
   pasangSalin();
  });
 }
 function kartuPortal(b) {
  return '<div class="card-panel"><div class="card-panel-header"><h3>Portal karyawan "Slip Saya"</h3></div>' + '<p class="prx-muted" style="margin-top:0;">Karyawan ber-email membuka slip di tab <b>Slip Gaji</b> Jurnal HRD. Karyawan kebun tanpa email memakai link ini (No. Reg + PIN, PIN awal = tanggal lahir DDMMYYYY):</p>' + (b.slipUrl ? '<div class="prx-linkbox"><input class="field-input mono" id="prxSlipUrl" readonly value="' + esc(b.slipUrl) + '"><button class="btn-outline-custom" id="prxCopyUrl"><i class="bi bi-clipboard"></i> Salin</button></div>' : '<div class="prx-muted">Link muncul setelah aplikasi di-deploy sebagai Web App dan dibuka minimal sekali.</div>') + "</div>";
 }
 function pasangSalin() {
  const cp = $id("prxCopyUrl");
  if (cp) cp.onclick = function() {
   const inp = $id("prxSlipUrl");
   inp.select();
   try {
    navigator.clipboard.writeText(inp.value).then(function() {
     showToast("success", "Link disalin.");
    }, function() {
     document.execCommand("copy");
     showToast("success", "Link disalin.");
    });
   } catch (e) {
    document.execCommand("copy");
    showToast("success", "Link disalin.");
   }
  };
 }
 function stat(label, val, trend) {
  return '<div class="stat-card"><div class="stat-card-label">' + esc(label) + '</div><div class="stat-card-value mono">' + esc(val == null ? "-" : Number(val).toLocaleString("id-ID")) + '</div><div class="stat-card-trend">' + esc(trend || "") + "</div></div>";
 }
 function statRp(label, val, trend) {
  return '<div class="stat-card"><div class="stat-card-label">' + esc(label) + '</div><div class="stat-card-value mono" style="font-size:18px">' + esc(rp(val)) + '</div><div class="stat-card-trend">' + esc(trend || "") + "</div></div>";
 }
 function renderPeriode(host) {
  host.innerHTML = '<div class="page-header" style="margin-bottom:10px;"><h3 style="margin:0;font-size:15px;">Daftar periode gaji</h3><div class="page-header-actions">' + (bisa(PENYIAP) ? '<button class="btn-primary-custom" id="prxPerBaru"><i class="bi bi-plus-lg"></i> Buat Periode</button>' : "") + '</div></div><div id="prxPerTbl"></div>';
  const tbl = $id("prxPerTbl");
  const load = function() {
   muat(tbl, "payrollDataPaged", [ "PR_Periode", {
    pageSize: 100,
    sortBy: "ID_Periode",
    sortDir: "desc"
   } ], function(d) {
    const kol = [ {
     label: "Periode",
     render: function(r) {
      return "<b>" + esc(r.Nama) + '</b><div class="prx-muted mono">' + esc(String(r.ID_Periode).slice(0, 7)) + "</div>";
     }
    }, {
     label: "Cut-off",
     render: function(r) {
      return esc(fmtDate(r.Tgl_Mulai)) + " – " + esc(fmtDate(r.Tgl_Akhir));
     }
    }, {
     label: "Tgl Bayar",
     render: function(r) {
      return esc(fmtDate(r.Tgl_Bayar));
     }
    }, {
     label: "Status",
     render: function(r) {
      return badgeStatus(r.Status) + (Number(r.Versi_Revisi) ? ' <span class="prx-muted">rev ' + esc(r.Versi_Revisi) + "</span>" : "");
     }
    }, {
     label: "Aksi",
     render: function(r) {
      const id = String(r.ID_Periode).slice(0, 7), draft = [ "Draft", "Dikembalikan untuk Revisi", "Ditolak" ].indexOf(r.Status) >= 0;
      return '<div class="prx-row-actions"><button class="btn-outline-custom" data-pilih="' + id + '">Pilih</button>' + (bisa(PENYIAP) && draft ? '<button class="btn-outline-custom" data-ubah="' + id + '"><i class="bi bi-pencil"></i></button>' : "") + (bisa(PENYIAP) && (r.Status === "Draft" || r.Status === "Arsip Impor") ? '<button class="btn-outline-custom" data-hapus="' + id + '"><i class="bi bi-trash"></i></button>' : "") + (bisa([ "ADMIN" ]) && [ "Disetujui", "Proses Transfer", "Dibayar", "Terkunci" ].indexOf(r.Status) >= 0 ? '<button class="btn-outline-custom" data-buka="' + id + '"><i class="bi bi-unlock"></i> Buka Kembali</button>' : "") + "</div>";
     }
    } ];
    S._perRows = d.rows;
    tbl.innerHTML = tabelSederhana(kol, d.rows, {
     kosong: "Belum ada periode. Klik Buat Periode."
    });
   });
  };
  tbl.onclick = function(e) {
   const b = e.target.closest("button");
   if (!b) return;
   if (b.dataset.pilih) {
    segarkanPeriode(b.dataset.pilih).then(function() {
     showToast("success", "Periode aktif: " + S.periodeAktif.nama);
    });
   }
   if (b.dataset.ubah) formPeriode(S._perRows.find(function(r) {
    return String(r.ID_Periode).slice(0, 7) === b.dataset.ubah;
   }), load);
   if (b.dataset.hapus) konfirmasi("Hapus periode", "Periode " + b.dataset.hapus + " beserta input & hasil hitungnya akan dihapus.", "Hapus", function() {
    return call("payrollHapusPeriode", [ b.dataset.hapus ], {
     auth: true
    }).then(function(m) {
     showToast("success", "Periode dihapus.");
     segarkanPeriode();
     load();
    });
   });
   if (b.dataset.buka) mintaAlasan("Minta buka kembali periode", "Alasan koreksi (dikirim ke Direktur untuk izin):", function(a) {
    return call("payrollMintaBuka", [ b.dataset.buka, a ], {
     auth: true
    }).then(function() {
     showToast("success", "Permintaan dikirim ke Direktur.");
     segarkanPeriode();
     load();
    });
   });
  };
  const baru = $id("prxPerBaru");
  if (baru) baru.onclick = function() {
   formPeriode(null, load);
  };
  load();
 }
 function formPeriode(r, onDone) {
  const t = new Date, iso = function(d) {
   return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
  };
  const akhir = r ? String(r.Tgl_Akhir).slice(0, 10) : iso(new Date(t.getFullYear(), t.getMonth() + (t.getDate() > 25 ? 1 : 0), 25));
  const a = new Date(akhir);
  const mulai = r ? String(r.Tgl_Mulai).slice(0, 10) : iso(new Date(a.getFullYear(), a.getMonth() - 1, 26));
  const bayar = r ? String(r.Tgl_Bayar).slice(0, 10) : iso(new Date(a.getFullYear(), a.getMonth(), 28));
  openSlideover(r ? "Ubah Periode " + r.Nama : "Buat Periode Gaji", '<p class="prx-muted">Default cut-off 26 bulan lalu s.d. 25 bulan ini (dapat diubah). ID periode mengikuti bulan tanggal akhir.</p>' + formField("Tanggal mulai cut-off", "prxPfM", mulai, {
   type: "date"
  }) + formField("Tanggal akhir cut-off", "prxPfA", akhir, {
   type: "date",
   dis: !!r
  }) + formField("Tanggal bayar", "prxPfB", bayar, {
   type: "date"
  }) + formField("Catatan", "prxPfC", r ? r.Catatan : ""), '<button class="btn-outline-custom" id="prxPfBatal">Batal</button><button class="btn-primary-custom" id="prxPfSimpan">Simpan</button>');
  $id("prxPfBatal").onclick = closeSlideover;
  $id("prxPfSimpan").onclick = function() {
   const btn = this;
   busy(btn, true, "Menyimpan...");
   const data = {
    Tgl_Mulai: $id("prxPfM").value,
    Tgl_Akhir: $id("prxPfA").value,
    Tgl_Bayar: $id("prxPfB").value,
    Catatan: $id("prxPfC").value
   };
   (r ? call("payrollUbahPeriode", [ String(r.ID_Periode).slice(0, 7), data ], {
    auth: true
   }) : call("payrollBuatPeriode", [ data ], {
    auth: true
   })).then(function(d) {
    closeSlideover();
    showToast("success", r ? "Periode diperbarui." : "Periode dibuat.");
    return segarkanPeriode(d && d.id).then(onDone);
   }).catch(function(e) {
    busy(btn, false);
    showToast("error", e.message);
   });
  };
 }
 function konfirmasi(judul, pesan, label, aksi) {
  openModal(judul, "<p>" + esc(pesan) + "</p>", '<button class="btn-outline-custom" id="prxKfNo">Batal</button><button class="btn-primary-custom" id="prxKfYes">' + esc(label) + "</button>");
  $id("prxKfNo").onclick = closeModal;
  $id("prxKfYes").onclick = function() {
   const b = this;
   busy(b, true);
   Promise.resolve(aksi()).then(closeModal).catch(function(e) {
    busy(b, false);
    showToast("error", e.message);
   });
  };
 }
 function mintaAlasan(judul, label, aksi, wajib) {
  openModal(judul, '<div class="field-group"><label class="field-label">' + esc(label) + '</label><textarea class="field-textarea" id="prxAlasan"></textarea></div>', '<button class="btn-outline-custom" id="prxAlNo">Batal</button><button class="btn-primary-custom" id="prxAlYes">Kirim</button>');
  $id("prxAlNo").onclick = closeModal;
  $id("prxAlYes").onclick = function() {
   const v = $id("prxAlasan").value.trim();
   if (wajib !== false && !v) {
    showToast("error", "Isi terlebih dahulu.");
    return;
   }
   const b = this;
   busy(b, true);
   Promise.resolve(aksi(v)).then(closeModal).catch(function(e) {
    busy(b, false);
    showToast("error", e.message);
   });
  };
 }
 function formKaryawan(empId, onDone) {
  call("payrollGetKaryawan", [ empId ], {
   auth: true
  }).then(function(d) {
   const p = d.payroll || {}, k = d.identitas || {};
   const ro = !d.bolehUbah;
   const grades = [ {
    v: "",
    l: "— pilih grade —"
   } ].concat(d.grades.map(function(g) {
    return {
     v: g.kode,
     l: g.kode + " · " + rp(g.gaji)
    };
   }));
   const f = function(lbl, key, opt) {
    opt = opt || {};
    opt.dis = ro || opt.dis;
    return formField(lbl, "prxKf_" + key, p[key] === undefined ? opt.def || "" : p[key], opt);
   };
   openSlideover("Atribut Payroll — " + (k.nama || empId), '<dl class="prx-kv" style="margin-bottom:12px;"><dt>No. Reg</dt><dd class="mono">' + esc(empId) + "</dd><dt>Divisi / Jabatan</dt><dd>" + esc((k.org || "-") + " / " + (k.jabatan || "-")) + "</dd><dt>Tgl lahir</dt><dd>" + esc(k.lahir || "-") + "</dd></dl>" + '<div class="field-grid-2">' + f("Tipe gaji", "Tipe_Gaji", {
    options: [ "FIXED WAGES", "DAILY WAGE", "NOT FIXED/VARIABLE" ],
    def: "FIXED WAGES"
   }) + f("Grade", "Kode_Grade", {
    options: grades
   }) + "</div>" + '<div class="field-grid-2">' + f("Gaji dasar khusus (isi bila beda dari grade)", "Gaji_Dasar_Override", {
    type: "number"
   }) + f("PTKP", "PTKP", {
    options: [ "", "TK/0", "TK/1", "TK/2", "TK/3", "K/0", "K/1", "K/2", "K/3" ],
    def: k.ptkp || ""
   }) + "</div>" + '<div class="field-grid-2">' + f("Metode PPh", "Metode_PPh", {
    options: [ "NET", "GROSS-UP" ],
    def: "NET"
   }) + f("NPWP", "NPWP", {
    mono: true,
    def: k.npwp
   }) + "</div>" + '<div class="field-grid-2">' + f("Kode BPJS KS", "Kode_BPJS_KS", {
    options: [ {
     v: "",
     l: "— bukan peserta —"
    }, "A", "A1", "A2", "A3" ]
   }) + f("No. BPJS KS", "No_BPJS_KS", {
    mono: true,
    def: k.bpjsKs
   }) + "</div>" + '<div class="field-grid-2">' + f("Kode BPJS TK", "Kode_BPJS_TK", {
    options: [ {
     v: "",
     l: "— bukan peserta —"
    }, "A" ]
   }) + f("No. BPJS TK", "No_BPJS_TK", {
    mono: true,
    def: k.bpjsTk
   }) + "</div>" + f("Tgl lahir BPJS TK (kosong = tgl lahir karyawan)", "Tgl_Lahir_BPJSTK", {
    type: "date"
   }) + '<div class="field-grid-2">' + f("Bank", "Bank", {
    options: [ "", "BRI", "MANDIRI", "BNI", "BCA", "BSI", "LAINNYA" ],
    def: (k.bank || "").toUpperCase()
   }) + f("No. rekening", "No_Rekening", {
    mono: true,
    def: k.rekening
   }) + "</div>" + f("Nama pemilik rekening", "Nama_Pemilik_Rekening", {
    def: k.pemilik || k.nama
   }) + '<div class="field-grid-2">' + f("Tunj. sewa kendaraan", "Tunj_Sewa_Kendaraan", {
    type: "number"
   }) + f("Tunj. pemeliharaan kendaraan", "Tunj_Pemeliharaan_Kendaraan", {
    type: "number"
   }) + "</div>" + '<div class="field-grid-2">' + f("Tunj. BBM/premi/makan", "Tunj_BBM_Premi_Makan", {
    type: "number"
   }) + f("Tunj. jabatan", "Tunj_Jabatan", {
    type: "number"
   }) + "</div>" + '<div class="field-grid-2">' + f("Kompensasi PKWT", "Kompensasi_PKWT", {
    type: "number"
   }) + f("Cicilan pensiun/pesangon", "Cicilan_Pensiun", {
    type: "number"
   }) + "</div>" + '<div class="field-grid-2">' + f("Template slip", "Template_Slip", {
    options: [ {
     v: "",
     l: "Otomatis"
    }, "KEBUN", "SUPERVISOR" ]
   }) + f("Status payroll", "Aktif", {
    options: [ {
     v: "YA",
     l: "Aktif"
    }, {
     v: "TIDAK",
     l: "Nonaktif"
    } ],
    def: "YA"
   }) + "</div>" + (ro ? "" : formField("Alasan perubahan (dicatat di riwayat gaji)", "prxKf_Alasan", "")) + '<div class="card-panel-header" style="margin-top:10px;"><h3>Riwayat gaji & grade</h3></div>' + tabelSederhana([ {
    label: "Berlaku",
    key: "Tgl_Berlaku"
   }, {
    label: "Grade",
    render: function(r) {
     return esc((r.Grade_Lama || "-") + " → " + (r.Grade_Baru || "-"));
    }
   }, {
    label: "Gaji baru",
    key: "Gaji_Baru",
    num: true
   }, {
    label: "Alasan",
    key: "Alasan"
   } ], d.riwayat, {
    kosong: "Belum ada perubahan"
   }), ro ? '<button class="btn-outline-custom" id="prxKfTutup">Tutup</button>' : '<button class="btn-outline-custom" id="prxKfTutup">Batal</button><button class="btn-primary-custom" id="prxKfSimpan"><i class="bi bi-check2"></i> Simpan</button>');
   $id("prxKfTutup").onclick = closeSlideover;
   (S.boot && S.boot.skema && S.boot.skema.atributNonaktif || []).forEach(function(k2) {
    const el = $id("prxKf_" + k2);
    const g = el && el.closest(".field-group");
    if (g) g.style.display = "none";
   });
   const sv = $id("prxKfSimpan");
   if (sv) sv.onclick = function() {
    const data = {
     "Employee ID": empId,
     Alasan: $id("prxKf_Alasan").value
    };
    [ "Tipe_Gaji", "Kode_Grade", "Gaji_Dasar_Override", "PTKP", "Metode_PPh", "NPWP", "Kode_BPJS_KS", "No_BPJS_KS", "Kode_BPJS_TK", "No_BPJS_TK", "Tgl_Lahir_BPJSTK", "Bank", "No_Rekening", "Nama_Pemilik_Rekening", "Tunj_Sewa_Kendaraan", "Tunj_Pemeliharaan_Kendaraan", "Tunj_BBM_Premi_Makan", "Tunj_Jabatan", "Kompensasi_PKWT", "Cicilan_Pensiun", "Template_Slip", "Aktif" ].forEach(function(k2) {
     data[k2] = $id("prxKf_" + k2).value;
    });
    const btn = this;
    busy(btn, true, "Menyimpan...");
    call("payrollSimpanKaryawan", [ data ], {
     auth: true
    }).then(function() {
     closeSlideover();
     showToast("success", "Atribut payroll disimpan.");
     if (onDone) onDone();
    }).catch(function(e) {
     busy(btn, false);
     showToast("error", e.message);
    });
   };
  }).catch(function(e) {
   showToast("error", e.message);
  });
 }
 function unduhTemplate(nama, kolom, contoh) {
  if (typeof XLSX === "undefined") {
   showToast("error", "Library Excel belum termuat.");
   return;
  }
  const ws = XLSX.utils.aoa_to_sheet([ kolom ].concat(contoh || []));
  ws["!cols"] = kolom.map(function(k) {
   return {
    wch: Math.max(12, k.length + 2)
   };
  });
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Data");
  XLSX.writeFile(wb, nama);
 }
 function laporanImpor(judul, d) {
  openModal(judul, "<p><b>" + esc((d.baru || 0) + " baru, " + (d.ubah || 0) + " diperbarui.") + "</b></p>" + (d.kolom ? '<p class="prx-muted">Kolom terbaca: ' + esc(Object.keys(d.kolom).map(function(k) {
   return d.kolom[k] + " → " + k;
  }).join(", ")) + "</p>" : "") + ((d.masalah || d.peringatan || []).length ? '<div class="prx-callout prx-warn"><i class="bi bi-exclamation-triangle"></i><div>' + (d.masalah || d.peringatan).slice(0, 60).map(esc).join("<br>") + "</div></div>" : "<p>Tidak ada baris bermasalah.</p>"), '<button class="btn-primary-custom" id="prxImpOk">OK</button>');
  $id("prxImpOk").onclick = closeModal;
 }
 const VAR_LABEL = {
  Borong_Factory: "Borong Factory",
  Borong_Harvest: "Borong Harvest",
  Borong_Upkeep: "Borong Upkeep",
  HK: "HK",
  Jam_Lembur: "Jam Lembur",
  Perjalanan_Dinas: "Dinas",
  Uang_Makan: "Uang Makan",
  Insentif: "Insentif",
  Upah_Rapel: "Rapel",
  THR: "THR",
  Pot_Koperasi: "Pot. Koperasi",
  Pot_SPSI: "Pot. SPSI",
  Pot_Piutang: "Pot. Piutang",
  Pot_Lain: "Pot. Lain"
 };
 function renderVariabel(host) {
  if (perluPeriode(host)) return;
  const st = {
   page: 1,
   search: "",
   org: "",
   terisi: false,
   dirty: {}
  };
  const edit = bisaEditPeriode();
  host.innerHTML = infoKunci() + '<div class="toolbar" style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;align-items:center;">' + '<input class="field-input" id="prxVSearch" placeholder="Cari No. Reg / nama..." style="max-width:240px;">' + '<select class="field-select" id="prxVOrg" style="max-width:200px;"><option value="">Semua divisi</option></select>' + '<label class="prx-muted" style="display:flex;gap:6px;align-items:center;"><input type="checkbox" id="prxVIsi"> hanya yang terisi</label>' + (edit ? '<span style="flex:1"></span><button class="btn-outline-custom" id="prxVTarik"><i class="bi bi-cloud-download"></i> Tarik dari Jurnal HRD</button>' + '<button class="btn-outline-custom" id="prxVTpl"><i class="bi bi-file-earmark-arrow-down"></i> Template</button>' + '<button class="btn-outline-custom" id="prxVUnggah"><i class="bi bi-upload"></i> Unggah Excel</button>' + '<button class="btn-primary-custom" id="prxVSimpan" disabled><i class="bi bi-check2"></i> Simpan Perubahan</button>' : "") + '</div><div id="prxVTbl"></div>';
  const tbl = $id("prxVTbl");
  let kolom = [], labelV = {}, potLain = true;
  const lbl = function(k) {
   return labelV[k] || VAR_LABEL[k] || k;
  };
  const load = function() {
   muat(tbl, "payrollGetVariabel", [ pid(), {
    page: st.page,
    pageSize: 25,
    search: st.search,
    org: st.org,
    hanyaTerisi: st.terisi
   } ], function(d) {
    kolom = d.kolom;
    labelV = d.label || {};
    potLain = d.potLain !== false;
    if ($id("prxVOrg").options.length <= 1) $id("prxVOrg").innerHTML = '<option value="">Semua divisi</option>' + d.orgs.map(function(o) {
     return "<option>" + esc(o) + "</option>";
    }).join("");
    let h = '<div class="table-wrap"><table class="data-table prx-grid"><thead><tr><th>No. Reg</th><th>Nama</th>' + kolom.map(function(k) {
     return "<th>" + esc(lbl(k)) + "</th>";
    }).join("") + (potLain ? "<th>Ket. Pot. Lain</th>" : "") + "<th>Sumber</th></tr></thead><tbody>";
    if (!d.rows.length) h += '<tr><td colspan="' + (kolom.length + 4) + '"><div class="table-empty">Tidak ada karyawan. Lengkapi atribut payroll di Database Karyawan.</div></td></tr>';
    d.rows.forEach(function(r) {
     const dr = st.dirty[r.empId] || {};
     h += '<tr data-emp="' + esc(r.empId) + '"><td class="mono">' + esc(r.empId) + "</td><td>" + esc(r.nama) + '<div class="prx-muted">' + esc(r.org) + "</div></td>" + kolom.map(function(k) {
      const v = dr[k] !== undefined ? dr[k] : r[k];
      return "<td>" + (edit ? '<input class="prx-cell" type="number" min="0" step="any" data-k="' + k + '" value="' + (Number(v) ? v : "") + '">' : '<span class="prx-num">' + (Number(v) ? angka(v, 2) : "-") + "</span>") + "</td>";
     }).join("") + (potLain ? "<td>" + (edit ? '<input class="prx-cell" style="width:120px" data-k="Ket_Pot_Lain" value="' + esc(dr.Ket_Pot_Lain !== undefined ? dr.Ket_Pot_Lain : r.Ket_Pot_Lain) + '">' : esc(r.Ket_Pot_Lain)) + "</td>" : "") + '<td class="prx-muted">' + esc(r.Sumber) + "</td></tr>";
    });
    tbl.innerHTML = h + '</tbody></table></div><div id="prxVPage"></div>';
    if (d.totalPages > 1) {
     $id("prxVPage").innerHTML = '<div class="pagination-custom"><span>' + d.total + ' karyawan</span><div class="pagination-pills">' + buildPaginationPills(d.page, d.totalPages) + "</div></div>";
     $id("prxVPage").querySelectorAll("[data-page-num]").forEach(function(b) {
      b.onclick = function() {
       if (!b.disabled) {
        st.page = Number(b.dataset.pageNum);
        load();
       }
      };
     });
    }
   });
  };
  tbl.addEventListener("input", function(e) {
   const i = e.target.closest(".prx-cell");
   if (!i) return;
   const emp = i.closest("tr").dataset.emp;
   if (i.type === "number" && Number(i.value) < 0) i.value = 0;
   (st.dirty[emp] = st.dirty[emp] || {})[i.dataset.k] = i.value;
   i.classList.add("prx-dirty");
   const b = $id("prxVSimpan");
   if (b) {
    b.disabled = false;
    b.innerHTML = '<i class="bi bi-check2"></i> Simpan ' + Object.keys(st.dirty).length + " baris";
   }
  });
  let t = null;
  $id("prxVSearch").oninput = function() {
   const v = this.value;
   clearTimeout(t);
   t = setTimeout(function() {
    st.search = v;
    st.page = 1;
    load();
   }, 400);
  };
  $id("prxVOrg").onchange = function() {
   st.org = this.value;
   st.page = 1;
   load();
  };
  $id("prxVIsi").onchange = function() {
   st.terisi = this.checked;
   st.page = 1;
   load();
  };
  if (edit) {
   $id("prxVSimpan").onclick = function() {
    const rows = Object.keys(st.dirty).map(function(id) {
     return Object.assign({
      "Employee ID": id
     }, st.dirty[id]);
    });
    const btn = this;
    busy(btn, true, "Menyimpan...");
    call("payrollSimpanVariabel", [ pid(), rows, "ganti", "Manual" ], {
     auth: true
    }).then(function(d) {
     st.dirty = {};
     busy(btn, false);
     btn.disabled = true;
     btn.innerHTML = '<i class="bi bi-check2"></i> Simpan Perubahan';
     showToast("success", rows.length + " baris disimpan.");
     if (d.peringatan && d.peringatan.length) laporanImpor("Catatan penyimpanan", d);
     load();
    }).catch(function(e) {
     busy(btn, false);
     showToast("error", e.message);
    });
   };
   $id("prxVTpl").onclick = function() {
    const kk = kolom.length ? kolom : Object.keys(VAR_LABEL);
    unduhTemplate("Template_Input_Variabel_" + pid() + ".xlsx", [ "Employee ID", "Nama" ].concat(kk).concat(potLain ? [ "Ket_Pot_Lain" ] : []), [ [ "091907680482", "Contoh" ].concat(kk.map(function(k) {
     return k === "HK" ? 25 : 0;
    })) ]);
   };
   $id("prxVUnggah").onclick = function() {
    pilihFile(".xlsx,.xls,.xlsm,.csv", function(file) {
     bacaExcel(file).then(function(rows) {
      const norm = rows.map(function(r) {
       const o = {};
       Object.keys(r).forEach(function(h) {
        const k = String(h).trim().replace(/\s+/g, "_");
        const semua = Object.keys(VAR_LABEL).concat(kolom.filter(function(x) {
         return !VAR_LABEL[x];
        }));
        const hit = semua.find(function(x) {
         return x.toLowerCase() === k.toLowerCase() || String(lbl(x)).toLowerCase() === String(h).trim().toLowerCase() || String(VAR_LABEL[x] || "").toLowerCase() === String(h).trim().toLowerCase();
        });
        if (hit) o[hit] = r[h]; else if (/employee|no.?reg/i.test(h)) o["Employee ID"] = r[h]; else if (/ket/i.test(h)) o.Ket_Pot_Lain = r[h];
       });
       return o;
      }).filter(function(o) {
       return o["Employee ID"];
      });
      openModal("Unggah input variabel", "<p><b>" + norm.length + '</b> baris terbaca dari <span class="mono">' + esc(file.name) + "</span>.</p>" + formField("Mode", "prxVMode", "ganti", {
       options: [ {
        v: "ganti",
        l: "Ganti nilai yang ada"
       }, {
        v: "tambah",
        l: "Tambahkan ke nilai yang ada"
       } ]
      }), '<button class="btn-outline-custom" id="prxVUNo">Batal</button><button class="btn-primary-custom" id="prxVUYes">Simpan</button>');
      $id("prxVUNo").onclick = closeModal;
      $id("prxVUYes").onclick = function() {
       const b = this;
       busy(b, true, "Menyimpan...");
       call("payrollSimpanVariabel", [ pid(), norm, $id("prxVMode").value, "Excel" ], {
        auth: true
       }).then(function(d) {
        closeModal();
        laporanImpor("Hasil unggah", d);
        load();
       }).catch(function(e) {
        busy(b, false);
        showToast("error", e.message);
       });
      };
     }).catch(function(e) {
      showToast("error", e.message);
     });
    });
   };
   $id("prxVTarik").onclick = function() {
    const btn = this;
    busy(btn, true, "Membaca Jurnal HRD...");
    call("payrollTarikJurnal", [ pid(), false ], {
     auth: true
    }).then(function(d) {
     busy(btn, false);
     openModal("Tarik HK & lembur dari Jurnal HRD (" + esc(d.bulan) + ")", (d.catatan.length ? '<div class="prx-callout prx-warn"><i class="bi bi-exclamation-triangle"></i><div>' + d.catatan.map(esc).join("<br>") + "</div></div>" : "") + '<p class="prx-muted">HK = Jml HK Dibayar dari Rekap Absensi Bulanan; lembur = total jam Pengajuan Lembur berstatus Disetujui dalam rentang cut-off.</p>' + tabelSederhana([ {
      label: "No. Reg",
      key: "empId"
     }, {
      label: "Nama",
      key: "nama"
     }, {
      label: "HK lama → baru",
      render: function(r) {
       return r.HK_Lama + " → <b>" + r.HK_Baru + "</b>";
      }
     }, {
      label: "Lembur lama → baru",
      render: function(r) {
       return r.Lembur_Lama + " → <b>" + r.Lembur_Baru + "</b>";
      }
     } ], d.preview, {
      kosong: "Tidak ada selisih."
     }), '<button class="btn-outline-custom" id="prxTjNo">Tutup</button>' + (d.preview.length ? '<button class="btn-primary-custom" id="prxTjYes">Simpan ' + d.preview.length + " perubahan</button>" : ""));
     $id("prxTjNo").onclick = closeModal;
     const y = $id("prxTjYes");
     if (y) y.onclick = function() {
      const b = this;
      busy(b, true);
      call("payrollTarikJurnal", [ pid(), true ], {
       auth: true
      }).then(function() {
       closeModal();
       showToast("success", "Data Jurnal HRD disimpan.");
       load();
      }).catch(function(e) {
       busy(b, false);
       showToast("error", e.message);
      });
     };
    }).catch(function(e) {
     busy(btn, false);
     showToast("error", e.message);
    });
   };
  }
  load();
 }
 function renderProduksi(host) {
  if (perluPeriode(host)) return;
  const edit = bisaEditPeriode();
  host.innerHTML = infoKunci() + (edit ? '<div class="card-panel" style="margin-bottom:12px;"><div class="field-grid-2">' + formField("Kelompok departemen", "prxPrD", "", {
   ph: "mis. Harvest, Factory, Buah Stroberi"
  }) + formField("Divisi / area (opsional)", "prxPrA", "") + '</div><div class="field-grid-2">' + formField("Jumlah produksi", "prxPrJ", "", {
   type: "number"
  }) + formField("Satuan", "prxPrS", "kg") + "</div>" + '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn-primary-custom" id="prxPrAdd"><i class="bi bi-plus-lg"></i> Tambah</button><button class="btn-outline-custom" id="prxPrUp"><i class="bi bi-upload"></i> Unggah Excel</button></div></div>' : "") + '<div id="prxPrTbl"></div>';
  const tbl = $id("prxPrTbl");
  const load = function() {
   muat(tbl, "payrollDataPaged", [ "PR_Produksi", {
    pageSize: 200,
    filters: {
     ID_Periode: pid()
    }
   } ], function(d) {
    tbl.innerHTML = tabelSederhana([ {
     label: "Kelompok",
     key: "Kelompok_Departemen"
    }, {
     label: "Area",
     key: "Divisi_Area"
    }, {
     label: "Jumlah",
     key: "Jumlah_Produksi",
     num: true,
     rp: false
    }, {
     label: "Satuan",
     key: "Satuan"
    }, {
     label: "Sumber",
     key: "Sumber"
    }, {
     label: "",
     render: function(r) {
      return edit ? '<button class="btn-outline-custom" data-hapus="' + esc(r.ID) + '" style="height:30px"><i class="bi bi-trash"></i></button>' : "";
     }
    } ], d.rows, {
     kosong: "Belum ada data produksi periode ini",
     total: true
    });
   });
  };
  tbl.onclick = function(e) {
   const b = e.target.closest("[data-hapus]");
   if (b) call("payrollHapusProduksi", [ b.dataset.hapus ], {
    auth: true
   }).then(load).catch(function(er) {
    showToast("error", er.message);
   });
  };
  if (edit) {
   $id("prxPrAdd").onclick = function() {
    const r = {
     Kelompok_Departemen: $id("prxPrD").value,
     Divisi_Area: $id("prxPrA").value,
     Jumlah_Produksi: $id("prxPrJ").value,
     Satuan: $id("prxPrS").value
    };
    const b = this;
    busy(b, true);
    call("payrollSimpanProduksi", [ pid(), [ r ] ], {
     auth: true
    }).then(function() {
     busy(b, false);
     $id("prxPrJ").value = "";
     load();
    }).catch(function(e) {
     busy(b, false);
     showToast("error", e.message);
    });
   };
   $id("prxPrUp").onclick = function() {
    pilihFile(".xlsx,.xls,.csv", function(f) {
     bacaExcel(f).then(function(rows) {
      const g = function(r, re) {
       const k = Object.keys(r).find(function(h) {
        return re.test(h);
       });
       return k ? r[k] : "";
      };
      const data = rows.map(function(r) {
       return {
        Kelompok_Departemen: g(r, /kelompok|departemen|dept/i),
        Divisi_Area: g(r, /area|divisi/i),
        Jumlah_Produksi: g(r, /jumlah|produksi|kg/i),
        Satuan: g(r, /satuan/i) || "kg",
        Sumber: "Excel"
       };
      });
      return call("payrollSimpanProduksi", [ pid(), data ], {
       auth: true
      });
     }).then(function() {
      showToast("success", "Produksi diunggah.");
      load();
     }).catch(function(e) {
      showToast("error", e.message);
     });
    });
   };
  }
  load();
 }
 function renderSalary(host) {
  if (perluPeriode(host)) return;
  const st = {
   page: 1,
   search: "",
   dept: "",
   flag: ""
  };
  const fin = S.user.role === "FINANCE";
  host.innerHTML = infoKunci() + '<div class="toolbar" style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;align-items:center;">' + '<input class="field-input" id="prxSSearch" placeholder="Cari nama / No. Reg..." style="max-width:220px;">' + '<select class="field-select" id="prxSDept" style="max-width:180px;"><option value="">Semua departemen</option></select>' + '<select class="field-select" id="prxSFlag" style="max-width:200px;"><option value="">Semua baris</option><option value="ADA">Ada peringatan</option><option value="MERAH">Peringatan merah</option>' + [ "W01", "W02", "W03", "W04", "W05", "W06", "W07", "W08", "W09", "W10" ].map(function(w) {
   return "<option>" + w + "</option>";
  }).join("") + "</select>" + '<span style="flex:1"></span>' + (!fin ? '<button class="btn-outline-custom" id="prxSExp"><i class="bi bi-file-earmark-excel"></i> Ekspor Excel</button>' : "") + (bisaEditPeriode() ? '<button class="btn-primary-custom" id="prxSHitung"><i class="bi bi-play-fill"></i> Hitung Gaji</button>' : "") + '</div><div id="prxSTot"></div><div id="prxSTbl"></div>';
  const tbl = $id("prxSTbl");
  const load = function() {
   muat(tbl, "payrollHasilPaged", [ pid(), {
    page: st.page,
    pageSize: 25,
    search: st.search,
    dept: st.dept,
    flag: st.flag
   } ], function(d) {
    if ($id("prxSDept").options.length <= 1) $id("prxSDept").innerHTML = '<option value="">Semua departemen</option>' + d.depts.map(function(o) {
     return "<option>" + esc(o) + "</option>";
    }).join("");
    const t = d.totals;
    $id("prxSTot").innerHTML = d.jumlahSemua ? '<div class="grid-4" style="margin-bottom:10px;">' + (fin ? statRp("Total THP", t.THP) + statRp("THP Transfer", t.THP_Transfer) : statRp("Total Upah Bruto", t.Total_Bruto + t.Tunjangan_PPh) + statRp("Total Potongan", t.Total_Potongan) + statRp("Total THP", t.THP, d.total + " karyawan (filter)") + statRp("Beban Perusahaan", t.Total_Beban_PT)) + "</div>" + (Object.keys(d.flagCount).length ? '<div class="prx-note" style="margin-bottom:8px;">Peringatan: ' + Object.keys(d.flagCount).sort().map(function(k) {
     return '<span class="badge-pill ' + (KODE_MERAH.indexOf(k) >= 0 ? "badge-error" : "badge-outline") + '">' + k + " × " + d.flagCount[k] + "</span>";
    }).join(" ") + " · terakhir dihitung " + esc(d.terakhirHitung) + "</div>" : '<div class="prx-note">Tanpa peringatan · terakhir dihitung ' + esc(d.terakhirHitung) + "</div>") : "";
    const kol = fin ? [ {
     label: "No. Reg",
     render: function(r) {
      return '<span class="mono">' + esc(r["Employee ID"]) + "</span>";
     }
    }, {
     label: "Nama",
     key: "Nama"
    }, {
     label: "Dept",
     key: "Kelompok_Departemen"
    }, {
     label: "THP Transfer",
     key: "THP_Transfer",
     num: true
    }, {
     label: "Bank",
     key: "Bank"
    }, {
     label: "Rekening",
     key: "No_Rekening"
    }, {
     label: "Peringatan",
     render: function(r) {
      return badgeFlag(r.Flag_Peringatan);
     }
    } ] : [ {
     label: "No. Reg",
     render: function(r) {
      return '<span class="mono">' + esc(r["Employee ID"]) + "</span>";
     }
    }, {
     label: "Nama",
     render: function(r) {
      return '<a href="#" data-rinci="' + esc(r["Employee ID"]) + '"><b>' + esc(r.Nama) + '</b></a><div class="prx-muted">' + esc(r.Jabatan) + "</div>";
     }
    }, {
     label: "Dept",
     key: "Kelompok_Departemen"
    }, {
     label: "Grade",
     key: "Kode_Grade"
    }, {
     label: "Upah Kotor",
     render: function(r) {
      return '<span class="prx-num">' + rp(Number(r.Total_Bruto) + Number(r.Tunjangan_PPh || 0)) + "</span>";
     },
     num: true
    }, {
     label: "Potongan",
     key: "Total_Potongan",
     num: true
    }, {
     label: "THP",
     key: "THP",
     num: true
    }, {
     label: "Beban PT",
     key: "Total_Beban_PT",
     num: true
    }, {
     label: "Peringatan",
     render: function(r) {
      return badgeFlag(r.Flag_Peringatan) + (r.Alasan_Pengecualian ? '<div class="prx-note">✓ ' + esc(r.Alasan_Pengecualian) + "</div>" : "");
     }
    } ];
    tbl.innerHTML = d.jumlahSemua ? tabelSederhana(kol, d.rows) + '<div id="prxSPage"></div>' : emptyState(bisaEditPeriode() ? 'Belum dihitung. Klik "Hitung Gaji".' : "Belum ada hasil hitung.");
    if (d.totalPages > 1) {
     $id("prxSPage").innerHTML = '<div class="pagination-custom"><span>' + d.total + ' baris</span><div class="pagination-pills">' + buildPaginationPills(d.page, d.totalPages) + "</div></div>";
     $id("prxSPage").querySelectorAll("[data-page-num]").forEach(function(b) {
      b.onclick = function() {
       if (!b.disabled) {
        st.page = Number(b.dataset.pageNum);
        load();
       }
      };
     });
    }
   });
  };
  tbl.onclick = function(e) {
   const a = e.target.closest("[data-rinci]");
   if (a) {
    e.preventDefault();
    rincian(a.dataset.rinci, load);
   }
  };
  let tm = null;
  $id("prxSSearch").oninput = function() {
   const v = this.value;
   clearTimeout(tm);
   tm = setTimeout(function() {
    st.search = v;
    st.page = 1;
    load();
   }, 400);
  };
  $id("prxSDept").onchange = function() {
   st.dept = this.value;
   st.page = 1;
   load();
  };
  $id("prxSFlag").onchange = function() {
   st.flag = this.value;
   st.page = 1;
   load();
  };
  const h = $id("prxSHitung");
  if (h) h.onclick = function() {
   const b = this;
   busy(b, true, "Menghitung...");
   call("payrollHitung", [ pid(), "" ], {
    auth: true
   }).then(function(d) {
    busy(b, false);
    showToast(d.merah ? "warning" : "success", "Selesai: " + d.jumlah + " karyawan, THP " + rp(d.totalTHP) + (d.merah ? " · " + d.merah + " peringatan merah" : ""));
    st.page = 1;
    load();
   }).catch(function(e) {
    busy(b, false);
    showToast("error", e.message);
   });
  };
  const ex = $id("prxSExp");
  if (ex) ex.onclick = function() {
   eksporLaporanDireksi();
  };
  load();
 }
 function rincian(empId, onDone) {
  call("payrollRincian", [ pid(), empId ], {
   auth: true
  }).then(function(d) {
   const h = d.hasil, c = d.config, p = d.pph || {};
   const baris = function(l, v, rumus) {
    return "<tr><td>" + esc(l) + (rumus ? '<div class="prx-note">' + esc(rumus) + "</div>" : "") + '</td><td style="text-align:right" class="prx-num">' + rp(v) + "</td></tr>";
   };
   const g = Number(h.Gaji_Dasar);
   const pend = [ [ "Basic Salary", h.Basic_Salary, h.Tipe_Gaji === "FIXED WAGES" ? "FIXED WAGES → gaji dasar " + rp(g) : "bukan FIXED WAGES → 0" ], [ "Kompensasi PKWT", h.Kompensasi_PKWT ], [ "Sewa kendaraan", h.Tunj_Sewa_Kendaraan ], [ "Pemeliharaan kendaraan", h.Tunj_Pemeliharaan_Kendaraan ], [ "Subsidi motor (bagian PT)", h.Subsidi_Motor, "dari jadwal cicilan motor periode ini" ], [ "BBM/premi/makan", h.Tunj_BBM_Premi_Makan ], [ "Tunjangan jabatan", h.Tunj_Jabatan ], [ "Borong Factory", h.Borong_Factory ], [ "Borong Harvest", h.Borong_Harvest ], [ "Borong Upkeep", h.Borong_Upkeep ], [ "Upah harian", h.Upah_Harian, h.HK + " HK × (" + rp(g) + " ÷ " + (Number(h.Upah_Per_HK) ? Math.round(g / Number(h.Upah_Per_HK)) : c.HK_PEMBAGI) + " = " + rp(h.Upah_Per_HK) + ")" ], [ "Upah lembur", h.Upah_Lembur, h.Jam_Lembur + " jam × (" + rp(g) + " ÷ " + c.PEMBAGI_LEMBUR + " = " + rp(h.Upah_Per_Jam) + ") · " + c.METODE_LEMBUR ], [ "Perjalanan dinas", h.Perjalanan_Dinas ], [ "Uang makan", h.Uang_Makan ], [ "Insentif", h.Insentif ], [ "Rapel", h.Upah_Rapel ], [ "THR", h.THR ], [ "Cicilan pensiun", h.Cicilan_Pensiun ], [ "Tunjangan PPh (gross-up)", h.Tunjangan_PPh ] ];
   const pot = [ [ "BPJS KS karyawan", h.KS_Karyawan, "min(gaji, " + rp(c.BATAS_KS) + ") × " + c.TARIF_KS_KARYAWAN * 100 + "% (kode " + (h.Kode_BPJS_KS || "-") + ")" ], [ "BPJS KS tambahan keluarga", h.Pot_KS_Keluarga, "max(gaji, UMK " + rp(c.UMK) + ") × 1% × jumlah anggota" ], [ "JHT karyawan", h.JHT_Karyawan, "gaji × " + c.TARIF_JHT_KARYAWAN * 100 + "%" ], [ "JP karyawan", h.JP_Karyawan, "min(gaji, " + rp(c.BATAS_JP) + ") × " + c.TARIF_JP_KARYAWAN * 100 + "% (usia < 58)" ], [ "PPh 21", h.PPh21, p.Masa_Terakhir === "YA" ? "masa terakhir: PPh setahun " + rp(p.PPh_Setahun) + " − dipotong " + rp(p.PPh_Dipotong_Sebelumnya) : "TER " + (p.Kategori_TER || "") + " " + ((Number(p.Tarif_TER) || 0) * 100).toFixed(2) + "% × bruto pajak " + rp(p.Penghasilan_Bruto) + " (" + (p.Metode || "NET") + ")" ], [ "Pot. koperasi", h.Pot_Koperasi ], [ "Pot. SPSI", h.Pot_SPSI ], [ "Pot. piutang", h.Pot_Piutang ], [ "Pot. kendaraan motor", h.Pot_Motor ], [ "Pot. lain", h.Pot_Lain ] ];
   const pt = [ [ "BPJS KS perusahaan", h.KS_PT, "max(UMK, min(gaji, batas KS)) × " + c.TARIF_KS_PT * 100 + "%" ], [ "Subsidi KS (selisih UMK)", h.Subsidi_KS_PT, "(UMK − gaji) × 1% bila gaji < UMK" ], [ "JHT perusahaan", h.JHT_PT ], [ "JP perusahaan", h.JP_PT ], [ "JKK", h.JKK ], [ "JKM", h.JKM ] ];
   const LBL = d.label || {}, KOLLBL = {
    "Basic Salary": "Basic_Salary",
    "Tunjangan jabatan": "Tunj_Jabatan",
    "Upah harian": "Upah_Harian",
    "Upah lembur": "Upah_Lembur",
    Insentif: "Insentif",
    "Uang makan": "Uang_Makan",
    "Perjalanan dinas": "Perjalanan_Dinas",
    Rapel: "Upah_Rapel",
    "Pot. koperasi": "Pot_Koperasi",
    "Pot. SPSI": "Pot_SPSI",
    "Pot. piutang": "Pot_Piutang",
    "Pot. lain": "Pot_Lain",
    "Borong Factory": "Borong_Factory",
    "Borong Harvest": "Borong_Harvest",
    "Borong Upkeep": "Borong_Upkeep"
   };
   [ pend, pot ].forEach(function(arr) {
    arr.forEach(function(x) {
     const kk = KOLLBL[x[0]];
     if (kk && LBL[kk]) x[0] = LBL[kk];
    });
   });
   (d.kustom || []).forEach(function(x) {
    (x.s === "P" ? pot : pend).push([ x.n, x.v, "komponen tambahan skema " + (h.Skema_ID || "") ]);
   });
   const tampil = function(arr) {
    return arr.filter(function(x) {
     return Number(x[1]) || x[2];
    }).map(function(x) {
     return baris(x[0], x[1], x[2]);
    }).join("");
   };
   const merah = (String(h.Flag_Peringatan).match(/W0[1236]/g) || []).length > 0;
   openSlideover("Rincian — " + h.Nama, '<dl class="prx-kv"><dt>No. Reg</dt><dd class="mono">' + esc(h["Employee ID"]) + "</dd><dt>Grade / tipe</dt><dd>" + esc(h.Kode_Grade + " · " + h.Tipe_Gaji) + "</dd><dt>Gaji dasar</dt><dd>" + rp(g) + "</dd><dt>PTKP</dt><dd>" + esc(h.PTKP) + "</dd><dt>Rekening</dt><dd>" + esc(h.Bank + " " + h.No_Rekening) + "</dd></dl>" + (h.Flag_Peringatan ? '<div class="prx-callout ' + (merah ? "prx-warn" : "") + '" style="margin-top:10px"><i class="bi bi-exclamation-triangle"></i><div>' + esc(h.Flag_Peringatan).split(" | ").join("<br>") + "</div></div>" : "") + '<table class="data-table" style="margin-top:10px"><tr><th colspan="2">PENDAPATAN</th></tr>' + tampil(pend) + baris("Upah kotor", h.Upah_Kotor || Number(h.Total_Bruto) + Number(h.Tunjangan_PPh)) + '<tr><th colspan="2">POTONGAN</th></tr>' + tampil(pot) + baris("Total potongan", h.Total_Potongan) + '<tr><th colspan="2">TAKE HOME PAY</th></tr>' + baris("THP", h.THP) + baris("THP transfer (dibulatkan)", h.THP_Transfer) + '<tr><th colspan="2">BEBAN PERUSAHAAN</th></tr>' + tampil(pt) + baris("Total beban perusahaan", h.Total_Beban_PT) + "</table>" + (merah && bisaEditPeriode() ? formField("Alasan pengecualian peringatan merah (wajib sebelum diajukan)", "prxAlasanEx", h.Alasan_Pengecualian || "") : ""), (bisaEditPeriode() ? '<button class="btn-outline-custom" id="prxRcHitung"><i class="bi bi-arrow-repeat"></i> Hitung ulang karyawan ini</button>' + (merah ? '<button class="btn-primary-custom" id="prxRcAlasan">Simpan alasan</button>' : "") : "") + '<button class="btn-outline-custom" id="prxRcTutup">Tutup</button>');
   $id("prxRcTutup").onclick = closeSlideover;
   const hb = $id("prxRcHitung");
   if (hb) hb.onclick = function() {
    const b = this;
    busy(b, true);
    call("payrollHitung", [ pid(), empId ], {
     auth: true
    }).then(function() {
     showToast("success", "Dihitung ulang.");
     closeSlideover();
     if (onDone) onDone();
    }).catch(function(e) {
     busy(b, false);
     showToast("error", e.message);
    });
   };
   const ab = $id("prxRcAlasan");
   if (ab) ab.onclick = function() {
    const b = this;
    busy(b, true);
    call("payrollAlasan", [ pid(), empId, $id("prxAlasanEx").value ], {
     auth: true
    }).then(function() {
     showToast("success", "Alasan disimpan.");
     closeSlideover();
     if (onDone) onDone();
    }).catch(function(e) {
     busy(b, false);
     showToast("error", e.message);
    });
   };
  }).catch(function(e) {
   showToast("error", e.message);
  });
 }
 function renderPPh21(host) {
  if (perluPeriode(host)) return;
  host.innerHTML = '<div class="toolbar" style="display:flex;gap:8px;margin-bottom:10px;"><span style="flex:1"></span><button class="btn-outline-custom" id="prxPExp"><i class="bi bi-file-earmark-excel"></i> Ekspor Excel</button></div><div id="prxPTbl"></div>';
  const el = $id("prxPTbl");
  let data = [];
  Promise.all([ call("payrollDataPaged", [ "PR_PPh21", {
   pageSize: 500,
   filters: {
    ID_Periode: pid()
   }
  } ], {
   auth: true
  }), call("payrollLaporanDireksi", [ pid() ], {
   auth: true
  }) ]).then(function(x) {
   const nama = {};
   x[1].rows.forEach(function(r) {
    nama[r["Employee ID"]] = r;
   });
   data = x[0].rows.map(function(r) {
    const h = nama[r["Employee ID"]] || {};
    return Object.assign({}, r, {
     Nama: h.Nama || "",
     Status: h.Status_Karyawan || "",
     PPh21: Number(h.PPh21) || 0,
     Tarif: (Number(r.Tarif_TER) * 100).toFixed(2) + "%"
    });
   });
   const tetap = data.filter(function(r) {
    return /tetap|pkwtt/i.test(r.Status);
   });
   el.innerHTML = '<div class="grid-4" style="margin-bottom:10px;">' + statRp("Total PPh 21 dipotong", data.reduce(function(a, r) {
    return a + r.PPh21;
   }, 0)) + statRp("Pegawai tetap", tetap.reduce(function(a, r) {
    return a + r.PPh21;
   }, 0), tetap.length + " orang") + statRp("Tidak tetap / lainnya", data.filter(function(r) {
    return tetap.indexOf(r) < 0;
   }).reduce(function(a, r) {
    return a + r.PPh21;
   }, 0)) + stat("Karyawan kena PPh", data.filter(function(r) {
    return r.PPh21 > 0;
   }).length, "dari " + data.length) + "</div>" + tabelSederhana([ {
    label: "No. Reg",
    key: "Employee ID"
   }, {
    label: "Nama",
    key: "Nama"
   }, {
    label: "TER",
    key: "Kategori_TER"
   }, {
    label: "Tarif",
    key: "Tarif"
   }, {
    label: "Bruto pajak",
    key: "Penghasilan_Bruto",
    num: true
   }, {
    label: "Metode",
    key: "Metode"
   }, {
    label: "Masa akhir",
    key: "Masa_Terakhir"
   }, {
    label: "PKP setahun",
    key: "PKP",
    num: true
   }, {
    label: "PPh setahun",
    key: "PPh_Setahun",
    num: true
   }, {
    label: "PPh 21 dipotong",
    key: "PPh21",
    num: true
   } ], data, {
    total: true,
    kosong: "Belum ada hasil hitung."
   });
  }).catch(function(e) {
   el.innerHTML = errBox(e.message);
  });
  $id("prxPExp").onclick = function() {
   eksporExcel("PPh21_" + pid() + ".xlsx", "REKAP PPh 21 — " + S.periodeAktif.nama, [ "Employee ID", "Nama", "Status", "Kategori_TER", "Tarif_TER", "Penghasilan_Bruto", "Tunjangan_PPh", "Metode", "Masa_Terakhir", "Biaya_Jabatan", "Neto_Setahun", "PKP", "PPh_Setahun", "PPh_Dipotong_Sebelumnya", "PPh21" ], data, [ "Penghasilan_Bruto", "Tunjangan_PPh", "Biaya_Jabatan", "Neto_Setahun", "PKP", "PPh_Setahun", "PPh_Dipotong_Sebelumnya", "PPh21" ]);
  };
 }
 function renderBPJS(host) {
  if (perluPeriode(host)) return;
  const edit = bisa(PENYIAP);
  host.innerHTML = '<div class="tabs-underline"><div class="tab-item active" data-bt="rekap">Rekap BPJS</div><div class="tab-item" data-bt="rekon">Rekonsiliasi Tagihan</div></div><div id="prxBBody"></div>';
  const body = $id("prxBBody");
  const kolomRekap = [ {
   label: "Nama",
   key: "Nama"
  }, {
   label: "KS Kary",
   key: "KS_Karyawan",
   num: true
  }, {
   label: "KS Keluarga",
   key: "Pot_KS_Keluarga",
   num: true
  }, {
   label: "KS PT",
   key: "KS_PT",
   num: true
  }, {
   label: "Subsidi KS",
   key: "Subsidi_KS_PT",
   num: true
  }, {
   label: "JHT Kary",
   key: "JHT_Karyawan",
   num: true
  }, {
   label: "JHT PT",
   key: "JHT_PT",
   num: true
  }, {
   label: "JP Kary",
   key: "JP_Karyawan",
   num: true
  }, {
   label: "JP PT",
   key: "JP_PT",
   num: true
  }, {
   label: "JKK",
   key: "JKK",
   num: true
  }, {
   label: "JKM",
   key: "JKM",
   num: true
  } ];
  const rekap = function() {
   body.innerHTML = '<div style="text-align:right;margin-bottom:8px"><button class="btn-outline-custom" id="prxBExp"><i class="bi bi-file-earmark-excel"></i> Ekspor</button></div><div id="prxBR"></div>';
   let rows = [];
   muat($id("prxBR"), "payrollLaporanDireksi", [ pid() ], function(d) {
    rows = d.rows;
    $id("prxBR").innerHTML = tabelSederhana(kolomRekap, rows, {
     total: true
    });
   });
   $id("prxBExp").onclick = function() {
    eksporExcel("BPJS_" + pid() + ".xlsx", "REKAP BPJS — " + S.periodeAktif.nama, kolomRekap.map(function(k) {
     return {
      key: k.key,
      label: k.label
     };
    }), rows, kolomRekap.filter(function(k) {
     return k.num;
    }).map(function(k) {
     return k.key;
    }));
   };
  };
  const rekon = function() {
   body.innerHTML = (edit ? '<div class="card-panel" style="margin-bottom:10px"><p class="prx-muted" style="margin-top:0">Unggah tagihan dari BPJS (Excel/CSV) berisi kolom No. Reg/NIK dan nilai iuran per peserta. Sistem mencocokkan dengan potongan & beban payroll.</p>' + '<button class="btn-outline-custom" data-up="KS"><i class="bi bi-upload"></i> Unggah tagihan BPJS KS</button> <button class="btn-outline-custom" data-up="TK"><i class="bi bi-upload"></i> Unggah tagihan BPJS TK</button></div>' : "") + '<div id="prxBK"></div>';
   const tampil = function(tandai) {
    muat($id("prxBK"), "payrollRekonsiliasiBPJS", [ pid(), !!tandai ], function(d) {
     if (!d.adaTagihan) {
      $id("prxBK").innerHTML = emptyState("Belum ada tagihan diunggah untuk periode ini.");
      return;
     }
     const R = d.ringkas, beda = d.rows.filter(function(r) {
      return r.ket !== "Cocok";
     });
     $id("prxBK").innerHTML = '<div class="grid-4" style="margin-bottom:10px">' + statRp("Payroll KS", R.KS.payroll) + statRp("Tagihan KS", R.KS.tagihan, "selisih " + rp(R.KS.tagihan - R.KS.payroll)) + statRp("Payroll TK", R.TK.payroll) + statRp("Tagihan TK", R.TK.tagihan, "selisih " + rp(R.TK.tagihan - R.TK.payroll)) + "</div>" + '<div style="display:flex;gap:8px;margin-bottom:8px">' + (edit && bisaEditPeriode() ? '<button class="btn-outline-custom" id="prxBTandai">Tandai W10 di Salary Detail</button>' : "") + '<button class="btn-outline-custom" id="prxBKExp"><i class="bi bi-file-earmark-excel"></i> Ekspor</button></div>' + tabelSederhana([ {
      label: "Jenis",
      key: "jenis"
     }, {
      label: "No. Reg",
      key: "empId"
     }, {
      label: "Nama",
      key: "nama"
     }, {
      label: "Payroll",
      key: "payroll",
      num: true
     }, {
      label: "Tagihan",
      key: "tagihan",
      num: true
     }, {
      label: "Selisih",
      key: "selisih",
      num: true
     }, {
      label: "Keterangan",
      key: "ket"
     } ], beda, {
      kosong: "Semua cocok."
     });
     const t = $id("prxBTandai");
     if (t) t.onclick = function() {
      tampil(true);
      showToast("success", "Peringatan W10 diperbarui.");
     };
     $id("prxBKExp").onclick = function() {
      eksporExcel("Rekonsiliasi_BPJS_" + pid() + ".xlsx", "REKONSILIASI BPJS — " + S.periodeAktif.nama, [ {
       key: "jenis",
       label: "Jenis"
      }, {
       key: "empId",
       label: "No Reg"
      }, {
       key: "nama",
       label: "Nama"
      }, {
       key: "payroll",
       label: "Payroll"
      }, {
       key: "tagihan",
       label: "Tagihan"
      }, {
       key: "selisih",
       label: "Selisih"
      }, {
       key: "ket",
       label: "Keterangan"
      } ], d.rows, [ "payroll", "tagihan", "selisih" ]);
     };
    });
   };
   body.onclick = function(e) {
    const b = e.target.closest("[data-up]");
    if (!b) return;
    pilihFile(".xlsx,.xls,.csv", function(f) {
     bacaExcel(f).then(function(rows) {
      return call("payrollUnggahTagihanBPJS", [ pid(), b.dataset.up, rows ], {
       auth: true
      });
     }).then(function(d) {
      showToast("success", "Tagihan diunggah: " + d.jumlah + " peserta.");
      tampil(false);
     }).catch(function(er) {
      showToast("error", er.message);
     });
    });
   };
   tampil(false);
  };
  host.querySelector(".tabs-underline").onclick = function(e) {
   const t = e.target.closest("[data-bt]");
   if (!t) return;
   host.querySelectorAll("[data-bt]").forEach(function(x) {
    x.classList.toggle("active", x === t);
   });
   body.onclick = null;
   (t.dataset.bt === "rekap" ? rekap : rekon)();
  };
  rekap();
 }
 function renderMotor(host) {
  const edit = bisa(PENYIAP);
  host.innerHTML = '<div class="page-header" style="margin-bottom:10px"><h3 style="margin:0;font-size:15px">Kontrak subsidi / cicilan motor</h3><div class="page-header-actions">' + (edit ? '<button class="btn-primary-custom" id="prxMBaru"><i class="bi bi-plus-lg"></i> Kontrak Baru</button>' : "") + '</div></div><div id="prxMTbl"></div>';
  const tbl = $id("prxMTbl");
  const load = function() {
   muat(tbl, "payrollDaftarMotor", [], function(rows) {
    tbl.innerHTML = tabelSederhana([ {
     label: "Kontrak",
     key: "ID_Kontrak"
    }, {
     label: "Karyawan",
     render: function(r) {
      return esc(r.Nama) + '<div class="prx-muted mono">' + esc(r["Employee ID"]) + "</div>";
     }
    }, {
     label: "Motor",
     render: function(r) {
      return esc(r.Merk + " " + r.Nopol);
     }
    }, {
     label: "Angsuran",
     key: "Angsuran",
     num: true
    }, {
     label: "Progres",
     render: function(r) {
      return r.Terpotong + " / " + r.Tenor;
     }
    }, {
     label: "Mulai",
     key: "Mulai_Periode"
    }, {
     label: "Status",
     render: function(r) {
      return badgeStatus(r.Status);
     }
    }, {
     label: "",
     render: function(r) {
      return '<div class="prx-row-actions"><button class="btn-outline-custom" data-lihat="' + esc(r.ID_Kontrak) + '">Jadwal & Surat</button>' + (edit && r.Status === "Aktif" ? '<button class="btn-outline-custom" data-batal="' + esc(r.ID_Kontrak) + '">Batalkan</button>' : "") + "</div>";
     }
    } ], rows, {
     kosong: "Belum ada kontrak motor."
    });
   });
  };
  tbl.onclick = function(e) {
   const b = e.target.closest("button");
   if (!b) return;
   if (b.dataset.lihat) lihatMotor(b.dataset.lihat);
   if (b.dataset.batal) mintaAlasan("Batalkan kontrak", "Alasan pembatalan:", function(a) {
    return call("payrollBatalMotor", [ b.dataset.batal, a ], {
     auth: true
    }).then(function() {
     showToast("success", "Kontrak dibatalkan.");
     load();
    });
   });
  };
  const nb = $id("prxMBaru");
  if (nb) nb.onclick = function() {
   openSlideover("Kontrak Motor Baru", '<div id="prxMCari"></div>' + formField("No. Reg karyawan", "prxMEmp", "", {
    mono: true,
    ph: "ketik nama/No. Reg untuk mencari"
   }) + '<div id="prxMHasil" class="prx-note"></div>' + '<div class="field-grid-2">' + formField("Merk / tipe", "prxMMerk", "") + formField("Nopol", "prxMNopol", "") + "</div>" + '<div class="field-grid-2">' + formField("Harga kredit", "prxMHarga", "", {
    type: "number"
   }) + formField("Uang muka (DP)", "prxMDP", "", {
    type: "number"
   }) + "</div>" + '<div class="field-grid-2">' + formField("Angsuran per bulan", "prxMAng", "", {
    type: "number"
   }) + formField("Tenor (bulan)", "prxMTenor", "", {
    type: "number"
   }) + "</div>" + '<div class="field-grid-2">' + formField("% ditanggung PT — DP", "prxMPdp", 50, {
    type: "number"
   }) + formField("% ditanggung PT — angsuran", "prxMPang", 50, {
    type: "number"
   }) + "</div>" + formField("Mulai periode", "prxMMulai", pid() || (new Date).toISOString().slice(0, 7), {
    type: "month"
   }), '<button class="btn-outline-custom" id="prxMBatal">Batal</button><button class="btn-primary-custom" id="prxMSimpan">Simpan & Bentuk Jadwal</button>');
   pasangCariKaryawan("prxMEmp", "prxMHasil");
   $id("prxMBatal").onclick = closeSlideover;
   $id("prxMSimpan").onclick = function() {
    const d = {
     "Employee ID": $id("prxMEmp").value,
     Merk: $id("prxMMerk").value,
     Nopol: $id("prxMNopol").value,
     Harga_Kredit: $id("prxMHarga").value,
     Uang_Muka: $id("prxMDP").value,
     Angsuran: $id("prxMAng").value,
     Tenor: $id("prxMTenor").value,
     Pct_PT_DP: $id("prxMPdp").value,
     Pct_PT_Angsuran: $id("prxMPang").value,
     Mulai_Periode: $id("prxMMulai").value
    };
    const b = this;
    busy(b, true);
    call("payrollSimpanMotor", [ d ], {
     auth: true
    }).then(function(x) {
     closeSlideover();
     showToast("success", "Kontrak " + x.id + " dibuat.");
     load();
    }).catch(function(e) {
     busy(b, false);
     showToast("error", e.message);
    });
   };
  };
  load();
 }
 function pasangCariKaryawan(inputId, hasilId) {
  const inp = $id(inputId), out = $id(hasilId);
  let t = null;
  inp.addEventListener("input", function() {
   clearTimeout(t);
   const q = inp.value;
   t = setTimeout(function() {
    if (q.length < 2) {
     out.innerHTML = "";
     return;
    }
    call("payrollCariKaryawan", [ q ], {
     auth: true
    }).then(function(rows) {
     out.innerHTML = rows.map(function(r) {
      return '<a href="#" data-pick="' + esc(r.empId) + '" style="display:block;padding:3px 0">' + esc(r.empId + " · " + r.nama + " · " + r.org) + "</a>";
     }).join("") || "Tidak ditemukan";
    }).catch(function() {});
   }, 350);
  });
  out.addEventListener("click", function(e) {
   const a = e.target.closest("[data-pick]");
   if (!a) return;
   e.preventDefault();
   inp.value = a.dataset.pick;
   out.innerHTML = "✓ " + esc(a.textContent);
   inp.dispatchEvent(new Event("change"));
  });
 }
 function lihatMotor(id) {
  call("payrollGetMotor", [ id ], {
   auth: true
  }).then(function(d) {
   const k = d.kontrak, kar = d.karyawan || {};
   const jad = d.jadwal.map(function(j) {
    return Object.assign({}, j, {
     Ke: Number(j.Angsuran_Ke) === 0 ? "DP" : j.Angsuran_Ke
    });
   });
   const tbl = tabelSederhana([ {
    label: "Ke",
    key: "Ke"
   }, {
    label: "Periode",
    key: "Nama_Periode"
   }, {
    label: "Bagian PT",
    key: "Bagian_PT",
    num: true
   }, {
    label: "Bagian karyawan",
    key: "Bagian_Karyawan",
    num: true
   }, {
    label: "Status",
    key: "Status"
   } ], jad, {
    total: true
   });
   openModal("Kontrak " + id, '<dl class="prx-kv"><dt>Karyawan</dt><dd>' + esc(kar.nama + " (" + kar.empId + ")") + "</dd><dt>Motor</dt><dd>" + esc(k.Merk + " " + k.Nopol) + "</dd><dt>No. surat</dt><dd>" + esc(k.No_Surat) + "</dd><dt>Status</dt><dd>" + badgeStatus(k.Status) + "</dd></dl>" + tbl, '<button class="btn-outline-custom" id="prxMTutup">Tutup</button><button class="btn-primary-custom" id="prxMCetak"><i class="bi bi-printer"></i> Cetak Surat Schedule</button>');
   $id("prxMTutup").onclick = closeModal;
   $id("prxMCetak").onclick = function() {
    const o = d.kop, td = 'style="border:1px solid #333;padding:4px;font-size:11px"';
    cetakHtml('<html><head><meta charset="utf-8"><style>@page{size:215mm 330mm;margin:15mm}body{font-family:Arial;font-size:12px}</style></head><body>' + '<div style="border-bottom:2px solid #000;margin-bottom:10px"><b style="font-size:15px">' + esc(o.perusahaan) + "</b><br>" + esc(o.unit) + " — " + esc(o.alamat) + "</div>" + '<div style="text-align:center;font-weight:700;text-decoration:underline">SCHEDULE DP &amp; CICILAN MOTOR</div><div style="text-align:center;margin-bottom:10px">No: ' + esc(k.No_Surat) + "</div>" + "<table><tr><td>Nama</td><td>: " + esc(kar.nama) + "</td></tr><tr><td>No. Reg</td><td>: " + esc(kar.empId) + "</td></tr><tr><td>Jabatan/Bagian</td><td>: " + esc(kar.jabatan + " / " + kar.org) + "</td></tr>" + "<tr><td>Motor</td><td>: " + esc(k.Merk + " " + k.Nopol) + "</td></tr><tr><td>Harga kredit</td><td>: " + rp(k.Harga_Kredit) + "</td></tr><tr><td>DP</td><td>: " + rp(k.Uang_Muka) + " (PT " + Math.round(k.Pct_PT_DP * 100) + "% / karyawan " + Math.round(k.Pct_Kary_DP * 100) + "%)</td></tr>" + "<tr><td>Angsuran</td><td>: " + rp(k.Angsuran) + " × " + k.Tenor + " bulan (PT " + Math.round(k.Pct_PT_Angsuran * 100) + "% / karyawan " + Math.round(k.Pct_Kary_Angsuran * 100) + "%)</td></tr></table><br>" + '<table style="border-collapse:collapse;width:100%"><tr><th ' + td + ">Ke</th><th " + td + ">Periode</th><th " + td + ">Ditanggung PT</th><th " + td + ">Potong gaji karyawan</th></tr>" + jad.map(function(j) {
     return "<tr><td " + td + ">" + j.Ke + "</td><td " + td + ">" + esc(j.Nama_Periode) + "</td><td " + td + ' align="right">' + rp(j.Bagian_PT) + "</td><td " + td + ' align="right">' + rp(j.Bagian_Karyawan) + "</td></tr>";
    }).join("") + "</table><br>" + "<p>" + esc(o.kota || "") + ", " + (new Date).toLocaleDateString("id-ID", {
     day: "numeric",
     month: "long",
     year: "numeric"
    }) + "</p>" + '<table style="width:100%;text-align:center"><tr><td>Disetujui,<div style="height:60px"></div>' + esc(o.disetujui) + '</td><td>Diketahui,<div style="height:60px"></div>' + esc(o.diketahui) + '</td><td>Diajukan,<div style="height:60px"></div>' + esc(o.diajukan) + '</td><td>Karyawan,<div style="height:60px"></div>' + esc(kar.nama) + "</td></tr></table></body></html>");
   };
  }).catch(function(e) {
   showToast("error", e.message);
  });
 }
 function renderApproval(host) {
  if (perluPeriode(host)) return;
  host.innerHTML = '<div id="prxAp">' + emptyState("Memuat pengajuan...") + "</div>";
  const el = $id("prxAp");
  const load = function() {
   muat(el, "payrollApprovalInfo", [ pid() ], function(d) {
    const p = d.periode;
    const tahap = [ [ "Draft", "Staf HR" ], [ "Menunggu SPV HRBP", "SPV HRBP" ], [ "Menunggu Mgr HRBP", "Manager HRBP" ], [ "Menunggu Mgr Ops/FAM", "Mgr Ops/FAM" ], [ "Menunggu Direktur", "Direktur" ], [ "Disetujui", "Finance" ], [ "Terkunci", "Slip terbit" ] ];
    let pos = tahap.findIndex(function(t) {
     return t[0] === p.Status;
    });
    if (p.Status === "Proses Transfer") pos = 5;
    if (p.Status === "Dibayar") pos = 6;
    if (pos < 0) pos = 0;
    const selisih = d.total.thp - (d.totalLalu.thp || 0);
    el.innerHTML = '<div class="card-panel" style="margin-bottom:12px"><div class="card-panel-header"><h3>Pengajuan ' + esc(p.Nama) + (Number(p.Versi_Revisi) ? " · revisi ke-" + esc(p.Versi_Revisi) : "") + "</h3>" + badgeStatus(p.Status) + "</div>" + '<div class="prx-stepper">' + tahap.map(function(t, i) {
     return '<div class="prx-step' + (i < pos ? " done" : i === pos ? " now" : "") + '"><span>' + (i < pos ? "✓" : i + 1) + "</span>" + esc(t[1]) + "</div>";
    }).join("") + "</div>" + (d.menunggu ? '<div class="prx-note">Menunggu: <b>' + esc(d.menunggu) + "</b></div>" : "") + (p.Surat_URL ? '<div class="prx-note"><i class="bi bi-file-earmark-pdf"></i> <a href="' + esc(p.Surat_URL) + '" target="_blank" rel="noopener">Surat Pengajuan + To Report Direksi (PDF)</a> · No. ' + esc(p.No_Surat) + "</div>" : "") + "</div>" + '<div class="grid-4" style="margin-bottom:12px">' + stat("Jumlah karyawan", d.jumlah) + statRp("Total upah bruto", d.total.bruto) + statRp("Total THP", d.total.thp, d.periodeLalu ? (selisih >= 0 ? "▲ " : "▼ ") + rp(Math.abs(selisih)) + " vs " + d.periodeLalu : "") + statRp("Beban perusahaan", d.total.beban) + "</div>" + '<div class="grid-2"><div class="card-panel"><div class="card-panel-header"><h3>Per departemen</h3></div>' + tabelSederhana([ {
     label: "Departemen",
     key: "dept"
    }, {
     label: "Jml",
     key: "jumlah",
     num: true,
     rp: false
    }, {
     label: "THP",
     key: "thp",
     num: true
    }, {
     label: "Bulan lalu",
     render: function(r) {
      const l = (d.deptLalu.find(function(x) {
       return x.dept === r.dept;
      }) || {}).thp || 0;
      return '<span class="prx-num">' + rp(l) + "</span>";
     },
     num: true,
     noTotal: true
    } ], d.dept, {
     total: true
    }) + "</div>" + '<div class="card-panel"><div class="card-panel-header"><h3>Perbandingan THP</h3></div><div style="height:220px"><canvas id="prxApCh"></canvas></div></div></div>' + (d.merah.length ? '<div class="card-panel" style="margin-top:12px"><div class="card-panel-header"><h3>Peringatan merah (' + d.merah.length + ")</h3></div>" + tabelSederhana([ {
     label: "No. Reg",
     key: "empId"
    }, {
     label: "Nama",
     key: "nama"
    }, {
     label: "Peringatan",
     key: "flag"
    }, {
     label: "Alasan pengecualian",
     render: function(r) {
      return r.alasan ? esc(r.alasan) : '<span class="badge-pill badge-error">belum diisi</span>';
     }
    } ], d.merah) + "</div>" : "") + (d.aksi.length ? '<div class="card-panel" style="margin-top:12px"><div class="card-panel-header"><h3>Tindakan Anda</h3></div>' + '<div class="field-group"><label class="field-label">Catatan (wajib untuk Kembalikan / Tolak)</label><textarea class="field-textarea" id="prxApCat"></textarea></div><div style="display:flex;gap:8px;flex-wrap:wrap">' + d.aksi.map(function(a) {
     const L = {
      AJUKAN: [ "Ajukan ke SPV HRBP", "btn-primary-custom", "send" ],
      TERUSKAN: [ "Periksa & Teruskan", "btn-primary-custom", "check2-circle" ],
      SETUJUI: [ "Setujui", "btn-primary-custom", "patch-check" ],
      TOLAK: [ "Tolak", "btn-danger-custom", "x-circle" ],
      KEMBALIKAN: [ "Kembalikan untuk Revisi", "btn-outline-custom", "arrow-return-left" ],
      IZIN_BUKA: [ "Izinkan Buka Kembali", "btn-primary-custom", "unlock" ],
      MINTA_BUKA: [ "Minta Buka Kembali", "btn-outline-custom", "unlock" ]
     }[a];
     return '<button class="' + L[1] + '" data-aksi="' + a + '"><i class="bi bi-' + L[2] + '"></i> ' + L[0] + "</button>" + (a === "IZIN_BUKA" ? '<button class="btn-outline-custom" data-aksi="TOLAK_BUKA">Tolak Buka</button>' : "");
    }).join("") + "</div></div>" : "") + '<div class="card-panel" style="margin-top:12px"><div class="card-panel-header"><h3>Riwayat approval</h3></div>' + tabelSederhana([ {
     label: "Waktu",
     key: "Waktu"
    }, {
     label: "Tahap",
     key: "Tahap"
    }, {
     label: "Aksi",
     key: "Aksi"
    }, {
     label: "Oleh",
     render: function(r) {
      return esc(r.Oleh) + '<div class="prx-muted">' + esc(r.Peran) + "</div>";
     }
    }, {
     label: "Versi",
     key: "Versi"
    }, {
     label: "Catatan",
     key: "Catatan"
    }, {
     label: "CC",
     key: "CC"
    } ], d.riwayat.slice().reverse(), {
     kosong: "Belum diajukan."
    }) + "</div>";
    buatChart("prxApCh", {
     type: "bar",
     data: {
      labels: d.dept.map(function(x) {
       return x.dept;
      }),
      datasets: [ {
       label: p.Nama,
       data: d.dept.map(function(x) {
        return x.thp;
       }),
       backgroundColor: "#2563EB"
      }, {
       label: d.periodeLalu || "Bulan lalu",
       data: d.dept.map(function(x) {
        return (d.deptLalu.find(function(y) {
         return y.dept === x.dept;
        }) || {}).thp || 0;
       }),
       backgroundColor: "#94A3B8"
      } ]
     },
     options: {
      maintainAspectRatio: false
     }
    });
    el.querySelectorAll("[data-aksi]").forEach(function(b) {
     b.onclick = function() {
      const a = b.dataset.aksi, cat = $id("prxApCat").value;
      let pr;
      if (a === "AJUKAN") pr = call("payrollAjukan", [ pid(), cat ], {
       auth: true
      }); else if (a === "IZIN_BUKA" || a === "TOLAK_BUKA") pr = call("payrollIzinBuka", [ pid(), a === "IZIN_BUKA", cat ], {
       auth: true
      }); else if (a === "MINTA_BUKA") pr = call("payrollMintaBuka", [ pid(), cat ], {
       auth: true
      }); else pr = call("payrollProsesApproval", [ pid(), a, cat ], {
       auth: true
      });
      busy(b, true);
      pr.then(function() {
       showToast("success", "Berhasil: " + b.textContent.trim());
       return segarkanPeriode();
      }).then(load).catch(function(e) {
       busy(b, false);
       showToast("error", e.message);
      });
     };
    });
   });
  };
  load();
 }
 function renderTransfer(host) {
  if (perluPeriode(host)) return;
  host.innerHTML = '<div id="prxTr">' + emptyState("Memuat...") + "</div>";
  const el = $id("prxTr");
  const load = function() {
   muat(el, "payrollTransferInfo", [ pid() ], function(d) {
    const p = d.periode;
    el.innerHTML = '<div class="prx-callout"><i class="bi bi-info-circle"></i><div>Status periode: ' + badgeStatus(p.Status) + ". File transfer dibuat setelah <b>Disetujui</b> Direktur. Karyawan dengan peringatan W02 (rekening bermasalah) atau THP ≤ 0 dikeluarkan otomatis.</div></div>" + '<div class="grid-2"><div class="card-panel"><div class="card-panel-header"><h3>Rekap per bank</h3></div>' + tabelSederhana([ {
     label: "Bank",
     key: "bank"
    }, {
     label: "Rekening",
     key: "jumlah",
     num: true,
     rp: false
    }, {
     label: "Total",
     key: "total",
     num: true
    } ], d.perBank, {
     total: true
    }) + "</div>" + '<div class="card-panel"><div class="card-panel-header"><h3>Dikeluarkan dari file (' + d.dikecualikan.length + ")</h3></div>" + tabelSederhana([ {
     label: "No. Reg",
     key: "empId"
    }, {
     label: "Nama",
     key: "nama"
    }, {
     label: "Alasan",
     key: "alasan"
    }, {
     label: "THP",
     key: "thp",
     num: true
    } ], d.dikecualikan, {
     kosong: "Tidak ada."
    }) + "</div></div>" + (d.bisaProses ? '<div class="card-panel" style="margin-top:12px"><div class="card-panel-header"><h3>1. Unduh file transfer</h3></div><div class="field-grid-2">' + formField("Format bank", "prxTrF", d.formats[0], {
     options: d.formats
    }) + formField("Karyawan dengan bank", "prxTrB", "SEMUA", {
     options: [ "SEMUA" ].concat(d.perBank.map(function(x) {
      return x.bank;
     }))
    }) + "</div>" + formField("Rekening sumber perusahaan (catatan)", "prxTrS", "") + '<button class="btn-primary-custom" id="prxTrBuat"><i class="bi bi-download"></i> Buat & Unduh File</button></div>' + '<div class="card-panel" style="margin-top:12px"><div class="card-panel-header"><h3>2. Unggah bukti transfer</h3></div><div class="field-grid-2">' + formField("No. referensi", "prxTrRef", "") + formField("Tanggal transfer", "prxTrTgl", (new Date).toISOString().slice(0, 10), {
     type: "date"
    }) + "</div>" + '<button class="btn-outline-custom" id="prxTrBukti"><i class="bi bi-upload"></i> Pilih & Unggah Bukti (PDF/gambar)</button>' + (p.Bukti_URL ? ' <a href="' + esc(p.Bukti_URL) + '" target="_blank" rel="noopener">Lihat bukti</a>' : "") + "</div>" + '<div class="card-panel" style="margin-top:12px"><div class="card-panel-header"><h3>3. Tandai sudah dibayar</h3></div><p class="prx-muted">Periode menjadi Terkunci, slip terbit di akun karyawan, cicilan motor tercatat terpotong.</p>' + '<button class="btn-primary-custom" id="prxTrBayar"' + (d.bisaBayar ? "" : " disabled") + '><i class="bi bi-check2-all"></i> Tandai Sudah Dibayar</button>' + (d.bisaBayar ? "" : ' <span class="prx-muted">(butuh file transfer & bukti)</span>') + "</div>" : "") + '<div class="card-panel" style="margin-top:12px"><div class="card-panel-header"><h3>Riwayat batch transfer</h3></div>' + tabelSederhana([ {
     label: "Format",
     key: "Format_Bank"
    }, {
     label: "Rekening",
     key: "Jumlah_Rekening",
     num: true,
     rp: false
    }, {
     label: "Total",
     key: "Total_Nominal",
     num: true
    }, {
     label: "Status",
     key: "Status"
    }, {
     label: "Ref",
     key: "No_Referensi"
    }, {
     label: "File",
     render: function(r) {
      return (r.File_Transfer_URL ? '<a href="' + esc(r.File_Transfer_URL) + '" target="_blank" rel="noopener">file</a> ' : "") + (r.Bukti_URL ? '<a href="' + esc(r.Bukti_URL) + '" target="_blank" rel="noopener">bukti</a>' : "");
     }
    }, {
     label: "Oleh",
     key: "Oleh"
    } ], d.batch, {
     kosong: "Belum ada."
    }) + "</div>";
    const buat = $id("prxTrBuat");
    if (buat) buat.onclick = function() {
     const b = this;
     busy(b, true, "Membuat...");
     call("payrollBuatFileTransfer", [ pid(), {
      format: $id("prxTrF").value,
      bank: $id("prxTrB").value,
      bankSumber: $id("prxTrS").value
     } ], {
      auth: true
     }).then(function(x) {
      busy(b, false);
      if (x.jenis === "XLSX" && typeof XLSX !== "undefined") {
       const ws = XLSX.utils.aoa_to_sheet((x.header ? [ x.kolom ] : []).concat(x.data));
       const wb = XLSX.utils.book_new();
       XLSX.utils.book_append_sheet(wb, ws, "TF");
       XLSX.writeFile(wb, x.nama);
      } else unduhBlob(new Blob([ x.csv ], {
       type: "text/csv"
      }), x.nama.replace(/\.xlsx$/, ".csv"));
      showToast("success", x.jumlah + " rekening · " + rp(x.total));
      segarkanPeriode().then(load);
     }).catch(function(e) {
      busy(b, false);
      showToast("error", e.message);
     });
    };
    const bk = $id("prxTrBukti");
    if (bk) bk.onclick = function() {
     pilihFile("application/pdf,image/*", function(f) {
      busy(bk, true, "Mengunggah...");
      fileKeBase64(f).then(function(b64) {
       return call("payrollUnggahBukti", [ pid(), {
        name: f.name,
        mime: f.type,
        base64: b64
       }, {
        noRef: $id("prxTrRef").value,
        tgl: $id("prxTrTgl").value
       } ], {
        auth: true
       });
      }).then(function() {
       showToast("success", "Bukti tersimpan.");
       load();
      }).catch(function(e) {
       busy(bk, false);
       showToast("error", e.message);
      });
     });
    };
    const by = $id("prxTrBayar");
    if (by) by.onclick = function() {
     konfirmasi("Tandai sudah dibayar", "Periode " + p.Nama + " akan dikunci dan slip terbit untuk karyawan. Lanjutkan?", "Ya, tandai dibayar", function() {
      return call("payrollTandaiDibayar", [ pid() ], {
       auth: true
      }).then(function(x) {
       showToast("success", x.slip + " slip terbit.");
       return segarkanPeriode().then(load);
      });
     });
    };
   });
  };
  load();
 }
 function renderSlipAdmin(host) {
  if (perluPeriode(host)) return;
  host.innerHTML = '<div id="prxSl">' + emptyState("Memuat...") + "</div>";
  const el = $id("prxSl");
  const load = function() {
   muat(el, "payrollSlipLog", [ pid() ], function(d) {
    const R = d.ringkas, siap = bisa(PENYIAP) && d.terbit;
    el.innerHTML = (d.terbit ? "" : '<div class="prx-callout"><i class="bi bi-info-circle"></i><div>Slip resmi terbit ke karyawan setelah Finance menandai <b>Dibayar</b>. Cetak pratinjau tetap bisa dilakukan untuk pemeriksaan.</div></div>') + (d.terbit ? '<div class="grid-4" style="margin-bottom:12px">' + stat("Slip terbit", R.total) + stat("PDF dibuat", R.pdf) + stat("Email terkirim", R.email) + stat("WA dibuka", R.wa, "diunduh karyawan: " + R.unduh) + "</div>" : "") + '<div class="card-panel"><div class="card-panel-header"><h3>Cetak massal F4 — 4 slip per lembar</h3></div><div class="field-grid-2">' + formField("Departemen", "prxSlD", "", {
     options: [ {
      v: "",
      l: "Semua"
     } ].concat(d.depts)
    }) + formField("Template", "prxSlT", "", {
     options: [ {
      v: "",
      l: "Semua"
     }, {
      v: "KEBUN",
      l: "Karyawan Kebun"
     }, {
      v: "SUP",
      l: "Supervisor/Staf"
     } ]
    }) + '</div><div class="field-grid-2">' + formField("Dari urutan ke-", "prxSlA", 1, {
     type: "number"
    }) + formField("Sampai ke- (kosong = semua)", "prxSlZ", "", {
     type: "number"
    }) + "</div>" + '<button class="btn-primary-custom" id="prxSlCetak"><i class="bi bi-printer"></i> Cetak F4</button></div>' + (siap ? '<div class="grid-2" style="margin-top:12px"><div class="card-panel"><div class="card-panel-header"><h3>PDF Slip</h3></div><p class="prx-muted">PDF per orang disimpan di Drive (01_Slip). Kirim email slip massal dinonaktifkan pada versi multi-perusahaan untuk menghemat kuota email — gunakan Cetak F4 atau kirim link slip lewat WhatsApp.</p>' + '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn-outline-custom" id="prxSlPdf"><i class="bi bi-file-earmark-pdf"></i> Buat PDF Semua</button></div></div>' + '<div class="card-panel"><div class="card-panel-header"><h3>Kirim WhatsApp</h3></div><p class="prx-muted">Login sekali di <a href="https://web.whatsapp.com" target="_blank" rel="noopener">WhatsApp Web</a> (scan QR), lalu klik Kirim WA per karyawan — chat terbuka dengan pesan + link slip, tinggal tekan kirim.</p>' + '<button class="btn-outline-custom" id="prxSlWA"><i class="bi bi-whatsapp"></i> Buka Daftar Kirim WA</button></div></div>' : "");
    $id("prxSlCetak").onclick = function() {
     const b = this;
     busy(b, true, "Menyiapkan...");
     call("payrollCetakSlip", [ pid(), {
      dept: $id("prxSlD").value,
      template: $id("prxSlT").value,
      dari: $id("prxSlA").value,
      sampai: $id("prxSlZ").value
     } ], {
      auth: true
     }).then(function(x) {
      busy(b, false);
      showToast("success", x.jumlah + " slip · " + x.lembar + " lembar F4");
      cetakHtml(x.html);
     }).catch(function(e) {
      busy(b, false);
      showToast("error", e.message);
     });
    };
    const pdf = $id("prxSlPdf");
    if (pdf) pdf.onclick = function() {
     const b = this;
     busy(b, true, "Membuat PDF...");
     call("payrollBuatSemuaPdf", [ pid() ], {
      auth: true
     }).then(function(x) {
      busy(b, false);
      showToast("success", x.dibuat + " PDF dibuat" + (x.sisa ? ", sisa " + x.sisa : ""));
      load();
     }).catch(function(e) {
      busy(b, false);
      showToast("error", e.message);
     });
    };
    const mail = $id("prxSlMail");
    if (mail) mail.onclick = function() {
     const b = this;
     busy(b, true, "Mengirim...");
     call("payrollKirimEmailSlip", [ pid() ], {
      auth: true
     }).then(function(x) {
      busy(b, false);
      openModal("Hasil kirim email", "<p>" + x.terkirim + " terkirim · " + x.gagal.length + " gagal · " + x.sisa + " antre · " + x.tanpaEmail + " tanpa email · sisa kuota " + x.kuota + "</p>" + (x.gagal.length ? '<div class="prx-callout prx-warn"><div>' + x.gagal.map(esc).join("<br>") + "</div></div>" : ""), '<button class="btn-primary-custom" onclick="closeModal()">OK</button>');
      load();
     }).catch(function(e) {
      busy(b, false);
      showToast("error", e.message);
     });
    };
    const wa = $id("prxSlWA");
    if (wa) wa.onclick = function() {
     daftarWA();
    };
   });
  };
  load();
 }
 function daftarWA() {
  const tampil = function(filter) {
   call("payrollDaftarWA", [ pid(), filter ], {
    auth: true
   }).then(function(d) {
    openModal("Kirim Slip via WhatsApp (" + d.provider + ")", '<div style="margin-bottom:8px"><label class="prx-muted"><input type="checkbox" id="prxWaBelum"' + (filter === "BELUM" ? " checked" : "") + "> hanya yang belum dikirim</label></div>" + tabelSederhana([ {
     label: "Nama",
     render: function(r) {
      return esc(r.nama) + '<div class="prx-muted">' + esc(r.dept) + "</div>";
     }
    }, {
     label: "No. WA",
     render: function(r) {
      return r.hp ? '<span class="mono">' + esc(r.hp) + "</span>" : '<span class="badge-pill badge-error">kosong</span>';
     }
    }, {
     label: "THP",
     key: "thp",
     num: true
    }, {
     label: "",
     render: function(r) {
      return r.hp ? '<button class="' + (r.dibuka ? "btn-outline-custom" : "btn-primary-custom") + '" data-wa="' + esc(r.empId) + '" style="height:30px">' + (r.dibuka ? "✓ Kirim lagi" : "Kirim WA") + "</button>" : "";
     }
    } ], d.rows, {
     kosong: "Semua sudah dikirim."
    }), '<button class="btn-outline-custom" onclick="closeModal()">Tutup</button>');
    $id("prxWaBelum").onchange = function() {
     tampil(this.checked ? "BELUM" : "");
    };
    $id("modalBody").onclick = function(e) {
     const b = e.target.closest("[data-wa]");
     if (!b) return;
     const w = d.provider === "MANUAL" ? window.open("about:blank", "_blank") : null;
     call("payrollKirimWA", [ pid(), b.dataset.wa ], {
      auth: true
     }).then(function(x) {
      if (x.url && w) w.location.href = x.url; else if (w) w.close();
      b.className = "btn-outline-custom";
      b.textContent = "✓ Terkirim";
      const row = b.closest("tr"), next = row && row.nextElementSibling && row.nextElementSibling.querySelector("[data-wa]");
      if (next) next.focus();
     }).catch(function(er) {
      if (w) w.close();
      showToast("error", er.message);
     });
    };
   }).catch(function(e) {
    showToast("error", e.message);
   });
  };
  tampil("BELUM");
 }
 const LABEL_KOLOM = {
  Skema_ID: "Skema Upah",
  "Employee ID": "No. Reg",
  Kelompok_Departemen: "Departemen",
  Kode_Grade: "Grade",
  Tipe_Gaji: "Tipe Gaji",
  Status_Karyawan: "Status",
  Flag_Peringatan: "Peringatan"
 };
 const labelK = function(k) {
  return LABEL_KOLOM[k] || k.replace(/_/g, " ");
 };
 function eksporLaporanDireksi() {
  call("payrollLaporanDireksi", [ pid() ], {
   auth: true
  }).then(function(d) {
   Object.assign(LABEL_KOLOM, d.label || {});
   eksporExcel("To_Report_Direksi_" + pid() + ".xlsx", "TO REPORT DIREKSI — " + d.periode.Nama, d.kolom.map(function(k) {
    return {
     key: k,
     label: labelK(k)
    };
   }), d.rows, d.angka.filter(function(k) {
    return d.kolom.indexOf(k) >= 0;
   }));
  }).catch(function(e) {
   showToast("error", e.message);
  });
 }
 function renderLapDireksi(host) {
  if (perluPeriode(host)) return;
  host.innerHTML = '<div class="toolbar" style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;align-items:center"><select class="field-select" id="prxLdKol" style="max-width:260px"><option value="ringkas">Kolom ringkas</option><option value="semua">Semua kolom</option></select><span style="flex:1"></span>' + '<button class="btn-outline-custom" id="prxLdPdf"><i class="bi bi-printer"></i> Cetak / PDF</button><button class="btn-primary-custom" id="prxLdXls"><i class="bi bi-file-earmark-excel"></i> Ekspor Excel</button></div><div id="prxLd"></div>';
  let D = null;
  const RINGKAS = [ "Employee ID", "Nama", "Jabatan", "Kode_Grade", "Gaji_Dasar", "Total_Bruto", "KS_Karyawan", "JHT_Karyawan", "JP_Karyawan", "PPh21", "Total_Potongan", "THP", "Total_Beban_PT", "Flag_Peringatan" ];
  const gambar = function() {
   const kol = ($id("prxLdKol").value === "semua" ? D.kolom : RINGKAS.filter(function(k) {
    return D.kolom.indexOf(k) >= 0;
   })).filter(function(k) {
    return k !== "Kelompok_Departemen";
   });
   const num = function(k) {
    return D.angka.indexOf(k) >= 0;
   };
   const by = {};
   D.rows.forEach(function(r) {
    (by[r.Kelompok_Departemen] = by[r.Kelompok_Departemen] || []).push(r);
   });
   let h = '<div class="table-wrap" id="prxLdTbl"><table class="data-table"><thead><tr>' + kol.map(function(k) {
    return "<th>" + esc(labelK(k)) + "</th>";
   }).join("") + "</tr></thead><tbody>";
   const grand = {};
   Object.keys(by).sort().forEach(function(dep) {
    h += '<tr class="prx-grp"><td colspan="' + kol.length + '"><b>' + esc(dep) + "</b> · " + by[dep].length + " orang</td></tr>";
    const sub = {};
    by[dep].forEach(function(r) {
     h += "<tr>" + kol.map(function(k) {
      if (num(k)) {
       sub[k] = (sub[k] || 0) + (Number(r[k]) || 0);
       grand[k] = (grand[k] || 0) + (Number(r[k]) || 0);
       return '<td style="text-align:right" class="prx-num">' + (k === "HK" || k === "Jam_Lembur" ? angka(r[k], 2) : rp(r[k])) + "</td>";
      }
      return "<td>" + (k === "Flag_Peringatan" ? badgeFlag(r[k]) : esc(r[k])) + "</td>";
     }).join("") + "</tr>";
    });
    h += '<tr class="prx-total">' + kol.map(function(k, i) {
     return i === 0 ? "<td>Subtotal</td>" : num(k) ? '<td style="text-align:right">' + rp(sub[k]) + "</td>" : "<td></td>";
    }).join("") + "</tr>";
   });
   h += '<tr class="prx-total">' + kol.map(function(k, i) {
    return i === 0 ? "<td>GRAND TOTAL</td>" : num(k) ? '<td style="text-align:right">' + rp(grand[k]) + "</td>" : "<td></td>";
   }).join("") + "</tr>";
   $id("prxLd").innerHTML = D.rows.length ? h + "</tbody></table></div>" : emptyState("Belum ada hasil hitung.");
  };
  muat($id("prxLd"), "payrollLaporanDireksi", [ pid() ], function(d) {
   D = d;
   Object.assign(LABEL_KOLOM, d.label || {});
   gambar();
  });
  $id("prxLdKol").onchange = function() {
   if (D) gambar();
  };
  $id("prxLdXls").onclick = eksporLaporanDireksi;
  $id("prxLdPdf").onclick = function() {
   const t = $id("prxLdTbl");
   if (!t) return;
   cetakHtml('<html><head><meta charset="utf-8"><style>@page{size:330mm 215mm;margin:8mm}body{font-family:Arial;font-size:8px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #999;padding:2px 3px}thead{display:table-header-group}.prx-total td{font-weight:700;background:#eee}.prx-grp td{background:#f5f5f5}</style></head><body>' + '<h3 style="margin:0 0 6px">TO REPORT DIREKSI — ' + esc(S.periodeAktif.nama) + "</h3>" + t.innerHTML.replace(/<span class="badge-pill[^"]*"[^>]*>/g, "").replace(/<\/span>/g, " ") + "</body></html>");
  };
 }
 function renderLapBanding(host) {
  if (perluPeriode(host)) return;
  host.innerHTML = '<div id="prxLb">' + emptyState("Memuat...") + "</div>";
  const el = $id("prxLb");
  muat(el, "payrollLaporanBanding", [ pid() ], function(d) {
   const baris = d.depts.map(function(dep) {
    const a = d.ini[dep] || {}, b = d.lalu[dep] || {};
    const o = {
     dept: dep
    };
    [ "jumlah", "bruto", "potongan", "thp", "bpjsKary", "subsidi", "bpjsPT", "produksi", "biayaPerKg" ].forEach(function(k) {
     o[k] = a[k] || 0;
     o[k + "L"] = b[k] || 0;
    });
    o.selisih = o.thp - o.thpL;
    o.pct = o.thpL ? (o.selisih / o.thpL * 100).toFixed(1) + "%" : "-";
    return o;
   });
   const K = d.komposisi;
   el.innerHTML = '<div class="card-panel" style="margin-bottom:12px"><div class="card-panel-header"><h3>' + esc(d.periode) + " vs " + esc(d.periodeLalu || "—") + '</h3><button class="btn-outline-custom" id="prxLbX"><i class="bi bi-file-earmark-excel"></i> Ekspor</button></div>' + tabelSederhana([ {
    label: "Departemen",
    key: "dept"
   }, {
    label: "Jml",
    render: function(r) {
     return r.jumlah + ' <span class="prx-muted">(' + r.jumlahL + ")</span>";
    }
   }, {
    label: "Bruto",
    key: "bruto",
    num: true
   }, {
    label: "Potongan",
    key: "potongan",
    num: true
   }, {
    label: "THP",
    key: "thp",
    num: true
   }, {
    label: "THP lalu",
    key: "thpL",
    num: true
   }, {
    label: "Selisih",
    key: "selisih",
    num: true
   }, {
    label: "%",
    key: "pct"
   }, {
    label: "BPJS kary",
    key: "bpjsKary",
    num: true
   }, {
    label: "Subsidi KS",
    key: "subsidi",
    num: true
   }, {
    label: "BPJS PT",
    key: "bpjsPT",
    num: true
   }, {
    label: "Produksi",
    key: "produksi",
    num: true,
    rp: false
   }, {
    label: "Biaya/kg",
    key: "biayaPerKg",
    num: true,
    noTotal: true
   } ], baris, {
    total: true
   }) + "</div>" + '<div class="grid-2"><div class="card-panel"><div class="card-panel-header"><h3>Komposisi biaya</h3></div><div style="height:240px"><canvas id="prxLbCh"></canvas></div></div>' + '<div class="card-panel"><div class="card-panel-header"><h3>Rekap per status karyawan</h3></div>' + tabelSederhana([ {
    label: "Status",
    key: "kunci"
   }, {
    label: "Jml",
    key: "jumlah",
    num: true,
    rp: false
   }, {
    label: "Bruto",
    key: "bruto",
    num: true
   }, {
    label: "THP",
    key: "thp",
    num: true
   }, {
    label: "Beban PT",
    key: "beban",
    num: true
   } ], d.perStatus, {
    total: true
   }) + "</div></div>" + '<div class="card-panel" style="margin-top:12px"><div class="card-panel-header"><h3>Rekap per grade</h3></div>' + tabelSederhana([ {
    label: "Grade",
    key: "kunci"
   }, {
    label: "Jml",
    key: "jumlah",
    num: true,
    rp: false
   }, {
    label: "Bruto",
    key: "bruto",
    num: true
   }, {
    label: "THP",
    key: "thp",
    num: true
   }, {
    label: "Beban PT",
    key: "beban",
    num: true
   } ], d.perGrade, {
    total: true
   }) + "</div>";
   buatChart("prxLbCh", {
    type: "doughnut",
    data: {
     labels: [ "Upah (PT)", "BPJS beban PT", "Subsidi KS", "Tunjangan PPh", "BPJS beban karyawan", "PPh 21 karyawan", "Potongan lain" ],
     datasets: [ {
      data: [ K.perusahaan.upah, K.perusahaan.bpjs, K.perusahaan.subsidi, K.perusahaan.tunjPPh, K.karyawan.bpjs, K.karyawan.pph, K.karyawan.lain ],
      backgroundColor: WARNA
     } ]
    },
    options: {
     maintainAspectRatio: false
    }
   });
   $id("prxLbX").onclick = function() {
    eksporExcel("Perbandingan_" + pid() + ".xlsx", "PERBANDINGAN " + d.periode + " vs " + d.periodeLalu, [ {
     key: "dept",
     label: "Departemen"
    }, {
     key: "jumlah",
     label: "Jml"
    }, {
     key: "jumlahL",
     label: "Jml lalu"
    }, {
     key: "bruto",
     label: "Bruto"
    }, {
     key: "potongan",
     label: "Potongan"
    }, {
     key: "thp",
     label: "THP"
    }, {
     key: "thpL",
     label: "THP lalu"
    }, {
     key: "selisih",
     label: "Selisih"
    }, {
     key: "bpjsKary",
     label: "BPJS kary"
    }, {
     key: "subsidi",
     label: "Subsidi KS"
    }, {
     key: "bpjsPT",
     label: "BPJS PT"
    }, {
     key: "produksi",
     label: "Produksi"
    }, {
     key: "biayaPerKg",
     label: "Biaya per kg"
    } ], baris, [ "jumlah", "jumlahL", "bruto", "potongan", "thp", "thpL", "selisih", "bpjsKary", "subsidi", "bpjsPT", "produksi", "biayaPerKg" ]);
   };
  });
 }
 function renderRiwayat(host) {
  host.innerHTML = '<div class="card-panel" style="margin-bottom:12px">' + formField("Cari karyawan (nama / No. Reg)", "prxRwQ", "") + '<div id="prxRwHasil" class="prx-note"></div></div><div id="prxRw"></div>';
  pasangCariKaryawan("prxRwQ", "prxRwHasil");
  $id("prxRwQ").addEventListener("change", function() {
   const id = this.value.trim();
   if (!id) return;
   hapusChart();
   muat($id("prxRw"), "payrollRiwayat", [ id ], function(d) {
    const k = d.karyawan;
    $id("prxRw").innerHTML = '<div class="card-panel" style="margin-bottom:12px"><div class="card-panel-header"><h3>' + esc(k.nama) + ' <span class="prx-muted mono">' + esc(k.empId) + '</span></h3><button class="btn-outline-custom" id="prxRwX"><i class="bi bi-file-earmark-excel"></i> Ekspor</button></div>' + '<dl class="prx-kv"><dt>Jabatan</dt><dd>' + esc(k.jabatan || "-") + "</dd><dt>Divisi</dt><dd>" + esc(k.org || "-") + "</dd><dt>Status</dt><dd>" + esc(k.status || "-") + "</dd><dt>Tgl masuk</dt><dd>" + esc(k.masuk || "-") + "</dd></dl>" + '<div style="height:220px;margin-top:10px"><canvas id="prxRwCh"></canvas></div></div>' + tabelSederhana([ {
     label: "Periode",
     key: "nama"
    }, {
     label: "Status",
     render: function(r) {
      return badgeStatus(r.status);
     }
    }, {
     label: "Grade",
     key: "grade"
    }, {
     label: "Gaji dasar",
     key: "gaji",
     num: true
    }, {
     label: "Bruto",
     key: "bruto",
     num: true
    }, {
     label: "BPJS",
     key: "bpjs",
     num: true
    }, {
     label: "PPh 21",
     key: "pph",
     num: true
    }, {
     label: "Potongan",
     key: "potongan",
     num: true
    }, {
     label: "THP",
     key: "thp",
     num: true
    } ], d.rows, {
     total: true,
     kosong: "Belum ada riwayat gaji."
    }) + '<div class="card-panel" style="margin-top:12px"><div class="card-panel-header"><h3>Perubahan grade / gaji / jabatan</h3></div>' + tabelSederhana([ {
     label: "Berlaku",
     key: "Tgl_Berlaku"
    }, {
     label: "Grade",
     render: function(r) {
      return esc((r.Grade_Lama || "-") + " → " + (r.Grade_Baru || "-"));
     }
    }, {
     label: "Gaji lama",
     key: "Gaji_Lama",
     num: true
    }, {
     label: "Gaji baru",
     key: "Gaji_Baru",
     num: true
    }, {
     label: "Alasan",
     key: "Alasan"
    }, {
     label: "Oleh",
     key: "Diinput_Oleh"
    } ], d.perubahan, {
     kosong: "Tidak ada perubahan."
    }) + "</div>";
    buatChart("prxRwCh", {
     type: "line",
     data: {
      labels: d.rows.map(function(r) {
       return r.nama;
      }),
      datasets: [ {
       label: "THP",
       data: d.rows.map(function(r) {
        return r.thp;
       }),
       borderColor: "#2563EB"
      }, {
       label: "Bruto",
       data: d.rows.map(function(r) {
        return r.bruto;
       }),
       borderColor: "#94A3B8"
      } ]
     },
     options: {
      maintainAspectRatio: false
     }
    });
    $id("prxRwX").onclick = function() {
     eksporExcel("Riwayat_" + k.empId + ".xlsx", "KARTU RIWAYAT GAJI — " + k.nama + " (" + k.empId + ")", [ {
      key: "nama",
      label: "Periode"
     }, {
      key: "status",
      label: "Status"
     }, {
      key: "grade",
      label: "Grade"
     }, {
      key: "gaji",
      label: "Gaji dasar"
     }, {
      key: "bruto",
      label: "Bruto"
     }, {
      key: "bpjs",
      label: "BPJS"
     }, {
      key: "pph",
      label: "PPh 21"
     }, {
      key: "potongan",
      label: "Potongan"
     }, {
      key: "thp",
      label: "THP"
     } ], d.rows, [ "gaji", "bruto", "bpjs", "pph", "potongan", "thp" ]);
    };
   });
  });
 }
 function renderImpor(host) {
  const edit = bisa(PENYIAP);
  host.innerHTML = (edit ? '<div class="card-panel" style="margin-bottom:12px"><div class="card-panel-header"><h3>Impor riwayat gaji lama (insidentil)</h3></div>' + '<p class="prx-muted">Unggah file Excel payroll lama satu periode. Minimal kolom <b>Employee ID</b> dan <b>THP</b>; kolom lain yang dikenali: Nama, Jabatan, Organisasi, Grade, Gaji Dasar, Total Upah Bruto, Total Potongan, PPh 21, BPJS KS/JHT/JP karyawan, Total Beban Perusahaan. Data disimpan sebagai periode <b>Arsip Impor</b> (hanya baca).</p>' + formField("Periode asal", "prxImPer", "", {
   type: "month"
  }) + '<button class="btn-primary-custom" id="prxImBtn"><i class="bi bi-upload"></i> Pilih File & Impor</button></div>' : "") + '<div id="prxImTbl"></div>';
  const load = function() {
   muat($id("prxImTbl"), "payrollDataPaged", [ "PR_ImporRiwayat", {
    pageSize: 100,
    sortBy: "Waktu",
    sortDir: "desc"
   } ], function(d) {
    $id("prxImTbl").innerHTML = tabelSederhana([ {
     label: "Periode",
     key: "Periode_Asal"
    }, {
     label: "File",
     key: "File_ID"
    }, {
     label: "Baris",
     key: "Jumlah_Baris",
     num: true,
     rp: false
    }, {
     label: "Oleh",
     key: "Oleh"
    }, {
     label: "Waktu",
     key: "Waktu"
    } ], d.rows, {
     kosong: "Belum ada impor."
    });
   });
  };
  const b = $id("prxImBtn");
  if (b) b.onclick = function() {
   const per = $id("prxImPer").value;
   if (!per) {
    showToast("error", "Pilih periode asal dulu.");
    return;
   }
   pilihFile(".xlsx,.xls,.xlsm,.csv", function(f) {
    busy(b, true, "Mengimpor...");
    bacaExcel(f).then(function(rows) {
     return call("payrollImporRiwayat", [ per, rows, f.name ], {
      auth: true
     });
    }).then(function(d) {
     busy(b, false);
     showToast("success", d.jumlah + " baris diimpor.");
     segarkanPeriode();
     load();
    }).catch(function(e) {
     busy(b, false);
     showToast("error", e.message);
    });
   });
  };
  load();
 }
 function muatModul(nama) {
  return muatModulKlien_(nama, {
   S: S,
   call: call,
   $id: $id,
   esc: esc,
   formField: formField,
   tabelSederhana: tabelSederhana,
   muat: muat,
   busy: busy,
   pilihFile: pilihFile,
   unduhBlob: unduhBlob,
   rp: rp,
   angka: angka,
   pid: pid,
   segarkanPeriode: segarkanPeriode,
   bisa: bisa
  });
 }
 function renderPengaturan(host) {
  const admin = bisa([ "ADMIN" ]);
  const tabs = [ [ "param", "Parameter & Tarif" ], [ "grade", "Grade Gaji" ], [ "dept", "Kelompok Departemen" ], [ "bank", "Format Bank" ], [ "pajak", "TER / PTKP / Pasal 17" ], [ "skema", "Skema Upah" ] ];
  host.innerHTML = (admin ? "" : '<div class="prx-callout"><i class="bi bi-eye"></i><div>Hanya Admin Sistem yang dapat mengubah pengaturan. Anda melihat saja.</div></div>') + '<div class="tabs-underline">' + tabs.map(function(t, i) {
   return '<div class="tab-item' + (i ? "" : " active") + '" data-pt="' + t[0] + '">' + t[1] + "</div>";
  }).join("") + '</div><div id="prxPg"></div>';
  const body = $id("prxPg");
  const R = {
   skema: function() {
    body.innerHTML = '<div class="prx-muted">Memuat Skema Upah…</div>';
    muatModul("Skema").then(function(m) {
     m.renderSkemaUpah(body, admin);
    }).catch(function(e) {
     body.innerHTML = errBox(e.message);
    });
   },
   param: function() {
    muat(body, "payrollDaftarConfig", [], function(d) {
     const grup = {};
     d.rows.forEach(function(r) {
      (grup[r.Kelompok] = grup[r.Kelompok] || []).push(r);
     });
     body.innerHTML = Object.keys(grup).map(function(g) {
      return '<div class="card-panel" style="margin-bottom:10px"><div class="card-panel-header"><h3>' + esc(g) + "</h3></div>" + tabelSederhana([ {
       label: "Kunci",
       render: function(r) {
        return '<span class="mono">' + esc(r.Kunci) + "</span>";
       }
      }, {
       label: "Nilai berlaku",
       render: function(r) {
        return "<b>" + esc(r.Nilai) + "</b>" + (r.Versi > 1 ? ' <span class="prx-muted">(' + r.Versi + " versi)</span>" : "");
       }
      }, {
       label: "Keterangan",
       key: "Keterangan"
      }, {
       label: "",
       render: function(r) {
        return admin ? '<button class="btn-outline-custom" data-cfg="' + esc(r.Kunci) + '" style="height:30px">Ubah</button>' : "";
       }
      } ], grup[g]) + "</div>";
     }).join("");
     body.onclick = function(e) {
      const b = e.target.closest("[data-cfg]");
      if (!b) return;
      const r = d.rows.find(function(x) {
       return x.Kunci === b.dataset.cfg;
      });
      const pilihan = {
       METODE_LEMBUR: [ "FLAT", "BERTINGKAT" ],
       KEBIJAKAN_KUNCI: [ "PERMANEN", "IZIN_KHUSUS" ],
       WA_PROVIDER: [ "MANUAL", "FONNTE", "WABLAS" ],
       SUBSIDI_KS_AKTIF: [ "YA", "TIDAK" ]
      }[r.Kunci];
      openModal("Ubah " + r.Kunci, '<p class="prx-muted">' + esc(r.Keterangan) + "</p>" + (pilihan ? formField("Nilai baru", "prxCfV", r.Nilai, {
       options: pilihan
      }) : /TEMPLATE|ISI/.test(r.Kunci) ? '<div class="field-group"><label class="field-label">Nilai baru</label><textarea class="field-textarea" id="prxCfV">' + esc(r.Nilai) + "</textarea></div>" : formField("Nilai baru", "prxCfV", r.Kunci === "WA_API_KEY" ? "" : r.Nilai)) + formField("Berlaku mulai", "prxCfB", (new Date).toISOString().slice(0, 10), {
       type: "date"
      }) + '<p class="prx-note">Periode yang tanggal akhirnya sebelum tanggal berlaku tetap memakai nilai lama.</p>' + '<div class="prx-note">Riwayat: ' + r.Riwayat.map(function(h) {
       return esc(h.nilai + " (" + String(h.berlaku).slice(0, 10) + ")");
      }).join(" · ") + "</div>", '<button class="btn-outline-custom" onclick="closeModal()">Batal</button><button class="btn-primary-custom" id="prxCfS">Simpan</button>');
      $id("prxCfS").onclick = function() {
       const bb = this;
       busy(bb, true);
       call("payrollSimpanConfig", [ r.Kunci, $id("prxCfV").value, $id("prxCfB").value ], {
        auth: true
       }).then(function() {
        closeModal();
        showToast("success", "Disimpan.");
        R.param();
       }).catch(function(er) {
        busy(bb, false);
        showToast("error", er.message);
       });
      };
     };
    });
   },
   grade: function() {
    muat(body, "payrollDataPaged", [ "PR_Grade", {
     pageSize: 500,
     sortBy: "Kode_Grade"
    } ], function(d) {
     body.innerHTML = (admin ? '<div style="margin-bottom:8px"><button class="btn-primary-custom" data-grade="">Tambah / Ubah Grade</button></div>' : "") + tabelSederhana([ {
      label: "Grade",
      key: "Kode_Grade"
     }, {
      label: "Gaji dasar",
      key: "Gaji_Dasar",
      num: true
     }, {
      label: "Kategori",
      key: "Kategori"
     }, {
      label: "Berlaku mulai",
      key: "Berlaku_Mulai"
     }, {
      label: "",
      render: function(r) {
       return admin ? '<button class="btn-outline-custom" data-grade="' + esc(r.Kode_Grade) + '" data-gaji="' + esc(r.Gaji_Dasar) + '" style="height:30px">Ubah</button>' : "";
      }
     } ], d.rows);
     body.onclick = function(e) {
      const b = e.target.closest("[data-grade]");
      if (!b) return;
      openModal("Grade gaji", formField("Kode grade", "prxGrK", b.dataset.grade, {
       mono: true
      }) + formField("Gaji dasar", "prxGrG", b.dataset.gaji || "", {
       type: "number"
      }) + formField("Kategori", "prxGrKt", "Worker", {
       options: [ "Worker", "Staff" ]
      }) + formField("Berlaku mulai", "prxGrB", (new Date).toISOString().slice(0, 10), {
       type: "date"
      }), '<button class="btn-outline-custom" onclick="closeModal()">Batal</button><button class="btn-primary-custom" id="prxGrS">Simpan</button>');
      $id("prxGrS").onclick = function() {
       const bb = this;
       busy(bb, true);
       call("payrollSimpanGrade", [ $id("prxGrK").value, $id("prxGrG").value, $id("prxGrB").value, $id("prxGrKt").value ], {
        auth: true
       }).then(function() {
        closeModal();
        R.grade();
       }).catch(function(er) {
        busy(bb, false);
        showToast("error", er.message);
       });
      };
     };
    });
   },
   dept: function() {
    muat(body, "payrollDataPaged", [ "PR_Departemen", {
     pageSize: 500,
     sortBy: "Urutan"
    } ], function(d) {
     body.innerHTML = '<p class="prx-muted">Memetakan Divisi di Data Karyawan Jurnal HRD ke kelompok departemen laporan (Harvest, Upkeep, Factory, Support, Buah Stroberi, dst.).</p>' + (admin ? '<div style="margin-bottom:8px"><button class="btn-primary-custom" data-dept="">Tambah Pemetaan</button></div>' : "") + tabelSederhana([ {
      label: "Divisi / organisasi",
      key: "Organisasi"
     }, {
      label: "Kelompok departemen",
      key: "Kelompok_Departemen"
     }, {
      label: "Kelompok biaya",
      key: "Kelompok_Biaya"
     }, {
      label: "Aktif",
      key: "Aktif"
     }, {
      label: "",
      render: function(r) {
       return admin ? '<button class="btn-outline-custom" data-dept="' + esc(r.Organisasi) + '" data-kel="' + esc(r.Kelompok_Departemen) + '" data-bia="' + esc(r.Kelompok_Biaya) + '" style="height:30px">Ubah</button>' : "";
      }
     } ], d.rows);
     body.onclick = function(e) {
      const b = e.target.closest("[data-dept]");
      if (!b) return;
      openModal("Kelompok departemen", formField("Divisi / organisasi (sama persis dengan Divisi di Jurnal HRD)", "prxDpO", b.dataset.dept) + formField("Kelompok departemen", "prxDpK", b.dataset.kel || "") + formField("Kelompok biaya", "prxDpB", b.dataset.bia || "") + formField("Aktif", "prxDpA", "YA", {
       options: [ "YA", "TIDAK" ]
      }), '<button class="btn-outline-custom" onclick="closeModal()">Batal</button><button class="btn-primary-custom" id="prxDpS">Simpan</button>');
      $id("prxDpS").onclick = function() {
       const bb = this;
       busy(bb, true);
       call("payrollSimpanDepartemen", [ {
        Organisasi: $id("prxDpO").value,
        Kelompok_Departemen: $id("prxDpK").value,
        Kelompok_Biaya: $id("prxDpB").value,
        Aktif: $id("prxDpA").value
       } ], {
        auth: true
       }).then(function() {
        closeModal();
        R.dept();
       }).catch(function(er) {
        busy(bb, false);
        showToast("error", er.message);
       });
      };
     };
    });
   },
   bank: function() {
    muat(body, "payrollDataPaged", [ "PR_FormatBank", {
     pageSize: 100
    } ], function(d) {
     body.innerHTML = '<p class="prx-muted">Kolom yang dikenal: NO, NO_REKENING, NAMA, NOMINAL, EMAIL, EMPLOYEE_ID, BANK, KETERANGAN. Sesuaikan urutan dengan template CMS bank perusahaan.</p>' + (admin ? '<div style="margin-bottom:8px"><button class="btn-primary-custom" data-bank="">Tambah Format</button></div>' : "") + tabelSederhana([ {
      label: "Bank",
      key: "Bank"
     }, {
      label: "Jenis",
      key: "Jenis_File"
     }, {
      label: "Urutan kolom",
      key: "Urutan_Kolom"
     }, {
      label: "Pemisah",
      key: "Pemisah"
     }, {
      label: "Header",
      key: "Header"
     }, {
      label: "Keterangan",
      key: "Keterangan"
     }, {
      label: "",
      render: function(r) {
       return admin ? '<button class="btn-outline-custom" data-bank="' + esc(r.Bank) + '" style="height:30px">Ubah</button>' : "";
      }
     } ], d.rows);
     body.onclick = function(e) {
      const b = e.target.closest("[data-bank]");
      if (!b) return;
      const r = d.rows.find(function(x) {
       return x.Bank === b.dataset.bank;
      }) || {};
      openModal("Format bank", formField("Bank", "prxFbB", r.Bank || "") + formField("Jenis file", "prxFbJ", r.Jenis_File || "CSV", {
       options: [ "CSV", "XLSX" ]
      }) + formField("Urutan kolom (pisahkan koma)", "prxFbU", r.Urutan_Kolom || "NO_REKENING,NAMA,NOMINAL,KETERANGAN") + formField("Pemisah", "prxFbP", r.Pemisah || ",", {
       options: [ ",", ";", "TAB" ]
      }) + formField("Baris header", "prxFbH", r.Header || "YA", {
       options: [ "YA", "TIDAK" ]
      }) + formField("Keterangan", "prxFbK", r.Keterangan || ""), '<button class="btn-outline-custom" onclick="closeModal()">Batal</button><button class="btn-primary-custom" id="prxFbS">Simpan</button>');
      $id("prxFbS").onclick = function() {
       const bb = this;
       busy(bb, true);
       call("payrollSimpanFormatBank", [ {
        Bank: $id("prxFbB").value,
        Jenis_File: $id("prxFbJ").value,
        Urutan_Kolom: $id("prxFbU").value,
        Pemisah: $id("prxFbP").value,
        Header: $id("prxFbH").value,
        Keterangan: $id("prxFbK").value
       } ], {
        auth: true
       }).then(function() {
        closeModal();
        R.bank();
       }).catch(function(er) {
        busy(bb, false);
        showToast("error", er.message);
       });
      };
     };
    });
   },
   pajak: function() {
    body.innerHTML = '<div class="prx-callout"><i class="bi bi-info-circle"></i><div>Tabel pajak disimpan di sheet PR_TER, PR_PTKP, PR_Pasal17 (dengan kolom Berlaku_Mulai). Untuk perubahan regulasi, Admin menambah baris baru bertanggal berlaku di spreadsheet Payroll lalu klik <b>Sinkronkan Data</b>. Nilai WAJIB diverifikasi HR.</div></div><div id="prxPj1"></div><div id="prxPj2" style="margin-top:12px"></div><div id="prxPj3" style="margin-top:12px"></div>';
    muat($id("prxPj1"), "payrollDataPaged", [ "PR_PTKP", {
     pageSize: 50
    } ], function(d) {
     $id("prxPj1").innerHTML = "<h4>PTKP</h4>" + tabelSederhana([ {
      label: "Status",
      key: "Status"
     }, {
      label: "PTKP setahun",
      key: "Nilai_PTKP",
      num: true
     }, {
      label: "Kategori TER",
      key: "Kategori_TER"
     }, {
      label: "Berlaku",
      key: "Berlaku_Mulai"
     } ], d.rows);
    });
    muat($id("prxPj2"), "payrollDataPaged", [ "PR_Pasal17", {
     pageSize: 50
    } ], function(d) {
     $id("prxPj2").innerHTML = "<h4>Tarif Pasal 17</h4>" + tabelSederhana([ {
      label: "Dari",
      key: "Batas_Bawah",
      num: true
     }, {
      label: "Sampai",
      key: "Batas_Atas",
      num: true
     }, {
      label: "Tarif",
      render: function(r) {
       return r.Tarif * 100 + "%";
      }
     } ], d.rows);
    });
    muat($id("prxPj3"), "payrollDataPaged", [ "PR_TER", {
     pageSize: 200
    } ], function(d) {
     $id("prxPj3").innerHTML = "<h4>TER bulanan</h4>" + tabelSederhana([ {
      label: "Kat.",
      key: "Kategori"
     }, {
      label: "Dari",
      key: "Batas_Bawah",
      num: true
     }, {
      label: "Sampai",
      key: "Batas_Atas",
      num: true
     }, {
      label: "Tarif",
      render: function(r) {
       return (r.Tarif * 100).toFixed(2) + "%";
      }
     } ], d.rows);
    });
   }
  };
  host.querySelector(".tabs-underline").onclick = function(e) {
   const t = e.target.closest("[data-pt]");
   if (!t) return;
   host.querySelectorAll("[data-pt]").forEach(function(x) {
    x.classList.toggle("active", x === t);
   });
   body.onclick = null;
   R[t.dataset.pt]();
  };
  R.param();
 }
 function renderPanduanPR(host) {
  host.innerHTML = '<div class="card-panel"><div class="card-panel-header"><h3>Alur satu periode gaji (dari awal sampai slip)</h3></div><ol class="prx-steps">' + "<li><b>Database Karyawan</b> (Staf HR): lengkapi atribut payroll — tipe gaji, grade, PTKP, kode & nomor BPJS, bank & rekening, tunjangan tetap. Bisa satu per satu (tombol Ubah) atau <b>Impor Excel</b> (termasuk sheet Master Data Excel lama).</li>" + "<li><b>Periode Gaji</b>: klik Buat Periode (default cut-off 26–25). Periode baru otomatis menjadi periode aktif di pilihan atas.</li>" + "<li><b>Input Upah Variabel</b>: ketik di tabel (HK, lembur, borong, insentif, potongan), atau <b>Unggah Excel</b> (template tersedia), atau <b>Tarik dari Jurnal HRD</b> (HK dari Rekap Absensi Bulanan, jam lembur dari Pengajuan Lembur yang disetujui).</li>" + "<li><b>Data Produksi</b> per kelompok departemen (untuk biaya per kg), dan <b>Subsidi Motor</b> bila ada kontrak cicilan.</li>" + '<li><b>Salary Detail → Hitung Gaji</b>. Periksa peringatan: <span class="badge-pill badge-error">W01 W02 W03 W06</span> merah wajib diperbaiki atau diberi alasan pengecualian; lainnya kuning/info. Klik nama untuk rincian rumus setiap komponen.</li>' + "<li><b>Approval → Ajukan</b>: surat pengajuan PDF + To Report Direksi dibuat otomatis. SPV HRBP → Manager HRBP → Manager Ops/FAM meneruskan (atau Kembalikan dengan catatan); Direktur Setujui/Tolak. Revisi selalu mulai lagi dari SPV HRBP, pengembali mendapat tembusan.</li>" + "<li><b>Transfer Finance</b>: pilih format bank → unduh file, unggah bukti, Tandai Sudah Dibayar → periode terkunci, slip terbit.</li>" + "<li><b>Slip Gaji</b>: cetak F4 4 slip/lembar, buat PDF per orang, kirim email massal, kirim WhatsApp per karyawan (link slip + PIN).</li>" + "<li><b>Laporan</b>: To Report Direksi (Excel/PDF), Perbandingan & Komposisi, Kartu Riwayat per karyawan, PPh 21, BPJS & rekonsiliasi tagihan.</li>" + "</ol></div>" + '<div class="card-panel" style="margin-top:12px"><div class="card-panel-header"><h3>Kode peringatan</h3></div>' + tabelSederhana([ {
   label: "Kode",
   key: "k"
  }, {
   label: "Arti",
   key: "a"
  }, {
   label: "Tingkat",
   key: "t"
  } ], [ {
   k: "W01",
   a: "Tidak ada di Data Karyawan / atribut payroll kosong / tidak aktif",
   t: "Merah"
  }, {
   k: "W02",
   a: "Rekening kosong/tidak wajar (tidak ikut file transfer)",
   t: "Merah"
  }, {
   k: "W03",
   a: "THP ≤ 0",
   t: "Merah"
  }, {
   k: "W04",
   a: "PTKP tidak baku (dinormalisasi otomatis)",
   t: "Kuning"
  }, {
   k: "W05",
   a: "THP naik/turun melebihi ambang % dari bulan lalu",
   t: "Kuning"
  }, {
   k: "W06",
   a: "Grade/gaji dasar kosong",
   t: "Merah"
  }, {
   k: "W07",
   a: "Kode BPJS tidak valid / No. BPJS kosong",
   t: "Kuning"
  }, {
   k: "W08",
   a: "HK melebihi hari cut-off",
   t: "Kuning"
  }, {
   k: "W09",
   a: "Resign di periode (masa pajak terakhir)",
   t: "Info"
  }, {
   k: "W10",
   a: "Selisih potongan BPJS vs tagihan",
   t: "Kuning"
  } ]) + "</div>" + '<div class="card-panel" style="margin-top:12px"><div class="card-panel-header"><h3>FAQ</h3></div><p class="prx-note"><b>Salah setelah dibayar?</b> Kebijakan PERMANEN: koreksi lewat Upah Rapel periode berikutnya. Kebijakan IZIN_KHUSUS: Admin → Periode Gaji → Buka Kembali, Direktur memberi izin, lalu ajukan ulang dari SPV HRBP.<br>' + "<b>Lupa PIN karyawan?</b> Database Karyawan → Reset PIN (kembali ke tanggal lahir DDMMYYYY).<br><b>Email slip tidak terkirim semua?</b> Kuota Gmail ± 100/hari (Workspace ± 1.500). Klik Kirim Email lagi keesokan harinya — yang sudah terkirim tidak dikirim ulang.</p></div>";
 }
 function renderKaryawanPR(host) {
  const st = {
   page: 1,
   search: "",
   org: "",
   status: "",
   seq: 0,
   orgsLoaded: false
  };
  const bisaResetPin = [ "STAF_HR", "SPV_HRBP", "MANAGER_HRBP", "ADMIN" ].indexOf(S.user.role) >= 0;
  host.innerHTML = '<div class="prx-callout"><i class="bi bi-info-circle"></i><div>Identitas karyawan dibaca langsung dari menu <b>Data Karyawan</b> Jurnal HRD (tidak diketik ulang). ' + 'Atribut gaji (tipe gaji, grade, PTKP, BPJS, rekening, tunjangan tetap) diisi lewat tombol <b>Ubah</b> atau <b>Impor Excel</b> dan disimpan di sheet <span class="mono">PR_KaryawanPayroll</span>.</div></div>' + '<div class="toolbar" style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">' + '<input class="field-input" id="prxKSearch" placeholder="Cari No. Reg / nama / jabatan..." style="max-width:280px;">' + '<select class="field-select" id="prxKOrg" style="max-width:220px;"><option value="">Semua divisi</option></select>' + '<select class="field-select" id="prxKStatus" style="max-width:220px;"><option value="">Semua status data gaji</option><option value="SIAP">Sudah ada data gaji</option><option value="BELUM">Belum ada data gaji</option></select>' + (bisa(PENYIAP) ? '<span style="flex:1"></span><button class="btn-outline-custom" id="prxKTpl"><i class="bi bi-file-earmark-arrow-down"></i> Template</button><button class="btn-primary-custom" id="prxKImp"><i class="bi bi-upload"></i> Impor Excel</button>' : "") + '</div><div id="prxKTable"></div>';
  const tbl = document.getElementById("prxKTable");
  const cols = [ {
   label: "No. Reg",
   render: function(r) {
    return '<span class="mono">' + esc(r.empId) + "</span>";
   }
  }, {
   label: "Nama",
   key: "nama"
  }, {
   label: "Divisi",
   key: "org"
  }, {
   label: "Jabatan",
   key: "jabatan"
  }, {
   label: "PTKP",
   render: function(r) {
    return cell("ptkp", r.ptkp);
   }
  }, {
   label: "Grade / Tipe",
   render: function(r) {
    return r.siap ? esc((r.grade || "-") + " / " + (r.tipe || "-")) : '<span class="prx-muted">-</span>';
   }
  }, {
   label: "Bank / Rek.",
   render: function(r) {
    return r.bank || r.rekening ? esc(r.bank) + ' <span class="mono">' + esc(r.rekening) + "</span>" : '<span class="prx-muted">-</span>';
   }
  }, {
   label: "Data Gaji",
   render: function(r) {
    return r.siap ? '<span class="badge-pill badge-solid">Siap</span>' : '<span class="badge-pill badge-outline">Belum</span>';
   }
  } ];
  cols.push({
   label: "Aksi",
   render: function(r) {
    return '<div class="prx-row-actions"><button class="btn-outline-custom" data-edit="' + esc(r.empId) + '"><i class="bi bi-' + (bisa(PENYIAP) ? "pencil" : "eye") + '"></i> ' + (bisa(PENYIAP) ? "Ubah" : "Lihat") + "</button>" + (bisaResetPin ? '<button class="btn-outline-custom" data-resetpin="' + esc(r.empId) + '" data-nama="' + esc(r.nama) + '" title="Kembalikan PIN Slip Saya ke tanggal lahir"><i class="bi bi-arrow-counterclockwise"></i> Reset PIN</button>' : "") + "</div>";
   }
  });
  function load() {
   const my = ++st.seq;
   tbl.innerHTML = '<div class="table-wrap"><table class="data-table"><tbody>' + skeletonRows(6, cols.length) + "</tbody></table></div>";
   call("payrollKaryawanPaged", [ {
    page: st.page,
    pageSize: 20,
    search: st.search,
    org: st.org,
    status: st.status
   } ], {
    auth: true
   }).then(function(d) {
    if (my !== st.seq) return;
    if (!st.orgsLoaded) {
     st.orgsLoaded = true;
     document.getElementById("prxKOrg").innerHTML = '<option value="">Semua divisi</option>' + (d.orgs || []).map(function(o) {
      return "<option>" + esc(o) + "</option>";
     }).join("");
    }
    renderDataTable(tbl, cols, d.rows, {
     totalOverride: d.total,
     pageSize: d.pageSize,
     page: d.page,
     emptyMessage: "Tidak ada karyawan yang cocok",
     onPageChange: function(p) {
      st.page = p;
      load();
     }
    });
   }).catch(function(e) {
    if (my !== st.seq || e.sesiHabis) return;
    tbl.innerHTML = errBox(e.message, "prxKRetry");
    document.getElementById("prxKRetry").onclick = load;
   });
  }
  let t = null;
  document.getElementById("prxKSearch").addEventListener("input", function() {
   const v = this.value;
   clearTimeout(t);
   t = setTimeout(function() {
    st.search = v;
    st.page = 1;
    load();
   }, 400);
  });
  document.getElementById("prxKOrg").addEventListener("change", function() {
   st.org = this.value;
   st.page = 1;
   load();
  });
  document.getElementById("prxKStatus").addEventListener("change", function() {
   st.status = this.value;
   st.page = 1;
   load();
  });
  tbl.addEventListener("click", function(e) {
   const ed = e.target.closest("[data-edit]");
   if (ed) {
    formKaryawan(ed.dataset.edit, load);
    return;
   }
   const b = e.target.closest("[data-resetpin]");
   if (!b) return;
   const id = b.dataset.resetpin, nama = b.dataset.nama;
   openModal("Reset PIN Slip Saya", "<p>PIN Slip Saya milik <b>" + esc(nama) + '</b> (<span class="mono">' + esc(id) + '</span>) akan dikembalikan ke <b>tanggal lahir (DDMMYYYY)</b> dan wajib diganti saat login berikutnya.</p><p class="prx-muted">Lakukan hanya setelah memastikan identitas karyawan (KTP).</p>', '<button class="btn-outline-custom" id="prxRpNo">Batal</button><button class="btn-primary-custom" id="prxRpYes">Reset PIN</button>');
   document.getElementById("prxRpNo").onclick = closeModal;
   document.getElementById("prxRpYes").onclick = function() {
    const btn = this;
    busy(btn, true, "Mereset...");
    call("payrollResetPin", [ id ], {
     auth: true
    }).then(function(d, m) {
     closeModal();
     showToast("success", "PIN berhasil direset.");
    }).catch(function(e) {
     busy(btn, false);
     showToast("error", e.message);
    });
   };
  });
  const tpl = $id("prxKTpl");
  if (tpl) tpl.onclick = function() {
   unduhTemplate("Template_Atribut_Payroll.xlsx", [ "Employee ID", "Tipe Gaji", "Kode Grade", "Gaji Dasar Override", "PTKP", "Metode PPh", "Kode BPJS KS", "No BPJS KS", "Kode BPJS TK", "No BPJS TK", "Bank", "No Rekening", "Nama Pemilik Rekening", "Tunj Sewa Kendaraan", "Tunj Pemeliharaan Kendaraan", "Tunj BBM Premi Makan", "Tunj Jabatan", "Kompensasi PKWT", "Cicilan Pensiun", "Template Slip" ], [ [ "091907680482", "DAILY WAGE", "WORKER", "", "K/1", "NET", "A", "", "A", "", "BRI", "", "", 0, 0, 0, 0, 0, 0, "KEBUN" ] ]);
  };
  const imp = $id("prxKImp");
  if (imp) imp.onclick = function() {
   pilihFile(".xlsx,.xls,.xlsm,.csv", function(f) {
    busy(imp, true, "Mengimpor...");
    bacaExcel(f).then(function(rows) {
     return call("payrollImporKaryawan", [ rows ], {
      auth: true
     });
    }).then(function(d) {
     busy(imp, false);
     laporanImpor("Hasil impor atribut payroll", d);
     load();
    }).catch(function(e) {
     busy(imp, false);
     showToast("error", e.message);
    });
   });
  };
  load();
 }
 function renderPengguna(host) {
  host.innerHTML = '<div id="prxUsers">' + emptyState("Memuat akun Payroll...") + "</div>" + '<div class="card-panel" style="margin-top:14px;"><div class="card-panel-header"><h3>Log aktivitas Payroll</h3></div><div id="prxLog"></div></div>';
  loadUsers();
  loadLog();
 }
 function loadUsers() {
  const box = document.getElementById("prxUsers");
  if (!box) return;
  call("payrollDaftarPengguna", [], {
   auth: true
  }).then(function(d) {
   S.roles = d.roles;
   const cols = [ {
    label: "Nama",
    key: "Nama"
   }, {
    label: "Username",
    render: function(r) {
     return '<span class="mono">' + esc(r.Username) + "</span>";
    }
   }, {
    label: "Email",
    key: "Email"
   }, {
    label: "Peran",
    render: function(r) {
     return '<span class="badge-pill badge-outline">' + esc(r.PeranLabel) + "</span>";
    }
   }, {
    label: "Status",
    render: function(r) {
     return String(r.Aktif).toUpperCase() === "YA" ? '<span class="badge-pill badge-solid">Aktif</span>' : '<span class="badge-pill badge-slate">Nonaktif</span>';
    }
   }, {
    label: "Login terakhir",
    render: function(r) {
     return cell("", r.Login_Terakhir);
    }
   } ];
   if (d.bolehUbah) cols.push({
    label: "Aksi",
    render: function(r) {
     return '<div class="prx-row-actions"><button class="btn-outline-custom" data-edit="' + esc(r.ID) + '"><i class="bi bi-pencil"></i> Ubah</button>' + '<button class="btn-outline-custom" data-reset="' + esc(r.ID) + '"><i class="bi bi-key"></i> Reset Password</button></div>';
    }
   });
   box.innerHTML = '<div class="page-header" style="margin-bottom:10px;"><h3 style="margin:0;font-size:15px;">Akun Payroll</h3>' + (d.bolehUbah ? '<div class="page-header-actions"><button class="btn-primary-custom" id="prxAddUser"><i class="bi bi-person-plus"></i> Tambah Akun</button></div>' : "") + '</div><div id="prxUserTbl"></div>' + (d.bolehUbah ? "" : '<p class="prx-muted">Hanya Admin Sistem Payroll yang bisa menambah/mengubah akun.</p>');
   const tbl = document.getElementById("prxUserTbl");
   renderDataTable(tbl, cols, d.rows, {
    emptyMessage: "Belum ada akun"
   });
   S._users = d.rows;
   const add = document.getElementById("prxAddUser");
   if (add) add.onclick = function() {
    openUserForm(null);
   };
   tbl.addEventListener("click", function(e) {
    const ed = e.target.closest("[data-edit]");
    const rs = e.target.closest("[data-reset]");
    if (ed) openUserForm(S._users.find(function(u) {
     return u.ID === ed.dataset.edit;
    }));
    if (rs) confirmReset(S._users.find(function(u) {
     return u.ID === rs.dataset.reset;
    }));
   });
  }).catch(function(e) {
   if (e.sesiHabis) return;
   box.innerHTML = errBox(e.message, "prxUsersRetry");
   document.getElementById("prxUsersRetry").onclick = loadUsers;
  });
 }
 function openUserForm(u) {
  u = u || {};
  const roleOpts = Object.keys(S.roles || {}).map(function(k) {
   return '<option value="' + esc(k) + '"' + (u.Peran === k ? " selected" : "") + ">" + esc(S.roles[k]) + "</option>";
  }).join("");
  openSlideover(u.ID ? "Ubah Akun Payroll" : "Tambah Akun Payroll", '<div id="prxUfErr" class="prx-form-error d-none"></div>' + '<div class="field-group"><label class="field-label">Nama <span class="req">*</span></label><input class="field-input" id="prxUfNama" value="' + esc(u.Nama || "") + '"></div>' + '<div class="field-group"><label class="field-label">Email (disarankan sama dengan email login Jurnal HRD)</label><input class="field-input" id="prxUfEmail" type="email" value="' + esc(u.Email || "") + '"></div>' + '<div class="field-group"><label class="field-label">Username <span class="req">*</span></label><input class="field-input mono" id="prxUfUser" value="' + esc(u.Username || "") + '" placeholder="boleh diisi sama dengan email"></div>' + '<div class="field-grid-2"><div class="field-group"><label class="field-label">NIK / No. Reg</label><input class="field-input mono" id="prxUfNik" value="' + esc(u.NIK || "") + '"></div>' + '<div class="field-group"><label class="field-label">Jabatan</label><input class="field-input" id="prxUfJab" value="' + esc(u.Jabatan || "") + '"></div></div>' + '<div class="field-group"><label class="field-label">Peran di alur Payroll <span class="req">*</span></label><select class="field-select" id="prxUfPeran">' + roleOpts + "</select></div>" + '<div class="field-group"><label class="field-label">Status</label><select class="field-select" id="prxUfAktif"><option value="YA">Aktif</option><option value="TIDAK"' + (String(u.Aktif).toUpperCase() === "TIDAK" ? " selected" : "") + ">Nonaktif</option></select></div>" + (u.ID ? "" : '<p class="prx-muted">Password sementara dibuat otomatis dan ditampilkan SEKALI setelah disimpan. Serahkan langsung ke pemilik akun; ia wajib menggantinya saat login pertama.</p>'), '<button class="btn-outline-custom" id="prxUfCancel">Batal</button><button class="btn-primary-custom" id="prxUfSave"><i class="bi bi-check2"></i> Simpan</button>');
  const email = document.getElementById("prxUfEmail"), user = document.getElementById("prxUfUser");
  email.addEventListener("input", function() {
   if (!u.ID && (!user.value || user.dataset.auto === "1")) {
    user.value = email.value.trim().toLowerCase();
    user.dataset.auto = "1";
   }
  });
  user.addEventListener("input", function() {
   user.dataset.auto = "";
  });
  document.getElementById("prxUfCancel").onclick = closeSlideover;
  document.getElementById("prxUfSave").onclick = function() {
   const btn = this;
   const data = {
    ID: u.ID || "",
    Nama: document.getElementById("prxUfNama").value.trim(),
    Email: email.value.trim(),
    Username: user.value.trim(),
    NIK: document.getElementById("prxUfNik").value.trim(),
    Jabatan: document.getElementById("prxUfJab").value.trim(),
    Peran: document.getElementById("prxUfPeran").value,
    Aktif: document.getElementById("prxUfAktif").value
   };
   showErr("prxUfErr", "");
   if (!data.Nama || !data.Username) {
    showErr("prxUfErr", "Nama dan Username wajib diisi.");
    return;
   }
   busy(btn, true, "Menyimpan...");
   call("payrollSimpanPengguna", [ data ], {
    auth: true
   }).then(function(d) {
    closeSlideover();
    if (d && d.passwordSementara) showTempPass(d.username, d.passwordSementara); else showToast("success", "Akun diperbarui.");
    loadUsers();
    loadLog();
   }).catch(function(e) {
    busy(btn, false);
    if (!e.sesiHabis) showErr("prxUfErr", e.message);
   });
  };
 }
 function confirmReset(u) {
  if (!u) return;
  openModal("Reset Password Payroll", "<p>Buat password sementara baru untuk <b>" + esc(u.Nama) + '</b> (<span class="mono">' + esc(u.Username) + "</span>)? Password lama langsung tidak berlaku.</p>", '<button class="btn-outline-custom" id="prxRsNo">Batal</button><button class="btn-primary-custom" id="prxRsYes">Reset Password</button>');
  document.getElementById("prxRsNo").onclick = closeModal;
  document.getElementById("prxRsYes").onclick = function() {
   const btn = this;
   busy(btn, true, "Mereset...");
   call("payrollResetPassword", [ u.ID ], {
    auth: true
   }).then(function(d) {
    closeModal();
    showTempPass(d.username, d.passwordSementara);
    loadLog();
   }).catch(function(e) {
    busy(btn, false);
    showToast("error", e.message);
   });
  };
 }
 function showTempPass(username, pass) {
  openModal("Password Sementara", '<p>Serahkan langsung kepada pemilik akun <b class="mono">' + esc(username) + "</b>. Password ini hanya ditampilkan <b>sekali</b> dan wajib diganti saat login pertama.</p>" + '<div class="prx-temp-pass">' + esc(pass) + "</div>", '<button class="btn-primary-custom" id="prxTpOk">Sudah Dicatat</button>');
  document.getElementById("prxTpOk").onclick = closeModal;
 }
 function loadLog() {
  const box = document.getElementById("prxLog");
  if (!box) return;
  if ([ "ADMIN", "MANAGER_HRBP", "DIREKTUR" ].indexOf(S.user.role) < 0) {
   box.innerHTML = '<p class="prx-muted">Log hanya dapat dilihat Admin, Manager HRBP, dan Direktur.</p>';
   return;
  }
  const cols = [ "Waktu", "Pengguna", "Peran", "Modul", "Aksi", "Keterangan" ];
  call("payrollDataPaged", [ "PR_Log", {
   page: 1,
   pageSize: 50,
   sortBy: "Waktu",
   sortDir: "desc",
   columns: cols
  } ], {
   auth: true
  }).then(function(d) {
   renderDataTable(box, cols.map(function(c) {
    return {
     label: c,
     render: function(r) {
      return cell(c, r[c]);
     }
    };
   }), d.rows, {
    emptyMessage: "Belum ada aktivitas"
   });
   if (d.total > 50) box.insertAdjacentHTML("beforeend", '<p class="prx-muted">Menampilkan 50 aktivitas terbaru dari ' + d.total + ". Log lengkap ada di sheet PR_Log.</p>");
  }).catch(function(e) {
   if (!e.sesiHabis) box.innerHTML = errBox(e.message);
  });
 }
 function clearSlip() {
  S.slipToken = null;
  S.slipProfil = null;
  ss.del(KEY_SLIP);
  const c = document.getElementById("prxSlipCard");
  if (c) renderSlipCard(c);
 }
 function empIdJurnal() {
  return String((jurnalState().user || {}).employeeId || "").trim();
 }
 function renderSlipCard(card) {
  const empId = empIdJurnal();
  if (!empId) {
   card.innerHTML = '<div class="card-panel-header"><h3>Slip Gaji Resmi</h3></div><p class="prx-muted" style="margin:0;">Akun Anda belum terhubung ke No. Reg (EmployeeID). Hubungi HRBP.</p>';
   return;
  }
  const saved = ss.get(KEY_SLIP) || (S.slipToken ? {
   token: S.slipToken,
   empId: S.slipEmp
  } : null);
  if (saved && saved.token && saved.empId === empId) {
   S.slipToken = saved.token;
   card.innerHTML = emptyState("Membuka slip...");
   call("payrollSlipBootstrap", [], {
    auth: true,
    slip: true
   }).then(function(d) {
    S.slipProfil = d.profil;
    if (d.mustChangePin) renderSlipGantiPin(card, true); else renderSlipHome(card, d);
   }).catch(function() {
    clearSlip();
   });
   return;
  }
  card.innerHTML = '<div class="card-panel-header"><h3><i class="bi bi-shield-lock"></i> Slip Gaji Resmi</h3></div>' + '<p class="prx-muted" style="margin-top:0;">Slip gaji bersifat rahasia. Masukkan <b>PIN Slip Saya</b> Anda (No. Reg <span class="mono">' + esc(empId) + "</span>).</p>" + '<div id="prxSlErr" class="prx-form-error d-none"></div>' + '<div class="field-group"><label class="field-label" for="prxSlPin">PIN (6 digit)</label>' + '<input class="field-input prx-pin" id="prxSlPin" type="password" inputmode="numeric" maxlength="8" autocomplete="off" placeholder="••••••"></div>' + '<button class="btn-primary-custom btn-full" id="prxSlBtn"><i class="bi bi-unlock"></i> Buka Slip</button>' + '<p class="prx-note">Pertama kali? Isi tanggal lahir Anda (format DDMMYYYY, 8 digit), lalu buat PIN baru. Lupa PIN → hubungi HRBP.</p>';
  const pin = document.getElementById("prxSlPin");
  pin.addEventListener("input", function() {
   pin.value = pin.value.replace(/\D/g, "").slice(0, 8);
  });
  pin.addEventListener("keydown", function(e) {
   if (e.key === "Enter") doSlipLogin();
  });
  document.getElementById("prxSlBtn").onclick = doSlipLogin;
  function doSlipLogin() {
   const v = pin.value;
   showErr("prxSlErr", "");
   if (v.length !== 6 && v.length !== 8) {
    showErr("prxSlErr", "Masukkan 6 digit PIN (atau 8 digit tanggal lahir untuk login pertama).");
    return;
   }
   const btn = document.getElementById("prxSlBtn");
   busy(btn, true, "Memeriksa...");
   call("payrollLoginKaryawan", [ empId, v ]).then(function(d) {
    S.slipToken = d.token;
    S.slipProfil = d.profil;
    S.slipEmp = empId;
    ss.set(KEY_SLIP, {
     empId: empId,
     token: d.token
    });
    if (d.mustChangePin) renderSlipGantiPin(card, true, v); else return call("payrollSlipBootstrap", [], {
     auth: true,
     slip: true
    }).then(function(b) {
     renderSlipHome(card, b);
    });
   }).catch(function(e) {
    busy(btn, false);
    pin.value = "";
    showErr("prxSlErr", e.message);
   });
  }
 }
 function renderSlipGantiPin(card, wajib, pinLama) {
  card.innerHTML = '<div class="card-panel-header"><h3><i class="bi bi-key"></i> ' + (wajib ? "Buat PIN Baru (wajib)" : "Ganti PIN") + "</h3></div>" + '<div id="prxGpErr" class="prx-form-error d-none"></div>' + '<div class="field-group"><label class="field-label">PIN sementara / PIN lama</label><input class="field-input prx-pin" id="prxGpOld" type="password" inputmode="numeric" maxlength="8" value="' + esc(pinLama || "") + '"></div>' + '<div class="field-group"><label class="field-label">PIN baru (6 digit)</label><input class="field-input prx-pin" id="prxGpNew" type="password" inputmode="numeric" maxlength="6"></div>' + '<div class="field-group"><label class="field-label">Ulangi PIN baru</label><input class="field-input prx-pin" id="prxGpNew2" type="password" inputmode="numeric" maxlength="6"></div>' + '<ul class="prx-rules" id="prxGpRules"><li data-rule="len">Tepat 6 digit angka</li><li data-rule="seq">Bukan angka berurutan (123456 / 654321)</li><li data-rule="same">Bukan angka kembar (111111)</li><li data-rule="match">PIN baru dan ulangan cocok</li></ul>' + '<button class="btn-primary-custom btn-full" id="prxGpSave">Simpan PIN Baru</button>' + (wajib ? "" : '<button class="btn-outline-custom btn-full" id="prxGpCancel" style="margin-top:8px;">Batal</button>');
  const n1 = document.getElementById("prxGpNew"), n2 = document.getElementById("prxGpNew2");
  function rules() {
   const p = n1.value, q = n2.value;
   const r = {
    len: /^\d{6}$/.test(p),
    seq: p.length === 6 && "0123456789".indexOf(p) < 0 && "9876543210".indexOf(p) < 0,
    same: p.length === 6 && !/^(\d)\1{5}$/.test(p),
    match: p.length === 6 && p === q
   };
   card.querySelectorAll("#prxGpRules li").forEach(function(li) {
    li.classList.toggle("ok", !!r[li.dataset.rule]);
   });
   return Object.keys(r).every(function(k) {
    return r[k];
   });
  }
  [ n1, n2 ].forEach(function(i) {
   i.addEventListener("input", function() {
    i.value = i.value.replace(/\D/g, "");
    rules();
   });
  });
  document.getElementById("prxGpSave").onclick = function() {
   showErr("prxGpErr", "");
   if (!rules()) {
    showErr("prxGpErr", "Lengkapi semua syarat PIN terlebih dahulu.");
    return;
   }
   const btn = this;
   busy(btn, true, "Menyimpan...");
   call("payrollGantiPin", [ document.getElementById("prxGpOld").value, n1.value ], {
    auth: true,
    slip: true
   }).then(function() {
    showToast("success", "PIN baru berhasil dibuat.");
    return call("payrollSlipBootstrap", [], {
     auth: true,
     slip: true
    }).then(function(b) {
     renderSlipHome(card, b);
    });
   }).catch(function(e) {
    busy(btn, false);
    if (!e.sesiHabis) showErr("prxGpErr", e.message);
   });
  };
  const c = document.getElementById("prxGpCancel");
  if (c) c.onclick = function() {
   renderSlipCard(card);
  };
 }
 function renderSlipHome(card, d) {
  const p = d && d.profil || S.slipProfil || {};
  card.innerHTML = '<div class="card-panel-header"><h3><i class="bi bi-receipt"></i> Slip Gaji Resmi</h3>' + '<div class="prx-row-actions"><button class="btn-ghost-custom" id="prxSlGanti" style="height:30px;font-size:12px;"><i class="bi bi-key"></i> Ganti PIN</button>' + '<button class="btn-ghost-custom" id="prxSlKunci" style="height:30px;font-size:12px;"><i class="bi bi-lock"></i> Kunci</button></div></div>' + '<div class="prx-hello">Halo, ' + esc(p.nama || "") + "</div>" + '<div class="prx-muted mono">' + esc(p.empId || "") + " · " + esc(p.jabatan || "") + (p.org ? " · " + esc(p.org) : "") + "</div>" + '<div id="prxSlList" style="margin-top:12px">' + emptyState("Memuat slip...") + '</div><div id="prxSlMotor"></div>';
  document.getElementById("prxSlGanti").onclick = function() {
   renderSlipGantiPin(card, false);
  };
  document.getElementById("prxSlKunci").onclick = function() {
   const t = S.slipToken;
   clearSlip();
   if (t) call("payrollLogout", [ t ]).catch(function() {});
  };
  call("payrollSlipSayaDaftar", [], {
   auth: true,
   slip: true
  }).then(function(rows) {
   const el = document.getElementById("prxSlList");
   if (!el) return;
   if (!rows.length) {
    el.innerHTML = '<div class="prx-callout"><i class="bi bi-hourglass-split"></i><div>Belum ada slip resmi. Slip tampil di sini setelah payroll periode disetujui Direktur dan dibayarkan Finance.</div></div>';
    return;
   }
   el.innerHTML = rows.map(function(r, i) {
    return '<div class="prx-sliprow"><div><b>' + esc(r.nama) + '</b><div class="prx-muted">Dibayar ' + esc(fmtDate(r.tglBayar)) + '</div></div><div style="text-align:right"><div class="mono" style="font-weight:700">' + rp(r.thp) + "</div>" + '<button class="btn-ghost-custom" data-lihat="' + esc(r.id) + '" style="height:28px;font-size:12px">Lihat</button> <button class="btn-ghost-custom" data-pdf="' + esc(r.id) + '" style="height:28px;font-size:12px"><i class="bi bi-download"></i> PDF</button></div></div>' + (i === 0 ? '<div id="prxSlView"></div>' : "");
   }).join("");
   lihatSlip(rows[0].id);
   el.onclick = function(e) {
    const a = e.target.closest("[data-lihat]"), b = e.target.closest("[data-pdf]");
    if (a) lihatSlip(a.dataset.lihat);
    if (b) {
     busy(b, true, "...");
     call("payrollSlipSayaPdf", [ b.dataset.pdf ], {
      auth: true,
      slip: true
     }).then(function(x) {
      busy(b, false);
      unduhBase64(x.base64, x.nama);
     }).catch(function(er) {
      busy(b, false);
      showToast("error", er.message);
     });
    }
   };
  }).catch(function(e) {
   const el = document.getElementById("prxSlList");
   if (el && !e.sesiHabis) el.innerHTML = errBox(e.message);
  });
  call("payrollSlipSayaMotor", [], {
   auth: true,
   slip: true
  }).then(function(rows) {
   const el = document.getElementById("prxSlMotor");
   if (!el || !rows.length) return;
   el.innerHTML = '<div class="card-panel-header" style="margin-top:12px"><h3>Cicilan motor</h3></div>' + rows.map(function(m) {
    return '<div class="prx-sliprow"><div><b>' + esc(m.merk + " " + m.nopol) + '</b><div class="prx-muted">' + esc(m.noSurat) + " · " + esc(m.status) + '</div></div><div style="text-align:right">' + rp(m.angsuran) + '/bln<div class="prx-muted">sisa potongan ' + rp(m.sisa) + "</div></div></div>";
   }).join("");
  }).catch(function() {});
 }
 function lihatSlip(id) {
  const view = document.getElementById("prxSlView");
  if (!view) return;
  view.innerHTML = emptyState("Memuat slip...");
  call("payrollSlipSayaDetail", [ id, "" ], {
   auth: true,
   slip: true
  }).then(function(d) {
   view.innerHTML = '<iframe class="prx-slipframe" title="Slip ' + esc(d.periode.nama) + '"></iframe>';
   const f = view.querySelector("iframe");
   const doc = f.contentWindow.document;
   doc.open();
   doc.write('<html><head><meta charset="utf-8"><style>' + d.css + "body{margin:6px}.slip{font-size:11px}</style></head><body>" + d.html + "</body></html>");
   doc.close();
   setTimeout(function() {
    try {
     f.style.height = doc.body.scrollHeight + 16 + "px";
    } catch (e) {}
   }, 60);
  }).catch(function(e) {
   view.innerHTML = errBox(e.message);
  });
 }
 PAGE_TITLES.hitungpayroll = "Hitung Payroll";
 PAGE_RENDERERS.hitungpayroll = renderHitungPayroll;
 const renderEmpSlipAsli = EMP_PAGE_RENDERERS.slip;
 EMP_PAGE_RENDERERS.slip = function(container) {
  renderEmpSlipAsli(container);
  const card = document.createElement("div");
  card.className = "card-panel prx-slipcard";
  card.id = "prxSlipCard";
  container.insertBefore(card, container.firstChild);
  renderSlipCard(card);
 };
 window.PRX = {
  state: S,
  reload: function() {
   if (S.root) renderHitungPayroll(S.root);
  }
 };
})();

(function() {
 "use strict";
 const CFG = window.__MT__ || {};
 const M = {
  saya: null,
  owner: null,
  hanyaLihat: false,
  pengumuman: [],
  ownerPage: "ringkasan"
 };
 const ST = {
  token: null,
  tipe: null
 };
 const $ = function(id) {
  return document.getElementById(id);
 };
 const esc = function(s) {
  return escapeHtml(s);
 };
 const rp = function(n) {
  return "Rp " + Math.round(Number(n) || 0).toLocaleString("id-ID");
 };
 const BULAN = [ "Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des" ];
 const BULAN_P = [ "Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember" ];
 function tgl(s) {
  const m = String(s || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return s ? String(s) : "-";
  return m[3] + "/" + m[2] + "/" + m[1];
 }
 function tglPendek(s) {
  const m = String(s || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? m[3] + "/" + m[2] + "/" + m[1] : s || "-";
 }
 function hariIni() {
  const d = new Date;
  return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
 }
 const MEM = {};
 function store(jenis) {
  return {
   get: function(k) {
    try {
     const v = window[jenis].getItem(k);
     return v === null ? MEM[jenis + k] || null : v;
    } catch (e) {
     return MEM[jenis + k] || null;
    }
   },
   set: function(k, v) {
    MEM[jenis + k] = v;
    try {
     window[jenis].setItem(k, v);
    } catch (e) {}
   },
   del: function(k) {
    delete MEM[jenis + k];
    try {
     window[jenis].removeItem(k);
    } catch (e) {}
   }
  };
 }
 const LS = store("localStorage"), SS = store("sessionStorage");
 const K_SESI = "mt_sesi_v2", K_PT = "mt_perusahaan_v2", K_DEV = "mt_perangkat_v2", K_DAFTAR = "mt_daftar_v2", K_ABSEN = "mt_absen_antri_v2";
 function perangkat() {
  let id = LS.get(K_DEV);
  if (!id) {
   id = "D" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
   LS.set(K_DEV, id);
  }
  const ua = navigator.userAgent || "";
  const os = /Android/i.test(ua) ? "Android" : /iPhone|iPad/i.test(ua) ? "iOS" : /Windows/i.test(ua) ? "Windows" : /Mac/i.test(ua) ? "Mac" : "Lainnya";
  return id + " · " + os;
 }
 function simpanSesi(token, tipe) {
  ST.token = token;
  ST.tipe = tipe;
  const v = JSON.stringify({
   token: token,
   tipe: tipe
  });
  (tipe === "KARYAWAN" ? LS : SS).set(K_SESI, v);
 }
 function muatSesi() {
  const a = SS.get(K_SESI) || LS.get(K_SESI);
  try {
   const v = JSON.parse(a || "null");
   return v && v.token ? v : null;
  } catch (e) {
   return null;
  }
 }
 function hapusSesi() {
  ST.token = null;
  ST.tipe = null;
  SS.del(K_SESI);
  LS.del(K_SESI);
  SS.del("prx_office_v1");
  SS.del("prx_slip_v1");
 }
 function perusahaanTersimpan() {
  try {
   return JSON.parse(LS.get(K_PT) || "null");
  } catch (e) {
   return null;
  }
 }
 function simpanPerusahaan(p) {
  if (p && p.kode) LS.set(K_PT, JSON.stringify({
   kode: p.kode,
   nama: p.nama,
   logo: p.logo || ""
  }));
 }
 function pub(fn, args) {
  return new Promise(function(resolve, reject) {
   google.script.run.withSuccessHandler(function(r) {
    if (!r || typeof r !== "object") return reject(new Error("Respons server tidak dikenali."));
    if (!r.success) {
     const e = new Error(String(r.message || "Terjadi kesalahan.").replace(/^SESI_HABIS:\s*/, ""));
     e.kode = r.kode;
     e.data = r.data;
     if (r.kode === "PERAWATAN") layarPerawatan(r.data && r.data.perawatan);
     return reject(e);
    }
    resolve(r.data);
   }).withFailureHandler(function(e) {
    reject(new Error(e && e.message || "Gagal terhubung ke server. Periksa koneksi internet."));
   })[fn].apply(null, args || []);
  });
 }
 function rpc(fn, args) {
  return new Promise(function(resolve, reject) {
   google.script.run.withSuccessHandler(function(r) {
    if (!r || typeof r !== "object") return reject(new Error("Respons server tidak dikenali."));
    if (!r.success) {
     tanganiKode(r);
     const e = new Error(String(r.message || "Terjadi kesalahan.").replace(/^SESI_HABIS:\s*/, ""));
     e.kode = r.kode;
     e.data = r.data;
     return reject(e);
    }
    resolve(r.data);
   }).withFailureHandler(function(e) {
    reject(new Error(e && e.message || "Gagal terhubung ke server. Periksa koneksi internet."));
   }).mtCall(ST.token, fn, args || []);
  });
 }
 function tanganiKode(r) {
  if (!r) return false;
  if (r.kode === "SESI_HABIS") {
   const pesan = String(r.message || "").replace(/^SESI_HABIS:\s*/, "");
   hapusSesi();
   resetUi();
   masuk({
    pesan: pesan || "Sesi berakhir, silakan masuk kembali."
   });
   return true;
  }
  if (r.kode === "PERAWATAN") {
   layarPerawatan(r.data && r.data.perawatan);
   return true;
  }
  if (r.kode === "DUKUNGAN_HABIS") {
   showToast("warning", r.message);
   resetUi();
   ownerBoot();
   return true;
  }
  return false;
 }
 function busy(btn, on, label) {
  if (!btn) return;
  if (on) {
   btn.dataset.mtHtml = btn.innerHTML;
   btn.disabled = true;
   btn.innerHTML = '<span class="spinner-border spinner-border-sm"></span> ' + esc(label || "Memproses…");
  } else {
   btn.disabled = false;
   if (btn.dataset.mtHtml) btn.innerHTML = btn.dataset.mtHtml;
  }
 }
 function errBox(msg, retryId) {
  return '<div class="card-panel" style="text-align:center;padding:24px"><i class="bi bi-exclamation-octagon" style="font-size:28px;color:var(--error)"></i>' + '<div class="fw-600" style="margin:6px 0">Gagal memuat data</div><div class="mt-muted" style="font-size:13px">' + esc(msg) + "</div>" + (retryId ? '<button class="btn-outline-custom" id="' + retryId + '" data-mt-bebas="1" style="margin-top:12px"><i class="bi bi-arrow-repeat"></i> Coba Lagi</button>' : "") + "</div>";
 }
 function loading(msg) {
  return '<div class="card-panel" style="padding:28px;text-align:center"><div class="spinner-border spinner-border-sm"></div> <span class="mt-muted">' + esc(msg || "Memuat…") + "</span></div>";
 }
 function statusKelas(st) {
  return {
   AKTIF: "aktif",
   TERVERIFIKASI: "aktif",
   GRATIS: "gratis",
   MENUNGGU_VERIFIKASI: "menunggu",
   MENUNGGU_PERSETUJUAN: "menunggu",
   MENUNGGU_PEMBAYARAN: "menunggu",
   MENUNGGU_PENAWARAN: "menunggu",
   MENUNGGU: "menunggu",
   BELUM_BAYAR: "menunggu",
   MASA_TENGGANG: "tenggang",
   HANYA_LIHAT: "hanyalihat",
   DITOLAK: "ditolak",
   DITOLAK_DAFTAR: "ditolak",
   GAGAL_DISIAPKAN: "ditolak",
   NONAKTIF: "nonaktif",
   DIHAPUS: "dihapus",
   DIBATALKAN: "nonaktif"
  }[st] || "gratis";
 }
 const LABEL_BAYAR = {
  BELUM_BAYAR: "Belum dibayar",
  MENUNGGU: "Menunggu verifikasi",
  TERVERIFIKASI: "Terverifikasi",
  DITOLAK: "Ditolak",
  DIBATALKAN: "Dibatalkan"
 };
 const LABEL_JENIS = {
  DAFTAR: "Pendaftaran",
  PERPANJANG: "Perpanjang",
  UPGRADE: "Naik tingkat"
 };
 function lencana(st, label) {
  return '<span class="mt-status mt-status--' + statusKelas(st) + '">' + esc(label || st) + "</span>";
 }
 function inisial(n) {
  return String(n || "?").replace(/^(PT|CV|UD)\.?\s+/i, "").split(/\s+/).filter(Boolean).slice(0, 2).map(function(w) {
   return w[0];
  }).join("").toUpperCase() || "?";
 }
 function logoHtml(p) {
  return p && p.logo ? '<img src="' + esc(p.logo) + '" alt="">' : esc(inisial(p && p.nama));
 }
 function salin(teks, btn) {
  const ok = function() {
   if (btn) {
    btn.classList.add("is-copied");
    const h = btn.innerHTML;
    btn.innerHTML = '<i class="bi bi-check2"></i> Tersalin';
    setTimeout(function() {
     btn.classList.remove("is-copied");
     btn.innerHTML = h;
    }, 1500);
   }
  };
  try {
   navigator.clipboard.writeText(String(teks)).then(ok, function() {
    fallback();
   });
  } catch (e) {
   fallback();
  }
  function fallback() {
   const t = document.createElement("textarea");
   t.value = String(teks);
   document.body.appendChild(t);
   t.select();
   try {
    document.execCommand("copy");
    ok();
   } catch (x) {}
   t.remove();
  }
 }
 function pasangSalin(root) {
  (root || document).querySelectorAll("[data-copy]").forEach(function(b) {
   b.onclick = function(e) {
    e.preventDefault();
    salin(b.dataset.copy, b);
   };
  });
 }
 function bacaFile(file, jenis) {
  return new Promise(function(resolve, reject) {
   if (!file) return reject(new Error("File belum dipilih."));
   const okTipe = jenis === "gambar" ? /^image\/(jpeg|png)$/.test(file.type) : /^(image\/(jpeg|png)|application\/pdf)$/.test(file.type);
   if (!okTipe) return reject(new Error(jenis === "gambar" ? "Gunakan gambar JPG atau PNG." : "Gunakan file JPG, PNG, atau PDF."));
   if (file.size > 2 * 1024 * 1024) return reject(new Error("Ukuran file maksimal 2 MB."));
   const r = new FileReader;
   r.onload = function() {
    resolve({
     base64: String(r.result).split(",")[1],
     name: file.name,
     mime: file.type,
     dataUrl: r.result
    });
   };
   r.onerror = function() {
    reject(new Error("File tidak bisa dibaca."));
   };
   r.readAsDataURL(file);
  });
 }
 function unduhBase64(b64, nama, mime) {
  const bin = atob(b64), arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  const url = URL.createObjectURL(new Blob([ arr ], {
   type: mime || "application/octet-stream"
  }));
  const a = document.createElement("a");
  a.href = url;
  a.download = nama || "file";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(function() {
   URL.revokeObjectURL(url);
  }, 4e3);
 }
 function eksporXlsx(nama, baris) {
  if (typeof XLSX === "undefined") {
   showToast("error", "Pustaka Excel belum termuat. Periksa koneksi lalu coba lagi.");
   return;
  }
  const ws = XLSX.utils.json_to_sheet(baris), wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Data");
  XLSX.writeFile(wb, nama);
 }
 function mataPassword(root) {
  (root || document).querySelectorAll("[data-mata]").forEach(function(b) {
   b.onclick = function(e) {
    e.preventDefault();
    const i = $(b.dataset.mata);
    if (!i) return;
    i.type = i.type === "password" ? "text" : "password";
    b.innerHTML = '<i class="bi bi-eye' + (i.type === "password" ? "" : "-slash") + '"></i>';
   };
  });
 }
 function fieldPass(id, label, ph, auto) {
  return '<div class="field-group"><label class="field-label" for="' + id + '">' + label + ' <span class="req">*</span></label>' + '<div style="position:relative"><input class="field-input" id="' + id + '" type="password" autocomplete="' + (auto || "current-password") + '" placeholder="' + (ph || "") + '" style="padding-right:44px">' + '<button type="button" class="btn-icon" data-mata="' + id + '" aria-label="Lihat/sembunyikan" style="position:absolute;right:4px;top:50%;transform:translateY(-50%);height:36px;width:36px"><i class="bi bi-eye"></i></button></div></div>';
 }
 function aturanPassword(inputId, listId) {
  const i = $(inputId), l = $(listId);
  if (!i || !l) return;
  const cek = function() {
   const v = i.value;
   l.querySelector("[data-r=len]").classList.toggle("ok", v.length >= 8);
   l.querySelector("[data-r=mix]").classList.toggle("ok", /[A-Za-z]/.test(v) && /[0-9]/.test(v));
  };
  i.addEventListener("input", cek);
  cek();
 }
 const HTML_ATURAN_PW = function(id) {
  return '<ul class="prx-rules" id="' + id + '" style="margin:-6px 0 12px"><li data-r="len">Minimal 8 karakter</li><li data-r="mix">Berisi huruf dan angka</li></ul>';
 };
 function pasangOtp(el, onLengkap) {
  const ins = Array.prototype.slice.call(el.querySelectorAll("input"));
  const nilai = function() {
   return ins.map(function(x) {
    return x.value;
   }).join("");
  };
  ins.forEach(function(inp, i) {
   inp.addEventListener("input", function() {
    inp.value = inp.value.replace(/\D/g, "").slice(-1);
    if (inp.value && i < ins.length - 1) ins[i + 1].focus();
    if (nilai().length === 6) onLengkap(nilai());
   });
   inp.addEventListener("keydown", function(e) {
    if (e.key === "Backspace" && !inp.value && i > 0) ins[i - 1].focus();
   });
   inp.addEventListener("paste", function(e) {
    const t = ((e.clipboardData || window.clipboardData).getData("text") || "").replace(/\D/g, "").slice(0, 6);
    if (!t) return;
    e.preventDefault();
    ins.forEach(function(x, j) {
     x.value = t[j] || "";
    });
    if (t.length === 6) onLengkap(t); else ins[t.length].focus();
   });
  });
  setTimeout(function() {
   if (!el.contains(document.activeElement)) ins[0].focus();
  }, 50);
  return {
   nilai: nilai,
   kosongkan: function() {
    ins.forEach(function(x) {
     x.value = "";
     x.classList.add("is-error");
    });
    setTimeout(function() {
     ins.forEach(function(x) {
      x.classList.remove("is-error");
     });
    }, 900);
    ins[0].focus();
   }
  };
 }
 const HTML_OTP = '<div class="mt-otp">' + [ 1, 2, 3, 4, 5, 6 ].map(function(n) {
  return '<input inputmode="numeric" autocomplete="one-time-code" maxlength="1" aria-label="Digit ' + n + '">';
 }).join("") + "</div>";
 function hitungMundur(el, detik, onSelesai) {
  let s = detik;
  el.dataset.aktif = "0";
  const tik = function() {
   if (!document.body.contains(el)) return;
   if (s <= 0) {
    el.textContent = "Kirim ulang kode";
    el.dataset.aktif = "1";
    el.style.pointerEvents = "";
    if (onSelesai) onSelesai();
    return;
   }
   el.textContent = "Kirim ulang (" + Math.floor(s / 60) + ":" + ("0" + s % 60).slice(-2) + ")";
   el.style.pointerEvents = "none";
   s--;
   setTimeout(tik, 1e3);
  };
  tik();
 }
 function sembunyikanShell() {
  [ "view-admin-shell", "view-employee-shell", "view-owner-shell" ].forEach(function(id) {
   const e = $(id);
   if (e) e.classList.add("d-none");
  });
  const b = $("mtBannerHost");
  if (b) b.innerHTML = "";
 }
 function tampilPublik(html) {
  sembunyikanShell();
  const r = $("view-login");
  r.className = "mt-root";
  r.innerHTML = html;
  window.scrollTo(0, 0);
  mataPassword(r);
  pasangSalin(r);
  r.querySelectorAll("[data-go]").forEach(function(a) {
   a.addEventListener("click", function(e) {
    e.preventDefault();
    const g = a.dataset.go;
    ({
     beranda: beranda,
     masuk: masuk,
     daftar: daftarPaket,
     owner: ownerMasuk,
     akun: akunKode,
     privasi: function() {
      kebijakan("privasi");
     },
     syarat: function() {
      kebijakan("syarat");
     }
    })[g]();
   });
  });
  return r;
 }
 const BRAND = '<div class="mt-brand"><span class="mt-brand-mark"><i class="bi bi-journal-check"></i></span>Jurnal HRD</div>';
 function navPublik(tombol) {
  return '<nav class="mt-public-nav"><a href="#" data-go="beranda" style="color:inherit">' + BRAND + '</a><span class="mt-spacer"></span>' + (tombol || "") + "</nav>";
 }
 const FOOTER = '<footer class="mt-public-footer"><span>© ' + (new Date).getFullYear() + ' Jurnal HRD</span><span class="mt-row">' + '<a href="#" data-go="privasi">Kebijakan Privasi</a><a href="#" data-go="syarat">Syarat Layanan</a><a href="#" data-go="owner">Masuk sebagai Owner</a></span></footer>';
 function layarMemuat(teks) {
  tampilPublik('<div class="mt-public" style="align-items:center;justify-content:center"><div style="text-align:center">' + '<span class="mt-brand-mark" style="margin:0 auto 14px;width:52px;height:52px;font-size:24px"><i class="bi bi-journal-check"></i></span>' + '<div class="spinner-border spinner-border-sm"></div> <span class="mt-muted">' + esc(teks || "Membuka Jurnal HRD…") + "</span></div></div>");
 }
 function beranda() {
  tampilPublik('<div class="mt-public">' + navPublik('<a href="#" class="btn-outline-custom" data-go="masuk">Masuk</a><a href="#" class="btn-primary-custom" data-go="daftar">Daftar</a>') + '<div class="mt-hero"><div>' + '<span class="badge-pill badge-info" style="margin-bottom:14px">Untuk HRD perusahaan Indonesia</span>' + "<h1>Kelola HRD, absensi & payroll <em>dalam satu aplikasi</em></h1>" + "<p>Data karyawan, absensi selfie, cuti, lembur, surat, hingga hitung gaji lengkap BPJS & PPh 21. Setiap perusahaan punya lemari data sendiri yang terpisah.</p>" + '<div class="mt-hero-cta"><a href="#" class="btn-primary-custom" data-go="daftar"><i class="bi bi-rocket-takeoff"></i> Coba Gratis 1 Bulan</a>' + '<a href="#" class="btn-outline-custom" data-go="masuk"><i class="bi bi-box-arrow-in-right"></i> Masuk</a></div>' + '<p class="mt-muted" style="font-size:13px;margin:14px 0 0">Gratis 1 bulan untuk maksimal 10 karyawan · tanpa kartu kredit</p></div>' + '<div class="card-panel" style="padding:20px"><div class="mt-kpi-grid" style="grid-template-columns:1fr 1fr">' + '<div class="mt-kpi mt-kpi--success"><div class="mt-kpi-head"><span class="mt-kpi-label">Absensi</span><span class="mt-kpi-icon"><i class="bi bi-person-check"></i></span></div><div class="mt-kpi-value" style="font-size:22px">Selfie + lokasi</div><div class="mt-kpi-sub">dari HP karyawan</div></div>' + '<div class="mt-kpi"><div class="mt-kpi-head"><span class="mt-kpi-label">Payroll</span><span class="mt-kpi-icon"><i class="bi bi-cash-stack"></i></span></div><div class="mt-kpi-value" style="font-size:22px">BPJS & PPh 21</div><div class="mt-kpi-sub">approval berjenjang</div></div>' + '</div><p class="mt-muted" style="font-size:12px;margin:12px 0 0">Gambaran fitur</p></div></div>' + '<div class="mt-feature-grid">' + '<div class="mt-feature"><i class="bi bi-shield-lock"></i><h3>Data terpisah per perusahaan</h3><p>Setiap perusahaan punya spreadsheet & folder sendiri di Google Drive pengelola. Password disimpan dalam bentuk acak (hash).</p></div>' + '<div class="mt-feature"><i class="bi bi-calculator"></i><h3>Payroll lengkap</h3><p>BPJS, PPh 21 TER, lembur, approval berjenjang, file transfer bank, dan slip gaji.</p></div>' + '<div class="mt-feature"><i class="bi bi-phone"></i><h3>Karyawan cukup pakai HP</h3><p>Absensi selfie dengan lokasi dalam radius area kerja, cuti, lembur, dan slip gaji.</p></div>' + "</div>" + FOOTER + "</div>");
 }
 function masuk(opt) {
  opt = opt || {};
  const simpan = perusahaanTersimpan();
  let kodeUrl = String(CFG.kode || "").toUpperCase();
  let pakaiKartu = !!simpan && (!kodeUrl || kodeUrl === simpan.kode) && !opt.gantiPerusahaan;
  const r = tampilPublik('<div class="mt-auth"><aside class="mt-auth-brand">' + BRAND.replace('mt-brand"', 'mt-brand" style="color:#fff"') + "<div><h2>Selamat datang</h2><p>Satu pintu masuk untuk Admin, Staf HR, pejabat, dan karyawan. Aplikasi otomatis membuka data perusahaan Anda.</p><ul>" + '<li><i class="bi bi-check-circle-fill"></i> Kode perusahaan cukup diisi sekali di tiap perangkat</li>' + '<li><i class="bi bi-check-circle-fill"></i> Staf memakai password, karyawan memakai PIN 6 digit</li>' + '<li><i class="bi bi-check-circle-fill"></i> Terkunci 15 menit setelah 5 kali salah</li></ul></div>' + '<small style="color:#64748B">© ' + (new Date).getFullYear() + " Jurnal HRD</small></aside>" + '<div class="mt-auth-form"><div class="mt-auth-box">' + '<div class="mt-between" style="margin-bottom:4px"><h1>Masuk</h1><a href="#" data-go="beranda" class="mt-muted" style="font-size:13px"><i class="bi bi-arrow-left"></i> Beranda</a></div>' + '<div id="mtLgPerusahaan"></div>' + '<form id="mtLgForm" novalidate>' + '<div class="field-group"><label class="field-label" for="mtLgUser">No. Reg atau Email <span class="req">*</span></label><input class="field-input" id="mtLgUser" autocomplete="username" placeholder="Contoh: 1001 atau nama@perusahaan.co.id"></div>' + fieldPass("mtLgPass", "PIN / Password", "••••••") + '<div id="mtLgErr" class="field-error d-none" style="margin:-6px 0 12px"></div>' + '<div id="mtLgExtra"></div>' + '<button class="btn-primary-custom btn-full" id="mtLgBtn" type="submit" style="height:44px"><i class="bi bi-box-arrow-in-right"></i> Masuk</button></form>' + '<div class="mt-auth-links"><a href="#" data-go="akun">Lupa password / Aktivasi akun</a><a href="#" data-go="daftar">Daftarkan perusahaan</a></div>' + '<p class="mt-muted" style="font-size:12px;margin:12px 0 0">Karyawan: login pertama memakai tanggal lahir (DDMMYYYY) sebagai PIN, lalu wajib membuat PIN baru. Lupa PIN? Hubungi HR.</p>' + '<a href="#" class="mt-owner-link" data-go="owner">Masuk sebagai Owner</a></div></div></div>');
  const host = $("mtLgPerusahaan");
  function renderKode() {
   host.innerHTML = '<p class="mt-sub">Login pertama di perangkat ini? Masukkan kode perusahaan dari HR.</p>' + '<div class="field-group"><label class="field-label" for="mtLgKode">Kode Perusahaan <span class="req">*</span></label>' + '<input class="field-input mono" id="mtLgKode" maxlength="6" autocomplete="off" placeholder="6 karakter" style="text-transform:uppercase;letter-spacing:.12em" value="' + esc(kodeUrl) + '">' + '<div id="mtLgKodeInfo" class="mt-muted" style="font-size:12px;margin-top:6px"></div></div>';
   const k = $("mtLgKode");
   k.addEventListener("input", function() {
    k.value = k.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
    if (k.value.length === 6) cekKode(k.value); else $("mtLgKodeInfo").textContent = "";
   });
   if (kodeUrl.length === 6) cekKode(kodeUrl);
  }
  function cekKode(kode) {
   const info = $("mtLgKodeInfo");
   info.innerHTML = '<span class="spinner-border spinner-border-sm"></span> Memeriksa kode…';
   pub("mtInfoPublik", [ kode ]).then(function(d) {
    if (!$("mtLgKodeInfo")) return;
    if (d.perusahaan) info.innerHTML = '<i class="bi bi-check-circle-fill" style="color:var(--success)"></i> ' + esc(d.perusahaan.nama);
   }).catch(function(e) {
    if ($("mtLgKodeInfo")) info.innerHTML = '<span style="color:var(--error)"><i class="bi bi-x-circle"></i> ' + esc(e.message) + "</span>";
   });
  }
  function renderKartu(p) {
   host.innerHTML = '<p class="mt-sub">Masuk ke perusahaan Anda.</p><div class="mt-company-card"><div class="mt-company-logo">' + logoHtml(p) + "</div>" + '<div><div class="mt-company-name">' + esc(p.nama) + '</div><div class="mt-company-meta"><span class="mt-code">' + esc(p.kode) + "</span></div></div>" + '<a href="#" class="mt-switch-link" id="mtLgGanti">Ganti perusahaan</a></div>';
   $("mtLgGanti").onclick = function(e) {
    e.preventDefault();
    pakaiKartu = false;
    kodeUrl = "";
    renderKode();
   };
  }
  if (pakaiKartu) renderKartu(simpan); else renderKode();
  if (opt.pesan) {
   $("mtLgErr").textContent = opt.pesan;
   $("mtLgErr").classList.remove("d-none");
  }
  $("mtLgForm").addEventListener("submit", function(e) {
   e.preventDefault();
   const err = $("mtLgErr");
   err.classList.add("d-none");
   $("mtLgExtra").innerHTML = "";
   const kode = pakaiKartu ? simpan.kode : String(($("mtLgKode") || {}).value || "").trim().toUpperCase();
   const login = $("mtLgUser").value.trim(), rahasia = $("mtLgPass").value;
   const salah = function(m) {
    err.textContent = m;
    err.classList.remove("d-none");
   };
   if (kode.length !== 6) return salah("Isi Kode Perusahaan (6 karakter).");
   if (!login || !rahasia) return salah("Isi No. Reg/Email dan PIN/Password.");
   const btn = $("mtLgBtn");
   busy(btn, true, "Memeriksa…");
   pub("mtLogin", [ {
    kode: kode,
    login: login,
    rahasia: rahasia,
    perangkat: perangkat()
   } ]).then(function(d) {
    simpanPerusahaan(d.perusahaan);
    simpanSesi(d.token, d.user.role === "Karyawan" ? "KARYAWAN" : "STAF");
    if (d.payrollSlipToken && d.user.employeeId) SS.set("prx_slip_v1", JSON.stringify({
     empId: String(d.user.employeeId).trim(),
     token: d.payrollSlipToken
    }));
    if (d.mustChangePin) return pinBaruWajib(d, rahasia);
    layarMemuat();
    bootPengguna();
   }).catch(function(ex) {
    busy(btn, false);
    $("mtLgPass").value = "";
    salah(ex.message);
    if (ex.kode === "PERLU_AKTIVASI") {
     $("mtLgExtra").innerHTML = '<div class="mt-callout" style="margin-bottom:12px"><i class="bi bi-key"></i><div>Buat password Anda lewat kode yang dikirim ke email ' + esc(ex.data && ex.data.email || "") + '.<br><a href="#" id="mtLgAktivasi" style="font-weight:600">Aktivasi akun sekarang →</a></div></div>';
     $("mtLgAktivasi").onclick = function(x) {
      x.preventDefault();
      akunKode({
       kode: kode,
       email: login
      });
     };
    }
   });
  });
  setTimeout(function() {
   const f = pakaiKartu ? $("mtLgUser") : $("mtLgKode");
   if (f && !f.value) f.focus(); else $("mtLgUser").focus();
  }, 60);
 }
 function pinBaruWajib(d, pinLama) {
  tampilPublik('<div class="mt-public" style="align-items:center;justify-content:center;padding:24px"><div class="mt-auth-box">' + '<h1>Buat PIN baru</h1><p class="mt-sub">Halo ' + esc(d.user.nama) + ", ini login pertama Anda. Buat PIN 6 digit untuk masuk berikutnya.</p>" + '<div class="field-group"><label class="field-label" for="mtPin1">PIN baru (6 digit)</label><input class="field-input mono" id="mtPin1" type="password" inputmode="numeric" maxlength="6"></div>' + '<div class="field-group"><label class="field-label" for="mtPin2">Ulangi PIN baru</label><input class="field-input mono" id="mtPin2" type="password" inputmode="numeric" maxlength="6"></div>' + '<ul class="prx-rules" id="mtPinRules"><li data-r="len">Tepat 6 digit angka</li><li data-r="seq">Bukan angka berurutan (123456 / 654321)</li><li data-r="same">Bukan angka kembar (111111)</li><li data-r="match">PIN baru dan ulangan cocok</li></ul>' + '<div id="mtPinErr" class="field-error d-none"></div>' + '<button class="btn-primary-custom btn-full" id="mtPinBtn" style="height:44px">Simpan PIN & Masuk</button></div></div>');
  const a = $("mtPin1"), b = $("mtPin2");
  function cek() {
   const p = a.value, q = b.value;
   const r = {
    len: /^\d{6}$/.test(p),
    seq: p.length === 6 && "0123456789".indexOf(p) < 0 && "9876543210".indexOf(p) < 0,
    same: p.length === 6 && !/^(\d)\1{5}$/.test(p),
    match: p.length === 6 && p === q
   };
   document.querySelectorAll("#mtPinRules li").forEach(function(li) {
    li.classList.toggle("ok", !!r[li.dataset.r]);
   });
   return Object.keys(r).every(function(k) {
    return r[k];
   });
  }
  [ a, b ].forEach(function(i) {
   i.addEventListener("input", function() {
    i.value = i.value.replace(/\D/g, "");
    cek();
   });
  });
  a.focus();
  $("mtPinBtn").onclick = function() {
   const e = $("mtPinErr");
   e.classList.add("d-none");
   if (!cek()) {
    e.textContent = "Lengkapi semua syarat PIN.";
    e.classList.remove("d-none");
    return;
   }
   const btn = this;
   busy(btn, true, "Menyimpan…");
   rpc("payrollGantiPin", [ d.payrollSlipToken, pinLama, a.value ]).then(function() {
    showToast("success", "PIN baru tersimpan.");
    layarMemuat();
    bootPengguna();
   }).catch(function(x) {
    busy(btn, false);
    e.textContent = x.message;
    e.classList.remove("d-none");
   });
  };
 }
 function akunKode(pre) {
  pre = pre || {};
  const simpan = perusahaanTersimpan();
  const kodeAwal = pre.kode || simpan && simpan.kode || String(CFG.kode || "");
  tampilPublik('<div class="mt-public" style="align-items:center;justify-content:center;padding:24px"><div class="mt-auth-box" id="mtAkBox">' + '<div class="mt-between"><h1>Aktivasi / Reset Password</h1></div>' + '<p class="mt-sub">Untuk Admin & staf yang memakai email. Kode 6 digit dikirim ke email yang terdaftar di data perusahaan.</p>' + '<div class="field-group"><label class="field-label" for="mtAkKode">Kode Perusahaan</label><input class="field-input mono" id="mtAkKode" maxlength="6" value="' + esc(kodeAwal) + '" style="text-transform:uppercase;letter-spacing:.12em"></div>' + '<div class="field-group"><label class="field-label" for="mtAkEmail">Email</label><input class="field-input" id="mtAkEmail" type="email" autocomplete="email" value="' + esc(pre.email && pre.email.indexOf("@") > 0 ? pre.email : "") + '"></div>' + '<div id="mtAkErr" class="field-error d-none"></div>' + '<button class="btn-primary-custom btn-full" id="mtAkBtn" style="height:44px">Kirim Kode</button>' + '<div class="mt-auth-links"><a href="#" data-go="masuk"><i class="bi bi-arrow-left"></i> Kembali ke Masuk</a></div>' + '<p class="mt-muted" style="font-size:12px;margin-top:12px">Karyawan yang memakai PIN: minta HR mereset PIN Anda.</p></div></div>');
  $("mtAkKode").addEventListener("input", function() {
   this.value = this.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
  });
  $("mtAkBtn").onclick = function() {
   const e = $("mtAkErr");
   e.classList.add("d-none");
   const kode = $("mtAkKode").value, email = $("mtAkEmail").value.trim();
   if (kode.length !== 6 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    e.textContent = "Isi kode perusahaan dan email yang valid.";
    e.classList.remove("d-none");
    return;
   }
   const btn = this;
   busy(btn, true, "Mengirim…");
   pub("mtMintaKodeAkun", [ {
    kode: kode,
    login: email
   } ]).then(function(d) {
    if (!d || !d.id) {
     busy(btn, false);
     showToast("info", "Bila email terdaftar sebagai staf, kode sudah dikirim. Periksa email Anda.");
     e.textContent = "Email tidak terdaftar sebagai staf di perusahaan ini, atau belum memiliki email di Data Karyawan.";
     e.classList.remove("d-none");
     return;
    }
    langkah2(d, kode, email);
   }).catch(function(x) {
    busy(btn, false);
    e.textContent = x.message;
    e.classList.remove("d-none");
   });
  };
  function langkah2(d, kode, email) {
   $("mtAkBox").innerHTML = '<h1>Masukkan kode & password baru</h1><p class="mt-sub">Kode dikirim ke <b>' + esc(d.email) + "</b>. Berlaku 10 menit.</p>" + HTML_OTP + '<div style="height:16px"></div>' + fieldPass("mtAkP1", "Password baru", "", "new-password") + HTML_ATURAN_PW("mtAkRules") + fieldPass("mtAkP2", "Ulangi password baru", "", "new-password") + '<div id="mtAkErr2" class="field-error d-none"></div><button class="btn-primary-custom btn-full" id="mtAkSimpan" style="height:44px">Simpan Password</button>' + '<p class="mt-muted" style="font-size:13px;margin:14px 0 0;text-align:center"><a href="#" id="mtAkUlang" style="color:var(--primary)"></a></p>';
   mataPassword($("mtAkBox"));
   aturanPassword("mtAkP1", "mtAkRules");
   let idKode = d.id;
   const otp = pasangOtp($("mtAkBox").querySelector(".mt-otp"), function() {
    $("mtAkP1").focus();
   });
   const ul = $("mtAkUlang");
   hitungMundur(ul, 60);
   ul.onclick = function(x) {
    x.preventDefault();
    if (ul.dataset.aktif !== "1") return;
    pub("mtMintaKodeAkun", [ {
     kode: kode,
     login: email
    } ]).then(function(n) {
     if (n && n.id) idKode = n.id;
     showToast("success", "Kode baru dikirim.");
     hitungMundur(ul, 60);
    }).catch(function(y) {
     showToast("error", y.message);
    });
   };
   $("mtAkSimpan").onclick = function() {
    const e2 = $("mtAkErr2");
    e2.classList.add("d-none");
    if (otp.nilai().length !== 6) {
     e2.textContent = "Isi 6 digit kode.";
     e2.classList.remove("d-none");
     return;
    }
    if ($("mtAkP1").value !== $("mtAkP2").value) {
     e2.textContent = "Ulangan password tidak cocok.";
     e2.classList.remove("d-none");
     return;
    }
    const btn = this;
    busy(btn, true, "Menyimpan…");
    pub("mtSetPasswordAkun", [ {
     id: idKode,
     otp: otp.nilai(),
     password: $("mtAkP1").value
    } ]).then(function(m) {
     showToast("success", "Password tersimpan. Silakan masuk.");
     CFG.kode = kode;
     masuk();
    }).catch(function(x) {
     busy(btn, false);
     e2.textContent = x.message;
     e2.classList.remove("d-none");
     if (/Kode/.test(x.message)) otp.kosongkan();
    });
   };
  }
 }
 function ownerMasuk() {
  tampilPublik('<div class="mt-public" style="align-items:center;justify-content:center;padding:24px"><div class="mt-auth-box" id="mtOwBox">' + '<div style="text-align:center;margin-bottom:12px"><span class="mt-brand-mark" style="margin:0 auto;width:48px;height:48px;font-size:22px;background:#0F172A"><i class="bi bi-shield-lock"></i></span></div>' + '<h1 style="text-align:center">Masuk Owner</h1><p class="mt-sub" style="text-align:center">Pengelola aplikasi Jurnal HRD. Setelah password benar, kode dikirim ke email Owner.</p>' + '<div class="field-group"><label class="field-label" for="mtOwEmail">Email Owner</label><input class="field-input" id="mtOwEmail" type="email" autocomplete="username"></div>' + fieldPass("mtOwPass", "Password") + '<div id="mtOwErr" class="field-error d-none"></div>' + '<button class="btn-primary-custom btn-full" id="mtOwBtn" style="height:44px">Lanjut</button>' + '<div class="mt-auth-links"><a href="#" data-go="masuk"><i class="bi bi-arrow-left"></i> Masuk perusahaan</a><a href="#" data-go="beranda">Beranda</a></div></div></div>');
  const go = function() {
   const e = $("mtOwErr");
   e.classList.add("d-none");
   const btn = $("mtOwBtn");
   busy(btn, true, "Memeriksa…");
   pub("mtOwnerLogin", [ $("mtOwEmail").value.trim(), $("mtOwPass").value ]).then(function(d) {
    $("mtOwBox").innerHTML = '<div style="text-align:center"><div class="mt-feature" style="border:0;box-shadow:none;padding:0"><i class="bi bi-envelope-check"></i></div>' + '<h1>Masukkan kode verifikasi</h1><p class="mt-sub">Kode 6 digit dikirim ke <b>' + esc(d.email) + "</b>. Berlaku 10 menit.</p>" + HTML_OTP + '<div id="mtOwErr2" class="field-error d-none" style="margin-top:12px"></div><button class="btn-primary-custom btn-full" id="mtOwVer" style="height:44px;margin-top:20px">Verifikasi</button>' + '<p class="mt-muted" style="font-size:13px;margin:14px 0 0"><a href="#" data-go="owner" id="mtOwUlang" style="color:var(--primary)">Ulangi dari awal</a></p></div>';
    $("mtOwUlang").onclick = function(x) {
     x.preventDefault();
     ownerMasuk();
    };
    const kirim = function(kode) {
     const b2 = $("mtOwVer");
     busy(b2, true, "Memverifikasi…");
     pub("mtOwnerVerifikasi", [ d.id, kode, perangkat() ]).then(function(v) {
      simpanSesi(v.token, "OWNER");
      layarMemuat("Membuka Portal Owner…");
      ownerBoot();
     }).catch(function(x) {
      busy(b2, false);
      $("mtOwErr2").textContent = x.message;
      $("mtOwErr2").classList.remove("d-none");
      otp.kosongkan();
     });
    };
    const otp = pasangOtp($("mtOwBox").querySelector(".mt-otp"), kirim);
    $("mtOwVer").onclick = function() {
     if (otp.nilai().length === 6) kirim(otp.nilai());
    };
   }).catch(function(x) {
    busy(btn, false);
    e.textContent = x.message;
    e.classList.remove("d-none");
   });
  };
  $("mtOwBtn").onclick = go;
  $("mtOwPass").addEventListener("keydown", function(e) {
   if (e.key === "Enter") go();
  });
 }
 function layarPerawatan(p) {
  p = p || {};
  const selesai = p.selesai ? String(p.selesai) : "";
  tampilPublik('<div class="mt-maint"><div class="mt-maint-card"><div class="mt-maint-icon"><i class="bi bi-tools"></i></div>' + '<span class="mt-maint-tag">Perawatan</span><h1>' + esc(p.judul || "Jurnal HRD sedang diperbarui") + "</h1>" + "<p>" + esc(p.pesan || "Kami sedang meningkatkan aplikasi. Data Anda aman.") + "</p>" + (selesai ? '<div class="mt-maint-eta"><small>Perkiraan selesai</small><strong>' + esc(selesai.replace("T", " ")) + ' WIB</strong><div class="mt-maint-countdown" id="mtMaintCd"></div></div>' : "") + '<div style="margin-top:20px;display:flex;gap:10px;justify-content:center;flex-wrap:wrap"><button class="btn-primary-custom" id="mtMaintReload"><i class="bi bi-arrow-repeat"></i> Coba Lagi</button>' + '<a href="#" class="btn-outline-custom" data-go="owner" style="background:transparent;color:#CBD5E1;border-color:rgba(255,255,255,.2)">Masuk Owner</a></div></div></div>');
  $("mtMaintReload").onclick = function() {
   mulai();
  };
  if (selesai) {
   const t = new Date(selesai.replace(" ", "T") + (selesai.length <= 16 ? ":00" : "") + "+07:00");
   const tik = function() {
    const el = $("mtMaintCd");
    if (!el) return;
    const m = Math.round((t - Date.now()) / 6e4);
    el.textContent = isNaN(m) ? "" : m > 2880 ? "Sekitar " + Math.round(m / 1440) + " hari lagi" : m > 0 ? "Sekitar " + (m >= 60 ? Math.floor(m / 60) + " jam " : "") + m % 60 + " menit lagi" : "Hampir selesai, muat ulang sebentar lagi";
    setTimeout(tik, 6e4);
   };
   tik();
  }
 }
 function mdSeksi(teks) {
  const lines = String(teks || "").split(/\n/);
  let judul = "", seksi = [], cur = null;
  lines.forEach(function(l) {
   if (/^##\s/.test(l) && !/^###/.test(l)) {
    judul = l.replace(/^##\s*/, "");
    return;
   }
   if (/^###\s/.test(l)) {
    cur = {
     h: l.replace(/^###\s*/, ""),
     p: []
    };
    seksi.push(cur);
    return;
   }
   if (!l.trim()) return;
   if (!cur) {
    cur = {
     h: "",
     p: []
    };
    seksi.push(cur);
   }
   cur.p.push(l);
  });
  return {
   judul: judul,
   seksi: seksi
  };
 }
 function htmlKebijakan(teks) {
  const d = mdSeksi(teks);
  let n = 0;
  return (d.judul ? '<h2 style="font-size:22px;margin:0 0 12px">' + esc(d.judul) + "</h2>" : "") + d.seksi.map(function(s) {
   if (!s.h) return '<div class="mt-callout mt-callout--warn" style="margin-bottom:12px"><i class="bi bi-info-circle"></i><div>' + s.p.map(esc).join("<br>") + "</div></div>";
   n++;
   return '<details class="mt-acc"' + (n === 1 ? " open" : "") + '><summary><span class="mt-acc-no">' + ("0" + n).slice(-2) + "</span>" + esc(s.h.replace(/^\d+\.\s*/, "")) + '</summary><div class="mt-acc-body">' + s.p.map(function(p) {
    return "<p>" + esc(p) + "</p>";
   }).join("") + "</div></details>";
  }).join("");
 }
 function kebijakan(tab) {
  tampilPublik('<div class="mt-public">' + navPublik('<a href="#" class="btn-outline-custom" data-go="masuk">Masuk</a>') + '<div class="mt-legal"><div class="mt-legal-tabs"><button class="btn-outline-custom" data-kb="privasi">Kebijakan Privasi</button><button class="btn-outline-custom" data-kb="syarat">Syarat Layanan</button></div><div id="mtKbIsi">' + loading() + "</div></div>" + FOOTER + "</div>");
  pub("mtKebijakan", []).then(function(d) {
   const tampil = function(t) {
    document.querySelectorAll("[data-kb]").forEach(function(b) {
     b.className = b.dataset.kb === t ? "btn-primary-custom" : "btn-outline-custom";
    });
    $("mtKbIsi").innerHTML = htmlKebijakan(t === "syarat" ? d.syarat : d.privasi) + '<p class="mt-muted" style="font-size:12px;margin-top:16px">Versi ' + esc(t === "syarat" ? d.versiSyarat : d.versiPrivasi) + (d.email ? " · Kontak: " + esc(d.email) : "") + "</p>";
   };
   document.querySelectorAll("[data-kb]").forEach(function(b) {
    b.onclick = function() {
     tampil(b.dataset.kb);
    };
   });
   tampil(tab === "syarat" ? "syarat" : "privasi");
  }).catch(function(e) {
   $("mtKbIsi").innerHTML = errBox(e.message);
  });
 }
 function modalKebijakan(tab) {
  openModal(tab === "syarat" ? "Syarat Layanan" : "Kebijakan Privasi", loading(), '<button class="btn-primary-custom" onclick="closeModal()">Tutup</button>');
  pub("mtKebijakan", []).then(function(d) {
   $("modalBody").innerHTML = '<div style="max-height:65vh;overflow:auto">' + htmlKebijakan(tab === "syarat" ? d.syarat : d.privasi) + "</div>";
  }).catch(function(e) {
   $("modalBody").innerHTML = errBox(e.message);
  });
 }
 let TARIF = null;
 function muatTarif() {
  return TARIF ? Promise.resolve(TARIF) : pub("mtInfoTarif", []).then(function(d) {
   TARIF = d;
   return d;
  });
 }
 function daftarPaket() {
  const r = tampilPublik('<div class="mt-public">' + navPublik('<a href="#" class="btn-outline-custom" data-go="masuk">Masuk</a>') + '<div style="max-width:1100px;margin:0 auto;padding:32px 16px 48px;width:100%">' + '<div class="mt-steps" style="max-width:560px;margin:0 auto 28px"><div class="mt-step is-current">1 · Pilih paket</div><div class="mt-step">2 · Data & verifikasi</div><div class="mt-step">3 · Selesai</div></div>' + '<h2 style="text-align:center;font-size:28px;margin:0 0 8px">Pilih cara mulai</h2>' + '<p class="mt-muted" style="text-align:center;margin:0 0 32px">Data Anda tetap utuh saat naik dari Gratis ke Berbayar.</p><div id="mtPaketIsi">' + loading() + "</div></div>" + FOOTER + "</div>");
  muatTarif().then(function(d) {
   const t1 = d.tarif.find(function(x) {
    return x.tingkat === "T1";
   }) || {
    bulanan: 0
   };
   $("mtPaketIsi").innerHTML = '<div class="mt-plan-grid">' + '<div class="mt-plan"><h3>Gratis</h3><p class="mt-muted" style="margin:0">Untuk mencoba semua menu</p>' + '<div class="mt-plan-price">Rp 0 <small>/ ' + esc(d.masaGratis) + " hari</small></div><ul>" + '<li><i class="bi bi-check-circle-fill"></i> Semua menu Jurnal HRD & Payroll</li>' + '<li class="is-limit"><i class="bi bi-exclamation-circle-fill"></i> Maksimal ' + esc(d.batasGratis) + " karyawan aktif</li>" + '<li class="is-limit"><i class="bi bi-exclamation-circle-fill"></i> Perlu persetujuan pengelola · sekali per email & nomor WA</li>' + '<li class="is-limit"><i class="bi bi-exclamation-circle-fill"></i> Setelah habis menjadi Hanya Lihat sampai berlangganan</li></ul>' + '<button class="btn-outline-custom btn-full" id="mtPkGratis">Daftar Gratis</button></div>' + '<div class="mt-plan mt-plan--featured"><span class="mt-plan-ribbon">Langsung aktif</span><h3>Langsung Daftar</h3><p class="mt-muted" style="margin:0">Bayar donasi, langsung dipakai</p>' + '<div class="mt-plan-price">mulai ' + rp(t1.bulanan) + " <small>/ bulan</small></div><ul>" + '<li><i class="bi bi-check-circle-fill"></i> Semua menu, sesuai jumlah karyawan</li><li><i class="bi bi-check-circle-fill"></i> Bulanan (1/3/6 bulan) atau tahunan</li>' + '<li><i class="bi bi-check-circle-fill"></i> Aktif begitu bukti transfer diunggah</li><li><i class="bi bi-check-circle-fill"></i> Kuitansi PDF</li></ul>' + '<button class="btn-primary-custom btn-full" id="mtPkBayar">Langsung Daftar</button></div></div>' + tabelTarifPublik(d);
   $("mtPkGratis").onclick = function() {
    daftarForm("GRATIS");
   };
   $("mtPkBayar").onclick = function() {
    daftarForm("BERBAYAR");
   };
  }).catch(function(e) {
   $("mtPaketIsi").innerHTML = errBox(e.message);
  });
 }
 function tabelTarifPublik(d) {
  return '<div class="card-panel" style="max-width:880px;margin:28px auto 0"><div class="card-panel-header"><h3>Donasi per tingkat</h3><span class="mt-muted" style="font-size:12px">dihitung dari jumlah karyawan aktif</span></div>' + '<div class="table-wrap" style="box-shadow:none"><table class="data-table mt-tier-table"><thead><tr><th>Tingkat</th><th>Karyawan</th><th class="mt-num">Bulanan</th><th class="mt-num">Tahunan</th></tr></thead><tbody>' + d.tarif.filter(function(t) {
   return t.tingkat !== "GRATIS";
  }).map(function(t) {
   return "<tr><td><b>" + esc(t.tingkat) + "</b></td><td>" + (t.tingkat === "T7" ? "&gt; 1.000" : esc(t.min) + " – " + esc(t.max).replace("999999", "∞")) + "</td>" + (t.tingkat === "T7" ? '<td class="mt-num" colspan="2">Nominal khusus (penawaran)</td>' : '<td class="mt-num">' + rp(t.bulanan) + '</td><td class="mt-num">' + rp(t.tahunan) + "</td>") + "</tr>";
  }).join("") + "</tbody></table></div></div>";
 }
 function daftarForm(paket) {
  const gratis = paket === "GRATIS";
  tampilPublik('<div class="mt-public">' + navPublik('<a href="#" class="btn-outline-custom" data-go="masuk">Masuk</a>') + '<div style="max-width:680px;margin:0 auto;padding:32px 16px 48px;width:100%" id="mtDfWrap">' + '<div class="mt-steps"><div class="mt-step is-done">1 · Pilih paket</div><div class="mt-step is-current">2 · Data & verifikasi</div><div class="mt-step">3 · ' + (gratis ? "Persetujuan" : "Pembayaran") + "</div></div>" + '<div class="card-panel"><div class="card-panel-header"><h3>' + (gratis ? "Daftar Paket Gratis" : "Langsung Daftar") + '</h3><a href="#" data-go="daftar" style="font-size:13px;color:var(--primary)">Ganti paket</a></div>' + '<form id="mtDfForm" novalidate>' + '<div class="field-group"><label class="field-label" for="dfNama">Nama perusahaan <span class="req">*</span></label><input class="field-input" id="dfNama" maxlength="100"></div>' + '<div class="field-group"><label class="field-label" for="dfAlamat">Alamat <span class="req">*</span></label><textarea class="field-input" id="dfAlamat" rows="2" maxlength="200"></textarea></div>' + '<div class="mt-match" style="margin-bottom:0"><div class="field-group"><label class="field-label" for="dfKota">Kota</label><input class="field-input" id="dfKota" maxlength="60"></div>' + '<div class="field-group"><label class="field-label" for="dfSektor">Bidang usaha</label><input class="field-input" id="dfSektor" maxlength="60" placeholder="mis. Perkebunan, Retail"></div></div>' + '<div class="mt-match" style="margin-bottom:0"><div class="field-group"><label class="field-label" for="dfPJ">Nama penanggung jawab <span class="req">*</span></label><input class="field-input" id="dfPJ" maxlength="80"></div>' + '<div class="field-group"><label class="field-label" for="dfWA">Nomor WhatsApp <span class="req">*</span></label><input class="field-input" id="dfWA" inputmode="tel" placeholder="0812…"></div></div>' + '<div class="field-group"><label class="field-label" for="dfEmail">Email penanggung jawab <span class="req">*</span></label><input class="field-input" id="dfEmail" type="email" autocomplete="email">' + '<div class="mt-muted" style="font-size:12px;margin-top:4px">Email ini menjadi akun Admin Perusahaan dan tujuan kode verifikasi.</div></div>' + '<div class="field-group"><label class="field-label" for="dfJml">Perkiraan jumlah karyawan aktif <span class="req">*</span></label><input class="field-input" id="dfJml" type="number" min="1" inputmode="numeric"><div id="dfJmlInfo" class="mt-muted" style="font-size:12px;margin-top:4px"></div></div>' + fieldPass("dfPass", "Password Admin", "", "new-password") + HTML_ATURAN_PW("dfRules") + fieldPass("dfPass2", "Ulangi password", "", "new-password") + '<label class="mt-row" style="font-size:13px;margin:6px 0"><input type="checkbox" id="dfPriv"> Saya menyetujui <a href="#" id="dfLinkPriv" style="color:var(--primary)">Kebijakan Privasi</a></label>' + '<label class="mt-row" style="font-size:13px;margin:0 0 12px"><input type="checkbox" id="dfSyarat"> Saya menyetujui <a href="#" id="dfLinkSyarat" style="color:var(--primary)">Syarat Layanan</a></label>' + '<div id="dfErr" class="field-error d-none"></div>' + '<button class="btn-primary-custom btn-full" id="dfBtn" type="submit" style="height:44px">Kirim & Verifikasi Email</button></form></div></div>' + FOOTER + "</div>");
  aturanPassword("dfPass", "dfRules");
  $("dfLinkPriv").onclick = function(e) {
   e.preventDefault();
   modalKebijakan("privasi");
  };
  $("dfLinkSyarat").onclick = function(e) {
   e.preventDefault();
   modalKebijakan("syarat");
  };
  muatTarif().then(function(d) {
   $("dfJml").addEventListener("input", function() {
    const n = Number(this.value) || 0, info = $("dfJmlInfo");
    if (!n) {
     info.textContent = "";
     return;
    }
    if (gratis) {
     info.innerHTML = n > d.batasGratis ? '<span style="color:var(--error)">Paket Gratis maksimal ' + d.batasGratis + " karyawan. Pilih Langsung Daftar.</span>" : "Sesuai batas Paket Gratis.";
     return;
    }
    const t = d.tarif.filter(function(x) {
     return x.tingkat !== "GRATIS";
    }).find(function(x) {
     return n <= x.max;
    }) || {
     tingkat: "T7"
    };
    info.textContent = "Tingkat yang disarankan: " + t.tingkat + (t.tingkat === "T7" ? " (nominal khusus — pengelola akan mengirim penawaran)" : " · " + rp(t.bulanan) + "/bulan");
   });
  }).catch(function() {});
  $("mtDfForm").addEventListener("submit", function(e) {
   e.preventDefault();
   const err = $("dfErr");
   err.classList.add("d-none");
   const salah = function(m) {
    err.textContent = m;
    err.classList.remove("d-none");
   };
   if ($("dfPass").value !== $("dfPass2").value) return salah("Ulangan password tidak cocok.");
   const data = {
    paket: paket,
    namaPerusahaan: $("dfNama").value,
    alamat: $("dfAlamat").value,
    kota: $("dfKota").value,
    sektor: $("dfSektor").value,
    namaPJ: $("dfPJ").value,
    emailPJ: $("dfEmail").value,
    noWA: $("dfWA").value,
    jumlahKaryawan: $("dfJml").value,
    password: $("dfPass").value,
    setujuPrivasi: $("dfPriv").checked,
    setujuSyarat: $("dfSyarat").checked,
    perangkat: perangkat()
   };
   const btn = $("dfBtn");
   busy(btn, true, "Mengirim…");
   pub("mtDaftar", [ data ]).then(function(d) {
    verifikasiDaftar(d, gratis);
   }).catch(function(x) {
    busy(btn, false);
    salah(x.message);
   });
  });
 }
 function verifikasiDaftar(d, gratis) {
  const w = $("mtDfWrap");
  w.innerHTML = '<div class="mt-steps"><div class="mt-step is-done">1 · Pilih paket</div><div class="mt-step is-current">2 · Data & verifikasi</div><div class="mt-step">3 · ' + (gratis ? "Persetujuan" : "Pembayaran") + "</div></div>" + '<div class="mt-auth-box" style="margin:0 auto;text-align:center"><div class="mt-feature" style="border:0;box-shadow:none;padding:0"><i class="bi bi-envelope-check"></i></div>' + '<h1>Masukkan kode verifikasi</h1><p class="mt-sub">Kode 6 digit sudah dikirim ke <b>' + esc(d.email) + "</b>. Berlaku 10 menit.</p>" + HTML_OTP + '<div id="vdErr" class="field-error d-none" style="margin-top:12px"></div><button class="btn-primary-custom btn-full" id="vdBtn" style="height:44px;margin-top:20px">Verifikasi</button>' + '<p class="mt-muted" style="font-size:13px;margin:14px 0 0">Tidak menerima kode? Periksa folder Spam. <a href="#" id="vdUlang" style="color:var(--primary)"></a></p></div>';
  let idKode = d.id;
  const kirim = function(kode) {
   const b = $("vdBtn");
   busy(b, true, "Memverifikasi…");
   pub("mtVerifikasiDaftar", [ idKode, kode ]).then(function(v) {
    LS.set(K_DAFTAR, v.daftarToken);
    statusDaftar(v.daftarToken);
   }).catch(function(x) {
    busy(b, false);
    $("vdErr").textContent = x.message;
    $("vdErr").classList.remove("d-none");
    otp.kosongkan();
   });
  };
  const otp = pasangOtp(w.querySelector(".mt-otp"), kirim);
  $("vdBtn").onclick = function() {
   if (otp.nilai().length === 6) kirim(otp.nilai());
  };
  const ul = $("vdUlang");
  hitungMundur(ul, 60);
  ul.onclick = function(e) {
   e.preventDefault();
   if (ul.dataset.aktif !== "1") return;
   pub("mtKirimUlangKodeDaftar", [ d.daftarId ]).then(function(n) {
    idKode = n.id;
    showToast("success", "Kode baru dikirim.");
    hitungMundur(ul, 60);
   }).catch(function(x) {
    showToast("error", x.message);
   });
  };
 }
 function statusDaftar(token) {
  tampilPublik('<div class="mt-public">' + navPublik('<a href="#" class="btn-outline-custom" data-go="masuk">Masuk</a>') + '<div style="max-width:1100px;margin:0 auto;padding:32px 16px 48px;width:100%" id="mtStWrap">' + loading("Memuat status pendaftaran…") + "</div>" + FOOTER + "</div>");
  pub("mtStatusPendaftaran", [ token ]).then(function(d) {
   const w = $("mtStWrap");
   const langkah = function(n) {
    return '<div class="mt-steps" style="max-width:560px;margin:0 auto 24px"><div class="mt-step is-done">1 · Pilih paket</div><div class="mt-step ' + (n > 2 ? "is-done" : "is-current") + '">2 · Data & verifikasi</div><div class="mt-step ' + (n === 3 ? "is-current" : "") + '">3 · ' + (d.paket === "GRATIS" ? "Persetujuan" : "Pembayaran") + "</div></div>";
   };
   const kartu = function(ikon, warna, judul, isi) {
    return '<div class="mt-auth-box" style="margin:0 auto;max-width:560px;text-align:center"><div style="font-size:40px;color:' + warna + '"><i class="bi ' + ikon + '"></i></div><h1 style="margin:8px 0">' + judul + "</h1>" + isi + "</div>";
   };
   if (d.status === "MENUNGGU_PEMBAYARAN") {
    w.innerHTML = langkah(3) + '<h2 style="font-size:24px;margin:0 0 4px">' + esc(d.nama) + '</h2><p class="mt-muted" style="margin:0 0 20px">Pilih tingkat & periode, transfer, lalu unggah bukti. Akun langsung aktif setelah bukti diunggah.</p><div id="mtBayarHost"></div>';
    komponenBayar($("mtBayarHost"), {
     mode: "daftar",
     token: token,
     tarif: d.tarif,
     metode: d.metode,
     jumlah: d.jumlahKaryawan,
     saran: d.tingkatSaran,
     nominalKhusus: d.nominalKhusus,
     tagihan: d.tagihan && d.tagihan.status === "BELUM_BAYAR" ? d.tagihan : null,
     selesai: function(hasil) {
      if (hasil.kode) {
       simpanPerusahaan({
        kode: hasil.kode,
        nama: d.nama
       });
      }
      statusDaftar(token);
     }
    });
    return;
   }
   if (d.status === "MENUNGGU_PERSETUJUAN") {
    w.innerHTML = langkah(3) + kartu("bi-hourglass-split", "var(--info)", "Menunggu persetujuan", '<p class="mt-sub">Pendaftaran Paket Gratis <b>' + esc(d.nama) + "</b> sudah kami terima. Pengelola akan meninjau dan mengirim email ke <b>" + esc(d.email) + '</b> berisi Kode Perusahaan setelah disetujui.</p><p class="mt-muted" style="font-size:13px">Simpan halaman ini; Anda bisa membukanya lagi dari tautan di perangkat ini.</p>');
    return;
   }
   if (d.status === "MENUNGGU_PENAWARAN") {
    w.innerHTML = langkah(3) + kartu("bi-envelope-paper", "var(--info)", "Menunggu penawaran khusus", '<p class="mt-sub">Perusahaan dengan lebih dari 1.000 karyawan memakai nominal khusus. Pengelola akan mengirim penawaran ke <b>' + esc(d.email) + "</b> beserta tautan pembayaran.</p>");
    return;
   }
   if (d.status === "DITOLAK_DAFTAR") {
    LS.del(K_DAFTAR);
    w.innerHTML = kartu("bi-x-circle", "var(--error)", "Pendaftaran belum disetujui", '<p class="mt-sub">' + esc(d.alasan || "Silakan hubungi pengelola.") + '</p><a href="#" class="btn-primary-custom" data-go="daftar">Daftar dengan Langsung Daftar</a>');
    tampilUlangGo(w);
    return;
   }
   if (d.status === "GAGAL_DISIAPKAN") {
    w.innerHTML = kartu("bi-exclamation-triangle", "var(--warning)", "Sedang disiapkan", '<p class="mt-sub">Bukti pembayaran sudah diterima, tetapi penyiapan data perusahaan belum selesai. Pengelola sudah diberi tahu dan akan menghubungi Anda.</p>');
    return;
   }
   if (d.tagihan && d.tagihan.status === "MENUNGGU" && !d.siap) {
    w.innerHTML = kartu("bi-hourglass-split", "var(--info)", "Menunggu verifikasi", '<p class="mt-sub">Bukti pembayaran sudah diterima dan sedang diverifikasi pengelola.</p>');
    return;
   }
   if (d.siap) {
    LS.del(K_DAFTAR);
    simpanPerusahaan({
     kode: d.kode,
     nama: d.nama
    });
    w.innerHTML = kartu("bi-check-circle-fill", "var(--success)", "Perusahaan siap dipakai", '<p class="mt-sub">' + esc(d.nama) + " · Status: " + lencana(d.status, d.statusLabel) + "</p>" + '<div class="mt-code-lg" style="margin:12px 0">' + esc(d.kode) + '</div><p class="mt-muted" style="font-size:13px">Kode Perusahaan ini dibagikan ke karyawan untuk login pertama. Detail juga dikirim ke email ' + esc(d.email) + ".</p>" + '<button class="btn-primary-custom btn-full" id="stMasuk" style="height:44px"><i class="bi bi-box-arrow-in-right"></i> Masuk sebagai Admin</button>');
    $("stMasuk").onclick = function() {
     CFG.kode = d.kode;
     masuk();
    };
    return;
   }
   w.innerHTML = kartu("bi-info-circle", "var(--info)", esc(d.statusLabel), '<p class="mt-sub">Status pendaftaran: ' + esc(d.statusLabel) + ".</p>");
  }).catch(function(e) {
   $("mtStWrap").innerHTML = errBox(e.message);
  });
 }
 function tampilUlangGo(root) {
  root.querySelectorAll("[data-go]").forEach(function(a) {
   a.onclick = function(e) {
    e.preventDefault();
    ({
     daftar: daftarPaket,
     masuk: masuk,
     beranda: beranda
    })[a.dataset.go]();
   };
  });
 }
 function komponenBayar(host, ctx) {
  const st = {
   periode: "BULANAN",
   bulan: 1,
   tingkat: ctx.saran || "T1",
   tagihan: ctx.tagihan || null,
   hitung: null
  };
  const urut = [ "T1", "T2", "T3", "T4", "T5", "T6", "T7" ];
  const tarif = (ctx.tarif || []).filter(function(t) {
   return t.tingkat !== "GRATIS";
  });
  if (ctx.mode === "upgrade") {
   const i = urut.indexOf(ctx.tingkatSekarang);
   st.tingkat = urut[Math.min(i + 1, 6)];
  }
  if (st.tagihan) {
   st.tingkat = st.tagihan.tingkat;
   st.periode = st.tagihan.periode;
   st.bulan = st.tagihan.jumlahBulan;
  }
  host.setAttribute("data-mt-bebas", "1");
  host.innerHTML = '<div class="mt-split mt-split--wide-aside"><div class="card-panel" id="kbKiri"></div><div class="card-panel" id="kbKanan"></div></div>';
  function dasarLokal() {
   if (ctx.mode === "upgrade") return st.hitung ? st.hitung.dasar : null;
   if (st.tingkat === "T7") {
    const n = Number(ctx.nominalKhusus) || 0;
    return n ? st.periode === "TAHUNAN" ? n * 12 : n * st.bulan : null;
   }
   const t = tarif.find(function(x) {
    return x.tingkat === st.tingkat;
   });
   if (!t) return null;
   return st.periode === "TAHUNAN" ? t.tahunan : t.bulanan * st.bulan;
  }
  function renderKiri() {
   const kunci = !!st.tagihan;
   const el = $("kbKiri");
   el.innerHTML = '<div class="card-panel-header"><h3>' + (ctx.mode === "upgrade" ? "Naik tingkat (prorata)" : "Tingkat & periode") + "</h3>" + (ctx.jumlah ? '<span class="mt-muted" style="font-size:12px">Karyawan aktif: ' + esc(ctx.jumlah) + "</span>" : "") + "</div>" + (ctx.mode === "upgrade" ? '<p class="mt-muted" style="font-size:13px;margin-top:0">Tanggal berakhir tidak berubah. Biaya = (tarif baru − tarif lama) × sisa hari ÷ hari periode, dibulatkan ke atas ke ribuan.</p>' : '<div class="tabs-underline" style="margin-bottom:12px"><span class="tab-item' + (st.periode === "BULANAN" ? " active" : "") + '" data-per="BULANAN">Bulanan</span><span class="tab-item' + (st.periode === "TAHUNAN" ? " active" : "") + '" data-per="TAHUNAN">Tahunan</span></div>' + (st.periode === "BULANAN" ? '<div class="mt-row" style="margin-bottom:12px">' + [ 1, 3, 6 ].map(function(b) {
    return '<button type="button" class="' + (st.bulan === b ? "btn-primary-custom" : "btn-outline-custom") + '" data-bln="' + b + '" style="height:34px">' + b + " bulan</button>";
   }).join("") + "</div>" : "")) + '<div class="table-wrap" style="box-shadow:none"><table class="data-table mt-tier-table"><thead><tr><th>Tingkat</th><th>Karyawan</th><th class="mt-num">' + (st.periode === "TAHUNAN" ? "Per tahun" : "Per bulan") + "</th></tr></thead><tbody>" + tarif.map(function(t) {
    const boleh = ctx.mode !== "upgrade" || urut.indexOf(t.tingkat) > urut.indexOf(ctx.tingkatSekarang);
    const kecil = ctx.jumlah && t.max < ctx.jumlah;
    const harga = t.tingkat === "T7" ? ctx.nominalKhusus ? rp(st.periode === "TAHUNAN" ? ctx.nominalKhusus * 12 : ctx.nominalKhusus) : '<span class="mt-muted">Penawaran khusus</span>' : rp(st.periode === "TAHUNAN" ? t.tahunan : t.bulanan);
    return '<tr class="mt-tier-row' + (st.tingkat === t.tingkat ? " is-selected" : "") + '" data-tk="' + t.tingkat + '" style="cursor:' + (boleh && !kecil && !kunci ? "pointer" : "not-allowed") + ";opacity:" + (boleh && !kecil ? 1 : .45) + '">' + "<td><b>" + t.tingkat + "</b>" + (ctx.saran === t.tingkat ? ' <span class="badge-pill badge-info" style="font-size:10px">Saran</span>' : "") + "</td><td>" + (t.tingkat === "T7" ? "&gt; 1.000" : t.min + " – " + t.max) + '</td><td class="mt-num">' + harga + "</td></tr>";
   }).join("") + "</tbody></table></div>" + '<div id="kbTotal" style="margin-top:14px"></div>' + (kunci ? '<button class="btn-ghost-custom" id="kbGanti" style="margin-top:10px;height:34px"><i class="bi bi-arrow-counterclockwise"></i> Ganti tingkat/periode</button>' : '<button class="btn-primary-custom btn-full" id="kbBuat" style="height:44px;margin-top:14px"><i class="bi bi-receipt"></i> Buat Tagihan</button>');
   if (!kunci) {
    el.querySelectorAll("[data-per]").forEach(function(x) {
     x.onclick = function() {
      st.periode = x.dataset.per;
      if (st.periode === "TAHUNAN") st.bulan = 12; else st.bulan = 1;
      renderKiri();
     };
    });
    el.querySelectorAll("[data-bln]").forEach(function(x) {
     x.onclick = function() {
      st.bulan = Number(x.dataset.bln);
      renderKiri();
     };
    });
    el.querySelectorAll("[data-tk]").forEach(function(x) {
     x.onclick = function() {
      const t = tarif.find(function(y) {
       return y.tingkat === x.dataset.tk;
      });
      if (ctx.mode === "upgrade" && urut.indexOf(t.tingkat) <= urut.indexOf(ctx.tingkatSekarang)) return;
      if (ctx.jumlah && t.max < ctx.jumlah) {
       showToast("warning", "Karyawan aktif Anda melebihi batas " + t.tingkat + ".");
       return;
      }
      st.tingkat = t.tingkat;
      st.hitung = null;
      renderKiri();
     };
    });
    $("kbBuat").onclick = buatTagihan;
   } else {
    $("kbGanti").onclick = function() {
     st.tagihan = null;
     renderKiri();
     renderKanan();
    };
   }
   renderTotal();
  }
  function renderTotal() {
   const el = $("kbTotal");
   if (!el) return;
   if (st.tagihan) {
    const t = st.tagihan, dasar = String(t.dasar), kode = ("00" + t.kodeUnik).slice(-3);
    el.innerHTML = '<div class="mt-total"><span>Transfer tepat</span><strong>Rp ' + Number(t.dasar + t.kodeUnik).toLocaleString("id-ID").replace(/(\d{3})$/, '<span class="mt-unique">$1</span>') + "</strong></div>" + '<p class="mt-muted" style="font-size:12px;margin:6px 0 0">' + esc(LABEL_JENIS[t.jenis] || t.jenis) + " " + esc(t.tingkat) + (t.jenis === "UPGRADE" ? "" : " · " + (t.periode === "TAHUNAN" ? "1 tahun" : t.jumlahBulan + " bulan")) + " · donasi " + rp(dasar) + ' + kode unik <b class="mono">' + kode + "</b> (membantu pengelola mencocokkan transfer Anda).</p>" + (t.rincian && t.rincian.rumus ? '<p class="mt-muted" style="font-size:12px;margin:4px 0 0">' + esc(t.rincian.rumus) + "</p>" : "");
    return;
   }
   if (ctx.mode === "upgrade") {
    el.innerHTML = '<div class="mt-total"><span>Estimasi biaya</span><strong>' + (st.hitung ? rp(st.hitung.dasar) : "…") + "</strong></div>" + (st.hitung && st.hitung.rincian ? '<p class="mt-muted" style="font-size:12px;margin:6px 0 0">' + esc(st.hitung.rincian.rumus) + " · berlaku s.d. " + tgl(st.hitung.rincian.akhir) + "</p>" : "");
    if (!st.hitung) rpc("mtAdminHitungTagihan", [ {
     jenis: "UPGRADE",
     tingkat: st.tingkat
    } ]).then(function(h) {
     st.hitung = h;
     renderTotal();
    }).catch(function(e) {
     el.innerHTML = '<div class="mt-callout mt-callout--danger"><i class="bi bi-x-circle"></i><div>' + esc(e.message) + "</div></div>";
    });
    return;
   }
   const d = dasarLokal();
   el.innerHTML = d ? '<div class="mt-total"><span>Donasi ' + (st.periode === "TAHUNAN" ? "1 tahun" : st.bulan + " bulan") + "</span><strong>" + rp(d) + '</strong></div><p class="mt-muted" style="font-size:12px;margin:6px 0 0">Ditambah kode unik 3 digit setelah tagihan dibuat.</p>' : '<div class="mt-callout"><i class="bi bi-envelope-paper"></i><div>Tingkat T7 memakai nominal khusus. Pengelola akan mengirim penawaran ke email Anda.</div></div>';
  }
  function buatTagihan() {
   const btn = $("kbBuat");
   if (dasarLokal() === null && ctx.mode !== "upgrade") {
    showToast("warning", "Nominal tingkat ini belum tersedia.");
    return;
   }
   busy(btn, true, "Membuat tagihan…");
   const d = {
    jenis: ctx.mode === "upgrade" ? "UPGRADE" : ctx.mode === "perpanjang" ? "PERPANJANG" : "DAFTAR",
    tingkat: st.tingkat,
    periode: st.periode,
    jumlahBulan: st.bulan
   };
   const p = ctx.mode === "daftar" ? pub("mtBuatTagihanDaftar", [ ctx.token, d ]) : rpc("mtAdminBuatTagihan", [ d ]);
   p.then(function(t) {
    st.tagihan = t;
    renderKiri();
    renderKanan();
   }).catch(function(e) {
    busy(btn, false);
    showToast("error", e.message);
   });
  }
  function renderKanan() {
   const el = $("kbKanan");
   const metode = ctx.metode || [];
   const daftarMetode = metode.length ? '<div class="mt-pay-list">' + metode.map(function(m) {
    return '<div class="mt-pay"><div class="mt-pay-logo">' + esc(String(m.jenis === "BANK" ? m.penyedia : m.jenis).slice(0, 7)) + '</div><div class="mt-pay-body"><div class="mt-pay-name">' + esc(m.penyedia) + "</div>" + (m.nomor ? '<div class="mt-pay-number">' + esc(m.nomor) + "</div>" : "") + (m.atasNama ? '<div class="mt-pay-owner">a.n. ' + esc(m.atasNama) + "</div>" : "") + (m.instruksi ? '<div class="mt-muted" style="font-size:12px">' + esc(m.instruksi) + "</div>" : "") + "</div>" + (m.nomor ? '<button class="mt-copy" data-copy="' + esc(String(m.nomor).replace(/\s/g, "")) + '"><i class="bi bi-copy"></i> Salin</button>' : "") + "</div>" + (m.qr ? '<div class="mt-qris"><img src="' + m.qr + '" alt="QRIS ' + esc(m.penyedia) + '"><div class="mt-muted" style="font-size:12px;margin-top:6px">Gambar QRIS dari pengelola</div></div>' : "");
   }).join("") + "</div>" : '<div class="mt-callout mt-callout--warn"><i class="bi bi-exclamation-triangle"></i><div>Metode pembayaran belum diatur pengelola.</div></div>';
   if (!st.tagihan) {
    el.innerHTML = '<div class="card-panel-header"><h3>Metode pembayaran</h3></div>' + daftarMetode + '<p class="mt-muted" style="font-size:13px;margin:12px 0 0">Buat tagihan dulu untuk mendapatkan nominal transfer yang tepat.</p>';
    pasangSalin(el);
    return;
   }
   const t = st.tagihan;
   el.innerHTML = '<div class="card-panel-header"><h3>Transfer & unggah bukti</h3></div>' + '<div class="mt-total" style="margin-bottom:12px"><span>Nominal</span><strong class="mono">' + rp(t.nominal) + '</strong><button class="mt-copy" data-copy="' + t.nominal + '"><i class="bi bi-copy"></i> Salin</button></div>' + daftarMetode + '<div style="height:14px"></div>' + '<div class="field-group"><label class="field-label" for="kbMetode">Dibayar lewat <span class="req">*</span></label><select class="field-select" id="kbMetode"><option value="">— pilih —</option>' + metode.map(function(m) {
    return '<option value="' + esc(m.id) + '">' + esc(m.penyedia + (m.nomor ? " · " + m.nomor : "")) + "</option>";
   }).join("") + "</select></div>" + '<div class="mt-match" style="margin-bottom:0"><div class="field-group"><label class="field-label" for="kbTgl">Tanggal transfer <span class="req">*</span></label><input class="field-input" id="kbTgl" type="date" max="' + hariIni() + '" value="' + hariIni() + '"></div>' + '<div class="field-group"><label class="field-label" for="kbNama">Nama pengirim <span class="req">*</span></label><input class="field-input" id="kbNama" maxlength="80"></div></div>' + '<div class="field-group"><label class="field-label">Bukti transfer (JPG/PNG/PDF, maks. 2 MB) <span class="req">*</span></label>' + '<label class="dropzone" id="kbDrop" style="display:block;cursor:pointer;text-align:center;padding:18px;border:1px dashed var(--border-strong);border-radius:var(--radius-md)"><i class="bi bi-cloud-arrow-up" style="font-size:22px"></i><div>Klik atau seret file ke sini</div>' + '<input type="file" id="kbFile" accept="image/jpeg,image/png,application/pdf" style="display:none"></label><div id="kbPrev"></div></div>' + '<div id="kbErr" class="field-error d-none"></div>' + '<button class="btn-primary-custom btn-full" id="kbKirim" style="height:44px"><i class="bi bi-send-check"></i> ' + (ctx.mode === "daftar" ? "Kirim & Aktifkan Sekarang" : "Kirim Bukti") + "</button>" + (ctx.mode !== "daftar" ? '<button class="btn-ghost-custom btn-full" id="kbBatal" style="margin-top:8px">Batalkan tagihan</button>' : "");
   pasangSalin(el);
   let file = null;
   const drop = $("kbDrop"), inp = $("kbFile");
   const pilih = function(f) {
    bacaFile(f, "bukti").then(function(x) {
     file = x;
     $("kbPrev").innerHTML = '<div class="mt-row" style="margin-top:8px;font-size:13px">' + (x.mime.indexOf("image") === 0 ? '<img src="' + x.dataUrl + '" style="max-height:120px;border-radius:8px">' : '<i class="bi bi-file-earmark-pdf" style="font-size:24px"></i>') + " " + esc(x.name) + "</div>";
    }).catch(function(e) {
     file = null;
     inp.value = "";
     $("kbPrev").innerHTML = '<div class="field-error">' + esc(e.message) + "</div>";
    });
   };
   inp.onchange = function() {
    if (inp.files[0]) pilih(inp.files[0]);
   };
   drop.addEventListener("dragover", function(e) {
    e.preventDefault();
    drop.style.borderColor = "var(--primary)";
   });
   drop.addEventListener("dragleave", function() {
    drop.style.borderColor = "";
   });
   drop.addEventListener("drop", function(e) {
    e.preventDefault();
    drop.style.borderColor = "";
    if (e.dataTransfer.files[0]) pilih(e.dataTransfer.files[0]);
   });
   $("kbKirim").onclick = function() {
    const e = $("kbErr");
    e.classList.add("d-none");
    const salah = function(m) {
     e.textContent = m;
     e.classList.remove("d-none");
    };
    if (!$("kbMetode").value) return salah("Pilih metode pembayaran.");
    if ($("kbNama").value.trim().length < 2) return salah("Isi nama pengirim.");
    if (!file) return salah("Unggah bukti transfer.");
    const btn = this;
    busy(btn, true, ctx.mode === "daftar" ? "Mengirim & menyiapkan data perusahaan (±30 detik)…" : "Mengirim…");
    const d = {
     pembayaranId: t.id,
     metodeId: $("kbMetode").value,
     tglTransfer: $("kbTgl").value,
     namaPengirim: $("kbNama").value,
     file: {
      base64: file.base64,
      name: file.name
     }
    };
    const p = ctx.mode === "daftar" ? pub("mtKirimBuktiDaftar", [ ctx.token, d ]) : rpc("mtAdminKirimBukti", [ d ]);
    p.then(function(h) {
     showToast("success", h && h.aktifSementara ? "Bukti diterima. Langsung aktif sementara menunggu verifikasi." : "Bukti diterima, menunggu verifikasi.");
     if (ctx.selesai) ctx.selesai(h || {});
    }).catch(function(x) {
     busy(btn, false);
     salah(x.message);
    });
   };
   const bt = $("kbBatal");
   if (bt) bt.onclick = function() {
    busy(bt, true, "…");
    rpc("mtAdminBatalTagihan", [ t.id ]).then(function() {
     st.tagihan = null;
     renderKiri();
     renderKanan();
    }).catch(function(x) {
     busy(bt, false);
     showToast("error", x.message);
    });
   };
  }
  renderKiri();
  renderKanan();
 }
 function bootPengguna() {
  setTimeout(function() {
   JHRD_LIB.siapkan([ "xlsx", "chart", "jspdf", "html2canvas" ]).then(function() {
    if (typeof stdPasangXlsx_ === "function") stdPasangXlsx_();
   }).catch(function() {});
  }, 1200);
  rpc("mtSaya", []).then(masukAplikasi).catch(function(e) {
   if (e.kode === "SESI_HABIS" || e.kode === "PERAWATAN") return;
   hapusSesi();
   masuk({
    pesan: e.message
   });
  });
 }
 function masukAplikasi(d) {
  M.saya = d;
  M.pengumuman = d.pengumuman || [];
  STATE.user = d.user;
  if (d.perusahaan) simpanPerusahaan(d.perusahaan);
  resetUi();
  const lanjut = function() {
   M.hanyaLihat = !d.langganan.bolehTulis && !d.dukungan;
   pasangBanner();
   pasangIdentitasShell();
   pasangMenuAdmin();
   pasangKunciTulis();
   $("view-login").className = "d-none";
   $("view-login").innerHTML = "";
   bootApp();
   if (d.tipe === "KARYAWAN") setTimeout(kirimAntreanAbsen, 1500);
  };
  if (d.perluSetuju && !d.dukungan) persetujuanUlang(d, lanjut); else lanjut();
 }
 function persetujuanUlang(d, lanjut) {
  tampilPublik('<div class="mt-public" style="align-items:center;justify-content:center;padding:24px"><div class="mt-auth-box" style="max-width:520px">' + '<h1>Persetujuan kebijakan</h1><p class="mt-sub">Sebelum memakai Jurnal HRD, baca dan setujui Kebijakan Privasi (versi ' + esc(d.versiPrivasi) + ") dan Syarat Layanan (versi " + esc(d.versiSyarat) + ").</p>" + '<div class="mt-row" style="margin-bottom:14px"><button class="btn-outline-custom" id="psPriv">Baca Kebijakan Privasi</button><button class="btn-outline-custom" id="psSyarat">Baca Syarat Layanan</button></div>' + '<label class="mt-row" style="font-size:14px;margin-bottom:16px"><input type="checkbox" id="psCek"> Saya sudah membaca dan menyetujui keduanya</label>' + '<button class="btn-primary-custom btn-full" id="psOk" style="height:44px" disabled>Setuju & Lanjut</button>' + '<button class="btn-ghost-custom btn-full" id="psKeluar" style="margin-top:8px">Keluar</button></div></div>');
  $("psPriv").onclick = function() {
   modalKebijakan("privasi");
  };
  $("psSyarat").onclick = function() {
   modalKebijakan("syarat");
  };
  $("psCek").onchange = function() {
   $("psOk").disabled = !this.checked;
  };
  $("psKeluar").onclick = function() {
   keluar();
  };
  $("psOk").onclick = function() {
   const b = this;
   busy(b, true, "Menyimpan…");
   rpc("mtSetujuKebijakan", []).then(lanjut).catch(function(e) {
    busy(b, false);
    showToast("error", e.message);
   });
  };
 }
 function resetUi() {
  [ "contentArea", "empContentArea" ].forEach(function(id) {
   const c = $(id);
   if (!c) return;
   c.querySelectorAll(".page-section").forEach(function(p) {
    p.dataset.loaded = "false";
    p.innerHTML = "";
    if (p._lihatSajaObserver) {
     p._lihatSajaObserver.disconnect();
     p._lihatSajaObserver = null;
    }
   });
  });
  document.querySelectorAll("#sidebarNav .nav-item").forEach(function(n) {
   n.classList.remove("d-none");
  });
  document.querySelectorAll("#sidebarNav .mt-nav").forEach(function(n) {
   n.remove();
  });
  const nm = $("noAccessMessage");
  if (nm) nm.remove();
  const k = document.querySelector("#sidebar .mt-company-card");
  if (k) k.remove();
  STATE.currentAdminPage = "administrasi";
  STATE.currentEmpPage = "home";
  if (window.PRX && PRX.state) {
   PRX.state.token = null;
   PRX.state.slipToken = null;
   PRX.state.user = null;
  }
  M.hanyaLihat = false;
  const b = $("mtBannerHost");
  if (b) b.innerHTML = "";
  if (M.timerDukungan) {
   clearInterval(M.timerDukungan);
   M.timerDukungan = null;
  }
  closeModal();
  closeSlideover();
  document.body.classList.remove("mt-ringkas");
  sembunyikanShell();
 }
 function keluar() {
  const s = M.saya;
  if (s && s.dukungan) {
   rpc("mtOwnerDukunganKeluar", []).catch(function() {}).then(function() {
    M.saya = null;
    resetUi();
    ownerBoot();
   });
   return;
  }
  const tok = ST.token;
  hapusSesi();
  resetUi();
  M.saya = null;
  M.owner = null;
  STATE.user = null;
  if (tok) google.script.run.withSuccessHandler(function() {}).withFailureHandler(function() {}).mtCall(tok, "mtLogout", []);
  masuk();
 }
 function pasangBanner() {
  let host = $("mtBannerHost");
  if (!host) {
   host = document.createElement("div");
   host.id = "mtBannerHost";
   host.setAttribute("data-mt-bebas", "1");
   document.body.insertBefore(host, document.body.firstChild);
  }
  const d = M.saya, L = d.langganan, admin = d.admin;
  const tombolBayar = function(label) {
   return admin ? '<div class="mt-banner-actions"><button class="btn-primary-custom" data-mt-bayar="1">' + label + "</button></div>" : "";
  };
  let html = "";
  if (d.dukungan) {
   html += '<div class="mt-banner mt-banner--support" role="status"><i class="bi bi-life-preserver"></i><div class="mt-banner-text"><b>MODE DUKUNGAN — ' + esc(d.dukungan.tenant) + ".</b> Semua aksi dicatat dan terlihat oleh Admin perusahaan. " + (d.dukungan.sensitif ? "Data sensitif <b>terbuka</b>." : "Gaji, rekening, NIK & data keluarga disamarkan.") + ' <span class="mt-banner-timer" id="mtSupTimer"></span></div>' + '<div class="mt-banner-actions">' + (d.dukungan.sensitif ? "" : '<button class="btn-outline-custom" id="mtSupSens">Buka data sensitif</button>') + '<button class="mt-btn-support" id="mtSupOut" style="height:32px">Keluar Mode Dukungan</button></div></div>';
  }
  if (L.status === "MASA_TENGGANG") html += '<div class="mt-banner mt-banner--grace" role="status"><i class="bi bi-exclamation-triangle-fill"></i><div class="mt-banner-text"><b>Masa aktif sudah berakhir.</b> Aplikasi tetap normal sampai <b>' + tglPendek(L.akhirTenggang) + "</b>, setelah itu hanya bisa dilihat.</div>" + tombolBayar("Perpanjang") + "</div>";
  if (L.status === "HANYA_LIHAT") html += '<div class="mt-banner mt-banner--readonly" role="status"><i class="bi bi-lock-fill"></i><div class="mt-banner-text">' + (d.tipe === "KARYAWAN" ? "<b>Layanan perusahaan Anda sedang tidak aktif, hubungi HR.</b> Data tetap bisa dilihat." : "<b>Masa aktif berakhir.</b> Data Anda aman. Perpanjang untuk bisa menambah/mengubah data." + (L.tglHapus ? " Dijadwalkan dihapus " + tglPendek(L.tglHapus) + " bila tidak diperpanjang." : "")) + "</div>" + tombolBayar("Bayar Sekarang") + "</div>";
  if (L.status === "MENUNGGU_VERIFIKASI" && d.tipe !== "KARYAWAN") html += '<div class="mt-banner mt-banner--info" role="status"><i class="bi bi-hourglass-split"></i><div class="mt-banner-text"><b>Pembayaran sedang diverifikasi.</b> Semua fitur aktif selama menunggu.</div></div>';
  if ((L.status === "GRATIS" || L.status === "AKTIF") && L.sisaHari !== null && L.sisaHari <= 7 && d.tipe !== "KARYAWAN") {
   html += '<div class="mt-banner mt-banner--info" role="status"><i class="bi bi-calendar-event"></i><div class="mt-banner-text">' + (L.status === "GRATIS" ? "Masa Gratis" : "Masa aktif") + " berakhir <b>" + (L.sisaHari <= 0 ? "hari ini" : L.sisaHari + " hari lagi") + "</b> (" + tglPendek(L.akhir) + ")." + (L.status === "GRATIS" ? " Pilih paket berbayar agar data tetap bisa ditambah/diubah." : "") + "</div>" + tombolBayar(L.status === "GRATIS" ? "Pilih Paket" : "Perpanjang") + "</div>";
  }
  host.innerHTML = html;
  host.querySelectorAll("[data-mt-bayar]").forEach(function(b) {
   b.onclick = function() {
    M.bukaBayar = true;
    navigateTo("langganan");
   };
  });
  if (d.dukungan) {
   $("mtSupOut").onclick = function() {
    keluar();
   };
   const sb = $("mtSupSens");
   if (sb) sb.onclick = function() {
    openModal("Buka data sensitif", '<p class="text-sm">Alasan membuka gaji, rekening, NIK & data keluarga (tercatat dan terlihat oleh Admin perusahaan):</p><textarea class="field-input" id="mtSensAlasan" rows="3" maxlength="300"></textarea>', '<button class="btn-outline-custom" onclick="closeModal()">Batal</button><button class="mt-btn-support" id="mtSensOk" style="height:40px">Buka</button>');
    $("mtSensOk").onclick = function() {
     const b = this;
     busy(b, true, "…");
     rpc("mtOwnerDukunganSensitif", [ $("mtSensAlasan").value ]).then(function() {
      closeModal();
      showToast("success", "Data sensitif dibuka untuk sesi ini.");
      bootPengguna();
     }).catch(function(e) {
      busy(b, false);
      showToast("error", e.message);
     });
    };
   };
   const akhir = Number(d.dukungan.mulai) + 60 * 6e4;
   const tik = function() {
    const el = $("mtSupTimer");
    if (!el) return;
    const s = Math.max(0, Math.round((akhir - Date.now()) / 1e3));
    el.textContent = Math.floor(s / 60) + ":" + ("0" + s % 60).slice(-2);
    el.style.animation = s < 300 ? "mtBlink 1s steps(2) infinite" : "";
    if (s <= 0) {
     clearInterval(M.timerDukungan);
     showToast("warning", "Sesi Mode Dukungan berakhir.");
     keluar();
    }
   };
   M.timerDukungan = setInterval(tik, 1e3);
   tik();
  }
 }
 function pasangIdentitasShell() {
  const p = M.saya.perusahaan, L = M.saya.langganan;
  const sb = $("sidebar");
  if (sb && !sb.querySelector(".mt-company-card")) {
   const k = document.createElement("div");
   k.className = "mt-company-card";
   k.innerHTML = '<div class="mt-company-logo">' + logoHtml(p) + '</div><div style="min-width:0"><div class="mt-company-name" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(p.nama) + "</div>" + '<div class="mt-company-meta"><span class="mt-code">' + esc(p.kode) + "</span>" + esc(L.tingkat || (L.paket === "GRATIS" ? "Gratis" : "")) + "</div></div>";
   const logo = sb.querySelector(".sidebar-logo");
   logo.parentNode.insertBefore(k, logo.nextSibling);
  }
  const et = document.querySelector(".emp-topbar-logo");
  if (et) et.innerHTML = '<span class="mt-company-logo" style="width:28px;height:28px;font-size:11px;border-radius:8px;display:inline-flex">' + logoHtml(p) + '</span> <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:40vw">' + esc(p.nama) + "</span>";
  const act = document.querySelector(".emp-topbar-actions");
  if (act && !$("mtEmpKeluar")) {
   const b = document.createElement("button");
   b.className = "btn-icon";
   b.id = "mtEmpKeluar";
   b.setAttribute("aria-label", "Keluar");
   b.title = "Keluar";
   b.setAttribute("data-mt-bebas", "1");
   b.innerHTML = '<i class="bi bi-box-arrow-right"></i>';
   b.onclick = function() {
    if (confirm("Keluar dari Jurnal HRD?")) keluar();
   };
   act.appendChild(b);
  }
 }
 function pasangMenuAdmin() {
  if (!M.saya.admin) return;
  const nav = $("sidebarNav");
  const peng = nav.querySelector('[data-page="pengaturan"]');
  [ [ "identitas", "bi-building", "Identitas Perusahaan" ], [ "langganan", "bi-credit-card-2-front", "Langganan & Tagihan" ] ].forEach(function(m) {
   const a = document.createElement("a");
   a.href = "#";
   a.className = "nav-item mt-nav";
   a.dataset.page = m[0];
   a.innerHTML = '<i class="bi ' + m[1] + '"></i><span>' + m[2] + "</span>";
   nav.insertBefore(a, peng ? peng.nextSibling : null);
  });
 }
 const POLA_TULIS = /(tambah|simpan|hapus|ubah|edit|impor|import|unggah|upload|ajukan|setujui|tolak|approve|terbitkan|generate|kirim|proses|tandai|reset|restrict|cleanup|rapikan|selaraskan|bersihkan|absen|\+\s)/i;
 const IKON_TULIS = /bi-(plus|trash|pencil|upload|save|floppy|send|camera|cloud-arrow-up|file-earmark-plus|person-plus)/;
 function kunciTulis(root) {
  if (!M.hanyaLihat || !root) return;
  root.querySelectorAll("button").forEach(function(b) {
   if (b.closest("[data-mt-bebas]") || b.disabled) return;
   const t = (b.textContent || "") + " " + (b.getAttribute("title") || "") + " " + (b.getAttribute("aria-label") || "");
   const ic = b.querySelector("i");
   if (POLA_TULIS.test(t) || ic && IKON_TULIS.test(ic.className)) {
    b.disabled = true;
    b.title = "Masa aktif berakhir — hanya lihat";
   }
  });
 }
 function pasangKunciTulis() {
  if (!M.hanyaLihat) return;
  [ "contentArea", "empContentArea", "genericModal", "genericSlideover" ].forEach(function(id) {
   const el = $(id);
   if (!el) return;
   kunciTulis(el);
   if (el._mtKunci) return;
   const ob = new MutationObserver(function() {
    kunciTulis(el);
   });
   ob.observe(el, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: [ "disabled" ]
   });
   el._mtKunci = ob;
  });
 }
 function htmlPengumuman(list, semua) {
  const tampil = semua ? list : list.filter(function(p) {
   return !p.dibaca;
  }).slice(0, 3);
  if (!tampil.length) return "";
  return '<div class="mt-stack" style="margin-bottom:16px" data-mt-bebas="1">' + tampil.map(function(p) {
   const warna = p.prioritas === "PENTING" ? "mt-callout--warn" : "";
   return '<div class="mt-callout ' + warna + '" data-ann="' + esc(p.id) + '"><i class="bi ' + (p.kategori === "PANDUAN" ? "bi-book" : p.kategori === "PERAWATAN" ? "bi-tools" : p.kategori === "FITUR" ? "bi-stars" : "bi-megaphone") + '"></i>' + '<div style="flex:1"><div class="mt-between"><b>' + esc(p.judul) + '</b><span style="font-size:11px;opacity:.8">' + tglPendek(p.tanggal) + "</span></div>" + '<div style="white-space:pre-line">' + esc(p.isi) + "</div>" + (p.tautan ? '<a href="' + esc(p.tautan) + '" target="_blank" rel="noopener" style="font-weight:600">Buka panduan →</a> ' : "") + (!p.dibaca ? '<a href="#" data-ann-baca="' + esc(p.id) + '" style="font-size:12px;margin-left:8px">Tandai dibaca</a>' : "") + "</div></div>";
  }).join("") + "</div>";
 }
 function isiPengumuman(host, semua) {
  host.innerHTML = htmlPengumuman(M.pengumuman || [], semua);
  host.querySelectorAll("[data-ann-baca]").forEach(function(a) {
   a.onclick = function(e) {
    e.preventDefault();
    const id = a.dataset.annBaca;
    (M.pengumuman || []).forEach(function(p) {
     if (p.id === id) p.dibaca = true;
    });
    rpc("mtTandaiPengumuman", [ id ]).catch(function() {});
    isiPengumuman(host, semua);
   };
  });
 }
 window.mtKompresFoto = function(dataUrl, cb) {
  const img = new Image;
  img.onload = function() {
   const maks = 640, s = Math.min(1, maks / Math.max(img.width, img.height));
   const c = document.createElement("canvas");
   c.width = Math.round(img.width * s);
   c.height = Math.round(img.height * s);
   c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
   try {
    cb(c.toDataURL("image/jpeg", .6), "image/jpeg");
   } catch (e) {
    cb(dataUrl, "");
   }
  };
  img.onerror = function() {
   cb(dataUrl, "");
  };
  img.src = dataUrl;
 };
 const POLA_SIBUK = /(too many|simultaneous|terlalu banyak|service invoked|exceeded|timed out|timeout|lock|networkerror|failed to fetch|gagal terhubung|koneksi|internal error|server error|sibuk)/i;
 function cobaUlangAbsen(fnName, args, onSuccess, opts, pesan) {
  if (fnName !== "submitAbsensiSelfie" || !POLA_SIBUK.test(String(pesan || ""))) return false;
  const ke = (opts._coba || 0) + 1;
  if (ke <= 4) {
   const jeda = Math.pow(2, ke) * 1e3;
   showToast("info", "Sedang mengirim… (percobaan " + (ke + 1) + ")");
   setTimeout(function() {
    runServer(fnName, args, onSuccess, Object.assign({}, opts, {
     _coba: ke,
     silent: true
    }));
   }, jeda);
   return true;
  }
  const antri = bacaAntreanAbsen();
  antri.push({
   payload: args[0],
   waktu: (new Date).toISOString()
  });
  LS.set(K_ABSEN, JSON.stringify(antri.slice(-5)));
  showToast("warning", "Server sedang sibuk. Absensi disimpan di perangkat dan dikirim otomatis saat aplikasi dibuka lagi.");
  if (opts.onError) opts.onError({
   message: "Absensi disimpan di perangkat (menunggu dikirim)."
  });
  return true;
 }
 function bacaAntreanAbsen() {
  try {
   return JSON.parse(LS.get(K_ABSEN) || "[]");
  } catch (e) {
   return [];
  }
 }
 function kirimAntreanAbsen() {
  const antri = bacaAntreanAbsen();
  if (!antri.length || !ST.token) return;
  const it = antri[0];
  rpc("submitAbsensiSelfie", [ it.payload ]).then(function(r) {
   LS.set(K_ABSEN, JSON.stringify(antri.slice(1)));
   showToast("success", "Absensi tertunda berhasil dikirim.");
   if (antri.length > 1) setTimeout(kirimAntreanAbsen, 1500);
  }).catch(function(e) {
   if (!POLA_SIBUK.test(e.message)) {
    LS.set(K_ABSEN, JSON.stringify(antri.slice(1)));
    showToast("error", "Absensi tertunda ditolak: " + e.message);
   }
  });
 }
 function renderLangganan(c) {
  c.setAttribute("data-mt-bebas", "1");
  c.innerHTML = loading("Memuat langganan…");
  rpc("mtAdminLangganan", []).then(function(d) {
   const L = d.langganan, persen = L.batas >= 999999 ? 0 : Math.min(100, Math.round(d.karyawanAktif / L.batas * 100));
   const meterKls = persen >= 100 ? "is-full" : persen >= 80 ? "is-warn" : "";
   const berbayar = d.langganan.paket === "BERBAYAR" && [ "AKTIF", "MENUNGGU_VERIFIKASI", "MASA_TENGGANG" ].indexOf(L.status) >= 0 && L.tingkat && L.tingkat !== "T7";
   const adaTunggu = d.pembayaran.some(function(p) {
    return p.status === "MENUNGGU";
   });
   const belum = d.pembayaran.find(function(p) {
    return p.status === "BELUM_BAYAR";
   });
   c.innerHTML = '<div class="page-header"><h2>Langganan & Tagihan</h2><div class="mt-row">' + '<div class="dropdown"><button class="btn-outline-custom" id="lgEkspor"><i class="bi bi-download"></i> Ekspor Semua Data</button></div>' + (adaTunggu ? "" : (berbayar ? '<button class="btn-outline-custom" id="lgNaik"><i class="bi bi-arrow-up-circle"></i> Naikkan Tingkat</button>' : "") + '<button class="btn-primary-custom" id="lgPerpanjang"><i class="bi bi-arrow-repeat"></i> ' + (L.paket === "GRATIS" ? "Pilih Paket Berbayar" : "Perpanjang") + "</button>") + "</div></div>" + '<div id="lgBayarHost"></div>' + '<div class="mt-kpi-grid" style="grid-template-columns:repeat(3,minmax(0,1fr));margin-bottom:16px">' + '<div class="mt-kpi"><div class="mt-kpi-head"><span class="mt-kpi-label">Status</span>' + lencana(L.status, L.statusLabel) + "</div>" + '<div class="mt-kpi-value" style="font-size:24px">' + esc(L.paket === "GRATIS" ? "Paket Gratis" : L.paket === "KHUSUS" ? "Paket Khusus" : "Tingkat " + (L.tingkat || "-")) + "</div>" + '<div class="mt-kpi-sub">' + (L.akhir ? "Berlaku s.d. <b>" + tglPendek(L.akhir) + "</b>" + (L.sisaHari !== null ? " · " + (L.sisaHari >= 0 ? "sisa " + L.sisaHari + " hari" : "lewat " + Math.abs(L.sisaHari) + " hari") : "") : "Tanpa batas waktu") + (L.periode ? "<br>" + (L.periode === "TAHUNAN" ? "Tahunan" : "Bulanan · " + esc(L.jumlahBulan) + " bulan") : "") + (L.tingkatBerikut ? "<br>Mulai " + tglPendek(L.tglTingkatBerikut) + ": " + esc(L.tingkatBerikut) : "") + "</div></div>" + '<div class="mt-kpi"><div class="mt-kpi-head"><span class="mt-kpi-label">Kapasitas karyawan aktif</span><span class="mt-kpi-icon"><i class="bi bi-people"></i></span></div>' + '<div class="mt-kpi-value">' + esc(d.karyawanAktif) + (L.batas >= 999999 ? "" : ' <small style="font-size:16px;color:var(--text-tertiary)">/ ' + esc(L.batas) + "</small>") + "</div>" + (L.batas >= 999999 ? '<div class="mt-kpi-sub">Tanpa batas</div>' : '<div class="mt-meter ' + meterKls + '"><span style="width:' + persen + '%"></span></div><div class="mt-kpi-sub">' + persen + "% terpakai</div>") + "</div>" + '<div class="mt-kpi"><div class="mt-kpi-head"><span class="mt-kpi-label">Kode Perusahaan</span><span class="mt-kpi-icon"><i class="bi bi-key"></i></span></div>' + '<div class="mt-code-lg" style="font-size:28px;padding:8px">' + esc(d.perusahaan.kode) + '</div><button class="mt-copy" data-copy="' + esc(d.perusahaan.kode) + '" style="margin-top:6px"><i class="bi bi-copy"></i> Salin kode</button></div></div>' + (persen >= 90 && berbayar ? '<div class="mt-callout mt-callout--warn" style="margin-bottom:16px"><i class="bi bi-graph-up-arrow"></i><div>Kapasitas hampir penuh. Naikkan tingkat agar bisa menambah karyawan aktif.</div></div>' : "") + (L.paket === "GRATIS" ? '<div class="mt-callout" style="margin-bottom:16px"><i class="bi bi-info-circle"></i><div>Paket Gratis berlaku sampai ' + tglPendek(L.akhir) + ". Pilih paket berbayar kapan saja — semua data tetap di tempat yang sama.</div></div>" : "") + (belum ? '<div class="mt-callout mt-callout--warn" style="margin-bottom:16px"><i class="bi bi-receipt"></i><div>Ada tagihan ' + esc(belum.tingkat) + " " + rp(belum.nominal) + ' yang belum dibayar. <a href="#" id="lgLanjut" style="font-weight:600">Lanjutkan pembayaran →</a></div></div>' : "") + '<div class="card-panel" style="margin-bottom:16px"><div class="card-panel-header"><h3>Riwayat pembayaran</h3></div>' + (d.pembayaran.length ? '<div class="table-wrap" style="box-shadow:none"><table class="data-table"><thead><tr><th>Tanggal</th><th>Jenis</th><th>Tingkat</th><th class="mt-num">Nominal</th><th>Status</th><th></th></tr></thead><tbody>' + d.pembayaran.map(function(p) {
    return "<tr><td>" + tglPendek(p.dibuat) + "</td><td>" + esc(LABEL_JENIS[p.jenis] || p.jenis) + "</td><td>" + esc(p.tingkat) + (p.jenis === "UPGRADE" ? "" : " · " + (p.periode === "TAHUNAN" ? "1 thn" : p.jumlahBulan + " bln")) + "</td>" + '<td class="mt-num mono">' + rp(p.nominal) + "</td><td>" + lencana(p.status, LABEL_BAYAR[p.status]) + (p.alasanTolak && p.status === "DITOLAK" ? '<div class="mt-muted" style="font-size:12px">' + esc(p.alasanTolak) + "</div>" : "") + "</td>" + "<td>" + (p.punyaKuitansi ? '<button class="btn-ghost-custom" data-kw="' + esc(p.id) + '" style="height:30px;font-size:12px"><i class="bi bi-file-earmark-pdf"></i> Kuitansi</button>' : "") + "</td></tr>";
   }).join("") + "</tbody></table></div>" : '<p class="mt-muted" style="margin:0">Belum ada pembayaran.</p>') + "</div>" + '<div class="mt-split"><div class="card-panel"><div class="card-panel-header"><h3>Akun pengguna (staf)</h3><button class="btn-outline-custom" id="lgUndang" style="height:32px"><i class="bi bi-envelope-plus"></i> Undang staf</button></div><div id="lgAkun">' + loading() + "</div>" + '<p class="mt-muted" style="font-size:12px;margin:10px 0 0">Staf didaftarkan lewat Data Karyawan (kolom Email) atau Pengaturan → Hak Akses Staf, lalu membuat password sendiri lewat "Aktivasi akun" di layar Masuk. Password tidak pernah ditampilkan di sini.</p></div>' + '<div class="card-panel"><div class="card-panel-header"><h3>Log akses dukungan</h3></div><div id="lgLog">' + loading() + "</div></div></div>";
   pasangSalin(c);
   const buka = function(mode) {
    const host = $("lgBayarHost");
    host.innerHTML = '<div class="card-panel" style="margin-bottom:16px"><div class="mt-between" style="margin-bottom:10px"><h3 style="margin:0">' + (mode === "upgrade" ? "Naikkan tingkat" : L.paket === "GRATIS" ? "Pilih paket berbayar" : "Perpanjang langganan") + '</h3><button class="btn-ghost-custom" id="lgTutupBayar"><i class="bi bi-x-lg"></i> Tutup</button></div><div id="lgKomp"></div></div>';
    $("lgTutupBayar").onclick = function() {
     host.innerHTML = "";
    };
    komponenBayar($("lgKomp"), {
     mode: mode,
     tarif: d.tarif,
     metode: d.metode,
     jumlah: d.karyawanAktif,
     saran: L.tingkat && L.tingkat !== "T7" ? L.tingkat : saranTingkat(d.tarif, d.karyawanAktif),
     nominalKhusus: d.nominalKhusus,
     tingkatSekarang: L.tingkat,
     tagihan: belum && mode === "upgrade" === (belum.jenis === "UPGRADE") ? belum : null,
     selesai: function() {
      host.innerHTML = "";
      bootUlangSaya();
     }
    });
    host.scrollIntoView({
     behavior: "smooth"
    });
   };
   if ($("lgPerpanjang")) $("lgPerpanjang").onclick = function() {
    buka("perpanjang");
   };
   if ($("lgNaik")) $("lgNaik").onclick = function() {
    buka("upgrade");
   };
   if ($("lgLanjut")) $("lgLanjut").onclick = function(e) {
    e.preventDefault();
    buka(belum.jenis === "UPGRADE" ? "upgrade" : "perpanjang");
   };
   if (M.bukaBayar && !adaTunggu) {
    M.bukaBayar = false;
    buka("perpanjang");
   }
   c.querySelectorAll("[data-kw]").forEach(function(b) {
    b.onclick = function() {
     busy(b, true, "…");
     rpc("mtAdminKuitansi", [ b.dataset.kw ]).then(function(k) {
      busy(b, false);
      unduhBase64(k.base64, k.nama, k.mime);
     }).catch(function(e) {
      busy(b, false);
      showToast("error", e.message);
     });
    };
   });
   $("lgEkspor").onclick = function() {
    openModal("Ekspor semua data", '<p class="text-sm">Pilih jenis ekspor. File disiapkan di server lalu diberi link unduh yang berlaku <b>24 jam</b>.</p>' + '<div class="mt-stack"><button class="btn-outline-custom" id="exData"><i class="bi bi-file-earmark-spreadsheet"></i> Data (XLSX Jurnal HRD + Payroll)</button><button class="btn-outline-custom" id="exFoto"><i class="bi bi-file-zip"></i> Foto & dokumen (ZIP, maks. 50 MB)</button></div><div id="exHasil" style="margin-top:12px"></div>', '<button class="btn-primary-custom" onclick="closeModal()">Tutup</button>');
    const jalan = function(jenis, btn) {
     busy(btn, true, "Menyiapkan…");
     rpc("mtAdminEkspor", [ jenis ]).then(function(h) {
      busy(btn, false);
      $("exHasil").innerHTML = hasilEksporHtml(h);
     }).catch(function(e) {
      busy(btn, false);
      $("exHasil").innerHTML = '<div class="field-error">' + esc(e.message) + "</div>";
     });
    };
    $("exData").onclick = function() {
     jalan("data", this);
    };
    $("exFoto").onclick = function() {
     jalan("foto", this);
    };
   };
   $("lgUndang").onclick = function() {
    openModal("Undang staf", '<p class="text-sm">Email harus sudah terdaftar di Data Karyawan atau Hak Akses Staf. Undangan berisi tautan & Kode Perusahaan untuk aktivasi akun.</p><input class="field-input" id="lgUndEmail" type="email" placeholder="nama@perusahaan.co.id">', '<button class="btn-outline-custom" onclick="closeModal()">Batal</button><button class="btn-primary-custom" id="lgUndOk">Kirim undangan</button>');
    $("lgUndOk").onclick = function() {
     const b = this;
     busy(b, true, "Mengirim…");
     rpc("mtAdminAkunAksi", [ $("lgUndEmail").value, "undang" ]).then(function(m) {
      closeModal();
      showToast("success", "Undangan dikirim.");
     }).catch(function(e) {
      busy(b, false);
      showToast("error", e.message);
     });
    };
   };
   muatAkun();
   muatLog();
  }).catch(function(e) {
   c.innerHTML = errBox(e.message, "lgRetry");
   const r = $("lgRetry");
   if (r) r.onclick = function() {
    renderLangganan(c);
   };
  });
 }
 function saranTingkat(tarif, n) {
  const t = (tarif || []).filter(function(x) {
   return x.tingkat !== "GRATIS";
  }).find(function(x) {
   return n <= x.max;
  });
  return t ? t.tingkat : "T7";
 }
 function hasilEksporHtml(h) {
  return '<div class="mt-callout mt-callout--ok"><i class="bi bi-check-circle"></i><div>' + h.file.map(function(f) {
   return '<div><a href="' + esc(f.url) + '" target="_blank" rel="noopener" style="font-weight:600">' + esc(f.nama) + '</a> <span style="font-size:12px">(' + esc(f.ukuranKB) + " KB)</span></div>";
  }).join("") + (h.catatan ? '<div style="font-size:12px;margin-top:4px">' + esc(h.catatan) + "</div>" : "") + "</div></div>";
 }
 function muatAkun() {
  const el = $("lgAkun");
  if (!el) return;
  rpc("mtAdminAkun", []).then(function(rows) {
   if (!$("lgAkun")) return;
   el.innerHTML = rows.length ? '<div class="table-wrap" style="box-shadow:none"><table class="data-table"><thead><tr><th>Email</th><th>Status</th><th>Login terakhir</th><th></th></tr></thead><tbody>' + rows.map(function(a) {
    return "<tr><td><b>" + esc(a.nama || "-") + '</b><div class="mt-muted" style="font-size:12px">' + esc(a.email) + "</div></td><td>" + lencana(a.status === "NONAKTIF" ? "NONAKTIF" : "AKTIF", a.status === "NONAKTIF" ? "Nonaktif" : "Aktif") + (a.terkunci ? ' <span class="badge-pill badge-warning">Terkunci</span>' : "") + "</td>" + '<td style="font-size:12px">' + esc(a.loginTerakhir || "-") + '</td><td><select class="field-select" data-akun="' + esc(a.email) + '" style="height:32px;font-size:12px;min-width:120px"><option value="">Aksi…</option>' + (a.terkunci ? '<option value="buka">Buka kunci</option>' : "") + (a.status === "NONAKTIF" ? '<option value="aktif">Aktifkan</option>' : '<option value="nonaktif">Nonaktifkan</option>') + '<option value="reset">Reset password</option></select></td></tr>';
   }).join("") + "</tbody></table></div>" : '<p class="mt-muted" style="margin:0">Belum ada akun staf yang diaktifkan.</p>';
   el.querySelectorAll("[data-akun]").forEach(function(s) {
    s.onchange = function() {
     const aksi = s.value;
     if (!aksi) return;
     if (!confirm({
      nonaktif: "Nonaktifkan akun ini?",
      aktif: "Aktifkan akun ini?",
      buka: "Buka kunci akun ini?",
      reset: "Reset password? Pengguna harus aktivasi ulang lewat email."
     }[aksi])) {
      s.value = "";
      return;
     }
     rpc("mtAdminAkunAksi", [ s.dataset.akun, aksi ]).then(function() {
      showToast("success", "Berhasil.");
      muatAkun();
     }).catch(function(e) {
      s.value = "";
      showToast("error", e.message);
     });
    };
   });
  }).catch(function(e) {
   el.innerHTML = '<div class="field-error">' + esc(e.message) + "</div>";
  });
 }
 function muatLog() {
  const el = $("lgLog");
  if (!el) return;
  rpc("mtAdminLogDukungan", []).then(function(rows) {
   if (!$("lgLog")) return;
   el.innerHTML = rows.length ? '<div class="mt-log">' + rows.map(function(r) {
    return '<div class="mt-log-item' + (r.sensitif ? " is-sensitive" : "") + '"><div class="mt-log-top"><span>' + esc(r.mulai) + (r.selesai ? " – " + esc(String(r.selesai).slice(11, 16)) : " (berlangsung)") + '</span><span class="mt-log-dur">' + esc(r.aksi) + " aksi</span></div>" + '<div class="mt-log-title">Pengelola aplikasi (Mode Dukungan)</div><div class="mt-log-reason">"' + esc(r.alasan) + '"</div>' + (r.sensitif ? '<div class="mt-log-flags"><span><i class="bi bi-eye"></i> Data sensitif dibuka: ' + esc(r.alasanSensitif) + "</span></div>" : "") + "</div>";
   }).join("") + "</div>" : '<p class="mt-muted" style="margin:0">Belum pernah ada akses dukungan.</p>';
  }).catch(function(e) {
   el.innerHTML = '<div class="field-error">' + esc(e.message) + "</div>";
  });
 }
 function bootUlangSaya() {
  rpc("mtSaya", []).then(function(d) {
   M.saya = d;
   M.hanyaLihat = !d.langganan.bolehTulis && !d.dukungan;
   pasangBanner();
   const c = $("page-langganan");
   if (c && !c.classList.contains("d-none")) renderLangganan(c);
  }).catch(function() {});
 }
 function muatQr() {
  return new Promise(function(resolve) {
   if (window.QRCode) return resolve(true);
   const s = document.createElement("script");
   s.src = "https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js";
   s.onload = function() {
    resolve(true);
   };
   s.onerror = function() {
    resolve(false);
   };
   document.head.appendChild(s);
  });
 }
 function renderIdentitas(c) {
  c.setAttribute("data-mt-bebas", "1");
  c.innerHTML = loading();
  rpc("mtAdminIdentitas", []).then(function(d) {
   let logoBaru = null, hapusLogo = false;
   c.innerHTML = '<div class="page-header"><h2>Identitas Perusahaan</h2></div><div class="mt-split mt-split--wide-aside">' + '<div class="card-panel"><div class="card-panel-header"><h3>Logo & nama</h3></div>' + '<div class="mt-row" style="gap:16px;margin-bottom:16px"><div class="mt-company-logo" id="idLogo" style="width:88px;height:88px;font-size:28px;border-radius:16px">' + logoHtml({
    logo: d.logo,
    nama: d.namaTampilan
   }) + "</div>" + '<div><label class="btn-outline-custom" style="cursor:pointer"><i class="bi bi-upload"></i> Unggah logo<input type="file" id="idLogoFile" accept="image/png,image/jpeg" style="display:none"></label> ' + '<button class="btn-ghost-custom" id="idLogoHapus">Hapus</button><div class="mt-muted" style="font-size:12px;margin-top:6px">PNG/JPG maks. 2 MB, disarankan persegi. Tampil di aplikasi, slip gaji, dan kop surat.</div></div></div>' + '<div class="field-group"><label class="field-label" for="idNama">Nama tampilan <span class="req">*</span></label><input class="field-input" id="idNama" maxlength="80" value="' + esc(d.namaTampilan) + '"><div class="mt-muted" style="font-size:12px;margin-top:4px">Nama resmi terdaftar: ' + esc(d.namaResmi) + "</div></div>" + '<div class="field-group"><label class="field-label" for="idAlamat">Alamat (kop surat/slip)</label><textarea class="field-input" id="idAlamat" rows="2" maxlength="200">' + esc(d.alamat) + "</textarea></div>" + '<div class="field-group"><label class="field-label" for="idKota">Kota (tanggal slip)</label><input class="field-input" id="idKota" maxlength="60" value="' + esc(d.kota) + '"></div>' + '<button class="btn-primary-custom" id="idSimpan"><i class="bi bi-check2"></i> Simpan Identitas</button></div>' + '<div class="card-panel"><div class="card-panel-header"><h3>Bagikan ke karyawan</h3></div><div class="mt-code-lg">' + esc(d.kode) + "</div>" + '<p class="mt-muted" style="font-size:13px">Karyawan & staf memasukkan kode ini sekali di tiap perangkat. Atau bagikan tautan berkode di bawah (kode terisi otomatis).</p>' + '<div class="field-group"><label class="field-label">Tautan masuk</label><div class="mt-row" style="flex-wrap:nowrap"><input class="field-input mono" readonly value="' + esc(d.tautan) + '" style="font-size:12px"><button class="mt-copy" data-copy="' + esc(d.tautan) + '"><i class="bi bi-copy"></i> Salin</button></div></div>' + '<div class="field-group"><label class="field-label">Tautan portal Slip Saya (karyawan tanpa email)</label><div class="mt-row" style="flex-wrap:nowrap"><input class="field-input mono" readonly value="' + esc(d.tautanSlip) + '" style="font-size:12px"><button class="mt-copy" data-copy="' + esc(d.tautanSlip) + '"><i class="bi bi-copy"></i> Salin</button></div></div>' + '<div id="idQr" style="display:flex;justify-content:center;margin:12px 0"></div>' + '<a class="btn-outline-custom btn-full" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent("Silakan masuk ke Jurnal HRD " + d.namaTampilan + ": " + d.tautan + " (Kode Perusahaan: " + d.kode + "). Login pertama: No. Reg + tanggal lahir DDMMYYYY sebagai PIN.") + '"><i class="bi bi-whatsapp"></i> Bagikan lewat WhatsApp</a></div></div>';
   pasangSalin(c);
   if (d.tautan) muatQr().then(function(ok) {
    const q = $("idQr");
    if (ok && q && window.QRCode) {
     try {
      new QRCode(q, {
       text: d.tautan,
       width: 160,
       height: 160
      });
     } catch (e) {}
    }
   });
   $("idLogoFile").onchange = function() {
    const f = this.files[0];
    if (!f) return;
    bacaFile(f, "gambar").then(function(x) {
     logoBaru = x;
     hapusLogo = false;
     $("idLogo").innerHTML = '<img src="' + x.dataUrl + '" alt="">';
    }).catch(function(e) {
     showToast("error", e.message);
    });
   };
   $("idLogoHapus").onclick = function() {
    logoBaru = null;
    hapusLogo = true;
    $("idLogo").textContent = inisial($("idNama").value);
   };
   $("idSimpan").onclick = function() {
    const b = this;
    busy(b, true, "Menyimpan…");
    rpc("mtAdminSimpanIdentitas", [ {
     namaTampilan: $("idNama").value,
     alamat: $("idAlamat").value,
     kota: $("idKota").value,
     hapusLogo: hapusLogo,
     logo: logoBaru ? {
      base64: logoBaru.base64,
      name: logoBaru.name
     } : null
    } ]).then(function(p) {
     busy(b, false);
     showToast("success", "Identitas perusahaan disimpan.");
     M.saya.perusahaan = p;
     simpanPerusahaan(p);
     const k = document.querySelector("#sidebar .mt-company-card");
     if (k) k.remove();
     pasangIdentitasShell();
    }).catch(function(e) {
     busy(b, false);
     showToast("error", e.message);
    });
   };
  }).catch(function(e) {
   c.innerHTML = errBox(e.message);
  });
 }
 const OWNER_MENU = [ [ "Utama", [ [ "ringkasan", "bi-speedometer2", "Ringkasan" ], [ "perusahaan", "bi-buildings", "Perusahaan" ], [ "verifikasi", "bi-patch-check", "Verifikasi Pembayaran" ], [ "riwayat", "bi-receipt", "Riwayat & Kuitansi" ] ] ], [ "Layanan", [ [ "dukungan", "bi-life-preserver", "Akses Dukungan" ], [ "pengumuman", "bi-megaphone", "Pengumuman & Panduan" ] ] ], [ "Pengaturan", [ [ "tarif", "bi-tags", "Tarif & Paket" ], [ "metode", "bi-wallet2", "Metode Pembayaran" ], [ "pemantau", "bi-activity", "Pemantau Sistem" ], [ "perawatan", "bi-gear", "Perawatan & Pengaturan" ], [ "tampilan", "bi-palette", "Tampilan Aplikasi" ] ] ] ];
 function judulOwner(p) {
  let j = "";
  OWNER_MENU.forEach(function(g) {
   g[1].forEach(function(m) {
    if (m[0] === p) j = m[2];
   });
  });
  return j;
 }
 function bangunOwnerShell() {
  let sh = $("view-owner-shell");
  if (sh) return sh;
  sh = document.createElement("div");
  sh.id = "view-owner-shell";
  sh.className = "app-shell d-none";
  sh.setAttribute("data-mt-bebas", "1");
  sh.innerHTML = '<aside class="sidebar" id="mtOwSidebar"><div class="sidebar-logo"><i class="bi bi-journal-check"></i> <span>Jurnal HRD · Owner</span></div>' + '<div class="mt-quota" id="mtOwQuota"></div><nav class="sidebar-nav" id="mtOwNav">' + OWNER_MENU.map(function(g) {
   return '<div class="mt-nav-group">' + g[0] + "</div>" + g[1].map(function(m) {
    return '<a href="#" class="nav-item" data-op="' + m[0] + '"><i class="bi ' + m[1] + '"></i><span>' + m[2] + "</span>" + (m[0] === "verifikasi" ? '<span class="nav-badge d-none" id="mtOwBadge">0</span>' : "") + "</a>";
   }).join("");
  }).join("") + '</nav><div class="sidebar-footer"><div class="sidebar-user"><div class="avatar-circle" id="mtOwAvatar">OW</div><div class="sidebar-user-info"><div class="sidebar-user-name" id="mtOwNama">Owner</div><div class="sidebar-user-role">Pengelola aplikasi</div></div></div>' + '<a href="#" id="mtOwKeluar" class="sidebar-logout"><i class="bi bi-box-arrow-right"></i> Keluar</a></div></aside>' + '<div class="sidebar-overlay" id="mtOwOverlay"></div>' + '<div class="app-main"><header class="topbar"><button class="btn-hamburger" id="mtOwBurger" aria-label="Buka menu"><i class="bi bi-list"></i></button>' + '<h1 class="topbar-title" id="mtOwTitle">Ringkasan</h1><div class="topbar-filters"><span class="badge-pill" id="mtOwMaint"></span></div>' + '<div class="topbar-actions"><button class="btn-icon" id="mtOwDark" aria-label="Mode gelap"><i class="bi bi-moon-stars"></i></button></div></header>' + '<div id="mtOwSupBar"></div><main class="content-area" id="mtOwContent"></main>' + '<nav class="mt-bottom-nav" id="mtOwBottom"><a href="#" data-op="ringkasan"><i class="bi bi-speedometer2"></i>Ringkasan</a><a href="#" data-op="verifikasi"><i class="bi bi-patch-check"></i>Verifikasi<span class="mt-dot d-none" id="mtOwDot">0</span></a>' + '<a href="#" data-op="perusahaan"><i class="bi bi-buildings"></i>Perusahaan</a><a href="#" data-op="riwayat"><i class="bi bi-receipt"></i>Kuitansi</a><a href="#" data-op="__menu"><i class="bi bi-grid"></i>Lainnya</a></nav></div>';
  document.body.appendChild(sh);
  const tutup = function() {
   $("mtOwSidebar").classList.remove("show");
   $("mtOwOverlay").classList.remove("show");
  };
  sh.querySelectorAll("[data-op]").forEach(function(a) {
   a.addEventListener("click", function(e) {
    e.preventDefault();
    if (a.dataset.op === "__menu") {
     $("mtOwSidebar").classList.add("show");
     $("mtOwOverlay").classList.add("show");
     return;
    }
    ownerNav(a.dataset.op);
    tutup();
   });
  });
  $("mtOwBurger").onclick = function() {
   $("mtOwSidebar").classList.add("show");
   $("mtOwOverlay").classList.add("show");
  };
  $("mtOwOverlay").onclick = tutup;
  $("mtOwDark").onclick = toggleDarkMode;
  $("mtOwKeluar").onclick = function(e) {
   e.preventDefault();
   keluar();
  };
  return sh;
 }
 function ownerBoot() {
  setTimeout(function() {
   JHRD_LIB.siapkan([ "xlsx", "chart", "jspdf", "html2canvas" ]).then(function() {
    if (typeof stdPasangXlsx_ === "function") stdPasangXlsx_();
   }).catch(function() {});
  }, 1200);
  rpc("mtSayaOwner", []).then(function(o) {
   M.owner = o;
   $("view-login").className = "d-none";
   $("view-login").innerHTML = "";
   sembunyikanShell();
   const sh = bangunOwnerShell();
   sh.classList.remove("d-none");
   $("mtOwNama").textContent = o.nama;
   $("mtOwAvatar").textContent = inisial(o.nama);
   ownerBadge(o);
   const sb = $("mtOwSupBar");
   sb.innerHTML = o.dukungan ? '<div class="mt-banner mt-banner--support" style="position:static"><i class="bi bi-life-preserver"></i><div class="mt-banner-text"><b>Mode Dukungan masih aktif</b> untuk ' + esc(o.dukungan.tenantId) + '.</div><div class="mt-banner-actions"><button class="btn-outline-custom" id="mtOwSupLanjut">Lanjutkan</button><button class="mt-btn-support" id="mtOwSupKeluar" style="height:32px">Akhiri</button></div></div>' : "";
   if (o.dukungan) {
    $("mtOwSupLanjut").onclick = function() {
     layarMemuat("Membuka data perusahaan…");
     bootPengguna();
    };
    $("mtOwSupKeluar").onclick = function() {
     rpc("mtOwnerDukunganKeluar", []).then(function() {
      ownerBoot();
     });
    };
   }
   if (o.wajibGanti) gantiPasswordOwner(true);
   ownerNav(M.ownerPage || "ringkasan");
  }).catch(function(e) {
   if (e.kode !== "SESI_HABIS") {
    hapusSesi();
    ownerMasuk();
    showToast("error", e.message);
   }
  });
 }
 function ownerBadge(o) {
  const n = o.antrean || 0;
  [ $("mtOwBadge"), $("mtOwDot") ].forEach(function(b) {
   if (!b) return;
   b.textContent = n;
   b.classList.toggle("d-none", !n);
  });
  const mb = $("mtOwMaint");
  mb.className = "badge-pill " + (o.perawatan && o.perawatan.on ? "badge-warning" : "badge-success");
  mb.textContent = "Perawatan: " + (o.perawatan && o.perawatan.on ? "ON" : "OFF");
  rpc("mtOwnerPemantau", []).then(function(p) {
   const q = $("mtOwQuota");
   if (!q) return;
   const pers = p.drive.persen;
   q.innerHTML = '<div class="mt-quota-row"><div><span>Kuota email hari ini</span><b>' + (p.kuotaEmail === null ? "-" : p.kuotaEmail) + "</b></div></div>" + '<div class="mt-quota-row"><div><span>Drive terpakai</span><b>' + (pers === null ? "-" : pers + "%") + '</b></div><div class="mt-meter ' + (pers > 90 ? "is-full" : pers > 80 ? "is-warn" : "") + '"><span style="width:' + (pers || 0) + '%"></span></div></div>';
  }).catch(function() {});
 }
 function ownerNav(p) {
  M.ownerPage = p;
  document.querySelectorAll("#view-owner-shell [data-op]").forEach(function(a) {
   a.classList.toggle("active", a.dataset.op === p);
  });
  $("mtOwTitle").textContent = judulOwner(p);
  const c = $("mtOwContent");
  c.innerHTML = "";
  ({
   ringkasan: oRingkasan,
   perusahaan: oPerusahaan,
   verifikasi: oVerifikasi,
   riwayat: oRiwayat,
   dukungan: oDukungan,
   pengumuman: oPengumuman,
   tarif: oTarif,
   metode: oMetode,
   pemantau: oPemantau,
   perawatan: oPerawatan,
   tampilan: oTampilan
  })[p](c);
 }
 let chartDonasi = null;
 function oRingkasan(c, tahun) {
  c.innerHTML = loading();
  rpc("mtOwnerRingkasan", [ tahun || "" ]).then(function(d) {
   const j = d.jumlah, n = function(k) {
    return j[k] || 0;
   };
   const kpi = function(kls, label, ikon, val, sub, filter, attn) {
    return '<a href="#" class="mt-kpi mt-kpi--' + kls + (attn ? " mt-kpi--attention" : "") + '" data-fl="' + filter + '"><div class="mt-kpi-head"><span class="mt-kpi-label">' + label + '</span><span class="mt-kpi-icon"><i class="bi ' + ikon + '"></i></span></div>' + '<div class="mt-kpi-value">' + val + '</div><div class="mt-kpi-sub">' + sub + '</div><div class="mt-kpi-bar"><span style="width:' + (d.total ? Math.round(val / d.total * 100) : 0) + '%"></span></div></a>';
   };
   const t = d.tindakan;
   c.innerHTML = '<div class="page-header"><h2>Ringkasan</h2><div class="mt-row"><select class="field-select" id="orTahun" style="height:36px;width:auto">' + d.tahunAda.map(function(y) {
    return "<option" + (y === d.tahun ? " selected" : "") + ">" + y + "</option>";
   }).join("") + "</select>" + (t.bayar ? '<button class="btn-primary-custom" id="orVerif"><i class="bi bi-patch-check"></i> Verifikasi ' + t.bayar + " Pembayaran</button>" : "") + "</div></div>" + '<div class="mt-kpi-grid" style="margin-bottom:16px">' + kpi("success", "Aktif", "bi-check2-circle", n("AKTIF"), "langganan berbayar/khusus", "AKTIF") + kpi("neutral", "Gratis", "bi-gift", n("GRATIS"), "masa coba 1 bulan", "GRATIS") + kpi("warning", "Menunggu verifikasi", "bi-hourglass-split", n("MENUNGGU_VERIFIKASI"), "aktif sementara", "MENUNGGU_VERIFIKASI", n("MENUNGGU_VERIFIKASI") > 0) + kpi("warning", "Masa tenggang", "bi-exclamation-triangle", n("MASA_TENGGANG"), "7 hari setelah habis", "MASA_TENGGANG") + kpi("danger", "Hanya lihat", "bi-lock", n("HANYA_LIHAT"), "menunggu pembayaran", "HANYA_LIHAT") + "</div>" + '<p class="mt-muted" style="font-size:13px;margin:-6px 0 16px">Total ' + d.total + " perusahaan · Nonaktif " + n("NONAKTIF") + " · Menunggu persetujuan " + n("MENUNGGU_PERSETUJUAN") + " · Menunggu pembayaran " + n("MENUNGGU_PEMBAYARAN") + " · Penawaran " + n("MENUNGGU_PENAWARAN") + "</p>" + '<div class="mt-split"><div class="card-panel"><div class="card-panel-header"><h3>Donasi terverifikasi ' + esc(d.tahun) + '</h3><span class="mono fw-600">' + rp(d.totalTahun) + "</span></div>" + '<div style="height:260px"><canvas id="orChart"></canvas></div><a href="#" id="orTabel" style="font-size:12px;color:var(--primary)">Lihat sebagai tabel</a><div id="orTabelHost"></div></div>' + '<div class="mt-stack"><div class="card-panel" style="border:2px solid #F59E0B"><div class="card-panel-header"><h3>Perlu tindakan</h3></div>' + '<div class="mt-stack" style="gap:8px;font-size:14px">' + '<a href="#" data-go-op="verifikasi" class="mt-between"><span><i class="bi bi-patch-check"></i> Pembayaran menunggu verifikasi</span><b>' + t.bayar + "</b></a>" + '<a href="#" data-go-fl="MENUNGGU_PERSETUJUAN" class="mt-between"><span><i class="bi bi-gift"></i> Pendaftaran Gratis menunggu</span><b>' + t.gratis + "</b></a>" + '<a href="#" data-go-fl="MENUNGGU_PENAWARAN" class="mt-between"><span><i class="bi bi-envelope-paper"></i> Penawaran khusus (T7)</span><b>' + t.penawaran + "</b></a>" + (t.gagal ? '<a href="#" data-go-fl="GAGAL_DISIAPKAN" class="mt-between" style="color:var(--error)"><span><i class="bi bi-exclamation-octagon"></i> Gagal disiapkan</span><b>' + t.gagal + "</b></a>" : "") + "</div></div>" + '<div class="card-panel"><div class="card-panel-header"><h3>Habis ≤ 7 hari</h3></div>' + (d.segera.length ? d.segera.map(function(r) {
    return '<div class="mt-between" style="padding:8px 0;border-bottom:1px solid var(--border-default)"><div><b style="font-size:14px">' + esc(r.nama) + '</b><div class="mt-muted" style="font-size:12px">' + lencana(r.status, r.statusLabel) + " " + (r.sisaHari !== null ? r.sisaHari >= 0 ? "sisa " + r.sisaHari + " hari" : "lewat " + Math.abs(r.sisaHari) + " hari" : "") + "</div></div>" + (r.waLink ? '<a class="btn-outline-custom" href="' + esc(r.waLink) + '" target="_blank" rel="noopener" style="height:32px;color:#16A34A;border-color:#16A34A"><i class="bi bi-whatsapp"></i> WA</a>' : "") + "</div>";
   }).join("") : '<p class="mt-muted" style="margin:0">Tidak ada.</p>') + "</div></div></div>";
   $("orTahun").onchange = function() {
    oRingkasan(c, this.value);
   };
   if ($("orVerif")) $("orVerif").onclick = function() {
    ownerNav("verifikasi");
   };
   c.querySelectorAll("[data-fl]").forEach(function(a) {
    a.onclick = function(e) {
     e.preventDefault();
     M.filterOwner = a.dataset.fl;
     ownerNav("perusahaan");
    };
   });
   c.querySelectorAll("[data-go-fl]").forEach(function(a) {
    a.onclick = function(e) {
     e.preventDefault();
     M.filterOwner = a.dataset.goFl;
     ownerNav("perusahaan");
    };
   });
   c.querySelectorAll("[data-go-op]").forEach(function(a) {
    a.onclick = function(e) {
     e.preventDefault();
     ownerNav(a.dataset.goOp);
    };
   });
   const bln = (new Date).getMonth(), iniTahun = String((new Date).getFullYear()) === String(d.tahun);
   if (typeof Chart !== "undefined") {
    if (chartDonasi) {
     try {
      chartDonasi.destroy();
     } catch (e) {}
    }
    chartDonasi = new Chart($("orChart"), {
     type: "bar",
     data: {
      labels: BULAN,
      datasets: [ {
       label: "Donasi",
       data: d.donasiBulanan,
       backgroundColor: d.donasiBulanan.map(function(_, i) {
        return iniTahun && i === bln ? "#2563EB" : "#94A3B8";
       }),
       borderRadius: 6
      } ]
     },
     options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
       legend: {
        display: false
       },
       tooltip: {
        callbacks: {
         label: function(x) {
          return rp(x.raw);
         }
        }
       }
      },
      scales: {
       y: {
        ticks: {
         callback: function(v) {
          return v >= 1e6 ? v / 1e6 + " jt" : v >= 1e3 ? v / 1e3 + " rb" : v;
         }
        }
       }
      }
     }
    });
   }
   $("orTabel").onclick = function(e) {
    e.preventDefault();
    $("orTabelHost").innerHTML = '<table class="data-table" style="margin-top:8px"><thead><tr><th>Bulan</th><th class="mt-num">Donasi</th></tr></thead><tbody>' + d.donasiBulanan.map(function(v, i) {
     return "<tr><td>" + BULAN_P[i] + '</td><td class="mt-num mono">' + rp(v) + "</td></tr>";
    }).join("") + "</tbody></table>";
   };
  }).catch(function(e) {
   c.innerHTML = errBox(e.message, "orRetry");
   $("orRetry").onclick = function() {
    oRingkasan(c);
   };
  });
 }
 function oPerusahaan(c) {
  c.innerHTML = loading();
  rpc("mtOwnerPerusahaan", []).then(function(rows) {
   const st = {
    q: "",
    fl: M.filterOwner || "",
    paket: "",
    tingkat: "",
    urut: "dibuat",
    hal: 1
   };
   M.filterOwner = "";
   const TABS = [ [ "", "Semua" ], [ "AKTIF", "Aktif" ], [ "GRATIS", "Gratis" ], [ "MENUNGGU", "Menunggu" ], [ "MASA_TENGGANG", "Tenggang" ], [ "HANYA_LIHAT", "Hanya lihat" ], [ "NONAKTIF", "Nonaktif" ] ];
   c.innerHTML = '<div class="page-header"><h2>Perusahaan</h2><button class="btn-outline-custom" id="opEks"><i class="bi bi-file-earmark-excel"></i> Ekspor Excel</button></div>' + '<div class="tabs-underline" id="opTabs" style="margin-bottom:12px;overflow-x:auto">' + TABS.map(function(t) {
    return '<span class="tab-item" data-tab="' + t[0] + '">' + t[1] + "</span>";
   }).join("") + "</div>" + '<div class="mt-row" style="margin-bottom:12px"><input class="field-input" id="opQ" placeholder="Cari nama / kode / email" style="max-width:280px">' + '<select class="field-select" id="opPaket" style="width:auto"><option value="">Semua paket</option><option>GRATIS</option><option>BERBAYAR</option><option>KHUSUS</option></select>' + '<select class="field-select" id="opTk" style="width:auto"><option value="">Semua tingkat</option>' + [ "T1", "T2", "T3", "T4", "T5", "T6", "T7" ].map(function(t) {
    return "<option>" + t + "</option>";
   }).join("") + "</select>" + '<select class="field-select" id="opUrut" style="width:auto"><option value="dibuat">Terbaru</option><option value="nama">Nama A–Z</option><option value="akhir">Berakhir paling dekat</option></select></div>' + '<div class="table-wrap"><table class="data-table"><thead><tr><th>Perusahaan</th><th>Kode</th><th>Paket</th><th>Status</th><th>Berakhir</th><th>PJ</th></tr></thead><tbody id="opBody"></tbody></table></div>' + '<div class="mt-between" style="margin-top:10px"><span class="mt-muted" id="opInfo" style="font-size:13px"></span><div class="mt-row"><button class="btn-outline-custom" id="opPrev" style="height:32px">‹</button><button class="btn-outline-custom" id="opNext" style="height:32px">›</button></div></div>';
   const saring = function() {
    const q = st.q.toLowerCase();
    let r = rows.filter(function(x) {
     if (st.fl === "MENUNGGU") {
      if ([ "MENUNGGU_VERIFIKASI", "MENUNGGU_PERSETUJUAN", "MENUNGGU_PEMBAYARAN", "MENUNGGU_PENAWARAN" ].indexOf(x.status) < 0) return false;
     } else if (st.fl && x.status !== st.fl) return false;
     if (st.fl === "" && x.status === "DIHAPUS") return false;
     if (st.paket && x.paket !== st.paket) return false;
     if (st.tingkat && x.tingkat !== st.tingkat) return false;
     return !q || [ x.nama, x.kode, x.email, x.pj, x.id ].join(" ").toLowerCase().indexOf(q) >= 0;
    });
    r.sort(function(a, b) {
     return st.urut === "nama" ? String(a.nama).localeCompare(b.nama) : st.urut === "akhir" ? String(a.akhir || "9999").localeCompare(b.akhir || "9999") : String(b.dibuat).localeCompare(a.dibuat) || String(b.id).localeCompare(a.id);
    });
    return r;
   };
   const gambar = function() {
    const r = saring(), per = 20, maks = Math.max(1, Math.ceil(r.length / per));
    st.hal = Math.min(st.hal, maks);
    document.querySelectorAll("#opTabs [data-tab]").forEach(function(t) {
     t.classList.toggle("active", t.dataset.tab === ([ "MENUNGGU_PERSETUJUAN", "MENUNGGU_PENAWARAN", "MENUNGGU_VERIFIKASI", "GAGAL_DISIAPKAN" ].indexOf(st.fl) >= 0 ? "" : st.fl));
    });
    $("opBody").innerHTML = r.slice((st.hal - 1) * per, st.hal * per).map(function(x) {
     return '<tr data-id="' + esc(x.id) + '" style="cursor:pointer"><td><div class="mt-row" style="flex-wrap:nowrap"><span class="mt-company-logo" style="width:32px;height:32px;font-size:11px">' + logoHtml({
      logo: x.logo,
      nama: x.nama
     }) + "</span><div><b>" + esc(x.nama) + '</b><div class="mt-muted" style="font-size:12px">' + esc(x.id) + " · " + esc(x.kota || "") + "</div></div></div></td>" + '<td><span class="mt-code">' + esc(x.kode) + "</span></td><td>" + esc(x.paket) + (x.tingkat ? " · " + esc(x.tingkat) : "") + "</td><td>" + lencana(x.status, x.statusLabel) + "</td>" + "<td>" + (x.akhir ? tglPendek(x.akhir) + (x.sisaHari !== null && x.sisaHari <= 7 ? ' <span class="mt-age">' + (x.sisaHari >= 0 ? x.sisaHari + " hr" : "lewat") + "</span>" : "") : "-") + '</td><td style="font-size:12px">' + esc(x.pj) + '<div class="mt-muted">' + esc(x.email) + "</div></td></tr>";
    }).join("") || '<tr><td colspan="6" class="mt-muted" style="text-align:center;padding:24px">Tidak ada data.</td></tr>';
    $("opInfo").textContent = r.length + " perusahaan · halaman " + st.hal + "/" + maks;
    $("opPrev").disabled = st.hal <= 1;
    $("opNext").disabled = st.hal >= maks;
    $("opBody").querySelectorAll("[data-id]").forEach(function(tr) {
     tr.onclick = function() {
      oDetail(c, tr.dataset.id);
     };
    });
   };
   c.querySelectorAll("#opTabs [data-tab]").forEach(function(t) {
    t.onclick = function() {
     st.fl = t.dataset.tab;
     st.hal = 1;
     gambar();
    };
   });
   $("opQ").oninput = function() {
    st.q = this.value;
    st.hal = 1;
    gambar();
   };
   $("opPaket").onchange = function() {
    st.paket = this.value;
    gambar();
   };
   $("opTk").onchange = function() {
    st.tingkat = this.value;
    gambar();
   };
   $("opUrut").onchange = function() {
    st.urut = this.value;
    gambar();
   };
   $("opPrev").onclick = function() {
    st.hal--;
    gambar();
   };
   $("opNext").onclick = function() {
    st.hal++;
    gambar();
   };
   $("opEks").onclick = function() {
    eksporXlsx("Perusahaan_JurnalHRD_" + hariIni() + ".xlsx", saring().map(function(x) {
     return {
      ID: x.id,
      Kode: x.kode,
      Nama: x.nama,
      Kota: x.kota,
      PJ: x.pj,
      Email: x.email,
      WA: x.wa,
      Paket: x.paket,
      Tingkat: x.tingkat,
      Periode: x.periode,
      Status: x.statusLabel,
      Mulai: x.mulai,
      Berakhir: x.akhir,
      SisaHari: x.sisaHari,
      KaryawanDaftar: x.jumlahDaftar,
      Dibuat: x.dibuat
     };
    }));
   };
   gambar();
  }).catch(function(e) {
   c.innerHTML = errBox(e.message);
  });
 }
 function oDetail(c, id) {
  c.innerHTML = loading("Memuat detail…");
  rpc("mtOwnerDetail", [ id ]).then(function(d) {
   const aksi = [];
   if (d.status === "MENUNGGU_PERSETUJUAN") {
    aksi.push('<button class="mt-btn-success" data-ak="setuju"><i class="bi bi-check2"></i> Setujui Gratis</button>');
    aksi.push('<button class="btn-outline-custom" data-ak="tolak" style="color:var(--error)">Tolak…</button>');
   }
   if ([ "MENUNGGU_PENAWARAN", "MENUNGGU_PEMBAYARAN" ].indexOf(d.status) >= 0) aksi.push('<button class="btn-outline-custom" data-ak="tolak" style="color:var(--error)">Tolak pendaftaran…</button>');
   if (!d.siap && [ "GAGAL_DISIAPKAN", "AKTIF", "MENUNGGU_VERIFIKASI", "HANYA_LIHAT" ].indexOf(d.status) >= 0) aksi.push('<button class="btn-primary-custom" data-ak="siapkan">Siapkan lemari data</button>');
   if (d.siap) {
    aksi.push('<button class="mt-btn-support" data-ak="dukungan" style="height:40px"><i class="bi bi-life-preserver"></i> Mode Dukungan</button>');
    aksi.push('<button class="btn-outline-custom" data-ak="perpanjang">Perpanjang manual</button>');
    aksi.push('<button class="btn-outline-custom" data-ak="catat">Catat pembayaran</button>');
    aksi.push(d.status === "NONAKTIF" ? '<button class="btn-outline-custom" data-ak="aktif">Aktifkan kembali</button>' : '<button class="btn-outline-custom" data-ak="nonaktif" style="color:var(--error)">Nonaktifkan</button>');
   }
   aksi.push('<button class="btn-outline-custom" data-ak="ubah">Ubah tingkat / nominal</button>');
   c.innerHTML = '<div class="page-header"><div><a href="#" id="odBack" style="font-size:13px;color:var(--primary)"><i class="bi bi-arrow-left"></i> Semua perusahaan</a><h2 style="margin-top:4px">' + esc(d.nama) + '</h2></div><div class="mt-row">' + lencana(d.status, d.statusLabel) + '<span class="mt-code">' + esc(d.kode) + "</span></div></div>" + '<div class="mt-row" style="margin-bottom:16px">' + aksi.join("") + "</div>" + '<div class="mt-split"><div class="mt-stack">' + '<div class="card-panel"><div class="card-panel-header"><h3>Profil & langganan</h3></div><div class="mt-match" style="font-size:14px;gap:8px 16px">' + [ [ "ID", d.id ], [ "Nama tampilan", d.tampil ], [ "Alamat", (d.alamat || "-") + (d.kota ? ", " + d.kota : "") ], [ "Bidang", d.sektor || "-" ], [ "Penanggung jawab", d.pj ], [ "Email PJ", d.email ], [ "WhatsApp", d.wa ], [ "Admin aplikasi", d.adminEmail || "-" ], [ "Paket", d.paket + (d.tingkat ? " · " + d.tingkat : "") + (d.periode ? " · " + d.periode : "") ], [ "Nominal khusus", d.nominalKhusus ? rp(d.nominalKhusus) + "/bln" : "-" ], [ "Mulai", tglPendek(d.mulai) ], [ "Berakhir", d.akhir ? tglPendek(d.akhir) + (d.sisaHari !== null ? " (" + (d.sisaHari >= 0 ? "sisa " + d.sisaHari : "lewat " + Math.abs(d.sisaHari)) + " hari)" : "") : "Tanpa batas" ], [ "Karyawan aktif", (d.karyawanAktif === null ? "-" : d.karyawanAktif) + " / " + (d.batas >= 999999 ? "∞" : d.batas) + " (daftar: " + d.jumlahDaftar + ")" ], [ "Aktif sementara", d.provisional ? "Ya (menunggu verifikasi)" : d.sudahProvisional ? "Sudah pernah dipakai" : "Belum pernah" ], [ "Hanya lihat sejak", d.tglHanyaLihat || "-" ], [ "Jadwal hapus", d.tglHapus || "-" ], [ "Tingkat berikutnya", d.tingkatBerikut || "-" ], [ "Terdaftar", tglPendek(d.dibuat) ] ].map(function(x) {
    return '<div><div class="mt-muted" style="font-size:12px">' + x[0] + "</div><div>" + esc(x[1]) + "</div></div>";
   }).join("") + "</div>" + (d.catatan ? '<div class="mt-callout" style="margin-top:12px"><i class="bi bi-journal-text"></i><div style="white-space:pre-line">' + esc(d.catatan) + "</div></div>" : "") + (d.siap ? '<div class="field-group" style="margin-top:12px"><label class="field-label">Tautan masuk perusahaan</label><div class="mt-row" style="flex-wrap:nowrap"><input class="field-input mono" readonly value="' + esc(d.tautan) + '" style="font-size:12px"><button class="mt-copy" data-copy="' + esc(d.tautan) + '"><i class="bi bi-copy"></i> Salin</button></div></div>' : "") + "</div>" + '<div class="card-panel"><div class="card-panel-header"><h3>Riwayat pembayaran & kuitansi</h3></div>' + (d.pembayaran.length ? '<div class="table-wrap" style="box-shadow:none"><table class="data-table"><thead><tr><th>Tanggal</th><th>Jenis</th><th class="mt-num">Nominal</th><th>Status</th><th></th></tr></thead><tbody>' + d.pembayaran.map(function(p) {
    return "<tr><td>" + tglPendek(p.dibuat) + "</td><td>" + esc(LABEL_JENIS[p.jenis] || p.jenis) + " " + esc(p.tingkat) + '</td><td class="mt-num mono">' + rp(p.nominal) + "</td><td>" + lencana(p.status, LABEL_BAYAR[p.status]) + "</td><td>" + (p.punyaKuitansi ? '<button class="btn-ghost-custom" data-okw="' + esc(p.id) + '" style="height:28px;font-size:12px">Kuitansi</button>' : "") + "</td></tr>";
   }).join("") + "</tbody></table></div>" : '<p class="mt-muted" style="margin:0">Belum ada.</p>') + "</div></div>" + '<div class="mt-stack"><div class="card-panel"><div class="card-panel-header"><h3>Pengguna (staf)</h3></div>' + (d.akun.length ? d.akun.map(function(a) {
    return '<div class="mt-between" style="padding:6px 0;border-bottom:1px solid var(--border-default);font-size:13px"><span><b>' + esc(a.nama || "-") + '</b><br><span class="mt-muted">' + esc(a.email) + '</span></span><span class="mt-muted" style="font-size:12px">' + esc(a.loginTerakhir || "belum login") + "</span></div>";
   }).join("") : '<p class="mt-muted" style="margin:0">Belum ada akun aktif.</p>') + "</div>" + '<div class="card-panel"><div class="card-panel-header"><h3>Log akses dukungan</h3></div>' + (d.dukungan.length ? '<div class="mt-log">' + d.dukungan.map(function(x) {
    return '<div class="mt-log-item' + (x.sensitif ? " is-sensitive" : "") + '"><div class="mt-log-top"><span>' + esc(x.mulai) + '</span><span class="mt-log-dur">' + esc(x.aksi) + ' aksi</span></div><div class="mt-log-reason">"' + esc(x.alasan) + '"</div></div>';
   }).join("") + "</div>" : '<p class="mt-muted" style="margin:0">Belum ada.</p>') + "</div>" + (d.siap ? '<div class="card-panel"><div class="card-panel-header"><h3>Backup & ekspor</h3><button class="btn-outline-custom" id="odBackup" style="height:32px">Backup sekarang</button></div>' + (d.backup.length ? d.backup.map(function(b) {
    return '<div class="mt-between" style="padding:6px 0;border-bottom:1px solid var(--border-default);font-size:12px"><span>' + esc(b.nama) + '<br><span class="mt-muted">' + esc(b.waktu) + '</span></span><button class="btn-ghost-custom" data-restore="' + esc(b.id) + '" style="height:28px;font-size:12px">Pulihkan</button></div>';
   }).join("") : '<p class="mt-muted" style="margin:0">Belum ada backup.</p>') + '<div class="mt-row" style="margin-top:12px"><button class="btn-outline-custom" id="odEksData" style="height:32px"><i class="bi bi-file-earmark-spreadsheet"></i> Ekspor data</button><button class="btn-outline-custom" id="odEksFoto" style="height:32px"><i class="bi bi-file-zip"></i> Ekspor foto</button></div><div id="odEksHasil" style="margin-top:8px"></div></div>' : "") + "</div></div>";
   pasangSalin(c);
   $("odBack").onclick = function(e) {
    e.preventDefault();
    oPerusahaan(c);
   };
   const ulang = function() {
    oDetail(c, id);
   };
   c.querySelectorAll("[data-okw]").forEach(function(b) {
    b.onclick = function() {
     busy(b, true, "…");
     rpc("mtOwnerKuitansi", [ b.dataset.okw ]).then(function(k) {
      busy(b, false);
      unduhBase64(k.base64, k.nama, k.mime);
     }).catch(function(e) {
      busy(b, false);
      showToast("error", e.message);
     });
    };
   });
   c.querySelectorAll("[data-restore]").forEach(function(b) {
    b.onclick = function() {
     if (!confirm("Pulihkan data dari backup ini? Data saat ini dibackup dulu otomatis.")) return;
     busy(b, true, "…");
     rpc("mtOwnerRestore", [ id, b.dataset.restore ]).then(function() {
      showToast("success", "Data dipulihkan.");
      ulang();
     }).catch(function(e) {
      busy(b, false);
      showToast("error", e.message);
     });
    };
   });
   if ($("odBackup")) $("odBackup").onclick = function() {
    const b = this;
    busy(b, true, "Membuat backup…");
    rpc("mtOwnerBackupSekarang", [ id ]).then(function() {
     showToast("success", "Backup dibuat.");
     ulang();
    }).catch(function(e) {
     busy(b, false);
     showToast("error", e.message);
    });
   };
   [ "Data", "Foto" ].forEach(function(j) {
    const b = $("odEks" + j);
    if (b) b.onclick = function() {
     busy(b, true, "Menyiapkan…");
     rpc("mtOwnerEkspor", [ id, j.toLowerCase() === "foto" ? "foto" : "data" ]).then(function(h) {
      busy(b, false);
      $("odEksHasil").innerHTML = hasilEksporHtml(h);
     }).catch(function(e) {
      busy(b, false);
      showToast("error", e.message);
     });
    };
   });
   c.querySelectorAll("[data-ak]").forEach(function(b) {
    b.onclick = function() {
     const ak = b.dataset.ak;
     if (ak === "setuju") {
      if (!confirm("Setujui Paket Gratis untuk " + d.nama + "? Lemari data dibuat dan email dikirim.")) return;
      busy(b, true, "Menyiapkan (±30 detik)…");
      rpc("mtOwnerSetujuiGratis", [ id ]).then(function() {
       showToast("success", "Disetujui.");
       ulang();
      }).catch(function(e) {
       busy(b, false);
       showToast("error", e.message);
      });
     }
     if (ak === "siapkan") {
      busy(b, true, "Menyiapkan…");
      rpc("mtOwnerSiapkanUlang", [ id ]).then(function() {
       showToast("success", "Lemari siap.");
       ulang();
      }).catch(function(e) {
       busy(b, false);
       showToast("error", e.message);
      });
     }
     if (ak === "tolak") formModal("Tolak pendaftaran", '<label class="field-label">Alasan (dikirim ke email PJ)</label><textarea class="field-input" id="fmA" rows="3"></textarea>', function() {
      return rpc("mtOwnerTolakDaftar", [ id, $("fmA").value ]);
     }, ulang);
     if (ak === "perpanjang") formModal("Perpanjang manual", '<div class="field-group"><label class="field-label">Tambah hari</label><input class="field-input" id="fmH" type="number" min="1" value="30"></div><div class="field-group"><label class="field-label">Catatan</label><input class="field-input" id="fmC"></div>', function() {
      return rpc("mtOwnerPerpanjang", [ id, {
       hari: $("fmH").value,
       catatan: $("fmC").value
      } ]);
     }, ulang);
     if (ak === "nonaktif") {
      if (!confirm("Nonaktifkan " + d.nama + "? Semua pengguna perusahaan dikeluarkan dan tidak bisa masuk.")) return;
      rpc("mtOwnerAktifNonaktif", [ id, false ]).then(function(m) {
       showToast("success", "Dinonaktifkan.");
       ulang();
      }).catch(function(e) {
       showToast("error", e.message);
      });
     }
     if (ak === "aktif") rpc("mtOwnerAktifNonaktif", [ id, true ]).then(function() {
      showToast("success", "Diaktifkan kembali.");
      ulang();
     }).catch(function(e) {
      showToast("error", e.message);
     });
     if (ak === "ubah") formModal("Ubah tingkat / nominal", '<div class="field-group"><label class="field-label">Paket</label><select class="field-select" id="fmP">' + [ "GRATIS", "BERBAYAR", "KHUSUS" ].map(function(p) {
      return "<option" + (p === d.paket ? " selected" : "") + ">" + p + "</option>";
     }).join("") + "</select></div>" + '<div class="field-group"><label class="field-label">Tingkat</label><select class="field-select" id="fmT"><option value="">-</option>' + [ "T1", "T2", "T3", "T4", "T5", "T6", "T7" ].map(function(t) {
      return "<option" + (t === d.tingkat ? " selected" : "") + ">" + t + "</option>";
     }).join("") + "</select></div>" + '<div class="field-group"><label class="field-label">Nominal khusus per bulan (T7)</label><input class="field-input" id="fmN" type="number" min="0" value="' + (d.nominalKhusus || "") + '"></div>' + '<div class="field-group"><label class="field-label">Berakhir (kosong = tanpa batas untuk KHUSUS)</label><input class="field-input" id="fmE" type="date" value="' + esc(d.akhir || "") + '"></div>' + '<div class="field-group"><label class="field-label">Catatan Owner</label><textarea class="field-input" id="fmCat" rows="2">' + esc(d.catatan || "") + "</textarea></div>", function() {
      return rpc("mtOwnerUbahTingkat", [ id, {
       paket: $("fmP").value,
       tingkat: $("fmT").value,
       nominalKhusus: $("fmN").value,
       akhirAktif: $("fmE").value,
       catatan: $("fmCat").value
      } ]);
     }, ulang);
     if (ak === "catat") formModal("Catat pembayaran manual", '<p class="text-sm mt-muted">Untuk pembayaran yang diterima di luar aplikasi. Langsung terverifikasi & kuitansi terbit.</p>' + '<div class="mt-match"><div class="field-group"><label class="field-label">Jenis</label><select class="field-select" id="fmJ"><option value="PERPANJANG">Perpanjang</option><option value="UPGRADE">Naik tingkat</option></select></div>' + '<div class="field-group"><label class="field-label">Tingkat</label><select class="field-select" id="fmT2">' + [ "T1", "T2", "T3", "T4", "T5", "T6", "T7" ].map(function(t) {
      return "<option" + (t === d.tingkat ? " selected" : "") + ">" + t + "</option>";
     }).join("") + "</select></div></div>" + '<div class="mt-match"><div class="field-group"><label class="field-label">Periode</label><select class="field-select" id="fmPer"><option value="BULANAN">Bulanan</option><option value="TAHUNAN">Tahunan</option></select></div>' + '<div class="field-group"><label class="field-label">Jumlah bulan</label><input class="field-input" id="fmB" type="number" min="1" max="24" value="1"></div></div>' + '<div class="mt-match"><div class="field-group"><label class="field-label">Nominal diterima</label><input class="field-input" id="fmNom" type="number" min="1000"></div>' + '<div class="field-group"><label class="field-label">Tanggal diterima</label><input class="field-input" id="fmTgl" type="date" value="' + hariIni() + '"></div></div>' + '<div class="field-group"><label class="field-label">Catatan</label><input class="field-input" id="fmCt"></div>', function() {
      return rpc("mtOwnerCatatManual", [ id, {
       jenis: $("fmJ").value,
       tingkat: $("fmT2").value,
       periode: $("fmPer").value,
       jumlahBulan: $("fmB").value,
       nominal: $("fmNom").value,
       tglTransfer: $("fmTgl").value,
       catatan: $("fmCt").value
      } ]);
     }, ulang);
     if (ak === "dukungan") {
      M.dukunganPilih = id;
      ownerNav("dukungan");
     }
    };
   });
  }).catch(function(e) {
   c.innerHTML = errBox(e.message);
  });
 }
 function formModal(judul, body, kirim, sesudah) {
  openModal(judul, body + '<div id="fmErr" class="field-error d-none"></div>', '<button class="btn-outline-custom" onclick="closeModal()">Batal</button><button class="btn-primary-custom" id="fmOk">Simpan</button>');
  $("fmOk").onclick = function() {
   const b = this;
   busy(b, true, "Menyimpan…");
   kirim().then(function(r) {
    closeModal();
    showToast("success", "Berhasil.");
    if (sesudah) sesudah(r);
   }).catch(function(e) {
    busy(b, false);
    $("fmErr").textContent = e.message;
    $("fmErr").classList.remove("d-none");
   });
  };
 }
 function oVerifikasi(c) {
  c.innerHTML = loading();
  rpc("mtOwnerAntrean", []).then(function(list) {
   if (M.owner) {
    M.owner.antrean = list.length;
    ownerBadge(M.owner);
   }
   if (!list.length) {
    c.innerHTML = '<div class="page-header"><h2>Verifikasi Pembayaran</h2></div><div class="card-panel" style="text-align:center;padding:40px"><i class="bi bi-check2-all" style="font-size:36px;color:var(--success)"></i><p class="fw-600" style="margin:8px 0 0">Tidak ada pembayaran yang menunggu.</p></div>';
    return;
   }
   c.innerHTML = '<div class="page-header"><h2>Verifikasi Pembayaran</h2><span class="mt-muted">' + list.length + ' menunggu</span></div><div class="mt-split mt-split--wide-aside"><div class="mt-queue" id="ovQ"></div><div class="card-panel" id="ovD"></div></div>';
   let aktif = list[0].id;
   const umur = function(s) {
    const d = Math.floor((Date.now() - new Date(String(s).replace(" ", "T") + ":00+07:00")) / 36e5);
    return isNaN(d) ? "" : d < 24 ? d + " jam" : Math.floor(d / 24) + " hari";
   };
   const gambarQ = function() {
    $("ovQ").innerHTML = list.map(function(p) {
     return '<button class="mt-queue-item' + (p.id === aktif ? " is-active" : "") + '" data-q="' + esc(p.id) + '"><div class="mt-queue-top"><span class="mt-code">' + esc(p.kodePerusahaan) + '</span><span class="mt-age">' + umur(p.dibuat) + "</span></div>" + '<div class="mt-queue-name">' + esc(p.namaPerusahaan) + '</div><div class="mt-queue-amount mono">' + rp(p.nominal) + '</div><div class="mt-queue-meta"><div>Jenis<b>' + esc(LABEL_JENIS[p.jenis]) + " " + esc(p.tingkat) + "</b></div><div>Metode<b>" + esc(p.metode) + "</b></div>" + "<div>Tgl transfer<b>" + tglPendek(p.tglTransfer) + "</b></div><div>Status<b>" + (p.sementara ? "Aktif sementara" : "Belum aktif") + "</b></div></div></button>";
    }).join("");
    $("ovQ").querySelectorAll("[data-q]").forEach(function(b) {
     b.onclick = function() {
      aktif = b.dataset.q;
      gambarQ();
      detail();
     };
    });
   };
   const detail = function() {
    const p = list.find(function(x) {
     return x.id === aktif;
    });
    const el = $("ovD");
    el.innerHTML = '<div class="card-panel-header"><h3>' + esc(p.namaPerusahaan) + "</h3>" + lencana("MENUNGGU", "Menunggu") + "</div>" + '<div class="mt-proof" id="ovBukti"><div class="spinner-border spinner-border-sm"></div></div>' + '<div class="mt-match" style="margin-top:14px"><div><div class="field-label">Tagihan seharusnya</div><div class="mt-expect">' + rp(p.nominal) + "</div></div>" + '<div><label class="field-label" for="ovNom">Nominal diterima</label><input class="field-input mono is-ok" id="ovNom" type="number" value="' + p.nominal + '"><div id="ovCocok" style="font-size:12px;margin-top:4px;color:var(--success)">Sesuai</div></div></div>' + '<div class="mt-muted" style="font-size:13px;margin:10px 0">Pengirim: <b>' + esc(p.pengirim) + "</b> · " + esc(LABEL_JENIS[p.jenis]) + " " + esc(p.tingkat) + (p.jenis === "UPGRADE" ? "" : " · " + (p.periode === "TAHUNAN" ? "1 tahun" : p.jumlahBulan + " bulan")) + (p.akhirBaru ? " · berlaku s.d. " + tglPendek(p.akhirBaru) : "") + "</div>" + '<div class="mt-callout" style="margin-bottom:12px"><i class="bi bi-bank"></i><div>Cocokkan dengan mutasi rekening/dompet Anda. Kode unik <b class="mono">' + ("00" + p.kodeUnik).slice(-3) + "</b> membantu mencocokkan.</div></div>" + '<div class="field-group"><label class="field-label" for="ovCat">Catatan (opsional)</label><input class="field-input" id="ovCat" maxlength="200"></div>' + '<div class="mt-verify-actions"><button class="btn-outline-custom" id="ovTolak" style="color:var(--error);height:44px">Tolak…</button><button class="mt-btn-success" id="ovOk"><i class="bi bi-patch-check"></i> Verifikasi & Terbitkan Kuitansi</button></div>';
    const nom = $("ovNom");
    nom.oninput = function() {
     const v = Number(nom.value) || 0, s = $("ovCocok");
     nom.classList.toggle("is-ok", v === p.nominal);
     nom.classList.toggle("is-short", v < p.nominal);
     s.style.color = v === p.nominal ? "var(--success)" : v < p.nominal ? "var(--warning-text)" : "var(--info-text)";
     s.textContent = v === p.nominal ? "Sesuai" : v < p.nominal ? "Kurang " + rp(p.nominal - v) : "Lebih " + rp(v - p.nominal);
    };
    rpc("mtOwnerBukti", [ p.id ]).then(function(b) {
     const box = $("ovBukti");
     if (!box) return;
     const src = "data:" + b.mime + ";base64," + b.base64;
     box.innerHTML = (b.mime.indexOf("image") === 0 ? '<img src="' + src + '" alt="Bukti transfer">' : '<iframe src="' + src + '" style="width:100%;height:480px;border:0" title="Bukti"></iframe>') + '<div class="mt-proof-tools"><button class="btn-icon" id="ovUnduh" aria-label="Unduh"><i class="bi bi-download"></i></button></div>';
     $("ovUnduh").onclick = function() {
      unduhBase64(b.base64, b.nama, b.mime);
     };
    }).catch(function(e) {
     const box = $("ovBukti");
     if (box) box.innerHTML = '<span class="mt-muted">' + esc(e.message) + "</span>";
    });
    const selesai = function() {
     list = list.filter(function(x) {
      return x.id !== p.id;
     });
     if (M.owner) {
      M.owner.antrean = list.length;
      ownerBadge(M.owner);
     }
     if (!list.length) return oVerifikasi(c);
     aktif = list[0].id;
     gambarQ();
     detail();
    };
    $("ovOk").onclick = function() {
     const v = Number(nom.value) || 0;
     if (v < p.nominal && !confirm("Nominal diterima kurang " + rp(p.nominal - v) + ". Tetap verifikasi?")) return;
     const b = this;
     busy(b, true, "Memverifikasi…");
     rpc("mtOwnerVerifikasiBayar", [ p.id, {
      nominalDiterima: v,
      catatan: $("ovCat").value
     } ]).then(function(r) {
      showToast("success", "Terverifikasi. Kuitansi " + r.kuitansi + " terbit.");
      selesai();
     }).catch(function(e) {
      busy(b, false);
      showToast("error", e.message);
     });
    };
    $("ovTolak").onclick = function() {
     formModal("Tolak pembayaran", '<label class="field-label">Alasan (min. 10 karakter, dikirim ke email perusahaan)</label><textarea class="field-input" id="fmA" rows="3"></textarea>', function() {
      if ($("fmA").value.trim().length < 10) return Promise.reject(new Error("Alasan minimal 10 karakter."));
      return rpc("mtOwnerTolakBayar", [ p.id, $("fmA").value ]);
     }, selesai);
    };
   };
   gambarQ();
   detail();
  }).catch(function(e) {
   c.innerHTML = errBox(e.message);
  });
 }
 function oRiwayat(c) {
  c.innerHTML = loading();
  rpc("mtOwnerRiwayat", []).then(function(rows) {
   const st = {
    q: "",
    status: "",
    dari: "",
    sampai: ""
   };
   c.innerHTML = '<div class="page-header"><h2>Riwayat Pembayaran & Kuitansi</h2><button class="btn-outline-custom" id="rwEks"><i class="bi bi-file-earmark-excel"></i> Ekspor Excel</button></div>' + '<div class="mt-row" style="margin-bottom:12px"><input class="field-input" id="rwQ" placeholder="Cari perusahaan / no. kuitansi" style="max-width:260px">' + '<select class="field-select" id="rwSt" style="width:auto"><option value="">Semua status</option><option value="TERVERIFIKASI">Terverifikasi</option><option value="MENUNGGU">Menunggu</option><option value="DITOLAK">Ditolak</option></select>' + '<input class="field-input" type="date" id="rwDari" style="width:auto"><input class="field-input" type="date" id="rwSampai" style="width:auto"></div>' + '<div class="table-wrap"><table class="data-table"><thead><tr><th>Tanggal</th><th>Perusahaan</th><th>Jenis</th><th class="mt-num">Nominal</th><th>Metode</th><th>Status</th><th>Kuitansi</th></tr></thead><tbody id="rwBody"></tbody></table></div><div class="mt-muted" id="rwTotal" style="margin-top:8px;font-size:13px"></div>';
   const saring = function() {
    const q = st.q.toLowerCase();
    return rows.filter(function(r) {
     const t = String(r.diverifikasi || r.dibuat).slice(0, 10);
     return (!st.status || r.status === st.status) && (!st.dari || t >= st.dari) && (!st.sampai || t <= st.sampai) && (!q || [ r.namaPerusahaan, r.kodePerusahaan, r.noKuitansi, r.id ].join(" ").toLowerCase().indexOf(q) >= 0);
    });
   };
   const gambar = function() {
    const r = saring();
    $("rwBody").innerHTML = r.slice(0, 300).map(function(p) {
     return "<tr><td>" + tglPendek(p.diverifikasi || p.dibuat) + "</td><td><b>" + esc(p.namaPerusahaan) + '</b><div class="mt-muted" style="font-size:12px">' + esc(p.kodePerusahaan) + "</div></td><td>" + esc(LABEL_JENIS[p.jenis]) + " " + esc(p.tingkat) + "</td>" + '<td class="mt-num mono">' + rp(p.diterima || p.nominal) + '</td><td style="font-size:12px">' + esc(p.metode) + "</td><td>" + lencana(p.status, LABEL_BAYAR[p.status]) + "</td>" + "<td>" + (p.punyaKuitansi ? '<button class="btn-ghost-custom" data-rkw="' + esc(p.id) + '" style="height:28px;font-size:12px"><i class="bi bi-file-earmark-pdf"></i> ' + esc(p.noKuitansi) + "</button>" : "-") + "</td></tr>";
    }).join("") || '<tr><td colspan="7" class="mt-muted" style="text-align:center;padding:24px">Tidak ada data.</td></tr>';
    const tot = r.filter(function(x) {
     return x.status === "TERVERIFIKASI";
    }).reduce(function(a, x) {
     return a + (x.diterima || x.nominal);
    }, 0);
    $("rwTotal").textContent = r.length + " transaksi · total terverifikasi " + rp(tot);
    $("rwBody").querySelectorAll("[data-rkw]").forEach(function(b) {
     b.onclick = function() {
      busy(b, true, "…");
      rpc("mtOwnerKuitansi", [ b.dataset.rkw ]).then(function(k) {
       busy(b, false);
       unduhBase64(k.base64, k.nama, k.mime);
      }).catch(function(e) {
       busy(b, false);
       showToast("error", e.message);
      });
     };
    });
   };
   $("rwQ").oninput = function() {
    st.q = this.value;
    gambar();
   };
   $("rwSt").onchange = function() {
    st.status = this.value;
    gambar();
   };
   $("rwDari").onchange = function() {
    st.dari = this.value;
    gambar();
   };
   $("rwSampai").onchange = function() {
    st.sampai = this.value;
    gambar();
   };
   $("rwEks").onclick = function() {
    eksporXlsx("Pembayaran_JurnalHRD_" + hariIni() + ".xlsx", saring().map(function(p) {
     return {
      Tanggal: p.diverifikasi || p.dibuat,
      Perusahaan: p.namaPerusahaan,
      Kode: p.kodePerusahaan,
      Jenis: LABEL_JENIS[p.jenis],
      Tingkat: p.tingkat,
      Periode: p.periode,
      Bulan: p.jumlahBulan,
      Tagihan: p.nominal,
      Diterima: p.diterima,
      Metode: p.metode,
      Pengirim: p.pengirim,
      Status: LABEL_BAYAR[p.status],
      Kuitansi: p.noKuitansi,
      Alasan: p.alasanTolak,
      ID: p.id
     };
    }));
   };
   gambar();
  }).catch(function(e) {
   c.innerHTML = errBox(e.message);
  });
 }
 function oDukungan(c) {
  c.innerHTML = loading();
  rpc("mtOwnerPerusahaan", []).then(function(rows) {
   const siap = rows.filter(function(r) {
    return r.siap && r.status !== "DIHAPUS";
   });
   c.innerHTML = '<div class="page-header"><h2>Akses Dukungan</h2></div><div class="mt-split"><div class="card-panel"><div class="card-panel-header"><h3>Masuk ke perusahaan</h3></div>' + '<p class="mt-muted" style="font-size:13px;margin-top:0">Anda melihat perusahaan seperti Admin untuk perbaikan, perawatan, dan panduan. Setiap aksi dicatat dan terlihat oleh Admin perusahaan. Gaji, rekening, NIK & data keluarga disamarkan kecuali dibuka dengan alasan. Sesi berakhir otomatis setelah 60 menit.</p>' + '<div class="field-group"><label class="field-label" for="duT">Perusahaan</label><select class="field-select" id="duT"><option value="">— pilih —</option>' + siap.map(function(r) {
    return '<option value="' + esc(r.id) + '"' + (M.dukunganPilih === r.id ? " selected" : "") + ">" + esc(r.nama + " (" + r.kode + ") · " + r.statusLabel) + "</option>";
   }).join("") + "</select></div>" + '<div class="field-group"><label class="field-label" for="duA">Alasan akses (min. 20 karakter)</label><textarea class="field-input" id="duA" rows="3" maxlength="300" placeholder="mis. Membantu Admin memperbaiki impor data karyawan (tiket WA 12/10)"></textarea><div class="mt-muted" style="font-size:12px" id="duN">0/20</div></div>' + '<button class="mt-btn-support" id="duMasuk" disabled><i class="bi bi-box-arrow-in-right"></i> Masuk Mode Dukungan</button></div>' + '<div class="card-panel"><div class="card-panel-header"><h3>Catatan</h3></div><ul style="font-size:13px;padding-left:18px;margin:0;line-height:22px"><li>Perbaikan data diizinkan, termasuk saat perusahaan berstatus Hanya Lihat.</li><li>Log akses tersimpan di induk dan di Audit Trail perusahaan.</li><li>Keluar lewat tombol di pita oranye untuk kembali ke Portal Owner.</li></ul></div></div>';
   M.dukunganPilih = "";
   const cek = function() {
    const n = $("duA").value.trim().length;
    $("duN").textContent = n + "/20";
    $("duMasuk").disabled = !($("duT").value && n >= 20);
   };
   $("duA").oninput = cek;
   $("duT").onchange = cek;
   $("duMasuk").onclick = function() {
    const b = this;
    busy(b, true, "Membuka…");
    rpc("mtOwnerDukunganMasuk", [ $("duT").value, $("duA").value ]).then(function() {
     layarMemuat("Membuka data perusahaan…");
     bootPengguna();
    }).catch(function(e) {
     busy(b, false);
     showToast("error", e.message);
    });
   };
  }).catch(function(e) {
   c.innerHTML = errBox(e.message);
  });
 }
 function oPengumuman(c) {
  c.innerHTML = loading();
  Promise.all([ rpc("mtOwnerPengumuman", []), rpc("mtOwnerPerusahaan", []) ]).then(function(h) {
   const list = h[0], tenants = h[1].filter(function(t) {
    return t.siap;
   });
   c.innerHTML = '<div class="page-header"><h2>Pengumuman & Panduan</h2></div><div class="mt-split mt-split--wide-aside"><div class="card-panel" id="pgForm"></div><div class="card-panel"><div class="card-panel-header"><h3>Siaran</h3></div><div id="pgList"></div></div></div>';
   const form = function(p) {
    p = p || {
     target: "SEMUA",
     kategori: "INFO",
     prioritas: "BIASA",
     mulai: hariIni()
    };
    $("pgForm").innerHTML = '<div class="card-panel-header"><h3>' + (p.id ? "Ubah pengumuman" : "Tulis pengumuman") + "</h3></div>" + '<div class="mt-match"><div class="field-group"><label class="field-label">Tujuan</label><select class="field-select" id="pgT"><option value="SEMUA">Semua perusahaan</option><option value="TENANT">Perusahaan tertentu</option><option value="STATUS">Status tertentu</option><option value="PAKET">Paket tertentu</option></select></div>' + '<div class="field-group"><label class="field-label">Kategori</label><select class="field-select" id="pgK"><option value="INFO">Info</option><option value="PANDUAN">Panduan</option><option value="FITUR">Fitur baru</option><option value="PERAWATAN">Perawatan</option></select></div></div>' + '<div class="field-group" id="pgNilaiWrap"></div>' + '<div class="field-group"><label class="field-label">Judul</label><input class="field-input" id="pgJ" maxlength="120" value="' + esc(p.judul || "") + '"></div>' + '<div class="field-group"><label class="field-label">Isi</label><textarea class="field-input" id="pgI" rows="5" maxlength="3000">' + esc(p.isi || "") + "</textarea></div>" + '<div class="field-group"><label class="field-label">Tautan panduan (https://…, opsional)</label><input class="field-input" id="pgL" value="' + esc(p.tautan || "") + '"></div>' + '<div class="mt-match"><div class="field-group"><label class="field-label">Mulai</label><input class="field-input" type="date" id="pgM" value="' + esc(p.mulai || "") + '"></div><div class="field-group"><label class="field-label">Selesai (opsional)</label><input class="field-input" type="date" id="pgS" value="' + esc(p.selesai || "") + '"></div></div>' + '<label class="mt-row" style="font-size:13px;margin-bottom:12px"><input type="checkbox" id="pgP"' + (p.prioritas === "PENTING" ? " checked" : "") + "> Tandai penting</label>" + '<div class="mt-row"><button class="btn-primary-custom" id="pgSimpan"><i class="bi bi-send"></i> ' + (p.id ? "Simpan" : "Terbitkan") + "</button>" + (p.id ? '<button class="btn-ghost-custom" id="pgBaru">Batal ubah</button>' : "") + "</div>";
    $("pgT").value = p.target;
    $("pgK").value = p.kategori;
    const nilai = function() {
     const t = $("pgT").value, w = $("pgNilaiWrap"), sel = String(p.targetNilai || "").split(",");
     if (t === "SEMUA") {
      w.innerHTML = "";
      return;
     }
     const opsi = t === "TENANT" ? tenants.map(function(x) {
      return [ x.id, x.nama + " (" + x.kode + ")" ];
     }) : t === "STATUS" ? [ [ "GRATIS", "Gratis" ], [ "AKTIF", "Aktif" ], [ "MENUNGGU_VERIFIKASI", "Menunggu verifikasi" ], [ "MASA_TENGGANG", "Masa tenggang" ], [ "HANYA_LIHAT", "Hanya lihat" ] ] : [ [ "GRATIS", "Gratis" ], [ "BERBAYAR", "Berbayar" ], [ "KHUSUS", "Khusus" ] ];
     w.innerHTML = '<label class="field-label">Pilih (boleh lebih dari satu)</label><select class="field-select" id="pgN" multiple size="5">' + opsi.map(function(o) {
      return '<option value="' + esc(o[0]) + '"' + (sel.indexOf(o[0]) >= 0 ? " selected" : "") + ">" + esc(o[1]) + "</option>";
     }).join("") + "</select>";
    };
    $("pgT").onchange = nilai;
    nilai();
    if ($("pgBaru")) $("pgBaru").onclick = function() {
     form();
    };
    $("pgSimpan").onclick = function() {
     const b = this;
     busy(b, true, "Menyimpan…");
     const n = $("pgN") ? Array.prototype.slice.call($("pgN").selectedOptions).map(function(o) {
      return o.value;
     }).join(",") : "";
     rpc("mtOwnerSimpanPengumuman", [ {
      id: p.id || "",
      target: $("pgT").value,
      targetNilai: n,
      kategori: $("pgK").value,
      prioritas: $("pgP").checked ? "PENTING" : "BIASA",
      judul: $("pgJ").value,
      isi: $("pgI").value,
      tautan: $("pgL").value,
      mulai: $("pgM").value,
      selesai: $("pgS").value
     } ]).then(function() {
      showToast("success", "Tersimpan.");
      oPengumuman(c);
     }).catch(function(e) {
      busy(b, false);
      showToast("error", e.message);
     });
    };
   };
   $("pgList").innerHTML = list.length ? list.map(function(p) {
    return '<div class="mt-log-item" style="margin-bottom:8px"><div class="mt-log-top"><span>' + esc(p.kategori) + " · " + esc(p.target === "SEMUA" ? "Semua" : p.target + ": " + p.targetNilai) + "</span><span>" + tglPendek(p.mulai) + (p.selesai ? " – " + tglPendek(p.selesai) : "") + "</span></div>" + '<div class="mt-log-title">' + (p.prioritas === "PENTING" ? '<i class="bi bi-exclamation-circle-fill" style="color:var(--warning)"></i> ' : "") + esc(p.judul) + '</div><div style="font-size:13px;white-space:pre-line">' + esc(p.isi) + "</div>" + '<div class="mt-row" style="margin-top:8px"><button class="btn-ghost-custom" data-pe="' + esc(p.id) + '" style="height:28px;font-size:12px">Ubah</button><button class="btn-ghost-custom" data-pa="' + esc(p.id) + '" style="height:28px;font-size:12px;color:var(--error)">Arsipkan</button></div></div>';
   }).join("") : '<p class="mt-muted" style="margin:0">Belum ada pengumuman.</p>';
   $("pgList").querySelectorAll("[data-pe]").forEach(function(b) {
    b.onclick = function() {
     form(list.find(function(x) {
      return x.id === b.dataset.pe;
     }));
    };
   });
   $("pgList").querySelectorAll("[data-pa]").forEach(function(b) {
    b.onclick = function() {
     if (!confirm("Arsipkan pengumuman ini?")) return;
     rpc("mtOwnerHapusPengumuman", [ b.dataset.pa ]).then(function() {
      oPengumuman(c);
     }).catch(function(e) {
      showToast("error", e.message);
     });
    };
   });
   form();
  }).catch(function(e) {
   c.innerHTML = errBox(e.message);
  });
 }
 function oTarif(c) {
  c.innerHTML = loading();
  rpc("mtOwnerTarif", []).then(function(d) {
   const t = d.tarif.filter(function(x) {
    return /^T[1-6]$/.test(x.tingkat);
   }), p = d.pengaturan;
   c.innerHTML = '<div class="page-header"><h2>Tarif & Paket</h2></div><div class="mt-split mt-split--wide-aside"><div class="card-panel"><div class="card-panel-header"><h3>Donasi per tingkat</h3></div>' + '<div class="table-wrap" style="box-shadow:none"><table class="data-table"><thead><tr><th>Tingkat</th><th>Karyawan</th><th>Bulanan (Rp)</th><th>Tahunan (Rp)</th><th></th></tr></thead><tbody>' + t.map(function(x) {
    return "<tr><td><b>" + x.tingkat + "</b></td><td>" + x.min + " – " + x.max + '</td><td><input class="field-input mono" type="number" min="0" data-tb="' + x.tingkat + '" value="' + x.bulanan + '" style="height:34px"></td><td><input class="field-input mono" type="number" min="0" data-tt="' + x.tingkat + '" value="' + x.tahunan + '" style="height:34px"></td><td><button class="btn-ghost-custom" data-x10="' + x.tingkat + '" style="height:30px;font-size:12px" title="Tahunan = 10× bulanan">×10</button></td></tr>';
   }).join("") + '<tr><td><b>T7</b></td><td>&gt; 1.000</td><td colspan="3" class="mt-muted">Nominal khusus per perusahaan (Perusahaan → Ubah tingkat/nominal)</td></tr></tbody></table></div>' + '<div class="field-group" style="margin-top:12px;max-width:260px"><label class="field-label" for="trTgl">Berlaku mulai</label><input class="field-input" type="date" id="trTgl" value="' + hariIni() + '"></div>' + '<p class="mt-muted" style="font-size:12px">Tagihan yang sudah dibuat tetap memakai nominal lama.</p></div>' + '<div class="card-panel"><div class="card-panel-header"><h3>Parameter</h3></div>' + [ [ "BatasKaryawanGratis", "Batas karyawan Paket Gratis" ], [ "MasaGratisHari", "Masa Gratis (hari)" ], [ "MasaTenggangHari", "Masa tenggang (hari)" ], [ "SimpanHanyaLihatBulan", "Simpan data Hanya Lihat (bulan)" ] ].map(function(k) {
    return '<div class="field-group"><label class="field-label" for="tp' + k[0] + '">' + k[1] + '</label><input class="field-input" type="number" min="0" id="tp' + k[0] + '" value="' + esc(p[k[0]]) + '"></div>';
   }).join("") + '<button class="btn-primary-custom btn-full" id="trSimpan"><i class="bi bi-check2"></i> Simpan Tarif & Parameter</button></div></div>';
   c.querySelectorAll("[data-x10]").forEach(function(b) {
    b.onclick = function() {
     const k = b.dataset.x10;
     c.querySelector('[data-tt="' + k + '"]').value = (Number(c.querySelector('[data-tb="' + k + '"]').value) || 0) * 10;
    };
   });
   $("trSimpan").onclick = function() {
    const b = this;
    busy(b, true, "Menyimpan…");
    const rows = t.map(function(x) {
     return {
      tingkat: x.tingkat,
      bulanan: c.querySelector('[data-tb="' + x.tingkat + '"]').value,
      tahunan: c.querySelector('[data-tt="' + x.tingkat + '"]').value
     };
    });
    const par = {};
    [ "BatasKaryawanGratis", "MasaGratisHari", "MasaTenggangHari", "SimpanHanyaLihatBulan" ].forEach(function(k) {
     par[k] = $("tp" + k).value;
    });
    rpc("mtOwnerSimpanTarif", [ rows, $("trTgl").value, par ]).then(function() {
     showToast("success", "Tersimpan.");
     TARIF = null;
     oTarif(c);
    }).catch(function(e) {
     busy(b, false);
     showToast("error", e.message);
    });
   };
  }).catch(function(e) {
   c.innerHTML = errBox(e.message);
  });
 }
 function oMetode(c) {
  c.innerHTML = loading();
  rpc("mtOwnerMetode", []).then(function(list) {
   c.innerHTML = '<div class="page-header"><h2>Metode Pembayaran</h2></div><div class="mt-split"><div class="card-panel"><div class="card-panel-header"><h3>Saluran pembayaran</h3></div><div class="mt-pay-list" id="mbList"></div></div><div class="card-panel" id="mbForm"></div></div>';
   $("mbList").innerHTML = list.length ? list.map(function(m) {
    return '<div class="mt-pay' + (m.aktif ? "" : " is-off") + '"><div class="mt-pay-logo">' + esc(String(m.jenis === "BANK" ? m.penyedia : m.jenis).slice(0, 7)) + '</div><div class="mt-pay-body"><div class="mt-pay-name">' + esc(m.penyedia) + ' <span class="mt-muted" style="font-size:12px">#' + m.urutan + "</span></div>" + (m.nomor ? '<div class="mt-pay-number">' + esc(m.nomor) + "</div>" : "") + (m.atasNama ? '<div class="mt-pay-owner">a.n. ' + esc(m.atasNama) + "</div>" : "") + (m.punyaQr ? '<div class="mt-pay-owner"><i class="bi bi-qr-code"></i> Gambar QR tersimpan</div>' : "") + "</div>" + '<label class="mt-switch" title="Tampilkan di halaman pembayaran"><input type="checkbox" data-mbon="' + esc(m.id) + '"' + (m.aktif ? " checked" : "") + "><span></span></label>" + '<button class="btn-icon" data-mbe="' + esc(m.id) + '" aria-label="Ubah"><i class="bi bi-pencil"></i></button><button class="btn-icon" data-mbh="' + esc(m.id) + '" aria-label="Hapus"><i class="bi bi-trash"></i></button></div>';
   }).join("") : '<p class="mt-muted" style="margin:0">Belum ada. Tambahkan rekening bank atau dompet digital.</p>';
   const form = function(m) {
    m = m || {
     jenis: "BANK",
     aktif: true,
     urutan: list.length + 1
    };
    let qr = null;
    $("mbForm").innerHTML = '<div class="card-panel-header"><h3>' + (m.id ? "Ubah metode" : "Tambah metode") + "</h3></div>" + '<div class="mt-match"><div class="field-group"><label class="field-label">Jenis</label><select class="field-select" id="mbJ">' + [ "BANK", "DANA", "OVO", "GOPAY", "SHOPEEPAY", "QRIS", "LAINNYA" ].map(function(j) {
     return "<option" + (j === m.jenis ? " selected" : "") + ">" + j + "</option>";
    }).join("") + "</select></div>" + '<div class="field-group"><label class="field-label">Urutan</label><input class="field-input" type="number" id="mbU" value="' + esc(m.urutan) + '"></div></div>' + '<div class="field-group"><label class="field-label">Nama bank / dompet</label><input class="field-input" id="mbP" value="' + esc(m.penyedia || "") + '" placeholder="mis. BCA, DANA"></div>' + '<div class="field-group"><label class="field-label">Nomor rekening / nomor HP</label><input class="field-input mono" id="mbN" value="' + esc(m.nomor || "") + '"></div>' + '<div class="field-group"><label class="field-label">Atas nama</label><input class="field-input" id="mbA" value="' + esc(m.atasNama || "") + '"></div>' + '<div class="field-group"><label class="field-label">Instruksi singkat (opsional)</label><input class="field-input" id="mbI" value="' + esc(m.instruksi || "") + '"></div>' + '<div class="field-group"><label class="field-label">Gambar QR (QRIS, PNG/JPG)</label><input type="file" id="mbQ" accept="image/png,image/jpeg"><div id="mbQPrev">' + (m.qr ? '<img src="' + m.qr + '" style="width:120px;margin-top:6px">' : "") + "</div></div>" + '<label class="mt-row" style="font-size:13px;margin-bottom:12px"><input type="checkbox" id="mbAk"' + (m.aktif ? " checked" : "") + "> Tampilkan di halaman pembayaran</label>" + '<div class="mt-row"><button class="btn-primary-custom" id="mbSimpan"><i class="bi bi-check2"></i> Simpan</button>' + (m.id ? '<button class="btn-ghost-custom" id="mbBaru">Batal</button>' : "") + "</div>";
    $("mbQ").onchange = function() {
     const f = this.files[0];
     if (!f) return;
     bacaFile(f, "gambar").then(function(x) {
      qr = x;
      $("mbQPrev").innerHTML = '<img src="' + x.dataUrl + '" style="width:120px;margin-top:6px">';
     }).catch(function(e) {
      showToast("error", e.message);
     });
    };
    if ($("mbBaru")) $("mbBaru").onclick = function() {
     form();
    };
    $("mbSimpan").onclick = function() {
     const b = this;
     busy(b, true, "Menyimpan…");
     rpc("mtOwnerSimpanMetode", [ {
      id: m.id || "",
      jenis: $("mbJ").value,
      penyedia: $("mbP").value,
      nomor: $("mbN").value,
      atasNama: $("mbA").value,
      instruksi: $("mbI").value,
      urutan: $("mbU").value,
      aktif: $("mbAk").checked,
      qr: qr ? {
       base64: qr.base64,
       name: qr.name
      } : null
     } ]).then(function() {
      showToast("success", "Tersimpan.");
      oMetode(c);
     }).catch(function(e) {
      busy(b, false);
      showToast("error", e.message);
     });
    };
   };
   c.querySelectorAll("[data-mbe]").forEach(function(b) {
    b.onclick = function() {
     form(list.find(function(x) {
      return x.id === b.dataset.mbe;
     }));
    };
   });
   c.querySelectorAll("[data-mbh]").forEach(function(b) {
    b.onclick = function() {
     if (!confirm("Hapus metode ini?")) return;
     rpc("mtOwnerHapusMetode", [ b.dataset.mbh ]).then(function() {
      oMetode(c);
     }).catch(function(e) {
      showToast("error", e.message);
     });
    };
   });
   c.querySelectorAll("[data-mbon]").forEach(function(i) {
    i.onchange = function() {
     const m = list.find(function(x) {
      return x.id === i.dataset.mbon;
     });
     rpc("mtOwnerSimpanMetode", [ Object.assign({}, m, {
      aktif: i.checked,
      qr: null
     }) ]).then(function() {
      showToast("success", i.checked ? "Ditampilkan." : "Disembunyikan.");
     }).catch(function(e) {
      i.checked = !i.checked;
      showToast("error", e.message);
     });
    };
   });
   form();
  }).catch(function(e) {
   c.innerHTML = errBox(e.message);
  });
 }
 function oPemantau(c) {
  c.innerHTML = loading();
  rpc("mtOwnerPemantau", []).then(function(d) {
   const gb = function(b) {
    return b === null ? "-" : (b / 1073741824).toFixed(2) + " GB";
   };
   const kpi = function(kls, label, val, sub) {
    return '<div class="mt-kpi mt-kpi--' + kls + '"><div class="mt-kpi-head"><span class="mt-kpi-label">' + label + '</span></div><div class="mt-kpi-value" style="font-size:26px">' + val + '</div><div class="mt-kpi-sub">' + sub + "</div></div>";
   };
   c.innerHTML = '<div class="page-header"><h2>Pemantau Sistem</h2><button class="btn-outline-custom" id="pmUlang"><i class="bi bi-arrow-repeat"></i> Muat ulang</button></div>' + '<div class="mt-kpi-grid" style="margin-bottom:16px">' + kpi(d.kuotaEmail !== null && d.kuotaEmail < 20 ? "warning" : "success", "Sisa kuota email", d.kuotaEmail === null ? "-" : d.kuotaEmail, "hari ini (akun Google pengelola)") + kpi(d.error24 ? "danger" : "success", "Error 24 jam", d.error24, "dari LogError") + kpi(d.drive.persen > 80 ? "warning" : "neutral", "Drive terpakai", d.drive.persen === null ? "-" : d.drive.persen + "%", gb(d.drive.pakai) + " dari " + gb(d.drive.batas)) + kpi(d.antreanEmail ? "warning" : "neutral", "Antrean email", d.antreanEmail, "menunggu kuota") + kpi("neutral", "Login hari ini", d.loginHariIni, d.sesiAktif + " sesi aktif") + "</div>" + (d.drive.persen > 70 ? '<div class="mt-callout mt-callout--warn" style="margin-bottom:16px"><i class="bi bi-hdd"></i><div>Drive di atas 70%. Pertimbangkan menambah penyimpanan Google One/Workspace.</div></div>' : "") + '<div class="mt-split"><div class="card-panel"><div class="card-panel-header"><h3>Error terakhir</h3></div>' + (d.errorTerakhir.length ? '<div class="table-wrap" style="box-shadow:none;max-height:420px;overflow:auto"><table class="data-table"><thead><tr><th>Waktu</th><th>Perusahaan</th><th>Fungsi</th><th>Pesan</th></tr></thead><tbody>' + d.errorTerakhir.map(function(e) {
    return '<tr><td style="font-size:12px;white-space:nowrap">' + esc(e.waktu) + "</td><td>" + esc(e.tenant || "-") + '</td><td class="mono" style="font-size:12px">' + esc(e.fungsi) + '</td><td style="font-size:12px">' + esc(e.pesan) + "</td></tr>";
   }).join("") + "</tbody></table></div>" : '<p class="mt-muted" style="margin:0">Tidak ada error dalam 24 jam.</p>') + "</div>" + '<div class="mt-stack"><div class="card-panel"><div class="card-panel-header"><h3>Backup terakhir</h3></div>' + d.backup.map(function(b) {
    return '<div class="mt-between" style="padding:5px 0;font-size:13px;border-bottom:1px solid var(--border-default)"><span>' + esc(b.nama) + '</span><span class="mt-muted">' + esc(b.terakhir || "belum") + "</span></div>";
   }).join("") + "</div>" + '<div class="card-panel"><div class="card-panel-header"><h3>Tugas terjadwal</h3></div>' + (d.trigger.length ? d.trigger.map(function(t) {
    return '<div class="mono" style="font-size:12px;padding:3px 0">' + esc(t) + "</div>";
   }).join("") : '<p class="mt-muted" style="margin:0">Belum ada. Jalankan setupMultiPerusahaan().</p>') + '<p class="mt-muted" style="font-size:12px;margin:8px 0 0">Per jam: antrean email · Harian 00.30: status & pengingat · Harian 07.00: pengingat Payroll · Minggu 01.00: backup</p></div></div></div>';
   $("pmUlang").onclick = function() {
    oPemantau(c);
   };
  }).catch(function(e) {
   c.innerHTML = errBox(e.message);
  });
 }
 function oTampilan(c) {
  const T = window.JHRD_TAMPILAN;
  const KOLOM = [
   [ "Grafik", "TampilanGrafik", "grafik", "Gaya semua grafik di dashboard, laporan, dan ringkasan.", { bawaan: "Bawaan (sesuai tiap grafik)", batang: "Batang vertikal", batang_horizontal: "Batang horizontal", batang_tumpuk: "Batang bertumpuk", garis: "Garis", area: "Area", donat: "Donat", pie: "Pie (lingkaran)", polar: "Polar area", radar: "Radar" } ],
   [ "Model landing page", "TampilanLanding", "landing", "Tampilan halaman depan sebelum pengguna masuk.", { klasik: "Klasik (bawaan)", modern: "Modern — latar gradien", minimal: "Minimal — terpusat" } ],
   [ "Tema warna", "TampilanTema", "tema", "Warna utama tombol dan aksen aplikasi.", { default: "Default (bawaan)", laut: "Biru laut", hutan: "Hijau hutan", hangat: "Oranye hangat", ungu: "Ungu" } ],
   [ "Model absensi selfie", "TampilanAbsensi", "absensi", "Tampilan kotak foto selfie saat karyawan absen.", { klasik: "Klasik (bawaan)", modern: "Modern — bingkai lingkaran", elegan: "Elegan — krem & serif" } ]
  ];
  function ambilPilihan() {
   const o = {};
   KOLOM.forEach(function(k) { o[k[2]] = $("ptp_" + k[2]).value; });
   return o;
  }
  function pratinjau() {
   const o = ambilPilihan();
   T.terapkan(o);
   try { localStorage.setItem("jhrd_tampilan_v1", JSON.stringify(window.JHRD_TAMPILAN_CFG)); } catch (e) {}
  }
  c.innerHTML = loading();
  rpc("mtOwnerPengaturan", []).then(function(s) {
   const awal = {};
   KOLOM.forEach(function(k) { awal[k[2]] = T.bersih(k[2], s[k[1]]); });
   c.innerHTML = '<div class="page-header"><h2>Tampilan Aplikasi</h2></div><div class="mt-split"><div class="mt-stack">' +
    '<div class="card-panel"><div class="card-panel-header"><h3>Pilih tampilan</h3></div>' +
    '<p class="text-sm text-secondary">Perubahan langsung terlihat sebagai pratinjau. Tekan Simpan agar berlaku untuk semua pengguna.</p>' +
    KOLOM.map(function(k) {
     return '<div class="field-group"><label class="field-label" for="ptp_' + k[2] + '">' + k[0] + '</label>' +
      '<select class="field-input" id="ptp_' + k[2] + '">' + Object.keys(k[4]).map(function(v) {
       return '<option value="' + v + '"' + (awal[k[2]] === v ? " selected" : "") + ">" + esc(k[4][v]) + "</option>";
      }).join("") + '</select><div class="text-sm text-secondary" style="margin-top:4px">' + esc(k[3]) + "</div></div>";
    }).join("") +
    '<button class="btn-primary" id="ptpSimpan">Simpan</button> <button class="btn-outline-custom" id="ptpAsal">Kembalikan bawaan</button>' +
    "</div></div></div>";
   KOLOM.forEach(function(k) { $("ptp_" + k[2]).onchange = pratinjau; });
   $("ptpAsal").onclick = function(e) {
    e.preventDefault();
    KOLOM.forEach(function(k) { $("ptp_" + k[2]).value = Object.keys(k[4])[0]; });
    pratinjau();
   };
   $("ptpSimpan").onclick = function() {
    const b = this;
    const o = ambilPilihan();
    busy(b, true, "Menyimpan…");
    const kirim = {};
    KOLOM.forEach(function(k) { kirim[k[1]] = o[k[2]]; });
    rpc("mtOwnerSimpanPengaturan", [ kirim ]).then(function(r) {
     busy(b, false);
     pratinjau();
     showToast("success", (r && r.message) || "Tampilan disimpan dan berlaku untuk semua pengguna.");
    }).catch(function(e) {
     busy(b, false);
     showToast("error", e.message);
    });
   };
   pratinjau();
  }).catch(function(e) {
   c.innerHTML = errBox(e.message);
  });
 }
 function oPerawatan(c) {
  c.innerHTML = loading();
  rpc("mtOwnerPengaturan", []).then(function(s) {
   const p = M.owner && M.owner.perawatan || {};
   c.innerHTML = '<div class="page-header"><h2>Perawatan & Pengaturan</h2></div><div class="mt-split"><div class="mt-stack">' + '<div class="card-panel"><div class="card-panel-header"><h3>Mode perawatan</h3><label class="mt-switch"><input type="checkbox" id="prOn"' + (p.on ? " checked" : "") + "><span></span></label></div>" + '<p class="mt-muted" style="font-size:13px;margin-top:0">Saat ON, semua pengguna perusahaan melihat layar perawatan dan tidak bisa menulis data. Owner tetap bisa masuk lewat login dua langkah.</p>' + '<div class="field-group"><label class="field-label">Judul</label><input class="field-input" id="prJ" value="' + esc(p.judul || "") + '"></div>' + '<div class="field-group"><label class="field-label">Pesan</label><textarea class="field-input" id="prP" rows="2">' + esc(p.pesan || "") + "</textarea></div>" + '<div class="field-group"><label class="field-label">Perkiraan selesai (WIB)</label><input class="field-input" type="datetime-local" id="prS" value="' + esc(String(p.selesai || "").replace(" ", "T")) + '"></div>' + '<button class="btn-primary-custom" id="prSimpan">Simpan Mode Perawatan</button></div>' + '<div class="card-panel"><div class="card-panel-header"><h3>Keamanan Owner</h3></div><button class="btn-outline-custom" id="prPw"><i class="bi bi-key"></i> Ganti password Owner</button></div>' + '<div class="card-panel" id="prAi"><div class="card-panel-header"><h3>Kecerdasan Buatan (Gemini) — Rekrutmen</h3></div><div class="mt-muted" style="font-size:13px">Memuat…</div></div></div>' + '<div class="card-panel"><div class="card-panel-header"><h3>Pengaturan Owner</h3></div>' + [ [ "NamaOwner", "Nama (di kuitansi)" ], [ "EmailOwner", "Email Owner (login & notifikasi)" ], [ "KotaOwner", "Kota (di kuitansi)" ], [ "SimpanSelfieHari", "Simpan foto selfie (hari)" ], [ "BackupDisimpan", "Jumlah backup mingguan disimpan" ], [ "VersiPrivasi", "Versi Kebijakan Privasi" ], [ "VersiSyarat", "Versi Syarat Layanan" ] ].map(function(k) {
    return '<div class="field-group"><label class="field-label" for="ps' + k[0] + '">' + k[1] + '</label><input class="field-input" id="ps' + k[0] + '" value="' + esc(s[k[0]]) + '"></div>';
   }).join("") + '<label class="mt-row" style="font-size:13px;margin-bottom:8px"><input type="checkbox" id="psRingkas"' + (s.RingkasanHarianOwner === "Y" ? " checked" : "") + "> Kirim 1 email ringkasan harian</label>" + '<label class="mt-row" style="font-size:13px;margin-bottom:12px"><input type="checkbox" id="psUlang"' + (s.WajibPersetujuanUlang === "Y" ? " checked" : "") + "> Minta persetujuan ulang saat versi berubah</label>" + '<div class="field-group"><label class="field-label">Teks Kebijakan Privasi <a href="#" id="psIsiP" style="font-size:12px;color:var(--primary)">isi dengan draf bawaan</a></label><textarea class="field-input" id="psTeksPrivasi" rows="6">' + esc(s.TeksPrivasi) + "</textarea></div>" + '<div class="field-group"><label class="field-label">Teks Syarat Layanan <a href="#" id="psIsiS" style="font-size:12px;color:var(--primary)">isi dengan draf bawaan</a></label><textarea class="field-input" id="psTeksSyarat" rows="6">' + esc(s.TeksSyarat) + "</textarea></div>" + '<p class="mt-muted" style="font-size:12px">Kosong = memakai draf bawaan. Draf wajib ditinjau ahli hukum sebelum dibuka untuk umum. Naikkan nomor versi bila isi berubah.</p>' + '<button class="btn-primary-custom" id="psSimpan"><i class="bi bi-check2"></i> Simpan Pengaturan</button></div></div>';
   $("psIsiP").onclick = function(e) {
    e.preventDefault();
    $("psTeksPrivasi").value = s.TeksPrivasiBawaan;
   };
   $("psIsiS").onclick = function(e) {
    e.preventDefault();
    $("psTeksSyarat").value = s.TeksSyaratBawaan;
   };
   $("prSimpan").onclick = function() {
    const b = this;
    busy(b, true, "Menyimpan…");
    rpc("mtOwnerPerawatan", [ {
     on: $("prOn").checked,
     judul: $("prJ").value,
     pesan: $("prP").value,
     selesai: $("prS").value.replace("T", " ")
    } ]).then(function(pp) {
     busy(b, false);
     showToast("success", pp.on ? "Mode Perawatan AKTIF." : "Mode Perawatan dimatikan.");
     if (M.owner) {
      M.owner.perawatan = pp;
      ownerBadge(M.owner);
     }
    }).catch(function(e) {
     busy(b, false);
     showToast("error", e.message);
    });
   };
   $("prPw").onclick = function() {
    gantiPasswordOwner(false);
   };
   rpc("mtOwnerAiInfo", []).then(function(ai) {
    const box = $("prAi");
    if (!box) return;
    box.innerHTML = '<div class="card-panel-header"><h3>Kecerdasan Buatan (Gemini) — Rekrutmen</h3><span class="badge-pill ' + (ai.adaKunci ? "badge-success" : "badge-outline") + '">' + (ai.adaKunci ? "Kunci tersimpan" : "Belum aktif") + "</span></div>" + '<p class="mt-muted" style="font-size:13px;margin-top:0">Dipakai perusahaan yang memilih "Kunci pemilik aplikasi" (biaya termasuk langganan). Kunci disimpan di server (disamarkan) dan tidak pernah dikirim ke browser.</p>' + '<div class="field-group"><label class="field-label" for="aiKunci">Kunci API Gemini ' + (ai.adaKunci ? "(isi hanya untuk mengganti)" : "") + '</label><input class="field-input" type="password" autocomplete="off" id="aiKunci" placeholder="' + (ai.adaKunci ? "••••••••" : "AIza…") + '"></div>' + '<div class="field-group"><label class="field-label" for="aiModel">Model</label><input class="field-input" id="aiModel" value="' + esc(ai.model) + '"></div>' + '<div class="mt-row" style="gap:10px"><div class="field-group" style="flex:1"><label class="field-label" for="aiKG">Kuota/bulan paket Gratis</label><input class="field-input" type="number" min="0" id="aiKG" value="' + esc(ai.kuotaGratis) + '"></div>' + '<div class="field-group" style="flex:1"><label class="field-label" for="aiKB">Kuota/bulan paket Berbayar</label><input class="field-input" type="number" min="0" id="aiKB" value="' + esc(ai.kuotaBerbayar) + '"></div></div>' + (ai.adaKunci ? '<label class="mt-row" style="font-size:13px;margin-bottom:8px"><input type="checkbox" id="aiHapus"> Hapus kunci (fitur AI kunci pemilik nonaktif)</label>' : "") + '<button class="btn-primary-custom" id="aiSimpan"><i class="bi bi-check2"></i> Simpan Pengaturan AI</button>';
    $("aiSimpan").onclick = function() {
     const b = this;
     busy(b, true, "Menyimpan…");
     rpc("mtOwnerSimpanAi", [ {
      kunci: $("aiKunci").value.trim(),
      hapus: !!($("aiHapus") && $("aiHapus").checked),
      model: $("aiModel").value,
      kuotaGratis: $("aiKG").value,
      kuotaBerbayar: $("aiKB").value
     } ]).then(function(r) {
      busy(b, false);
      showToast(r && r.peringatan ? "warning" : "success", "Pengaturan AI disimpan." + (r && r.peringatan ? " " + r.peringatan : $("aiKunci").value.trim() ? " Kunci Gemini sudah dicek & aktif." : ""));
      oPerawatan(c);
     }).catch(function(e) {
      busy(b, false);
      showToast("error", e.message);
     });
    };
   }).catch(function(e) {
    const box = $("prAi");
    if (box) box.innerHTML = errBox(e.message);
   });
   $("psSimpan").onclick = function() {
    const b = this;
    busy(b, true, "Menyimpan…");
    const d = {
     RingkasanHarianOwner: $("psRingkas").checked ? "Y" : "N",
     WajibPersetujuanUlang: $("psUlang").checked ? "Y" : "N",
     TeksPrivasi: $("psTeksPrivasi").value,
     TeksSyarat: $("psTeksSyarat").value
    };
    [ "NamaOwner", "EmailOwner", "KotaOwner", "SimpanSelfieHari", "BackupDisimpan", "VersiPrivasi", "VersiSyarat" ].forEach(function(k) {
     d[k] = $("ps" + k).value;
    });
    rpc("mtOwnerSimpanPengaturan", [ d ]).then(function() {
     busy(b, false);
     showToast("success", "Pengaturan disimpan.");
    }).catch(function(e) {
     busy(b, false);
     showToast("error", e.message);
    });
   };
  }).catch(function(e) {
   c.innerHTML = errBox(e.message);
  });
 }
 function gantiPasswordOwner(wajib) {
  openModal(wajib ? "Wajib ganti password sementara" : "Ganti password Owner", fieldPass("gpL", wajib ? "Password sementara" : "Password lama") + fieldPass("gpB", "Password baru", "", "new-password") + HTML_ATURAN_PW("gpR") + fieldPass("gpB2", "Ulangi password baru", "", "new-password") + '<div id="gpErr" class="field-error d-none"></div>', (wajib ? "" : '<button class="btn-outline-custom" onclick="closeModal()">Batal</button>') + '<button class="btn-primary-custom" id="gpOk">Simpan</button>');
  mataPassword($("genericModal"));
  aturanPassword("gpB", "gpR");
  if (wajib) {
   const x = $("btnCloseModal");
   if (x) x.style.visibility = "hidden";
  }
  $("gpOk").onclick = function() {
   const e = $("gpErr");
   e.classList.add("d-none");
   if ($("gpB").value !== $("gpB2").value) {
    e.textContent = "Ulangan password tidak cocok.";
    e.classList.remove("d-none");
    return;
   }
   const b = this;
   busy(b, true, "Menyimpan…");
   rpc("mtGantiPassword", [ $("gpL").value, $("gpB").value ]).then(function() {
    const x = $("btnCloseModal");
    if (x) x.style.visibility = "";
    closeModal();
    showToast("success", "Password Owner diganti.");
    if (M.owner) M.owner.wajibGanti = false;
   }).catch(function(x) {
    busy(b, false);
    e.textContent = x.message;
    e.classList.remove("d-none");
   });
  };
 }
 const MENU_ADMINISTRASI = [ "dashboard", "karyawan", "aset", "absensi", "titikarea", "disiplin", "payroll", "surat", "rekrutmen", "laporan", "struktur", "flowchart", "direktori", "audittrail" ];
 const KET_ADMINISTRASI = {
  dashboard: "Ringkasan karyawan, absensi & grafik",
  karyawan: "Data induk karyawan, impor & ekspor",
  aset: "Inventaris & mutasi aset perusahaan",
  absensi: "Absensi, cuti, lembur & klaim",
  titikarea: "Titik lokasi & radius absensi selfie",
  disiplin: "Riwayat SP & pelanggaran",
  payroll: "Kalkulator gaji, BPJS & PPh 21",
  surat: "Buat surat dari template",
  laporan: "Target kinerja & laporan",
  struktur: "Bagan struktur organisasi",
  flowchart: "Gambar alur proses kerja",
  direktori: "Fungsi lintas departemen",
  audittrail: "Jejak aktivitas & tanda terima",
  rekrutmen: "Lowongan online, psikotes & interview AI"
 };
 const IKON_ADMINISTRASI_ = {
  rekrutmen: "bi bi-person-badge"
 };
 function renderAdministrasi(c) {
  c.setAttribute("data-mt-bebas", "1");
  const tiles = MENU_ADMINISTRASI.filter(function(p) {
   return hasModuleAccess_(p);
  }).map(function(p) {
   const nav = document.querySelector('#mtNavAsliAdministrasi [data-page="' + p + '"]');
   const ikon = nav && nav.querySelector("i") ? nav.querySelector("i").className : IKON_ADMINISTRASI_[p] || "bi bi-app";
   const judul = nav ? nav.querySelector("span").textContent : PAGE_TITLES[p] || p;
   const badge = p === "absensi" && $("badgeCuti") && !$("badgeCuti").classList.contains("d-none") ? '<span class="nav-badge">' + esc($("badgeCuti").textContent) + "</span>" : "";
   return '<a href="#" class="mt-admin-tile" data-buka="' + p + '"><span class="mt-admin-ic"><i class="' + esc(ikon) + '"></i></span>' + '<span class="mt-admin-txt"><b>' + esc(judul) + "</b><small>" + esc(KET_ADMINISTRASI[p] || "") + "</small></span>" + badge + "</a>";
  }).join("");
  c.innerHTML = '<div class="page-header"><h2>Administrasi</h2></div><div id="mtAdmAnn"></div>' + (tiles ? '<div class="mt-admin-grid">' + tiles + "</div>" : '<div class="card-panel">' + emptyState("Akun Anda belum diberi akses ke menu Administrasi. Hubungi Super Admin.") + "</div>");
  isiPengumuman($("mtAdmAnn"), false);
  c.querySelectorAll("[data-buka]").forEach(function(a) {
   a.onclick = function(e) {
    e.preventDefault();
    navigateTo(a.dataset.buka);
   };
  });
 }
 function pasangKait() {
  const area = $("contentArea");
  [ "langganan", "identitas", "rekrutmen" ].forEach(function(p) {
   if ($("page-" + p)) return;
   const d = document.createElement("div");
   d.id = "page-" + p;
   d.className = "page-section d-none";
   if (p !== "rekrutmen") d.setAttribute("data-mt-bebas", "1");
   area.appendChild(d);
  });
  PAGE_TITLES.langganan = "Langganan & Tagihan";
  PAGE_RENDERERS.langganan = renderLangganan;
  PAGE_TITLES.identitas = "Identitas Perusahaan";
  PAGE_RENDERERS.identitas = renderIdentitas;
  PAGE_TITLES.rekrutmen = "Rekrutmen";
  PAGE_RENDERERS.rekrutmen = function(c) {
   c.innerHTML = '<div class="card-panel"><div class="text-sm text-secondary">Memuat Rekrutmen…</div></div>';
   muatModulKlien_("Rekrutmen", {}).then(function(m) {
    m.renderRekrutmen(c);
   }).catch(function(er) {
    c.dataset.loaded = "false";
    c.innerHTML = '<div class="card-panel"><div class="text-sm text-secondary">' + esc(er.message) + "</div></div>";
   });
  };
  PAGE_TITLES.administrasi = "Administrasi";
  PAGE_RENDERERS.administrasi = renderAdministrasi;
  const navAsli = navigateTo;
  window.navigateTo = function(page) {
   navAsli(page);
   document.body.classList.toggle("mt-ringkas", STATE.currentAdminPage === "administrasi" || MENU_ADMINISTRASI.indexOf(STATE.currentAdminPage) >= 0);
   if (MENU_ADMINISTRASI.indexOf(page) >= 0 && STATE.currentAdminPage === page) {
    const a = document.querySelector('#sidebarNav [data-page="administrasi"]');
    if (a) a.classList.add("active");
   }
  };
  const bungkus = function(obj, key, semua) {
   const asli = obj[key];
   obj[key] = function(container) {
    container.innerHTML = "";
    const ann = document.createElement("div"), isi = document.createElement("div");
    container.appendChild(ann);
    container.appendChild(isi);
    asli(isi);
    isiPengumuman(ann, semua);
   };
  };
  bungkus(PAGE_RENDERERS, "dashboard", false);
  bungkus(PAGE_RENDERERS, "panduan", true);
  bungkus(EMP_PAGE_RENDERERS, "home", false);
  const lo = $("btnLogout");
  if (lo) {
   const baru = lo.cloneNode(true);
   lo.parentNode.replaceChild(baru, lo);
   baru.addEventListener("click", function(e) {
    e.preventDefault();
    keluar();
   });
  }
 }
 function mulai() {
  if (CFG.daftar) {
   LS.set(K_DAFTAR, CFG.daftar);
   const t = CFG.daftar;
   CFG.daftar = "";
   return statusDaftar(t);
  }
  const s = muatSesi();
  if (s) {
   ST.token = s.token;
   ST.tipe = s.tipe;
   layarMemuat();
   return s.tipe === "OWNER" ? ownerBoot() : bootPengguna();
  }
  if (CFG.owner) return ownerMasuk();
  if (CFG.kode || perusahaanTersimpan()) return masuk();
  const dt = LS.get(K_DAFTAR);
  if (dt) return statusDaftar(dt);
  beranda();
 }
 window.MTX = {
  mulai: function() {
   pasangKait();
   mulai();
  },
  token: function() {
   return ST.token;
  },
  tanganiKode: tanganiKode,
  cobaUlangAbsen: cobaUlangAbsen,
  keluar: keluar,
  masuk: masuk,
  logoPerusahaan: function() {
   return M.saya && M.saya.perusahaan ? M.saya.perusahaan.logo || "" : "";
  },
  simpanLogo: function(d) {
   return rpc("mtAdminSimpanLogo", [ d ]).then(function(p) {
    M.saya.perusahaan = p;
    simpanPerusahaan(p);
    const k = document.querySelector("#sidebar .mt-company-card");
    if (k) k.remove();
    pasangIdentitasShell();
    return p;
   });
  },
  state: M
 };
})();
