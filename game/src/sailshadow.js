// ROLE: the turning sail-shadows — moving wedges of shade that hide the player at noon.

import { angleGap } from './vision.js';

export function sailAngle(sail, time) {
  return sail.phase + time * sail.speed;
}

export function inSailShadow(x, y, sails, time) {
  for (const sail of sails) {
    const dx = x - sail.x;
    const dy = y - sail.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 30 || dist > sail.len) continue;
    const main = sailAngle(sail, time);
    if (Math.abs(angleGap(Math.atan2(dy, dx), main)) < sail.spread / 2) return true;
    if (Math.abs(angleGap(Math.atan2(dy, dx), main + Math.PI)) < sail.spread / 3.4) return true;
  }
  return false;
}

export function shadowWedges(sail, time) {
  const main = sailAngle(sail, time);
  return [
    { angle: main, spread: sail.spread, len: sail.len },
    { angle: main + Math.PI, spread: sail.spread / 1.7, len: sail.len * 0.72 },
  ];
}
