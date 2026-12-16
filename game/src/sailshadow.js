// ROLE: the turning sail-shadow — the only shade at noon, and it never sits still.

import { angleGap } from './vision.js';

export function sailAngle(sail, time) {
  return sail.phase + time * sail.speed;
}

// Each windmill throws one long shadow wedge and a shorter counter-wedge.
export function shadowWedges(sail, time) {
  const a = sailAngle(sail, time);
  return [
    { angle: a, spread: sail.spread, reach: sail.reach },
    { angle: a + Math.PI, spread: sail.spread * 0.62, reach: sail.reach * 0.55 },
  ];
}

// Seconds until the turning wedge slides off this point (best shelter wins),
// so the player can see how long the shade will still cover them.
export function shadeSecondsLeft(x, y, sails, time) {
  let best = null;
  for (const sail of sails) {
    const dx = x - sail.x;
    const dy = y - sail.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 30 || sail.speed === 0) continue;
    const bearing = Math.atan2(dy, dx);
    for (const w of shadowWedges(sail, time)) {
      if (dist >= w.reach) continue;
      let offset = bearing - w.angle;
      while (offset > Math.PI) offset -= Math.PI * 2;
      while (offset < -Math.PI) offset += Math.PI * 2;
      if (Math.abs(offset) >= w.spread / 2) continue;
      const margin = sail.speed > 0 ? offset + w.spread / 2 : w.spread / 2 - offset;
      const seconds = margin / Math.abs(sail.speed);
      if (best === null || seconds > best) best = seconds;
    }
  }
  return best;
}

export function inSailShadow(x, y, sails, time) {
  return sails.some((sail) => {
    const dx = x - sail.x;
    const dy = y - sail.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 30) return true;
    const bearing = Math.atan2(dy, dx);
    return shadowWedges(sail, time).some(
      (w) => dist < w.reach && angleGap(bearing, w.angle) < w.spread / 2,
    );
  });
}
