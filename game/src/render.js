// ROLE: drawing the salt works — brine pools, sail-shadows, vision cones, wardens, the red cloak.

import { conePolygon } from './vision.js';
import { shadowWedges, sailAngle } from './sailshadow.js';

export const VIEW = { top: 54, fieldW: 976, fieldH: 610, railX: 976, bottom: 664, w: 1280, h: 720 };

const INK = '#17323a';
const TEAL = '#0e4a52';
const PAPER = '#f7ecd2';

function seeded(seed) {
  let s = seed * 2654435761 % 4294967296;
  return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export function drawField(ctx, game) {
  const { level, time } = game;
  ctx.save();
  ctx.translate(0, VIEW.top);
  ctx.beginPath();
  ctx.rect(0, 0, VIEW.fieldW, VIEW.fieldH);
  ctx.clip();

  // White salt ground with pan levees.
  const ground = ctx.createLinearGradient(0, 0, VIEW.fieldW, VIEW.fieldH);
  ground.addColorStop(0, '#f6ead0');
  ground.addColorStop(0.55, '#f1dfba');
  ground.addColorStop(1, '#ecd3a4');
  ctx.fillStyle = ground;
  ctx.fillRect(0, 0, VIEW.fieldW, VIEW.fieldH);
  ctx.strokeStyle = 'rgba(146,104,52,.35)';
  ctx.lineWidth = 5;
  for (const x of [244, 488, 732]) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, VIEW.fieldH); ctx.stroke(); }
  for (const y of [203, 406]) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(VIEW.fieldW, y); ctx.stroke(); }
  const rand = seeded(game.levelIndex + 7);
  ctx.fillStyle = 'rgba(255,255,255,.75)';
  for (let i = 0; i < 420; i += 1) ctx.fillRect(rand() * VIEW.fieldW, rand() * VIEW.fieldH, 2.4, 2.4);
  ctx.fillStyle = 'rgba(170,120,60,.28)';
  for (let i = 0; i < 180; i += 1) ctx.fillRect(rand() * VIEW.fieldW, rand() * VIEW.fieldH, 3, 2);
  // Raked salt rows and small harvest piles, so no pan reads as empty paper.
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
  for (let i = 0; i < 46; i += 1) {
    const x = 24 + rand() * (VIEW.fieldW - 48);
    const y = 24 + rand() * (VIEW.fieldH - 48);
    ctx.beginPath();
    ctx.moveTo(x - 13, y + 7);
    ctx.lineTo(x, y - 10);
    ctx.lineTo(x + 13, y + 7);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255,252,244,.85)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(170,125,70,.45)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  // Brine pools: pink, bright, and loud to wade through.
  for (const p of level.pools) {
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, Math.PI * 2);
    const brine = ctx.createRadialGradient(p.x - 20, p.y - 12, 8, p.x, p.y, p.rx);
    brine.addColorStop(0, '#ffd3dd');
    brine.addColorStop(0.6, '#f49bb4');
    brine.addColorStop(1, '#dd6f92');
    ctx.fillStyle = brine;
    ctx.fill();
    ctx.strokeStyle = '#fff6e8';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.65)';
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.rx * (0.35 + i * 0.2), p.ry * (0.35 + i * 0.2), 0, 0.4 + i, 2.4 + i);
      ctx.stroke();
    }
  }

  // Turning sail-shadows: the only shade at noon.
  for (const sail of level.sails) {
    for (const wedge of shadowWedges(sail, time)) {
      ctx.beginPath();
      ctx.moveTo(sail.x, sail.y);
      ctx.arc(sail.x, sail.y, wedge.len, wedge.angle - wedge.spread / 2, wedge.angle + wedge.spread / 2);
      ctx.closePath();
      ctx.fillStyle = 'rgba(8,56,66,.60)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(8,48,58,.75)';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
  }

  // Patrol routes, dotted, so a route can be learned.
  ctx.strokeStyle = 'rgba(23,50,58,.5)';
  ctx.lineWidth = 2;
  ctx.setLineDash([2, 8]);
  for (const guard of game.guards) {
    ctx.beginPath();
    guard.route.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Vision cones, clipped by cover.
  for (const guard of game.guards) {
    const poly = conePolygon(guard, game.covers);
    ctx.beginPath();
    poly.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath();
    const hot = guard.state === 'hunt' || guard.suspicion > 70;
    ctx.fillStyle = guard.blind > 0 ? 'rgba(120,140,150,.18)' : hot ? 'rgba(232,72,44,.48)' : 'rgba(245,164,32,.47)';
    ctx.fill();
    ctx.strokeStyle = hot ? 'rgba(190,40,20,.8)' : 'rgba(190,110,10,.75)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Noise rings and footprints in the salt.
  for (const ring of game.rings) {
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(23,50,58,${0.45 * (1 - ring.r / ring.max)})`;
    ctx.lineWidth = 2.4;
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(120,80,40,.4)';
  for (const step of game.trail) ctx.beginPath(), ctx.arc(step.x, step.y, 3, 0, Math.PI * 2), ctx.fill();

  drawTreasures(ctx, game);
  drawHeartAndGate(ctx, game);
  for (const cover of game.covers) drawCover(ctx, cover);
  for (const sail of level.sails) drawWindmill(ctx, sail, time);
  for (const shot of game.projectiles) drawPouch(ctx, shot);
  for (const guard of game.guards) drawWarden(ctx, guard, time);
  drawPlayer(ctx, game);
  drawCallouts(ctx, game);

  // Foreground salt ridge and brine channels: a near layer so the pan has depth.
  ctx.strokeStyle = 'rgba(90,160,175,.55)';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(0, 566);
  ctx.bezierCurveTo(260, 530, 520, 592, VIEW.fieldW, 548);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(120, 0);
  ctx.bezierCurveTo(180, 190, 90, 380, 170, VIEW.fieldH);
  ctx.stroke();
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

  // Pan name plate.
  ctx.fillStyle = 'rgba(14,44,52,.88)';
  roundRect(ctx, 14, 12, 252, 40, 8);
  ctx.fill();
  ctx.fillStyle = PAPER;
  ctx.font = '700 19px Georgia, serif';
  ctx.fillText(`${game.levelIndex + 1}. ${level.name}`, 28, 32);
  ctx.font = '12px Georgia, serif';
  ctx.fillStyle = '#ffd98a';
  ctx.fillText(level.sub, 28, 47);

  ctx.restore();
}

function drawCover(ctx, cover) {
  ctx.save();
  ctx.translate(cover.x, cover.y);
  if (cover.kind === 'mound') {
    ctx.beginPath();
    ctx.ellipse(4, 8, cover.r, cover.r * 0.72, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(90,60,30,.28)';
    ctx.fill();
    const cone = ctx.createRadialGradient(-cover.r * 0.3, -cover.r * 0.4, 4, 0, 0, cover.r);
    cone.addColorStop(0, '#ffffff');
    cone.addColorStop(0.7, '#f3e3c2');
    cone.addColorStop(1, '#d9b87e');
    ctx.beginPath();
    ctx.arc(0, 0, cover.r, 0, Math.PI * 2);
    ctx.fillStyle = cone;
    ctx.fill();
    ctx.strokeStyle = 'rgba(146,104,52,.65)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, cover.r * 0.45, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(146,104,52,.4)';
    ctx.stroke();
  } else if (cover.kind === 'reed') {
    ctx.fillStyle = 'rgba(90,60,30,.25)';
    ctx.fillRect(-cover.w / 2 + 4, -cover.h / 2 + 7, cover.w, cover.h);
    ctx.fillStyle = '#3f7a4a';
    roundRect(ctx, -cover.w / 2, -cover.h / 2, cover.w, cover.h, 9);
    ctx.fill();
    ctx.strokeStyle = '#26502f';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.strokeStyle = '#79b06a';
    ctx.lineWidth = 2;
    for (let x = -cover.w / 2 + 7; x < cover.w / 2 - 4; x += 9) {
      ctx.beginPath(); ctx.moveTo(x, cover.h / 2 - 3); ctx.lineTo(x + 3, -cover.h / 2 + 3); ctx.stroke();
    }
  } else {
    ctx.fillStyle = 'rgba(90,60,30,.3)';
    roundRect(ctx, -cover.w / 2 + 5, -cover.h / 2 + 8, cover.w, cover.h, 7);
    ctx.fill();
    ctx.fillStyle = '#8a5a33';
    roundRect(ctx, -cover.w / 2, -cover.h / 2, cover.w, cover.h, 7);
    ctx.fill();
    ctx.strokeStyle = '#5d3a1e';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#f7ecd2';
    for (const dx of [-24, 0, 24]) {
      ctx.beginPath();
      ctx.ellipse(dx, -3, 15, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(146,104,52,.6)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    ctx.fillStyle = '#4a2f18';
    for (const dx of [-cover.w / 2 + 10, cover.w / 2 - 10]) {
      ctx.beginPath(); ctx.arc(dx, cover.h / 2, 8, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

function drawWindmill(ctx, sail, time) {
  ctx.save();
  ctx.translate(sail.x, sail.y);
  ctx.beginPath();
  ctx.arc(3, 6, 27, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(90,60,30,.3)';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.fillStyle = '#e8dcc0';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 17, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(146,104,52,.7)';
  ctx.lineWidth = 2;
  ctx.stroke();
  const angle = sailAngle(sail, time);
  ctx.rotate(angle);
  for (let i = 0; i < 4; i += 1) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 2);
    ctx.fillStyle = '#fff8ea';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(8, -5);
    ctx.lineTo(58, -13);
    ctx.lineTo(58, 7);
    ctx.lineTo(8, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.fillStyle = '#c73e2c';
  ctx.fill();
  ctx.restore();
}

function drawTreasures(ctx, game) {
  for (const gem of game.treasures) {
    if (gem.taken) continue;
    ctx.save();
    ctx.translate(gem.x, gem.y);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#2ea8a0';
    ctx.strokeStyle = '#0e4a52';
    ctx.lineWidth = 2;
    ctx.fillRect(-8, -8, 16, 16);
    ctx.strokeRect(-8, -8, 16, 16);
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    ctx.fillRect(-8, -8, 7, 7);
    ctx.restore();
  }
}

function drawHeartAndGate(ctx, game) {
  const [hx, hy] = game.level.heart;
  if (!game.hasHeart) {
    const pulse = 1 + Math.sin(game.time * 3.2) * 0.1;
    ctx.save();
    ctx.translate(hx, hy);
    ctx.scale(pulse, pulse);
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(17, 0);
    ctx.lineTo(0, 26);
    ctx.lineTo(-17, 0);
    ctx.closePath();
    ctx.fillStyle = '#1b1f2a';
    ctx.fill();
    ctx.strokeStyle = '#ffd98a';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -24); ctx.lineTo(0, 26);
    ctx.strokeStyle = 'rgba(255,217,138,.55)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
    label(ctx, 'BLACK SALT HEART', hx, hy - 40, '#1b1f2a', '#ffd98a');
  }
  const [ex, ey] = game.level.exit;
  ctx.save();
  ctx.translate(ex, ey);
  ctx.fillStyle = game.hasHeart ? '#1d7a4f' : '#8c3b2e';
  roundRect(ctx, -34, -30, 68, 60, 8);
  ctx.fill();
  ctx.strokeStyle = '#fff6e8';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,246,232,.8)';
  ctx.lineWidth = 3;
  for (const dx of [-18, 0, 18]) { ctx.beginPath(); ctx.moveTo(dx, -26); ctx.lineTo(dx, 26); ctx.stroke(); }
  ctx.restore();
  label(ctx, game.hasHeart ? 'EXIT — GO' : 'EXIT GATE', ex, ey - 46, game.hasHeart ? '#14532d' : '#5d241b', '#fff6e8');
}

function label(ctx, text, x, y, bg, fg) {
  ctx.font = '700 13px Arial, sans-serif';
  const w = ctx.measureText(text).width + 18;
  ctx.fillStyle = bg;
  roundRect(ctx, x - w / 2, y - 13, w, 24, 6);
  ctx.fill();
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.fillText(text, x, y + 4);
  ctx.textAlign = 'left';
}

function drawWarden(ctx, guard, time) {
  ctx.save();
  ctx.translate(guard.x, guard.y);
  ctx.scale(1.16, 1.16);
  ctx.beginPath();
  ctx.ellipse(3, 12, 19, 9, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(60,40,20,.32)';
  ctx.fill();
  ctx.rotate(guard.facing);
  // Spear first, so it never covers the body.
  ctx.strokeStyle = '#5d3a1e';
  ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(6, 13); ctx.lineTo(34, 19); ctx.stroke();
  ctx.fillStyle = '#d9dee2';
  ctx.beginPath(); ctx.moveTo(34, 19); ctx.lineTo(44, 21); ctx.lineTo(35, 25); ctx.closePath(); ctx.fill();
  // Teal uniform with a pale glare visor.
  ctx.beginPath();
  ctx.arc(0, 0, 18, 0, Math.PI * 2);
  ctx.fillStyle = guard.state === 'hunt' ? '#a83226' : TEAL;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 11.5, 0, Math.PI * 2);
  ctx.fillStyle = '#e8b98a';
  ctx.fill();
  ctx.fillStyle = '#f4d35e';
  ctx.beginPath();
  ctx.arc(5, 0, 8.5, -1.05, 1.05);
  ctx.lineTo(5, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.restore();

  // State badge, offset clear of the body.
  if (guard.blind > 0 || guard.suspicion > 8) {
    const bx = guard.x + 24;
    const by = guard.y - 30;
    ctx.beginPath();
    ctx.arc(bx, by, 13, 0, Math.PI * 2);
    ctx.fillStyle = guard.blind > 0 ? '#7d8b96' : guard.suspicion > 70 ? '#d93a22' : '#f4a91f';
    ctx.fill();
    ctx.strokeStyle = '#fff6e8';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = '900 16px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(guard.blind > 0 ? '×' : guard.suspicion > 70 ? '!' : '?', bx, by + 6);
    ctx.textAlign = 'left';
  }
  if (guard.lineTime > 0 && guard.line) {
    label(ctx, guard.line, guard.x, guard.y - 52, 'rgba(255,250,238,.95)', INK);
  }
  void time;
}

function drawPlayer(ctx, game) {
  const p = game.player;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(1.2, 1.2);
  ctx.beginPath();
  ctx.ellipse(3, 13, 20, 9, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(60,40,20,.34)';
  ctx.fill();
  if (p.inShade) {
    ctx.beginPath();
    ctx.arc(0, 0, 27, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(20,180,170,.9)';
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 6]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.rotate(p.facing);
  const crouch = p.stance === 'sneak' ? 0.88 : 1;
  ctx.scale(1, crouch);
  // Red cloak, hood, and a salt-white scarf: readable at thumbnail size.
  ctx.beginPath();
  ctx.moveTo(19, 0);
  ctx.quadraticCurveTo(8, -19, -14, -15);
  ctx.quadraticCurveTo(-24, 0, -14, 15);
  ctx.quadraticCurveTo(8, 19, 19, 0);
  ctx.fillStyle = '#c73e2c';
  ctx.fill();
  ctx.strokeStyle = '#6e1d12';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(5, 0, 11, 0, Math.PI * 2);
  ctx.fillStyle = '#8f2718';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(8, 0, 7.2, 0, Math.PI * 2);
  ctx.fillStyle = '#f0c49a';
  ctx.fill();
  ctx.strokeStyle = '#fff6e8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-4, -9);
  ctx.quadraticCurveTo(-16, -4, -21, 5);
  ctx.stroke();
  ctx.restore();
  label(ctx, p.inShade ? 'YOU — IN SHADE' : 'YOU', p.x, p.y - 40, p.inShade ? '#0e4a52' : '#6e1d12', '#fff6e8');
}

function drawPouch(ctx, shot) {
  const t = shot.t;
  const x = shot.x0 + (shot.x1 - shot.x0) * t;
  const y = shot.y0 + (shot.y1 - shot.y0) * t - Math.sin(t * Math.PI) * 46;
  ctx.beginPath();
  ctx.arc(x, y, 8, 0, Math.PI * 2);
  ctx.fillStyle = '#f7ecd2';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.stroke();
}

function drawCallouts(ctx, game) {
  if (!game.callout || game.time > game.callout.until) return;
  const { text, x, y } = game.callout;
  ctx.font = '900 25px Arial, sans-serif';
  const w = ctx.measureText(text).width + 34;
  const bx = Math.max(12, Math.min(VIEW.fieldW - w - 12, x - w / 2));
  const by = Math.max(58, y - 138);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(x, y - 34);
  ctx.lineTo(bx + w / 2, by + 42);
  ctx.stroke();
  ctx.fillStyle = '#ffd23e';
  roundRect(ctx, bx, by, w, 42, 9);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.fillText(text, bx + w / 2, by + 30);
  ctx.textAlign = 'left';
}

export function drawOverlay(ctx, game) {
  if (game.mode === 'clear') {
    ctx.fillStyle = 'rgba(10,36,44,.72)';
    ctx.fillRect(0, VIEW.top, VIEW.fieldW, VIEW.fieldH);
    ctx.fillStyle = '#fdf6e3';
    roundRect(ctx, 218, 150, 540, 400, 16);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    ctx.font = '900 40px Georgia, serif';
    ctx.fillText(game.levelIndex >= 5 ? 'THE GLARE IS YOURS' : 'PAN CLEARED', 488, 216);
    ctx.font = '700 21px Arial, sans-serif';
    ctx.fillStyle = '#a83226';
    ctx.fillText(`Ghost rating ${game.lastRating}`, 488, 256);
    ctx.fillStyle = INK;
    ctx.font = '19px Arial, sans-serif';
    ctx.fillText(`Time ${game.lastTime}   ·   Spotted ${game.spotted}   ·   Salt treasures ${game.treasuresTaken}/${game.treasures.length}`, 488, 298);
    for (let i = 0; i < 6; i += 1) {
      const x = 318 + i * 68;
      ctx.beginPath();
      ctx.arc(x, 368, 25, 0, Math.PI * 2);
      ctx.fillStyle = i <= game.levelIndex ? '#1d7a4f' : '#e4d6b8';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.fillStyle = i <= game.levelIndex ? '#fff' : INK;
      ctx.font = '900 20px Arial, sans-serif';
      ctx.fillText(i <= game.levelIndex ? '✓' : String(i + 1), x, 376);
    }
    ctx.font = '16px Arial, sans-serif';
    ctx.fillStyle = '#40565e';
    ctx.fillText('Six pans · twenty-seven wardens · fourteen turning sail-shadows', 488, 436);
    ctx.font = '700 19px Arial, sans-serif';
    ctx.fillStyle = INK;
    ctx.fillText(game.levelIndex >= 5 ? 'Press R to run the salt works again' : 'Press ENTER for the next pan', 488, 492);
    ctx.textAlign = 'left';
  }
  if (game.banner && game.time < game.banner.until) {
    ctx.fillStyle = 'rgba(14,44,52,.92)';
    roundRect(ctx, 238, 92, 500, 58, 10);
    ctx.fill();
    ctx.fillStyle = '#ffd98a';
    ctx.font = '700 20px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(game.banner.text, 488, 128);
    ctx.textAlign = 'left';
  }
}
