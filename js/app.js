'use strict';
const AppState = { token: null, user: null, menu: [], config: { appName: 'SIMOP Gontor Kampus 3', logoUrl: '' }, page: null, seq: 0, pending: 0, img: {} };
const S = {};
const PAGES = {};
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const E = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const Rp = n => 'Rp ' + Number(n || 0).toLocaleString('id-ID');
const num = n => Number(n || 0).toLocaleString('id-ID');
const pad = n => ('0' + n).slice(-2);
const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const ROLE_LBL = { superadmin: 'Super Admin / Pimpinan', admin: 'Admin Operasional', toko: 'Toko KUK (Mitra)', pengawas: 'Pengawas Piket' };
const todayStr = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const parseD = s => { const a = String(s).slice(0, 10).split('-').map(Number); return Date.UTC(a[0], a[1] - 1, a[2]); };
const addD = (s, n) => new Date(parseD(s) + n * 864e5).toISOString().slice(0, 10);
const dowOf = s => new Date(parseD(s)).getUTCDay();
const cycStart = s => addD(s, -((dowOf(s) - 4 + 7) % 7));
function fdate(s, long) {
  if (!s || !/^\d{4}-\d{2}-\d{2}/.test(s)) return '\u2013';
  const t = new Date(parseD(s));
  return (long ? HARI[t.getUTCDay()] + ', ' : '') + t.getUTCDate() + ' ' + BLN[t.getUTCMonth()] + ' ' + t.getUTCFullYear();
}
const fdt = s => (s ? fdate(s) + String(s).slice(10, 16) : '\u2013');
const initials = n => String(n || '?').replace(/^(Ust\.|Ustadz|Bpk\.|H\.)\s{0,}/i, '').trim().split(/\s+/).slice(0, 2).map(x => x[0]).join('').toUpperCase();
const role = () => (AppState.user ? AppState.user.role : '');
const logoImg = () => { const el = document.getElementById('appLogo'); return el ? `<img alt="Logo" src="${el.getAttribute('src')}">` : '<i class="bi bi-buildings-fill"></i>'; };
const isStaff = () => role() === 'admin' || role() === 'superadmin';
const isSuper = () => role() === 'superadmin';
const rowText = r => Object.keys(r).filter(k => typeof r[k] !== 'object').map(k => r[k]).join(' ').toLowerCase();
const BADGE = { H: ['ok', 'Hadir'], I: ['warn', 'Izin'], A: ['bad', 'Ghoib'], Proses: ['info'], Terkirim: ['ok'], Ditolak: ['bad'], 'Belum Dibayar': ['warn'], 'Telah Dibayar': ['ok'], Aktif: ['ok'], Nonaktif: ['muted'], Ada: ['ok'], 'Tidak Ada': ['warn'], Selesai: ['ok'], Berjalan: ['info', 'Proses'], Direncanakan: ['muted'], 'Tambal Sulam': ['ts'], Proyek: ['brand'], superadmin: ['brand'], admin: ['info'], toko: ['ts'], pengawas: ['ok'] };
const badge = (t, kind) => { const b = BADGE[t] || ['muted']; return `<span class="pill pill-${kind || b[0]}">${E(b[1] || t)}</span>`; };

function loader(d) {
  AppState.pending += d;
  const el = $('#topLoader');
  if (AppState.pending > 0) el.classList.add('on');
  else { AppState.pending = 0; el.style.width = '100%'; setTimeout(() => { el.classList.remove('on'); el.style.width = ''; }, 220); }
}
function toast(msg, type) {
  const el = document.createElement('div');
  el.className = 'toast-x ' + (type || '');
  el.innerHTML = `<i class="bi ${type === 'ok' ? 'bi-check-circle-fill' : type === 'err' ? 'bi-exclamation-octagon-fill' : 'bi-info-circle-fill'}"></i><div>${E(msg)}</div>`;
  $('#toasts').appendChild(el);
  setTimeout(() => el.remove(), type === 'err' ? 6500 : 3600);
}
const READ_ACT = new Set(['dash.get', 'presensi.ringkas', 'log.aktivitas', 'karyawan.list', 'absensi.get', 'rekap.absensi', 'rekap.bayar', 'rekap.list', 'izin.list', 'sub.list', 'program.list', 'katalog.list', 'material.list', 'piket.list', 'piket.staff', 'keu.list', 'armada.list', 'admin.users', 'admin.audit', 'admin.config', 'pilihan.list', 'minggu.info', 'mat.rekap', 'wa.config', 'blangko.hari', 'blangko.list', 'blangko.rekap', 'pj.list', 'dash.pengawas', 'blangko.ringkas', 'material.ringkas']);
const DC = { mem: {}, mode: 'net', changed: false, bg: false, user: '', ver: '', pv: {}, want: null, fresh: null };
const NOWRITE = new Set(['file.get', 'file.thumbs', 'import.check', 'batch.read', 'sync.ver', 'program.laporan', 'wa.preview', 'wa.groups']);
const DC_MISS = new Error('cache-miss');
const dcKey = (a, p) => a + '|' + JSON.stringify(p || {});
function dcStore() { try { return localStorage.getItem('simop-rt') ? localStorage : sessionStorage; } catch (e) { return sessionStorage; } }
const clone = o => (o === undefined ? o : JSON.parse(JSON.stringify(o)));
function dcLoad() {
  DC.user = AppState.user ? AppState.user.username + ':' + AppState.user.role : '';
  try { DC.mem = JSON.parse(dcStore().getItem('simop-dc:' + DC.user) || '{}') || {}; } catch (e) { DC.mem = {}; }
  try { DC.pv = JSON.parse(dcStore().getItem('simop-pv:' + DC.user) || '{}') || {}; } catch (e) { DC.pv = {}; }
}
let dcTimer = null;
function dcSave() {
  clearTimeout(dcTimer);
  dcTimer = setTimeout(() => {
    if (!DC.user) return;
    for (let tries = 0; tries < 6; tries++) {
      try { dcStore().setItem('simop-dc:' + DC.user, JSON.stringify(DC.mem)); dcStore().setItem('simop-pv:' + DC.user, JSON.stringify(DC.pv)); return; }
      catch (e) {
        const ks = Object.keys(DC.mem).sort((a, b) => DC.mem[a].t - DC.mem[b].t);
        if (!ks.length) return;
        ks.slice(0, Math.ceil(ks.length / 2)).forEach(k => delete DC.mem[k]);
      }
    }
  }, 300);
}
function dcClear() {
  DC.mem = {}; DC.pv = {};
  thClear();
  [localStorage, sessionStorage].forEach(st => { try { Object.keys(st).filter(k => k.indexOf('simop-dc:') === 0 || k.indexOf('simop-pv:') === 0).forEach(k => st.removeItem(k)); } catch (e) { } });
}
function dcPatch(action, payload, fn) { const h = DC.mem[dcKey(action, payload)]; if (h) { try { fn(h.d); dcSave(); } catch (e) { } } }
function dcPeek(action, payload) { const h = DC.mem[dcKey(action, payload)]; return h ? clone(h.d) : null; }
async function serverVer() {
  try {
    const q = [gasPost('api', [AppState.token, 'sync.ver', {}], { prio: 1, idem: true, track: false })];
    if (SB.cfg && SB.cfg.modul && SB.cfg.modul.length) q.push(sbCall('sync.ver', {}, { track: false }));
    const r = await Promise.all(q);
    if (r.some(x => !x || !x.success)) { const au = r.find(x => x && x.code === 'AUTH'); if (au) forceLogout(au.message); return null; }
    DC.ver = r.map(x => x.data.ver).join('|'); return DC.ver;
  } catch (e) { return null; }
}
function dcFresh(action, payload, onChange) {
  const h = DC.mem[dcKey(action, payload)], old = h ? JSON.stringify(h.d) : null;
  return apiM(action, payload, true, { silent: true }).then(r => { if (JSON.stringify(r.data) !== old && onChange) { try { onChange(clone(r.data)); } catch (e) { } } return r.data; }).catch(() => null);
}
function apiM(action, payload, quiet, o) {
  const rd = READ_ACT.has(action), key = rd ? dcKey(action, payload) : '';
  if (rd && DC.mode === 'collect') {
    if (DC.fresh && DC.fresh.has(key) && DC.mem[key]) return Promise.resolve({ data: clone(DC.mem[key].d), message: 'OK', cached: true });
    if (DC.want && !DC.want.has(key)) DC.want.set(key, { a: action, p: payload || {} });
    return Promise.reject(DC_MISS);
  }
  if (rd && DC.mode === 'only') {
    const h = DC.mem[key];
    if (h) DC.oldest = Math.max(DC.oldest || 0, Date.now() - h.t);
    return h ? Promise.resolve({ data: clone(h.d), message: 'OK', cached: true }) : Promise.reject(DC_MISS);
  }
  const q = quiet || DC.bg;
  if (!q) loader(1);
  const optRow = !rd && /delete|Delete|\.del$/.test(action) && Date.now() - (AppState.optAt || 0) < 20000 ? AppState.optRow : null;
  if (optRow) AppState.optRow = null;
  if (optRow) optRow.classList.add('opt-out');
  const isFile = action === 'file.get' || action === 'file.thumbs';
  const kirim = sbRute(action)
    ? sbCall(action, payload || {}, { idem: rd || NOWRITE.has(action), ulang: action === 'blangko.save', track: !(o && o.silent), bg: DC.bg, timeout: o && o.timeout })
    : gasPost('api', [AppState.token, action, payload || {}], { prio: DC.bg ? 2 : (isFile || (o && o.silent)) ? 1 : 0, idem: rd || isFile || (NOWRITE.has(action) && action !== 'wa.groups'), track: !isFile && !(o && o.silent), bg: DC.bg, timeout: o && o.timeout });
  return kirim.then(res => {
    if (!q) loader(-1);
    if (res && res.success) {
      if (rd) {
        const js = JSON.stringify(res.data === undefined ? null : res.data), old = DC.mem[key];
        if (!old || JSON.stringify(old.d) !== js) DC.changed = true;
        DC.mem[key] = { t: Date.now(), d: JSON.parse(js) }; dcSave();
      } else if (!NOWRITE.has(action)) { AppState.lastWrite = Date.now(); AppState.optRow = null; }
      return { data: res.data, message: res.message };
    }
    if (optRow) optRow.classList.remove('opt-out');
    if (res && res.code === 'AUTH') { forceLogout(res.message); throw new Error(res.message); }
    if (!rd && !NOWRITE.has(action) && res && res.success === false) AppState.needNet = true;
    throw new Error((res && res.message) || 'Respons kosong dari server.');
  }, err => { if (!q) loader(-1); if (optRow) optRow.classList.remove('opt-out'); throw err; });
}
const api = (a, p, q) => apiM(a, p, q).then(r => r.data);
const sbRute = a => a === 'dash.pengawas' || a === 'blangko.ringkas' || a === 'presensi.ringkas' || a === 'log.aktivitas' || a === 'material.ringkas'
  || (/^(blangko|pj)\./.test(a) && a !== 'blangko.exportRekap' && sbAktif('blangko'))
  || (/^(karyawan|absensi|izin)\.|^rekap\.absensi$/.test(a) && sbAktif('presensi'))
  || (/^(katalog|material|bayar)\.|^mat\.rekap$|^rekap\.bayar$/.test(a) && sbAktif('material'));
async function matFoto(jenis, m, ph) {
  if (!ph || !m) return {};
  const r = await apiM('foto.material', { jenis: jenis, nota: m.NoNota, tanggal: m.Tanggal, data: ph.data, mime: ph.mime }, true);
  return { url: r.data.url };
}
const matNotif = p => apiM('notif.material', p, true, { silent: true }).catch(() => { });
async function act(btn, fn) {
  if (btn) { if (btn.classList.contains('busy')) return; btn.classList.add('busy'); }
  try { return await fn(); } catch (e) { toast(e.message || String(e), 'err'); } finally { if (btn) btn.classList.remove('busy'); }
}
window.addEventListener('unhandledrejection', e => { if (e.reason && e.reason.message) toast(e.reason.message, 'err'); });

const bsModal = id => bootstrap.Modal.getOrCreateInstance(document.getElementById(id));
function openModal(o) {
  $('#appModalTitle').textContent = o.title || '';
  $('#appModalBody').innerHTML = o.body || '';
  $('#appModalFoot').innerHTML = o.footer || '';
  $('#appModalFoot').style.display = o.footer ? '' : 'none';
  $('#appModalDlg').className = 'modal-dialog modal-dialog-centered modal-dialog-scrollable' + (o.size ? ' modal-' + o.size : '');
  bsModal('appModal').show();
}
const closeModal = () => bsModal('appModal').hide();
$('#appModal').addEventListener('shown.bs.modal', () => { const f = $('#appModalBody input:not([type=hidden]),#appModalBody select,#appModalBody textarea'); if (f && window.matchMedia('(pointer:fine)').matches) f.focus(); });
function confirmBox(msg, label) {
  const t = AppState.lastTap;
  AppState.optRow = t && t.closest ? t.closest('tr, .li, .prog, .pk-row, .day-item, .kar-row, .kb-card') : null;
  AppState.optAt = Date.now();
  return new Promise(res => {
    const el = $('#confirmModal'), ok = $('#confirmOk'), m = bsModal('confirmModal');
    let done = false;
    const finish = v => { if (done) return; done = true; ok.onclick = null; res(v); };
    $('#confirmBody').innerHTML = msg;
    ok.textContent = label || 'Ya, lanjutkan';
    el.addEventListener('hidden.bs.modal', () => finish(false), { once: true });
    ok.onclick = () => { finish(true); m.hide(); };
    m.show();
  });
}
/** Foto Supabase: ambil langsung; bila sesi/jaringan Supabase bermasalah, lewat Apps Script */
const SBJALAN = {};
async function fotoData(u, thumb) {
  if (isSbFoto(u)) {
    try { if (!SBJALAN[u]) SBJALAN[u] = sbFotoAmbil(u).finally(() => { delete SBJALAN[u]; }); return await SBJALAN[u]; } catch (e) { }
  }
  return (await apiM('file.get', thumb ? { url: u, thumb: 1 } : { url: u }, true)).data.dataUrl;
}
async function previewFile(url, title) {
  $('#previewTitle').textContent = title || 'Pratinjau';
  $('#previewBody').innerHTML = '<div class="skel" style="height:320px"></div>';
  bsModal('previewModal').show();
  try {
    const r = isSbFoto(url) ? { dataUrl: await fotoData(url) } : await api('file.get', { url });
    $('#previewBody').innerHTML = `<img class="preview-img" alt="${E(title)}" src="${r.dataUrl}"><div class="tc mt2"><a class="btn-x btn-o btn-sm" download="${E((title || 'foto').replace(/\s+/g, '_'))}.jpg" href="${r.dataUrl}"><i class="bi bi-download"></i> Unduh foto</a></div>`;
  } catch (e) { $('#previewBody').innerHTML = `<div class="empty"><i class="bi bi-image"></i><b>Foto tidak dapat dimuat</b>${E(e.message)}</div>`; }
}
function showExport(r, label) {
  openModal({
    title: 'Ekspor selesai',
    body: `<div class="empty" style="padding:1rem 0"><i class="bi bi-check-circle-fill" style="color:var(--em-a)"></i><b>${E(r.nama)}</b>Berkas sudah tersimpan di Google Drive Anda.</div>`,
    footer: `<button class="btn-x btn-o" data-bs-dismiss="modal">Tutup</button><a class="btn-x btn-g" href="${E(r.url)}" target="_blank" rel="noopener"><i class="bi bi-box-arrow-up-right"></i> ${E(label || 'Buka di Google')}</a>`
  });
}

function fieldHtml(f, val, row) {
  const t = typeof f.t === 'function' ? f.t(row) : (f.t || 'text');
  if (t === 'html') return `<div class="full">${f.html}</div>`;
  const id = 'f_' + f.k;
  let v = val == null ? '' : val;
  if (t === 'search') {
    const dlid = id + '_dl', opts = f.opts || [], cur = opts.find(o => String(o.v) === String(v));
    return `<div class="${f.full ? 'full' : ''}"><label class="lbl" for="${id}_q">${E(f.l)}${f.req ? ' <span style="color:#dc2626" aria-hidden="true">*</span>' : ''}</label>
      <input class="inp" id="${id}_q" list="${dlid}" placeholder="${E(f.ph || 'Ketik untuk mencari\u2026')}" value="${cur ? E(cur.l) : ''}" autocomplete="off" oninput="searchResolve('${id}')">
      <datalist id="${dlid}">${opts.map(o => `<option value="${E(o.l)}" data-v="${E(o.v)}">`).join('')}</datalist>
      <input type="hidden" id="${id}" name="${f.k}" value="${cur ? E(cur.v) : ''}">
      ${f.help ? `<div class="help">${E(f.help)}</div>` : ''}</div>`;
  }
  const attr = ` name="${f.k}" id="${id}"${f.list ? ` list="${id}_dl" autocomplete="off"` : ''}${f.req ? ' required' : ''}${f.ph ? ` placeholder="${E(f.ph)}"` : ''}${f.min != null ? ` min="${f.min}"` : ''}${f.max != null ? ` max="${f.max}"` : ''}${f.step ? ` step="${f.step}"` : ''}${f.ml ? ` maxlength="${f.ml}"` : ''}${f.dis ? ' disabled' : ''}`;
  let inp;
  if (t === 'select') {
    const opts = (f.opts || []).map(o => (typeof o === 'string' ? { v: o, l: o } : o));
    inp = `<select class="inp"${attr}>${f.blank ? `<option value="">${E(f.blank)}</option>` : ''}${opts.map(o => `<option value="${E(o.v)}"${String(o.v) === String(v) ? ' selected' : ''}>${E(o.l)}</option>`).join('')}</select>`;
  } else if (t === 'textarea') inp = `<textarea class="inp" rows="3"${attr}>${E(v)}</textarea>`;
  else {
    if (t === 'datetime-local') v = String(v).replace(' ', 'T');
    inp = `<input class="inp" type="${t}"${attr} value="${E(v)}"${t === 'password' ? ' autocomplete="new-password"' : ''}>`;
    if (f.list) inp += `<datalist id="${id}_dl">${f.list.map(o => `<option value="${E(o)}">`).join('')}</datalist>`;
  }
  return `<div class="${f.full ? 'full' : ''}"><label class="lbl" for="${id}">${E(f.l)}${f.req ? ' <span style="color:#dc2626" aria-hidden="true">*</span>' : ''}</label>${inp}${f.help ? `<div class="help">${E(f.help)}</div>` : ''}</div>`;
}
const formHtml = (fields, vals, row) => `<form id="mForm" class="form-grid" novalidate onsubmit="return false">${fields.map(f => fieldHtml(f, vals ? vals[f.k] : '', row)).join('')}</form>`;
function searchResolve(id) {
  const q = $('#' + id + '_q'), dl = $('#' + id + '_dl'), hid = $('#' + id);
  if (!q || !dl || !hid) return;
  const opt = Array.from(dl.options).find(o => o.value === q.value);
  hid.value = opt ? opt.dataset.v : '';
}
function collect(fields, formEl) {
  const form = formEl || $('#mForm');
  if (!form.checkValidity()) { form.reportValidity(); return null; }
  const o = {};
  fields.forEach(f => {
    const el = form.elements[f.k]; if (!el || el.disabled) return;
    let v = el.value;
    if (el.type === 'number') v = v === '' ? '' : Number(v);
    else if (el.type === 'datetime-local') v = v.replace('T', ' ');
    else if (typeof v === 'string') v = v.trim();
    o[f.k] = v;
  });
  return o;
}
function openForm(o) {
  openModal({ title: o.title, size: o.size, body: formHtml(o.fields, o.values, o.row), footer: `<button class="btn-x btn-o" data-bs-dismiss="modal">Batal</button><button class="btn-x btn-p" id="mSave">${E(o.submit || 'Simpan')}</button>` });
  $('#mSave').onclick = e => act(e.currentTarget, async () => { const d = collect(o.fields); if (!d) return; await o.save(d); });
  $('#mForm').addEventListener('keydown', ev => { if (ev.key === 'Enter' && ev.target.tagName !== 'TEXTAREA') { ev.preventDefault(); $('#mSave').click(); } });
}

function pickImage(camera) {
  if (camera && camLiveOk() && !camAsli()) return camLive();
  return pickFile(camera);
}
const CAM_ASLI = 'simop-cam-asli';
const camAsli = () => { if (CAMV.perm === 'granted') return false; try { return localStorage.getItem(CAM_ASLI) === '1'; } catch (e) { return false; } };
function camAsliSet(on) { try { if (on) localStorage.setItem(CAM_ASLI, '1'); else localStorage.removeItem(CAM_ASLI); } catch (e) { } }
const camPwa = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
(function camPermWatch() {
  try {
    if (!navigator.permissions || !navigator.permissions.query) return;
    navigator.permissions.query({ name: 'camera' }).then(p => {
      const up = () => { CAMV.perm = p.state; if (p.state === 'granted') camAsliSet(false); };
      up(); p.onchange = up;
    }).catch(() => { });
  } catch (e) { }
})();
function pickFile(camera) {
  return new Promise(res => {
    const old = $('#pickInp'); if (old) old.remove();
    const i = document.createElement('input'); i.type = 'file'; i.id = 'pickInp'; i.accept = 'image/' + '*'; i.tabIndex = -1; i.setAttribute('aria-hidden', 'true');
    if (camera) i.setAttribute('capture', 'environment');
    i.style.cssText = 'position:fixed;left:-200px;top:0;width:1px;height:1px;opacity:0';
    document.body.appendChild(i);
    let done = false;
    const fin = f => { if (done) return; done = true; res(f || null); setTimeout(() => i.remove(), 500); };
    i.addEventListener('change', () => fin(i.files && i.files[0]));
    i.addEventListener('cancel', () => fin(null));
    i.click();
  });
}
const camLiveOk = () => !!(window.isSecureContext && navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
const CAMV = { st: null, res: null, face: 'environment' };
function camLive() {
  return new Promise(res => {
    camLiveClose(null);
    CAMV.res = res;
    const el = document.createElement('div'); el.id = 'camv'; el.className = 'camv'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Kamera');
    el.innerHTML = `<div class="camv-top"><button type="button" class="camv-ib" data-cv="x" aria-label="Tutup kamera"><i class="bi bi-x-lg"></i></button><span>Kamera</span><button type="button" class="camv-ib" data-cv="flip" aria-label="Ganti kamera depan/belakang"><i class="bi bi-arrow-repeat"></i></button></div>
      <div class="camv-stage"><video playsinline muted autoplay></video><div class="camv-msg" hidden></div><div class="camv-wait"><span class="spin-sm"></span> Membuka kamera…</div></div>
      <div class="camv-bar"><button type="button" class="camv-side" data-cv="gal"><i class="bi bi-images"></i><span>Galeri</span></button><button type="button" class="camv-shot" data-cv="shot" aria-label="Ambil foto" disabled><i></i></button><button type="button" class="camv-side" data-cv="hp"><i class="bi bi-phone"></i><span>Kamera HP</span></button></div>`;
    el.addEventListener('click', camLiveClick);
    document.body.appendChild(el); document.body.classList.add('vw-open');
    camLiveStart();
  });
}
const CAMR = { deg: 0, on: false };
function camRotOn() {
  if (CAMR.on) return; CAMR.on = true; CAMR.deg = 0;
  addEventListener('devicemotion', camRotEv); addEventListener('deviceorientation', camRotOri);
  try { if (window.DeviceMotionEvent && DeviceMotionEvent.requestPermission) DeviceMotionEvent.requestPermission().catch(() => { }); } catch (e) { }
}
function camRotOff() { CAMR.on = false; removeEventListener('devicemotion', camRotEv); removeEventListener('deviceorientation', camRotOri); }
function camRotSet(d) {
  if (d === null || d === CAMR.deg) return; CAMR.deg = d;
  const el = $('#camv'); if (el) el.style.setProperty('--camrot', (-d) + 'deg');
}
function camRotEv(e) {
  const g = e.accelerationIncludingGravity; if (!g || g.x === null || g.x === undefined) return;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent), x = ios ? -g.x : g.x, y = ios ? -g.y : g.y;
  if (Math.abs(x) > 6 && Math.abs(x) > Math.abs(y) + 2) camRotSet(x > 0 ? -90 : 90);
  else if (Math.abs(y) > 6 && Math.abs(y) > Math.abs(x) + 2) camRotSet(0);
}
function camRotOri(e) {
  if (e.gamma === null || e.beta === null) return;
  if (Math.abs(e.beta) < 50 && Math.abs(e.gamma) > 55) camRotSet(e.gamma < 0 ? -90 : 90);
  else if (Math.abs(e.beta) > 55) camRotSet(0);
}
function camRotDeg() {
  if (window.matchMedia && matchMedia('(orientation: landscape)').matches) return 0;
  return CAMR.deg;
}
async function camLiveStart() {
  camRotOn();
  const el = $('#camv'); if (!el) return;
  if (CAMV.st) { CAMV.st.getTracks().forEach(t => t.stop()); CAMV.st = null; }
  const v = $('video', el), shot = $('[data-cv="shot"]', el), msg = $('.camv-msg', el), wait = $('.camv-wait', el);
  shot.disabled = true; msg.hidden = true; wait.hidden = false;
  try {
    const st = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: CAMV.face }, width: { ideal: 1920 }, height: { ideal: 1080 } } });
    if (!$('#camv')) { st.getTracks().forEach(t => t.stop()); return; }
    CAMV.st = st; v.srcObject = st;
    try { await v.play(); } catch (e) { }
    v.classList.toggle('mirror', CAMV.face === 'user');
    wait.hidden = true; shot.disabled = false; shot.focus();
    camAsliSet(false);
  } catch (e) {
    wait.hidden = true;
    const izin = e && (e.name === 'NotAllowedError' || e.name === 'SecurityError');
    camAsliSet(true);
    const cara = camPwa()
      ? 'Agar kamera bisa langsung di dalam SIMOP: buka aplikasi <b>Chrome</b> → ⋮ → <b>Setelan</b> → <b>Setelan situs</b> → <b>Kamera</b> → ketuk alamat SIMOP di daftar <b>Diblokir</b> → <b>Izinkan</b>. Lalu tutup SIMOP dan buka lagi.'
      : 'Agar kamera bisa langsung di dalam SIMOP: ketuk ikon di kiri alamat situs → <b>Izin</b> → <b>Kamera</b> → <b>Izinkan</b>, lalu muat ulang.';
    msg.hidden = false;
    msg.innerHTML = `<i class="bi bi-camera-video-off"></i><b>${izin ? 'Kamera di dalam SIMOP diblokir' : 'Kamera tidak bisa dibuka di sini'}</b>
      <p>Tidak apa-apa, pakai <b>kamera bawaan HP</b> saja. Mulai sekarang tombol Foto langsung membuka kamera bawaan HP.</p>
      <button type="button" class="btn-x btn-p" data-cv="hp"><i class="bi bi-camera-fill"></i> Buka kamera HP</button>
      ${izin ? `<details class="camv-cara"><summary>Cara mengizinkan kamera di dalam SIMOP</summary><p>${cara}</p><button type="button" class="btn-x btn-o btn-sm" data-cv="retry"><i class="bi bi-arrow-clockwise"></i> Coba lagi</button></details>` : ''}`;
  }
}
function camLiveClose(f) {
  camRotOff();
  if (CAMV.st) { CAMV.st.getTracks().forEach(t => t.stop()); CAMV.st = null; }
  const el = $('#camv'); if (el) el.remove();
  if (!$('#vw')) document.body.classList.remove('vw-open');
  const r = CAMV.res; CAMV.res = null; if (r) r(f || null);
}
async function camLiveClick(e) {
  const b = e.target.closest('[data-cv]'); if (!b || b.disabled) return;
  const k = b.dataset.cv;
  if (k === 'x') return camLiveClose(null);
  if (k === 'retry') return camLiveStart();
  if (k === 'flip') { CAMV.face = CAMV.face === 'environment' ? 'user' : 'environment'; return camLiveStart(); }
  if (k === 'gal' || k === 'hp') {
    const r = CAMV.res; CAMV.res = null; camLiveClose(null);
    const f = await pickFile(k === 'hp'); if (r) r(f); return;
  }
  if (k === 'shot') {
    const v = $('#camv video'); if (!v || !v.videoWidth) return;
    b.disabled = true;
    const c0 = document.createElement('canvas'); c0.width = v.videoWidth; c0.height = v.videoHeight;
    const g0 = c0.getContext('2d'); if (CAMV.face === 'user') { g0.translate(c0.width, 0); g0.scale(-1, 1); } g0.drawImage(v, 0, 0);
    const deg = camRotDeg(); let c = c0;
    if (deg) { c = document.createElement('canvas'); c.width = c0.height; c.height = c0.width; const g = c.getContext('2d'); g.translate(c.width / 2, c.height / 2); g.rotate(deg * Math.PI / 180); g.drawImage(c0, -c0.width / 2, -c0.height / 2); }
    $('#camv').classList.add('flash');
    c.toBlob(bl => { camLiveClose(bl ? new File([bl], 'foto.jpg', { type: 'image/jpeg' }) : null); }, 'image/jpeg', 0.92);
  }
}
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#camv')) { e.preventDefault(); camLiveClose(null); } });
function loadImg(file) {
  return new Promise((res, rej) => { const u = URL.createObjectURL(file), im = new Image(); im.onload = () => { URL.revokeObjectURL(u); res(im); }; im.onerror = () => { URL.revokeObjectURL(u); rej(new Error('Foto tidak dapat dibaca. Gunakan JPG atau PNG.')); }; im.src = u; });
}
async function decodeImage(file) {
  if (window.createImageBitmap) {
    try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch (e) { try { return await createImageBitmap(file); } catch (x) { } }
  }
  return loadImg(file);
}
function drawScaled(src, max) {
  const w0 = src.naturalWidth || src.width, h0 = src.naturalHeight || src.height, sc = Math.min(1, max / Math.max(w0, h0));
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w0 * sc)); c.height = Math.max(1, Math.round(h0 * sc));
  const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(src, 0, 0, c.width, c.height);
  return c;
}
function canvasB64(c, q) {
  return new Promise(res => {
    const viaUrl = () => res(c.toDataURL('image/jpeg', q).split(',')[1]);
    if (!c.toBlob) return viaUrl();
    c.toBlob(b => { if (!b) return viaUrl(); const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = viaUrl; r.readAsDataURL(b); }, 'image/jpeg', q);
  });
}
/** Foto HP (3\u201312 MB) diperkecil ke sisi terpanjang 1280 px, JPEG \u00B1150\u2013400 KB, plus gambar kecil 480 px untuk daftar & galeri */
async function compressImage(file) {
  if (!file || String(file.type || 'image/').slice(0, 6) !== 'image/') throw new Error('Pilih berkas gambar (JPG/PNG).');
  const im = await decodeImage(file);
  let max = 1280, q = 0.72, data = '';
  for (let i = 0; i < 4; i++) {
    data = await canvasB64(drawScaled(im, max), q);
    if (data.length * 0.75 <= 420000) break;
    q = Math.max(0.5, q - 0.08); max = Math.round(max * 0.85);
  }
  const th = await canvasB64(drawScaled(im, 480), 0.7);
  if (im.close) try { im.close(); } catch (e) { }
  if (data.length > 1750000) throw new Error('Foto masih terlalu besar setelah dikompres. Coba foto lain.');
  return { data: data, mime: 'image/jpeg', kb: Math.round(data.length * 0.75 / 1024), preview: 'data:image/jpeg;base64,' + data, thumb: th, thumbUrl: 'data:image/jpeg;base64,' + th };
}
const photoCtl = (id, label) => `<span class="lbl">${E(label)}</span><div class="row-f gap2 wrap"><button type="button" class="btn-x btn-o btn-sm" onclick="choosePhoto('${id}')"><i class="bi bi-camera"></i> Pilih / ambil foto</button><span id="${id}_info" class="muted" style="font-size:12px">Belum ada foto \u00B7 dikompres otomatis ke \u2264 1 MB</span></div><img id="${id}_pv" class="preview-img mt1" style="display:none;max-height:150px" alt="Pratinjau foto">`;
async function choosePhoto(id) {
  const f = await pickImage(); if (!f) return;
  const info = $('#' + id + '_info'); info.textContent = 'Mengompres\u2026';
  try {
    const c = await compressImage(f); (S.photo = S.photo || {})[id] = c;
    info.innerHTML = `<span class="pill pill-ok"><i class="bi bi-check2"></i> \u2264 1 MB siap \u00B7 ${c.kb} KB</span>`;
    const pv = $('#' + id + '_pv'); pv.src = c.preview; pv.style.display = 'block';
  } catch (e) { toast(e.message, 'err'); info.textContent = 'Gagal memuat foto'; delete (S.photo || {})[id]; }
}

const emptyBox = (t, s) => `<div class="empty"><i class="bi bi-inbox"></i><b>${E(t)}</b>${E(s || '')}</div>`;
function tableHtml(id, cols, rows, o) {
  o = o || {};
  if (!rows.length) return emptyBox(o.empty || 'Belum ada data', o.emptySub || 'Data akan tampil di sini setelah ditambahkan.');
  return `<div class="tbl-wrap"><table class="tbl ${o.cls || ''}" id="${id}"><thead><tr>${cols.map(c => `<th class="${c.n ? 'n' : ''} ${c.c || ''}">${E(c.l)}</th>`).join('')}</tr></thead><tbody>${rows.map((r, i) => `<tr data-q="${E(rowText(r))}">${cols.map(c => `<td class="${c.n ? 'n' : ''} ${c.c || ''}">${c.f ? c.f(r, i) : E(r[c.k])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function filterTable(inputId, tableId) {
  const q = $('#' + inputId).value.trim().toLowerCase();
  $$('#' + tableId + ' tbody tr[data-q]').forEach(tr => { tr.hidden = !!q && tr.dataset.q.indexOf(q) < 0; });
}
const searchBox = (id, tid, ph) => `<div class="search"><i class="bi bi-search"></i><input class="inp" id="${id}" type="search" placeholder="${E(ph || 'Cari\u2026')}" aria-label="${E(ph || 'Cari')}" oninput="filterTable('${id}','${tid}')"></div>`;
const skeleton = () => '<div class="stack"><div class="skel" style="height:44px;width:40%"></div><div class="kpi-grid">' + '<div class="skel" style="height:110px"></div>'.repeat(5) + '</div><div class="skel" style="height:260px"></div></div>';
const errBox = m => `<div class="card-x"><div class="empty"><i class="bi bi-wifi-off"></i><b>Data belum bisa dimuat</b>${E(m)}<div class="mt2"><button class="btn-x btn-p btn-sm" onclick="navigateTo(AppState.page)"><i class="bi bi-arrow-clockwise"></i> Coba lagi</button></div></div></div>`;

function setTheme(t) {
  document.documentElement.setAttribute('data-theme', t); document.documentElement.setAttribute('data-bs-theme', t);
  const b = $('#themeBtn'); if (b) b.innerHTML = `<i class="bi ${t === 'dark' ? 'bi-sun' : 'bi-moon-stars'}"></i>`;
  try { localStorage.setItem('simop-theme', t); } catch (e) { }
}
const toggleTheme = () => setTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
const openDrawer = () => document.body.classList.add('drawer-open');
const closeDrawer = () => document.body.classList.remove('drawer-open');

function renderShell() {
  const u = AppState.user, m = AppState.menu;
  $('#roleChip').textContent = (ROLE_LBL[u.role] || u.role).toUpperCase();
  $('#userAvatar').textContent = initials(u.nama); $('#userName').textContent = u.nama; $('#userSub').textContent = 'Online \u00B7 Kampus 3';
  $('#brandName').textContent = 'SIMOP'; $('#tbApp').textContent = AppState.config.appName;
  if (AppState.config.logoUrl && AppState.config.logoUrl.indexOf('https:') === 0) $('#appLogo').setAttribute('src', AppState.config.logoUrl);
  let html = '', grp = '';
  m.forEach(it => {
    if (it.group !== grp) { grp = it.group; html += `<div class="side-group">${E(grp)}</div>`; }
    html += `<button class="nav-item" data-nav="${it.id}" onclick="navigateTo('${it.id}')" title="${E(it.label)}"><i class="bi ${it.icon}"></i><span class="nav-label">${E(it.label)}</span></button>`;
  });
  $('#sidebarNav').innerHTML = html;
  const pref = ['dashboard', 'blangko', 'presensi', 'program', 'material', 'pembayaran'], have = new Set(m.map(x => x.id));
  const bn = pref.filter(p => have.has(p)).slice(0, 4).map(id => m.find(x => x.id === id));
  const short = l => l.replace('Blangko Pengawasan', 'Blangko').replace('Pemesanan ', '').replace('Pembayaran Material', 'Bayar').replace('Presensi Harian', 'Presensi').replace('Program Kerja', 'Program');
  const navBtn = it => `<button class="bn-item" data-nav="${it.id}" onclick="navigateTo('${it.id}')"><i class="bi ${it.icon}"></i><span>${E(short(it.label))}</span></button>`;
  if (isStaff()) {
    const pick = ['dashboard', 'presensi', 'program'].filter(p => have.has(p)).map(id => m.find(x => x.id === id));
    $('#bottomNav').innerHTML = pick.slice(0, 2).map(navBtn).join('') + '<button class="bn-item bn-cam" onclick="cameraStart()" aria-label="Ambil foto program kerja"><span class="bn-cam-c"><i class="bi bi-camera-fill"></i></span><span>Foto</span></button>' + pick.slice(2).map(navBtn).join('') + '<button class="bn-item" onclick="openDrawer()"><i class="bi bi-grid"></i><span>Menu</span></button>';
  } else $('#bottomNav').innerHTML = bn.map(navBtn).join('') + `<button class="bn-item" onclick="openDrawer()"><i class="bi bi-grid"></i><span>Menu</span></button>`;
  $('#tbActions').innerHTML = isStaff() ? `<button class="btn-x btn-g btn-sm hide-m" onclick="orderForm()"><i class="bi bi-plus-lg"></i> Ajukan Material</button><button class="btn-x btn-p btn-sm hide-m" onclick="navigateTo('presensi')"><i class="bi bi-person-check"></i> Input Presensi</button>` : '';
  renderCutoff();
  applySide();
  tabsLoad(); renderTabs();
  installRefresh();
}
function renderCutoff() {
  const el = $('#cutoffCard');
  if (!isStaff()) { el.hidden = true; return; }
  const t = todayStr(), st = cycStart(t), hari = Math.round((parseD(t) - parseD(st)) / 864e5) + 1;
  el.hidden = false;
  el.innerHTML = `<b><i class="bi bi-lock"></i> TUTUP BUKU GAJI OTOMATIS</b>Perhitungan borongan dan harian dikunci otomatis setiap Rabu 16:30 WIB.<div class="cutoff-bar"><i style="width:${Math.round(hari / 7 * 100)}%"></i></div><div class="row-f between"><span>Hari ke-${hari} dari 7</span><span class="fw7">Sisa ${7 - hari} hari</span></div>`;
}
function setActiveNav(id) {
  $$('[data-nav]').forEach(b => b.classList.toggle('active', b.dataset.nav === id));
  const it = AppState.menu.find(x => x.id === id); $('#pageTitle').textContent = it ? it.label : 'SIMOP';
  tabsSync(id);
}
function applySide() { let mini = false; try { mini = localStorage.getItem('simop-side') === 'mini'; } catch (e) { } document.body.classList.toggle('side-mini', mini); }
function toggleSide() {
  const mini = !document.body.classList.contains('side-mini');
  document.body.classList.toggle('side-mini', mini);
  try { localStorage.setItem('simop-side', mini ? 'mini' : ''); } catch (e) { }
}

const TABS = { list: [], act: '' };
const tabsKey = () => 'simop-tabs:' + (AppState.user ? AppState.user.username : '');
function tabsLoad() {
  let o = null; try { o = JSON.parse(localStorage.getItem(tabsKey()) || 'null'); } catch (e) { o = null; }
  const ok = id => AppState.menu.some(x => x.id === id);
  TABS.list = o && Array.isArray(o.list) ? o.list.filter(t => t && t.id && ok(t.page)).slice(0, 8) : [];
  if (!TABS.list.length) TABS.list = [{ id: 't' + Date.now(), page: 'dashboard' }];
  TABS.act = o && TABS.list.some(t => t.id === o.act) ? o.act : TABS.list[0].id;
}
function tabsSave() { try { localStorage.setItem(tabsKey(), JSON.stringify(TABS)); } catch (e) { } }
const tabCur = () => TABS.list.find(t => t.id === TABS.act) || TABS.list[0];
function tabsSync(page) { const t = tabCur(); if (!t) return; if (t.page !== page) { t.page = page; tabsSave(); } renderTabs(); }
function renderTabs() {
  const bar = $('#tabBar'); if (!bar || !AppState.user) return;
  const one = TABS.list.length === 1;
  bar.innerHTML = TABS.list.map(t => {
    const m = AppState.menu.find(x => x.id === t.page) || { label: 'Halaman', icon: 'bi-window' }, on = t.id === TABS.act;
    return `<div class="tab${on ? ' on' : ''}" role="tab" tabindex="${on ? 0 : -1}" aria-selected="${on}" data-tab="${t.id}" title="${E(m.label)}"><i class="bi ${m.icon} ti" aria-hidden="true"></i><span class="tl">${E(m.label)}</span>${one ? '' : `<button type="button" class="tx" data-tclose="${t.id}" aria-label="Tutup tab ${E(m.label)}" tabindex="-1"><i class="bi bi-x-lg"></i></button>`}</div>`;
  }).join('') + (TABS.list.length < 8 ? '<button type="button" class="tab-add" id="tabAdd" aria-label="Buka tab baru" title="Tab baru (tekan lama / klik kanan untuk pilih halaman)"><i class="bi bi-plus-lg"></i></button>' : '');
  const pg = $('#app-container'); if (pg) pg.classList.toggle('first-tab', !!TABS.list[0] && TABS.list[0].id === TABS.act);
  const on = bar.querySelector('.tab.on');
  if (on && (on.offsetLeft < bar.scrollLeft || on.offsetLeft + on.offsetWidth > bar.scrollLeft + bar.clientWidth)) bar.scrollLeft = Math.max(0, on.offsetLeft - 40);
}
function tabSelect(id) {
  if (id === TABS.act) return;
  TABS.act = id; tabsSave();
  navigateTo(tabCur().page);
}
function tabOpen(page) {
  if (TABS.list.length >= 8) return toast('Maksimal 8 tab. Tutup salah satu tab dulu.', '');
  const t = { id: 't' + Date.now() + Math.floor(Math.random() * 99), page: page || 'dashboard' };
  const i = TABS.list.findIndex(x => x.id === TABS.act);
  TABS.list.splice(i + 1, 0, t); TABS.act = t.id; tabsSave();
  navigateTo(t.page);
}
function tabClose(id) {
  if (TABS.list.length <= 1) return;
  const i = TABS.list.findIndex(t => t.id === id); if (i < 0) return;
  TABS.list.splice(i, 1);
  if (TABS.act === id) { TABS.act = (TABS.list[i] || TABS.list[i - 1]).id; tabsSave(); navigateTo(tabCur().page); }
  else { tabsSave(); renderTabs(); }
}
function tabKeep(fn) {
  const keep = TABS.list.filter(fn);
  if (!keep.length) return;
  TABS.list = keep;
  if (!keep.some(t => t.id === TABS.act)) { TABS.act = keep[0].id; tabsSave(); navigateTo(tabCur().page); } else { tabsSave(); renderTabs(); }
}
function tabMenuClose() { const m = $('#tabMenu'); if (m) m.remove(); }
function tabMenuShow(html, x, y) {
  tabMenuClose();
  const m = document.createElement('div'); m.className = 'tab-menu'; m.id = 'tabMenu'; m.setAttribute('role', 'menu'); m.innerHTML = html;
  document.body.appendChild(m);
  const w = m.offsetWidth, h = m.offsetHeight;
  m.style.left = Math.max(8, Math.min(x, innerWidth - w - 8)) + 'px'; m.style.top = Math.max(8, Math.min(y, innerHeight - h - 8)) + 'px';
  const b = m.querySelector('button'); if (b) b.focus();
  setTimeout(() => { document.addEventListener('pointerdown', function off(e) { if (!m.contains(e.target)) { tabMenuClose(); document.removeEventListener('pointerdown', off, true); } }, true); }, 0);
}
function tabQuickMenu(btn) {
  const r = btn.getBoundingClientRect();
  tabMenuShow('<div class="tm-h">Buka di tab baru</div>' + AppState.menu.map(m => `<button type="button" role="menuitem" onclick="tabMenuClose();tabOpen('${m.id}')"><i class="bi ${m.icon}"></i>${E(m.label)}</button>`).join(''), r.left, r.bottom + 6);
}
function tabCtx(id, x, y) {
  const i = TABS.list.findIndex(t => t.id === id), n = TABS.list.length;
  tabMenuShow(`<button type="button" role="menuitem" onclick="tabMenuClose();tabOpen((TABS.list.find(t=>t.id==='${id}')||{}).page)"><i class="bi bi-copy"></i>Duplikat tab</button>` +
    (n > 1 ? `<button type="button" role="menuitem" onclick="tabMenuClose();tabClose('${id}')"><i class="bi bi-x-lg"></i>Tutup tab</button><button type="button" role="menuitem" onclick="tabMenuClose();tabKeep(t=>t.id==='${id}')"><i class="bi bi-x-square"></i>Tutup tab lain</button>` : '') +
    (i < n - 1 ? `<button type="button" role="menuitem" onclick="tabMenuClose();tabKeep((t,k)=>k<=${i})"><i class="bi bi-chevron-bar-right"></i>Tutup tab di kanan</button>` : '') +
    (i > 0 ? `<button type="button" role="menuitem" onclick="tabMenuClose();tabKeep((t,k)=>k>=${i})"><i class="bi bi-chevron-bar-left"></i>Tutup tab di kiri</button>` : ''), x, y);
}
(function tabEvents() {
  const bar = document.getElementById('tabBar'); if (!bar) return;
  let drag = null, swallow = 0, holdT = 0;
  bar.addEventListener('click', e => {
    if (Date.now() < swallow) return;
    const x = e.target.closest('[data-tclose]'); if (x) { e.stopPropagation(); tabClose(x.dataset.tclose); return; }
    const add = e.target.closest('#tabAdd'); if (add) { tabOpen('dashboard'); return; }
    const t = e.target.closest('[data-tab]'); if (t) tabSelect(t.dataset.tab);
  });
  bar.addEventListener('contextmenu', e => {
    const add = e.target.closest('#tabAdd'); if (add) { e.preventDefault(); tabQuickMenu(add); return; }
    const t = e.target.closest('[data-tab]'); if (!t) return; e.preventDefault(); tabCtx(t.dataset.tab, e.clientX, e.clientY);
  });
  bar.addEventListener('auxclick', e => { const t = e.target.closest('[data-tab]'); if (e.button === 1 && t) { e.preventDefault(); tabClose(t.dataset.tab); } });
  bar.addEventListener('keydown', e => {
    const t = e.target.closest('[data-tab]'); if (!t) return;
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tabSelect(t.dataset.tab); }
    else if (e.key === 'Delete') { e.preventDefault(); tabClose(t.dataset.tab); }
    else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); const n = e.key === 'ArrowRight' ? t.nextElementSibling : t.previousElementSibling; if (n && n.dataset.tab) n.focus(); }
  });
  bar.addEventListener('pointerdown', e => {
    const add = e.target.closest('#tabAdd');
    if (add && e.pointerType === 'touch') { holdT = setTimeout(() => { swallow = Date.now() + 600; tabQuickMenu(add); }, 480); return; }
    const t = e.target.closest('[data-tab]');
    if (!t || e.button !== 0 || e.target.closest('[data-tclose]') || e.pointerType === 'touch') return;
    drag = { id: t.dataset.tab, x: e.clientX, on: false };
  });
  window.addEventListener('pointerup', () => { clearTimeout(holdT); if (drag && drag.on) { swallow = Date.now() + 250; tabsSave(); renderTabs(); } drag = null; });
  window.addEventListener('pointermove', e => {
    if (!drag) return;
    if (!drag.on && Math.abs(e.clientX - drag.x) < 8) return;
    drag.on = true;
    const tabs = $$('.tab', bar), from = TABS.list.findIndex(t => t.id === drag.id);
    let to = tabs.findIndex(el => { const r = el.getBoundingClientRect(); return e.clientX < r.left + r.width / 2; });
    if (to < 0) to = tabs.length - 1; else if (to > from) to--;
    if (to !== from && to >= 0) { const [it] = TABS.list.splice(from, 1); TABS.list.splice(to, 0, it); renderTabs(); }
    const el = bar.querySelector(`[data-tab="${drag.id}"]`); if (el) el.classList.add('drag');
  });
})();

let deferredInstall = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstall = e; installRefresh(); });
window.addEventListener('appinstalled', () => { deferredInstall = null; installRefresh(); toast('SIMOP sudah terpasang. Buka dari ikon di layar utama.', 'ok'); });
const isStandalone = () => { try { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch (e) { return false; } };
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
function installRefresh() {
  const b = document.getElementById('installBtn'); if (!b) return;
  let coarse = false; try { coarse = matchMedia('(pointer:coarse)').matches; } catch (e) { }
  b.hidden = isStandalone() || !(deferredInstall || coarse);
}
async function installApp() {
  if (deferredInstall) {
    const ev = deferredInstall; deferredInstall = null;
    ev.prompt();
    try { const r = await ev.userChoice; if (r && r.outcome === 'accepted') toast('Memasang SIMOP\u2026', 'ok'); } catch (e) { }
    installRefresh(); return;
  }
  const step = (n, t) => `<div class="ios-step"><b class="n">${n}</b><div>${t}</div></div>`;
  openModal({
    title: 'Pasang SIMOP di layar utama HP',
    body: isIOS()
      ? step(1, 'Buka alamat SIMOP di <b>Safari</b>.') + step(2, 'Ketuk tombol <b>Bagikan</b> <i class="bi bi-box-arrow-up"></i> di bagian bawah layar.') + step(3, 'Pilih <b>Tambah ke Layar Utama</b>, lalu ketuk <b>Tambah</b>.') + step(4, 'Buka SIMOP dari ikon baru di layar utama. Tampilannya penuh seperti aplikasi.')
      : step(1, 'Buka alamat SIMOP di <b>Google Chrome</b>.') + step(2, 'Ketuk menu <b>\u22EE</b> (titik tiga) di kanan atas.') + step(3, 'Pilih <b>Instal aplikasi</b> atau <b>Tambahkan ke layar utama</b>.') + step(4, 'Buka SIMOP dari ikon baru di layar utama.'),
    footer: '<button class="btn-x btn-p" data-bs-dismiss="modal">Mengerti</button>'
  });
}
const PAGE_KEYS = {};
function pageKeys(id) {
  if (!PAGE_KEYS[id]) {
    const set = new Set([id]);
    (String(PAGES[id] || '').match(/S\.(\w+)\s*=(?!=)/g) || []).forEach(m => set.add(m.slice(2).replace(/\s*=$/, '')));
    PAGE_KEYS[id] = Array.from(set);
  }
  return PAGE_KEYS[id];
}
function restoreS(id, snap) { pageKeys(id).forEach(k => { if (S[k] !== snap[k]) { if (k in snap) S[k] = snap[k]; else delete S[k]; } }); }
function isTyping() {
  const c = document.getElementById('app-container'), a = document.activeElement;
  if (c && a && c.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return true;
  return !!(c && [...c.querySelectorAll('input[type="search"]')].some(i => i.value));
}
function uiBusy() {
  return (AppState.uiDirty && Date.now() - (AppState.lastAct || 0) < 1500) || isTyping() || document.body.classList.contains('modal-open') || document.body.classList.contains('drawer-open') ||
    document.body.classList.contains('vw-open') || !!KB.drag || !!document.querySelector('.kb-new') || (AppState.page === 'dashboard' && S.wg && S.wg.edit) ||
    (AppState.page === 'presensi' && S.pres && S.pres.changed && Object.keys(S.pres.changed).length > 0) ||
    (AppState.page === 'blangko' && S.bl && S.bl.tab === 'hari' && (Object.keys(S.bl.dirty || {}).length > 0 || Date.now() - (AppState.lastAct || 0) < 8000));
}
async function repaintFromCache() {
  if (!AppState.token || !AppState.page || uiBusy()) return;
  const id = AppState.page, seq = AppState.seq; let r = null;
  DC.mode = 'only';
  try { r = await PAGES[id](AppState.pageOpts || {}); } catch (e) { r = null; } finally { DC.mode = 'net'; }
  if (r && seq === AppState.seq && !uiBusy()) { paintPage(r, true); AppState.pending = false; }
}
setInterval(() => {
  if (!AppState.token || uiBusy()) return;
  if (AppState.needNet && NET.inflight === 0) { AppState.needNet = false; AppState.pending = false; navigateTo(AppState.page, { force: true }); }
  else if (AppState.pending) repaintFromCache();
}, 1200);
new MutationObserver(() => { if (!document.body.classList.contains('modal-open') && (AppState.pending || AppState.needNet)) setTimeout(() => { if (AppState.needNet && !uiBusy() && NET.inflight === 0) { AppState.needNet = false; AppState.pending = false; navigateTo(AppState.page, { force: true }); } else if (AppState.pending) repaintFromCache(); }, 120); }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
function paintPage(r, keepScroll) {
  AppState.pending = false;
  const c = $('#app-container'), y = window.scrollY;
  c.innerHTML = typeof r === 'string' ? r : r.html;
  if (r && r.init) r.init(c);
  AppState.uiDirty = false;
  window.scrollTo(0, keepScroll ? y : 0);
}
async function navigateTo(id, opts) {
  if (!AppState.token) { showLogin(); return false; }
  if (!AppState.menu.some(m => m.id === id)) id = 'dashboard';
  opts = opts || {};
  const same = AppState.page === id, seq = ++AppState.seq, c = $('#app-container');
  const afterWrite = Date.now() - (AppState.lastWrite || 0) < 4000;
  const keep = !!opts.force || (same && afterWrite);
  AppState.page = id; AppState.pageOpts = opts.force ? (AppState.pageOpts || {}) : opts; setActiveNav(id); closeDrawer();
  let shown = keep && same && c.children.length > 0;
  if (!keep && !afterWrite) {
    DC.mode = 'only'; DC.oldest = 0;
    let r = null;
    try { r = await PAGES[id](opts); } catch (e) { r = null; } finally { DC.mode = 'net'; }
    if (r && seq === AppState.seq) { paintPage(r, false); shown = true; }
    if (shown && DC.oldest < 4000) { serverVer(); return true; }
    if (shown && DC.pv[id]) {
      const v = await serverVer();
      if (seq !== AppState.seq) return true;
      if (v && v === DC.pv[id]) return true;
    }
  }
  const onScreen = shown;
  if (!onScreen) c.innerHTML = skeleton();
  const snap = Object.assign({}, S);
  DC.changed = false;
  const vBefore = DC.ver;
  try {
    const r = await PAGES[id](opts.force ? (AppState.pageOpts || {}) : opts);
    if (vBefore) { DC.pv[id] = vBefore; dcSave(); }
    if (seq !== AppState.seq) return true;
    if (!onScreen || keep) paintPage(r, onScreen);
    else if (DC.changed && !uiBusy()) paintPage(r, true);
    else { if (DC.changed) AppState.pending = true; restoreS(id, snap); }
    return true;
  } catch (e) {
    if (seq !== AppState.seq || !AppState.token) return false;
    if (onScreen) { restoreS(id, snap); setSyncError(e.message); }
    else c.innerHTML = errBox(e.message);
    AppState.lastNavError = e.message;
    return false;
  }
}
/** Periksa data terbaru diam-diam (dipanggil berkala & saat aplikasi kembali dibuka) */
async function refreshQuiet() {
  if (!AppState.token || !AppState.page || uiBusy() || NET.inflight > 0 || DC.bg) return;
  if (Date.now() - (AppState.lastWrite || 0) < 4000) return;
  const id0 = AppState.page, v = await serverVer();
  if (!v || AppState.page !== id0) return;
  if (DC.pv[id0] === v) return;
  if (uiBusy() || NET.inflight > 0) return;
  const id = AppState.page, seq = AppState.seq, snap = Object.assign({}, S);
  DC.changed = false;
  try {
    const r = await PAGES[id](AppState.pageOpts || {});
    DC.pv[id] = v; dcSave();
    if (seq !== AppState.seq) return;
    if (DC.changed && !uiBusy()) paintPage(r, true);
    else { if (DC.changed) AppState.pending = true; restoreS(id, snap); }
  } catch (e) {
    if (seq === AppState.seq) { restoreS(id, snap); setSyncError(e.message); }
  }
}
setInterval(() => { if (document.visibilityState === 'visible') refreshQuiet(); }, 60000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && Date.now() - (NET.lastOk || 0) > 20000) refreshQuiet(); });

/** Indikator sinkron di bilah atas */
let syncErrMsg = '', syncErrOk = 0;
function setSyncError(m) { syncErrMsg = m || 'Gagal terhubung ke server.'; syncErrOk = NET.okCount || 0; onNetState(NET); }
function onNetState(n) {
  const b = document.getElementById('syncBadge'); if (!b) return;
  if (syncErrMsg && (n.okCount || 0) > syncErrOk) syncErrMsg = '';
  const st = n.writes > 0 ? 'save' : n.reads > 0 ? 'busy' : syncErrMsg ? 'err' : 'ok';
  const T = { ok: ['Sheets & Drive tersinkron', 'Tersinkron'], busy: ['Menyinkronkan data\u2026', 'Sinkron\u2026'], save: ['Menyimpan ke server\u2026', 'Menyimpan\u2026'], err: ['Gagal sinkron \u00B7 ketuk untuk ulang', 'Gagal \u00B7 ulang'] };
  if (b.dataset.st === st) return;
  b.dataset.st = st;
  b.querySelector('.sync-t').textContent = T[st][0]; b.querySelector('.sync-s').textContent = T[st][1];
  b.title = st === 'err' ? syncErrMsg : T[st][0];
  b.setAttribute('aria-label', b.title);
}
function syncTap() {
  if (document.getElementById('syncBadge').dataset.st !== 'err') return;
  syncErrMsg = ''; onNetState(NET);
  navigateTo(AppState.page, { force: true }).then(ok => { if (ok) toast('Data diperbarui.', 'ok'); else toast('Masih gagal: ' + (AppState.lastNavError || 'server tidak merespons') + '', 'err'); });
}
const PREFETCH_ORDER = ['blangko', 'presensi', 'material', 'program', 'pembayaran', 'rekapmat', 'karyawan', 'izin', 'rekap', 'piket', 'armada', 'keuangan', 'dashboard', 'akun'];
async function prefetchMenus() {
  const have = AppState.menu.map(m => m.id).filter(id => PAGES[id]);
  const ids = PREFETCH_ORDER.filter(id => have.indexOf(id) >= 0).concat(have.filter(id => PREFETCH_ORDER.indexOf(id) < 0));
  DC.fresh = new Set();
  const firstVer = {};
  for (let round = 0; round < 4 && AppState.token; round++) {
    for (let w = 0; w < 40 && (NET.queue[0].length || NET.inflight > 0 || Date.now() - (AppState.lastAct || 0) < 1500); w++) await new Promise(r => setTimeout(r, 300));
    DC.want = new Map();
    for (const id of ids) {
      if (id === AppState.page) continue;
      const snap = Object.assign({}, S), exp = S.expRange ? Object.assign({}, S.expRange) : null;
      DC.mode = 'collect';
      try { await PAGES[id]({}); } catch (e) { } finally { DC.mode = 'net'; }
      if (AppState.page !== id) { restoreS(id, snap); if (exp) S.expRange = exp; else delete S.expRange; }
    }
    const want = Array.from(DC.want.entries()); DC.want = null;
    if (!want.length) break;
    for (let i = 0; i < want.length; i += 40) {
      const part = want.slice(i, i + 40);
      DC.bg = true;
      let res = null;
      const sbPart = part.filter(x => sbRute(x[1].a)), gPart = part.filter(x => !sbRute(x[1].a)), hasil = new Map();
      let ver = '';
      try {
        const tunggu = [];
        if (gPart.length) tunggu.push(apiM('batch.read', { calls: gPart.map(x => ({ a: x[1].a, p: x[1].p })) }, true).then(r => { gPart.forEach((x, j) => hasil.set(x[0], r.data.results[j])); return r.data.ver; }));
        if (sbPart.length) tunggu.push(sbCall('batch.read', { calls: sbPart.map(x => ({ a: x[1].a, p: x[1].p })) }, { track: false, bg: true }).then(r => { if (r && r.success) sbPart.forEach((x, j) => hasil.set(x[0], r.data.results[j])); return ''; }));
        ver = (await Promise.all(tunggu))[0] || '';
      } catch (e) { } finally { DC.bg = false; }
      if (!hasil.size) continue;
      const now = Date.now();
      if (SB.cfg && SB.cfg.modul && SB.cfg.modul.length) ver = '';
      part.forEach((x, j) => {
        const o = hasil.get(x[0]);
        if (o && o.ok) { DC.mem[x[0]] = { t: now, d: o.data === undefined ? null : o.data }; DC.fresh.add(x[0]); }
      });
      if (ver) { ids.forEach(id => { if (!(id in firstVer)) firstVer[id] = ver; }); }
      dcSave();
    }
  }
  DC.fresh = null;
  Object.keys(firstVer).forEach(id => { if (id !== AppState.page) DC.pv[id] = firstVer[id]; });
  dcSave();
}

function showLogin(msg) {
  document.body.classList.add('auth-mode'); closeDrawer();
  const name = AppState.config.appName;
  $('#app-container').innerHTML = `
  <div class="login">
    <section class="login-brand" aria-hidden="true">
      <div class="brand"><div class="brand-logo">${logoImg()}</div><div class="brand-name" style="color:#fff">SIMOP <span class="chip">Gontor 3</span></div></div>
      <div><h1>Operasional pembangunan, satu tempat.</h1><p>Presensi tukang, program kerja, pemesanan material, dan pembayaran Toko KUK \u2014 tercatat rapi dan bisa dipertanggungjawabkan.</p></div>
      <ul><li><i class="bi bi-check-circle-fill"></i> Presensi shift pagi &amp; siang, siklus Kamis\u2013Rabu</li><li><i class="bi bi-check-circle-fill"></i> Dokumentasi foto Before \u00B7 During \u00B7 After</li><li><i class="bi bi-check-circle-fill"></i> Nota material &amp; verifikasi pembayaran</li></ul>
    </section>
    <section class="login-form">
      <button class="icon-btn login-theme" onclick="toggleTheme()" aria-label="Ganti tema"><i class="bi bi-moon-stars"></i></button>
      <form class="login-card" id="loginForm" onsubmit="return false" novalidate>
        <div class="mobile-brand"><div class="brand-logo">${logoImg()}</div><div><div class="brand-name">SIMOP <span class="chip">Gontor 3</span></div><div class="brand-sub">Operasional Pembangunan</div></div></div>
        <h2 id="lgTitle">Masuk ke ${E(name)}</h2>
        <p class="muted mb2">Gunakan akun yang diberikan Super Admin.</p>
        ${msg ? `<div class="err-box" role="alert" id="loginErr">${E(msg)}</div>` : '<div id="loginErr" role="alert"></div>'}
        <div class="mb2"><label class="lbl" for="lgUser">Username</label><input class="inp" id="lgUser" autocomplete="username" autocapitalize="none" spellcheck="false" required></div>
        <div class="mb2"><label class="lbl" for="lgPass">Password</label><div class="pw-wrap"><input class="inp" id="lgPass" type="password" autocomplete="current-password" required style="padding-right:2.75rem"><button type="button" onclick="togglePw()" aria-label="Tampilkan atau sembunyikan password"><i class="bi bi-eye" id="pwEye"></i></button></div></div>
        <label class="row-f gap1 mb2" style="cursor:pointer;font-size:14px"><input type="checkbox" class="check" id="lgRemember" checked> Ingat saya di perangkat ini (30 hari)</label>
        <button class="btn-x btn-p" style="width:100%" id="lgBtn" onclick="doLoginUI(this)">Masuk</button>
      </form>
    </section>
  </div>`;
  $('#loginForm').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('#lgBtn').click(); } });
}
function togglePw() { const i = $('#lgPass'), show = i.type === 'password'; i.type = show ? 'text' : 'password'; $('#pwEye').className = 'bi ' + (show ? 'bi-eye-slash' : 'bi-eye'); }
const TK_LOCAL = 'simop-rt', TK_SESSION = 'simop-st';
function saveToken(t, remember) {
  try { if (remember) localStorage.setItem(TK_LOCAL, t); else sessionStorage.setItem(TK_SESSION, t); } catch (e) { }
}
function saveSessInfo(d) { try { dcStore().setItem('simop-ss', JSON.stringify({ user: d.user, menu: d.menu, config: d.config })); } catch (e) { } }
function readSessInfo() { try { return JSON.parse(dcStore().getItem('simop-ss') || 'null'); } catch (e) { return null; } }
function readToken() {
  try { return localStorage.getItem(TK_LOCAL) || sessionStorage.getItem(TK_SESSION) || ''; } catch (e) { return ''; }
}
function clearToken() {
  try { localStorage.removeItem(TK_LOCAL); sessionStorage.removeItem(TK_SESSION); } catch (e) { }
}
function bootHtml() {
  const arcs = [1, 2, 3, 4, 5, 6].map(i => `<span class="arc a${i}"></span>`).join('');
  return `<div class="boot" role="status" aria-live="polite" aria-label="Memuat aplikasi"><div class="boot-stage">${arcs}<div class="boot-logo">${logoImg()}</div></div></div>`;
}
const NEED_BUILD = 202612101;
function buildCheck(cfg) {
  const n9 = x => Number(String(x || 0).replace(/\D/g, '').padEnd(9, '0').slice(0, 9));
  const b = n9(cfg && cfg.build), old = $('#buildWarn');
  if (b >= n9(NEED_BUILD)) { if (old) old.remove(); return; }
  if (old || !document.body) return;
  const el = document.createElement('div'); el.id = 'buildWarn'; el.className = 'build-warn'; el.setAttribute('role', 'alert');
  el.innerHTML = '<b>Backend (Apps Script) belum diperbarui.</b> Beberapa fitur akan menampilkan "Aksi/Jenis tidak dikenal". Buka editor Apps Script \u2192 pastikan isi file Kode sudah versi terbaru \u2192 <b>Deploy \u2192 Manage deployments \u2192 ikon pensil \u2192 Version: New version \u2192 Deploy</b>. <button type="button" onclick="this.parentElement.remove()" aria-label="Tutup">\u00D7</button>';
  document.body.appendChild(el);
}
function applySession(d) {
  AppState.token = d.token; AppState.user = d.user; AppState.menu = d.menu; AppState.config = d.config;
  sbSetConfig(d.config && d.config.sb);
  saveSessInfo(d); dcLoad(); buildCheck(d.config);
  if (d.boot) { Object.keys(d.boot).forEach(k => { DC.mem[k] = { t: Date.now(), d: d.boot[k] }; }); dcSave(); }
  document.body.classList.remove('auth-mode'); renderShell();
  let go = ''; try { go = new URLSearchParams(location.search).get('go') || ''; } catch (e) { }
  const first = go && AppState.menu.some(m => m.id === go) ? go : (tabCur() ? tabCur().page : 'dashboard');
  if (go) try { history.replaceState(null, '', location.pathname); } catch (e) { }
  navigateTo(first).then(() => setTimeout(() => { prefetchMenus().catch(() => { }); }, 700));
}
function storeBrowserPassword(u, p) {
  try { if (window.PasswordCredential && navigator.credentials) navigator.credentials.store(new PasswordCredential({ id: u, password: p, name: u })).catch(() => { }); } catch (e) { }
}
function doLoginUI(btn) {
  const u = $('#lgUser').value.trim(), p = $('#lgPass').value, err = $('#loginErr'), rem = $('#lgRemember').checked;
  if (!u || !p) { err.className = 'err-box'; err.textContent = 'Isi username dan password.'; return; }
  btn.classList.add('busy'); err.className = ''; err.textContent = '';
  loader(1);
  gasPost('doLogin', [u, p, rem]).then(res => {
      loader(-1); btn.classList.remove('busy');
      if (!res || !res.success) { err.className = 'err-box'; err.textContent = (res && res.message) || 'Login gagal.'; $('#lgPass').value = ''; $('#lgPass').focus(); return; }
      saveToken(res.data.token, rem);
      if (rem) storeBrowserPassword(u, p);
      const lanjut = () => applySession(res.data);
      const sb = res.data.sb;
      if (sb && sb.email) {
        sbSetConfig(res.data.config && res.data.config.sb);
        if (sb.gagal) SB.gagal = sb.gagal;
        loader(1); btn.classList.add('busy');
        sbMasuk(sb.email, p).catch(() => { }).finally(() => { loader(-1); btn.classList.remove('busy'); lanjut(); });
      } else lanjut();
    }, e => { loader(-1); btn.classList.remove('busy'); err.className = 'err-box'; err.textContent = e.message || 'Koneksi gagal. Periksa jaringan lalu coba lagi.'; });
}
function resetState() {
  UPQ.jobs = []; upPaint(); AppState.full = {}; viewerClose(); tabMenuClose();
  clearToken(); dcClear(); sbKeluar(); DC.user = ''; [localStorage, sessionStorage].forEach(st => { try { st.removeItem('simop-ss'); } catch (e) { } }); AppState.token = null; AppState.user = null; AppState.menu = []; AppState.img = {}; Object.keys(S).forEach(k => delete S[k]); }
function forceLogout(msg) { if (!AppState.token) return; resetState(); showLogin(msg || 'Sesi berakhir. Silakan masuk kembali.'); }
function logout() {
  const t = AppState.token; resetState(); showLogin();
  gasPost('doLogout', [t]).catch(() => { });
}
function openPwModal() {
  openForm({
    title: 'Ganti password', submit: 'Simpan password',
    fields: [{ k: 'lama', l: 'Password lama', t: 'password', req: true, full: true }, { k: 'baru', l: 'Password baru', t: 'password', req: true, full: true, help: 'Minimal 8 karakter.', ml: 60 }, { k: 'ulang', l: 'Ulangi password baru', t: 'password', req: true, full: true }],
    save: async d => { if (d.baru !== d.ulang) throw new Error('Ulangi password baru tidak sama.'); const r = await apiM('me.changePw', { lama: d.lama, baru: d.baru }); toast(r.message, 'ok'); closeModal(); }
  });
}

document.addEventListener('click', e => {
  const pv = e.target.closest('[data-preview]');
  if (pv) previewFile(pv.dataset.preview, pv.dataset.title);
});
const TH = { db: null, ok: true };
function thOpen() {
  if (TH.db || !TH.ok || !window.indexedDB) return Promise.resolve(TH.db);
  return new Promise(res => {
    try {
      const rq = indexedDB.open('simop-foto', 1);
      rq.onupgradeneeded = () => rq.result.createObjectStore('th');
      rq.onsuccess = () => { TH.db = rq.result; res(TH.db); };
      rq.onerror = () => { TH.ok = false; res(null); };
    } catch (e) { TH.ok = false; res(null); }
  });
}
function thPersist() { try { return dcStore() === localStorage; } catch (e) { return false; } }
async function thGetMany(urls) {
  const out = {}, db = thPersist() ? await thOpen() : null; if (!db) return out;
  await new Promise(res => { try { const st = db.transaction('th').objectStore('th'); let n = urls.length; if (!n) return res(); urls.forEach(u => { const g = st.get(u); g.onsuccess = () => { if (g.result) out[u] = g.result; if (!--n) res(); }; g.onerror = () => { if (!--n) res(); }; }); } catch (e) { res(); } });
  return out;
}
async function thPutMany(map) {
  const db = thPersist() ? await thOpen() : null; if (!db) return;
  try { const tx = db.transaction('th', 'readwrite'), st = tx.objectStore('th'); Object.keys(map).forEach(u => { if (map[u]) st.put(map[u], u); }); } catch (e) { }
}
function thClear() { try { if (window.indexedDB) indexedDB.deleteDatabase('simop-foto'); } catch (e) { } TH.db = null; AppState.img = {}; }
function thShow(el, d) {
  if (el.dataset.shown) return; el.dataset.shown = 1;
  if (d) el.insertAdjacentHTML('afterbegin', `<img alt="${E(el.dataset.title || 'Foto')}" src="${d}">`);
  else el.insertAdjacentHTML('afterbegin', '<div class="empty" style="padding:.5rem"><i class="bi bi-image-alt" style="font-size:20px"></i></div>');
  el.classList.remove('loading');
}
async function loadThumbs(root) {
  const els = $$('[data-thumb]', root || document).filter(x => !x.dataset.done);
  if (!els.length) return;
  els.forEach(x => { x.dataset.done = 1; });
  const byUrl = {}; els.forEach(el => { (byUrl[el.dataset.thumb] = byUrl[el.dataset.thumb] || []).push(el); });
  const fill = (u, d) => { if (d) AppState.img[u] = d; (byUrl[u] || []).forEach(el => thShow(el, d)); delete byUrl[u]; };
  Object.keys(byUrl).forEach(u => { if (AppState.img[u]) fill(u, AppState.img[u]); });
  const fromDev = await thGetMany(Object.keys(byUrl));
  Object.keys(fromDev).forEach(u => fill(u, fromDev[u]));
  const sbu = Object.keys(byUrl).filter(isSbFoto), need = Object.keys(byUrl).filter(u => !isSbFoto(u)), parts = [];
  for (let i = 0; i < need.length; i += 6) parts.push(need.slice(i, i + 6));
  const runSb = async () => {
    while (sbu.length) {
      const u = sbu.shift();
      try { const d = await fotoData(u, true); fill(u, d); if (d && d.length < 400000) thPutMany({ [u]: d }); } catch (e) { fill(u, null); }
    }
  };
  const run = async () => {
    while (parts.length) {
      const part = parts.shift();
      try {
        const r = await apiM('file.thumbs', { urls: part }, true);
        const skip = r.data.skip || [], got = {};
        part.forEach(u => { if (skip.indexOf(u) >= 0) return; const d = r.data.map[u] || null; if (d) got[u] = d; fill(u, d); });
        for (const u of skip) {
          try { const d = (await apiM('file.get', { url: u, thumb: 1 }, true)).data.dataUrl; if (d && d.length < 400000) got[u] = d; fill(u, d); } catch (e) { fill(u, null); }
        }
        thPutMany(got);
      } catch (e) { part.forEach(u => fill(u, null)); }
    }
  };
  await Promise.all([run(), run(), runSb(), runSb(), runSb()]);
}

const greet = () => { const h = new Date().getHours(); return h < 11 ? 'Pagi' : h < 15 ? 'Siang' : h < 18 ? 'Sore' : 'Malam'; };
const hk = x => String(x).replace('.', ',');

PAGES.dashboard = async function () {
  const d = role() === 'pengawas' && sbAktif('blangko') ? await api('dash.pengawas') : await api('dash.get');
  if (sbAktif('blangko') && d.role !== 'toko' && d.role !== 'pengawas') { try { d.blangko = await api('blangko.ringkas'); } catch (e) { if (e === DC_MISS) throw e; d.blangko = null; } }
  if (sbAktif('presensi') && d.role !== 'toko' && d.role !== 'pengawas') { try { d.presensi = await api('presensi.ringkas'); } catch (e) { if (e === DC_MISS) throw e; d.presensi = null; } }
  if (sbAktif('material') && d.role !== 'pengawas') {
    try { Object.assign(d, await api('material.ringkas')); }
    catch (e) { if (e === DC_MISS) throw e; Object.assign(d, { tagihan: { total: 0, nota: 0 } }, d.role === 'toko' ? { latest: [], masuk: 0, terkirimSiklus: 0, lunasSiklus: 0 } : {}); }
  }
  if (SB.cfg && SB.cfg.modul && SB.cfg.modul.length && isStaff() && Array.isArray(d.aktivitas)) {
    try { const la = await api('log.aktivitas', { n: 30 }); d.aktivitas = d.aktivitas.concat(la || []).sort((a, b) => String(b.waktu).localeCompare(String(a.waktu))).slice(0, 30); } catch (e) { if (e === DC_MISS) throw e; }
  }
  S.dash = { d: d };
  if (d.role === 'toko') return dashToko(d);
  if (d.role === 'pengawas') return { html: dashPengawas(d), init: () => { } };
  return { html: dashStaff(d), init: dashInit };
};

function exportRekap(jenis, start, btn) {
  return act(btn, async () => {
    toast('Membuat berkas di Google Drive\u2026');
    const r = await apiM(jenis === 'bayar' ? 'rekap.exportBayar' : 'rekap.exportAbsensi', { start: start });
    showExport(r.data, 'Buka Spreadsheet');
  });
}

function kpi(cls, label, icon, num, sub, extra) {
  return `<div class="kpi ${cls || ''}"><div class="kpi-l"><span>${label}</span><i class="bi ${icon}"></i></div><div class="kpi-num">${num}</div><div class="kpi-s">${sub || ''}</div>${extra || ''}</div>`;
}

const KOL_LBL = { Direncanakan: 'Program Kerja', Berjalan: 'Proses', Selesai: 'Hasil Usaha' };
const WG_DEF = {
  hadir: { t: 'Kehadiran pekerja', i: 'bi-people-fill', c: 'g', size: 'lg', sizes: ['lg', 'tall', 'wide', 'sm'] },
  keuangan: { t: 'Keuangan TS & Proyek', i: 'bi-wallet2', c: 'w', size: 'lg', sizes: ['lg', 'wide', 'tall', 'sm'] },
  piket: { t: 'Piket hari ini', i: 'bi-clipboard-check', c: '', size: 'sm', sizes: ['sm', 'tall', 'wide'] },
  blangko: { t: 'Blangko pengawasan', i: 'bi-clipboard2-check', c: 'g', size: 'tall', sizes: ['tall', 'wide', 'sm'] },
  armada: { t: 'Armada', i: 'bi-truck', c: '', size: 'sm', sizes: ['sm', 'tall', 'wide'] },
  material: { t: 'Material hari ini', i: 'bi-box-seam', c: 'w', size: 'full', sizes: ['full', 'lg', 'wide', 'tall'] },
  galeri: { t: 'Galeri program kerja', i: 'bi-images', c: 'v', size: 'xl', sizes: ['xl', 'full', 'lg'] },
  aktivitas: { t: 'Log aktivitas', i: 'bi-activity', c: '', size: 'tall', sizes: ['tall', 'lg', 'wide'], hide: true }
};
const WG_ORDER = ['hadir', 'keuangan', 'piket', 'blangko', 'armada', 'material', 'galeri', 'aktivitas'];
const SIZE_LBL = { sm: 'kecil', wide: 'lebar', tall: 'tinggi', lg: 'besar', full: 'selebar layar', xl: 'selebar layar (tinggi)' };
const wgKey = () => 'simop-wg:' + (AppState.user ? AppState.user.username : '');
function wgLayout() {
  let o = null; try { o = JSON.parse(localStorage.getItem(wgKey()) || 'null'); } catch (e) { o = null; }
  const list = [], seen = {};
  (o && Array.isArray(o.list) ? o.list : []).forEach(x => { const f = x && WG_DEF[x.id]; if (f && !seen[x.id]) { seen[x.id] = 1; list.push({ id: x.id, size: f.sizes.indexOf(x.size) >= 0 ? x.size : f.size, hide: !!x.hide }); } });
  WG_ORDER.forEach(id => { if (!seen[id]) list.push({ id: id, size: WG_DEF[id].size, hide: !!WG_DEF[id].hide }); });
  if (!o || !o.keu2) { const k = list.find(x => x.id === 'keuangan'); if (k && k.size === 'wide') k.size = 'lg'; }
  return list;
}
function wgSave(list) { try { localStorage.setItem(wgKey(), JSON.stringify({ list: list, keu2: 1 })); } catch (e) { } }
const emptyMini = t => `<div class="muted" style="font-size:12.5px;padding:.35rem 0">${E(t)}</div>`;
const fdShort = s => { if (!s || !/^\d{4}-\d{2}-\d{2}/.test(s)) return ''; const t = new Date(parseD(s)); return t.getUTCDate() + ' ' + BLN[t.getUTCMonth()]; };

function dashStaff(d) {
  S.wg = S.wg || { edit: false };
  const lay = wgLayout(), m = d.minggu || { ts: {}, pr: {} }, nama = String(AppState.user.nama || '');
  return `<div class="dh fade-in"><div><h1>Ahlan wa Sahlan, <span>${E(nama)}</span></h1><p>${fdate(d.tanggal, 1)} \u00B7 Tambal Sulam minggu ke-${m.ts.no || '\u2013'} \u00B7 Proyek minggu ke-${m.pr.no || '\u2013'} \u00B7 siklus ${fdate(d.periode.start)} \u2013 ${fdate(d.periode.end)}</p></div>
    <div class="dh-acts"><button class="btn-x btn-o btn-sm hide-m" onclick="navigateTo('presensi')"><i class="bi bi-person-check"></i> Presensi</button><button class="btn-x btn-o btn-sm" onclick="orderForm()"><i class="bi bi-cart-plus"></i> Pesan material</button><button class="btn-x btn-o btn-sm" onclick="programForm()"><i class="bi bi-plus-lg"></i> Program</button><button class="btn-x ${S.wg.edit ? 'btn-p' : 'btn-o'} btn-sm" id="wgEditBtn" onclick="wgToggleEdit()" aria-pressed="${S.wg.edit}"><i class="bi ${S.wg.edit ? 'bi-check2' : 'bi-grid-3x3-gap'}"></i> ${S.wg.edit ? 'Selesai mengatur' : 'Atur widget'}</button></div></div>
  <div id="wgBar">${S.wg.edit ? wgBarHtml(lay) : ''}</div>
  <div class="wg-grid${S.wg.edit ? ' edit' : ''}" id="wgGrid">${lay.filter(w => !w.hide).map(w => wgHtml(w, d)).join('')}</div>`;
}
function wgBarHtml(lay) {
  const hid = lay.filter(w => w.hide);
  return `<div class="wg-bar"><i class="bi bi-arrows-move" style="color:var(--primary)"></i><span>Seret widget untuk memindah (di HP: tekan lama, lalu geser). <i class="bi bi-arrows-angle-expand"></i> mengubah ukuran, <i class="bi bi-eye-slash"></i> menyembunyikan.</span>${hid.length ? '<span class="muted">Tampilkan:</span>' + hid.map(w => `<button type="button" class="chip-add" onclick="wgShow('${w.id}')"><i class="bi bi-plus"></i> ${E(WG_DEF[w.id].t)}</button>`).join('') : ''}<span class="grow"></span><button type="button" class="chip-add" onclick="wgReset()"><i class="bi bi-arrow-counterclockwise"></i> Susunan bawaan</button></div>`;
}
function wgHtml(w, d) {
  const f = WG_DEF[w.id];
  return `<section class="wg" data-wg="${w.id}" data-size="${w.size}" aria-label="${E(f.t)}"><div class="wg-tools"><button type="button" data-wsize title="Ubah ukuran (sekarang ${E(SIZE_LBL[w.size])})" aria-label="Ubah ukuran widget ${E(f.t)}"><i class="bi bi-arrows-angle-expand"></i></button><button type="button" data-whide title="Sembunyikan" aria-label="Sembunyikan widget ${E(f.t)}"><i class="bi bi-eye-slash"></i></button></div><div class="wg-h"><span class="wi ${f.c}"><i class="bi ${f.i}"></i></span><h3>${E(f.t)}</h3>${wgHead(w.id, d)}</div><div class="wg-b" id="wgb_${w.id}">${wgBody(w.id, d)}</div></section>`;
}
function wgHead(id, d) {
  const go = (pg, t) => `<button type="button" class="wa" onclick="navigateTo('${pg}')" title="${E(t)}" aria-label="${E(t)}"><i class="bi bi-arrow-up-right"></i></button>`;
  if (id === 'hadir') return `<span class="wl">${fdShort(d.tanggal)}</span>` + go('presensi', 'Buka presensi');
  if (id === 'keuangan') return go('keuangan', 'Buka laporan keuangan');
  if (id === 'piket') return go('piket', 'Buka jadwal piket');
  if (id === 'blangko') return `<span class="wl">${E(d.blangko ? d.blangko.hari : '')}</span>` + go('blangko', 'Buka blangko pengawasan');
  if (id === 'armada') return `<span class="wl">${d.armada.filter(a => a.Status === 'Ada').length}/${d.armada.length} siap</span>` + go('armada', 'Buka status armada');
  if (id === 'material') return `<button type="button" class="wa" onclick="orderForm()" title="Pesan material" aria-label="Pesan material"><i class="bi bi-cart-plus"></i></button>` + go('material', 'Buka pemesanan');
  if (id === 'galeri') return `<span class="wl hide-xs">${d.galeri.auto ? 'Foto terbaru' : d.galeri.items.length + ' program pilihan'}</span><button type="button" class="wa" onclick="galPick()" title="Pilih program untuk galeri" aria-label="Pilih program untuk galeri"><i class="bi bi-sliders"></i></button>`;
  return '';
}
function wgBody(id, d) {
  try { return ({ hadir: wHadir, keuangan: wKeu, piket: wPiket, blangko: d2 => blWidget(d2.blangko), armada: wArmada, material: wMat, galeri: wGaleri, aktivitas: wAkt })[id](d); }
  catch (e) { return emptyMini('Data widget belum tersedia.'); }
}
function wHadir(d) {
  const p = d.presensi, sh = p.shiftAktif === 'pagi' ? 'pagi' : 'siang', pct = p.total ? Math.round(p.hadir / p.total * 100) : 0;
  const nm = (arr, extra) => arr.length ? arr.slice(0, 14).map(x => `<span>${E(x.nama)}${extra ? ` <em>${E(extra(x))}</em>` : ''}</span>`).join('') + (arr.length > 14 ? `<span class="muted">+${arr.length - 14} lainnya</span>` : '') : '<span class="muted">\u2013</span>';
  return `<div class="hd-top"><div><div class="wg-sub">Shift ${sh} sedang berjalan</div><div class="wg-big">${p.hadir}<small> / ${p.total} hadir</small></div><div class="wg-sub">Pagi ${p.pagi} \u00B7 Siang ${p.siang}</div></div><div class="ring" style="--p:${pct}" role="img" aria-label="${pct} persen hadir"><b>${pct}%</b></div></div>
    <div class="bars">${p.perBagian.map(b => `<div class="bar-r ${b.bagian === 'Tambal Sulam' ? 'ts' : ''}"><span>${E(b.bagian)}</span><span class="bt"><i style="width:${b.total ? Math.round(b.hadir / b.total * 100) : 0}%"></i></span><b class="num">${b.hadir}/${b.total}</b></div>`).join('')}</div>
    <div class="absen"><div class="absen-r"><span class="pill pill-bad">Ghoib ${p.ghoib.length}</span><div class="nm">${nm(p.ghoib)}</div></div><div class="absen-r"><span class="pill pill-warn">Izin ${p.izin.length}</span><div class="nm">${nm(p.izin, x => x.jenis)}</div></div>${p.belum.length ? `<div class="absen-r"><span class="pill pill-muted">Belum ${p.belum.length}</span><div class="nm">${nm(p.belum)}</div></div>` : ''}</div>`;
}
function wPiket(d) {
  if (!d.piket.length) return emptyMini('Belum ada jadwal piket hari ' + d.hari + '.');
  return `<div class="wg-sub" style="margin-bottom:.45rem">Hari ${E(d.hari)}</div><div class="mini-l">${d.piket.map(n => `<div class="mini-i"><span class="av">${E(initials(n))}</span><span class="tx">${E(n)}</span></div>`).join('')}</div>`;
}
function wArmada(d) {
  if (!d.armada.length) return emptyMini('Belum ada data armada.');
  return d.armada.map(a => a.Status === 'Ada'
    ? `<div class="car"><i class="bi bi-truck ci"></i><div class="tx">${E(a.Kendaraan)}<small>Ada di garasi</small></div><button type="button" class="btn-x btn-w btn-sm car-b" onclick="armadaOut('${a.ID}')" title="Catat pemakaian dan kirim WA"><i class="bi bi-box-arrow-right"></i> Pakai</button></div>`
    : `<div class="car out"><i class="bi bi-truck ci"></i><div class="tx">${E(a.Kendaraan)}<small>Dipinjam ${E(a.Pengguna || '\u2013')}${a.Tujuan ? ' \u00B7 ' + E(a.Tujuan) : ''}${a.WaktuKeluar ? ' \u00B7 sejak ' + E(String(a.WaktuKeluar).slice(11, 16)) : ''}</small></div><span class="pill pill-warn">Keluar</span><button type="button" class="btn-x btn-o btn-sm car-b" onclick="armadaWa('${a.ID}')" title="Kirim pesan pemakaian ke WhatsApp" aria-label="Kirim WA ${E(a.Kendaraan)}"><i class="bi bi-whatsapp"></i></button></div>`).join('');
}
const keuDashK = k => ({ bagian: k.bagian, mini: true, items: (k.riwayat || []).map(x => ({ MingguKe: x.no, TglMulai: x.st, Nominal: x.n, Material: x.m, Alat: x.a, Ongker: x.o })) });
function wKeu(d) {
  if (d.keuangan.every(k => (k.riwayat || []).every(x => x.st))) {
    return `<div class="keu-wg">${d.keuangan.map(k => `<div class="keu-ch keu-mini ${k.bagian === 'Proyek' ? 'pr' : 'ts'}" data-keuw="${E(k.bagian)}">${keuChartHtml(keuDashK(k))}<div class="keu-wt"><span>Total semua minggu</span><b class="num">${Rp(k.total)}</b></div></div>`).join('')}</div>`;
  }
  return `<div class="keu-g">${d.keuangan.map(k => {
    const pr = k.bagian === 'Proyek', mx = Math.max(1, ...k.riwayat.map(x => x.n));
    return `<div class="keu-c ${pr ? 'pr' : ''}" title="Total Minggu ke-${k.dari || 0} s.d. ke-${k.ke || 0}"><small>${E(k.bagian.toUpperCase())} \u00B7 TOTAL</small><div class="v num">${Rp(k.total)}</div><div class="k"><span>Minggu lalu${k.lalu ? ' (M-' + k.lalu.no + ')' : ''}</span><b>${k.lalu ? Rp(k.lalu.n) : '\u2013'}</b></div><div class="k"><span>Minggu ini (M-${k.mingguIni})</span><b>${k.ini ? Rp(k.ini.n) : 'belum'}</b></div><div class="spark" aria-hidden="true">${k.riwayat.map(x => `<i style="height:${Math.max(14, Math.round(x.n / mx * 100))}%" title="M-${x.no}: ${Rp(x.n)}"></i>`).join('')}</div></div>`;
  }).join('')}</div>`;
}
function wMat(d) {
  const m = d.material;
  const it = (x, ok) => `<div class="mat-i ${ok ? 'ok' : ''}"><span class="dot"></span><div class="tx"><b>${E(x.Material)}</b><small><span class="tag-b ${x.Bagian === 'Proyek' ? 'pr' : ''}">${x.Bagian === 'Proyek' ? 'PR' : 'TS'}</span>${E(x.Tujuan)}${ok ? (x.NamaPengirim ? ' \u00B7 dikirim ' + E(x.NamaPengirim) : '') : (x.DiinputOleh ? ' \u00B7 ' + E(x.DiinputOleh) : '') + (x.Tanggal !== d.tanggal ? ' \u00B7 ' + fdShort(x.Tanggal) : '')}</small></div><span class="q">${num(x.Jumlah)} ${E(x.Satuan || '')}</span></div>`;
  return `<div class="mat-g"><div class="mat-col"><h4><i class="bi bi-hourglass-split" style="color:var(--warn-tx)"></i> Sedang dipesan <span class="pill pill-warn">${m.nDipesan}</span></h4><div class="ml">${m.dipesan.length ? m.dipesan.map(x => it(x, false)).join('') : emptyMini('Tidak ada pesanan yang menunggu.')}</div></div>
    <div class="mat-col"><h4><i class="bi bi-check2-circle" style="color:var(--em-a)"></i> Sudah datang hari ini <span class="pill pill-ok">${m.nDatang}</span></h4><div class="ml">${m.datang.length ? m.datang.map(x => it(x, true)).join('') : emptyMini('Belum ada barang datang hari ini.')}</div></div></div>`;
}
const BT_PAT = ['b-a', 'b-b', 'b-c', 'b-d', 'b-a', 'b-b', 'b-c', 'b-b', 'b-a', 'b-d', 'b-c', 'b-b'];
const galCover = p => p.foto.find(x => x.slot === 'After') || p.foto.find(x => x.slot === 'During') || p.foto[0];
function wGaleri(d) {
  const g = d.galeri;
  if (!g.items.length) return `<div class="gal-empty"><div><i class="bi bi-images" style="font-size:32px;color:var(--primary);opacity:.5"></i><div class="mt1"><b>Belum ada foto program</b></div><div>Foto Before \u00B7 During \u00B7 After yang diunggah akan tampil di sini.</div></div></div>`;
  return `<div class="bento">${g.items.map((p, i) => {
    const c = galCover(p), u = c.th || c.url;
    return `<button type="button" class="bt-i loading ${BT_PAT[i % BT_PAT.length]}" data-gal="${i}" data-thumb="${E(u)}" data-title="${E(p.Uraian)}" aria-label="Lihat foto ${E(p.Uraian)}"><span class="cnt" aria-hidden="true">${['Before', 'During', 'After'].map(s => `<span class="${p.foto.some(f => f.slot === s) ? 'on' : ''}">${s[0]}</span>`).join('')}</span><span class="ov"><b>${E(p.Uraian)}</b><small>${E(p.SubBagian)} \u00B7 ${E(KOL_LBL[p.Status] || p.Status)}</small></span></button>`;
  }).join('')}</div>`;
}
function wAkt(d) { return aktivitasHtml(d.aktivitas); }
function dashInit(c) {
  loadThumbs(c);
  ((S.dash && S.dash.d && S.dash.d.keuangan) || []).forEach(k => { const box = $(`[data-keuw="${CSS.escape(k.bagian)}"]`, c); if (box) keuChartInit(box, keuDashK(k)); });
  const grid = $('#wgGrid', c); if (!grid) return;
  grid.addEventListener('click', e => {
    const tool = e.target.closest('[data-wsize],[data-whide]');
    if (tool) { const id = tool.closest('.wg').dataset.wg; if (tool.hasAttribute('data-wsize')) wgCycle(id); else wgHide(id); return; }
    if (S.wg && S.wg.edit) return;
    const g = e.target.closest('[data-gal]'); if (g) galOpen(Number(g.dataset.gal));
  });
  wgDragBind(grid);
}
function wgRepaint() { if (AppState.page === 'dashboard' && S.dash && S.dash.d.role !== 'toko') paintPage({ html: dashStaff(S.dash.d), init: dashInit }, true); }
function wgToggleEdit() { S.wg.edit = !S.wg.edit; wgRepaint(); if (!S.wg.edit) toast('Susunan widget disimpan di perangkat ini.', 'ok'); }
const reduceMotion = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
function flip(container, sel, mutate) {
  if (reduceMotion() || !Element.prototype.animate) { mutate(); return; }
  const first = new Map($$(sel, container).map(el => [el, el.getBoundingClientRect()]));
  mutate();
  $$(sel, container).forEach(el => {
    const a = first.get(el), b = el.getBoundingClientRect();
    if (!a) { el.animate([{ opacity: 0, transform: 'scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' }); return; }
    const dx = a.left - b.left, dy = a.top - b.top;
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(a.width - b.width) < 1 && Math.abs(a.height - b.height) < 1) return;
    el.animate([{ transformOrigin: 'top left', transform: `translate(${dx}px,${dy}px) scale(${a.width / (b.width || 1)},${a.height / (b.height || 1)})` }, { transformOrigin: 'top left', transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' });
  });
}
function wgCycle(id) {
  const lay = wgLayout(), w = lay.find(x => x.id === id), s = WG_DEF[id].sizes;
  w.size = s[(s.indexOf(w.size) + 1) % s.length]; wgSave(lay);
  const el = $(`.wg[data-wg="${id}"]`);
  flip($('#wgGrid'), '.wg', () => { if (el) el.dataset.size = w.size; });
  if (el) { const b = el.querySelector('[data-wsize]'); if (b) b.title = 'Ubah ukuran (sekarang ' + SIZE_LBL[w.size] + ')'; }
}
function wgHide(id) {
  const lay = wgLayout(); lay.find(x => x.id === id).hide = true; wgSave(lay);
  flip($('#wgGrid'), '.wg', () => { const el = $(`.wg[data-wg="${id}"]`); if (el) el.remove(); });
  $('#wgBar').innerHTML = wgBarHtml(lay);
}
function wgShow(id) { const lay = wgLayout(); lay.find(x => x.id === id).hide = false; wgSave(lay); wgRepaint(); }
function wgReset() { try { localStorage.removeItem(wgKey()); } catch (e) { } wgRepaint(); toast('Susunan widget dikembalikan ke bawaan.', 'ok'); }
function wgSaveOrder(grid) {
  const lay = wgLayout(), vis = $$('.wg', grid).map(el => el.dataset.wg);
  wgSave(vis.map(id => lay.find(x => x.id === id)).concat(lay.filter(x => vis.indexOf(x.id) < 0)));
}
function wgDragBind(grid) {
  let lifted = null;
  grid.addEventListener('touchmove', e => { if (lifted) e.preventDefault(); }, { passive: false });
  grid.addEventListener('contextmenu', e => { if (S.wg && S.wg.edit) e.preventDefault(); });
  grid.addEventListener('pointerdown', e => {
    if (!S.wg || !S.wg.edit || e.button !== 0 || e.target.closest('.wg-tools')) return;
    const el = e.target.closest('.wg'); if (!el) return;
    const touch = e.pointerType !== 'mouse', sx = e.clientX, sy = e.clientY;
    let timer = 0, grab = null, last = 0;
    const natural = () => { const t = el.style.transform; el.style.transform = 'none'; const r = el.getBoundingClientRect(); el.style.transform = t; return r; };
    const lift = () => { const r = el.getBoundingClientRect(); grab = { x: sx - r.left, y: sy - r.top }; lifted = el; el.classList.remove('press'); el.classList.add('lift'); if (navigator.vibrate) try { navigator.vibrate(10); } catch (x) { } };
    const place = ev => { const r = natural(); el.style.transform = `translate(${ev.clientX - grab.x - r.left}px,${ev.clientY - grab.y - r.top}px)`; };
    const move = ev => {
      if (!lifted) { const dd = Math.hypot(ev.clientX - sx, ev.clientY - sy); if (touch) { if (dd > 8) stop(); return; } if (dd < 5) return; lift(); }
      ev.preventDefault();
      place(ev);
      if (Date.now() - last > 110) {
        const tgt = $$('.wg', grid).find(o => { if (o === el) return false; const q = o.getBoundingClientRect(); return ev.clientX > q.left && ev.clientX < q.right && ev.clientY > q.top && ev.clientY < q.bottom; });
        if (tgt) {
          last = Date.now();
          const all = $$('.wg', grid), after = all.indexOf(el) < all.indexOf(tgt);
          flip(grid, '.wg:not(.lift)', () => grid.insertBefore(el, after ? tgt.nextSibling : tgt));
          place(ev);
        }
      }
      if (ev.clientY < 80) scrollBy(0, -14); else if (ev.clientY > innerHeight - 80) scrollBy(0, 14);
    };
    const stop = () => { clearTimeout(timer); el.classList.remove('press'); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); };
    const up = () => {
      stop();
      if (lifted !== el) return;
      lifted = null;
      const cur = el.style.transform; el.style.transform = '';
      if (cur && el.animate && !reduceMotion()) el.animate([{ transform: cur }, { transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.2,.8,.2,1)' });
      el.classList.remove('lift');
      wgSaveOrder(grid);
    };
    if (touch) { el.classList.add('press'); timer = setTimeout(lift, 330); }
    addEventListener('pointermove', move, { passive: false }); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  });
  grid.addEventListener('keydown', e => {
    if (!S.wg || !S.wg.edit || !e.altKey) return;
    const el = e.target.closest('.wg'); if (!el) return;
    const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0; if (!d) return;
    e.preventDefault();
    flip(grid, '.wg', () => { if (d > 0 && el.nextElementSibling) grid.insertBefore(el.nextElementSibling, el); else if (d < 0 && el.previousElementSibling) grid.insertBefore(el, el.previousElementSibling); });
    wgSaveOrder(grid); el.focus();
  });
  $$('.wg', grid).forEach(el => { el.tabIndex = S.wg.edit ? 0 : -1; });
}
function galImgs() {
  const out = [];
  ((S.dash && S.dash.d.galeri && S.dash.d.galeri.items) || []).forEach((p, pi) => p.foto.forEach(f => out.push({ url: f.url, th: f.th, slot: f.slot, title: p.Uraian, sub: p.SubBagian + ' \u00B7 ' + (KOL_LBL[p.Status] || p.Status), pid: p.ID, gi: pi })));
  return out;
}
function galOpen(i) {
  const imgs = galImgs(), p = S.dash.d.galeri.items[i]; if (!p) return;
  const c = galCover(p), start = Math.max(0, imgs.findIndex(x => x.gi === i && x.slot === c.slot));
  viewerOpen(imgs, start, { kicker: 'Galeri program kerja', dock: true, foot: 'Ketuk gambar kecil untuk berpindah foto' });
}
async function galPick() {
  const pc = dcPeek('program.list', {});
  let rows = pc ? pc.rows : null;
  if (!rows) { toast('Memuat daftar program\u2026'); rows = (await api('program.list')).rows; }
  const ber = rows.filter(p => p.FotoBefore || p.FotoDuring || p.FotoAfter);
  const sel = new Set((S.dash.d.galeri && S.dash.d.galeri.ids) || []);
  if (!ber.length) return toast('Belum ada program yang punya foto.', '');
  openModal({
    title: 'Pilih program untuk galeri', size: 'lg',
    body: `<p class="help" style="margin-top:0">Centang maksimal 12 program. Bila tidak ada yang dicentang, galeri otomatis menampilkan foto terbaru.</p><input class="inp mb2" type="search" id="gpQ" placeholder="Cari program\u2026" oninput="$$('.gal-pick label').forEach(l=>{l.hidden=!!this.value&&l.dataset.q.indexOf(this.value.toLowerCase())<0})" aria-label="Cari program"><div class="gal-pick">${ber.map(p => `<label data-q="${E(((p.Uraian || '') + ' ' + p.SubBagian).toLowerCase())}"><input type="checkbox" class="check" value="${p.ID}"${sel.has(p.ID) ? ' checked' : ''}><span><b>${E(p.Uraian || p.SubBagian)}</b><small>${E(p.Bagian + ' \u00B7 ' + p.SubBagian + ' \u00B7 ' + (KOL_LBL[p.Status] || p.Status))} \u00B7 ${FT.filter(f => p['Foto' + f[0]]).length}/3 foto</small></span></label>`).join('')}</div>`,
    footer: `<button class="btn-x btn-o" onclick="galSave([],this)">Kembali otomatis</button><button class="btn-x btn-p" onclick="galSave(null,this)"><i class="bi bi-check2"></i> Simpan pilihan</button>`
  });
}
function galSave(ids, btn) {
  return act(btn, async () => {
    const list = ids || $$('.gal-pick input:checked').map(x => x.value);
    if (list.length > 12) throw new Error('Maksimal 12 program. Kurangi centangnya.');
    const r = await apiM('dash.galeriSave', { ids: list });
    toast(r.message, 'ok'); closeModal(); navigateTo('dashboard', { force: true });
  });
}
function aktivitasHtml(list) {
  if (!list || !list.length) return '<div class="muted tc" style="padding:.75rem;font-size:12px">Belum ada perubahan data pada rentang ini.</div>';
  return `<ul class="act-log">${list.map(a => `<li title="${E(a.ringkas)}"><time>${E(String(a.waktu).slice(8, 10) + '/' + String(a.waktu).slice(5, 7) + ' ' + String(a.waktu).slice(11, 16))}</time><div class="trunc"><b>${E(a.oleh)}</b> ${E(a.aksi.toLowerCase())} ${E(a.data)}<span class="s trunc">${E(a.ringkas)}</span></div></li>`).join('')}</ul>`;
}

function dashToko(d) {
  const nota = d.latest.map(m => `<div class="li"><span class="ico ${m.StatusKirim === 'Proses' ? '' : 'g'}"><i class="bi bi-box-seam"></i></span><div class="grow"><div class="t">${E(m.Material)} <span class="muted fw6" style="font-size:12px">${num(m.Jumlah)} ${E(m.Satuan)}</span></div><div class="s">#${E(m.NoNota)} \u00B7 ${E(m.Tujuan)} \u00B7 ${fdate(m.Tanggal)}</div></div><div class="tr"><b>${Rp(m.Total)}</b><div>${badge(m.StatusKirim)}</div></div></div>`).join('');
  return `
  <div class="page-head"><div><h1>Ahlan wa Sahlan, ${E(AppState.user.nama)}</h1><p>Ringkasan pesanan masuk dan tagihan Pembangunan Gontor Kampus 3 untuk toko Anda.</p></div><div class="row-f gap1 wrap"><button class="btn-x btn-p" onclick="navigateTo('material')"><i class="bi bi-box-seam"></i> Kelola pesanan</button></div></div>
  <div class="kpi-grid k4">
    ${kpi(d.masuk ? 'warn' : '', 'Pesanan perlu diproses', 'bi-inbox', d.masuk, d.masuk ? 'Segera siapkan &amp; kirim' : 'Tidak ada pesanan tertunda')}
    ${kpi('', 'Tagihan belum dibayar', 'bi-receipt', `<span style="font-size:22px">${Rp(d.tagihan.total)}</span>`, `${d.tagihan.nota} nota terkirim`)}
    ${kpi('', 'Terkirim siklus ini', 'bi-truck', d.terkirimSiklus, `${fdate(d.periode.start)} \u2013 ${fdate(d.periode.end)}`)}
    ${kpi('green', 'Sudah dibayar siklus ini', 'bi-patch-check', `<span style="font-size:22px">${Rp(d.lunasSiklus)}</span>`, 'Terverifikasi pengurus')}
  </div>
  <section class="card-x"><div class="card-h"><div class="row-f gap2"><div class="ico w"><i class="bi bi-cart3"></i></div><div><h2>Pesanan terbaru</h2><p>Enam pesanan terakhir dari pengurus pembangunan</p></div></div><div class="row-f gap1"><button class="btn-x btn-o btn-sm" onclick="navigateTo('pembayaran')">Lihat tagihan</button></div></div>${nota || emptyBox('Belum ada pesanan', 'Pesanan dari pengurus akan tampil di sini.')}</section>`;
}

PAGES.presensi = async function (o) {
  const tgl = (o && o.tgl) || todayStr();
  const r = await api('absensi.get', { tanggal: tgl });
  S.pres = { tgl: r.tanggal, rows: r.rows, changed: {}, weekNo: r.weekNo, patokanTS: r.patokanTS };
  return { html: presHtml(), init: presInit };
};
function presRow(r) {
  const lock = !!r.izin, L = { H: 'Hadir', I: 'Izin', A: 'Ghoib' }, T = { H: 'H', I: 'I', A: 'G' };
  const seg = (sh, v) => ['H', 'I', 'A'].map(k => `<button type="button" class="seg ${k}${v === k ? ' on' : ''}" data-id="${r.id}" data-sh="${sh}" data-v="${k}"${lock ? ' disabled' : ''} aria-pressed="${v === k}" aria-label="${sh === 'pagi' ? 'Shift pagi' : 'Shift siang'}: ${L[k]}" title="${L[k]}">${T[k]}</button>`).join('');
  return `<div class="pres-row" id="pr_${r.id}" data-q="${E((r.nama + ' ' + r.jabatan + ' ' + r.bagian + ' ' + (r.sub || '')).toLowerCase())}" data-b="${E(r.bagian)}">
    <div class="pres-name"><b>${E(r.nama)}</b><span>${lock ? `<em class="pres-izin">Izin: ${E(r.izin.jenis)}</em>` : E(r.jabatan || '\u2013') + ' \u00B7 ' + E(r.sub || r.bagian)}</span></div>
    <div class="shift-grp" aria-label="Shift pagi">${seg('pagi', r.pagi)}</div><div class="shift-grp" aria-label="Shift siang">${seg('siang', r.siang)}</div></div>`;
}
function presHtml() {
  const s = S.pres, bag = [...new Set(s.rows.map(r => r.bagian))];
  return `
  <div class="page-head"><div><h1>Presensi harian</h1><p>Catat kehadiran dua shift per pekerja. Setiap shift bernilai 0,5 hari kerja. Pekerja yang sedang berizin otomatis berstatus Izin.</p></div></div>
  <section class="card-x">
    <div class="tools">
      <button class="icon-btn" onclick="presGoto(addD(S.pres.tgl,-1))" aria-label="Hari sebelumnya"><i class="bi bi-chevron-left"></i></button>
      <input type="date" class="inp" style="width:auto" id="presDate" value="${s.tgl}" onchange="presGoto(this.value)" aria-label="Tanggal presensi">
      <button class="icon-btn" onclick="presGoto(addD(S.pres.tgl,1))" aria-label="Hari berikutnya"><i class="bi bi-chevron-right"></i></button>
      <button class="btn-x btn-o btn-sm" onclick="presGoto(todayStr())">Hari ini</button>
      <span class="muted hide-m">${fdate(s.tgl, 1)}</span>
    </div>
    ${weekSetHtml('Tambal Sulam', s.patokanTS, s.weekNo)}
    <div class="tools">
      <div class="search"><i class="bi bi-search"></i><input class="inp" id="presQ" type="search" placeholder="Cari pekerja\u2026" aria-label="Cari pekerja" oninput="presFilter()"></div>
      <select class="inp" id="presB" style="width:auto" onchange="presFilter()" aria-label="Filter bagian"><option value="">Semua bagian</option>${bag.map(b => `<option>${E(b)}</option>`).join('')}</select>
    </div>
    <div class="tools"><span class="muted">Atur semua yang tampil:</span>
      <button class="btn-x btn-g btn-sm" onclick="presSetAll('H')"><i class="bi bi-check2-all"></i> Set semua hadir</button>
      <button class="btn-x btn-w btn-sm" onclick="presSetAll('I')">Set semua izin</button>
      <button class="btn-x btn-d btn-sm" onclick="presSetAll('A')">Set semua ghoib (G)</button>
    </div>
    <div class="shifts" id="presSum"></div>
    ${s.rows.length ? '<div class="pres-head"><span class="pres-name">Pekerja</span><span class="shift-grp">Pagi</span><span class="shift-grp">Siang</span></div>' : ''}
    <div id="presList">${s.rows.length ? s.rows.map(presRow).join('') : emptyBox('Belum ada karyawan aktif', 'Tambahkan pekerja di menu Data Karyawan.')}</div>
    <div class="savebar"><span id="presDirty" class="muted">Belum ada perubahan</span><button class="btn-x btn-p" id="presSave" onclick="act(this,savePres)" disabled><i class="bi bi-save"></i> Simpan presensi</button></div>
  </section>`;
}
function presInit() {
  $('#presList').addEventListener('click', e => {
    const b = e.target.closest('.seg'); if (!b || b.disabled) return;
    const r = S.pres.rows.find(x => x.id === b.dataset.id), sh = b.dataset.sh;
    presApply(r, sh, r[sh] === b.dataset.v ? '' : b.dataset.v); presSummary();
  });
  presSummary();
}
function presApply(r, sh, v) {
  if (r.izin || r[sh] === v) return;
  r[sh] = v; S.pres.changed[r.id] = 1;
  const row = $('#pr_' + r.id);
  $$('.seg[data-sh="' + sh + '"]', row).forEach(b => { const on = b.dataset.v === v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
}
function presSummary() {
  const rows = S.pres.rows, t = rows.length, c = (sh, v) => rows.filter(r => r[sh] === v).length, n = Object.keys(S.pres.changed).length;
  $('#presSum').innerHTML = `<div class="shift g"><small>SHIFT PAGI</small><b>${c('pagi', 'H')} / ${t} Hadir</b></div><div class="shift g"><small>SHIFT SIANG</small><b>${c('siang', 'H')} / ${t} Hadir</b></div><div class="shift w"><small>IZIN \u00B7 GHOIB</small><b>${rows.filter(r => r.izin).length} izin \u00B7 ${rows.filter(r => r.pagi === 'A' || r.siang === 'A').length} ghoib</b></div>`;
  $('#presDirty').textContent = n ? n + ' pekerja diubah, belum disimpan' : 'Belum ada perubahan';
  $('#presDirty').style.color = n ? 'var(--warn-tx)' : ''; $('#presDirty').style.fontWeight = n ? 600 : '';
  $('#presSave').disabled = !n;
  $$('.pres-row').forEach(el => el.classList.toggle('chg', !!S.pres.changed[el.id.slice(3)]));
}
function presFilter() {
  const q = $('#presQ').value.trim().toLowerCase(), b = $('#presB').value;
  $$('#presList .pres-row').forEach(el => { el.hidden = (q && el.dataset.q.indexOf(q) < 0) || (b && el.dataset.b !== b); });
}
function presSetAll(v) {
  const vis = $$('#presList .pres-row').filter(el => !el.hidden).map(el => el.id.slice(3));
  S.pres.rows.filter(r => vis.indexOf(r.id) >= 0).forEach(r => { presApply(r, 'pagi', v); presApply(r, 'siang', v); });
  presSummary();
}
async function presGoto(t) {
  if (!t) return;
  if (Object.keys(S.pres.changed).length && !(await confirmBox('Ada perubahan presensi yang belum disimpan. Pindah tanggal dan buang perubahan?', 'Buang & pindah'))) { $('#presDate').value = S.pres.tgl; return; }
  navigateTo('presensi', { tgl: t });
}
async function savePres() {
  const P = S.pres, ent = P.rows.filter(r => P.changed[r.id]).map(r => ({ kid: r.id, pagi: r.pagi, siang: r.siang }));
  if (!ent.length) return;
  const was = P.changed, tgl = P.tgl;
  P.changed = {}; presSummary();
  toast('Presensi ' + ent.length + ' pekerja disimpan.', 'ok');
  dcPatch('absensi.get', { tanggal: tgl }, d => { ent.forEach(e => { const r = d.rows.find(x => x.id === e.kid); if (r) { r.pagi = e.pagi; r.siang = e.siang; } }); });
  apiM('absensi.save', { tanggal: tgl, entries: ent }, true).catch(e => {
    if (S.pres === P) { Object.keys(was).forEach(k => { P.changed[k] = 1; }); presSummary(); }
    toast('Presensi BELUM tersimpan: ' + e.message + ' Tekan Simpan lagi.', 'err');
  });
}

PAGES.rekap = async function (o) {
  const start = (o && o.start) || (S.rekap && S.rekap.start) || cycStart(todayStr());
  const [d, hist] = await Promise.all([api('rekap.absensi', { start: start }), api('rekap.list')]);
  S.rekap = { start: d.start, d: d };
  return `
  <div class="page-head"><div><h1>Rekap mingguan absensi</h1><p>Siklus Kamis\u2013Rabu. Ekspor menghasilkan Google Spreadsheet di Drive dengan format siap laporan.</p></div></div>
  <section class="card-x">
    <div class="tools">
      <button class="icon-btn" onclick="navigateTo('rekap',{start:addD(S.rekap.start,-7)})" aria-label="Siklus sebelumnya"><i class="bi bi-chevron-left"></i></button>
      <div class="li" style="padding:.5rem .875rem"><b>Minggu ke-${d.weekNo} \u00B7 ${fdate(d.start)} \u2013 ${fdate(d.end)}</b></div>
      <button class="icon-btn" onclick="navigateTo('rekap',{start:addD(S.rekap.start,7)})" aria-label="Siklus berikutnya"><i class="bi bi-chevron-right"></i></button>
      <span class="grow"></span>
      <button class="btn-x btn-g" onclick="exportRekap('absensi',S.rekap.start,this)"><i class="bi bi-file-earmark-spreadsheet"></i> Ekspor ke Google Spreadsheet</button>
    </div>
    ${weekSetHtml('Tambal Sulam', d.patokanTS, d.weekNo)}
    ${rekapAbsHtml(d)}
  </section>
  <section class="card-x"><div class="card-h"><div><h2>Riwayat ekspor</h2><p>30 berkas terakhir yang dibuat dari aplikasi</p></div></div>${tableHtml('tbHist', [
    { l: 'Periode', k: 'Periode' }, { l: 'Jenis', f: r => badge(r.Jenis, r.Jenis === 'Absensi' ? 'ts' : 'brand') }, { l: 'Dibuat', f: r => fdt(r.DibuatPada) },
    { l: 'Berkas', f: r => `<a href="${E(r.LinkSpreadsheet)}" target="_blank" rel="noopener">Buka Spreadsheet <i class="bi bi-box-arrow-up-right"></i></a>` }
  ], hist, { empty: 'Belum ada ekspor', emptySub: 'Klik "Ekspor ke Google Spreadsheet" untuk membuat yang pertama.' })}</section>`;
};
function mxLbl(v) { return v === 'A' ? 'G' : v; }
function rekapAbsHtml(d) {
  if (!d.rows.length) return emptyBox('Belum ada karyawan aktif');
  const mx = v => `<span class="mx ${v}">${mxLbl(v) || '\u2013'}</span>`;
  const h1 = d.days.map(x => `<th colspan="2" class="mx-day">${HARI[dowOf(x)].slice(0, 3)} ${x.slice(8)}</th>`).join('');
  const h2 = d.days.map(() => '<th class="mx-day">P</th><th>S</th>').join('');
  const body = d.rows.map(r => `<tr><td class="mx-name"><b>${E(r.nama)}</b><span class="sub">${E(r.bagian + (r.sub ? ' \u00B7 ' + r.sub : ''))}</span></td>${r.cells.map(c => `<td class="mx-day">${mx(c[0])}</td><td>${mx(c[1])}</td>`).join('')}<td class="n mx-sum"><b>${hk(r.hadir)}</b></td><td class="n">${hk(r.izin)}</td><td class="n">${hk(r.alpa)}</td></tr>`).join('');
  return `<div class="tbl-wrap"><table class="tbl mxt"><thead><tr><th rowspan="2" class="mx-name">Pekerja</th>${h1}<th rowspan="2" class="mx-sum">Hadir</th><th rowspan="2">Izin</th><th rowspan="2">Ghoib</th></tr><tr>${h2}</tr></thead><tbody>${body}<tr class="tot-grand"><td class="mx-name">TOTAL (hari kerja)</td><td colspan="14"></td><td class="n mx-sum">${hk(d.total.hadir)}</td><td class="n">${hk(d.total.izin)}</td><td class="n">${hk(d.total.alpa)}</td></tr></tbody></table></div>
  <p class="help mt1"><span class="mx H">H</span> Hadir \u00B7 <span class="mx I">I</span> Izin \u00B7 <span class="mx A">G</span> Ghoib \u00B7 <span class="mx">\u2013</span> belum diinput. P = shift pagi, S = shift siang; tiap shift bernilai 0,5 hari kerja.</p>`;
}
function weekSetHtml(bagian, patokan, weekNo) {
  return `<div class="week-set"><span class="pill pill-${bagian === 'Proyek' ? 'brand' : 'ts'}">Minggu ke-${weekNo}</span><label class="lbl" for="wk_${bagian.replace(/\s/g, '')}" style="margin:0">Awal Minggu ke-1 ${E(bagian)}</label><input type="date" class="inp" style="width:auto" id="wk_${bagian.replace(/\s/g, '')}" value="${E(patokan)}" onchange="saveWeekStart('${bagian}',this.value)"></div>`;
}
async function saveWeekStart(bagian, tgl) {
  if (!tgl) return;
  await act(null, async () => { const r = await apiM('keu.patokan', { Bagian: bagian, Tanggal: tgl }); toast(r.message + ' Berlaku untuk presensi, program kerja, rekapan, dan keuangan.', 'ok'); navigateTo(AppState.page); });
}
function rekapBayarHtml(d) {
  const cols = [
    { l: 'No. nota', f: r => `<b>${E(r.NoNota)}</b>` }, { l: 'Tanggal', f: r => fdate(r.Tanggal) }, { l: 'Tujuan', k: 'Tujuan' },
    { l: 'Material', f: r => `${E(r.Material)}<span class="sub">${num(r.Jumlah)} ${E(r.Satuan)}</span>` }, { l: 'Harga satuan', n: 1, f: r => Rp(r.HargaSatuan) }, { l: 'Total', n: 1, f: r => `<b>${Rp(r.Total)}</b>` },
    { l: 'Kirim', f: r => badge(r.StatusKirim) }, { l: 'Bayar', f: r => badge(r.StatusBayar) }
  ];
  const sec = g => `<div class="tbl-wrap" style="margin-bottom:1rem"><table class="tbl"><thead class="h-${g.key.toLowerCase()}"><tr><th colspan="8">Bagian ${E(g.bagian)}</th></tr><tr>${cols.map(c => `<th class="${c.n ? 'n' : ''}" style="background:var(--surface-2);color:var(--text-2)">${c.l}</th>`).join('')}</tr></thead><tbody>${g.items.length ? g.items.map(r => `<tr>${cols.map(c => `<td class="${c.n ? 'n' : ''}">${c.f(r)}</td>`).join('')}</tr>`).join('') : '<tr><td colspan="8" class="muted tc">Tidak ada nota pada siklus ini</td></tr>'}<tr class="tot-${g.key.toLowerCase()}"><td colspan="5">TOTAL ${E(g.bagian.toUpperCase())}</td><td class="n">${Rp(g.total)}</td><td colspan="2"></td></tr></tbody></table></div>`;
  return d.groups.map(sec).join('') + `<div class="tbl-wrap"><table class="tbl"><tbody><tr class="tot-grand"><td>GRAND TOTAL</td><td class="n">${Rp(d.grand)}</td></tr></tbody></table></div>
  <div class="row-f gap1 wrap mt2"><span class="pill pill-ok">Lunas ${Rp(d.lunas)}</span><span class="pill pill-warn">Belum dibayar ${Rp(d.belum)}</span><span class="muted" style="font-size:12px">Nota berstatus Ditolak tidak dihitung.</span></div>`;
}

const CRUD = {};
function crud(cfg) {
  CRUD[cfg.id] = cfg;
  PAGES[cfg.id] = async function () {
    const both = await Promise.all([cfg.prep ? cfg.prep() : {}, api(cfg.list, cfg.args ? cfg.args() : {})]);
    const ctx = both[0], res = both[1];
    S[cfg.id] = { rows: cfg.rows ? cfg.rows(res) : res, ctx: ctx, res: res };
    return crudHtml(cfg);
  };
}
function crudHtml(cfg) {
  const st = S[cfg.id], canDel = !cfg.delRoles || cfg.delRoles.indexOf(role()) >= 0;
  const cols = cfg.cols.concat([{ l: '', f: r => `<div class="actions">${cfg.rowActions ? cfg.rowActions(r) : ''}<button class="btn-x btn-o btn-sm" onclick="crudEdit('${cfg.id}','${r.ID}')"><i class="bi bi-pencil"></i><span class="hide-m">Ubah</span></button>${canDel ? `<button class="btn-x btn-d btn-sm" onclick="crudDel('${cfg.id}','${r.ID}')" aria-label="Hapus"><i class="bi bi-trash"></i></button>` : ''}</div>` }]);
  return `<div class="page-head"><div><h1>${E(cfg.title)}</h1><p>${E(cfg.sub)}</p></div><div class="row-f gap1 wrap">${cfg.headBtn || ''}${cfg.importType ? `<button class="btn-x btn-o" onclick="importOpen('${cfg.importType}')"><i class="bi bi-file-earmark-spreadsheet"></i> Impor Excel</button>` : ''}<button class="btn-x btn-p" onclick="crudAdd('${cfg.id}')"><i class="bi bi-plus-lg"></i> ${E(cfg.add)}</button></div></div>
  ${cfg.header ? cfg.header(st) : ''}
  <section class="card-x"><div class="tools">${searchBox('q_' + cfg.id, 'tb_' + cfg.id, 'Cari\u2026')}</div>${cfg.body && st.rows.length ? cfg.body(st, cols) : tableHtml('tb_' + cfg.id, cols, st.rows, { cls: cfg.cls || '', empty: cfg.empty || 'Belum ada data', emptySub: cfg.emptySub || 'Klik "' + cfg.add + '" untuk menambah.' })}</section>`;
}
function openCrudForm(cfg, row) {
  const st = S[cfg.id], fields = typeof cfg.fields === 'function' ? cfg.fields(st.ctx, row) : cfg.fields;
  openForm({
    title: (row ? 'Ubah ' : 'Tambah ') + cfg.noun, fields: fields, row: row, values: row || (cfg.defaults ? cfg.defaults() : {}),
    save: async d => { if (row) d.ID = row.ID; if (cfg.validate) cfg.validate(d, st.ctx); const r = await apiM(cfg.save, d); toast(r.message, 'ok'); closeModal(); navigateTo(cfg.id); }
  });
  if (cfg.afterOpen) cfg.afterOpen(st.ctx, row);
}
const crudAdd = id => openCrudForm(CRUD[id], null);
const crudEdit = (id, rid) => openCrudForm(CRUD[id], S[id].rows.find(r => r.ID === rid));
async function crudDel(id, rid) {
  const cfg = CRUD[id];
  if (!(await confirmBox('Hapus data ini? Tindakan ini tercatat di audit dan tidak dapat dibatalkan.', 'Ya, hapus'))) return;
  await act(null, async () => { const r = await apiM(cfg.del, { id: rid }); toast(r.message, 'ok'); navigateTo(id); });
}
const BAG_KARY = ['Tambal Sulam', 'Proyek'];
function karGroups(rows) {
  const g = [], idx = {};
  rows.forEach(k => { const key = k.Bagian + '|' + (k.SubBagian || ''); if (!(key in idx)) { idx[key] = g.length; g.push({ key: key, bagian: k.Bagian, sub: k.SubBagian || '', rows: [] }); } g[idx[key]].rows.push(k); });
  return g;
}
function karBody(st, cols) {
  const g = karGroups(st.rows), akt = L => L.filter(k => k.Status === 'Aktif').length, tutup = S.ktutup || (S.ktutup = {});
  const nm = x => x.sub || 'Belum ada sub-bagian';
  const kosong = ((st.ctx.pil || {}).subTS || []).filter(n => !g.some(x => x.bagian === 'Tambal Sulam' && x.sub === n));
  const bag = g.map(x => x.bagian).filter((b, i, a) => a.indexOf(b) === i);
  const chips = `<div class="kg-chips">${g.map((x, i) => `<button type="button" class="kg-chip" onclick="karGo(${i})">${x.bagian !== 'Tambal Sulam' ? E(x.bagian) + ' · ' : ''}${E(nm(x))} <b>${akt(x.rows)}</b></button>`).join('')}${kosong.map(n => `<span class="kg-chip nol">${E(n)} <b>0</b></span>`).join('')}</div>`;
  const c2 = [{ l: '', c: 'c-ks', f: r => `<input type="checkbox" class="check ks-chk" value="${E(r.ID)}" aria-label="Pilih ${E(r.Nama)}"${S.ksel && S.ksel[r.ID] ? ' checked' : ''}>` }].concat(cols);
  const sec = (x, i) => {
    const a = akt(x.rows), off = x.rows.length - a;
    const jb = ['Mandor', 'Kepala Tukang', 'Tukang', 'Kuli'].map(j => [j, x.rows.filter(k => k.Status === 'Aktif' && k.Jabatan === j).length]).filter(v => v[1]).map(v => v[1] + ' ' + v[0]).join(' · ');
    return `<details class="kg" id="kg_${i}" data-key="${E(x.key)}"${tutup[x.key] ? '' : ' open'} ontoggle="S.ktutup[this.dataset.key]=!this.open"><summary><i class="bi bi-chevron-right"></i><span class="kg-t"><b>${E(nm(x))}</b><small>${E(jb)}${off ? (jb ? ' · ' : '') + off + ' nonaktif' : ''}</small></span><button type="button" class="btn-x btn-o btn-sm ks-only" onclick="event.preventDefault();ksGroup(this)">Pilih semua</button><span class="pill pill-ok">${a} orang</span></summary>${tableHtml('tbk_' + i, c2, x.rows, { cls: 'nostk tbl-slim tbl-kar' })}</details>`;
  };
  const isi = bag.map(b => `<div class="kg-bag"><b>${E(b)}</b> <span class="muted">${akt(st.rows.filter(k => k.Bagian === b))} orang aktif</span></div>${g.map((x, i) => x.bagian === b ? sec(x, i) : '').join('')}`).join('');
  setTimeout(ksPaint, 0);
  return chips + `<div id="tb_karyawan" class="kg-list" onclick="ksClick(event)" onchange="ksSync(event)">${isi}</div><div class="ps-bar" id="ksBar" hidden></div>`;
}
function karGo(i) { const d = $('#kg_' + i); if (!d) return; d.open = true; d.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
function ksMode(on) { S.ksel = on ? {} : null; $$('#tb_karyawan .ks-chk').forEach(c => { c.checked = false; }); ksPaint(); }
const ksIds = () => Object.keys(S.ksel || {}).filter(id => S.karyawan.rows.some(k => k.ID === id));
function ksSet(c, on) { c.checked = on; if (on) S.ksel[c.value] = 1; else delete S.ksel[c.value]; }
function ksSync(e) { if (S.ksel && e.target.classList.contains('ks-chk')) { ksSet(e.target, e.target.checked); ksPaint(); } }
function ksClick(e) {
  if (!S.ksel || e.target.closest('button, input, summary, a')) return;
  const tr = e.target.closest('tr'), c = tr && tr.querySelector('.ks-chk'); if (!c) return;
  ksSet(c, !c.checked); ksPaint();
}
function ksGroup(btn) {
  const L = [...btn.closest('.kg').querySelectorAll('tbody tr:not([hidden]) .ks-chk')], on = L.some(c => !c.checked);
  L.forEach(c => ksSet(c, on)); ksPaint();
}
function ksPaint() {
  const el = $('#ksBar'), root = $('#tb_karyawan'), b = $('#ksBtn'); if (!el || !root) return;
  root.classList.toggle('ks-on', !!S.ksel);
  if (b) { b.classList.toggle('btn-p', !!S.ksel); b.classList.toggle('btn-o', !S.ksel); b.innerHTML = S.ksel ? '<i class="bi bi-x-lg"></i> Selesai memilih' : '<i class="bi bi-check2-square"></i> Pilih banyak'; }
  $$('#tb_karyawan tr').forEach(tr => { const c = tr.querySelector('.ks-chk'); tr.classList.toggle('ks-sel', !!(S.ksel && c && c.checked)); });
  el.hidden = !S.ksel; if (!S.ksel) { el.innerHTML = ''; return; }
  const n = ksIds().length, dis = n ? '' : ' disabled';
  el.innerHTML = `<b>${n} dipilih</b><button type="button" class="btn-x btn-o btn-sm" onclick="ksMode(true)"${dis}>Kosongkan</button><span class="grow"></span><button type="button" class="btn-x btn-p btn-sm" onclick="ksEdit()"${dis}><i class="bi bi-arrow-left-right"></i> Pindah / ubah</button>`;
}
function ksEdit() {
  const ids = ksIds(), pil = S.karyawan.ctx.pil, rows = S.karyawan.rows; if (!ids.length) return;
  const pr = rows.filter(k => k.Bagian === 'Proyek' && k.SubBagian).map(k => k.SubBagian).filter((x, i, a) => a.indexOf(x) === i);
  const tj = pil.subTS.map(n => ({ v: 'Tambal Sulam|' + n, l: n })).concat(pr.map(n => ({ v: 'Proyek|' + n, l: 'Proyek · ' + n })));
  openForm({
    title: 'Ubah ' + ids.length + ' karyawan', submit: 'Terapkan',
    fields: [
      { k: 'ke', l: 'Pindah ke sub-bagian', t: 'select', full: true, blank: 'Tidak diubah', opts: tj },
      { k: 'Jabatan', l: 'Jabatan', t: 'select', blank: 'Tidak diubah', opts: pil.jabatan }, { k: 'Status', l: 'Status', t: 'select', blank: 'Tidak diubah', opts: ['Aktif', 'Nonaktif'] },
      { k: 'nm', t: 'html', html: `<div class="full help">${E(rows.filter(k => ids.indexOf(k.ID) >= 0).map(k => k.Nama).join(', '))}</div>` }
    ],
    values: {},
    save: async d => {
      const set = {}, i = d.ke.indexOf('|');
      if (d.ke) { set.Bagian = d.ke.slice(0, i); set.SubBagian = d.ke.slice(i + 1); }
      if (d.Jabatan) set.Jabatan = d.Jabatan;
      if (d.Status) set.Status = d.Status;
      if (!Object.keys(set).length) throw new Error('Pilih perubahan yang ingin diterapkan.');
      const r = await apiM('karyawan.massal', { ids: ids, set: set });
      S.ksel = null; toast(r.message, 'ok'); closeModal(); navigateTo('karyawan', { force: true });
    }
  });
}
function karSubMode() {
  const ts = ($('#f_Bagian') || {}).value === 'Tambal Sulam', el = $('#f_SubBagian'); if (!el) return;
  if (ts) { el.setAttribute('list', 'f_SubBagian_dl'); el.placeholder = 'Ketik untuk mencari, mis. Perairan'; }
  else { el.removeAttribute('list'); el.placeholder = 'Mis. Rusunawa Asatidz Lt. 2'; }
  const h = el.parentElement.querySelector('.help'); if (h) h.textContent = ts ? 'Tambal Sulam: wajib salah satu dari daftar resmi.' : 'Isi bebas sesuai lokasi kerja.';
}

crud({
  id: 'karyawan', title: 'Data karyawan', sub: 'Master pekerja lapangan. Hanya karyawan aktif yang muncul di presensi.', add: 'Tambah karyawan', noun: 'karyawan',
  list: 'karyawan.list', save: 'karyawan.save', del: 'karyawan.delete', importType: 'karyawan', body: karBody, headBtn: '<button class="btn-x btn-o" id="ksBtn" onclick="ksMode(!S.ksel)"><i class="bi bi-check2-square"></i> Pilih banyak</button><button class="btn-x btn-o" onclick="urutOpen()"><i class="bi bi-arrow-down-up"></i> Atur urutan</button>',
  prep: async () => ({ pil: await api('pilihan.list') }),
  cls: 'nostk tbl-slim tbl-kar',
  cols: [{ l: 'Nama', f: r => `<b>${E(r.Nama)}</b><span class="sub">${E([r.Jabatan].filter(Boolean).join(' \u00B7 ') || 'Jabatan belum diisi')}</span>${BAG_KARY.indexOf(r.Bagian) < 0 ? '<span class="pill pill-warn" style="margin-top:2px">Bagian lama \u2014 ubah ke Tambal Sulam / Proyek</span>' : ''}` }, { l: 'Status', c: 'c-st', f: r => r.Status === 'Aktif' ? '<span class="dot-ok" title="Aktif" aria-label="Aktif"></span>' : badge(r.Status) }],
  fields: (ctx, row) => {
    const jb = ctx.pil.jabatan.slice(); if (row && row.Jabatan && jb.indexOf(row.Jabatan) < 0) jb.push(row.Jabatan);
    return [{ k: 'Nama', l: 'Nama lengkap', req: true, full: true, ml: 80 }, { k: 'Bagian', l: 'Bagian', t: 'select', blank: 'Pilih bagian\u2026', opts: BAG_KARY, req: true }, { k: 'Status', l: 'Status', t: 'select', opts: ['Aktif', 'Nonaktif'] },
      { k: 'SubBagian', l: 'Sub-bagian / lokasi kerja', list: ctx.pil.subTS, help: ' ' }, { k: 'Jabatan', l: 'Jabatan', t: 'select', blank: 'Pilih jabatan\u2026', opts: jb }];
  },
  afterOpen: () => { const b = $('#f_Bagian'); if (b) { b.addEventListener('change', karSubMode); karSubMode(); } },
  validate: (d, ctx) => { if (d.Bagian === 'Tambal Sulam' && ctx.pil.subTS.indexOf(d.SubBagian) < 0) { $('#f_SubBagian').focus(); throw new Error('Pilih sub-bagian Tambal Sulam dari daftar: ketik lalu pilih salah satu.'); } },
  defaults: () => ({ Bagian: 'Tambal Sulam', Status: 'Aktif' })
});
crud({
  id: 'izin', title: 'Perizinan pekerja', sub: 'Izin yang disimpan otomatis mengubah presensi pada rentang tanggalnya menjadi Izin (tidak dihitung ghoib).', add: 'Catat izin', noun: 'izin',
  prep: async () => ({ kar: (await api('karyawan.list')).filter(k => k.Status === 'Aktif') }),
  list: 'izin.list', save: 'izin.save', del: 'izin.delete', empty: 'Belum ada catatan izin',
  cols: [
    { l: 'Pekerja', f: r => `<b>${E(r.Nama)}</b>` },
    { l: 'Rentang tanggal', f: r => { const now = todayStr(), aktif = r.TglMulai <= now && r.TglSelesai >= now; return `${fdate(r.TglMulai)} \u2013 ${fdate(r.TglSelesai)}${aktif ? ' <span class="pill pill-warn">Berlaku hari ini</span>' : ''}`; } },
    { l: 'Jenis', f: r => `<span class="pill pill-warn">${E(r.JenisIzin)}</span>` }, { l: 'Keterangan', k: 'Alasan' }
  ],
  fields: ctx => [
    { k: 'KaryawanID', l: 'Pekerja', t: 'search', req: true, full: true, ph: 'Ketik nama pekerja\u2026', opts: ctx.kar.map(k => ({ v: k.ID, l: k.Nama + ' \u00B7 ' + k.Bagian + (k.SubBagian ? ' \u00B7 ' + k.SubBagian : '') })) },
    { k: 'TglMulai', l: 'Mulai', t: 'date', req: true }, { k: 'TglSelesai', l: 'Selesai', t: 'date', req: true },
    { k: 'JenisIzin', l: 'Jenis izin', t: 'select', opts: ['Sakit', 'Izin Keluarga', 'Izin Lainnya', 'Cuti'] },
    { k: 'Alasan', l: 'Alasan / keterangan', t: 'textarea', req: true, full: true }
  ],
  defaults: () => ({ TglMulai: todayStr(), TglSelesai: todayStr(), JenisIzin: 'Sakit' })
});
PAGES.piket = async function () {
  const days = await api('piket.list');
  S.piket = { days: days };
  return { html: piketHtml(), init: () => { } };
};
function piketHtml() {
  const cards = S.piket.days.map(d => `<div class="day-card">
    <div class="day-h"><b><i class="bi bi-calendar-event"></i> ${E(d.hari.toUpperCase())}</b><span class="pill">${d.items.length} Petugas</span></div>
    <div style="padding:.75rem;display:grid;gap:.5rem">${d.items.length ? d.items.map((x, i) => `<div class="li"><span class="avatar sm">${i + 1}</span><div class="grow fw6">${E(x.StaffNama)}</div><button class="btn-x btn-o btn-sm" onclick="piketEdit('${x.ID}')" aria-label="Ubah"><i class="bi bi-pencil"></i></button><button class="btn-x btn-d btn-sm" onclick="piketDel('${x.ID}')" aria-label="Hapus"><i class="bi bi-trash"></i></button></div>`).join('') : '<div class="muted tc" style="padding:.75rem">Belum ada petugas</div>'}</div>
    <div class="tc" style="border-top:1px solid var(--border);padding:.625rem"><button class="link-btn" onclick="piketAdd('${E(d.hari)}')"><i class="bi bi-plus-lg"></i> Tambah di hari ${E(d.hari)}</button></div>
  </div>`).join('');
  return `<div class="page-head"><div><h1>Jadwal piket staff</h1><p>Petugas penanggung jawab harian (Sabtu \u2013 Kamis), berulang setiap minggu.</p></div><button class="btn-x btn-g" onclick="piketAdd()"><i class="bi bi-plus-lg"></i> Tambah petugas piket</button></div>
  <div class="grid3">${cards}</div>`;
}
const pkOpts = names => names.map(n => `<label class="pk-opt" data-q="${E(n.toLowerCase())}"><input type="checkbox" class="check pk-chk" value="${E(n)}"> ${E(n)}</label>`).join('');
async function piketAdd(hari) {
  const names = dcPeek('piket.staff', {}) || [];
  const list = pkOpts(names);
  dcFresh('piket.staff', {}, d => {
    const box = $('.pk-list'); if (!box) return;
    const on = $$('.pk-chk:checked').map(x => x.value);
    box.innerHTML = pkOpts(d) || '<div class="muted" style="padding:.5rem">Belum ada akun Admin aktif.</div>';
    $$('.pk-chk').forEach(x => { if (on.indexOf(x.value) >= 0) x.checked = true; });
    const q = $('#pkQ'); if (q && q.value) pkFilter();
  });
  openForm({
    title: 'Tambah petugas piket', submit: 'Simpan',
    fields: [
      { k: 'Hari', l: 'Hari', t: 'select', req: true, full: true, opts: ['Sabtu', 'Ahad', 'Senin', 'Selasa', 'Rabu', 'Kamis'] },
      { k: 'pk', t: 'html', html: `<span class="lbl">Pilih dari akun Admin</span>${names.length > 6 ? '<input class="inp mb2" id="pkQ" type="search" placeholder="Cari nama\u2026" oninput="pkFilter()" aria-label="Cari nama">' : ''}<div class="pk-list">${list || '<div class="muted" style="padding:.5rem">Belum ada akun Admin aktif.</div>'}</div>` },
      { k: 'StaffNama', l: 'Nama lain (opsional, satu per baris)', t: 'textarea', full: true, help: 'Untuk petugas yang tidak punya akun.' }
    ],
    values: { Hari: hari || 'Sabtu' },
    save: async d => {
      const pilih = $$('.pk-chk:checked').map(x => x.value), lain = String(d.StaffNama || '').split(/[\n,]+/).map(x => x.trim()).filter(Boolean);
      const semua = pilih.concat(lain.filter(n => pilih.indexOf(n) < 0));
      if (!semua.length) throw new Error('Pilih minimal satu nama, atau isi nama lain.');
      const r = await apiM('piket.save', { Hari: d.Hari, StaffNama: semua.join('\n') }); toast(r.message, 'ok'); closeModal(); navigateTo('piket');
    }
  });
}
function pkFilter() { const q = $('#pkQ').value.trim().toLowerCase(); $$('.pk-opt').forEach(el => { el.hidden = !!q && el.dataset.q.indexOf(q) < 0; }); }
async function piketEdit(id) {
  const item = S.piket.days.flatMap(d => d.items).find(x => x.ID === id);
  const names = dcPeek('piket.staff', {}) || [];
  dcFresh('piket.staff', {}, d => { const dl = $('#f_StaffNama_dl'); if (dl) dl.innerHTML = d.map(n => `<option value="${E(n)}">`).join(''); });
  openForm({
    title: 'Ubah petugas piket', submit: 'Simpan',
    fields: [{ k: 'Hari', l: 'Hari', t: 'select', req: true, opts: ['Sabtu', 'Ahad', 'Senin', 'Selasa', 'Rabu', 'Kamis'] }, { k: 'StaffNama', l: 'Nama staf', req: true, list: names, help: 'Ketik untuk memilih dari akun Admin, atau isi nama lain.' }],
    values: item,
    save: async d => { d.ID = id; const r = await apiM('piket.save', d); toast(r.message, 'ok'); closeModal(); navigateTo('piket'); }
  });
}
async function piketDel(id) {
  if (!(await confirmBox('Hapus petugas piket ini?', 'Ya, hapus'))) return;
  await act(null, async () => { const r = await apiM('piket.delete', { id: id }); toast(r.message, 'ok'); navigateTo('piket'); });
}
crud({
  id: 'armada', title: 'Status armada', sub: 'Ketersediaan kendaraan operasional. Tandai keluar/kembali agar dashboard selalu akurat.', add: 'Tambah armada', noun: 'armada',
  list: 'armada.list', save: 'armada.save', del: 'armada.delete',
  prep: async () => ({ pil: await api('pilihan.list') }),
  cols: [{ l: 'Kendaraan', f: r => `<b>${E(r.Kendaraan)}</b>` }, { l: 'Status', f: r => badge(r.Status) }, { l: 'Pengguna / keperluan', f: r => (r.Status === 'Ada' ? '<span class="muted">Siaga di garasi</span>' : `${E(r.Pengguna || '\u2013')}<span class="sub">${E([r.Keperluan, r.Tujuan].filter(Boolean).join(' \u00B7 '))}</span>`) }, { l: 'Keluar', f: r => fdt(r.WaktuKeluar) }, { l: 'Kembali', f: r => fdt(r.WaktuKembali) }],
  rowActions: r => (r.Status === 'Ada' ? `<button class="btn-x btn-w btn-sm" onclick="armadaOut('${r.ID}')"><i class="bi bi-box-arrow-right"></i> Keluar</button>` : `<button class="btn-x btn-g btn-sm" onclick="armadaBack('${r.ID}')"><i class="bi bi-box-arrow-in-left"></i> Kembali</button><button class="btn-x btn-o btn-sm" onclick="armadaWa('${r.ID}')" title="Kirim ulang pesan pemakaian ke WhatsApp"><i class="bi bi-whatsapp"></i><span class="hide-m">Kirim WA</span></button>`),
  fields: (ctx, row) => {
    const kd = ctx.pil.kendaraan.slice(); if (row && row.Kendaraan && kd.indexOf(row.Kendaraan) < 0) kd.push(row.Kendaraan);
    return [{ k: 'Kendaraan', l: 'Nama kendaraan', t: 'select', req: true, opts: kd }, { k: 'Status', l: 'Status', t: 'select', opts: ['Ada', 'Tidak Ada'] }, { k: 'Pengguna', l: 'Pengguna / driver' }, { k: 'Keperluan', l: 'Keperluan', t: 'select', blank: 'Pilih keperluan\u2026', opts: ctx.pil.keperluan }, { k: 'Tujuan', l: 'Tujuan', full: true, ph: 'Ketik tujuan, mis. Ambil material di Toko KUK' }, { k: 'WaktuKeluar', l: 'Waktu keluar', t: 'datetime-local' }, { k: 'WaktuKembali', l: 'Waktu kembali', t: 'datetime-local' }];
  },
  defaults: () => ({ Status: 'Ada' })
});
const armadaCari = id => ((S.armada && S.armada.rows) || []).find(x => x.ID === id) || ((S.dash && S.dash.d && S.dash.d.armada) || []).find(x => x.ID === id) || null;
const BULAN_P = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const HARI_WA = ['Ahad', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jum\u2019at', 'Sabtu'];
function armadaWaText(a) {
  const wk = String(a.WaktuKeluar || ''), tg = wk.slice(0, 10), jam = wk.slice(11, 16).replace(':', '.');
  let tgl = '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(tg)) { const p = tg.split('-').map(Number), dt = new Date(p[0], p[1] - 1, p[2]); tgl = HARI_WA[dt.getDay()] + ', ' + p[2] + ' ' + BULAN_P[p[1] - 1] + ' ' + p[0]; }
  const guna = String(a.Kegunaan || '').split(/[,\n;]+/).map(x => x.trim()).filter(Boolean).map(x => '\u2022 ' + x.charAt(0).toUpperCase() + x.slice(1));
  const L = ['\u{1F69A} *PEMAKAIAN KENDARAAN*'];
  if (tgl) L.push('_' + tgl + '_');
  L.push('', '*Kendaraan:* ' + (a.Kendaraan || '-'), '*Driver:* ' + (a.Pengguna || '-'));
  if (a.Peminjam) L.push('*Yang meminjamkan:* ' + a.Peminjam);
  if (a.Keperluan) L.push('*Keperluan:* ' + a.Keperluan);
  L.push('*Tujuan:* ' + (a.Tujuan || '-'));
  if (guna.length) L.push('', '*Kegunaan:*', ...guna);
  L.push('', '\u{1F550} *Berangkat:* ' + (jam ? jam + ' WIB' : '-'), '\u{1F3C1} *Selesai:* _belum kembali_');
  return L.join('\n');
}
function waBuka(text, sesudah) {
  const url = 'https://wa.me/?text=' + encodeURIComponent(text);
  let w = null;
  try { w = window.open(url, '_blank'); } catch (e) { w = null; }
  if (w) { try { w.opener = null; } catch (e) { } closeModal(); if (sesudah) sesudah(); return; }
  openModal({
    title: 'Kirim ke WhatsApp',
    body: `<p class="muted" style="margin:0 0 .6rem">Pesan sudah siap. Ketuk <b>Buka WhatsApp</b>, lalu pilih grup atau orang tujuan.</p><pre class="wa-pre">${E(text)}</pre>`,
    footer: `<button class="btn-x btn-o" data-bs-dismiss="modal">Tutup</button><a class="btn-x btn-g" href="${E(url)}" target="_blank" rel="noopener" onclick="setTimeout(closeModal, 300)"><i class="bi bi-whatsapp"></i> Buka WhatsApp</a>`
  });
  if (sesudah) sesudah();
}
function armadaWa(id) { const a = armadaCari(id); if (!a) return toast('Data armada belum dimuat. Muat ulang halaman.', 'err'); waBuka(armadaWaText(a)); }
function armadaOut(id) {
  const a = armadaCari(id), now = new Date(), jam = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
  openForm({
    title: 'Pemakaian kendaraan' + (a ? ' \u00b7 ' + a.Kendaraan : ''), submit: 'Simpan & kirim WA',
    fields: [
      { k: 'pengguna', l: 'Nama driver', req: true, ml: 80, ph: 'Mis. Ust. Arsyad' },
      { k: 'peminjam', l: 'Yang meminjamkan', req: true, ml: 80 },
      { k: 'keperluan', l: 'Keperluan', t: 'select', req: true, blank: 'Pilih keperluan\u2026', opts: ((S.armada && S.armada.ctx && S.armada.ctx.pil) || { keperluan: ['Bagian', 'Sektor', 'Pribadi'] }).keperluan },
      { k: 'jam', l: 'Waktu berangkat', t: 'time', req: true },
      { k: 'tujuan', l: 'Tujuan', req: true, full: true, ml: 200, ph: 'Mis. Lapangan BAAK' },
      { k: 'kegunaan', l: 'Kegunaan', t: 'textarea', full: true, ml: 500, ph: 'Mis. Ngambil usuk, angkat skafolding, angkat speaker', help: 'Pisahkan dengan koma. Tiap bagian jadi satu butir di pesan WA.' }
    ],
    values: { peminjam: AppState.user ? AppState.user.nama : '', jam: jam },
    save: async d => {
      d.id = id; d.aksi = 'keluar';
      const r = await apiM('armada.toggle', d);
      toast(r.message, 'ok');
      const pg = AppState.page;
      waBuka(armadaWaText(r.data || Object.assign({}, a, { Pengguna: d.pengguna, Peminjam: d.peminjam, Keperluan: d.keperluan, Tujuan: d.tujuan, Kegunaan: d.kegunaan })), () => navigateTo(pg));
    }
  });
}
async function armadaBack(id) { await act(null, async () => { const r = await apiM('armada.toggle', { id: id, aksi: 'kembali' }); toast(r.message, 'ok'); navigateTo('armada'); }); }
PAGES.keuangan = async function () {
  const data = await api('keu.list');
  S.keu = { data: data };
  return { html: keuHtml(), init: c => { S.keu.data.forEach(k => { const box = $(`[data-keuch="${CSS.escape(k.bagian)}"]`, c); if (box) keuChartInit(box, k); }); } };
};
const KEU_R = [['Material', 'm', 'Material'], ['Alat', 'a', 'Alat'], ['Ongker', 'o', 'Ongkos kerja']];
const keuAda = x => KEU_R.some(r => x[r[0]] !== '' && x[r[0]] !== null && x[r[0]] !== undefined);
const keuRp = (x, k) => (x[k] === '' || x[k] === null || x[k] === undefined ? '<span class="muted">–</span>' : Number(x[k] || 0).toLocaleString('id-ID'));
const keuPer = st => { const a = new Date(st + 'T00:00:00'), b = new Date(addD(st, 6) + 'T00:00:00'), M = d => d.toLocaleDateString('id-ID', { month: 'short' }); return a.getMonth() === b.getMonth() ? a.getDate() + '–' + b.getDate() + ' ' + M(b) : a.getDate() + ' ' + M(a) + ' – ' + b.getDate() + ' ' + M(b); };
function keuPanel(k) {
  const g = k.bagian === 'Tambal Sulam' ? 'ts' : 'pr';
  const rows = k.items.map(x => `<tr><td><b>M-${x.MingguKe}</b><span class="sub keu-per">${keuPer(x.TglMulai)}</span></td>${KEU_R.map(r => `<td class="n num">${keuRp(x, r[0])}</td>`).join('')}<td class="n"><b class="num keu-tot">${Number(x.Nominal || 0).toLocaleString('id-ID')}</b></td><td><div class="actions"><button class="btn-x btn-w btn-sm" onclick="keuEdit('${x.ID}','${E(k.bagian)}')" aria-label="Ubah"><i class="bi bi-pencil"></i></button>${isSuper() ? `<button class="btn-x btn-d btn-sm" onclick="keuDel('${x.ID}')" aria-label="Hapus"><i class="bi bi-trash"></i></button>` : ''}</div></td></tr>`).join('');
  return `<div class="grp grp-${g}" data-keu="${E(k.bagian)}"><div class="grp-h">${E(k.bagian.toUpperCase())}<span class="pill">${k.items.length} Minggu</span></div>
    <div class="grp-b" style="padding:0">
      <div class="keu-ch" data-keuch="${E(k.bagian)}">${keuChartHtml(k)}</div>
      <div class="row-f between wrap gap1" style="padding:.75rem 1rem;border-bottom:1px solid var(--border);border-top:1px solid var(--border)"><div><div class="fw7" style="font-size:12px">PATOKAN AWAL ${E(k.bagian.toUpperCase())} (MINGGU KE-1)</div><div class="muted" style="font-size:12px">Patokan kalkulasi otomatis periode Kamis s/d Rabu</div></div><input type="date" class="inp" style="width:auto" value="${E(k.patokanAwal)}" onchange="keuPatokan('${E(k.bagian)}',this.value)" aria-label="Patokan awal ${E(k.bagian)}"></div>
      <div class="keu-cap">Angka dalam rupiah (Rp) · Total = Material + Alat + Ongker</div><div class="tbl-wrap" style="border:0;border-radius:0;max-height:620px;overflow-y:auto"><table class="tbl keu-tbl"><thead><tr><th>Minggu</th>${KEU_R.map(r => `<th class="n"><span class="keu-dot k-${r[1]}"></span>${r[0]}</th>`).join('')}<th class="n">Total</th><th class="n"><span class="sr-only">Aksi</span></th></tr></thead><tbody>${rows || '<tr><td colspan="6" class="muted tc">Belum ada data</td></tr>'}</tbody></table></div>
    </div></div>`;
}
function keuRinciTot(b) {
  const it = ((S.keu.data.find(k => k.bagian === b) || {}).items || []), ada = it.filter(keuAda), lama = it.length - ada.length, sum = k => ada.reduce((n, x) => n + (Number(x[k]) || 0), 0);
  return `<div class="keu-rt3">${KEU_R.map(r => `<span class="k-${r[1]}"><small><span class="keu-dot"></span>${r[2]}</small><b class="num">${Rp(sum(r[0]))}</b></span>`).join('')}</div>${lama ? `<p class="keu-rt3n">${lama} minggu lama belum dirinci (hanya total) · tidak ikut dihitung di atas</p>` : ''}`;
}
function keuHtml() {
  const tot = b => (S.keu.data.find(k => k.bagian === b) || { total: 0 }).total;
  return `<div class="page-head"><div><h1>Laporan keuangan</h1><p>Pengeluaran mingguan per bagian (Material, Alat, Ongkos kerja), dengan penomoran minggu masing-masing.</p></div><div class="row-f gap1 wrap"><button class="btn-x btn-o" onclick="importOpen('keuangan')"><i class="bi bi-file-earmark-spreadsheet"></i> Impor Excel</button><button class="btn-x btn-g" onclick="keuAdd()"><i class="bi bi-plus-lg"></i> Input laporan keuangan</button></div></div>
  <div class="two mb2">
    <div class="sum-card ts"><small>TOTAL KEUANGAN TAMBAL SULAM</small><b class="num">${Rp(tot('Tambal Sulam'))}</b>${keuRinciTot('Tambal Sulam')}</div>
    <div class="sum-card pr"><small>TOTAL KEUANGAN PROYEK</small><b class="num">${Rp(tot('Proyek'))}</b>${keuRinciTot('Proyek')}</div>
  </div>
  <div class="two keu-two">${S.keu.data.map(keuPanel).join('')}</div>`;
}

/* ── Diagram pengeluaran mingguan per bagian (Total menonjol; Material/Alat/Ongker garis samar) ── */
const keuJt = n => { n = Number(n) || 0; return n >= 1e9 ? (n / 1e9).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' M' : n >= 1e6 ? (n / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' jt' : n >= 1e3 ? Math.round(n / 1e3).toLocaleString('id-ID') + ' rb' : String(n); };
const keuRgOf = b => (S.keuRg && b in S.keuRg ? S.keuRg[b] : 12);
function keuSeri(k) {
  const rg = k.mini ? 8 : keuRgOf(k.bagian), all = k.items.slice().sort((a, b) => a.TglMulai.localeCompare(b.TglMulai));
  return rg && all.length > rg ? all.slice(-rg) : all;
}
function keuPath(P) {
  const p = P.filter(Boolean); if (!p.length) return '';
  if (p.length === 1) return `M ${p[0][0]} ${p[0][1]}`;
  const n = p.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0] || 1));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2);
  for (let i = 0; i < n - 1; i++) { if (!d[i]) { m[i] = m[i + 1] = 0; continue; } const a = m[i] / d[i], b = m[i + 1] / d[i], h = a * a + b * b; if (h > 9) { const t = 3 / Math.sqrt(h); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; } }
  let s = `M ${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) { const dx = (p[i + 1][0] - p[i][0]) / 3; s += ` C ${(p[i][0] + dx).toFixed(1)} ${(p[i][1] + m[i] * dx).toFixed(1)} ${(p[i + 1][0] - dx).toFixed(1)} ${(p[i + 1][1] - m[i + 1] * dx).toFixed(1)} ${p[i + 1][0].toFixed(1)} ${p[i + 1][1].toFixed(1)}`; }
  return s;
}
function keuSegs(P) { const out = []; let cur = []; P.forEach(p => { if (p) cur.push(p); else { if (cur.length) out.push(cur); cur = []; } }); if (cur.length) out.push(cur); return out.map(keuPath).join(' '); }
const KEU_W = 640, KEU_H = 200;
function keuGeo(k) {
  const s = keuSeri(k), n = s.length, max = Math.max(1, ...s.map(x => Number(x.Nominal) || 0)) * 1.08;
  const X = i => (n < 2 ? KEU_W / 2 : 8 + (i / (n - 1)) * (KEU_W - 16)), Y = v => KEU_H - 10 - ((Number(v) || 0) / max) * (KEU_H - 26);
  return { s: s, n: n, max: max, X: X, Y: Y };
}
function keuChartHtml(k) {
  const G = keuGeo(k), id = 'kc' + (k.mini ? 'w' : '') + (k.bagian === 'Proyek' ? 'pr' : 'ts'), rg = keuRgOf(k.bagian);
  if (!G.n) return `<div class="keu-empty muted"><i class="bi bi-graph-down"></i> Diagram muncul setelah ada data mingguan.</div>`;
  const tot = G.s.map((x, i) => [G.X(i), G.Y(x.Nominal)]);
  const sub = KEU_R.map(r => G.s.map((x, i) => (keuAda(x) ? [G.X(i), G.Y(x[r[0]])] : null)));
  const grid = [0.25, 0.5, 0.75].map(f => `<line x1="0" x2="${KEU_W}" y1="${(KEU_H * f).toFixed(1)}" y2="${(KEU_H * f).toFixed(1)}" class="keu-grid" vector-effect="non-scaling-stroke"/>`).join('');
  const lab = G.n < 2 ? [0] : k.mini ? [0, G.n - 1] : G.n <= 6 ? G.s.map((x, i) => i) : [0, Math.round((G.n - 1) / 3), Math.round(2 * (G.n - 1) / 3), G.n - 1];
  const pills = [[8, '8 mgg'], [12, '12 mgg'], [0, 'Semua']].map(o => `<button type="button" class="${rg === o[0] || (!rg && !o[0]) ? 'on' : ''}" onclick="keuRange('${E(k.bagian)}',${o[0]})">${o[1]}</button>`).join('');
  return `<div class="keu-hd"><div class="keu-lg"><span class="keu-lt"><i class="keu-sw tot"></i>${k.mini ? E(k.bagian) : 'Total pengeluaran'}</span><b class="keu-big num" data-kv="tot">–</b><span class="keu-wk muted" data-kv="wk"></span></div>
      <div class="keu-rt">${k.mini ? '' : `<div class="keu-pills" role="group" aria-label="Rentang diagram">${pills}</div>`}<span class="keu-delta" data-kv="dl"></span></div></div>
    <div class="keu-subs">${KEU_R.map(r => `<span class="keu-sub k-${r[1]}"><small><i class="keu-sw"></i>${k.mini ? r[0] : r[2]}</small><b class="num" data-kv="${r[1]}">–</b><em data-kv="${r[1]}p"></em></span>`).join('')}</div>
    <div class="keu-plot" tabindex="0" role="img" aria-label="Diagram pengeluaran mingguan ${E(k.bagian)}. Geser atau tekan panah kiri/kanan untuk melihat tiap minggu." data-n="${G.n}">
      <svg viewBox="0 0 ${KEU_W} ${KEU_H}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="${id}f" x1="0" x2="0" y1="0" y2="1"><stop offset="0" class="keu-st0"/><stop offset="1" class="keu-st1"/></linearGradient></defs>${grid}
        ${G.n > 1 ? `<path d="${keuPath(tot)} L ${tot[G.n - 1][0]} ${KEU_H} L ${tot[0][0]} ${KEU_H} Z" fill="url(#${id}f)" class="keu-area"/>` : ''}
        ${KEU_R.map((r, j) => `<path d="${keuSegs(sub[j])}" class="keu-ln k-${r[1]}" vector-effect="non-scaling-stroke"/>`).join('')}
        <path d="${keuPath(tot)}" class="keu-ln tot" vector-effect="non-scaling-stroke"/></svg>
      <span class="keu-vl" aria-hidden="true"></span>${KEU_R.map(r => `<span class="keu-pt k-${r[1]}" aria-hidden="true"></span>`).join('')}<span class="keu-pt tot" aria-hidden="true"></span>
    </div>
    <div class="keu-x" aria-hidden="true">${lab.map(i => `<span style="left:${(G.X(i) / KEU_W * 100).toFixed(2)}%">M-${G.s[i].MingguKe}</span>`).join('')}</div>
    <div class="keu-bar" aria-hidden="true">${KEU_R.map(r => `<i class="k-${r[1]}" data-kv="${r[1]}w"></i>`).join('')}</div>`;
}
function keuRange(bagian, n) {
  S.keuRg = S.keuRg || {}; S.keuRg[bagian] = n || 0;
  const k = S.keu.data.find(x => x.bagian === bagian), box = $(`[data-keuch="${CSS.escape(bagian)}"]`);
  if (k && box) { box.innerHTML = keuChartHtml(k); keuChartInit(box, k); }
}
function keuChartInit(box, k) {
  const plot = $('.keu-plot', box); if (!plot) return;
  const G = keuGeo(k), set = (sel, v) => $$(`[data-kv="${sel}"]`, box).forEach(e => { e.innerHTML = v; });
  let cur = G.n - 1;
  const show = (i, aktif) => {
    cur = Math.max(0, Math.min(G.n - 1, i));
    const x = G.s[cur], prev = cur > 0 ? G.s[cur - 1] : null, tot = Number(x.Nominal) || 0, ada = keuAda(x), lp = G.X(cur) / KEU_W * 100;
    set('tot', Rp(tot));
    const ini = cycStart(todayStr()) === x.TglMulai;
    set('wk', k.mini ? 'M-' + x.MingguKe + ' · ' + keuPer(x.TglMulai) + (ini ? ' · minggu ini' : '') : 'Minggu ke-' + x.MingguKe + ' · ' + fdate(x.TglMulai) + ' – ' + fdate(addD(x.TglMulai, 6)) + (ini ? ' · minggu ini' : ''));
    KEU_R.forEach(r => { const v = ada ? Number(x[r[0]]) || 0 : null; set(r[1], v === null ? '–' : k.mini ? 'Rp ' + keuJt(v) : Rp(v)); set(r[1] + 'p', v === null || !tot ? '' : Math.round(v / tot * 100) + '%'); const w = $(`[data-kv="${r[1]}w"]`, box); if (w) w.style.flexGrow = v === null ? 0 : Math.max(v, 0.0001); });
    const bar = $('.keu-bar', box); if (bar) bar.classList.toggle('kosong', !ada);
    const dl = $('[data-kv="dl"]', box);
    if (dl) {
      if (!prev) { dl.className = 'keu-delta'; dl.innerHTML = 'Minggu pertama'; }
      else {
        const pv = Number(prev.Nominal) || 0, d = tot - pv, pc = pv ? Math.abs(d) / pv * 100 : 0;
        dl.className = 'keu-delta ' + (d < 0 ? 'turun' : d > 0 ? 'naik' : '');
        dl.innerHTML = d === 0 ? '= sama dengan minggu lalu' : `<i class="bi ${d < 0 ? 'bi-arrow-down-right' : 'bi-arrow-up-right'}"></i> ${pc.toLocaleString('id-ID', { maximumFractionDigits: 1 })}% · ${d < 0 ? '−' : '+'}Rp ${keuJt(Math.abs(d))} ${d < 0 ? (k.mini ? 'hemat' : '(lebih hemat)') : (k.mini ? '' : 'vs minggu lalu')}`;
        dl.title = 'Minggu lalu (M-' + prev.MingguKe + '): ' + Rp(pv);
      }
    }
    const vl = $('.keu-vl', plot); vl.style.left = lp + '%'; plot.classList.toggle('aktif', !!aktif);
    $('.keu-pt.tot', plot).style.cssText = `left:${lp}%;top:${G.Y(tot) / KEU_H * 100}%`;
    KEU_R.forEach(r => { const pt = $(`.keu-pt.k-${r[1]}`, plot); pt.style.cssText = ada ? `left:${lp}%;top:${G.Y(x[r[0]]) / KEU_H * 100}%` : 'display:none'; });
  };
  const at = e => { const r = plot.getBoundingClientRect(), px = (e.clientX - r.left) / r.width * KEU_W; let best = 0, bd = 1e9; for (let i = 0; i < G.n; i++) { const dd = Math.abs(G.X(i) - px); if (dd < bd) { bd = dd; best = i; } } return best; };
  plot.addEventListener('pointermove', e => show(at(e), true));
  plot.addEventListener('pointerdown', e => show(at(e), true));
  plot.addEventListener('pointerleave', () => show(G.n - 1, false));
  plot.addEventListener('keydown', e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); show(cur + (e.key === 'ArrowLeft' ? -1 : 1), true); } });
  plot.addEventListener('blur', () => show(G.n - 1, false));
  show(G.n - 1, false);
  void box.offsetWidth; setTimeout(() => box.classList.add('tampil'), 30);
}
function keuPat(bagian) { const g = (S.keu && S.keu.data || []).find(x => x.bagian === bagian); return g && g.patokanAwal ? cycStart(g.patokanAwal) : ''; }
function keuWeekOf(bagian, tgl) { const p = keuPat(bagian); if (!p || !tgl) return 0; const n = Math.floor((parseD(cycStart(tgl)) - parseD(p)) / (7 * 864e5)) + 1; return n < 1 ? 1 : n; }
function keuWeekOpts(bagian, selN, selfId) {
  const p = keuPat(bagian); if (!p) return '';
  const ada = {}; ((S.keu.data.find(x => x.bagian === bagian) || {}).items || []).forEach(x => { if (x.ID !== selfId) ada[cycStart(x.TglMulai)] = 1; });
  const cur = keuWeekOf(bagian, todayStr()), max = Math.max(cur + 4, selN || 0);
  let h = '';
  for (let n = max; n >= 1; n--) { const st = addD(p, (n - 1) * 7); h += `<option value="${n}"${n === selN ? ' selected' : ''}>Minggu ke-${n} \u00B7 ${fdate(st)} \u2013 ${fdate(addD(st, 6))}${ada[st] ? ' \u00B7 sudah ada' : ''}${n === cur ? ' \u00B7 minggu ini' : ''}</option>`; }
  return h;
}
const rpFmt = v => { const d = String(v === undefined || v === null ? '' : v).replace(/\D/g, ''); return d ? Number(d).toLocaleString('id-ID') : ''; };
const rpNum = v => { const d = String(v || '').replace(/^rp\.?\s*/i, '').replace(/\./g, '').replace(/\s/g, '').replace(',', '.'); return d === '' ? NaN : Number(d); };
function keuFormBind(selfId) {
  const B = $('#f_Bagian'), W = $('#f_MingguKe'), T = $('#f_TglMulai'), N = $('#f_Nominal'), info = $('#keuInfo');
  const bag = () => B ? B.value : S.keuBag;
  const sync = from => {
    const p = keuPat(bag());
    if (!p) { if (W) { W.innerHTML = '<option value="">Atur patokan Minggu ke-1 dulu</option>'; W.disabled = true; } if (info) info.textContent = 'Patokan awal Minggu ke-1 ' + bag() + ' belum diatur. Isi tanggal secara manual.'; return; }
    if (W) W.disabled = false;
    if (from === 'tgl' || from === 'bag') { const n = keuWeekOf(bag(), T.value || todayStr()); if (W) W.innerHTML = keuWeekOpts(bag(), n, selfId); }
    if (from === 'mg' && W && W.value) T.value = addD(p, (Number(W.value) - 1) * 7);
    const n = keuWeekOf(bag(), T.value), st = cycStart(T.value);
    if (info) info.textContent = 'Minggu ke-' + n + ' ' + bag() + ': ' + fdate(st) + ' \u2013 ' + fdate(addD(st, 6));
  };
  if (B) B.addEventListener('change', () => sync('bag'));
  if (W) W.addEventListener('change', () => sync('mg'));
  if (T) T.addEventListener('change', () => sync('tgl'));
  const tot = $('#keuTot');
  const hitung = () => { if (!tot) return; const v = KEU_R.map(r => { const n = rpNum(($('#f_' + r[0]) || {}).value); return n >= 0 ? n : 0; }); tot.textContent = Rp(v[0] + v[1] + v[2]); };
  KEU_R.forEach(r => {
    const N = $('#f_' + r[0]); if (!N) return;
    N.setAttribute('inputmode', 'numeric'); N.value = rpFmt(N.value);
    N.addEventListener('input', () => { const pos = N.value.length - N.selectionStart; N.value = rpFmt(N.value); const np = Math.max(0, N.value.length - pos); try { N.setSelectionRange(np, np); } catch (e) { } hitung(); });
  });
  hitung();
  sync('bag');
}
function keuRinci(d, lama) {
  let isi = 0;
  KEU_R.forEach(r => { const t = String(d[r[0]] || '').trim(); if (t === '') { d[r[0]] = ''; return; } const n = rpNum(t); if (!(n >= 0)) throw new Error(r[0] + ' harus berupa angka, mis. 5.000.000'); d[r[0]] = n; isi++; });
  if (!isi) { if (lama) { KEU_R.forEach(r => { delete d[r[0]]; }); d.Nominal = lama.Nominal; } else throw new Error('Isi minimal salah satu: Material, Alat, atau Ongker.'); }
  delete d.MingguKe; delete d.totinfo; return d;
}
const keuFields = () => KEU_R.map(r => ({ k: r[0], l: r[2] + ' (Rp)', ph: 'mis. 5.000.000 \u00B7 kosong = 0' })).concat([{ k: 'totinfo', t: 'html', full: true, html: '<div class="keu-totbox"><span>Total minggu ini</span><b id="keuTot" class="num">Rp 0</b></div>' }, { k: 'info', t: 'html', full: true, html: '<p class="help" id="keuInfo" style="margin:0"></p>' }]);
function keuAdd(bagian) {
  S.keuBag = bagian || 'Tambal Sulam';
  openForm({ title: 'Input laporan keuangan', submit: 'Simpan',
    fields: [{ k: 'Bagian', l: 'Bagian', t: 'select', opts: ['Tambal Sulam', 'Proyek'], req: true, full: true },
      { k: 'MingguKe', l: 'Minggu ke-', t: 'select', opts: [], full: true },
      { k: 'TglMulai', l: 'Tanggal (otomatis dari Minggu ke-)', t: 'date', req: true }].concat(keuFields()),
    values: { Bagian: S.keuBag, TglMulai: todayStr() },
    save: async d => { const r = await apiM('keu.save', keuRinci(d)); toast(r.message, 'ok'); closeModal(); navigateTo('keuangan'); }
  });
  keuFormBind('');
}
function keuEdit(id, bagian) {
  const item = S.keu.data.flatMap(k => k.items).find(x => x.ID === id);
  S.keuBag = bagian;
  const lama = !keuAda(item);
  openForm({ title: 'Ubah laporan keuangan \u00B7 ' + bagian, submit: 'Simpan',
    fields: [{ k: 'MingguKe', l: 'Minggu ke-', t: 'select', opts: [], full: true },
      { k: 'TglMulai', l: 'Tanggal (otomatis dari Minggu ke-)', t: 'date', req: true }].concat(lama ? [{ k: 'lama', t: 'html', full: true, html: `<div class="banner" style="margin:0"><i class="bi bi-info-circle"></i><div class="grow">Data lama ini hanya berisi total <b>${Rp(item.Nominal)}</b>. Isi rinciannya agar diagram lengkap, atau biarkan kosong untuk mempertahankan total lama.</div></div>` }] : []).concat(keuFields()),
    values: { TglMulai: item.TglMulai, Material: item.Material, Alat: item.Alat, Ongker: item.Ongker },
    save: async d => { d.ID = id; d.Bagian = bagian; delete d.lama; const r = await apiM('keu.save', keuRinci(d, lama ? item : null)); toast(r.message, 'ok'); closeModal(); navigateTo('keuangan'); }
  });
  keuFormBind(id);
}
async function keuDel(id) {
  if (!(await confirmBox('Hapus data laporan keuangan ini?', 'Ya, hapus'))) return;
  await act(null, async () => { const r = await apiM('keu.delete', { id: id }); toast(r.message, 'ok'); navigateTo('keuangan'); });
}
async function keuPatokan(bagian, tanggal) {
  if (!tanggal) return;
  await act(null, async () => { const r = await apiM('keu.patokan', { Bagian: bagian, Tanggal: tanggal }); toast(r.message, 'ok'); navigateTo('keuangan'); });
}
function progRange(key, bagian, mg) {
  const t = todayStr(), st = cycStart(t);
  const wk = s0 => { if (!mg) return ''; const pat = bagian === 'Proyek' ? mg.pr.patokan : mg.ts.patokan; if (!pat) return ''; const n = Math.floor((parseD(s0) - parseD(cycStart(pat))) / (7 * 864e5)) + 1; return 'Minggu ke-' + (n < 1 ? 1 : n) + ' '; };
  if (key === 'ini') return { from: st, to: addD(st, 6), label: wk(st) + '(' + fdate(st) + ' \u2013 ' + fdate(addD(st, 6)) + ')' };
  if (key === 'lalu') { const a = addD(st, -7); return { from: a, to: addD(a, 6), label: wk(a) + '(' + fdate(a) + ' \u2013 ' + fdate(addD(a, 6)) + ')' }; }
  if (key === 'bulan') { const a = t.slice(0, 8) + '01', d = new Date(parseD(a)); d.setUTCMonth(d.getUTCMonth() + 1); const b = addD(d.toISOString().slice(0, 10), -1); return { from: a, to: b, label: 'Bulan ' + BLN[Number(t.slice(5, 7)) - 1] + ' ' + t.slice(0, 4) }; }
  if (key === 'rentang') { const a = S.progFrom || '', b = S.progTo || ''; return { from: a, to: b, label: (a ? fdate(a) : 'awal') + ' \u2013 ' + (b ? fdate(b) : 'akhir') }; }
  return { from: '', to: '', label: 'Semua periode' };
}
/** Program Kerja & Proses: tampil bila dimulai sebelum akhir periode. Hasil Usaha: tampil bila selesai di dalam periode. */
function progInRange(p, rg) {
  if (!rg.from && !rg.to) return true;
  if (p.Status === 'Selesai') { const d = p.TglRealisasi || p.Tanggal; return (!rg.from || d >= rg.from) && (!rg.to || d <= rg.to); }
  return !rg.to || p.Tanggal <= rg.to;
}
async function deleteSlot(pid, slot) {
  if (!(await confirmBox('Hapus foto <b>' + E(slot) + '</b>? Berkas fotonya juga ikut dihapus.', 'Ya, hapus foto'))) return;
  try {
    const r = await apiM('program.fotoDel', { id: pid, slot: slot });
    toast(r.message, 'ok'); programUpdated(r.data);
  } catch (e) { toast(e.message, 'err'); }
}
const KOL = [['Direncanakan', 'Program Kerja'], ['Berjalan', 'Proses'], ['Selesai', 'Hasil Usaha']];
const FT = [['Before', 'Before'], ['During', 'During'], ['After', 'After']];
const fotoMetaOf = p => { try { const o = JSON.parse(p.FotoMeta || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } };
PAGES.program = async function () {
  const r = await api('program.list');
  S.prog = { rows: r.rows, sub: r.sub, minggu: r.minggu, urut: r.urutSub || [] }; S.progKey = S.progKey || 'ini'; S.progBag = S.progBag || 'Semua';
  const bagBtn = b => `<button type="button" class="${S.progBag === b ? 'on' : ''}" data-pbag="${b}" onclick="progBagSet('${b}')">${b === 'Semua' ? 'Semua bagian' : E(b)}</button>`;
  return {
    html: `<div class="page-head"><div><h1>Program kerja</h1><p>Papan per sub-bagian: <b>Program Kerja \u2192 Proses \u2192 Hasil Usaha</b>. Seret kartu untuk memindah (di HP: tekan lama kartunya). Ikon kamera menunjukkan kelengkapan foto Before \u00B7 During \u00B7 After.</p></div><div class="row-f gap1 wrap ph-acts"><button class="btn-x btn-o" onclick="subManage()"><i class="bi bi-diagram-3"></i> Kelola sub-bagian</button><button class="btn-x btn-o" onclick="importOpen('program')"><i class="bi bi-file-earmark-spreadsheet"></i> Impor Excel</button><button class="btn-x btn-o" onclick="lembarOpen()"><i class="bi bi-scissors"></i> Cetak lembar program</button><button class="btn-x btn-g" onclick="lapOpen()"><i class="bi bi-file-earmark-word"></i> Export Docs mingguan</button><button class="btn-x btn-p" onclick="programForm()"><i class="bi bi-plus-lg"></i> Tambah program</button></div></div>
    <section class="card-x"><div class="kb-tools">
      <div class="seg-b" role="group" aria-label="Pilih bagian">${['Semua', 'Tambal Sulam', 'Proyek'].map(bagBtn).join('')}</div>
      <div class="search"><i class="bi bi-search"></i><input class="inp" id="progQ" type="search" placeholder="Cari program, lokasi, pekerja\u2026" aria-label="Cari program" oninput="clearTimeout(S.progT);S.progT=setTimeout(paintPrograms,180)"></div>
      <select class="inp" id="progSub" style="width:auto;max-width:240px" onchange="S.progSub=this.value;paintPrograms()" aria-label="Filter sub-bagian"><option value="">Semua sub-bagian</option></select>
      <select class="inp" id="progK" style="width:auto" onchange="S.progKey=this.value;paintPrograms()" aria-label="Filter periode">${[['ini', 'Minggu ini'], ['lalu', 'Minggu lalu'], ['bulan', 'Bulan ini'], ['semua', 'Semua'], ['rentang', 'Pilih tanggal\u2026']].map(o => `<option value="${o[0]}"${S.progKey === o[0] ? ' selected' : ''}>${o[1]}</option>`).join('')}</select>
      <span id="progRg" class="row-f gap1 wrap"${S.progKey === 'rentang' ? '' : ' hidden'}><input type="date" class="inp" style="width:auto" id="progFrom" value="${E(S.progFrom || '')}" onchange="S.progFrom=this.value;paintPrograms()" aria-label="Dari tanggal"><span class="muted">s.d.</span><input type="date" class="inp" style="width:auto" id="progTo" value="${E(S.progTo || '')}" onchange="S.progTo=this.value;paintPrograms()" aria-label="Sampai tanggal"></span>
      <span class="grow"></span><button type="button" id="psBtn" class="btn-x btn-${S.psel ? 'p' : 'o'} btn-sm" onclick="psToggleMode(!S.psel)">${S.psel ? '<i class="bi bi-x-lg"></i> Selesai memilih' : '<i class="bi bi-check2-square"></i> Pilih banyak'}</button><button type="button" class="btn-x btn-o btn-sm" onclick="arsipOpen()"><i class="bi bi-archive"></i><span class="hide-xs"> Arsip</span></button><button type="button" class="btn-x btn-o btn-sm" onclick="kbAll(true)"><i class="bi bi-arrows-expand"></i><span class="hide-xs"> Buka semua</span></button><button type="button" class="btn-x btn-o btn-sm" onclick="kbAll(false)"><i class="bi bi-arrows-collapse"></i><span class="hide-xs"> Tutup semua</span></button>
    </div><p class="help" style="margin:-.4rem 0 1rem">Periode: Program Kerja &amp; Proses tampil selama belum selesai; Hasil Usaha tampil bila selesai pada periode yang dipilih.</p><div id="progList"></div><div id="psBar" class="ps-bar" hidden role="toolbar" aria-label="Aksi program terpilih"></div></section>`,
    init: () => { paintPrograms(); kbBind($('#progList')); }
  };
};
function progBagSet(b) { S.progBag = b; $$('[data-pbag]').forEach(x => x.classList.toggle('on', x.dataset.pbag === b)); paintPrograms(); }
function progSubOptions() {
  const sel = $('#progSub'); if (!sel || !S.prog) return;
  const by = { 'Tambal Sulam': {}, 'Proyek': {} };
  S.prog.rows.forEach(p => { if (by[p.Bagian]) { const k = p.SubBagian || ''; by[p.Bagian][k] = (by[p.Bagian][k] || 0) + 1; } });
  const cur = S.progSub || '';
  const html = '<option value="">Semua sub-bagian</option>' + Object.keys(by).map(b => { const ks = Object.keys(by[b]).sort(b === 'Tambal Sulam' ? subCmp : (x, y) => x.localeCompare(y)); return ks.length ? `<optgroup label="${E(b)}">${ks.map(k => `<option value="${E(b + '|' + k)}"${cur === b + '|' + k ? ' selected' : ''}>${E(k || '(Tanpa sub-bagian)')} (${by[b][k]})</option>`).join('')}</optgroup>` : ''; }).join('');
  if (sel.dataset.h !== html) { sel.innerHTML = html; sel.dataset.h = html; }
  if (cur && !sel.querySelector(`option[value="${cur.replace(/"/g, '')}"]`)) { S.progSub = ''; sel.value = ''; }
}
function subCmp(a, b) {
  const u = (S.prog && S.prog.urut) || [], i = u.indexOf(a), j = u.indexOf(b);
  return (i < 0 ? 999 : i) - (j < 0 ? 999 : j) || String(a).localeCompare(String(b));
}
const upPending = (pid, slot) => UPQ.jobs.some(j => j.pid === pid && j.slot === slot && !j.err);
function kbCard(p) {
  const n = FT.filter(f => p['Foto' + f[0]] || upPending(p.ID, f[0])).length, up = FT.some(f => upPending(p.ID, f[0])), tmp = String(p.ID).indexOf('tmp_') === 0;
  const fc = n === 0 ? 'f0' : n === 3 ? 'f3' : 'f1', ic = up ? 'bi-arrow-repeat' : n === 0 ? 'bi-camera' : n === 3 ? 'bi-patch-check-fill' : 'bi-images';
  const info = [p.PenanggungJawab, p.Durasi].filter(Boolean).join(' \u00B7 ');
  const tg = p.Status === 'Selesai' && p.TglRealisasi ? 'Selesai ' + fdShort(p.TglRealisasi) : fdShort(p.Tanggal);
  const tip = n === 0 ? 'Belum ada foto' : n === 3 ? 'Foto lengkap: Before, During, After' : 'Foto sebagian: ' + n + ' dari 3';
  return `<article class="kb-card${tmp ? ' saving' : ''}${S.psel && S.psel.ids[p.ID] ? ' sel' : ''}" data-id="${E(p.ID)}" tabindex="0" aria-label="${E(p.Uraian || p.SubBagian)}"><span class="kb-chk" aria-hidden="true"><i class="bi bi-check-lg"></i></span><div class="kb-t">${E(p.Uraian || p.SubBagian || '-')}</div>${info ? `<div class="kb-m">${E(info)}</div>` : ''}<div class="kb-f"><span class="kb-date">${E(tg)}</span>${tmp ? '' : `<button type="button" class="kb-ic ${fc}${up ? ' up' : ''}" data-kfoto title="${E(tip)}" aria-label="${E(tip)}"><i class="bi ${ic}"></i><b>${n}/3</b></button>${isStaff() ? `<button type="button" class="kb-ic" data-kedit title="Ubah program" aria-label="Ubah program"><i class="bi bi-pencil"></i></button><button type="button" class="kb-ic del" data-kdel title="Hapus program" aria-label="Hapus program"><i class="bi bi-trash"></i></button>` : ''}`}</div></article>`;
}
function kbColHtml(c, list) {
  const sorted = list.slice().sort((a, b) => c[0] === 'Selesai' ? String(b.TglRealisasi || b.Tanggal).localeCompare(String(a.TglRealisasi || a.Tanggal)) : String(b.Tanggal).localeCompare(String(a.Tanggal)));
  return `<div class="kb-col" data-col="${c[0]}"><div class="kb-ch"><span class="d"></span>${c[1]}<span class="n">${list.length}</span></div><div class="kb-list">${sorted.length ? sorted.map(kbCard).join('') : `<div class="kb-empty">${isStaff() ? 'Seret kartu ke sini' : 'Kosong'}</div>`}</div>${isStaff() ? `<button type="button" class="kb-add" data-kadd><i class="bi bi-plus-lg"></i> Tambah ${E(c[1].toLowerCase())}</button>` : ''}</div>`;
}
function kbGrpHtml(b, k, list, autoOpen) {
  const id = b + '|' + k, open = autoOpen || (S.progOpen || {})[id];
  const cnt = {}; KOL.forEach(c => { cnt[c[0]] = list.filter(p => (p.Status || 'Direncanakan') === c[0]).length; });
  const foto = list.reduce((a, p) => a + FT.filter(f => p['Foto' + f[0]]).length, 0);
  const tab = (S.kbTab || {})[id] || (cnt.Berjalan ? 'Berjalan' : cnt.Direncanakan ? 'Direncanakan' : 'Selesai');
  return `<div class="kb-grp${open ? '' : ' col'}" data-g="${E(id)}"><button type="button" class="kb-gh" data-gtog aria-expanded="${open ? 'true' : 'false'}"><i class="bi bi-chevron-down"></i><b>${E(k || '(Tanpa sub-bagian)')}</b><span class="kb-cnt"><span>${cnt.Direncanakan} program</span><span class="c1">${cnt.Berjalan} proses</span><span class="c2">${cnt.Selesai} hasil</span><span class="cf" title="Foto terisi dari ${list.length * 3}"><i class="bi bi-camera"></i> ${foto}/${list.length * 3}</span></span></button>
    ${S.psel ? `<div class="kb-gsel"><button type="button" class="btn-x btn-o btn-sm" data-gsel><i class="bi bi-check2-all"></i> Pilih semua di ${E(k || 'sub-bagian ini')}</button></div>` : ''}
    <div class="kb-tabs" role="tablist" aria-label="Kolom">${KOL.map(c => `<button type="button" role="tab" aria-selected="${tab === c[0]}" class="${tab === c[0] ? 'on' : ''}" data-col="${c[0]}" data-ktab="${c[0]}"><b>${cnt[c[0]]}</b>${c[1]}</button>`).join('')}</div>
    <div class="kb-board" data-tab="${tab}">${KOL.map(c => kbColHtml(c, list.filter(p => (p.Status || 'Direncanakan') === c[0]))).join('')}</div></div>`;
}
function paintPrograms() {
  if (!S.prog || !Array.isArray(S.prog.rows)) { const el0 = $('#progList'); if (el0) el0.innerHTML = skeleton(); if (AppState.page === 'program') setTimeout(() => navigateTo('program', { force: true }), 50); return; }
  const el = $('#progList'); if (!el) return;
  const q = (($('#progQ') || {}).value || '').trim().toLowerCase(), key = S.progKey || 'ini';
  const rgBox = $('#progRg'); if (rgBox) rgBox.hidden = key !== 'rentang';
  progSubOptions();
  const sub = S.progSub || '', focus = S.progFocus || '';
  const html = ['Tambal Sulam', 'Proyek'].filter(b => (S.progBag || 'Semua') === 'Semua' || S.progBag === b).filter(b => !sub || sub.split('|')[0] === b).map(b => {
    const rg = progRange(key, b, S.prog.minggu);
    const rows = S.prog.rows.filter(p => p.Bagian === b && progInRange(p, rg) && (!q || rowText(p).indexOf(q) >= 0) && (!sub || (p.Bagian + '|' + (p.SubBagian || '')) === sub));
    const groups = {}; rows.forEach(p => { const k = p.SubBagian || ''; (groups[k] = groups[k] || []).push(p); });
    const keys = Object.keys(groups).sort(b === 'Tambal Sulam' ? subCmp : (x, y) => x.localeCompare(y));
    const auto = !!q || !!sub;
    return `<div class="kb-bag"><div class="kb-bag-h ${b === 'Proyek' ? 'pr' : ''}"><div><b>${E(b.toUpperCase())}</b><small>${E(rg.label)}</small></div><div class="row-f gap1 wrap"><span class="pill">${rows.length} program</span>${isStaff() ? `<button type="button" class="btn-x btn-sm" onclick="programForm(null,{Bagian:'${b}'})"><i class="bi bi-plus-lg"></i> Tambah</button>` : ''}</div></div>${keys.length ? keys.map(k => kbGrpHtml(b, k, groups[k], auto || groups[k].some(p => p.ID === focus))).join('') : emptyBox('Belum ada program ' + b + ' pada filter ini', isStaff() ? 'Klik "Tambah program" untuk membuat yang pertama.' : '')}</div>`;
  }).join('');
  el.innerHTML = html || emptyBox('Tidak ada program pada filter ini');
  psPaint();
  if (focus) { S.progFocus = ''; const c = el.querySelector(`.kb-card[data-id="${CSS.escape(focus)}"]`); if (c) { const g = c.closest('.kb-grp'), bd = c.closest('.kb-board'), col = c.closest('.kb-col'); if (bd && col) { bd.dataset.tab = col.dataset.col; } c.classList.add('flash'); setTimeout(() => c.scrollIntoView({ block: 'center', behavior: 'smooth' }), 60); } }
}
function kbAll(open) {
  S.progOpen = S.progOpen || {};
  $$('#progList .kb-grp').forEach(g => { g.classList.toggle('col', !open); S.progOpen[g.dataset.g] = open; const h = g.querySelector('[data-gtog]'); if (h) h.setAttribute('aria-expanded', open ? 'true' : 'false'); });
}
const KB = { drag: null, swallow: 0 };
function kbBind(root) {
  if (!root) return;
  root.addEventListener('click', e => {
    if (Date.now() < KB.swallow) { e.preventDefault(); return; }
    const t = e.target;
    const gt = t.closest('[data-gtog]');
    if (gt) { const g = gt.closest('.kb-grp'); g.classList.toggle('col'); const op = !g.classList.contains('col'); (S.progOpen = S.progOpen || {})[g.dataset.g] = op; gt.setAttribute('aria-expanded', op ? 'true' : 'false'); return; }
    const tb = t.closest('[data-ktab]');
    if (tb) { const g = tb.closest('.kb-grp'); (S.kbTab = S.kbTab || {})[g.dataset.g] = tb.dataset.ktab; g.querySelector('.kb-board').dataset.tab = tb.dataset.ktab; $$('[data-ktab]', g).forEach(x => { const on = x === tb; x.classList.toggle('on', on); x.setAttribute('aria-selected', on); }); return; }
    if (S.psel) {
      const gs = t.closest('[data-gsel]');
      if (gs) { const cs = $$('.kb-card', gs.closest('.kb-grp')).filter(c => c.dataset.id.indexOf('tmp_') < 0), all = cs.every(c => S.psel.ids[c.dataset.id]); cs.forEach(c => psFlip(c.dataset.id, !all)); return psCardSync(); }
      const cd = t.closest('.kb-card'); if (cd && cd.dataset.id.indexOf('tmp_') < 0) { psFlip(cd.dataset.id); return psCardSync(); }
      if (t.closest('[data-kadd]')) return;
    }
    if (t.closest('[data-kadd]')) return kbNew(t.closest('.kb-col'));
    if (t.closest('[data-kncancel]')) return kbNewClose(t.closest('.kb-col'));
    if (t.closest('[data-knsave]')) return kbNewSave(t.closest('.kb-col'));
    if (t.closest('[data-knfull]')) return kbNewFull(t.closest('.kb-col'));
    const card = t.closest('.kb-card'), id = card && card.dataset.id;
    if (!id || id.indexOf('tmp_') === 0) return;
    if (t.closest('[data-kfoto]')) return viewerProg(id);
    if (t.closest('[data-kedit]')) return programEdit(id);
    if (t.closest('[data-kdel]')) return programDel(id);
  });
  root.addEventListener('dblclick', e => { if (S.psel) return; const c = e.target.closest('.kb-card'); if (c && !e.target.closest('button') && c.dataset.id.indexOf('tmp_') < 0) viewerProg(c.dataset.id); });
  root.addEventListener('keydown', e => {
    const ta = e.target.closest('.kb-new textarea');
    if (ta) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); kbNewSave(ta.closest('.kb-col')); } else if (e.key === 'Escape') kbNewClose(ta.closest('.kb-col')); return; }
    const c = e.target.closest('.kb-card'); if (!c || e.target !== c) return;
    if (e.key === 'Enter') { e.preventDefault(); viewerProg(c.dataset.id); return; }
    if (e.altKey && (e.key === 'ArrowRight' || e.key === 'ArrowLeft') && isStaff()) {
      e.preventDefault();
      const cur = c.closest('.kb-col').dataset.col, i = KOL.findIndex(k => k[0] === cur) + (e.key === 'ArrowRight' ? 1 : -1);
      if (KOL[i]) kbMoveTo(c.dataset.id, KOL[i][0], true);
    }
  });
  root.addEventListener('touchmove', e => { if (KB.drag) e.preventDefault(); }, { passive: false });
  root.addEventListener('contextmenu', e => { if (e.target.closest('.kb-card') && e.pointerType !== 'mouse') e.preventDefault(); });
  root.addEventListener('pointerdown', kbDown);
}
function kbTrash(show) {
  let el = $('#kbTrash');
  if (!el) { el = document.createElement('div'); el.id = 'kbTrash'; el.className = 'kb-trash'; el.innerHTML = '<i class="bi bi-trash3"></i> Lepas di sini untuk menghapus'; document.body.appendChild(el); }
  el.classList.toggle('show', !!show); el.classList.remove('over');
}
function kbDown(e) {
  if (!isStaff() || e.button !== 0 || S.psel) return;
  const card = e.target.closest('.kb-card');
  if (!card || e.target.closest('button,textarea,input,a') || card.dataset.id.indexOf('tmp_') === 0) return;
  const touch = e.pointerType !== 'mouse', sx = e.clientX, sy = e.clientY;
  let timer = 0, started = false;
  const begin = ev => {
    started = true;
    const r = card.getBoundingClientRect(), g = card.cloneNode(true);
    g.classList.add('kb-drag'); g.classList.remove('hold', 'flash'); g.style.width = r.width + 'px'; g.style.left = '0'; g.style.top = '0';
    document.body.appendChild(g);
    KB.drag = { card: card, ghost: g, id: card.dataset.id, grp: card.closest('.kb-grp').dataset.g, from: card.closest('.kb-col').dataset.col, ox: sx - r.left, oy: sy - r.top, over: null, trash: false };
    card.classList.remove('hold'); card.classList.add('ghosted'); document.body.classList.add('kb-dragging'); kbTrash(true);
    if (navigator.vibrate) try { navigator.vibrate(10); } catch (x) { }
    kbMove(ev);
  };
  const move = ev => {
    if (!started) { const dd = Math.hypot(ev.clientX - sx, ev.clientY - sy); if (touch) { if (dd > 8) stop(); return; } if (dd > 5) begin(ev); return; }
    ev.preventDefault(); kbMove(ev);
  };
  const stop = () => { clearTimeout(timer); card.classList.remove('hold'); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); };
  const up = ev => { stop(); if (started) kbDrop(ev); };
  if (touch) { card.classList.add('hold'); timer = setTimeout(() => begin({ clientX: sx, clientY: sy }), 300); }
  addEventListener('pointermove', move, { passive: false }); addEventListener('pointerup', up); addEventListener('pointercancel', up);
}
function kbMove(ev) {
  const D = KB.drag; if (!D) return;
  D.ghost.style.transform = `translate(${Math.round(ev.clientX - D.ox)}px,${Math.round(ev.clientY - D.oy)}px) rotate(2.5deg) scale(1.03)`;
  const el = document.elementFromPoint(ev.clientX, ev.clientY), tr = el && el.closest('#kbTrash');
  let col = !tr && el ? el.closest('[data-col]') : null;
  if (col && (!col.closest('.kb-grp') || col.closest('.kb-grp').dataset.g !== D.grp)) col = null;
  if (D.over !== col) { if (D.over) D.over.classList.remove('over'); if (col) col.classList.add('over'); D.over = col; }
  D.trash = !!tr; const t = $('#kbTrash'); if (t) t.classList.toggle('over', D.trash);
  clearTimeout(D.tabT);
  if (col && col.hasAttribute('data-ktab') && !col.classList.contains('on')) D.tabT = setTimeout(() => { if (KB.drag && KB.drag.over === col) col.click(); }, 550);
  if (ev.clientY < 90) scrollBy(0, -12); else if (ev.clientY > innerHeight - 90) scrollBy(0, 12);
}
function kbDrop() {
  const D = KB.drag; if (!D) return;
  KB.drag = null; KB.swallow = Date.now() + 350; clearTimeout(D.tabT);
  D.ghost.remove(); D.card.classList.remove('ghosted'); document.body.classList.remove('kb-dragging'); kbTrash(false);
  if (D.over) D.over.classList.remove('over');
  if (D.trash) return programDel(D.id);
  const to = D.over && D.over.dataset.col;
  if (to && to !== D.from) kbMoveTo(D.id, to, false);
}
function kbMoveTo(id, to, keepFocus) {
  const p = S.prog && S.prog.rows.find(x => x.ID === id); if (!p || p.Status === to) return;
  const prev = { Status: p.Status, TglRealisasi: p.TglRealisasi };
  p.Status = to; p.TglRealisasi = to === 'Selesai' ? todayStr() : '';
  const g = (p.Bagian + '|' + (p.SubBagian || ''));
  (S.kbTab = S.kbTab || {})[g] = to;
  const patch = d => { const r = d.rows.find(x => x.ID === id); if (r) { r.Status = p.Status; r.TglRealisasi = p.TglRealisasi; } };
  dcPatch('program.list', {}, patch);
  paintPrograms();
  const card = () => $(`#progList .kb-card[data-id="${CSS.escape(id)}"]`);
  const c = card(); if (c) { c.classList.add('saving', 'flash'); if (keepFocus) c.focus(); }
  toast('Dipindah ke ' + KOL_LBL[to] + (to === 'Selesai' ? ' \u00B7 tanggal selesai: hari ini' : '') + '.', 'ok');
  apiM('program.status', { id: id, status: to }, true).then(r => { programUpdated(r.data); const c2 = card(); if (c2 && keepFocus) c2.focus(); }).catch(e => {
    Object.assign(p, prev); dcPatch('program.list', {}, patch); paintPrograms();
    toast('Gagal memindah program: ' + e.message, 'err');
  });
}
function kbNew(col) {
  if (!col || col.querySelector('.kb-new')) return;
  const add = col.querySelector('[data-kadd]'); if (add) add.hidden = true;
  col.insertAdjacentHTML('beforeend', `<div class="kb-new"><textarea placeholder="Tulis nama program\u2026 (Enter untuk simpan)" aria-label="Nama program baru" maxlength="200"></textarea><div class="row-f"><button type="button" class="btn-x btn-o btn-sm" data-kncancel>Batal</button><button type="button" class="btn-x btn-o btn-sm" data-knfull title="Isi form lengkap">Form lengkap</button><button type="button" class="btn-x btn-p btn-sm" data-knsave><i class="bi bi-plus-lg"></i> Tambah</button></div></div>`);
  const ta = col.querySelector('.kb-new textarea'); ta.focus();
  AppState.uiDirty = true;
}
function kbNewClose(col) { const n = col && col.querySelector('.kb-new'); if (n) n.remove(); const a = col && col.querySelector('[data-kadd]'); if (a) a.hidden = false; }
function kbNewCtx(col) {
  const g = col.closest('.kb-grp').dataset.g, i = g.indexOf('|'), b = g.slice(0, i), k = g.slice(i + 1), st = col.dataset.col;
  const sb = ((S.prog && S.prog.sub) || []).find(x => x.Bagian === b && x.Nama === k && x.Status === 'Aktif');
  return { Bagian: b, SubBagianID: sb ? sb.ID : '', SubBagian: sb ? '' : k, Status: st, Tanggal: todayStr() };
}
function kbNewFull(col) { const ctx = kbNewCtx(col), ta = col.querySelector('.kb-new textarea'); ctx.Uraian = ta ? ta.value.trim() : ''; kbNewClose(col); programForm(null, ctx); }
function kbNewSave(col) {
  const ta = col.querySelector('.kb-new textarea'), text = ta ? ta.value.trim() : '';
  if (!text) { if (ta) ta.focus(); return; }
  const ctx = kbNewCtx(col);
  if (!ctx.SubBagianID && !ctx.SubBagian) return kbNewFull(col);
  ctx.Uraian = text;
  const tmp = Object.assign({ ID: 'tmp_' + Date.now(), SubBagian: ctx.SubBagian || col.closest('.kb-grp').dataset.g.split('|').slice(1).join('|'), PenanggungJawab: '', Durasi: '', FotoBefore: '', FotoDuring: '', FotoAfter: '', TglRealisasi: ctx.Status === 'Selesai' ? todayStr() : '' }, ctx);
  tmp.SubBagian = tmp.SubBagian || ctx.SubBagian;
  S.prog.rows.unshift(tmp); paintPrograms();
  apiM('program.save', ctx, true).then(r => {
    const i = S.prog.rows.indexOf(tmp); if (i >= 0) S.prog.rows.splice(i, 1);
    programUpdated(r.data); toast('Program "' + text + '" ditambahkan.', 'ok');
  }).catch(e => {
    const i = S.prog.rows.indexOf(tmp); if (i >= 0) S.prog.rows.splice(i, 1); paintPrograms();
    toast('Program belum tersimpan: ' + e.message, 'err');
  });
}
function findProg(id) {
  return (S.prog && S.prog.rows.find(x => x.ID === id)) || ((dcPeek('program.list', {}) || { rows: [] }).rows.find(x => x.ID === id)) || null;
}
function programUpdated(rec) {
  if (!rec || !rec.ID) return;
  if (S.prog) { const i = S.prog.rows.findIndex(x => x.ID === rec.ID); if (i >= 0) S.prog.rows[i] = rec; else S.prog.rows.unshift(rec); }
  dcPatch('program.list', {}, d => { const i = d.rows.findIndex(x => x.ID === rec.ID); if (i >= 0) d.rows[i] = rec; else d.rows.unshift(rec); });
  if (AppState.page === 'program' && $('#progList')) paintPrograms();
  vwRefreshProg(rec.ID, rec);
}

/* \u2500\u2500 antrean unggah foto di latar: pengguna tidak perlu menunggu \u2500\u2500 */
const UPQ = { jobs: [], run: false };
AppState.full = {};
function fullPut(u, d) { if (!u || !d) return; AppState.full[u] = d; const ks = Object.keys(AppState.full); if (ks.length > 8) delete AppState.full[ks[0]]; }
function upEnqueue(pid, slot, c, label) {
  UPQ.jobs = UPQ.jobs.filter(j => !(j.pid === pid && j.slot === slot));
  UPQ.jobs.push({ pid: pid, slot: slot, c: c, label: label || '', err: '' });
  upPaint(); upTouched(pid); upRun();
}
function upTouched(pid) { if (AppState.page === 'program' && $('#progList')) paintPrograms(); vwRefreshProg(pid); }
async function upRun() {
  if (UPQ.run) return; UPQ.run = true;
  try {
    for (;;) {
      const j = UPQ.jobs.find(x => !x.err); if (!j) break;
      try {
        const r = await upKirim(j);
        const rec = r.data, url = rec['Foto' + j.slot], m = fotoMetaOf(rec)[j.slot], th = m && m.th;
        const seed = {}; if (url) seed[url] = j.c.thumbUrl; if (th) seed[th] = j.c.thumbUrl;
        Object.keys(seed).forEach(u => { AppState.img[u] = seed[u]; }); thPutMany(seed); fullPut(url, j.c.preview);
        const k = UPQ.jobs.indexOf(j); if (k >= 0) UPQ.jobs.splice(k, 1);
        programUpdated(rec);
        toast('Foto ' + j.slot + ' tersimpan' + (j.label ? ' \u00B7 ' + j.label : '') + ' (' + j.c.kb + ' KB)', 'ok');
      } catch (e) { j.err = e.message || 'Gagal'; toast('Foto ' + j.slot + ' belum terunggah: ' + j.err, 'err'); upTouched(j.pid); }
      upPaint();
    }
  } finally { UPQ.run = false; upPaint(); }
}
async function upKirim(j) {
  if (sbFotoAktif() && String(j.pid).indexOf('tmp_') !== 0) {
    const jalur = 'program/' + todayStr().slice(0, 7) + '/' + j.pid + '/' + j.slot + '_' + Date.now() + '.jpg', th = jalur.replace(/\/([^\/]+)$/, '/th_$1');
    let naik = false;
    try { await sbFotoUnggah(jalur, j.c.data); naik = true; if (j.c.thumb) await sbFotoUnggah(th, j.c.thumb); }
    catch (e) { if (naik) sbFotoBuang([jalur]); naik = false; }
    if (naik) {
      try { return await apiM('program.foto', { id: j.pid, slot: j.slot, sb: jalur, sbth: j.c.thumb ? th : '' }, true); }
      catch (e) { sbFotoBuang([jalur, th]); throw e; }
    }
  }
  return await apiM('program.foto', { id: j.pid, slot: j.slot, data: j.c.data, mime: j.c.mime, thumb: j.c.thumb }, true);
}
function upRetry() { UPQ.jobs.forEach(j => { j.err = ''; }); upPaint(); upRun(); }
function upDrop() { const ids = UPQ.jobs.filter(j => j.err).map(j => j.pid); UPQ.jobs = UPQ.jobs.filter(j => !j.err); upPaint(); ids.forEach(upTouched); }
function upPaint() {
  let el = $('#upq'); const n = UPQ.jobs.length, bad = UPQ.jobs.filter(j => j.err).length;
  if (!n) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement('div'); el.id = 'upq'; el.className = 'upq'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite'); document.body.appendChild(el); }
  el.classList.toggle('err', bad === n);
  el.innerHTML = bad === n ? `<i class="bi bi-exclamation-triangle-fill"></i><span>${bad} foto gagal diunggah</span><button type="button" onclick="upRetry()">Ulangi</button><button type="button" onclick="upDrop()">Buang</button>`
    : `<span class="spin-sm"></span><span>Mengunggah ${n - bad} foto di latar\u2026 boleh lanjut bekerja</span>${bad ? `<button type="button" onclick="upRetry()">Ulangi ${bad} gagal</button>` : ''}`;
}
window.addEventListener('beforeunload', e => { if (UPQ.jobs.length) { e.preventDefault(); e.returnValue = ''; } });
async function uploadSlot(pid, slot, camera) {
  const f = await pickImage(camera); if (!f) return;
  try {
    const c = await compressImage(f), p = findProg(pid);
    upEnqueue(pid, slot, c, p ? (p.Uraian || p.SubBagian) : '');
  } catch (e) { toast(e.message, 'err'); }
}

/* \u2500\u2500 penampil foto (gaya thumbnail viewer) \u2500\u2500 */
const VW = { imgs: [], i: 0, opt: {} };
async function imgThumb(u) {
  if (!u) return null;
  if (AppState.img[u]) return AppState.img[u];
  const m = await thGetMany([u]); if (m[u]) { AppState.img[u] = m[u]; return m[u]; }
  const d = await fotoData(u, true);
  if (d) { AppState.img[u] = d; if (d.length < 400000) thPutMany({ [u]: d }); }
  return d;
}
async function imgFull(u) {
  if (AppState.full[u]) return AppState.full[u];
  const d = await fotoData(u);
  fullPut(u, d); return d;
}
function viewerOpen(imgs, i, opt) {
  VW.imgs = imgs; VW.i = Math.max(0, Math.min(i || 0, imgs.length - 1)); VW.opt = opt || {}; VW.back = document.activeElement;
  let el = $('#vw');
  if (!el) {
    el = document.createElement('div'); el.id = 'vw'; el.className = 'vw'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'vwT');
    el.addEventListener('click', vwClick); el.addEventListener('keydown', vwKey);
    el.addEventListener('pointerdown', vwSwDown);
    document.body.appendChild(el);
  }
  document.body.classList.add('vw-open');
  vwRender();
  const x = el.querySelector('[data-vx]'); if (x) x.focus();
}
function viewerClose() { const el = $('#vw'); if (el) el.remove(); document.body.classList.remove('vw-open'); const b = VW.back; VW.imgs = []; if (b && b.focus && document.body.contains(b)) b.focus(); }
function vwGo(i, dx) {
  const n = VW.imgs.length; if (!n) return;
  const j = (i + n) % n; if (j === VW.i && dx === undefined) return;
  const dir = i > VW.i ? 1 : -1; VW.i = j;
  if (!vwSlide(dir, dx || 0)) vwRender();
}
const vwReduce = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Geser jari: foto ikut jari, lalu meluncur ke foto berikutnya. Bingkai penampil tidak digambar ulang. */
function vwSwDown(e) {
  const st = e.target.closest('.vw-stage'); if (!st || e.button > 0 || e.target.closest('button') || VW.imgs.length < 2) return;
  const sl = st.querySelector('.vw-sl'); if (!sl) return;
  const sx = e.clientX, sy = e.clientY, w = st.clientWidth || 1; let on = null, dx = 0;
  const mv = ev => {
    dx = ev.clientX - sx; const dy = ev.clientY - sy;
    if (on === null) { if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return; on = Math.abs(dx) > Math.abs(dy); if (on) { sl.style.transition = 'none'; try { st.setPointerCapture(ev.pointerId); } catch (x) { } } }
    if (!on) return;
    ev.preventDefault();
    sl.style.transform = 'translateX(' + dx + 'px)';
  };
  const up = () => {
    removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
    if (!on) return;
    if (Math.abs(dx) > Math.min(80, w * 0.18)) vwGo(VW.i + (dx < 0 ? 1 : -1), dx);
    else { sl.style.transition = ''; sl.style.transform = ''; }
  };
  addEventListener('pointermove', mv, { passive: false }); addEventListener('pointerup', up); addEventListener('pointercancel', up);
}
function vwSlideHtml(it, can) {
  const pend = it.pending;
  return it.url || pend
    ? `<img alt="${E(it.title + ' \u2014 ' + (it.slot || ''))}" draggable="false" ${pend ? `src="${pend}"` : AppState.full[it.url] ? `src="${AppState.full[it.url]}"` : AppState.img[it.th || it.url] ? `src="${AppState.img[it.th || it.url]}"` : ''}><span class="vg"></span>${pend ? '<span class="vw-spin pill pill-info"><span class="spin-sm"></span> Mengunggah\u2026</span>' : ''}`
    : `<div class="vw-none"><i class="bi bi-camera"></i><b>Foto ${E(it.slot)} belum ada</b>${can ? `<div class="row-f gap1 wrap" style="justify-content:center"><button type="button" class="btn-x btn-p btn-sm" data-vup="cam"><i class="bi bi-camera-fill"></i> Kamera</button><button type="button" class="btn-x btn-o btn-sm" data-vup="file"><i class="bi bi-image"></i> Pilih dari galeri</button></div>` : ''}</div>`;
}
function vwActs(it, o) {
  const can = !!o.canEdit && isStaff(), pend = it.pending, acts = [];
  if (it.url && !pend) acts.push(`<button type="button" class="btn-x btn-o btn-sm" data-vdl><i class="bi bi-download"></i> Unduh</button>`);
  if (can && it.url && !pend) acts.push(`<button type="button" class="btn-x btn-o btn-sm" data-vup="cam"><i class="bi bi-camera"></i> Ganti</button><button type="button" class="btn-x btn-o btn-sm" data-vup="file" aria-label="Ganti dari galeri"><i class="bi bi-image"></i></button><button type="button" class="btn-x btn-d btn-sm" data-vdel><i class="bi bi-trash"></i> Hapus</button>`);
  if (o.dock && it.pid && isStaff()) acts.push(`<button type="button" class="btn-x btn-o btn-sm" data-vprog><i class="bi bi-kanban"></i> Lihat programnya</button>`);
  return acts.join('');
}
/** Ganti foto dengan animasi geser: hanya isi panggung, keterangan, nomor & thumbnail yang diperbarui. */
function vwSlide(dir, dx) {
  const el = $('#vw'), st = el && el.querySelector('.vw-stage'), old = st && st.querySelector('.vw-sl');
  const it = VW.imgs[VW.i], o = VW.opt, p2 = x => ('0' + x).slice(-2);
  if (!old || !it) return false;
  const nw = document.createElement('div'); nw.className = 'vw-sl'; nw.innerHTML = vwSlideHtml(it, !!o.canEdit && isStaff());
  old.removeAttribute('id'); const oi = old.querySelector('img'); if (oi) oi.removeAttribute('id');
  const ni = nw.querySelector('img'); if (ni) ni.id = 'vwImg';
  st.insertBefore(nw, old.nextSibling);
  const ct = el.querySelector('.vw-ct'); if (ct) ct.innerHTML = p2(VW.i + 1) + '<span> / ' + p2(VW.imgs.length) + '</span>';
  const loc = el.querySelector('.vw-loc'); if (loc) loc.innerHTML = (it.slot ? `<span class="pill">${E(it.slot)}</span>` : '') + `<span>${E(o.title ? (it.loc || '') : (it.sub || ''))}</span>`;
  const cap = el.querySelector('.vw-cap'); if (cap) cap.innerHTML = `<h3>${E(it.slot ? it.slot + ' \u00B7 ' + it.title : it.title)}</h3><div class="acts">${vwActs(it, o)}</div>`;
  const ft = el.querySelector('.vw-f span:last-child'); if (ft) ft.textContent = it.meta || '';
  if (!o.title) { const h = el.querySelector('#vwT'), sb = el.querySelector('.vw-h p'); if (h) h.textContent = it.title || ''; if (sb) sb.textContent = it.sub || ''; }
  $$('#vw .vw-th [data-vi]').forEach(b => { const on = Number(b.dataset.vi) === VW.i; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); if (on && b.scrollIntoView) b.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: vwReduce() ? 'auto' : 'smooth' }); });
  $$('#vw .vw-sl').forEach(x => { if (x !== old && x !== nw) x.remove(); });
  if (vwReduce()) { old.remove(); vwLoad(); return true; }
  const w = st.clientWidth || 1;
  nw.style.transition = 'none'; nw.style.transform = 'translateX(' + (dir * w + dx) + 'px)';
  old.style.transition = 'none'; old.style.transform = 'translateX(' + dx + 'px)';
  void nw.offsetWidth;
  nw.style.transition = old.style.transition = '';
  nw.style.transform = 'translateX(0)'; old.style.transform = 'translateX(' + (-dir * w) + 'px)';
  setTimeout(() => old.remove(), 360);
  vwLoad();
  return true;
}
function vwKey(e) {
  if (e.key === 'Escape') { e.preventDefault(); viewerClose(); }
  else if (e.key === 'ArrowRight') { e.preventDefault(); vwGo(VW.i + 1); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); vwGo(VW.i - 1); }
  else if (e.key === 'Tab') { const f = $$('#vw button,#vw a').filter(x => !x.disabled); if (!f.length) return; const a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
}
function vwClick(e) {
  if (e.target.id === 'vw' || e.target.closest('[data-vx]')) return viewerClose();
  if (e.target.closest('[data-vp]')) return vwGo(VW.i - 1);
  if (e.target.closest('[data-vn]')) return vwGo(VW.i + 1);
  const th = e.target.closest('[data-vi]'); if (th) return vwGo(Number(th.dataset.vi));
  const it = VW.imgs[VW.i]; if (!it) return;
  const up = e.target.closest('[data-vup]'); if (up) return uploadSlot(it.pid, it.slot, up.dataset.vup === 'cam');
  if (e.target.closest('[data-vdel]')) return deleteSlot(it.pid, it.slot);
  if (e.target.closest('[data-vdl]')) return vwDownload(it);
  if (e.target.closest('[data-vprog]')) { S.progFocus = it.pid; viewerClose(); navigateTo('program'); }
}
async function vwDownload(it) {
  try { const d = await imgFull(it.url); const a = document.createElement('a'); a.href = d; a.download = String(it.title + ' ' + it.slot).replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '_') + '.jpg'; document.body.appendChild(a); a.click(); a.remove(); }
  catch (e) { toast('Foto belum bisa diunduh: ' + e.message, 'err'); }
}
function vwRender() {
  const el = $('#vw'); if (!el) return;
  const n = VW.imgs.length, it = VW.imgs[VW.i], o = VW.opt, p2 = x => ('0' + x).slice(-2);
  if (!it) return viewerClose();
  el.classList.toggle('vw-tetap', !!el.querySelector('.vw-card'));
  const stage = `<div class="vw-sl">${vwSlideHtml(it, !!o.canEdit && isStaff()).replace('<img ', '<img id="vwImg" ')}</div>`;
  el.innerHTML = `<div class="vw-card"><div class="vw-h"><div style="min-width:0"><small>${E(o.kicker || 'Dokumentasi foto')}</small><h2 id="vwT">${E(o.title || it.title)}</h2><p>${E(o.sub || it.sub || '')}</p></div><div class="row-f gap1"><span class="vw-ct">${p2(VW.i + 1)}<span> / ${p2(n)}</span></span><button type="button" class="vw-x" data-vx aria-label="Tutup penampil foto"><i class="bi bi-x-lg"></i></button></div></div>
    <div class="vw-stage" role="tabpanel">${stage}<div class="vw-loc">${it.slot ? `<span class="pill">${E(it.slot)}</span>` : ''}<span>${E(o.title ? (it.loc || '') : (it.sub || ''))}</span></div><div class="vw-nav"><button type="button" data-vp aria-label="Foto sebelumnya"${n < 2 ? ' disabled' : ''}><i class="bi bi-chevron-left"></i></button><button type="button" data-vn aria-label="Foto berikutnya"${n < 2 ? ' disabled' : ''}><i class="bi bi-chevron-right"></i></button></div></div>
    <div class="vw-cap" aria-live="polite"><h3>${E(it.slot ? it.slot + ' \u00B7 ' + it.title : it.title)}</h3><div class="acts">${vwActs(it, o)}</div></div>
    <div class="vw-th" role="tablist" aria-label="Pilih foto">${VW.imgs.map((x, k) => { const src = x.pending || AppState.img[x.th || x.url] || ''; return `<button type="button" role="tab" aria-selected="${k === VW.i}" class="${k === VW.i ? 'on' : ''}" data-vi="${k}" aria-label="${E((x.slot || '') + ' ' + x.title)}"${src ? '' : ` data-vneed="${k}"`}>${src ? `<img alt="" src="${src}">` : x.url ? '<span class="e"><span class="spin-sm"></span></span>' : '<span class="e"><i class="bi bi-plus-lg"></i></span>'}<span>${p2(k + 1)}${x.slot ? ' ' + x.slot[0] : ''}</span></button>`; }).join('')}</div>
    <div class="vw-f"><span>${E(o.foot || 'Geser foto atau pakai tombol panah untuk berpindah')}</span><span>${E(it.meta || '')}</span></div></div>`;
  vwLoad();
}
async function vwLoad() {
  const it = VW.imgs[VW.i], idx = VW.i;
  $$('#vw [data-vneed]').forEach(async b => { const x = VW.imgs[Number(b.dataset.vneed)]; if (!x || !x.url) return; try { const d = await imgThumb(x.th || x.url); if (d && document.body.contains(b)) b.innerHTML = `<img alt="" src="${d}"><span>${('0' + (Number(b.dataset.vneed) + 1)).slice(-2)}${x.slot ? ' ' + x.slot[0] : ''}</span>`; } catch (e) { } });
  if (!it || !it.url || it.pending) return;
  const img = $('#vwImg'); if (!img) return;
  try {
    if (!img.getAttribute('src')) { const t = await imgThumb(it.th || it.url); if (VW.i === idx && img.isConnected && t && !img.getAttribute('src')) img.src = t; }
    if (!AppState.full[it.url]) { const f = await imgFull(it.url); if (VW.i === idx && img.isConnected && f) img.src = f; }
  } catch (e) { if (VW.i === idx && img.isConnected && !img.getAttribute('src')) img.replaceWith(Object.assign(document.createElement('div'), { className: 'vw-none', innerHTML: `<i class="bi bi-wifi-off"></i><b>Foto belum bisa dimuat</b>${E(e.message)}` })); }
}
function progImgs(p) {
  const m = fotoMetaOf(p);
  return FT.map(f => {
    const s = f[0], job = UPQ.jobs.find(j => j.pid === p.ID && j.slot === s && !j.err), mm = m[s] || {};
    return { slot: s, url: p['Foto' + s] || '', th: mm.th || '', pending: job ? job.c.preview : '', title: p.Uraian || p.SubBagian, pid: p.ID, loc: p.SubBagian, meta: mm.t ? 'Diunggah ' + fdate(String(mm.t).slice(0, 10)) + ' ' + String(mm.t).slice(11, 16) + (mm.by ? ' oleh ' + mm.by : '') : '' };
  });
}
function viewerProg(pid, slot) {
  const p = findProg(pid); if (!p) return toast('Program tidak ditemukan. Muat ulang halaman.', 'err');
  const imgs = progImgs(p), n = imgs.filter(x => x.url || x.pending).length;
  let i = slot ? imgs.findIndex(x => x.slot === slot) : imgs.findIndex(x => x.url || x.pending); if (i < 0) i = 0;
  viewerOpen(imgs, i, { kicker: 'Before \u00B7 During \u00B7 After \u00B7 ' + n + ' dari 3 foto', title: p.Uraian || p.SubBagian, sub: p.Bagian + ' \u00B7 ' + p.SubBagian + ' \u00B7 ' + (KOL_LBL[p.Status] || p.Status), canEdit: true, pid: pid, foot: isStaff() ? 'Foto dikompres otomatis lalu diunggah di latar \u2014 tidak perlu menunggu.' : '' });
}
function vwRefreshProg(pid, rec) {
  if (!$('#vw') || !VW.opt || VW.opt.pid !== pid) return;
  const p = rec || findProg(pid); if (!p) return;
  const slot = (VW.imgs[VW.i] || {}).slot, imgs = progImgs(p), n = imgs.filter(x => x.url || x.pending).length;
  VW.imgs = imgs; VW.i = Math.max(0, imgs.findIndex(x => x.slot === slot));
  VW.opt.kicker = 'Before \u00B7 During \u00B7 After \u00B7 ' + n + ' dari 3 foto';
  vwRender();
}

function programKosong() { programForm(null, { Bagian: 'Tambal Sulam' }); }
const subOpts = list => list.filter(x => x.Status === 'Aktif').map(x => ({ v: x.ID, l: x.Bagian + ' \u00B7 ' + x.Nama }));
async function programForm(rec, preset) {
  const pl = dcPeek('program.list', {});
  let subAll = dcPeek('sub.list', {}) || (S.prog && S.prog.sub) || (pl && pl.sub) || null;
  if (!subAll) subAll = await api('sub.list');
  const sub = subAll.filter(x => x.Status === 'Aktif');
  dcFresh('sub.list', {}, d => {
    const el = $('#f_SubBagianID'); if (!el) return;
    const v = el.value, first = el.options[0] ? el.options[0].outerHTML : '';
    el.innerHTML = first + subOpts(d).map(o => `<option value="${E(o.v)}">${E(o.l)}</option>`).join('');
    el.value = v;
  });
  const fields = [
    { k: 'Tanggal', l: 'Tanggal mulai', t: 'date', req: true }, { k: 'Bagian', l: 'Bagian', t: 'select', opts: ['Tambal Sulam', 'Proyek'], req: true },
    { k: 'SubBagianID', l: 'Sub-bagian', t: 'select', blank: '\u2014 Lokasi bebas (isi kolom di bawah) \u2014', opts: sub.map(x => ({ v: x.ID, l: x.Bagian + ' \u00B7 ' + x.Nama })), full: true, help: 'Master sub-bagian dikelola lewat tombol "Kelola sub-bagian".' },
    { k: 'SubBagian', l: 'Lokasi (jika tidak memilih sub-bagian)', full: true, ph: 'Mis. Gedung Baru Lt. 2' },
    { k: 'Uraian', l: 'Nama program', req: true, full: true, ph: 'Mis. Perbaikan di garasi Rumah Ust Aris' }, { k: 'PenanggungJawab', l: 'Jumlah pekerja', full: true, ph: 'Mis. Pak Sriyanto CS ( 4 orang )' },
    { k: 'Durasi', l: 'Durasi pekerjaan', ph: 'Mis. 1 Hari' }, { k: 'MaterialKet', l: 'Material', ph: 'Mis. Barang Bekas' },
    { k: 'Status', l: 'Kolom', t: 'select', opts: KOL.map(c => ({ v: c[0], l: c[1] })) },
    { k: 'TglRealisasi', l: 'Tanggal selesai (untuk Hasil Usaha)', t: 'date', help: 'Kosongkan: otomatis hari ini saat masuk Hasil Usaha.' }
  ];
  if (!rec) { S.pf = Object.assign({}, (preset && preset.__foto) || {}); fields.push({ k: 'pfoto', t: 'html', html: pfHtml() }); }
  if (preset) delete preset.__foto;
  openForm({
    title: rec ? 'Ubah program kerja' : 'Tambah program kerja', size: 'lg', fields: fields,
    values: rec || Object.assign({ Tanggal: todayStr(), Bagian: 'Proyek', Status: 'Berjalan' }, preset || {}),
    save: async d => {
      if (rec) d.ID = rec.ID;
      if (d.Status !== 'Selesai') d.TglRealisasi = '';
      const r = await apiM('program.save', d);
      const fotos = rec ? [] : ['Before', 'During', 'After'].filter(k => (S.pf || {})[k]);
      fotos.forEach(k => upEnqueue(r.data.ID, k, S.pf[k], r.data.Uraian));
      S.pf = {}; const dest = S.camForm ? 'program' : AppState.page; S.camForm = false;
      programUpdated(r.data);
      toast(r.message + (fotos.length ? ' ' + fotos.length + ' foto sedang diunggah di latar.' : ''), 'ok'); closeModal(); navigateTo(dest);
    }
  });
  const stEl = $('#f_Status'), trEl = $('#f_TglRealisasi');
  if (stEl && trEl) { const sync = () => { trEl.closest('div').style.display = stEl.value === 'Selesai' ? '' : 'none'; }; stEl.addEventListener('change', sync); sync(); }
}
const PF_LBL = { Before: 'Sebelum (Before)', During: 'Proses (During)', After: 'Selesai (After)' };
function pfHtml() {
  return `<div class="full"><span class="lbl">Foto dokumentasi <span class="muted fw6">(opsional \u00B7 diunggah di latar setelah disimpan)</span></span><div class="pf-grid">${['Before', 'During', 'After'].map(k => `<div class="pf-slot" id="pf_${k}">${pfSlotHtml(k)}</div>`).join('')}</div></div>`;
}
function pfSlotHtml(k) {
  const c = (S.pf || {})[k];
  return `<div class="pf-prev">${c ? `<img alt="Foto ${E(PF_LBL[k])}" src="${c.preview}"><button type="button" class="fdel" onclick="pfClear('${k}')" aria-label="Hapus foto ${k}"><i class="bi bi-x-lg"></i></button>` : `<i class="bi bi-image"></i>`}<span class="tag">${k}</span></div>
    <div class="pf-btns"><button type="button" class="btn-x btn-o btn-sm" onclick="pfPick('${k}',true)"><i class="bi bi-camera"></i> Kamera</button><button type="button" class="btn-x btn-o btn-sm" onclick="pfPick('${k}',false)"><i class="bi bi-upload"></i> Unggah</button></div>`;
}
async function pfPick(k, camera) {
  const f = await pickImage(camera); if (!f) return;
  const el = $('#pf_' + k); if (el) { el.classList.add('up'); el.dataset.st = 'Mengompres\u2026'; }
  try { (S.pf = S.pf || {})[k] = await compressImage(f); } catch (e) { toast(e.message, 'err'); }
  if (el) { el.classList.remove('up'); el.innerHTML = pfSlotHtml(k); }
}
function pfClear(k) { delete (S.pf || {})[k]; const el = $('#pf_' + k); if (el) el.innerHTML = pfSlotHtml(k); }
function cameraStart() {
  pickImage(true).then(async f => {
    if (!f) return;
    toast('Menyiapkan foto\u2026');
    try { S.cam = { foto: await compressImage(f), slot: '' }; } catch (e) { return toast(e.message, 'err'); }
    camReview();
  });
}
function camReview() {
  openModal({
    title: 'Periksa foto',
    body: `<img class="preview-img" style="max-height:52vh" alt="Foto yang baru diambil" src="${S.cam.foto.preview}"><p class="tc muted mt1">Apakah foto sudah sesuai? \u00B7 sudah dikompres ${S.cam.foto.kb} KB</p>`,
    footer: `<button class="btn-x btn-o" onclick="cameraStart()"><i class="bi bi-arrow-counterclockwise"></i> Ulangi</button><button class="btn-x btn-p" onclick="camJenis()"><i class="bi bi-check2"></i> Sesuai, lanjut</button>`
  });
}
const camSort = rows => rows.slice().sort((a, b) => ((a.Status === 'Selesai') - (b.Status === 'Selesai')) || b.Tanggal.localeCompare(a.Tanggal));
const camOpts = rows => rows.map(p => `<label class="cam-opt" data-q="${E(((p.Uraian || '') + ' ' + p.SubBagian + ' ' + p.Bagian).toLowerCase())}"><input type="radio" name="camPid" value="${p.ID}"><span><b>${E(p.Uraian || p.SubBagian)}</b><small>${E(p.SubBagian + ' \u00B7 ' + p.Bagian + ' \u00B7 ' + (KOL_LBL[p.Status] || p.Status))} \u00B7 foto ${FT.filter(f => p['Foto' + f[0]]).length}/3</small></span></label>`).join('');
async function camJenis() {
  const pc = dcPeek('program.list', {});
  let rows = camSort((pc && pc.rows) || (S.prog && S.prog.rows) || []);
  dcFresh('program.list', {}, d => {
    const box = $('#camProg'); if (!box) return;
    const pick = ($('input[name="camPid"]:checked') || {}).value;
    box.innerHTML = camOpts(camSort(d.rows));
    if (pick) { const r = box.querySelector(`input[value="${pick}"]`); if (r) r.checked = true; }
    const ada = $('input[name="camTo"][value="ada"]'); if (ada) ada.disabled = !d.rows.length;
    if ($('#camQ') && $('#camQ').value) camFilter();
  });
  openModal({
    title: 'Jenis foto',
    body: `<div class="row-f gap2 mb2"><img alt="" src="${S.cam.foto.preview}" style="width:84px;height:63px;object-fit:cover;border-radius:.5rem;flex:none"><div class="muted">Pilih jenis foto, lalu tentukan programnya. Foto diunggah di latar, Anda bisa langsung lanjut.</div></div>
      <span class="lbl">Jenis foto <span style="color:#dc2626">*</span></span>
      <div class="cam-jenis" role="radiogroup">${['Before', 'During', 'After'].map(k => `<button type="button" class="cj" data-cj="${k}" role="radio" aria-checked="false" onclick="camSetJenis('${k}')"><b>${k}</b><span>${E(PF_LBL[k].split(' ')[0])}</span></button>`).join('')}</div>
      <span class="lbl mt2">Simpan ke</span>
      <label class="li" style="cursor:pointer"><input type="radio" name="camTo" value="ada" onchange="camTo()"${rows.length ? ' checked' : ' disabled'}> <b>Program yang sudah ada</b></label>
      <label class="li" style="cursor:pointer"><input type="radio" name="camTo" value="baru" onchange="camTo()"${rows.length ? '' : ' checked'}> <b>Program baru</b> <span class="muted">\u2014 isi form Tambah program</span></label>
      <div id="camProgBox"${rows.length ? '' : ' hidden'}><input class="inp mt1" id="camQ" type="search" placeholder="Ketik nama program atau sub-bagian\u2026" oninput="camFilter()" aria-label="Cari program"><div class="cam-list" id="camProg" role="radiogroup">${camOpts(rows)}</div><div class="muted tc" id="camNone" hidden style="padding:.5rem;font-size:12px">Tidak ada program yang cocok.</div></div>`,
    footer: `<button class="btn-x btn-o" onclick="camReview()">Kembali</button><button class="btn-x btn-p" onclick="camNext(this)"><i class="bi bi-cloud-arrow-up"></i> Simpan foto</button>`
  });
}
function camSetJenis(k) { S.cam.slot = k; $$('.cj').forEach(b => { const on = b.dataset.cj === k; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); }); }
function camTo() { const ada = ($('input[name="camTo"]:checked') || {}).value === 'ada'; $('#camProgBox').hidden = !ada; if (ada) setTimeout(() => { const q = $('#camQ'); if (q && matchMedia('(pointer:fine)').matches) q.focus(); }, 50); }
function camFilter() { const q = $('#camQ').value.trim().toLowerCase(); let n = 0; $$('.cam-opt').forEach(el => { const hit = !q || el.dataset.q.indexOf(q) >= 0; el.hidden = !hit; if (hit) n++; }); $('#camNone').hidden = n > 0; }
function camNext() {
  if (!S.cam.slot) return toast('Pilih jenis foto dulu: Before, During, atau After.', 'err');
  const ada = ($('input[name="camTo"]:checked') || {}).value === 'ada';
  if (!ada) { const fo = {}; fo[S.cam.slot] = S.cam.foto; S.camForm = true; return programForm(null, { __foto: fo }); }
  const pick = $('input[name="camPid"]:checked'); if (!pick) return toast('Pilih programnya dulu.', 'err');
  const p = findProg(pick.value);
  upEnqueue(pick.value, S.cam.slot, S.cam.foto, p ? (p.Uraian || p.SubBagian) : '');
  toast('Foto ' + S.cam.slot + ' sedang diunggah di latar. Silakan lanjut bekerja.', 'ok');
  closeModal(); S.cam = null;
}
const programEdit = id => { const p = findProg(id); if (p) programForm(p); };
async function programDel(id) {
  if (!(await confirmBox('Hapus program kerja ini beserta catatannya? Foto di Drive tidak ikut terhapus.', 'Ya, hapus'))) return;
  await act(null, async () => { const r = await apiM('program.delete', { id: id }); toast(r.message, 'ok'); if (S.prog) S.prog.rows = S.prog.rows.filter(x => x.ID !== id); dcPatch('program.list', {}, d => { d.rows = d.rows.filter(x => x.ID !== id); }); navigateTo(AppState.page); });
}

/* \u2500\u2500 Export Docs mingguan \u2500\u2500 */
function lapWeeks() {
  const cur = cycStart(todayStr()), mg = (S.prog && S.prog.minggu) || null, out = [];
  const no = (b, st) => { if (!mg) return 0; const pat = b === 'Proyek' ? mg.pr.patokan : mg.ts.patokan; if (!pat) return 0; const n = Math.floor((parseD(st) - parseD(cycStart(pat))) / (7 * 864e5)) + 1; return n < 1 ? 1 : n; };
  for (let i = 0; i < 16; i++) { const st = addD(cur, -7 * i); out.push({ st: st, ts: no('Tambal Sulam', st), pr: no('Proyek', st), lbl: (i === 0 ? 'Minggu ini' : i === 1 ? 'Minggu lalu' : fdate(st)) }); }
  return out;
}
function lapOpen() {
  S.lap = S.lap || { bag: 'Semua', foto: 'minggu', start: cycStart(todayStr()) };
  const L = S.lap, wk = lapWeeks();
  openModal({
    title: 'Export Docs mingguan', size: 'lg',
    body: `<div class="form-grid"><div class="full"><label class="lbl" for="lapW">Minggu laporan (Kamis\u2013Rabu)</label><select class="inp" id="lapW" onchange="S.lap.start=this.value;lapPreview()">${wk.map(w => `<option value="${w.st}"${w.st === L.start ? ' selected' : ''}>${E(w.lbl)} \u00B7 TS ke-${w.ts || '\u2013'} \u00B7 Proyek ke-${w.pr || '\u2013'} \u00B7 ${fdate(w.st)} \u2013 ${fdate(addD(w.st, 6))}</option>`).join('')}</select></div>
      <div><span class="lbl">Bagian</span><div class="seg-b" role="group">${['Semua', 'Tambal Sulam', 'Proyek'].map(b => `<button type="button" class="${L.bag === b ? 'on' : ''}" data-lbag="${b}" onclick="S.lap.bag='${b}';$$('[data-lbag]').forEach(x=>x.classList.toggle('on',x.dataset.lbag==='${b}'));lapPreview()">${b === 'Semua' ? 'TS + Proyek' : E(b)}</button>`).join('')}</div></div>
      <div><span class="lbl">Foto yang dimasukkan</span><label class="row-f gap1" style="cursor:pointer;font-size:13.5px"><input type="radio" name="lapF" value="minggu"${L.foto === 'minggu' ? ' checked' : ''} onchange="S.lap.foto='minggu';lapPreview()"> Hanya yang diunggah minggu ini</label><label class="row-f gap1" style="cursor:pointer;font-size:13.5px"><input type="radio" name="lapF" value="semua"${L.foto === 'semua' ? ' checked' : ''} onchange="S.lap.foto='semua';lapPreview()"> Semua foto</label></div></div>
      <p class="help">Isi dokumen: <b>halaman ringkasan</b> (A. Hasil Usaha, B. Proses, C. Program Kerja \u2014 per sub-bagian, bernomor), lalu <b>halaman foto</b> Hasil Usaha, Proses, dan Program Kerja yang berfoto. Urutan sub-bagian: Tambal Sulam, Pengelasan, Perairan, Pelistrikan, Perkayuan, Pertamanan, Kamar Mandi, TPS, lalu lainnya. Hasil Usaha selalu memuat foto lengkapnya; Proses &amp; Program Kerja hanya foto baru minggu itu, agar tidak terulang.</p>
      <div id="lapPrev" class="mt1"></div>`,
    footer: `<button class="btn-x btn-o" data-bs-dismiss="modal">Batal</button><button class="btn-x btn-g" id="lapGo" onclick="lapExport(this)" disabled><i class="bi bi-file-earmark-word"></i> Buat Google Docs</button>`
  });
  lapPreview();
}
async function lapPreview() {
  const box = $('#lapPrev'); if (!box) return;
  const L = S.lap, key = JSON.stringify(L); S.lapKey = key;
  box.innerHTML = '<div class="muted"><span class="spin-sm"></span> Menghitung isi laporan\u2026</div>'; const go = $('#lapGo'); if (go) go.disabled = true;
  try {
    const r = await api('program.laporan', { start: L.start, bagian: L.bag, foto: L.foto }, true);
    if (S.lapKey !== key || !$('#lapPrev')) return;
    S.lapRes = r;
    const tot = r.reduce((n, x) => n + x.total, 0), foto = r.reduce((n, x) => n + x.foto, 0);
    const est = Math.max(10, Math.round(6 + foto * 1.2 + tot * 0.25));
    box.innerHTML = r.map(b => `<div class="mb2"><div class="row-f between wrap gap1"><b>${E(b.bagian)} \u00B7 Minggu ke-${b.weekNo}</b><span class="muted" style="font-size:12px">${fdate(b.start)} \u2013 ${fdate(b.end)}</span></div><div class="lap-sum">${[['hasil', 'Hasil Usaha'], ['proses', 'Proses'], ['rencana', 'Program Kerja']].map(k => `<div><span>${k[1]}</span><b>${b.seksi[k[0]].program}</b><span class="muted">${b.seksi[k[0]].halaman} halaman foto \u00B7 ${b.seksi[k[0]].foto} foto</span></div>`).join('')}</div>
      <details><summary class="link-btn" style="cursor:pointer">Lihat daftar program</summary><div class="lap-list">${[['hasil', 'A. HASIL USAHA'], ['proses', 'B. PROSES'], ['rencana', 'C. PROGRAM KERJA']].map(k => `<h5>${k[1]}</h5>${b.seksi[k[0]].sub.length ? b.seksi[k[0]].sub.map(g => `${g.sub ? `<div class="ls">${E(g.sub)}</div>` : ''}<ol>${g.items.map(i => `<li>${E(i.uraian)}${b.bagian === 'Proyek' ? ' <span class="fx">(' + E(i.lokasi) + ')</span>' : ''} ${i.foto.length ? '<span class="fx">\u00B7 foto ' + E(i.foto.join(', ')) + '</span>' : ''}</li>`).join('')}</ol>`).join('') : '<div class="fx">(tidak ada)</div>'}`).join('')}</div></details></div>`).join('') +
      `<div class="pill ${tot ? 'pill-info' : 'pill-warn'}">${tot ? tot + ' program \u00B7 ' + foto + ' foto \u00B7 perkiraan \u00B1' + est + ' detik' : 'Tidak ada program pada minggu ini'}</div>`;
    if (go) go.disabled = !tot;
  } catch (e) { if ($('#lapPrev')) box.innerHTML = `<div class="err-box">${E(e.message)}</div>`; }
}
function lapExport(btn) {
  const L = Object.assign({}, S.lap), r = S.lapRes || [], foto = r.reduce((n, x) => n + x.foto, 0), tot = r.reduce((n, x) => n + x.total, 0);
  const est = Math.max(10, Math.round(6 + foto * 1.2 + tot * 0.25));
  return act(btn, async () => {
    openModal({ title: 'Menyusun laporan Docs', body: `<div class="exp-prog"><div class="exp-ring"></div><div><b>${E(L.bag === 'Semua' ? 'Tambal Sulam + Proyek' : L.bag)} \u00B7 ${fdate(L.start)} \u2013 ${fdate(addD(L.start, 6))}</b><p class="muted" style="margin:.25rem 0 0">${tot} program, ${foto} foto. Perkiraan \u00B1${est} detik.</p><div class="exp-bar"><span id="expBar"></span></div><p class="muted" id="expTime" style="margin:.35rem 0 0;font-size:12px">0 detik</p></div></div><p class="help mt2">Google Docs menyisipkan foto satu per satu, jadi makin banyak foto makin lama. Jendela ini boleh ditutup; proses tetap berjalan dan tautan muncul setelah selesai.</p>` });
    const t0 = Date.now(), tick = setInterval(() => { const d = Math.round((Date.now() - t0) / 1000), el = $('#expTime'), bar = $('#expBar'); if (el) el.textContent = d + ' detik' + (d > est ? ' \u00B7 sedikit lebih lama dari perkiraan, mohon tunggu' : ''); if (bar) bar.style.width = Math.min(95, Math.round(d / est * 100)) + '%'; }, 1000);
    try {
      const res = await apiM('program.exportWeekly', { start: L.start, bagian: L.bag, foto: L.foto }, false, { timeout: 340000 });
      clearInterval(tick); showExport(res.data, 'Buka Google Docs');
      if (res.data.terpotong) toast(res.message, 'err');
    } catch (e) { clearInterval(tick); closeModal(); throw e; }
  });
}
async function subManage() {
  const list = await api('sub.list'); S.subs = list;
  try { S.subResmi = (await api('pilihan.list')).subTS || []; } catch (e) { S.subResmi = S.subResmi || []; }
  openModal({
    title: 'Kelola sub-bagian', size: 'lg',
    body: `<div class="tools"><button class="btn-x btn-p btn-sm" onclick="subForm()"><i class="bi bi-plus-lg"></i> Tambah sub-bagian</button></div>` + tableHtml('tbSub', [
      { l: 'Bagian', f: r => badge(r.Bagian) }, { l: 'Nama sub-bagian', f: r => `<b>${E(r.Nama)}</b>` }, { l: 'Mandor', k: 'Mandor' }, { l: 'Status', f: r => badge(r.Status) },
      { l: '', f: r => `<div class="actions"><button class="btn-x btn-o btn-sm" onclick="subForm('${r.ID}')"><i class="bi bi-pencil"></i></button>${isSuper() ? `<button class="btn-x btn-d btn-sm" onclick="subDel('${r.ID}')" aria-label="Hapus"><i class="bi bi-trash"></i></button>` : ''}</div>` }
    ], list, { empty: 'Belum ada sub-bagian' }),
    footer: '<button class="btn-x btn-o" data-bs-dismiss="modal">Tutup</button>'
  });
}
function subForm(id) {
  const rec = id ? S.subs.find(x => x.ID === id) : null;
  openForm({
    title: rec ? 'Ubah sub-bagian' : 'Tambah sub-bagian', submit: 'Simpan',
    fields: [{ k: 'Bagian', l: 'Bagian', t: 'select', opts: ['Tambal Sulam', 'Proyek'], req: true }, { k: 'Status', l: 'Status', t: 'select', opts: ['Aktif', 'Nonaktif'] }, { k: 'Nama', l: 'Nama sub-bagian', req: true, full: true, list: S.subResmi || [], help: 'Tambal Sulam: ketik lalu pilih dari daftar resmi (' + (S.subResmi || []).length + ' nama, termasuk Tambal Sulam Pak Sriyanto/Pak Sunarji/Pak Imam CS). Proyek: nama lokasi bebas.' }, { k: 'Mandor', l: 'Mandor', full: true }],
    values: rec || { Bagian: 'Tambal Sulam', Status: 'Aktif' },
    save: async d => { if (rec) d.ID = rec.ID; const r = await apiM('sub.save', d); toast(r.message, 'ok'); await subManage(); }
  });
}
async function subDel(id) {
  if (!(await confirmBox('Hapus sub-bagian ini?', 'Ya, hapus'))) return;
  await act(null, async () => { const r = await apiM('sub.delete', { id: id }); toast(r.message, 'ok'); await subManage(); });
}

/* ── Pilih banyak / edit massal Program Kerja ── */
function psToggleMode(on) {
  S.psel = on ? { ids: {} } : null;
  const b = $('#psBtn'); if (b) { b.classList.toggle('btn-p', !!on); b.classList.toggle('btn-o', !on); b.innerHTML = on ? '<i class="bi bi-x-lg"></i> Selesai memilih' : '<i class="bi bi-check2-square"></i> Pilih banyak'; }
  paintPrograms();
}
const psIds = () => (S.psel ? Object.keys(S.psel.ids) : []).filter(id => S.prog && S.prog.rows.some(x => x.ID === id));
function psFlip(id, on) { if (!S.psel) return; if (on === undefined ? !S.psel.ids[id] : on) S.psel.ids[id] = 1; else delete S.psel.ids[id]; }
function psCardSync() { $$('#progList .kb-card').forEach(c => c.classList.toggle('sel', !!(S.psel && S.psel.ids[c.dataset.id]))); psPaint(); }
function psAllShown(on) { $$('#progList .kb-card').forEach(c => { if (c.dataset.id.indexOf('tmp_') < 0) psFlip(c.dataset.id, on); }); psCardSync(); }
function psPaint() {
  const el = $('#psBar'); if (!el) return;
  const root = $('#progList'); if (root) root.classList.toggle('kb-selmode', !!S.psel);
  if (!S.psel) { el.hidden = true; el.innerHTML = ''; return; }
  const n = psIds().length, shown = $$('#progList .kb-card').filter(c => c.dataset.id.indexOf('tmp_') < 0).length;
  el.hidden = false;
  el.innerHTML = `<b>${n} dipilih</b><button type="button" class="btn-x btn-o btn-sm" onclick="psAllShown(true)"${shown ? '' : ' disabled'}>Pilih semua yang tampil (${shown})</button>${n ? '<button type="button" class="btn-x btn-o btn-sm" onclick="psAllShown(false);S.psel.ids={};psCardSync()">Kosongkan</button>' : ''}<span class="grow"></span><button type="button" class="btn-x btn-p btn-sm" onclick="psEdit()"${n ? '' : ' disabled'}><i class="bi bi-pencil-square"></i> Ubah</button><button type="button" class="btn-x btn-o btn-sm" onclick="psRun('arsip',this)"${n ? '' : ' disabled'}><i class="bi bi-archive"></i> Arsipkan</button><button type="button" class="btn-x btn-d btn-sm" onclick="psRun('hapus',this)"${n ? '' : ' disabled'}><i class="bi bi-trash"></i> Hapus</button>`;
}
function psDropRows(ids) {
  const set = {}; ids.forEach(i => { set[i] = 1; });
  if (S.prog) S.prog.rows = S.prog.rows.filter(x => !set[x.ID]);
  dcPatch('program.list', {}, d => { d.rows = d.rows.filter(x => !set[x.ID]); });
  if (S.psel) ids.forEach(i => { delete S.psel.ids[i]; });
}
function psPutRows(rows) {
  (rows || []).forEach(rec => { const i = S.prog.rows.findIndex(x => x.ID === rec.ID); if (i >= 0) S.prog.rows[i] = rec; });
  dcPatch('program.list', {}, d => { (rows || []).forEach(rec => { const i = d.rows.findIndex(x => x.ID === rec.ID); if (i >= 0) d.rows[i] = rec; }); });
}
async function psRun(aksi, btn) {
  const ids = psIds(); if (!ids.length) return;
  const msg = aksi === 'hapus'
    ? `Hapus <b>${ids.length} program</b> sekaligus? Data program terhapus permanen (foto di Drive tidak ikut terhapus).<br><span class="muted">Bila ingin bisa dikembalikan, pakai <b>Arsipkan</b>.</span>`
    : `Arsipkan <b>${ids.length} program</b>? Program beserta fotonya dipindah ke <b>Arsip</b> dan bisa dikembalikan kapan saja.`;
  if (!(await confirmBox(msg, aksi === 'hapus' ? 'Ya, hapus ' + ids.length : 'Ya, arsipkan ' + ids.length))) return;
  await act(btn, async () => {
    const r = await apiM('program.massal', { ids: ids, aksi: aksi }, false, { timeout: 200000 });
    psDropRows(ids); paintPrograms(); toast(r.message, 'ok');
  });
}
function psEdit() {
  const ids = psIds(); if (!ids.length) return;
  const rows = ids.map(id => S.prog.rows.find(x => x.ID === id)).filter(Boolean);
  S.psEditIds = rows.map(x => x.ID);
  openModal({
    title: 'Ubah ' + rows.length + ' program sekaligus', size: 'lg',
    body: `<p class="help" style="margin-top:0">Isian yang dibiarkan <b>tetap</b>/kosong tidak mengubah apa pun. Perubahan berlaku untuk semua program yang dipilih.</p>
      <div class="form-grid" id="psForm">
        <div><label class="lbl" for="psSt">Pindah ke kolom</label><select class="inp" id="psSt"><option value="">— tetap —</option>${KOL.map(c => `<option value="${c[0]}">${E(c[1])}</option>`).join('')}</select></div>
        <div><label class="lbl" for="psSub">Pindah sub-bagian</label><select class="inp" id="psSub"><option value="">— tetap —</option>${subOpts(S.prog.sub || []).map(o => `<option value="${E(o.v)}">${E(o.l)}</option>`).join('')}</select></div>
        <div><label class="lbl" for="psPj">Nama pekerja</label><input class="inp" id="psPj" maxlength="120" placeholder="kosong = tetap · isi - untuk mengosongkan"></div>
        <div><label class="lbl" for="psTg">Tanggal mulai</label><input class="inp" type="date" id="psTg"></div>
        <div><label class="lbl" for="psDari">Ganti kata di nama program</label><input class="inp" id="psDari" maxlength="100" placeholder="Kata lama, mis. kran"></div>
        <div><label class="lbl" for="psKe">menjadi</label><input class="inp" id="psKe" maxlength="100" placeholder="Kata baru, mis. keran (kosong = hapus kata)"></div>
      </div>
      <div class="lbl mt2">Nama program (bisa diubah satu per satu)</div>
      <div class="ps-names">${rows.map((p, i) => `<div class="ps-nm"><span class="muted">${i + 1}.</span><input class="inp" maxlength="200" data-psn="${E(p.ID)}" value="${E(p.Uraian || '')}" aria-label="Nama program ${i + 1}"><small>${E(p.SubBagian || '')} · ${E(KOL_LBL[p.Status] || p.Status)}</small></div>`).join('')}</div>`,
    footer: `<button class="btn-x btn-o" data-bs-dismiss="modal">Batal</button><button class="btn-x btn-p" onclick="psEditSave(this)"><i class="bi bi-check2"></i> Simpan perubahan</button>`
  });
}
function psEditSave(btn) {
  const ids = S.psEditIds || [], set = {}, nama = {};
  const v = id => (($('#' + id) || {}).value || '').trim();
  if (v('psSt')) set.Status = v('psSt'); if (v('psSub')) set.SubBagianID = v('psSub'); if (v('psPj')) set.PenanggungJawab = v('psPj'); if (v('psTg')) set.Tanggal = v('psTg');
  $$('[data-psn]').forEach(inp => { const p = S.prog.rows.find(x => x.ID === inp.dataset.psn); if (p && inp.value.trim() !== String(p.Uraian || '')) nama[p.ID] = inp.value.trim(); });
  const dari = ($('#psDari') || {}).value || '', ke = ($('#psKe') || {}).value || '';
  if (!Object.keys(set).length && !Object.keys(nama).length && !dari) return toast('Belum ada yang diubah.', 'err');
  return act(btn, async () => {
    const r = await apiM('program.massal', { ids: ids, aksi: 'ubah', set: set, nama: nama, ganti: dari ? { dari: dari, ke: ke } : null });
    psPutRows(r.data.rows); closeModal(); paintPrograms(); toast(r.message, 'ok');
  });
}

/* ── Arsip program ── */
async function arsipOpen() {
  openModal({ title: 'Arsip program kerja', size: 'xl', body: `<p class="help" style="margin-top:0">Program yang diarsipkan (lewat impor mingguan atau edit massal) beserta fotonya. Centang lalu tekan <b>Kembalikan</b> untuk memasukkannya lagi ke Program Kerja.</p><div class="search mb2"><i class="bi bi-search"></i><input class="inp" id="arQ" type="search" placeholder="Cari nama program, sub-bagian…" oninput="arsipPaint()"></div><div id="arList"><div class="muted"><span class="spin-sm"></span> Memuat arsip…</div></div>`, footer: `<button class="btn-x btn-o" data-bs-dismiss="modal">Tutup</button><button class="btn-x btn-p" id="arGo" disabled onclick="arsipPulih(this)"><i class="bi bi-arrow-counterclockwise"></i> Kembalikan</button>` });
  try { S.arsip = { rows: (await apiM('program.arsip', {}, true)).data || [], pick: {} }; arsipPaint(); }
  catch (e) { const b = $('#arList'); if (b) b.innerHTML = `<div class="err-box">${E(e.message)}</div>`; }
}
function arsipPaint() {
  const box = $('#arList'); if (!box || !S.arsip) return;
  const rows = arsipShown();
  const n = Object.keys(S.arsip.pick).length, go = $('#arGo');
  if (go) { go.disabled = !n; go.innerHTML = `<i class="bi bi-arrow-counterclockwise"></i> Kembalikan${n ? ' ' + n : ''}`; }
  box.innerHTML = rows.length ? `<div class="tbl-wrap"><table class="tbl tbl-slim"><thead><tr><th style="width:34px"><input type="checkbox" class="check" aria-label="Pilih semua" ${rows.every(r => S.arsip.pick[r.ID]) ? 'checked ' : ''}onchange="arsipPickAll(this.checked)"></th><th>Program</th><th>Bagian · sub-bagian</th><th>Kolom</th><th>Foto</th><th>Diarsipkan</th></tr></thead><tbody>${rows.map(r => { const f = ['FotoBefore', 'FotoDuring', 'FotoAfter'].filter(k => r[k]).length; return `<tr><td><input type="checkbox" class="check" ${S.arsip.pick[r.ID] ? 'checked' : ''} onchange="if(this.checked)S.arsip.pick['${E(r.ID)}']=1;else delete S.arsip.pick['${E(r.ID)}'];arsipPaint()" aria-label="Pilih"></td><td><b>${E(r.Uraian || '-')}</b>${r.PenanggungJawab ? `<span class="sub">${E(r.PenanggungJawab)}</span>` : ''}</td><td>${E(r.Bagian)} · ${E(r.SubBagian || '')}</td><td>${E(KOL_LBL[r.Status] || r.Status)}</td><td>${f ? f + '/3' : '–'}</td><td>${E(String(r.DiarsipkanPada || '').slice(0, 16))}<span class="sub">${E(r.AlasanArsip || '')}</span></td></tr>`; }).join('')}</tbody></table></div>` : emptyBox(S.arsip.rows.length ? 'Tidak ada yang cocok' : 'Arsip masih kosong');
}
function arsipShown() { const q = (($('#arQ') || {}).value || '').trim().toLowerCase(); return S.arsip.rows.filter(r => !q || rowText(r).indexOf(q) >= 0); }
function arsipPickAll(on) { arsipShown().forEach(r => { if (on) S.arsip.pick[r.ID] = 1; else delete S.arsip.pick[r.ID]; }); arsipPaint(); }
function arsipPulih(btn) {
  const ids = Object.keys((S.arsip || {}).pick || {}); if (!ids.length) return;
  return act(btn, async () => {
    const r = await apiM('program.pulih', { ids: ids });
    toast(r.message, 'ok'); closeModal();
    if (AppState.page === 'program') navigateTo('program', { force: true });
  });
}

/* ── Cetak lembar Program Kerja per sub-bagian (F4 potret, garis potong) ── */
function lembarRows(bag, proses) { return ((S.prog && S.prog.rows) || []).filter(p => p.Bagian === bag && (p.Status === 'Direncanakan' || (proses && p.Status === 'Berjalan'))); }
function lembarOpen() {
  S.lbr = S.lbr || { bag: 'Tambal Sulam', proses: false, off: {} };
  openModal({ title: 'Cetak lembar program per sub-bagian', size: 'lg', body: `<p class="help" style="margin-top:0">Kertas <b>F4 potret</b>. Setiap sub-bagian dicetak dalam kotak sendiri dengan <b>garis potong ✂</b>, untuk digunting lalu dibagikan ke pekerja masing-masing. Isinya hanya <b>Program Kerja</b> (tanpa Proses &amp; Hasil Usaha).</p>
    <div class="row-f gap1 wrap mb2"><div class="seg-b" role="group" aria-label="Bagian">${['Tambal Sulam', 'Proyek'].map(b => `<button type="button" data-lb="${b}" class="${S.lbr.bag === b ? 'on' : ''}" onclick="S.lbr.bag='${b}';$$('[data-lb]').forEach(x=>x.classList.toggle('on',x.dataset.lb==='${b}'));lembarList()">${b}</button>`).join('')}</div>
    <label class="row-f gap1" style="cursor:pointer;font-size:13.5px"><input type="checkbox" class="check" ${S.lbr.proses ? 'checked' : ''} onchange="S.lbr.proses=this.checked;lembarList()"> Sertakan juga yang sedang Proses</label></div>
    <div id="lbrList"></div>`, footer: `<button class="btn-x btn-o" data-bs-dismiss="modal">Batal</button><button class="btn-x btn-p" id="lbrGo" onclick="lembarPrint()"><i class="bi bi-printer"></i> Cetak</button>` });
  lembarList();
}
function lembarGroups() {
  const L = S.lbr, g = {}; lembarRows(L.bag, L.proses).forEach(p => { const k = p.SubBagian || '(Tanpa sub-bagian)'; (g[k] = g[k] || []).push(p); });
  return Object.keys(g).sort(L.bag === 'Tambal Sulam' ? subCmp : (a, b) => a.localeCompare(b)).map(k => ({ sub: k, rows: g[k].slice().sort((a, b) => String(a.Tanggal).localeCompare(String(b.Tanggal)) || String(a.Uraian).localeCompare(String(b.Uraian))) }));
}
function lembarList() {
  const box = $('#lbrList'); if (!box) return;
  const gs = lembarGroups(), L = S.lbr, on = gs.filter(x => !L.off[L.bag + '|' + x.sub]);
  box.innerHTML = gs.length ? `<div class="lbr-subs">${gs.map(x => `<label class="lbr-sub"><input type="checkbox" class="check" ${L.off[L.bag + '|' + x.sub] ? '' : 'checked'} onchange="if(this.checked)delete S.lbr.off[S.lbr.bag+'|'+this.dataset.s];else S.lbr.off[S.lbr.bag+'|'+this.dataset.s]=1;lembarList()" data-s="${E(x.sub)}"><b>${E(x.sub)}</b><span class="pill">${x.rows.length} program</span></label>`).join('')}</div><p class="help">${on.length} lembar · ${on.reduce((n, x) => n + x.rows.length, 0)} program akan dicetak.</p>` : emptyBox('Belum ada Program Kerja di ' + L.bag);
  const go = $('#lbrGo'); if (go) go.disabled = !on.length;
}
function lembarPrint() {
  const L = S.lbr, gs = lembarGroups().filter(x => !L.off[L.bag + '|' + x.sub]); if (!gs.length) return;
  const rg = progRange('ini', L.bag, S.prog.minggu), sub = S.prog.sub || [];
  const mandor = n => { const x = sub.find(z => z.Bagian === L.bag && z.Nama === n); return x && x.Mandor ? x.Mandor : ''; };
  const sec = g => { const md = mandor(g.sub); return `<section class="sec"><div class="hd"><div><div class="k">PROGRAM KERJA · ${E(L.bag.toUpperCase())}</div><h1>${E(g.sub)}</h1></div><div class="r"><b>${E(rg.label)}</b>${md ? `<span>Mandor: ${E(md)}</span>` : ''}<span>${g.rows.length} program</span></div></div>
    <table><thead><tr><th class="n">No</th><th>Program kerja</th><th class="pj">Pekerja</th><th class="ck">Selesai</th><th class="kt">Keterangan</th></tr></thead><tbody>${g.rows.map((p, i) => `<tr><td class="n">${i + 1}</td><td>${E(p.Uraian || '-')}${p.Status === 'Berjalan' ? ' <i>(proses)</i>' : ''}</td><td class="pj">${E(p.PenanggungJawab || '')}</td><td class="ck"><span class="box"></span></td><td class="kt"></td></tr>`).join('')}</tbody></table></section>`; };
  const css = '@page{size:215mm 330mm;margin:9mm 11mm}*{box-sizing:border-box;margin:0;padding:0}body{font-family:Arial,"Segoe UI",sans-serif;color:#15201a;font-size:10pt}.sec{break-inside:avoid;page-break-inside:avoid;padding:5mm 1mm 4mm}.hd{display:flex;justify-content:space-between;align-items:flex-end;gap:10px;border-bottom:2px solid #1f6f43;padding-bottom:3px;margin-bottom:4px}.k{font-size:7.5pt;font-weight:700;letter-spacing:.08em;color:#1f6f43}h1{font-size:15pt;line-height:1.15}.r{text-align:right;font-size:8.5pt;display:flex;flex-direction:column;gap:1px}.r b{font-size:9pt}table{width:100%;border-collapse:collapse}th,td{border:1px solid #9aa59f;padding:3px 5px;vertical-align:top;text-align:left}th{background:#e8f1ec;font-size:8.5pt}.n{width:7mm;text-align:center}.pj{width:38mm}.ck{width:14mm;text-align:center}.kt{width:34mm}.box{display:inline-block;width:11px;height:11px;border:1.3px solid #333;border-radius:2px;margin-top:1px}i{color:#666;font-size:8.5pt}.cut{position:relative;border-top:1.4px dashed #555;margin:0 -4mm;height:0;break-after:avoid;page-break-after:avoid}.cut span{position:absolute;left:8mm;top:-8px;background:#fff;padding:0 4px;font-size:10pt;color:#444}.cut em{position:absolute;right:8mm;top:-6px;background:#fff;padding:0 4px;font-size:7pt;color:#777;font-style:normal}.ft{font-size:7pt;color:#888;text-align:right;margin-top:3mm}';
  const cut = '<div class="cut"><span>✂</span><em>potong di sini</em></div>';
  const html = `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Lembar Program ${E(L.bag)} ${E(todayStr())}</title><style>${css}</style></head><body>${cut}${gs.map(g => sec(g) + cut).join('')}<div class="ft">Dicetak dari SIMOP ${E(fdate(todayStr()))}</div><script>setTimeout(function(){window.print()},300)<\/script></body></html>`;
  const w = window.open('', '_blank');
  if (!w) return toast('Jendela cetak diblokir browser. Izinkan pop-up untuk situs ini, lalu coba lagi.', 'err');
  w.document.open(); w.document.write(html); w.document.close();
}

function periodeRange(p) {
  const t = todayStr(), st = cycStart(t);
  if (p === 'lalu') return { from: addD(st, -7), to: addD(st, -1) };
  if (p === '30') return { from: addD(t, -30), to: t };
  if (p === 'semua') return {};
  return { from: st, to: addD(st, 6) };
}
const periodeSel = (id, cur, fn) => `<select class="inp" id="${id}" style="width:auto" onchange="${fn}" aria-label="Periode"><option value="siklus"${cur === 'siklus' ? ' selected' : ''}>Siklus ini (Kamis\u2013Rabu)</option><option value="lalu"${cur === 'lalu' ? ' selected' : ''}>Siklus lalu</option><option value="30"${cur === '30' ? ' selected' : ''}>30 hari terakhir</option><option value="semua"${cur === 'semua' ? ' selected' : ''}>Semua</option></select>`;

PAGES.material = async function (o) {
  const tab = (o && o.tab) || (S.mat && S.mat.tab) || 'pesanan', per = (o && o.per) || (S.mat && S.mat.per) || 'siklus';
  const [rows, kat] = await Promise.all([api('material.list', periodeRange(per)), api('katalog.list')]);
  S.mat = { tab: tab, per: per, rows: rows, kat: kat.rows, owners: kat.owners, st: '' };
  return `<div class="page-head"><div><h1>Pemesanan material</h1><p>${isStaff() ? 'Pesan material ke Toko KUK dan pantau statusnya dari proses hingga terkirim.' : 'Proses pesanan masuk dari pengurus: perbarui status, nama pengirim, dan foto bukti barang tiba.'}</p></div>${isStaff() ? `<button class="btn-x btn-g" onclick="orderForm()"><i class="bi bi-cart-plus"></i> Pesan ke Toko KUK</button>` : ''}</div>
  <section class="card-x"><div class="tabs-x" role="tablist"><button class="tab-x ${tab === 'pesanan' ? 'on' : ''}" role="tab" onclick="navigateTo('material',{tab:'pesanan'})">Pesanan</button><button class="tab-x ${tab === 'katalog' ? 'on' : ''}" role="tab" onclick="navigateTo('material',{tab:'katalog'})">Katalog toko</button></div>
  ${tab === 'pesanan' ? matPesananHtml() : matKatalogHtml()}</section>`;
};
function matPesananHtml() {
  const s = S.mat;
  return `<div class="tools"><div class="search"><i class="bi bi-search"></i><input class="inp" id="q_mat" type="search" placeholder="Cari nota, material, tujuan\u2026" aria-label="Cari pesanan" oninput="paintMat()"></div>
    <select class="inp" id="matSt" style="width:auto" onchange="paintMat()" aria-label="Filter status"><option value="">Semua status</option><option>Proses</option><option>Terkirim</option><option>Ditolak</option></select>
    ${periodeSel('matPer', s.per, "navigateTo('material',{per:this.value})")}</div><div id="matTbl">${matTblHtml()}</div>`;
}
function matTblHtml() {
  const s = S.mat, st = ($('#matSt') || {}).value || '', q = (($('#q_mat') || {}).value || '').trim().toLowerCase(), sf = isStaff();
  const rows = s.rows.filter(r => (!st || r.StatusKirim === st) && (!q || rowText(r).indexOf(q) >= 0));
  const cols = [
    { l: 'Nama barang', c: 'c-nm', f: r => `<b>${E(r.Material)}</b><span class="sub">${fdate(r.Tanggal)} \u00B7 ${E(r.Tujuan)}</span>` },
    { l: 'Jml', n: 1, c: 'c-jml', f: r => `${num(r.Jumlah)}<span class="only-xs muted"> ${E(r.Satuan || '')}</span>` },
    { l: 'Satuan', c: 'c-sat', f: r => E(r.Satuan || '\u2013') },
    { l: 'Harga satuan', n: 1, c: 'c-hrg', f: r => Rp(r.HargaSatuan) },
    { l: 'Total', n: 1, c: 'c-tot', f: r => `<b>${Rp(r.Total)}</b>` },
    { l: 'Pengiriman', c: 'c-st', f: r => `${badge(r.StatusKirim)}${r.StatusBayar === 'Telah Dibayar' ? ' <span class="pill pill-ok">Lunas</span>' : ''}${r.NamaPengirim ? `<span class="sub">${E(r.NamaPengirim)}</span>` : ''}` },
    { l: '', c: 'c-act', f: r => `<div class="actions">${r.BuktiKirimURL ? `<button class="btn-x btn-o btn-sm" data-preview="${E(r.BuktiKirimURL)}" data-title="Bukti kirim ${E(r.NoNota)}" aria-label="Lihat bukti kirim"><i class="bi bi-image"></i></button>` : ''}<button class="btn-x btn-o btn-sm" onclick="matStatus('${r.ID}')"><i class="bi bi-truck"></i><span class="hide-m">Status</span></button>${r.StatusBayar !== 'Telah Dibayar' ? `<button class="btn-x btn-o btn-sm" onclick="matEdit('${r.ID}')" aria-label="Ubah pesanan"><i class="bi bi-pencil"></i></button>` : ''}${sf ? `<button class="btn-x btn-d btn-sm" onclick="matDel('${r.ID}')" aria-label="Hapus pesanan"><i class="bi bi-trash"></i></button>` : ''}</div>` }
  ];
  return ['Tambal Sulam', 'Proyek'].map(b => {
    const list = rows.filter(r => r.Bagian === b);
    return `<div class="grp grp-${b === 'Tambal Sulam' ? 'ts' : 'pr'}"><div class="grp-h">PEMESANAN ${E(b.toUpperCase())}<span class="pill">${list.length} item</span></div><div class="grp-b">${tableHtml('tb_mat_' + b.replace(/\s/g, ''), cols, list, { cls: 'nostk tbl-slim tbl-mat', empty: 'Belum ada pesanan ' + b + ' pada periode ini' })}</div></div>`;
  }).join('');
}
function paintMat() { $('#matTbl').innerHTML = matTblHtml(); }
function matStatus(id) {
  const m = S.mat.rows.find(x => x.ID === id) || (S.bayar && S.bayar.rows.find(x => x.ID === id)); S.photo = {};
  openForm({
    title: 'Ubah status pengiriman \u00B7 #' + m.NoNota, submit: 'Simpan status',
    fields: [
      { k: 'status', l: 'Status pengiriman', t: 'select', opts: ['Proses', 'Terkirim', 'Ditolak'], full: true }, { k: 'pengirim', l: 'Nama pengirim / driver', full: true, help: 'Wajib jika status Terkirim.' },
      { k: 'foto', t: 'html', html: photoCtl('kirimFoto', 'Foto bukti barang tiba' + (m.BuktiKirimURL ? ' (sudah ada, unggah baru untuk mengganti)' : ' (opsional)')) }
    ],
    values: { status: m.StatusKirim, pengirim: m.NamaPengirim },
    save: async d => {
      const ph = (S.photo || {}).kirimFoto, sbm = sbAktif('material');
      const r = sbm ? await apiM('material.status', Object.assign({ id: id, status: d.status, pengirim: d.pengirim }, d.status === 'Terkirim' ? await matFoto('kirim', m, ph) : {}))
        : await apiM('material.status', { id: id, status: d.status, pengirim: d.pengirim, data: ph ? ph.data : '', mime: ph ? ph.mime : '' });
      if (sbm && d.status === 'Terkirim' && m.StatusKirim !== 'Terkirim') matNotif({ jenis: 'tiba', id: id });
      toast(r.message, 'ok'); closeModal(); navigateTo(AppState.page);
    }
  });
}
function matEdit(id) {
  const m = (S.mat && S.mat.rows.find(x => x.ID === id)) || (S.bayar && S.bayar.rows.find(x => x.ID === id));
  const kc = dcPeek('katalog.list', {});
  S.orderKat = kc ? kc.rows : [];
  dcFresh('katalog.list', {}, d => { S.orderKat = d.rows; const i = $('#meBox .ol-nm'); if (i && !i.dataset.touched) ordPick(i); });
  openModal({
    title: 'Ubah pesanan · #' + m.NoNota, size: 'lg',
    body: `<div class="help">Ketik atau pilih nama barang dari katalog: satuan dan harga terisi otomatis. Bila barang belum ada di katalog (atau belum ada harganya), isi sendiri.</div><div id="meBox"><div id="ordLines" class="mt1"></div></div><div class="fw7 num mt1 tr" id="ordEst"></div>`,
    footer: `<button class="btn-x btn-o" data-bs-dismiss="modal">Batal</button><button class="btn-x btn-p" id="mSave">Simpan</button>`
  });
  addOrderLine();
  const l = $('#meBox .ord-line'), g = c => l.querySelector(c);
  g('.icon-btn').remove();
  g('.ol-nm').value = m.Material; g('.ol-qty').value = m.Jumlah; g('.ol-sat').value = m.Satuan; g('.ol-hg').value = Number(m.HargaSatuan) || 0;
  ordPick(g('.ol-nm'));
  g('.ol-nm').addEventListener('input', e => { e.target.dataset.touched = '1'; });
  $('#mSave').onclick = e => act(e.currentTarget, async () => {
    const nm = g('.ol-nm').value.trim(), q = Number(g('.ol-qty').value), sat = g('.ol-sat').value.trim(), h = g('.ol-hg').value;
    if (!nm) { g('.ol-nm').focus(); throw new Error('Isi nama barang.'); }
    if (!(q > 0)) { g('.ol-qty').focus(); throw new Error('Isi jumlah lebih dari 0.'); }
    if (!sat) { g('.ol-sat').focus(); throw new Error('Isi satuan.'); }
    if (Number(h) < 0) { g('.ol-hg').focus(); throw new Error('Harga tidak boleh negatif.'); }
    const r = await apiM('material.edit', { id: id, material: nm, jumlah: q, satuan: sat, harga: Number(h) || 0 });
    toast(r.message, 'ok'); closeModal(); navigateTo(AppState.page);
  });
}
async function matDel(id) {
  if (!(await confirmBox('Hapus pesanan ini? Tindakan tercatat di audit dan tidak dapat dibatalkan.', 'Ya, hapus'))) return;
  await act(null, async () => { const r = await apiM('material.delete', { id: id }); toast(r.message, 'ok'); navigateTo(AppState.page); });
}
const DD = {
  kat: () => (S.orderKat || []).map(k => ({ v: k.Material, s: k.Satuan + ' · ' + (Number(k.Harga) > 0 ? Rp(k.Harga) : 'belum ada harga') })),
  prog: () => ordProgs()
};
function ddShow(inp, q) {
  const box = inp.parentElement.querySelector('.dd-list'); if (!box) return;
  const k = String(q || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
  const all = DD[inp.dataset.dd]().filter(o => k.every(w => String(o.v).toLowerCase().indexOf(w) >= 0)), show = all.slice(0, 60);
  box.innerHTML = show.map(o => `<button type="button" tabindex="-1" data-v="${E(o.v)}"><b>${E(o.v)}</b><small>${E(o.s)}</small></button>`).join('') + (all.length > show.length ? `<div class="dd-more">${all.length - show.length} lainnya — ketik untuk mencari</div>` : '');
  box.hidden = !show.length;
}
document.addEventListener('focusin', e => { if (e.target.dataset && e.target.dataset.dd) { ddShow(e.target, ''); e.target.select(); } });
document.addEventListener('input', e => { if (e.target.dataset && e.target.dataset.dd) ddShow(e.target, e.target.value); });
document.addEventListener('focusout', e => { if (e.target.dataset && e.target.dataset.dd) { const b = e.target.parentElement.querySelector('.dd-list'); if (b) b.hidden = true; } });
document.addEventListener('mousedown', e => { if (e.target.closest && e.target.closest('.dd-list')) e.preventDefault(); });
document.addEventListener('click', e => {
  const o = e.target.closest && e.target.closest('.dd-list button'); if (!o) return;
  const box = o.parentElement, inp = box.parentElement.querySelector('[data-dd]');
  inp.value = o.dataset.v; inp.dispatchEvent(new Event('input', { bubbles: true })); box.hidden = true; inp.blur();
});
const ORD_LAIN = '__lain';
function ordSubs(bag) {
  const d = S.orderProg || { rows: [], sub: [], urutSub: [] }, out = bag === 'Tambal Sulam' ? (d.urutSub || []).slice() : [];
  (d.sub || []).concat((d.rows || []).filter(x => x.Status !== 'Selesai').map(x => ({ Bagian: x.Bagian, Nama: x.SubBagian }))).filter(x => x.Bagian === bag && x.Nama).map(x => x.Nama).sort().forEach(n => { if (out.indexOf(n) < 0) out.push(n); });
  return out;
}
function ordSub() { const v = ($('#ordSub') || {}).value || ''; return v === ORD_LAIN ? $('#ordTuj').value.trim() : v; }
function ordProgs() {
  const bag = ($('#ordBag') || {}).value, sb = ordSub().toLowerCase();
  const lb = { Direncanakan: 'Program Kerja', Berjalan: 'Proses' };
  return ((S.orderProg || {}).rows || []).filter(x => x.Status !== 'Selesai' && x.Bagian === bag && String(x.SubBagian || '').toLowerCase() === sb)
    .sort((a, b) => (a.Status === 'Berjalan' ? 0 : 1) - (b.Status === 'Berjalan' ? 0 : 1)).map(x => ({ v: x.Uraian, s: lb[x.Status] || x.Status }));
}
function ordSubPaint() {
  const el = $('#ordSub'); if (!el) return;
  const cur = el.value, L = ordSubs($('#ordBag').value);
  el.innerHTML = '<option value="">Pilih sub-bagian…</option>' + L.map(n => `<option value="${E(n)}">${E(n)}</option>`).join('') + `<option value="${ORD_LAIN}">Lainnya (tulis sendiri)</option>`;
  el.value = cur === ORD_LAIN || L.indexOf(cur) >= 0 ? cur : '';
  ordSubChange();
}
function ordSubChange(baru) {
  if (baru) $('#ordProg').value = '';
  $('#ordTuj').hidden = $('#ordSub').value !== ORD_LAIN;
  const n = ordSub() ? ordProgs().length : 0;
  $('#ordPInfo').textContent = !ordSub() ? 'Pilih sub-bagian dulu, daftar programnya akan muncul.' : n ? n + ' program belum selesai. Ketuk kolom untuk memilih, atau tulis sendiri.' : 'Tidak ada program yang belum selesai di sub-bagian ini. Boleh ditulis sendiri atau dikosongkan.';
}
async function orderForm() {
  const kc = dcPeek('katalog.list', {});
  S.orderKat = kc ? kc.rows : [];
  dcFresh('katalog.list', {}, d => {
    S.orderKat = d.rows;
    if (!d.rows.length && $('#ordSub')) toast('Katalog toko masih kosong. Ketik nama barang, satuan, dan harga secara manual.', '');
  });
  S.orderProg = dcPeek('program.list', {});
  dcFresh('program.list', {}, d => { S.orderProg = d; ordSubPaint(); });
  if (kc && !kc.rows.length) toast('Katalog toko masih kosong. Ketik nama barang, satuan, dan harga secara manual.', '');
  openModal({
    title: 'Pesan material ke Toko KUK', size: 'lg',
    body: `<div class="form-grid"><div><label class="lbl" for="ordBag">Bagian <span style="color:#dc2626">*</span></label><select class="inp" id="ordBag" onchange="$('#ordProg').value='';ordSubPaint()"><option>Tambal Sulam</option><option>Proyek</option></select></div><div><label class="lbl" for="ordSub">Sub-bagian <span style="color:#dc2626">*</span></label><select class="inp" id="ordSub" onchange="ordSubChange(true)"></select><input class="inp mt1" id="ordTuj" placeholder="Mis. Rusunawa Asatidz Lt. 2" aria-label="Tulis sub-bagian / lokasi" maxlength="100" oninput="ordSubChange()" hidden></div>
      <div class="full"><label class="lbl" for="ordProg">Program</label><input class="inp" id="ordProg" data-dd="prog" placeholder="Pilih atau tulis nama program\u2026" maxlength="180" autocomplete="off"><div class="dd-list" hidden></div><div class="help" id="ordPInfo"></div></div></div>
      <div class="mt2 fw6">Daftar material</div><div class="help">Ketik nama barang untuk mencari di katalog. Satuan dan harga mengikuti katalog; jika barang belum ada di katalog, isi satuan dan harganya sendiri.</div>
      <div id="ordLines" class="mt1"></div>
      <div class="row-f between wrap gap1 mt1"><button class="btn-x btn-o btn-sm" onclick="addOrderLine()"><i class="bi bi-plus-lg"></i> Tambah baris</button><div class="fw7 num" id="ordEst">Perkiraan total: Rp 0</div></div>`,
    footer: `<button class="btn-x btn-o" data-bs-dismiss="modal">Batal</button><button class="btn-x btn-g" id="ordGo" onclick="submitOrder(this)"><i class="bi bi-send"></i> Kirim pesanan</button>`
  });
  ordSubPaint();
  addOrderLine();
}
function addOrderLine() {
  $('#ordLines').insertAdjacentHTML('beforeend', `<div class="li ord-line wrap" style="align-items:flex-end;gap:.5rem">
    <div class="grow" style="min-width:200px"><label class="lbl">Nama barang</label><input class="inp ol-nm" data-dd="kat" placeholder="Ketik untuk mencari\u2026" autocomplete="off" oninput="ordPick(this)"><div class="dd-list" hidden></div></div>
    <div style="width:90px"><label class="lbl">Jumlah</label><input type="number" min="0.01" step="any" class="inp ol-qty" oninput="ordEst()" inputmode="decimal"></div>
    <div style="width:100px"><label class="lbl">Satuan</label><input class="inp ol-sat" placeholder="\u2013"></div>
    <div style="width:130px"><label class="lbl">Harga satuan</label><input type="number" min="0" class="inp ol-hg" placeholder="0" oninput="ordEst()"></div>
    <button type="button" class="icon-btn" onclick="this.closest('.ord-line').remove();ordEst()" aria-label="Hapus baris"><i class="bi bi-x-lg"></i></button>
    <div class="ol-info help" style="width:100%;margin:0"></div></div>`);
}
function ordPick(inp) {
  const l = inp.closest('.ord-line'), nm = inp.value.trim().toLowerCase();
  const k = S.orderKat.find(x => String(x.Material).toLowerCase() === nm);
  const sat = l.querySelector('.ol-sat'), hg = l.querySelector('.ol-hg'), info = l.querySelector('.ol-info');
  if (k) {
    const ada = Number(k.Harga) > 0, ganti = l.dataset.kid && l.dataset.kid !== k.ID;
    l.dataset.kid = k.ID; sat.value = k.Satuan; sat.readOnly = true; hg.readOnly = ada;
    if (ada) hg.value = k.Harga; else if (ganti) hg.value = '';
    info.innerHTML = '<span class="pill pill-ok">Dari katalog</span>' + (ada ? '' : ' Harga belum ada di katalog \u2014 isi sendiri.');
  } else {
    if (l.dataset.kid) { sat.value = ''; hg.value = ''; }
    delete l.dataset.kid; sat.readOnly = hg.readOnly = false;
    info.textContent = nm ? 'Barang belum ada di katalog \u2014 isi satuan dan harga secara manual.' : '';
  }
  ordEst();
}
function ordEst() {
  let t = 0;
  $$('.ord-line').forEach(l => { t += (Number(l.querySelector('.ol-qty').value) || 0) * (Number(l.querySelector('.ol-hg').value) || 0); });
  $('#ordEst').textContent = 'Perkiraan total: ' + Rp(t);
}
function submitOrder(btn) {
  return act(btn, async () => {
    const bag = $('#ordBag').value, sb = ordSub(), pg = $('#ordProg').value.trim(), tuj = sb + (pg ? ' \u00B7 ' + pg : '');
    if (!sb) { ($('#ordSub').value === ORD_LAIN ? $('#ordTuj') : $('#ordSub')).focus(); throw new Error('Pilih sub-bagian tujuan.'); }
    const items = [];
    $$('.ord-line').forEach((l, i) => {
      const nm = l.querySelector('.ol-nm').value.trim(), q = Number(l.querySelector('.ol-qty').value);
      if (!nm) throw new Error('Isi nama barang pada baris ' + (i + 1) + '.');
      if (!(q > 0)) throw new Error('Isi jumlah > 0 pada baris ' + (i + 1) + '.');
      if (l.dataset.kid) items.push({ katalogId: l.dataset.kid, jumlah: q, harga: Number(l.querySelector('.ol-hg').value) || 0 });
      else {
        const sat = l.querySelector('.ol-sat').value.trim();
        if (!sat) throw new Error('Isi satuan pada baris ' + (i + 1) + '.');
        items.push({ material: nm, satuan: sat, harga: Number(l.querySelector('.ol-hg').value) || 0, jumlah: q });
      }
    });
    if (!items.length) throw new Error('Tambahkan minimal satu material.');
    const r = await apiM('material.order', { Bagian: bag, Tujuan: tuj, items: items });
    if (sbAktif('material')) matNotif({ jenis: 'order', nota: r.data });
    toast(r.message + ' Nota: ' + r.data.join(', '), 'ok'); closeModal();
    if (AppState.page === 'material' || AppState.page === 'dashboard') navigateTo(AppState.page);
  });
}
function matKatalogHtml() {
  const s = S.mat, own = r => isStaff() || r.PemilikToko === AppState.user.username;
  return `<div class="tools">${searchBox('q_kat', 'tb_kat', 'Cari item katalog\u2026')}<span class="grow"></span><button class="btn-x btn-o btn-sm" onclick="importOpen('katalog')"><i class="bi bi-file-earmark-spreadsheet"></i> Impor Excel</button><button class="btn-x btn-p btn-sm" onclick="katForm()"><i class="bi bi-plus-lg"></i> Tambah item</button></div>` +
    tableHtml('tb_kat', [
      { l: 'Material', f: r => `<b>${E(r.Material)}</b>` }, { l: 'Satuan', k: 'Satuan' }, { l: 'Harga', n: 1, f: r => `<b>${Rp(r.Harga)}</b>` }, { l: 'Pemilik toko', k: 'PemilikToko' }, { l: 'Diperbarui', f: r => fdt(r.UpdatedAt) },
      { l: '', f: r => own(r) ? `<div class="actions"><button class="btn-x btn-o btn-sm" onclick="katForm('${r.ID}')"><i class="bi bi-pencil"></i><span class="hide-m">Ubah</span></button><button class="btn-x btn-d btn-sm" onclick="katDel('${r.ID}')" aria-label="Hapus"><i class="bi bi-trash"></i></button></div>` : '' }
    ], s.kat, { empty: 'Katalog masih kosong', emptySub: 'Tambahkan material beserta harga satuannya.' });
}
function katForm(id) {
  const rec = id ? S.mat.kat.find(x => x.ID === id) : null, s = S.mat;
  const fields = [{ k: 'Material', l: 'Nama material', req: true, full: true }, { k: 'Satuan', l: 'Satuan', req: true, ph: 'Sak, Batang, Rit\u2026' }, { k: 'Harga', l: 'Harga satuan (Rp)', t: 'number', req: true, min: 0, step: 100 }];
  if (isStaff()) fields.push({ k: 'PemilikToko', l: 'Pemilik katalog (akun toko)', t: 'select', req: true, full: true, opts: s.owners.length ? s.owners : ['tokokuk'] });
  openForm({ title: rec ? 'Ubah item katalog' : 'Tambah item katalog', fields: fields, values: rec || { PemilikToko: s.owners[0] || 'tokokuk' }, save: async d => { if (rec) d.ID = rec.ID; const r = await apiM('katalog.save', d); toast(r.message, 'ok'); closeModal(); navigateTo('material', { tab: 'katalog' }); } });
}
async function katDel(id) {
  if (!(await confirmBox('Hapus item katalog ini? Pesanan lama tidak terpengaruh.', 'Ya, hapus'))) return;
  await act(null, async () => { const r = await apiM('katalog.delete', { id: id }); toast(r.message, 'ok'); navigateTo('material', { tab: 'katalog' }); });
}

const eligible = r => r.StatusKirim === 'Terkirim' && r.StatusBayar !== 'Telah Dibayar';
PAGES.pembayaran = async function (o) {
  const per = (o && o.per) || (S.bayar && S.bayar.per) || 'siklus';
  const rows = (await api('material.list', periodeRange(per))).filter(r => r.StatusKirim === 'Terkirim');
  S.bayar = { per: per, rows: rows };
  return `<div class="page-head"><div><h1>Pembayaran material</h1><p>Verifikasi &amp; rekapitulasi pembayaran barang yang sudah berstatus Terkirim. Setiap pembayaran wajib melampirkan bukti dan nama verifikator.</p></div>${periodeSel('bayPer', per, "navigateTo('pembayaran',{per:this.value})")}</div>
  <div class="two">${['Tambal Sulam', 'Proyek'].map(bayarPanel).join('')}</div>`;
};
function bayarPanel(bagian) {
  const list = S.bayar.rows.filter(r => r.Bagian === bagian), un = list.filter(eligible);
  const g = bagian === 'Tambal Sulam' ? 'ts' : 'pr';
  const byDate = {}; list.forEach(r => { (byDate[r.Tanggal] = byDate[r.Tanggal] || []).push(r); });
  const dates = Object.keys(byDate).sort().reverse();
  const dayCard = t => {
    const it = byDate[t], unDay = it.filter(eligible);
    return `<div class="day-card"><div class="day-h"><span><b>${E(fdate(t, 1).toUpperCase())}</b> <span class="pill">${it.length} item</span></span>${unDay.length ? `<button class="btn-x btn-g btn-sm" onclick="bayarModal(null,'${t}','${bagian}')"><i class="bi bi-check2-all"></i> Bayar hari ini</button>` : '<span class="pill pill-ok">Lunas</span>'}</div>
      <div class="tbl-wrap" style="border:0;border-radius:0"><table class="tbl nostk tbl-pay"><thead><tr><th>Nama barang</th><th class="n">Jml</th><th class="n">Total</th><th>Status / verifikator</th><th class="n">Aksi</th></tr></thead><tbody>${it.map(r => `<tr>
        <td class="c-nm"><b>${E(r.Material)}</b><span class="sub">Tujuan: ${E(r.Tujuan)}</span></td>
        <td class="n nw c-jml">${num(r.Jumlah)} <span class="muted">${E(r.Satuan)}</span></td>
        <td class="n nw c-tot"><b>${Rp(r.Total)}</b></td>
        <td class="c-st">${badge(r.StatusBayar)}<span class="sub">${r.Verifikator ? 'Verifikator: ' + E(r.Verifikator) : 'Verifikator: \u2013'}</span></td>
        <td class="c-act"><div class="actions">${r.BuktiBayarURL ? `<button class="btn-x btn-o btn-sm" data-preview="${E(r.BuktiBayarURL)}" data-title="Bukti bayar ${E(r.NoNota)}" aria-label="Lihat bukti"><i class="bi bi-image"></i></button>` : ''}${eligible(r) ? `<button class="btn-x btn-o btn-sm" onclick="matEdit('${r.ID}')" aria-label="Edit"><i class="bi bi-pencil"></i></button><button class="btn-x btn-g btn-sm" onclick="bayarModal(['${r.ID}'])"><i class="bi bi-check2"></i> Bayar</button>` : `<button class="btn-x btn-d btn-sm" onclick="bayarCancel('${r.ID}')">Batalkan</button>`}</div></td>
      </tr>`).join('')}</tbody></table></div></div>`;
  };
  return `<div class="card-x">
    <div class="card-h"><h3 class="grp-title ${g}">KEUANGAN ${E(bagian.toUpperCase())}</h3><span class="pill pill-${g === 'ts' ? 'ts' : 'brand'}">${list.length} barang terkirim</span></div>
    <div class="pay-sum"><div class="pay-due"><small>BELUM DIBAYAR<span class="hide-xs"> (PRIORITAS)</span></small><b class="num">${Rp(un.reduce((t, r) => t + r.Total, 0))}</b></div><div class="pay-tot"><small>KEUANGAN TERKIRIM</small><b class="num">${Rp(list.reduce((t, r) => t + r.Total, 0))}</b></div></div>
    <div class="grp grp-${g}"><div class="grp-h">PEMBAYARAN ${E(bagian.toUpperCase())}<span class="pill">${list.length} item</span></div><div class="grp-b">${dates.length ? dates.map(dayCard).join('') : emptyBox('Belum ada barang terkirim', 'Barang masuk ke sini setelah Toko KUK menandainya Terkirim.')}</div></div>
  </div>`;
}
function bayarModal(ids, tanggal, bagian) {
  const list = tanggal ? S.bayar.rows.filter(r => r.Tanggal === tanggal && r.Bagian === bagian && eligible(r)) : S.bayar.rows.filter(r => ids.indexOf(r.ID) >= 0 && eligible(r));
  if (!list.length) return toast('Tidak ada nota terkirim yang belum dibayar pada pilihan ini.', 'err');
  S.photo = {};
  openModal({
    title: 'Verifikasi pembayaran',
    body: `<div class="li mb2"><span class="ico g"><i class="bi bi-receipt"></i></span><div class="grow"><div class="t">${list.length} barang akan ditandai Telah Dibayar</div><div class="s">${E(list.slice(0, 3).map(r => r.Material).join(', '))}${list.length > 3 ? ' dan ' + (list.length - 3) + ' lainnya' : ''}</div></div><b class="num">${Rp(list.reduce((t, r) => t + r.Total, 0))}</b></div>
      <div class="mb2"><label class="lbl" for="bayVer">Nama verifikator <span style="color:#dc2626">*</span></label><input class="inp" id="bayVer" value="${E(AppState.user.nama)}" maxlength="80"></div>
      ${photoCtl('bayarFoto', 'Foto bukti transaksi / struk (opsional)')}<div class="help mt1">Boleh dikosongkan. Bila dilampirkan, satu foto dipakai untuk seluruh barang pada pilihan ini.</div>`,
    footer: `<button class="btn-x btn-o" data-bs-dismiss="modal">Batal</button><button class="btn-x btn-g" onclick="bayarSubmit(this)" id="bayOk"><i class="bi bi-check2-circle"></i> Tandai Telah Dibayar</button>`
  });
  S.bayarTarget = { ids: list.map(r => r.ID) };
}
function bayarSubmit(btn) {
  return act(btn, async () => {
    const ph = (S.photo || {}).bayarFoto, ver = $('#bayVer').value.trim();
    if (!ver) { $('#bayVer').focus(); throw new Error('Isi nama verifikator.'); }
    const r = sbAktif('material')
      ? await apiM('bayar.verify', Object.assign({ ids: S.bayarTarget.ids, verifikator: ver }, await matFoto('bayar', S.bayar.rows.find(x => x.ID === S.bayarTarget.ids[0]), ph)))
      : await apiM('bayar.verify', { ids: S.bayarTarget.ids, verifikator: ver, data: ph ? ph.data : '', mime: ph ? ph.mime : '' });
    toast(r.message + ' Total ' + Rp(r.data.total), 'ok'); closeModal(); navigateTo('pembayaran');
  });
}
async function bayarCancel(id) {
  if (!(await confirmBox('Batalkan status pembayaran nota ini? Bukti bayar akan dilepas dari nota.', 'Ya, batalkan'))) return;
  await act(null, async () => { const r = await apiM('bayar.cancel', { id: id }); toast(r.message, 'ok'); navigateTo('pembayaran'); });
}

PAGES.akun = async function (o) {
  const tab = (o && o.tab) || 'akun';
  const tabs = `<div class="tabs-x" role="tablist"><button class="tab-x ${tab === 'akun' ? 'on' : ''}" onclick="navigateTo('akun',{tab:'akun'})">Akun pengguna</button><button class="tab-x ${tab === 'audit' ? 'on' : ''}" onclick="navigateTo('akun',{tab:'audit'})">Jejak audit</button><button class="tab-x ${tab === 'set' ? 'on' : ''}" onclick="navigateTo('akun',{tab:'set'})">Pengaturan</button></div>`;
  let body = '';
  if (tab === 'akun') {
    const u = await api('admin.users'); S.users = u;
    body = `<div class="tools">${searchBox('q_usr', 'tb_usr', 'Cari akun\u2026')}<span class="grow"></span><button class="btn-x btn-p btn-sm" onclick="userForm()"><i class="bi bi-person-plus"></i> Tambah akun</button></div>` + tableHtml('tb_usr', [
      { l: 'Pengguna', f: r => `<div class="row-f gap1"><span class="avatar sm">${E(initials(r.Nama))}</span><div><b>${E(r.Nama)}</b>${r.utama ? ' <span class="pill pill-brand">Utama</span>' : ''}<span class="sub">@${E(r.Username)}</span></div></div>` },
      { l: 'Peran', f: r => badge(r.Role, r.Role === 'superadmin' ? 'brand' : r.Role === 'admin' ? 'info' : r.Role === 'pengawas' ? 'ok' : 'ts').replace('>' + r.Role + '<', '>' + (ROLE_LBL[r.Role] || r.Role) + '<') }, { l: 'Status', f: r => badge(r.Status) }, { l: 'Login terakhir', f: r => fdt(r.LastLogin) },
      { l: '', f: r => `<div class="actions"><button class="btn-x btn-o btn-sm" onclick="userForm('${r.ID}')"><i class="bi bi-pencil"></i><span class="hide-m">Ubah</span></button><button class="btn-x btn-w btn-sm" onclick="userReset('${r.ID}')"><i class="bi bi-key"></i><span class="hide-m">Reset</span></button>${r.utama || r.ID === AppState.user.id ? '' : `<button class="btn-x btn-d btn-sm" onclick="userDel('${r.ID}')" aria-label="Hapus akun"><i class="bi bi-trash"></i></button>`}</div>` }
    ], u);
  } else if (tab === 'audit') {
    const a = await api('admin.audit', { limit: 300 });
    body = `<div class="tools">${searchBox('q_aud', 'tb_aud', 'Cari pengguna, aksi, ringkasan\u2026')}<span class="muted" style="font-size:12px">300 catatan terbaru \u00B7 tidak dapat diubah dari aplikasi</span></div>` + tableHtml('tb_aud', [
      { l: 'Waktu', f: r => `<span class="num">${E(String(r.Timestamp).slice(0, 19))}</span>` }, { l: 'Pengguna', k: 'UserID' },
      { l: 'Aksi', f: r => `<span class="pill pill-${/gagal|ditolak|delete/.test(r.Aksi) ? 'bad' : /create|login$/.test(r.Aksi) ? 'ok' : 'info'}">${E(r.Aksi)}</span>` }, { l: 'Data', k: 'Sheet' }, { l: 'Ringkasan', k: 'Ringkasan' }
    ], a);
  } else {
    const c = await api('admin.config');
    let sbc = null; try { sbc = (await apiM('sb.config', {}, true)).data; } catch (e) { sbc = null; }
    if (sbc && sbc.siap) { try { sbc.foto = (await apiM('sb.foto', {}, true)).data; } catch (e) { sbc.foto = { galat: e.message }; } }
    const F = [{ k: 'appName', l: 'Nama aplikasi', req: true, full: true, ml: 60 }, { k: 'logoUrl', l: 'URL logo (https, opsional)', full: true, ph: 'Alamat https gambar logo' }, { k: 'emailToko', l: 'Email Toko KUK (notifikasi order masuk)', t: 'email', full: true, help: 'Beberapa email dipisah koma.' }, { k: 'emailAdmin', l: 'Email admin (notifikasi barang tiba)', t: 'text', full: true, help: 'Beberapa email dipisah koma.' }];
    S.cfgF = F;
    body = `<form id="cfgForm" class="form-grid" novalidate onsubmit="return false" style="max-width:640px">${F.map(f => fieldHtml(f, c[f.k])).join('')}<div class="full"><button class="btn-x btn-p" onclick="act(this,saveCfg)"><i class="bi bi-save"></i> Simpan pengaturan</button></div></form>
    <hr style="border-color:var(--border);margin:1.5rem 0"><h3 style="font-size:15px;margin-bottom:.75rem">Penyimpanan</h3><dl class="kv"><dt>ID folder Drive</dt><dd class="trunc" style="font-family:monospace">${E(c.folderId)}</dd><dt>ID Spreadsheet</dt><dd class="trunc" style="font-family:monospace">${E(c.spreadsheetId)}</dd></dl>` + sbSetHtml(sbc);
  }
  return `<div class="page-head"><div><h1>Kelola akun &amp; audit</h1><p>Atur pengguna, tinjau jejak aktivitas, dan sesuaikan pengaturan aplikasi.</p></div></div><section class="card-x">${tabs}${body}</section>`;
};
function sbSetHtml(c) {
  if (!c) return '';
  const modul = c.pilihan.map(m => `<div class="li"><div class="grow"><b>${E(m.label)}</b><span class="sub">${m.aktif ? 'Memakai Supabase (cepat)' : 'Masih memakai Apps Script & Google Sheets'}</span></div>${m.aktif ? `<span class="pill pill-ok">Supabase</span><button class="btn-x btn-o btn-sm" onclick="sbKembaliUI('${m.id}', this)"><i class="bi bi-arrow-counterclockwise"></i> Kembalikan</button>` : `<button class="btn-x btn-p btn-sm" onclick="sbPindahUI('${m.id}', this)"${c.siap ? '' : ' disabled'}><i class="bi bi-rocket-takeoff"></i> Pindahkan</button>`}</div>`).join('');
  return `<hr style="border-color:var(--border);margin:1.5rem 0"><h3 style="font-size:15px;margin-bottom:.25rem">Server data cepat (Supabase)</h3><p class="muted" style="font-size:13px;max-width:62ch">Modul yang dipindah ke Supabase terbuka \u00B110\u00D7 lebih cepat. Kunci rahasia hanya disimpan di Apps Script dan setelah disimpan hanya tampil tersamar.</p>
    <form id="sbForm" class="form-grid" novalidate onsubmit="return false" style="max-width:640px">
      <div class="full"><label class="lbl" for="sbUrl">Alamat proyek (Project URL)</label><input class="inp" id="sbUrl" value="${E(c.url)}" placeholder="https://xxxx.supabase.co" autocomplete="off"></div>
      <div class="full"><label class="lbl" for="sbPub">Kunci publik (Publishable key)</label><input class="inp" id="sbPub" value="${E(c.pub)}" placeholder="sb_publishable_\u2026" autocomplete="off"></div>
      <div class="full"><label class="lbl" for="sbSec">Kunci rahasia (Secret key)</label><input class="inp" id="sbSec" type="password" autocomplete="new-password" placeholder="${c.secret ? E(c.secret) + ' (kosongkan bila tidak diganti)' : 'sb_secret_\u2026'}"><div class="help">Supabase \u2192 Project Settings \u2192 API Keys \u2192 Secret key.</div></div>
      <div class="full row-f gap2 wrap"><button class="btn-x btn-p" onclick="sbSimpanUI(this)"><i class="bi bi-save"></i> Simpan & uji koneksi</button>${c.siap ? '<button class="btn-x btn-o" onclick="sbStatusUI(this)"><i class="bi bi-activity"></i> Cek status</button>' : ''}</div>
    </form><div id="sbStat" class="mt2"></div>
    <h3 style="font-size:14px;margin:1rem 0 .5rem">Modul</h3><div class="stack" style="max-width:640px">${modul}</div>
    ${c.modul && c.modul.length ? `<p class="muted mt1" style="font-size:12.5px"><i class="bi bi-cloud-arrow-down"></i> Cadangan malam ke Google Sheets (pukul 23.00): ${c.cadangan ? 'terakhir <b>' + E(fdt(c.cadangan)) + '</b>' : '<b>belum pernah berjalan</b>'}</p>` : ''}${sbFotoHtml(c.foto)}`;
}
const mbTeks = b => (b / 1048576).toLocaleString('id-ID', { maximumFractionDigits: b < 10485760 ? 1 : 0 }) + ' MB';
function sbFotoHtml(f) {
  if (!f) return '';
  if (!f.ruang) return `<h3 style="font-size:14px;margin:1.25rem 0 .5rem">Foto</h3><p class="muted" style="font-size:13px">${E(f.galat || 'Pemakaian ruang foto belum bisa dibaca.')} Pastikan pemasangan database foto (foto.sql) sudah dijalankan.</p>`;
  const pct = Math.min(100, Math.round(f.ruang.byte / f.kuota * 100)), t = f.terakhir, warna = pct >= 90 ? 'var(--danger,#dc2626)' : pct >= f.mulai * 100 ? '#d97706' : 'var(--em-a)';
  return `<h3 style="font-size:14px;margin:1.25rem 0 .5rem">Foto program kerja</h3>
    <div class="card-x" style="padding:1rem;max-width:640px">
      <label class="row-f gap2" style="align-items:flex-start"><input type="checkbox" class="check" id="sbFotoOn" ${f.aktif ? 'checked' : ''}><span><b>Simpan foto baru di Supabase</b><span class="sub muted" style="display:block;font-size:12.5px">Foto tampil jauh lebih cepat. Foto lama tetap di Google Drive. Tiap malam pukul 23.00, bila ruang terisi ${Math.round(f.mulai * 100)}% atau lebih, foto lama (program diarsipkan, lalu Hasil Usaha lebih dari ${Math.round(f.lamaHari / 7)} minggu) otomatis dipindah ke Google Drive sampai tinggal ${Math.round(f.sampai * 100)}%. Program yang masih berjalan tidak pernah dipindah.</span></span></label>
      <div class="mt2" style="font-size:13px"><div class="row-f between wrap gap1"><b>Ruang terpakai: ${mbTeks(f.ruang.byte)} dari ${mbTeks(f.kuota)} (${pct}%)</b><span class="muted">${f.ruang.jumlah - f.ruang.jumlahKecil} foto · ${f.ruang.jumlahKecil} gambar kecil (${mbTeks(f.ruang.byteKecil)})</span></div>
        <div style="height:8px;border-radius:99px;background:var(--border);margin-top:.4rem;overflow:hidden" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Ruang foto terpakai"><div style="height:100%;width:${pct}%;background:${warna}"></div></div>
        ${pct >= 90 ? '<p class="mt1" style="color:#dc2626"><i class="bi bi-exclamation-triangle-fill"></i> Ruang hampir penuh. Tekan <b>Pindahkan sekarang</b>.</p>' : ''}
        <p class="muted mt1" style="font-size:12.5px">${t ? 'Pemindahan terakhir ' + E(fdt(t.waktu)) + ': ' + t.dipindah + ' foto dipindah' + (t.gagal ? ', ' + t.gagal + ' gagal' : '') + (t.sisa ? ', sisa ' + t.sisa + ' dilanjutkan' : '') : 'Belum pernah ada foto yang dipindah ke Drive.'}</p></div>
      <div class="row-f gap2 wrap mt2" style="align-items:flex-end"><div><label class="lbl" for="sbFotoKuota">Kuota ruang (MB)</label><input class="inp" id="sbFotoKuota" inputmode="numeric" style="width:140px" value="${f.kuotaMB}"><div class="help">Paket Free = 1024 MB.</div></div>
        <button class="btn-x btn-p" onclick="sbFotoSimpanUI(this)"><i class="bi bi-save"></i> Simpan</button><button class="btn-x btn-o" onclick="sbFotoPindahUI(this)"><i class="bi bi-box-arrow-right"></i> Pindahkan sekarang</button></div>
    </div>`;
}
async function sbFotoSimpanUI(btn) {
  await act(btn, async () => { const r = await apiM('sb.fotoSave', { aktif: $('#sbFotoOn').checked, kuotaMB: $('#sbFotoKuota').value.replace(/\D/g, '') }); toast(r.message, 'ok'); navigateTo('akun', { tab: 'set', force: 1 }); });
}
async function sbFotoPindahUI(btn) {
  if (!(await confirmBox('<b>Pindahkan foto lama ke Google Drive sekarang?</b><br>Foto program diarsipkan dan Hasil Usaha yang sudah lama disalin ke Drive, dicek, lalu dihapus dari Supabase. Gambar kecil tetap di Supabase. Proses bisa memakan beberapa menit.', 'Ya, pindahkan'))) return;
  await act(btn, async () => { const r = await apiM('sb.fotoPindah', {}, false, { timeout: 300000 }); toast(r.message, 'ok'); navigateTo('akun', { tab: 'set', force: 1 }); });
}
async function sbSimpanUI(btn) {
  await act(btn, async () => {
    const r = await apiM('sb.configSave', { url: $('#sbUrl').value.trim(), pub: $('#sbPub').value.trim(), secret: $('#sbSec').value.trim() });
    toast(r.message, 'ok'); navigateTo('akun', { tab: 'set', force: 1 });
  });
}
async function sbStatusUI(btn) {
  await act(btn, async () => {
    const d = (await apiM('sb.status', {})).data, t = Object.keys(d.sheets);
    $('#sbStat').innerHTML = `<div class="card-x" style="padding:1rem;max-width:640px"><div class="row-f between wrap gap2"><b><i class="bi bi-check-circle-fill" style="color:var(--em-a)"></i> Terhubung</b><span class="muted">waktu jawab ${d.ms} ms \u00B7 ${E(d.waktu)} WIB</span></div><table class="tbl nostk mt1"><thead><tr><th>Tabel</th><th class="n">Google Sheets</th><th class="n">Supabase</th></tr></thead><tbody>${t.map(k => `<tr><td>${E(k)}</td><td class="n">${d.sheets[k]}</td><td class="n">${d.supabase[k] == null ? '\u2013' : d.supabase[k]}</td></tr>`).join('')}</tbody></table></div>`;
  });
}
function sbMasukUlang_(msg) { const t = AppState.token; resetState(); showLogin(msg); gasPost('doLogout', [t]).catch(() => { }); }
async function sbPindahUI(modul, btn) {
  if (!(await confirmBox('<b>Pindahkan modul ini ke Supabase?</b><br>Data di Google Sheets disalin ke Supabase dan jumlah barisnya dicocokkan. Setelah itu semua pengguna perlu <b>masuk ulang</b>. Bila ada masalah, modul bisa dikembalikan kapan saja tanpa kehilangan data.', 'Ya, pindahkan'))) return;
  await act(btn, async () => { const r = await apiM('sb.pindah', { modul: modul }, false, { timeout: 280000 }); toast(r.message, 'ok'); setTimeout(() => sbMasukUlang_('Modul sudah pindah ke server cepat. Silakan masuk kembali.'), 1200); });
}
async function sbKembaliUI(modul, btn) {
  if (!(await confirmBox('<b>Kembalikan modul ini ke Apps Script?</b><br>Data terbaru di Supabase disalin kembali ke Google Sheets, lalu modul memakai Apps Script lagi.', 'Ya, kembalikan'))) return;
  await act(btn, async () => { const r = await apiM('sb.kembali', { modul: modul }, false, { timeout: 280000 }); toast(r.message, 'ok'); setTimeout(() => sbMasukUlang_('Modul sudah dikembalikan. Silakan masuk kembali.'), 1200); });
}
async function saveCfg() {
  const d = collect(S.cfgF, $('#cfgForm')); if (!d) return;
  const r = await apiM('admin.configSave', d); toast(r.message, 'ok');
  AppState.config.appName = d.appName; AppState.config.logoUrl = d.logoUrl; $('#tbApp').textContent = d.appName; document.title = d.appName;
}
function userForm(id) {
  const rec = id ? S.users.find(x => x.ID === id) : null;
  const fields = rec
    ? [{ k: 'Nama', l: 'Nama lengkap', req: true, full: true }, { k: 'Role', l: 'Peran', t: 'select', req: true, dis: rec.utama, opts: [{ v: 'superadmin', l: ROLE_LBL.superadmin }, { v: 'admin', l: ROLE_LBL.admin }, { v: 'pengawas', l: ROLE_LBL.pengawas }, { v: 'toko', l: ROLE_LBL.toko }] }, { k: 'NoWA', l: 'No. WhatsApp (opsional)', t: 'tel', ml: 20, ph: '08\u2026', help: 'Untuk pengingat piket (tahap berikutnya).' }, { k: 'Status', l: 'Status', t: 'select', opts: ['Aktif', 'Nonaktif'], dis: rec.utama, help: rec.utama ? 'Akun utama dilindungi.' : 'Menonaktifkan akun langsung mengakhiri sesinya.' }]
    : [{ k: 'Username', l: 'Username', req: true, ml: 30, help: 'Huruf kecil, angka, titik, _ atau -.' }, { k: 'Nama', l: 'Nama lengkap', req: true }, { k: 'Role', l: 'Peran', t: 'select', req: true, opts: [{ v: 'admin', l: ROLE_LBL.admin }, { v: 'superadmin', l: ROLE_LBL.superadmin }, { v: 'pengawas', l: ROLE_LBL.pengawas }, { v: 'toko', l: ROLE_LBL.toko }] }, { k: 'NoWA', l: 'No. WhatsApp (opsional)', t: 'tel', ml: 20, ph: '08\u2026' }, { k: 'Password', l: 'Password awal', t: 'password', req: true, ml: 60, help: 'Minimal 8 karakter.' }];
  openForm({
    title: rec ? 'Ubah akun @' + rec.Username : 'Tambah akun', fields: fields, values: rec || { Role: 'admin' },
    save: async d => { if (rec) { d.ID = rec.ID; if (rec.utama) { d.Role = rec.Role; d.Status = 'Aktif'; } } const r = await apiM('admin.userSave', d); toast(r.message, 'ok'); closeModal(); navigateTo('akun', { tab: 'akun' }); }
  });
}
async function userReset(id) {
  const u = S.users.find(x => x.ID === id);
  if (!(await confirmBox('Reset password <b>@' + E(u.Username) + '</b>? Sesi aktifnya akan berakhir dan password sementara dibuat.', 'Ya, reset'))) return;
  await act(null, async () => {
    const r = await apiM('admin.resetPw', { id: id });
    openModal({ title: 'Password sementara', body: `<p>Sampaikan kepada <b>${E(r.data.username)}</b> lewat jalur aman. Password ini hanya tampil sekali.</p><div class="cred" id="credBox">${E(r.data.password)}</div>`, footer: `<button class="btn-x btn-o" onclick="copyCred()"><i class="bi bi-clipboard"></i> Salin</button><button class="btn-x btn-p" data-bs-dismiss="modal">Selesai</button>` });
  });
}
function copyCred() { const t = $('#credBox').textContent; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('Password disalin.', 'ok')).catch(() => { const r = document.createRange(); r.selectNodeContents($('#credBox')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); toast('Tekan Ctrl+C / tahan lalu Salin.'); }); }
async function userDel(id) {
  const u = S.users.find(x => x.ID === id);
  if (!(await confirmBox('Hapus akun <b>@' + E(u.Username) + '</b> secara permanen?', 'Ya, hapus'))) return;
  await act(null, async () => { const r = await apiM('admin.userDelete', { id: id }); toast(r.message, 'ok'); navigateTo('akun', { tab: 'akun' }); });
}

const BL_SES = [{ k: 'p', n: 'Pagi', a: 'P', m: '08.15', s: '09.00' }, { k: 's', n: 'Siang', a: 'Si', m: '13.00', s: '13.45' }, { k: 'o', n: 'Sore', a: 'So', m: '15.15', s: '16.00' }];
const fdA = s => fdate(s, 1).replace(/^Minggu/, 'Ahad');
const BL_SECS = ['km', 'taman', 'bawah'];
const BL_ST = { Belum: ['muted', 'Belum diisi'], Sebagian: ['info', 'Sedang diisi'], Terkirim: ['ok', 'Diserahkan'], Diperiksa: ['brand', 'Diperiksa'] };
const blStPill = (st, late) => { const b = BL_ST[st] || ['muted', st || '\u2013']; return `<span class="pill pill-${b[0]}">${E(b[1])}</span>${late ? ' <span class="pill pill-warn">Terlambat</span>' : ''}`; };
const blKey = t => 'simop-bl:' + (AppState.user ? AppState.user.username : '') + ':' + t;
function blLocal(t) { try { return JSON.parse(localStorage.getItem(blKey(t)) || 'null'); } catch (e) { return null; } }
function blLocalPut() {
  const B = S.bl; if (!B || !B.h) return;
  try { if (Object.keys(B.dirty).length) localStorage.setItem(blKey(B.h.ctx.tanggal), JSON.stringify({ d: B.d, dirty: B.dirty, base: B.base, t: Date.now() })); else localStorage.removeItem(blKey(B.h.ctx.tanggal)); } catch (e) { }
}
function blNorm(d) {
  d = d || {};
  d.km = d.km || {}; d.km.n = d.km.n || {};
  d.taman = d.taman || {}; const T = d.taman;
  T.apel = Array.isArray(T.apel) ? T.apel : []; for (let i = 0; i < 3; i++) T.apel[i] = T.apel[i] || {};
  T.titik = T.titik || {}; T.khusus = T.khusus || {};
  d.bawah = d.bawah || {};
  return d;
}
function blMerge(h) {
  const srv = (h.rec && h.rec.data) || {}, loc = blLocal(h.ctx.tanggal), d = {}, dirty = {}, base = {}, m = srv._m || {};
  BL_SECS.forEach(k => {
    if (loc && loc.dirty && loc.dirty[k] && loc.d && loc.d[k]) { d[k] = loc.d[k]; dirty[k] = 1; base[k] = (loc.base && loc.base[k]) || ''; }
    else { if (srv[k]) d[k] = clone(srv[k]); base[k] = m[k] ? m[k].t : ''; }
  });
  return { d: blNorm(d), dirty: dirty, base: base };
}
function blAutoSes(tgl) {
  if (tgl !== todayStr()) return 'all';
  const n = new Date(), hm = n.getHours() * 60 + n.getMinutes();
  return hm < 12 * 60 + 30 ? 'p' : hm < 15 * 60 ? 's' : 'o';
}
const blGet = (o, path) => path.split('.').reduce((x, k) => (x == null ? undefined : x[k]), o);
function blSetPath(o, path, v) { const ks = path.split('.'); let x = o; ks.slice(0, -1).forEach(k => { if (x[k] == null || typeof x[k] !== 'object') x[k] = {}; x = x[k]; }); x[ks[ks.length - 1]] = v; }

PAGES.blangko = async function (o) {
  o = o || {};
  const prev = S.bl || {};
  const B = S.bl = { tab: o.tab || prev.tab || 'hari', tgl: o.tgl || prev.tgl || todayStr(), rk: o.rk || prev.rk || '', ses: prev.ses || '', dirty: {}, base: {}, d: null, h: null };
  if (B.tab === 'rekap' && !isStaff()) B.tab = 'hari';
  let body = '';
  if (B.tab === 'hari') {
    const h = await api('blangko.hari', { tanggal: B.tgl });
    B.h = h; B.tgl = h.ctx.tanggal;
    const mg = blMerge(h); B.d = mg.d; B.dirty = mg.dirty; B.base = mg.base;
    if (!B.ses || prev.tgl !== B.tgl) B.ses = blAutoSes(B.tgl);
    body = blHariHtml();
  } else if (B.tab === 'status') {
    B.list = await api('blangko.list', {});
    body = blStatusHtml();
  } else if (B.tab === 'rekap') {
    B.rek = await api('blangko.rekap', { start: B.rk || todayStr() });
    body = blRekapHtml();
  } else {
    B.pj = await api('pj.list', {});
    body = blJadwalHtml();
  }
  const tabs = [['hari', 'bi-pencil-square', 'Isi blangko'], ['status', 'bi-list-check', 'Status'], ['rekap', 'bi-table', 'Rekap pekanan'], ['jadwal', 'bi-calendar-week', 'Jadwal PJ']].filter(t => t[0] !== 'rekap' || isStaff());
  return {
    html: `<div id="blRoot"><div class="page-head"><div><h1>Blangko pengawasan</h1><p>Pengawas piket Kamar Mandi &amp; Pertamanan \u00B7 3\u00D7 keliling, diserahkan pukul 16.00.</p></div></div>
    <div class="chips mb2 bl-tabs n${tabs.length}" role="tablist">${tabs.map(t => `<button type="button" class="chip-f${B.tab === t[0] ? ' on' : ''}" role="tab" aria-selected="${B.tab === t[0]}" onclick="navigateTo('blangko',{tab:'${t[0]}'})"><i class="bi ${t[1]}"></i> ${t[2]}</button>`).join('')}</div>${body}</div>`,
    init: blInit
  };
};

const blSeg = (path, val, opts, dis, cls) => `<div class="bl-seg ${cls || ''}" role="group">${opts.map(x => { const v = typeof x === 'string' ? x : x.v, l = typeof x === 'string' ? x : (x.l || x.v), on = val === v; return `<button type="button" class="bl-b v-${v}${on ? ' on' : ''}" data-k="${path}" data-v="${v}" aria-pressed="${on}"${dis ? ' disabled' : ''} title="${E(typeof x === 'string' ? x : x.t || l)}">${l}</button>`; }).join('')}</div>`;
const blCk = (path, val, label, dis) => `<label class="bl-ck"><input type="checkbox" class="check" data-k="${path}"${val ? ' checked' : ''}${dis ? ' disabled' : ''}> <span>${label}</span></label>`;
const blIn = (path, val, ph, dis, cls, type) => `<input class="inp inp-sm ${cls || ''}" ${type ? `type="${type}"` : ''} data-k="${path}" value="${E(val || '')}" placeholder="${E(ph || '')}" aria-label="${E(ph || '')}" maxlength="300"${dis ? ' disabled' : ''}>`;
function blSum(v) { v = v || {}; return BL_SES.map(S2 => `<i class="k-${v[S2.k] || 'x'}">${S2.a} ${v[S2.k] || '\u2013'}</i>`).join(''); }
const blNeed = v => !!v && ['p', 's', 'o'].some(k => v[k] === 'K') && !String(v.cat || '').trim();
const blKelN = k => { const B = S.bl, L = B.h.ctx.lok; return L.filter(l => B.d.km.n[l] && B.d.km.n[l][k]).length + '/' + L.length; };
function blJump(sel) { const el = $(sel); if (!el) return; const top = el.getBoundingClientRect().top + window.scrollY - 72; window.scrollTo({ top: top, behavior: 'smooth' }); }

function blHariHtml() {
  const B = S.bl, h = B.h, c = h.ctx, d = B.d, rec = h.rec || {}, dis = !h.bisa.isi, def = h.def, st = rec.Status || 'Belum';
  const pj = h.pj, pjNama = pj ? (pj.BadalNama ? pj.BadalNama + ' (badal ' + pj.PJNama + ')' : pj.PJNama) : '';
  const serah = d.serah || (rec.data && rec.data.serah) || null;
  const tglIn = `<input type="date" class="inp inp-sm" id="blTgl" value="${E(c.tanggal)}" max="${todayStr()}" aria-label="Pilih tanggal blangko">`;
  if (c.jumat) return `<section class="card-x"><div class="row-f between wrap gap2"><div class="bl-hari">JUM'AT</div>${tglIn}</div><div class="empty"><i class="bi bi-cup-hot"></i><b>Hari evaluasi mingguan</b>Pekerja KM &amp; pertamanan libur. Tidak ada blangko pada hari Jum'at.</div></section>`;
  const top = `<section class="card-x bl-top">
    <div class="bl-kop"><div><div class="k">BAGIAN PEMBANGUNAN \u2014 PMDG KAMPUS 3</div><h2>Blangko harian pengawas piket \u00B7 Kamar Mandi &amp; Pertamanan</h2></div><div class="bl-hari">${E(c.hari.toUpperCase())}</div></div>
    <div class="bl-isi">
      <div><span class="lbl">Tanggal</span>${tglIn}</div>
      <div><span class="lbl">Pengawas</span><b>${E(rec.PengawasNama || pjNama || h.saya.nama)}</b>${pjNama && rec.PengawasNama && rec.PengawasNama !== pjNama ? `<small class="muted d-block">PJ: ${E(pjNama)}</small>` : ''}</div>
      <div><span class="lbl">Pekan</span><span class="bl-pk"><b class="${c.pekan === 'A' ? 'on' : ''}">A</b><b class="${c.pekan === 'B' ? 'on' : ''}">B</b></span></div>
      <div><span class="lbl">Diserahkan jam</span><b>${serah ? E(serah.jam) : '\u2013'}</b>${rec.Terlambat === 'Ya' ? ' <span class="pill pill-warn">Terlambat</span>' : ''}</div>
    </div>
    <div class="bl-prog"><div class="row-f between gap2 wrap"><span id="blSt">${blStPill(st)}</span><span class="bl-sync" id="blSync" aria-live="polite"></span></div><div class="progress-x" role="progressbar" aria-label="Kelengkapan blangko" aria-valuenow="${rec.Progres || 0}" aria-valuemin="0" aria-valuemax="100"><i id="blBar" style="width:${rec.Progres || 0}%"></i></div><small class="muted" id="blPr">${rec.Progres || 0}% terisi</small></div>
    <nav class="bl-jump" aria-label="Lompat ke bagian"><button type="button" onclick="blJump('.bl-sec.km')"><i class="bi bi-droplet-half"></i> Kamar mandi</button><button type="button" onclick="blJump('.bl-sec.pt')"><i class="bi bi-tree"></i> Pertamanan</button><button type="button" onclick="blJump('.bl-bawah')"><i class="bi bi-camera"></i> Catatan &amp; serahkan</button></nav>
    ${dis ? `<div class="bl-warn"><i class="bi bi-lock"></i><div>${E(h.bisa.alasan)}${h.bisa.badal ? `<div class="mt1"><button class="btn-x btn-w btn-sm" onclick="blBadal(this)"><i class="bi bi-person-raised-hand"></i> Saya badal hari ini</button></div>` : ''}</div></div>` : ''}
  </section>`;
  let no = 0;
  const rows = c.lok.map(k => {
    const L = def.lok[k], v = d.km.n[k] || {};
    no++;
    const grp = k === 'vvip' ? `<div class="bl-grp">Kerja bakti Kamis 08.30\u201309.30 (dipantau saat keliling pagi)</div>` : '';
    return grp + `<div class="bl-r${L.kb ? ' kb' : ''}" data-lok="${k}">
      <span class="bl-no">${no}</span>
      <div class="bl-nm"><b>${E(L.n)}</b><small>${E(L.p)}</small><span class="bl-sum" data-sum="${k}">${blSum(v)}</span></div>
      ${BL_SES.map(S2 => `<div class="bl-c c-${S2.k}"><span class="bl-sl">${S2.n}</span>${blSeg('km.n.' + k + '.' + S2.k, v[S2.k], [{ v: 'B', t: 'B = bersih semua' }, { v: 'C', t: 'C = temuan kecil, langsung dibereskan' }, { v: 'K', t: 'K = kotor / pekerja tidak di lokasi' }], dis)}</div>`).join('')}
      <div class="bl-t">${blIn('km.n.' + k + '.cat', v.cat, 'Temuan & tindak lanjut', dis, 'bl-cat' + (blNeed(v) ? ' need' : ''))}</div>
    </div>`;
  }).join('');
  const ses = B.ses || 'all';
  const km = `<section class="card-x bl-sec km"><h2><span>A. KAMAR MANDI</span><small>3\u00D7 keliling: pagi 08.15 \u00B7 siang 13.00 \u00B7 sore 15.15</small></h2>
    <div class="bl-kel" role="group" aria-label="Tampilkan keliling">${BL_SES.map(S2 => `<button type="button" class="chip-f${ses === S2.k ? ' on' : ''}" data-ses="${S2.k}"><span>${S2.n} <small>${S2.m}</small></span><b data-kc="${S2.k}">${blKelN(S2.k)}</b></button>`).join('')}<button type="button" class="chip-f${ses === 'all' ? ' on' : ''}" data-ses="all"><span>Semua</span><b>3×</b></button></div>
    <div class="bl-km ses-${ses}" id="blKm"><div class="bl-r bl-hd" aria-hidden="true"><span>No</span><span>Lokasi (urut rute) \u00B7 Pekerja</span><span>Pagi</span><span>Siang</span><span>Sore</span><span>Temuan &amp; tindak lanjut</span></div>${rows}</div>
    <div class="bl-cks">${blCk('km.siang', d.km.siang, '<b>Siang:</b> ' + E(c.kmSiang), dis)}${blCk('km.sore', d.km.sore, '<b>Sore:</b> keran &amp; pompa mati', dis)}</div>
    <p class="bl-ket">${E(def.ket.km)}</p></section>`;
  const T = d.taman, sus = h.susulan || { titik: [] };
  const apel = def.tamanPekerja.map((n, i) => { const a = T.apel[i] || {}; return `<tr><td><b>${E(n)}</b></td><td>${blSeg('taman.apel.' + i + '.h', a.h, [{ v: 'Y', l: '\u2713', t: 'Hadir' }, { v: 'T', l: '\u2717', t: 'Tidak hadir' }], dis, 'yn')}</td><td>${blIn('taman.apel.' + i + '.j', a.j, 'Jam datang', dis, 'bl-jam', 'time')}</td><td>${blIn('taman.apel.' + i + '.k', a.k, 'Keterangan', dis)}</td></tr>`; }).join('');
  const titik = c.titik.map(x => { const v = T.titik[x.no] || {}; return `<tr><td class="n">${x.no}</td><td>${E(x.n)}</td><td>${blSeg('taman.titik.' + x.no + '.t', v.t, [{ v: 'Y', l: 'Ya', t: 'Tuntas' }, { v: 'B', l: 'Blm', t: 'Belum tuntas' }], dis, 'yb')}</td><td>${blIn('taman.titik.' + x.no + '.c', v.c, 'Catatan', dis)}</td></tr>`; }).join('');
  const kh = T.khusus || {};
  const tm = `<section class="card-x bl-sec pt"><h2><span>B. PERTAMANAN</span><small>${E(c.zona)} \u00B7 ${E(c.zonaNama)}</small></h2>
    <div class="tbl-wrap"><table class="tbl nostk bl-tbl bl-ap"><thead><tr><th>Pekerja (apel 07.00)</th><th>Hadir</th><th>Jam datang</th><th>Keterangan</th></tr></thead><tbody>${apel}</tbody></table></div>
    <div class="bl-cks">${blCk('taman.rute', T.rute, '<b>Pagi:</b> Rute Harian Inti bersih', dis)}${blCk('taman.diZona', T.diZona, '<b>Siang:</b> pekerja di zona hari ini', dis)}${c.truk ? blCk('taman.truk', T.truk, 'Truk sampah jalan', dis) : ''}</div>
    ${sus.titik.length ? `<div class="bl-sus"><i class="bi bi-arrow-repeat"></i><div><b>Susulan dari ${E(fdA(sus.dari))}:</b> ${sus.titik.map(E).join('; ')}</div></div>` : ''}
    <h3 class="bl-sub">Titik zona hari ini <small>(dicentang saat keliling sore)</small></h3>
    <div class="tbl-wrap"><table class="tbl nostk bl-tbl"><thead><tr><th class="n">No</th><th>Titik</th><th>Tuntas</th><th>Catatan</th></tr></thead><tbody>${titik}
      <tr><td class="n">${c.titik.length + 1}</td><td>${blIn('taman.khusus.tugas', kh.tugas, 'Tugas khusus: \u2026', dis)}</td><td>${blSeg('taman.khusus.t', kh.t, [{ v: 'Y', l: 'Ya', t: 'Tuntas' }, { v: 'B', l: 'Blm', t: 'Belum tuntas' }], dis, 'yb')}</td><td>${blIn('taman.khusus.c', kh.c, 'Catatan', dis)}</td></tr></tbody></table></div>
    <div class="bl-cks bl-tutup">${blCk('taman.alat', T.alat, 'Alat dicuci &amp; disimpan', dis)}<div class="bl-inl"><span>Mesin rumput:</span>${blSeg('taman.mesin', T.mesin, ['Baik', 'Servis'], dis, 'wd')}</div><div class="bl-inl"><span>Nilai hari ini:</span>${blSeg('taman.nilai', T.nilai, ['B', 'C', 'K'], dis)}</div></div>
    <p class="bl-ket"><span class="${c.pekan === 'A' ? 'on' : ''}">${E(def.ket.A)}</span> <span class="${c.pekan === 'B' ? 'on' : ''}">${E(def.ket.B)}</span></p></section>`;
  const per = rec.Status === 'Diperiksa';
  const bawah = `<section class="bl-bawah">
    ${blFotoCard(d, dis)}
    <div class="card-x"><label class="lbl" for="blKer">Kerusakan / kebutuhan material esok hari</label><textarea class="inp" id="blKer" rows="3" data-k="bawah.kerusakan" maxlength="2000"${dis ? ' disabled' : ''}>${E(d.bawah.kerusakan || '')}</textarea></div>
    <div class="card-x"><label class="lbl" for="blIzin">Pekerja izin / tidak di lokasi / titik susulan</label><textarea class="inp" id="blIzin" rows="3" data-k="bawah.izin" maxlength="2000"${dis ? ' disabled' : ''}>${E(d.bawah.izin || '')}</textarea></div>
    <div class="card-x bl-ttd"><span class="lbl">Pengawas piket</span>${serah ? `<div><i class="bi bi-check-circle-fill" style="color:var(--em-a)"></i> <b>${E(serah.nama)}</b><small class="muted d-block">Diserahkan pukul ${E(serah.jam)}${rec.Terlambat === 'Ya' ? ' (lewat 16.00)' : ''}</small></div>` : '<div class="muted">Belum diserahkan</div>'}
      ${!dis ? `<button class="btn-x ${serah ? 'btn-o' : 'btn-p'} btn-sm mt1" onclick="blSerah(this)"><i class="bi bi-send-check"></i> ${serah ? 'Serahkan ulang' : 'Serahkan blangko'}</button>` : ''}</div>
    <div class="card-x bl-ttd"><span class="lbl">Diperiksa Pelaksana Pembangunan</span>${per ? `<div><i class="bi bi-patch-check-fill" style="color:var(--primary)"></i> <b>${E(rec.DiperiksaOleh)}</b><small class="muted d-block">${E(fdt(rec.DiperiksaPada))}</small>${rec.CatatanPemeriksa ? `<div class="mt1" style="font-size:13px">${E(rec.CatatanPemeriksa)}</div>` : ''}</div>` : '<div class="muted">Belum diperiksa</div>'}
      ${h.bisa.periksa && (st === 'Terkirim' || per) ? `<button class="btn-x ${per ? 'btn-o' : 'btn-p'} btn-sm mt1" onclick="blPeriksa(this,${per ? 1 : 0})"><i class="bi ${per ? 'bi-unlock' : 'bi-patch-check'}"></i> ${per ? 'Buka kembali' : 'Tandai diperiksa'}</button>` : ''}</div>
  </section>
  <div class="row-f gap2 wrap mt2"><button class="btn-x btn-o btn-sm" onclick="blPrint()"><i class="bi bi-printer"></i> Cetak (F4)</button><button class="btn-x btn-o btn-sm" onclick="blReload()"><i class="bi bi-arrow-clockwise"></i> Muat ulang dari server</button></div>`;
  return top + `<div class="bl-main">${km}${tm}</div>` + bawah;
}

const BL_FJ = { 'Usulan kebersihan': ['info', 'bi-stars'], 'Perlu perbaikan': ['warn', 'bi-tools'], 'Lainnya': ['muted', 'bi-chat-left-text'] }, BL_FMAX = 12;
const blFotos = d => (d && d.bawah && Array.isArray(d.bawah.foto) ? d.bawah.foto : []);
const blFjPill = j => { const x = BL_FJ[j] || BL_FJ.Lainnya; return `<span class="pill pill-${x[0]}"><i class="bi ${x[1]}"></i> ${E(j || 'Lainnya')}</span>`; };
function blFotoCard(d, dis) {
  const F = blFotos(d), penuh = F.length >= BL_FMAX;
  const items = F.map((x, i) => `<div class="bl-fi"><button type="button" class="bl-fth loading" data-thumb="${E(x.th || x.u)}" data-title="${E(x.c || 'Foto catatan')}" onclick="blFotoView(${i})" aria-label="Lihat foto ${i + 1}"></button>
    <div class="bl-fx">${blFjPill(x.j)}${x.lok ? `<b>${E(x.lok)}</b>` : ''}<p>${E(x.c || '')}</p><small>${E([x.t, x.by].filter(Boolean).join(' · '))}</small></div>
    ${dis ? '' : `<div class="bl-fa"><button type="button" class="btn-x btn-o btn-sm" onclick="blFotoForm(${i})" aria-label="Ubah catatan foto ${i + 1}"><i class="bi bi-pencil"></i></button><button type="button" class="btn-x btn-d btn-sm" onclick="blFotoDel(${i})" aria-label="Hapus foto ${i + 1}"><i class="bi bi-trash"></i></button></div>`}</div>`).join('');
  return `<div class="card-x bl-foto"><div class="bl-fh"><div><span class="lbl mb0">Catatan bergambar</span><small class="muted">Usulan kebersihan untuk periode berikutnya, kerusakan yang perlu diperbaiki, atau temuan lain. Foto + catatan singkat.</small></div>
    ${dis ? '' : `<div class="bl-fb"><button type="button" class="btn-x btn-p btn-sm" onclick="blFotoAdd(true)"${penuh ? ' disabled' : ''}><i class="bi bi-camera-fill"></i> Foto</button><button type="button" class="btn-x btn-o btn-sm" onclick="blFotoAdd(false)"${penuh ? ' disabled' : ''}><i class="bi bi-images"></i> Galeri</button></div>`}</div>
    ${F.length ? `<div class="bl-fl">${items}</div>` : `<div class="bl-f0 muted">${dis ? 'Tidak ada catatan bergambar.' : 'Belum ada. Ketuk <b>Foto</b> untuk memotret tempat yang perlu dilaporkan.'}</div>`}
    ${penuh && !dis ? `<small class="muted">Maksimal ${BL_FMAX} foto per hari.</small>` : ''}</div>`;
}
function blFotoPaint() {
  const B = S.bl, el = $('#blRoot .bl-foto'); if (!B || !el) return;
  el.outerHTML = blFotoCard(B.d, !B.h.bisa.isi);
  loadThumbs($('#blRoot .bl-foto'));
}
async function blFotoAdd(camera) {
  const B = S.bl; if (!B || !B.h || !B.h.bisa.isi) return;
  if (blFotos(B.d).length >= BL_FMAX) return toast('Maksimal ' + BL_FMAX + ' foto per hari.', 'err');
  const f = await pickImage(camera); if (!f) return;
  let c;
  try { toast('Menyiapkan foto…'); c = await compressImage(f); } catch (e) { return toast(e.message, 'err'); }
  blFotoForm(-1, c);
}
function blFotoForm(i, c) {
  const B = S.bl, tgl = B.h.ctx.tanggal, F = blFotos(B.d), old = i >= 0 ? F[i] : null;
  if (i >= 0 && !old) return;
  const def = B.h.def, lokList = B.h.ctx.lok.map(k => def.lok[k].n).concat(B.h.ctx.titik.map(x => x.n));
  const src = c ? c.preview : (old && AppState.img[old.th || old.u]) || '';
  openForm({
    title: old ? 'Ubah catatan bergambar' : 'Catatan bergambar baru', submit: old ? 'Simpan' : 'Unggah & simpan',
    fields: [
      { k: 'pv', t: 'html', html: src ? `<img class="preview-img bl-fpv" alt="Foto catatan" src="${src}">${c ? `<small class="muted d-block tc">Sudah dikompres ${c.kb} KB</small>` : ''}` : '' },
      { k: 'j', l: 'Jenis', t: 'select', opts: Object.keys(BL_FJ), full: true },
      { k: 'lok', l: 'Lokasi', full: true, ml: 120, list: lokList, ph: 'Mis. Madinah Atas, taman depan masjid' },
      { k: 'c', l: 'Catatan', t: 'textarea', req: true, full: true, ml: 500, ph: 'Apa yang perlu dilakukan? Mis. diusulkan dibersihkan pekan depan, keran bocor perlu diganti.' }
    ],
    values: old || { j: 'Usulan kebersihan' },
    save: async d => {
      const it = { j: d.j, lok: d.lok, c: d.c };
      if (old) Object.assign(it, { u: old.u, th: old.th, t: old.t, by: old.by });
      else {
        const r = await apiM('foto.blangko', { tanggal: tgl, data: c.data, mime: c.mime, thumb: c.thumb }, true);
        const n = new Date();
        Object.assign(it, { u: r.data.u, th: r.data.th, t: pad(n.getHours()) + ':' + pad(n.getMinutes()), by: AppState.user.nama || '' });
        const seed = {}; seed[it.u] = c.thumbUrl; if (it.th) seed[it.th] = c.thumbUrl;
        Object.keys(seed).forEach(u => { AppState.img[u] = seed[u]; }); thPutMany(seed); fullPut(it.u, c.preview);
      }
      if (S.bl !== B) throw new Error('Halaman blangko sudah berganti. Buka kembali tanggal ' + fdA(tgl) + '.');
      const arr = blFotos(B.d).slice();
      if (old) { const k = arr.indexOf(old); if (k >= 0) arr[k] = it; else arr.push(it); } else arr.push(it);
      blSet('bawah.foto', arr);
      closeModal(); blFotoPaint();
      toast(old ? 'Catatan foto diperbarui.' : 'Foto tersimpan. Catatan ikut tersinkron bersama blangko.', 'ok');
    }
  });
}
async function blFotoDel(i) {
  const B = S.bl, x = blFotos(B.d)[i]; if (!x) return;
  if (!(await confirmBox('Hapus foto catatan ini dari blangko?', 'Ya, hapus'))) return;
  blSet('bawah.foto', blFotos(B.d).filter(y => y !== x));
  blFotoPaint();
  apiM('foto.blangkoDel', { u: x.u, th: x.th }, true, { silent: true }).catch(() => { });
}
function blFotoView(i) {
  const B = S.bl, F = blFotos(B.d), tg = fdA(B.h.ctx.tanggal);
  viewerOpen(F.map(x => ({ url: x.u, th: x.th, title: x.c || x.j, sub: [x.j, x.lok].filter(Boolean).join(' · '), meta: [x.t, x.by].filter(Boolean).join(' · ') })), i, { kicker: 'Catatan bergambar · ' + tg, foot: 'Geser foto untuk berpindah' });
}

const BL_FRESH = {};
function blInit(c0) {
  const B = S.bl; if (!B) return;
  const c = $('#blRoot', c0) || c0;
  if (B.tab === 'hari' && B.h && !B.h.ctx.jumat) {
    blSyncPaint();
    loadThumbs($('.bl-foto', c));
    if (Object.keys(B.dirty).length) blQueue(400);
    const tg0 = B.h.ctx.tanggal;
    if (Date.now() - (BL_FRESH[tg0] || 0) > 15000) {
      BL_FRESH[tg0] = Date.now();
      dcFresh('blangko.hari', { tanggal: tg0 }, () => { if (S.bl === B && AppState.page === 'blangko' && !Object.keys(B.dirty).length && !B.saving && !isTyping()) navigateTo('blangko', { tab: 'hari', tgl: tg0 }); });
    }
    const tg = $('#blTgl', c); if (tg) tg.addEventListener('change', () => { if (tg.value) navigateTo('blangko', { tab: 'hari', tgl: tg.value }); });
    c.addEventListener('click', e => {
      const sb = e.target.closest('[data-ses]');
      if (sb) { B.ses = sb.dataset.ses; $$('[data-ses]', c).forEach(x => x.classList.toggle('on', x === sb)); const km = $('#blKm', c); km.className = 'bl-km ses-' + B.ses; return; }
      const b = e.target.closest('.bl-b[data-k]'); if (!b || b.disabled) return;
      const path = b.dataset.k, cur = blGet(B.d, path), v = cur === b.dataset.v ? '' : b.dataset.v;
      blSet(path, v);
      $$('.bl-b', b.parentElement).forEach(x => { const on = x.dataset.v === v; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
      const m = path.match(/^taman\.apel\.(\d)\.h$/);
      if (m && v === 'Y' && !blGet(B.d, 'taman.apel.' + m[1] + '.j')) { const n = new Date(), j = pad(n.getHours()) + ':' + pad(n.getMinutes()); blSet('taman.apel.' + m[1] + '.j', j); const ji = $(`[data-k="taman.apel.${m[1]}.j"]`, c); if (ji) ji.value = j; }
      blRowPaint(path, c);
    });
    const onIn = e => {
      const el = e.target; if (!el.dataset || !el.dataset.k || el.disabled) return;
      blSet(el.dataset.k, el.type === 'checkbox' ? el.checked : el.value);
      blRowPaint(el.dataset.k, c);
    };
    c.addEventListener('input', e => { if (e.target.type !== 'checkbox') onIn(e); });
    c.addEventListener('change', e => { if (e.target.type === 'checkbox') onIn(e); });
  }
  if (B.tab === 'rekap') loadThumbs(c);
  if (B.tab === 'status') c.addEventListener('click', e => { const r = e.target.closest('[data-bltgl]'); if (r) navigateTo('blangko', { tab: 'hari', tgl: r.dataset.bltgl }); });
}
function blRowPaint(path, c) {
  const m = path.match(/^km\.n\.(\w+)\./); if (!m) return;
  $$('[data-kc]', c).forEach(b => { b.textContent = blKelN(b.dataset.kc); });
  const v = S.bl.d.km.n[m[1]] || {}, s = $(`[data-sum="${m[1]}"]`, c), ci = $(`[data-k="km.n.${m[1]}.cat"]`, c);
  if (s) s.innerHTML = blSum(v);
  if (ci) ci.classList.toggle('need', blNeed(v));
}
function blSet(path, v) {
  const B = S.bl, sec = path.split('.')[0];
  blSetPath(B.d, path, v);
  B.dirty[sec] = (B.dirty[sec] || 0) + 1;
  AppState.lastAct = Date.now();
  blLocalPut(); blQueue(1200); blSyncPaint();
}
let blTimer = null;
function blQueue(ms) { clearTimeout(blTimer); blTimer = setTimeout(() => { blFlush().catch(() => { }); }, ms); }
function blSyncPaint(st) {
  const el = $('#blSync'); if (!el || !S.bl) return;
  const B = S.bl, n = Object.keys(B.dirty).length;
  st = st || (B.saving ? 'busy' : n ? (B.err ? 'err' : 'local') : 'ok');
  const T = { ok: ['ok', 'bi-cloud-check', 'Tersinkron ke server'], busy: ['info', 'bi-arrow-repeat', 'Menyinkronkan\u2026'], local: ['warn', 'bi-phone', 'Tersimpan di HP \u00B7 menunggu kirim'], err: ['bad', 'bi-wifi-off', 'Tersimpan di HP \u00B7 menunggu sinyal'] };
  const t = T[st]; el.innerHTML = `<span class="pill pill-${t[0]}"><i class="bi ${t[1]}"></i> ${t[2]}</span>`;
}
async function blFlush() {
  const B = S.bl; if (!B || !B.h) return true;
  if (B.saving) { B.again = true; return false; }
  const secs = Object.keys(B.dirty); if (!secs.length) { blSyncPaint(); return true; }
  const tgl = B.h.ctx.tanggal, vers = {}, sec = {};
  secs.forEach(k => { vers[k] = B.dirty[k]; sec[k] = clone(B.d[k]); });
  B.saving = true; blSyncPaint();
  try {
    const r = await apiM('blangko.save', { tanggal: tgl, sec: sec, base: B.base }, true, { silent: true });
    if (S.bl !== B) return true;
    const rec = r.data.rec;
    B.h.rec = rec; B.err = '';
    secs.forEach(k => { if (B.dirty[k] === vers[k]) delete B.dirty[k]; if (rec.data._m && rec.data._m[k]) B.base[k] = rec.data._m[k].t; });
    blLocalPut();
    dcPatch('blangko.hari', { tanggal: tgl }, h => { h.rec = rec; });
    const bar = $('#blBar'), pr = $('#blPr'), stp = $('#blSt');
    if (bar) bar.style.width = rec.Progres + '%'; if (pr) pr.textContent = rec.Progres + '% terisi'; if (stp) stp.innerHTML = blStPill(rec.Status);
    if (r.data.ditimpa && r.data.ditimpa.length) toast(r.message, 'info');
    return !Object.keys(B.dirty).length;
  } catch (e) {
    if (S.bl === B) {
      if (B.err !== e.message) toast('Blangko belum terkirim ke server: ' + e.message + ' Isian tetap tersimpan di HP.', 'err');
      B.err = e.message; blQueue(20000);
    }
    return false;
  } finally {
    B.saving = false; blSyncPaint();
    if (B.again) { B.again = false; blQueue(300); }
  }
}
window.addEventListener('online', () => { if (S.bl && S.bl.h && Object.keys(S.bl.dirty).length) blQueue(500); });
window.addEventListener('beforeunload', e => { if (S.bl && S.bl.dirty && Object.keys(S.bl.dirty).length && navigator.onLine) blFlush(); });
function blReload() { navigateTo('blangko', { tab: 'hari', tgl: S.bl.tgl, force: 1 }); }
function blKosong() {
  const B = S.bl, c = B.h.ctx, d = B.d, now = new Date(), hm = pad(now.getHours()) + '.' + pad(now.getMinutes()), past = c.tanggal < todayStr(), out = [];
  BL_SES.forEach(S2 => { if (!past && hm < S2.m) return; const n = c.lok.filter(k => !(d.km.n[k] && d.km.n[k][S2.k])).length; if (n) out.push(n + ' nilai keliling ' + S2.n.toLowerCase()); });
  const t = c.titik.filter(x => !(d.taman.titik[x.no] && d.taman.titik[x.no].t)).length; if (t) out.push(t + ' titik zona belum dicentang');
  const a = d.taman.apel.filter(x => !x.h).length; if (a) out.push(a + ' presensi apel pertamanan');
  if (!d.taman.nilai) out.push('nilai pertamanan hari ini');
  return out;
}
async function blSerah(btn) {
  const B = S.bl, c = B.h.ctx;
  await act(btn, async () => {
    if (Object.keys(B.dirty).length) { const ok = await blFlush(); if (!ok && Object.keys(B.dirty).length) throw new Error('Isian terakhir belum tersinkron ke server. Periksa sinyal lalu coba lagi.'); }
    const kos = blKosong(), need = c.lok.filter(k => blNeed(B.d.km.n[k])).map(k => B.h.def.lok[k].n);
    if (need.length) throw new Error('Lengkapi temuan & tindak lanjut untuk lokasi bernilai K: ' + need.join(', ') + '.');
    openForm({
      title: 'Serahkan blangko ' + fdA(c.tanggal), submit: 'Serahkan',
      fields: [{ k: 'info', t: 'html', html: kos.length ? `<div class="bl-warn"><i class="bi bi-exclamation-triangle"></i><div><b>Masih kosong:</b> ${kos.map(E).join(', ')}. Tetap bisa diserahkan.</div></div>` : '<div class="muted">Semua isian sudah lengkap.</div>' }, { k: 'nama', l: 'Nama pengawas piket', req: true, full: true, ml: 80, help: 'Nama dan jam serah tercatat sebagai pengganti tanda tangan.' }],
      values: { nama: B.h.rec && B.h.rec.PengawasNama ? B.h.rec.PengawasNama : AppState.user.nama },
      save: async d => { const r = await apiM('blangko.kirim', { tanggal: c.tanggal, nama: d.nama }); toast(r.message, 'ok'); closeModal(); blReload(); }
    });
  });
}
function blPeriksa(btn, batal) {
  const t = S.bl.h.ctx.tanggal;
  if (batal) return act(btn, async () => { if (!(await confirmBox('Buka kembali blangko ini agar pengawas bisa mengoreksi?', 'Ya, buka'))) return; const r = await apiM('blangko.periksa', { tanggal: t, batal: true }); toast(r.message, 'ok'); blReload(); });
  openForm({ title: 'Tandai blangko diperiksa', submit: 'Tandai diperiksa', fields: [{ k: 'catatan', l: 'Catatan pemeriksa (opsional)', t: 'textarea', full: true, ml: 1000 }], values: { catatan: (S.bl.h.rec && S.bl.h.rec.CatatanPemeriksa) || '' }, save: async d => { const r = await apiM('blangko.periksa', { tanggal: t, catatan: d.catatan }); toast(r.message, 'ok'); closeModal(); blReload(); } });
}
async function blBadal(btn) {
  const t = S.bl.h.ctx.tanggal;
  if (!(await confirmBox('Catat Anda sebagai <b>badal</b> pengawas piket ' + E(fdA(t)) + '?', 'Ya, saya badal'))) return;
  await act(btn, async () => { const r = await apiM('blangko.badal', { tanggal: t }); toast(r.message, 'ok'); blReload(); });
}

function blStatusHtml() {
  const L = S.bl.list;
  const rows = L.rows.map(r => `<tr class="bl-row" data-bltgl="${r.tanggal}" tabindex="0"><td><b>${E(r.hari)}</b><span class="sub">${E(fdate(r.tanggal))}${r.tanggal === L.today ? ' \u00B7 hari ini' : ''}</span></td>
    <td>${r.jumat ? '<span class="muted">Evaluasi / libur</span>' : `${E(r.pj || '\u2013')}${r.badal ? `<span class="sub">Badal: ${E(r.badal)}</span>` : ''}`}</td>
    <td>${r.jumat ? '' : `${E(r.ctx.zona)} \u00B7 Pekan ${E(r.ctx.pekan)}`}</td>
    <td>${r.jumat ? '' : blStPill(r.status, r.terlambat)}${r.pengawas && r.pengawas !== r.pj ? `<span class="sub">Diisi ${E(r.pengawas)}</span>` : ''}</td>
    <td class="n">${r.jumat ? '' : r.progres + '%'}</td><td class="n">${r.rk && r.rk.k ? `<span class="pill pill-bad">${r.rk.k}</span>` : r.jumat ? '' : '0'}</td></tr>`).join('');
  return `<section class="card-x"><div class="tbl-wrap"><table class="tbl" id="tb_bls"><thead><tr><th>Tanggal</th><th>PJ</th><th>Zona</th><th>Status</th><th class="n">Terisi</th><th class="n">Nilai K</th></tr></thead><tbody>${rows || '<tr><td colspan="6">' + emptyBox('Belum ada blangko') + '</td></tr>'}</tbody></table></div><p class="muted mt1" style="font-size:12px">Ketuk baris untuk membuka blangko tanggal itu. Rentang ${E(fdate(L.from))} \u2013 ${E(fdate(L.to))}.</p></section>`;
}

function blRekapHtml() {
  const R0 = S.bl.rek, h3 = R0.hari.map(x => x.slice(0, 3)), sl = ['P', 'Si', 'So'];
  const cell = x => `<td class="bl-x k-${x === '\u2013' ? 'n' : x || 'e'}">${x || ''}</td>`;
  const kmRows = R0.km.map(r => `<tr><td class="n">${r.no}</td><td><b>${E(r.n)}</b><span class="sub">${E(r.p)}</span></td>${r.cells.map(c => c.map(cell).join('')).join('')}<td class="n">${r.jk ? `<span class="pill pill-bad">${r.jk}</span>` : '0'}</td><td class="bl-cat2">${E(r.catatan.join('; '))}</td></tr>`).join('');
  const kel = `<tr class="bl-kelr"><td></td><td><b>Keliling terlaksana</b></td>${R0.keliling.map(d => d.map(x => `<td class="bl-x">${x ? '\u2713' : ''}</td>`).join('')).join('')}<td></td><td></td></tr>`;
  const v = b => (b ? '\u2713' : '\u2013');
  const tm = R0.taman.map(x => `<tr><td><b>${E(x.hari)}</b></td><td>${E(x.zona)} ${E(x.zonaNama)}</td><td>${E(x.absen.join(', ') || '\u2013')}</td><td class="tc">${v(x.cek.rute)}</td><td class="tc">${v(x.cek.diZona)}</td><td class="tc">${x.truk ? v(x.cek.truk) : ''}</td><td class="n">${x.tuntas}/${x.total}</td><td>${E(x.belum.join('; ') || '\u2013')}</td><td class="tc">${v(x.cek.alat)}</td><td>${E(x.mesin || '\u2013')}</td><td class="tc">${x.nilai ? `<b class="k-${x.nilai}">${x.nilai}</b>` : '\u2013'}</td></tr>`).join('');
  const prev = addD(R0.start, -7), next = addD(R0.start, 7);
  return `<section class="card-x"><div class="row-f between wrap gap2 mb2"><div class="row-f gap1"><button class="btn-x btn-o btn-sm" onclick="navigateTo('blangko',{tab:'rekap',rk:'${prev}'})" aria-label="Pekan sebelumnya"><i class="bi bi-chevron-left"></i></button><b>${E(R0.label)}</b><button class="btn-x btn-o btn-sm" onclick="navigateTo('blangko',{tab:'rekap',rk:'${next}'})" aria-label="Pekan berikutnya"${next > todayStr() ? ' disabled' : ''}><i class="bi bi-chevron-right"></i></button></div><button class="btn-x btn-g btn-sm" onclick="blExport(this)"><i class="bi bi-file-earmark-text"></i> Ekspor Docs/PDF</button></div>
    <div class="bl-stl">${R0.status.map(s => `<button type="button" class="bl-sti" onclick="navigateTo('blangko',{tab:'hari',tgl:'${s.tanggal}'})"><b>${E(s.hari)}</b><small>${E(s.pengawas || s.pj || '\u2013')}</small>${blStPill(s.status, s.terlambat)}${s.jam ? `<small>Diserahkan ${E(s.jam)}</small>` : ''}</button>`).join('')}</div>
    <h3 class="bl-sub mt2">Kamar mandi \u00B7 nilai per keliling</h3>
    <div class="tbl-wrap"><table class="tbl nostk bl-mx"><thead><tr><th rowspan="2" class="n">No</th><th rowspan="2">Lokasi</th>${h3.map(x => `<th colspan="3" class="tc">${E(x)}</th>`).join('')}<th rowspan="2" class="n">K</th><th rowspan="2">Temuan &amp; tindak lanjut</th></tr><tr>${h3.map(() => sl.map(x => `<th class="tc">${x}</th>`).join('')).join('')}</tr></thead><tbody>${kmRows}${kel}</tbody></table></div>
    <p class="muted" style="font-size:12px">P = pagi 08.15 \u00B7 Si = siang 13.00 \u00B7 So = sore 15.15 \u00B7 kosong = belum dinilai \u00B7 \u2013 = bukan jadwal lokasi itu.</p>
    <div class="bl-pemb">${R0.pembinaan.length ? `<i class="bi bi-exclamation-octagon-fill"></i><div><b>Perlu pembinaan</b> (nilai K 3\u00D7 atau lebih dalam sepekan): ${R0.pembinaan.map(x => E(x.nama) + ' (' + x.k + '\u00D7)').join(', ')}</div>` : '<i class="bi bi-check-circle-fill"></i><div>Tidak ada pekerja dengan nilai K 3\u00D7 atau lebih pekan ini.</div>'}</div>
    <p class="muted" style="font-size:12.5px">Jumlah nilai K per pekerja: ${R0.kPekerja.map(x => E(x.nama) + ' ' + x.k).join(' \u00B7 ')}</p>
    <h3 class="bl-sub mt2">Pertamanan</h3>
    <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Hari</th><th>Zona</th><th>Tidak hadir apel</th><th>Rute inti</th><th>Di zona</th><th>Truk</th><th class="n">Titik tuntas</th><th>Belum / susulan</th><th>Alat</th><th>Mesin</th><th>Nilai</th></tr></thead><tbody>${tm}</tbody></table></div>
    ${R0.catatan.length ? `<h3 class="bl-sub mt2">Catatan harian</h3><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Hari</th><th>Kerusakan / kebutuhan material</th><th>Pekerja izin / tidak di lokasi / titik susulan</th></tr></thead><tbody>${R0.catatan.map(x => `<tr><td><b>${E(x.hari)}</b></td><td>${E(x.kerusakan || '\u2013')}</td><td>${E(x.izin || '\u2013')}</td></tr>`).join('')}</tbody></table></div>` : ''}
    ${(R0.foto || []).length ? `<h3 class="bl-sub mt2">Catatan bergambar <small>(${R0.foto.length} foto \u00b7 ikut diekspor sebagai lampiran)</small></h3><div class="bl-rf">${R0.foto.map((x, i) => `<button type="button" class="bl-rfi" onclick="blRekapFoto(${i})"><span class="bl-fth loading" data-thumb="${E(x.th || x.u)}" data-title="${E(x.c || 'Foto')}"></span><span class="bl-rfx">${blFjPill(x.j)}<b>${E(x.hari)}${x.lok ? ' \u00b7 ' + E(x.lok) : ''}</b><small>${E(x.c || '')}</small></span></button>`).join('')}</div>` : ''}
  </section>`;
}
function blRekapFoto(i) {
  const F = (S.bl.rek && S.bl.rek.foto) || [];
  viewerOpen(F.map(x => ({ url: x.u, th: x.th, title: x.c || x.j, sub: [x.hari + ', ' + fdate(x.tanggal), x.j, x.lok].filter(Boolean).join(' \u00b7 '), meta: [x.t, x.by].filter(Boolean).join(' \u00b7 ') })), i, { kicker: 'Catatan bergambar \u00b7 ' + S.bl.rek.label, foot: 'Geser foto untuk berpindah' });
}
function blExport(btn) { return act(btn, async () => { toast('Membuat rekap di Google Drive\u2026'); const r = await apiM('blangko.exportRekap', { start: S.bl.rek.start }, false, { timeout: 280000 }); showExport(r.data, 'Buka Google Docs'); }); }

function blJadwalHtml() {
  const P = S.bl.pj, staff = isStaff();
  const rows = P.rows.map(r => `<tr data-q="${E(rowText(r))}"><td><b>${E(r.hari)}</b><span class="sub">${E(fdate(r.Tanggal))}</span></td><td>${r.Jenis === 'Piket' ? `${E(r.zona)} \u00B7 Pekan ${E(r.pekan)}` : '<span class="muted">\u2013</span>'}</td><td>${r.Jenis === 'Piket' ? `<b>${E(r.PJNama)}</b>${r.PJUser ? '' : ' <span class="pill pill-warn" title="Belum terhubung ke akun SIMOP">tanpa akun</span>'}` : `<span class="pill pill-muted">${E(r.Jenis)}</span> ${E(r.PJNama)}`}</td><td>${E(r.BadalNama || '\u2013')}</td><td>${E(r.Catatan || '')}</td>${staff ? `<td><div class="actions"><button class="btn-x btn-o btn-sm" onclick="pjForm('${r.ID}')" aria-label="Ubah jadwal"><i class="bi bi-pencil"></i></button><button class="btn-x btn-d btn-sm" onclick="pjDel('${r.ID}')" aria-label="Hapus jadwal"><i class="bi bi-trash"></i></button></div></td>` : ''}</tr>`).join('');
  return `<section class="card-x"><div class="tools"><span class="muted" style="font-size:13px">${E(fdate(P.from))} \u2013 ${E(fdate(P.to))} \u00B7 satu penanggung jawab per tanggal</span><span class="grow"></span>${staff ? '<button class="btn-x btn-p btn-sm" onclick="pjForm()"><i class="bi bi-plus-lg"></i> Tambah jadwal</button>' : ''}</div>
    ${P.rows.length ? `<div class="tbl-wrap"><table class="tbl" id="tb_pj"><thead><tr><th>Tanggal</th><th>Zona</th><th>Penanggung jawab</th><th>Badal</th><th>Catatan</th>${staff ? '<th></th>' : ''}</tr></thead><tbody>${rows}</tbody></table></div>` : emptyBox('Belum ada jadwal PJ', staff ? 'Tambahkan jadwal penanggung jawab per tanggal.' : 'Jadwal diatur oleh admin.')}</section>`;
}
function pjForm(id) {
  const P = S.bl.pj, rec = id ? P.rows.find(x => x.ID === id) : null;
  const akun = [{ v: '', l: '\u2014 tanpa akun / isi nama \u2014' }].concat(P.akun.map(a => ({ v: a.user, l: a.nama + ' (@' + a.user + ')' })));
  openForm({
    title: rec ? 'Ubah jadwal ' + fdA(rec.Tanggal) : 'Tambah jadwal PJ', submit: 'Simpan',
    fields: [{ k: 'Tanggal', l: 'Tanggal', t: 'date', req: true }, { k: 'Jenis', l: 'Jenis', t: 'select', opts: ['Piket', 'Evaluasi', 'Libur'] }, { k: 'PJUser', l: 'Akun penanggung jawab', t: 'select', opts: akun, full: true }, { k: 'PJNama', l: 'Nama PJ (bila tanpa akun)', full: true, ml: 80 }, { k: 'BadalUser', l: 'Badal (opsional)', t: 'select', opts: akun, full: true }, { k: 'Catatan', l: 'Catatan', full: true, ml: 200 }],
    values: rec || { Tanggal: todayStr(), Jenis: 'Piket' },
    save: async d => { if (rec) d.ID = rec.ID; const r = await apiM('pj.save', d); toast(r.message, 'ok'); closeModal(); navigateTo('blangko', { tab: 'jadwal' }); }
  });
}
async function pjDel(id) {
  if (!(await confirmBox('Hapus jadwal PJ tanggal ini?', 'Ya, hapus'))) return;
  await act(null, async () => { const r = await apiM('pj.delete', { id: id }); toast(r.message, 'ok'); navigateTo('blangko', { tab: 'jadwal' }); });
}

function blPrint() {
  const B = S.bl, h = B.h, c = h.ctx, d = B.d, rec = h.rec || {}, def = h.def, serah = rec.data && rec.data.serah;
  const ring = (val, opts) => opts.map(o => `<span class="${val === o ? 'on' : ''}">${o}</span>`).join(' ');
  const box = (on, t) => `<span class="box">${on ? '\u2713' : ''}</span>${t}`;
  let no = 0;
  const km = c.lok.map(k => { const L = def.lok[k], v = d.km.n[k] || {}; no++; return (k === 'vvip' ? '<tr class="grp"><td colspan="7">Kerja bakti Kamis 08.30\u201309.30 (dipantau saat keliling pagi)</td></tr>' : '') + `<tr><td class="n">${no}</td><td><b>${E(L.n)}</b></td><td class="p">${E(L.p)}</td>${BL_SES.map(S2 => `<td class="c">${ring(v[S2.k], ['B', 'C', 'K'])}</td>`).join('')}<td class="p">${E(v.cat || '')}</td></tr>`; }).join('');
  const T = d.taman, kh = T.khusus || {};
  const apel = def.tamanPekerja.map((n, i) => { const a = T.apel[i] || {}; return `<tr><td>${E(n)}</td><td class="c">${ring(a.h === 'Y' ? '\u2713' : a.h === 'T' ? '\u2717' : '', ['\u2713', '\u2717'])}</td><td>${E(a.j || '')}</td><td class="p">${E(a.k || '')}</td></tr>`; }).join('');
  const titik = c.titik.map(x => { const v = T.titik[x.no] || {}; return `<tr><td class="n">${x.no}</td><td>${E(x.n)}</td><td class="c">${ring(v.t === 'Y' ? 'Ya' : v.t === 'B' ? 'Blm' : '', ['Ya', 'Blm'])}</td><td class="p">${E(v.c || '')}</td></tr>`; }).join('') + `<tr><td class="n">${c.titik.length + 1}</td><td class="p">Tugas khusus: ${E(kh.tugas || '\u2026\u2026\u2026\u2026')}</td><td class="c">${ring(kh.t === 'Y' ? 'Ya' : kh.t === 'B' ? 'Blm' : '', ['Ya', 'Blm'])}</td><td class="p">${E(kh.c || '')}</td></tr>`;
  const css = '@page{size:330mm 215mm;margin:8mm 10mm}*{box-sizing:border-box;margin:0;padding:0}body{font-family:"Segoe UI",Arial,sans-serif;color:#1b1f1c;font-size:9pt}.top{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #1f6f43;padding-bottom:3px}.top .k{font-size:7.2pt;font-weight:600;color:#555}.top h1{font-size:14pt;color:#1f6f43}.hari{background:#1f6f43;color:#fff;font-weight:800;font-size:15pt;padding:2px 14px;border-radius:5px}.isi{display:flex;gap:14px;margin:5px 0 4px;font-size:9.5pt}.isi span{border-bottom:1px dotted #777;padding:0 6px 1px;flex:1}.isi b{white-space:nowrap}.main{display:grid;grid-template-columns:57fr 43fr;gap:10px}h2{font-size:10pt;color:#fff;padding:2px 7px;border-radius:4px 4px 0 0;display:flex;justify-content:space-between}h2 small{font-weight:400;font-size:8pt}.km h2{background:#1d5fa8}.pt h2{background:#2f7d32}table{width:100%;border-collapse:collapse}th,td{border:1px solid #8f9a93;padding:0 4px;height:7mm;vertical-align:middle}th{background:#eef1ef;font-size:7.6pt;height:auto;padding:2px 3px}td.c{text-align:center;white-space:nowrap;color:#9aa39d}td.c span{display:inline-block;min-width:4.4mm;margin:0 1px}td.c span.on,.ring span.on{color:#000;font-weight:800;border:1.4px solid #000;border-radius:50%}td.n{text-align:center;width:6mm;color:#555}td.p{font-size:7.8pt;color:#333}tr.grp td{background:#f4f6f5;font-size:7.6pt;font-weight:700;color:#555;height:4.6mm}.cek{display:flex;flex-wrap:wrap;gap:3px 14px;font-size:8.4pt;margin:4px 0 2px}.box{display:inline-block;width:3.4mm;height:3.4mm;border:1px solid #555;margin:0 3px 0 6px;text-align:center;line-height:3mm;font-size:7pt;font-weight:800}.ring span{padding:0 2px;margin:0 2px}.ket{font-size:7.4pt;color:#444;margin-top:3px}.sub{font-size:8.4pt;font-weight:700;color:#2f7d32;margin:5px 0 2px}.bawah{display:grid;grid-template-columns:1.5fr 1fr .7fr .7fr;gap:8px;margin-top:6px;min-height:21mm}.bawah div{border:1px solid #8f9a93;border-radius:4px;padding:2px 6px;font-size:8pt}.bawah b{display:block;color:#444}.ttd{text-align:center}.lamp{break-before:page;page-break-before:always}.fg{display:grid;grid-template-columns:repeat(4,1fr);gap:5mm;margin-top:4mm}.fc{break-inside:avoid;font-size:8.4pt}.fc img,.fc .ph{width:100%;height:56mm;object-fit:cover;border:1px solid #8f9a93;border-radius:3px;display:block;margin-bottom:2px}.fc .ph{display:grid;place-items:center;color:#888}.fc p{margin:1px 0}.fc small{color:#666}';
  const FT2 = blFotos(d);
  const html = `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Blangko ${E(c.tanggal)}</title><style>${css}</style></head><body>
  <div class="top"><div><div class="k">BAGIAN PEMBANGUNAN \u2014 PONDOK MODERN DARUSSALAM GONTOR KAMPUS 3 \u201CDARUL MA\u2019RIFAT\u201D</div><h1>BLANGKO HARIAN PENGAWAS PIKET \u00B7 KAMAR MANDI &amp; PERTAMANAN</h1></div><div class="hari">${E(c.hari.toUpperCase())}</div></div>
  <div class="isi"><b>Tanggal:</b><span>${E(fdate(c.tanggal))}</span><b>Pengawas:</b><span style="flex:2">${E(rec.PengawasNama || '')}</span><b class="ring">Pekan: ${ring(c.pekan, ['A', 'B'])}</b><b>Diserahkan jam:</b><span>${E(serah ? serah.jam : '')}</span></div>
  <div class="main"><div class="km"><h2>A. KAMAR MANDI <small>3\u00D7 keliling: pagi 08.15 \u00B7 siang 13.00 \u00B7 sore 15.15</small></h2>
  <table><thead><tr><th rowspan="2">No</th><th rowspan="2" style="width:20%">Lokasi (urut rute)</th><th rowspan="2" style="width:16%">Pekerja</th><th colspan="3">NILAI</th><th rowspan="2" style="width:30%">Temuan &amp; tindak lanjut</th></tr><tr><th>Pagi</th><th>Siang</th><th>Sore</th></tr></thead><tbody>${km}</tbody></table>
  <div class="cek"><span>${box(d.km.siang, 'Siang: ' + E(c.kmSiang))}</span><span>${box(d.km.sore, 'Sore: keran &amp; pompa mati')}</span></div><div class="ket">${E(def.ket.km)}</div></div>
  <div class="pt"><h2>B. PERTAMANAN <small>${E(c.zona)} \u00B7 ${E(c.zonaNama)}</small></h2>
  <table><thead><tr><th style="width:30%">Pekerja (apel 07.00)</th><th>Hadir</th><th>Jam datang</th><th style="width:38%">Keterangan</th></tr></thead><tbody>${apel}</tbody></table>
  <div class="cek"><span>${box(T.rute, 'Pagi: Rute Harian Inti bersih')}</span><span>${box(T.diZona, 'Siang: pekerja di zona hari ini')}</span>${c.truk ? `<span>${box(T.truk, 'Truk sampah jalan')}</span>` : ''}</div>
  <div class="sub">Titik zona hari ini (dicentang saat keliling sore)</div>
  <table><thead><tr><th>No</th><th style="width:50%">Titik</th><th style="width:17%">Tuntas</th><th style="width:27%">Catatan</th></tr></thead><tbody>${titik}</tbody></table>
  <div class="cek"><span>${box(T.alat, 'Alat dicuci &amp; disimpan')}</span><span class="ring">Mesin rumput: ${ring(T.mesin, ['Baik', 'Servis'])}</span><span class="ring">Nilai hari ini: ${ring(T.nilai, ['B', 'C', 'K'])}</span></div>
  <div class="ket">${E(def.ket.A)} ${E(def.ket.B)}</div></div></div>
  <div class="bawah"><div><b>Kerusakan / kebutuhan material esok hari:</b>${E(d.bawah.kerusakan || '')}</div><div><b>Pekerja izin / tidak di lokasi / titik susulan:</b>${E(d.bawah.izin || '')}</div><div class="ttd"><b>Pengawas Piket</b><br>${serah ? E(serah.nama) + '<br><small>diserahkan ' + E(serah.jam) + '</small>' : '<br>( \u2026\u2026\u2026\u2026 )'}</div><div class="ttd"><b>Diperiksa Pelaksana Pembangunan</b><br>${rec.Status === 'Diperiksa' ? E(rec.DiperiksaOleh) : '<br>( \u2026\u2026\u2026\u2026 )'}</div></div>
  ${FT2.length ? `<div class="lamp"><h2 style="background:#1f6f43">LAMPIRAN \u00b7 CATATAN BERGAMBAR <small>${E(c.hari)}, ${E(fdate(c.tanggal))}</small></h2><div class="fg">${FT2.map((x, i) => { const src = AppState.img[x.th || x.u] || AppState.full[x.u] || ''; return `<div class="fc">${src ? `<img alt="" src="${src}">` : '<div class="ph">foto belum dimuat</div>'}<b>${i + 1}. ${E(x.j || '')}${x.lok ? ' \u00b7 ' + E(x.lok) : ''}</b><p>${E(x.c || '')}</p><small>${E([x.t, x.by].filter(Boolean).join(' \u00b7 '))}</small></div>`; }).join('')}</div></div>` : ''}
  <script>setTimeout(function(){window.print()},300)<\/script></body></html>`;
  const w = window.open('', '_blank');
  if (!w) { toast('Jendela cetak diblokir browser. Izinkan pop-up untuk SIMOP.', 'err'); return; }
  w.document.open(); w.document.write(html); w.document.close();
}

function blWidget(b) {
  if (!b) return emptyMini('Data blangko belum tersedia.');
  if (b.jumat) return emptyMini("Jum'at \u00B7 evaluasi mingguan, pekerja libur.");
  const rk = b.rk || { km: {}, k: 0, tt: [0, b.nTitik || 0], nt: '' }, km = rk.km || {};
  const pj = b.pj ? (b.pj.badal ? b.pj.badal + ' (badal)' : b.pj.nama) : '';
  return `<div class="bl-w"><div class="row-f between gap1 wrap"><div><div class="wg-sub">PJ hari ini</div><b>${E(pj || 'Belum ada jadwal')}</b></div>${blStPill(b.status, b.terlambat)}</div>
    <div class="progress-x mt1" aria-hidden="true"><i style="width:${b.progres}%"></i></div><small class="muted">${b.progres}% terisi${b.pengawas ? ' \u00B7 ' + E(b.pengawas) : ''}</small>
    <div class="bl-wk">${BL_SES.map(S2 => { const x = km[S2.k] || [0, b.nLok || 0]; return `<span class="${x[1] && x[0] >= x[1] ? 'ok' : ''}"><small>${S2.n}</small><b>${x[0]}/${x[1]}</b></span>`; }).join('')}</div>
    <div class="wg-sub">KM nilai K: <b class="${rk.k ? 'k-K' : ''}">${rk.k || 0}</b> \u00B7 Titik tuntas ${rk.tt[0]}/${rk.tt[1]}${rk.nt ? ' \u00B7 Nilai taman ' + E(rk.nt) : ''}</div>
    <div class="wg-sub">${E(b.zona)} ${E(b.zonaNama)} \u00B7 Pekan ${E(b.pekan)}${b.truk ? ' \u00B7 hari truk' : ''}</div></div>`;
}
function dashPengawas(d) {
  const b = d.blangko, nama = String(AppState.user.nama || '');
  const jd = (d.pjSaya || []).map(x => `<div class="mini-i"><span class="av">${E(x.hari.slice(0, 3))}</span><span class="tx"><b>${E(fdA(x.Tanggal))}</b><small class="muted d-block">${E(x.ctx.zona)} ${E(x.ctx.zonaNama)} \u00B7 Pekan ${E(x.ctx.pekan)}${x.badal ? ' \u00B7 sebagai badal' : ''}</small></span></div>`).join('');
  return `<div class="dh fade-in"><div><h1>Ahlan wa Sahlan, <span>${E(nama)}</span></h1><p>${fdA(d.tanggal)} \u00B7 Pengawas piket Kamar Mandi &amp; Pertamanan</p></div><div class="dh-acts"><button class="btn-x btn-p" onclick="navigateTo('blangko',{tab:'hari',tgl:'${d.tanggal}'})"><i class="bi bi-pencil-square"></i> Isi blangko hari ini</button></div></div>
  <div class="two"><section class="card-x"><div class="card-h"><div><h3 style="font-size:16px">Blangko hari ini</h3><p>${E(b.hari)} \u00B7 keliling 08.15 \u00B7 13.00 \u00B7 15.15 \u00B7 serah 16.00</p></div></div>${blWidget(b)}</section>
  <section class="card-x"><div class="card-h"><div><h3 style="font-size:16px">Jadwal piket saya</h3><p>3 pekan ke depan</p></div></div><div class="mini-l">${jd || emptyMini('Belum ada jadwal atas nama Anda. Lihat menu Blangko \u2192 Jadwal PJ.')}</div></section></div>`;
}

document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.slot[data-preview]')) { e.preventDefault(); e.target.click(); }
  if (e.key === 'Escape') closeDrawer();
});
const WA_CARD = [['kirim', 'bi-truck', 'Barang untuk dikirim', 'Pesanan Toko KUK yang belum dikirim, per lokasi & pemesan'], ['hadir', 'bi-people', 'Kehadiran harian', 'Jumlah hadir shift pagi & siang, izin, ghoib'], ['keuangan', 'bi-wallet2', 'Rekap keuangan', 'Tambal Sulam & Proyek: minggu ini, sebelumnya, total'], ['tagihan', 'bi-receipt', 'Tagihan Toko KUK', 'Barang terkirim yang belum dibayar, per bagian']];
PAGES.wa = async function () {
  const c = await api('wa.config');
  S.wa = { c: c };
  return { html: waHtml(), init: () => { if (S.waSel) waPick(S.waSel, true); } };
};
function waHtml() {
  const c = S.wa.c;
  const warn = !c.ada ? `<div class="banner" role="status"><i class="bi bi-plug"></i><div class="grow"><b>WhatsApp belum terhubung</b><div class="t2">${isSuper() ? 'Isi token Fonnte dan daftar grup tujuan di bagian Pengaturan di bawah.' : 'Minta Super Admin mengisi token Fonnte di menu ini.'} Sementara itu pesan tetap bisa disusun lalu disalin.</div></div></div>`
    : !c.targets.length ? `<div class="banner" role="status"><i class="bi bi-people"></i><div class="grow"><b>Belum ada grup tujuan</b><div class="t2">${isSuper() ? 'Tambahkan grup tujuan di Pengaturan di bawah.' : 'Minta Super Admin menambahkan grup tujuan.'}</div></div></div>` : '';
  return `<div class="page-head"><div><h1>Kirim WhatsApp</h1><p>Susun laporan otomatis dari data SIMOP, periksa, lalu kirim ke grup WhatsApp lewat Fonnte. Teks bisa diubah sebelum dikirim.</p></div></div>${warn}
  <div class="wa-grid" role="group" aria-label="Jenis pesan">${WA_CARD.map(x => `<button type="button" class="wa-card${S.waSel === x[0] ? ' on' : ''}" data-waj="${x[0]}" onclick="waPick('${x[0]}')"><i class="bi ${x[1]}"></i><b>${E(x[2])}</b><span>${E(x[3])}</span></button>`).join('')}</div>
  <div id="waBox">${S.waSel ? '' : `<div class="card-x">${emptyBox('Pilih jenis pesan di atas', 'Pesan disusun otomatis dari data terbaru.')}</div>`}</div>
  ${isSuper() ? waSetHtml() : ''}`;
}
function waPick(j, keep) {
  S.waSel = j;
  $$('[data-waj]').forEach(b => b.classList.toggle('on', b.dataset.waj === j));
  const c = S.wa.c, opt = j === 'hadir' ? `<input type="date" class="inp" style="width:auto" id="waTgl" value="${E((S.waOpt && S.waOpt.tgl) || todayStr())}" onchange="waLoad()" aria-label="Tanggal">` : j === 'keuangan' ? `<select class="inp" style="width:auto" id="waWk" onchange="waLoad()" aria-label="Minggu"><option value="${cycStart(todayStr())}">Minggu ini</option><option value="${addD(cycStart(todayStr()), -7)}">Minggu lalu</option></select>` : '';
  const card = WA_CARD.find(x => x[0] === j);
  $('#waBox').innerHTML = `<div class="wa-wrap fade-in"><section class="card-x"><div class="card-h"><div><h2>${E(card[2])}</h2><p>Teks bisa diubah. Format WhatsApp: *tebal*, _miring_.</p></div><div class="row-f gap1 wrap">${opt}<button type="button" class="btn-x btn-o btn-sm" onclick="waLoad()"><i class="bi bi-arrow-clockwise"></i> Susun ulang</button></div></div>
      <textarea class="inp" id="waText" rows="16" style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:13px" oninput="waBubble()" aria-label="Teks pesan"></textarea>
      <div class="row-f gap1 wrap mt1"><button type="button" class="btn-x btn-o btn-sm" onclick="waCopy()"><i class="bi bi-clipboard"></i> Salin teks</button>${navigator.share ? '<button type="button" class="btn-x btn-o btn-sm" onclick="waShare()"><i class="bi bi-share"></i> Bagikan\u2026</button>' : ''}<span class="muted" id="waLen" style="font-size:12px;margin-left:auto"></span></div></section>
    <section class="card-x"><div class="card-h"><div><h2>Pratinjau &amp; kirim</h2><p>Begini tampilan pesan di WhatsApp.</p></div></div><div class="wa-phone"><div class="wa-bub" id="waBub"><span class="spin-sm"></span> Menyusun pesan\u2026</div></div>
      <span class="lbl mt2">Kirim ke</span>${c.targets.length ? `<div class="wa-tg">${c.targets.map((t, i) => `<label><input type="checkbox" class="check" value="${E(t.id)}"${i === 0 ? ' checked' : ''}> ${E(t.nama)}<small>${E(t.id.replace(/@g\.us$/, ' (grup)'))}</small></label>`).join('')}</div>` : '<div class="muted" style="font-size:13px">Belum ada tujuan terdaftar.</div>'}
      <button type="button" class="btn-x btn-g mt2" style="width:100%" id="waGo" onclick="waSendUI(this)"${c.ada && c.targets.length ? '' : ' disabled'}><i class="bi bi-whatsapp"></i> Kirim lewat Fonnte</button></section></div>`;
  if (!keep || !S.waText) waLoad(); else { $('#waText').value = S.waText; waBubble(); }
}
async function waLoad() {
  const j = S.waSel, ta = $('#waText'); if (!j || !ta) return;
  const p = { jenis: j };
  if (j === 'hadir' && $('#waTgl')) { p.tanggal = $('#waTgl').value; S.waOpt = { tgl: p.tanggal }; }
  if (j === 'keuangan' && $('#waWk')) p.start = $('#waWk').value;
  ta.disabled = true; $('#waBub').innerHTML = '<span class="spin-sm"></span> Menyusun pesan\u2026';
  try {
    const r = await api('wa.preview', p, true);
    if (S.waSel !== j || !$('#waText')) return;
    ta.value = r.text; S.waText = r.text; waBubble();
  } catch (e) { $('#waBub').innerHTML = `<span style="color:#b91c1c">${E(e.message)}</span>`; }
  finally { if ($('#waText')) $('#waText').disabled = false; }
}
function waFmt(t) {
  return E(t).replace(/\*([^*\n]+)\*/g, '<b>$1</b>').replace(/(^|[\s(])_([^_\n]+)_/g, '$1<i>$2</i>').replace(/~([^~\n]+)~/g, '<s>$1</s>');
}
function waBubble() {
  const t = ($('#waText') || {}).value || ''; S.waText = t;
  const b = $('#waBub'); if (b) b.innerHTML = t ? waFmt(t) : '<span class="muted">(pesan kosong)</span>';
  const l = $('#waLen'); if (l) { l.textContent = t.length.toLocaleString('id-ID') + ' / 6.000 huruf'; l.style.color = t.length > 6000 ? '#dc2626' : ''; }
}
function waCopy() {
  const t = ($('#waText') || {}).value || ''; if (!t) return;
  (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('Teks pesan disalin. Tempel di WhatsApp.', 'ok')).catch(() => { const ta = $('#waText'); ta.select(); toast('Tekan Ctrl+C / tahan lalu Salin.'); });
}
function waShare() { const t = ($('#waText') || {}).value || ''; if (t && navigator.share) navigator.share({ text: t }).catch(() => { }); }
function waSendUI(btn) {
  return act(btn, async () => {
    const t = ($('#waText') || {}).value.trim(), tg = $$('.wa-tg input:checked').map(x => x.value);
    if (!t) throw new Error('Pesan masih kosong.');
    if (t.length > 6000) throw new Error('Pesan terlalu panjang (maks. 6.000 huruf).');
    if (!tg.length) throw new Error('Centang minimal satu grup tujuan.');
    const nama = tg.map(id => (S.wa.c.targets.find(x => x.id === id) || { nama: id }).nama);
    if (!(await confirmBox('Kirim pesan ini ke <b>' + E(nama.join(', ')) + '</b>?', 'Ya, kirim'))) return;
    let ok = 0;
    for (const id of tg) {
      try { const r = await apiM('wa.send', { target: id, text: t, jenis: S.waSel }); ok++; toast(r.message, 'ok'); }
      catch (e) { toast('Gagal ke ' + ((S.wa.c.targets.find(x => x.id === id) || {}).nama || id) + ': ' + e.message, 'err'); }
    }
    if (ok === tg.length) toast('Semua pesan terkirim (' + ok + ').', 'ok');
  });
}
const waRow = (t) => `<div class="row-t"><input class="inp wa-n" placeholder="Nama, mis. Grup Pembangunan G3" value="${E((t && t.nama) || '')}" maxlength="60" aria-label="Nama tujuan"><input class="inp wa-i" placeholder="ID grup (\u2026@g.us) atau nomor 62812\u2026" value="${E((t && t.id) || '')}" aria-label="ID tujuan" autocomplete="off"><button type="button" class="icon-btn" onclick="this.parentElement.remove()" aria-label="Hapus tujuan"><i class="bi bi-x-lg"></i></button></div>`;
function waSetHtml() {
  const c = S.wa.c;
  return `<section class="card-x wa-set mt2" id="waSet"><div class="card-h"><div class="row-f gap2"><div class="ico"><i class="bi bi-gear"></i></div><div><h2>Pengaturan Fonnte</h2><p>Khusus Super Admin. Token disimpan di server dan tidak ditampilkan utuh.</p></div></div></div>
    <div class="form-grid" style="max-width:760px"><div class="full"><label class="lbl" for="waTok">Token Fonnte</label><input class="inp" id="waTok" type="password" autocomplete="off" placeholder="${c.ada ? 'Tersimpan: ' + E(c.token) + ' \u2014 isi untuk mengganti' : 'Tempel token dari fonnte.com'}"><div class="help">Cara mendapatkan: masuk ke fonnte.com \u2192 menu <b>Device</b> \u2192 hubungkan nomor WhatsApp (scan QR) \u2192 salin <b>Token</b>.</div></div></div>
    <span class="lbl mt2">Tujuan pesan (grup atau nomor)</span><div id="waRows" style="max-width:760px">${(c.targets.length ? c.targets : [null]).map(waRow).join('')}</div>
    <div class="row-f gap1 wrap"><button type="button" class="btn-x btn-o btn-sm" onclick="$('#waRows').insertAdjacentHTML('beforeend',waRow())"><i class="bi bi-plus-lg"></i> Tambah tujuan</button><button type="button" class="btn-x btn-o btn-sm" onclick="waGroupsUI(false,this)"${c.ada ? '' : ' disabled title="Simpan token dulu"'}><i class="bi bi-list-ul"></i> Ambil daftar grup</button><button type="button" class="btn-x btn-o btn-sm" onclick="waGroupsUI(true,this)"${c.ada ? '' : ' disabled'} title="Gunakan sekali saat baru bergabung ke grup"><i class="bi bi-arrow-repeat"></i> Perbarui dari WhatsApp</button></div>
    <div id="waGrp" class="mt1"></div>
    <div class="row-f gap1 wrap mt2"><button type="button" class="btn-x btn-p" onclick="waSaveCfg(this,false)"><i class="bi bi-save"></i> Simpan pengaturan</button>${c.ada ? '<button type="button" class="btn-x btn-d btn-sm" onclick="waSaveCfg(this,true)"><i class="bi bi-trash"></i> Hapus token</button>' : ''}</div></section>`;
}
function waRowsGet() { return $$('#waRows .row-t').map(r => ({ nama: r.querySelector('.wa-n').value.trim(), id: r.querySelector('.wa-i').value.trim() })).filter(x => x.id); }
function waSaveCfg(btn, hapus) {
  return act(btn, async () => {
    if (hapus && !(await confirmBox('Hapus token Fonnte? Pengiriman WhatsApp akan berhenti sampai token diisi lagi.', 'Ya, hapus'))) return;
    const r = await apiM('wa.configSave', { token: hapus ? '' : $('#waTok').value.trim(), hapusToken: !!hapus, targets: waRowsGet() });
    toast(r.message, 'ok'); dcPatch('wa.config', {}, d => Object.assign(d, r.data)); navigateTo('wa', { force: true });
  });
}
function waGroupsUI(refresh, btn) {
  return act(btn, async () => {
    if (refresh && !(await confirmBox('Minta Fonnte memperbarui daftar grup dari WhatsApp? Lakukan hanya bila baru bergabung ke grup baru (terlalu sering bisa membuat nomor diblokir).', 'Ya, perbarui'))) return;
    const r = await apiM('wa.groups', { refresh: !!refresh });
    const gs = r.data.groups;
    $('#waGrp').innerHTML = gs.length ? `<div class="wa-tg" style="max-width:760px">${gs.map(g => `<label><span class="grow">${E(g.nama)}</span><small>${E(g.id)}</small><button type="button" class="btn-x btn-o btn-sm" onclick="waAddGrp(this)" data-id="${E(g.id)}" data-nama="${E(g.nama)}"><i class="bi bi-plus-lg"></i> Pakai</button></label>`).join('')}</div>` : '<div class="muted">Tidak ada grup. Pastikan nomor WhatsApp sudah bergabung ke grupnya, lalu tekan "Perbarui dari WhatsApp".</div>';
  });
}
function waAddGrp(b) {
  if (waRowsGet().some(x => x.id === b.dataset.id)) return toast('Grup ini sudah ada di daftar tujuan.', '');
  const empty = $$('#waRows .row-t').find(r => !r.querySelector('.wa-i').value.trim());
  if (empty) { empty.querySelector('.wa-n').value = b.dataset.nama; empty.querySelector('.wa-i').value = b.dataset.id; }
  else $('#waRows').insertAdjacentHTML('beforeend', waRow({ nama: b.dataset.nama, id: b.dataset.id }));
  toast('Ditambahkan. Klik "Simpan pengaturan" agar tersimpan.', 'ok');
}

(function init() {
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || /^(localhost|127.0.0.1)$/.test(location.hostname))) window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => { }); });
  let t = 'light';
  try { t = localStorage.getItem('simop-theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'); } catch (e) { }
  setTheme(t);
  const saved = readToken();
  if (!gasConfigured()) { showLogin('Alamat server belum diatur. Isi GAS_URL di file js' + '/config.js dengan URL Web App (diakhiri /exec).'); return; }
  if (!saved) showLogin();
  else {
  document.body.classList.add('auth-mode');
  $('#app-container').innerHTML = bootHtml();
  const si = readSessInfo();
  if (si && si.user && si.menu) applySession({ token: saved, user: si.user, menu: si.menu, config: si.config || {} });
  gasPost('resumeSession', [saved]).then(
    res => {
      if (res && res.success) {
        if (!si || JSON.stringify(si.menu) !== JSON.stringify(res.data.menu) || si.user.role !== res.data.user.role) { AppState.seq++; applySession(res.data); }
        else if (JSON.stringify((si.config || {}).sb || null) !== JSON.stringify(res.data.config.sb || null)) { AppState.seq++; applySession(res.data); }
        else { AppState.user = res.data.user; AppState.config = res.data.config; sbSetConfig(res.data.config.sb); saveSessInfo(res.data); buildCheck(res.data.config); }
      } else if (si) { forceLogout(res && res.code === 'AUTH' ? 'Sesi berakhir. Silakan masuk kembali.' : (res && res.message)); }
      else { clearToken(); showLogin(res && res.code === 'AUTH' ? '' : (res && res.message)); }
    },
    e => { if (!si) showLogin(e.message || 'Koneksi gagal. Periksa jaringan lalu coba lagi.'); else toast('Koneksi ke server bermasalah. Menampilkan data terakhir di perangkat.', 'err'); });
  }
  gasGet('publicConfig').then(r => {
    if (r && r.success && !AppState.token) {
      AppState.config = r.data; document.title = r.data.appName;
      const h = $('#lgTitle'); if (h) h.textContent = 'Masuk ke ' + r.data.appName;
    }
  }).catch(() => { });
})();

PAGES.rekapmat = async function (o) {
  o = o || {};
  const prev = S.rmat || {};
  const cur = cycStart(todayStr());
  const modeTS = o.modeTS || prev.modeTS || 'ini', modePR = o.modePR || prev.modePR || 'ini';
  const pick = (mode, chosen) => mode === 'semua' ? { all: true } : { start: mode === 'lalu' ? addD(cur, -7) : mode === 'pilih' ? (chosen || cur) : cur };
  const qTS = pick(modeTS, o.startTS || prev.startTS), qPR = pick(modePR, o.startPR || prev.startPR);
  const [ts, pr] = await Promise.all([api('mat.rekap', Object.assign({ bagian: 'Tambal Sulam' }, qTS)), api('mat.rekap', Object.assign({ bagian: 'Proyek' }, qPR))]);
  S.rmat = { modeTS: modeTS, modePR: modePR, startTS: ts.all ? '' : ts.start, startPR: pr.all ? '' : pr.start, ts: ts, pr: pr, patokanPR: pr.patokan || '' };
  const sortir = (key, d) => {
    const mode = key === 'TS' ? modeTS : modePR, other = key === 'TS' ? 'modeTS' : 'modePR', sk = key === 'TS' ? 'startTS' : 'startPR';
    const modeSel = `<select class="inp" style="width:auto" aria-label="Sortir minggu ${key}" id="rmMode${key}" onchange="navigateTo('rekapmat',{${other}:this.value})">${[['ini', 'Minggu ini'], ['lalu', 'Minggu lalu'], ['semua', 'Semua'], ['pilih', 'Atur minggu ke-']].map(x => `<option value="${x[0]}"${mode === x[0] ? ' selected' : ''}>${x[1]}</option>`).join('')}</select>`;
    const weekSel = mode === 'pilih' ? `<select class="inp" style="width:auto" aria-label="Minggu ke-" id="rmWeek${key}" onchange="navigateTo('rekapmat',{${other}:'pilih',${sk}:this.value})">${d.weeks.map(w => `<option value="${w.start}"${w.start === d.start ? ' selected' : ''}>${E(w.label)}</option>`).join('')}</select>` : '';
    return `<span class="row-f gap1 wrap">${modeSel}${weekSel}</span>`;
  };
  const per = d => d.all ? d.label + ' \u00B7 ' + fdate(d.start) + ' \u2013 ' + fdate(d.end) : d.label + ' \u00B7 ' + fdate(d.start) + ' \u2013 ' + fdate(d.end);
  const tbl = d => {
    const rows = d.items.map((m, i) => `<tr><td class="c-no">${i + 1}</td><td class="c-nm"><b>${E(m.Material)}</b><span class="sub hide-xs">${fdate(m.Tanggal)}</span></td><td class="n c-jml"><span class="hide-xs">${num(m.Jumlah)}</span><span class="only-xs muted">${fdate(m.Tanggal)} \u00B7 ${num(m.Jumlah)} ${E(m.Satuan || '')} @ ${Rp(m.HargaSatuan)}</span></td><td class="c-sat">${E(m.Satuan || '\u2013')}</td><td class="n c-hrg">${Rp(m.HargaSatuan)}</td><td class="n c-tot"><b>${Rp(m.Total)}</b></td><td class="c-pg"><span class="pill pill-muted"><i class="bi bi-truck"></i> ${E(m.NamaPengirim || '\u2013')}</span></td></tr>`).join('');
    const g = d.bagian === 'Tambal Sulam' ? 'ts' : 'pr';
    return `<div class="tbl-wrap"><table class="tbl nostk tbl-rm"><thead><tr><th>No</th><th>Nama barang</th><th class="n">Jml</th><th>Satuan</th><th class="n">Harga satuan</th><th class="n">Total subtotal</th><th>Pengirim</th></tr></thead><tbody>${rows || '<tr><td colspan="7" class="muted tc">Belum ada barang terkirim pada periode ini</td></tr>'}<tr class="tot-${g}"><td colspan="5">TOTAL ANGGARAN ${E(d.bagian.toUpperCase())}:</td><td class="n">${Rp(d.total)}</td><td></td></tr></tbody></table></div>`;
  };
  return `<div class="page-head"><div><h1>Rekapan mingguan pembayaran</h1><p>Rekapitulasi tagihan material terkirim Kamis\u2013Rabu, dengan penomoran minggu Tambal Sulam dan Proyek masing-masing.</p></div></div>
  <section class="card-x"><div class="tools" style="margin:0">
    <span class="fw7" style="font-size:13px">MINGGU TAMBAL SULAM:</span>${sortir('TS', ts)}
    <span class="pill pill-ts">${E(per(ts))}</span>
    <span class="grow"></span>
    <button class="btn-x btn-g" onclick="rekapMatExport(this)"><i class="bi bi-file-earmark-spreadsheet"></i> Export ke Spreadsheet</button>
  </div></section>
  <div class="kpi-grid k3 rm-k" style="margin-top:1.25rem">
    ${kpi('', 'Total Tambal Sulam', 'bi-tools', `<span style="font-size:22px;color:var(--em)">${Rp(ts.total)}</span>`, ts.items.length + ' barang terkirim')}
    ${kpi('', 'Total Proyek', 'bi-building', `<span style="font-size:22px;color:var(--primary-deep)">${Rp(pr.total)}</span>`, pr.items.length + ' barang terkirim')}
    ${kpi('dark', 'Grand total (TS + Proyek)', 'bi-wallet2', `<span style="font-size:22px">${Rp(ts.total + pr.total)}</span>`, (ts.items.length + pr.items.length) + ' total item')}
  </div>
  <div class="two wide">
    <div class="grp grp-ts"><div class="grp-h"><span>REKAPAN TAMBAL SULAM<small class="grp-sub">${E(per(ts))}</small></span><span class="pill">${ts.items.length} item</span></div><div class="grp-b">${tbl(ts)}</div></div>
    <div class="grp grp-pr"><div class="grp-h"><span>REKAPAN PROYEK<small class="grp-sub">${E(per(pr))}</small></span><span class="pill">${pr.items.length} item</span></div><div class="grp-b">
      <div class="form-grid mb2">
        <div><label class="lbl" for="rmPat">Tgl mulai Proyek (M-1)</label>${isStaff() ? `<input type="date" class="inp" id="rmPat" value="${E(S.rmat.patokanPR)}" onchange="rekapMatPatokan(this.value)">` : `<div class="inp" id="rmPat" style="display:flex;align-items:center;background:var(--surface-2)">${S.rmat.patokanPR ? fdate(S.rmat.patokanPR) : '\u2013'}</div>`}</div>
        <div><span class="lbl">Sortir minggu (Proyek)</span>${sortir('PR', pr)}</div>
      </div>
      <div class="row-f between wrap gap1 mb2"><span class="pill pill-brand">${E(per(pr))}</span><button class="btn-x btn-o btn-sm" onclick="navigateTo('rekapmat',{modePR:S.rmat.modeTS,startPR:S.rmat.startTS})"><i class="bi bi-arrow-repeat"></i> Samakan dgn minggu TS</button></div>
      ${tbl(pr)}</div></div>
  </div>`;
};
function rekapMatExport(btn) {
  return act(btn, async () => { toast('Membuat spreadsheet di Google Drive\u2026'); const r = await apiM('rekap.exportMat', { startTS: S.rmat.startTS, startPR: S.rmat.startPR, allTS: S.rmat.ts.all, allPR: S.rmat.pr.all }); showExport(r.data, 'Buka Spreadsheet'); });
}
async function rekapMatPatokan(tgl) {
  if (!tgl) return;
  await act(null, async () => { const r = await apiM('keu.patokan', { Bagian: 'Proyek', Tanggal: tgl }); toast(r.message, 'ok'); navigateTo('rekapmat'); });
}

function stackTables(root) {
  $$('table.tbl:not(.mxt):not(.nostk):not([data-stk])', root || document).forEach(t => {
    const heads = $$('thead tr:last-child th', t).map(th => th.textContent.trim());
    if (!heads.length) return;
    t.setAttribute('data-stk', '1'); t.classList.add('stk');
    $$('tbody tr', t).forEach(tr => {
      let col = 0;
      Array.from(tr.children).forEach(td => {
        const span = Number(td.getAttribute('colspan') || 1);
        if (span === 1 && heads[col]) td.setAttribute('data-label', heads[col]);
        col += span;
      });
    });
  });
}
(function () {
  const box = document.getElementById('app-container');
  let pending = false;
  new MutationObserver(() => { if (pending) return; pending = true; requestAnimationFrame(() => { pending = false; stackTables(box); }); }).observe(box, { childList: true, subtree: true });
  const mb = document.getElementById('appModalBody');
  if (mb) new MutationObserver(() => stackTables(mb)).observe(mb, { childList: true, subtree: true });
})();

(function pullToRefresh() {
  const TH = 70, MAX = 110, MIN_SPIN = 650;
  let y0 = null, dy = 0, busy = false;
  const ind = document.createElement('div');
  ind.className = 'ptr'; ind.setAttribute('aria-hidden', 'true');
  ind.innerHTML = '<div class="ptr-c"><span class="ptr-ring"></span><span class="ptr-spin"></span><i class="bi bi-arrow-down ptr-ic"></i><i class="bi bi-check-lg ptr-ok"></i></div>';
  document.body.appendChild(ind);
  const blocked = t => {
    if (!AppState.token || busy || document.body.classList.contains('modal-open') || document.body.classList.contains('drawer-open')) return true;
    if (window.scrollY > 0) return true;
    for (let el = t; el && el !== document.body; el = el.parentElement) if (el.scrollTop > 0) return true;
    return false;
  };
  const show = d => {
    const p = Math.min(d, MAX), k = Math.min(1, d / TH);
    ind.classList.add('pull');
    ind.style.setProperty('--y', (p - 56) + 'px'); ind.style.setProperty('--p', k.toFixed(3)); ind.style.opacity = Math.min(1, k * 1.4);
    ind.classList.toggle('ready', d >= TH);
  };
  const hide = () => { ind.classList.remove('pull', 'ready', 'spin', 'done'); ind.style.removeProperty('--y'); ind.style.removeProperty('--p'); ind.style.opacity = ''; };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  window.addEventListener('touchstart', e => { if (e.touches.length !== 1 || blocked(e.target)) { y0 = null; return; } y0 = e.touches[0].clientY; dy = 0; }, { passive: true });
  window.addEventListener('touchmove', e => { if (y0 === null) return; dy = e.touches[0].clientY - y0; if (dy <= 0 || window.scrollY > 0) { y0 = null; hide(); return; } show(dy * 0.55); }, { passive: true });
  window.addEventListener('touchend', async () => {
    if (y0 === null) return;
    const go = dy * 0.55 >= TH; y0 = null;
    if (!go) return hide();
    busy = true;
    ind.classList.remove('pull', 'ready'); ind.classList.add('spin');
    ind.style.setProperty('--y', (TH - 50) + 'px'); ind.style.opacity = 1;
    const t0 = Date.now();
    let ok = false;
    try { ok = (await navigateTo(AppState.page, { force: true })) === true; } catch (e) { ok = false; }
    const left = MIN_SPIN - (Date.now() - t0); if (left > 0) await wait(left);
    if (ok) { ind.classList.remove('spin'); ind.classList.add('done'); await wait(520); }
    ind.style.setProperty('--y', '-56px'); ind.style.opacity = 0; await wait(220);
    hide(); busy = false;
    if (ok) toast('Data diperbarui.', 'ok');
    else toast('Gagal memperbarui: ' + (AppState.lastNavError || 'server tidak merespons') + ' Data yang tampil adalah data terakhir.', 'err');
  });
})();

document.addEventListener('pointerdown', e => { AppState.lastTap = e.target; AppState.lastAct = Date.now(); }, true);
document.addEventListener('keydown', () => { AppState.lastAct = Date.now(); }, true);
['input', 'change', 'click'].forEach(ev => document.addEventListener(ev, e => { const c = document.getElementById('app-container'); if (c && c.contains(e.target)) AppState.uiDirty = true; }, true));

const IMP = {
  program: {
    judul: 'Program Kerja', page: 'program',
    kolom: [['bagian', 'Bagian', 'WAJIB \u00B7 Tambal Sulam / Proyek'], ['lokasi', 'Sub-bagian / Lokasi', 'boleh kosong \u00B7 TS: sub-bagian resmi, Proyek: bebas'], ['nama', 'Nama Program', 'WAJIB'], ['pekerja', 'Nama Pekerja', 'boleh kosong \u00B7 mis. Pak Joko CS (3 orang)'], ['status', 'Status', 'boleh kosong \u00B7 Direncanakan / Proses / Selesai']],
    contoh: [['Tambal Sulam', 'Perairan', 'Perbaikan pipa bocor asrama', 'Pak Joko CS (3 orang)', 'Proses'], ['Proyek', 'Gedung Serbaguna', 'Pemasangan kusen jendela', '', 'Direncanakan']],
    alias: { bagian: ['bagian'], lokasi: ['subbagian', 'lokasi', 'subbagianlokasi', 'sublokasi'], nama: ['namaprogram', 'program', 'uraian', 'programkerja'], pekerja: ['namapekerja', 'pekerja', 'jumlahpekerja', 'penanggungjawab', 'mandor'], status: ['status'] }
  },
  katalog: {
    judul: 'Katalog Toko', page: 'material',
    kolom: [['nama', 'Nama Barang', 'WAJIB'], ['satuan', 'Satuan', 'boleh kosong \u00B7 mis. Sak, Batang, Kg'], ['harga', 'Harga', 'boleh kosong \u00B7 mis. 62000 atau Rp 62.000'], ['pemilik', 'Pemilik Toko', 'boleh kosong \u00B7 otomatis tokokuk']],
    contoh: [['Semen Gresik 50 Kg', 'Sak', '62000', 'tokokuk'], ['Besi Beton 10mm', 'Batang', '82000', '']],
    alias: { nama: ['namabarang', 'barang', 'material', 'namamaterial', 'item'], satuan: ['satuan', 'unit'], harga: ['harga', 'hargasatuan', 'price'], pemilik: ['pemiliktoko', 'pemilik', 'toko'] }
  },
  karyawan: {
    judul: 'Data Karyawan', page: 'karyawan',
    kolom: [['nama', 'Nama', 'WAJIB'], ['bagian', 'Bagian', 'WAJIB \u00B7 Tambal Sulam / Proyek'], ['lokasi', 'Sub-bagian', 'boleh kosong \u00B7 TS: dari daftar resmi'], ['jabatan', 'Jabatan', 'boleh kosong \u00B7 Mandor / Kepala Tukang / Tukang / Kuli'], ['status', 'Status', 'boleh kosong \u00B7 Aktif / Nonaktif']],
    contoh: [['Ahmad Fauzi', 'Tambal Sulam', 'Perairan', 'Tukang', 'Aktif'], ['Slamet Riyadi', 'Proyek', 'Gedung Serbaguna', 'Kuli', '']],
    alias: { nama: ['nama', 'namalengkap', 'namakaryawan', 'namapekerja'], bagian: ['bagian'], lokasi: ['subbagian', 'lokasi', 'sublokasi'], jabatan: ['jabatan', 'posisi'], status: ['status'] }
  }
};
IMP.keuangan = {
  judul: 'Laporan Keuangan', page: 'keuangan',
  kolom: [['bagian', 'Bagian', 'WAJIB \u00B7 Tambal Sulam / Proyek'], ['minggu', 'Minggu ke-', 'WAJIB* \u00B7 angka, mis. 27 (atau isi Tanggal)'], ['tanggal', 'Tanggal', 'boleh kosong \u00B7 mis. 2026-10-03 atau 03/10/2026'], ['material', 'Material', 'Rp \u00B7 kosong = 0'], ['alat', 'Alat', 'Rp \u00B7 kosong = 0'], ['ongker', 'Ongker', 'Rp \u00B7 ongkos kerja, kosong = 0'], ['nominal', 'Total', 'boleh kosong \u00B7 dihitung otomatis dari Material + Alat + Ongker']],
  contoh: [['Tambal Sulam', '27', '', '5000000', '1250000', '10370800', ''], ['Proyek', '11', '', 'Rp 12.000.000', 'Rp 3.000.000', 'Rp 10.000.000', 'Rp 25.000.000']],
  alias: { bagian: ['bagian'], minggu: ['mingguke', 'minggu', 'week', 'mke'], tanggal: ['tanggal', 'tglmulai', 'tgl', 'date'], material: ['material', 'bahan', 'materialrp'], alat: ['alat', 'peralatan', 'sewaalat', 'alatrp'], ongker: ['ongker', 'ongkoskerja', 'ongkos', 'upah', 'upahkerja', 'ongkerrp'], nominal: ['total', 'nominal', 'nominalanggaran', 'anggaran', 'jumlah', 'nominalrp', 'totalrp'] }
};
const impKey = v => String(v || '').toLowerCase().replace(/[^a-z0-9]/g, '');
function impParse(text) {
  const t = String(text || '').replace(/^\uFEFF/, '');
  const sep = t.indexOf('\t') >= 0 ? '\t' : (t.split('\n')[0].split(';').length > t.split('\n')[0].split(',').length ? ';' : ',');
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (q) { if (ch === '"') { if (t[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; }
    else if (ch === '"' && cell === '') q = true;
    else if (ch === sep) { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && t[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += ch;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows.filter(r => r.some(c => String(c).trim() !== ''));
}
function impMap(type, grid) {
  const sp = IMP[type]; if (!grid.length) return { rows: [], header: false };
  const first = grid[0].map(impKey), idx = {};
  Object.keys(sp.alias).forEach(k => { const j = first.findIndex(h => sp.alias[k].indexOf(h) >= 0); if (j >= 0) idx[k] = j; });
  const header = Object.keys(idx).length >= 2;
  const body = header ? grid.slice(1) : grid;
  const rows = body.map(r => { const o = {}; sp.kolom.forEach((c, n) => { const j = header ? idx[c[0]] : n; o[c[0]] = j === undefined ? '' : String(r[j] === undefined ? '' : r[j]).trim(); }); return o; });
  return { rows: rows, header: header };
}
function importOpen(type) {
  const sp = IMP[type]; S.imp = { type: type, rows: [], res: null };
  openModal({
    title: 'Impor ' + sp.judul + ' dari Excel', size: 'xl',
    body: `<div class="imp-cols"><b>Urutan kolom</b> <span class="muted">(baris judul boleh ikut disalin \u00B7 kolom "boleh kosong" bisa dilengkapi nanti lewat aplikasi)</span><div class="imp-chips">${sp.kolom.map((c, i) => `<span class="imp-chip"><em>${i + 1}</em>${E(c[1])}<small>${E(c[2])}</small></span>`).join('')}</div></div>
      <div class="row-f gap1 wrap mb2"><button type="button" class="btn-x btn-o btn-sm" onclick="impTemplate()"><i class="bi bi-download"></i> Unduh template Excel</button><label class="btn-x btn-o btn-sm" style="cursor:pointer"><i class="bi bi-folder2-open"></i> Pilih file Excel / CSV<input type="file" id="impFile" accept=".xlsx,.xls,.csv,.txt" hidden onchange="impFile(this)"></label></div>
      <label class="lbl" for="impText">Atau tempel langsung dari Excel</label>
      <textarea class="inp" id="impText" data-type="${type}" rows="4" placeholder="Di Excel: blok tabelnya \u2192 Ctrl+C. Lalu klik di sini \u2192 Ctrl+V" oninput="impQueue()"></textarea>
      ${type === 'program' ? `<label class="imp-sync"><input type="checkbox" class="check" id="impSync" checked onchange="impRecheck()"><span><b>Impor mingguan</b> \u2014 Excel berisi <u>semua</u> program yang masih berjalan. Program lama (Program Kerja &amp; Proses) yang tidak ada di Excel akan <b>diarsipkan beserta fotonya</b>; program yang namanya mirip dianggap sama dan namanya diganti dengan yang terbaru (foto &amp; status tetap). Semua usulan bisa dicek dulu di bawah.</span></label>` : ''}
      <div id="impPrev" class="mt2"></div>`,
    footer: `<button class="btn-x btn-o" data-bs-dismiss="modal">Batal</button><button class="btn-x btn-p" id="impGo" disabled onclick="impSave(this)"><i class="bi bi-cloud-upload"></i> Simpan</button>`
  });
}
let impTimer = null;
const impSync = () => S.imp && S.imp.type === 'program' && !!($('#impSync') && $('#impSync').checked);
function impRecheck() { if (S.imp && S.imp.grid) impCheck(S.imp.grid); }
function impMirip(cb) { const k = cb.dataset.mirip, i = S.imp.tolak.indexOf(k); if (cb.checked) { if (i >= 0) S.imp.tolak.splice(i, 1); } else if (i < 0) S.imp.tolak.push(k); impRecheck(); }
function impArsip(cb) { const id = cb.dataset.ars, a = (S.imp.res.arsip || []).find(x => x.ID === id); if (!a) return; a.simpan = !cb.checked; const i = S.imp.simpan.indexOf(id); if (a.simpan && i < 0) S.imp.simpan.push(id); if (!a.simpan && i >= 0) S.imp.simpan.splice(i, 1); S.imp.res.sum.arsip = S.imp.res.arsip.filter(x => !x.simpan).length; impGo(); const h = $('#impArsN'); if (h) h.textContent = S.imp.res.sum.arsip; }
const impPayload = () => { const o = { type: S.imp.type, rows: S.imp.rows }; if (impSync()) { o.sinkron = true; o.tolak = S.imp.tolak; o.simpan = S.imp.simpan; } return o; };
function impGo() {
  const sm = S.imp.res.sum, okN = sm.baru + sm.perbarui, arN = impSync() ? sm.arsip || 0 : 0, go = $('#impGo'); if (!go) return;
  go.disabled = !(okN + arN);
  go.innerHTML = `<i class="bi bi-cloud-upload"></i> ${okN || arN ? [okN ? 'Simpan ' + okN + ' baris' : '', arN ? 'arsipkan ' + arN + ' program lama' : ''].filter(Boolean).join(' \u00B7 ') : 'Tidak ada baris valid'}`;
}
function impQueue() { clearTimeout(impTimer); impTimer = setTimeout(() => impCheck(impParse($('#impText').value)), 450); }
async function impCheck(grid) {
  const tp = ($('#impText') || {}).dataset ? $('#impText').dataset.type : '';
  if (!tp) return;
  if (!S.imp || S.imp.type !== tp) S.imp = { type: tp, rows: [], res: null };
  if (S.imp.grid !== grid) { S.imp.grid = grid; S.imp.tolak = []; S.imp.simpan = []; S.imp.tolakInfo = {}; }
  const sp = IMP[S.imp.type], m = impMap(S.imp.type, grid), box = $('#impPrev'); if (!box) return;
  S.imp.rows = m.rows; S.imp.res = null; $('#impGo').disabled = true;
  if (!m.rows.length) { box.innerHTML = ''; return; }
  if (m.rows.length > 500) { box.innerHTML = `<div class="err-box">Terlalu banyak: ${m.rows.length} baris. Maksimal 500 baris sekali impor.</div>`; return; }
  box.innerHTML = `<div class="muted"><span class="spin-sm"></span> Memeriksa ${m.rows.length} baris\u2026</div>`;
  try {
    const r = await apiM('import.check', impPayload(), true);
    if (!$('#impPrev') || S.imp.rows !== m.rows) return;
    S.imp.res = r.data; impRender(m.header);
  } catch (e) { if ($('#impPrev')) box.innerHTML = `<div class="err-box">${E(e.message)}</div>`; }
}
function impRender(header) {
  const sp = IMP[S.imp.type], d = S.imp.res, sm = d.sum, onlyErr = $('#impOnlyErr') && $('#impOnlyErr').checked;
  const pill = st => ({ baru: '<span class="pill pill-ok">Baru</span>', perbarui: '<span class="pill pill-brand">Diperbarui</span>', sama: '<span class="pill pill-muted">Sudah ada</span>', error: '<span class="pill pill-bad">Bermasalah</span>' })[st];
  const rows = d.items.filter(r => !onlyErr || r.status === 'error');
  $('#impPrev').innerHTML = `<div class="imp-sum">${sm.baru ? `<span class="pill pill-ok">${sm.baru} baru</span>` : ''}${sm.perbarui ? `<span class="pill pill-brand">${sm.perbarui} diperbarui</span>` : ''}${sm.sama ? `<span class="pill pill-muted">${sm.sama} sudah ada (dilewati)</span>` : ''}${sm.error ? `<span class="pill pill-bad">${sm.error} bermasalah (dilewati)</span>` : ''}${impSync() && sm.arsip ? `<span class="pill pill-warn">${sm.arsip} diarsipkan</span>` : ''}<span class="muted">dari ${sm.total} baris${header ? ' \u00B7 baris judul terdeteksi' : ''}</span>${sm.error ? `<label class="row-f gap1" style="margin-left:auto;cursor:pointer;font-size:13px"><input type="checkbox" class="check" id="impOnlyErr" ${onlyErr ? 'checked' : ''} onchange="impRender(${header})"> Hanya yang bermasalah</label>` : ''}</div>
    <div class="tbl-wrap imp-tbl"><table class="tbl tbl-slim nostk"><thead><tr><th>#</th><th>Hasil pemeriksaan</th>${sp.kolom.map(c => `<th>${E(c[1])}</th>`).join('')}</tr></thead><tbody>${rows.map(r => {
      const src = S.imp.rows[r.no - 1];
      if (r.mirip) S.imp.tolakInfo[r.no + '|' + r.mirip.ID] = r.mirip;
      const tk = S.imp.tolak.find(k => k.split('|')[0] === String(r.no)), tm = tk && S.imp.tolakInfo[tk];
      const mir = r.mirip ? `<label class="imp-mir"><input type="checkbox" class="check" checked data-mirip="${E(r.no + '|' + r.mirip.ID)}" onchange="impMirip(this)"> Program yang sama (kemiripan ${r.mirip.skor}%) \u2014 hapus centang bila berbeda</label>` : tm ? `<label class="imp-mir"><input type="checkbox" class="check" data-mirip="${E(tk)}" onchange="impMirip(this)"> Anggap sama dengan "${E(tm.lama)}"</label>` : '';
      return `<tr class="imp-${r.status}"><td class="muted">${r.no}</td><td class="imp-res">${pill(r.status)}${r.pesan.map(x => `<span class="sub imp-err">${E(x)}</span>`).join('')}${r.catatan.map(x => `<span class="sub">${E(x)}</span>`).join('')}${mir}</td>${sp.kolom.map(c => `<td>${E(src[c[0]] || '')}</td>`).join('')}</tr>`;
    }).join('')}</tbody></table></div>${impSync() && d.arsip && d.arsip.length ? `<div class="imp-ars"><div class="row-f between wrap gap1"><b><i class="bi bi-archive"></i> Program lama yang tidak ada di Excel \u2192 diarsipkan (<span id="impArsN">${sm.arsip}</span>)</b><span class="muted" style="font-size:12px">Hapus centang untuk tetap mempertahankannya</span></div>${d.arsip.map(a => `<label class="imp-ar"><input type="checkbox" class="check" data-ars="${E(a.ID)}" ${a.simpan ? '' : 'checked'} onchange="impArsip(this)"><span><b>${E(a.Uraian || '-')}</b><small>${E(a.Bagian)} \u00B7 ${E(a.SubBagian || '')} \u00B7 ${E(KOL_LBL[a.Status] || a.Status)}${a.foto ? ' \u00B7 ' + a.foto + ' foto' : ''}${a.PenanggungJawab ? ' \u00B7 ' + E(a.PenanggungJawab) : ''}</small></span></label>`).join('')}</div>` : ''}`;
  impGo();
}
async function impSave(btn) {
  const tp = $('#impText') && $('#impText').dataset.type;
  if (!S.imp || S.imp.type !== tp || !S.imp.res) return toast('Data berubah. Tempel ulang tabelnya lalu periksa kembali.', 'err');
  const sp = IMP[S.imp.type];
  return act(btn, async () => {
    const r = await apiM('import.save', impPayload(), false, { timeout: 300000 });
    toast(r.message, 'ok'); closeModal();
    if (AppState.page === sp.page) navigateTo(sp.page, { force: true });
  });
}
function impLoadXLSX() {
  if (window.XLSX) return Promise.resolve(window.XLSX);
  return new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js'; sc.onload = () => res(window.XLSX); sc.onerror = () => rej(new Error('Gagal memuat pembaca Excel. Periksa internet, atau simpan file sebagai CSV.')); document.head.appendChild(sc); });
}
async function impFile(inp) {
  const f = inp.files && inp.files[0]; if (!f) return;
  try {
    let grid;
    if (/\.(csv|txt)$/i.test(f.name)) grid = impParse(await f.text());
    else { const X = await impLoadXLSX(); const wb = X.read(await f.arrayBuffer(), { type: 'array' }); grid = X.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: false, defval: '' }).filter(r => r.some(c => String(c).trim() !== '')); }
    $('#impText').value = ''; impCheck(grid);
  } catch (e) { toast(e.message, 'err'); }
  inp.value = '';
}
async function impTemplate() {
  const sp = IMP[S.imp.type], head = sp.kolom.map(c => c[1]), data = [head], nama = 'Template Impor ' + sp.judul;
  try {
    const X = await impLoadXLSX(); const ws = X.utils.aoa_to_sheet(data); ws['!cols'] = sp.kolom.map(() => ({ wch: 26 }));
    const ex = X.utils.aoa_to_sheet([['Contoh pengisian (jangan disalin ke lembar Data)'], head].concat(sp.contoh)); ex['!cols'] = sp.kolom.map(() => ({ wch: 26 }));
    const wb = X.utils.book_new(); X.utils.book_append_sheet(wb, ws, 'Data'); X.utils.book_append_sheet(wb, ex, 'Contoh'); X.writeFile(wb, nama + '.xlsx');
  } catch (e) {
    const csv = '\uFEFF' + data.map(r => r.map(c => /[;"\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c).join(';')).join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = nama + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
}

function urutGroups() {
  const rows = ((S.karyawan && S.karyawan.rows) || []).filter(k => k.Status === 'Aktif' && BAG_KARY.indexOf(k.Bagian) >= 0);
  const g = [], idx = {};
  rows.forEach(k => { const key = k.Bagian + '|' + (k.SubBagian || ''); if (!(key in idx)) { idx[key] = g.length; g.push({ key: key, bagian: k.Bagian, sub: k.SubBagian || '', rows: [] }); } g[idx[key]].rows.push(k); });
  return g;
}
function urutOpen(key) {
  const g = urutGroups();
  if (!g.length) return toast('Belum ada karyawan aktif.', '');
  const cur = g.find(x => x.key === key) || g[0];
  S.urut = { key: cur.key, reset: false };
  openModal({
    title: 'Atur urutan karyawan', size: 'lg',
    body: `<label class="lbl" for="urG">Sub-bagian</label><select class="inp mb2" id="urG" onchange="urutOpen(this.value)">${g.map(x => `<option value="${E(x.key)}"${x.key === cur.key ? ' selected' : ''}>${E(x.bagian + ' \u00B7 ' + (x.sub || '(Tanpa sub-bagian)'))} (${x.rows.length})</option>`).join('')}</select>
      <p class="help" style="margin:0 0 .5rem">Seret <b>\u22EE\u22EE</b> atau pakai tombol \u25B2\u25BC untuk memindah posisi. Urutan ini dipakai di Data Karyawan dan Presensi.</p>
      <ol class="ur-list" id="urList">${cur.rows.map(k => `<li class="ur-item" data-id="${E(k.ID)}"><span class="ur-h" onpointerdown="urutDrag(event,this.closest('li'))" title="Seret untuk memindah" aria-hidden="true">\u22EE\u22EE</span><span class="ur-no"></span><span class="ur-nm"><b>${E(k.Nama)}</b><small>${E(k.Jabatan || '\u2013')}</small></span><span class="ur-btn"><button type="button" class="btn-x btn-o btn-sm" onclick="urutMove(this,-1)" aria-label="Naikkan ${E(k.Nama)}">\u25B2</button><button type="button" class="btn-x btn-o btn-sm" onclick="urutMove(this,1)" aria-label="Turunkan ${E(k.Nama)}">\u25BC</button></span></li>`).join('')}</ol>`,
    footer: `<button class="btn-x btn-o" onclick="urutJabatan()"><i class="bi bi-sort-down"></i> Kembalikan ke urutan jabatan</button><button class="btn-x btn-o" data-bs-dismiss="modal">Batal</button><button class="btn-x btn-p" onclick="urutSave(this)"><i class="bi bi-check2"></i> Simpan urutan</button>`
  });
  urutNum();
}
function urutNum() { $$('#urList .ur-item').forEach((li, i) => { li.querySelector('.ur-no').textContent = (i + 1) + '.'; }); }
function urutMove(btn, d) {
  const li = btn.closest('li'), box = li.parentElement;
  if (d < 0 && li.previousElementSibling) box.insertBefore(li, li.previousElementSibling);
  if (d > 0 && li.nextElementSibling) box.insertBefore(li.nextElementSibling, li);
  S.urut.reset = false; urutNum(); btn.focus();
  li.classList.add('ur-moved'); setTimeout(() => li.classList.remove('ur-moved'), 350);
}
function urutDrag(e, li) {
  if (!li) return;
  e.preventDefault();
  const box = li.parentElement; li.classList.add('ur-drag');
  try { e.target.setPointerCapture(e.pointerId); } catch (x) { }
  const move = ev => {
    const y = ev.clientY; let before = null;
    for (const sb of [...box.children]) { if (sb === li) continue; const r = sb.getBoundingClientRect(); if (y < r.top + r.height / 2) { before = sb; break; } }
    if (before !== li.nextElementSibling) { box.insertBefore(li, before); urutNum(); }
    const bx = box.closest('.modal-body'); if (bx) { const r = bx.getBoundingClientRect(); if (y < r.top + 40) bx.scrollTop -= 12; else if (y > r.bottom - 40) bx.scrollTop += 12; }
  };
  const up = () => { li.classList.remove('ur-drag'); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); S.urut.reset = false; urutNum(); };
  window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
}
function urutJabatan() {
  const J = ['Mandor', 'Kepala Tukang', 'Tukang', 'Kuli'], box = $('#urList');
  const rk = li => { const r = (S.karyawan.rows || []).find(k => k.ID === li.dataset.id) || {}; const i = J.indexOf(r.Jabatan); return [i >= 0 ? i : 9, String(r.Nama || '')]; };
  [...box.children].sort((a, b) => { const x = rk(a), y = rk(b); return x[0] - y[0] || x[1].localeCompare(y[1]); }).forEach(li => box.appendChild(li));
  S.urut.reset = true; urutNum(); toast('Urutan dikembalikan sesuai jabatan. Klik Simpan untuk menerapkan.', '');
}
async function urutSave(btn) {
  const ids = $$('#urList .ur-item').map(li => li.dataset.id);
  return act(btn, async () => {
    const r = await apiM('karyawan.order', { ids: ids, reset: !!S.urut.reset });
    toast(r.message, 'ok'); closeModal(); navigateTo('karyawan', { force: true });
  });
}
