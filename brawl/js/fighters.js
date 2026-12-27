// The roster: one teacher, two human heroes with a cell's powers, two cancer cells.
// pal = colours. skins = the four outfits: the first two are free, the others open with rank.
// power = the one special rule each fighter has, taken from real biology.
(() => {
const T = CONFIG.teacher;
window.FIGHTERS = [
{ id: 'teacher', name: T.name, title: T.title, kind: 'Balanced. Super: a flying pen.', h: T.height, spd: 1.04, dmg: 1.05, hp: 180, col: '#e8344e',
  pal: { wool: 0x101116, satin: 0x0a0a0d, shirt: 0x16171d, trouser: 0x0c0c10, leather: 0x120a07, hair: 0x070504, iris: '#3a2012' }, skins: [{ name: 'Classic' }, { name: 'Staff room', wool: 0x3a1220, satin: 0x1c0a10, trouser: 0x241016, shirt: 0xd9d4cc }, { name: 'Annual day', wool: 0x1b2f5c, satin: 0x0c1428, trouser: 0x121b33, shirt: 0xe2ded6 }, { name: 'Full marks', wool: 0x8f6b18, satin: 0x2a1d06, trouser: 0x17120a, shirt: 0x16171d }],
  power: { name: 'Adrenaline', text: 'Below 30% health: faster, stronger and quicker ATP for 10 seconds, once a round.', fact: 'The adrenal medulla releases adrenaline in an emergency. It prepares the body for fight or flight.' },
  fact: 'Akshat Sir teaches biology and runs on ATP, chai and one very fast pen.',
  superName: 'Pen phek kar marunga!', superFact: 'Your cerebellum times a throw. It coordinates voluntary movement and keeps you balanced.', cry: ['PEN!', 'LISTEN!'],
  win: T.win, stance: { lh: [.44, 1.34, -.08], rh: [.18, 1.28, .14] } },
{ id: 'cyto', name: 'Cyto', title: 'Killer T cell', kind: 'All-rounder. Strong combos.', h: 1.03, spd: 1.02, dmg: 1.02, hp: 182, col: '#3fa9ff',
  pal: { skin: 0xffffff, armour: 0x123a80, armour2: 0x9aa2b0, suit: 0x14181f, glow: 0x35b6ff, hair: 0x090706, hairS: .2, iris: '#2a5a86' }, skins: [{ name: 'Classic' }, { name: 'Memory cell', armour: 0x8c1f2a, glow: 0xff8a3a, armour2: 0xd8c08a }, { name: 'Helper', armour: 0x125638, glow: 0x58ff9a, armour2: 0xb4c0ae }, { name: 'Full immunity', armour: 0x94701f, glow: 0xfff0a0, armour2: 0x33343c }],
  power: { name: 'Perforin', text: 'Every third hit they block breaks their guard.', fact: 'Killer T cells kill by perforating the target cell: perforin makes the pores.' },
  fact: 'Cytotoxic T cells check the peptides that body cells show on MHC class I. A strange peptide marks the cell for apoptosis.',
  superName: 'Perforin strike', superFact: 'Perforin opens pores in the target cell. Granzymes pass through and switch on apoptosis.', cry: ['FOUND YOU!', 'PERFORIN!'],
  win: ['Target cell cleared.', 'I check every cell. Every time.'], stance: {} },
{ id: 'neura', name: 'Neura', title: 'Motor neuron', kind: 'Kicker. Quick and long range.', h: .97, spd: 1.14, dmg: 1, hp: 178, col: '#ffc93d',
  pal: { armour: 0x43186c, armour2: 0xcfc0a4, suit: 0x1a1626, glow: 0xffc23a, hair: 0x2a1420, hairSpec: 0x805068, iris: '#7a5a1e' }, skins: [{ name: 'Classic' }, { name: 'Resting', armour: 0x0f6f73, glow: 0x5effc8, suit: 0x101c20 }, { name: 'Depolarised', armour: 0x8c1c3c, glow: 0xff5a8a, suit: 0x20121a }, { name: 'White matter', armour: 0xc9c4b8, glow: 0x7ab8ff, armour2: 0x8a7a50, suit: 0x22242c }],
  power: { name: 'Myelin leap', text: 'Dash, then attack: a longer dash and a much quicker hit.', fact: 'In a myelinated axon the impulse jumps from node to node, so it is much faster.' },
  fact: 'The myelin sheath makes an impulse jump from one node of Ranvier to the next, so it travels much faster.',
  superName: 'Action potential', superFact: 'In an action potential Na⁺ rushes in and the membrane depolarises, then K⁺ flows out and it repolarises.', cry: ['ZAP!', 'SPIKE!'],
  win: ['All or none!', 'You never crossed my threshold.'], stance: { hip: [0, .84, 0], lh: [.4, 1.3, -.12], rh: [.2, 1.24, .1], lf: [.24, .09, -.08], rf: [-.26, .09, .12] } },
{ id: 'carcino', name: 'Carcino', title: 'Tumour cell', kind: 'Heavy. Slow, hits like a wall.', h: 1.08, spd: .82, dmg: 1.06, hp: 195, col: '#ff5a4a',
  pal: { flesh: 0xd2685a, hide: 0x1d0808, glow: 0xff3a1c, horn: 0x2b1016, iris: '#ffb03a', sclera: '#2a0a0c', eyeGlow: 0x5a1c04 }, skins: [{ name: 'Classic' }, { name: 'Growing', flesh: 0xa8b060, glow: 0x8cff3a, eyeGlow: 0x204a04 }, { name: 'Hypoxic', flesh: 0x7f86c8, glow: 0x5a7cff, eyeGlow: 0x10205c, iris: '#a8c0ff' }, { name: 'Necrotic core', flesh: 0x6a6660, glow: 0xffb02a, eyeGlow: 0x5c3804 }],
  power: { name: 'Cell division', text: 'After a hit lands or is blocked, press the same button again for a daughter strike at the other height.', fact: 'In mitosis one cell divides into two daughter cells with the same chromosome number.' },
  fact: 'Normal cells stop dividing when they touch their neighbours. This is contact inhibition, and cancer cells have lost it.',
  superName: 'Uncontrolled division', superFact: 'When genes that control the cell cycle are damaged, one cell keeps dividing and forms a mass called a tumour.', cry: ['GROW!', 'DIVIDE!'],
  win: ['I do not stop dividing.', 'No contact inhibition here.'], stance: { lh: [.36, 1.22, -.24], rh: [.3, 1.2, .26], lf: [.27, .09, -.17], rf: [-.25, .09, .2] } },
{ id: 'meta', name: 'Meta', title: 'Metastatic cell', kind: 'Tricky. Fast lows and spins.', h: 1.01, spd: 1.18, dmg: 1.02, hp: 177, col: '#b04cff',
  pal: { flesh: 0x7a6090, hide: 0x120818, glow: 0xb43cff, horn: 0x17101f, iris: '#e6b4ff', sclera: '#14061c', eyeGlow: 0x3a0c66 }, skins: [{ name: 'Classic' }, { name: 'Lymph route', flesh: 0x4a7a88, glow: 0x1ce0ff, eyeGlow: 0x06404a }, { name: 'Blood route', flesh: 0xa04a4a, glow: 0xff4a5a, eyeGlow: 0x5c0c14, iris: '#ffb0b0' }, { name: 'Dormant', flesh: 0x6c7468, glow: 0xc8ff5a, eyeGlow: 0x2c4a08, iris: '#e0ffb0' }],
  chains: [[-.10, 1.40, -.07], [-.10, 1.40, .07], [-.11, 1.28, -.045], [-.11, 1.28, .045]].map((at, i) => ({ bone: 2, at, n: 13, len: .062, w: .021, round: 7, taper: 1, bead: .12, g: .0005, stiff: .010, dir: [-1, i < 2 ? .55 : -.1, (i % 2 ? 1 : -1) * .7], wig: .0009, m: 'horn' })),
  power: { name: 'Detach', text: 'After a hit lands or is blocked, tap up or down to slip away.', fact: 'Cells sloughed from a malignant tumour travel in the blood and start new tumours elsewhere.' },
  fact: 'Metastasis is when cancer cells break away, travel in blood or lymph and start tumours in other places.',
  superName: 'Metastasis', superFact: 'Cells that break off a tumour can reach distant sites through the blood. NCERT calls this the most feared property of malignant tumours.', cry: ['SPREAD!', 'SLIP!'],
  win: ['I travel light.', 'See you at another site.'], stance: { hip: [0, .76, 0], lh: [.42, 1.16, -.14], rh: [.12, 1.3, .22] } },
];
})();
