// Magnific (formerly Freepik) API client for the web/iPhone version.
// Browsers enforce CORS: if direct calls are blocked, set a "CORS proxy URL" in Settings
// (see worker/cloudflare-worker.js). In the native (Capacitor) build, CapacitorHttp bypasses CORS.

const HOSTS = ['https://api.magnific.com', 'https://api.freepik.com'];

export class AiError extends Error {}

function cap() { return window.Capacitor?.Plugins?.CapacitorHttp; }

async function http(url, { method = 'GET', headers = {}, body = null } = {}) {
  const ch = cap();
  if (ch) {
    const r = await ch.request({ url, method, headers, data: body ? JSON.parse(body) : undefined, responseType: 'json' });
    return { status: r.status, json: async () => r.data, text: async () => (typeof r.data === 'string' ? r.data : JSON.stringify(r.data)) };
  }
  const r = await fetch(url, { method, headers, body });
  return { status: r.status, json: () => r.json(), text: () => r.text() };
}

export class Magnific {
  constructor(key, base, proxy) {
    this.key = key.trim();
    this.bases = [...new Set([(base || HOSTS[0]).replace(/\/+$/, ''), ...HOSTS])];
    this.proxy = (proxy || '').trim().replace(/\/+$/, '');
    this.working = null;
  }

  url(u) { return this.proxy ? `${this.proxy}/?url=${encodeURIComponent(u)}` : u; }

  async request(path, method, body) {
    const order = this.working ? [this.working, ...this.bases.filter((b) => b !== this.working)] : this.bases;
    let last = null;
    for (const b of order) {
      let r;
      try {
        r = await http(this.url(b + path), {
          method, body: body ? JSON.stringify(body) : null,
          headers: { 'x-magnific-api-key': this.key, 'x-freepik-api-key': this.key, 'Content-Type': 'application/json', Accept: 'application/json' },
        });
      } catch (e) {
        last = new AiError(this.proxy ? `Network error: ${e.message}` : 'The browser blocked the request (CORS). Add a CORS proxy URL in Settings, or use the native build.');
        continue;
      }
      const text = await r.text();
      if (r.status === 404 && !this.working) { last = new AiError(`404 at ${b}`); continue; }
      if (r.status < 200 || r.status > 299) {
        let msg = text; try { msg = JSON.parse(text).message || text; } catch {}
        if (r.status === 401 || r.status === 403) throw new AiError(`API key rejected (${r.status}). ${msg}`);
        if (r.status === 402) throw new AiError(`Not enough API credits (402). ${msg}`);
        if (r.status === 429) throw new AiError('Rate limit reached (429). Try again shortly.');
        throw new AiError(`HTTP ${r.status}: ${String(msg).slice(0, 300)}`);
      }
      this.working = b;
      return text ? JSON.parse(text) : {};
    }
    throw last || new AiError('Could not reach the AI server.');
  }

  static findUrl(o) {
    if (!o) return null;
    if (typeof o === 'string') return o.startsWith('http') ? o : null;
    if (Array.isArray(o)) { for (const v of o) { const u = Magnific.findUrl(v); if (u) return u; } return null; }
    if (typeof o === 'object') {
      for (const k of ['generated', 'high_resolution', 'url', 'image', 'result', 'images', 'output']) if (k in o) { const u = Magnific.findUrl(o[k]); if (u) return u; }
      for (const k of Object.keys(o)) { const u = Magnific.findUrl(o[k]); if (u) return u; }
    }
    return null;
  }

  async download(u) {
    const ch = cap();
    if (ch) {
      const r = await ch.request({ url: u, method: 'GET', responseType: 'blob' });
      const b64 = typeof r.data === 'string' ? r.data : '';
      return await (await fetch('data:image/png;base64,' + b64)).blob();
    }
    const r = await fetch(this.url(u));
    if (!r.ok) throw new AiError('Could not download the result image.');
    return await r.blob();
  }

  async task(path, body, onStatus, signal) {
    onStatus?.('Uploading…');
    const start = await this.request(path, 'POST', body);
    const direct = Magnific.findUrl(start);
    if (direct) return this.download(direct);
    const d0 = start.data || start;
    if (d0.base64) return (await fetch('data:image/png;base64,' + d0.base64.split(',').pop())).blob();
    const id = d0.task_id || d0.id;
    if (!id) throw new AiError('No task id in response.');
    let waited = 0, iv = 2000;
    for (;;) {
      if (signal?.aborted) throw new AiError('Cancelled');
      await new Promise((r) => setTimeout(r, iv)); waited += iv; if (iv < 5000) iv += 500;
      const r = await this.request(`${path}/${id}`, 'GET');
      const d = r.data || r;
      const st = String(d.status || '').toUpperCase();
      onStatus?.(st === 'CREATED' ? 'Queued…' : st === 'IN_PROGRESS' || st === 'PROCESSING' ? 'Processing…' : st.toLowerCase());
      if (st === 'FAILED' || st === 'ERROR') throw new AiError('AI task failed.');
      const u = Magnific.findUrl(d);
      if (u && (st === 'COMPLETED' || st === '' || st === 'SUCCESS')) { onStatus?.('Downloading…'); return this.download(u); }
      if (waited > 6 * 60000) throw new AiError('Timed out waiting for the AI result.');
    }
  }

  upscale(b64, scale, creativity, s, sig) { return this.task('/v1/ai/image-upscaler', { image: b64, scale_factor: scale, optimized_for: 'standard', creativity, hdr: 0, resemblance: 0, fractality: 0, engine: 'automatic' }, s, sig); }
  precision(b64, s, sig) { return this.task('/v1/ai/image-upscaler-precision', { image: b64, sharpen: 50, smart_grain: 7, ultra_detail: 30 }, s, sig); }
  relight(b64, prompt, s, sig) { return this.task('/v1/ai/image-relight', { image: b64, prompt, light_transfer_strength: 100, change_background: false, style: 'standard' }, s, sig); }
  style(b64, ref, strength, s, sig) { return this.task('/v1/ai/image-style-transfer', { image: b64, reference_image: ref, style_strength: strength, structure_strength: 60, is_portrait: false }, s, sig); }
  expand(b64, l, r, t, b, s, sig) { return this.task('/v1/ai/image-expand/flux-pro', { image: b64, left: l, right: r, top: t, bottom: b }, s, sig); }
  /** Text-to-image. Optional fields (aspect_ratio / resolution / reference_images) are dropped and retried if the model rejects them. */
  async generate(path, body, s, sig) {
    try { return await this.task(path, body, s, sig); }
    catch (e) {
      if (!/HTTP (400|422)/.test(e.message)) throw e;
      const b2 = { prompt: body.prompt }; if (body.reference_images) b2.reference_images = body.reference_images;
      try { return await this.task(path, b2, s, sig); } catch (e2) { if (!/HTTP (400|422)/.test(e2.message) || !b2.reference_images) throw e2; return this.task(path, { prompt: body.prompt }, s, sig); }
    }
  }
  edit(b64, prompt, s, sig) { return this.task('/v1/ai/gemini-2-5-flash-image-preview', { prompt, reference_images: [b64] }, s, sig); }

  async test() {
    try { await this.request('/v1/ai/image-upscaler/00000000-0000-0000-0000-000000000000', 'GET'); return 'OK'; } catch (e) {
      if (/rejected|CORS|Network/.test(e.message)) throw e;
      return `OK (${this.working || this.bases[0]})`;
    }
  }
}

/** Canvas → base64 JPEG (no data: prefix), long side capped. */
export function canvasB64(canvas, maxDim = 2048, q = 0.93) {
  const k = Math.min(1, maxDim / Math.max(canvas.width, canvas.height));
  let c = canvas;
  if (k < 1) { c = document.createElement('canvas'); c.width = Math.round(canvas.width * k); c.height = Math.round(canvas.height * k); c.getContext('2d').drawImage(canvas, 0, 0, c.width, c.height); }
  return c.toDataURL('image/jpeg', q).split(',')[1];
}
