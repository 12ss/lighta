// Light A — creative layers: text, photos, stickers, shapes, drawing, canvas (ratio/background) and warp.
// Pure rendering helpers (no UI). Coordinates are normalised to the composed canvas (0..1), sizes are
// fractions of its width, so the preview and the full-resolution export render identically.
// The Android app mirrors this in edit/Layers.kt.

export const FONTS = [
  // id, display name, family, script
  ['system', 'System', '-apple-system, "SF Pro Display", "Segoe UI", Roboto, sans-serif', 'all'],
  ['cairo', 'Cairo', 'LA Cairo', 'ar'], ['tajawal', 'Tajawal', 'LA Tajawal', 'ar'], ['amiri', 'Amiri', 'LA Amiri', 'ar'],
  ['lalezar', 'Lalezar', 'LA Lalezar', 'ar'], ['reemkufi', 'Reem Kufi', 'LA ReemKufi', 'ar'], ['changa', 'Changa', 'LA Changa', 'ar'],
  ['elmessiri', 'El Messiri', 'LA ElMessiri', 'ar'], ['arefruqaa', 'Aref Ruqaa', 'LA ArefRuqaa', 'ar'], ['rakkas', 'Rakkas', 'LA Rakkas', 'ar'],
  ['lemonada', 'Lemonada', 'LA Lemonada', 'ar'], ['marhey', 'Marhey', 'LA Marhey', 'ar'],
  ['montserrat', 'Montserrat', 'LA Montserrat', 'en'], ['playfairdisplay', 'Playfair', 'LA PlayfairDisplay', 'en'], ['pacifico', 'Pacifico', 'LA Pacifico', 'en'],
  ['bebasneue', 'Bebas Neue', 'LA BebasNeue', 'en'], ['lobster', 'Lobster', 'LA Lobster', 'en'], ['dancingscript', 'Dancing Script', 'LA DancingScript', 'en'],
  ['oswald', 'Oswald', 'LA Oswald', 'en'], ['anton', 'Anton', 'LA Anton', 'en'], ['caveat', 'Caveat', 'LA Caveat', 'en'], ['righteous', 'Righteous', 'LA Righteous', 'en'],
];
const EMOJI_FAMILY = '"Apple Color Emoji", "Noto Color Emoji", "Segoe UI Emoji", sans-serif';
const loaded = new Map(); // id → Promise
export const userFonts = new Map(); // id → family

export function fontFamily(id) {
  if (id === 'emoji') return EMOJI_FAMILY;
  if (userFonts.has(id)) return `"${userFonts.get(id)}"`;
  const f = FONTS.find((x) => x[0] === id) || FONTS[0];
  return f[0] === 'system' ? f[2] : `"${f[2]}"`;
}
export function loadFont(id) {
  if (id === 'system' || id === 'emoji' || userFonts.has(id)) return Promise.resolve();
  if (loaded.has(id)) return loaded.get(id);
  const f = FONTS.find((x) => x[0] === id); if (!f) return Promise.resolve();
  const p = new FontFace(f[2], `url(${new URL('../fonts/' + id + '.ttf', import.meta.url).href})`).load().then((ff) => { document.fonts.add(ff); }).catch(() => {});
  loaded.set(id, p); return p;
}
/** Registers a user TTF/OTF (My Fonts). */
export async function addUserFont(id, name, buf) {
  const fam = 'LAU ' + id;
  const ff = await new FontFace(fam, buf).load(); document.fonts.add(ff); userFonts.set(id, fam);
  return fam;
}

// ------------------------------------------------------------------ defaults
export const SWATCHES = ['#ffffff', '#000000', '#9e9e9e', '#424242', '#ffcdd2', '#ff8a80', '#ff5252', '#ff1744', '#d50000', '#ff9100', '#ffc400', '#ffea00', '#c6ff00', '#00e676', '#1de9b6', '#00e5ff', '#2979ff', '#3d5afe', '#651fff', '#d500f9', '#f50057', '#8d6e63', '#795548', '#f5e6c8'];

export const newLayer = (type, extra = {}) => ({
  id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), type, x: 0.5, y: 0.5, rot: 0, opacity: 100, hidden: false, locked: false,
  flipX: false, flipY: false, blend: 'source-over', shadow: { on: false, color: '#000000', blur: 30, dist: 20, angle: 45, opacity: 60 }, ...extra,
});
export const newText = (text = 'Text') => newLayer('text', {
  text, font: 'cairo', fs: 0.09, color: '#ffffff', grad: null, align: 'center', bold: false, italic: false,
  letter: 0, line: 0, bend: 0, highlight: { on: false, color: '#000000', opacity: 80, radius: 30 }, stroke: { on: false, color: '#000000', width: 25 },
});
export const newImage = (asset, aspect) => newLayer('image', { asset, aspect, w: 0.5, radius: 0, border: { on: false, color: '#ffffff', width: 10 } });
export const newShape = (shape) => newLayer('shape', { shape, w: 0.4, h: 0.4, color: '#ffffff', grad: null, outline: { on: false, color: '#000000', width: 10 }, fillOn: true });
export const newDraw = () => newLayer('draw', { strokes: [] });

// ------------------------------------------------------------------ composition (canvas ratio / background)
export const defaultCanvas = () => ({ ratio: 0, bg: 'blur', color: '#ffffff', asset: null, scale: 100, radius: 0 });
export function compLayout(pw, ph, cv) {
  if (!cv || !cv.ratio) return { W: pw, H: ph, x: 0, y: 0, w: pw, h: ph };
  const R = cv.ratio; let W, H;
  if (pw / ph > R) { W = pw; H = pw / R; } else { H = ph; W = ph * R; }
  const k = Math.max(0.3, Math.min(1, (cv.scale ?? 100) / 100));
  const w = pw * k * Math.min(1, W / pw), h = ph * k * Math.min(1, H / ph);
  return { W: Math.round(W), H: Math.round(H), x: (W - w) / 2, y: (H - h) / 2, w, h };
}
export function drawBackground(x, L, cv, photo, assets) {
  if (!cv || !cv.ratio) return;
  if (cv.bg === 'none') return;
  if (cv.bg === 'color') { x.fillStyle = cv.color; x.fillRect(0, 0, L.W, L.H); return; }
  const img = cv.bg === 'image' && cv.asset ? assets.get(cv.asset) : photo;
  if (!img) { x.fillStyle = '#000'; x.fillRect(0, 0, L.W, L.H); return; }
  const iw = img.width, ih = img.height, k = Math.max(L.W / iw, L.H / ih);
  if (cv.bg === 'blur' || (cv.bg === 'image' && (!cv.asset || cv.blur))) {
    // cheap, portable blur: draw tiny, then upscale with smoothing (twice)
    const t = document.createElement('canvas'); t.width = 24; t.height = Math.max(1, Math.round(24 * L.H / L.W));
    const tx = t.getContext('2d'); tx.imageSmoothingQuality = 'high'; tx.drawImage(img, (L.W - iw * k) / 2 * (t.width / L.W), (L.H - ih * k) / 2 * (t.height / L.H), iw * k * t.width / L.W, ih * k * t.height / L.H);
    const t2 = document.createElement('canvas'); t2.width = 96; t2.height = Math.max(1, Math.round(96 * L.H / L.W));
    const x2 = t2.getContext('2d'); x2.imageSmoothingQuality = 'high'; x2.drawImage(t, 0, 0, t2.width, t2.height);
    x.imageSmoothingQuality = 'high'; x.drawImage(t2, 0, 0, L.W, L.H);
    x.fillStyle = 'rgba(0,0,0,0.12)'; x.fillRect(0, 0, L.W, L.H);
  } else {
    x.imageSmoothingQuality = 'high'; x.drawImage(img, (L.W - iw * k) / 2, (L.H - ih * k) / 2, iw * k, ih * k);
  }
}
export function drawPhoto(x, L, cv, photo) {
  x.save();
  if (cv?.ratio && cv.radius) { const r = cv.radius / 100 * Math.min(L.w, L.h) / 2; x.beginPath(); rrect(x, L.x, L.y, L.w, L.h, r); x.clip(); }
  if (cv?.ratio && cv.bg !== 'blur' && cv.bg !== 'none' && (cv.scale ?? 100) < 100) { x.shadowColor = 'rgba(0,0,0,0.25)'; x.shadowBlur = L.W * 0.02; }
  x.imageSmoothingQuality = 'high'; x.drawImage(photo, L.x, L.y, L.w, L.h);
  x.restore();
}

// ------------------------------------------------------------------ text rendering
const textCache = new Map();
const hex2rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; };
export { hex2rgba };

/** Renders a text layer (unrotated, unshadowed) to a canvas whose pixel width matches W-scale. */
export function textCanvas(Ly, W) {
  const fs = Math.max(4, Ly.fs * W);
  const font = `${Ly.italic ? 'italic ' : ''}${Ly.bold ? '700 ' : ''}${fs}px ${fontFamily(Ly.font)}`;
  let ready = true; try { ready = document.fonts.check(font, Ly.text || 'a'); } catch {}
  const key = JSON.stringify([Ly.text, Ly.font, Ly.fs, Ly.color, Ly.grad, Ly.align, Ly.bold, Ly.italic, Ly.letter, Ly.line, Ly.bend, Ly.highlight, Ly.stroke, Ly.spans, Math.round(W), ready]);
  const hit = textCache.get(Ly.id); if (hit && hit.key === key) return hit.c;
  const m = document.createElement('canvas').getContext('2d'); m.font = font;
  const ls = (Ly.letter || 0) / 100 * fs; if ('letterSpacing' in m) m.letterSpacing = ls + 'px';
  const lines = String(Ly.text || ' ').split('\n');
  const widths = lines.map((l) => Math.max(1, m.measureText(l || ' ').width));
  const lh = fs * (1.3 + (Ly.line || 0) / 100);
  const sw = Ly.stroke?.on ? Ly.stroke.width / 100 * fs * 0.3 : 0;
  const pad = Ly.highlight?.on ? fs * 0.3 : 0;
  const maxW = Math.max(...widths);
  const cw = Math.ceil(maxW + 2 * (pad + sw) + fs * 0.1), ch = Math.ceil(lines.length * lh + 2 * (pad * 0.6 + sw) + fs * 0.1);
  let c = document.createElement('canvas'); c.width = cw; c.height = ch;
  const x = c.getContext('2d'); x.font = font; if ('letterSpacing' in x) x.letterSpacing = ls + 'px';
  x.textBaseline = 'middle'; x.textAlign = 'center';
  const ax = (i) => Ly.align === 'left' ? pad + sw + widths[i] / 2 : Ly.align === 'right' ? cw - pad - sw - widths[i] / 2 : cw / 2;
  const ly = (i) => pad * 0.6 + sw + fs * 0.05 + lh * (i + 0.5);
  if (Ly.highlight?.on) {
    x.fillStyle = hex2rgba(Ly.highlight.color, (Ly.highlight.opacity ?? 100) / 100);
    lines.forEach((l, i) => { const w = widths[i] + 2 * pad; const r = (Ly.highlight.radius ?? 30) / 100 * lh / 2; x.beginPath(); rrect(x, ax(i) - w / 2, ly(i) - lh / 2, w, lh, r); x.fill(); });
  }
  if (sw > 0) {
    x.lineJoin = 'round'; x.miterLimit = 2; x.lineWidth = sw * 2; x.strokeStyle = Ly.stroke.color;
    lines.forEach((l, i) => x.strokeText(l, ax(i), ly(i)));
  }
  if (Ly.grad) {
    const a = (Ly.grad.angle || 0) * Math.PI / 180, dx = Math.cos(a) * cw / 2, dy = Math.sin(a) * ch / 2;
    const g = x.createLinearGradient(cw / 2 - dx, ch / 2 - dy, cw / 2 + dx, ch / 2 + dy); g.addColorStop(0, Ly.grad.c1); g.addColorStop(1, Ly.grad.c2); x.fillStyle = g;
  } else x.fillStyle = Ly.color;
  lines.forEach((l, i) => x.fillText(l, ax(i), ly(i)));
  // rich text: coloured ranges — the whole line is redrawn in the span colour and clipped to the range, so Arabic shaping is kept
  if (Ly.spans?.length) {
    let off = 0;
    lines.forEach((l, i) => {
      const s0 = off, s1 = off + l.length; off = s1 + 1;
      const rtl = /[\u0590-\u08FF\uFB1D-\uFEFC]/.test(l); const left = ax(i) - widths[i] / 2, right = ax(i) + widths[i] / 2;
      for (const sp of Ly.spans) {
        const a = Math.max(sp.s, s0), b = Math.min(sp.e, s1); if (b <= a) continue;
        const wa = x.measureText(l.slice(0, a - s0)).width, wb = x.measureText(l.slice(0, b - s0)).width;
        const x0 = rtl ? right - wb : left + wa, x1 = rtl ? right - wa : left + wb;
        x.save(); x.beginPath(); x.rect(x0 - 0.5, ly(i) - lh / 2, x1 - x0 + 1, lh); x.clip(); x.fillStyle = sp.color; x.fillText(l, ax(i), ly(i)); x.restore();
      }
    });
  }
  if (Ly.bend) c = bendCanvas(c, Ly.bend);
  textCache.set(Ly.id, { key, c });
  return c;
}

/** Bends a rendered text strip along an arc (works for any script, Arabic shaping is kept). */
function bendCanvas(src, bend) {
  const w = src.width, h = src.height; const b = Math.max(-100, Math.min(100, bend)) / 100;
  const ang = b * Math.PI * 1.6; // total arc angle
  const R = w / Math.abs(ang);
  const sag = R * (1 - Math.cos(ang / 2));
  const out = document.createElement('canvas'); out.width = Math.ceil(w + h); out.height = Math.ceil(h + sag + h * 0.2);
  const x = out.getContext('2d');
  const cx = out.width / 2; const sgn = Math.sign(b);
  // arc centre
  const cy = sgn > 0 ? R + h / 2 + (out.height - h - sag) / 2 : out.height - R - h / 2 - (out.height - h - sag) / 2;
  const step = 2;
  for (let sx = 0; sx < w; sx += step) {
    const t = (sx + step / 2 - w / 2) / w * ang;
    const px = cx + Math.sin(t) * R, py = cy - sgn * Math.cos(t) * R;
    x.save(); x.translate(px, py); x.rotate(t * sgn); x.drawImage(src, sx, 0, step + 0.6, h, -step / 2, -h / 2, step + 0.6, h); x.restore();
  }
  return out;
}

// ------------------------------------------------------------------ shapes
export const SHAPES = ['circle', 'square', 'rounded', 'triangle', 'star', 'heart', 'hexagon', 'diamond', 'arrow', 'line', 'bubble', 'ring'];
export function shapePath(x, s, w, h) {
  const p = new Path2D(); const W2 = w / 2, H2 = h / 2;
  switch (s) {
    case 'circle': p.ellipse(0, 0, W2, H2, 0, 0, Math.PI * 2); break;
    case 'ring': p.ellipse(0, 0, W2, H2, 0, 0, Math.PI * 2); p.ellipse(0, 0, W2 * 0.62, H2 * 0.62, 0, 0, Math.PI * 2, true); break;
    case 'square': p.rect(-W2, -H2, w, h); break;
    case 'rounded': rrect(p, -W2, -H2, w, h, Math.min(w, h) * 0.18); break;
    case 'triangle': p.moveTo(0, -H2); p.lineTo(W2, H2); p.lineTo(-W2, H2); p.closePath(); break;
    case 'diamond': p.moveTo(0, -H2); p.lineTo(W2, 0); p.lineTo(0, H2); p.lineTo(-W2, 0); p.closePath(); break;
    case 'hexagon': for (let i = 0; i < 6; i++) { const a = Math.PI / 3 * i; const X = Math.cos(a) * W2, Y = Math.sin(a) * H2; i ? p.lineTo(X, Y) : p.moveTo(X, Y); } p.closePath(); break;
    case 'star': for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + Math.PI / 5 * i, r = i % 2 ? 0.42 : 1; const X = Math.cos(a) * W2 * r, Y = Math.sin(a) * H2 * r + H2 * 0.08; i ? p.lineTo(X, Y) : p.moveTo(X, Y); } p.closePath(); break;
    case 'heart': p.moveTo(0, H2); p.bezierCurveTo(-W2 * 1.15, -H2 * 0.1, -W2 * 0.55, -H2 * 1.15, 0, -H2 * 0.45); p.bezierCurveTo(W2 * 0.55, -H2 * 1.15, W2 * 1.15, -H2 * 0.1, 0, H2); p.closePath(); break;
    case 'arrow': p.moveTo(-W2, -H2 * 0.3); p.lineTo(W2 * 0.25, -H2 * 0.3); p.lineTo(W2 * 0.25, -H2); p.lineTo(W2, 0); p.lineTo(W2 * 0.25, H2); p.lineTo(W2 * 0.25, H2 * 0.3); p.lineTo(-W2, H2 * 0.3); p.closePath(); break;
    case 'line': p.rect(-W2, -Math.max(1, h * 0.06), w, Math.max(2, h * 0.12)); break;
    case 'bubble': rrect(p, -W2, -H2, w, h * 0.78, Math.min(w, h) * 0.2); p.moveTo(-W2 * 0.35, H2 * 0.56); p.lineTo(-W2 * 0.55, H2); p.lineTo(-W2 * 0.05, H2 * 0.56); p.closePath(); break;
    default: p.rect(-W2, -H2, w, h);
  }
  return p;
}
export function rrect(p, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  p.moveTo(x + r, y); p.lineTo(x + w - r, y); p.arcTo(x + w, y, x + w, y + r, r); p.lineTo(x + w, y + h - r); p.arcTo(x + w, y + h, x + w - r, y + h, r);
  p.lineTo(x + r, y + h); p.arcTo(x, y + h, x, y + h - r, r); p.lineTo(x, y + r); p.arcTo(x, y, x + r, y, r); p.closePath();
}

// ------------------------------------------------------------------ drawing layer
// Brushes: pen, marker, neon, spray, dotted, calligraphy, highlighter, mosaic (pixelates what is under it).
export const BRUSHES = [['pen', 'Pen', 'قلم'], ['marker', 'Marker', 'ماركر'], ['neon', 'Neon', 'نيون'], ['spray', 'Spray', 'بخاخ'], ['dotted', 'Dotted', 'منقط'], ['calligraphy', 'Calligraphy', 'خط عربي'], ['highlighter', 'Highlighter', 'هايلايتر'], ['mosaic', 'Mosaic', 'موزاييك']];
let layerBase = null, layerBaseVer = 0; // composed background + photo, for mosaic strokes
export function setLayerBase(c) { if (c !== layerBase) { layerBase = c; layerBaseVer++; } }
const pixCache = { ver: -1, cell: 0, W: 0, c: null };
function pixelated(W, H, cell) {
  if (!layerBase) return null;
  if (pixCache.ver === layerBaseVer && pixCache.cell === cell && pixCache.W === W && pixCache.c) return pixCache.c;
  const sw = Math.max(1, Math.round(W / cell)), sh = Math.max(1, Math.round(H / cell));
  const t = document.createElement('canvas'); t.width = sw; t.height = sh; const tx = t.getContext('2d'); tx.imageSmoothingQuality = 'medium'; tx.drawImage(layerBase, 0, 0, sw, sh);
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(t, 0, 0, W, H);
  Object.assign(pixCache, { ver: layerBaseVer, cell, W, c }); return c;
}
let rngSeed = 1; const rnd = () => { rngSeed = (rngSeed * 16807) % 2147483647; return rngSeed / 2147483647; };
/** Draws one stroke path (pts in 0..1 of W,H) on ctx with the brush style. */
export function strokeBrush(tx, s, W, H, idx = 0) {
  const sz = Math.max(1, s.size * W), b = s.brush || 'pen';
  const P = []; for (let i = 0; i < s.pts.length; i += 2) P.push([s.pts[i] * W, s.pts[i + 1] * H]);
  const line = () => { tx.beginPath(); P.forEach(([px, py], i) => (i ? tx.lineTo(px, py) : tx.moveTo(px, py))); if (P.length === 1) tx.lineTo(P[0][0] + 0.01, P[0][1]); tx.stroke(); };
  tx.lineCap = 'round'; tx.lineJoin = 'round'; tx.strokeStyle = s.color; tx.fillStyle = s.color; tx.lineWidth = sz; tx.setLineDash([]);
  if (b === 'pen' || b === 'mosaic') {
    const soft = (1 - (s.hard ?? 85) / 100) * sz * 0.6; const off = soft > 0.5 ? 100000 : 0;
    if (off) { tx.shadowColor = b === 'mosaic' ? '#fff' : s.color; tx.shadowBlur = soft; tx.shadowOffsetX = off; tx.lineWidth = Math.max(1, sz - soft); }
    if (b === 'mosaic') { tx.strokeStyle = '#fff'; tx.fillStyle = '#fff'; }
    tx.beginPath(); P.forEach(([px, py], i) => (i ? tx.lineTo(px - off, py) : tx.moveTo(px - off, py)));
    if (P.length === 1) { tx.arc(P[0][0] - off, P[0][1], tx.lineWidth / 2, 0, Math.PI * 2); tx.fill(); } else tx.stroke();
    tx.shadowColor = 'transparent'; tx.shadowBlur = 0; tx.shadowOffsetX = 0;
  } else if (b === 'marker') { tx.lineCap = 'square'; tx.globalAlpha = 0.75; line(); tx.globalAlpha = 1; }
  else if (b === 'highlighter') { tx.lineCap = 'butt'; tx.lineWidth = sz * 1.4; tx.globalAlpha = 0.42; line(); tx.globalAlpha = 1; }
  else if (b === 'dotted') { tx.setLineDash([0.01, sz * 1.7]); line(); tx.setLineDash([]); }
  else if (b === 'neon') {
    tx.shadowColor = s.color; tx.shadowBlur = sz * 1.6; tx.lineWidth = sz * 0.9; line(); line();
    tx.shadowBlur = sz * 0.4; tx.strokeStyle = '#ffffff'; tx.lineWidth = Math.max(1, sz * 0.32); line(); tx.shadowColor = 'transparent'; tx.shadowBlur = 0;
  } else if (b === 'spray') {
    rngSeed = 1 + idx * 7919; const r = sz * 0.9; const dens = Math.max(6, Math.round(sz / 2));
    const dab = (cx, cy) => { for (let k = 0; k < dens; k++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * r; tx.beginPath(); tx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, Math.max(0.6, sz * 0.045), 0, 6.283); tx.fill(); } };
    for (let i = 0; i < P.length; i++) { if (i === 0) { dab(...P[0]); continue; } const [ax, ay] = P[i - 1], [bx, by] = P[i]; const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / (r * 0.5))); for (let k = 1; k <= n; k++) dab(ax + (bx - ax) * k / n, ay + (by - ay) * k / n); }
  } else if (b === 'calligraphy') {
    const nx = Math.cos(-Math.PI / 4) * sz / 2, ny = Math.sin(-Math.PI / 4) * sz / 2;
    tx.lineWidth = Math.max(1, sz * 0.12);
    for (let i = 0; i < P.length; i++) { const [ax, ay] = P[Math.max(0, i - 1)], [bx, by] = P[i]; tx.beginPath(); tx.moveTo(ax + nx, ay + ny); tx.lineTo(bx + nx, by + ny); tx.lineTo(bx - nx, by - ny); tx.lineTo(ax - nx, ay - ny); tx.closePath(); tx.fill(); tx.stroke(); }
  }
}
export function drawStrokes(Ly, W, H) {
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(W)); c.height = Math.max(1, Math.round(H));
  const x = c.getContext('2d');
  const tmp = document.createElement('canvas'); tmp.width = c.width; tmp.height = c.height; const tx = tmp.getContext('2d');
  Ly.strokes.forEach((s, idx) => {
    tx.globalCompositeOperation = 'source-over'; tx.clearRect(0, 0, tmp.width, tmp.height);
    strokeBrush(tx, s, W, H, idx);
    if (s.brush === 'mosaic' && !s.erase) { const px = pixelated(c.width, c.height, Math.max(6, Math.round(s.size * W * 0.9))); if (px) { tx.globalCompositeOperation = 'source-in'; tx.drawImage(px, 0, 0); tx.globalCompositeOperation = 'source-over'; } }
    x.globalAlpha = (s.opacity ?? 100) / 100; x.globalCompositeOperation = s.erase ? 'destination-out' : 'source-over';
    x.drawImage(tmp, 0, 0);
  });
  return c;
}

// ------------------------------------------------------------------ per-layer adjustments (brightness, contrast, saturation, hue, warmth)
export const hasAdj = (a) => !!a && ['bright', 'contrast', 'sat', 'hue', 'temp'].some((k) => Math.abs(a[k] || 0) > 0.5);
export function adjustCanvas(c, a) {
  const x = c.getContext('2d', { willReadFrequently: true }); const id = x.getImageData(0, 0, c.width, c.height); const d = id.data;
  const br = (a.bright || 0) / 100 * 0.6, ct = 1 + (a.contrast || 0) / 100, st = 1 + (a.sat || 0) / 100, tp = (a.temp || 0) / 100 * 40;
  const hr = (a.hue || 0) * Math.PI / 180, cs = Math.cos(hr), sn = Math.sin(hr);
  // hue rotation matrix (luma preserving)
  const m = [0.213 + cs * 0.787 - sn * 0.213, 0.715 - cs * 0.715 - sn * 0.715, 0.072 - cs * 0.072 + sn * 0.928,
    0.213 - cs * 0.213 + sn * 0.143, 0.715 + cs * 0.285 + sn * 0.140, 0.072 - cs * 0.072 - sn * 0.283,
    0.213 - cs * 0.213 - sn * 0.787, 0.715 - cs * 0.715 + sn * 0.715, 0.072 + cs * 0.928 + sn * 0.072];
  const doHue = Math.abs(a.hue || 0) > 0.5;
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    let r = d[i], g = d[i + 1], b = d[i + 2];
    if (doHue) { const R = r * m[0] + g * m[1] + b * m[2], G = r * m[3] + g * m[4] + b * m[5], B = r * m[6] + g * m[7] + b * m[8]; r = R; g = G; b = B; }
    r += tp; b -= tp;
    if (br) { r += (br > 0 ? (255 - r) : r) * br; g += (br > 0 ? (255 - g) : g) * br; b += (br > 0 ? (255 - b) : b) * br; }
    r = (r - 128) * ct + 128; g = (g - 128) * ct + 128; b = (b - 128) * ct + 128;
    const l = 0.299 * r + 0.587 * g + 0.114 * b; r = l + (r - l) * st; g = l + (g - l) * st; b = l + (b - l) * st;
    d[i] = r; d[i + 1] = g; d[i + 2] = b;
  }
  x.putImageData(id, 0, 0); return c;
}

// ------------------------------------------------------------------ layer geometry + rendering
/** Size of a layer in composed-canvas pixels. */
export function layerSize(Ly, W, H, assets) {
  if (Ly.type === 'text') { const c = textCanvas(Ly, W); return [c.width * (Ly.sx || 1), c.height * (Ly.sy || 1)]; }
  if (Ly.type === 'image') { const w = Ly.w * W; const a = Ly.aspect || (assets?.get(Ly.asset) ? assets.get(Ly.asset).height / assets.get(Ly.asset).width : 1); return [w, w * a * (Ly.sy || 1)]; }
  if (Ly.type === 'shape') return [Ly.w * W, Ly.h * W];
  return [W, H];
}
/** Draws the layer's own pixels centred on (0,0), size lw×lh (no transform, shadow or opacity). */
function drawContent(x, Ly, lw, lh, W, assets) {
  if (Ly.type === 'text') x.drawImage(textCanvas(Ly, W), -lw / 2, -lh / 2, lw, lh);
  else if (Ly.type === 'image') {
    const img = assets?.get(Ly.asset);
    if (img) {
      const rad = (Ly.radius || 0) / 100 * Math.min(lw, lh) / 2;
      let clip = null;
      if (Ly.clipShape) clip = shapePath(x, Ly.clipShape, lw, lh); else if (rad) { clip = new Path2D(); rrect(clip, -lw / 2, -lh / 2, lw, lh, rad); }
      x.imageSmoothingQuality = 'high';
      if (clip) { x.save(); x.clip(clip, 'evenodd'); x.drawImage(img, -lw / 2, -lh / 2, lw, lh); x.restore(); } else x.drawImage(img, -lw / 2, -lh / 2, lw, lh);
      if (Ly.border?.on) {
        const sc = x.shadowColor; x.shadowColor = 'transparent'; const bw = Ly.border.width / 100 * Math.min(lw, lh) * 0.1; x.lineWidth = bw; x.strokeStyle = Ly.border.color;
        let p; if (Ly.clipShape) { p = shapePath(x, Ly.clipShape, lw - bw, lh - bw); } else { p = new Path2D(); rrect(p, -lw / 2 + bw / 2, -lh / 2 + bw / 2, lw - bw, lh - bw, rad); }
        x.stroke(p); x.shadowColor = sc;
      }
    } else { x.fillStyle = 'rgba(128,128,128,0.4)'; x.fillRect(-lw / 2, -lh / 2, lw, lh); }
  } else if (Ly.type === 'shape') {
    const p = shapePath(x, Ly.shape, lw, lh);
    if (Ly.fillOn !== false) {
      if (Ly.grad) { const a = (Ly.grad.angle || 0) * Math.PI / 180, dx = Math.cos(a) * lw / 2, dy = Math.sin(a) * lh / 2; const g = x.createLinearGradient(-dx, -dy, dx, dy); g.addColorStop(0, Ly.grad.c1); g.addColorStop(1, Ly.grad.c2); x.fillStyle = g; } else x.fillStyle = Ly.color;
      x.fill(p, 'evenodd');
    }
    if (Ly.outline?.on) { if (Ly.fillOn !== false) x.shadowColor = 'transparent'; x.lineWidth = Ly.outline.width / 100 * Math.min(lw, lh) * 0.12; x.strokeStyle = Ly.outline.color; x.lineJoin = 'round'; x.stroke(p); }
  }
}
/** Layer-local eraser / restore strokes: pts are in −0.5..0.5 of the layer box, size is a fraction of its longest side. */
export function applyLayerMask(c, strokes, lw, lh, pad) {
  if (!strokes?.length) return c;
  const m = document.createElement('canvas'); m.width = c.width; m.height = c.height; const mx = m.getContext('2d');
  mx.fillStyle = '#fff'; mx.fillRect(0, 0, m.width, m.height);
  const L = Math.max(lw, lh);
  for (const s of strokes) {
    const pts = []; for (let i = 0; i < s.pts.length; i += 2) pts.push((pad + (s.pts[i] + 0.5) * lw) / m.width, (pad + (s.pts[i + 1] + 0.5) * lh) / m.height);
    mx.globalCompositeOperation = s.erase === false ? 'source-over' : 'destination-out';
    strokeBrush(mx, { pts, size: s.size * L / m.width, color: '#fff', hard: s.hard ?? 80, brush: 'pen' }, m.width, m.height);
  }
  const x = c.getContext('2d'); x.globalCompositeOperation = 'destination-in'; x.drawImage(m, 0, 0); x.globalCompositeOperation = 'source-over';
  return c;
}
const contentCache = new Map();
function contentCanvas(Ly, lw, lh, W, assets) {
  const pad = Math.ceil(Math.max(2, (Ly.outline?.on ? Ly.outline.width / 100 * Math.min(lw, lh) * 0.12 : 0)));
  const key = JSON.stringify([Ly.type, Ly.text, Ly.font, Ly.fs, Ly.color, Ly.grad, Ly.spans, Ly.asset, Ly.shape, Ly.clipShape, Ly.radius, Ly.border, Ly.outline, Ly.fillOn, Ly.adj, Ly.mask?.length, Ly.mask?.at(-1)?.pts.length, Math.round(lw), Math.round(lh), Ly.bend, Ly.stroke, Ly.highlight, Ly.letter, Ly.line, Ly.align, Ly.bold, Ly.italic, assets?.has(Ly.asset)]);
  const hit = contentCache.get(Ly.id); if (hit && hit.key === key && hit.m === Ly.mask) return hit;
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(lw + 2 * pad)); c.height = Math.max(1, Math.ceil(lh + 2 * pad));
  const x = c.getContext('2d'); x.translate(c.width / 2, c.height / 2); drawContent(x, Ly, lw, lh, W, assets);
  if (hasAdj(Ly.adj)) adjustCanvas(c, Ly.adj);
  applyLayerMask(c, Ly.mask, lw, lh, pad);
  const e = { key, m: Ly.mask, c, pad }; contentCache.set(Ly.id, e); return e;
}
const drawCache = new Map();
export function renderLayer(x, Ly, W, H, assets) {
  if (Ly.hidden) return;
  const [lw, lh] = layerSize(Ly, W, H, assets);
  x.save();
  x.globalAlpha = (Ly.opacity ?? 100) / 100; x.globalCompositeOperation = Ly.blend || 'source-over';
  if (Ly.type === 'draw') {
    const last = Ly.strokes.at(-1);
    const key = JSON.stringify([Ly.strokes.length, last?.pts.length, Math.round(W), Math.round(H), last?.color, last?.size, last?.brush, Ly.strokes.some((s) => s.brush === 'mosaic') ? layerBaseVer : 0]);
    let e = drawCache.get(Ly.id); if (!e || e.key !== key || e.n !== Ly.strokes) { e = { key, n: Ly.strokes, c: drawStrokes(Ly, W, H) }; drawCache.set(Ly.id, e); }
    applyShadow(x, Ly, W); x.drawImage(e.c, 0, 0); x.restore(); return;
  }
  x.translate(Ly.x * W, Ly.y * H); x.rotate((Ly.rot || 0) * Math.PI / 180); x.scale(Ly.flipX ? -1 : 1, Ly.flipY ? -1 : 1);
  applyShadow(x, Ly, W);
  if (Ly.mask?.length || hasAdj(Ly.adj)) { const e = contentCanvas(Ly, lw, lh, W, assets); x.drawImage(e.c, -lw / 2 - e.pad, -lh / 2 - e.pad); }
  else drawContent(x, Ly, lw, lh, W, assets);
  x.restore();
}
function applyShadow(x, Ly, W) {
  const s = Ly.shadow; if (!s?.on) return;
  const a = (s.angle ?? 45) * Math.PI / 180, d = (s.dist ?? 20) / 100 * W * 0.04;
  x.shadowColor = hex2rgba(s.color || '#000000', (s.opacity ?? 60) / 100); x.shadowBlur = (s.blur ?? 30) / 100 * W * 0.04;
  x.shadowOffsetX = Math.cos(a) * d; x.shadowOffsetY = Math.sin(a) * d;
}
export function drawLayers(x, W, H, layers, assets, skipId) {
  for (const Ly of layers || []) if (Ly.id !== skipId) renderLayer(x, Ly, W, H, assets);
}
/** Corners of a layer box (composed px). */
export function layerCorners(Ly, W, H, assets) {
  if (Ly.type === 'draw') return [[0, 0], [W, 0], [W, H], [0, H]];
  const [lw, lh] = layerSize(Ly, W, H, assets); const a = (Ly.rot || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  return [[-lw / 2, -lh / 2], [lw / 2, -lh / 2], [lw / 2, lh / 2], [-lw / 2, lh / 2]].map(([px, py]) => [Ly.x * W + px * c - py * s, Ly.y * H + px * s + py * c]);
}
export function hitLayer(Ly, W, H, px, py, assets, slop = 0) {
  if (Ly.type === 'draw' || Ly.hidden) return false;
  const [lw, lh] = layerSize(Ly, W, H, assets); const a = -(Ly.rot || 0) * Math.PI / 180;
  const dx = px - Ly.x * W, dy = py - Ly.y * H; const lx = dx * Math.cos(a) - dy * Math.sin(a), ly = dx * Math.sin(a) + dy * Math.cos(a);
  return Math.abs(lx) <= lw / 2 + slop && Math.abs(ly) <= lh / 2 + slop;
}
/** Scales a layer about its centre. */
export function scaleLayer(Ly, k) {
  k = Math.max(0.05, Math.min(20, k));
  if (Ly.type === 'text') Ly.fs = Math.max(0.008, Math.min(1.5, Ly.fs * k));
  else if (Ly.type === 'image') Ly.w = Math.max(0.03, Math.min(4, Ly.w * k));
  else if (Ly.type === 'shape') { Ly.w = Math.max(0.02, Math.min(4, Ly.w * k)); Ly.h = Math.max(0.02, Math.min(4, Ly.h * k)); }
}

// ------------------------------------------------------------------ warp (liquify)
// ops: {mode:'warp'|'swirlcw'|'swirlccw'|'squeeze'|'inflate'|'restore', pts:[u,v,…] (geo uv), r (rel. min side), k (0..100)}
const GRID = 160;
export function warpField(ops, W, H) {
  const md = Math.min(W, H), gw = Math.max(2, Math.round(GRID * W / Math.max(W, H))), gh = Math.max(2, Math.round(GRID * H / Math.max(W, H)));
  const sx = (W / md) / (gw - 1), sy = (H / md) / (gh - 1); // grid step in md units
  let F = new Float32Array(gw * gh * 2);
  const samp = (fx, fy) => { // bilinear sample of F at grid coords
    fx = Math.max(0, Math.min(gw - 1, fx)); fy = Math.max(0, Math.min(gh - 1, fy));
    const x0 = Math.floor(fx), y0 = Math.floor(fy), x1 = Math.min(gw - 1, x0 + 1), y1 = Math.min(gh - 1, y0 + 1), ax = fx - x0, ay = fy - y0;
    const g = (x, y, c) => F[(y * gw + x) * 2 + c];
    return [0, 1].map((c) => (g(x0, y0, c) * (1 - ax) + g(x1, y0, c) * ax) * (1 - ay) + (g(x0, y1, c) * (1 - ax) + g(x1, y1, c) * ax) * ay);
  };
  for (const op of ops) {
    const r = Math.max(0.01, op.r), str = (op.k ?? 50) / 100;
    const P = []; for (let i = 0; i < op.pts.length; i += 2) P.push([op.pts[i] * W / md, op.pts[i + 1] * H / md]);
    const dabs = [];
    if (op.mode === 'warp') {
      for (let i = 1; i < P.length; i++) { const [ax, ay] = P[i - 1], [bx, by] = P[i]; const L = Math.hypot(bx - ax, by - ay); const n = Math.max(1, Math.ceil(L / (r * 0.15))); for (let k = 0; k < n; k++) dabs.push([ax + (bx - ax) * (k + 0.5) / n, ay + (by - ay) * (k + 0.5) / n, (bx - ax) / n, (by - ay) / n]); }
    } else for (const p of P) dabs.push([p[0], p[1], 0, 0]);
    for (const [cx, cy, mx, my] of dabs) {
      const N = new Float32Array(F);
      const gx0 = Math.max(0, Math.floor((cx - r) / sx)), gx1 = Math.min(gw - 1, Math.ceil((cx + r) / sx));
      const gy0 = Math.max(0, Math.floor((cy - r) / sy)), gy1 = Math.min(gh - 1, Math.ceil((cy + r) / sy));
      for (let gy = gy0; gy <= gy1; gy++) for (let gx = gx0; gx <= gx1; gx++) {
        const px = gx * sx, py = gy * sy, d = Math.hypot(px - cx, py - cy); if (d >= r) continue;
        const q = 1 - (d / r) ** 2, f = q * q * str; const j = (gy * gw + gx) * 2;
        let yx = px, yy = py;
        if (op.mode === 'warp') { yx = px - mx * f * 1.6; yy = py - my * f * 1.6; }
        else if (op.mode === 'swirlcw' || op.mode === 'swirlccw') { const a = (op.mode === 'swirlcw' ? -1 : 1) * 0.06 * f; const dx = px - cx, dy = py - cy; yx = cx + dx * Math.cos(a) - dy * Math.sin(a); yy = cy + dx * Math.sin(a) + dy * Math.cos(a); }
        else if (op.mode === 'squeeze') { yx = cx + (px - cx) * (1 + 0.05 * f); yy = cy + (py - cy) * (1 + 0.05 * f); }
        else if (op.mode === 'inflate') { yx = cx + (px - cx) * (1 - 0.05 * f); yy = cy + (py - cy) * (1 - 0.05 * f); }
        if (op.mode === 'restore') { N[j] = F[j] * (1 - f * 0.35); N[j + 1] = F[j + 1] * (1 - f * 0.35); continue; }
        const s = samp(yx / sx, yy / sy); N[j] = (yx - px) + s[0]; N[j + 1] = (yy - py) + s[1];
      }
      F = N;
    }
  }
  return { F, gw, gh, sx, sy, md };
}
/** Applies warp ops to a canvas (returns a new canvas). */
export function applyWarp(src, ops) {
  if (!ops?.length) return src;
  const W = src.width, H = src.height; const fd = warpField(ops, W, H);
  const sctx = src.getContext('2d', { willReadFrequently: true }); const sd = sctx.getImageData(0, 0, W, H).data;
  const out = document.createElement('canvas'); out.width = W; out.height = H; const ox = out.getContext('2d');
  const od = ox.createImageData(W, H); const o = od.data;
  const { F, gw, gh, sx, sy, md } = fd;
  for (let y = 0; y < H; y++) {
    const gyf = Math.min(gh - 1, (y / md) / sy); const y0 = Math.floor(gyf), y1 = Math.min(gh - 1, y0 + 1), ay = gyf - y0;
    for (let x = 0; x < W; x++) {
      const gxf = Math.min(gw - 1, (x / md) / sx); const x0 = Math.floor(gxf), x1 = Math.min(gw - 1, x0 + 1), ax = gxf - x0;
      const i00 = (y0 * gw + x0) * 2, i10 = (y0 * gw + x1) * 2, i01 = (y1 * gw + x0) * 2, i11 = (y1 * gw + x1) * 2;
      const dx = ((F[i00] * (1 - ax) + F[i10] * ax) * (1 - ay) + (F[i01] * (1 - ax) + F[i11] * ax) * ay) * md;
      const dy = ((F[i00 + 1] * (1 - ax) + F[i10 + 1] * ax) * (1 - ay) + (F[i01 + 1] * (1 - ax) + F[i11 + 1] * ax) * ay) * md;
      let fx = x + dx, fy = y + dy; fx = Math.max(0, Math.min(W - 1.001, fx)); fy = Math.max(0, Math.min(H - 1.001, fy));
      const X0 = fx | 0, Y0 = fy | 0, bx = fx - X0, by = fy - Y0; const p = (Y0 * W + X0) * 4, q = p + W * 4, k = (y * W + x) * 4;
      for (let c = 0; c < 4; c++) o[k + c] = (sd[p + c] * (1 - bx) + sd[p + 4 + c] * bx) * (1 - by) + (sd[q + c] * (1 - bx) + sd[q + 4 + c] * bx) * by;
    }
  }
  ox.putImageData(od, 0, 0); return out;
}

// ------------------------------------------------------------------ colour helpers
export function hsv2hex(h, s, v) {
  const f = (n) => { const k = (n + h / 60) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); };
  return '#' + [f(5), f(3), f(1)].map((c) => Math.round(c * 255).toString(16).padStart(2, '0')).join('');
}
export function hex2hsv(hex) {
  const n = parseInt(hex.slice(1), 16); const r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let h = 0;
  if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [((h * 60) + 360) % 360, mx ? d / mx : 0, mx];
}

export const STICKERS = {
  smileys: '😀 😂 🥰 😍 😎 🤩 😜 🤔 😴 😭 😡 🥳 🤯 😇 🤗 🙈 💀 👻 🤖 👽'.split(' '),
  love: '❤️ 🧡 💛 💚 💙 💜 🖤 🤍 💕 💞 💖 💘 💝 💌 💋 🌹 💐 🫶 😘 💯'.split(' '),
  nature: '🌸 🌺 🌻 🌼 🌷 🍀 🌿 🌴 🌙 ⭐ 🌟 ✨ ⚡ 🔥 🌈 ☀️ ☁️ ❄️ 🌊 🦋'.split(' '),
  fun: '🎉 🎊 🎈 🎁 👑 💎 🎵 🎶 📸 🎬 🏆 ⚽ 🚀 🛸 🍕 🍔 🍩 ☕ 🧁 🍓'.split(' '),
  hands: '👍 👎 👌 ✌️ 🤞 🤟 🤘 👏 🙌 🙏 💪 👋 ☝️ 👉 👈 👆 👇 ✋ 🤙 🫡'.split(' '),
  symbols: '✔️ ❌ ⭕ ❗ ❓ 💬 💭 🔔 🔒 📍 🏷️ 💡 ⏰ ♻️ ☪️ 🕌 🌙 ☮️ ♾️ 🆕'.split(' '),
};
