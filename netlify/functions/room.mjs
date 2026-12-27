// Bio Brawl room codes: helps two players' browsers find each other, then steps out of the way.
// It holds only the two connection notes (no names, no accounts) and throws them away within ten minutes.
import { getStore } from '@netlify/blobs';

const LIFE = 10 * 60e3;          // a room lasts ten minutes
const DAILY_ROOMS = 1500;        // rooms per day for the whole site
const MAX = 12000;               // longest connection note accepted
const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ'; // no I, L or O, so codes are easy to read out

const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const rand = (n, set) => Array.from(crypto.getRandomValues(new Uint32Array(n)), v => set[v % set.length]).join('');
const isNote = s => typeof s === 'string' && s.length > 50 && s.length <= MAX && s.startsWith('v=0');
const isCode = s => typeof s === 'string' && /^[A-HJKMNP-Z]{5}$/.test(s);
const indiaDay = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);

export default async req => {
  const store = getStore({ name: 'brawl-rooms', consistency: 'strong' });
  try {
    if (req.method === 'POST') {
      const text = await req.text();
      if (text.length > MAX * 2) return json({ error: 'That request is too long.' }, 413);
      let b; try { b = JSON.parse(text); } catch { return json({ error: 'That request could not be read.' }, 400); }
      if (b?.code !== undefined) {                                   // the friend answers
        if (!isCode(b.code) || !isNote(b.answer)) return json({ error: 'That request could not be read.' }, 400);
        const room = await store.get('room-' + b.code, { type: 'json' });
        if (!room || Date.now() - room.at > LIFE) return json({ error: 'No room has that code.' }, 404);
        if (room.answer) return json({ error: 'That room is already full.' }, 409);
        await store.setJSON('room-' + b.code, { ...room, answer: b.answer });
        return json({ ok: true });
      }
      if (!isNote(b?.offer)) return json({ error: 'That request could not be read.' }, 400);
      const day = 'day-' + indiaDay(), used = +(await store.get(day)) || 0;
      if (used >= DAILY_ROOMS) return json({ error: 'Too many rooms were opened today. Try again tomorrow.' }, 429);
      await store.set(day, String(used + 1));
      if (used % 25 === 0) await sweep(store);
      let code; for (let i = 0; i < 5; i++) { code = rand(5, ABC); const old = await store.get('room-' + code, { type: 'json' }); if (!old || Date.now() - old.at > LIFE) break; }
      const key = rand(16, ABC);
      await store.setJSON('room-' + code, { at: Date.now(), key, offer: b.offer });
      return json({ code, key });
    }
    if (req.method === 'GET') {
      const q = new URL(req.url).searchParams, code = (q.get('code') || '').toUpperCase(), key = q.get('key');
      if (!isCode(code)) return json({ error: 'No room has that code.' }, 404);
      const room = await store.get('room-' + code, { type: 'json' });
      if (!room || Date.now() - room.at > LIFE) return json({ error: 'No room has that code.' }, 404);
      if (key === null) return room.answer ? json({ error: 'That room is already full.' }, 409) : json({ offer: room.offer });
      if (key !== room.key) return json({ error: 'No room has that code.' }, 404);
      if (room.answer) await store.delete('room-' + code);           // both sides have what they need
      return json(room.answer ? { answer: room.answer } : {});
    }
    return json({ error: 'Not allowed.' }, 405);
  } catch (e) {
    console.error('room error', e.message);
    return json({ error: 'The room service had a problem. Try again in a minute.' }, 500);
  }
};

async function sweep(store) {   // clear rooms nobody finished, and old day counts
  const { blobs } = await store.list({ prefix: 'room-' });
  await Promise.all(blobs.slice(0, 60).map(async b => { const r = await store.get(b.key, { type: 'json' }); if (!r || Date.now() - r.at > LIFE) await store.delete(b.key); }));
  const days = await store.list({ prefix: 'day-' }), today = 'day-' + indiaDay();
  await Promise.all(days.blobs.filter(b => b.key < today).map(b => store.delete(b.key)));
}

export const config = { path: '/api/room' };
