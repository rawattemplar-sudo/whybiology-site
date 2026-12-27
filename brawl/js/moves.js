// Frame data at 60 fps. s = startup, a = active, r = recovery. l = level: h high, m mid, l low.
// bl / hi = frame advantage on block / on hit. Reach is measured between the two bodies.
(() => {
const D = {
  jab:    { s: 9,  a: 2, r: 15, l: 'h', d: 7,  reach: 1.2, bl: 1,   hi: 10 },
  cross:  { s: 11, a: 2, r: 19, l: 'h', d: 12, reach: 1.35, adv: .22, bl: -4, hi: 11 },
  hook:   { s: 14, a: 3, r: 20, l: 'h', d: 15, reach: 1.15, adv: .2, w: .75, bl: -3, hi: 12, ch: 'spinout' },
  upper:  { s: 15, a: 3, r: 26, l: 'm', d: 16, reach: 1.12, adv: .25, bl: -11, hi: 0, launch: 7.0 },
  body:   { s: 14, a: 3, r: 20, l: 'm', d: 15, reach: 1.35, adv: .32, bl: -5, hi: 6 },
  elbow:  { s: 13, a: 3, r: 21, l: 'm', d: 18, reach: 1.25, adv: .6, bl: -6, hi: 5, push: 3.2 },
  hammer: { s: 20, a: 3, r: 22, l: 'm', d: 23, reach: 1.25, adv: .4, bl: -3, hi: 0, kd: 1, bounce: 1 },
  back:   { s: 17, a: 3, r: 22, l: 'h', d: 21, reach: 1.25, adv: .35, w: .9, bl: -4, hi: 8, screw: 1 },
  lowjab: { s: 11, a: 2, r: 16, l: 'l', d: 6,  reach: 1.2, bl: -5, hi: 4, cr: 1 },
  charge: { s: 17, a: 4, r: 26, l: 'm', d: 25, reach: 1.15, adv: 1.0, bl: -9, hi: 0, kd: 1, push: 6.5 },
  front:  { s: 15, a: 3, r: 23, l: 'm', d: 18, reach: 1.5, adv: .1, bl: -7, hi: 4, push: 3 },
  round:  { s: 16, a: 3, r: 24, l: 'h', d: 23, reach: 1.45, adv: .15, w: .9, bl: -8, hi: 8, ch: 'spinout' },
  side:   { s: 18, a: 3, r: 24, l: 'm', d: 25, reach: 1.65, adv: .35, bl: -9, hi: 0, kd: 1, push: 6 },
  low:    { s: 17, a: 3, r: 22, l: 'l', d: 12, reach: 1.35, w: .7, bl: -12, hi: 2 },
  sweep:  { s: 23, a: 3, r: 28, l: 'l', d: 17, reach: 1.4, w: 1, bl: -19, hi: 0, kd: 1, trip: 1, cr: 1 },
  axe:    { s: 21, a: 3, r: 22, l: 'm', d: 22, reach: 1.4, adv: .35, bl: -1, hi: 9, bounce: 1 },
  knee:   { s: 14, a: 3, r: 22, l: 'm', d: 19, reach: 1.1, adv: .55, bl: -7, hi: 6 },
  spin:   { s: 20, a: 3, r: 25, l: 'h', d: 26, reach: 1.5, adv: .3, w: .9, bl: -7, hi: 0, kd: 1, push: 4, screw: 1 },
  hop:    { s: 16, a: 4, r: 30, l: 'm', d: 18, reach: 1.3, adv: .3, bl: -14, hi: 0, launch: 7.2, hop: .3 },
  fly:    { s: 18, a: 5, r: 28, l: 'm', d: 26, reach: 1.45, adv: 1.5, bl: 2, hi: 0, kd: 1, push: 6.5, hop: .3 },
  palms:  { s: 16, a: 3, r: 24, l: 'm', d: 24, reach: 1.3, adv: .55, bl: -8, hi: 0, kd: 1, push: 7.5 },
};
const m = (name, base, o = {}) => ({ name, base, ...D[base], ...o });
// Shared toolkit. 1 left punch, 2 right punch, 3 left kick, 4 right kick.
const common = () => ({
  '1': m('Jab', 'jab', { next: { 2: m('Jab, cross', 'cross', { next: { 3: m('Jab, cross, side kick', 'side', { s: 17 }), 4: m('Jab, cross, roundhouse', 'round', { s: 15 }), 1: m('Jab, cross, hook', 'hook', { s: 13, next: { 2: m('Four hit rush', 'upper', { launch: 0, kd: 1, push: 4, s: 14 }) } }) } }), 1: m('Double jab', 'jab', { d: 6, next: { 2: m('One, one, two', 'cross', { d: 14, push: 3 }) } }) } }),
  '2': m('Cross', 'cross', { next: { 1: m('Cross, hook', 'hook', { s: 13 }), 4: m('Cross, high kick', 'round', { s: 15 }) } }),
  '3': m('Side kick', 'side'), '4': m('Roundhouse', 'round'),
  'f1': m('Hook', 'hook', { next: { 2: m('Hook, elbow', 'elbow') } }), 'f2': m('Elbow', 'elbow', { next: { 1: m('Elbow, hook', 'hook', { s: 13 }) } }), 'f3': m('Axe kick', 'axe'), 'f4': m('Knee', 'knee', { next: { 4: m('Knee, front kick', 'front', { s: 14, kd: 1, push: 5 }) } }),
  'b1': m('Spin backfist', 'back'), 'b2': m('Hammer', 'hammer'), 'b3': m('Front kick', 'front'), 'b4': m('Spin kick', 'spin'),
  'd1': m('Low jab', 'lowjab'), 'd2': m('Uppercut', 'upper'), 'd3': m('Low kick', 'low'), 'd4': m('Sweep', 'sweep'),
  'df1': m('Body blow', 'body', { next: { 2: m('Body, uppercut', 'upper', { s: 16, launch: 5.4 }), 1: m('Body, hook', 'hook', { s: 13 }) } }), 'df2': m('Uppercut', 'upper'), 'df3': m('Low kick', 'low', { next: { 4: m('Low, high', 'round', { s: 17 }) } }), 'df4': m('Front kick', 'front'),
  'u3': m('Hop kick', 'hop'), 'u4': m('Hop kick', 'hop'), 'u1': m('Hammer', 'hammer', { hop: .25 }), 'u2': m('Hammer', 'hammer', { hop: .25 }),
  'ff1': m('Shoulder charge', 'charge'), 'ff2': m('Rushing elbow', 'elbow', { adv: 1.1, d: 22, kd: 1, push: 5 }), 'ff3': m('Flying kick', 'fly'), 'ff4': m('Flying kick', 'fly'),
});
// What makes each fighter theirs. sig = moves shown on their card.
const own = {
  cyto: { 'f2': m('Granzyme drive', 'palms', { d: 25 }), 'df2': m('Perforin uppercut', 'upper', { d: 18, s: 14, launch: 7.1 }), 'b1': m('MHC check', 'back', { d: 23 }), 'b2': m('Apoptosis hammer', 'hammer', { d: 26 }), 'ff2': m('Clonal rush', 'elbow', { adv: 1.3, d: 25, kd: 1, push: 6 }),
    'f1': m('Antigen hook', 'hook', { next: { 2: m('Antigen hook, elbow', 'elbow', { next: { 4: m('Immune response', 'spin', { s: 16, d: 24 }) } }) } }) },
  neura: { '3': m('Synapse side kick', 'side', { s: 16, reach: 1.75 }), '4': m('Axon roundhouse', 'round', { s: 14, next: { 3: m('Axon double', 'side', { s: 16 }), 4: m('Node to node', 'spin', { s: 17 }) } }), 'f3': m('Dendrite axe', 'axe', { s: 18, d: 25 }), 'u4': m('Reflex arc', 'hop', { s: 15, launch: 7.4 }), 'b4': m('Threshold spin', 'spin', { s: 18, d: 29 }) },
  carcino: { 'f2': m('Tumour slam', 'charge', { s: 16, d: 28, adv: .8 }), 'b2': m('Mass hammer', 'hammer', { d: 28 }), 'df2': m('Growth spurt', 'upper', { d: 20, launch: 7.2, s: 16 }), 'ff2': m('Invasion', 'charge', { d: 32, adv: 1.5, push: 8 }), 'b1': m('No checkpoint', 'back', { d: 25 }),
    'f1': m('Mitosis hook', 'hook', { next: { 1: m('Mitosis, again', 'hook', { s: 14, next: { 2: m('Mitosis, and again', 'hammer', { s: 17, d: 24 }) } }) } }) },
  meta: { 'df3': m('Slip through', 'low', { s: 15, d: 13, hi: 5, next: { 4: m('Slip, spread', 'spin', { s: 18 }), 3: m('Double slip', 'low', { s: 14, d: 9 }) } }), 'd4': m('Matrix sweep', 'sweep', { s: 20 }), 'b4': m('Spread spin', 'spin', { s: 17 }), 'b1': m('Seeding spin', 'back', { s: 15 }), 'ff3': m('Bloodstream flight', 'fly', { adv: 1.8 }) },
  teacher: { 'f2': m('Duster slam', 'palms', { d: 25 }), 'b1': m('Attendance backfist', 'back', { d: 23 }), 'b2': m('Red pen correction', 'hammer', { d: 26 }), 'df2': m('Sudden viva', 'upper', { s: 14 }), 'ff3': m('Bootcut flyer', 'fly', { d: 28 }), 'b3': m('Out of my class', 'front', { kd: 1, push: 7, d: 22 }) },
};
const juggle = { cyto: ['f4', '1', 'f4,4'], neura: ['f1,2', 'b4'], carcino: ['f4', 'b2'], meta: ['4', 'b4'], teacher: ['f1,2', 'b3'] };
const sig = { cyto: ['df2', 'f2', 'b1', 'ff2'], neura: ['4', 'u4', 'f3', 'b4'], carcino: ['df2', 'f2', 'b1', 'ff2'], meta: ['df3', 'b4', 'd4', 'ff3'], teacher: ['df2', 'b3', 'b2', 'ff3'] };
// Combos to learn, easiest first. Commas are quick follow-ups, spaces are separate moves.
const combos = {
  teacher: [['Roll call', '1,2,1,2'], ['Morning assembly', '1,2,4'], ['Surprise test', 'df2 f1 f4,4'], ['Practical exam', 'df2 f1,2 b3'], ['Board exam', 'u4 f4 1 f4,4']],
  cyto: [['Patrol', '1,2,3'], ['Immune response', 'f1,2,4'], ['Clonal selection', 'df2 4 f2'], ['Memory cell', 'df2 f4 b2'], ['Full immunity', 'df2 f4 1 f4,4']],
  neura: [['Resting potential', '1,2,4'], ['Saltatory jump', '4,4'], ['Depolarise', 'u4 f1,2 3'], ['Relay', 'u4 f1,2 b4'], ['All or none', 'u4 f4 f1,2 b2']],
  carcino: [['First division', '1,2,1,2'], ['Mitosis', 'f1,1,2'], ['Rapid growth', 'df2 4 f2'], ['No checkpoint', 'df2 f4 b2'], ['Out of control', 'df2 f4 f1 b2']],
  meta: [['Break away', '1,2,1,2'], ['Slip and spread', 'df3,4'], ['New site', 'u4 4 b4'], ['Circulation', 'df2 f1,2 b1'], ['Far from home', 'u4 f2 f4 b2']],
};
window.MOVES = {}; for (const id in own) MOVES[id] = { ...common(), ...own[id] };
// steps: [{ cmd, move }] in the order they must land
window.COMBOS = Object.fromEntries(Object.entries(combos).map(([id, L]) => [id, L.map(([name, s]) => { const steps = []; for (const g of s.split(' ')) { let mv = null; g.split(',').forEach((c, i) => { mv = i ? mv.next[c] : MOVES[id][c]; steps.push({ cmd: c, link: i > 0, move: mv }); }); } return { name, src: s, steps }; })]));
window.SIG = sig; window.JUGGLE = juggle;
})();
