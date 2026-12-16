// ROLE: glare-warden behaviour — patrol, suspicion, hunt, search, and giving up.

import { canSee, angleGap } from './vision.js';
import { inSailShadow } from './sailshadow.js';

export function spawnGuards(level) {
  return level.guards.map((spec, i) => ({
    name: spec.name,
    route: spec.route,
    speed: spec.speed,
    x: spec.route[0][0],
    y: spec.route[0][1],
    waypoint: 1 % spec.route.length,
    facing: Math.atan2(spec.route[1][1] - spec.route[0][1], spec.route[1][0] - spec.route[0][0]),
    state: 'patrol',
    suspicion: 0,
    wait: i * 0.7,
    blind: 0,
    memory: null,
    searchAt: null,
    searchTime: 0,
    line: '',
    lineTime: 0,
  }));
}

function turnToward(guard, angle, dt, rate = 2.6) {
  const gap = angleGap(angle, guard.facing);
  const step = Math.max(-rate * dt, Math.min(rate * dt, gap));
  guard.facing += step;
  return Math.abs(gap) < 0.08;
}

function walkToward(guard, x, y, dt, speed) {
  const dx = x - guard.x;
  const dy = y - guard.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 6) return true;
  turnToward(guard, Math.atan2(dy, dx), dt, 3.4);
  guard.x += (dx / dist) * Math.min(dist, speed * dt);
  guard.y += (dy / dist) * Math.min(dist, speed * dt);
  return dist < 14;
}

export function hearNoise(guard, x, y, radius) {
  if (guard.state === 'hunt' || guard.blind > 0) return;
  if (Math.hypot(guard.x - x, guard.y - y) < radius) {
    guard.state = 'investigate';
    guard.searchAt = { x, y };
    guard.suspicion = Math.max(guard.suspicion, 42);
    guard.line = 'What was that?';
    guard.lineTime = 1.6;
  }
}

export function updateGuard(guard, game, dt) {
  const { player, covers, sails, time } = game;
  guard.lineTime = Math.max(0, guard.lineTime - dt);
  guard.blind = Math.max(0, guard.blind - dt);

  const sight = guard.blind > 0 ? { seen: false, dist: 999 } : canSee(guard, player, covers);
  if (sight.seen) {
    const shaded = inSailShadow(player.x, player.y, sails, time);
    let rate = 58 * (1.25 - sight.dist / 300);
    if (shaded) rate *= 0.24;
    if (player.stance === 'sneak') rate *= 0.55;
    if (player.stance === 'sprint') rate *= 1.45;
    guard.suspicion = Math.min(100, guard.suspicion + rate * dt);
    guard.memory = { x: player.x, y: player.y };
    if (guard.suspicion >= 100 && guard.state !== 'hunt') {
      guard.state = 'hunt';
      guard.line = 'There — in the glare!';
      guard.lineTime = 2;
      game.onSpotted(guard);
    } else if (guard.suspicion > 34 && guard.state === 'patrol') {
      guard.state = 'suspicious';
      guard.line = shaded ? 'Something moved in the shade…' : 'Who is that?';
      guard.lineTime = 1.8;
    }
  } else {
    const decay = guard.state === 'hunt' ? 7 : 15;
    guard.suspicion = Math.max(0, guard.suspicion - decay * dt);
  }
  guard.seeing = sight.seen;

  if (guard.state === 'hunt') {
    const target = sight.seen ? player : guard.memory;
    if (target) walkToward(guard, target.x, target.y, dt, guard.speed * 2.15);
    if (!sight.seen && guard.suspicion < 55) {
      guard.state = 'search';
      guard.searchAt = guard.memory;
      guard.searchTime = 3.2;
      guard.line = 'Lost them. Search the pans.';
      guard.lineTime = 2;
    }
  } else if (guard.state === 'suspicious') {
    if (guard.memory) turnToward(guard, Math.atan2(guard.memory.y - guard.y, guard.memory.x - guard.x), dt, 1.8);
    if (guard.suspicion < 12) guard.state = 'patrol';
    else if (guard.suspicion > 72 && guard.memory) {
      guard.state = 'investigate';
      guard.searchAt = guard.memory;
    }
  } else if (guard.state === 'investigate' || guard.state === 'search') {
    if (guard.searchAt && walkToward(guard, guard.searchAt.x, guard.searchAt.y, dt, guard.speed * 1.35)) {
      guard.searchTime -= dt;
      guard.facing += dt * 1.5;
      if (guard.searchTime <= 0) {
        guard.state = 'patrol';
        guard.suspicion = Math.min(guard.suspicion, 18);
        guard.searchAt = null;
      }
    } else if (guard.state === 'investigate') {
      guard.searchTime = 2.2;
    }
  } else {
    if (guard.wait > 0) {
      guard.wait -= dt;
      guard.facing += Math.sin(time * 0.9 + guard.x) * dt * 0.35;
    } else {
      const [tx, ty] = guard.route[guard.waypoint];
      if (walkToward(guard, tx, ty, dt, guard.speed)) {
        guard.waypoint = (guard.waypoint + 1) % guard.route.length;
        guard.wait = 1.1;
      }
    }
  }
}

export function worstState(guards) {
  if (guards.some((g) => g.state === 'hunt')) return 'HUNTING';
  if (guards.some((g) => g.state === 'search' || g.state === 'investigate')) return 'SEARCHING';
  if (guards.some((g) => g.state === 'suspicious' || g.suspicion > 34)) return 'SUSPICIOUS';
  return 'CALM';
}
