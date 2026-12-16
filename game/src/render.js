// ROLE: drawing the noon salt works — glare, brine, sail-shade, cones, people.

import { conePoints } from './vision.js';
import { shadowWedges, sailAngle, shadeSecondsLeft } from './sailshadow.js';

export const VIEW = { top: 54, fieldW: 976, fieldH: 610, railX: 976, bottom: 664, w: 1280, h: 720 };

const INK = '#10262e';
const PAPER = '#f7ecd2';
const GOLD = '#ffd23e';

function seeded(seed) {
  let s = seed * 2654435761 % 4294967296;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

function label(ctx, text, x, y, fill = INK, size = 13) {
  ctx.font = `800 ${size}px Arial, sans-serif`;
  const w = ctx.measureText(text).width + 16;
  const bx = Math.max(6, Math.min(VIEW.fieldW - w - 6, x - w / 2));
  ctx.beginPath();
  ctx.roundRect(bx, y - size - 7, w, size + 11, 6);
  ctx.fillStyle = 'rgba(247,236,210,.92)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(16,38,46,.35)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = fill;
  ctx.textAlign = 'center';
  ctx.fillText(text, bx + w / 2, y);
  ctx.textAlign = 'left';
}

function drawGround(ctx, game) {
  const rand = seeded(game.levelIndex + 7);
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.fieldH);
  grad.addColorStop(0, '#f8ecd2');
  grad.addColorStop(1, '#eed9ae');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.fieldW, VIEW.fieldH);
  // Pan levees: a loose grid of earthen banks.
  ctx.strokeStyle = 'rgba(178,132,72,.5)';
  ctx.lineWidth = 5;
  for (let x = 122; x < VIEW.fieldW; x += 163) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 18, VIEW.fieldH); ctx.stroke();
  }
  for (let y = 102; y < VIEW.fieldH; y += 127) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(VIEW.fieldW, y - 14); ctx.stroke();
  }
  // Raked rows and harvest piles so no pan reads as blank paper.
  ctx.strokeStyle = 'rgba(180,135,75,.30)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 12; row += 1) {
    ctx.beginPath();
    for (let x = 0; x <= VIEW.fieldW; x += 32) {
      const y = 28 + row * 50 + Math.sin(x / 90 + row) * 5;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(170,120,60,.28)';
  for (let i = 0; i < 170; i += 1) ctx.fillRect(rand() * VIEW.fieldW, rand() * VIEW.fieldH, 3, 2);
  for (let i = 0; i < 44; i += 1) {
    const x = 24 + rand() * (VIEW.fieldW - 48);
    const y = 24 + rand() * (VIEW.fieldH - 48);
    ctx.beginPath();
    ctx.moveTo(x - 13, y + 7); ctx.lineTo(x, y - 10); ctx.lineTo(x + 13, y + 7); ctx.closePath();
    ctx.fillStyle = 'rgba(255,252,244,.85)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(170,125,70,.45)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
  // Brine channels and a foreground salt ridge for depth.
  ctx.strokeStyle = 'rgba(90,160,175,.5)';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(0, 566);
  ctx.bezierCurveTo(260, 530, 520, 592, VIEW.fieldW, 548);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(120, 0);
  ctx.bezierCurveTo(180, 190, 90, 380, 170, VIEW.fieldH);
  ctx.stroke();
}

function drawPools(ctx, game) {
  for (const p of game.level.pools) {
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#f49bb4';
    ctx.fill();
    ctx.strokeStyle = '#d96f92';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(p.x - p.rx * 0.25, p.y - p.ry * 0.25, p.rx * 0.45, p.ry * 0.4, -0.3, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,220,232,.65)';
    ctx.fill();
  }
}

function drawShadows(ctx, game) {
  for (const sail of game.level.sails) {
    for (const w of shadowWedges(sail, game.time)) {
      ctx.beginPath();
      ctx.moveTo(sail.x, sail.y);
      ctx.arc(sail.x, sail.y, w.reach, w.angle - w.spread / 2, w.angle + w.spread / 2);
      ctx.closePath();
      ctx.fillStyle = 'rgba(8,56,66,.60)';
      ctx.fill();
    }
  }
}

function drawRoutes(ctx, game) {
  ctx.save();
  ctx.setLineDash([3, 9]);
  ctx.strokeStyle = 'rgba(16,38,46,.45)';
  ctx.lineWidth = 2.4;
  for (const guard of game.guards) {
    ctx.beginPath();
    guard.route.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = 'rgba(16,38,46,.75)';
  ctx.font = '800 11px Arial, sans-serif';
  for (const guard of game.guards) {
    guard.route.forEach(([x, y], i) => {
      ctx.beginPath();
      ctx.arc(x, y, 9, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(247,236,210,.9)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(16,38,46,.5)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.textAlign = 'center';
      ctx.fillText(String(i + 1), x, y + 4);
      ctx.textAlign = 'left';
    });
  }
}

function drawCones(ctx, game) {
  for (const guard of game.guards) {
    const points = conePoints(guard, game.covers);
    ctx.beginPath();
    points.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
    const hot = guard.state === 'hunt' || guard.suspicion > 70;
    ctx.fillStyle = guard.blind > 0 ? 'rgba(120,140,150,.18)' : hot ? 'rgba(232,72,44,.48)' : 'rgba(245,164,32,.47)';
    ctx.fill();
    ctx.strokeStyle = hot ? 'rgba(190,45,25,.65)' : 'rgba(200,120,20,.55)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
}

function drawCover(ctx, cover) {
  ctx.save();
  ctx.translate(cover.x, cover.y);
  if (cover.kind === 'mound') {
    ctx.beginPath();
    ctx.ellipse(0, cover.r * 0.42, cover.r * 1.05, cover.r * 0.34, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(120,85,45,.25)';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-cover.r, cover.r * 0.55);
    ctx.quadraticCurveTo(0, -cover.r * 1.25, cover.r, cover.r * 0.55);
    ctx.closePath();
    ctx.fillStyle = '#fffdf6';
    ctx.fill();
    ctx.strokeStyle = 'rgba(170,125,70,.65)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-cover.r * 0.45, cover.r * 0.1);
    ctx.quadraticCurveTo(0, -cover.r * 0.75, cover.r * 0.4, cover.r * 0.05);
    ctx.strokeStyle = 'rgba(190,150,95,.5)';
    ctx.stroke();
  } else if (cover.kind === 'cart') {
    ctx.fillStyle = 'rgba(120,85,45,.25)';
    ctx.beginPath();
    ctx.ellipse(0, cover.h / 2 + 5, cover.w / 2, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a5a33';
    ctx.beginPath();
    ctx.roundRect(-cover.w / 2, -cover.h / 2, cover.w, cover.h, 6);
    ctx.fill();
    ctx.fillStyle = '#fff8ea';
    ctx.beginPath();
    ctx.ellipse(0, -cover.h / 2 + 4, cover.w / 2 - 8, 15, 0, Math.PI, 0);
    ctx.fill();
    ctx.strokeStyle = 'rgba(80,48,22,.7)';
    ctx.lineWidth = 2;
    for (let x = -cover.w / 2 + 14; x < cover.w / 2; x += 18) {
      ctx.beginPath(); ctx.moveTo(x, -cover.h / 2 + 8); ctx.lineTo(x, cover.h / 2 - 4); ctx.stroke();
    }
    for (const sx of [-cover.w / 2 + 16, cover.w / 2 - 16]) {
      ctx.beginPath();
      ctx.arc(sx, cover.h / 2 + 4, 10, 0, Math.PI * 2);
      ctx.fillStyle = '#5d3c20';
      ctx.fill();
      ctx.strokeStyle = '#2e1d0e';
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = '#3f7d4e';
    const vertical = cover.h > cover.w;
    const count = Math.floor((vertical ? cover.h : cover.w) / 11);
    for (let i = 0; i < count; i += 1) {
      const t = count === 1 ? 0 : i / (count - 1) - 0.5;
      const x = vertical ? Math.sin(i * 2.4) * 5 : t * (cover.w - 14);
      const y = vertical ? t * (cover.h - 14) : Math.cos(i * 2.1) * 4;
      ctx.beginPath();
      ctx.ellipse(x, y, vertical ? 8 : 6, vertical ? 6 : 15, vertical ? 0.5 : 0.25, 0, Math.PI * 2);
      ctx.fillStyle = i % 2 ? '#4c9159' : '#356b42';
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(30,70,40,.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-cover.w / 2, -cover.h / 2, cover.w, cover.h, 8);
    ctx.stroke();
  }
  ctx.restore();
}

function drawWindmill(ctx, sail, time) {
  ctx.save();
  ctx.translate(sail.x, sail.y);
  ctx.beginPath();
  ctx.ellipse(0, 26, 30, 10, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(120,85,45,.3)';
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-17, 28); ctx.lineTo(-9, -34); ctx.lineTo(9, -34); ctx.lineTo(17, 28); ctx.closePath();
  ctx.fillStyle = '#e8dcc2';
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,90,55,.7)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#7a4a2a';
  ctx.beginPath();
  ctx.moveTo(-13, -34); ctx.lineTo(0, -52); ctx.lineTo(13, -34); ctx.closePath();
  ctx.fill();
  ctx.save();
  ctx.translate(0, -40);
  ctx.rotate(sailAngle(sail, time) + Math.PI / 2);
  for (let i = 0; i < 4; i += 1) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 2);
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(7, -58); ctx.lineTo(20, -58); ctx.lineTo(9, 0); ctx.closePath();
    ctx.fillStyle = 'rgba(255,250,238,.95)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,90,55,.8)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.fillStyle = '#5d3c20';
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

function drawWarden(ctx, guard, time) {
  ctx.save();
  ctx.translate(guard.x, guard.y);
  ctx.scale(1.16, 1.16);
  ctx.beginPath();
  ctx.ellipse(0, 17, 15, 6, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(90,60,30,.3)';
  ctx.fill();
  const bob = Math.sin(time * 7 + guard.seed * 3) * 1.6;
  ctx.save();
  ctx.translate(0, bob * 0.4);
  ctx.rotate(guard.facing + Math.PI / 2);
  // Spear.
  ctx.strokeStyle = '#5d3c20';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(13, 12); ctx.lineTo(17, -30); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(17, -40); ctx.lineTo(12, -27); ctx.lineTo(22, -27); ctx.closePath();
  ctx.fillStyle = '#c9d4d8';
  ctx.fill();
  // Body: teal uniform, brass visor band so wardens read against salt.
  ctx.beginPath();
  ctx.moveTo(-12, 16); ctx.quadraticCurveTo(-14, -8, 0, -13); ctx.quadraticCurveTo(14, -8, 12, 16); ctx.closePath();
  ctx.fillStyle = guard.state === 'hunt' ? '#a83226' : '#14606e';
  ctx.fill();
  ctx.strokeStyle = 'rgba(10,40,48,.7)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -15, 10, 0, Math.PI * 2);
  ctx.fillStyle = '#e8b98a';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -17, 10.5, Math.PI * 1.05, Math.PI * 1.95);
  ctx.lineTo(0, -17);
  ctx.closePath();
  ctx.fillStyle = '#0d3d47';
  ctx.fill();
  ctx.fillStyle = GOLD;
  ctx.fillRect(-10, -19, 20, 4);
  ctx.restore();
  ctx.restore();
  // Name tag above the head: who, what state, how suspicious — never over the body.
  const symbol = guard.blind > 0 ? '✦'
    : guard.state === 'hunt' ? '!'
    : guard.state !== 'patrol' || guard.suspicion > 30 ? '?' : '·';
  const pct = guard.suspicion > 0 ? ` ${Math.round(guard.suspicion)}%` : '';
  const tagColor = guard.state === 'hunt' ? '#c22e18' : guard.suspicion > 30 ? '#9a6200' : INK;
  label(ctx, `${guard.name} ${symbol}${pct}`, guard.x, Math.max(28, guard.y - 66), tagColor, 12.5);
  if (guard.line && guard.lineTime > 0) label(ctx, guard.line, guard.x, guard.y - 44, INK, 12.5);
}

function drawPlayer(ctx, game) {
  const p = game.player;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(1.2, 1.2);
  if (p.inShade) {
    ctx.beginPath();
    ctx.arc(0, 2, 24, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(64,224,196,.9)';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([6, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.beginPath();
  ctx.ellipse(0, 18, 15, 6, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(90,40,25,.35)';
  ctx.fill();
  ctx.save();
  ctx.rotate(p.facing + Math.PI / 2);
  const crouch = p.stance === 'sneak' ? 0.82 : 1;
  ctx.scale(1, crouch);
  ctx.beginPath();
  ctx.moveTo(-13, 18); ctx.quadraticCurveTo(-16, -10, 0, -15); ctx.quadraticCurveTo(16, -10, 13, 18);
  ctx.quadraticCurveTo(0, 12, -13, 18);
  ctx.closePath();
  ctx.fillStyle = '#c73e2c';
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,20,12,.75)';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -16, 10, 0, Math.PI * 2);
  ctx.fillStyle = '#f0c297';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -18, 11, Math.PI * 0.95, Math.PI * 2.05);
  ctx.lineTo(0, -18);
  ctx.closePath();
  ctx.fillStyle = '#8e2a1d';
  ctx.fill();
  if (game.hasHeart) {
    ctx.beginPath();
    ctx.moveTo(0, 2); ctx.lineTo(6, 10); ctx.lineTo(0, 17); ctx.lineTo(-6, 10); ctx.closePath();
    ctx.fillStyle = '#14181c';
    ctx.fill();
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
  ctx.restore();
  ctx.restore();
  label(ctx, p.inShade ? 'YOU — IN SHADE' : 'YOU', p.x, p.y - 42, '#8e2a1d', 12.5);
  // Shade countdown: an arc that drains as the sail-shadow turns away,
  // amber once the cover is about to slide off.
  if (p.inShade) {
    const seconds = shadeSecondsLeft(p.x, p.y, game.level.sails, game.time);
    if (seconds !== null) {
      const urgent = seconds < 2.5;
      const frac = Math.max(0.04, Math.min(1, seconds / 5));
      ctx.beginPath();
      ctx.arc(p.x, p.y + 2, 36, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
      ctx.strokeStyle = urgent ? '#f5a420' : 'rgba(20,160,140,.95)';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.lineCap = 'butt';
      label(ctx, `SHADE ${seconds.toFixed(1)}s`, p.x, p.y + 56, urgent ? '#9a6200' : '#0d5c50', 12.5);
    }
  }
}

function drawHeartAndExit(ctx, game) {
  const [hx, hy] = game.level.heart;
  if (!game.hasHeart) {
    ctx.save();
    ctx.translate(hx, hy);
    ctx.beginPath();
    ctx.ellipse(0, 22, 30, 9, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(20,24,28,.28)';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -30); ctx.lineTo(20, 0); ctx.lineTo(0, 30); ctx.lineTo(-20, 0); ctx.closePath();
    ctx.fillStyle = '#14181c';
    ctx.fill();
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -30); ctx.lineTo(0, 30); ctx.moveTo(-20, 0); ctx.lineTo(20, 0);
    ctx.strokeStyle = 'rgba(255,210,62,.55)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();
    label(ctx, 'BLACK SALT HEART', hx, hy - 44, INK, 13);
  }
  const [ex, ey] = game.level.exit;
  ctx.save();
  ctx.translate(ex, ey);
  ctx.fillStyle = '#5d3c20';
  ctx.fillRect(-34, -42, 9, 76);
  ctx.fillRect(25, -42, 9, 76);
  ctx.fillRect(-40, -52, 80, 12);
  ctx.fillStyle = game.hasHeart ? '#2e9e62' : '#8a7a5c';
  ctx.beginPath();
  ctx.roundRect(-30, -38, 60, 68, 5);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.75)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = '900 26px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('➜', 0, 8);
  ctx.textAlign = 'left';
  ctx.restore();
  label(ctx, 'EXIT GATE', ex, ey - 64, game.hasHeart ? '#1d6b40' : INK, 13.5);
}

// Edge-of-field guide arrow: where the current objective lies, and how far.
function drawObjectiveArrow(ctx, game) {
  const target = game.hasHeart ? game.level.exit : game.level.heart;
  const name = game.hasHeart ? 'EXIT' : 'HEART';
  const p = game.player;
  const dx = target[0] - p.x;
  const dy = target[1] - p.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 40) return;
  const bearing = Math.atan2(dy, dx);
  // Walk the ray from the player to the field edge (inset for the marker).
  const inset = 40;
  let t = Infinity;
  if (dx > 0) t = Math.min(t, (VIEW.fieldW - inset - p.x) / dx);
  if (dx < 0) t = Math.min(t, (inset - p.x) / dx);
  if (dy > 0) t = Math.min(t, (VIEW.fieldH - inset - p.y) / dy);
  if (dy < 0) t = Math.min(t, (inset - p.y) / dy);
  let mx = p.x + dx * t;
  let my = p.y + dy * t;
  // If the marker would sit on the target's own label, slide it along the edge.
  if (Math.hypot(mx - target[0], my - target[1]) < 125) {
    if (my <= inset + 2 || my >= VIEW.fieldH - inset - 2) {
      mx += mx > VIEW.fieldW * 0.35 ? -155 : 155;
    } else {
      my += my > VIEW.fieldH * 0.35 ? -120 : 120;
    }
    mx = Math.max(72, Math.min(VIEW.fieldW - 72, mx));
    my = Math.max(30, Math.min(VIEW.fieldH - 30, my));
  }
  const text = `${name} ${Math.round(dist / 16)}m`;
  ctx.font = '900 14px Arial, sans-serif';
  const w = ctx.measureText(text).width + 46;
  ctx.beginPath();
  ctx.roundRect(mx - w / 2, my - 16, w, 32, 9);
  ctx.fillStyle = 'rgba(16,38,46,.92)';
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.save();
  ctx.translate(mx - w / 2 + 17, my);
  ctx.rotate(bearing);
  ctx.beginPath();
  ctx.moveTo(9, 0); ctx.lineTo(-7, -7); ctx.lineTo(-3, 0); ctx.lineTo(-7, 7);
  ctx.closePath();
  ctx.fillStyle = GOLD;
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = PAPER;
  ctx.textAlign = 'center';
  ctx.fillText(text, mx + 13, my + 5);
  ctx.textAlign = 'left';
}

function drawCallout(ctx, game) {
  const c = game.callout;
  if (!c || game.time > c.until) return;
  ctx.font = '900 27px Arial, sans-serif';
  const w = ctx.measureText(c.text).width + 34;
  const bx = Math.max(12, Math.min(VIEW.fieldW - w - 12, c.x - w / 2));
  const by = Math.max(58, c.y - 138);
  ctx.beginPath();
  ctx.roundRect(bx, by, w, 44, 11);
  ctx.fillStyle = INK;
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(c.x, c.y - 34);
  ctx.lineTo(bx + w / 2, by + 44);
  ctx.strokeStyle = 'rgba(16,38,46,.65)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.textAlign = 'center';
  ctx.fillText(c.text, bx + w / 2, by + 31);
  ctx.textAlign = 'left';
}

export function drawField(ctx, game) {
  ctx.save();
  ctx.translate(0, VIEW.top);
  ctx.beginPath();
  ctx.rect(0, 0, VIEW.fieldW, VIEW.fieldH);
  ctx.clip();
  drawGround(ctx, game);
  drawPools(ctx, game);
  drawShadows(ctx, game);
  drawRoutes(ctx, game);
  drawCones(ctx, game);
  // Footprints and noise rings.
  ctx.fillStyle = 'rgba(120,85,45,.5)';
  for (const t of game.trail) {
    ctx.beginPath();
    ctx.ellipse(t.x, t.y, 4, 2.6, 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const ring of game.rings) {
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(16,38,46,${0.45 * (1 - ring.r / ring.max)})`;
    ctx.lineWidth = 2.2;
    ctx.stroke();
  }
  for (const gem of game.treasures) {
    if (gem.taken) continue;
    ctx.save();
    ctx.translate(gem.x, gem.y);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#e86aa0';
    ctx.fillRect(-8, -8, 16, 16);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.strokeRect(-8, -8, 16, 16);
    ctx.restore();
  }
  drawHeartAndExit(ctx, game);
  for (const cover of game.covers) drawCover(ctx, cover);
  for (const sail of game.level.sails) drawWindmill(ctx, sail, game.time);
  for (const shot of game.projectiles) {
    const x = shot.x0 + (shot.x1 - shot.x0) * shot.t;
    const y = shot.y0 + (shot.y1 - shot.y0) * shot.t - Math.sin(shot.t * Math.PI) * 46;
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, Math.PI * 2);
    ctx.fillStyle = '#d8c49a';
    ctx.fill();
    ctx.strokeStyle = '#8a6a3c';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  for (const guard of game.guards) drawWarden(ctx, guard, game.time);
  drawPlayer(ctx, game);
  // Foreground ridge, below feet level only.
  ctx.fillStyle = 'rgba(255,250,238,.92)';
  ctx.strokeStyle = 'rgba(170,125,70,.5)';
  ctx.lineWidth = 1.6;
  for (let x = -10; x < VIEW.fieldW + 30; x += 46) {
    const peak = 16 + ((x * 37) % 19);
    ctx.beginPath();
    ctx.moveTo(x, VIEW.fieldH);
    ctx.lineTo(x + 24, VIEW.fieldH - peak);
    ctx.lineTo(x + 50, VIEW.fieldH);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  drawObjectiveArrow(ctx, game);
  drawCallout(ctx, game);
  // Pan name plate.
  ctx.font = '900 19px Georgia, serif';
  const plate = `Pan ${game.levelIndex + 1} · ${game.level.name}`;
  const pw = ctx.measureText(plate).width + 30;
  ctx.beginPath();
  ctx.roundRect(14, 12, pw, 36, 9);
  ctx.fillStyle = 'rgba(16,38,46,.88)';
  ctx.fill();
  ctx.fillStyle = PAPER;
  ctx.fillText(plate, 29, 37);
  ctx.restore();
}

export function drawOverlay(ctx, game) {
  if (game.banner && game.time < game.banner.until && game.mode === 'play') {
    ctx.font = '700 17px Arial, sans-serif';
    const w = Math.min(920, ctx.measureText(game.banner.text).width + 40);
    ctx.beginPath();
    ctx.roundRect((VIEW.fieldW - w) / 2, VIEW.top + 56, w, 38, 10);
    ctx.fillStyle = 'rgba(16,38,46,.9)';
    ctx.fill();
    ctx.fillStyle = PAPER;
    ctx.textAlign = 'center';
    ctx.fillText(game.banner.text, VIEW.fieldW / 2, VIEW.top + 81, w - 24);
    ctx.textAlign = 'left';
  }
  if (game.mode !== 'clear') return;
  ctx.fillStyle = 'rgba(10,32,40,.55)';
  ctx.fillRect(0, VIEW.top, VIEW.fieldW, VIEW.fieldH);
  const bx = 218;
  const by = 168;
  const bw = 540;
  const bh = 330;
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, 18);
  ctx.fillStyle = '#fdf6e0';
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  ctx.font = '900 34px Georgia, serif';
  ctx.fillText(game.levelIndex >= 5 ? 'THE HEART IS YOURS' : 'PAN CLEARED', bx + bw / 2, by + 58);
  ctx.font = '900 44px Arial, sans-serif';
  ctx.fillStyle = '#1d6b40';
  ctx.fillText(game.lastRating, bx + bw / 2, by + 118);
  ctx.fillStyle = INK;
  ctx.font = '700 19px Arial, sans-serif';
  ctx.fillText(`Time ${game.lastTime}   ·   Spotted ×${game.spotted}   ·   Treasures ${game.treasuresTaken}/${game.treasures.length}`, bx + bw / 2, by + 162);
  for (let i = 0; i < 6; i += 1) {
    const cx = bx + bw / 2 - 125 + i * 50;
    ctx.beginPath();
    ctx.arc(cx, by + 214, 17, 0, Math.PI * 2);
    ctx.fillStyle = i <= game.levelIndex ? '#2e9e62' : 'rgba(16,38,46,.14)';
    ctx.fill();
    ctx.fillStyle = i <= game.levelIndex ? '#fff' : INK;
    ctx.font = '900 15px Arial, sans-serif';
    ctx.fillText(i <= game.levelIndex ? '✓' : String(i + 1), cx, by + 220);
  }
  ctx.fillStyle = INK;
  ctx.font = '700 17px Arial, sans-serif';
  ctx.fillText(game.levelIndex >= 5 ? 'Press R to run the salt works again' : 'Press ENTER for the next pan', bx + bw / 2, by + 282);
  ctx.textAlign = 'left';
}
