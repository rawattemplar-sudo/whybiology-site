// What each player has learned, kept in this browser only: questions, combos, ranks and colours.
(() => {
const KEY = 'biobrawl.progress', RANKS = [['Cell', 0], ['Tissue', 40], ['Organ', 120], ['Organ system', 260], ['Organism', 500]], NEED = [0, 0, 1, 3];   // NEED = rank that opens each colour
let S; const blank = () => ({ v: 1, n: 0, q: {}, f: {}, skin: {} });
try { S = JSON.parse(localStorage.getItem(KEY)); } catch {} if (!S || S.v !== 1 || !S.q || !S.f || !S.skin) S = blank();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
const id = q => { let h = 5381; for (const c of q[1]) h = (h * 33 ^ c.charCodeAt(0)) >>> 0; return h.toString(36); };
const me = f => { const o = S.f[f]; return o && typeof o === 'object' ? o : S.f[f] = { xp: 0, wins: 0, combos: [] }; };
const rank = f => { const x = me(f).xp; let r = 0; while (r < RANKS.length - 1 && x >= RANKS[r + 1][1]) r++; return r; };
// questions: [times seen, times wrong, step, the turn it is due again]. A miss comes back after 3 more questions, a right answer waits longer each time.
const WAIT = [3, 8, 20, 50, 120];
const chapter = (k, c) => { let n = 0, seen = 0, known = 0, wrong = 0, tries = 0; for (const q of QUESTIONS) if (q[0] === k && q[5] === c) { n++; const r = S.q[id(q)]; if (r) { seen++; tries += r[0]; wrong += r[1]; if (r[2] >= 2) known++; } } return { n, seen, known, wrong, tries }; };
window.Progress = {
  RANKS, chapter, rank, me, id, get data() { return S; },
  next(pool, asked) {
    const last = asked.slice(-3); let list = pool.filter(q => !last.includes(q)); if (!list.length) list = pool; const weak = {};
    const w = list.map(q => { const r = S.q[id(q)], c = weak[q[0] + q[5]] ??= (() => { const c = chapter(q[0], q[5]); return 1 + 2 * (c.tries ? c.wrong / c.tries : 0); })(); return c * (!r ? 3 : r[3] <= S.n ? (r[2] ? 3 : 12) : asked.includes(q) ? .02 : .25); });
    let x = Math.random() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < list.length; i++) if ((x -= w[i]) <= 0) return list[i]; return list[list.length - 1];
  },
  answer(q, ok) { const r = S.q[id(q)] ||= [0, 0, 0, 0]; S.n++; r[0]++; if (!ok) r[1]++; r[2] = ok ? Math.min(4, r[2] + 1) : 0; r[3] = S.n + WAIT[r[2]]; save(); },
  revise: () => QUESTIONS.filter(q => { const r = S.q[id(q)]; return r && r[1] && r[2] < 2; }),
  // returns the new rank name when these points raise it
  gain(f, xp, win) { const a = rank(f), o = me(f); o.xp += xp; if (win) o.wins++; save(); const b = rank(f); return b > a ? RANKS[b][0] : ''; },
  combo(f, name) { const o = me(f); if (o.combos.includes(name)) return ''; o.combos.push(name); return this.gain(f, 8); },
  open: (f, i) => rank(f) >= NEED[i], needs: i => RANKS[NEED[i]][0],
  skin(f, i) { if (i !== undefined) { S.skin[f] = i; save(); } const k = S.skin[f] | 0; return rank(f) >= (NEED[k] ?? 9) ? k : 0; },
  reset() { S = blank(); save(); },
};
})();
