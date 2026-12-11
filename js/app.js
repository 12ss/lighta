// Light A — iPhone / web edition. Vanilla JS, no build step.
import { Engine, defaultParams, normParams, clone, buildGeoCanvas, applyHeal, autoEnhance, skyMask, yccStats, PROFILES } from './engine.js';
import { FONTS, fontFamily, loadFont, addUserFont, userFonts, SWATCHES, newText, newImage, newShape, newDraw, compLayout, drawBackground, drawPhoto, drawLayers, renderLayer, layerSize, layerCorners, hitLayer, scaleLayer, applyWarp, hsv2hex, hex2hsv, STICKERS, SHAPES, shapePath, BRUSHES, setLayerBase, rrect, strokeBrush } from './layers.js';
import { inpaint, strokesMask } from './inpaint.js';
import { Store, Settings } from './store.js';
import { Magnific, canvasB64 } from './ai.js';
import { PRESET_CATEGORIES } from './presets.js';
import { PRO_SUFFIX, PROMPT_CATEGORIES } from './prompts.js';
import { MI } from './icons.js';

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
const ic = (name) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); if (MI[name]) { s.setAttribute('class', 'icon mi'); s.innerHTML = MI[name]; } else { s.setAttribute('class', 'icon'); s.innerHTML = `<path d="${P[name] || ''}"/>`; } return s; };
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
  // creative mode
  mode: 'edit', ctool: null, sel: null, ltab: null, assets: new Map(), comp: null, layersOpen: false, pickColor: null,
  rm: { strokes: [], erase: false, size: 30 }, dcfg: { color: '#ffffff', size: 12, opacity: 100, hard: 85, erase: false, brush: 'pen' }, lm: { size: 18, erase: true, hard: 75 }, cc: { size: 22, hard: 60, src: null, setting: true }, wcfg: { mode: 'warp', size: 35, k: 50 },
  geoBase: null, eraseCache: [], warpKey: '', warpSrc: null,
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
  // phone / tablet → app layout (standalone PWA on iPhone); computer → wide desktop layout with a side panel
  const desk = matchMedia('(min-width: 900px) and (hover: hover) and (pointer: fine)');
  const applyDesk = () => { const on = desk.matches; if (on !== document.documentElement.classList.contains('desk')) { document.documentElement.classList.toggle('desk', on); if (S.editing) { layoutStage?.(); drawOverlay?.(); } } };
  applyDesk(); desk.addEventListener?.('change', applyDesk);
  document.addEventListener('keydown', onKey);
  route();
}

/** Desktop shortcuts: Ctrl/⌘+Z undo, Ctrl/⌘+Shift+Z or Ctrl+Y redo, Delete removes the selected layer, Esc deselects, Ctrl+S export. */
function onKey(e) {
  if (!S.editing || /input|textarea/i.test(document.activeElement?.tagName || '') || document.querySelector('.scrim, .tover')) return;
  const mod = e.ctrlKey || e.metaKey; const k = e.key.toLowerCase();
  if (mod && k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
  else if (mod && k === 'y') { e.preventDefault(); redo(); }
  else if (mod && k === 's') { e.preventDefault(); commit(); exportImage(); }
  else if ((k === 'delete' || k === 'backspace') && S.mode === 'creative' && S.sel) { e.preventDefault(); deleteLayer(S.sel); }
  else if (k === 'escape' && S.sel) selectLayer(null);
  else if (S.mode === 'creative' && S.sel && k.startsWith('arrow')) { const Ly = selLayer(); if (!Ly || Ly.locked || Ly.type === 'draw') return; e.preventDefault(); const st = e.shiftKey ? 0.02 : 0.004; if (k === 'arrowleft') Ly.x -= st; if (k === 'arrowright') Ly.x += st; if (k === 'arrowup') Ly.y -= st; if (k === 'arrowdown') Ly.y += st; updLayer(); clearTimeout(S.keyT); S.keyT = setTimeout(commit, 400); }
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

// ---------- AI studio on the home screen
const GEN_MODELS = [
  ['nano-banana-pro', 'Nano Banana Pro', '/v1/ai/text-to-image/nano-banana-pro', true],
  ['nano-banana-pro-flash', 'Nano Banana 2 (Flash)', '/v1/ai/text-to-image/nano-banana-pro-flash', true],
  ['seedream-v5-pro', 'Seedream 5 Pro', '/v1/ai/text-to-image/seedream-v5-pro', true],
  ['flux-2-pro', 'Flux 2 Pro', '/v1/ai/text-to-image/flux-2-pro', true],
  ['gpt-image-2', 'GPT Image 2', '/v1/ai/text-to-image/gpt-image-2', true],
  ['mystic', 'Magnific Mystic', '/v1/ai/mystic', false],
];
const GEN_RATIOS = [['1:1', 'square_1_1'], ['4:5', 'social_post_4_5'], ['3:4', 'traditional_3_4'], ['9:16', 'social_story_9_16'], ['16:9', 'widescreen_16_9'], ['3:2', 'classic_4_3']];
function aiHub() {
  const withPhoto = (fn) => () => { S.pendingAction = fn; pickImage(false); };
  const c = (icn, title, sub, fn, cls = '') => h('button', { class: 'aicard ' + cls, onclick: fn }, h('span', { class: 'aiic' }, ic(icn)), h('b', {}, title), h('small', {}, sub));
  return h('div', { class: 'aihub' },
    h('div', { class: 'row-h' }, h('h2', {}, ic('generate'), t('AI Studio', 'استوديو الذكاء الاصطناعي'))),
    h('div', { class: 'aigrid' },
      c('generate', t('Create image', 'إنشاء صورة'), 'Nano Banana Pro · Flux · Seedream', () => generateDialog(), 'big'),
      c('hq', t('Upscale & enhance', 'تكبير وتحسين'), t('Magnific ×2 / ×4', 'Magnific ×2 / ×4'), withPhoto(() => cloud(t('AI upscaling…', 'تكبير بالذكاء الاصطناعي…'), (cl, b, st, sig) => cl.upscale(b, '2x', 2, st, sig)))),
      c('cut', t('Remove background', 'إزالة الخلفية'), t('Transparent PNG', 'PNG شفاف'), withPhoto(() => runBg('none'))),
      c('bgfill', t('White background', 'خلفية بيضاء'), t('Product / ID photo', 'منتجات / صور شخصية'), withPhoto(() => runBg('white', '#ffffff'))),
      c('sparkle', t('Pro enhance', 'تحسين احترافي'), t('Face kept the same', 'بدون تغيير الوجه'), withPhoto(() => { const pr = PROMPT_CATEGORIES[0].prompts[0]; runPrompt(pr.prompt, pr.engine); })),
      c('expand', t('Expand photo', 'توسيع الصورة'), t('AI outpaint', 'توسيع ذكي'), withPhoto(() => cloud(t('Expanding…', 'توسيع الصورة…'), (cl, b, st, sig) => cl.expand(b, 256, 256, 256, 256, st, sig)))),
      c('light', t('Relight', 'إعادة الإضاءة'), t('Studio light', 'إضاءة استوديو'), withPhoto(() => runPrompt(PROMPT_CATEGORIES[0].prompts[4].prompt, 'relight')))));
}
function generateDialog() {
  let model = Settings.get('genModel') || GEN_MODELS[0][0], ratio = Settings.get('genRatio') || '1:1', res = Settings.get('genRes') || '2K'; const refs = [];
  const ta = h('textarea', { class: 'field gprompt', dir: 'auto', rows: 4, placeholder: t('Describe the image… e.g. a cozy cafe at sunset, cinematic, 35mm', 'صف الصورة… مثل: مقهى دافئ وقت الغروب، سينمائي، عدسة 35mm') });
  ta.value = Settings.get('genLast') || '';
  const box = h('div', { class: 'gbox' });
  const draw = () => box.replaceChildren(
    h('div', { class: 'sec' }, t('Model', 'النموذج')), h('div', { class: 'chips wrap' }, ...GEN_MODELS.map(([id, name]) => chip(name, model === id, () => { model = id; draw(); }))),
    h('div', { class: 'sec' }, t('Shape', 'الشكل')), h('div', { class: 'chips wrap' }, ...GEN_RATIOS.map(([r]) => chip(r, ratio === r, () => { ratio = r; draw(); }, 'ratio'))),
    h('div', { class: 'sec' }, t('Quality', 'الجودة')), h('div', { class: 'chips' }, ...['1K', '2K', '4K'].map((r) => chip(r, res === r, () => { res = r; draw(); }))),
    h('div', { class: 'sec' }, t('Reference photos (optional)', 'صور مرجعية (اختياري)')),
    h('div', { class: 'chips wrap' }, ...refs.map((r, i) => chip(t('Photo ', 'صورة ') + (i + 1) + ' ✕', true, () => { refs.splice(i, 1); draw(); })), refs.length < 3 ? chip(t('Add photo', 'إضافة صورة'), false, () => pickFile(async (f) => { const img = await loadImage(f); const cv = h('canvas'); cv.width = img.width; cv.height = img.height; cv.getContext('2d').drawImage(img, 0, 0); refs.push(canvasB64(cv, 1536)); draw(); }), 'addphoto') : null),
    h('div', { class: 'chips wrap' }, ...['Photorealistic portrait, soft studio light, 85mm, ultra detailed', 'Product photo on a clean white background, soft shadow, 4K', 'Arabic calligraphy poster, gold on black, elegant', 'Cinematic landscape at golden hour, dramatic clouds', '3D cute character, Pixar style, pastel colors'].map((x) => chip(x.split(',')[0], false, () => { ta.value = x; }))));
  draw();
  const d = dialog(t('Create image', 'إنشاء صورة'), [ta, box], { el: h('div', { class: 'acts' }, h('button', { class: 'btn out', onclick: () => d.remove() }, t('Cancel', 'إلغاء')),
    h('button', { class: 'btn pri', onclick: () => { const prompt = ta.value.trim(); if (!prompt) { ta.focus(); return; } Settings.set('genModel', model); Settings.set('genRatio', ratio); Settings.set('genRes', res); Settings.set('genLast', prompt); d.remove(); runGenerate(model, prompt, ratio, res, refs); } }, ic('generate'), t('Create', 'إنشاء'))) });
  d.querySelector('.dialog')?.classList.add('wide');
}
async function runGenerate(model, prompt, ratio, res, refs) {
  const c = client(); if (!c) return;
  const m = GEN_MODELS.find((x) => x[0] === model) || GEN_MODELS[0];
  const ctl = new AbortController(); const b = busy(t('Creating image…', 'جارٍ إنشاء الصورة…') + ' · ' + m[1], () => { ctl.abort(); b.close(); });
  try {
    const body = { prompt };
    if (m[3]) { body.aspect_ratio = ratio; body.resolution = res; if (refs.length) body.reference_images = refs; }
    else { body.aspect_ratio = (GEN_RATIOS.find((r) => r[0] === ratio) || GEN_RATIOS[0])[1]; body.resolution = res.toLowerCase(); }
    const blob = await c.generate(m[2], body, b.status, ctl.signal);
    if (ctl.signal.aborted) return; b.close();
    await openFile(new File([blob], 'ai.png', { type: blob.type || 'image/png' }));
    toast(t('Image created — edit it or save it', 'تم إنشاء الصورة — عدّلها أو احفظها'));
  } catch (e) { b.close(); if (!ctl.signal.aborted) dialog(t('AI error', 'خطأ في الذكاء'), h('div', { style: { fontSize: '14px' } }, String(e.message || e)), { el: h('div', { class: 'acts' }, h('button', { class: 'btn pri', onclick: (ev) => ev.target.closest('.scrim').remove() }, 'OK')) }); }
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
    aiHub(),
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
  S.session = sess; S.params = normParams(clone(sess.params)); S.srcKey = sess.srcKey;
  sess.srcKeyOpen = sess.srcKey; sess.openParams = clone(sess.params);
  S.undo = []; S.redo = []; S.committed = snap();
  S.tool = 'edit'; S.tab = 'light'; S.sheet = 1; S.selMask = null; S.mode = 'edit'; S.ctool = null; S.sel = null; S.rm.strokes = []; S.eraseCache = []; S.cloneCache = []; S.cc.src = null; S.cc.setting = true; S.warpKey = ''; S.zoom = 1; S.ox = 0; S.oy = 0; S.preset = null; S.presetBase = null;
  S.editing = true; S.split = false; S.peek = false; S.hold = false; S.geoKey = ''; S.segKey = ''; S.segCanvas = null; S.hasSubject = false;
  renderEditor();
  await loadSource();
  if (S.pendingAuto) { S.pendingAuto = false; runAuto(); }
  if (S.pendingAction) { const fn = S.pendingAction; S.pendingAction = null; setTimeout(fn, 250); }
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
function copyCanvas(c) { const o = document.createElement('canvas'); o.width = c.width; o.height = c.height; o.getContext('2d').drawImage(c, 0, 0); return o; }
function doRender() {
  if (!S.img || !S.engine) return;
  const g = S.params.geometry, P = S.params;
  const key = JSON.stringify([S.srcKey, g.rot90, g.flipH, g.flipV, g.straighten, P.heal, Settings.get('previewSize')]);
  if (key !== S.geoKey) {
    S.geoOrig = buildGeoCanvas(S.img, g, Settings.get('previewSize')); S.geoBase = P.heal?.length ? applyHeal(copyCanvas(S.geoOrig), P.heal) : S.geoOrig;
    S.geoKey = key; S.eraseCache = []; S.warpKey = '';
    S.engine.stats = yccStats(S.geoBase);
  }
  const er = cloneStage(eraseStage(S.geoBase, P.erase, S.eraseCache, 560), P.clone, S.cloneCache || (S.cloneCache = []));
  const wkey = S.geoKey + '|' + JSON.stringify(P.warp);
  if (wkey !== S.warpKey || er !== S.warpSrc) {
    S.geo = applyWarp(er, P.warp); S.warpKey = wkey; S.warpSrc = er;
    S.engine.setSource(S.geo); ensureSegmentation();
  }
  const crop = S.tool === 'crop' ? { l: 0, t: 0, r: 1, b: 1 } : null;
  S.engine.render(P, { crop, overlayId: S.tool === 'mask' && S.overlay ? S.selMask : null });
  layoutComp(); drawBefore(); layoutStage(); drawOverlay();
}
/** Object removal ops, each one content-aware filled on top of the previous result (cached). */
function eraseStage(base, ops, cache, cap) {
  let cur = base;
  for (let i = 0; i < (ops || []).length; i++) {
    const k = JSON.stringify(ops[i]);
    if (cache[i] && cache[i].k === k && cache[i].src === cur) { cur = cache[i].c; continue; }
    cache.length = i;
    const W = cur.width, H = cur.height;
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(cur, 0, 0);
    const id = x.getImageData(0, 0, W, H);
    inpaint(id.data, W, H, strokesMask(ops[i].strokes, W, H), cap);
    x.putImageData(id, 0, 0);
    cache[i] = { k, src: cur, c }; cur = c;
  }
  if (cache.length > (ops || []).length) cache.length = (ops || []).length;
  return cur;
}

/** Clone stamp ops (geo uv): each stroke copies pixels from (point + offset) with a soft brush. */
function cloneStage(base, ops, cache) {
  let cur = base;
  for (let i = 0; i < (ops || []).length; i++) {
    const op = ops[i]; const k = JSON.stringify(op);
    if (cache[i] && cache[i].k === k && cache[i].src === cur) { cur = cache[i].c; continue; }
    cache.length = i;
    const W = cur.width, H = cur.height, md = Math.min(W, H);
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.drawImage(cur, 0, 0);
    const t2 = document.createElement('canvas'); t2.width = W; t2.height = H; const tx = t2.getContext('2d');
    strokeBrushMask(tx, op.pts, op.r * 2 * md / W, op.hard ?? 60, W, H);
    tx.globalCompositeOperation = 'source-in'; tx.drawImage(cur, -op.dx * W, -op.dy * H);
    x.drawImage(t2, 0, 0);
    cache[i] = { k, src: cur, c }; cur = c;
  }
  if (cache.length > (ops || []).length) cache.length = (ops || []).length;
  return cur;
}
function strokeBrushMask(tx, pts, size, hard, W, H) {
  const sz = size * W; const soft = (1 - hard / 100) * sz * 0.7; const off = soft > 0.5 ? 100000 : 0;
  tx.lineCap = 'round'; tx.lineJoin = 'round'; tx.strokeStyle = '#fff'; tx.fillStyle = '#fff'; tx.lineWidth = Math.max(1, sz - soft);
  if (off) { tx.shadowColor = '#fff'; tx.shadowBlur = soft; tx.shadowOffsetX = off; }
  tx.beginPath(); for (let i = 0; i < pts.length; i += 2) { const px = pts[i] * W - off, py = pts[i + 1] * H; i ? tx.lineTo(px, py) : tx.moveTo(px, py); }
  if (pts.length <= 2) { tx.arc(pts[0] * W - off, pts[1] * H, tx.lineWidth / 2, 0, 7); tx.fill(); } else tx.stroke();
  tx.shadowColor = 'transparent'; tx.shadowBlur = 0; tx.shadowOffsetX = 0;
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
let vpEl, stageEl, beforeEl, overlayEl, sheetEl, panelWrap, panelEl, tabsEl, toolsEl, bgEl, layersEl, glEl, layersBtn, layersPanel;

function renderEditor() {
  applyTheme(); applyLang();
  const canvas = h('canvas');
  try { S.engine = new Engine(canvas); } catch (e) { app.replaceChildren(h('div', { class: 'empty' }, 'WebGL2 is required: ' + e.message)); return; }
  S.geoKey = ''; S.segKey = '';
  beforeEl = h('canvas', { class: 'before' }); glEl = canvas; canvas.classList.add('photo');
  bgEl = h('canvas', { class: 'bg' }); layersEl = h('canvas', { class: 'lay' });
  stageEl = h('div', { class: 'stage' }, bgEl, canvas, layersEl, beforeEl);
  overlayEl = h('canvas', { class: 'overlay' });
  layersBtn = h('button', { class: 'layersbtn', 'aria-label': t('Layers', 'الطبقات'), onclick: () => { S.layersOpen = !S.layersOpen; renderLayersPanel(); } }, ic('layers'));
  layersPanel = h('div', { class: 'lpanel' });
  vpEl = h('div', { class: 'viewport' }, stageEl, overlayEl, layersBtn, layersPanel);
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
  renderTools(); renderTabs(); refreshPanel(); updateUR(); renderLayersPanel(); loadUserFonts().then(() => drawLayersPreview());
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
function sheetHeights() { return [0, S.mode === 'creative' ? 168 : S.tool === 'crop' ? 150 : S.tool === 'presets' || S.tool === 'ai' ? 178 : 160]; }
function applySheet() { panelWrap.style.height = sheetHeights()[S.sheet ? 1 : 0] + 'px'; }
function setupSheet() {
  panelWrap.addEventListener('transitionend', () => { layoutStage(); drawOverlay(); });
  applySheet();
}

// ---------- tool bar / tabs
const TOOLS = [['presets', 'presets'], ['remove', 'heal'], ['retouch', 'face'], ['crop', 'crop'], ['edit', 'tune'], ['mask', 'mask', 1], ['ai', 'ai', 1]];
const CTOOLS = [['text', 'text', 'Text', 'نص'], ['photo', 'addphoto', 'Add photo', 'إضافة صورة'], ['sticker', 'sticker', 'Sticker', 'ملصق'], ['shapes', 'shapes', 'Shape', 'شكل'], ['draw', 'draw', 'Draw', 'رسم'], ['clone', 'clone', 'Clone', 'استنساخ'], ['canvas', 'canvas', 'Canvas', 'الإطار'], ['warp', 'warp', 'Warp', 'تشويه'], ['tools', 'tools', 'Tools', 'أدوات']];
function renderTools() {
  const toggle = h('button', { class: 'tool mode' + (S.mode === 'creative' ? ' cr' : ''), 'aria-label': S.mode === 'edit' ? t('Creative tools', 'أدوات الإبداع') : t('Photo edit tools', 'أدوات تعديل الصورة'), onclick: () => setMode(S.mode === 'edit' ? 'creative' : 'edit') }, h('span', { class: 'mbub' }, ic(S.mode === 'edit' ? 'shapes' : 'tune')));
  if (S.mode === 'edit') {
    toolsEl.classList.remove('ctools');
    toolsEl.replaceChildren(toggle, ...TOOLS.map(([id, icn, dot]) => h('button', { class: 'tool' + (S.tool === id ? ' on' : ''), onclick: () => selectTool(id) }, ic(icn), dot ? h('i', { class: 'dot' }) : null)));
  } else {
    toolsEl.classList.add('ctools');
    toolsEl.replaceChildren(toggle, ...CTOOLS.map(([id, icn, en, ar]) => h('button', { class: 'tool lab' + (S.ctool === id ? ' on' : ''), onclick: () => selectCTool(id) }, ic(icn), h('span', {}, t(en, ar)))));
  }
  layersBtn.style.display = S.mode === 'creative' ? 'flex' : 'none';
  if (S.mode !== 'creative') { S.layersOpen = false; renderLayersPanel(); }
}
function setMode(m) {
  if (S.mode === m) return;
  commit();
  S.mode = m; S.sel = null; S.ltab = null;
  if (m === 'creative') { if (S.tool === 'crop') { S.tool = 'edit'; } S.ctool = null; S.sheet = 1; }
  else { S.ctool = null; }
  renderTools(); renderTabs(); refreshPanel(); applySheet(); requestRender();
}
function selectTool(id) {
  if (S.mode !== 'edit') { S.mode = 'edit'; S.sel = null; }
  if (S.tool === id) { S.sheet = S.sheet ? 0 : 1; applySheet(); return; }
  const wasCrop = S.tool === 'crop';
  if (S.tool === 'presets') { S.preset = null; S.presetBase = null; }
  S.tool = id; if (!S.sheet) S.sheet = 1;
  if (id === 'crop' || wasCrop) { S.zoom = 1; S.ox = 0; S.oy = 0; commit(); }
  renderTools(); renderTabs(); refreshPanel(); applySheet(); requestRender();
}
function selectCTool(id) {
  if (S.ctool === id && !S.sel) { S.sheet = S.sheet ? 0 : 1; applySheet(); return; }
  S.ctool = id; S.sel = null; S.ltab = null; if (!S.sheet) S.sheet = 1; if (id !== 'draw' && S.layersOpen) S.layersOpen = false;
  if (id === 'text') { editText(null); }
  else if (id === 'photo') { pickFile((f) => addPhotoLayer(f)); }
  else if (id === 'draw') { const d = S.params.layers.findLast?.((l) => l.type === 'draw'); if (d) S.sel = d.id; S.dtab = S.dtab && S.dtab !== 'done' ? S.dtab : 'brush'; S.layersOpen = true; }
  else if (id === 'clone') { if (!S.cc.src) S.cc.setting = true; if (!S.params.clone.length && !S.cc.src) toast(t('Tap the photo to set the source point', 'انقر على الصورة لتحديد نقطة المصدر')); }
  renderTools(); renderTabs(); refreshPanel(); applySheet(); drawOverlay(); renderLayersPanel();
}
/** ✓ in the draw tool: back to the general creative view with every layer (incl. the drawing) listed. */
function finishDraw() {
  const d = S.params.layers.filter((l) => l.type === 'draw' && !l.strokes.length); if (d.length) S.params.layers = S.params.layers.filter((l) => !d.includes(l));
  commit(); S.ctool = null; S.sel = null; S.dtab = null; S.layersOpen = true; cursor = null;
  renderTools(); renderTabs(); refreshPanel(); applySheet(); drawLayersPreview(); drawOverlay(); renderLayersPanel();
}
function selectLayer(id) {
  S.sel = id; const Ly = selLayer();
  if (Ly) { S.ctool = Ly.type === 'draw' ? 'draw' : 'layer'; S.ltab = S.ltab && LTABS[Ly.type]?.some((x) => x[0] === S.ltab) ? S.ltab : (LTABS[Ly.type]?.[0]?.[0] || null); if (!S.sheet) S.sheet = 1; }
  else if (S.ctool === 'layer') { S.ctool = null; S.ltab = null; }
  renderTools(); renderTabs(); refreshPanel(); applySheet(); drawOverlay(); if (S.layersOpen) renderLayersPanel();
}
function addLayer(Ly) { S.params.layers.push(Ly); commit(); drawLayersPreview(); selectLayer(Ly.id); }
function deleteLayer(id) { S.params.layers = S.params.layers.filter((l) => l.id !== id); S.sel = null; commit(); drawLayersPreview(); selectLayer(null); }
function updLayer(end = false) { drawLayersPreview(); drawOverlay(); if (end) commit(); }
async function addPhotoLayer(file, replace = null, width = 0.6) {
  const key = 'asset_' + uid(); await Store.putBlob(key, file); S.session.blobs.push(key);
  const img = await loadImage(file); S.assets.set(key, img);
  const asp = img.height / img.width;
  if (replace) { replace.asset = key; replace.aspect = asp; replace.orig = null; updLayer(true); refreshPanel(); return; }
  const C = S.comp; const L = newImage(key, asp); const maxW = Math.min(width, width * C.H / (C.W * asp)); L.w = maxW;
  addLayer(L);
}
document.fonts?.addEventListener?.('loadingdone', () => { if (S.editing) { drawLayersPreview(); drawOverlay(); } });
async function ensureAssets() {
  const keys = new Set(S.params.layers.filter((l) => l.type === 'image').map((l) => l.asset)); if (S.params.canvas.asset) keys.add(S.params.canvas.asset);
  let n = 0;
  for (const k of keys) if (k && !S.assets.has(k)) { const b = await Store.getBlob(k); if (b) { S.assets.set(k, await loadImage(b)); n++; } }
  for (const Ly of S.params.layers) if (Ly.type === 'text') await loadFont(Ly.font);
  if (n) requestRender();
}
async function loadUserFonts() {
  for (const f of Settings.get('myFonts') || []) {
    if (userFonts.has(f.id)) continue;
    try { const b = await Store.getBlob('font_' + f.id); if (b) await addUserFont(f.id, f.name, await b.arrayBuffer()); } catch (e) { console.warn('font', e); }
  }
  await ensureAssets();
}

// ---------- layers panel (right side, like a layer stack). Drag the ⋮⋮ grip to reorder.
function renderLayersPanel() {
  if (!layersPanel) return;
  if (S.lpDrag) return; // don't rebuild while a row is being dragged
  layersPanel.classList.toggle('open', S.layersOpen && S.mode === 'creative');
  layersBtn?.classList.toggle('on', S.layersOpen);
  if (!S.layersOpen) return;
  const C = S.comp; if (!C) return;
  const drawOnly = S.ctool === 'draw';
  const disp = [...S.params.layers].reverse().filter((l) => !drawOnly || l.type === 'draw');
  const rows = disp.map((Ly) => {
    const c = h('canvas', { class: 'lthumb' }); const tw = 64, th = Math.round(64 * C.H / C.W); c.width = tw; c.height = th;
    const x = c.getContext('2d'); x.scale(tw / C.W, th / C.H); renderLayer(x, { ...Ly, hidden: false, blend: 'source-over' }, C.W, C.H, S.assets);
    const grip = h('div', { class: 'lgrip', 'aria-label': t('Drag to reorder', 'اسحب لتغيير الترتيب') }, ic('drag'));
    const row = h('div', { class: 'litem' + (Ly.id === S.sel ? ' on' : '') + (Ly.hidden ? ' off' : ''), onclick: () => { if (S.lpMoved) return; if (drawOnly) { S.sel = Ly.id; refreshPanel(); renderLayersPanel(); drawOverlay(); return; } selectLayer(Ly.id === S.sel ? null : Ly.id); } }, grip, c,
      h('div', { class: 'lacts' },
        h('button', { onclick: (e) => { e.stopPropagation(); Ly.hidden = !Ly.hidden; updLayer(true); renderLayersPanel(); } }, ic(Ly.hidden ? 'eyeoff' : 'eye')),
        h('button', { onclick: (e) => { e.stopPropagation(); Ly.locked = !Ly.locked; commit(); renderLayersPanel(); drawOverlay(); } }, ic(Ly.locked ? 'lock' : 'unlock'))));
    grip.addEventListener('pointerdown', (e) => startRowDrag(e, row, disp, Ly));
    return row;
  });
  const sel = selLayer();
  const foot = sel && disp.includes(sel) ? h('div', { class: 'lfoot' },
    h('input', { type: 'range', min: 0, max: 100, value: sel.opacity ?? 100, 'aria-label': t('Opacity', 'الشفافية'), oninput: (e) => { sel.opacity = +e.target.value; updLayer(); }, onchange: () => { commit(); refreshPanel(); } }),
    h('div', { class: 'lfacts' },
      h('button', { onclick: () => { const c = JSON.parse(JSON.stringify(sel)); c.id = uid(); if (c.type !== 'draw') { c.x = Math.min(0.95, c.x + 0.04); c.y = Math.min(0.95, c.y + 0.04); } S.params.layers.splice(S.params.layers.indexOf(sel) + 1, 0, c); commit(); drawLayersPreview(); if (drawOnly) { S.sel = c.id; renderLayersPanel(); } else selectLayer(c.id); } }, ic('dup')),
      h('button', { onclick: () => { if (drawOnly) { S.params.layers = S.params.layers.filter((l) => l !== sel); S.sel = null; commit(); drawLayersPreview(); refreshPanel(); renderLayersPanel(); } else deleteLayer(sel.id); } }, ic('trash')))) : null;
  const addDraw = drawOnly ? h('button', { class: 'litem add', onclick: () => { const L = newDraw(); S.params.layers.push(L); S.sel = L.id; commit(); refreshPanel(); renderLayersPanel(); } }, ic('plus'), h('small', {}, t('New', 'جديد'))) : null;
  const bgc = h('canvas', { class: 'lthumb' }); bgc.width = 64; bgc.height = Math.round(64 * C.H / C.W);
  try { const x = bgc.getContext('2d'); x.drawImage(bgEl.style.display === 'block' ? bgEl : glEl, 0, 0, bgc.width, bgc.height); if (bgEl.style.display === 'block') x.drawImage(glEl, C.x / C.W * 64, C.y / C.H * bgc.height, C.w / C.W * 64, C.h / C.H * bgc.height); } catch {}
  layersPanel.replaceChildren(h('div', { class: 'lhead' }, ic(drawOnly ? 'draw' : 'layers'), drawOnly ? t('Drawing', 'الرسم') : t('Layers', 'الطبقات')), h('div', { class: 'llist' }, addDraw, ...rows,
    drawOnly ? null : h('div', { class: 'litem bgi', onclick: () => selectCTool('canvas') }, bgc, h('small', {}, t('Background', 'الخلفية')), h('div', { class: 'lacts' }, ic('lock')))), ...(foot ? [foot] : []));
}
function startRowDrag(e, row, disp, Ly) {
  e.preventDefault(); e.stopPropagation();
  const list = row.parentElement; const rows = [...list.querySelectorAll('.litem:not(.bgi):not(.add)')];
  const rects = rows.map((r) => r.getBoundingClientRect()); const i0 = rows.indexOf(row); const y0 = e.clientY;
  let target = i0; S.lpDrag = true; S.lpMoved = false; row.classList.add('drag');
  const grip = e.currentTarget; grip.setPointerCapture(e.pointerId);
  const mv = (ev) => {
    const dy = ev.clientY - y0; if (Math.abs(dy) > 3) S.lpMoved = true;
    row.style.transform = `translateY(${dy}px)`;
    const cy = rects[i0].top + rects[i0].height / 2 + dy; target = 0;
    for (let k = 0; k < rects.length; k++) if (cy > rects[k].top + rects[k].height / 2) target = k; if (cy < rects[0].top + rects[0].height / 2) target = 0;
    const hgt = rects[i0].height + 4;
    rows.forEach((r, k) => { if (r === row) return; r.style.transform = (k > i0 && k <= target) ? `translateY(${-hgt}px)` : (k < i0 && k >= target) ? `translateY(${hgt}px)` : ''; });
  };
  const up = () => {
    grip.removeEventListener('pointermove', mv); grip.removeEventListener('pointerup', up); grip.removeEventListener('pointercancel', up);
    rows.forEach((r) => { r.style.transform = ''; }); row.classList.remove('drag'); S.lpDrag = false;
    if (target !== i0) {
      // the panel shows front → back; put the reordered rows back into the slots they occupied
      const order = disp.slice(); order.splice(i0, 1); order.splice(target, 0, Ly);
      const slots = disp.map((l) => S.params.layers.indexOf(l)).sort((a, b) => b - a);
      slots.forEach((si, k) => { S.params.layers[si] = order[k]; });
      commit(); drawLayersPreview();
    }
    renderLayersPanel(); setTimeout(() => { S.lpMoved = false; }, 50);
  };
  grip.addEventListener('pointermove', mv); grip.addEventListener('pointerup', up); grip.addEventListener('pointercancel', up);
}
function moveLayer(Ly, dir) {
  const a = S.params.layers, i = a.indexOf(Ly), j = i + dir; if (j < 0 || j >= a.length) return;
  a.splice(i, 1); a.splice(j, 0, Ly); updLayer(true); renderLayersPanel();
}

const TABS = [['light', 'light', 'Light', 'الإضاءة'], ['color', 'color', 'Color', 'اللون'], ['blur', 'blur', 'Blur', 'تمويه'], ['effects', 'effects', 'Effects', 'تأثيرات'], ['detail', 'detail', 'Detail', 'التفاصيل'], ['optics', 'optics', 'Optics', 'البصريات'], ['profile', 'profile', 'Profile', 'الملف']];
const LTABS = {
  text: [['edit', 'text', 'Edit', 'تعديل'], ['font', 'font', 'Font', 'الخط'], ['color', 'palette', 'Color', 'اللون'], ['highlight', 'highlight', 'Highlight', 'تظليل'], ['stroke', 'strokeT', 'Stroke', 'حدود'], ['spacing', 'spacing', 'Spacing', 'التباعد'], ['shadow', 'shadow', 'Shadow', 'ظل'], ['bend', 'bend', 'Bend', 'انحناء'], ['format', 'align', 'Format', 'تنسيق'], ['size', 'fsize', 'Size', 'الحجم'], ['opacity', 'opacity', 'Opacity', 'الشفافية'], ['blend', 'blend', 'Blend', 'دمج'], ['adjust', 'tune', 'Adjust', 'ضبط'], ['eraser', 'eraser', 'Eraser', 'ممحاة'], ['arrange', 'dup', 'Arrange', 'ترتيب']],
  image: [['replace', 'replace', 'Replace', 'استبدال'], ['cutout', 'cut', 'Remove BG', 'إزالة الخلفية'], ['adjust', 'tune', 'Adjust', 'ضبط'], ['eraser', 'eraser', 'Eraser', 'ممحاة'], ['crop', 'shapes', 'Shape crop', 'قص بشكل'], ['opacity', 'opacity', 'Opacity', 'الشفافية'], ['blend', 'blend', 'Blend', 'دمج'], ['border', 'border', 'Border', 'إطار'], ['shadow', 'shadow', 'Shadow', 'ظل'], ['size', 'fsize', 'Size', 'الحجم'], ['arrange', 'dup', 'Arrange', 'ترتيب']],
  shape: [['shape', 'shapes', 'Shape', 'الشكل'], ['color', 'palette', 'Color', 'اللون'], ['size', 'fsize', 'Size', 'الحجم'], ['outline', 'border', 'Outline', 'حدود'], ['eraser', 'eraser', 'Eraser', 'ممحاة'], ['adjust', 'tune', 'Adjust', 'ضبط'], ['shadow', 'shadow', 'Shadow', 'ظل'], ['opacity', 'opacity', 'Opacity', 'الشفافية'], ['blend', 'blend', 'Blend', 'دمج'], ['arrange', 'dup', 'Arrange', 'ترتيب']],
};
const CTABS = { canvas: [['ratio', 'ratio', 'Ratio', 'النسبة'], ['bgcolor', 'palette', 'Color', 'اللون'], ['bg', 'wallpaper', 'Background', 'الخلفية'], ['bgimage', 'gallery', 'Image', 'صورة'], ['frame', 'border', 'Frame', 'الإطار']],
  warp: [['warp', 'warp', 'Warp', 'تشويه'], ['swirlccw', 'swirlccw', 'Swirl ↺', 'دوامة ↺'], ['swirlcw', 'swirlcw', 'Swirl ↻', 'دوامة ↻'], ['squeeze', 'squeeze', 'Squeeze', 'ضغط'], ['inflate', 'inflate', 'Inflate', 'تضخيم'], ['restore', 'restore', 'Restore', 'استعادة']],
  draw: [['done', 'check', 'Done', 'تم'], ['brush', 'brush', 'Brushes', 'الفرش'], ['color', 'palette', 'Color', 'اللون'], ['opts', 'tune', 'Size', 'الحجم'], ['eraser', 'eraser', 'Eraser', 'ممحاة'], ['dlayers', 'layers', 'Draw layers', 'طبقات الرسم']],
  clone: [['source', 'pick', 'Set source', 'تحديد المصدر'], ['opts', 'tune', 'Brush', 'الفرشاة']] };
function keepScroll(el, fn) { const v = el.scrollLeft; fn(); if (v) el.scrollLeft = v; }
function renderTabs() {
  if (S.mode === 'creative') {
    const Ly = selLayer();
    let list = null, cur = null, onSel = null;
    if (Ly && LTABS[Ly.type]) { list = LTABS[Ly.type]; cur = S.ltab; onSel = (id) => { cursor = null; if (S.ltab === id && S.sheet) S.sheet = 0; else { S.ltab = id; S.sheet = 1; } if (id === 'edit' && Ly.type === 'text') editText(Ly); if (id === 'replace') pickFile((f) => addPhotoLayer(f, Ly)); }; }
    else if (S.ctool === 'canvas') { list = CTABS.canvas; cur = S.ctab || 'ratio'; onSel = (id) => { S.ctab = id; S.sheet = 1; if (id === 'bgimage') pickFile(async (f) => { const key = 'asset_' + uid(); await Store.putBlob(key, f); S.session.blobs.push(key); S.assets.set(key, await loadImage(f)); Object.assign(S.params.canvas, { bg: 'image', asset: key, ratio: S.params.canvas.ratio || 1 }); requestRender(); commit(); refreshPanel(); }); }; }
    else if (S.ctool === 'warp') { list = CTABS.warp; cur = S.wcfg.mode; onSel = (id) => { S.wcfg.mode = id; S.sheet = 1; }; }
    else if (S.ctool === 'draw') { list = CTABS.draw; cur = S.dtab || (S.dcfg.erase ? 'eraser' : 'brush'); onSel = (id) => { if (id === 'done') { finishDraw(); return; } S.dtab = id; if (id === 'brush') S.dcfg.erase = false; if (id === 'eraser') S.dcfg.erase = true; S.sheet = 1; }; }
    else if (S.ctool === 'clone') { list = CTABS.clone; cur = S.cc.setting ? 'source' : 'opts'; onSel = (id) => { S.cc.setting = id === 'source'; if (id === 'source') toast(t('Tap the photo where to copy from', 'انقر على المكان الذي تريد النسخ منه')); S.sheet = 1; drawOverlay(); }; }
    if (!list) { tabsEl.style.display = 'none'; return; }
    tabsEl.style.display = '';
    keepScroll(tabsEl, () => tabsEl.replaceChildren(...list.map(([id, icn, en, ar]) => h('button', { class: 'tab' + (cur === id ? ' on' : ''), onclick: () => { onSel(id); renderTabs(); refreshPanel(); applySheet(); } }, ic(icn), t(en, ar)))));
    return;
  }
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
  const C = S.comp; const iw = (C ? C.W : S.engine.canvas.width) || 1, ih = (C ? C.H : S.engine.canvas.height) || 1;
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
/** screen point → composed-canvas uv */
function toCompUV(px, py) {
  const f = fitRect(); const r = vpEl.getBoundingClientRect();
  const cx = f.W / 2, cy = f.H / 2;
  const x = (px - r.left - S.ox - cx) / S.zoom + cx, y = (py - r.top - S.oy - cy) / S.zoom + cy;
  return { u: (x - f.left) / f.dw, v: (y - f.top) / f.dh };
}
function fromCompUV(u, v) {
  const f = fitRect(); const cx = f.W / 2, cy = f.H / 2;
  return { x: (f.left + u * f.dw - cx) * S.zoom + cx + S.ox, y: (f.top + v * f.dh - cy) * S.zoom + cy + S.oy };
}
/** screen point → photo (output) uv */
function toUV(px, py) {
  const q = toCompUV(px, py); const C = S.comp; if (!C) return q;
  return { u: (q.u * C.W - C.x) / C.w, v: (q.v * C.H - C.y) / C.h };
}
function fromUV(u, v) { const C = S.comp; return C ? fromCompUV((C.x + u * C.w) / C.W, (C.y + v * C.h) / C.H) : fromCompUV(u, v); }
/** on-screen size of the photo (not the whole composition) */
function photoDisp() { const f = fitRect(); const C = S.comp; return C ? { dw: f.dw * C.w / C.W, dh: f.dh * C.h / C.H } : { dw: f.dw, dh: f.dh }; }
/** Positions the photo inside the composition (canvas ratio / background) and redraws background + layers. */
function layoutComp() {
  const c = S.engine.canvas; const plain = S.tool === 'crop';
  S.comp = compLayout(c.width, c.height, plain ? null : S.params.canvas);
  const C = S.comp; const pct = (a, b) => (a / b * 100) + '%';
  for (const el of [glEl, beforeEl]) { el.style.left = pct(C.x, C.W); el.style.top = pct(C.y, C.H); el.style.width = pct(C.w, C.W); el.style.height = pct(C.h, C.H); }
  const rad = !plain && S.params.canvas.ratio && S.params.canvas.radius ? (S.params.canvas.radius / 100 * Math.min(C.w, C.h) / 2 / C.w * 100) + '% / ' + (S.params.canvas.radius / 100 * Math.min(C.w, C.h) / 2 / C.h * 100) + '%' : '0';
  glEl.style.borderRadius = rad; beforeEl.style.borderRadius = rad;
  const on = !plain && !!S.params.canvas.ratio;
  bgEl.style.display = on ? 'block' : 'none';
  if (on) { if (bgEl.width !== C.W || bgEl.height !== C.H) { bgEl.width = C.W; bgEl.height = C.H; } const x = bgEl.getContext('2d'); x.clearRect(0, 0, C.W, C.H); drawBackground(x, C, S.params.canvas, c, S.assets); }
  S.baseDirty = true; drawLayersPreview();
}
const needsBase = () => S.params.layers.some((l) => !l.hidden && ((l.blend && l.blend !== 'source-over') || (l.type === 'draw' && l.strokes.some((s) => s.brush === 'mosaic' && !s.erase))));
function baseCanvas(C) {
  const b = document.createElement('canvas'); b.width = C.W; b.height = C.H; const x = b.getContext('2d');
  if (S.params.canvas.ratio) drawBackground(x, C, S.params.canvas, S.engine.canvas, S.assets);
  drawPhoto(x, C, S.params.canvas, S.engine.canvas); return b;
}
function drawLayersPreview() {
  if (!layersEl || !S.comp) return;
  const C = S.comp; const show = S.tool !== 'crop' && S.params.layers.length > 0;
  layersEl.style.display = show ? 'block' : 'none'; if (!show) return;
  if (layersEl.width !== C.W || layersEl.height !== C.H) { layersEl.width = C.W; layersEl.height = C.H; }
  const x = layersEl.getContext('2d'); x.clearRect(0, 0, C.W, C.H);
  // blend modes and the mosaic pen need the photo underneath: draw background + photo into the same canvas first
  if (needsBase()) { if (S.baseDirty || !S.base || S.base.width !== C.W || S.base.height !== C.H) { S.base = baseCanvas(C); S.baseDirty = false; } setLayerBase(S.base); x.drawImage(S.base, 0, 0); }
  drawLayers(x, C.W, C.H, S.params.layers, S.assets);
  if (S.layersOpen) renderLayersPanel();
}
function drawBefore() {
  if (!beforeEl || !S.geo) return;
  const show = S.peek || S.hold || (S.split && S.tool !== 'crop');
  beforeEl.style.display = show ? 'block' : 'none';
  if (!show) return;
  const c = S.tool === 'crop' ? { l: 0, t: 0, r: 1, b: 1 } : S.params.geometry.crop;
  const g = S.geoOrig || S.geo; const sw = (c.r - c.l) * g.width, sh = (c.b - c.t) * g.height;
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
  const mh = maskHandles();
  const kb = (p, c = '#1e7bf2', r = 9) => { x.fillStyle = c; x.beginPath(); x.arc(p.x, p.y, r, 0, 7); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 2; x.stroke(); };
  if (mh && mh.m.type === 'radial') { kb(mh.kr, '#fff', 7); kb(mh.kt, '#fff', 7); }
  if (mh && mh.m.type === 'linear') {
    x.strokeStyle = '#fff'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(mh.line[0].x, mh.line[0].y); x.lineTo(mh.line[1].x, mh.line[1].y); x.stroke();
    x.setLineDash([8, 6]); x.strokeStyle = '#ffffffaa';
    for (const b of [mh.b1, mh.b2]) { x.beginPath(); x.moveTo(b.x - mh.ux * 2000, b.y - mh.uy * 2000); x.lineTo(b.x + mh.ux * 2000, b.y + mh.uy * 2000); x.stroke(); }
    x.setLineDash([]); x.beginPath(); x.moveTo(mh.p.x, mh.p.y); x.lineTo(mh.krot.x, mh.krot.y); x.stroke();
    kb(mh.p); kb(mh.krot, '#fff', 8);
  }
  const m = selMask();
  if (S.tool === 'mask' && m && m.type === 'radial') {
    const c0 = S.tool === 'crop' ? { l: 0, t: 0, r: 1, b: 1 } : S.params.geometry.crop;
    const u = (m.cx - c0.l) / (c0.r - c0.l), v = (m.cy - c0.t) / (c0.b - c0.t);
    const pd = photoDisp(); const p = fromUV(u, v); const rx = m.rx / (c0.r - c0.l) * pd.dw * S.zoom, ry = m.ry * (S.geo.width / S.geo.height) / (c0.b - c0.t) * pd.dh * S.zoom;
    x.setLineDash([10, 7]); x.strokeStyle = '#fff'; x.lineWidth = 1.5; x.beginPath(); x.ellipse(p.x, p.y, rx, ry, 0, 0, 7); x.stroke(); x.setLineDash([]);
    x.fillStyle = '#1e7bf2'; x.beginPath(); x.arc(p.x, p.y, 9, 0, 7); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 2; x.stroke();
  }
  if (S.tool === 'edit' && S.tab === 'blur' && S.params.lensBlur.amount > 0 && !S.params.lensBlur.useSubject) {
    const c0 = S.params.geometry.crop; const p = fromUV((S.params.lensBlur.focusX - c0.l) / (c0.r - c0.l), (S.params.lensBlur.focusY - c0.t) / (c0.b - c0.t));
    x.strokeStyle = '#fff'; x.lineWidth = 2; x.beginPath(); x.arc(p.x, p.y, 14, 0, 7); x.stroke();
  }
  const pd = photoDisp();
  if (S.tool === 'remove' && S.mode === 'edit' && S.rm.strokes.length) {
    // pending removal area (red, like a selection)
    const g = S.geo; const md = Math.min(g.width, g.height); const cr = S.params.geometry.crop;
    const tmp = document.createElement('canvas'); tmp.width = overlayEl.width; tmp.height = overlayEl.height; const tx = tmp.getContext('2d'); tx.setTransform(d, 0, 0, d, 0, 0);
    tx.lineCap = 'round'; tx.lineJoin = 'round'; tx.strokeStyle = '#ff2d2d'; tx.fillStyle = '#ff2d2d';
    for (const st of S.rm.strokes) {
      tx.globalCompositeOperation = st.erase ? 'destination-out' : 'source-over';
      const rr = st.r * md / g.width / (cr.r - cr.l) * pd.dw * S.zoom; tx.lineWidth = rr * 2; tx.beginPath();
      for (let i = 0; i < st.pts.length; i += 2) { const q = fromUV((st.pts[i] - cr.l) / (cr.r - cr.l), (st.pts[i + 1] - cr.t) / (cr.b - cr.t)); i ? tx.lineTo(q.x, q.y) : tx.moveTo(q.x, q.y); }
      if (st.pts.length === 2) { const q = fromUV((st.pts[0] - cr.l) / (cr.r - cr.l), (st.pts[1] - cr.t) / (cr.b - cr.t)); tx.arc(q.x, q.y, rr, 0, 7); tx.fill(); } else tx.stroke();
    }
    x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 0.5; x.drawImage(tmp, 0, 0); x.restore();
  }
  if (S.mode === 'creative' && S.tool !== 'crop') drawSelection(x);
  if (S.mode === 'creative' && S.ctool === 'clone' && S.cc.src) {
    const op = S.cloneLive ? S.params.clone.at(-1) : null; const cr = S.params.geometry.crop;
    const su = op ? op.pts.at(-2) + op.dx : S.cc.src[0], sv = op ? op.pts.at(-1) + op.dy : S.cc.src[1];
    const q = fromUV((su - cr.l) / (cr.r - cr.l), (sv - cr.t) / (cr.b - cr.t));
    x.strokeStyle = '#000a'; x.lineWidth = 4; x.beginPath(); x.arc(q.x, q.y, 14, 0, 7); x.stroke(); x.strokeStyle = '#4dd2ff'; x.lineWidth = 2; x.beginPath(); x.arc(q.x, q.y, 14, 0, 7); x.moveTo(q.x - 20, q.y); x.lineTo(q.x + 20, q.y); x.moveTo(q.x, q.y - 20); x.lineTo(q.x, q.y + 20); x.stroke();
  }
  if (cursor) {
    const r = Math.max(4, cursorRadius());
    x.strokeStyle = '#000a'; x.lineWidth = 3; x.beginPath(); x.arc(cursor.x, cursor.y, r, 0, 7); x.stroke();
    x.strokeStyle = '#fff'; x.lineWidth = 1.5; x.beginPath(); x.arc(cursor.x, cursor.y, r, 0, 7); x.stroke();
    x.beginPath(); x.moveTo(cursor.x - 5, cursor.y); x.lineTo(cursor.x + 5, cursor.y); x.moveTo(cursor.x, cursor.y - 5); x.lineTo(cursor.x, cursor.y + 5); x.stroke();
  }
}
function cursorRadius() {
  const pd = photoDisp(), f = fitRect();
  if (isLayerErase()) return S.lm.size / 100 * 0.2 * Math.min(S.comp.W, S.comp.H) / 2 * f.dw * S.zoom / S.comp.W;
  if (S.mode === 'creative' && S.ctool === 'clone') { const g = S.geo, cr = S.params.geometry.crop; return S.cc.size / 100 * 0.15 * Math.min(g.width, g.height) / g.width / (cr.r - cr.l) * pd.dw * S.zoom; }
  if (S.mode === 'creative' && S.ctool === 'draw') return S.dcfg.size / 100 * 0.1 * f.dw * S.zoom / 2;
  if (S.mode === 'creative' && S.ctool === 'warp') { const g = S.geo, cr = S.params.geometry.crop; return S.wcfg.size / 100 * 0.3 * Math.min(g.width, g.height) / g.width / (cr.r - cr.l) * pd.dw * S.zoom; }
  if (S.tool === 'remove') return rmRadiusPx() / S.engine.canvas.width * pd.dw * S.zoom;
  return brushRadiusOut() * pd.dw * S.zoom;
}
const selLayer = () => S.params.layers.find((l) => l.id === S.sel);
/** selection box + handles (delete / rotate / scale) */
function handlePts() {
  const Ly = selLayer(); if (!Ly || Ly.type === 'draw' || !S.comp) return null;
  const C = S.comp; const cs = layerCorners(Ly, C.W, C.H, S.assets).map(([a, b]) => fromCompUV(a / C.W, b / C.H));
  const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  return { cs, del: cs[0], rot: cs[1], scale: cs[2], Ly, sides: [mid(cs[0], cs[1]), mid(cs[1], cs[2]), mid(cs[2], cs[3]), mid(cs[3], cs[0])] };
}
/** Stretches a layer along its own x (horiz) or y axis by ratio r. */
function resizeLayerAxis(Ly, horiz, r) {
  r = Math.max(0.02, Math.min(50, r)); const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  if (Ly.type === 'text') { if (horiz) Ly.sx = cl((Ly.sx || 1) * r, 0.1, 10); else Ly.sy = cl((Ly.sy || 1) * r, 0.1, 10); }
  else if (Ly.type === 'image') { if (horiz) { const w0 = Ly.w; Ly.w = cl(Ly.w * r, 0.02, 4); Ly.sy = cl((Ly.sy || 1) * w0 / Ly.w, 0.05, 20); } else Ly.sy = cl((Ly.sy || 1) * r, 0.05, 20); }
  else if (Ly.type === 'shape') { if (horiz) Ly.w = cl(Ly.w * r, 0.01, 4); else Ly.h = cl(Ly.h * r, 0.01, 4); }
}
/** Screen handles of the selected radial / linear mask. */
function maskHandles() {
  const m = selMask(); if (!m || S.tool !== 'mask' || S.mode !== 'edit' || !S.geo || (m.type !== 'radial' && m.type !== 'linear')) return null;
  const c0 = S.params.geometry.crop; const pd = photoDisp();
  const toS = (gu, gv) => fromUV((gu - c0.l) / (c0.r - c0.l), (gv - c0.t) / (c0.b - c0.t));
  if (m.type === 'radial') {
    const p = toS(m.cx, m.cy); const rx = m.rx / (c0.r - c0.l) * pd.dw * S.zoom, ry = m.ry * (S.geo.width / S.geo.height) / (c0.b - c0.t) * pd.dh * S.zoom;
    return { m, p, rx, ry, kr: { x: p.x + rx, y: p.y }, kt: { x: p.x, y: p.y - ry } };
  }
  const a = m.angle * Math.PI / 180, dx = Math.cos(a), dy = Math.sin(a);
  const gu = 0.5 + (m.position - 0.5) * dx, gv = 0.5 + (m.position - 0.5) * dy; const p = toS(gu, gv);
  const q1 = toS(gu - dy * 2, gv + dx * 2), q2 = toS(gu + dy * 2, gv - dx * 2);
  const hw = Math.max(0.01, m.width) / 2; const b1 = toS(gu - dx * hw, gv - dy * hw), b2 = toS(gu + dx * hw, gv + dy * hw);
  const L = Math.hypot(q1.x - p.x, q1.y - p.y) || 1; const ux = (q1.x - p.x) / L, uy = (q1.y - p.y) / L;
  return { m, p, gu, gv, line: [q1, q2], b1, b2, ux, uy, krot: { x: p.x + ux * 70, y: p.y + uy * 70 } };
}
function drawSelection(x) {
  const hp = handlePts(); if (!hp) return;
  const { cs } = hp;
  x.strokeStyle = '#ffffffcc'; x.lineWidth = 1.2; x.setLineDash([5, 4]); x.beginPath(); cs.forEach((p, i) => (i ? x.lineTo(p.x, p.y) : x.moveTo(p.x, p.y))); x.closePath(); x.stroke(); x.setLineDash([]);
  const knob = (p, icon) => {
    x.fillStyle = '#fff'; x.shadowColor = '#0006'; x.shadowBlur = 4; x.beginPath(); x.arc(p.x, p.y, 13, 0, 7); x.fill(); x.shadowBlur = 0;
    x.strokeStyle = '#111'; x.lineWidth = 1.8; x.lineCap = 'round'; x.beginPath();
    if (icon === 'x') { x.moveTo(p.x - 4.5, p.y - 4.5); x.lineTo(p.x + 4.5, p.y + 4.5); x.moveTo(p.x + 4.5, p.y - 4.5); x.lineTo(p.x - 4.5, p.y + 4.5); }
    else if (icon === 'r') { x.arc(p.x, p.y, 5.5, -2.2, 2.6); x.moveTo(p.x + 5.6, p.y - 3.2); x.lineTo(p.x + 5.4, p.y + 1); }
    else { x.moveTo(p.x - 5, p.y - 5); x.lineTo(p.x + 5, p.y + 5); x.moveTo(p.x - 5, p.y - 5); x.lineTo(p.x - 5, p.y - 1); x.moveTo(p.x - 5, p.y - 5); x.lineTo(p.x - 1, p.y - 5); x.moveTo(p.x + 5, p.y + 5); x.lineTo(p.x + 5, p.y + 1); x.moveTo(p.x + 5, p.y + 5); x.lineTo(p.x + 1, p.y + 5); }
    x.stroke();
  };
  if (!hp.Ly.locked) {
    knob(hp.del, 'x'); knob(hp.rot, 'r'); knob(hp.scale, 's');
    // side handles: drag to stretch width / height
    const a = Math.atan2(hp.cs[1].y - hp.cs[0].y, hp.cs[1].x - hp.cs[0].x);
    hp.sides.forEach((p, i) => { x.save(); x.translate(p.x, p.y); x.rotate(a + (i % 2 ? Math.PI / 2 : 0)); x.fillStyle = '#fff'; x.shadowColor = '#0006'; x.shadowBlur = 4; x.beginPath(); rrect(x, -11, -4, 22, 8, 4); x.fill(); x.restore(); });
  }
  else { x.fillStyle = '#fff'; x.beginPath(); x.arc(hp.del.x, hp.del.y, 11, 0, 7); x.fill(); x.fillStyle = '#111'; x.fillRect(hp.del.x - 4, hp.del.y - 1, 8, 6); x.strokeStyle = '#111'; x.lineWidth = 1.6; x.beginPath(); x.arc(hp.del.x, hp.del.y - 2, 3, Math.PI, 0); x.stroke(); }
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
const isLayerErase = () => S.mode === 'creative' && S.ltab === 'eraser' && !!selLayer() && selLayer().type !== 'draw' && !selLayer().locked;
const isPainting = () => (S.mode === 'edit' && (S.tool === 'remove' || (S.tool === 'mask' && selMask()?.type === 'brush'))) || (S.mode === 'creative' && S.tool !== 'crop' && (S.ctool === 'draw' || S.ctool === 'warp' || S.ctool === 'clone')) || isLayerErase();
function brushRadiusOut() { const c = S.engine.canvas; return (S.brushSize / 100 * 0.12 * Math.min(c.width, c.height) + 1.5) / c.width; }
function rmRadiusPx() { const c = S.engine.canvas; return S.rm.size / 100 * 0.1 * Math.min(c.width, c.height) + 2; }
function toCanvasUV(u, v) { const c = S.tool === 'crop' ? { l: 0, t: 0, r: 1, b: 1 } : S.params.geometry.crop; return [c.l + u * (c.r - c.l), c.t + v * (c.b - c.t)]; }

function setupGestures() {
  const pts = new Map();
  let lastPt = { x: 0, y: 0 };
  let mk = null;
  let mode = 0, down = null, holdT = null, lastTap = 0, lastTapPos = null, pinch = null, tapT = null, multi = false, crop = null, lay = null, dabT = null;
  const slop = 8;
  const local = (e) => { const r = vpEl.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  vpEl.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.lpanel, .layersbtn')) return;
    vpEl.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 1) {
      mode = 0; multi = false; lay = null; down = { x: e.clientX, y: e.clientY, uv: toUV(e.clientX, e.clientY), cuv: toCompUV(e.clientX, e.clientY) }; lastPt = { x: e.clientX, y: e.clientY };
      if (S.tool === 'crop') { crop = cropStart(e.clientX, e.clientY); mode = crop ? 7 : 0; return; }
      clearTimeout(holdT);
      if (S.pickColor) return;
      const L0 = local(e);
      // before/after divider always wins
      if (S.split && !S.peek) { const a = fromUV(S.splitPos, 0.5); if (Math.abs(L0.x - a.x) < 30) { mode = 4; return; } }
      const mh = maskHandles();
      if (mh) {
        const near = (p, r = 26) => p && Math.hypot(p.x - L0.x, p.y - L0.y) < r; const m = mh.m;
        mk = { m, snap: JSON.stringify(m), mh, d0: Math.hypot(L0.x - mh.p.x, L0.y - mh.p.y) };
        if (m.type === 'radial') {
          if (near(mh.kr, 22)) { mode = 18; return; } if (near(mh.kt, 22)) { mode = 19; return; } if (near(mh.p, 30)) { mode = 17; return; }
          const dn = Math.hypot((L0.x - mh.p.x) / Math.max(4, mh.rx), (L0.y - mh.p.y) / Math.max(4, mh.ry));
          if (Math.abs(dn - 1) * Math.min(mh.rx, mh.ry) < 22) { mode = 20; return; }
          if (dn < 1) { mode = 17; return; }
        } else { if (near(mh.krot, 24)) { mode = 22; return; } if (near(mh.p, 30)) { mode = 21; return; } }
      }
      if (S.mode === 'creative' && !isPainting()) {
        const hp = handlePts();
        if (hp && !hp.Ly.locked) {
          const near = (p) => Math.hypot(p.x - L0.x, p.y - L0.y) < 22;
          const c = fromCompUV(hp.Ly.x, hp.Ly.y);
          // pick the closest handle (corner knobs or side bars)
          const cand = [['del', hp.del], ['scale', hp.scale], ['rot', hp.rot], ...hp.sides.map((q, i) => ['s' + i, q])].map(([k, q]) => [k, Math.hypot(q.x - L0.x, q.y - L0.y)]).sort((a, b) => a[1] - b[1]);
          const best = cand[0][1] < 22 ? cand[0][0] : null;
          if (best === 'del') { mode = 10; return; }
          if (best && best[0] === 's') { const si = +best[1]; const [lw, lh] = layerSize(hp.Ly, S.comp.W, S.comp.H, S.assets); mode = 16; lay = { L: hp.Ly, side: si, snap: JSON.stringify(hp.Ly), lw, lh, c }; return; }
          if (best === 'scale' || best === 'rot') { mode = best === 'scale' ? 11 : 12; lay = { L: hp.Ly, c, d0: Math.hypot(L0.x - c.x, L0.y - c.y), a0: Math.atan2(L0.y - c.y, L0.x - c.x), rot0: hp.Ly.rot || 0, snap: JSON.stringify(hp.Ly) }; return; }
        }
        const C = S.comp; const px = down.cuv.u * C.W, py = down.cuv.v * C.H;
        const sl = selLayer(); const slopPx = 12 * C.W / fitRect().dw / S.zoom;
        let hit = sl && hitLayer(sl, C.W, C.H, px, py, S.assets, slopPx) ? sl : null;
        if (!hit) for (let i = S.params.layers.length - 1; i >= 0; i--) { const Ly = S.params.layers[i]; if (hitLayer(Ly, C.W, C.H, px, py, S.assets, slopPx)) { hit = Ly; break; } }
        if (hit) { lay = { L: hit, x0: hit.x, y0: hit.y, sel: hit.id !== S.sel }; if (hit.id !== S.sel) selectLayer(hit.id); mode = 13; return; }
      }
      if (!isPainting() && Settings.get('holdToCompare') && !S.split && S.mode === 'edit') holdT = setTimeout(() => { if (mode === 0) { mode = 5; S.hold = true; drawBefore(); } }, 260);
      if (isPainting()) { cursor = local(e); drawOverlay(); }
    } else if (pts.size === 2 && S.tool !== 'crop') {
      clearTimeout(holdT); clearInterval(dabT);
      if (mode === 1) endPaint(false);
      if (mode === 5) { S.hold = false; drawBefore(); }
      const [a, b] = [...pts.values()];
      const Ly = selLayer();
      if (S.mode === 'creative' && Ly && !Ly.locked && Ly.type !== 'draw' && (mode === 13 || mode === 0)) {
        mode = 14; multi = true; cursor = null;
        pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), a: Math.atan2(b.y - a.y, b.x - a.x), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, L: JSON.parse(JSON.stringify(Ly)) };
        return;
      }
      mode = 3; multi = true; cursor = null;
      pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, z: S.zoom, ox: S.ox, oy: S.oy };
    }
  });
  vpEl.addEventListener('pointermove', (e) => {
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const r = vpEl.getBoundingClientRect();
    if (mode === 7) { cropMove(crop, e.clientX, e.clientY); return; }
    if (mode === 14 && pts.size >= 2) {
      const [a, b] = [...pts.values()]; const Ly = selLayer(); if (!Ly) return;
      const d = Math.hypot(a.x - b.x, a.y - b.y), an = Math.atan2(b.y - a.y, b.x - a.x);
      const f = fitRect();
      restoreObj(Ly, JSON.parse(JSON.stringify(pinch.L)));
      scaleLayer(Ly, d / pinch.d); Ly.rot = snapAngle(pinch.L.rot + (an - pinch.a) * 180 / Math.PI);
      Ly.x = pinch.L.x + ((a.x + b.x) / 2 - pinch.cx) / (f.dw * S.zoom); Ly.y = pinch.L.y + ((a.y + b.y) / 2 - pinch.cy) / (f.dh * S.zoom);
      drawLayersPreview(); drawOverlay(); return;
    }
    if (mode === 3 && pts.size >= 2) {
      const [a, b] = [...pts.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
      const nz = Math.max(1, Math.min(10, pinch.z * d / pinch.d)), k = nz / pinch.z;
      const W2 = r.width / 2, H2 = r.height / 2;
      S.ox = (pinch.cx - r.left - W2) - (pinch.cx - r.left - W2 - pinch.ox) * k + (cx - pinch.cx);
      S.oy = (pinch.cy - r.top - H2) - (pinch.cy - r.top - H2 - pinch.oy) * k + (cy - pinch.cy);
      S.zoom = nz; clampPan(); layoutStage(); drawOverlay(); return;
    }
    if (mode === 16) {
      const L0 = local(e); const Ly = lay.L; restoreObj(Ly, JSON.parse(lay.snap));
      const a = (Ly.rot || 0) * Math.PI / 180, co = Math.cos(a), si = Math.sin(a);
      const ax = [[si, -co], [co, si], [-si, co], [-co, -si]][lay.side];
      const f = fitRect(); const k = f.dw * S.zoom / S.comp.W; const horiz = lay.side === 1 || lay.side === 3;
      const half0 = (horiz ? lay.lw : lay.lh) / 2 * k;
      const d = (L0.x - lay.c.x) * ax[0] + (L0.y - lay.c.y) * ax[1];
      const Ls = Math.max(10, d + half0);
      resizeLayerAxis(Ly, horiz, (Ls / k) / (horiz ? lay.lw : lay.lh));
      const [nw, nh] = layerSize(Ly, S.comp.W, S.comp.H, S.assets); const sh = ((horiz ? nw : nh) * k / 2 - half0);
      Ly.x += ax[0] * sh / (f.dw * S.zoom); Ly.y += ax[1] * sh / (f.dh * S.zoom);
      drawLayersPreview(); drawOverlay(); return;
    }
    if (mode >= 17 && mode <= 22) {
      const L0 = local(e); const m = mk.m; Object.assign(m, JSON.parse(mk.snap)); const mh = mk.mh;
      const q = toUV(e.clientX, e.clientY); const [cu, cv] = toCanvasUV(q.u, q.v);
      const q0 = toUV(down.x, down.y); const [su, sv] = toCanvasUV(q0.u, q0.v);
      if (mode === 17) { m.cx = Math.max(-0.2, Math.min(1.2, m.cx + cu - su)); m.cy = Math.max(-0.2, Math.min(1.2, m.cy + cv - sv)); }
      else if (mode === 18) m.rx = Math.max(0.02, m.rx * Math.max(4, Math.abs(L0.x - mh.p.x)) / Math.max(4, mh.rx));
      else if (mode === 19) m.ry = Math.max(0.02, m.ry * Math.max(4, Math.abs(L0.y - mh.p.y)) / Math.max(4, mh.ry));
      else if (mode === 20) { const k = Math.hypot(L0.x - mh.p.x, L0.y - mh.p.y) / Math.max(4, mk.d0); m.rx = Math.max(0.02, m.rx * k); m.ry = Math.max(0.02, m.ry * k); }
      else if (mode === 21) { const a = m.angle * Math.PI / 180; m.position = Math.max(-0.5, Math.min(1.5, (cu - 0.5) * Math.cos(a) + (cv - 0.5) * Math.sin(a) + 0.5)); }
      else if (mode === 22) { const la = Math.atan2(cv - mh.gv, cu - mh.gu); const a = la - Math.PI / 2; m.angle = ((a * 180 / Math.PI) % 360 + 360) % 360; m.position = (mh.gu - 0.5) * Math.cos(a) + (mh.gv - 0.5) * Math.sin(a) + 0.5; }
      requestRender(); drawOverlay(); return;
    }
    if (mode === 11 || mode === 12) {
      const L0 = local(e); const Ly = lay.L; const c = lay.c;
      const d = Math.hypot(L0.x - c.x, L0.y - c.y), an = Math.atan2(L0.y - c.y, L0.x - c.x);
      restoreObj(Ly, JSON.parse(lay.snap));
      if (mode === 11) scaleLayer(Ly, d / Math.max(4, lay.d0));
      Ly.rot = snapAngle(lay.rot0 + (an - lay.a0) * 180 / Math.PI);
      drawLayersPreview(); drawOverlay(); return;
    }
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y) > slop;
    if (mode === 13) {
      if (!moved && !lay.moving) return;
      lay.moving = true; if (lay.L.locked) return;
      const q = toCompUV(e.clientX, e.clientY);
      let nx = lay.x0 + (q.u - down.cuv.u), ny = lay.y0 + (q.v - down.cuv.v);
      if (Math.abs(nx - 0.5) < 0.012) nx = 0.5; if (Math.abs(ny - 0.5) < 0.012) ny = 0.5; // snap to centre
      lay.L.x = nx; lay.L.y = ny; S.guide = { x: nx === 0.5, y: ny === 0.5 };
      drawLayersPreview(); drawOverlay(); return;
    }
    if (mode === 0 && moved && !multi) {
      clearTimeout(holdT);
      if (isPainting()) { mode = 1; startPaint(down); }
      else if (S.split) mode = 4; else if (S.zoom > 1.01) mode = 2; else mode = 6;
    }
    if (isPainting()) cursor = local(e);
    if (mode === 1) { movePaint({ uv: toUV(e.clientX, e.clientY), cuv: toCompUV(e.clientX, e.clientY) }); }
    else if (mode === 2) { S.ox += e.clientX - lastPt.x; S.oy += e.clientY - lastPt.y; clampPan(); layoutStage(); drawOverlay(); }
    else if (mode === 4) { S.splitPos = Math.max(0, Math.min(1, toUV(e.clientX, e.clientY).u)); drawBefore(); }
    if (isPainting()) drawOverlay();
  });
  vpEl.addEventListener('pointermove', (e) => { if (pts.size === 1) lastPt = { x: e.clientX, y: e.clientY }; });
  const up = (e) => {
    if (!pts.has(e.pointerId)) return;
    pts.delete(e.pointerId);
    if (pts.size > 0) { if ((mode === 3 || mode === 14) && pts.size === 1) { mode = mode === 14 ? 15 : 8; } return; }
    clearTimeout(holdT); clearInterval(dabT);
    const wasMode = mode; mode = 0; cursor = null; S.guide = null;
    if (wasMode === 7) { commit(); return; }
    if (wasMode === 5) { S.hold = false; drawBefore(); return; }
    if (wasMode === 1) { endPaint(true); drawOverlay(); return; }
    if (wasMode === 10) { deleteLayer(S.sel); return; }
    if (wasMode === 11 || wasMode === 12 || wasMode === 14 || wasMode === 15 || wasMode === 16) { commit(); refreshPanel(); drawOverlay(); return; }
    if (wasMode >= 17 && wasMode <= 22) { commit(); refreshPanel(); drawOverlay(); return; }
    if (wasMode === 4) { drawOverlay(); return; }
    if (wasMode === 13) {
      if (lay.moving) { commit(); drawOverlay(); return; }
      // tap on a layer: double-tap text → edit
      const now = Date.now();
      if (!lay.sel && lay.L.type === 'text' && now - lastTap < 350) { lastTap = 0; editText(lay.L); return; }
      lastTap = now; drawOverlay(); return;
    }
    if (wasMode !== 0 || multi || e.type === 'pointercancel') { drawOverlay(); return; }
    // tap
    const { u, v } = down.uv; const inside = u >= 0 && u <= 1 && v >= 0 && v <= 1;
    if (S.pickColor) { const cb = S.pickColor; S.pickColor = null; cb(sampleComposite(down.cuv.u, down.cuv.v)); return; }
    if (isPainting()) { if (inside || S.mode === 'creative') { startPaint(down); endPaint(true); } drawOverlay(); return; }
    if (S.mode === 'creative' && S.sel) { selectLayer(null); }
    const now = Date.now();
    if (now - lastTap < 300 && lastTapPos && Math.hypot(down.x - lastTapPos.x, down.y - lastTapPos.y) < 40) {
      clearTimeout(tapT); lastTap = 0;
      const r = vpEl.getBoundingClientRect();
      if (S.zoom > 1.05) animateZoom(1, 0, 0); else { const z = 2.6, px = down.x - r.left - r.width / 2, py = down.y - r.top - r.height / 2; animateZoom(z, px - px * z, py - py * z); }
      return;
    }
    lastTap = now; lastTapPos = { x: down.x, y: down.y };
    clearTimeout(tapT);
    if (inside && S.mode === 'edit') tapT = setTimeout(() => tapImage(u, v), S.wbPick ? 0 : 280);
  };
  vpEl.addEventListener('pointerup', up); vpEl.addEventListener('pointercancel', up);
  vpEl.addEventListener('contextmenu', (e) => e.preventDefault());
  // mouse wheel / trackpad: zoom around the cursor
  vpEl.addEventListener('wheel', (e) => {
    if (S.tool === 'crop') return; e.preventDefault(); const r = vpEl.getBoundingClientRect();
    const nz = Math.max(1, Math.min(10, S.zoom * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0022)))); const k = nz / S.zoom;
    const px = e.clientX - r.left - r.width / 2, py = e.clientY - r.top - r.height / 2;
    S.ox = px - (px - S.ox) * k; S.oy = py - (py - S.oy) * k; S.zoom = nz; clampPan(); layoutStage(); drawOverlay();
  }, { passive: false });
  // swirl / squeeze / inflate keep working while the finger rests
  vpEl.addEventListener('pointerdown', () => { clearInterval(dabT); if (S.mode === 'creative' && S.ctool === 'warp' && S.wcfg.mode !== 'warp') dabT = setInterval(() => { if (mode === 1) { const op = S.params.warp.at(-1); if (op && op.pts.length < 4000) { op.pts.push(op.pts.at(-2), op.pts.at(-1)); requestRender(); } } }, 70); });
}
/** Puts an object back to a snapshot (also removes keys added since). */
function restoreObj(o, snap) { for (const k of Object.keys(o)) if (!(k in snap)) delete o[k]; Object.assign(o, snap); }
const snapAngle = (a) => { a = ((a % 360) + 540) % 360 - 180; for (const s of [-180, -90, 0, 90, 180]) if (Math.abs(a - s) < 4) return s; return a; };
function animateZoom(z, ox, oy) {
  const z0 = S.zoom, x0 = S.ox, y0 = S.oy, t0 = performance.now();
  const step = (now) => { const k = Math.min(1, (now - t0) / 240), e = 1 - Math.pow(1 - k, 3); S.zoom = z0 + (z - z0) * e; S.ox = x0 + (ox - x0) * e; S.oy = y0 + (oy - y0) * e; if (k >= 1) clampPan(); layoutStage(); drawOverlay(); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

// painting (mask brush, remove brush, drawing layer, warp)
function toLayerLocal(Ly, cuv) {
  const C = S.comp; const [lw, lh] = layerSize(Ly, C.W, C.H, S.assets); const a = -(Ly.rot || 0) * Math.PI / 180;
  const dx = cuv.u * C.W - Ly.x * C.W, dy = cuv.v * C.H - Ly.y * C.H;
  let lx = dx * Math.cos(a) - dy * Math.sin(a), ly = dx * Math.sin(a) + dy * Math.cos(a);
  if (Ly.flipX) lx = -lx; if (Ly.flipY) ly = -ly;
  return { x: lx / lw, y: ly / lh, lw, lh };
}
function startPaint(pt) {
  const uv = pt.uv;
  if (isLayerErase()) {
    const Ly = selLayer(); const q = toLayerLocal(Ly, pt.cuv); Ly.mask = Ly.mask || [];
    Ly.mask.push({ pts: [q.x, q.y], size: S.lm.size / 100 * 0.2 * Math.min(S.comp.W, S.comp.H) / Math.max(q.lw, q.lh), erase: S.lm.erase, hard: S.lm.hard });
    drawLayersPreview(); return;
  }
  if (S.mode === 'creative' && S.ctool === 'clone') {
    const [gu, gv] = toCanvasUV(uv.u, uv.v); S.cloneLive = false;
    if (S.cc.setting || !S.cc.src) { S.cc.src = [gu, gv]; S.cc.setting = false; S.cloneSkip = true; toast(t('Source set — now paint where you want to copy it', 'تم تحديد المصدر — ارسم الآن حيث تريد النسخ')); refreshPanel(); drawOverlay(); return; }
    S.params.clone.push({ dx: S.cc.src[0] - gu, dy: S.cc.src[1] - gv, pts: [gu, gv], r: S.cc.size / 100 * 0.15, hard: S.cc.hard }); S.cloneLive = true;
    requestRender(); return;
  }
  if (S.mode === 'creative' && S.ctool === 'draw') {
    let Ly = selLayer(); if (!Ly || Ly.type !== 'draw') { Ly = S.params.layers.findLast?.((l) => l.type === 'draw' && !l.hidden) || null; if (!Ly) { Ly = newDraw(); S.params.layers.push(Ly); } S.sel = Ly.id; }
    const d = S.dcfg; Ly.strokes.push({ pts: [pt.cuv.u, pt.cuv.v], color: d.color, size: d.size / 100 * 0.1, opacity: d.opacity, hard: d.hard, erase: d.erase, brush: d.erase ? 'pen' : d.brush });
    drawLayersPreview(); return;
  }
  if (S.mode === 'creative' && S.ctool === 'warp') {
    const [gu, gv] = toCanvasUV(uv.u, uv.v);
    S.params.warp.push({ mode: S.wcfg.mode, pts: [gu, gv], r: S.wcfg.size / 100 * 0.3, k: S.wcfg.k }); requestRender(); return;
  }
  if (S.tool === 'remove') {
    const [gu, gv] = toCanvasUV(uv.u, uv.v); const g = S.geo;
    S.rm.strokes.push({ pts: [gu, gv], r: rmRadiusPx() / Math.min(g.width, g.height), erase: S.rm.erase }); drawOverlay(); refreshPanelSoon(); return;
  }
  const m = selMask(); if (!m) return;
  const [x, y] = toCanvasUV(uv.u, uv.v);
  const c = S.params.geometry.crop;
  m.strokes.push({ pts: [x, y], size: brushRadiusOut() * (c.r - c.l), erase: S.brushErase, flow: S.brushFlow / 100 });
  requestRender();
}
function movePaint(pt) {
  const uv = pt.uv;
  if (isLayerErase()) {
    const Ly = selLayer(); const s = Ly.mask?.at(-1); if (!s) return; const q = toLayerLocal(Ly, pt.cuv); const n = s.pts.length;
    if (Math.hypot((q.x - s.pts[n - 2]) * q.lw, (q.y - s.pts[n - 1]) * q.lh) < 1.5) return;
    s.pts.push(q.x, q.y); drawLayersPreview(); return;
  }
  if (S.mode === 'creative' && S.ctool === 'clone') {
    if (S.cloneSkip || !S.cloneLive) return; const op = S.params.clone.at(-1); if (!op) return; const [gu, gv] = toCanvasUV(uv.u, uv.v); const n = op.pts.length;
    if (Math.hypot(gu - op.pts[n - 2], gv - op.pts[n - 1]) < op.r * 0.12) return;
    op.pts.push(gu, gv); requestRender(); drawOverlay(); return;
  }
  if (S.mode === 'creative' && S.ctool === 'draw') {
    const s = selLayer()?.strokes?.at(-1); if (!s) return; const n = s.pts.length;
    if (Math.hypot((pt.cuv.u - s.pts[n - 2]) * S.comp.W, (pt.cuv.v - s.pts[n - 1]) * S.comp.H) < 1.5) return;
    s.pts.push(pt.cuv.u, pt.cuv.v); drawLayersPreview(); return;
  }
  if (S.mode === 'creative' && S.ctool === 'warp') {
    const op = S.params.warp.at(-1); if (!op) return; const [gu, gv] = toCanvasUV(uv.u, uv.v); const n = op.pts.length;
    if (Math.hypot(gu - op.pts[n - 2], gv - op.pts[n - 1]) < op.r * 0.04) return;
    op.pts.push(gu, gv); requestRender(); return;
  }
  if (S.tool === 'remove') {
    const st = S.rm.strokes.at(-1); if (!st) return; const [gu, gv] = toCanvasUV(uv.u, uv.v); const n = st.pts.length;
    if (Math.hypot(gu - st.pts[n - 2], gv - st.pts[n - 1]) < st.r * 0.25) return;
    st.pts.push(gu, gv); return;
  }
  const m = selMask(); const s = m?.strokes.at(-1); if (!s) return;
  const [x, y] = toCanvasUV(uv.u, uv.v); const n = s.pts.length;
  if (Math.hypot(x - s.pts[n - 2], y - s.pts[n - 1]) < s.size * 0.25) return;
  s.pts.push(x, y); requestRender();
}
function endPaint(keep) {
  if (S.tool === 'remove' && S.mode === 'edit') { drawOverlay(); refreshPanel(); return; }
  S.cloneLive = false; if (S.cloneSkip) { S.cloneSkip = false; return; }
  commit(); refreshPanel();
}
let rpT = null; function refreshPanelSoon() { clearTimeout(rpT); rpT = setTimeout(refreshPanel, 60); }
/** Runs content-aware fill on the painted area. */
async function applyRemove() {
  if (!S.rm.strokes.length) return;
  setSpin(true); const b = busy(t('Removing object…', 'جارٍ إزالة العنصر…'));
  await sleep(40);
  try {
    S.params.erase.push({ strokes: S.rm.strokes }); S.rm.strokes = [];
    doRender(); commit();
  } finally { b.close(); setSpin(false); refreshPanel(); drawOverlay(); }
}
/** Colour of the composed preview at a composition uv. */
function sampleComposite(u, v) {
  doRender();
  const C = S.comp; const c = document.createElement('canvas'); c.width = C.W; c.height = C.H; const x = c.getContext('2d', { willReadFrequently: true });
  if (S.params.canvas.ratio) drawBackground(x, C, S.params.canvas, S.engine.canvas, S.assets);
  x.drawImage(S.engine.canvas, C.x, C.y, C.w, C.h); x.drawImage(layersEl, 0, 0);
  const d = x.getImageData(Math.max(0, Math.min(C.W - 1, Math.round(u * C.W))), Math.max(0, Math.min(C.H - 1, Math.round(v * C.H))), 1, 1).data;
  return '#' + [d[0], d[1], d[2]].map((q) => q.toString(16).padStart(2, '0')).join('');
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

const panelSig = () => [S.mode, S.tool, S.tab, S.ctool, S.sel, S.ltab, S.ctab, S.dtab, S.fontCat, S.stCat].join('|');
function refreshPanel() {
  if (!panelEl) return;
  const scroll = panelEl.scrollTop; const HS = '.chips, .fonts, .stickers, .hrow, .brushes';
  const hs = [...panelEl.querySelectorAll(HS)].map((e) => e.scrollLeft); const sig = panelSig();
  const kids = (S.mode === 'creative' ? creativePanel() : PANELS[S.tool === 'edit' ? S.tab : S.tool]?.()) || [];
  panelEl.replaceChildren(...[kids].flat(Infinity).filter((k) => k != null && k !== false));
  // keep the vertical + horizontal scroll positions while the same panel is rebuilt (e.g. picking a font)
  if (sig === S.panelSig) { panelEl.scrollTop = scroll; [...panelEl.querySelectorAll(HS)].forEach((e, i) => { if (hs[i]) e.scrollLeft = hs[i]; }); }
  S.panelSig = sig;
}

// ------------------------------------------------------------------ creative panels
const lsl = (label, o, k, min, max, opt = {}) => slider(label, '', min, max, { zero: opt.zero ?? (min < 0 ? 0 : min), dec: opt.dec || 0, fmtv: opt.fmtv, get: () => o[k], set: (v, e) => { o[k] = v; (opt.after || updLayer)(e); } });
const BLENDS = [['source-over', 'Normal', 'عادي'], ['multiply', 'Multiply', 'ضرب'], ['screen', 'Screen', 'تفتيح'], ['overlay', 'Overlay', 'تراكب'], ['soft-light', 'Soft light', 'ضوء ناعم'], ['hard-light', 'Hard light', 'ضوء قوي'], ['darken', 'Darken', 'تغميق'], ['lighten', 'Lighten', 'تفتيح أقوى'], ['color-dodge', 'Dodge', 'إضاءة'], ['color-burn', 'Burn', 'حرق'], ['difference', 'Difference', 'فرق'], ['exclusion', 'Exclusion', 'استبعاد'], ['hue', 'Hue', 'تدرج'], ['saturation', 'Saturation', 'تشبع'], ['color', 'Color', 'لون'], ['luminosity', 'Luminosity', 'إضاءة لونية']];
const RATIOS = [[0, 'Original', 'الأصلي'], [1, '1:1', '1:1'], [4 / 5, '4:5', '4:5'], [3 / 4, '3:4', '3:4'], [9 / 16, '9:16', '9:16'], [16 / 9, '16:9', '16:9'], [3 / 2, '3:2', '3:2'], [2 / 3, '2:3', '2:3'], [5 / 4, '5:4', '5:4'], [1.91, '1.91:1', '1.91:1']];

/** Colour row: eyedropper, colour wheel, swatches (+ recent). */
function colorRow(get, set, { none = false } = {}) {
  const cur = get();
  const recent = (Settings.get('recentColors') || []).filter((c) => !SWATCHES.includes(c));
  const sw = (c) => h('button', { class: 'sw-c' + (cur === c ? ' on' : ''), style: { background: c }, onclick: () => { set(c, true); refreshPanel(); } });
  return h('div', { class: 'colors' },
    h('button', { class: 'sw-c tool-c', 'aria-label': t('Pick from photo', 'اختيار من الصورة'), onclick: () => { toast(t('Tap the photo to pick a colour', 'انقر على الصورة لاختيار لون')); S.pickColor = (c) => { set(c, true); addRecent(c); refreshPanel(); }; } }, ic('pick')),
    h('button', { class: 'sw-c wheel', 'aria-label': t('Colour wheel', 'عجلة الألوان'), onclick: () => colorPicker(cur && cur !== 'none' ? cur : '#ff0000', (c, e) => { set(c, e); if (e) { addRecent(c); refreshPanel(); } }) }),
    none ? h('button', { class: 'sw-c none' + (cur === 'none' ? ' on' : ''), onclick: () => { set('none', true); refreshPanel(); } }) : null,
    ...recent.slice(0, 8).map(sw), ...SWATCHES.map(sw));
}
function addRecent(c) { const r = [c, ...(Settings.get('recentColors') || []).filter((x) => x !== c)].slice(0, 12); Settings.set('recentColors', r); }

/** HSV colour picker: hue ring + saturation/value square, hex field. */
function colorPicker(init, onChange) {
  let [hh, ss, vv] = hex2hsv(init || '#ff0000');
  const SZ = 250, ring = 24;
  const cv = h('canvas', { class: 'cpick', width: SZ * 2, height: SZ * 2, style: { width: SZ + 'px', height: SZ + 'px' } });
  const prev = h('div', { class: 'cprev' }); const hex = h('input', { class: 'field', value: init, maxlength: 7, style: { width: '110px', textAlign: 'center' } });
  const x = cv.getContext('2d'); x.scale(2, 2);
  const R = SZ / 2, ri = R - ring, sq = ri * Math.SQRT2 * 0.92, s0 = R - sq / 2;
  const draw = () => {
    x.clearRect(0, 0, SZ, SZ);
    for (let a = 0; a < 360; a += 1) { x.strokeStyle = `hsl(${a},100%,50%)`; x.lineWidth = ring; x.beginPath(); x.arc(R, R, R - ring / 2, (a - 1) * Math.PI / 180, (a + 1) * Math.PI / 180); x.stroke(); }
    const g1 = x.createLinearGradient(s0, 0, s0 + sq, 0); g1.addColorStop(0, '#fff'); g1.addColorStop(1, `hsl(${hh},100%,50%)`); x.fillStyle = g1; x.fillRect(s0, s0, sq, sq);
    const g2 = x.createLinearGradient(0, s0, 0, s0 + sq); g2.addColorStop(0, 'rgba(0,0,0,0)'); g2.addColorStop(1, '#000'); x.fillStyle = g2; x.fillRect(s0, s0, sq, sq);
    const a = hh * Math.PI / 180; const kx = R + Math.cos(a) * (R - ring / 2), ky = R + Math.sin(a) * (R - ring / 2);
    x.lineWidth = 3; x.strokeStyle = '#fff'; x.beginPath(); x.arc(kx, ky, ring / 2 - 1, 0, 7); x.stroke();
    const px = s0 + ss * sq, py = s0 + (1 - vv) * sq; x.strokeStyle = vv > 0.5 ? '#000' : '#fff'; x.lineWidth = 2; x.beginPath(); x.arc(px, py, 8, 0, 7); x.stroke();
    const c = hsv2hex(hh, ss, vv); prev.style.background = c; if (document.activeElement !== hex) hex.value = c;
  };
  let drag = 0;
  const at = (e, start) => {
    const r = cv.getBoundingClientRect(); const px = e.clientX - r.left, py = e.clientY - r.top; const d = Math.hypot(px - R, py - R);
    if (start) drag = d > ri - 4 ? 1 : (px >= s0 - 6 && px <= s0 + sq + 6 && py >= s0 - 6 && py <= s0 + sq + 6) ? 2 : 0;
    if (drag === 1) hh = (Math.atan2(py - R, px - R) * 180 / Math.PI + 360) % 360;
    else if (drag === 2) { ss = Math.max(0, Math.min(1, (px - s0) / sq)); vv = Math.max(0, Math.min(1, 1 - (py - s0) / sq)); }
    draw(); onChange(hsv2hex(hh, ss, vv), false);
  };
  cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); at(e, true); });
  cv.addEventListener('pointermove', (e) => { if (drag) at(e, false); });
  cv.addEventListener('pointerup', () => { drag = 0; });
  hex.addEventListener('input', () => { if (/^#[0-9a-f]{6}$/i.test(hex.value)) { [hh, ss, vv] = hex2hsv(hex.value); draw(); onChange(hex.value.toLowerCase(), false); } });
  const grid = h('div', { class: 'cgrid' }, ...SWATCHES.map((c) => h('button', { class: 'sw-c', style: { background: c }, onclick: () => { [hh, ss, vv] = hex2hsv(c); draw(); onChange(c, false); } })));
  const d = dialog(null, [h('div', { class: 'cphead' }, h('button', { class: 'ib', onclick: () => { onChange(init, true); d.remove(); } }, ic('close')), prev, hex, h('button', { class: 'ib', onclick: () => { onChange(hsv2hex(hh, ss, vv), true); d.remove(); } }, ic('check'))), h('div', { style: { display: 'flex', justifyContent: 'center', margin: '8px 0' } }, cv), grid], { dismissable: false });
  d.querySelector('.dialog').classList.add('cdialog');
  draw();
}

/** Full-screen text editor (new text when Ly is null). Select part of the text and tap a colour to colour only that part. */
function editText(Ly) {
  const ta = h('textarea', { class: 'tedit', dir: 'auto', placeholder: t('Type your text…', 'اكتب نصك…') }); ta.value = Ly ? Ly.text : '';
  if (Ly) { ta.style.fontFamily = fontFamily(Ly.font); ta.style.color = Ly.color; }
  let color = Ly ? Ly.color : '#ffffff'; let spans = Ly?.spans ? clone(Ly.spans) : []; let prev = ta.value;
  const pv = h('div', { class: 'tprev', dir: 'auto' });
  const paint = () => {
    pv.replaceChildren(); const v = ta.value; if (!spans.length) { pv.style.display = 'none'; return; } pv.style.display = '';
    pv.style.fontFamily = ta.style.fontFamily; let i = 0;
    const cuts = [...new Set([0, v.length, ...spans.flatMap((s) => [s.s, s.e])])].filter((q) => q >= 0 && q <= v.length).sort((p, q) => p - q);
    for (let k = 0; k < cuts.length - 1; k++) { const a = cuts[k], b = cuts[k + 1]; const sp = [...spans].reverse().find((s) => s.s <= a && s.e >= b); pv.append(h('span', { style: { color: sp ? sp.color : color } }, v.slice(a, b))); i = b; }
  };
  // keep coloured ranges attached to their characters while typing
  ta.addEventListener('input', () => {
    const v = ta.value; let pre = 0; while (pre < prev.length && pre < v.length && prev[pre] === v[pre]) pre++;
    let suf = 0; while (suf < prev.length - pre && suf < v.length - pre && prev[prev.length - 1 - suf] === v[v.length - 1 - suf]) suf++;
    const delEnd = prev.length - suf, d = v.length - prev.length;
    spans = spans.map((s) => ({ ...s, s: s.s >= delEnd ? s.s + d : Math.min(s.s, pre), e: s.e >= delEnd ? s.e + d : Math.min(s.e, pre + Math.max(0, v.length - suf - pre)) })).filter((s) => s.e > s.s);
    prev = v; paint();
  });
  const setColor = (c) => {
    const a = ta.selectionStart, b = ta.selectionEnd;
    if (b > a) { spans = spans.filter((s) => !(s.s >= a && s.e <= b)); spans.push({ s: a, e: b, color: c }); toast(t('Colour applied to the selection', 'تم تلوين الجزء المحدد')); }
    else { color = c; ta.style.color = c; spans = []; }
    paint(); ta.focus(); ta.setSelectionRange(a, b);
  };
  const sws = h('div', { class: 'colors', style: { justifyContent: 'center' } },
    h('button', { class: 'sw-c wheel', onmousedown: (e) => e.preventDefault(), onclick: () => { const a = ta.selectionStart, b = ta.selectionEnd; colorPicker(color, (c, e) => { if (e) { ta.focus(); ta.setSelectionRange(a, b); setColor(c); } }); } }),
    ...SWATCHES.slice(0, 16).map((c) => h('button', { class: 'sw-c', style: { background: c }, onpointerdown: (e) => e.preventDefault(), onclick: () => setColor(c) })));
  const done = () => {
    const v = ta.value.trim() ? ta.value : ''; ov.remove();
    if (!Ly) { if (!v) return; const L = newText(v); L.color = color; L.spans = spans.length ? spans : null; L.font = /[؀-ۿ]/.test(v) ? 'cairo' : 'montserrat'; loadFont(L.font).then(() => updLayer()); addLayer(L); S.ltab = 'font'; renderTabs(); refreshPanel(); }
    else { if (!v) { deleteLayer(Ly.id); return; } Ly.text = v; Ly.color = color; Ly.spans = spans.length ? spans : null; updLayer(true); refreshPanel(); }
  };
  const ov = h('div', { class: 'tover' },
    h('div', { class: 'tbar' }, h('button', { class: 'ib', onclick: () => ov.remove() }, ic('close')), h('div', { class: 'sp' }), h('button', { class: 'ib', onclick: done }, ic('check'))),
    ta, pv, h('div', { class: 'thint' }, t('Tip: select a word or a letter, then tap a colour to colour only that part.', 'نصيحة: حدّد كلمة أو حرفاً ثم اختر لوناً لتلوين هذا الجزء فقط.')), sws);
  document.body.append(ov); paint(); setTimeout(() => ta.focus(), 50);
}
function fontPanel(Ly) {
  const cat = S.fontCat || 'all'; const mine = Settings.get('myFonts') || [];
  const chips = h('div', { class: 'chips' },
    chip(t('All', 'الكل'), cat === 'all', () => { S.fontCat = 'all'; refreshPanel(); }), chip(t('Arabic', 'عربي'), cat === 'ar', () => { S.fontCat = 'ar'; refreshPanel(); }),
    chip(t('English', 'إنجليزي'), cat === 'en', () => { S.fontCat = 'en'; refreshPanel(); }), chip(t('My Fonts', 'خطوطي') + (mine.length ? ` (${mine.length})` : ''), cat === 'mine', () => { S.fontCat = 'mine'; refreshPanel(); }, 'star'),
    chip(t('Add font', 'إضافة خط'), false, () => importFont(Ly), 'upload'));
  const sample = /[؀-ۿ]/.test(Ly.text) ? Ly.text.slice(0, 10) : null;
  const list = cat === 'mine' ? mine.map((f) => [f.id, f.name, null, 'mine']) : FONTS.filter((f) => cat === 'all' || f[3] === cat || f[3] === 'all');
  const items = list.map(([id, name, , sc]) => {
    loadFont(id);
    const b = h('button', { class: 'fitem' + (Ly.font === id ? ' on' : ''), style: { fontFamily: fontFamily(id) }, onclick: async () => { await loadFont(id); Ly.font = id; updLayer(true); refreshPanel(); } }, sample || (sc === 'ar' ? 'أبجد' : 'Abc'), h('small', {}, name));
    if (sc === 'mine') b.append(h('i', { class: 'fdel', onclick: (e) => { e.stopPropagation(); ask(t('Delete this font?', 'حذف هذا الخط؟')).then((ok) => { if (!ok) return; Settings.set('myFonts', (Settings.get('myFonts') || []).filter((x) => x.id !== id)); refreshPanel(); }); } }, '×'));
    return b;
  });
  if (cat === 'mine' && !mine.length) items.push(h('div', { class: 'note' }, t('Import your own .ttf / .otf fonts — they are saved in My Fonts on this device.', 'استورد خطوطك ‎.ttf / .otf — تُحفظ في «خطوطي» على هذا الجهاز.')));
  return [chips, h('div', { class: 'fonts' }, ...items)];
}
function importFont(Ly) {
  const i = h('input', { type: 'file', accept: '.ttf,.otf,.woff,.woff2,font/ttf,font/otf,application/x-font-ttf,application/octet-stream', style: { display: 'none' } });
  i.onchange = async () => {
    const f = i.files[0]; i.remove(); if (!f) return;
    try {
      const id = 'u' + uid(); const name = f.name.replace(/\.(ttf|otf|woff2?)$/i, '');
      await addUserFont(id, name, await f.arrayBuffer());
      await Store.putBlob('font_' + id, f);
      Settings.set('myFonts', [...(Settings.get('myFonts') || []), { id, name }]);
      if (Ly) { Ly.font = id; updLayer(true); }
      S.fontCat = 'mine'; refreshPanel(); toast(t('Font added to My Fonts', 'تمت إضافة الخط إلى خطوطي'));
    } catch (e) { toast(t('This font file could not be read', 'تعذرت قراءة ملف الخط')); }
  };
  document.body.append(i); i.click();
}
function shadowPanel(Ly) {
  const sh = Ly.shadow;
  return [toggle(t('Shadow', 'الظل'), sh.on, (on) => { sh.on = on; updLayer(true); refreshPanel(); }),
    sh.on ? [colorRow(() => sh.color, (c, e) => { sh.color = c; updLayer(e); }), lsl(t('Blur', 'التمويه'), sh, 'blur', 0, 100), lsl(t('Distance', 'المسافة'), sh, 'dist', 0, 100), lsl(t('Angle', 'الزاوية'), sh, 'angle', 0, 360, { zero: 45, fmtv: (v) => Math.round(v) + '°' }), lsl(t('Opacity', 'الشفافية'), sh, 'opacity', 0, 100, { zero: 60 })] : null];
}
function arrangePanel(Ly) {
  return [h('div', { class: 'chips' },
    chip(t('Duplicate', 'تكرار'), false, () => { const c = JSON.parse(JSON.stringify(Ly)); c.id = uid(); c.x = Math.min(0.95, c.x + 0.04); c.y = Math.min(0.95, c.y + 0.04); addLayer(c); }, 'dup'),
    chip(t('Flip H', 'قلب أفقي'), Ly.flipX, () => { Ly.flipX = !Ly.flipX; updLayer(true); refreshPanel(); }, 'flip'),
    chip(t('Flip V', 'قلب عمودي'), Ly.flipY, () => { Ly.flipY = !Ly.flipY; updLayer(true); refreshPanel(); }, 'flip'),
    chip(t('Front', 'للأمام'), false, () => moveLayer(Ly, 1), 'front'), chip(t('Back', 'للخلف'), false, () => moveLayer(Ly, -1), 'backward'),
    chip(t('Center', 'توسيط'), false, () => { Ly.x = 0.5; Ly.y = 0.5; updLayer(true); }, 'align'),
    chip(Ly.locked ? t('Unlock', 'فتح') : t('Lock', 'قفل'), Ly.locked, () => { Ly.locked = !Ly.locked; commit(); refreshPanel(); drawOverlay(); }, Ly.locked ? 'lock' : 'unlock'),
    chip(t('Delete', 'حذف'), false, () => deleteLayer(Ly.id), 'trash')),
    lsl(t('Rotate', 'تدوير'), Ly, 'rot', -180, 180, { fmtv: (v) => Math.round(v) + '°' })];
}
function blendPanel(Ly) { return [h('div', { class: 'chips wrap' }, ...BLENDS.map(([id, en, ar]) => chip(t(en, ar), (Ly.blend || 'source-over') === id, () => { Ly.blend = id; updLayer(true); refreshPanel(); })))]; }
function sizePanel(Ly) {
  const pct = (v) => Math.round(v * 100) + '%';
  const reset = chip(t('Reset stretch', 'إلغاء المط'), false, () => { delete Ly.sx; delete Ly.sy; updLayer(true); refreshPanel(); }, 'reset');
  if (Ly.type === 'text') return [lsl(t('Font size', 'حجم الخط'), Ly, 'fs', 0.01, 0.6, { dec: 3, zero: 0.09, fmtv: (v) => Math.round(v * 1000) / 10 + '' }),
    slider(t('Width', 'العرض'), '', 10, 400, { zero: 100, get: () => (Ly.sx || 1) * 100, set: (v, e) => { Ly.sx = v / 100; updLayer(e); }, fmtv: (v) => Math.round(v) + '%' }),
    slider(t('Height', 'الارتفاع'), '', 10, 400, { zero: 100, get: () => (Ly.sy || 1) * 100, set: (v, e) => { Ly.sy = v / 100; updLayer(e); }, fmtv: (v) => Math.round(v) + '%' }), h('div', { class: 'chips' }, reset)];
  if (Ly.type === 'image') return [lsl(t('Width', 'العرض'), Ly, 'w', 0.03, 2, { dec: 3, zero: 0.5, fmtv: pct }),
    slider(t('Height', 'الارتفاع'), '', 5, 500, { zero: 100, get: () => (Ly.sy || 1) * 100, set: (v, e) => { Ly.sy = v / 100; updLayer(e); }, fmtv: (v) => Math.round(v) + '%' }),
    lsl(t('Corner radius', 'تدوير الزوايا'), Ly, 'radius', 0, 100), h('div', { class: 'chips' }, reset)];
  return [lsl(t('Width', 'العرض'), Ly, 'w', 0.02, 2, { dec: 3, zero: 0.4, fmtv: (v) => Math.round(v * 100) + '%' }), lsl(t('Height', 'الارتفاع'), Ly, 'h', 0.02, 2, { dec: 3, zero: 0.4, fmtv: (v) => Math.round(v * 100) + '%' })];
}
function gradRow(o) {
  return [h('div', { class: 'chips' }, chip(t('Solid', 'لون'), !o.grad, () => { o.grad = null; updLayer(true); refreshPanel(); }), chip(t('Gradient', 'تدرج'), !!o.grad, () => { o.grad = o.grad || { c1: o.color, c2: '#ff3d71', angle: 0 }; updLayer(true); refreshPanel(); }, 'linear')),
    o.grad ? [h('div', { class: 'sec' }, t('Start', 'البداية')), colorRow(() => o.grad.c1, (c, e) => { o.grad.c1 = c; updLayer(e); }), h('div', { class: 'sec' }, t('End', 'النهاية')), colorRow(() => o.grad.c2, (c, e) => { o.grad.c2 = c; updLayer(e); }), lsl(t('Angle', 'الزاوية'), o.grad, 'angle', 0, 360, { fmtv: (v) => Math.round(v) + '°' })]
      : colorRow(() => o.color, (c, e) => { o.color = c; updLayer(e); })];
}

/** Per-layer eraser / restore brush (works on photos, text, stickers and shapes). */
function layerEraserPanel(Ly) {
  const m = S.lm;
  return [h('div', { class: 'chips' },
      chip(t('Erase', 'ممحاة'), m.erase, () => { m.erase = true; refreshPanel(); }, 'eraser'),
      chip(t('Restore', 'استعادة'), !m.erase, () => { m.erase = false; refreshPanel(); }, 'brush'),
      chip(t('Undo', 'تراجع'), false, () => { if (Ly.mask?.length) { Ly.mask = Ly.mask.slice(0, -1); updLayer(true); } }, 'undo'),
      chip(t('Clear', 'مسح'), false, () => { Ly.mask = []; updLayer(true); }, 'clear')),
    slider(t('Brush size', 'حجم الفرشاة'), '', 1, 100, { zero: 18, get: () => m.size, set: (v) => { m.size = v; drawOverlay(); } }),
    slider(t('Hardness', 'الصلابة'), '', 0, 100, { zero: 75, get: () => m.hard, set: (v) => { m.hard = v; } }),
    h('div', { class: 'note' }, t('Paint on the element to erase parts of it — Restore brings them back. Pinch with two fingers to zoom.', 'ارسم على العنصر لمسح أجزاء منه — «استعادة» يعيدها. قرّب بإصبعين للتكبير.'))];
}
function layerAdjustPanel(Ly) {
  const a = Ly.adj || (Ly.adj = { bright: 0, contrast: 0, sat: 0, hue: 0, temp: 0 });
  return [lsl(t('Brightness', 'السطوع'), a, 'bright', -100, 100), lsl(t('Contrast', 'التباين'), a, 'contrast', -100, 100), lsl(t('Saturation', 'التشبع'), a, 'sat', -100, 100),
    lsl(t('Warmth', 'الدفء'), a, 'temp', -100, 100), lsl(t('Hue', 'تدرج اللون'), a, 'hue', -180, 180, { fmtv: (v) => Math.round(v) + '°' }),
    h('div', { class: 'chips' }, chip(t('Reset', 'إعادة'), false, () => { Ly.adj = null; updLayer(true); refreshPanel(); }, 'reset'))];
}
function creativePanel() {
  const Ly = selLayer();
  if (Ly && Ly.type !== 'draw') {
    const tab = S.ltab;
    if (tab === 'eraser') return layerEraserPanel(Ly);
    if (tab === 'adjust') return layerAdjustPanel(Ly);
    if (tab === 'crop' && Ly.type === 'image') return [h('div', { class: 'chips' }, chip(t('No shape', 'بدون شكل'), !Ly.clipShape, () => { Ly.clipShape = null; updLayer(true); refreshPanel(); }, 'close')), shapeGrid((sh) => { Ly.clipShape = sh === 'line' || sh === 'arrow' ? Ly.clipShape : sh; updLayer(true); refreshPanel(); }, Ly.clipShape)];
    if (tab === 'arrange') return arrangePanel(Ly);
    if (tab === 'blend') return blendPanel(Ly);
    if (tab === 'shadow') return shadowPanel(Ly);
    if (tab === 'opacity') return [lsl(t('Opacity', 'الشفافية'), Ly, 'opacity', 0, 100, { zero: 100 })];
    if (tab === 'size') return sizePanel(Ly);
    if (Ly.type === 'text') {
      if (tab === 'font') return fontPanel(Ly);
      if (tab === 'color') return gradRow(Ly);
      if (tab === 'highlight') { const hl = Ly.highlight; return [toggle(t('Highlight', 'تظليل خلف النص'), hl.on, (on) => { hl.on = on; updLayer(true); refreshPanel(); }), hl.on ? [colorRow(() => hl.color, (c, e) => { hl.color = c; updLayer(e); }), lsl(t('Opacity', 'الشفافية'), hl, 'opacity', 0, 100, { zero: 80 }), lsl(t('Roundness', 'تدوير'), hl, 'radius', 0, 100, { zero: 30 })] : null]; }
      if (tab === 'stroke') { const st = Ly.stroke; return [toggle(t('Stroke', 'حدود النص'), st.on, (on) => { st.on = on; updLayer(true); refreshPanel(); }), st.on ? [colorRow(() => st.color, (c, e) => { st.color = c; updLayer(e); }), lsl(t('Width', 'السماكة'), st, 'width', 1, 100, { zero: 25 })] : null]; }
      if (tab === 'spacing') return [lsl(t('Letter spacing', 'تباعد الأحرف'), Ly, 'letter', -20, 100), lsl(t('Line spacing', 'تباعد الأسطر'), Ly, 'line', -50, 150)];
      if (tab === 'bend') return [lsl(t('Bend', 'الانحناء'), Ly, 'bend', -100, 100)];
      if (tab === 'format') return [h('div', { class: 'chips' },
        ...[['left', 'Left', 'يسار'], ['center', 'Center', 'وسط'], ['right', 'Right', 'يمين']].map(([a, en, ar]) => chip(t(en, ar), Ly.align === a, () => { Ly.align = a; updLayer(true); refreshPanel(); })),
        chip(t('Bold', 'عريض'), Ly.bold, () => { Ly.bold = !Ly.bold; updLayer(true); refreshPanel(); }, 'bold'), chip(t('Italic', 'مائل'), Ly.italic, () => { Ly.italic = !Ly.italic; updLayer(true); refreshPanel(); })),
        h('div', { class: 'chips' }, chip(t('Edit text', 'تعديل النص'), false, () => editText(Ly), 'text'))];
      return [h('div', { class: 'chips' }, chip(t('Edit text', 'تعديل النص'), false, () => editText(Ly), 'text')), h('div', { class: 'note' }, t('Drag to move · pinch or use the corner handle to resize and rotate · double-tap to edit.', 'اسحب للتحريك · قرّب بإصبعين أو استخدم المقبض للتكبير والتدوير · انقر مرتين للتعديل.'))];
    }
    if (Ly.type === 'image') {
      if (tab === 'cutout') return [h('div', { class: 'chips' }, chip(t('Remove background', 'إزالة الخلفية'), false, () => cutoutLayer(Ly), 'cut'), Ly.orig ? chip(t('Restore', 'استعادة'), false, () => { Ly.asset = Ly.orig; Ly.orig = null; updLayer(true); refreshPanel(); }, 'restore') : null), h('div', { class: 'note' }, t('Cuts the person / subject out of this photo, on the device.', 'يقص الشخص أو العنصر من هذه الصورة على الجهاز.'))];
      if (tab === 'border') { const b = Ly.border; return [toggle(t('Border', 'الإطار'), b.on, (on) => { b.on = on; updLayer(true); refreshPanel(); }), b.on ? [colorRow(() => b.color, (c, e) => { b.color = c; updLayer(e); }), lsl(t('Width', 'السماكة'), b, 'width', 1, 100, { zero: 10 })] : null, lsl(t('Corner radius', 'تدوير الزوايا'), Ly, 'radius', 0, 100)]; }
      return [h('div', { class: 'chips' }, chip(t('Replace photo', 'استبدال الصورة'), false, () => pickFile((f) => addPhotoLayer(f, Ly)), 'replace'))];
    }
    if (Ly.type === 'shape') {
      if (tab === 'color') return [toggle(t('Fill', 'تعبئة'), Ly.fillOn !== false, (on) => { Ly.fillOn = on; updLayer(true); refreshPanel(); }), gradRow(Ly)];
      if (tab === 'outline') { const o = Ly.outline; return [toggle(t('Outline', 'الحدود'), o.on, (on) => { o.on = on; updLayer(true); refreshPanel(); }), o.on ? [colorRow(() => o.color, (c, e) => { o.color = c; updLayer(e); }), lsl(t('Width', 'السماكة'), o, 'width', 1, 100, { zero: 10 })] : null]; }
      return [shapeGrid((sh) => { Ly.shape = sh; updLayer(true); refreshPanel(); }, Ly.shape)];
    }
  }
  switch (S.ctool) {
    case 'sticker': return stickerPanel();
    case 'emojis': {
      const cat = S.stCat || 'smileys';
      return [h('div', { class: 'chips' }, ...Object.keys(STICKERS).map((k) => chip({ smileys: '😀', love: '❤️', nature: '🌸', fun: '🎉', hands: '👍', symbols: '✔️' }[k], cat === k, () => { S.stCat = k; refreshPanel(); }))),
        h('div', { class: 'stickers' }, ...STICKERS[cat].map((e) => h('button', { onclick: () => { const L = newText(e); Object.assign(L, { font: 'emoji', fs: 0.2 }); addLayer(L); S.ltab = 'size'; renderTabs(); refreshPanel(); } }, e)))];
    }
    case 'shapes': return [shapeGrid((sh) => { const L = newShape(sh); if (sh === 'line') L.h = 0.06; if (sh === 'arrow') L.h = 0.25; addLayer(L); S.ltab = 'color'; renderTabs(); refreshPanel(); })];
    case 'clone': {
      const c = S.cc;
      return [h('div', { class: 'chips' },
          chip(t('Set source', 'تحديد المصدر'), c.setting, () => { c.setting = true; toast(t('Tap the photo where to copy from', 'انقر على المكان الذي تريد النسخ منه')); renderTabs(); refreshPanel(); }, 'pick'),
          chip(t('Undo stroke', 'تراجع خط'), false, () => { S.params.clone.pop(); requestRender(); commit(); }, 'undo'),
          chip(t('Clear', 'مسح'), false, () => { S.params.clone = []; requestRender(); commit(); }, 'clear')),
        slider(t('Brush size', 'حجم الفرشاة'), '', 2, 100, { zero: 22, get: () => c.size, set: (v) => { c.size = v; drawOverlay(); } }),
        slider(t('Hardness', 'الصلابة'), '', 0, 100, { zero: 60, get: () => c.hard, set: (v) => { c.hard = v; } }),
        h('div', { class: 'note' }, c.src ? t('Paint to copy pixels from the blue target. Tap “Set source” to pick another place.', 'ارسم لنسخ البكسلات من الهدف الأزرق. اضغط «تحديد المصدر» لاختيار مكان آخر.') : t('Tap the photo to choose what to copy from.', 'انقر على الصورة لاختيار مصدر النسخ.'))];
    }
    case 'draw': {
      const d = S.dcfg; const tab = S.dtab || (d.erase ? 'eraser' : 'brush'); const Ld = selLayer()?.type === 'draw' ? selLayer() : null;
      if (tab === 'brush') return [h('div', { class: 'brushes' }, ...BRUSHES.map(([id, en, ar]) => {
          const c = h('canvas', { width: 132, height: 56 }); const x = c.getContext('2d');
          const pts = []; for (let i = 0; i <= 20; i++) pts.push(0.08 + i / 20 * 0.84, 0.5 + Math.sin(i / 20 * Math.PI * 2) * 0.22);
          if (id === 'mosaic') { for (let i = 0; i < 12; i++) for (let j = 0; j < 5; j++) { x.fillStyle = `hsl(${(i * 30 + j * 20) % 360},55%,${45 + (i + j) % 3 * 10}%)`; x.fillRect(i * 11, j * 11, 11, 11); } x.globalCompositeOperation = 'destination-in'; strokeBrushPreview(x, { pts, size: 0.16, color: '#fff', brush: 'pen', hard: 100 }); }
          else strokeBrushPreview(x, { pts, size: id === 'spray' ? 0.07 : 0.1, color: d.color === '#000000' ? '#ffffff' : d.color, brush: id, hard: 90 });
          return h('button', { class: 'bitem' + (d.brush === id && !d.erase ? ' on' : ''), onclick: () => { d.brush = id; d.erase = false; if (id === 'highlighter' && d.opacity > 80) d.opacity = 100; refreshPanel(); } }, c, h('small', {}, t(en, ar)));
        })), lsl(t('Size', 'الحجم'), d, 'size', 1, 100, { zero: 12, after: () => drawOverlay() })];
      if (tab === 'dlayers') return [h('div', { class: 'chips' }, chip(t('New drawing layer', 'طبقة رسم جديدة'), false, () => { const L = newDraw(); S.params.layers.push(L); S.sel = L.id; commit(); refreshPanel(); renderLayersPanel(); }, 'plus'),
          Ld ? chip(t('Delete layer', 'حذف الطبقة'), false, () => { S.params.layers = S.params.layers.filter((l) => l !== Ld); S.sel = null; commit(); drawLayersPreview(); refreshPanel(); renderLayersPanel(); }, 'trash') : null),
        Ld ? lsl(t('Layer opacity', 'شفافية الطبقة'), Ld, 'opacity', 0, 100, { zero: 100 }) : h('div', { class: 'note' }, t('Select a drawing layer on the right.', 'اختر طبقة رسم من اليمين.')),
        Ld ? blendPanel(Ld) : null];
      const acts = h('div', { class: 'chips' },
        chip(t('Undo stroke', 'تراجع خط'), false, () => { if (Ld?.strokes.length) { Ld.strokes.pop(); updLayer(true); } }, 'undo'),
        chip(t('Clear', 'مسح'), false, () => { if (Ld) { Ld.strokes = []; updLayer(true); } }, 'clear'),
        chip(t('New layer', 'طبقة جديدة'), false, () => { const L = newDraw(); S.params.layers.push(L); S.sel = L.id; commit(); refreshPanel(); renderLayersPanel(); }, 'plus'));
      if (tab === 'color') return [colorRow(() => d.color, (c) => { d.color = c; d.erase = false; }), acts];
      if (tab === 'eraser') return [lsl(t('Eraser size', 'حجم الممحاة'), d, 'size', 1, 100, { zero: 12, after: () => drawOverlay() }), lsl(t('Hardness', 'الصلابة'), d, 'hard', 0, 100, { zero: 85, after: () => {} }), acts];
      return [lsl(t('Size', 'الحجم'), d, 'size', 1, 100, { zero: 12, after: () => drawOverlay() }), lsl(t('Opacity', 'الشفافية'), d, 'opacity', 1, 100, { zero: 100, after: () => {} }), lsl(t('Hardness', 'الصلابة'), d, 'hard', 0, 100, { zero: 85, after: () => {} }), acts];
    }
    case 'canvas': {
      const cv = S.params.canvas; const tab = S.ctab || 'ratio'; const upd = (e) => { requestRender(); if (e) commit(); };
      if (tab === 'bgcolor') return [colorRow(() => (cv.bg === 'color' ? cv.color : null), (c, e) => { Object.assign(cv, { bg: 'color', color: c, ratio: cv.ratio || 1 }); upd(e); })];
      if (tab === 'bg') return [h('div', { class: 'chips' }, chip(t('Blur', 'تمويه'), cv.bg === 'blur', () => { Object.assign(cv, { bg: 'blur', ratio: cv.ratio || 1 }); upd(true); refreshPanel(); }, 'drop'), chip(t('Color', 'لون'), cv.bg === 'color', () => { Object.assign(cv, { bg: 'color', ratio: cv.ratio || 1 }); upd(true); refreshPanel(); }, 'palette'), chip(t('Image', 'صورة'), cv.bg === 'image', () => { S.ctab = 'bgimage'; renderTabs(); pickFile(async (f) => { const key = 'asset_' + uid(); await Store.putBlob(key, f); S.session.blobs.push(key); S.assets.set(key, await loadImage(f)); Object.assign(cv, { bg: 'image', asset: key, ratio: cv.ratio || 1 }); upd(true); refreshPanel(); }); }, 'gallery'))];
      if (tab === 'frame') return [lsl(t('Photo size', 'حجم الصورة'), cv, 'scale', 30, 100, { zero: 100, after: (e) => upd(e), fmtv: (v) => v + '%' }), lsl(t('Corner radius', 'تدوير الزوايا'), cv, 'radius', 0, 100, { after: (e) => upd(e) })];
      if (tab === 'bgimage') return [h('div', { class: 'chips' }, chip(t('Choose image', 'اختر صورة'), false, () => pickFile(async (f) => { const key = 'asset_' + uid(); await Store.putBlob(key, f); S.session.blobs.push(key); S.assets.set(key, await loadImage(f)); Object.assign(cv, { bg: 'image', asset: key, ratio: cv.ratio || 1 }); upd(true); refreshPanel(); }), 'gallery'))];
      return [h('div', { class: 'chips wrap' }, ...RATIOS.map(([r, en, ar]) => chip(t(en, ar), Math.abs((cv.ratio || 0) - r) < 1e-3, () => { cv.ratio = r; upd(true); refreshPanel(); }, r ? 'ratio' : 'gallery'))), h('div', { class: 'note' }, t('Fits the whole photo on a new canvas — then pick a blur, colour or image background.', 'يضع الصورة كاملة على إطار جديد — ثم اختر خلفية مموهة أو لوناً أو صورة.'))];
    }
    case 'warp': {
      const w = S.wcfg;
      return [lsl(t('Brush size', 'حجم الفرشاة'), w, 'size', 5, 100, { zero: 35, after: () => drawOverlay() }), lsl(t('Strength', 'القوة'), w, 'k', 5, 100, { zero: 50, after: () => {} }),
        h('div', { class: 'chips' }, chip(t('Undo stroke', 'تراجع خط'), false, () => { S.params.warp.pop(); requestRender(); commit(); }, 'undo'), chip(t('Reset', 'إعادة'), false, () => { S.params.warp = []; requestRender(); commit(); }, 'reset'))];
    }
    case 'tools': return [h('div', { class: 'tgrid' },
      card('bgfill', t('Background', 'الخلفية'), t('White · transparent · color', 'أبيض · شفاف · لون'), () => backgroundMaker()),
      card('clone', t('Clone', 'استنساخ'), t('Copy pixels', 'نسخ البكسلات'), () => selectCTool('clone')),
      card('mosaic', t('Mosaic pen', 'قلم موزاييك'), t('Pixelate areas', 'تشويش المناطق'), () => { S.dcfg.brush = 'mosaic'; S.dcfg.erase = false; S.dcfg.size = Math.max(S.dcfg.size, 20); selectCTool('draw'); }),
      card('highlight', t('Highlighter', 'هايلايتر'), t('Marker pen', 'قلم تمييز'), () => { S.dcfg.brush = 'highlighter'; S.dcfg.erase = false; if (S.dcfg.color === '#ffffff') S.dcfg.color = '#ffea00'; selectCTool('draw'); }),
      card('neon', t('Neon', 'نيون'), t('Glow pen', 'قلم مضيء'), () => { S.dcfg.brush = 'neon'; S.dcfg.erase = false; if (S.dcfg.color === '#ffffff') S.dcfg.color = '#00e5ff'; selectCTool('draw'); }),
      card('warp', t('Warp', 'تشويه'), t('Reshape', 'إعادة تشكيل'), () => selectCTool('warp')),
      card('canvas', t('Resize canvas', 'تغيير الإطار'), t('Ratio & background', 'النسبة والخلفية'), () => selectCTool('canvas')),
      card('sticker', t('Emoji', 'إيموجي'), t('Text emoji', 'إيموجي نصي'), () => selectCTool('emojis')),
      card('upload', t('Import preset', 'استيراد إعداد'), t('DNG / XMP', 'DNG / XMP'), () => importPreset()))];
  }
  return [h('div', { class: 'note' }, t('Add text, photos, stickers, shapes or drawings. Tap a layer to select it; drag to move, pinch to resize and rotate.', 'أضف نصاً أو صوراً أو ملصقات أو أشكالاً أو رسماً. انقر على الطبقة لتحديدها، واسحب للتحريك، وقرّب بإصبعين للتكبير والتدوير.'))];
}
const strokeBrushPreview = (x, st) => strokeBrush(x, st, x.canvas.width, x.canvas.height);

// ---------- online stickers (Microsoft Fluent Emoji 3D, MIT licence — transparent PNGs)
const STICKER_BASE = 'https://raw.githubusercontent.com/microsoft/fluentui-emoji/main/assets/';
const stickerUrl = (path) => STICKER_BASE + path.split('/').map(encodeURIComponent).join('/');
const ST_GROUPS = [['popular', '🔥', 'Popular', 'الأكثر استخداماً'], ['recent', '🕘', 'Recent', 'الأخيرة'], ['smileys', '😀', 'Smileys', 'وجوه'], ['people', '🧑', 'People', 'أشخاص'], ['nature', '🌸', 'Nature', 'طبيعة'], ['food', '🍔', 'Food', 'طعام'], ['activities', '⚽', 'Activities', 'أنشطة'], ['travel', '✈️', 'Travel', 'سفر'], ['objects', '💡', 'Objects', 'أشياء'], ['symbols', '❤️', 'Symbols', 'رموز'], ['flags', '🏁', 'Flags', 'أعلام'], ['emoji', '🙂', 'Emoji text', 'إيموجي نصي']];
const ST_POPULAR = ['Red heart', 'Fire', 'Sparkles', 'Crown', 'Star-struck', 'Smiling face with heart-eyes', 'Face with tears of joy', 'Smiling face with sunglasses', 'Party popper', 'Hundred points', 'Glowing star', 'Butterfly', 'Rose', 'Cherry blossom', 'Rainbow', 'Crescent moon', 'Gem stone', 'Trophy', 'Balloon', 'Wrapped gift', 'Birthday cake', 'Camera with flash', 'Thumbs up', 'Folded hands', 'Clapping hands', 'Victory hand', 'Heart hands', 'Flexed biceps', 'Kiss mark', 'Two hearts', 'Sparkling heart', 'Collision', 'High voltage', 'Musical notes', 'Rocket', 'Sun', 'Cloud', 'Snowflake', 'Four leaf clover', 'Sunflower', 'Hot beverage', 'Pizza', 'Doughnut', 'Ghost', 'Alien', 'Robot', 'Unicorn', 'Panda', 'Cat face', 'Dog face', 'Kaaba', 'Mosque', 'Star and crescent', 'Lantern', 'Money bag', 'Light bulb', 'Pushpin', 'Speech balloon', 'Check mark button', 'Cross mark'];
const AR_KEYS = { 'قلب': 'heart', 'حب': 'heart love', 'نار': 'fire', 'تاج': 'crown', 'نجمة': 'star', 'نجوم': 'star', 'ورد': 'rose flower', 'وردة': 'rose flower', 'زهرة': 'flower blossom', 'ضحك': 'joy laugh', 'ضحكة': 'joy laugh', 'وجه': 'face', 'ابتسامة': 'smile smiling', 'حزين': 'sad cry', 'بكاء': 'cry', 'غضب': 'angry', 'قط': 'cat', 'قطة': 'cat', 'كلب': 'dog', 'حيوان': 'animal', 'طائر': 'bird', 'فراشة': 'butterfly', 'سمكة': 'fish', 'شمس': 'sun', 'قمر': 'moon', 'هلال': 'crescent', 'سحابة': 'cloud', 'مطر': 'rain', 'ثلج': 'snow', 'بحر': 'water wave', 'شجرة': 'tree', 'طعام': 'food', 'اكل': 'food', 'أكل': 'food', 'بيتزا': 'pizza', 'برجر': 'burger', 'قهوة': 'coffee hot beverage', 'شاي': 'tea', 'كيك': 'cake', 'كعكة': 'cake', 'حلوى': 'candy', 'فاكهة': 'fruit', 'تفاح': 'apple', 'موز': 'banana', 'عيد': 'party gift', 'ميلاد': 'birthday cake', 'هدية': 'gift', 'بالون': 'balloon', 'حفلة': 'party', 'رياضة': 'sport ball', 'كرة': 'ball', 'سيارة': 'car', 'طائرة': 'airplane', 'صاروخ': 'rocket', 'بيت': 'house', 'منزل': 'house', 'مسجد': 'mosque', 'كعبة': 'kaaba', 'رمضان': 'crescent lantern moon', 'فانوس': 'lantern', 'مال': 'money', 'فلوس': 'money', 'ذهب': 'gold', 'جوهرة': 'gem', 'ماسة': 'gem diamond', 'كاميرا': 'camera', 'هاتف': 'phone', 'موسيقى': 'music', 'يد': 'hand', 'إبهام': 'thumbs', 'تصفيق': 'clapping', 'دعاء': 'folded hands', 'قوة': 'flexed biceps', 'قبلة': 'kiss', 'علم': 'flag', 'صح': 'check', 'خطأ': 'cross', 'سؤال': 'question', 'ساعة': 'clock', 'كتاب': 'book', 'قلم': 'pencil', 'شبح': 'ghost', 'روبوت': 'robot', 'فضائي': 'alien', 'برق': 'lightning voltage', 'لمعة': 'sparkles', 'بريق': 'sparkles', 'كأس': 'trophy', 'ميدالية': 'medal', 'نظارة': 'sunglasses glasses', 'رجل': 'man', 'امرأة': 'woman', 'طفل': 'baby child', 'عائلة': 'family', 'نوم': 'sleep', 'مرض': 'sick', 'خوف': 'fear scream', 'تفكير': 'thinking', 'سر': 'shush', 'ماء': 'water droplet', 'زجاجة': 'bottle', 'جبل': 'mountain', 'صحراء': 'desert', 'جمل': 'camel', 'حصان': 'horse', 'أسد': 'lion', 'نمر': 'tiger', 'دب': 'bear', 'باندا': 'panda', 'يونيكورن': 'unicorn', 'قرد': 'monkey' };
let stickerIdx = null;
async function loadStickerIndex() {
  if (stickerIdx) return stickerIdx;
  try { const r = await fetch(new URL('data/stickers.json', document.baseURI)); stickerIdx = await r.json(); } catch { stickerIdx = []; }
  return stickerIdx;
}
function searchStickers(q) {
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean).map((w) => AR_KEYS[w] || AR_KEYS[w.replace(/^ال/, '')] || w);
  if (!words.length) return [];
  const terms = words.join(' ').split(/\s+/);
  return stickerIdx.filter((e) => terms.every((tm) => e[1].includes(tm)) || words.every((w) => w.split(' ').some((tm) => e[1].includes(tm)))).slice(0, 150);
}
function stickerPanel() {
  const cat = S.stGroup || 'popular';
  if (!stickerIdx) { loadStickerIndex().then(() => refreshPanel()); return [h('div', { class: 'note' }, t('Loading stickers…', 'جارٍ تحميل الملصقات…'))]; }
  const inp = h('input', { class: 'field ssearch', type: 'search', placeholder: t('Search stickers (e.g. heart, قلب, fire)…', 'ابحث عن ملصق (مثل قلب، نار، تاج)…'), value: S.stQuery || '', dir: 'auto' });
  let tmr = null;
  inp.addEventListener('input', () => { clearTimeout(tmr); tmr = setTimeout(() => { S.stQuery = inp.value; const g = panelEl.querySelector('.sgrid'); if (g) g.replaceWith(grid()); }, 250); });
  const grid = () => {
    let list;
    if (S.stQuery?.trim()) list = searchStickers(S.stQuery);
    else if (cat === 'popular') list = ST_POPULAR.map((n) => stickerIdx.find((e) => e[0].startsWith(n + '/'))).filter(Boolean);
    else if (cat === 'recent') list = (Settings.get('recentStickers') || []).map((pth) => stickerIdx.find((e) => e[0] === pth)).filter(Boolean);
    else list = stickerIdx.filter((e) => e[2] === cat).slice(0, 400);
    if (cat === 'emoji' && !S.stQuery?.trim()) return h('div', { class: 'stickers sgrid' }, ...Object.values(STICKERS).flat().map((e) => h('button', { onclick: () => { const L = newText(e); Object.assign(L, { font: 'emoji', fs: 0.2 }); addLayer(L); S.ltab = 'size'; renderTabs(); refreshPanel(); } }, e)));
    if (!list.length) return h('div', { class: 'note sgrid' }, S.stQuery ? t('No stickers found — try another word.', 'لا توجد نتائج — جرّب كلمة أخرى.') : t('Stickers you add will appear here.', 'ستظهر هنا الملصقات التي تضيفها.'));
    return h('div', { class: 'sgrid' }, ...list.map((e) => h('button', { class: 'sitem', title: e[0].split('/')[0], onclick: (ev) => addSticker(e, ev.currentTarget) }, h('img', { src: stickerUrl(e[0]), loading: 'lazy', alt: e[3] || '', onerror: (ev) => { ev.target.replaceWith(h('span', {}, e[3] || '?')); } }))));
  };
  return [h('div', { class: 'srow' }, ic('search'), inp),
    h('div', { class: 'chips' }, ...ST_GROUPS.map(([id, em, en, ar]) => chip(em + ' ' + t(en, ar), cat === id && !S.stQuery?.trim(), () => { S.stGroup = id; S.stQuery = ''; refreshPanel(); }))),
    grid(), h('div', { class: 'note' }, t('3D stickers by Microsoft Fluent Emoji (MIT). Internet needed the first time; after that they work offline.', 'ملصقات ثلاثية الأبعاد من Microsoft Fluent Emoji (رخصة MIT). تحتاج إنترنت أول مرة ثم تعمل بدون إنترنت.'))];
}
async function addSticker(e, btn) {
  btn?.classList.add('busy');
  try {
    const r = await fetch(stickerUrl(e[0]), { mode: 'cors' }); if (!r.ok) throw new Error(r.status);
    const blob = await r.blob();
    await addPhotoLayer(new File([blob], 'sticker.png', { type: 'image/png' }), null, 0.32);
    Settings.set('recentStickers', [e[0], ...(Settings.get('recentStickers') || []).filter((x) => x !== e[0])].slice(0, 40));
  } catch (err) { toast(t('Could not download the sticker — check the internet connection', 'تعذر تنزيل الملصق — تحقق من الاتصال بالإنترنت')); }
  finally { btn?.classList.remove('busy'); }
}

// ---------- background maker: cut the subject out, then put it on white / transparent / colour / blur / image
async function backgroundMaker() {
  const opts = [['white', t('White', 'أبيض'), '#ffffff'], ['none', t('Transparent', 'شفاف'), null], ['color', t('Color…', 'لون…'), null], ['blur', t('Blurred original', 'الأصل مموه'), null], ['image', t('Image…', 'صورة…'), null], ['black', t('Black', 'أسود'), '#000000']];
  const d = dialog(t('Background', 'الخلفية'), h('div', { class: 'bgopts' }, ...opts.map(([id, label, col]) => h('button', { class: 'bgopt ' + id, onclick: () => { d.remove(); runBg(id, col); } }, h('i', { style: col ? { background: col } : {} }), label))), { el: h('div', { class: 'acts' }, h('button', { class: 'btn out', onclick: () => d.remove() }, t('Cancel', 'إلغاء'))) });
}
async function runBg(kind, col) {
  const pick = (cb) => (kind === 'color' ? colorPicker('#4dd2ff', (c, e) => { if (e) cb(c); }) : cb(col));
  const go = async (color, imgFile) => {
    const prevKey = S.srcKey; const hadCut = S.session.cutKey === S.srcKey;
    if (!hadCut) { const ok = await removeBackground(true); if (!ok) return; S.session.cutKey = S.srcKey; S.session.cutFrom = prevKey; }
    const c = S.engine.canvas; const cv = S.params.canvas;
    Object.assign(cv, { ratio: c.width / c.height, scale: 100, radius: 0, blur: false });
    if (kind === 'none') cv.bg = 'none';
    else if (kind === 'blur') { cv.bg = 'image'; cv.asset = S.session.cutFrom || prevKey; cv.blur = true; await ensureAssets(); }
    else if (kind === 'image') { const key = 'asset_' + uid(); await Store.putBlob(key, imgFile); S.session.blobs.push(key); S.assets.set(key, await loadImage(imgFile)); cv.bg = 'image'; cv.asset = key; }
    else { cv.bg = 'color'; cv.color = color; }
    requestRender(); commit(); refreshPanel();
    toast(kind === 'none' ? t('Transparent background — export as PNG to keep it', 'خلفية شفافة — صدّر بصيغة PNG للحفاظ عليها') : t('Background changed', 'تم تغيير الخلفية'));
  };
  if (kind === 'image') pickFile((f) => go(null, f)); else pick((c) => go(c));
}

// ---------- import a preset from a DNG / XMP / Lightroom file (crs: tags)
function importPreset() {
  const i = h('input', { type: 'file', accept: '.dng,.xmp,.xml,.lrtemplate,.jpg,.jpeg,image/*,application/octet-stream', style: { display: 'none' } });
  i.onchange = async () => {
    const f = i.files[0]; i.remove(); if (!f) return;
    try {
      const buf = new Uint8Array(await f.arrayBuffer()); let txt = '';
      for (let k = 0; k < buf.length; k += 65536) txt += String.fromCharCode.apply(null, buf.subarray(k, k + 65536));
      const st = txt.indexOf('<x:xmpmeta'); const en = txt.indexOf('</x:xmpmeta>', st);
      const xmp = st >= 0 ? txt.slice(st, en > 0 ? en + 12 : undefined) : txt;
      const np = xmpToParams(xmp); if (!np) throw new Error('none');
      const name = (xmp.match(/crs:Name[^>]*?(?:="([^"]+)"|>\s*<rdf:Alt>\s*<rdf:li[^>]*>([^<]+))/) || [])[1] || f.name.replace(/\.[^.]+$/, '');
      const keep = ['geometry', 'layers', 'canvas', 'heal', 'erase', 'warp', 'clone', 'masks'];
      for (const k of keep) np[k] = clone(S.params[k]);
      S.params = np; requestRender(); commit(); refreshPanel();
      const save = await ask(t(`Preset “${name}” applied. Save it to My presets?`, `تم تطبيق الإعداد «${name}». حفظه في «إعداداتي»؟`));
      if (save) { const list = JSON.parse(localStorage.getItem('lighta.presets') || '[]'); const pr = { id: 'u' + uid(), en: name, ar: name, params: clone(np) }; for (const k of keep) delete pr.params[k]; list.unshift(pr); localStorage.setItem('lighta.presets', JSON.stringify(list)); loadUserPresets(); refreshPanel(); }
    } catch (e) { toast(t('No Lightroom settings were found in this file', 'لم يتم العثور على إعدادات لايت روم في هذا الملف')); }
  };
  document.body.append(i); i.click();
}
/** Maps Adobe Camera Raw / Lightroom XMP settings to Light A params. */
function xmpToParams(x) {
  const get = (k) => { const m = x.match(new RegExp('crs:' + k + '="([^"]*)"')) || x.match(new RegExp('<crs:' + k + '>([^<]*)</crs:' + k + '>')); return m ? m[1] : null; };
  const num = (k, alt) => { let v = get(k); if (v == null && alt) v = get(alt); if (v == null) return null; const n = parseFloat(String(v).replace('+', '')); return isNaN(n) ? null : n; };
  const p = defaultParams(); let n = 0; const cl = (v, a = -100, b = 100) => Math.max(a, Math.min(b, v));
  const set = (o, k, v, f = (q) => q) => { if (v != null) { o[k] = f(v); n++; } };
  set(p.light, 'exposure', num('Exposure2012', 'Exposure'), (v) => cl(v, -5, 5));
  set(p.light, 'contrast', num('Contrast2012', 'Contrast'), cl); set(p.light, 'highlights', num('Highlights2012', 'HighlightRecovery'), (v) => cl(v));
  set(p.light, 'shadows', num('Shadows2012', 'FillLight'), cl); set(p.light, 'whites', num('Whites2012'), cl); set(p.light, 'blacks', num('Blacks2012', 'Shadows'), cl);
  const it = num('IncrementalTemperature'), ti = num('IncrementalTint'), tk = num('Temperature'), tt = num('Tint');
  if (it != null) set(p.color, 'temp', it, cl); else if (tk != null) set(p.color, 'temp', tk, (v) => cl((v - 5500) / 45));
  if (ti != null) set(p.color, 'tint', ti, cl); else if (tt != null) set(p.color, 'tint', tt, (v) => cl(v * 0.7));
  if (it != null || tk != null) p.color.wb = 'custom';
  set(p.color, 'vibrance', num('Vibrance'), cl); set(p.color, 'saturation', num('Saturation'), cl);
  if (/crs:ConvertToGrayscale="True"|<crs:ConvertToGrayscale>True/.test(x)) { p.color.bw = true; n++; }
  set(p.effects, 'clarity', num('Clarity2012', 'Clarity'), cl); set(p.effects, 'dehaze', num('Dehaze'), cl); set(p.effects, 'texture', num('Texture'), cl);
  set(p.effects, 'vigAmount', num('PostCropVignetteAmount'), cl); set(p.effects, 'vigMidpoint', num('PostCropVignetteMidpoint'), (v) => cl(v, 0, 100)); set(p.effects, 'vigFeather', num('PostCropVignetteFeather'), (v) => cl(v, 0, 100));
  set(p.effects, 'grainAmount', num('GrainAmount'), (v) => cl(v, 0, 100)); set(p.effects, 'grainSize', num('GrainSize'), (v) => cl(v, 0, 100));
  set(p.detail, 'sharpen', num('Sharpness'), (v) => cl(v / 1.5, 0, 100)); set(p.detail, 'noise', num('LuminanceSmoothing'), (v) => cl(v, 0, 100));
  const bands = ['Red', 'Orange', 'Yellow', 'Green', 'Aqua', 'Blue', 'Purple', 'Magenta'];
  bands.forEach((b, i) => { set(p.mix.hue, i, num('HueAdjustment' + b), cl); set(p.mix.sat, i, num('SaturationAdjustment' + b), cl); set(p.mix.lum, i, num('LuminanceAdjustment' + b), cl); });
  set(p.grading, 'shadowHue', num('ColorGradeShadowHue', 'SplitToningShadowHue'), (v) => cl(v, 0, 360)); set(p.grading, 'shadowSat', num('ColorGradeShadowSat', 'SplitToningShadowSaturation'), (v) => cl(v, 0, 100));
  set(p.grading, 'highHue', num('ColorGradeHighlightHue', 'SplitToningHighlightHue'), (v) => cl(v, 0, 360)); set(p.grading, 'highSat', num('ColorGradeHighlightSat', 'SplitToningHighlightSaturation'), (v) => cl(v, 0, 100));
  set(p.grading, 'midHue', num('ColorGradeMidtoneHue'), (v) => cl(v, 0, 360)); set(p.grading, 'midSat', num('ColorGradeMidtoneSat'), (v) => cl(v, 0, 100));
  set(p.grading, 'balance', num('SplitToningBalance', 'ColorGradeBalance'), cl); set(p.grading, 'blending', num('ColorGradeBlending'), (v) => cl(v, 0, 100));
  const curve = (k) => { const m = x.match(new RegExp('<crs:' + k + '>\\s*<rdf:Seq>([\\s\\S]*?)</rdf:Seq>')); if (!m) return null; const pts = [...m[1].matchAll(/<rdf:li>\s*([\d.]+)\s*,\s*([\d.]+)\s*<\/rdf:li>/g)].map((q) => [+q[1] / 255, +q[2] / 255]); return pts.length >= 2 && !(pts.length === 2 && pts[0][1] === 0 && pts[1][1] === 1) ? pts : null; };
  for (const [k, c] of [['ToneCurvePV2012', 'master'], ['ToneCurvePV2012Red', 'red'], ['ToneCurvePV2012Green', 'green'], ['ToneCurvePV2012Blue', 'blue']]) { const pts = curve(k); if (pts) { p.curves[c] = pts; n++; } }
  return n ? p : null;
}

function shapeGrid(onPick, cur) {
  return h('div', { class: 'shapes' }, ...SHAPES.map((sh) => {
    const c = h('canvas', { width: 88, height: 88 }); const x = c.getContext('2d'); x.translate(44, 44); x.fillStyle = '#c69cff'; x.fill(shapePath(x, sh, 60, sh === 'line' ? 8 : sh === 'arrow' ? 34 : 60), 'evenodd');
    return h('button', { class: cur === sh ? 'on' : '', onclick: () => onPick(sh) }, c);
  }));
}
async function cutoutLayer(Ly) {
  const b = busy(t('Removing background…', 'جارٍ إزالة الخلفية…'));
  try {
    const img = S.assets.get(Ly.asset); if (!img) throw new Error('no image');
    if (segFailed) throw new Error(t('Subject detection is not available here', 'كشف العنصر غير متاح هنا'));
    const sg = await getSegmenter();
    const c = h('canvas'); const k = Math.min(1, 2048 / Math.max(img.width, img.height)); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, c.width, c.height);
    const res = sg.segment(c); const bg = res.confidenceMasks[0]; const mw = bg.width, mh = bg.height, data = bg.getAsFloat32Array();
    const mc = h('canvas'); mc.width = mw; mc.height = mh; const mx = mc.getContext('2d'); const mid = mx.createImageData(mw, mh);
    for (let i = 0; i < mw * mh; i++) { mid.data[i * 4] = Math.round((1 - data[i]) * 255); mid.data[i * 4 + 3] = 255; }
    res.close?.(); mx.putImageData(mid, 0, 0);
    const up = h('canvas'); up.width = c.width; up.height = c.height; const ux = up.getContext('2d', { willReadFrequently: true }); ux.imageSmoothingQuality = 'high'; ux.drawImage(mc, 0, 0, c.width, c.height);
    const ud = ux.getImageData(0, 0, c.width, c.height).data; const a0 = new Float32Array(c.width * c.height); for (let i = 0; i < a0.length; i++) a0[i] = ud[i * 4] / 255;
    const pix = x.getImageData(0, 0, c.width, c.height); const ref = refineAlpha(pix.data, c.width, c.height, a0);
    for (let i = 0; i < ref.length; i++) pix.data[i * 4 + 3] = Math.round(pix.data[i * 4 + 3] * ref[i]); x.putImageData(pix, 0, 0);
    const blob = await new Promise((r) => c.toBlob(r, 'image/png'));
    const key = 'asset_' + uid(); await Store.putBlob(key, blob); S.session.blobs.push(key); S.assets.set(key, await loadImage(blob));
    Ly.orig = Ly.orig || Ly.asset; Ly.asset = key; updLayer(true); refreshPanel(); b.close();
  } catch (e) { segFailed = segFailed || false; b.close(); toast(e.message || String(e)); }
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
    return [h('div', { class: 'chips' }, chip(t('Import DNG / XMP', 'استيراد DNG / XMP'), false, () => importPreset(), 'upload'), ...PRESET_CATEGORIES.map((x) => chip(t(x.en, x.ar), x.id === cat, () => { S.presetCat = x.id; refreshPanel(); }))), list,
      S.preset ? slider(t('Amount', 'المقدار'), '', 0, 150, { zero: 100, get: () => S.presetAmt, set: (v, e) => { S.presetAmt = v; mixPreset(); if (e) commit(); } }) : null,
      S.preset ? h('div', { class: 'chips' }, chip(t('Remove preset', 'إزالة الإعداد'), false, () => { S.params = clone(S.presetBase); S.preset = null; S.presetBase = null; requestRender(); commit(); refreshPanel(); }, 'close')) : null];
  },
  remove() {
    const n = S.rm.strokes.length, done = S.params.erase.length + S.params.heal.length;
    return [h('div', { class: 'chips' },
        chip(t('Brush', 'فرشاة'), !S.rm.erase, () => { S.rm.erase = false; refreshPanel(); }, 'brush'),
        chip(t('Erase', 'ممحاة'), S.rm.erase, () => { S.rm.erase = true; refreshPanel(); }, 'erase'),
        h('button', { class: 'chip pri', disabled: !n, onclick: () => applyRemove() }, ic('auto'), t('Remove', 'إزالة'))),
      slider(t('Brush size', 'حجم الفرشاة'), '', 1, 100, { zero: 30, get: () => S.rm.size, set: (v) => { S.rm.size = v; } }),
      h('div', { class: 'chips' },
        chip(t('Clear selection', 'مسح التحديد'), false, () => { S.rm.strokes = []; drawOverlay(); refreshPanel(); }, 'clear'),
        chip(t('Undo removal', 'تراجع عن إزالة'), false, () => { if (S.params.erase.length) S.params.erase.pop(); else S.params.heal.pop(); requestRender(); commit(); refreshPanel(); }, 'undo'),
        chip(t('Clear all', 'مسح الكل') + (done ? ` (${done})` : ''), false, () => { S.params.erase = []; S.params.heal = []; requestRender(); commit(); refreshPanel(); }, 'trash')),
      h('div', { class: 'note' }, t('Paint over the object (red), then tap Remove — the area is rebuilt from its surroundings.', 'ارسم فوق العنصر (بالأحمر) ثم اضغط «إزالة» — تتم إعادة بناء المنطقة من محيطها.')),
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
      if (k === 'adjustments') { const o = S.params; S.params = defaultParams(); for (const kk of ['geometry', 'heal', 'layers', 'canvas', 'warp', 'erase']) S.params[kk] = o[kk]; requestRender(); commit(); }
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
  let geo = applyHeal(buildGeoCanvas(img, params.geometry, md), params.heal);
  if (params.erase?.length) geo = eraseStage(geo, params.erase, [], 900);
  if (params.clone?.length) geo = cloneStage(geo, params.clone, []);
  if (params.warp?.length) geo = applyWarp(geo, params.warp);
  const c = h('canvas'); const e = new Engine(c);
  e.setSource(geo); e.stats = S.engine?.stats;
  if (S.segCanvas) e.setSegmentation(S.segCanvas, S.hasSubject);
  e.render(params);
  const out = h('canvas'); out.width = c.width; out.height = c.height; out.getContext('2d').drawImage(c, 0, 0);
  e.gl.getExtension('WEBGL_lose_context')?.loseContext();
  return out;
}

/** Puts the rendered photo on its canvas (ratio / background) and draws the layers on top. */
async function composeFull(photo, params = S.params) {
  if (!params.layers?.length && !params.canvas?.ratio) return photo;
  await ensureAssets();
  let L = compLayout(photo.width, photo.height, params.canvas);
  const k = Math.min(1, Math.sqrt(16e6 / (L.W * L.H)));
  if (k < 1) L = { W: Math.round(L.W * k), H: Math.round(L.H * k), x: L.x * k, y: L.y * k, w: L.w * k, h: L.h * k };
  const out = h('canvas'); out.width = L.W; out.height = L.H; const x = out.getContext('2d');
  drawBackground(x, L, params.canvas, photo, S.assets);
  drawPhoto(x, L, params.canvas, photo);
  drawLayers(x, L.W, L.H, params.layers, S.assets);
  return out;
}
async function exportImage() {
  const fmtS = Settings.get('exportFormat'); const q = Settings.get('jpegQuality') / 100;
  let cancelled = false;
  const b = busy(t('Exporting Photo — generating final image…', 'تصدير الصورة — جارٍ إنشاء الصورة النهائية…'), () => { cancelled = true; b.close(); });
  try {
    await sleep(30);
    const size = Settings.get('exportSize') || 8192;
    const c = await composeFull(await renderFull(size));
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
  const np = defaultParams(); np.layers = clone(S.params.layers); np.canvas = clone(S.params.canvas);
  pushSource(key, np);
}

async function removeBackground(quiet = false) {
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
    const alpha = new Float32Array(m.width * m.height); for (let i = 0; i < alpha.length; i++) alpha[i] = md[i * 4] / 255;
    const ref = refineAlpha(id.data, c.width, c.height, alpha);
    for (let i = 0; i < ref.length; i++) id.data[i * 4 + 3] = Math.round(id.data[i * 4 + 3] * ref[i]);
    x.putImageData(id, 0, 0);
    const blob = await new Promise((r) => c.toBlob(r, 'image/png'));
    await adoptBlob(blob); b.close(); if (!quiet) toast(t('Background removed — export as PNG to keep transparency', 'تمت إزالة الخلفية — صدّر PNG للحفاظ على الشفافية'));
    return true;
  } catch (e) { b.close(); toast(e.message || String(e)); return false; }
}
/** Edge-aware matte refinement (guided filter on luminance, He et al. 2010): snaps the soft segmentation to real edges (hair, fingers). */
function refineAlpha(rgba, W, H, a0) {
  // work on a ≤1024 px grid for speed, then upsample the linear coefficients
  const k = Math.min(1, 1024 / Math.max(W, H)); const w = Math.max(1, Math.round(W * k)), hh = Math.max(1, Math.round(H * k));
  const I = new Float32Array(w * hh), P = new Float32Array(w * hh);
  for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) {
    const sx = Math.min(W - 1, Math.round(x / k)), sy = Math.min(H - 1, Math.round(y / k)); const j = (sy * W + sx) * 4, q = y * w + x;
    I[q] = (0.299 * rgba[j] + 0.587 * rgba[j + 1] + 0.114 * rgba[j + 2]) / 255;
    const v = Math.max(0, Math.min(1, (a0[sy * W + sx] - 0.3) / 0.4)); P[q] = v;
  }
  const r = Math.max(2, Math.round(Math.max(w, hh) / 120)), eps = 1e-3;
  const box = (src) => { // separable box mean
    const tmp = new Float32Array(w * hh), out = new Float32Array(w * hh);
    for (let y = 0; y < hh; y++) { let s = 0; const o = y * w; for (let x = -r; x <= r; x++) s += src[o + Math.min(w - 1, Math.max(0, x))]; for (let x = 0; x < w; x++) { tmp[o + x] = s / (2 * r + 1); s += src[o + Math.min(w - 1, x + r + 1)] - src[o + Math.max(0, x - r)]; } }
    for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y <= r; y++) s += tmp[Math.min(hh - 1, Math.max(0, y)) * w + x]; for (let y = 0; y < hh; y++) { out[y * w + x] = s / (2 * r + 1); s += tmp[Math.min(hh - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x]; } }
    return out;
  };
  const mI = box(I), mP = box(P), II = new Float32Array(w * hh), IP = new Float32Array(w * hh);
  for (let i = 0; i < II.length; i++) { II[i] = I[i] * I[i]; IP[i] = I[i] * P[i]; }
  const mII = box(II), mIP = box(IP); const A = new Float32Array(w * hh), B = new Float32Array(w * hh);
  for (let i = 0; i < A.length; i++) { const vI = mII[i] - mI[i] * mI[i], cIP = mIP[i] - mI[i] * mP[i]; A[i] = cIP / (vI + eps); B[i] = mP[i] - A[i] * mI[i]; }
  const mA = box(A), mB = box(B);
  const out = new Float32Array(W * H);
  for (let y = 0; y < H; y++) { const gy = Math.min(hh - 1, Math.floor(y * k)); for (let x = 0; x < W; x++) {
    const gx = Math.min(w - 1, Math.floor(x * k)), g = gy * w + gx, j = (y * W + x) * 4;
    const l = (0.299 * rgba[j] + 0.587 * rgba[j + 1] + 0.114 * rgba[j + 2]) / 255;
    let v = mA[g] * l + mB[g]; const base = Math.max(0, Math.min(1, (a0[y * W + x] - 0.3) / 0.4));
    v = Math.abs(base - 0.5) > 0.45 ? base * 0.7 + v * 0.3 : v; // keep solid interior / exterior solid
    out[y * W + x] = Math.max(0, Math.min(1, (v - 0.04) / 0.92));
  } }
  return out;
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
window.LightA = { drawOverlay, handlePts, maskHandles, xmpToParams, closeEditor, renderLayersPanelX: renderLayersPanel, fromCompUV, S, requestRender, commit, selectTool, addMask, startPaint, movePaint, endPaint, refreshPanel, runAuto, applyPreset, PRESET_CATEGORIES, setMode, selectCTool, selectLayer, addLayer, newText, newShape, newImage, applyRemove, composeFull, renderFull, editText, colorPicker, drawLayersPreview, renderTabs };
