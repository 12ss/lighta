// Minimal CORS proxy for Light A (Cloudflare Workers, free plan).
// Deploy: dash.cloudflare.com → Workers → Create → paste this → Deploy.
// Then put the worker URL (https://xxx.workers.dev) in Light A → Settings → "CORS proxy URL".
// Only forwards to the Magnific/Freepik API and their image CDNs.
const ALLOW = [/^https:\/\/api\.(magnific|freepik)\.com\//, /^https:\/\/[a-z0-9.-]*(freepik|magnific|amazonaws|googleapis|cloudfront)\.[a-z.]+\//];
export default {
  async fetch(req) {
    const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS', 'Access-Control-Allow-Headers': '*' };
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    const target = new URL(req.url).searchParams.get('url');
    if (!target || !ALLOW.some((r) => r.test(target))) return new Response('Not allowed', { status: 403, headers: cors });
    const h = new Headers(req.headers); h.delete('origin'); h.delete('referer'); h.delete('host');
    const r = await fetch(target, { method: req.method, headers: h, body: req.method === 'POST' ? await req.arrayBuffer() : undefined });
    const out = new Headers(r.headers); for (const [k, v] of Object.entries(cors)) out.set(k, v);
    return new Response(r.body, { status: r.status, headers: out });
  },
};
