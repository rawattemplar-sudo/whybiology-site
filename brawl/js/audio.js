// All sound is synthesised, so there is nothing to download.
(() => {
let ac, lpf, out, mus, sfx, nb, timer, step = 0, next = 0, song = 'classroom', on = { music: true, sfx: true };
const note = n => 440 * 2 ** ((n - 69) / 12);
function start() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  out = ac.createDynamicsCompressor(); out.threshold.value = -14; out.connect(ac.destination); mus = ac.createGain(); sfx = ac.createGain(); mus.gain.value = on.music ? .2 : 0; sfx.gain.value = on.sfx ? .8 : 0; mus.connect(lpf = ac.createBiquadFilter()); lpf.type = 'lowpass'; lpf.frequency.value = 9000; lpf.connect(out); sfx.connect(out);
  nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; next = ac.currentTime + .1; timer = setInterval(sched, 60);
}
let pv = 1;   // small pitch change, so no two hits sound the same
function tone(t, f0, f1, len, vol, type = 'sine', dst = sfx) { f0 *= pv; f1 *= pv; const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(g).connect(dst); o.start(t); o.stop(t + len + .02); }
function noise(t, f0, f1, q, len, vol, type = 'bandpass', dst = sfx) { f0 *= pv; f1 *= pv; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + len); s.connect(f).connect(g).connect(dst); s.start(t, Math.random() * .5, len + .02); }
const FX = {
  swing: t => noise(t, 500, 1900, 1.4, .13, .16), step: t => noise(t, 300, 160, 1, .07, .15), jump: t => tone(t, 240, 520, .12, .12, 'triangle'),
  hit: t => { noise(t, 2600, 500, .8, .1, .6); tone(t, 230, 60, .14, .8); }, big: t => { noise(t, 3200, 220, .6, .24, .9); tone(t, 190, 36, .32, 1.1); tone(t, 900, 150, .09, .25, 'square'); },
  block: t => { tone(t, 420, 260, .08, .35, 'square'); noise(t, 1400, 900, 3, .06, .3); }, thud: t => { tone(t, 110, 38, .22, .9); noise(t, 400, 120, .7, .16, .35, 'lowpass'); },
  wall: t => { FX.big(t); tone(t, 90, 30, .5, .8); }, ko: t => { FX.big(t); for (let i = 0; i < 5; i++) tone(t + .08 + i * .1, 900 - i * 130, 400 - i * 60, .16, .22, 'triangle'); },
  super: t => { tone(t, 120, 1500, .5, .3, 'sawtooth'); noise(t, 300, 5000, 1, .5, .3); }, pen: t => { noise(t, 1200, 4200, 3, .22, .5); tone(t, 700, 1800, .15, .15, 'triangle'); },
  slowin: t => { tone(t, 420, 48, .9, .5, 'sine'); noise(t, 2400, 120, .8, .9, .4, 'lowpass'); }, slowout: t => { noise(t, 200, 3800, 1, .35, .3); tone(t, 70, 260, .3, .3); }, combo: t => [79, 84, 88].forEach((n, i) => tone(t + i * .06, note(n), note(n), .2, .2, 'triangle')),
  ui: t => tone(t, 620, 880, .07, .16, 'triangle'), good: t => [72, 76, 79, 84].forEach((n, i) => tone(t + i * .08, note(n), note(n), .22, .25, 'triangle')), bad: t => [60, 56, 51].forEach((n, i) => tone(t + i * .13, note(n), note(n - 1), .22, .25, 'triangle')),
  soft: t => noise(t, 500, 200, .8, .08, .18, 'lowpass'), wood: t => { tone(t, 210, 120, .09, .3, 'triangle'); noise(t, 900, 400, 2, .06, .2); }, metal: t => { tone(t, 1180, 1120, .3, .09, 'triangle'); tone(t, 1790, 1700, .22, .06); noise(t, 2400, 1200, 2, .05, .15); }, tick: t => { tone(t, 760, 420, .06, .16, 'triangle'); noise(t, 2200, 900, 3, .04, .12); }, ball: t => { tone(t, 190, 95, .13, .42); noise(t, 700, 250, 1, .05, .16); },
  glass: t => { noise(t, 6200, 3200, 1.2, .22, .4, 'highpass'); for (let i = 0; i < 6; i++) tone(t + i * .025 * (1 + Math.random()), 2300 + Math.random() * 2600, 2100 + Math.random() * 1800, .12 + Math.random() * .16, .07, 'triangle'); },
  beat: t => { tone(t, 58, 38, .13, .7); tone(t + .17, 50, 34, .15, .5); }, leap: t => { tone(t, 500, 2400, .09, .14, 'square'); tone(t + .06, 900, 3000, .08, .08, 'triangle'); }, divide: t => { tone(t, 240, 120, .1, .3); tone(t + .08, 240, 120, .1, .3); noise(t, 700, 200, 2, .18, .25, 'lowpass'); }, slip: t => noise(t, 500, 3600, 2, .2, .3), pore: t => { tone(t, 1500, 1100, .09, .14, 'triangle'); }, pores: t => { noise(t, 3000, 300, .8, .3, .6); tone(t, 1300, 160, .3, .35, 'sawtooth'); tone(t, 70, 32, .3, .8); }, adrenaline: t => { tone(t, 160, 620, .4, .2, 'sawtooth'); FX.beat(t); FX.beat(t + .4); }, rank: t => [60, 67, 72, 76, 79, 84].forEach((n, i) => tone(t + i * .07, note(n), note(n), .3, .24, 'triangle')),
  bell: t => { for (let i = 0; i < 2; i++) { tone(t + i * .22, 1318, 1310, .6, .3, 'triangle'); tone(t + i * .22, 2640, 2630, .35, .12); } }, win: t => [67, 72, 76, 79, 76, 84].forEach((n, i) => tone(t + i * .12, note(n), note(n), .3, .24, 'triangle')),
};
// layers on top of a hit: a deep thump, wet for a cell, and a cue for who threw it
const LAYER = {
  sub: (t, b) => { tone(t, b ? 74 : 62, 30, b ? .34 : .18, b ? 1 : .55); }, cell: t => { noise(t, 900, 180, 3, .16, .5, 'lowpass'); tone(t + .01, 320, 90, .12, .28); tone(t + .05, 210, 340, .07, .12); }, body: t => { noise(t, 1500, 380, .9, .07, .4); tone(t, 150, 80, .07, .3, 'triangle'); },
  teacher: t => noise(t, 3400, 1500, 2, .05, .22), cyto: t => { tone(t, 2100, 1300, .16, .07, 'triangle'); tone(t + .02, 3150, 2000, .1, .04); }, neura: t => { tone(t, 1900, 240, .1, .1, 'square'); tone(t + .03, 2600, 500, .06, .06, 'sawtooth'); }, carcino: t => { tone(t, 96, 58, .24, .35, 'sawtooth'); }, meta: t => noise(t, 4200, 900, 5, .16, .22),
};
// Each stage has its own key, tempo and riff. '.' rests.
const SONGS = {
  classroom: { bpm: 132, root: 45, bass: '0..0..7.0..0.5.70..0..7.5..5.37.', lead: '....c.a.f.a.c...e.c.a.f.d.f.a...'.split('').map(c => c === '.' ? null : { c: 15, a: 12, f: 8, e: 19, d: 5 }[c]) },
  blood: { bpm: 120, root: 40, bass: '0.0.0..00.0.3.200.0.0..07.6.5.3.', lead: '0..3..5.6..5..3.0..3..7.6.5.3...'.split('').map(c => c === '.' ? null : +c + 12) },
  lab: { bpm: 126, root: 38, bass: '0.0..0.00.0..3.50.0..0.08.8.7.5.', lead: '0...3...7...5...0...3...8.7.5.3.'.split('').map(c => c === '.' ? null : +c + 12) },
  ground: { bpm: 138, root: 43, bass: '0..00.7.0..00.5.3..33.7.5..55.7.', lead: '0.3.5.7...7.5.3.0.3.5.7.9.7.5...'.split('').map(c => c === '.' ? null : +c + 12) },
};
function sched() { if (ac.state !== 'running') { next = ac.currentTime + .1; return; } const s = SONGS[song], d = 60 / s.bpm / 4; while (next < ac.currentTime + .18) { const i = step % 32, b = s.bass[i], t = next;
  if (b !== '.') { tone(t, note(s.root + +b), note(s.root + +b), d * 1.7, .34, 'triangle', mus); tone(t, note(s.root + +b - 12), note(s.root + +b - 12), d * 1.7, .13, 'sawtooth', mus); } if (i % 16 === 0) for (const q of [0, 7, 12, 15]) { tone(t, note(s.root + 12 + q), note(s.root + 12 + q), d * 15, .045, 'sawtooth', mus); tone(t, note(s.root + 12 + q) * 1.006, note(s.root + 12 + q) * 1.006, d * 15, .035, 'sawtooth', mus); } if (s.lead[i] !== null && (step >> 5) % 4 > 0) tone(t, note(s.root + 12 + s.lead[i]), note(s.root + 12 + s.lead[i]), d * 1.7, .10, 'square', mus);
  if (i % 8 === 0) tone(t, 140, 40, .14, 1, 'sine', mus); if (i % 8 === 4) noise(t, 1800, 900, .8, .1, .5, 'bandpass', mus); if (i % 2 === 0) noise(t, 8000, 7000, 1, .03, .16, 'highpass', mus); step++; next += d; } }
window.Sound = { start, slow(v) { if (lpf) lpf.frequency.setTargetAtTime(v ? 520 : 9000, ac.currentTime, v ? .12 : .25); }, play(n, by, cell) { if (!ac || ac.state !== 'running' || !on.sfx) return; const t = ac.currentTime + .002, b = n === 'big'; if (/^(hit|big|block|swing|thud|wall|step)$/.test(n)) pv = .95 + Math.random() * .1; FX[n](t); if (by) { LAYER.sub(t, b); LAYER[cell ? 'cell' : 'body'](t); LAYER[by]?.(t); } pv = 1; }, song(n) { if (song !== n) { song = n; step = 0; } }, set(k, v) { on[k] = v; if (ac) (k === 'music' ? mus : sfx).gain.value = v ? (k === 'music' ? .2 : .8) : 0; }, duck(v) { if (ac && on.music) mus.gain.setTargetAtTime(v ? .07 : .2, ac.currentTime, .08); }, on };
})();
