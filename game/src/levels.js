// ROLE: the stolen shadow and the eight salt pans as data — 36 wardens,
// 16 allies, 18 sails, 48 covers, 24 brine pools, 24 treasures, 4 tools,
// counted here. Two factions work every pan: the shadowless wardens
// hunt you, and the salt folk are on your side — a sack-carrier whose
// bulk hides you and a works dog whose bark pulls wardens away.
//
// THE STORY. You are not the girl in red. You are the shadow she lost
// at noon, pinned to the salt by a Black Salt Heart in every pan. She
// walks on without you — no shadow at her feet — while you ride her
// body like a borrowed coat, breathing only inside the turning
// shadows of windmill sails, your only kin. In open glare you thin
// and tear. The 36 wardens cast no shadows either: they gave theirs
// up years ago, and now they hunt loose ones to wear through noon.
// Pull each pan's Heart-pin, cross eight pans of white light, and
// reach the place where you were taken — before she forgets she ever
// had a shadow, and there is no one left to return to.
export const STORY = {
  hero: 'THE LOST SHADOW',
  hook: 'You are not the girl in red — you are the shadow she lost at noon',
  rail: [
    'You are not the girl in red.',
    'You are the shadow she lost',
    'at noon. Sail-shade is the only',
    'place you can breathe. Glare',
    'tears you. Wardens hunt yours;',
    'salt folk help — cover and bark.',
  ],
  ending: 'She looks down. For the first time, she sees you. Then she walks on — and you follow, as shadows do.',
  panEnding: 'One pin pulled. She still walks without you. The glare is closer.',
};

export const WORLD = { w: 976, h: 610 };

export const TOOLS = [
  { id: 'pouch', key: 'CLICK', name: 'Salt pouch', stock: 4, blurb: 'clatter draws wardens away' },
  { id: 'mirror', key: 'Q', name: 'Mirror shard', stock: 2, blurb: 'flash blinds watching wardens' },
  { id: 'screen', key: 'F', name: 'Reed screen', stock: 2, blurb: 'plant instant cover behind you' },
  { id: 'mist', key: 'G', name: 'Salt mist', stock: 2, blurb: 'burst of white mist breaks sight' },
];

const mound = (x, y, r = 34) => ({ kind: 'mound', x, y, r });
const cart = (x, y, w = 104, h = 40) => ({ kind: 'cart', x, y, w, h });
const reed = (x, y, w = 96, h = 26) => ({ kind: 'reed', x, y, w, h });
const pool = (x, y, rx = 92, ry = 46) => ({ x, y, rx, ry });
const sail = (x, y, phase, speed = 0.14, reach = 265) => ({ x, y, phase, speed, reach, spread: 0.62 });
const warden = (name, route, speed = 58) => ({ name, route, speed });
const gem = (x, y, label) => ({ x, y, label });
// The ally faction: one salt worker (cover — detection grows at half
// rate beside his sacks) and one salt dog (bark — pulls the nearest
// warden off to investigate) live on every pan. 8 pans × 2 = 16 allies.
const allies = (wx, wy, dx, dy) => [
  { kind: 'worker', name: 'Salt worker', x: wx, y: wy, help: 'cover' },
  { kind: 'dog', name: 'Salt dog', x: dx, y: dy, help: 'bark' },
];

// Difficulty climbs pan by pan: 3, 4, 4, 5, 5, 4, 5 then 6 wardens on the
// final pan, with the bell yard and mist terraces teaching the new tool.
export const LEVELS = [
  {
    name: 'First Pan', sub: 'learn the turning shade',
    story: 'Ch.1 — Noon. You wake pinned to the salt. The girl in red walks on — without you.',
    start: [86, 522], heart: [862, 112], exit: [896, 512],
    sails: [sail(330, 300, 0.8, 0.15), sail(700, 360, 3.4, 0.12)],
    pools: [pool(210, 170), pool(560, 140, 108, 50), pool(760, 500)],
    covers: [mound(180, 360, 40), mound(470, 460, 44), mound(640, 210, 38), cart(420, 150), reed(820, 330), mound(120, 90, 32)],
    wardens: [
      warden('Bex', [[250, 250], [520, 250], [520, 420], [250, 420]]),
      warden('Odo', [[700, 120], [880, 260], [700, 300]]),
      warden('Marn', [[150, 470], [430, 540], [620, 470]]),
    ],
    treasures: [gem(150, 250, 'rose salt'), gem(560, 330, 'glass salt'), gem(850, 430, 'smoked salt')],
    allies: allies(880, 360, 818, 442),
  },
  {
    name: 'Brine Steps', sub: 'pink water, loud feet',
    story: 'Ch.2 — Pink brine holds her footprints. None of them are yours. You leave no prints.',
    start: [80, 96], heart: [880, 520], exit: [880, 96],
    sails: [sail(280, 430, 2.2, 0.16), sail(660, 220, 5.1, 0.13)],
    pools: [pool(300, 180, 120, 54), pool(560, 440, 120, 54), pool(820, 330, 96, 48)],
    covers: [mound(170, 300, 42), cart(470, 300), mound(700, 480, 40), reed(180, 540), mound(850, 180, 34), cart(560, 90, 92, 36)],
    wardens: [
      warden('Sella', [[200, 140], [480, 140], [480, 260], [200, 260]]),
      warden('Vane', [[620, 380], [860, 380], [860, 540], [620, 540]]),
      warden('Pru', [[120, 430], [400, 520], [400, 360]]),
      warden('Holt', [[740, 90], [740, 280], [560, 280]]),
    ],
    treasures: [gem(330, 330, 'rose salt'), gem(640, 120, 'glass salt'), gem(150, 560, 'smoked salt')],
    allies: allies(118, 300, 192, 382),
  },
  {
    name: 'The White Court', sub: 'two cones, one shadow',
    story: 'Ch.3 — The sail-shadow whispers: we were all someone’s, once. Keep moving, little kin.',
    start: [488, 552], heart: [488, 84], exit: [902, 540],
    sails: [sail(488, 318, 5.4, 0.13, 290), sail(176, 452, 1.1, 0.17, 230)],
    pools: [pool(190, 150, 104, 50), pool(786, 150, 104, 50), pool(488, 470, 116, 44)],
    covers: [mound(300, 300, 42), mound(676, 300, 42), cart(488, 196, 116, 38), reed(150, 330), reed(826, 330), mound(488, 410, 36)],
    wardens: [
      warden('Vane', [[610, 250], [800, 360], [610, 470], [430, 360]]),
      warden('Ilsa', [[300, 160], [300, 420], [150, 300]]),
      warden('Corin', [[680, 130], [880, 130], [880, 300]]),
      warden('Marn', [[140, 520], [420, 520], [420, 430]]),
    ],
    treasures: [gem(120, 110, 'rose salt'), gem(856, 110, 'glass salt'), gem(488, 300, 'smoked salt')],
    allies: allies(908, 336, 852, 424),
  },
  {
    name: 'Carters Row', sub: 'hide between the salt carts',
    story: 'Ch.4 — Look at the wardens’ feet. Nothing there. That is why they want you.',
    start: [76, 310], heart: [892, 310], exit: [892, 96],
    sails: [sail(340, 180, 4.0, 0.15), sail(650, 440, 0.4, 0.14)],
    pools: [pool(250, 470), pool(520, 150), pool(800, 500)],
    covers: [cart(240, 300, 120, 42), cart(470, 380, 120, 42), cart(700, 240, 120, 42), mound(150, 130, 38), mound(860, 430, 38), reed(520, 540)],
    wardens: [
      warden('Bex', [[220, 180], [520, 180], [520, 300], [220, 300]]),
      warden('Sella', [[600, 420], [880, 420], [880, 540], [600, 540]]),
      warden('Odo', [[140, 480], [420, 480], [420, 560]]),
      warden('Holt', [[760, 110], [560, 110], [560, 240]]),
      warden('Pru', [[330, 380], [330, 540], [120, 540]]),
    ],
    treasures: [gem(470, 260, 'rose salt'), gem(760, 350, 'glass salt'), gem(170, 560, 'smoked salt')],
    allies: allies(498, 498, 578, 542),
  },
  {
    name: 'Three Sails', sub: 'shade everywhere, none of it still',
    story: 'Ch.5 — Three sails, three borrowed shadows. Yours grows stronger. She grows paler.',
    start: [488, 556], heart: [110, 92], exit: [884, 92],
    sails: [sail(250, 300, 1.8, 0.16), sail(520, 210, 4.4, 0.13), sail(760, 400, 2.9, 0.15)],
    pools: [pool(400, 450, 110, 50), pool(680, 140, 100, 46), pool(160, 500, 90, 42)],
    covers: [mound(380, 300, 40), mound(620, 330, 40), cart(250, 120), reed(760, 540), mound(880, 300, 36), cart(520, 520, 104, 38)],
    wardens: [
      warden('Ilsa', [[180, 200], [460, 200], [460, 360], [180, 360]]),
      warden('Corin', [[560, 120], [860, 120], [860, 260]]),
      warden('Vane', [[640, 420], [880, 520], [640, 540]]),
      warden('Marn', [[120, 420], [340, 520], [120, 560]]),
      warden('Sella', [[480, 300], [700, 300], [700, 460], [480, 460]]),
    ],
    treasures: [gem(520, 110, 'rose salt'), gem(300, 430, 'glass salt'), gem(840, 430, 'smoked salt')],
    allies: allies(882, 468, 812, 522),
  },
  {
    name: 'Bell Yard', sub: 'sacks, barrels and a tolling decoy bell',
    story: 'Ch.6 — Bell yard. The wardens ring for noon, when loose shadows are easiest to catch.',
    start: [84, 540], heart: [884, 104], exit: [884, 540],
    sails: [sail(320, 320, 2.6, 0.15, 280), sail(690, 260, 5.8, 0.13, 260)],
    pools: [pool(220, 180, 104, 48), pool(560, 470, 116, 50), pool(820, 350, 92, 44)],
    covers: [mound(300, 460, 42), cart(500, 200, 116, 40), mound(720, 470, 40), reed(150, 330), cart(760, 130, 104, 38), mound(500, 360, 36)],
    wardens: [
      warden('Tamsin', [[220, 220], [520, 220], [520, 380], [220, 380]]),
      warden('Orin', [[620, 120], [880, 240], [620, 320]]),
      warden('Blythe', [[140, 470], [420, 540], [620, 470]]),
      warden('Cass', [[760, 420], [880, 540], [700, 540]]),
    ],
    treasures: [gem(120, 110, 'rose salt'), gem(560, 110, 'glass salt'), gem(860, 450, 'smoked salt')],
    allies: allies(118, 178, 192, 252),
  },
  {
    name: 'Mist Terraces', sub: 'salt mist hides the red cloak',
    story: 'Ch.7 — Mist terraces. Stay loose and free, or go back to following? She is forgetting you.',
    start: [488, 556], heart: [104, 96], exit: [884, 96],
    sails: [sail(270, 280, 0.6, 0.16, 270), sail(720, 380, 3.8, 0.14, 270)],
    pools: [pool(430, 160, 112, 50), pool(660, 520, 104, 46), pool(180, 470, 96, 44)],
    covers: [mound(380, 340, 42), mound(620, 240, 40), cart(250, 140, 110, 40), reed(800, 520), mound(880, 300, 36), cart(520, 470, 110, 38)],
    wardens: [
      warden('Wren', [[180, 200], [470, 200], [470, 360], [180, 360]]),
      warden('Jory', [[560, 130], [870, 130], [870, 280]]),
      warden('Tamsin', [[640, 430], [880, 520], [640, 550]]),
      warden('Orin', [[120, 400], [340, 500], [120, 550]]),
      warden('Blythe', [[480, 300], [710, 300], [710, 460], [480, 460]]),
    ],
    treasures: [gem(520, 90, 'rose salt'), gem(300, 430, 'glass salt'), gem(850, 420, 'smoked salt')],
    allies: allies(882, 178, 812, 252),
  },
  {
    name: 'Heart of the Glare', sub: 'the black heart, the brightest pan',
    story: 'Ch.8 — The brightest pan. One pin left between you and her feet. Make her look down.',
    start: [86, 540], heart: [488, 120], exit: [896, 540],
    sails: [sail(300, 330, 0.2, 0.15, 280), sail(680, 330, 3.0, 0.15, 280), sail(488, 470, 5.6, 0.12, 240)],
    pools: [pool(180, 160, 100, 48), pool(796, 160, 100, 48), pool(488, 300, 120, 52)],
    covers: [mound(488, 210, 40), mound(220, 470, 42), mound(756, 470, 42), cart(150, 320, 104, 40), cart(826, 320, 104, 40), reed(488, 560, 120, 26)],
    wardens: [
      warden('Vane', [[380, 140], [600, 140], [600, 260], [380, 260]]),
      warden('Ilsa', [[160, 240], [160, 480], [360, 480]]),
      warden('Corin', [[816, 240], [816, 480], [616, 480]]),
      warden('Bex', [[300, 90], [680, 90], [680, 180]]),
      warden('Holt', [[120, 560], [420, 560], [420, 450]]),
      warden('Sella', [[856, 560], [560, 560], [560, 450]]),
    ],
    treasures: [gem(110, 110, 'rose salt'), gem(866, 110, 'glass salt'), gem(488, 420, 'smoked salt')],
    allies: allies(118, 428, 196, 502),
  },
];

export function countContent() {
  return {
    pans: LEVELS.length,
    wardens: LEVELS.reduce((n, l) => n + l.wardens.length, 0),
    allies: LEVELS.reduce((n, l) => n + l.allies.length, 0),
    sailShadows: LEVELS.reduce((n, l) => n + l.sails.length, 0),
    covers: LEVELS.reduce((n, l) => n + l.covers.length, 0),
    pools: LEVELS.reduce((n, l) => n + l.pools.length, 0),
    treasures: LEVELS.reduce((n, l) => n + l.treasures.length, 0),
    tools: TOOLS.length,
  };
}
