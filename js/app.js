// Light A — iPhone / web edition. Vanilla JS, no build step.
import { Engine, defaultParams, clone, buildGeoCanvas, applyHeal, autoEnhance, skyMask, yccStats, PROFILES } from './engine.js';
import { Store, Settings } from './store.js';
import { Magnific, canvasB64 } from './ai.js';
import { PRESET_CATEGORIES } from './presets.js';
import { PRO_SUFFIX, PROMPT_CATEGORIES } from './prompts.js';

// ------------------------------------------------------------------ i18n / helpers
const isAr = () => { const l = Settings.get('language'); return l === 'ar' || (l === 'system' && (navigator.language || '').startsWith('ar')); };
const t = (en, ar) => (isAr() ? ar : en);
function applyLang() { document.documentElement.lang = isAr() ? 'ar' : 'en'; document.documentElement.dir = isAr() ? 'rtl' : 'ltr'; }
function applyTheme() {
  const th = Settings.get('theme');
  const light = th === 'light' || (th === 'system' && matchMedia('(prefers-color-scheme: light)').matches);
  document.documentElement.classList.toggle('light', light && !S.editing);
}
function h(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'class') e.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(e.style, v);
    else if (k === 'html') e.innerHTML = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(String(c)));
  return e;
}
const P = {
  back: 'M15 18l-6-6 6-6', undo: 'M9 14L4 9l5-5M4 9h11a5 5 0 010 10h-3', redo: 'M15 14l5-5-5-5M20 9H9a5 5 0 000 10h3', compare: 'M12 3v18M5 5h5v14H5zM14 5h5v14h-5', more: 'M12 5h.01M12 12h.01M12 19h.01',
  download: 'M12 4v11M7 11l5 5 5-5M5 20h14', presets: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', heal: 'M7 17L17 7M5 12l7 7 7-7-7-7-7 7z', face: 'M12 21a9 9 0 100-18 9 9 0 000 18zM9 10h.01M15 10h.01M9 15c1.5 1 4.5 1 6 0',
  crop: 'M6 2v14a2 2 0 002 2h14M2 6h14a2 2 0 012 2v14', tune: 'M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0M14 4v4M8 10v4M16 16v4', mask: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 16a4 4 0 100-8 4 4 0 000 8z', ai: 'M5 19L19 5M14 4l1 2 2 1-2 1-1 2-1-2-2-1 2-1zM6 3l.7 1.3L8 5l-1.3.7L6 7l-.7-1.3L4 5l1.3-.7z',
  auto: 'M12 3l1.8 4.2L18 9l-4.2 1.8L12 15l-1.8-4.2L6 9l4.2-1.8zM19 15l.8 1.7 1.7.8-1.7.8L19 20l-.8-1.7-1.7-.8 1.7-.8z', light: 'M12 17a5 5 0 100-10 5 5 0 000 10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4',
  color: 'M14 14.8V4a2 2 0 10-4 0v10.8a4 4 0 104 0z', blur: 'M12 2.7l5.7 5.7a8 8 0 11-11.4 0z', effects: 'M3 5h18v14H3zM7 12a5 5 0 0010 0 5 5 0 00-10 0z', detail: 'M12 3l9 16H3z', optics: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 3l3 9M21 12l-9 3M12 21l-3-9M3 12l9-3',
  profile: 'M8 3h13v13H8zM3 8v13h13', plus: 'M12 5v14M5 12h14', close: 'M6 6l12 12M18 6L6 18', check: 'M5 12l5 5L20 7', trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3', eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 100-6 3 3 0 000 6z',
  invert: 'M12 21a9 9 0 100-18v18z', brush: 'M18 3l3 3-9 9-3-3zM9 12l3 3-3 3c-1 1-4 1-6 0 1-1 1-4 3-6z', erase: 'M7 21h10M5 15l9-9 5 5-9 9H8z', rotate: 'M3 12a9 9 0 019-9 9 9 0 016.4 2.6L21 8M21 3v5h-5', flip: 'M12 3v18M16 7l4 5-4 5zM8 7l-4 5 4 5z',
  gallery: 'M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 6M15 9h.01', camera: 'M3 7h4l2-3h6l2 3h4v13H3zM12 17a4 4 0 100-8 4 4 0 000 8z', settings: 'M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 01-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 010-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 014 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 010 4h-.1a1.7 1.7 0 00-1.5 1z',
  cut: 'M6 9a3 3 0 100-6 3 3 0 000 6zM6 21a3 3 0 100-6 3 3 0 000 6zM20 4L8.1 15.9M14.5 14.5L20 20M8.1 8.1L12 12', palette: 'M12 21a9 9 0 110-18c5 0 9 3.6 9 8 0 2.8-2.2 4-4.5 4H15a2 2 0 00-1.4 3.4A1.5 1.5 0 0112 21zM7.5 10.5h.01M12 7.5h.01M16.5 10.5h.01',
  send: 'M22 2L11 13M22 2l-7 20-4-9-9-4z', star: 'M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z', cloud: 'M18 18H7a5 5 0 11.9-9.9A6 6 0 0119 10a4 4 0 01-1 8z', phone: 'M7 2h10v20H7zM11 18h2', bulb: 'M9 18h6M10 22h4M12 2a7 7 0 00-4 12.7V17h8v-2.3A7 7 0 0012 2z',
  expand: 'M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7', hq: 'M3 5h18v14H3zM8 9v6M8 12h3M11 9v6M15 9h2a2 2 0 010 6h-2z', layers: 'M12 2l10 6-10 6L2 8zM2 16l10 6 10-6', drop: 'M12 2.7l5.7 5.7a8 8 0 11-11.4 0z', share: 'M4 12v8h16v-8M12 3v13M7 8l5-5 5 5', history: 'M3 12a9 9 0 103-6.7L3 8M3 3v5h5M12 7v5l3 3',
  copy: 'M9 9h11v11H9zM5 15H4V4h11v1', paste: 'M9 4h6v3H9zM6 5H5v16h14V5h-1', reset: 'M3 12a9 9 0 109-9 9.7 9.7 0 00-6.7 2.7L3 8M3 3v5h5', help: 'M12 21a9 9 0 100-18 9 9 0 000 18zM9.1 9a3 3 0 015.8 1c0 2-3 3-3 3M12 17h.01', chart: 'M3 3v18h18M7 15l4-4 3 3 5-6', pick: 'M2 22l3-1 11-11-2-2L3 19zM14 4l3-3 6 6-3 3z',
};
const ic = (name) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'icon'); s.innerHTML = `<path d="${P[name] || ''}"/>`; return s; };
const fmt = (v, d = 0, signed = true) => { const s = d ? Math.abs(v).toFixed(d) : String(Math.round(Math.abs(v))); return signed && v > 1e-4 ? '+ ' + s : signed && v < -1e-4 ? '– ' + s : (v < 0 ? '-' : '') + s; };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** In-app confirmation (window.confirm is blocked in some hosts). */
function ask(msg) {
  return new Promise((res) => {
    const s = dialog(null, h('div', { style: { fontSize: '16px' } }, msg), { el: h('div', { class: 'acts' },
      h('button', { class: 'btn out', onclick: () => { s.remove(); res(false); } }, t('Cancel', 'إلغاء')),
      h('button', { class: 'btn pri', onclick: () => { s.remove(); res(true); } }, t('Delete', 'حذف'))) });
  });
}

// ------------------------------------------------------------------ state
const S = {
  editing: false, session: null, params: defaultParams(), srcKey: null, undo: [], redo: [], committed: null,
  tool: 'edit', tab: 'light', sheet: 1, selMask: null, overlay: true, brushSize: 35, brushErase: false, brushFlow: 100, healSize: 30,
  img: null, geo: null, geoKey: '', engine: null, segCanvas: null, segKey: '', hasSubject: false, peek: false, split: false, splitPos: 0.5,
  zoom: 1, ox: 0, oy: 0, preset: null, presetBase: null, presetAmt: 100, wbPick: false, busy: null, abort: null,
};
let app;

function toast(msg) {
  const vp = document.querySelector('.viewport') || document.body;
  vp.querySelector('.toast')?.remove();
  const el = h('div', { class: 'toast' }, msg);
  vp.append(el);
  setTimeout(() => { el.style.opacity = 0; setTimeout(() => el.remove(), 300); }, 2600);
}

// ------------------------------------------------------------------ boot
function boot() {
  app = document.getElementById('app');
  applyLang(); applyTheme();
  matchMedia('(prefers-color-scheme: light)').addEventListener?.('change', applyTheme);
  document.addEventListener('settings', (e) => { if (e.detail === 'language') { applyLang(); route(); } if (e.detail === 'theme') applyTheme(); });
  // shared images (Web Share Target is not supported on iOS; files are opened via the picker)
  route();
}

function route(screen) {
  if (screen === 'settings') return renderSettings();
  if (S.editing) return renderEditor();
  renderHome();
}

// ------------------------------------------------------------------ home
function pickImage(capture) {
  const inp = h('input', { type: 'file', accept: 'image/*', capture: capture ? 'environment' : null, style: { display: 'none' } });
  inp.onchange = () => { const f = inp.files[0]; inp.remove(); if (f) openFile(f); };
  document.body.append(inp); inp.click();
}

async function renderHome() {
  S.editing = false; applyTheme();
  const grid = h('div', { class: 'grid' });
  const scr = h('div', { class: 'screen home' },
    h('h1', {}, 'Light ', h('b', {}, 'A')),
    h('div', { class: 'sub' }, t('Professional photo editing — fast, private, no account', 'تعديل صور احترافي — سريع وخاص وبدون حساب')),
    h('button', { class: 'hero', onclick: () => pickImage(false) }, ic('gallery'), h('div', {}, h('b', {}, t('Open from gallery', 'فتح من الاستوديو')), t('Edit any photo in full quality', 'عدّل أي صورة بأعلى جودة'))),
    h('div', { class: 'quick' },
      h('button', { onclick: () => pickImage(true) }, ic('camera'), t('Camera', 'الكاميرا')),
      h('button', { onclick: () => { S.pendingAuto = true; pickImage(false); } }, ic('auto'), t('AI Auto', 'تعديل ذكي')),
      h('button', { onclick: () => route('settings') }, ic('settings'), t('Settings', 'الإعدادات'))),
    h('div', { class: 'row-h' }, h('h2', {}, t('Recent edits', 'التعديلات الأخيرة'))),
    grid,
    isStandalone() ? null : h('div', { class: 'install' }, h('b', {}, t('Install on iPhone: ', 'التثبيت على الآيفون: ')),
      t('open this page in Safari → Share ⬆︎ → “Add to Home Screen”. It then runs full-screen and offline like an app.', 'افتح الصفحة في Safari ← زر المشاركة ⬆︎ ← «إضافة إلى الشاشة الرئيسية». سيعمل بملء الشاشة وبدون إنترنت كتطبيق.')),
  );
  app.replaceChildren(scr);
  const list = await Store.list();
  if (!list.length) grid.replaceWith(h('div', { class: 'empty' }, t('Your edited photos will appear here', 'ستظهر صورك المعدلة هنا')));
  for (const s of list) {
    grid.append(h('div', { class: 'item', onclick: () => openSession(s) },
      h('img', { src: s.thumb || '', alt: '' }),
      h('div', { class: 'date' }, new Date(s.updated).toLocaleDateString()),
      h('button', { class: 'del', onclick: async (e) => { e.stopPropagation(); if (await ask(t('Delete this edit?', 'حذف هذا التعديل؟'))) { await Store.del(s.id); renderHome(); } } }, '×')));
  }
}
const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;

async function openFile(file) {
  const id = uid();
  const key = id + '_orig';
  await Store.putBlob(key, file);
  const sess = { id, created: Date.now(), updated: Date.now(), params: defaultParams(), openParams: defaultParams(), srcKey: key, origKey: key, blobs: [key], thumb: '' };
  await Store.put(sess);
  await trimHistory();
  openSession(sess);
}
async function trimHistory() {
  const list = await Store.list();
  for (const s of list.slice(Settings.get('historyLimit'))) await Store.del(s.id);
}

async function loadImage(blob) {
  if (window.createImageBitmap) { try { return await createImageBitmap(blob, { imageOrientation: 'from-image' }); } catch {} }
  return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(blob); });
}

async function openSession(sess) {
  S.session = sess; S.params = clone(sess.params); S.srcKey = sess.srcKey;
  sess.srcKeyOpen = sess.srcKey; sess.openParams = clone(sess.params);
  S.undo = []; S.redo = []; S.committed = snap();
  S.tool = 'edit'; S.tab = 'light'; S.sheet = 1; S.selMask = null; S.zoom = 1; S.ox = 0; S.oy = 0; S.preset = null; S.presetBase = null;
  S.editing = true; S.geoKey = ''; S.segKey = ''; S.segCanvas = null; S.hasSubject = false;
  renderEditor();
  await loadSource();
  if (S.pendingAuto) { S.pendingAuto = false; runAuto(); }
}

async function loadSource() {
  const blob = await Store.getBlob(S.srcKey);
  if (!blob) { toast(t('Could not open image', 'تعذر فتح الصورة')); return; }
  S.img = await loadImage(blob);
  S.geoKey = ''; S.segKey = '';
  requestRender();
}

// ------------------------------------------------------------------ undo / redo
const snap = () => ({ params: clone(S.params), src: S.srcKey });
function commit() {
  const cur = snap();
  if (JSON.stringify(cur) === JSON.stringify(S.committed)) return;
  S.undo.push(S.committed); if (S.undo.length > 150) S.undo.shift();
  S.redo = []; S.committed = cur; updateUR(); scheduleSave();
}
function applySnap(s) {
  const srcChanged = s.src !== S.srcKey;
  S.params = clone(s.params); S.srcKey = s.src; S.committed = clone(s);
  updateUR(); scheduleSave(); refreshPanel();
  if (srcChanged) loadSource(); else requestRender();
}
function undo() { if (!S.undo.length) return; S.redo.push(snap()); applySnap(S.undo.pop()); }
function redo() { if (!S.redo.length) return; S.undo.push(snap()); applySnap(S.redo.pop()); }
function pushSource(key, params) { S.undo.push(snap()); S.redo = []; S.srcKey = key; S.params = clone(params); S.committed = snap(); updateUR(); scheduleSave(); refreshPanel(); loadSource(); }
function revertToOriginal() {
  if (S.srcKey === S.session.origKey && JSON.stringify(S.params) === JSON.stringify(defaultParams())) return;
  pushSource(S.session.origKey, defaultParams()); S.preset = null; S.presetBase = null;
  toast(t('Reverted to original — tap undo to go back', 'تمت العودة للصورة الأصلية — اضغط تراجع للعودة'));
}
function updateUR() {
  const u = document.getElementById('b-undo'), r = document.getElementById('b-redo');
  if (u) u.disabled = !S.undo.length && S.srcKey === S.session?.origKey && JSON.stringify(S.params) === JSON.stringify(defaultParams());
  if (r) r.disabled = !S.redo.length;
}
let saveT = null;
function scheduleSave() { if (!Settings.get('autoSave')) return; clearTimeout(saveT); saveT = setTimeout(saveNow, 1000); }
async function saveNow() {
  if (!S.session) return;
  const s = S.session; s.params = clone(S.params); s.srcKey = S.srcKey; s.updated = Date.now();
  if (S.engine) {
    const c = S.engine.canvas, k = Math.min(1, 360 / Math.max(c.width, c.height));
    const tc = h('canvas'); tc.width = Math.max(1, c.width * k); tc.height = Math.max(1, c.height * k);
    tc.getContext('2d').drawImage(c, 0, 0, tc.width, tc.height); s.thumb = tc.toDataURL('image/jpeg', 0.8);
  }
  await Store.put(s);
}

// ------------------------------------------------------------------ param helpers
const getP = (path) => path.split('.').reduce((o, k) => o[k], S.params);
function setP(path, v, end = false) {
  const ks = path.split('.'); let o = S.params; for (let i = 0; i < ks.length - 1; i++) o = o[ks[i]]; o[ks.at(-1)] = v;
  requestRender(); if (end) commit();
}
const selMask = () => S.params.masks.find((m) => m.id === S.selMask);

// ------------------------------------------------------------------ rendering
let rq = false;
function requestRender() { if (rq) return; rq = true; requestAnimationFrame(() => { rq = false; doRender(); }); }
function doRender() {
  if (!S.img || !S.engine) return;
  const g = S.params.geometry;
  const key = JSON.stringify([S.srcKey, g.rot90, g.flipH, g.flipV, g.straighten, S.params.heal, Settings.get('previewSize')]);
  if (key !== S.geoKey) {
    S.geo = applyHeal(buildGeoCanvas(S.img, g, Settings.get('previewSize')), S.params.heal);
    S.engine.setSource(S.geo); S.geoKey = key;
    S.engine.stats = yccStats(S.geo);
    ensureSegmentation();
  }
  const crop = S.tool === 'crop' ? { l: 0, t: 0, r: 1, b: 1 } : null;
  S.engine.render(S.params, { crop, overlayId: S.tool === 'mask' && S.overlay ? S.selMask : null });
  drawBefore(); layoutStage(); drawOverlay();
}

function ensureSegmentation() {
  const g = S.params.geometry;
  const key = JSON.stringify([S.srcKey, g.rot90, g.flipH, g.flipV, g.straighten]);
  if (key === S.segKey) return;
  S.segKey = key;
  const sky = skyMask(S.geo);
  const seg = h('canvas'); seg.width = sky.canvas.width; seg.height = sky.canvas.height;
  const x = seg.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, seg.width, seg.height);
  x.globalCompositeOperation = 'lighter'; x.drawImage(sky.canvas, 0, 0); x.globalCompositeOperation = 'source-over';
  S.segCanvas = seg; S.hasSubject = false; S.engine.setSegmentation(seg, false);
  if (needsSubject()) segmentSubject();
}
const needsSubject = () => S.params.masks.some((m) => m.type === 'subject' || m.type === 'background') || (S.params.lensBlur.amount > 0 && S.params.lensBlur.useSubject);

// On-device subject segmentation (MediaPipe, downloaded once then cached by the service worker)
let segmenter = null;
async function getSegmenter() {
  if (segmenter) return segmenter;
  // Runtime + model ship with the app (vendor/), so no internet is needed.
  const base = new URL('vendor/mediapipe/', document.baseURI).href;
  const vision = await import(/* @vite-ignore */ base + 'vision_bundle.mjs');
  const files = { wasmLoaderPath: base + 'wasm/vision_wasm_internal.js', wasmBinaryPath: base + 'wasm/vision_wasm_internal.wasm' };
  const opts = (delegate) => ({ baseOptions: { modelAssetPath: base + 'selfie_multiclass.tflite', delegate }, outputConfidenceMasks: true, outputCategoryMask: false, runningMode: 'IMAGE' });
  try { segmenter = await vision.ImageSegmenter.createFromOptions(files, opts('GPU')); }
  catch (e) { console.warn('GPU delegate failed, using CPU', e); segmenter = await vision.ImageSegmenter.createFromOptions(files, opts('CPU')); }
  return segmenter;
}
let segBusy = null, segFailed = false, segWarned = false;
// Fallback when the on-device model can't run: soft centre-weighted ellipse, minus sky.
function approxSubject(seg) {
  const x = seg.getContext('2d'), w = seg.width, hh = seg.height;
  const sky = x.getImageData(0, 0, w, hh).data;
  const tmp = h('canvas'); tmp.width = w; tmp.height = hh; const tx = tmp.getContext('2d');
  const id = tx.createImageData(w, hh);
  for (let j = 0; j < hh; j++) for (let i = 0; i < w; i++) {
    const dx = (i / w - 0.5) / 0.32, dy = (j / hh - 0.55) / 0.42, d = Math.sqrt(dx * dx + dy * dy);
    let v = Math.min(1, Math.max(0, (1.25 - d) / 0.5));
    const k = (j * w + i) * 4; v *= 1 - sky[k + 1] / 255;
    id.data[k] = Math.round(v * 255); id.data[k + 3] = 255;
  }
  tx.putImageData(id, 0, 0);
  x.globalCompositeOperation = 'lighter'; x.drawImage(tmp, 0, 0); x.globalCompositeOperation = 'source-over';
}
function segmentSubject() {
  if (S.hasSubject) return Promise.resolve();
  if (segBusy) return segBusy;
  const key = S.segKey;
  setSpin(true);
  segBusy = (async () => {
    try {
      if (segFailed) throw new Error('segmenter unavailable');
      const sg = await getSegmenter();
      const src = S.geo;
      const res = sg.segment(src);
      const bg = res.confidenceMasks[0]; // background confidence
      const w = bg.width, hh = bg.height, data = bg.getAsFloat32Array();
      if (key !== S.segKey) return;
      const seg = S.segCanvas; const x = seg.getContext('2d');
      const tmp = h('canvas'); tmp.width = w; tmp.height = hh;
      const tx = tmp.getContext('2d'); const id = tx.createImageData(w, hh);
      for (let i = 0; i < w * hh; i++) { id.data[i * 4] = Math.round((1 - data[i]) * 255); id.data[i * 4 + 3] = 255; }
      tx.putImageData(id, 0, 0);
      res.close?.();
      x.globalCompositeOperation = 'lighter'; x.imageSmoothingQuality = 'high'; x.drawImage(tmp, 0, 0, seg.width, seg.height); x.globalCompositeOperation = 'source-over';
      S.engine.setSegmentation(seg, true); S.hasSubject = true; requestRender(); refreshPanel();
    } catch (e) {
      console.warn(e); segFailed = true;
      if (key === S.segKey) { approxSubject(S.segCanvas); S.engine.setSegmentation(S.segCanvas, true); S.hasSubject = true; requestRender(); refreshPanel(); }
      if (!segWarned) { segWarned = true; toast(t('Using approximate subject detection on this device', 'تم استخدام كشف تقريبي للعنصر على هذا الجهاز')); }
    } finally { segBusy = null; setSpin(false); }
  })();
  return segBusy;
}
function setSpin(on) { document.getElementById('spin')?.classList.toggle('on', on); }

// ------------------------------------------------------------------ editor screen
let vpEl, stageEl, beforeEl, overlayEl, sheetEl, panelWrap, panelEl, tabsEl, toolsEl;

function renderEditor() {
  applyTheme(); applyLang();
  const canvas = h('canvas');
  try { S.engine = new Engine(canvas); } catch (e) { app.replaceChildren(h('div', { class: 'empty' }, 'WebGL2 is required: ' + e.message)); return; }
  S.geoKey = ''; S.segKey = '';
  beforeEl = h('canvas', { class: 'before' });
  stageEl = h('div', { class: 'stage' }, canvas, beforeEl);
  overlayEl = h('canvas', { class: 'overlay' });
  vpEl = h('div', { class: 'viewport' }, stageEl, overlayEl);
  panelEl = h('div', { class: 'panel' });
  panelWrap = h('div', { class: 'panelwrap' }, panelEl);
  tabsEl = h('div', { class: 'tabs' });
  toolsEl = h('div', { class: 'tools' });
  sheetEl = h('div', { class: 'sheet' }, panelWrap, tabsEl, toolsEl);

  const back = holdBtn('back', t('Back', 'رجوع'), () => closeEditor(), { start: () => { S.peek = true; drawBefore(); }, end: () => { S.peek = false; drawBefore(); } });
  const und = holdBtn('undo', t('Undo', 'تراجع'), undo, { long: revertToOriginal }); und.id = 'b-undo';
  const red = h('button', { class: 'ib', id: 'b-redo', onclick: redo, 'aria-label': t('Redo', 'إعادة') }, ic('redo'));
  const cmp = h('button', { class: 'ib', 'aria-label': t('Before / after', 'قبل / بعد'), onclick: () => { S.split = !S.split; cmp.classList.toggle('on', S.split); drawBefore(); } }, ic('compare'));
  const more = h('button', { class: 'ib', 'aria-label': 'Menu', onclick: (e) => editorMenu(e.currentTarget) }, ic('more'));
  const exp = h('button', { class: 'ib primary', 'aria-label': t('Save', 'حفظ'), onclick: () => { commit(); exportImage(); } }, ic('download'));
  const top = h('div', { class: 'topbar' }, back, h('div', { class: 'spin', id: 'spin' }), h('div', { class: 'sp' }), und, red, cmp, more, exp);

  app.replaceChildren(h('div', { class: 'screen editor' }, top, vpEl, sheetEl));
  setupSheet();
  setupGestures();
  renderTools(); renderTabs(); refreshPanel(); updateUR();
  new ResizeObserver(() => { layoutStage(); drawOverlay(); }).observe(vpEl);
  requestRender();
}

function holdBtn(icon, label, onTap, { long, start, end } = {}) {
  const b = h('button', { class: 'ib', 'aria-label': label }, ic(icon));
  let tm = null, held = false;
  b.addEventListener('pointerdown', () => { held = false; tm = setTimeout(() => { held = true; start?.(); long?.(); }, 380); });
  const up = (fire) => { clearTimeout(tm); if (held) end?.(); else if (fire && !b.disabled) onTap(); held = false; };
  b.addEventListener('pointerup', () => up(true));
  b.addEventListener('pointerleave', () => up(false));
  b.addEventListener('pointercancel', () => up(false));
  b.addEventListener('contextmenu', (e) => e.preventDefault());
  return b;
}

function closeEditor() { commit(); saveNow(); Settings.set('lastParams', S.params); S.editing = false; S.engine?.gl.getExtension('WEBGL_lose_context')?.loseContext(); S.engine = null; S.img = null; renderHome(); }

// ---------- panel: fixed height (~3 controls); its contents scroll inside. Tap the active tool to hide/show it.
function sheetHeights() { return [0, S.tool === 'crop' ? 150 : S.tool === 'presets' || S.tool === 'ai' ? 178 : 160]; }
function applySheet() { panelWrap.style.height = sheetHeights()[S.sheet ? 1 : 0] + 'px'; }
function setupSheet() {
  panelWrap.addEventListener('transitionend', () => { layoutStage(); drawOverlay(); });
  applySheet();
}

// ---------- tool bar / tabs
const TOOLS = [['presets', 'presets'], ['remove', 'heal'], ['retouch', 'face'], ['crop', 'crop'], ['edit', 'tune'], ['mask', 'mask', 1], ['ai', 'ai', 1]];
function renderTools() {
  toolsEl.replaceChildren(...TOOLS.map(([id, icn, dot]) => h('button', { class: 'tool' + (S.tool === id ? ' on' : ''), onclick: () => selectTool(id) }, ic(icn), dot ? h('i', { class: 'dot' }) : null)));
}
function selectTool(id) {
  if (S.tool === id) { S.sheet = S.sheet ? 0 : 1; applySheet(); return; }
  const wasCrop = S.tool === 'crop';
  if (S.tool === 'presets') { S.preset = null; S.presetBase = null; }
  S.tool = id; if (!S.sheet) S.sheet = 1;
  if (id === 'crop' || wasCrop) { S.zoom = 1; S.ox = 0; S.oy = 0; commit(); }
  renderTools(); renderTabs(); refreshPanel(); applySheet(); requestRender();
}
const TABS = [['light', 'light', 'Light', 'الإضاءة'], ['color', 'color', 'Color', 'اللون'], ['blur', 'blur', 'Blur', 'تمويه'], ['effects', 'effects', 'Effects', 'تأثيرات'], ['detail', 'detail', 'Detail', 'التفاصيل'], ['optics', 'optics', 'Optics', 'البصريات'], ['profile', 'profile', 'Profile', 'الملف']];
function renderTabs() {
  if (S.tool !== 'edit') { tabsEl.style.display = 'none'; return; }
  tabsEl.style.display = '';
  tabsEl.replaceChildren(
    h('button', { class: 'tab', onclick: () => runAuto() }, ic('auto'), t('Auto', 'تلقائي')),
    ...TABS.map(([id, icn, en, ar]) => h('button', { class: 'tab' + (S.tab === id ? ' on' : ''), onclick: () => {
      if (S.tab === id && S.sheet) { S.sheet = 0; } else { S.tab = id; if (!S.sheet) S.sheet = 1; }
      renderTabs(); refreshPanel(); applySheet(); requestRender();
    } }, ic(icn), t(en, ar))));
}

// ------------------------------------------------------------------ viewport
function fitRect() {
  const r = vpEl.getBoundingClientRect();
  const pad = S.tool === 'crop' ? 22 : 6;
  const cw = r.width - pad * 2, ch = r.height - pad * 2;
  const c = S.engine.canvas; const iw = c.width || 1, ih = c.height || 1;
  const f = Math.min(cw / iw, ch / ih);
  const dw = iw * f, dh = ih * f;
  return { W: r.width, H: r.height, dw, dh, left: (r.width - dw) / 2, top: (r.height - dh) / 2 };
}
function clampPan() {
  if (S.zoom <= 1.001) { S.zoom = 1; S.ox = 0; S.oy = 0; return; }
  const f = fitRect();
  const mx = Math.max(0, (f.dw * S.zoom - f.W) / 2) + f.W * 0.15, my = Math.max(0, (f.dh * S.zoom - f.H) / 2) + f.H * 0.15;
  S.ox = Math.max(-mx, Math.min(mx, S.ox)); S.oy = Math.max(-my, Math.min(my, S.oy));
}
function layoutStage() {
  if (!stageEl || !S.engine) return;
  const f = fitRect();
  stageEl.style.width = f.dw + 'px'; stageEl.style.height = f.dh + 'px';
  // zoom around viewport center + pan
  const cx = f.W / 2, cy = f.H / 2;
  const x = (f.left - cx) * S.zoom + cx + S.ox, y = (f.top - cy) * S.zoom + cy + S.oy;
  stageEl.style.transform = `translate(${x}px, ${y}px) scale(${S.zoom})`;
  overlayEl.width = f.W * devicePixelRatio; overlayEl.height = f.H * devicePixelRatio;
}
/** screen point → output uv */
function toUV(px, py) {
  const f = fitRect(); const r = vpEl.getBoundingClientRect();
  const cx = f.W / 2, cy = f.H / 2;
  const x = (px - r.left - S.ox - cx) / S.zoom + cx, y = (py - r.top - S.oy - cy) / S.zoom + cy;
  return { u: (x - f.left) / f.dw, v: (y - f.top) / f.dh };
}
function fromUV(u, v) {
  const f = fitRect(); const cx = f.W / 2, cy = f.H / 2;
  return { x: (f.left + u * f.dw - cx) * S.zoom + cx + S.ox, y: (f.top + v * f.dh - cy) * S.zoom + cy + S.oy };
}
function drawBefore() {
  if (!beforeEl || !S.geo) return;
  const show = S.peek || S.hold || (S.split && S.tool !== 'crop');
  beforeEl.style.display = show ? 'block' : 'none';
  if (!show) return;
  const c = S.tool === 'crop' ? { l: 0, t: 0, r: 1, b: 1 } : S.params.geometry.crop;
  const g = S.geo; const sw = (c.r - c.l) * g.width, sh = (c.b - c.t) * g.height;
  if (beforeEl.width !== Math.round(sw) || beforeEl.height !== Math.round(sh)) { beforeEl.width = Math.round(sw); beforeEl.height = Math.round(sh); }
  beforeEl.getContext('2d').drawImage(g, c.l * g.width, c.t * g.height, sw, sh, 0, 0, beforeEl.width, beforeEl.height);
  beforeEl.style.clipPath = (S.split && !S.peek && !S.hold) ? `inset(0 ${(1 - S.splitPos) * 100}% 0 0)` : 'none';
  drawOverlay();
}

let cursor = null, healPath = [];
function drawOverlay() {
  if (!overlayEl || !S.engine) return;
  const x = overlayEl.getContext('2d'); const d = devicePixelRatio;
  x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, overlayEl.width, overlayEl.height);
  const f = fitRect();
  if (S.tool === 'crop') return drawCrop(x, f);
  if (S.split && !S.peek) {
    const a = fromUV(S.splitPos, 0), b = fromUV(S.splitPos, 1);
    x.strokeStyle = '#fff'; x.lineWidth = 2; x.beginPath(); x.moveTo(a.x, Math.max(0, a.y)); x.lineTo(b.x, Math.min(f.H, b.y)); x.stroke();
    const m = fromUV(S.splitPos, 0.5); x.fillStyle = '#fff'; x.beginPath(); x.arc(m.x, m.y, 12, 0, 7); x.fill();
    label(x, t('Before', 'قبل'), 30, 18); label(x, t('After', 'بعد'), f.W - 30, 18);
  }
  if (S.peek || S.hold) label(x, t('Original', 'الأصل'), f.W / 2, 18);
  const m = selMask();
  if (S.tool === 'mask' && m && m.type === 'radial') {
    const c0 = S.tool === 'crop' ? { l: 0, t: 0, r: 1, b: 1 } : S.params.geometry.crop;
    const u = (m.cx - c0.l) / (c0.r - c0.l), v = (m.cy - c0.t) / (c0.b - c0.t);
    const p = fromUV(u, v); const rx = m.rx / (c0.r - c0.l) * f.dw * S.zoom, ry = m.ry * (S.geo.width / S.geo.height) / (c0.b - c0.t) * f.dh * S.zoom;
    x.setLineDash([10, 7]); x.strokeStyle = '#fff'; x.lineWidth = 1.5; x.beginPath(); x.ellipse(p.x, p.y, rx, ry, 0, 0, 7); x.stroke(); x.setLineDash([]);
    x.fillStyle = '#1e7bf2'; x.beginPath(); x.arc(p.x, p.y, 9, 0, 7); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 2; x.stroke();
  }
  if (S.tool === 'edit' && S.tab === 'blur' && S.params.lensBlur.amount > 0 && !S.params.lensBlur.useSubject) {
    const c0 = S.params.geometry.crop; const p = fromUV((S.params.lensBlur.focusX - c0.l) / (c0.r - c0.l), (S.params.lensBlur.focusY - c0.t) / (c0.b - c0.t));
    x.strokeStyle = '#fff'; x.lineWidth = 2; x.beginPath(); x.arc(p.x, p.y, 14, 0, 7); x.stroke();
  }
  if (healPath.length) {
    const r = healRadiusOut() * f.dw * S.zoom;
    x.strokeStyle = '#ff3b3066'; x.fillStyle = '#ff3b3066'; x.lineWidth = r * 2; x.lineCap = 'round'; x.lineJoin = 'round';
    x.beginPath(); healPath.forEach((q, i) => { const p = fromUV(q.u, q.v); i ? x.lineTo(p.x, p.y) : x.moveTo(p.x, p.y); }); x.stroke();
    if (healPath.length === 1) { const p = fromUV(healPath[0].u, healPath[0].v); x.beginPath(); x.arc(p.x, p.y, r, 0, 7); x.fill(); }
  }
  if (cursor) {
    const r = Math.max(4, (S.tool === 'remove' ? healRadiusOut() : brushRadiusOut()) * f.dw * S.zoom);
    x.strokeStyle = '#000a'; x.lineWidth = 3; x.beginPath(); x.arc(cursor.x, cursor.y, r, 0, 7); x.stroke();
    x.strokeStyle = '#fff'; x.lineWidth = 1.5; x.beginPath(); x.arc(cursor.x, cursor.y, r, 0, 7); x.stroke();
  }
}
function label(x, s, cx, cy) {
  x.font = '13px -apple-system, sans-serif'; const w = x.measureText(s).width + 20;
  x.fillStyle = '#000a'; x.beginPath(); x.roundRect ? x.roundRect(cx - w / 2, cy - 12, w, 24, 12) : x.rect(cx - w / 2, cy - 12, w, 24); x.fill();
  x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, cx, cy + 1);
}
function drawCrop(x, f) {
  const c = S.params.geometry.crop;
  const L = f.left + c.l * f.dw, T = f.top + c.t * f.dh, R = f.left + c.r * f.dw, B = f.top + c.b * f.dh;
  x.fillStyle = '#000b';
  x.fillRect(f.left, f.top, f.dw, T - f.top); x.fillRect(f.left, B, f.dw, f.top + f.dh - B);
  x.fillRect(f.left, T, L - f.left, B - T); x.fillRect(R, T, f.left + f.dw - R, B - T);
  x.strokeStyle = '#fff'; x.lineWidth = 1.5; x.strokeRect(L, T, R - L, B - T);
  x.strokeStyle = '#fff8'; x.lineWidth = 1;
  for (let k = 1; k <= 2; k++) { x.beginPath(); x.moveTo(L + (R - L) * k / 3, T); x.lineTo(L + (R - L) * k / 3, B); x.moveTo(L, T + (B - T) * k / 3); x.lineTo(R, T + (B - T) * k / 3); x.stroke(); }
  x.strokeStyle = '#fff'; x.lineWidth = 4; const hl = 18;
  for (const [px, py] of [[L, T], [R, T], [L, B], [R, B]]) { x.beginPath(); x.moveTo(px + (px === L ? hl : -hl), py); x.lineTo(px, py); x.lineTo(px, py + (py === T ? hl : -hl)); x.stroke(); }
}

// ---------- gestures
const isPainting = () => S.tool === 'remove' || (S.tool === 'mask' && selMask()?.type === 'brush');
function brushRadiusOut() { const c = S.engine.canvas; return (S.brushSize / 100 * 0.12 * Math.min(c.width, c.height) + 1.5) / c.width; }
function healRadiusOut() { const c = S.engine.canvas; return (S.healSize / 100 * 0.08 * Math.min(c.width, c.height) + 2) / c.width; }
function toCanvasUV(u, v) { const c = S.tool === 'crop' ? { l: 0, t: 0, r: 1, b: 1 } : S.params.geometry.crop; return [c.l + u * (c.r - c.l), c.t + v * (c.b - c.t)]; }

function setupGestures() {
  const pts = new Map();
  let lastPt = { x: 0, y: 0 };
  let mode = 0, down = null, holdT = null, lastTap = 0, lastTapPos = null, pinch = null, tapT = null, multi = false, crop = null;
  const slop = 8;
  vpEl.addEventListener('pointerdown', (e) => {
    vpEl.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 1) {
      mode = 0; multi = false; down = { x: e.clientX, y: e.clientY, uv: toUV(e.clientX, e.clientY) }; lastPt = { x: e.clientX, y: e.clientY };
      if (S.tool === 'crop') { crop = cropStart(e.clientX, e.clientY); mode = crop ? 7 : 0; return; }
      clearTimeout(holdT);
      if (!isPainting() && Settings.get('holdToCompare') && !S.split) holdT = setTimeout(() => { if (mode === 0) { mode = 5; S.hold = true; drawBefore(); } }, 260);
      if (isPainting()) { cursor = { x: e.clientX - vpEl.getBoundingClientRect().left, y: e.clientY - vpEl.getBoundingClientRect().top }; drawOverlay(); }
    } else if (pts.size === 2 && S.tool !== 'crop') {
      clearTimeout(holdT);
      if (mode === 1) endPaint(false);
      if (mode === 5) { S.hold = false; drawBefore(); }
      mode = 3; multi = true; cursor = null;
      const [a, b] = [...pts.values()];
      pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, z: S.zoom, ox: S.ox, oy: S.oy };
    }
  });
  vpEl.addEventListener('pointermove', (e) => {
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const r = vpEl.getBoundingClientRect();
    if (mode === 7) { cropMove(crop, e.clientX, e.clientY); return; }
    if (mode === 3 && pts.size >= 2) {
      const [a, b] = [...pts.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
      const nz = Math.max(1, Math.min(10, pinch.z * d / pinch.d)), k = nz / pinch.z;
      const W2 = r.width / 2, H2 = r.height / 2;
      // keep the pinch centre anchored, plus follow its movement
      S.ox = (pinch.cx - r.left - W2) - (pinch.cx - r.left - W2 - pinch.ox) * k + (cx - pinch.cx);
      S.oy = (pinch.cy - r.top - H2) - (pinch.cy - r.top - H2 - pinch.oy) * k + (cy - pinch.cy);
      S.zoom = nz; clampPan(); layoutStage(); drawOverlay(); return;
    }
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y) > slop;
    if (mode === 0 && moved && !multi) {
      clearTimeout(holdT);
      if (isPainting()) { mode = 1; startPaint(down.uv); }
      else if (S.split) mode = 4; else if (S.zoom > 1.01) mode = 2; else mode = 6;
    }
    if (isPainting()) cursor = { x: e.clientX - r.left, y: e.clientY - r.top };
    if (mode === 1) { movePaint(toUV(e.clientX, e.clientY)); }
    else if (mode === 2) { S.ox += e.clientX - lastPt.x; S.oy += e.clientY - lastPt.y; clampPan(); layoutStage(); drawOverlay(); }
    else if (mode === 4) { S.splitPos = Math.max(0, Math.min(1, toUV(e.clientX, e.clientY).u)); drawBefore(); }
    if (isPainting()) drawOverlay();
  });
  vpEl.addEventListener('pointermove', (e) => { if (pts.size === 1) lastPt = { x: e.clientX, y: e.clientY }; });
  const up = (e) => {
    if (!pts.has(e.pointerId)) return;
    pts.delete(e.pointerId);
    if (pts.size > 0) { if (mode === 3 && pts.size === 1) { mode = 8; } return; }
    clearTimeout(holdT);
    const wasMode = mode; mode = 0; cursor = null;
    if (wasMode === 7) { commit(); return; }
    if (wasMode === 5) { S.hold = false; drawBefore(); return; }
    if (wasMode === 1) { endPaint(true); drawOverlay(); return; }
    if (wasMode !== 0 || multi || e.type === 'pointercancel') { drawOverlay(); return; }
    // tap
    const { u, v } = down.uv; const inside = u >= 0 && u <= 1 && v >= 0 && v <= 1;
    if (isPainting()) { if (inside) { if (S.tool === 'remove') addHealPath([down.uv]); else { startPaint(down.uv); endPaint(true); } } drawOverlay(); return; }
    const now = Date.now();
    if (now - lastTap < 300 && lastTapPos && Math.hypot(down.x - lastTapPos.x, down.y - lastTapPos.y) < 40) {
      clearTimeout(tapT); lastTap = 0;
      const r = vpEl.getBoundingClientRect();
      if (S.zoom > 1.05) animateZoom(1, 0, 0); else { const z = 2.6, px = down.x - r.left - r.width / 2, py = down.y - r.top - r.height / 2; animateZoom(z, px - px * z, py - py * z); }
      return;
    }
    lastTap = now; lastTapPos = { x: down.x, y: down.y };
    clearTimeout(tapT);
    if (inside) tapT = setTimeout(() => tapImage(u, v), S.wbPick ? 0 : 280);
  };
  vpEl.addEventListener('pointerup', up); vpEl.addEventListener('pointercancel', up);
  vpEl.addEventListener('contextmenu', (e) => e.preventDefault());
}
function animateZoom(z, ox, oy) {
  const z0 = S.zoom, x0 = S.ox, y0 = S.oy, t0 = performance.now();
  const step = (now) => { const k = Math.min(1, (now - t0) / 240), e = 1 - Math.pow(1 - k, 3); S.zoom = z0 + (z - z0) * e; S.ox = x0 + (ox - x0) * e; S.oy = y0 + (oy - y0) * e; if (k >= 1) clampPan(); layoutStage(); drawOverlay(); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

// painting
function startPaint(uv) {
  if (S.tool === 'remove') { healPath = [uv]; return; }
  const m = selMask(); if (!m) return;
  const [x, y] = toCanvasUV(uv.u, uv.v);
  const c = S.params.geometry.crop;
  m.strokes.push({ pts: [x, y], size: brushRadiusOut() * (c.r - c.l), erase: S.brushErase, flow: S.brushFlow / 100 });
  requestRender();
}
function movePaint(uv) {
  if (S.tool === 'remove') { const l = healPath.at(-1); if (!l || Math.hypot(uv.u - l.u, uv.v - l.v) > 0.004) healPath.push(uv); return; }
  const m = selMask(); const s = m?.strokes.at(-1); if (!s) return;
  const [x, y] = toCanvasUV(uv.u, uv.v); const n = s.pts.length;
  if (Math.hypot(x - s.pts[n - 2], y - s.pts[n - 1]) < s.size * 0.25) return;
  s.pts.push(x, y); requestRender();
}
function endPaint(keep) {
  if (S.tool === 'remove') { const p = healPath; healPath = []; if (keep) addHealPath(p); drawOverlay(); return; }
  commit(); refreshPanel();
}
function addHealPath(path) {
  if (!path.length) return;
  const c = S.params.geometry.crop; const g = S.params.geometry;
  const rOut = healRadiusOut(); const step = rOut * 0.9;
  const spots = []; let last = null;
  path.forEach((q, i) => {
    if (last && Math.hypot(q.u - last.u, (q.v - last.v) * S.engine.canvas.height / S.engine.canvas.width) < step && i < path.length - 1) return;
    last = q;
    const [cu, cv] = toCanvasUV(q.u, q.v);
    // canvas uv → source uv is identity for heal: we heal on the geometry canvas, so store canvas coords
    const md = Math.min(S.geo.width, S.geo.height);
    spots.push({ x: cu, y: cv, r: rOut * S.engine.canvas.width / md });
  });
  // heal spots live in geometry-canvas space; geometry changes reset them (like a re-crop does on desktop apps)
  S.params.heal = [...S.params.heal, ...spots.slice(0, 60)];
  requestRender(); commit();
}

function tapImage(u, v) {
  const [cu, cv] = toCanvasUV(u, v);
  if (S.wbPick) { S.wbPick = false; pickWB(cu, cv); return; }
  if (S.tool === 'mask') { const m = selMask(); if (!m) return; if (m.type === 'radial') { m.cx = cu; m.cy = cv; } else if (m.type === 'linear') { const a = m.angle * Math.PI / 180; m.position = Math.max(0, Math.min(1, (cu - 0.5) * Math.cos(a) + (cv - 0.5) * Math.sin(a) + 0.5)); } requestRender(); commit(); drawOverlay(); return; }
  if (S.tool === 'edit' && S.tab === 'blur' && !S.params.lensBlur.useSubject) { S.params.lensBlur.focusX = cu; S.params.lensBlur.focusY = cv; requestRender(); commit(); drawOverlay(); }
}
function wbFor(r, g, b) {
  if (r <= 1e-4 || g <= 1e-4 || b <= 1e-4) return [0, 0];
  const temp = Math.max(-100, Math.min(100, Math.log(b / r) / 0.64 * 100)); const tk = temp / 100;
  const r2 = r * Math.exp(tk * 0.32), b2 = b * Math.exp(-tk * 0.32);
  const tint = Math.max(-100, Math.min(100, -Math.log(((r2 + b2) / 2) / g) / 0.36 * 100));
  return [Math.round(temp), Math.round(tint)];
}
function pickWB(cu, cv) {
  const g = S.geo; const x = g.getContext('2d', { willReadFrequently: true });
  const rad = Math.max(2, Math.round(Math.max(g.width, g.height) / 300));
  const d = x.getImageData(Math.max(0, Math.round(cu * g.width) - rad), Math.max(0, Math.round(cv * g.height) - rad), rad * 2 + 1, rad * 2 + 1).data;
  const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  let r = 0, gg = 0, b = 0, n = 0; for (let i = 0; i < d.length; i += 4) { r += lin(d[i]); gg += lin(d[i + 1]); b += lin(d[i + 2]); n++; }
  const [tp, ti] = wbFor(r / n, gg / n, b / n);
  Object.assign(S.params.color, { wb: 'custom', temp: tp, tint: ti }); requestRender(); commit(); refreshPanel();
  toast(t('White balance set', 'تم ضبط توازن الأبيض'));
}

// ------------------------------------------------------------------ crop gestures
function cropStart(px, py) {
  const f = fitRect(); const r = vpEl.getBoundingClientRect(); const c = S.params.geometry.crop;
  const x = px - r.left, y = py - r.top;
  const L = f.left + c.l * f.dw, T = f.top + c.t * f.dh, R = f.left + c.r * f.dw, B = f.top + c.b * f.dh, tch = 36;
  const near = (a, b) => Math.abs(x - a) < tch && Math.abs(y - b) < tch;
  const m = near(L, T) ? 1 : near(R, T) ? 2 : near(L, B) ? 3 : near(R, B) ? 4 : Math.abs(x - L) < tch && y > T && y < B ? 5 : Math.abs(y - T) < tch && x > L && x < R ? 6 : Math.abs(x - R) < tch && y > T && y < B ? 7 : Math.abs(y - B) < tch && x > L && x < R ? 8 : x > L && x < R && y > T && y < B ? 9 : 0;
  return m ? { m, x0: px, y0: py, s: { ...c }, f } : null;
}
function aspectValue() {
  const g = S.params.geometry; const W = S.geo.width, H = S.geo.height;
  if (g.aspect === 'free') return null;
  if (g.aspect === 'original') return (g.rot90 % 2 ? S.img.height / S.img.width : S.img.width / S.img.height) || W / H;
  return ASPECTS.find((a) => a[0] === g.aspect)?.[3] || null;
}
function cropMove(st, px, py) {
  const { m, s, f } = st; const dx = (px - st.x0) / f.dw, dy = (py - st.y0) / f.dh, mn = 0.06;
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  let n = { ...s };
  if (m === 9) { const w = s.r - s.l, hh = s.b - s.t; n.l = cl(s.l + dx, 0, 1 - w); n.t = cl(s.t + dy, 0, 1 - hh); n.r = n.l + w; n.b = n.t + hh; }
  if ([1, 3, 5].includes(m)) n.l = cl(s.l + dx, 0, s.r - mn);
  if ([2, 4, 7].includes(m)) n.r = cl(s.r + dx, s.l + mn, 1);
  if ([1, 2, 6].includes(m)) n.t = cl(s.t + dy, 0, s.b - mn);
  if ([3, 4, 8].includes(m)) n.b = cl(s.b + dy, s.t + mn, 1);
  const ratio = aspectValue();
  if (ratio && m !== 9) {
    const k = S.geo.width / (ratio * S.geo.height); // normalized h = w * k
    let w = n.r - n.l, hh = w * k;
    if (m === 6 || m === 8) { hh = n.b - n.t; w = hh / k; }
    const anchorTop = [3, 4, 8].includes(m), anchorLeft = [2, 4, 7].includes(m);
    const maxH = m >= 5 ? 1 : anchorTop ? 1 - n.t : n.b; if (hh > maxH) { hh = maxH; w = hh / k; }
    const maxW = anchorLeft ? 1 - n.l : n.r; if (w > maxW) { w = maxW; hh = w * k; }
    if (m === 5 || m === 7) { const cy = (s.t + s.b) / 2; const t0 = cl(cy - hh / 2, 0, 1 - hh); n = m === 5 ? { l: n.r - w, t: t0, r: n.r, b: t0 + hh } : { l: n.l, t: t0, r: n.l + w, b: t0 + hh }; }
    else if (m === 6 || m === 8) { const cx = (s.l + s.r) / 2; const l0 = cl(cx - w / 2, 0, 1 - w); n = m === 6 ? { l: l0, t: n.b - hh, r: l0 + w, b: n.b } : { l: l0, t: n.t, r: l0 + w, b: n.t + hh }; }
    else if (m === 1) n = { l: s.r - w, t: s.b - hh, r: s.r, b: s.b };
    else if (m === 2) n = { l: s.l, t: s.b - hh, r: s.l + w, b: s.b };
    else if (m === 3) n = { l: s.r - w, t: s.t, r: s.r, b: s.t + hh };
    else n = { l: s.l, t: s.t, r: s.l + w, b: s.t + hh };
  }
  S.params.geometry.crop = n; drawOverlay();
}
const ASPECTS = [['original', 'Original', 'الأصلي', 0], ['free', 'Free', 'حر', 0], ['1:1', '1:1', '1:1', 1], ['4:5', '4:5', '4:5', 0.8], ['5:4', '5:4', '5:4', 1.25], ['3:2', '3:2', '3:2', 1.5], ['2:3', '2:3', '2:3', 2 / 3], ['16:9', '16:9', '16:9', 16 / 9], ['9:16', '9:16', '9:16', 9 / 16], ['insta', 'Instagram', 'انستغرام', 0.8], ['story', 'Story', 'ستوري', 9 / 16], ['tiktok', 'TikTok', 'تيك توك', 9 / 16], ['cover', 'Cover 16:9', 'غلاف', 16 / 9]];
function cropForRatio(r) {
  const W = S.geo.width, H = S.geo.height; let w = 1, hh = W / (r * H);
  if (hh > 1) { hh = 1; w = H * r / W; }
  return { l: (1 - w) / 2, t: (1 - hh) / 2, r: (1 + w) / 2, b: (1 + hh) / 2 };
}
function setAspect(id) {
  const g = S.params.geometry; g.aspect = id;
  const r = aspectValue(); if (r) g.crop = cropForRatio(r);
  commit(); refreshPanel(); requestRender();
}

// ------------------------------------------------------------------ UI widgets
function slider(label, path, min, max, { zero = min < 0 ? 0 : min, dec = 0, grad = null, get = null, set = null, end = null, fmtv = null } = {}) {
  const read = get || (() => getP(path));
  const write = set || ((v, e) => setP(path, v, e));
  const val = h('span', { class: 'val' });
  const fill = h('div', { class: 'fill' }), th = h('div', { class: 'th' }), bar = h('div', { class: 'bar' });
  const tr = h('div', { class: 'track' }, bar, fill, th);
  if (grad) { bar.style.background = `linear-gradient(90deg, ${grad.join(',')})`; fill.style.display = 'none'; }
  const lab = h('span', {}, label);
  const el = h('div', { class: 'slider' }, h('div', { class: 'lab' }, lab, val), tr);
  const show = () => {
    const v = read(); const w = tr.clientWidth || 300; const pad = 14, span = w - 2 * pad;
    const xo = (q) => pad + (q - min) / (max - min) * span;
    th.style.left = xo(v) + 'px';
    fill.style.left = Math.min(xo(v), xo(zero)) + 'px'; fill.style.width = Math.abs(xo(v) - xo(zero)) + 'px';
    val.textContent = fmtv ? fmtv(v) : (min < 0 ? fmt(v, dec) : dec ? v.toFixed(dec) : String(Math.round(v)));
    val.classList.toggle('ch', Math.abs(v - zero) > 1e-4);
  };
  let sx = 0, sv = 0, dragging = false, lastT = 0, decided = false, sy = 0;
  tr.addEventListener('pointerdown', (e) => {
    const now = Date.now();
    if (now - lastT < 300) { write(zero, true); end?.(); show(); lastT = 0; return; }
    lastT = now; sx = e.clientX; sy = e.clientY; sv = read(); dragging = true; decided = false;
  });
  tr.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    if (!decided) { if (Math.abs(e.clientX - sx) > 6) { decided = true; tr.setPointerCapture(e.pointerId); } else if (Math.abs(e.clientY - sy) > 8) { dragging = false; return; } else return; }
    const w = tr.clientWidth - 28; let nv = sv + (e.clientX - sx) / w * (max - min);
    nv = Math.max(min, Math.min(max, nv)); if (Math.abs(nv - zero) < (max - min) * 0.012) nv = zero;
    write(dec ? +nv.toFixed(dec) : Math.round(nv), false); show();
  });
  const stop = () => { if (dragging && decided) { write(read(), true); end?.(); } dragging = false; };
  tr.addEventListener('pointerup', stop); tr.addEventListener('pointercancel', stop);
  lab.addEventListener('dblclick', () => { write(zero, true); show(); });
  requestAnimationFrame(show); new ResizeObserver(show).observe(tr);
  el.refresh = show;
  return el;
}
const chip = (label, on, onclick, icn) => h('button', { class: 'chip' + (on ? ' on' : ''), onclick }, icn ? ic(icn) : null, label);
const toggle = (label, on, onchange) => { const s = h('div', { class: 'sw' + (on ? ' on' : '') }); return h('button', { class: 'toggle', onclick: () => { s.classList.toggle('on'); onchange(s.classList.contains('on')); } }, h('span', {}, label), s); };
const sec = (s) => h('div', { class: 'sec' }, s);
const card = (icn, title, sub, onclick) => h('button', { class: 'card', onclick }, ic(icn), h('b', {}, title), h('small', {}, sub));
const GRAD = { temp: ['#3d7bff', '#ffffff', '#ffc23d'], tint: ['#2fd14c', '#ffffff', '#e44bd6'], sat: ['#888', '#ff4b4b'], hue: ['#f00', '#ff0', '#0f0', '#0ff', '#00f', '#f0f', '#f00'] };

function refreshPanel() {
  if (!panelEl) return;
  const scroll = panelEl.scrollTop;
  const kids = PANELS[S.tool === 'edit' ? S.tab : S.tool]?.() || [];
  panelEl.replaceChildren(...[kids].flat(Infinity).filter((k) => k != null && k !== false));
  panelEl.scrollTop = scroll;
}

// ------------------------------------------------------------------ panels
const PANELS = {
  light() {
    const out = [];
    const curveOn = S.curveOpen;
    const cchip = h('div', { class: 'chips', style: { justifyContent: 'flex-end' } }, chip(t('Curve', 'المنحنى'), curveOn, () => { S.curveOpen = !curveOn; refreshPanel(); }, 'chart'));
    if (curveOn) out.push(cchip, curveEditor());
    else out.push(
      slider(t('Exposure', 'التعريض'), 'light.exposure', -5, 5, { dec: 2 }),
      slider(t('Contrast', 'التباين'), 'light.contrast', -100, 100),
      slider(t('Highlights', 'الإضاءات العالية'), 'light.highlights', -100, 100),
      slider(t('Shadows', 'الظلال'), 'light.shadows', -100, 100),
      slider(t('Whites', 'البيض'), 'light.whites', -100, 100),
      slider(t('Blacks', 'السود'), 'light.blacks', -100, 100), cchip);
    return out;
  },
  color() {
    const c = S.params.color;
    const sub = S.colorSub || 'basic';
    const out = [h('div', { class: 'chips' },
      chip(t('B&W', 'أبيض وأسود'), c.bw, () => { c.bw = !c.bw; requestRender(); commit(); refreshPanel(); }),
      chip(t('Mix', 'المزج'), sub === 'mix', () => { S.colorSub = sub === 'mix' ? 'basic' : 'mix'; refreshPanel(); }),
      chip(t('Grading', 'التدرج'), sub === 'grade', () => { S.colorSub = sub === 'grade' ? 'basic' : 'grade'; refreshPanel(); }))];
    if (sub === 'mix') return out.concat(mixEditor());
    if (sub === 'grade') return out.concat(gradeEditor());
    out.push(h('div', { class: 'chips' },
      chip(t('As shot', 'كما التقطت'), c.wb === 'as_shot', () => { Object.assign(c, { wb: 'as_shot', temp: 0, tint: 0 }); requestRender(); commit(); refreshPanel(); }),
      chip(t('Auto', 'تلقائي'), c.wb === 'auto', () => { autoWB(); }),
      chip(t('Eyedropper', 'القطارة'), S.wbPick, () => { S.wbPick = !S.wbPick; refreshPanel(); if (S.wbPick) toast(t('Tap something white or gray', 'انقر على شيء أبيض أو رمادي')); }, 'pick')));
    out.push(slider(t('Temp', 'الحرارة'), 'color.temp', -100, 100, { grad: GRAD.temp, set: (v, e) => { c.wb = 'custom'; setP('color.temp', v, e); } }),
      slider(t('Tint', 'الصبغة'), 'color.tint', -100, 100, { grad: GRAD.tint, set: (v, e) => { c.wb = 'custom'; setP('color.tint', v, e); } }),
      slider(t('Vibrance', 'الحيوية'), 'color.vibrance', -100, 100),
      slider(t('Saturation', 'التشبع'), 'color.saturation', -100, 100, { grad: GRAD.sat }));
    out.push(sec(t('Match a reference photo', 'مطابقة صورة مرجعية')), h('div', { class: 'chips' },
      chip(t('Pick reference…', 'اختر صورة…'), false, () => matchStyle(), 'palette'),
      S.params.style ? chip(t('Remove', 'إزالة'), false, () => { S.params.style = null; requestRender(); commit(); refreshPanel(); }, 'close') : null));
    if (S.params.style) out.push(slider(t('Style amount', 'قوة النمط'), 'style.amount', 0, 100, { zero: 80 }));
    return out;
  },
  blur() {
    const lb = S.params.lensBlur;
    return [
      slider(t('Blur amount', 'مقدار التمويه'), 'lensBlur.amount', 0, 100, { set: (v, e) => { setP('lensBlur.amount', v, e); if (v > 0 && lb.useSubject && !S.hasSubject) segmentSubject(); } }),
      toggle(t('Focus on subject (AI)', 'التركيز على العنصر (ذكاء)'), lb.useSubject, (on) => { lb.useSubject = on; if (on) segmentSubject(); requestRender(); commit(); refreshPanel(); }),
      lb.useSubject ? null : h('div', { class: 'hint' }, t('Tap the photo to set the focus point', 'انقر على الصورة لتحديد نقطة التركيز')),
      lb.useSubject ? null : slider(t('Focus range', 'نطاق التركيز'), 'lensBlur.focusRange', 0, 100, { zero: 30 }),
    ];
  },
  effects() {
    return [sec(t('Effects', 'التأثيرات')),
      slider(t('Texture', 'الملمس'), 'effects.texture', -100, 100), slider(t('Clarity', 'الوضوح'), 'effects.clarity', -100, 100), slider(t('Dehaze', 'إزالة الضباب'), 'effects.dehaze', -100, 100),
      sec(t('Vignette', 'التظليل')), slider(t('Amount', 'المقدار'), 'effects.vigAmount', -100, 100), slider(t('Midpoint', 'نقطة المنتصف'), 'effects.vigMidpoint', 0, 100, { zero: 50 }), slider(t('Feather', 'التنعيم'), 'effects.vigFeather', 0, 100, { zero: 50 }),
      sec(t('Grain', 'الحبيبات')), slider(t('Amount', 'المقدار'), 'effects.grainAmount', 0, 100), slider(t('Size', 'الحجم'), 'effects.grainSize', 0, 100, { zero: 25 }),
      sec(t('Glow', 'التوهج')), slider(t('Amount', 'المقدار'), 'effects.glowAmount', 0, 100), slider(t('Radius', 'نصف القطر'), 'effects.glowRadius', 0, 100, { zero: 50 })];
  },
  detail() { return [slider(t('Sharpening', 'الحدة'), 'detail.sharpen', 0, 150), slider(t('Noise reduction', 'تقليل التشويش'), 'detail.noise', 0, 100)]; },
  optics() { return [slider(t('Distortion', 'التشوه'), 'optics.distortion', -100, 100), slider(t('Vignetting', 'تظليل العدسة'), 'optics.vignetting', -100, 100)]; },
  profile() {
    const names = { color: ['Color', 'ألوان'], vivid: ['Vivid', 'حيوي'], portrait: ['Portrait', 'بورتريه'], landscape: ['Landscape', 'طبيعة'], neutral: ['Neutral', 'محايد'], vintage: ['Vintage', 'عتيق'], mono: ['Mono', 'أحادي'], mono_high: ['Mono high', 'أحادي عالٍ'], matte: ['Matte', 'مطفي'], cinema: ['Cinema', 'سينما'], warm: ['Warm', 'دافئ'], cool: ['Cool', 'بارد'] };
    return [h('div', { class: 'chips', style: { flexWrap: 'wrap' } }, ...Object.keys(PROFILES).map((k) => chip(t(...names[k]), S.params.profile === k, () => { S.params.profile = k; requestRender(); commit(); refreshPanel(); })))];
  },
  presets() {
    const cat = S.presetCat || PRESET_CATEGORIES[0].id;
    const c = PRESET_CATEGORIES.find((x) => x.id === cat);
    const list = h('div', { class: 'hlist' });
    for (const pr of c.presets) {
      const img = h('img', { alt: '' });
      list.append(h('button', { class: 'thumb' + (S.preset?.id === pr.id ? ' on' : ''), onclick: () => applyPreset(pr) }, img, h('span', {}, t(pr.en, pr.ar))));
      presetThumb(pr).then((u) => { img.src = u; });
    }
    return [h('div', { class: 'chips' }, ...PRESET_CATEGORIES.map((x) => chip(t(x.en, x.ar), x.id === cat, () => { S.presetCat = x.id; refreshPanel(); }))), list,
      S.preset ? slider(t('Amount', 'المقدار'), '', 0, 150, { zero: 100, get: () => S.presetAmt, set: (v, e) => { S.presetAmt = v; mixPreset(); if (e) commit(); } }) : null,
      S.preset ? h('div', { class: 'chips' }, chip(t('Remove preset', 'إزالة الإعداد'), false, () => { S.params = clone(S.presetBase); S.preset = null; S.presetBase = null; requestRender(); commit(); refreshPanel(); }, 'close')) : null];
  },
  remove() {
    return [h('div', { class: 'note', style: { paddingBottom: '4px' } }, t('Tap or paint over spots, blemishes or small objects to remove them.', 'انقر أو ارسم فوق العيوب أو الأشياء الصغيرة لإزالتها.')),
      slider(t('Brush size', 'حجم الفرشاة'), '', 1, 100, { zero: 30, get: () => S.healSize, set: (v) => { S.healSize = v; } }),
      h('div', { class: 'chips' },
        chip(t('Undo spot', 'تراجع عن نقطة'), false, () => { S.params.heal.pop(); requestRender(); commit(); }, 'undo'),
        chip(t('Clear all', 'مسح الكل'), false, () => { S.params.heal = []; requestRender(); commit(); }, 'trash')),
      sec(t('Generative remove (cloud AI)', 'إزالة توليدية (ذكاء سحابي)')),
      promptRow(t('e.g. remove the people in the background', 'مثال: أزل الأشخاص في الخلفية'), (s) => runPrompt('Remove the following from the photo and fill the area naturally and seamlessly: ' + s + '. Keep everything else identical.', 'edit'))];
  },
  retouch() {
    return [slider(t('Smooth skin', 'تنعيم البشرة'), 'retouch.smoothSkin', 0, 100, { set: (v, e) => { setP('retouch.smoothSkin', v, e); if (!S.hasSubject) segmentSubject(); } }),
      slider(t('Even skin tone', 'توحيد لون البشرة'), 'retouch.evenTone', 0, 100), slider(t('Brighten skin', 'تفتيح البشرة'), 'retouch.brightenSkin', -100, 100),
      sec(t('Pro retouch (cloud AI)', 'تنقيح احترافي (ذكاء سحابي)')),
      h('div', { class: 'chips' }, ...PROMPT_CATEGORIES.find((c) => c.id === 'portrait').prompts.slice(0, 3).map((p) => chip(t(p.en, p.ar), false, () => promptDialog(t(p.en, p.ar), p.prompt, p.engine), 'auto')))];
  },
  crop() {
    const g = S.params.geometry;
    return [h('div', { class: 'chips' }, ...ASPECTS.map(([id, en, ar]) => chip(t(en, ar), g.aspect === id, () => setAspect(id)))),
      h('div', { class: 'chips' },
        chip(t('Rotate', 'تدوير'), false, () => { g.rot90 = (g.rot90 + 1) % 4; g.crop = { l: 0, t: 0, r: 1, b: 1 }; g.aspect = 'original'; S.params.heal = []; requestRender(); commit(); }, 'rotate'),
        chip(t('Flip H', 'قلب أفقي'), g.flipH, () => { g.flipH = !g.flipH; S.params.heal = []; requestRender(); commit(); refreshPanel(); }, 'flip'),
        chip(t('Flip V', 'قلب عمودي'), g.flipV, () => { g.flipV = !g.flipV; S.params.heal = []; requestRender(); commit(); refreshPanel(); }, 'flip'),
        chip(t('Reset', 'إعادة'), false, () => { Object.assign(g, { rot90: 0, flipH: false, flipV: false, straighten: 0, crop: { l: 0, t: 0, r: 1, b: 1 }, aspect: 'original' }); requestRender(); commit(); refreshPanel(); }, 'reset')),
      slider(t('Straighten', 'استقامة'), 'geometry.straighten', -45, 45, { dec: 1, set: (v, e) => { setP('geometry.straighten', v, e); } })];
  },
  mask() {
    const m = selMask();
    const add = h('button', { class: 'chip on', onclick: (e) => addMaskMenu(e.currentTarget) }, ic('plus'));
    const head = h('div', { class: 'chips' }, add, ...S.params.masks.map((x) => chip(x.name, x.id === S.selMask, () => { S.selMask = x.id === S.selMask ? null : x.id; requestRender(); refreshPanel(); drawOverlay(); })));
    if (!m) return [head, h('div', { class: 'note' }, t('Add a mask to adjust only part of the photo — paint it with the brush, or let AI select the subject, background or sky.', 'أضف قناعاً لتعديل جزء من الصورة فقط — ارسمه بالفرشاة، أو دع الذكاء يحدد العنصر أو الخلفية أو السماء.'))];
    const set = (k, v, e) => { m[k] = v; requestRender(); if (e) commit(); };
    const a = m.adj;
    const out = [head, h('div', { class: 'chips' },
      chip(t('Overlay', 'إظهار'), S.overlay, () => { S.overlay = !S.overlay; requestRender(); refreshPanel(); }, 'eye'),
      chip(t('Invert', 'عكس'), m.invert, () => { m.invert = !m.invert; requestRender(); commit(); refreshPanel(); }, 'invert'),
      chip(t('Delete', 'حذف'), false, () => { S.params.masks = S.params.masks.filter((x) => x !== m); S.selMask = null; requestRender(); commit(); refreshPanel(); }, 'trash'))];
    if ((m.type === 'subject' || m.type === 'background') && !S.hasSubject) out.push(h('div', { class: 'warn' }, segBusy ? t('Detecting subject…', 'جارٍ كشف العنصر…') : t('Subject not detected yet', 'لم يتم كشف العنصر بعد')));
    if (m.type === 'brush') {
      out.push(h('div', { class: 'chips' },
        chip(t('Paint', 'رسم'), !S.brushErase, () => { S.brushErase = false; refreshPanel(); }, 'brush'),
        chip(t('Erase', 'مسح'), S.brushErase, () => { S.brushErase = true; refreshPanel(); }, 'erase'),
        chip(t('Undo stroke', 'تراجع خط'), false, () => { m.strokes.pop(); requestRender(); commit(); }, 'undo'),
        chip(t('Clear', 'مسح الكل'), false, () => { m.strokes = []; requestRender(); commit(); }, 'trash')),
      slider(t('Brush size', 'حجم الفرشاة'), '', 1, 100, { zero: 35, get: () => S.brushSize, set: (v) => { S.brushSize = v; } }),
      slider(t('Flow', 'التدفق'), '', 5, 100, { zero: 100, get: () => S.brushFlow, set: (v) => { S.brushFlow = v; } }),
      slider(t('Feather', 'التنعيم'), '', 0, 100, { zero: 25, get: () => m.feather, set: (v, e) => set('feather', v, e) }));
      if (!m.strokes.length) out.push(h('div', { class: 'hint' }, t('Paint on the photo with one finger · pinch with two to zoom', 'ارسم على الصورة بإصبع واحد · قرّب بإصبعين')));
    }
    out.push(slider(t('Mask amount', 'قوة القناع'), '', 0, 100, { zero: 100, get: () => m.amount, set: (v, e) => set('amount', v, e) }));
    if (m.type === 'radial') out.push(h('div', { class: 'hint' }, t('Tap the photo to move the center', 'انقر على الصورة لتحريك المركز')),
      slider(t('Width', 'العرض'), '', 3, 100, { zero: 30, get: () => m.rx * 100, set: (v, e) => set('rx', v / 100, e) }),
      slider(t('Height', 'الارتفاع'), '', 3, 100, { zero: 30, get: () => m.ry * 100, set: (v, e) => set('ry', v / 100, e) }),
      slider(t('Feather', 'التنعيم'), '', 0, 100, { zero: 50, get: () => m.feather, set: (v, e) => set('feather', v, e) }));
    if (m.type === 'linear') out.push(slider(t('Angle', 'الزاوية'), '', 0, 360, { zero: 90, get: () => m.angle, set: (v, e) => set('angle', v, e) }),
      slider(t('Position', 'الموضع'), '', 0, 100, { zero: 50, get: () => m.position * 100, set: (v, e) => set('position', v / 100, e) }),
      slider(t('Transition', 'الانتقال'), '', 1, 100, { zero: 40, get: () => m.width * 100, set: (v, e) => set('width', v / 100, e) }));
    const sa = (k) => (v, e) => { a[k] = v; requestRender(); if (e) commit(); };
    out.push(sec(t('Adjustments', 'التعديلات')),
      slider(t('Exposure', 'التعريض'), '', -4, 4, { dec: 2, get: () => a.exposure, set: sa('exposure') }),
      slider(t('Contrast', 'التباين'), '', -100, 100, { get: () => a.contrast, set: sa('contrast') }),
      slider(t('Highlights', 'الإضاءات العالية'), '', -100, 100, { get: () => a.highlights, set: sa('highlights') }),
      slider(t('Shadows', 'الظلال'), '', -100, 100, { get: () => a.shadows, set: sa('shadows') }),
      slider(t('Temp', 'الحرارة'), '', -100, 100, { grad: GRAD.temp, get: () => a.temp, set: sa('temp') }),
      slider(t('Tint', 'الصبغة'), '', -100, 100, { grad: GRAD.tint, get: () => a.tint, set: sa('tint') }),
      slider(t('Saturation', 'التشبع'), '', -100, 100, { grad: GRAD.sat, get: () => a.saturation, set: sa('saturation') }),
      slider(t('Clarity', 'الوضوح'), '', -100, 100, { get: () => a.clarity, set: sa('clarity') }),
      slider(t('Dehaze', 'إزالة الضباب'), '', -100, 100, { get: () => a.dehaze, set: sa('dehaze') }));
    return out;
  },
  ai() {
    const tab = S.aiTab || 0;
    const head = h('div', { class: 'chips' },
      chip(t('On-device', 'على الجهاز'), tab === 0, () => { S.aiTab = 0; refreshPanel(); }, 'phone'),
      chip(t('Prompt library', 'مكتبة الأوامر'), tab === 1, () => { S.aiTab = 1; refreshPanel(); }, 'auto'),
      chip(t('Cloud tools', 'أدوات سحابية'), tab === 2, () => { S.aiTab = 2; refreshPanel(); }, 'cloud'));
    if (tab === 0) return [head, h('div', { class: 'hlist' },
      card('auto', t('Smart Auto', 'تعديل ذكي'), t('Light, color & scene', 'إضاءة وألوان ومشهد'), runAuto),
      card('cut', t('Remove BG', 'إزالة الخلفية'), t('Transparent PNG', 'PNG شفاف'), removeBackground),
      card('palette', t('Match style', 'مطابقة النمط'), t('Copy colors from a photo', 'نسخ ألوان صورة'), matchStyle),
      card('drop', t('Portrait blur', 'تمويه البورتريه'), t('Blur background', 'تمويه الخلفية'), () => { Object.assign(S.params.lensBlur, { amount: 55, useSubject: true }); segmentSubject(); requestRender(); commit(); S.tool = 'edit'; S.tab = 'blur'; renderTools(); renderTabs(); refreshPanel(); }),
      card('face', t('Auto retouch', 'تنقيح تلقائي'), t('Skin & tone', 'البشرة واللون'), () => { Object.assign(S.params.retouch, { smoothSkin: 35, brightenSkin: 8, evenTone: 25 }); segmentSubject(); requestRender(); commit(); }),
      card('brush', t('Brush mask', 'قناع يدوي'), t('Paint an area', 'ارسم منطقة'), () => { selectTool('mask'); addMask('brush'); }))];
    if (tab === 1) return [head, ...promptLibrary()];
    return [head, ...cloudTools()];
  },
};

function promptRow(ph, onsend) {
  const ta = h('textarea', { rows: 2, placeholder: ph, style: { minHeight: '44px' } });
  return h('div', { class: 'inrow' }, ta, h('button', { class: 'send', onclick: () => { const v = ta.value.trim(); if (v) onsend(v); } }, ic('send')));
}

function promptLibrary() {
  const mine = Settings.get('myPrompts') || [];
  const cat = S.promptCat || (mine.length ? 'mine' : PROMPT_CATEGORIES[0].id);
  const pro = Settings.get('proPrompts');
  const list = cat === 'mine' ? mine.map((m) => ({ name: m.name, prompt: m.prompt, engine: 'edit', mine: true }))
    : PROMPT_CATEGORIES.find((c) => c.id === cat).prompts.map((p) => ({ name: t(p.en, p.ar), prompt: p.prompt, engine: p.engine }));
  return [h('div', { class: 'chips' },
      chip(pro ? t('Pro ✓', 'احترافي ✓') : t('Pro ✗', 'احترافي ✗'), false, () => { Settings.set('proPrompts', !pro); toast(!pro ? t('Pro mode on: keeps identity, realism & composition', 'الوضع الاحترافي مفعّل: يحافظ على الملامح والواقعية والتكوين') : t('Pro mode off', 'الوضع الاحترافي متوقف')); refreshPanel(); }, 'star'),
      chip(t('★ Mine', '★ أوامري'), cat === 'mine', () => { S.promptCat = 'mine'; refreshPanel(); }),
      ...PROMPT_CATEGORIES.map((c) => chip(t(c.en, c.ar), cat === c.id, () => { S.promptCat = c.id; refreshPanel(); }))),
    Settings.get('apiKey') ? null : h('div', { class: 'warn' }, t('Needs a Magnific API key (Settings)', 'يتطلب مفتاح Magnific (الإعدادات)')),
    promptRow(t('Write your own edit…', 'اكتب تعديلك الخاص…'), (s) => promptDialog(t('Custom', 'مخصص'), s, 'edit')),
    list.length ? h('div', { class: 'plist' }, ...list.map((p) => h('button', { class: 'pitem', onclick: () => promptDialog(p.name, p.prompt, p.engine, p.mine) },
      ic(p.engine === 'relight' ? 'bulb' : 'auto'), h('div', {}, h('b', {}, p.name), h('small', {}, p.prompt)))))
      : h('div', { class: 'note' }, t('No saved prompts yet. Open any prompt and tap ★ Save.', 'لا توجد أوامر محفوظة. افتح أي أمر واضغط ★ حفظ.'))];
}

function cloudTools() {
  let strength = 70, expand = 25;
  return [Settings.get('apiKey') ? null : h('div', { class: 'warn' }, t('Add your Magnific API key in Settings to use cloud tools.', 'أضف مفتاح Magnific من الإعدادات لاستخدام الأدوات السحابية.')),
    sec(t('Upscale & detail', 'التكبير والتفاصيل')),
    h('div', { class: 'hlist' },
      card('hq', t('Upscale ×2', 'تكبير ×2'), 'Magnific', () => cloud(t('AI upscaling…', 'تكبير بالذكاء الاصطناعي…'), (c, b, s, sig) => c.upscale(b, '2x', 0, s, sig))),
      card('hq', t('Upscale ×4', 'تكبير ×4'), 'Magnific', () => cloud(t('AI upscaling…', 'تكبير بالذكاء الاصطناعي…'), (c, b, s, sig) => c.upscale(b, '4x', 0, s, sig))),
      card('auto', t('Creative upscale', 'تكبير إبداعي'), t('Adds detail', 'يضيف تفاصيل'), () => cloud(t('AI upscaling…', 'تكبير بالذكاء الاصطناعي…'), (c, b, s, sig) => c.upscale(b, '2x', 5, s, sig))),
      card('detail', t('Precision', 'تكبير دقيق'), t('Faithful detail', 'تفاصيل دقيقة'), () => cloud(t('Precision upscale…', 'تكبير دقيق…'), (c, b, s, sig) => c.precision(b, s, sig))),
      card('brush', t('Style transfer', 'نقل النمط'), t('From reference', 'من صورة مرجعية'), () => pickFile(async (f) => { const img = await loadImage(f); const cv = h('canvas'); cv.width = img.width; cv.height = img.height; cv.getContext('2d').drawImage(img, 0, 0); const ref = canvasB64(cv, 1536); cloud(t('AI style transfer…', 'نقل النمط بالذكاء الاصطناعي…'), (c, b, s, sig) => c.style(b, ref, strength, s, sig)); }))),
    slider(t('Style strength', 'قوة النمط'), '', 0, 100, { zero: 70, get: () => strength, set: (v) => { strength = v; } }),
    sec(t('Relight', 'إعادة الإضاءة')),
    promptRow(t('Describe the light…', 'صف الإضاءة…'), (s) => runPrompt(s, 'relight')),
    sec(t('Generative expand', 'توسيع توليدي')),
    slider(t('Expand by %', 'نسبة التوسيع %'), '', 5, 100, { zero: 25, get: () => expand, set: (v) => { expand = v; } }),
    h('div', { class: 'chips' },
      chip(t('All sides', 'كل الجوانب'), false, () => { const p = Math.round(expand / 100 * 512); cloud(t('Expanding…', 'توسيع الصورة…'), (c, b, s, sig) => c.expand(b, p, p, p, p, s, sig)); }, 'expand'),
      chip(t('Left & right', 'يمين ويسار'), false, () => { const p = Math.round(expand / 100 * 512); cloud(t('Expanding…', 'توسيع الصورة…'), (c, b, s, sig) => c.expand(b, p, p, 0, 0, s, sig)); }),
      chip(t('Top & bottom', 'أعلى وأسفل'), false, () => { const p = Math.round(expand / 100 * 512); cloud(t('Expanding…', 'توسيع الصورة…'), (c, b, s, sig) => c.expand(b, 0, 0, p, p, s, sig)); }))];
}

// ---------- curve editor
function curveEditor() {
  const chs = [['master', '#fff'], ['red', '#ff5a5a'], ['green', '#5aff7a'], ['blue', '#5a9bff']];
  S.curveCh = S.curveCh || 'master';
  const cv = h('canvas');
  const wrap = h('div', { class: 'curve' }, cv);
  const draw = () => {
    const r = cv.getBoundingClientRect(); const d = devicePixelRatio; cv.width = r.width * d; cv.height = r.height * d;
    const x = cv.getContext('2d'); x.scale(d, d); const W = r.width, H = r.height;
    x.strokeStyle = '#333'; x.lineWidth = 1; for (let k = 1; k < 4; k++) { x.beginPath(); x.moveTo(W * k / 4, 0); x.lineTo(W * k / 4, H); x.moveTo(0, H * k / 4); x.lineTo(W, H * k / 4); x.stroke(); }
    const pts = S.params.curves[S.curveCh].slice().sort((a, b) => a[0] - b[0]);
    x.strokeStyle = chs.find((c) => c[0] === S.curveCh)[1]; x.lineWidth = 2; x.beginPath();
    // simple smooth path (Catmull-Rom)
    for (let i = 0; i <= 100; i++) {
      const u = i / 100; let k = 0; while (k < pts.length - 2 && u > pts[k + 1][0]) k++;
      const p0 = pts[Math.max(0, k - 1)], p1 = pts[k], p2 = pts[Math.min(pts.length - 1, k + 1)], p3 = pts[Math.min(pts.length - 1, k + 2)];
      const tt = p2[0] > p1[0] ? Math.max(0, Math.min(1, (u - p1[0]) / (p2[0] - p1[0]))) : 0;
      const cr = (a, b, c, dd) => 0.5 * (2 * b + (-a + c) * tt + (2 * a - 5 * b + 4 * c - dd) * tt * tt + (-a + 3 * b - 3 * c + dd) * tt * tt * tt);
      const y = Math.max(0, Math.min(1, cr(p0[1], p1[1], p2[1], p3[1])));
      i ? x.lineTo(u * W, (1 - y) * H) : x.moveTo(u * W, (1 - y) * H);
    }
    x.stroke();
    x.fillStyle = '#fff'; for (const p of pts) { x.beginPath(); x.arc(p[0] * W, (1 - p[1]) * H, 6, 0, 7); x.fill(); }
  };
  let drag = -1;
  wrap.addEventListener('pointerdown', (e) => {
    wrap.setPointerCapture(e.pointerId);
    const r = cv.getBoundingClientRect(); const u = (e.clientX - r.left) / r.width, v = 1 - (e.clientY - r.top) / r.height;
    const pts = S.params.curves[S.curveCh];
    drag = pts.findIndex((p) => Math.hypot((p[0] - u) * r.width, (p[1] - v) * r.height) < 24);
    if (drag < 0 && pts.length < 10) { pts.push([u, v]); drag = pts.length - 1; }
  });
  wrap.addEventListener('pointermove', (e) => {
    if (drag < 0) return; const r = cv.getBoundingClientRect();
    const pts = S.params.curves[S.curveCh]; const p = pts[drag];
    const end = p[0] <= 0.001 || p[0] >= 0.999;
    if (!end) p[0] = Math.max(0.01, Math.min(0.99, (e.clientX - r.left) / r.width));
    p[1] = Math.max(0, Math.min(1, 1 - (e.clientY - r.top) / r.height));
    draw(); requestRender();
  });
  wrap.addEventListener('pointerup', () => { drag = -1; commit(); });
  wrap.addEventListener('dblclick', () => { S.params.curves[S.curveCh] = [[0, 0], [1, 1]]; draw(); requestRender(); commit(); });
  requestAnimationFrame(draw);
  return [h('div', { class: 'chips' }, ...chs.map(([k, col]) => chip(h('span', { style: { color: col } }, '●'), S.curveCh === k, () => { S.curveCh = k; refreshPanel(); })),
    chip(t('Reset', 'إعادة'), false, () => { S.params.curves = defaultParams().curves; requestRender(); commit(); refreshPanel(); }, 'reset')), wrap,
    h('div', { class: 'hint' }, t('Drag points · tap to add · double-tap to reset', 'اسحب النقاط · انقر للإضافة · انقر مرتين لإعادة الضبط'))];
}

function mixEditor() {
  const cols = ['#ff3b30', '#ff9500', '#ffcc00', '#34c759', '#5ac8fa', '#007aff', '#af52de', '#ff2d55'];
  S.mixBand = S.mixBand ?? 0; const b = S.mixBand;
  const mk = (arr, label) => slider(label, '', -100, 100, { get: () => S.params.mix[arr][b], set: (v, e) => { S.params.mix[arr][b] = v; requestRender(); if (e) commit(); } });
  return [h('div', { class: 'colors' }, ...cols.map((c, i) => h('button', { class: i === b ? 'on' : '', style: { background: c }, onclick: () => { S.mixBand = i; refreshPanel(); } }))),
    mk('hue', t('Hue', 'تدرج اللون')), mk('sat', t('Saturation', 'التشبع')), mk('lum', t('Luminance', 'الإضاءة'))];
}
function gradeEditor() {
  const g = S.params.grading;
  const pair = (hk, sk, label) => [sec(label), slider(t('Hue', 'تدرج اللون'), 'grading.' + hk, 0, 360, { grad: GRAD.hue, zero: g[hk] }), slider(t('Saturation', 'التشبع'), 'grading.' + sk, 0, 100)];
  return [...pair('shadowHue', 'shadowSat', t('Shadows', 'الظلال')), ...pair('midHue', 'midSat', t('Midtones', 'الدرجات المتوسطة')), ...pair('highHue', 'highSat', t('Highlights', 'الإضاءات العالية')),
    sec(t('Global', 'عام')), slider(t('Blending', 'المزج'), 'grading.blending', 0, 100, { zero: 50 }), slider(t('Balance', 'التوازن'), 'grading.balance', -100, 100)];
}

// ---------- presets
let thumbEngine = null, thumbKey = '';
const thumbCache = new Map();
async function presetThumb(pr) {
  if (!S.geo) return '';
  const key = S.geoKey + '|' + JSON.stringify(S.params.geometry.crop);
  if (key !== thumbKey) { thumbCache.clear(); thumbKey = key; }
  if (thumbCache.has(pr.id)) return thumbCache.get(pr.id);
  await sleep(0);
  if (!thumbEngine) { const c = h('canvas'); thumbEngine = new Engine(c); }
  if (thumbEngine.key !== key) {
    const k = 200 / Math.max(S.geo.width, S.geo.height); const s = h('canvas'); s.width = Math.max(1, Math.round(S.geo.width * k)); s.height = Math.max(1, Math.round(S.geo.height * k));
    s.getContext('2d').drawImage(S.geo, 0, 0, s.width, s.height); thumbEngine.setSource(s); thumbEngine.stats = S.engine.stats; if (S.segCanvas) thumbEngine.setSegmentation(S.segCanvas, S.hasSubject); thumbEngine.key = key;
  }
  const p = presetParams(S.presetBase || S.params, pr);
  thumbEngine.render(p);
  const u = thumbEngine.canvas.toDataURL('image/jpeg', 0.8);
  thumbCache.set(pr.id, u); return u;
}
function presetParams(base, pr) {
  const p = clone(base); const q = pr.params; const d = defaultParams();
  for (const k of ['light', 'color', 'effects', 'grading', 'mix', 'curves', 'detail', 'retouch', 'lensBlur']) if (JSON.stringify(q[k]) !== JSON.stringify(d[k])) p[k] = clone(q[k]);
  if (q.profile !== 'color') p.profile = q.profile;
  if (q.masks.length) p.masks = [...p.masks.filter((m) => !String(m.id).startsWith('pm')), ...clone(q.masks)];
  return p;
}
function lerpParams(a, b, k) {
  const f = (x, y) => (typeof x === 'number' && typeof y === 'number' ? x + (y - x) * k : Array.isArray(x) && Array.isArray(y) && x.length === y.length && typeof x[0] !== 'object' ? x.map((v, i) => f(v, y[i])) : (x && y && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(y).map((kk) => [kk, f(x[kk], y[kk])])) : (k >= 0.5 ? y : x)));
  const r = f(a, b); r.masks = k > 0.01 ? clone(b.masks).map((m, i) => ({ ...m, amount: (a.masks.find((x) => x.id === m.id) ? m.amount : m.amount * Math.min(1, k)) })) : clone(a.masks);
  r.geometry = clone(a.geometry); r.heal = clone(a.heal); r.style = a.style; return r;
}
function applyPreset(pr) {
  if (!S.presetBase) S.presetBase = clone(S.params);
  S.preset = pr; S.presetAmt = 100; mixPreset(); commit(); refreshPanel();
  if (pr.params.masks.some((m) => m.type === 'subject' || m.type === 'background') || pr.params.lensBlur.amount) segmentSubject();
}
function mixPreset() { S.params = lerpParams(S.presetBase, presetParams(S.presetBase, S.preset), S.presetAmt / 100); requestRender(); }

// ---------- masks
function addMaskMenu(anchor) {
  const items = [['brush', t('Brush (paint it yourself)', 'فرشاة (ارسمه بنفسك)'), 'brush'], ['subject', t('Select subject', 'تحديد العنصر'), 'face'], ['background', t('Select background', 'تحديد الخلفية'), 'layers'], ['sky', t('Select sky', 'تحديد السماء'), 'cloud'], ['radial', t('Radial gradient', 'تدرج دائري'), 'mask'], ['linear', t('Linear gradient', 'تدرج خطي'), 'effects']];
  menu(anchor, items.map(([id, l, i]) => [l, i, () => addMask(id)]));
}
function addMask(type) {
  const names = { brush: t('Brush', 'فرشاة'), subject: t('Subject', 'العنصر'), background: t('Background', 'الخلفية'), sky: t('Sky', 'السماء'), radial: t('Radial', 'دائري'), linear: t('Linear', 'خطي') };
  const m = { id: uid(), type, name: names[type], invert: false, amount: 100, cx: 0.5, cy: 0.5, rx: 0.3, ry: 0.3, feather: type === 'brush' ? 25 : 50, angle: 90, position: 0.5, width: 0.4, strokes: [],
    adj: { exposure: type === 'brush' ? 0.5 : 0, contrast: 0, highlights: 0, shadows: 0, temp: 0, tint: 0, saturation: 0, clarity: 0, dehaze: 0 } };
  S.params.masks.push(m); S.selMask = m.id; S.overlay = true; S.brushErase = false;
  if (type === 'subject' || type === 'background') segmentSubject();
  if (!S.sheet) { S.sheet = 1; applySheet(); }
  requestRender(); commit(); refreshPanel();
}

// ---------- menus & dialogs
function menu(anchor, items) {
  const r = anchor.getBoundingClientRect();
  const scrim = h('div', { style: { position: 'fixed', inset: 0, zIndex: 20 }, onclick: () => scrim.remove() });
  const m = h('div', { class: 'menu' }, ...items.map((it) => (it === '-' ? h('hr') : h('button', { disabled: it[3] === false, onclick: () => { scrim.remove(); it[2](); } }, ic(it[1]), it[0]))));
  scrim.append(m); document.body.append(scrim);
  const mr = m.getBoundingClientRect();
  m.style.top = Math.min(window.innerHeight - mr.height - 10, r.bottom + 4) + 'px';
  m.style.left = Math.max(10, Math.min(window.innerWidth - mr.width - 10, r.right - mr.width)) + 'px';
}
function dialog(title, body, acts) {
  const s = h('div', { class: 'scrim', onclick: (e) => { if (e.target === s && acts?.dismissable !== false) s.remove(); } }, h('div', { class: 'dialog' }, title ? h('h3', {}, title) : null, ...[body].flat(), acts?.el || null));
  document.body.append(s); return s;
}
function editorMenu(anchor) {
  const cp = Settings.get('copied'), lp = Settings.get('lastParams');
  menu(anchor, [
    [t('Save copy to device', 'حفظ نسخة على الجهاز'), 'download', () => { commit(); exportImage(); }],
    '-',
    [t('Create Preset', 'إنشاء إعداد مسبق'), 'presets', () => groupsDialog(t('Create Preset', 'إنشاء إعداد مسبق'), true)],
    [t('Copy Settings', 'نسخ الإعدادات'), 'copy', () => groupsDialog(t('Copy Settings', 'نسخ الإعدادات'), false)],
    [t('Paste Settings', 'لصق الإعدادات'), 'paste', () => { const c = Settings.get('copied'); for (const g of c.groups) S.params[g] = clone(c.params[g]); requestRender(); commit(); refreshPanel(); }, !!cp],
    [t('Apply from previous', 'تطبيق من السابق'), 'history', () => { const prev = Settings.get('lastParams'); for (const k of Object.keys(prev)) if (k !== 'geometry' && k !== 'heal') S.params[k] = clone(prev[k]); requestRender(); commit(); refreshPanel(); }, !!lp],
    [t('Reset', 'إعادة تعيين'), 'reset', resetDialog],
    '-',
    [t('Settings', 'الإعدادات'), 'settings', () => { commit(); saveNow(); renderSettings(true); }],
    [t('Help', 'مساعدة'), 'help', helpDialog],
  ]);
}
const GROUPS = [['light', 'Light', 'الإضاءة'], ['curves', 'Curve', 'المنحنى'], ['color', 'Color', 'اللون'], ['mix', 'Color mix', 'مزج الألوان'], ['grading', 'Grading', 'التدرج اللوني'], ['effects', 'Effects', 'التأثيرات'], ['detail', 'Detail', 'التفاصيل'], ['optics', 'Optics', 'البصريات'], ['lensBlur', 'Lens blur', 'تمويه العدسة'], ['retouch', 'Retouch', 'التنقيح'], ['masks', 'Masks', 'الأقنعة'], ['profile', 'Profile', 'الملف'], ['geometry', 'Crop & geometry', 'القص والهندسة']];
function groupsDialog(title, preset) {
  const d = defaultParams();
  const boxes = GROUPS.filter((g) => !(preset && g[0] === 'geometry')).map(([k, en, ar]) => { const cb = h('input', { type: 'checkbox' }); cb.checked = JSON.stringify(S.params[k]) !== JSON.stringify(d[k]); cb.dataset.k = k; return h('label', {}, cb, t(en, ar)); });
  const name = preset ? h('input', { placeholder: t('Preset name', 'اسم الإعداد') }) : null;
  const s = dialog(title, [name, h('div', { class: 'checks' }, ...boxes)], { el: h('div', { class: 'acts' }, h('button', { class: 'btn out', onclick: () => s.remove() }, t('Cancel', 'إلغاء')), h('button', { class: 'btn pri', onclick: () => {
    const groups = boxes.map((b) => b.querySelector('input')).filter((c) => c.checked).map((c) => c.dataset.k);
    if (preset) {
      const p = defaultParams(); for (const g of groups) p[g] = clone(S.params[g]);
      const user = JSON.parse(localStorage.getItem('lighta.presets') || '[]'); user.push({ id: 'u' + uid(), en: name.value || 'Preset', ar: name.value || 'إعداد', params: p }); localStorage.setItem('lighta.presets', JSON.stringify(user));
      loadUserPresets(); toast(t('Preset saved', 'تم حفظ الإعداد المسبق'));
    } else { const p = {}; for (const g of groups) p[g] = clone(S.params[g]); Settings.set('copied', { groups, params: p }); toast(t('Settings copied', 'تم نسخ الإعدادات')); }
    s.remove();
  } }, t('OK', 'موافق'))) });
}
function loadUserPresets() {
  const user = JSON.parse(localStorage.getItem('lighta.presets') || '[]');
  const i = PRESET_CATEGORIES.findIndex((c) => c.id === 'user');
  if (i >= 0) PRESET_CATEGORIES.splice(i, 1);
  if (user.length) PRESET_CATEGORIES.unshift({ id: 'user', en: 'My presets', ar: 'إعداداتي', presets: user });
}
function resetDialog() {
  const s = dialog(t('Reset', 'إعادة تعيين'), h('div', { class: 'plist' },
    ...[['adjustments', t('Adjustments', 'التعديلات')], ['all', t('All', 'الكل')], ['import', t('To Import', 'إلى الاستيراد')], ['open', t('To Open', 'إلى حالة الفتح')]].map(([k, l]) => h('button', { class: 'pitem', onclick: () => {
      s.remove();
      if (k === 'adjustments') { const g = S.params.geometry, he = S.params.heal; S.params = defaultParams(); S.params.geometry = g; S.params.heal = he; requestRender(); commit(); }
      else if (k === 'all') { S.params = defaultParams(); requestRender(); commit(); }
      else if (k === 'import') revertToOriginal();
      else pushSource(S.session.srcKeyOpen || S.session.srcKey, S.session.openParams || defaultParams());
      refreshPanel();
    } }, ic('reset'), h('div', {}, h('b', {}, l))))), { el: h('div', { class: 'acts' }, h('button', { class: 'btn out', onclick: () => s.remove() }, t('Cancel', 'إلغاء'))) });
}
function helpDialog() {
  const s = dialog(t('Tips', 'نصائح'), h('div', { style: { whiteSpace: 'pre-line', fontSize: '14px', lineHeight: 1.6 } }, t(
    '• Press and hold the photo to see the original.\n• Hold the back arrow to peek at the original; long-press Undo to revert to the original (undoable).\n• Scroll inside the panel to reach more controls. Tap the active tool again to hide the panel.\n• Pinch with two fingers to zoom, drag to pan, double-tap to zoom in/out.\n• Double-tap a slider to reset it.\n• Masks → Brush: paint the area with one finger, switch to Erase to fix edges.\n• Remove: tap or paint over spots.\n• AI → Prompt library: pro prompts you can edit and save.',
    '• اضغط مطولاً على الصورة لرؤية الأصل.\n• اضغط مطولاً على سهم الرجوع لمعاينة الأصل، ومطولاً على زر التراجع للعودة للصورة الأصلية (يمكن التراجع).\n• مرّر داخل اللوحة لأعلى وأسفل لرؤية باقي الخصائص، وانقر الأداة النشطة مرة أخرى لإخفاء اللوحة.\n• قرّب بإصبعين، واسحب للتنقل، وانقر مرتين للتكبير.\n• انقر مرتين على المنزلق لإعادة ضبطه.\n• الأقنعة ← فرشاة: ارسم المنطقة بإصبع واحد، واستخدم المسح لتصحيح الحواف.\n• الإزالة: انقر أو ارسم فوق العيوب.\n• الذكاء ← مكتبة الأوامر: أوامر احترافية قابلة للتعديل والحفظ.')),
  { el: h('div', { class: 'acts' }, h('button', { class: 'btn pri', onclick: () => s.remove() }, 'OK')) });
}
function promptDialog(name, prompt, engine, mine = false) {
  const ta = h('textarea', {}); ta.value = prompt;
  const nm = h('input', { value: name });
  const s = dialog(name, [h('div', { class: 'small', style: { padding: '0 0 6px' } }, t('Prompt (editable)', 'الأمر (قابل للتعديل)')), ta, h('div', { style: { height: '8px' } }), nm,
    h('div', { class: 'hint', style: { padding: '6px 0 0' } }, engine === 'relight' ? t('Sent to Relight', 'يُرسل إلى إعادة الإضاءة') : Settings.get('proPrompts') ? t('+ Pro realism constraints', '+ قيود الواقعية الاحترافية') : '')],
  { el: h('div', { class: 'acts' },
    mine ? h('button', { class: 'btn out', onclick: () => { Settings.set('myPrompts', (Settings.get('myPrompts') || []).filter((m) => !(m.name === name && m.prompt === prompt))); s.remove(); refreshPanel(); } }, t('Delete', 'حذف')) : null,
    h('button', { class: 'btn out', onclick: () => { const list = (Settings.get('myPrompts') || []).filter((m) => m.name !== nm.value.trim()); list.push({ name: nm.value.trim() || 'Prompt', prompt: ta.value.trim() }); Settings.set('myPrompts', list); toast(t('Saved to My prompts', 'تم الحفظ في أوامري')); s.remove(); refreshPanel(); } }, t('★ Save', '★ حفظ')),
    h('button', { class: 'btn pri', onclick: () => { s.remove(); runPrompt(ta.value, engine); } }, t('Apply', 'تطبيق'))) });
}

// ------------------------------------------------------------------ AI actions
function busy(label, onCancel) {
  const st = h('div', { style: { color: '#bbb', fontSize: '13px', marginTop: '6px' } });
  const s = dialog(t('Light A AI', 'ذكاء Light A'), [h('div', {}, label), st, h('div', { class: 'progress' }, h('i'))], { dismissable: false, el: h('div', { class: 'acts' }, onCancel ? h('button', { class: 'btn out', onclick: onCancel }, t('Cancel', 'إلغاء')) : null) });
  return { close: () => s.remove(), status: (x) => { st.textContent = x; } };
}
function runAuto() {
  if (!S.geo) return;
  const p = autoEnhance(S.geo, S.params);
  // smart scene: brighten subject a touch, deepen sky
  const sky = skyMask(S.geo);
  if (sky.coverage > 0.08 && !p.masks.some((m) => m.type === 'sky')) p.masks.push({ id: uid(), type: 'sky', name: t('Sky', 'السماء'), invert: false, amount: 100, cx: 0.5, cy: 0.5, rx: 0.3, ry: 0.3, feather: 50, angle: 90, position: 0.5, width: 0.4, strokes: [], adj: { exposure: -0.25, contrast: 10, highlights: -30, shadows: 0, temp: -6, tint: 0, saturation: 15, clarity: 10, dehaze: 10 } });
  S.params = p; requestRender(); commit(); refreshPanel();
  toast(t('Auto enhanced', 'تم التحسين التلقائي'));
}
function pickFile(cb) { const i = h('input', { type: 'file', accept: 'image/*', style: { display: 'none' } }); i.onchange = () => { if (i.files[0]) cb(i.files[0]); i.remove(); }; document.body.append(i); i.click(); }
function matchStyle() {
  pickFile(async (f) => {
    const img = await loadImage(f); const c = h('canvas'); const k = Math.min(1, 512 / Math.max(img.width, img.height));
    c.width = img.width * k; c.height = img.height * k; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const st = yccStats(c); S.params.style = { mean: st.mean, std: st.std, amount: 80 };
    requestRender(); commit(); refreshPanel(); toast(t('Style applied from reference photo', 'تم تطبيق النمط من الصورة المرجعية'));
  });
}
function autoWB() {
  const g = S.geo; const k = Math.min(1, 200 / Math.max(g.width, g.height)); const c = h('canvas'); c.width = g.width * k; c.height = g.height * k;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(g, 0, 0, c.width, c.height); const d = x.getImageData(0, 0, c.width, c.height).data;
  const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  let r = 0, gg = 0, b = 0, n = 0;
  for (let i = 0; i < d.length; i += 4) { const l = (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255; if (l > 0.15 && l < 0.9) { r += lin(d[i]); gg += lin(d[i + 1]); b += lin(d[i + 2]); n++; } }
  if (n < 10) return;
  const [tp, ti] = wbFor(r / n, gg / n, b / n);
  Object.assign(S.params.color, { wb: 'auto', temp: Math.round(tp * 0.75), tint: Math.round(ti * 0.6) }); requestRender(); commit(); refreshPanel();
}

/** Renders the current edit at high resolution into a canvas (new GL context). */
async function renderFull(maxDim, params = S.params) {
  const blob = await Store.getBlob(S.srcKey); const img = await loadImage(blob);
  // iOS canvas limit ≈ 16.7 MP
  const iw = img.width, ih = img.height; let md = Math.min(maxDim, Math.max(iw, ih));
  const area = (md / Math.max(iw, ih)) ** 2 * iw * ih; if (area > 16e6) md = Math.floor(md * Math.sqrt(16e6 / area));
  const geo = applyHeal(buildGeoCanvas(img, params.geometry, md), params.heal);
  const c = h('canvas'); const e = new Engine(c);
  e.setSource(geo); e.stats = S.engine?.stats;
  if (S.segCanvas) e.setSegmentation(S.segCanvas, S.hasSubject);
  e.render(params);
  const out = h('canvas'); out.width = c.width; out.height = c.height; out.getContext('2d').drawImage(c, 0, 0);
  e.gl.getExtension('WEBGL_lose_context')?.loseContext();
  return out;
}

async function exportImage() {
  const fmtS = Settings.get('exportFormat'); const q = Settings.get('jpegQuality') / 100;
  let cancelled = false;
  const b = busy(t('Exporting Photo — generating final image…', 'تصدير الصورة — جارٍ إنشاء الصورة النهائية…'), () => { cancelled = true; b.close(); });
  try {
    await sleep(30);
    const size = Settings.get('exportSize') || 8192;
    const c = await renderFull(size);
    if (cancelled) return;
    const type = fmtS === 'jpeg' ? 'image/jpeg' : fmtS === 'webp' ? 'image/webp' : 'image/png';
    const blob = await new Promise((r) => c.toBlob(r, type, q));
    b.close();
    const name = `LightA_${new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)}.${fmtS === 'jpeg' ? 'jpg' : fmtS}`;
    const file = new File([blob], name, { type });
    const share = async () => {
      try {
        const dl = window.claude?.use ? await window.claude.use('downloads') : null;
        if (dl) { await dl.save({ filename: name, data: blob }); return; }
      } catch (e) { if (e?.code === 'declined') return; }
      if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], title: 'Light A' }); return; } catch (e) { if (e.name === 'AbortError') return; } }
      const a = h('a', { href: URL.createObjectURL(blob), download: name }); document.body.append(a); a.click(); a.remove();
    };
    const s = dialog(t('Exported', 'تم التصدير'), h('div', { class: 'small', style: { padding: 0 } }, `${name} · ${c.width}×${c.height}`, h('br'), t('Tap “Save Image” in the share sheet to save it to Photos.', 'اختر «حفظ الصورة» من قائمة المشاركة لحفظها في الصور.')),
      { el: h('div', { class: 'acts' }, h('button', { class: 'btn out', onclick: () => s.remove() }, t('Done', 'تم')), h('button', { class: 'btn pri', onclick: () => { share(); } }, t('Save / Share', 'حفظ / مشاركة'))) });
    S.session.exported = (S.session.exported || 0) + 1; saveNow();
  } catch (e) { b.close(); dialog(t('Export failed', 'فشل التصدير'), h('div', {}, String(e.message || e)), { el: h('div', { class: 'acts' }, h('button', { class: 'btn pri', onclick: (ev) => ev.target.closest('.scrim').remove() }, 'OK')) }); }
}

async function adoptBlob(blob) {
  const key = S.session.id + '_' + uid();
  await Store.putBlob(key, blob); S.session.blobs.push(key);
  pushSource(key, defaultParams());
}

async function removeBackground() {
  const b = busy(t('Removing background…', 'جارٍ إزالة الخلفية…'));
  try {
    await segmentSubject();
    if (!S.hasSubject) throw new Error(t('No subject found', 'لم يتم العثور على عنصر'));
    const c = await renderFull(4096);
    const x = c.getContext('2d', { willReadFrequently: true }); const id = x.getImageData(0, 0, c.width, c.height);
    // subject mask in output coords
    const m = h('canvas'); m.width = c.width; m.height = c.height; const mx = m.getContext('2d', { willReadFrequently: true });
    const cr = S.params.geometry.crop; const sg = S.segCanvas; mx.imageSmoothingQuality = 'high';
    mx.drawImage(sg, cr.l * sg.width, cr.t * sg.height, (cr.r - cr.l) * sg.width, (cr.b - cr.t) * sg.height, 0, 0, m.width, m.height);
    const md = mx.getImageData(0, 0, m.width, m.height).data;
    for (let i = 0; i < id.data.length; i += 4) { const a = Math.max(0, Math.min(1, (md[i] / 255 - 0.35) / 0.3)); id.data[i + 3] = Math.round(id.data[i + 3] * a); }
    x.putImageData(id, 0, 0);
    const blob = await new Promise((r) => c.toBlob(r, 'image/png'));
    await adoptBlob(blob); b.close(); toast(t('Background removed — export as PNG to keep transparency', 'تمت إزالة الخلفية — صدّر PNG للحفاظ على الشفافية'));
  } catch (e) { b.close(); toast(e.message || String(e)); }
}

function client() {
  const key = Settings.get('apiKey');
  if (!key) { toast(t('Add your Magnific API key in Settings to use cloud AI', 'أضف مفتاح Magnific API من الإعدادات لاستخدام الذكاء السحابي')); return null; }
  return new Magnific(key, Settings.get('apiBase'), Settings.get('proxy'));
}
async function cloud(label, fn) {
  const c = client(); if (!c) return;
  const ctl = new AbortController();
  const b = busy(label, () => { ctl.abort(); b.close(); });
  try {
    const input = await renderFull(2048);
    const blob = await fn(c, canvasB64(input, 2048), b.status, ctl.signal);
    if (ctl.signal.aborted) return;
    await adoptBlob(blob); b.close(); toast(t('Done', 'تم'));
  } catch (e) { b.close(); if (!ctl.signal.aborted) dialog(t('AI error', 'خطأ في الذكاء'), h('div', { style: { fontSize: '14px' } }, String(e.message || e)), { el: h('div', { class: 'acts' }, h('button', { class: 'btn pri', onclick: (ev) => ev.target.closest('.scrim').remove() }, 'OK')) }); }
}
function runPrompt(text, engine) {
  const body = text.trim(); if (!body) return;
  if (engine === 'relight') return cloud(t('Relighting…', 'إعادة الإضاءة…'), (c, b, s, sig) => c.relight(b, body, s, sig));
  const full = Settings.get('proPrompts') ? body + PRO_SUFFIX : body;
  cloud(t('AI editing…', 'تعديل بالذكاء الاصطناعي…'), (c, b, s, sig) => c.edit(b, full, s, sig));
}

// ------------------------------------------------------------------ settings
function renderSettings(fromEditor = false) {
  if (fromEditor) { S.returnToEditor = true; S.editing = false; }
  applyTheme();
  const seg = (key, opts) => { const el = h('div', { class: 'seg' }, ...opts.map(([v, l]) => h('button', { class: Settings.get(key) === v ? 'on' : '', onclick: () => { Settings.set(key, v); renderSettings(); } }, l))); return el; };
  const tog = (key, label) => toggle(label, Settings.get(key), (on) => Settings.set(key, on));
  const key = h('input', { type: 'password', value: Settings.get('apiKey'), placeholder: 'Magnific API key', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' });
  const base = h('input', { value: Settings.get('apiBase'), autocapitalize: 'off' });
  const proxy = h('input', { value: Settings.get('proxy'), placeholder: 'https://your-proxy.workers.dev', autocapitalize: 'off' });
  const status = h('div', { class: 'small' });
  const back = () => { if (S.returnToEditor) { S.returnToEditor = false; S.editing = true; renderEditor(); requestRender(); } else renderHome(); };
  app.replaceChildren(h('div', { class: 'screen settings' },
    h('div', { class: 'bar' }, h('button', { class: 'ib', onclick: back }, ic('back')), h('h2', {}, t('Settings', 'الإعدادات'))),
    h('div', { class: 'group' }, h('div', { class: 't' }, t('Appearance', 'المظهر')),
      seg('theme', [['system', t('System', 'النظام')], ['dark', t('Dark', 'داكن')], ['light', t('Light', 'فاتح')]]),
      seg('language', [['system', t('System', 'النظام')], ['ar', 'العربية'], ['en', 'English']])),
    h('div', { class: 'group' }, h('div', { class: 't' }, t('AI — Magnific API (optional)', 'الذكاء الاصطناعي — Magnific API (اختياري)')),
      h('div', { class: 'f' }, key), h('div', { class: 'f' }, base), h('div', { class: 'f' }, proxy),
      h('div', { class: 'small' }, t('The key is stored only on this device. Browsers block direct API calls (CORS) — add a CORS proxy (see README) or use the native build.', 'يُحفظ المفتاح على هذا الجهاز فقط. المتصفح يمنع الاتصال المباشر (CORS) — أضف وسيط CORS (انظر README) أو استخدم النسخة الأصلية.')),
      h('div', { class: 'btns' },
        h('button', { class: 'btn pri', onclick: () => { Settings.set('apiKey', key.value.trim()); Settings.set('apiBase', base.value.trim().replace(/\/+$/, '') || 'https://api.magnific.com'); Settings.set('proxy', proxy.value.trim()); status.textContent = t('Saved', 'تم الحفظ'); } }, t('Save', 'حفظ')),
        h('button', { class: 'btn', onclick: async () => { status.textContent = '…'; try { status.textContent = await new Magnific(key.value, base.value, proxy.value).test(); } catch (e) { status.textContent = e.message; } } }, t('Test', 'اختبار')),
        h('button', { class: 'btn', onclick: () => { key.value = ''; Settings.set('apiKey', ''); status.textContent = t('Removed', 'تمت الإزالة'); } }, t('Remove', 'إزالة')),
        h('button', { class: 'btn', onclick: () => { key.type = key.type === 'password' ? 'text' : 'password'; } }, t('Show', 'إظهار'))), status,
      tog('proPrompts', t('Pro prompt mode (realism & identity guard)', 'وضع الأوامر الاحترافي (حماية الواقعية والملامح)'))),
    h('div', { class: 'group' }, h('div', { class: 't' }, t('Export', 'التصدير')),
      seg('exportFormat', [['png', 'PNG'], ['jpeg', 'JPEG'], ['webp', 'WebP']]),
      seg('exportSize', [[0, t('Full', 'كامل')], [4096, '4096'], [2560, '2560'], [2048, '2048']]),
      h('div', { class: 'small' }, t('iPhone browsers limit images to ~16 megapixels; larger photos are scaled to fit.', 'متصفح الآيفون يحد الصور بـ ~16 ميغابكسل؛ الصور الأكبر تُصغّر تلقائياً.'))),
    h('div', { class: 'group' }, h('div', { class: 't' }, t('Editing', 'التعديل')),
      seg('previewSize', [[1200, t('Fast', 'سريع')], [1600, t('Balanced', 'متوازن')], [2400, t('Sharp', 'حاد')]]),
      tog('holdToCompare', t('Hold photo to compare', 'الضغط المطول للمقارنة')), tog('autoSave', t('Auto-save to history', 'حفظ تلقائي في السجل'))),
    h('div', { class: 'group' }, h('div', { class: 't' }, t('Storage', 'التخزين')),
      h('div', { class: 'btns' }, h('button', { class: 'btn', onclick: async () => { if (!(await ask(t('Delete all history?', 'حذف كل السجل؟')))) return; for (const s of await Store.list()) await Store.del(s.id); toast(t('History cleared', 'تم مسح السجل')); } }, t('Clear history', 'مسح السجل')))),
    h('div', { class: 'group' }, h('div', { class: 't' }, t('About', 'حول')),
      h('div', { class: 'small' }, 'Light A 1.1 — iPhone / Web. ', t('All editing runs on your device (GPU). No account, no upload unless you use cloud AI.', 'كل التعديل يتم على جهازك (المعالج الرسومي). بدون حساب وبدون رفع إلا عند استخدام الذكاء السحابي.'))),
  ));
}

loadUserPresets();
boot();
// debugging / automation hook
window.LightA = { S, requestRender, commit, selectTool, addMask, startPaint, movePaint, endPaint, refreshPanel, runAuto, applyPreset, PRESET_CATEGORIES };
