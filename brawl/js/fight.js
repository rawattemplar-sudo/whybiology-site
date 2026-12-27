// The rules: 60 fps fixed-step simulation. Rendering only reads from here.
(() => {
const { P, S, X, Rig, OFF } = Anim, V = THREE.Vector3, G = 17, RING = 5.2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const SEQ = { teacher: ['cross', 'hook', 'elbow', 'front', 'upper'], cyto: ['jab', 'cross', 'body', 'elbow', 'upper'], neura: ['front', 'round', 'side', 'spin', 'hop'], carcino: ['body', 'hook', 'hammer', 'elbow', 'upper'], meta: ['jab', 'back', 'low', 'spin', 'hop'] };
class Fighter {
  constructor(d, slot, tint) {
    this.d = d; this.slot = slot; this.rig = new Rig(d, tint); this.M = MOVES[d.id]; this.maxHp = d.hp;
    this.poses = {}; for (const k in X) this.poses[k] = P(X[k], k === 'stand' ? d.stance : {});
    this.atk = {}; for (const k in S) this.atk[k] = { w: P(S[k].w, k === 'jab' ? d.stance : {}), h: P(S[k].h), limb: S[k].limb };
    this.from = P({}, d.stance); this.tmp = P({}, d.stance); this.wins = 0; this.boost = { dmg: 1, def: 1 }; this.meter = 0; this.reset(1);
  }
  reset(full) {
    const s = this.slot ? 1 : -1; this.x = s * 1.25; this.z = 0; this.y = 0; this.vy = 0; this.vx = 0; this.vz = 0; this.yaw = this.slot ? Math.PI : 0;
    if (full) this.hp = this.lag = this.maxHp; this.set('free'); this.buf = {}; this.cr = 0; this.walk = 0; this.combo = 0; this.comboD = 0; this.jug = 0; this.usedB = this.usedW = this.usedS = false; this.move = null; this.tapT = -99; this.tapD = 0; this.upT = 0; this.dnT = 0; this.guardT = 0; this.stagger = 0; this.expr = null; this.flash = 0; this.pores = this.poreT = 0; this.adr = 0; this.adrU = false; this.slipT = 0; this.yT = 0; this.btn = null; this.held = {}; this.snap(1);
  }
  // remember where this step started, so drawing can show the moment in between two steps
  snap(now) { const o = this.o ||= {}; o.x = this.x; o.y = this.y; o.z = this.z; o.yaw = this.yaw; o.walk = this.walk; o.f = this.f; o.st = this.st; o.m = this.move; o.lean = this.lean || 0; if (now) { this.w ||= {}; this.view(1); } }
  view(k) {
    const o = this.o, w = this.w, far = Math.abs(this.x - o.x) + Math.abs(this.z - o.z) + Math.abs(this.y - o.y) > .9, l = (a, b) => a + (b - a) * k; if (far) k = 1;
    w.x = l(o.x, this.x); w.y = l(o.y, this.y); w.z = l(o.z, this.z); w.yaw = o.yaw + wrap(this.yaw - o.yaw) * k; w.walk = l(o.walk, this.walk); w.lean = l(o.lean, this.lean || 0);
    w.f = o.st === this.st && o.m === this.move && this.f >= o.f ? l(o.f, this.f) : this.f; return w;
  }
  set(st, n = 0) { this.st = st; this.f = 0; this.n = n; }
  get fx() { return Math.cos(this.yaw); } get fz() { return -Math.sin(this.yaw); }
  get ground() { return this.y <= .001; }
  get actionable() { return this.st === 'free' || this.st === 'dash' || this.st === 'bdash' || (this.st === 'side' && this.f > 9); }
}

class Fight {
  constructor(a, b, opt, ev) { this.p = [a, b]; this.opt = opt; this.ev = ev; this.t = 0; this.stop = 0; this.phase = 'intro'; this.pt = 0; this.round = 1; this.clock = 60 * 60; this.proj = []; this.cine = null; this.G = opt.twist === 'lowgrav' ? 8.5 : G; }
  startRound() { this.p.forEach(p => { p.reset(1); p.meter = Math.min(100, p.meter); }); this.phase = 'intro'; this.pt = 0; this.clock = 3600; this.stop = 0; this.proj = []; this.cine = null; this.lastHit = null; this.ev('round'); }
  step(inp) {
    this.t++; this.pt++;
    const [a, b] = this.p; a.snap(); b.snap(); for (const q of this.proj) { q.ox = q.x; q.oz = q.z; }
    for (const p of this.p) if (p.flash > 0) p.flash -= .09;
    if (this.phase === 'intro' && this.pt > 100) { this.phase = 'fight'; this.ev('fight'); }
    if (this.phase === 'fight' && this.opt.timer && !this.cine && --this.clock <= 0) this.endRound(a.hp / a.maxHp === b.hp / b.maxHp ? null : a.hp / a.maxHp > b.hp / b.maxHp ? a : b, 'time');
    // remember presses even while time is frozen
    for (const p of this.p) { const q = inp[p.slot]; if (q.cs) p.cs = q.cs; for (const k of q.press) p.buf[k] = this.t; }
    if (this.stop > 0) { this.stop--; return; }
    if (this.phase === 'ko' && this.pt === 210) { const w = this.winner; if (w && w.hp > 0 && w.y < .01) { w.set('win'); this.ev('winpose', w); } }
    if (this.phase === 'ko' && this.pt === 370) { this.phase = 'over'; this.ev('roundover', this.winner); }
    const live = this.phase === 'fight';
    for (const p of this.p) this.update(p, this.p[1 - p.slot], live ? inp[p.slot] : { x: 0, y: 0, press: [], hold: {} });
    this.push(a, b); this.hits(); this.projectiles();
    if (this.opt.online) for (const p of this.p) for (const k of ['x', 'y', 'z', 'vx', 'vy', 'vz', 'yaw', 'kb', 'hp', 'meter', 'lean']) if (p[k]) p[k] = Math.round(p[k] * 1e5) / 1e5;   // two different browsers can disagree in the last digit; this keeps them equal
    for (const p of this.p) { if (p.lag > p.hp && !['stun', 'juggle', 'thrown', 'cined'].includes(p.st)) p.lag = Math.max(p.hp, p.lag - 1.6); if (this.opt.twist === 'atp' && live) p.meter = Math.min(100, p.meter + .22); }
  }
  endRound(w, why) {
    if (this.phase !== 'fight') return; this.phase = 'ko'; this.pt = 0; this.winner = w; if (w) w.wins++; else this.p.forEach(p => p.wins++);
    this.ev('ko', { w, why, perfect: w && w.hp >= w.maxHp });
  }
  turn(p, o, k) { const want = Math.atan2(-(o.z - p.z), o.x - p.x); p.yaw += wrap(want - p.yaw) * k; }
  dist() { const [a, b] = this.p; return Math.hypot(a.x - b.x, a.z - b.z); }
  taken(p, k, w = 8) { if (p.buf[k] !== undefined && this.t - p.buf[k] <= w) { delete p.buf[k]; return true; } return false; }
  begin(p, mv, btn) {
    p.btn = btn || p.btn; if (p.d.id === 'neura' && p.leapT > this.t && !mv.sup && !mv.grab && !mv.leap) { p.leapT = 0; mv = { ...mv, s: Math.max(8, mv.s - 4), bl: mv.bl + 4, leap: 1 }; this.ev('power', { p, k: 'leap' }); }   // myelin: the impulse skips ahead
    p.move = mv; p.set('attack'); p.hit = 0; p.queued = null; p.from.set(p.rig.p); p.total = mv.s + mv.a + mv.r; p.aim = 1; this.ev('swing', { p, mv });
  }
  command(p, i) {
    const btn = ['1', '2', '3', '4'].find(k => p.buf[k] !== undefined && this.t - p.buf[k] <= 10);
    if (this.taken(p, 'super') && p.meter >= 100) { p.meter = 0; p.buf = {}; this.begin(p, { name: p.d.superName, base: p.d.id === 'teacher' ? 'throwp' : 'palms', sup: 1, s: p.d.id === 'teacher' ? 24 : 18, a: 5, r: 34, l: 'm', d: 0, reach: 1.6, adv: p.d.id === 'teacher' ? 0 : 1.1, w: .9, bl: -20, hi: 0, pen: p.d.id === 'teacher' }); this.ev('super', p); this.stop = 14; return true; }
    if (this.taken(p, 'throw')) { p.buf = {}; this.begin(p, { name: 'Grab', base: 'palms', grab: 1, s: 12, a: 3, r: 24, l: 't', d: 0, reach: 1.0, adv: .3, bl: 0, hi: 0 }); p.atkKey = 'grab'; return true; }
    if (!btn) return false;
    delete p.buf[btn]; const x = i.x, y = i.y; let key;
    if ((p.st === 'dash' && p.f > 3 || p.runT > this.t - 8) && this.p && x > 0) key = 'ff' + btn;
    else if (y > 0) key = 'u' + btn; else if (y < 0) key = (x > 0 ? 'df' : 'd') + btn; else key = (x > 0 ? 'f' : x < 0 ? 'b' : '') + btn;
    this.begin(p, p.M[key] || p.M[btn], btn); return true;
  }
  update(p, o, i) {
    p.f++; const px = p.x, pz = p.z, live = this.phase === 'fight';
    // double taps
    if (i.x && i.x !== p.lx) { if (p.tapD === i.x && this.t - p.tapT < 16) p.dbl = i.x; p.tapD = i.x; p.tapT = this.t; } p.lx = i.x;
    let fx = p.fx, fz = p.fz; const spd = p.d.spd * (this.opt.twist === 'turbo' ? 1.35 : 1) * (p.adr > 0 ? 1.15 : 1), dt = 1 / 60;
    if (p.adr > 0) { p.adr--; if (live) p.meter = Math.min(100, p.meter + .07); } if (p.poreT > 0 && --p.poreT === 0) p.pores = 0; if (p.slipT > 0) p.slipT--;
    const guard = i.x < 0 || p.guardT > 0 || p.auto; if (p.guardT > 0) p.guardT--;
    p.crouching = false; p.guard = false; p.gl = 0;
    switch (p.st) {
      case 'free': case 'dash': case 'bdash': {
        this.turn(p, o, .2); fx = p.fx; fz = p.fz;
        if (live && this.command(p, i)) break;
        if (p.st === 'dash') { this.shift(p, 4.6 * spd * dt * (p.d.id === 'neura' ? 1.3 : 1), 0); p.runT = this.t; if (p.d.id === 'neura' && p.f > 3) p.leapT = this.t + 9; if (p.f > 15) p.set('free'); else break; }
        if (p.st === 'bdash') { this.shift(p, -4.4 * spd * dt * (1 - p.f / 26), 0); if (p.f > 18) p.set('free'); else break; }
        if (p.dbl) { const d = p.dbl; p.dbl = 0; if (i.y >= 0) { p.set(d > 0 ? 'dash' : 'bdash'); this.ev('step', p); break; } }
        // tap up or down to sidestep, hold up to jump, hold down to crouch
        if (i.y > 0) { p.upT++; if (p.upT > 7) { p.upT = 0; p.set('jump'); p.vy = 5.4; p.vx = i.x * 2.2; this.ev('jump', p); break; } } else { if (p.upT) { p.upT = 0; p.side = 1; p.set('side'); this.ev('step', p); break; } }
        if (i.y < 0) p.dnT++; else { if (p.dnT && p.dnT < 8) { p.dnT = 0; p.side = -1; p.set('side'); this.ev('step', p); break; } p.dnT = 0; }
        p.crouching = p.dnT > 5; p.guard = guard; p.gl = p.crouching ? 1 : 0;
        if (!p.crouching && i.y === 0 && i.x) this.shift(p, (i.x > 0 ? 2.1 : -1.55) * spd * dt, 0);
        if (p.crouching && i.x > 0) this.shift(p, .8 * dt, 0);
        break; }
      case 'side': this.turn(p, o, .22); this.shift(p, .2 * dt, p.side * (p.f < 14 ? p.slip ? 5.6 : 4.2 : 1.2) * spd * dt * this.sideSign(p)); if (p.f > 9 && live && this.command(p, i)) break; if (p.f > 17) { p.slip = 0; p.set('free'); } break;
      case 'jump': p.vy -= G * dt; p.y += p.vy * dt; this.shift(p, p.vx * dt, 0);
        if (!p.jumped && live) { const k = ['1', '2', '3', '4'].find(k => p.buf[k] !== undefined && this.t - p.buf[k] <= 4); if (k) { delete p.buf[k]; p.jumped = 1; const mv = p.M[k < 3 ? 'u1' : 'ff3']; const vy = p.vy, vx = p.vx; this.begin(p, { ...mv, s: 9, adv: .5, r: 20, hop: 0, air: 1 }); p.vy = Math.max(vy, 1); p.vx = vx; } }
        if (p.y <= 0) { p.y = 0; p.jumped = 0; if (p.st === 'jump') p.set('free'); this.ev('land', p); } break;
      case 'attack': this.attack(p, o, i, dt, spd); break;
      case 'block': p.guard = true; p.guardT = 6; p.gl = i.y < 0 ? 1 : i.x < 0 ? 0 : p.gl2; p.gl2 = p.gl; p.crouching = p.gl === 1; this.shift(p, -p.kb * dt, 0); p.kb *= .86; if (p.f >= p.n) p.set('free'); break;
      case 'stun': this.shift(p, -p.kb * dt, 0); p.kb *= .88; if (p.wasW) this.wall(p); if (p.f >= p.n) { p.set('free'); this.endCombo(p, o); } break;
      case 'juggle': {
        p.vy -= this.G * (1 + p.jug * .07) * dt; p.y += p.vy * dt; this.shift(p, -p.kb * dt, 0); this.wall(p);
        if (p.y <= 0 && p.vy < 0) { p.y = 0; this.ev('thud', p); if (p.bnc) { p.bnc = 0; p.vy = 5.2; p.y = .02; } else { p.set('down'); p.kb *= .4; } } break; }
      case 'wall': if (p.f > 40) { p.st = 'juggle'; p.vy = 0; p.y = Math.max(p.y, .02); p.kb = 0; } break;
      case 'down': this.shift(p, -p.kb * dt, 0); p.kb *= .85; if (p.f === 10) this.endCombo(p, o); if (p.hp <= 0 || !live && this.phase !== 'intro') break;
        if (p.f > 22) { const k = ['3', '4'].find(k => i.press.includes(k)); if (k) { this.turn(p, o, 1); this.begin(p, { ...p.M.d3, name: 'Wake-up kick', s: 18 }); break; } if (i.y) { p.side = i.y > 0 ? 1 : -1; this.turn(p, o, 1); p.set('side'); break; } if (i.x || p.f > 55 || i.press.length) { p.set('getup'); } } break;
      case 'getup': this.turn(p, o, .2); if (p.f > 16) p.set('free'); break;
      case 'grabbing': this.throwAnim(p, o); break;
      case 'supering': this.superAnim(p, o); break;
      case 'cined': if (o.st !== 'supering') p.set('free'); break;
      case 'thrown': if (o.st !== 'grabbing') { p.y = 0; p.lean = 0; p.set('free'); } break;
    }
    const r = Math.hypot(p.x, p.z), R = RING; if (r > R) { p.x *= R / r; p.z *= R / r; }
    p.mv = (p.x - px) * fx + (p.z - pz) * fz; if (p.st === 'free') p.walk += p.mv * 5.2;
  }
  // a short number for the whole state, so two computers can check they agree
  sum() { let h = this.t * 0 + this.clock; for (const p of this.p) for (const v of [p.x * 1e3, p.z * 1e3, p.y * 1e3, p.hp, p.meter * 10, p.f, p.st.length, p.jug || 0, p.pores, p.adr]) h = (h * 31 + Math.round(v || 0)) | 0; return h; }
  // everything slows while a super is under way, so the arena can be seen
  get focus() { return !!this.cine || this.proj.length > 0 || this.p.some(p => p.st === 'attack' && p.move && p.move.sup && p.f < p.move.s + p.move.a + 4); }
  sideSign(p) { return p.cs || 1; }   // which way is up the screen: comes in with the input, so both ends of an online fight agree
  shift(p, f, s) { p.x += p.fx * f - p.fz * s; p.z += p.fz * f + p.fx * s; }
  attack(p, o, i, dt, spd) {
    const m = p.move, f = p.f; if (f < m.s * .7) this.turn(p, o, m.grab ? .1 : .13);
    if (m.air) { p.vy -= G * dt; p.y = Math.max(0, p.y + p.vy * dt); this.shift(p, p.vx * dt, 0); }
    else if (m.hop) { const k = clamp((f - m.s * .5) / (m.s * .5 + m.a + 12), 0, 1); p.y = Math.sin(k * Math.PI) * m.hop; }
    if (m.adv && f > m.s * .35 && f <= m.s + 1) this.shift(p, m.adv / (m.s * .65), 0);
    p.crouching = !!m.cr; for (const k in m.next || {}) if (!p.queued && f > 3 && this.taken(p, k, 10)) p.queued = m.next[k];
    if (f <= 4 && !m.grab && (p.buf['3'] === this.t && m === p.M['1'] || p.buf['1'] === this.t && m.base && '34'.includes(Object.keys(p.M).find(k => p.M[k] === m)?.slice(-1)))) p.buf.throw = this.t;
    if (f <= 4 && p.buf.throw === this.t && !m.grab && !m.sup) { p.st = 'free'; this.command(p, i); return; }
    if (m.pen && f === m.s) { this.proj.push({ p, x: p.x + p.fx * .8, z: p.z + p.fz * .8, y: 1.3 * p.d.h, vx: p.fx * 11, vz: p.fz * 11, t: 0, ox: p.x + p.fx * .8, oz: p.z + p.fz * .8 }); this.ev('pen', p); }
    // a hit on an airborne rival can be cancelled into the next move: this is what makes combos flow
    p.can = p.hit && o.st === 'juggle' && !m.air && !m.sup && !m.grab && !p.queued && f >= m.s + m.a + 6;
    if (p.can) { const go = () => { p.y = 0; p.rig.unwind(); p.can = false; }; if (p.dbl > 0) { p.dbl = 0; go(); p.move = null; p.set('dash'); return; } if (Object.keys(p.buf).some(k => this.t - p.buf[k] <= 10)) { p.st = 'free'; if (this.command(p, i)) { p.can = false; return; } p.st = 'attack'; } }
    if (p.d.id === 'carcino' && p.hit && !m.copy && !m.sup && !m.grab && !m.air && !p.queued && p.btn && !m.next?.[p.btn] && f > m.s && !i.x && !i.y && !['down', 'getup'].includes(o.st) && this.taken(p, p.btn, 6)) {   // mitosis: the same hit again, at the other height
      const lo = m.l === 'l'; p.queued = { name: 'Daughter strike', base: lo ? 'body' : 'low', s: 15, a: 3, r: 22, l: lo ? 'm' : 'l', d: Math.max(7, Math.round(m.d * .45)), reach: 1.4, adv: .3, w: .6, bl: -9, hi: 3, copy: 1 }; }
    if (p.d.id === 'meta') {   // break away: a tap up or down after contact slips out of the rest of the move
      if (i.press.length) p.yT = 99; else if (i.y) { p.yT++; p.yD = i.y; } else { if (p.yT > 0 && p.yT < 9 && p.hit && !p.slipT && !m.sup && !m.grab && !m.air && f >= m.s + m.a) { p.yT = 0; p.slipT = 100; p.slip = 1; p.y = 0; p.rig.unwind(); p.move = null; p.queued = null; p.side = p.yD > 0 ? 1 : -1; p.set('side'); this.ev('power', { p, k: 'slip' }); return; } p.yT = 0; } }
    if (p.queued && f >= m.s + m.a + 1) { if (p.queued.copy) this.ev('power', { p, k: 'divide' }); this.begin(p, p.queued); return; }
    if (f >= p.total) { p.y = 0; p.rig.unwind(); p.move = null; p.set('free'); }
  }
  push(a, b) { // bodies cannot overlap
    if (['grabbing', 'thrown', 'supering', 'cined'].includes(a.st) || ['grabbing', 'supering'].includes(b.st)) return; if (Math.abs(a.y - b.y) > 1.1 || a.st === 'down' || b.st === 'down') return;
    let dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || .001; const m = .62; if (d < m) { const k = (m - d) / 2 / d; a.x -= dx * k; a.z -= dz * k; b.x += dx * k; b.z += dz * k; }
  }
  hits() {
    const out = [];
    for (const p of this.p) { const o = this.p[1 - p.slot], m = p.move; if (p.st !== 'attack' || p.hit || m.pen || p.f < m.s || p.f >= m.s + m.a) continue;
      const dx = o.x - p.x, dz = o.z - p.z, along = dx * p.fx + dz * p.fz, off = Math.abs(-dx * p.fz + dz * p.fx); if (along < -.2 || along > m.reach || off > (m.w || .46)) continue;
      if (this.connects(p, o, m)) out.push([p, o, m]); }
    out.sort((a, b) => (b[2].sup || b[2].grab ? 1 : 0) - (a[2].sup || a[2].grab ? 1 : 0)); if (out.length > 1 && (out[0][2].sup || out[0][2].grab)) out.length = 1;   // supers and throws win a trade
    for (const [p, o, m] of out) { p.hit = 1; this.resolve(p, o, m); }
  }
  connects(p, o, m) {
    if (['thrown', 'cined', 'grabbing', 'supering', 'getup', 'win'].includes(o.st)) return false;
    if (m.grab) return o.ground && !o.crouching && ['free', 'dash', 'bdash', 'side', 'block', 'attack'].includes(o.st) && !(o.st === 'attack' && o.f > 6);
    if (o.st === 'down') return (m.l === 'l' || m.bounce) && o.f < 40 && !o.otg;
    if (o.st === 'juggle') return o.y < 1.75 && o.jug < 9;
    if (m.l === 'h' && o.crouching) return false;
    if (m.l === 'l' && o.y > .22) return false;
    return true;
  }
  resolve(p, o, m) {
    if (m.grab) return this.grab(p, o);
    const blockable = o.guard && o.ground && ['free', 'block'].includes(o.st), ok = blockable && (m.l === 'l' ? o.gl === 1 : m.l === 'm' ? o.gl === 0 : true), wrong = blockable && !ok ? m.l : '', left = p.total - p.f;
    if (ok) { o.set('block', Math.max(8, left + m.bl)); o.gl2 = o.gl; o.kb = 2.4 + (m.push || 0) * .3; o.meter = Math.min(100, o.meter + 3); p.meter = Math.min(100, p.meter + 2); this.stop = 5; this.lastHit = { m, adv: m.bl, how: 'Blocked' }; if (m.sup) this.damage(p, o, 8); this.ev('blocked', { p, o, m });
      if (p.d.id === 'cyto' && !m.sup) { o.poreT = 480; if (++o.pores >= 3) { o.pores = o.poreT = 0; o.set('stun', Math.max(26, left + 15)); o.rx = 'hitM'; o.kb = 1.2; this.damage(p, o, 6); this.lastHit = { m, adv: 15, how: 'Guard broken' }; this.ev('power', { p, o, k: 'pores' }); this.check(p, o); } else this.ev('power', { p, o, k: 'pore', n: o.pores }); }   // perforin: the third blocked hit opens the guard
      return; }
    const counter = o.st === 'attack' && o.f < o.move.s + o.move.a; if (m.sup) return this.beginSuper(p, o);
    const air = o.st === 'juggle' || o.st === 'wall' || !o.ground, scale = air || o.jug ? Math.max(.25, .72 - .075 * o.jug) : 1;
    const dmg = this.damage(p, o, m.d * scale * (counter ? 1.25 : 1)), big = m.d >= 20 || m.launch || counter;
    if (!p.combo || !p.log) p.log = []; p.log.push(m.name); p.combo++; p.comboD += dmg; p.meter = Math.min(100, p.meter + 5 + m.d * .28); o.meter = Math.min(100, o.meter + 3);
    this.lastHit = { m, adv: m.launch ? 'Launch' : m.kd ? 'Knockdown' : m.hi + (counter ? 5 : 0), how: counter ? 'Counter hit' : 'Hit', dmg };
    o.kb = m.push || 1.8; o.face = p; o.y = Math.max(o.y, 0); this.turn(o, p, 1); o.rig.unwind(); o.flash = .8;
    this.stop = big ? 9 : 5;
    if (o.st === 'down') { o.otg = 1; o.f = 0; o.kb = 1; }
    else if (air) { o.st = 'juggle'; o.f = 0; o.jug++; o.vy = 4.35 - o.jug * .16; o.kb = 1.25 + (m.push || 0) * .2; if (m.bounce && !o.usedB) { o.usedB = 1; o.vy = -7; o.bnc = 1; o.kb = 1; } else if (m.screw && !o.usedS) { o.usedS = 1; o.scr = 1; o.vy = 4.6; o.kb = 2.6; } }
    else if (m.launch) { o.set('juggle'); o.vy = m.launch * (this.opt.twist === 'lowgrav' ? .86 : 1); o.y = .05; o.kb = .9; o.jug = 1; o.scr = 0; o.otg = 0; }
    else if (m.kd || o.hp <= 0) { o.set('juggle'); o.vy = m.trip ? 2.6 : 4; o.y = .05; o.kb = m.push || 2.6; o.jug = 3; o.scr = 0; o.otg = 0; }
    else { o.set('stun', Math.max(12, left + m.hi + (counter ? 5 : 0))); o.rx = m.l === 'h' ? 'hitH' : m.l === 'l' ? 'hitL' : 'hitM'; if (counter && m.ch) { o.set('juggle'); o.vy = 5; o.y = .05; o.kb = 1.6; o.jug = 2; o.scr = 1; o.otg = 0; } }
    this.ev('hit', { p, o, m, big, counter, dmg, wrong }); this.check(p, o);
  }
  damage(p, o, d) { d = Math.max(1, Math.round(d * p.d.dmg * p.boost.dmg * (p.adr > 0 ? 1.1 : 1) / o.boost.def * (this.opt.twist === 'glass' ? 2 : 1) * (o.hp / o.maxHp < .25 ? .92 : 1))); if (this.phase !== 'fight') return 0; o.hp = Math.max(this.opt.training ? 1 : 0, o.hp - d); if (o.d.id === 'teacher' && !o.adrU && o.hp > 0 && o.hp < o.maxHp * .3) { o.adrU = true; o.adr = 600; this.ev('power', { p: o, k: 'adrenaline' }); } return d; }
  check(p, o) { if (o.hp <= 0 && this.phase === 'fight') { this.stop = 16; this.endRound(p, 'ko'); } }
  endCombo(o, p) { if (p.combo > 1) this.ev('combo', { p, n: p.combo, d: p.comboD, log: p.log || [] }); p.combo = 0; p.comboD = 0; o.jug = 0; o.usedB = o.usedW = o.usedS = o.scr = 0; o.otg = 0; if (this.opt.training) { o.hp = o.lag = o.maxHp; p.meter = 100; } }
  wall(o) { const r = Math.hypot(o.x, o.z); if (r > RING - .05 && !o.usedW && o.kb > 1.2 && (o.x * -o.fx + o.z * -o.fz) / r > .4) { o.usedW = 1; o.kb = 0; o.set('wall'); o.y = Math.max(o.y, .1); this.ev('wall', o); } }
  grab(p, o) {
    this.turn(o, p, 1); o.rig.unwind(); p.set('grabbing'); o.set('thrown'); p.thr = 0; o.tech = false; o.y = p.y = 0; this.ev('grab', { p, o });
  }
  throwAnim(p, o) { // break it with a punch in the first 14 frames
    const f = p.f; if (f < 15 && ['1', '2', 'throw'].some(k => o.buf[k] !== undefined && this.t - o.buf[k] < 5)) { o.buf = {}; p.set('stun', 18); o.set('stun', 18); p.rx = o.rx = 'hitH'; p.kb = o.kb = 4; this.ev('tech', { p, o }); return; }
    const K = [[0, .72, 0, 0], [16, .66, 0, 0], [30, .3, 1.15, 1.45], [40, .15, 1.25, 1.5], [50, .95, 0, 1.5]]; let a = K[0], b = K[4]; for (let j = 0; j < 4; j++) if (f >= K[j][0] && f <= K[j + 1][0]) { a = K[j]; b = K[j + 1]; }
    const k = clamp((f - a[0]) / (b[0] - a[0]), 0, 1), d = a[1] + (b[1] - a[1]) * k; o.x = p.x + p.fx * d; o.z = p.z + p.fz * d; o.y = a[2] + (b[2] - a[2]) * k; o.lean = a[3] + (b[3] - a[3]) * k; o.yaw = p.yaw + Math.PI;
    p.key = f < 16 ? 'grab' : f < 42 ? 'lift' : 'slam';
    if (f === 50) { const d = this.damage(p, o, 32); o.y = 0; o.lean = 0; o.set('down'); o.kb = 1.5; o.flash = .8; this.stop = 8; this.ev('hit', { p, o, m: { l: 'm', d: 30, base: 'hammer' }, big: 1, dmg: d }); p.meter = Math.min(100, p.meter + 12); this.check(p, o); }
    if (f > 72) p.set('free');
  }
  beginSuper(p, o) { p.sq = 'jab'; p.sk = 0; p.set('supering'); o.set('cined'); o.kb = 0; o.y = 0; p.y = 0; this.turn(o, p, 1); this.cine = { p, o }; this.ev('superhit', { p, o }); }
  superAnim(p, o) {
    const f = p.f, seq = SEQ[p.d.id];
    const j = Math.floor(f / 15); p.sq = seq[Math.min(4, j)]; p.sk = f % 15; o.x = p.x + p.fx * .95; o.z = p.z + p.fz * .95;
    if (f % 15 === 8 && j < 5) { const last = j === 4, d = this.damage(p, o, last ? 20 : 9); if (!last && o.hp < 1) o.hp = 1; p.combo++; p.comboD += d; o.flash = 1; o.rx = j % 2 ? 'hitM' : 'hitH'; o.f = 0; this.stop = last ? 12 : 4; this.ev('hit', { p, o, m: { l: 'm', d: last ? 30 : 12, base: p.sq, sup: 1 }, big: last, dmg: d });
      if (last) { o.set('juggle'); o.vy = 6.2; o.y = .1; o.kb = 5; o.jug = 6; o.scr = 1; this.cine = null; this.check(p, o); } }
    if (f > 92) { p.rig.unwind(); p.set('free'); this.cine = null; }
  }
  projectiles() {
    for (const q of this.proj) { q.x += q.vx / 60; q.z += q.vz / 60; q.t++; const o = this.p[1 - q.p.slot]; if (q.dead) continue; const d = Math.hypot(o.x - q.x, o.z - q.z);
      if (d < .5 && !['thrown', 'getup', 'cined', 'supering', 'grabbing'].includes(o.st)) { q.dead = 1;
        if (o.guard && o.ground && o.gl === 0 && ['free', 'block'].includes(o.st)) { o.set('block', 24); o.gl2 = 0; o.kb = 5; this.damage(q.p, o, 10); this.ev('blocked', { p: q.p, o, m: { d: 20, l: 'm', base: 'jab' } }); this.check(q.p, o); }
        else if (o.crouching && o.st !== 'attack') { q.dead = 0; }
        else { const dm = this.damage(q.p, o, 58); o.flash = 1; this.turn(o, q.p, 1); o.set('juggle'); o.vy = 5; o.y = .1; o.kb = 7; o.jug = 6; o.scr = 1; this.stop = 14; q.p.combo++; q.p.comboD += dm; this.ev('hit', { p: q.p, o, m: { d: 40, l: 'm', base: 'jab', sup: 1, pen: 1 }, big: 1, dmg: dm }); this.check(q.p, o); } }
      if (q.t > 70) q.dead = 1; }
    this.proj = this.proj.filter(q => !q.dead);
  }
  // ---- pose selection, called once per drawn frame ----
  pose(p, k) {
    const r = p.rig, L = p.poses, F = p.w.f; r.time += k / 60; let rate = .22;
    if (p.st === 'attack' || p.st === 'supering') {
      const sup = p.st === 'supering', m = p.move || {}, J = Math.min(4, Math.floor(F / 15)), A = sup ? p.atk[SEQ[p.d.id][J]] : m.grab ? { w: L.stand, h: L.grab } : p.atk[m.base], s = sup ? 8 : m.s, a = sup ? 3 : m.a, tot = sup ? 15 : p.total, f = sup ? F - Math.floor(F / 15) * 15 : F, w = s * .55;
      if (sup && p.fromJ !== J) { r.unwind(); p.from.set(r.p); p.fromJ = J; } if (!sup) p.fromJ = -1;
      if (f <= w) r.mix(p.from, A.w, 1 - (1 - f / w) ** 2); else if (f <= s) r.mix(A.w, A.h, ((f - w) / (s - w)) ** 1.6); else if (f <= s + a + 2) r.toward(A.h, 1 - Math.pow(.3, k));
      else { const q = clamp((f - s - a - 2) / (tot - s - a - 2), 0, 1), e = q * q * (3 - 2 * q); p.tmp.set(L.stand); for (let j = 0; j < 3; j++) { const v = A.h[OFF.R + j]; p.tmp[OFF.R + j] = Math.abs(v) > 3.2 ? v : 0; } r.mix(A.h, p.tmp, e); }
      return r.apply();
    }
    if (p.last !== p.st) { r.unwind(); p.last = p.st; }
    p.tmp.set(L.stand); const T = p.tmp, b = r.time;
    switch (p.st) {
      case 'free': if (p.crouching) { T.set(p.guard ? L.cblock : L.crouch); rate = .3; } else {
          if (p.guard && p.threat) { T.set(L.block); rate = .4; }
          const w = p.w.walk, mv = clamp(Math.abs(p.mv) * 45, 0, 1); T[OFF.hip + 1] += Math.sin(b * 6) * .012 * (1 - mv) - .01 * mv; T[OFF.lh + 1] += Math.sin(b * 6 + 1) * .014; T[OFF.rh + 1] += Math.sin(b * 6 + 1.6) * .014; T[OFF.ch + 1] += Math.sin(b * 3) * .02;
          if (mv > .05) { T[OFF.lf] += Math.sin(w) * .2 * mv; T[OFF.rf] -= Math.sin(w) * .2 * mv; const d = Math.sign(p.mv); T[OFF.lf + 1] += Math.max(0, Math.cos(w) * d) * .11 * mv; T[OFF.rf + 1] += Math.max(0, -Math.cos(w) * d) * .11 * mv; rate = .4; } } break;
      case 'dash': T.set(L.dash); T[OFF.lf] += Math.sin(F * .7) * .25; T[OFF.rf] -= Math.sin(F * .7) * .25; rate = .35; break; case 'bdash': T.set(L.bdash); rate = .35; break;
      case 'side': { const s = Math.sin(clamp(F / 16, 0, 1) * Math.PI); T[OFF.hip + 1] -= .06 * s; T[OFF.lf + 1] += .1 * s; T[OFF.ch + 2] += .25 * s * p.side; rate = .35; break; }
      case 'jump': T.set(L.jump); rate = .3; break; case 'block': T.set(p.gl ? L.cblock : L.block); if (p.f < 4 + p.kb * 1.5) { const q = Math.min(1.7, .7 + p.kb * .2); T[OFF.ch + 1] += .16 * q; T[OFF.hip] -= .07 * q; } rate = .5; break;
      case 'stun': T.set(p.f > p.n * .55 ? L.stand : L[p.rx || 'hitH']); rate = p.f < 5 ? .55 : .16; break; case 'cined': T.set(L[p.rx || 'hitH']); rate = .4; break;
      case 'juggle': T.set(p.scr ? L.screw : L.juggle); if (p.scr) T[OFF.R + 2] = Math.min(F * .3, 6.2); T[OFF.lf + 1] += Math.sin(F * .3) * .1; T[OFF.lh] += Math.sin(F * .35) * .15; rate = .3; break;
      case 'wall': T.set(L.wall); rate = .5; break; case 'down': T.set(L.down); if (p.hp <= 0) T[OFF.rf + 1] += .1; rate = .4; break; case 'getup': T.set(L.getup); rate = .3; break;
      case 'grabbing': T.set(L[p.key || 'grab']); rate = .35; break; case 'thrown': T.set(L.juggle); T[OFF.R] = p.w.lean; T[OFF.hip + 1] = .81; rate = .45; break;
      case 'win': T.set(p.d.id === 'teacher' ? L.taunt : p.slot ? L.win2 : L.win); T[OFF.rh + 1] += Math.sin(b * 9) * .05; T[OFF.hip + 1] += Math.abs(Math.sin(b * 7)) * .03; rate = .14; break;
    }
    if (this.phase === 'intro' && this.pt < 70 && p.st === 'free') { T.set(p.d.id === 'teacher' ? L.taunt : p.slot ? L.win2 : L.win); T[OFF.rh + 1] += Math.sin(b * 8) * .05; rate = .12; }
    r.toward(T, 1 - Math.pow(1 - rate, k)); r.apply();
  }
}
window.Sim = { Fighter, Fight, RING };
})();
