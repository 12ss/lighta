// Content-aware fill (object removal): multi-scale PatchMatch + EM voting (Wexler et al.).
// Works on a region around the hole, at a capped working resolution, then blends back.
// The Android app ships the same algorithm (edit/Inpaint.kt).

const PR = 3; // patch radius → 7×7 patches

/**
 * @param {Uint8ClampedArray} rgba  image pixels (modified in place)
 * @param {number} W @param {number} H
 * @param {Uint8Array} hole  1 = pixel to remove (W*H)
 * @param {number} cap  max working size of the region
 */
export function inpaint(rgba, W, H, hole, cap = 560) {
  // ---- region of interest
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (hole[y * W + x]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return;
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
  const pad = Math.max(24, Math.round(Math.max(bw, bh) * 1.1));
  const rx0 = Math.max(0, x0 - pad), ry0 = Math.max(0, y0 - pad), rx1 = Math.min(W - 1, x1 + pad), ry1 = Math.min(H - 1, y1 + pad);
  const RW = rx1 - rx0 + 1, RH = ry1 - ry0 + 1;
  const s = Math.min(1, cap / Math.max(RW, RH));
  const w = Math.max(8, Math.round(RW * s)), h = Math.max(8, Math.round(RH * s));

  // ---- working image (area resample) + hole mask (any hole pixel → hole)
  let img = new Float32Array(w * h * 3), m = new Uint8Array(w * h);
  {
    const acc = new Float32Array(w * h * 4);
    for (let y = ry0; y <= ry1; y++) {
      const wy = Math.min(h - 1, Math.floor((y - ry0) * h / RH));
      for (let x = rx0; x <= rx1; x++) {
        const wx = Math.min(w - 1, Math.floor((x - rx0) * w / RW)), j = wy * w + wx, i = (y * W + x) * 4;
        if (hole[y * W + x]) { m[j] = 1; continue; }
        acc[j * 4] += rgba[i]; acc[j * 4 + 1] += rgba[i + 1]; acc[j * 4 + 2] += rgba[i + 2]; acc[j * 4 + 3]++;
      }
    }
    for (let j = 0; j < w * h; j++) { const n = acc[j * 4 + 3]; if (!n) m[j] = 1; else { img[j * 3] = acc[j * 4] / n; img[j * 3 + 1] = acc[j * 4 + 1] / n; img[j * 3 + 2] = acc[j * 4 + 2] / n; } }
    m = dilate(m, w, h, 1); // keep halo/edge pixels of the object out of the sources
  }

  // ---- pyramid
  const levels = [{ img, m, w, h }];
  while (true) {
    const L = levels[levels.length - 1];
    if (Math.min(L.w, L.h) < 48 || holeExtent(L.m, L.w, L.h) <= 10) break;
    levels.push(down(L));
  }
  const top = levels[levels.length - 1];
  fillOnion(top.img, top.m, top.w, top.h);

  let nnf = null, pw = 0, ph = 0;
  for (let li = levels.length - 1; li >= 0; li--) {
    const L = levels[li];
    if (li < levels.length - 1) {
      // upsample the filled coarser level as the initial guess for the hole
      const C = levels[li + 1];
      for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) {
        const j = y * L.w + x; if (!L.m[j]) continue;
        const c = sampleBil(C.img, C.w, C.h, (x + 0.5) / 2 - 0.5, (y + 0.5) / 2 - 0.5);
        L.img[j * 3] = c[0]; L.img[j * 3 + 1] = c[1]; L.img[j * 3 + 2] = c[2];
      }
    }
    nnf = solveLevel(L, nnf, pw, ph, li === 0 ? 4 : li === levels.length - 1 ? 6 : 4);
    pw = L.w; ph = L.h;
  }

  // ---- blend back (bilinear upsample of the filled working image, soft edge)
  const res = levels[0].img;
  const soft = featherMask(hole, W, H, rx0, ry0, RW, RH, Math.max(1, Math.round(1.5 / s)));
  for (let y = ry0; y <= ry1; y++) for (let x = rx0; x <= rx1; x++) {
    const a = soft[(y - ry0) * RW + (x - rx0)]; if (a <= 0) continue;
    const c = sampleBil(res, w, h, (x - rx0 + 0.5) * w / RW - 0.5, (y - ry0 + 0.5) * h / RH - 0.5);
    const i = (y * W + x) * 4;
    rgba[i] = rgba[i] * (1 - a) + c[0] * a; rgba[i + 1] = rgba[i + 1] * (1 - a) + c[1] * a; rgba[i + 2] = rgba[i + 2] * (1 - a) + c[2] * a;
  }
}

function holeExtent(m, w, h) {
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (m[y * w + x]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return x1 < 0 ? 0 : Math.min(x1 - x0 + 1, y1 - y0 + 1);
}

function dilate(m, w, h, r) {
  const o = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!m[y * w + x]) continue;
    for (let dy = -r; dy <= r; dy++) { const yy = y + dy; if (yy < 0 || yy >= h) continue; for (let dx = -r; dx <= r; dx++) { const xx = x + dx; if (xx >= 0 && xx < w) o[yy * w + xx] = 1; } }
  }
  return o;
}

function down(L) {
  const w = Math.max(1, L.w >> 1), h = Math.max(1, L.h >> 1);
  const img = new Float32Array(w * h * 3), m = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let r = 0, g = 0, b = 0, n = 0, hm = 0;
    for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) {
      const xx = Math.min(L.w - 1, x * 2 + dx), yy = Math.min(L.h - 1, y * 2 + dy), j = yy * L.w + xx;
      if (L.m[j]) { hm = 1; continue; }
      r += L.img[j * 3]; g += L.img[j * 3 + 1]; b += L.img[j * 3 + 2]; n++;
    }
    const j = y * w + x; if (hm || !n) m[j] = 1;
    if (n) { img[j * 3] = r / n; img[j * 3 + 1] = g / n; img[j * 3 + 2] = b / n; }
  }
  return { img, m, w, h };
}

/** Onion-peel diffusion fill for the coarsest level. */
function fillOnion(img, m, w, h) {
  const known = new Uint8Array(w * h); for (let j = 0; j < w * h; j++) known[j] = m[j] ? 0 : 1;
  let left = 0; for (let j = 0; j < w * h; j++) if (!known[j]) left++;
  let guard = w + h + 4;
  while (left > 0 && guard-- > 0) {
    const add = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const j = y * w + x; if (known[j]) continue;
      let r = 0, g = 0, b = 0, n = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
        const k = yy * w + xx; if (!known[k]) continue;
        r += img[k * 3]; g += img[k * 3 + 1]; b += img[k * 3 + 2]; n++;
      }
      if (n) add.push(j, r / n, g / n, b / n);
    }
    if (!add.length) break;
    for (let i = 0; i < add.length; i += 4) { const j = add[i]; img[j * 3] = add[i + 1]; img[j * 3 + 1] = add[i + 2]; img[j * 3 + 2] = add[i + 3]; known[j] = 1; left--; }
  }
}

function sampleBil(img, w, h, fx, fy) {
  fx = Math.max(0, Math.min(w - 1, fx)); fy = Math.max(0, Math.min(h - 1, fy));
  const x0 = Math.floor(fx), y0 = Math.floor(fy), x1 = Math.min(w - 1, x0 + 1), y1 = Math.min(h - 1, y0 + 1), ax = fx - x0, ay = fy - y0;
  const o = [0, 0, 0];
  for (let c = 0; c < 3; c++) {
    const a = img[(y0 * w + x0) * 3 + c], b = img[(y0 * w + x1) * 3 + c], d = img[(y1 * w + x0) * 3 + c], e = img[(y1 * w + x1) * 3 + c];
    o[c] = (a * (1 - ax) + b * ax) * (1 - ay) + (d * (1 - ax) + e * ax) * ay;
  }
  return o;
}

/** PatchMatch + voting on one level. Returns the NNF (Int32Array of source index per pixel, -1 = none). */
function solveLevel(L, prev, pw, ph, iters) {
  const { img, m, w, h } = L;
  // valid source centres: whole patch inside the image and free of hole pixels
  const near = dilate(m, w, h, PR);
  const valid = new Uint8Array(w * h); const src = [];
  for (let y = PR; y < h - PR; y++) for (let x = PR; x < w - PR; x++) { const j = y * w + x; if (!near[j]) { valid[j] = 1; src.push(j); } }
  if (!src.length) { // tiny image: fall back to any known pixel
    for (let j = 0; j < w * h; j++) if (!m[j]) { valid[j] = 1; src.push(j); }
    if (!src.length) return new Int32Array(w * h).fill(-1);
  }
  const rnd = mulberry(1234 + w * 7 + h);
  const pick = () => src[(rnd() * src.length) | 0];
  // targets: pixels whose patch overlaps the hole
  const tgt = []; for (let j = 0; j < w * h; j++) if (near[j]) tgt.push(j);
  const nnf = new Int32Array(w * h).fill(-1), dist = new Float32Array(w * h).fill(Infinity);

  const D = (t, sidx, best) => {
    const tx = t % w, ty = (t / w) | 0, sx = sidx % w, sy = (sidx / w) | 0;
    let d = 0, n = 0;
    for (let dy = -PR; dy <= PR; dy++) {
      const ty2 = ty + dy, sy2 = sy + dy; if (ty2 < 0 || ty2 >= h || sy2 < 0 || sy2 >= h) continue;
      for (let dx = -PR; dx <= PR; dx++) {
        const tx2 = tx + dx, sx2 = sx + dx; if (tx2 < 0 || tx2 >= w || sx2 < 0 || sx2 >= w) continue;
        const a = (ty2 * w + tx2) * 3, b = (sy2 * w + sx2) * 3;
        const r = img[a] - img[b], g = img[a + 1] - img[b + 1], bb = img[a + 2] - img[b + 2];
        d += r * r + g * g + bb * bb; n++;
      }
      if (d > best * 49) return Infinity; // early out (normalised below)
    }
    return n ? d / n : Infinity;
  };

  // init (upsampled previous NNF when available)
  for (const t of tgt) {
    let s = -1;
    if (prev && pw) {
      const tx = t % w, ty = (t / w) | 0; const px = Math.min(pw - 1, tx >> 1), py = Math.min(ph - 1, ty >> 1);
      const q = prev[py * pw + px];
      if (q >= 0) { const sx = (q % pw) * 2 + (tx & 1), sy = ((q / pw) | 0) * 2 + (ty & 1); if (sx < w && sy < h && valid[sy * w + sx]) s = sy * w + sx; }
    }
    if (s < 0) s = pick();
    nnf[t] = s; dist[t] = D(t, s, Infinity);
  }

  const maxR = Math.max(w, h);
  for (let it = 0; it < iters; it++) {
    for (let pass = 0; pass < 2; pass++) {
      const fwd = (it + pass) % 2 === 0;
      for (let k = 0; k < tgt.length; k++) {
        const t = tgt[fwd ? k : tgt.length - 1 - k];
        const tx = t % w, ty = (t / w) | 0; const st = fwd ? -1 : 1;
        // propagation
        for (const [nx, ny] of [[tx + st, ty], [tx, ty + st]]) {
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const q = nnf[ny * w + nx]; if (q < 0) continue;
          const cx = (q % w) + (tx - nx), cy = ((q / w) | 0) + (ty - ny);
          if (cx < 0 || cy < 0 || cx >= w || cy >= h) continue;
          const c = cy * w + cx; if (!valid[c] || c === nnf[t]) continue;
          const d = D(t, c, dist[t]); if (d < dist[t]) { dist[t] = d; nnf[t] = c; }
        }
        // random search
        let r = maxR; const bx = nnf[t] % w, by = (nnf[t] / w) | 0;
        while (r >= 1) {
          const cx = Math.round(bx + (rnd() * 2 - 1) * r), cy = Math.round(by + (rnd() * 2 - 1) * r);
          if (cx >= 0 && cy >= 0 && cx < w && cy < h) {
            const c = cy * w + cx;
            if (valid[c]) { const d = D(t, c, dist[t]); if (d < dist[t]) { dist[t] = d; nnf[t] = c; } }
          }
          r *= 0.5;
        }
        if (it === 0 && pass === 0) { const c = pick(); const d = D(t, c, dist[t]); if (d < dist[t]) { dist[t] = d; nnf[t] = c; } }
      }
    }
    vote(img, m, w, h, tgt, nnf, dist);
    // distances change after voting: refresh
    for (const t of tgt) dist[t] = D(t, nnf[t], Infinity);
  }
  return nnf;
}

function vote(img, m, w, h, tgt, nnf, dist) {
  // robust weights: exp(-d / (2σ²)), σ² = 75th percentile of distances
  const ds = []; for (let i = 0; i < tgt.length; i += Math.max(1, (tgt.length / 2000) | 0)) { const d = dist[tgt[i]]; if (isFinite(d)) ds.push(d); }
  ds.sort((a, b) => a - b); const s2 = Math.max(1, ds[(ds.length * 0.75) | 0] || 1);
  const acc = new Float32Array(w * h * 4);
  for (const t of tgt) {
    const s = nnf[t]; if (s < 0) continue;
    const wt = Math.exp(-dist[t] / (2 * s2)) + 1e-6;
    const tx = t % w, ty = (t / w) | 0, sx = s % w, sy = (s / w) | 0;
    for (let dy = -PR; dy <= PR; dy++) {
      const ty2 = ty + dy, sy2 = sy + dy; if (ty2 < 0 || ty2 >= h || sy2 < 0 || sy2 >= h) continue;
      for (let dx = -PR; dx <= PR; dx++) {
        const tx2 = tx + dx, sx2 = sx + dx; if (tx2 < 0 || tx2 >= w || sx2 < 0 || sx2 >= w) continue;
        const p = ty2 * w + tx2; if (!m[p]) continue;
        const b = (sy2 * w + sx2) * 3;
        acc[p * 4] += img[b] * wt; acc[p * 4 + 1] += img[b + 1] * wt; acc[p * 4 + 2] += img[b + 2] * wt; acc[p * 4 + 3] += wt;
      }
    }
  }
  for (let p = 0; p < w * h; p++) { const n = acc[p * 4 + 3]; if (m[p] && n > 0) { img[p * 3] = acc[p * 4] / n; img[p * 3 + 1] = acc[p * 4 + 1] / n; img[p * 3 + 2] = acc[p * 4 + 2] / n; } }
}

/** Hole mask in region coords, grown by `g` px and feathered so edges blend. */
function featherMask(hole, W, H, rx0, ry0, RW, RH, g) {
  const a = new Float32Array(RW * RH);
  for (let y = 0; y < RH; y++) for (let x = 0; x < RW; x++) a[y * RW + x] = hole[(y + ry0) * W + (x + rx0)] ? 1 : 0;
  // grow by g (box max), then box blur by g
  const grow = (src) => {
    const t = new Float32Array(RW * RH), o = new Float32Array(RW * RH);
    for (let y = 0; y < RH; y++) for (let x = 0; x < RW; x++) { let v = 0; for (let k = -g; k <= g; k++) { const xx = x + k; if (xx >= 0 && xx < RW && src[y * RW + xx] > v) v = src[y * RW + xx]; } t[y * RW + x] = v; }
    for (let y = 0; y < RH; y++) for (let x = 0; x < RW; x++) { let v = 0; for (let k = -g; k <= g; k++) { const yy = y + k; if (yy >= 0 && yy < RH && t[yy * RW + x] > v) v = t[yy * RW + x]; } o[y * RW + x] = v; }
    return o;
  };
  const blur = (src) => {
    const t = new Float32Array(RW * RH), o = new Float32Array(RW * RH), n = 2 * g + 1;
    for (let y = 0; y < RH; y++) { let s = 0; for (let k = -g; k <= g; k++) s += src[y * RW + Math.max(0, Math.min(RW - 1, k))]; for (let x = 0; x < RW; x++) { t[y * RW + x] = s / n; s += src[y * RW + Math.min(RW - 1, x + g + 1)] - src[y * RW + Math.max(0, x - g)]; } }
    for (let x = 0; x < RW; x++) { let s = 0; for (let k = -g; k <= g; k++) s += t[Math.max(0, Math.min(RH - 1, k)) * RW + x]; for (let y = 0; y < RH; y++) { o[y * RW + x] = s / n; s += t[Math.min(RH - 1, y + g + 1) * RW + x] - t[Math.max(0, y - g) * RW + x]; } }
    return o;
  };
  const gr = grow(a), bl = blur(gr);
  for (let i = 0; i < a.length; i++) a[i] = a[i] ? 1 : Math.min(1, bl[i] * 1.0);
  return a;
}

function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** Rasterises brush strokes (pts in 0..1 of the canvas, r relative to min(W,H)) into a hole mask. */
export function strokesMask(strokes, W, H) {
  const c = new OffscreenCanvasOr(W, H); const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.strokeStyle = '#fff'; x.lineCap = 'round'; x.lineJoin = 'round';
  const md = Math.min(W, H);
  for (const s of strokes) {
    const r = s.r * md; if (s.erase) x.globalCompositeOperation = 'destination-out'; else x.globalCompositeOperation = 'source-over';
    x.lineWidth = r * 2; x.beginPath();
    for (let i = 0; i < s.pts.length; i += 2) { const px = s.pts[i] * W, py = s.pts[i + 1] * H; i ? x.lineTo(px, py) : x.moveTo(px, py); }
    if (s.pts.length === 2) { x.arc(s.pts[0] * W, s.pts[1] * H, r, 0, Math.PI * 2); x.fill(); } else x.stroke();
  }
  const d = x.getImageData(0, 0, W, H).data; const m = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) m[i] = d[i * 4 + 3] > 40 ? 1 : 0;
  return m;
}
function OffscreenCanvasOr(w, h) { if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h); const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
