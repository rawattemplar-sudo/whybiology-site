// The computer plays with the same inputs a person has. Skill changes reaction time, not health.
(() => {
class Bot {
  constructor(level) { this.set(level); this.q = []; this.t = 0; this.plan = null; this.hold = { x: 0, y: 0, n: 0 }; }
  set(l) { this.l = l; Object.assign(this, [{ react: 24, block: .28, agg: .28, combo: .2, punish: .15, tech: .1 }, { react: 16, block: .55, agg: .5, combo: .6, punish: .5, tech: .3 }, { react: 11, block: .8, agg: .72, combo: .95, punish: .9, tech: .6 }][l]); }
  press(key) { // turn a command such as "df1,2" into stick and button steps
    const [a, ...rest] = key.split(','), d = a.replace(/[0-9]/g, ''), b = a.slice(-1);
    if (d === 'ff') this.q.push({ x: 1, y: 0, n: 2 }, { x: 0, y: 0, n: 2 }, { x: 1, y: 0, n: 6 }, { x: 1, y: 0, n: 2, p: b });
    else this.q.push({ x: d.includes('f') ? 1 : d.includes('b') ? -1 : 0, y: d.includes('d') ? -1 : d.includes('u') ? 1 : 0, n: 3, p: b });
    for (const r of rest) this.q.push({ x: 0, y: 0, n: 9 }, { x: 0, y: 0, n: 2, p: r });
  }
  think(f, me) {
    const o = f.p[1 - me.slot], dist = f.dist(), R = Math.random, none = { x: 0, y: 0, press: [], hold: {} }; this.t++;
    if (f.phase !== 'fight') { this.q = []; return none; }
    if (me.st === 'thrown') return R() < this.tech * .12 ? { ...none, press: ['1'] } : none;
    // see an attack coming, after a human-like delay
    if (o.st === 'attack' && o.move !== this.seen) { this.seen = o.move; this.seenT = this.t; this.will = R() < this.block; this.lowOk = R() < this.block * .75; }
    if (o.st !== 'attack') this.seen = null;
    const threat = (this.seen && this.t - this.seenT > this.react * .55 && dist < o.move.reach + 1.1 && o.f < o.move.s + o.move.a + 2) || f.proj.some(p => p.p === o);
    if (threat && this.will && ['free', 'block', 'bdash'].includes(me.st)) { this.q = []; const l = o.move && o.move.l; return { x: l === 't' ? 0 : -1, y: l === 't' || l === 'l' && this.lowOk ? -1 : 0, press: [], hold: {} }; }
    if (this.q.length) { const s = this.q[0]; const first = !s.done; s.done = 1; if (--s.n <= 0) this.q.shift(); return { x: s.x, y: s.y, press: first && s.p ? [s.p] : [], hold: {} }; }
    if (me.st === 'down') return R() < .06 ? { ...none, y: R() < .5 ? 1 : 0, x: 1 } : none;
    if (me.st === 'attack' && me.hit && me.move && me.move !== this.pwr && me.f > me.move.s) { this.pwr = me.move; const go = R() < [.15, .4, .6][this.l];   // each fighter's own power
      if (go && me.d.id === 'carcino' && o.st !== 'juggle' && me.btn && !me.move.next?.[me.btn]) this.q.push({ x: 0, y: 0, n: 3, p: me.btn }); else if (go && me.d.id === 'meta' && !me.slipT && o.st === 'block') { this.q.push({ x: 0, y: 0, n: me.move.a + 1 }, { x: 0, y: R() < .5 ? 1 : -1, n: 3 }, { x: 0, y: 0, n: 2 }); } return none; }
    if (me.st !== 'free' && !me.can) return none;
    // follow a launcher
    if (o.st === 'juggle' || o.st === 'wall') { const J = JUGGLE[me.d.id]; if (this.jn === undefined) this.jn = R() < this.combo ? 0 : 9; if (this.jn < J.length && o.y < 1.5 && o.vy < 4 && (o.y > .2 || o.st === 'wall')) { if (dist < 1.5) this.press(J[this.jn++]); } return { ...none, x: dist > .9 ? 1 : 0 }; }
    this.jn = undefined;
    if (me.meter >= 100 && dist < (me.d.id === 'teacher' ? 4 : 1.5) && R() < .02 + this.punish * .06) return { ...none, press: ['super'] };
    // punish whiffs and unsafe blocks
    if (o.st === 'attack' && o.f > o.move.s + o.move.a && dist < 1.4 && R() < this.punish * .3) { this.press(R() < .5 ? 'df2' : R() < .5 ? 'u4' : '1,2'); return none; }
    if (this.hold.n > 0) { this.hold.n--; return { ...none, x: this.hold.x, y: this.hold.y }; }
    if (dist > 2.4) { if (R() < (me.d.id === 'neura' ? .035 : .02)) { this.press(R() < .6 ? 'ff3' : 'ff2'); return none; } this.hold = { x: 1, y: 0, n: 8 }; return none; }
    if (dist > 1.35) { const r = R(); if (r < this.agg * .06) this.press(['ff1', '3', 'df4', 'f2', 'ff3', 'b4'][R() * 6 | 0]); else this.hold = r < .78 ? { x: 1, y: 0, n: 5 } : r < .9 ? { x: -1, y: 0, n: 8 } : { x: 0, y: R() < .5 ? 1 : -1, n: 3 }; return none; }
    if (R() < this.agg * .13) { const r = R(), pool = r < .4 ? ['1,2', '1,2,4', '1,1,2', '1', 'df1,2', 'df1'] : r < .62 ? ['d3', 'df3,4', 'd1', 'd4', 'df3'] : r < .84 ? ['f2', 'f4', 'b3', 'f3', 'df2', 'b2', 'f1,2'] : r < .93 ? ['T'] : ['4', 'b1', 'b4', 'u4']; const k = pool[R() * pool.length | 0]; if (k === 'T') return { ...none, press: ['throw'] }; this.press(k); }
    else if (R() < .06) this.hold = R() < .55 ? { x: -1, y: 0, n: 14 } : { x: 0, y: R() < .5 ? 1 : -1, n: 3 };
    return none;
  }
}
window.Bot = Bot;
})();
