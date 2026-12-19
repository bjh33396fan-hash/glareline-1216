// ROLE: the ally faction — the salt folk are on the shadow's side.
// Sixteen allies, two on every pan: a salt worker whose sacks hide
// you (detection grows at half rate beside him) and a salt dog whose
// bark pulls the nearest warden away to investigate. Against them,
// the 36 shadowless wardens hunt; between them, you and the girl.

export const WORKER_COVER_R = 118;
export const DOG_TRIGGER_R = 104;
export const DOG_BARK_COOLDOWN = 13;

export function spawnAllies(level) {
  return level.allies.map((a) => ({ ...a, barkAt: -99, barkUntil: 0 }));
}

// The worker's cover: standing in his working shadow, among the
// sacks, the wardens read you as salt folk and half-look away.
export function nearWorkerCover(player, allies) {
  return allies.some((a) => a.kind === 'worker'
    && Math.hypot(player.x - a.x, player.y - a.y) < WORKER_COVER_R);
}

// The dog barks when you come close (or now and then on its own
// rounds); the nearest warden who is not already hunting goes to
// see what the noise is. Returns the warden pulled, or null.
export function updateAllies(game, dt) {
  const player = game.player;
  player.allyCover = nearWorkerCover(player, game.allies);
  let pulled = null;
  for (const ally of game.allies) {
    if (ally.kind !== 'dog') continue;
    const close = Math.hypot(player.x - ally.x, player.y - ally.y) < DOG_TRIGGER_R;
    const rounds = game.time - ally.barkAt > DOG_BARK_COOLDOWN * 2.2;
    if ((!close && !rounds) || game.time - ally.barkAt < DOG_BARK_COOLDOWN) continue;
    ally.barkAt = game.time;
    ally.barkUntil = game.time + 1.6;
    game.rings.push({ x: ally.x, y: ally.y, r: 8, max: 150 });
    let best = null;
    let bestDist = Infinity;
    for (const guard of game.guards) {
      if (guard.state === 'hunt' || guard.blind > 0) continue;
      const dist = Math.hypot(guard.x - ally.x, guard.y - ally.y);
      if (dist < bestDist) { bestDist = dist; best = guard; }
    }
    if (best) {
      best.state = 'investigate';
      best.searchAt = { x: ally.x, y: ally.y };
      best.suspicion = Math.max(best.suspicion, 40);
      best.line = 'That dog again — quiet!';
      best.lineTime = 2.2;
      pulled = best;
    }
    game.callout = {
      text: 'ALLY DOG BARKS — WARDEN PULLED AWAY',
      x: ally.x, y: ally.y, until: game.time + 1.8,
    };
  }
  return pulled;
}
