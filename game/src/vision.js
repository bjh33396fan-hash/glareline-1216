// ROLE: line of sight — vision cones clipped by salt cover.

export const CONE_RANGE = 232;
export const CONE_HALF = 0.55;

export function angleGap(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return Math.abs(d);
}

function segmentHitsCircle(x1, y1, x2, y2, cx, cy, r) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((cx - x1) * dx + (cy - y1) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const px = x1 + t * dx - cx;
  const py = y1 + t * dy - cy;
  return px * px + py * py < r * r;
}

function segmentHitsRect(x1, y1, x2, y2, cover) {
  const left = cover.x - cover.w / 2;
  const right = cover.x + cover.w / 2;
  const top = cover.y - cover.h / 2;
  const bottom = cover.y + cover.h / 2;
  const steps = 24;
  for (let i = 1; i < steps; i += 1) {
    const t = i / steps;
    const x = x1 + (x2 - x1) * t;
    const y = y1 + (y2 - y1) * t;
    if (x > left && x < right && y > top && y < bottom) return true;
  }
  return false;
}

export function sightBlocked(x1, y1, x2, y2, covers) {
  return covers.some((cover) => (cover.kind === 'mound'
    ? segmentHitsCircle(x1, y1, x2, y2, cover.x, cover.y, cover.r * 0.92)
    : segmentHitsRect(x1, y1, x2, y2, cover)));
}

export function canSee(guard, tx, ty, covers) {
  const dx = tx - guard.x;
  const dy = ty - guard.y;
  const dist = Math.hypot(dx, dy);
  if (dist > CONE_RANGE) return false;
  if (dist > 34 && angleGap(Math.atan2(dy, dx), guard.facing) > CONE_HALF) return false;
  return !sightBlocked(guard.x, guard.y, tx, ty, covers);
}

export function conePoints(guard, covers) {
  const points = [[guard.x, guard.y]];
  const rays = 28;
  for (let i = 0; i <= rays; i += 1) {
    const angle = guard.facing - CONE_HALF + (2 * CONE_HALF * i) / rays;
    let reach = CONE_RANGE;
    for (let d = 26; d <= CONE_RANGE; d += 13) {
      const x = guard.x + Math.cos(angle) * d;
      const y = guard.y + Math.sin(angle) * d;
      if (sightBlocked(guard.x, guard.y, x, y, covers)) { reach = d; break; }
    }
    points.push([guard.x + Math.cos(angle) * reach, guard.y + Math.sin(angle) * reach]);
  }
  return points;
}

export function insideCover(x, y, cover, pad = 0) {
  if (cover.kind === 'mound') return Math.hypot(x - cover.x, y - cover.y) < cover.r + pad;
  return Math.abs(x - cover.x) < cover.w / 2 + pad && Math.abs(y - cover.y) < cover.h / 2 + pad;
}
