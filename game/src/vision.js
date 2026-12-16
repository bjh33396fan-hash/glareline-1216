// ROLE: sight lines — vision cones clipped by salt mounds, reed screens and carts.

export const CONE_RANGE = 228;
export const CONE_HALF_ANGLE = 0.56;

export function angleGap(a, b) {
  let gap = (a - b) % (Math.PI * 2);
  if (gap > Math.PI) gap -= Math.PI * 2;
  if (gap < -Math.PI) gap += Math.PI * 2;
  return gap;
}

function segmentHitsCircle(x1, y1, x2, y2, cx, cy, r) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((cx - x1) * dx + (cy - y1) * dy) / len2));
  const px = x1 + dx * t - cx;
  const py = y1 + dy * t - cy;
  return px * px + py * py < r * r;
}

function segmentHitsRect(x1, y1, x2, y2, rect) {
  const left = rect.x - rect.w / 2;
  const right = rect.x + rect.w / 2;
  const top = rect.y - rect.h / 2;
  const bottom = rect.y + rect.h / 2;
  if (x2 > left && x2 < right && y2 > top && y2 < bottom) return true;
  const edges = [
    [left, top, right, top], [right, top, right, bottom],
    [right, bottom, left, bottom], [left, bottom, left, top],
  ];
  for (const [ax, ay, bx, by] of edges) {
    const den = (x2 - x1) * (by - ay) - (y2 - y1) * (bx - ax);
    if (!den) continue;
    const t = ((ax - x1) * (by - ay) - (ay - y1) * (bx - ax)) / den;
    const u = ((ax - x1) * (y2 - y1) - (ay - y1) * (x2 - x1)) / den;
    if (t > 0.02 && t < 0.98 && u >= 0 && u <= 1) return true;
  }
  return false;
}

export function coverBlocksSight(x1, y1, x2, y2, covers) {
  for (const cover of covers) {
    if (cover.kind === 'mound') {
      if (segmentHitsCircle(x1, y1, x2, y2, cover.x, cover.y, cover.r * 0.92)) return true;
    } else if (segmentHitsRect(x1, y1, x2, y2, cover)) return true;
  }
  return false;
}

export function canSee(guard, target, covers, range = CONE_RANGE) {
  const dx = target.x - guard.x;
  const dy = target.y - guard.y;
  const dist = Math.hypot(dx, dy);
  if (dist > range) return { seen: false, dist };
  if (dist > 34 && Math.abs(angleGap(Math.atan2(dy, dx), guard.facing)) > CONE_HALF_ANGLE) {
    return { seen: false, dist };
  }
  if (coverBlocksSight(guard.x, guard.y, target.x, target.y, covers)) return { seen: false, dist };
  return { seen: true, dist };
}

// The cone the player sees: a fan of rays, each stopping at the first cover it meets.
export function conePolygon(guard, covers, range = CONE_RANGE) {
  const points = [{ x: guard.x, y: guard.y }];
  const rays = 26;
  for (let i = 0; i <= rays; i += 1) {
    const angle = guard.facing - CONE_HALF_ANGLE + (2 * CONE_HALF_ANGLE * i) / rays;
    let reach = range;
    for (let step = 18; step <= range; step += 14) {
      const x = guard.x + Math.cos(angle) * step;
      const y = guard.y + Math.sin(angle) * step;
      if (coverBlocksSight(guard.x, guard.y, x, y, covers)) { reach = step - 8; break; }
    }
    points.push({ x: guard.x + Math.cos(angle) * reach, y: guard.y + Math.sin(angle) * reach });
  }
  return points;
}

export function insideCover(x, y, cover, pad = 0) {
  if (cover.kind === 'mound') return Math.hypot(x - cover.x, y - cover.y) < cover.r + pad;
  return Math.abs(x - cover.x) < cover.w / 2 + pad && Math.abs(y - cover.y) < cover.h / 2 + pad;
}
