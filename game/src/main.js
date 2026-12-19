// ROLE: GLARELINE itself — you are not the girl in red, you are the
// shadow she lost at noon, pinned pan by pan under Black Salt Hearts.
// Ride her body through turning sail-shade, the only place you can
// breathe, past 36 shadowless wardens who hunt loose shadows to wear.
// Eight salt pans, thirty-six wardens, sixteen allies, eighteen
// sail-shadows, forty-eight covers, twenty-four brine pools,
// twenty-four treasures, four tools. Two factions: wardens hunt you,
// salt folk help you — worker cover, dog bark.

import { LEVELS, WORLD, TOOLS, STORY, countContent } from './levels.js';
import { spawnGuards, updateGuard, hearNoise } from './guards.js';
import { spawnAllies, updateAllies } from './allies.js';
import { inSailShadow } from './sailshadow.js';
import { insideCover } from './vision.js';
import { drawField, drawOverlay, spritesReady, VIEW } from './render.js';
import { drawHud, formatTime } from './hud.js';
import { applyShot } from './shots.js';
import { sfx, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const keys = new Set();
const mouse = { x: 488, y: 300 };

const game = {
  mode: 'play',
  levelIndex: 0,
  level: LEVELS[0],
  guards: [],
  allies: [],
  covers: [],
  treasures: [],
  player: { x: 0, y: 0, facing: 0, stance: 'walk', inShade: false, inMist: false, allyCover: false, noiseLabel: 'QUIET' },
  time: 0,
  elapsed: 0,
  hasHeart: false,
  spotted: 0,
  treasuresTaken: 0,
  toolStock: {},
  rings: [],
  trail: [],
  projectiles: [],
  mists: [],
  callout: null,
  banner: null,
  lastRating: '',
  lastTime: '',
  peakSuspicion: 0,
  stepClock: 0,
  loadLevel,
  refreshPlayerShade,
  onSpotted,
};

function resetTools() {
  game.toolStock = Object.fromEntries(TOOLS.map((t) => [t.id, t.stock]));
}

function loadLevel(index, keepRun = false) {
  game.levelIndex = index;
  game.level = LEVELS[index];
  game.guards = spawnGuards(game.level);
  game.allies = spawnAllies(game.level);
  game.player.allyCover = false;
  game.covers = game.level.covers.map((cover) => ({ ...cover }));
  game.treasures = game.level.treasures.map((gem) => ({ ...gem, taken: false }));
  game.player.x = game.level.start[0];
  game.player.y = game.level.start[1];
  game.player.facing = -0.6;
  game.player.stance = 'walk';
  game.hasHeart = false;
  game.treasuresTaken = 0;
  game.rings = [];
  game.trail = [];
  game.projectiles = [];
  game.mists = [];
  game.callout = null;
  game.peakSuspicion = 0;
  if (!keepRun) {
    game.elapsed = 0;
    resetTools();
  }
  game.mode = 'play';
  // Chapter card: place, mechanic, and one line of Mara's story.
  game.banner = {
    text: `Pan ${index + 1} · ${game.level.name} — ${game.level.story}`,
    until: game.time + 4.2,
  };
  refreshPlayerShade();
}

function refreshPlayerShade() {
  game.player.inShade = inSailShadow(game.player.x, game.player.y, game.level.sails, game.time);
}

function onSpotted() {
  game.spotted += 1;
  sfx.alarm();
  game.callout = { text: 'SPOTTED — BREAK SIGHT', x: game.player.x, y: game.player.y, until: game.time + 2.2 };
}

function inPool(x, y) {
  return game.level.pools.some((p) => ((x - p.x) / p.rx) ** 2 + ((y - p.y) / p.ry) ** 2 < 1);
}

function collide(x, y) {
  let nx = Math.max(24, Math.min(WORLD.w - 24, x));
  let ny = Math.max(24, Math.min(WORLD.h - 24, y));
  for (const cover of game.covers) {
    if (!insideCover(nx, ny, cover, 13)) continue;
    if (cover.kind === 'mound') {
      const dx = nx - cover.x;
      const dy = ny - cover.y;
      const dist = Math.hypot(dx, dy) || 1;
      nx = cover.x + (dx / dist) * (cover.r + 14);
      ny = cover.y + (dy / dist) * (cover.r + 14);
    } else {
      const pushX = cover.w / 2 + 14 - Math.abs(nx - cover.x);
      const pushY = cover.h / 2 + 14 - Math.abs(ny - cover.y);
      if (pushX < pushY) nx = cover.x + Math.sign(nx - cover.x || 1) * (cover.w / 2 + 14);
      else ny = cover.y + Math.sign(ny - cover.y || 1) * (cover.h / 2 + 14);
    }
  }
  return [nx, ny];
}

function throwPouch() {
  if (game.mode !== 'play' || game.toolStock.pouch <= 0) return;
  game.toolStock.pouch -= 1;
  game.projectiles.push({ x0: game.player.x, y0: game.player.y, x1: mouse.x, y1: mouse.y - VIEW.top, t: 0 });
}

function flashMirror() {
  if (game.mode !== 'play' || game.toolStock.mirror <= 0) return;
  game.toolStock.mirror -= 1;
  sfx.flash();
  for (const guard of game.guards) {
    const dist = Math.hypot(guard.x - game.player.x, guard.y - game.player.y);
    if (dist < 270 && guard.seeing) {
      guard.blind = 2.6;
      guard.suspicion = Math.max(0, guard.suspicion - 45);
      guard.state = 'search';
      guard.searchAt = { x: guard.x, y: guard.y };
      guard.searchTime = 2.4;
      guard.line = 'My eyes — the glare!';
      guard.lineTime = 2;
    }
  }
  game.callout = { text: 'MIRROR FLASH', x: game.player.x, y: game.player.y, until: game.time + 1.4 };
}

function plantScreen() {
  if (game.mode !== 'play' || game.toolStock.screen <= 0) return;
  game.toolStock.screen -= 1;
  const behind = game.player.facing + Math.PI;
  game.covers.push({
    kind: 'reed',
    x: game.player.x + Math.cos(behind) * 34,
    y: game.player.y + Math.sin(behind) * 34,
    w: Math.abs(Math.cos(game.player.facing)) > 0.6 ? 22 : 92,
    h: Math.abs(Math.cos(game.player.facing)) > 0.6 ? 92 : 22,
    placed: true,
  });
  game.callout = { text: 'REED SCREEN UP', x: game.player.x, y: game.player.y, until: game.time + 1.4 };
}

// Salt mist: a burst of white brine fog around the thief. Wardens cannot
// see into it, so it breaks a hunt the way sail-shade only slows one.
function burstMist() {
  if (game.mode !== 'play' || game.toolStock.mist <= 0) return;
  game.toolStock.mist -= 1;
  sfx.mist();
  game.mists.push({ x: game.player.x, y: game.player.y, r: 118, until: game.time + 5.5, born: game.time });
  for (const guard of game.guards) {
    if (guard.state === 'hunt') {
      guard.state = 'search';
      guard.searchAt = { x: game.player.x, y: game.player.y };
      guard.searchTime = 2.8;
      guard.suspicion = Math.min(guard.suspicion, 58);
      guard.line = 'Gone — into the white!';
      guard.lineTime = 2;
    }
  }
  game.callout = { text: 'SALT MIST — SIGHT BROKEN', x: game.player.x, y: game.player.y, until: game.time + 1.6 };
}

function takeOrLeave() {
  const [hx, hy] = game.level.heart;
  if (!game.hasHeart && Math.hypot(game.player.x - hx, game.player.y - hy) < 52) {
    game.hasHeart = true;
    sfx.gem();
    game.callout = { text: 'PIN PULLED — SHE ALMOST REMEMBERS', x: game.player.x, y: game.player.y, until: game.time + 2 };
    return;
  }
  for (const gem of game.treasures) {
    if (!gem.taken && Math.hypot(game.player.x - gem.x, game.player.y - gem.y) < 40) {
      gem.taken = true;
      game.treasuresTaken += 1;
      sfx.gem();
      game.callout = { text: `${gem.label.toUpperCase()} +1`, x: game.player.x, y: game.player.y, until: game.time + 1.4 };
    }
  }
}

function finishPan() {
  game.mode = 'clear';
  game.clearAt = game.time;
  game.lastTime = formatTime(game.elapsed);
  game.lastRating = game.spotted === 0 ? 'S — GHOST' : game.spotted === 1 ? 'A — BARELY SEEN' : 'B — SALT ON YOUR BOOTS';
  sfx.gate();
}

function caught(guard) {
  sfx.caught();
  game.banner = { text: `${guard.name} pinned you to the salt — tear free, back to the edge`, until: game.time + 3 };
  game.player.x = game.level.start[0];
  game.player.y = game.level.start[1];
  for (const other of game.guards) {
    other.suspicion = Math.min(other.suspicion, 30);
    if (other.state === 'hunt') other.state = 'search';
    other.searchAt = { x: other.x, y: other.y };
    other.searchTime = 1.6;
  }
}

function update(dt) {
  game.time += dt;
  if (game.mode !== 'play') return;
  game.elapsed += dt;

  const dx0 = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
  const dy0 = (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - (keys.has('w') || keys.has('arrowup') ? 1 : 0);
  const moving = dx0 !== 0 || dy0 !== 0;
  game.player.stance = keys.has('shift') ? 'sneak' : keys.has(' ') ? 'sprint' : 'walk';
  const wet = inPool(game.player.x, game.player.y);
  if (moving) {
    const len = Math.hypot(dx0, dy0);
    const dx = dx0 / len;
    const dy = dy0 / len;
    game.player.facing = Math.atan2(dy, dx);
    let speed = game.player.stance === 'sneak' ? 82 : game.player.stance === 'sprint' ? 238 : 152;
    if (wet) speed *= 0.58;
    const [nx, ny] = collide(game.player.x + dx * speed * dt, game.player.y + dy * speed * dt);
    game.player.x = nx;
    game.player.y = ny;
    game.stepClock -= dt;
    if (game.stepClock <= 0) {
      game.stepClock = game.player.stance === 'sprint' ? 0.24 : 0.38;
      const radius = (game.player.stance === 'sneak' ? 20 : game.player.stance === 'sprint' ? 108 : 54) * (wet ? 1.5 : 1);
      game.rings.push({ x: game.player.x, y: game.player.y, r: 6, max: radius });
      game.trail.push({ x: game.player.x, y: game.player.y });
      if (game.trail.length > 90) game.trail.shift();
      sfx.step(wet);
      for (const guard of game.guards) hearNoise(guard, game.player.x, game.player.y, radius);
    }
  }
  game.player.noiseLabel = !moving ? 'STILL' : wet ? 'SPLASHING' : game.player.stance === 'sneak' ? 'SILENT' : game.player.stance === 'sprint' ? 'LOUD' : 'SOFT';
  refreshPlayerShade();

  for (const ring of game.rings) ring.r += dt * 130;
  game.rings = game.rings.filter((ring) => ring.r < ring.max);
  for (const shot of game.projectiles) {
    shot.t += dt * 1.7;
    if (shot.t >= 1 && !shot.landed) {
      shot.landed = true;
      sfx.clatter();
      game.rings.push({ x: shot.x1, y: shot.y1, r: 8, max: 150 });
      for (const guard of game.guards) hearNoise(guard, shot.x1, shot.y1, 185);
    }
  }
  game.projectiles = game.projectiles.filter((shot) => shot.t < 1.05);
  game.mists = game.mists.filter((mist) => game.time < mist.until);
  game.player.inMist = game.mists.some((mist) => Math.hypot(game.player.x - mist.x, game.player.y - mist.y) < mist.r);

  // Ally cry: black cat on even pans meows, salt dog on odd pans barks.
  if (updateAllies(game, dt)) {
    if (game.levelIndex % 2 === 0) sfx.meow(); else sfx.bark();
  }
  for (const guard of game.guards) {
    updateGuard(guard, game, dt);
    if (guard.state === 'hunt' && Math.hypot(guard.x - game.player.x, guard.y - game.player.y) < 30) caught(guard);
  }
  const peak = Math.max(0, ...game.guards.map((g) => g.suspicion));
  if (game.peakSuspicion > 62 && peak < 34) {
    game.callout = { text: `NEAR MISS ${Math.round(game.peakSuspicion)}%`, x: game.player.x, y: game.player.y, until: game.time + 1.8 };
    sfx.heart();
    game.peakSuspicion = 0;
  } else {
    game.peakSuspicion = Math.max(game.peakSuspicion * (peak < 20 ? 0.9 : 1), peak);
  }

  takeOrLeave();
  const [ex, ey] = game.level.exit;
  if (game.hasHeart && Math.hypot(game.player.x - ex, game.player.y - ey) < 48) finishPan();
}

function draw() {
  ctx.clearRect(0, 0, VIEW.w, VIEW.h);
  drawField(ctx, game);
  drawHud(ctx, game);
  drawOverlay(ctx, game);
}

// After a pan is cleared, ANY fresh key (or a click) walks to the next
// pan — players press whatever is under their fingers, not only Enter.
// The 0.25s grace stops a key still held from the exit dash skipping
// the settlement card unseen; auto-repeat never advances.
function advanceFromClear() {
  if (game.mode !== 'clear' || game.time - (game.clearAt || 0) < 0.25) return false;
  loadLevel(game.levelIndex < LEVELS.length - 1 ? game.levelIndex + 1 : 0);
  return true;
}
window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  keys.add(key);
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) event.preventDefault();
  if (!event.repeat && advanceFromClear()) return;
  if (key === 'q') flashMirror();
  if (key === 'f') plantScreen();
  if (key === 'g') burstMist();
  if (key === 'e') takeOrLeave();
  if (key === 'm') toggleMute();
  if (key === 'r' && game.mode !== 'clear') loadLevel(game.levelIndex);
});
window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));
canvas.addEventListener('mousemove', (event) => {
  const rect = canvas.getBoundingClientRect();
  mouse.x = (event.clientX - rect.left) * (VIEW.w / rect.width);
  mouse.y = (event.clientY - rect.top) * (VIEW.h / rect.height);
});
canvas.addEventListener('click', () => { if (!advanceFromClear()) throwPouch(); });

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
resetTools();
loadLevel(0);
if (shot && applyShot(game, shot)) {
  // Screenshot scenes wait for the sprite assets so the judged frames
  // show the illustrated people and buildings, never the fallback.
  draw();
  spritesReady.then(() => {
    draw();
    document.title = 'shot ready';
  });
} else {
  const counts = countContent();
  game.banner = {
    text: `${STORY.hook} — ${counts.pans} pans, ${counts.wardens} wardens, ${counts.allies} allies, ${counts.sailShadows} sail-shadows`,
    until: 4.6,
  };
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    draw();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
