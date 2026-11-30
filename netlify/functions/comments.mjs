// GET    /api/comments?kiosk=tpo          -> { comments: [...] }
// POST   /api/comments?kiosk=tpo          body: one comment, or { comments: [...] } to import several
// DELETE /api/comments?kiosk=tpo&id=...   removes one comment
//
// Comments are stored in Netlify Blobs. If the site has a GITHUB_TOKEN environment variable
// (fine-grained token, Contents read/write on this repository only), every change is also copied to
// comments/<kiosk>.json on the review-comments branch, so Context can read and action them from the repo.
// That branch isn't published, so these copies never trigger a site rebuild.
import { getStore } from '@netlify/blobs';
import { handle } from '../lib/comments-core.mjs';

const REPO = process.env.GITHUB_REPO || 'CNTXTDigital/gaf-kiosks-review';
const BRANCH = 'review-comments';

async function mirror(kiosk, store) {
  const token = process.env.GITHUB_TOKEN;
  if (!token) return;
  const { blobs } = await store.list({ prefix: kiosk + '/' });
  const comments = (await Promise.all(blobs.map(b => store.get(b.key, { type: 'json' })))).filter(Boolean)
    .sort((a, b) => (a.t < b.t ? -1 : 1));
  const file = `comments/${kiosk}.json`, api = `https://api.github.com/repos/${REPO}/contents/${file}`;
  const headers = { authorization: `Bearer ${token}`, accept: 'application/vnd.github+json', 'user-agent': 'gaf-kiosks-review' };
  const content = Buffer.from(JSON.stringify({ kiosk, updated: new Date().toISOString(), comments }, null, 2) + '\n').toString('base64');
  for (let attempt = 0; attempt < 3; attempt++) {
    const cur = await fetch(`${api}?ref=${BRANCH}`, { headers });
    const sha = cur.ok ? (await cur.json()).sha : undefined;
    const put = await fetch(api, { method: 'PUT', headers, body: JSON.stringify({ message: `Review comments: ${kiosk} (${comments.length})`, content, branch: BRANCH, sha }) });
    if (put.ok || ![409, 422].includes(put.status)) return;   // 409/422: someone else wrote first, so retry with the new sha
  }
}

export default async (req, context) => {
  const store = getStore({ name: 'review-comments', consistency: 'strong' });
  const res = await handle(req, store);
  if (res.ok && req.method !== 'GET') {
    const kiosk = new URL(req.url).searchParams.get('kiosk');
    const job = mirror(kiosk, store).catch(e => console.error('GitHub copy failed:', e.message));
    if (context && typeof context.waitUntil === 'function') context.waitUntil(job); else await job;
  }
  return res;
};
export const config = { path: '/api/comments' };
