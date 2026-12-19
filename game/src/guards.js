// ROLE: glare-wardens, the hunting faction — patrol, suspicion,
// investigation, hunt, and giving up; blinded by mirror flash, shut
// out by salt mist, and half-fooled when the shadow hides beside an
// ally salt worker's sacks (detection at half rate).

import { canSee } from './vision.js';

const LINES = {
  suspicious: ['Something moved in the shade…', 'Who goes in the glare?', 'Hold on. Hold on.'],
  investigate: ['What was that?', 'Checking the salt rows.', 'Noise, over there.'],
  hunt: ['There — in the glare!', 'Stop! Salt thief!', 'I see the red cloak!'],
  search: ['Lost them in the white…', 'Where did they slip to?', 'Keep watching the shade.'],
};

export function spawnGuards(level) {
  return level.wardens.map((w, i) => ({
    name: w.name,
    route: w.route,
    speed: w.speed,
    x: w.route[0][0],
    y: w.route[0][1],
    waypoint: 1 % w.route.length,
    facing: Math.atan2(w.route[1 % w.route.length][1] - w.route[0][1], w.route[1 % w.route.length][0] - w.route[0][0]),
    state: 'patrol',
    suspicion: 0,
    wait: 0,
    blind: 0,
    seeing: false,
    memory: null,
    searchAt: null,
    searchTime: 0,
    line: '',
    lineTime: 0,
    seed: i,
  }));
}

function say(guard, kind) {
  const options = LINES[kind];
  guard.line = options[(guard.seed + Math.floor(guard.x + guard.y)) % options.length];
  guard.lineTime = 2.4;
}

function turnToward(guard, angle, dt, rate = 3.2) {
  let diff = angle - guard.facing;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const step = Math.max(-rate * dt, Math.min(rate * dt, diff));
  guard.facing += step;
  return Math.abs(diff) < 0.08;
}

function moveToward(guard, tx, ty, speed, dt) {
  const dx = tx - guard.x;
  const dy = ty - guard.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 6) return true;
  turnToward(guard, Math.atan2(dy, dx), dt);
  const step = Math.min(dist, speed * dt);
  guard.x += (dx / dist) * step;
  guard.y += (dy / dist) * step;
  return dist - step < 6;
}

export function hearNoise(guard, x, y, radius) {
  if (guard.state === 'hunt' || guard.blind > 0) return;
  if (Math.hypot(guard.x - x, guard.y - y) > radius) return;
  guard.state = 'investigate';
  guard.searchAt = { x, y };
  guard.suspicion = Math.max(guard.suspicion, 44);
  say(guard, 'investigate');
}

export function updateGuard(guard, game, dt) {
  const player = game.player;
  guard.lineTime = Math.max(0, guard.lineTime - dt);
  guard.blind = Math.max(0, guard.blind - dt);
  const inMist = (game.mists || []).some((mist) => Math.hypot(player.x - mist.x, player.y - mist.y) < mist.r);
  guard.seeing = guard.blind <= 0 && !inMist && canSee(guard, player.x, player.y, game.covers);

  if (guard.seeing) {
    const dist = Math.hypot(player.x - guard.x, player.y - guard.y);
    let rate = 62 - dist * 0.16;
    if (player.inShade) rate *= 0.24;
    if (player.allyCover) rate *= 0.5;
    if (player.stance === 'sneak') rate *= 0.55;
    if (player.stance === 'sprint') rate *= 1.5;
    guard.suspicion = Math.min(100, guard.suspicion + Math.max(7, rate) * dt);
    guard.memory = { x: player.x, y: player.y };
    if (guard.suspicion >= 100 && guard.state !== 'hunt') {
      guard.state = 'hunt';
      say(guard, 'hunt');
      game.onSpotted(guard);
    } else if (guard.suspicion > 36 && guard.state === 'patrol') {
      guard.state = 'suspicious';
      say(guard, 'suspicious');
    }
  } else if (guard.state !== 'hunt') {
    guard.suspicion = Math.max(0, guard.suspicion - 9 * dt);
  }

  switch (guard.state) {
    case 'patrol': {
      if (guard.wait > 0) { guard.wait -= dt; break; }
      const [tx, ty] = guard.route[guard.waypoint];
      if (moveToward(guard, tx, ty, guard.speed, dt)) {
        guard.waypoint = (guard.waypoint + 1) % guard.route.length;
        guard.wait = 0.7;
      }
      break;
    }
    case 'suspicious': {
      if (guard.memory) turnToward(guard, Math.atan2(guard.memory.y - guard.y, guard.memory.x - guard.x), dt, 2.2);
      if (guard.suspicion < 14) guard.state = 'patrol';
      else if (guard.suspicion > 72 && guard.memory) {
        guard.state = 'investigate';
        guard.searchAt = { ...guard.memory };
      }
      break;
    }
    case 'investigate': {
      const at = guard.searchAt || guard.memory;
      if (!at || moveToward(guard, at.x, at.y, guard.speed * 1.35, dt)) {
        guard.state = 'search';
        guard.searchTime = 2.6;
        say(guard, 'search');
      }
      break;
    }
    case 'search': {
      guard.facing += Math.sin(game.time * 1.7 + guard.seed * 2.1) * dt * 1.5;
      guard.searchTime -= dt;
      guard.suspicion = Math.max(0, guard.suspicion - 6 * dt);
      if (guard.searchTime <= 0) {
        guard.state = 'patrol';
        guard.suspicion = Math.min(guard.suspicion, 18);
      }
      break;
    }
    case 'hunt': {
      const target = guard.seeing ? player : guard.memory;
      if (target) {
        const arrived = moveToward(guard, target.x, target.y, guard.speed * 1.85, dt);
        if (!guard.seeing && arrived) {
          guard.state = 'search';
          guard.searchTime = 3.2;
          guard.suspicion = 62;
          say(guard, 'search');
        }
      } else {
        guard.state = 'search';
        guard.searchTime = 2.4;
      }
      break;
    }
    default:
      guard.state = 'patrol';
  }

  // Standing in a sail-shadow also cools a warden who is only guessing.
  if (!guard.seeing && player.inShade && guard.state === 'suspicious') {
    guard.suspicion = Math.max(0, guard.suspicion - 7 * dt);
  }
}

export function worstState(guards) {
  if (guards.some((g) => g.state === 'hunt')) return 'HUNTING';
  if (guards.some((g) => g.state === 'investigate' || g.state === 'search')) return 'SEARCHING';
  if (guards.some((g) => g.state === 'suspicious' || g.suspicion > 30)) return 'SUSPICIOUS';
  return 'CALM';
}
