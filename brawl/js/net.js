// Online fights: a room code brings two browsers together, then they talk directly to each other.
// Both sides run the same fight and only swap button presses, so nobody's screen is "the real one".
(() => {
const ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }], KEYS = ['1', '2', '3', '4', 'throw', 'super'], now = () => performance.now(), wait = ms => new Promise(r => setTimeout(r, ms));
const pack = i => i.x + 1 | i.y + 1 << 2 | (i.cs < 0 ? 0 : 1) << 4 | KEYS.reduce((a, k, j) => a | (i.press.includes(k) ? 1 : 0) << j, 0) << 5;
const open = v => ({ x: Math.min(2, v & 3) - 1, y: Math.min(2, v >> 2 & 3) - 1, cs: v >> 4 & 1 ? 1 : -1, press: KEYS.filter((_, j) => v >> 5 + j & 1), hold: {} }), IDLE = pack({ x: 0, y: 0, cs: 1, press: [] });
const api = async (method, q, body) => { let r; try { r = await fetch(Net.url + q, { method, headers: body ? { 'content-type': 'application/json' } : {}, body: body && JSON.stringify(body), cache: 'no-store' }); } catch { throw new Error('Could not reach the website. Check your internet.'); } const j = await r.json().catch(() => ({})); if (!r.ok && r.status !== 404) throw new Error(j.error || 'The website could not open a room. Try again in a minute.'); return r.status === 404 ? null : j; };
const gathered = pc => new Promise(r => { if (pc.iceGatheringState === 'complete') return r(); const t = setTimeout(r, 2500); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); r(); } }); });
const Net = window.Net = {
  url: window.BRAWL_SITE?.rooms || '', on: false, slot: 0, rtt: 0, delay: 3, onlost: null, onmsg: null, run: 0,
  get available() { return !!(this.url && window.RTCPeerConnection); },
  setup() {
    this.close(true); const pc = this.pc = new RTCPeerConnection({ iceServers: ICE }), run = ++this.run; this.mine = new Map(); this.theirs = new Map(); this.waiting = new Map(); this.rid = 0; this.live = false; this.lostT = 0;
    const a = this.fast = pc.createDataChannel('fast', { negotiated: true, id: 1, ordered: false, maxRetransmits: 0 }), b = this.sure = pc.createDataChannel('sure', { negotiated: true, id: 2 }); a.binaryType = 'arraybuffer';
    a.onmessage = e => { if (run === this.run) this.take(e.data); }; b.onmessage = e => { if (run !== this.run || typeof e.data !== 'string' || e.data.length > 4000) return; let m; try { m = JSON.parse(e.data); } catch { return; } this.heard = now(); if (m && typeof m === 'object') this.msg(m); };
    this.opened = new Promise(r => { let n = 0; const f = () => { if (++n === 2) { this.on = true; this.heard = now(); r(true); } }; a.onopen = b.onopen = f; }); b.onclose = () => { if (run === this.run && this.on) this.lost('They left the match.'); };
    pc.onconnectionstatechange = () => { if (run === this.run && pc.connectionState === 'failed') this.lost(this.on ? 'The connection was lost.' : 'These two networks could not connect. Try the same Wi-Fi, or a different one.'); }; return pc;
  },
  async host(oncode, cancelled) {
    const pc = this.setup(); this.slot = 0; await pc.setLocalDescription(await pc.createOffer()); await gathered(pc); if (cancelled()) return false;
    const { code, key } = await api('POST', '', { offer: pc.localDescription.sdp }); if (cancelled()) return false; oncode(code); const t0 = now();
    while (!cancelled()) { const past = now() - t0; if (past > 6e5) throw new Error('Nobody joined in ten minutes, so the room closed.'); await wait(past < 6e4 ? 2000 : 4000); if (cancelled()) return false; const r = await api('GET', `?code=${code}&key=${key}`).catch(() => ({})); if (r === null) throw new Error('The room closed. Make a new one.'); if (r.answer) { await pc.setRemoteDescription({ type: 'answer', sdp: r.answer }); return this.settle(cancelled); } } return false;
  },
  async join(code, cancelled) {
    const pc = this.setup(); this.slot = 1; const r = await api('GET', '?code=' + encodeURIComponent(code)); if (cancelled()) return false; if (!r) throw new Error('No room has that code. Check it with your friend.'); await pc.setRemoteDescription({ type: 'offer', sdp: r.offer }); await pc.setLocalDescription(await pc.createAnswer()); await gathered(pc); if (cancelled()) return false;
    await api('POST', '', { code, answer: pc.localDescription.sdp }); return this.settle(cancelled);
  },
  async settle(cancelled) { const ok = await Promise.race([this.opened, wait(20000)]); if (cancelled()) return false; if (!ok) throw new Error('These two networks could not connect. Try the same Wi-Fi, or a different one.'); this.beat(); return true; },
  beat() { clearInterval(this.bt); this.bt = setInterval(() => { this.send({ t: 'p', a: now() }); if (now() - this.heard > 12000) this.lost('The connection was lost.'); }, 700); this.send({ t: 'p', a: now() }); },
  send(m) { try { if (this.sure?.readyState === 'open') this.sure.send(JSON.stringify(m)); } catch {} },
  msg(m) {
    if (m.t === 'p') return this.send({ t: 'q', a: m.a }); if (m.t === 'q') { const v = now() - m.a; if (v >= 0) this.rtt = this.rtt ? Math.min(v, this.rtt * .8 + v * .2) : v; return; }
    if (m.t === 's' && typeof m.tag === 'string') { const w = this.waiting.get(m.tag) || {}; w.data = m.data || {}; w.got = true; this.waiting.set(m.tag, w); w.done?.(w.data); return; }
    if (m.t === 'h') { this.their = m; return this.check(); } this.onmsg?.(m);
  },
  // both sides call this with the same name; it answers when both have arrived
  sync(tag, data = {}) { this.send({ t: 's', tag, data }); const w = this.waiting.get(tag) || {}; this.waiting.set(tag, w); return new Promise(r => { const f = d => { this.waiting.delete(tag); r(d); }; if (w.got) f(w.data); else w.done = f; }); },
  lost(why) { if (!this.pc) return; const f = this.onlost; this.close(); f?.(why); },
  close(quiet) { clearInterval(this.bt); this.on = this.live = false; this.run++; try { this.fast?.close(); this.sure?.close(); this.pc?.close(); } catch {} this.pc = this.fast = this.sure = null; this.rtt = 0; },
  // ---- one round of inputs ----
  begin(rid) { this.rid = rid; this.f = 0; this.live = true; this.mine = new Map(); if (this.theirRid !== rid) { this.theirs = new Map(); this.theirRid = rid; } this.top = this.delay - 1; this.ack = -1; this.have = this.have2(-1); this.seen = 0; this.hash = null; this.their = null; this.stall = 0; for (let i = 0; i < this.delay; i++) { this.mine.set(i, IDLE); this.theirs.set(i, IDLE); } this.have = this.have2(this.delay - 1); },
  have2(n) { while (this.theirs.has(n + 1)) n++; return n; },
  put(input) { const k = this.f + this.delay; if (!this.mine.has(k)) { this.mine.set(k, pack(input)); this.top = k; } },
  get wants() { return !this.mine.has(this.f + this.delay); },
  get ready() { return this.theirs.has(this.f); },
  next() { const k = this.f++, a = open(this.mine.get(k)), b = open(this.theirs.get(k)); this.mine.delete(k - 240); this.theirs.delete(k - 240); return this.slot ? [b, a] : [a, b]; },
  pump() { // every drawn frame: send everything they have not confirmed yet, so a lost packet costs nothing
    if (!this.pc || !this.rid || this.fast?.readyState !== 'open') return; const from = Math.max(this.delay, this.ack + 1), n = Math.min(48, this.top - from + 1), p = new Uint16Array(5 + Math.max(0, n)); p[0] = this.rid; p[1] = this.have + 1; p[2] = from; p[3] = this.f; p[4] = Math.max(0, n); for (let i = 0; i < n; i++) p[5 + i] = this.mine.get(from + i) ?? IDLE; try { if (this.fast.bufferedAmount < 20000) this.fast.send(p.buffer); } catch {}
  },
  take(d) {
    if (!(d instanceof ArrayBuffer) || d.byteLength < 10 || d.byteLength > 200 || d.byteLength % 2) return; const p = new Uint16Array(d), n = Math.min(p[4], p.length - 5); this.heard = now(); if (p[0] !== this.theirRid) { if (p[0] < (this.theirRid || 0)) return; this.theirs = new Map(); this.theirRid = p[0]; }
    for (let i = 0; i < n; i++) if (!this.theirs.has(p[2] + i)) this.theirs.set(p[2] + i, p[5 + i]); if (p[0] !== this.rid) return; this.ack = Math.max(this.ack, p[1] - 1); this.have = this.have2(this.have); this.seen = p[3]; this.seenT = now();
  },
  // run a touch slower when ahead of the other side, so both see the same moment
  pace() { if (!this.seenT) return 1; const ahead = this.f - (this.seen + (now() - this.seenT + this.rtt / 2) * .06); return ahead > 1.2 ? .95 : 1; },
  mark(f, h) { this.hash = { f, h, rid: this.rid }; this.send({ t: 'h', f, h, rid: this.rid }); (this.marks ||= new Map()).set(this.rid + ':' + f, h); if (this.marks.size > 12) this.marks.delete(this.marks.keys().next().value); this.check(); },
  check() { const t = this.their, h = t && this.marks?.get(t.rid + ':' + t.f); if (h !== undefined && t && t.rid === this.rid && h !== t.h) { this.their = null; this.ondrift?.(); } },
};
})();
