// Everything that carries the teacher's personal touch lives here. Change the words, keep the shape.
window.CONFIG = {
  title: 'Bio Brawl',
  school: 'Class 11 & 12 Biology',
  teacher: {
    name: 'Akshat Sir',
    title: 'Keeper of the pen',
    skin: 0xf6d3bd, hair: 0x2a1a16, blazer: 0x24242e, lapel: 0x3a3a48, shirt: 0xf7f7f7, trousers: 0x34507e, shoes: 0x6b3a22,
    glasses: false, moustache: false,
    height: .975,                          // 5 ft 9
    superLine: 'Pen phek kar marunga!',    // said when the pen flies
    taunts: ['Life is very unfair.', 'Haar nhi maan na hai!'],
    win: ['Haar nhi maan na hai!', 'Life is very unfair.'],
    never: 'Haar nhi maan na hai!',        // shown on the retry screen
  },
  // Free Period twists. id must match one handled in fight.js
  twists: [
    { id: 'bighead', name: 'Big brain day', text: 'Everyone studied. Heads are huge.' },
    { id: 'lowgrav', name: 'Floating in cytoplasm', text: 'Low gravity. Juggle all you like.' },
    { id: 'turbo', name: 'Last bench energy', text: 'Everything runs faster.' },
    { id: 'fists', name: 'Practical day', text: 'Oversized lab gloves for everyone.' },
    { id: 'atp', name: 'Free canteen snacks', text: 'ATP refills by itself. Spam those supers.' },
    { id: 'glass', name: 'Surprise test', text: 'Double damage for both sides.' },
  ],
};
