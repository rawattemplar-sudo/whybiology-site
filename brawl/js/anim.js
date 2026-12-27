// Poses are hand, foot, hip and torso targets; two-bone IK turns them into joints.
// Units are metres in the fighter's own space: +X forward, +Y up, +Z right.
(() => {
const B = Body.B, Q = THREE.Quaternion, V = THREE.Vector3;
const KEYS = ['hip', 'R', 'pel', 'ch', 'hd', 'lh', 'rh', 'lf', 'rf', 'el'], LEN = [3, 3, 3, 3, 2, 3, 3, 3, 3, 2], OFF = {}; let N = 0;
KEYS.forEach((k, i) => { OFF[k] = N; N += LEN[i]; });
const BASE = { hip: [0, .81, 0], R: [0, 0, 0], pel: [-.5, -.05, 0], ch: [-.2, -.1, 0], hd: [0, 0], lh: [.44, 1.27, -.12], rh: [.24, 1.24, .15], lf: [.27, .09, -.12], rf: [-.27, .09, .15], el: [.35, .4] };
const pack = o => { const a = new Float32Array(N); KEYS.forEach((k, i) => { const v = o[k] || BASE[k]; for (let j = 0; j < LEN[i]; j++) a[OFF[k] + j] = v[j]; }); return a; };
const P = (o, from) => pack({ ...BASE, ...from, ...o });

// Attack poses: w = wind up, h = contact. limb = which end carries the hit.
const S = {
  jab:    { limb: 'lh', w: { ch: [-.5, -.05, 0], lh: [.2, 1.3, -.2] }, h: { hip: [.1, .8, 0], pel: [-.75, -.08, 0], ch: [-.55, -.1, 0], lh: [.86, 1.42, .0], rh: [.18, 1.28, .14] } },
  cross:  { limb: 'rh', w: { pel: [-.8, 0, 0], ch: [-.5, 0, 0], rh: [-.12, 1.25, .34] }, h: { hip: [.16, .78, 0], pel: [.25, -.1, 0], ch: [.55, -.12, 0], rh: [.95, 1.4, -.02], lh: [.12, 1.25, -.2], rf: [-.2, .1, .15] } },
  hook:   { limb: 'lh', w: { pel: [.1, 0, 0], ch: [.5, 0, .1], lh: [.05, 1.3, -.5] }, h: { hip: [.1, .79, 0], pel: [-.9, -.05, 0], ch: [-.75, -.05, -.1], lh: [.72, 1.42, .12], el: [1.2, .4], rh: [.1, 1.25, .16] } },
  upper:  { limb: 'rh', w: { hip: [0, .6, .04], pel: [-.7, -.2, 0], ch: [-.5, -.35, .2], rh: [-.08, .72, .3], lh: [.35, 1.05, -.16] }, h: { hip: [.16, .9, 0], pel: [.35, .12, 0], ch: [.5, .2, 0], rh: [.52, 1.88, .02], lh: [.1, 1.1, -.26], rf: [-.2, .1, .1] } },
  body:   { limb: 'rh', w: { hip: [-.02, .68, 0], ch: [-.6, -.2, 0], rh: [-.1, 1.0, .32] }, h: { hip: [.2, .64, 0], pel: [.2, -.25, 0], ch: [.5, -.25, 0], rh: [.95, 1.04, 0], lh: [.2, 1.2, -.2] } },
  elbow:  { limb: 'rh', w: { ch: [-.7, 0, 0], rh: [-.1, 1.35, .3], el: [.3, 1.2] }, h: { hip: [.32, .74, 0], pel: [.4, -.12, 0], ch: [.75, -.1, 0], rh: [.62, 1.34, -.2], el: [.3, 1.6], lf: [.5, .09, -.1], lh: [.2, 1.2, -.24] } },
  hammer: { limb: 'rh', w: { hip: [0, .88, 0], ch: [-.3, .35, 0], rh: [-.1, 1.95, .2], lh: [.1, 1.9, -.15] }, h: { hip: [.2, .62, 0], pel: [0, -.3, 0], ch: [.1, -.55, 0], rh: [.78, .82, .07], lh: [.78, .84, -.08], lf: [.42, .09, -.12] } },
  back:   { limb: 'rh', w: { R: [0, 2.6, 0], ch: [-.4, 0, 0], rh: [.1, 1.3, .3], lh: [.3, 1.2, -.1] }, h: { hip: [.12, .8, 0], R: [0, 6.283, 0], pel: [-.7, 0, 0], ch: [-.7, 0, 0], rh: [.86, 1.42, .3], lh: [.0, 1.1, -.3], el: [.4, 1.1] } },
  lowjab: { limb: 'lh', w: { hip: [-.03, .5, 0], ch: [-.3, -.3, 0], lh: [.2, .8, -.2] }, h: { hip: [.08, .46, 0], pel: [-.7, -.2, 0], ch: [-.4, -.3, 0], lh: [.86, .7, 0], rh: [.25, 1.0, .12] } },
  charge: { limb: 'rh', w: { hip: [-.18, .7, 0], ch: [-.7, .05, 0], rh: [-.3, 1.1, .3] }, h: { hip: [.34, .66, 0], pel: [.9, -.2, 0], ch: [.55, -.15, -.25], rh: [.45, 1.0, .1], lh: [-.1, 1.1, -.35], lf: [.5, .09, -.05], rf: [-.35, .1, .1] }, off: .2 },
  front:  { limb: 'rf', w: { hip: [.02, .84, 0], rf: [.15, .62, .1], ch: [-.1, .1, 0] }, h: { hip: [.16, .86, 0], pel: [.15, .3, 0], ch: [-.1, .25, 0], rf: [1.0, 1.08, .04], lf: [.08, .09, -.05], lh: [.25, 1.2, -.25], rh: [-.1, 1.05, .35] } },
  round:  { limb: 'rf', w: { hip: [.02, .84, 0], pel: [-.2, .1, .2], rf: [-.05, .55, .45] }, h: { hip: [.14, .88, 0], pel: [1.15, .15, -.5], ch: [.1, .25, -.25], rf: [.92, 1.45, -.05], lf: [.08, .09, 0], lh: [.05, 1.25, -.35], rh: [-.35, 1.0, .25] } },
  side:   { limb: 'lf', w: { hip: [0, .82, 0], pel: [-1.2, 0, -.2], lf: [.2, .68, -.05] }, h: { hip: [.18, .86, 0], pel: [-1.5, 0, -.55], ch: [.1, .1, -.45], lf: [1.05, 1.02, -.02], rf: [-.06, .09, .08], lh: [.35, 1.2, -.2], rh: [-.15, 1.15, .2] } },
  low:    { limb: 'rf', w: { hip: [0, .74, 0], rf: [-.3, .3, .3] }, h: { hip: [.05, .7, 0], pel: [.6, 0, -.1], ch: [-.3, 0, 0], rf: [.86, .22, -.02], lf: [.12, .09, -.08], rh: [-.1, 1.1, .3] } },
  sweep:  { limb: 'rf', w: { hip: [-.02, .46, 0], R: [0, 2.6, 0], ch: [-.3, -.2, 0], rf: [-.35, .12, .3], rh: [.1, .8, .3], lh: [.3, .8, -.1] }, h: { hip: [-.05, .38, 0], R: [0, 6.283, 0], pel: [.3, .15, 0], ch: [-.2, -.1, 0], rf: [.92, .14, 0], lf: [.05, .09, -.18], lh: [.1, .5, -.4], rh: [-.35, .5, .3] } },
  axe:    { limb: 'lf', w: { hip: [.05, .9, 0], pel: [-.2, .35, 0], ch: [0, .1, 0], lf: [.5, 1.75, -.05] }, h: { hip: [.2, .82, 0], pel: [-.2, 0, 0], ch: [-.1, -.2, 0], lf: [.9, .85, 0], rf: [-.1, .09, .1], lh: [.2, 1.1, -.35], rh: [.0, 1.1, .35] } },
  knee:   { limb: 'rf', w: { hip: [0, .8, 0], lh: [.5, 1.3, -.1], rh: [.5, 1.3, .1] }, h: { hip: [.35, .94, 0], pel: [.3, .3, 0], ch: [-.1, .1, 0], rf: [.42, .72, .08], lf: [.05, .12, -.08], lh: [.3, 1.0, -.2], rh: [.25, 1.0, .25] }, off: .3 },
  spin:   { limb: 'rf', w: { hip: [.03, .86, 0], R: [0, -2.8, 0], rf: [.1, .6, .3], ch: [0, .05, 0] }, h: { hip: [.16, .92, 0], R: [0, -6.283, 0], pel: [1.3, .1, -.5], ch: [-.1, .2, -.35], rf: [.98, 1.35, 0], lf: [.05, .1, 0], lh: [-.1, 1.1, -.4], rh: [-.35, 1.1, .3] } },
  hop:    { limb: 'rf', w: { hip: [0, .58, 0], ch: [-.2, -.3, 0], lh: [.3, .9, -.2], rh: [.1, .9, .2] }, h: { hip: [.2, 1.12, 0], pel: [.1, .5, 0], ch: [-.1, .3, 0], rf: [.85, 1.6, 0], lf: [.0, .45, -.1], lh: [-.1, 1.2, -.45], rh: [-.2, 1.2, .45] } },
  fly:    { limb: 'rf', w: { hip: [0, .8, 0], rf: [-.1, .5, .1] }, h: { hip: [.25, 1.05, 0], pel: [.2, .55, 0], ch: [0, .1, 0], rf: [1.05, 1.0, .02], lf: [.3, .6, -.1], lh: [.0, 1.2, -.4], rh: [-.2, 1.15, .4] } },
  palms:  { limb: 'rh', w: { hip: [-.1, .74, 0], pel: [-.2, 0, 0], ch: [0, .2, 0], lh: [-.05, 1.05, -.2], rh: [-.05, 1.05, .2] }, h: { hip: [.25, .7, 0], pel: [0, -.15, 0], ch: [0, -.15, 0], lh: [.85, 1.2, -.1], rh: [.85, 1.2, .1], lf: [.45, .09, -.12] } },
  throwp: { limb: 'rh', w: { hip: [-.08, .82, 0], pel: [-1.0, .1, 0], ch: [-.5, .25, 0], rh: [-.3, 1.75, .25], lh: [.6, 1.4, -.1], lf: [.4, .3, -.1] }, h: { hip: [.2, .74, 0], pel: [.3, -.2, 0], ch: [.5, -.25, 0], rh: [.85, 1.25, -.1], lh: [-.1, 1.0, -.3], lf: [.45, .09, -.12] } },
};
const X = {   // everything that is not an attack
  stand: {}, block: { hip: [-.04, .78, 0], pel: [-.4, .02, 0], ch: [-.05, -.12, 0], lh: [.32, 1.42, -.07], rh: [.27, 1.36, .09], el: [.1, .1], hd: [0, -.1] },
  crouch: { hip: [-.08, .45, 0], pel: [-.45, -.2, 0], ch: [-.15, -.3, 0], lh: [.42, .92, -.1], rh: [.3, .92, .12], lf: [.24, .09, -.15], rf: [-.26, .1, .2] },
  cblock: { hip: [-.1, .43, 0], pel: [-.4, -.15, 0], ch: [-.05, -.3, 0], lh: [.38, .95, -.05], rh: [.36, .8, .07], lf: [.24, .09, -.15], rf: [-.26, .1, .2], el: [.1, .1] },
  jump: { hip: [0, .95, 0], ch: [-.2, -.2, 0], lf: [.22, .5, -.12], rf: [-.12, .42, .14] },
  dash: { hip: [.14, .74, 0], ch: [-.1, -.3, 0], lf: [.42, .09, -.1], rf: [-.4, .16, .12] }, bdash: { hip: [-.14, .76, 0], ch: [-.2, .12, 0], lf: [.32, .16, -.1], rf: [-.4, .09, .15] },
  hitH: { hip: [-.1, .8, 0], pel: [-.5, .15, 0], ch: [.35, .42, .1], hd: [.5, .5], lh: [.25, 1.1, -.4], rh: [-.05, 1.15, .4], rf: [-.4, .09, .17] },
  hitM: { hip: [-.2, .7, 0], pel: [-.2, -.35, 0], ch: [-.05, -.65, 0], hd: [0, -.35], lh: [.4, .85, -.12], rh: [.36, .88, .12], rf: [-.45, .09, .18] },
  hitL: { hip: [-.03, .72, 0], pel: [-.3, -.25, .15], ch: [-.2, -.35, 0], lf: [.02, .28, -.1], lh: [.45, .95, -.3], rh: [.1, 1.0, .4] },
  juggle: { hip: [0, .55, 0], R: [1.15, 0, 0], pel: [-.2, -.35, 0], ch: [-.1, -.3, 0], hd: [0, .3], lh: [.35, 1.25, -.4], rh: [.3, 1.3, .4], lf: [.35, .1, -.18], rf: [.15, -.1, .2] },
  screw: { hip: [0, .55, 0], R: [1.45, 0, 3.1], ch: [.2, .2, 0], lh: [.1, 1.5, -.5], rh: [.1, 1.5, .5], lf: [.1, -.1, -.15], rf: [-.1, -.1, .15] },
  down: { hip: [0, .14, 0], R: [1.5, 0, 0], pel: [-.1, 0, 0], ch: [0, -.06, 0], hd: [.25, 0], lh: [-.04, .5, -.5], rh: [-.02, .7, .5], lf: [.02, -.68, -.17], rf: [.22, -.42, .16] },
  getup: { hip: [-.1, .36, 0], pel: [-.4, -.3, 0], ch: [-.1, -.4, 0], lh: [.35, .55, -.2], rh: [.25, .3, .3], lf: [.25, .09, -.15], rf: [-.3, .12, .18] },
  wall: { hip: [-.1, .72, 0], pel: [0, .1, 0], ch: [0, .2, .1], hd: [.3, .3], lh: [-.1, 1.35, -.55], rh: [-.1, 1.25, .55], lf: [.15, .09, -.2], rf: [.1, .09, .22] },
  dizzy: { hip: [0, .74, 0], pel: [-.2, 0, .1], ch: [.1, -.35, .15], hd: [0, -.3], lh: [.2, .8, -.3], rh: [.15, .8, .3] },
  win: { hip: [0, .87, 0], pel: [-.1, .05, 0], ch: [0, .12, 0], hd: [0, .15], lh: [.05, 1.0, -.38], rh: [.15, 1.98, .22], el: [1.2, .5], lf: [.12, .09, -.16], rf: [-.08, .09, .16] },
  win2: { hip: [0, .8, 0], pel: [0, 0, 0], ch: [0, .1, 0], lh: [.2, 1.7, -.42], rh: [.2, 1.7, .42], el: [1.5, 1.5], lf: [.1, .09, -.2], rf: [-.05, .09, .2] },
  taunt: { hip: [0, .85, 0], pel: [-.4, 0, 0], ch: [-.1, .05, 0], lh: [.08, .98, -.3], rh: [.72, 1.4, .05], el: [1.3, .3], lf: [.15, .09, -.13], rf: [-.12, .09, .14] },
  grab: { hip: [.18, .74, 0], pel: [0, -.15, 0], ch: [0, -.15, 0], lh: [.68, 1.3, -.16], rh: [.68, 1.3, .16], lf: [.4, .09, -.12] },
  lift: { hip: [0, .84, 0], pel: [0, .1, 0], ch: [0, .3, 0], lh: [.12, 1.95, -.2], rh: [.12, 1.95, .2], el: [.8, .8] },
  slam: { hip: [.15, .56, 0], pel: [0, -.35, 0], ch: [0, -.6, 0], lh: [.75, .5, -.2], rh: [.75, .5, .2], lf: [.4, .09, -.15] },
};

const tq = new Q(), t1 = new V(), t2 = new V(), e = new THREE.Euler();
const ang = (q, y, p, r) => q.setFromEuler(e.set(r, y, p, 'YZX'));
// reused scratch vectors: nothing is thrown away while fighting
const VP = Array.from({ length: 96 }, () => new V()), QP = Array.from({ length: 16 }, () => new Q()); let vi = 0, qi = 0; const nv = (x = 0, y = 0, z = 0) => VP[vi = (vi + 1) % 96].set(x, y, z), nq = () => QP[qi = (qi + 1) % 16].identity();
class Rig {
  constructor(d, tint) {
    Object.assign(this, Body.build(d, tint)); const J = this.J; this.p = P({}, d.stance); this.ws = Array.from({ length: 25 }, () => ({ p: new V(), q: new Q() }));
    this.bd = {}; for (const [a, b] of [[5, 6], [6, 7], [8, 9], [9, 10], [11, 12], [12, 13], [14, 15], [15, 16]]) { const v = J[b].clone().sub(J[a]); this.bd[a] = { d: v.clone().normalize(), l: v.length() }; }
    this.o = {}; for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5], [2, 8], [0, 11], [0, 14]]) this.o[a + '_' + b] = J[b].clone().sub(J[a]);
    this.root.scale.setScalar(d.h); this.Rq = new Q(); this.time = Math.random() * 9;
  }
  swing(out, parent, bone, dir) { t2.copy(dir).applyQuaternion(tq.copy(parent).invert()); return out.setFromUnitVectors(this.bd[bone].d, t2).premultiply(parent); }
  limb(par, up, lo, end, S0, target, pole, reachPad) {
    const a = this.bd[up].l, b = this.bd[lo].l, W = this.ws, d = nv().subVectors(target, S0); let L = d.length(); d.divideScalar(L || 1);
    if (reachPad && L > a + b - .02) S0.addScaledVector(d, Math.min(reachPad, L - a - b + .02));
    d.subVectors(target, S0); L = d.length(); d.divideScalar(L || 1); L = Math.min(Math.max(L, .16), a + b - .004);
    const c = (a * a + L * L - b * b) / (2 * a * L), s = Math.sqrt(Math.max(0, 1 - c * c)), pl = nv().copy(pole).addScaledVector(d, -pole.dot(d)); pl.lengthSq() < 1e-5 ? pl.set(0, 0, 1) : pl.normalize();
    const K = nv().copy(S0).addScaledVector(d, a * c).addScaledVector(pl, a * s), T = nv().copy(S0).addScaledVector(d, L);
    W[up].p.copy(S0); this.swing(W[up].q, W[par].q, up, t1.subVectors(K, S0).normalize());
    W[lo].p.copy(K); this.swing(W[lo].q, W[up].q, lo, t1.subVectors(T, K).normalize());
    W[end].p.copy(T); W[end].q.copy(W[lo].q);
  }
  apply() {
    const p = this.p, W = this.ws, o = OFF, g = (k, i) => p[o[k] + i], H = nv(g('hip', 0), g('hip', 1), g('hip', 2)), R = ang(this.Rq, g('R', 1), g('R', 0), g('R', 2)), q = nq();
    const world = k => nv(g(k, 0), g(k, 1), g(k, 2)).sub(H).applyQuaternion(R).add(H);
    W[0].q.copy(R).multiply(ang(q, g('pel', 0), g('pel', 1), g('pel', 2))); W[0].p.copy(H);
    ang(q, g('ch', 0), g('ch', 1), g('ch', 2)); const half = nq().slerp(q, .5);
    W[1].q.copy(W[0].q).multiply(half); W[1].p.copy(this.o['0_1']).applyQuaternion(W[0].q).add(W[0].p);
    W[2].q.copy(W[1].q).multiply(half); W[2].p.copy(this.o['1_2']).applyQuaternion(W[1].q).add(W[1].p);
    const look = nq().copy(R).multiply(ang(q, g('hd', 0), g('hd', 1), 0));
    W[3].p.copy(this.o['2_3']).applyQuaternion(W[2].q).add(W[2].p); W[3].q.copy(W[2].q).slerp(look, .4);
    W[4].p.copy(this.o['3_4']).applyQuaternion(W[3].q).add(W[3].p); W[4].q.copy(W[2].q).slerp(look, .85);
    for (const [s, u, l, h, t, k, f, hk, fk, ei] of [[-1, 5, 6, 7, 11, 12, 13, 'lh', 'lf', 0], [1, 8, 9, 10, 14, 15, 16, 'rh', 'rf', 1]]) {
      const S0 = nv().copy(this.o['2_' + u]).applyQuaternion(W[2].q).add(W[2].p), el = g('el', ei);
      this.limb(2, u, l, h, S0, world(hk), nv(-.25, -1, s * el).applyQuaternion(W[2].q), .09);
      const T0 = nv().copy(this.o['0_' + t]).applyQuaternion(W[0].q).add(W[0].p), F = world(fk);
      this.limb(0, t, k, f, T0, F, nv(1, .15, s * .25).applyQuaternion(W[0].q), 0);
      // planted feet stay flat, lifted feet follow the shin
      const lift = Math.min(1, Math.max(0, (g(fk, 1) - .13) / .2)), fl = ang(nq(), s * -.04 + g('pel', 0) * .35, 0, 0).premultiply(R); W[f].q.copy(fl).slerp(W[k].q, Math.max(lift, Math.min(1, Math.abs(g('R', 0)))));
    }
    Body.HELP.forEach(([a, b], i) => { W[17 + i].p.copy(W[b].p); W[17 + i].q.copy(W[a].q).slerp(W[b].q, .5); });
    for (let i = 0; i < 25; i++) { this.bones[i].position.copy(W[i].p); this.bones[i].quaternion.copy(W[i].q); }
  }
  toward(t, k) { const p = this.p; for (let i = 0; i < N; i++) p[i] += (t[i] - p[i]) * k; }
  mix(a, b, k) { const p = this.p; for (let i = 0; i < N; i++) p[i] = a[i] + (b[i] - a[i]) * k; }
  unwind() { for (let i = 0; i < 3; i++) { const j = OFF.R + i; this.p[j] = Math.atan2(Math.sin(this.p[j]), Math.cos(this.p[j])); } }
  at(k, out) { const b = this.bones[{ lh: 7, rh: 10, lf: 13, rf: 16, head: 4, chest: 2, hip: 0 }[k]]; return out.setFromMatrixPosition(b.matrixWorld); }
}
window.Anim = { P, S, X, Rig, OFF, N, BASE };
})();
