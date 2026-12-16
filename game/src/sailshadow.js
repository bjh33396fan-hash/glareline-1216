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
