// WhyBiology: daily AI-scanner usage for the private /stats/ page.
import { getStore } from '@netlify/blobs';

export default async () => {
  const store = getStore('ai-caps');
  const days = {};
  try {
    const { blobs } = await store.list({ prefix: 'site-' });
    await Promise.all(blobs.map(async b => { const d = b.key.slice(5); days[d] = { day: d, scans: +(await store.get(b.key)) || 0 }; }));
    const tok = await store.list({ prefix: 'tok-' });
    await Promise.all(tok.blobs.map(async b => { const d = b.key.slice(4); const t = await store.get(b.key, { type: 'json' }); days[d] = { day: d, scans: 0, ...days[d], ...t }; }));
  } catch (e) {
    return new Response(JSON.stringify({ error: e.message }), { status: 500, headers: { 'content-type': 'application/json' } });
  }
  const list = Object.values(days).sort((a, b) => b.day.localeCompare(a.day)).slice(0, 60);
  return new Response(JSON.stringify({ days: list }), { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
};

export const config = { path: '/api/stats' };
