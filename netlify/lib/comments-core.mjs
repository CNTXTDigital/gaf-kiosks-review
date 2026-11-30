// Shared review comments: one record per comment, stored under "<kiosk>/<id>".
// Kept separate from the Netlify wrapper so it can be tested with an in-memory store.
const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
});
const KIOSK = /^[a-z0-9-]{1,32}$/;
const ID = /^[a-z0-9]{4,40}$/;
const str = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
const num = (v, lo, hi) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : null);

export function clean(c) {
  if (!c || typeof c !== 'object' || !ID.test(c.id || '')) return null;
  const text = str(c.text, 4000).trim(), screen = str(c.screen, 120), x = num(c.x, 0, 1920), y = num(c.y, 0, 1080);
  if (!text || !screen || x === null || y === null) return null;
  return {
    id: c.id, screen, label: str(c.label, 200), x, y, text,
    author: str(c.author, 80), t: str(c.t, 40) || new Date().toISOString(),
    resolved: c.resolved === true, reopen: c.reopen === true, updated: new Date().toISOString(),
  };
}

export async function handle(req, store) {
  const url = new URL(req.url), kiosk = url.searchParams.get('kiosk') || '';
  if (!KIOSK.test(kiosk)) return json({ error: 'Unknown kiosk' }, 400);
  if (req.method === 'GET') {
    const { blobs } = await store.list({ prefix: kiosk + '/' });
    const comments = (await Promise.all(blobs.map(b => store.get(b.key, { type: 'json' })))).filter(Boolean);
    comments.sort((a, b) => (a.t < b.t ? -1 : 1));
    return json({ comments });
  }
  if (req.method === 'POST') {
    let body; try { body = await req.json(); } catch { return json({ error: 'Bad JSON' }, 400); }
    const list = Array.isArray(body.comments) ? body.comments.slice(0, 500) : [body];
    const saved = [];
    for (const raw of list) { const c = clean(raw); if (c) { await store.setJSON(`${kiosk}/${c.id}`, c); saved.push(c); } }
    if (!saved.length) return json({ error: 'Nothing valid to save' }, 400);
    return json({ ok: true, saved });
  }
  if (req.method === 'DELETE') {
    const id = url.searchParams.get('id') || '';
    if (!ID.test(id)) return json({ error: 'Bad id' }, 400);
    await store.delete(`${kiosk}/${id}`);
    return json({ ok: true });
  }
  return json({ error: 'Method not allowed' }, 405);
}
