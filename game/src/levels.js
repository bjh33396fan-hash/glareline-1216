// ROLE: the six salt pans as data — guards, sail-shadows, cover, brine pools and salt treasures.
// GLARELINE: at noon the only shade in the salt works is the turning shadow of a windmill sail.
// Ride that moving shade, or cross the white glare while the glare-wardens look the other way.

export const WORLD = { w: 976, h: 610 };

const mound = (x, y, r = 34) => ({ kind: 'mound', x, y, r });
const reed = (x, y, w = 92, h = 22) => ({ kind: 'reed', x, y, w, h });
const cart = (x, y, w = 84, h = 40) => ({ kind: 'cart', x, y, w, h });
const pool = (x, y, rx, ry) => ({ x, y, rx, ry });
const sail = (x, y, phase, speed = 0.16) => ({ x, y, phase, speed, len: 292, spread: 0.62 });
const warden = (name, route, speed = 52) => ({ name, route, speed });
const gem = (x, y, label) => ({ x, y, label });

export const LEVELS = [
  {
    name: 'First Pan', sub: 'learn the turning shade',
    start: [70, 520], heart: [858, 118], exit: [902, 512],
    pools: [pool(300, 430, 118, 52), pool(610, 300, 132, 58), pool(430, 130, 104, 44)],
    covers: [mound(210, 300), reed(470, 470), cart(700, 430), mound(760, 210), reed(250, 120), cart(540, 150)],
    sails: [sail(392, 318, 0.4), sail(812, 330, 2.6)],
    guards: [
      warden('Bex', [[250, 210], [560, 210], [560, 390], [250, 390]]),
      warden('Odo', [[700, 120], [880, 260], [700, 330]]),
      warden('Marn', [[150, 470], [420, 540], [640, 500]]),
    ],
    treasures: [gem(150, 90, 'rose salt'), gem(620, 520, 'blue salt'), gem(880, 330, 'smoke salt')],
  },
  {
    name: 'Brine Steps', sub: 'wet feet carry far',
    start: [66, 96], heart: [880, 500], exit: [90, 524],
    pools: [pool(260, 300, 150, 66), pool(560, 150, 120, 50), pool(700, 420, 150, 62)],
    covers: [reed(420, 300), mound(640, 270), cart(300, 500), mound(830, 180), reed(140, 380), cart(560, 520)],
    sails: [sail(470, 170, 1.8), sail(250, 470, 4.2)],
    guards: [
      warden('Sella', [[180, 180], [480, 120], [620, 250], [330, 330]]),
      warden('Pru', [[760, 110], [900, 300], [720, 360]]),
      warden('Hask', [[180, 520], [480, 450], [760, 540]]),
      warden('Ivo', [[520, 360], [860, 470], [620, 560]]),
    ],
    treasures: [gem(900, 84, 'rose salt'), gem(430, 540, 'blue salt'), gem(120, 250, 'smoke salt')],
  },
  {
    name: 'The White Court', sub: 'two cones, one shadow',
    start: [84, 300], heart: [488, 96], exit: [892, 300],
    pools: [pool(300, 140, 116, 48), pool(676, 140, 116, 48), pool(488, 470, 168, 64)],
    covers: [mound(300, 330), mound(676, 330), reed(488, 250), cart(170, 120), cart(806, 120), reed(488, 560)],
    sails: [sail(488, 330, 5.4, 0.13), sail(180, 470, 1.1)],
    guards: [
      warden('Vane', [[300, 210], [676, 210], [676, 430], [300, 430]]),
      warden('Lune', [[150, 150], [420, 90], [560, 180]]),
      warden('Fenn', [[826, 150], [560, 90], [420, 180]]),
      warden('Tove', [[200, 520], [488, 420], [776, 520]]),
    ],
    treasures: [gem(96, 84, 'rose salt'), gem(880, 84, 'blue salt'), gem(488, 540, 'smoke salt')],
  },
  {
    name: 'Carters Row', sub: 'salt carts make honest walls',
    start: [70, 540], heart: [900, 92], exit: [486, 552],
    pools: [pool(240, 180, 110, 46), pool(740, 300, 126, 54), pool(430, 420, 118, 50)],
    covers: [cart(300, 320), cart(560, 220), cart(760, 470), mound(150, 350), reed(620, 90), mound(880, 360)],
    sails: [sail(470, 300, 2.2), sail(840, 520, 0.2)],
    guards: [
      warden('Rook', [[180, 120], [520, 140], [520, 330], [180, 330]]),
      warden('Ash', [[640, 120], [900, 220], [700, 330]]),
      warden('Bram', [[140, 470], [420, 540], [700, 450]]),
      warden('Nils', [[560, 420], [880, 520], [880, 400]]),
      warden('Odra', [[330, 90], [330, 260], [120, 260]]),
    ],
    treasures: [gem(90, 90, 'rose salt'), gem(660, 540, 'blue salt'), gem(920, 300, 'smoke salt')],
  },
  {
    name: 'Three Sails', sub: 'the shade never sits still',
    start: [488, 556], heart: [488, 84], exit: [892, 548],
    pools: [pool(220, 300, 128, 58), pool(756, 300, 128, 58), pool(488, 330, 110, 48)],
    covers: [mound(488, 210), reed(240, 120), reed(736, 120), cart(240, 500), cart(736, 500), mound(488, 470)],
    sails: [sail(250, 320, 0.9, 0.2), sail(726, 320, 3.4, 0.2), sail(488, 150, 5.8, 0.15)],
    guards: [
      warden('Cato', [[160, 160], [420, 160], [420, 420], [160, 420]]),
      warden('Wren', [[556, 160], [816, 160], [816, 420], [556, 420]]),
      warden('Sable', [[330, 90], [646, 90], [646, 250], [330, 250]]),
      warden('Miro', [[180, 540], [488, 450], [796, 540]]),
      warden('Tamsin', [[488, 260], [640, 380], [336, 380]]),
    ],
    treasures: [gem(96, 96, 'rose salt'), gem(880, 96, 'blue salt'), gem(96, 548, 'smoke salt')],
  },
  {
    name: 'Heart of the Glare', sub: 'take the black salt home',
    start: [72, 300], heart: [640, 300], exit: [904, 300],
    pools: [pool(300, 130, 124, 50), pool(300, 480, 124, 50), pool(760, 130, 110, 46)],
    covers: [mound(430, 300, 42), reed(220, 300), cart(560, 130), cart(560, 470), mound(820, 470), reed(760, 300)],
    sails: [sail(330, 300, 1.5, 0.18), sail(640, 120, 4.4, 0.18), sail(640, 490, 2.9, 0.18)],
    guards: [
      warden('Vesper', [[220, 160], [520, 160], [520, 440], [220, 440]], 58),
      warden('Hollis', [[700, 180], [900, 180], [900, 430], [700, 430]], 58),
      warden('Maren', [[430, 90], [760, 90], [760, 250]]),
      warden('Osk', [[430, 520], [760, 520], [760, 360]]),
      warden('Ilya', [[150, 90], [150, 520], [330, 520]]),
      warden('Rune', [[640, 200], [820, 300], [640, 400], [500, 300]], 60),
    ],
    treasures: [gem(920, 84, 'rose salt'), gem(920, 540, 'blue salt'), gem(90, 84, 'smoke salt')],
  },
];

export const TOOLS = [
  { id: 'pouch', name: 'Salt pouch', key: 'CLICK', blurb: 'throw: wardens walk to the clatter' },
  { id: 'mirror', name: 'Mirror shard', key: 'Q', blurb: 'flash: facing wardens are blinded' },
  { id: 'screen', name: 'Reed screen', key: 'F', blurb: 'plant a screen and hide behind it' },
];

export function countContent() {
  const sum = (pick) => LEVELS.reduce((total, level) => total + pick(level).length, 0);
  return {
    pans: LEVELS.length,
    wardens: sum((level) => level.guards),
    sailShadows: sum((level) => level.sails),
    covers: sum((level) => level.covers),
    pools: sum((level) => level.pools),
    treasures: sum((level) => level.treasures),
    tools: TOOLS.length,
  };
}
