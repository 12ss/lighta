// Light A — WebGL2 image engine (iPhone / web version)
// Mirrors the Android pipeline: WB/exposure in linear light, tone + curves, local tone,
// clarity/texture/dehaze, vibrance/saturation, HSL mix, grading, style match, local masks
// (radial / linear / brush / subject / background / sky), sharpen, lens blur, glow,
// vignette, grain. All blur radii are relative to image size so preview == export.

export const defaultParams = () => ({
  profile: 'color',
  light: { exposure: 0, contrast: 0, highlights: 0, shadows: 0, whites: 0, blacks: 0 },
  curves: { master: [[0, 0], [1, 1]], red: [[0, 0], [1, 1]], green: [[0, 0], [1, 1]], blue: [[0, 0], [1, 1]] },
  color: { wb: 'as_shot', temp: 0, tint: 0, vibrance: 0, saturation: 0, bw: false },
  mix: { hue: [0, 0, 0, 0, 0, 0, 0, 0], sat: [0, 0, 0, 0, 0, 0, 0, 0], lum: [0, 0, 0, 0, 0, 0, 0, 0] },
  grading: { shadowHue: 220, shadowSat: 0, midHue: 30, midSat: 0, highHue: 40, highSat: 0, balance: 0, blending: 50 },
  effects: { texture: 0, clarity: 0, dehaze: 0, vigAmount: 0, vigMidpoint: 50, vigFeather: 50, grainAmount: 0, grainSize: 25, glowAmount: 0, glowRadius: 50 },
  detail: { sharpen: 0, noise: 0 },
  optics: { distortion: 0, vignetting: 0 },
  lensBlur: { amount: 0, useSubject: true, focusX: 0.5, focusY: 0.5, focusRange: 30 },
  retouch: { smoothSkin: 0, brightenSkin: 0, evenTone: 0 },
  geometry: { rot90: 0, flipH: false, flipV: false, straighten: 0, crop: { l: 0, t: 0, r: 1, b: 1 }, aspect: 'original' },
  heal: [],
  masks: [],
  style: null,
  // creative
  layers: [],
  canvas: { ratio: 0, bg: 'blur', color: '#ffffff', asset: null, scale: 100, radius: 0 },
  warp: [],
  erase: [],
  clone: [],
});
/** Fills in fields missing from older saved sessions. */
export const normParams = (p) => { const d = defaultParams(); const o = { ...d, ...(p || {}) }; for (const k of ['light', 'color', 'effects', 'grading', 'detail', 'optics', 'lensBlur', 'retouch', 'geometry', 'canvas']) o[k] = { ...d[k], ...(o[k] || {}) }; for (const k of ['layers', 'warp', 'erase', 'heal', 'masks', 'clone']) if (!Array.isArray(o[k])) o[k] = []; return o; };

export const clone = (o) => JSON.parse(JSON.stringify(o));

// ------------------------------------------------------------------ geometry (CPU, cheap)

/** Draws the rotated / flipped / straightened canvas (no crop). Straighten scales to fill. */
export function buildGeoCanvas(img, g, maxDim) {
  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
  const s = Math.min(1, maxDim / Math.max(iw, ih));
  const w0 = Math.max(1, Math.round(iw * s)), h0 = Math.max(1, Math.round(ih * s));
  const rot = ((g.rot90 % 4) + 4) % 4;
  const W = rot % 2 ? h0 : w0, H = rot % 2 ? w0 : h0;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x = c.getContext('2d');
  x.imageSmoothingQuality = 'high';
  const a = (g.straighten || 0) * Math.PI / 180;
  // scale so the rotated image still covers the canvas
  const fill = Math.abs(a) > 1e-4 ? (Math.abs(Math.cos(a)) + Math.abs(Math.sin(a)) * Math.max(W / H, H / W)) : 1;
  x.translate(W / 2, H / 2);
  x.rotate(a);
  x.scale(fill * (g.flipH ? -1 : 1), fill * (g.flipV ? -1 : 1));
  x.rotate(rot * Math.PI / 2);
  x.drawImage(img, -w0 / 2, -h0 / 2, w0, h0);
  return c;
}

/** Spot healing (patch search on ring similarity + feathered blend with color offset). */
export function applyHeal(canvas, spots) {
  if (!spots || !spots.length) return canvas;
  const W = canvas.width, H = canvas.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const id = ctx.getImageData(0, 0, W, H);
  const d = id.data;
  const md = Math.min(W, H);
  for (const sp of spots) {
    const cx = sp.x * W, cy = sp.y * H, r = Math.max(2, sp.r * md);
    const ring = (ox, oy, fn) => {
      const step = Math.max(1, Math.floor(r / 6));
      for (let yy = -r * 1.35; yy <= r * 1.35; yy += step) for (let xx = -r * 1.35; xx <= r * 1.35; xx += step) {
        const dd = Math.hypot(xx, yy);
        if (dd < r || dd > r * 1.35) continue;
        fn(Math.round(cx + xx), Math.round(cy + yy), Math.round(cx + xx + ox), Math.round(cy + yy + oy));
      }
    };
    let best = null, bestS = Infinity;
    for (let k = 0; k < 48; k++) {
      const ang = (k / 16) * Math.PI * 2 + (k >= 16 ? 0.2 : 0);
      const dist = r * (2.3 + Math.floor(k / 16) * 0.9);
      const ox = Math.cos(ang) * dist, oy = Math.sin(ang) * dist;
      if (cx + ox - r * 1.4 < 0 || cy + oy - r * 1.4 < 0 || cx + ox + r * 1.4 >= W || cy + oy + r * 1.4 >= H) continue;
      let s = 0, n = 0;
      ring(ox, oy, (x0, y0, x1, y1) => {
        if (x0 < 0 || y0 < 0 || x0 >= W || y0 >= H) return;
        const i0 = (y0 * W + x0) * 4, i1 = (y1 * W + x1) * 4;
        const dr = d[i0] - d[i1], dg = d[i0 + 1] - d[i1 + 1], db = d[i0 + 2] - d[i1 + 2];
        s += dr * dr + dg * dg + db * db; n++;
      });
      if (n && s / n < bestS) { bestS = s / n; best = [ox, oy]; }
    }
    if (!best) continue;
    const [ox, oy] = best;
    // color offset from ring
    let mr = 0, mg = 0, mb = 0, n = 0;
    ring(ox, oy, (x0, y0, x1, y1) => {
      if (x0 < 0 || y0 < 0 || x0 >= W || y0 >= H) return;
      const i0 = (y0 * W + x0) * 4, i1 = (y1 * W + x1) * 4;
      mr += d[i0] - d[i1]; mg += d[i0 + 1] - d[i1 + 1]; mb += d[i0 + 2] - d[i1 + 2]; n++;
    });
    if (n) { mr /= n; mg /= n; mb /= n; }
    const R = Math.ceil(r * 1.25);
    for (let yy = -R; yy <= R; yy++) for (let xx = -R; xx <= R; xx++) {
      const x0 = Math.round(cx + xx), y0 = Math.round(cy + yy);
      const x1 = Math.round(cx + xx + ox), y1 = Math.round(cy + yy + oy);
      if (x0 < 0 || y0 < 0 || x0 >= W || y0 >= H || x1 < 0 || y1 < 0 || x1 >= W || y1 >= H) continue;
      const dd = Math.hypot(xx, yy) / R;
      const w = dd < 0.7 ? 1 : Math.max(0, 1 - (dd - 0.7) / 0.3);
      if (w <= 0) continue;
      const i0 = (y0 * W + x0) * 4, i1 = (y1 * W + x1) * 4;
      d[i0] += (d[i1] + mr - d[i0]) * w;
      d[i0 + 1] += (d[i1 + 1] + mg - d[i0 + 1]) * w;
      d[i0 + 2] += (d[i1 + 2] + mb - d[i0 + 2]) * w;
    }
  }
  ctx.putImageData(id, 0, 0);
  return canvas;
}

// ------------------------------------------------------------------ curves

function splineLut(pts) {
  const p = [...pts].sort((a, b) => a[0] - b[0]);
  const n = p.length, out = new Float32Array(256);
  if (n < 2) { for (let i = 0; i < 256; i++) out[i] = i / 255; return out; }
  // monotone cubic (Fritsch–Carlson)
  const dx = [], dy = [], m = [];
  for (let i = 0; i < n - 1; i++) { dx[i] = Math.max(1e-6, p[i + 1][0] - p[i][0]); dy[i] = (p[i + 1][1] - p[i][1]) / dx[i]; }
  m[0] = dy[0]; m[n - 1] = dy[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = dy[i - 1] * dy[i] <= 0 ? 0 : (dy[i - 1] + dy[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (dy[i] === 0) { m[i] = m[i + 1] = 0; continue; }
    const a = m[i] / dy[i], b = m[i + 1] / dy[i], h = a * a + b * b;
    if (h > 9) { const t = 3 / Math.sqrt(h); m[i] = t * a * dy[i]; m[i + 1] = t * b * dy[i]; }
  }
  for (let i = 0; i < 256; i++) {
    const x = i / 255;
    let k = 0;
    if (x <= p[0][0]) { out[i] = p[0][1]; continue; }
    if (x >= p[n - 1][0]) { out[i] = p[n - 1][1]; continue; }
    while (k < n - 2 && x > p[k + 1][0]) k++;
    const h = dx[k], t = (x - p[k][0]) / h, t2 = t * t, t3 = t2 * t;
    out[i] = (2 * t3 - 3 * t2 + 1) * p[k][1] + (t3 - 2 * t2 + t) * h * m[k] + (-2 * t3 + 3 * t2) * p[k + 1][1] + (t3 - t2) * h * m[k + 1];
  }
  return out;
}

function curveData(c) {
  const M = splineLut(c.master), R = splineLut(c.red), G = splineLut(c.green), B = splineLut(c.blue);
  const d = new Uint8Array(256 * 4);
  const at = (lut, v) => lut[Math.max(0, Math.min(255, Math.round(v * 255)))];
  for (let i = 0; i < 256; i++) {
    const m = M[i];
    d[i * 4] = Math.round(Math.max(0, Math.min(1, at(R, m))) * 255);
    d[i * 4 + 1] = Math.round(Math.max(0, Math.min(1, at(G, m))) * 255);
    d[i * 4 + 2] = Math.round(Math.max(0, Math.min(1, at(B, m))) * 255);
    d[i * 4 + 3] = 255;
  }
  return d;
}

// ------------------------------------------------------------------ brush masks

const brushCache = new Map();
/** Rasterizes a brush mask (canvas coords) into a soft alpha canvas. */
export function brushCanvas(m, aspect) {
  const MAX = 768;
  const w = aspect >= 1 ? MAX : Math.max(8, Math.round(MAX * aspect));
  const h = aspect >= 1 ? Math.max(8, Math.round(MAX / aspect)) : MAX;
  const key = JSON.stringify([m.strokes, m.feather, w, h]);
  const hit = brushCache.get(m.id);
  if (hit && hit.key === key) return hit.canvas;
  const c = (hit && hit.canvas.width === w && hit.canvas.height === h) ? hit.canvas : document.createElement('canvas');
  c.width = w; c.height = h;
  const x = c.getContext('2d');
  x.clearRect(0, 0, w, h);
  const hard = Math.max(0, Math.min(0.95, 1 - m.feather / 100));
  for (const s of m.strokes) {
    const r = Math.max(1, s.size * w);
    const rr = r * (1 + (1 - hard) * 0.8);
    x.globalCompositeOperation = s.erase ? 'destination-out' : 'source-over';
    const dab = (px, py) => {
      const g = x.createRadialGradient(px, py, 0, px, py, rr);
      const a = s.flow ?? 1;
      g.addColorStop(0, `rgba(255,255,255,${a})`);
      g.addColorStop(Math.max(0.01, hard * r / rr), `rgba(255,255,255,${a})`);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g;
      x.beginPath(); x.arc(px, py, rr, 0, Math.PI * 2); x.fill();
    };
    const p = s.pts;
    let lx = p[0] * w, ly = p[1] * h;
    dab(lx, ly);
    const step = Math.max(1, r * 0.22);
    for (let i = 2; i + 1 < p.length; i += 2) {
      const nx = p[i] * w, ny = p[i + 1] * h;
      const dist = Math.hypot(nx - lx, ny - ly);
      const n = Math.floor(dist / step);
      for (let k = 1; k <= n; k++) dab(lx + (nx - lx) * k / n, ly + (ny - ly) * k / n);
      if (n > 0) { lx = nx; ly = ny; }
    }
  }
  x.globalCompositeOperation = 'source-over';
  brushCache.set(m.id, { key, canvas: c });
  return c;
}

// ------------------------------------------------------------------ WebGL

const VS = `#version 300 es
in vec2 aPos; out vec2 vUV; uniform float uFlip;
void main(){ vUV = aPos*0.5+0.5; if(uFlip>0.5) vUV.y = 1.0-vUV.y; gl_Position = vec4(aPos,0.,1.); }`;

const FS_COPY = `#version 300 es
precision highp float; in vec2 vUV; out vec4 o; uniform sampler2D uT;
void main(){ o = texture(uT, vUV); }`;

const FS_BLUR = `#version 300 es
precision highp float; in vec2 vUV; out vec4 o; uniform sampler2D uT; uniform vec2 uDir; uniform float uSigma;
void main(){
  vec4 acc = vec4(0.); float ws = 0.;
  int R = int(ceil(uSigma*3.0));
  for(int i=-12;i<=12;i++){ if(i<-R||i>R) continue; float w = exp(-float(i*i)/(2.0*uSigma*uSigma)); acc += texture(uT, vUV + uDir*float(i))*w; ws += w; }
  o = acc/ws;
}`;

const FS_MAIN = `#version 300 es
precision highp float;
in vec2 vUV; out vec4 o;
uniform sampler2D uSrc, uTiny, uSmall, uMid, uLarge, uLens, uGlow, uCurve, uSeg, uB0, uB1, uB2, uB3;
uniform vec4 uCrop; uniform float uAspect, uDistort, uMaxDim, uSeed;
uniform float uExp, uCon, uHi, uSh, uWh, uBl;
uniform float uTemp, uTint, uVib, uSat, uBW;
uniform float uMixH[8], uMixS[8], uMixL[8];
uniform vec3 uGS, uGM, uGH, uGG; uniform float uGBal, uGBlend;
uniform float uTex, uClar, uDehaze, uVig, uVigMid, uVigFeather, uGrain, uGrainSize, uGlowAmt, uLensVig;
uniform float uSharp, uNoise;
uniform float uLensAmt, uLensSubj, uFocusR; uniform vec2 uFocus;
uniform float uSmooth, uEven, uBright;
uniform vec3 uSMs, uSSs, uSMr, uSSr; uniform float uStyle;
uniform int uMaskN, uOverlay;
uniform vec4 uMA[8], uMB[8], uMC[8], uMD[8];
uniform float uHasSeg;

float luma(vec3 c){ return dot(c, vec3(0.2126,0.7152,0.0722)); }
vec3 toLin(vec3 c){ return mix(c/12.92, pow((c+0.055)/1.055, vec3(2.4)), step(0.04045,c)); }
vec3 toSrgb(vec3 c){ c=max(c,0.); return mix(c*12.92, 1.055*pow(c,vec3(1.0/2.4))-0.055, step(0.0031308,c)); }
float sm(float a,float b,float x){ return smoothstep(a,b,x); }
vec3 rgb2hsv(vec3 c){ vec4 K=vec4(0.,-1./3.,2./3.,-1.); vec4 p=mix(vec4(c.bg,K.wz),vec4(c.gb,K.xy),step(c.b,c.g)); vec4 q=mix(vec4(p.xyw,c.r),vec4(c.r,p.yzx),step(p.x,c.r)); float d=q.x-min(q.w,q.y); float e=1e-10; return vec3(abs(q.z+(q.w-q.y)/(6.*d+e)), d/(q.x+e), q.x); }
vec3 hsv2rgb(vec3 c){ vec4 K=vec4(1.,2./3.,1./3.,3.); vec3 p=abs(fract(c.xxx+K.xyz)*6.-K.www); return c.z*mix(K.xxx, clamp(p-K.xxx,0.,1.), c.y); }
float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32+uSeed); return fract(p.x*p.y); }
float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
float bandW(float h, int k){ float c = float(k)/8.0; float d = abs(h-c); d = min(d, 1.0-d); return max(0., 1.0 - d*8.0); }
float skinW(vec3 c){ vec3 h = rgb2hsv(c); float hd = abs(h.x-0.06); hd=min(hd,1.-hd); return sm(0.10,0.04,hd) * sm(0.12,0.25,h.y) * sm(0.85,0.55,h.y) * sm(0.15,0.3,h.z); }

float brushAt(int k, vec2 cu){ if(k==0) return texture(uB0,cu).a; if(k==1) return texture(uB1,cu).a; if(k==2) return texture(uB2,cu).a; return texture(uB3,cu).a; }

float maskW(int i, vec2 cu, vec2 vv){
  vec4 a = uMA[i]; vec4 b = uMB[i]; int t = int(a.x+0.5); float w = 0.;
  if(t==0){ vec2 d = (cu-b.xy)/max(vec2(0.01),b.zw); d.y /= uAspect; float dd = length(d); float f=a.w/100.; w = 1.0 - sm(1.0-f*0.95, 1.0, dd); }
  else if(t==1){ float ang = radians(b.x); float pr = dot(cu-0.5, vec2(cos(ang),sin(ang)))+0.5; float hw = max(0.01,b.z)/2.; w = 1.0 - sm(b.y-hw, b.y+hw, pr); }
  else if(t==2){ w = brushAt(int(b.x+0.5), cu); }
  else if(t==3){ w = texture(uSeg, cu).r * uHasSeg; }
  else if(t==4){ w = (1.0 - texture(uSeg, cu).r) * uHasSeg; }
  else if(t==5){ w = texture(uSeg, cu).g; }
  if(a.y>0.5) w = 1.0-w;
  return w * a.z/100.;
}

vec3 localAdj(vec3 c, vec4 C, vec4 D, float lIn, float lMid, float lLarge){
  // C = exposure, contrast, highlights, shadows ; D = temp, tint, saturation, clarity(+dehaze)
  if(C.x!=0.) c *= pow(2.0, C.x*0.6);
  c.r += D.x/100.*0.12; c.b -= D.x/100.*0.12;
  c.g -= D.y/100.*0.1; c.rb += D.y/100.*0.03;
  if(C.y!=0.) c = (c-0.5)*(1.0+C.y/100.*0.6)+0.5;
  float lb = lLarge;
  c += C.w/100.*0.3*(1.-lb)*(1.-lb) + C.z/100.*0.3*lb*lb;
  c += D.w/100.*(lIn-lMid);
  float l = luma(c); c = l + (c-l)*(1.0+D.z/100.);
  return c;
}

void main(){
  vec2 vv = vUV;
  vec2 cu = uCrop.xy + vv*uCrop.zw;           // canvas coords (masks)
  vec2 d = cu-0.5; d.x *= uAspect; float r2 = dot(d,d);
  vec2 su = 0.5 + (cu-0.5)*(1.0 + uDistort*r2); // distortion-corrected sample coords
  vec4 src = texture(uSrc, su);
  vec3 c = src.rgb;
  vec3 tiny = texture(uTiny, su).rgb, small = texture(uSmall, su).rgb, mid = texture(uMid, su).rgb, large = texture(uLarge, su).rgb;
  float lIn = luma(c), lTiny = luma(tiny), lSmall = luma(small), lMid = luma(mid), lLarge = luma(large);
  vec4 seg = texture(uSeg, cu);

  // lens blur (before tone so bokeh gets the same grade)
  if(uLensAmt>0.){
    float bg;
    if(uLensSubj>0.5 && uHasSeg>0.5) bg = 1.0-seg.r;
    else { vec2 fd = cu-uFocus; fd.x*=uAspect; bg = sm(uFocusR*0.5, uFocusR*0.5+0.25, length(fd)); }
    vec3 lb = texture(uLens, su).rgb;
    float hl = sm(0.75,1.0,luma(lb)); lb *= 1.0 + hl*0.35*uLensAmt; // bokeh highlight bloom
    c = mix(c, lb, bg*min(1.0, uLensAmt*1.5));
  }
  // noise reduction
  if(uNoise>0.){ float e = sm(0.02,0.08,abs(lIn-lSmall)); c = mix(c, small, uNoise*0.85*(1.0-e)); }
  // skin retouch
  if(uSmooth>0. || uEven>0. || uBright!=0.){
    float sw = skinW(c);
    if(uHasSeg>0.5) sw *= mix(0.3,1.0,seg.r);
    float e = sm(0.03,0.10,abs(lIn-lMid));
    c = mix(c, mix(c, small, 0.85), sw*uSmooth*(1.0-e));
    vec3 hv = rgb2hsv(c); hv.x = mix(hv.x, 0.06, sw*uEven*0.5); c = mix(c, hsv2rgb(hv), sw*uEven);
    c *= 1.0 + uBright*0.25*sw;
  }
  // WB + exposure in linear light
  vec3 L = toLin(c);
  float tk = uTemp/100.;
  L *= vec3(exp(tk*0.32), exp(-uTint/100.*0.36*0.5), exp(-tk*0.32)) * vec3(exp(uTint/100.*0.18),1.0,exp(uTint/100.*0.18));
  L *= pow(2.0, uExp);
  L *= 1.0 + uLensVig * r2 * 1.2;
  // highlight roll-off
  float m = max(L.r,max(L.g,L.b)); if(m>0.85){ float k = (0.85 + (1.0-exp(-(m-0.85)*3.0))*0.15)/m; L *= k; }
  c = toSrgb(L);
  // tone: whites/blacks, contrast
  c = (c - uBl/100.*0.12*(1.0-c)*(1.0-c)) ;
  c = c + uWh/100.*0.25*c*c;
  float k = uCon/100.;
  vec3 cc = clamp(c,0.,1.);
  if(k>0.) c = mix(c, cc*cc*(3.0-2.0*cc), k); else if(k<0.) c = mix(c, vec3(0.5)+(c-0.5)*0.55, -k);
  // local shadows/highlights
  if(uSh!=0. || uHi!=0.){
    float lb = lLarge;
    float sw = (1.0-lb)*(1.0-lb), hw = lb*lb;
    c += uSh/100.*0.35*sw*(1.0 + 0.5*(lb<0.3?1.0:0.0)) + uHi/100.*0.35*hw;
  }
  // curves
  c = clamp(c,0.,1.);
  c = vec3(texture(uCurve, vec2(c.r*255./256.+0.5/256., 0.5)).r, texture(uCurve, vec2(c.g*255./256.+0.5/256., 0.5)).g, texture(uCurve, vec2(c.b*255./256.+0.5/256., 0.5)).b);
  // clarity / texture
  float lC = luma(c);
  if(uClar!=0.){ float mw = 1.0 - pow(abs(2.0*lC-1.0), 2.0); c += uClar*0.9*(lIn-lMid)*mw; }
  if(uTex!=0.){ c += uTex*0.8*(lIn-lSmall); }
  // dehaze
  if(uDehaze!=0.){
    float t = clamp(uDehaze*0.35, -0.4, 0.4);
    if(t>0.){ c = (c - t*0.9)/(1.0-t); c = mix(c, c*vec3(1.0,1.0,0.98), t); } else { c = mix(c, vec3(0.85,0.86,0.88), -t); }
  }
  // vibrance / saturation
  float l2 = luma(c);
  vec3 hsv = rgb2hsv(clamp(c,0.,1.));
  if(uVib!=0.){ float sk = 1.0-0.5*skinW(clamp(c,0.,1.)); float amt = uVib*(1.0-hsv.y)*sk; c = l2 + (c-l2)*(1.0+amt); }
  if(uSat!=0.){ c = l2 + (c-l2)*(1.0+uSat); }
  // HSL mix + B&W
  hsv = rgb2hsv(clamp(c,0.,1.));
  float dh=0., ds=0., dl=0., bwl=0.;
  for(int i=0;i<8;i++){ float w = bandW(hsv.x,i); dh += uMixH[i]*w; ds += uMixS[i]*w; dl += uMixL[i]*w; }
  if(uBW>0.5){ float base = luma(c); c = vec3(clamp(base + dl/100.*0.35*hsv.y, 0., 1.)); }
  else if(dh!=0.||ds!=0.||dl!=0.){ hsv.x = fract(hsv.x + dh/100.*0.08); hsv.y = clamp(hsv.y*(1.0+ds/100.),0.,1.); hsv.z = clamp(hsv.z*(1.0+dl/100.*0.5*hsv.y),0.,1.5); c = hsv2rgb(hsv); }
  // color grading
  { float l = luma(c); float piv = 0.5 + uGBal/100.*0.3, wd = 0.2 + uGBlend/100.*0.45;
    float ws = 1.0 - sm(piv-wd, piv, l), wh = sm(piv, piv+wd, l), wm = max(0., 1.0-ws-wh);
    vec3 sh = uGS*ws + uGM*wm + uGH*wh + uGG; c += sh - luma(sh); }
  // style match (YCbCr stats transfer)
  if(uStyle>0.){
    float y = dot(c, vec3(0.299,0.587,0.114)); float cb=(c.b-y)*0.564, cr=(c.r-y)*0.713;
    vec3 v = vec3(y,cb,cr);
    vec3 t = (v-uSMs)*clamp(uSSr/max(uSSs,vec3(1e-3)), vec3(0.5,0.4,0.4), vec3(2.0,2.5,2.5)) + uSMr;
    v = mix(v, t, vec3(uStyle*0.7, uStyle, uStyle));
    c = vec3(v.x+1.403*v.z, v.x-0.344*v.y-0.714*v.z, v.x+1.773*v.y);
  }
  // local masks
  for(int i=0;i<8;i++){
    if(i>=uMaskN) break;
    float w = maskW(i, cu, vv);
    if(w<0.002) continue;
    vec3 a = localAdj(c, uMC[i], uMD[i], lIn, lMid, lLarge);
    c = mix(c, a, w);
  }
  // sharpen
  if(uSharp>0.){ float det = lIn - lTiny; c += uSharp*2.2*det; }
  // glow
  if(uGlowAmt>0.){ vec3 gl = texture(uGlow, su).rgb; vec3 hlg = max(gl-0.45, 0.)*1.8; c = 1.0 - (1.0-c)*(1.0 - hlg*uGlowAmt); }
  // vignette
  if(uVig!=0.){
    vec2 q = vv-0.5; float dd = length(q*vec2(1.0, 1.0))*1.414;
    float mp = uVigMid/100.; float fe = uVigFeather/100.;
    float w = sm(mp*0.9-fe*0.5, mp*0.9+0.4+fe*0.3, dd);
    if(uVig<0.) c *= 1.0 + uVig*w*0.9; else c = mix(c, vec3(1.0), uVig*w*0.8);
  }
  // grain
  if(uGrain>0.){
    float gs = (1.0 + uGrainSize/100.*3.5) * uMaxDim/1600.;
    vec2 gp = vv*vec2(uAspect*uCrop.z/uCrop.w,1.0)*uMaxDim/gs/ max(uAspect*uCrop.z/uCrop.w,1.0);
    float n = vnoise(gp)*0.6 + hash(gp*3.1)*0.4;
    float l = luma(c);
    c += (n-0.5)*uGrain*0.22*(1.2-abs(2.0*l-1.0)*0.6);
  }
  if(uOverlay>=0){ float w = maskW(uOverlay, cu, vv); float kk = w*0.55; c = vec3(c.r+(1.0-c.r)*kk, c.g*(1.0-kk), c.b*(1.0-kk)); }
  o = vec4(clamp(c,0.,1.), src.a);
}`;

function compile(gl, vs, fs) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('Shader: ' + gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  gl.bindAttribLocation(p, 0, 'aPos');
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('Link: ' + gl.getProgramInfoLog(p));
  const u = {};
  const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(p, i); const name = info.name.replace(/\[0\]$/, ''); u[name] = gl.getUniformLocation(p, info.name); }
  return { p, u };
}

export class Engine {
  constructor(canvas) {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl2', { preserveDrawingBuffer: true, premultipliedAlpha: false, antialias: false });
    if (!gl) throw new Error('WebGL2 is not available');
    this.gl = gl;
    this.main = compile(gl, VS, FS_MAIN);
    this.blur = compile(gl, VS, FS_BLUR);
    this.copy = compile(gl, VS, FS_COPY);
    const vb = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vb);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    this.vao = gl.createVertexArray();
    gl.bindVertexArray(this.vao);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.blurCache = new Map();
    this.curveTex = this.tex(); this.segTex = this.tex(); this.hasSeg = false;
    this.empty = this.tex();
    gl.bindTexture(gl.TEXTURE_2D, this.empty);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));
    gl.bindTexture(gl.TEXTURE_2D, this.segTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
    this.brushTex = [this.tex(), this.tex(), this.tex(), this.tex()];
    this.curveKey = '';
  }

  tex() {
    const gl = this.gl, t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }

  upload(t, source) {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  }

  /** Sets the geometry canvas (rotated/straightened/healed, uncropped) as input. */
  setSource(canvas) {
    const gl = this.gl;
    if (!this.srcTex) this.srcTex = this.tex();
    this.upload(this.srcTex, canvas);
    this.sw = canvas.width; this.sh = canvas.height;
    for (const v of this.blurCache.values()) { gl.deleteTexture(v.tex); }
    this.blurCache.clear();
  }

  /** R = subject confidence, G = sky. hasSubject tells whether R is valid. */
  setSegmentation(canvas, hasSubject) {
    if (canvas) this.upload(this.segTex, canvas);
    if (hasSubject != null) this.hasSeg = !!hasSubject;
  }

  fbo(w, h) {
    const gl = this.gl, t = this.tex();
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    const f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return { t, f, w, h };
  }

  pass(prog, target, w, h, setup) {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.f : null);
    gl.viewport(0, 0, w, h);
    gl.useProgram(prog.p);
    gl.uniform1f(prog.u.uFlip, target ? 0 : 1);
    setup(prog.u);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  /** Gaussian blur of the source with sigma = rel * maxDim (cached). */
  blurred(rel) {
    const key = rel.toFixed(5);
    const hit = this.blurCache.get(key);
    if (hit) return hit.tex;
    const gl = this.gl;
    const sigma = Math.max(0.5, rel * Math.max(this.sw, this.sh));
    const scale = Math.min(1, 3 / sigma);
    let w = this.sw, h = this.sh, cur = this.srcTex;
    const tw = Math.max(2, Math.round(this.sw * scale)), th = Math.max(2, Math.round(this.sh * scale));
    const temps = [];
    // progressive halving (anti-aliased downscale)
    while (w / 2 >= tw) {
      const nw = Math.max(tw, Math.round(w / 2)), nh = Math.max(th, Math.round(h / 2));
      const f = this.fbo(nw, nh); temps.push(f);
      const src = cur;
      this.pass(this.copy, f, nw, nh, (u) => { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src); gl.uniform1i(u.uT, 0); });
      cur = f.t; w = nw; h = nh;
    }
    const s2 = Math.max(0.5, sigma * (w / this.sw));
    const a = this.fbo(w, h), b = this.fbo(w, h);
    const src0 = cur;
    this.pass(this.blur, a, w, h, (u) => { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src0); gl.uniform1i(u.uT, 0); gl.uniform2f(u.uDir, 1 / w, 0); gl.uniform1f(u.uSigma, Math.min(4, s2)); });
    this.pass(this.blur, b, w, h, (u) => { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, a.t); gl.uniform1i(u.uT, 0); gl.uniform2f(u.uDir, 0, 1 / h); gl.uniform1f(u.uSigma, Math.min(4, s2)); });
    for (const f of temps) { gl.deleteFramebuffer(f.f); gl.deleteTexture(f.t); }
    gl.deleteFramebuffer(a.f); gl.deleteTexture(a.t); gl.deleteFramebuffer(b.f);
    this.blurCache.set(key, { tex: b.t });
    if (this.blurCache.size > 14) { const k0 = this.blurCache.keys().next().value; gl.deleteTexture(this.blurCache.get(k0).tex); this.blurCache.delete(k0); }
    return b.t;
  }

  /** Renders params to the canvas. crop = override (e.g. full canvas in crop mode). overlayId = mask to tint red. */
  render(p, { crop = null, overlayId = null } = {}) {
    if (!this.srcTex) return;
    const gl = this.gl;
    const cr = crop || p.geometry.crop;
    const cw = Math.max(1e-3, cr.r - cr.l), ch = Math.max(1e-3, cr.b - cr.t);
    const W = Math.max(1, Math.round(this.sw * cw)), H = Math.max(1, Math.round(this.sh * ch));
    if (this.canvas.width !== W || this.canvas.height !== H) { this.canvas.width = W; this.canvas.height = H; }
    const aspect = this.sw / this.sh;
    const ck = JSON.stringify(p.curves);
    if (ck !== this.curveKey) {
      gl.bindTexture(gl.TEXTURE_2D, this.curveTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, curveData(p.curves));
      this.curveKey = ck;
    }
    const fx = p.effects, L = p.light, C = p.color;
    const prof = PROFILES[p.profile] || {};
    const tiny = this.blurred(0.0007), small = this.blurred(0.0025), mid = this.blurred(0.012), large = this.blurred(0.035);
    const lens = p.lensBlur.amount > 0.5 ? this.blurred(p.lensBlur.amount / 100 * 0.02 + 0.002) : this.empty;
    const glow = fx.glowAmount > 0 ? this.blurred(0.008 + fx.glowRadius / 100 * 0.04) : this.empty;

    // masks
    const masks = p.masks.filter((m) => m.amount > 0.5 && (m.type !== 'brush' || m.strokes.length) && ((m.type !== 'subject' && m.type !== 'background') || this.hasSeg)).slice(0, 8);
    let bi = 0;
    const MA = new Float32Array(32), MB = new Float32Array(32), MC = new Float32Array(32), MD = new Float32Array(32);
    let overlay = -1;
    const typeCode = { radial: 0, linear: 1, brush: 2, subject: 3, background: 4, sky: 5, person: 3 };
    masks.forEach((m, i) => {
      const t = typeCode[m.type] ?? 0;
      MA.set([t, m.invert ? 1 : 0, m.amount, m.feather], i * 4);
      if (t === 0) MB.set([m.cx, m.cy, m.rx, m.ry], i * 4);
      else if (t === 1) MB.set([m.angle, m.position, m.width, 0], i * 4);
      else if (t === 2) {
        if (bi < 4) { this.upload(this.brushTex[bi], brushCanvas(m, aspect)); MB.set([bi, 0, 0, 0], i * 4); bi++; } else MA[i * 4 + 2] = 0;
      }
      const a = m.adj;
      MC.set([a.exposure, a.contrast, a.highlights, a.shadows], i * 4);
      MD.set([a.temp, a.tint, a.saturation, a.clarity + a.dehaze * 0.5], i * 4);
      if (m.id === overlayId) overlay = i;
    });
    if (overlay < 0 && overlayId != null) {
      const m = p.masks.find((x) => x.id === overlayId);
      if (m && masks.length < 8 && (m.type !== 'brush' || m.strokes.length)) {
        const i = masks.length; const t = typeCode[m.type] ?? 0;
        MA.set([t, m.invert ? 1 : 0, 100, m.feather], i * 4);
        if (t === 0) MB.set([m.cx, m.cy, m.rx, m.ry], i * 4); else if (t === 1) MB.set([m.angle, m.position, m.width, 0], i * 4);
        else if (t === 2 && bi < 4) { this.upload(this.brushTex[bi], brushCanvas(m, aspect)); MB.set([bi, 0, 0, 0], i * 4); bi++; }
        overlay = i;
      }
    }

    const g = p.grading;
    const hueRGB = (h, s, k) => { const hh = h / 360; const c = [0, 1, 2].map((j) => { const v = Math.abs(((hh * 6 + [0, 4, 2][j]) % 6) - 3) - 1; return Math.max(0, Math.min(1, v)) - 0.5; }); return c.map((v) => v * s / 100 * k); };

    this.pass(this.main, null, W, H, (u) => {
      const bind = (unit, t, name) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u[name], unit); };
      bind(0, this.srcTex, 'uSrc'); bind(1, tiny, 'uTiny'); bind(2, small, 'uSmall'); bind(3, mid, 'uMid'); bind(4, large, 'uLarge');
      bind(5, lens, 'uLens'); bind(6, glow, 'uGlow'); bind(7, this.curveTex, 'uCurve'); bind(8, this.segTex, 'uSeg');
      for (let k = 0; k < 4; k++) bind(9 + k, this.brushTex[k], 'uB' + k);
      gl.uniform4f(u.uCrop, cr.l, cr.t, cw, ch);
      gl.uniform1f(u.uAspect, aspect);
      gl.uniform1f(u.uDistort, -p.optics.distortion / 100 * 0.25);
      gl.uniform1f(u.uMaxDim, Math.max(W, H));
      gl.uniform1f(u.uSeed, 0.37);
      gl.uniform1f(u.uExp, L.exposure + (prof.exp || 0));
      gl.uniform1f(u.uCon, L.contrast + (prof.con || 0));
      gl.uniform1f(u.uHi, L.highlights); gl.uniform1f(u.uSh, L.shadows); gl.uniform1f(u.uWh, L.whites); gl.uniform1f(u.uBl, L.blacks + (prof.bl || 0));
      gl.uniform1f(u.uTemp, C.temp + (prof.temp || 0)); gl.uniform1f(u.uTint, C.tint);
      gl.uniform1f(u.uVib, (C.vibrance + (prof.vib || 0)) / 100); gl.uniform1f(u.uSat, (C.saturation + (prof.sat || 0)) / 100);
      gl.uniform1f(u.uBW, C.bw || prof.bw ? 1 : 0);
      gl.uniform1fv(u.uMixH, p.mix.hue); gl.uniform1fv(u.uMixS, p.mix.sat); gl.uniform1fv(u.uMixL, p.mix.lum);
      gl.uniform3fv(u.uGS, hueRGB(g.shadowHue, g.shadowSat, 0.28)); gl.uniform3fv(u.uGM, hueRGB(g.midHue, g.midSat, 0.22)); gl.uniform3fv(u.uGH, hueRGB(g.highHue, g.highSat, 0.25));
      gl.uniform3fv(u.uGG, hueRGB(g.globalHue ?? 30, g.globalSat ?? 0, 0.2)); gl.uniform1f(u.uGBal, g.balance ?? 0); gl.uniform1f(u.uGBlend, g.blending ?? 50);
      gl.uniform1f(u.uTex, fx.texture / 100); gl.uniform1f(u.uClar, (fx.clarity + (prof.clar || 0)) / 100); gl.uniform1f(u.uDehaze, fx.dehaze / 100);
      gl.uniform1f(u.uVig, (fx.vigAmount + (prof.vig || 0)) / 100); gl.uniform1f(u.uVigMid, fx.vigMidpoint); gl.uniform1f(u.uVigFeather, fx.vigFeather);
      gl.uniform1f(u.uGrain, (fx.grainAmount + (prof.grain || 0)) / 100); gl.uniform1f(u.uGrainSize, fx.grainSize);
      gl.uniform1f(u.uGlowAmt, fx.glowAmount / 100); gl.uniform1f(u.uLensVig, p.optics.vignetting / 100 * 0.6);
      gl.uniform1f(u.uSharp, p.detail.sharpen / 150); gl.uniform1f(u.uNoise, p.detail.noise / 100);
      gl.uniform1f(u.uLensAmt, p.lensBlur.amount / 100); gl.uniform1f(u.uLensSubj, p.lensBlur.useSubject ? 1 : 0);
      gl.uniform1f(u.uFocusR, p.lensBlur.focusRange / 100); gl.uniform2f(u.uFocus, p.lensBlur.focusX, p.lensBlur.focusY);
      gl.uniform1f(u.uSmooth, p.retouch.smoothSkin / 100); gl.uniform1f(u.uEven, p.retouch.evenTone / 100); gl.uniform1f(u.uBright, p.retouch.brightenSkin / 100);
      const st = p.style;
      gl.uniform1f(u.uStyle, st && this.stats ? st.amount / 100 : 0);
      if (st && this.stats) {
        gl.uniform3fv(u.uSMs, this.stats.mean); gl.uniform3fv(u.uSSs, this.stats.std);
        gl.uniform3fv(u.uSMr, st.mean); gl.uniform3fv(u.uSSr, st.std);
      }
      gl.uniform1i(u.uMaskN, masks.length); gl.uniform1i(u.uOverlay, overlay);
      gl.uniform4fv(u.uMA, MA); gl.uniform4fv(u.uMB, MB); gl.uniform4fv(u.uMC, MC); gl.uniform4fv(u.uMD, MD);
      gl.uniform1f(u.uHasSeg, this.hasSeg ? 1 : 0);
    });
  }
}

/** Camera-profile style offsets (like the Android "Profiles"). */
export const PROFILES = {
  color: {}, vivid: { sat: 15, vib: 15, con: 10 }, portrait: { temp: 4, vib: -5, con: -5 }, landscape: { sat: 10, clar: 12, vib: 15 },
  neutral: { con: -12, sat: -10 }, vintage: { sat: -20, temp: 10, bl: -20, grain: 15 }, mono: { bw: true }, mono_high: { bw: true, con: 35 },
  matte: { bl: -30, con: -10 }, cinema: { con: 12, sat: -12, temp: -4 }, warm: { temp: 15 }, cool: { temp: -15 },
};

/** YCbCr mean / std of an image (for style matching). */
export function yccStats(canvas) {
  const s = document.createElement('canvas');
  const k = Math.min(1, 256 / Math.max(canvas.width, canvas.height));
  s.width = Math.max(1, Math.round(canvas.width * k)); s.height = Math.max(1, Math.round(canvas.height * k));
  const x = s.getContext('2d', { willReadFrequently: true }); x.drawImage(canvas, 0, 0, s.width, s.height);
  const d = x.getImageData(0, 0, s.width, s.height).data;
  const sum = [0, 0, 0], sq = [0, 0, 0]; let n = 0;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255;
    const y = 0.299 * r + 0.587 * g + 0.114 * b, cb = (b - y) * 0.564, cr = (r - y) * 0.713;
    const v = [y, cb, cr];
    for (let j = 0; j < 3; j++) { sum[j] += v[j]; sq[j] += v[j] * v[j]; }
    n++;
  }
  const mean = sum.map((v) => v / n);
  const std = sq.map((v, j) => Math.sqrt(Math.max(1e-6, v / n - mean[j] * mean[j])));
  return { mean, std };
}

/** Heuristic sky mask: blue/bright regions connected to the top edge. Returns a canvas (G channel = sky). */
export function skyMask(canvas) {
  const S = 128;
  const k = S / Math.max(canvas.width, canvas.height);
  const w = Math.max(4, Math.round(canvas.width * k)), h = Math.max(4, Math.round(canvas.height * k));
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(canvas, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h).data;
  const score = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const r = d[i * 4] / 255, g = d[i * 4 + 1] / 255, b = d[i * 4 + 2] / 255;
    const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    const blue = b - Math.max(r, g * 0.9);
    score[i] = Math.max(0, Math.min(1, (blue * 4 + 0.3) * (l > 0.25 ? 1 : 0) + (l > 0.82 ? 0.6 : 0)));
  }
  // flood fill from top rows
  const vis = new Uint8Array(w * h), q = [];
  for (let xx = 0; xx < w; xx++) if (score[xx] > 0.35) { vis[xx] = 1; q.push(xx); }
  while (q.length) {
    const i = q.pop(), xx = i % w, yy = (i / w) | 0;
    if (yy > h * 0.72) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = xx + dx, ny = yy + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const j = ny * w + nx; if (vis[j]) continue;
      const di = Math.abs(d[i * 4] - d[j * 4]) + Math.abs(d[i * 4 + 1] - d[j * 4 + 1]) + Math.abs(d[i * 4 + 2] - d[j * 4 + 2]);
      if (score[j] > 0.3 && di < 60) { vis[j] = 1; q.push(j); }
    }
  }
  const out = x.createImageData(w, h);
  let cnt = 0;
  for (let i = 0; i < w * h; i++) { const v = vis[i] ? 255 : 0; cnt += vis[i]; out.data[i * 4 + 1] = v; out.data[i * 4 + 3] = 255; }
  x.putImageData(out, 0, 0);
  // soften
  const o = document.createElement('canvas'); o.width = w; o.height = h;
  const ox = o.getContext('2d');
  ox.drawImage(c, 0, 0);
  for (let p = 0; p < 2; p++) { ox.globalAlpha = 0.5; ox.drawImage(o, 1, 0); ox.drawImage(o, -1, 0); ox.drawImage(o, 0, 1); ox.drawImage(o, 0, -1); }
  ox.globalAlpha = 1;
  return { canvas: o, coverage: cnt / (w * h) };
}

/** Histogram-based one-tap enhancement (mirrors the Android AutoEnhance). */
export function autoEnhance(canvas, base) {
  const s = document.createElement('canvas');
  const k = Math.min(1, 320 / Math.max(canvas.width, canvas.height));
  s.width = Math.max(1, Math.round(canvas.width * k)); s.height = Math.max(1, Math.round(canvas.height * k));
  const x = s.getContext('2d', { willReadFrequently: true }); x.drawImage(canvas, 0, 0, s.width, s.height);
  const d = x.getImageData(0, 0, s.width, s.height).data;
  const hist = new Float32Array(256); let n = 0, rs = 0, gs = 0, bs = 0, cn = 0, satSum = 0;
  const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], g = d[i + 1], b = d[i + 2];
    const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    hist[Math.round(l)]++; n++;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b); satSum += mx ? (mx - mn) / mx : 0;
    if (l > 40 && l < 230) { rs += lin(r); gs += lin(g); bs += lin(b); cn++; }
  }
  const pct = (q) => { let acc = 0; for (let i = 0; i < 256; i++) { acc += hist[i]; if (acc >= q * n) return i / 255; } return 1; };
  const p1 = pct(0.01), p5 = pct(0.05), p50 = pct(0.5), p95 = pct(0.95), p99 = pct(0.99);
  const p = clone(base);
  const target = 0.46;
  p.light.exposure = +Math.max(-1.2, Math.min(1.4, Math.log2(target / Math.max(0.03, p50)) * 0.55)).toFixed(2);
  const spread = p95 - p5;
  p.light.contrast = Math.round(Math.max(-5, Math.min(25, (0.40 - spread) * 100)));
  p.light.highlights = Math.round(p99 > 0.97 ? -45 : p95 > 0.9 ? -25 : -10);
  p.light.shadows = Math.round(p5 < 0.04 ? 35 : p5 < 0.1 ? 20 : 8);
  p.light.whites = Math.round(Math.max(-20, Math.min(25, (0.96 - p99) * 120)));
  p.light.blacks = Math.round(Math.max(-25, Math.min(15, (p1 - 0.02) * -150)));
  if (cn > 50) {
    const r = rs / cn, g = gs / cn, b = bs / cn;
    const temp = Math.max(-100, Math.min(100, Math.log(b / r) / 0.64 * 100));
    p.color.temp = Math.round(temp * 0.6); p.color.wb = 'auto';
    p.color.tint = Math.round(Math.max(-40, Math.min(40, -Math.log(((r + b) / 2) / g) / 0.36 * 100 * 0.5)));
  }
  const avgSat = satSum / n;
  p.color.vibrance = Math.round(avgSat < 0.25 ? 22 : avgSat < 0.4 ? 12 : 4);
  p.effects.clarity = 8; p.effects.dehaze = spread < 0.5 ? 8 : 0; p.detail.sharpen = Math.max(p.detail.sharpen, 25);
  return p;
}
