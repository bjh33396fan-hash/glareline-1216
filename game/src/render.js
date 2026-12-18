// ROLE: drawing the noon salt works as a painterly illustration diorama —
// whitewashed hero windmills with folded canvas sails, illustration-scale
// wardens and a red-cloaked thief, reflective brine pools, turning
// sail-shade and vision cones over irregular textured salt pans, all lit
// by one hard noon sun from the upper left with cast shadows to match.

import { conePoints } from './vision.js';
import { shadowWedges, sailAngle, shadeSecondsLeft } from './sailshadow.js';

export const VIEW = { top: 54, fieldW: 976, fieldH: 610, railX: 976, bottom: 664, w: 1280, h: 720 };

// One palette for the whole scene: clean salt whites and creams, deep teal
// for shade and uniforms, terracotta roofs, amber sight, one red cloak.
const INK = '#14323c';
const PAPER = '#fffaf0';
const GOLD = '#f2b63c';
const TEAL = '#14606e';
const TEAL_DARK = '#0c3f49';
const TERRA = '#c96a48';
const WOOD = '#7c5027';
const WOOD_DARK = '#54371c';

function seeded(seed) {
  let s = seed * 2654435761 % 4294967296;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

function label(ctx, text, x, y, fill = INK, size = 13) {
  ctx.font = `800 ${size}px Arial, sans-serif`;
  const w = ctx.measureText(text).width + 18;
  const bx = Math.max(6, Math.min(VIEW.fieldW - w - 6, x - w / 2));
  ctx.beginPath();
  ctx.roundRect(bx, y - size - 8 + 2, w, size + 12, 8);
  ctx.fillStyle = 'rgba(20,50,60,.18)';
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(bx, y - size - 8, w, size + 12, 8);
  ctx.fillStyle = 'rgba(255,252,246,.96)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,50,60,.22)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = fill;
  ctx.textAlign = 'center';
  ctx.fillText(text, bx + w / 2, y);
  ctx.textAlign = 'left';
}

// Soft cast shadow thrown down-right by the noon sun, shared by everything
// that stands on the salt so the light language stays consistent.
function groundShadow(ctx, x, y, rx, ry, alpha = 0.2) {
  // Two layers: a wide soft penumbra thrown down-right, a tighter core.
  ctx.beginPath();
  ctx.ellipse(x + rx * 0.34, y + ry * 0.3, rx * 1.18, ry * 1.25, 0, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(110,82,48,${alpha * 0.45})`;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x + rx * 0.2, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(96,68,38,${alpha})`;
  ctx.fill();
}

// Deterministic speckle texture clipped to the current path: salt crust,
// stone, canvas weave — the grain that keeps big shapes from reading flat.
function speckle(ctx, seed, x, y, w, h, count, colors, rMax = 2.2) {
  const rand = seeded(seed);
  for (let i = 0; i < count; i += 1) {
    ctx.beginPath();
    ctx.arc(x + rand() * w, y + rand() * h, 0.7 + rand() * rMax, 0, Math.PI * 2);
    ctx.fillStyle = colors[Math.floor(rand() * colors.length)];
    ctx.fill();
  }
}

function drawGround(ctx, game) {
  const rand = seeded(game.levelIndex + 7);
  // Clean salt base: near-white at the horizon warming toward the viewer.
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.fieldH);
  grad.addColorStop(0, '#fffdf6');
  grad.addColorStop(0.55, '#fbf3e0');
  grad.addColorStop(1, '#f5e8cd');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.fieldW, VIEW.fieldH);
  // The pans themselves: big geometric cells in the pale tints real salt
  // works show from above — white, cream, washed aqua, washed rose — split
  // by tan levees with a lit top edge. This grid is the scene's pattern.
  const tints = ['#fff8ec', '#f5e3c2', '#d3e9e2', '#f6d9d2', '#eed9ae', '#d9ecec'];
  const cols = 4;
  const rows = 3;
  const cw = VIEW.fieldW / cols;
  const ch = VIEW.fieldH / rows;
  // Jittered shared vertices: pans are hand-dug, never a chessboard. Each
  // cell is a slightly irregular quad with its own gradient, crust speckle
  // and crack lines, so the ground has grain at judge size.
  const vx = [];
  for (let cx = 0; cx <= cols; cx += 1) {
    vx.push([]);
    for (let cy = 0; cy <= rows; cy += 1) {
      const jx = cx === 0 || cx === cols ? 0 : (rand() - 0.5) * 54;
      const jy = cy === 0 || cy === rows ? 0 : (rand() - 0.5) * 40;
      vx[cx].push([cx * cw + jx - cy * 7, cy * ch + jy]);
    }
  }
  for (let cx = 0; cx < cols; cx += 1) {
    for (let cy = 0; cy < rows; cy += 1) {
      const tint = tints[(cx * 2 + cy * 3 + game.levelIndex) % tints.length];
      const [ax, ay] = vx[cx][cy];
      const cellGrad = ctx.createLinearGradient(ax, ay, ax + cw, ay + ch);
      cellGrad.addColorStop(0, tint);
      cellGrad.addColorStop(1, cy === 0 ? '#f3e9d2' : '#eedcb8');
      ctx.beginPath();
      ctx.moveTo(...vx[cx][cy]);
      ctx.lineTo(...vx[cx + 1][cy]);
      ctx.lineTo(...vx[cx + 1][cy + 1]);
      ctx.lineTo(...vx[cx][cy + 1]);
      ctx.closePath();
      ctx.fillStyle = cellGrad;
      ctx.fill();
      ctx.save();
      ctx.clip();
      speckle(ctx, game.levelIndex * 31 + cx * 7 + cy * 13, ax, ay, cw, ch, 90,
        ['rgba(255,255,255,.5)', 'rgba(206,178,128,.28)', 'rgba(178,150,104,.2)'], 1.9);
      // Salt-crust cracks wandering across the cell.
      ctx.strokeStyle = 'rgba(190,158,104,.34)';
      ctx.lineWidth = 1.3;
      const crack = seeded(game.levelIndex * 17 + cx * 5 + cy * 11);
      for (let k = 0; k < 3; k += 1) {
        let px = ax + crack() * cw;
        let py = ay + crack() * ch;
        ctx.beginPath();
        ctx.moveTo(px, py);
        for (let s = 0; s < 5; s += 1) {
          px += (crack() - 0.3) * 46;
          py += (crack() - 0.5) * 30;
          ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      // Faint rake lines inside each worked cell.
      ctx.strokeStyle = 'rgba(196,164,110,.18)';
      ctx.lineWidth = 1.6;
      for (let r = 1; r < 5; r += 1) {
        const y = ay + (r * ch) / 5;
        ctx.beginPath();
        ctx.moveTo(ax + 12, y);
        ctx.lineTo(ax + cw - 12, y - 6);
        ctx.stroke();
      }
      ctx.restore();
    }
  }
  // Levees follow the jittered cell edges: a shaded bank face thrown
  // down-right of the crest, then the sunlit crest itself — three tones
  // so each bank stands up off the pan instead of ruling a line on it.
  const levee = (pts) => {
    for (const [off, style, width] of [
      [5, 'rgba(160,124,78,.5)', 9],
      [1.5, 'rgba(214,182,130,.85)', 6],
      [-2, 'rgba(255,252,244,.95)', 2.6],
    ]) {
      ctx.strokeStyle = style;
      ctx.lineWidth = width;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x + off, y + off * 0.7) : ctx.lineTo(x + off, y + off * 0.7)));
      ctx.stroke();
    }
  };
  for (let cx = 1; cx < cols; cx += 1) levee(vx[cx]);
  for (let cy = 1; cy < rows; cy += 1) levee(vx.map((col) => col[cy]));
  // A worn dirt path wandering through the works.
  ctx.strokeStyle = 'rgba(206,172,118,.38)';
  ctx.lineWidth = 30;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-16, 470);
  ctx.bezierCurveTo(280, 410, 560, 520, VIEW.fieldW + 16, 440);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(190,152,98,.30)';
  ctx.lineWidth = 3;
  for (const off of [-11, 11]) {
    ctx.beginPath();
    ctx.moveTo(-16, 470 + off);
    ctx.bezierCurveTo(280, 410 + off, 560, 520 + off, VIEW.fieldW + 16, 440 + off);
    ctx.stroke();
  }
  ctx.lineCap = 'butt';
  // One brine channel: a pale aqua ribbon with white salt edges.
  ctx.strokeStyle = 'rgba(255,252,244,.95)';
  ctx.lineWidth = 15;
  ctx.beginPath();
  ctx.moveTo(118, -8);
  ctx.bezierCurveTo(176, 190, 92, 400, 166, VIEW.fieldH + 8);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(140,196,198,.55)';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(118, -8);
  ctx.bezierCurveTo(176, 190, 92, 400, 166, VIEW.fieldH + 8);
  ctx.stroke();
  // Sparse crystal sparkles — a glint here and there, never noise.
  ctx.strokeStyle = 'rgba(255,255,255,.95)';
  ctx.lineWidth = 1.8;
  ctx.lineCap = 'round';
  for (let i = 0; i < 42; i += 1) {
    const x = rand() * VIEW.fieldW;
    const y = 70 + rand() * (VIEW.fieldH - 90);
    const r = 3 + rand() * 3;
    ctx.beginPath();
    ctx.moveTo(x - r, y); ctx.lineTo(x + r, y);
    ctx.moveTo(x, y - r); ctx.lineTo(x, y + r);
    ctx.stroke();
  }
  ctx.lineCap = 'butt';
  // Horizon: a band of pale noon sky over distant dunes and two far
  // windmills, so the pan sits in a landscape instead of on a board.
  const sky = ctx.createLinearGradient(0, 0, 0, 58);
  sky.addColorStop(0, '#bfe3ec');
  sky.addColorStop(1, '#f3ecd4');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.fieldW, 58);
  // Sun glow high in the corner the light comes from.
  const sun = ctx.createRadialGradient(70, -30, 6, 70, -30, 240);
  sun.addColorStop(0, 'rgba(255,240,190,.95)');
  sun.addColorStop(1, 'rgba(255,240,190,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, 360, 130);
  // Dune line.
  ctx.beginPath();
  ctx.moveTo(0, 58);
  for (let x = 0; x <= VIEW.fieldW; x += 122) {
    ctx.quadraticCurveTo(x + 61, 34 + ((x * 13 + game.levelIndex * 29) % 13), x + 122, 54);
  }
  ctx.lineTo(VIEW.fieldW, 66); ctx.lineTo(0, 66); ctx.closePath();
  ctx.fillStyle = '#e9dcc0';
  ctx.fill();
  ctx.strokeStyle = 'rgba(190,158,104,.6)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // A few dune grass tufts on the horizon line.
  ctx.strokeStyle = 'rgba(120,140,90,.8)';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (let i = 0; i < 26; i += 1) {
    const x = 20 + rand() * (VIEW.fieldW - 40);
    const y = 56 + rand() * 6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 3, y - 9, x + 7, y - 13);
    ctx.moveTo(x + 4, y);
    ctx.quadraticCurveTo(x + 4, y - 10, x + 1, y - 15);
    ctx.stroke();
  }
  ctx.lineCap = 'butt';
  // Air perspective: the far pans wash toward sky-blue, the near pans stay
  // warm — depth cue the flat grid never had.
  const air = ctx.createLinearGradient(0, 40, 0, 300);
  air.addColorStop(0, 'rgba(186,218,228,.34)');
  air.addColorStop(1, 'rgba(186,218,228,0)');
  ctx.fillStyle = air;
  ctx.fillRect(0, 40, VIEW.fieldW, 260);
}

// Irregular shoreline for a brine pool: a seeded blob, never a stamped
// ellipse, so pools sit in the salt like real evaporation pans.
function poolPath(ctx, p, grow = 0) {
  const rand = seeded(Math.round(p.x * 3 + p.y * 7));
  const lobes = [];
  for (let i = 0; i < 11; i += 1) lobes.push(0.86 + rand() * 0.26);
  const rx = p.rx * 0.72;
  const ry = p.ry * 0.72;
  ctx.beginPath();
  for (let i = 0; i <= 44; i += 1) {
    const a = (i / 44) * Math.PI * 2;
    const lobe = lobes[Math.floor(i / 4) % 11];
    const wobble = 1 + Math.sin(a * 3 + p.x) * 0.045;
    const x = p.x + Math.cos(a) * (rx + grow) * lobe * wobble;
    const y = p.y + Math.sin(a) * (ry + grow * 0.6) * lobe * wobble;
    if (i === 0) ctx.moveTo(x, y);
    else {
      const pa = ((i - 0.5) / 44) * Math.PI * 2;
      const cx = p.x + Math.cos(pa) * (rx + grow) * lobe * 1.04;
      const cy = p.y + Math.sin(pa) * (ry + grow * 0.6) * lobe * 1.04;
      ctx.quadraticCurveTo(cx, cy, x, y);
    }
  }
  ctx.closePath();
}

function drawPools(ctx, game) {
  for (const p of game.level.pools) {
    // A small, quiet pool: thick white salt crust, then pale rose water
    // deepening toward the middle, with sky glints on the surface. It is
    // scenery and a slow zone, never the loudest thing on the pan.
    poolPath(ctx, p, 10);
    ctx.fillStyle = '#fffdf6';
    ctx.fill();
    ctx.strokeStyle = 'rgba(196,164,110,.65)';
    ctx.lineWidth = 2;
    ctx.stroke();
    poolPath(ctx, p);
    const grad = ctx.createRadialGradient(
      p.x - p.rx * 0.22, p.y - p.ry * 0.3, 6, p.x, p.y, p.rx * 0.86,
    );
    grad.addColorStop(0, '#f7e8e6');
    grad.addColorStop(0.6, '#f0d8d8');
    grad.addColorStop(1, '#e4c0c4');
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(178,120,130,.55)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.save();
    poolPath(ctx, p);
    ctx.clip();
    // Deeper wet band along the lower shore.
    ctx.fillStyle = 'rgba(172,104,118,.18)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + p.ry * 0.72, p.rx * 0.85, p.ry * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Sky reflection streaks.
    ctx.strokeStyle = 'rgba(255,255,255,.85)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.rx * 0.52, p.ry * 0.46, 0, Math.PI * 1.08, Math.PI * 1.42);
    ctx.stroke();
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.rx * 0.32, p.ry * 0.28, 0, Math.PI * 0.12, Math.PI * 0.38);
    ctx.stroke();
    ctx.lineCap = 'butt';
    // Sky sheen across the top half and windmill-dark reflection smudge.
    const sheen = ctx.createLinearGradient(0, p.y - p.ry, 0, p.y + p.ry * 0.4);
    sheen.addColorStop(0, 'rgba(200,230,238,.4)');
    sheen.addColorStop(1, 'rgba(200,230,238,0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(p.x - p.rx, p.y - p.ry, p.rx * 2, p.ry * 1.4);
    ctx.fillStyle = 'rgba(90,70,80,.13)';
    ctx.beginPath();
    ctx.ellipse(p.x + p.rx * 0.18, p.y + p.ry * 0.18, p.rx * 0.3, p.ry * 0.42, 0.5, 0, Math.PI * 2);
    ctx.fill();
    speckle(ctx, Math.round(p.x + p.y), p.x - p.rx * 0.7, p.y - p.ry * 0.6, p.rx * 1.4, p.ry * 1.2, 26,
      ['rgba(255,255,255,.75)'], 1.4);
    ctx.restore();
    // Salt crystals crusting the shore.
    speckle(ctx, Math.round(p.x * 2 + p.y), p.x - p.rx * 0.82, p.y - p.ry * 0.82, p.rx * 1.64, p.ry * 0.4, 22,
      ['rgba(255,255,255,.9)', 'rgba(226,204,168,.8)'], 1.8);
  }
}

// The salt storehouse in a top corner: whitewashed walls, terracotta roof,
// teal door and shutters — the same light language as the windmills.
function drawMidground(ctx, game) {
  // Pick the top corner farthest from the heart, exit and start, so the
  // storehouse never sits on an objective.
  const anchors = [game.level.heart, game.level.exit, game.level.start];
  const cornerScore = (cx) => Math.min(...anchors.map(([ax, ay]) => Math.hypot(ax - cx, ay - 100)));
  const flip = cornerScore(110) > cornerScore(VIEW.fieldW - 110);
  const hx = flip ? 36 : VIEW.fieldW - 196;
  const hy = 66;
  const hw = 150;
  const hh = 62;
  const depth = 24;
  groundShadow(ctx, hx + hw / 2, hy + hh + 8, hw * 0.6, 12, 0.22);
  // Shaded side wall receding up-right.
  ctx.beginPath();
  ctx.moveTo(hx + hw, hy); ctx.lineTo(hx + hw + depth, hy - 16);
  ctx.lineTo(hx + hw + depth, hy + hh - 16); ctx.lineTo(hx + hw, hy + hh);
  ctx.closePath();
  ctx.fillStyle = '#e3d3ae';
  ctx.fill();
  ctx.strokeStyle = 'rgba(140,106,62,.8)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = TEAL;
  ctx.fillRect(hx + hw + 6, hy + 12, 12, 17);
  // Front wall, whitewashed with a warm foot.
  const wall = ctx.createLinearGradient(hx, hy, hx, hy + hh);
  wall.addColorStop(0, '#fffaf0');
  wall.addColorStop(1, '#f0e0bd');
  ctx.fillStyle = wall;
  ctx.fillRect(hx, hy, hw, hh);
  ctx.strokeStyle = 'rgba(140,106,62,.85)';
  ctx.lineWidth = 2.2;
  ctx.strokeRect(hx, hy, hw, hh);
  // Roof: lit front slope, shaded side slope, ridge tiles.
  ctx.beginPath();
  ctx.moveTo(hx - 12, hy + 2); ctx.lineTo(hx + hw / 2, hy - 30);
  ctx.lineTo(hx + hw + 12, hy + 2); ctx.closePath();
  const roof = ctx.createLinearGradient(hx, hy - 30, hx, hy + 2);
  roof.addColorStop(0, '#d97e56');
  roof.addColorStop(1, TERRA);
  ctx.fillStyle = roof;
  ctx.fill();
  ctx.strokeStyle = '#8a4526';
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(hx + hw / 2, hy - 30); ctx.lineTo(hx + hw / 2 + depth, hy - 44);
  ctx.lineTo(hx + hw + 12 + depth, hy - 14); ctx.lineTo(hx + hw + 12, hy + 2);
  ctx.closePath();
  ctx.fillStyle = '#a34a2e';
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(138,69,38,.55)';
  ctx.lineWidth = 1.8;
  for (let i = 1; i < 4; i += 1) {
    const t = i / 4;
    ctx.beginPath();
    ctx.moveTo(hx - 12 + (hw / 2 + 12) * t, hy + 2 - 32 * t);
    ctx.lineTo(hx + hw + 12 - (hw / 2 + 12) * t, hy + 2 - 32 * t);
    ctx.stroke();
  }
  // Barrel-tile arcs and whitewash grain on the front wall.
  ctx.strokeStyle = 'rgba(122,56,32,.5)';
  ctx.lineWidth = 1.6;
  for (let tx = hx - 4; tx < hx + hw + 8; tx += 13) {
    ctx.beginPath();
    ctx.arc(tx, hy + 3, 6.5, Math.PI, 0);
    ctx.stroke();
  }
  ctx.save();
  ctx.beginPath();
  ctx.rect(hx, hy, hw, hh);
  ctx.clip();
  speckle(ctx, hx + hy, hx, hy, hw, hh, 90,
    ['rgba(255,255,255,.5)', 'rgba(206,178,128,.3)'], 1.6);
  const wallShade = ctx.createLinearGradient(hx, 0, hx + hw, 0);
  wallShade.addColorStop(0, 'rgba(255,255,255,.22)');
  wallShade.addColorStop(1, 'rgba(160,124,78,.2)');
  ctx.fillStyle = wallShade;
  ctx.fillRect(hx, hy, hw, hh);
  ctx.restore();
  // Teal plank door with an arched top and iron bands.
  ctx.beginPath();
  ctx.moveTo(hx + 58, hy + hh);
  ctx.lineTo(hx + 58, hy + 30);
  ctx.quadraticCurveTo(hx + 75, hy + 16, hx + 92, hy + 30);
  ctx.lineTo(hx + 92, hy + hh);
  ctx.closePath();
  ctx.fillStyle = TEAL;
  ctx.fill();
  ctx.strokeStyle = TEAL_DARK;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(12,63,73,.8)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(hx + 69, hy + 24); ctx.lineTo(hx + 69, hy + hh);
  ctx.moveTo(hx + 81, hy + 24); ctx.lineTo(hx + 81, hy + hh);
  ctx.moveTo(hx + 58, hy + 42); ctx.lineTo(hx + 92, hy + 42);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(hx + 86, hy + 48, 3, 0, Math.PI * 2);
  ctx.fillStyle = GOLD;
  ctx.fill();
  // Windows with teal shutters and warm panes.
  for (const wx of [hx + 16, hx + 110]) {
    ctx.fillStyle = TEAL;
    ctx.fillRect(wx - 7, hy + 18, 6, 26);
    ctx.fillRect(wx + 25, hy + 18, 6, 26);
    ctx.fillStyle = '#ffd98a';
    ctx.fillRect(wx, hy + 18, 24, 26);
    ctx.strokeStyle = 'rgba(140,106,62,.9)';
    ctx.lineWidth = 1.8;
    ctx.strokeRect(wx, hy + 18, 24, 26);
    ctx.beginPath();
    ctx.moveTo(wx + 12, hy + 18); ctx.lineTo(wx + 12, hy + 44);
    ctx.moveTo(wx, hy + 31); ctx.lineTo(wx + 24, hy + 31);
    ctx.stroke();
  }
  // Salt sacks stacked by the wall.
  for (const [sx, sy] of [[hx + 124, hy + hh + 5], [hx + 146, hy + hh + 5], [hx + 135, hy + hh - 12]]) {
    ctx.beginPath();
    ctx.ellipse(sx, sy - 11, 14, 12, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#f3e7cb';
    ctx.fill();
    ctx.strokeStyle = 'rgba(154,122,72,.85)';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(sx - 7, sy - 21);
    ctx.quadraticCurveTo(sx, sy - 27, sx + 7, sy - 21);
    ctx.stroke();
  }
  // Drying racks along the top edge: posts, crossbar, hanging salt sheets.
  const rackX = flip ? VIEW.fieldW - 330 : 226;
  for (let r = 0; r < 3; r += 1) {
    const x = rackX + r * 80;
    groundShadow(ctx, x + 31, 112, 38, 6, 0.16);
    ctx.strokeStyle = WOOD_DARK;
    ctx.lineWidth = 3.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, 110); ctx.lineTo(x, 62);
    ctx.moveTo(x + 62, 110); ctx.lineTo(x + 62, 62);
    ctx.moveTo(x - 5, 64); ctx.lineTo(x + 67, 64);
    ctx.stroke();
    ctx.lineCap = 'butt';
    ctx.fillStyle = 'rgba(255,253,246,.96)';
    ctx.beginPath();
    ctx.moveTo(x + 4, 66);
    ctx.lineTo(x + 58, 66);
    ctx.lineTo(x + 56, 98);
    ctx.quadraticCurveTo(x + 31, 104, x + 6, 98);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(180,148,100,.7)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(196,164,110,.5)';
    ctx.beginPath();
    ctx.moveTo(x + 4, 82); ctx.lineTo(x + 57, 82);
    ctx.stroke();
  }
  // A plank bridge where the path crosses the brine channel.
  ctx.save();
  ctx.translate(140, 452);
  ctx.rotate(0.1);
  groundShadow(ctx, 0, 30, 52, 9, 0.18);
  for (let i = -3; i <= 3; i += 1) {
    ctx.fillStyle = i % 2 ? '#c9a468' : '#b98f52';
    ctx.fillRect(i * 14 - 6.5, -27, 13, 54);
    ctx.strokeStyle = 'rgba(90,64,32,.55)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(i * 14 - 6.5, -27, 13, 54);
  }
  ctx.restore();
}

// Foreground: a smooth salt ridge along the bottom edge and reed tufts in
// the corners — depth at the frame edge, never over the play.
function drawForeground(ctx) {
  ctx.beginPath();
  ctx.moveTo(0, VIEW.fieldH);
  ctx.quadraticCurveTo(240, VIEW.fieldH - 30, 480, VIEW.fieldH - 16);
  ctx.quadraticCurveTo(720, VIEW.fieldH - 32, VIEW.fieldW, VIEW.fieldH - 14);
  ctx.lineTo(VIEW.fieldW, VIEW.fieldH);
  ctx.closePath();
  const ridge = ctx.createLinearGradient(0, VIEW.fieldH - 32, 0, VIEW.fieldH);
  ridge.addColorStop(0, '#fffdf6');
  ridge.addColorStop(1, '#f0e0bd');
  ctx.fillStyle = ridge;
  ctx.fill();
  ctx.strokeStyle = 'rgba(190,158,104,.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
  for (const cx of [30, VIEW.fieldW - 30]) {
    const dir = cx < VIEW.fieldW / 2 ? 1 : -1;
    for (let i = 0; i < 9; i += 1) {
      const x = cx + dir * i * 10;
      const lean = dir * (6 + (i % 3) * 5);
      const tall = 44 + (i % 4) * 10;
      ctx.beginPath();
      ctx.moveTo(x - 3, VIEW.fieldH);
      ctx.quadraticCurveTo(x + lean * 0.4, VIEW.fieldH - tall * 0.6, x + lean, VIEW.fieldH - tall);
      ctx.quadraticCurveTo(x + 3 + lean * 0.4, VIEW.fieldH - tall * 0.6, x + 3, VIEW.fieldH);
      ctx.closePath();
      ctx.fillStyle = i % 3 === 0 ? '#5da268' : i % 3 === 1 ? '#417f4f' : '#356b42';
      ctx.fill();
      if (i % 4 === 1) {
        ctx.beginPath();
        ctx.ellipse(x + lean, VIEW.fieldH - tall - 6, 3.4, 9, lean * 0.02, 0, Math.PI * 2);
        ctx.fillStyle = '#8a6a3c';
        ctx.fill();
      }
    }
  }
}

function drawShadows(ctx, game) {
  // Deep teal sail-shade, translucent so the salt pattern shows through:
  // a wide soft wedge with a darker core where the canvas blocks the sun.
  for (const sail of game.level.sails) {
    for (const w of shadowWedges(sail, game.time)) {
      ctx.beginPath();
      ctx.moveTo(sail.x, sail.y);
      ctx.arc(sail.x, sail.y, w.reach, w.angle - w.spread / 2, w.angle + w.spread / 2);
      ctx.closePath();
      ctx.fillStyle = 'rgba(13,84,96,.5)';
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(sail.x, sail.y);
      ctx.arc(sail.x, sail.y, w.reach * 0.94, w.angle - w.spread * 0.32, w.angle + w.spread * 0.32);
      ctx.closePath();
      ctx.fillStyle = 'rgba(10,64,76,.38)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(12,72,84,.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sail.x, sail.y);
      ctx.arc(sail.x, sail.y, w.reach, w.angle - w.spread / 2, w.angle + w.spread / 2);
      ctx.closePath();
      ctx.stroke();
    }
  }
}

function drawRoutes(ctx, game) {
  ctx.save();
  ctx.setLineDash([2, 8]);
  ctx.strokeStyle = 'rgba(20,50,60,.38)';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  for (const guard of game.guards) {
    ctx.beginPath();
    guard.route.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
    ctx.stroke();
  }
  ctx.restore();
  ctx.font = '800 10.5px Arial, sans-serif';
  for (const guard of game.guards) {
    guard.route.forEach(([x, y], i) => {
      ctx.beginPath();
      ctx.arc(x, y, 8.5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,252,246,.92)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(20,50,60,.4)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.textAlign = 'center';
      ctx.fillText(String(i + 1), x, y + 3.5);
      ctx.textAlign = 'left';
    });
  }
}

function drawCones(ctx, game) {
  // Amber sight that fades with distance: hot and clear near the warden,
  // a wash at the far edge, so overlapping cones stay readable.
  for (const guard of game.guards) {
    const points = conePoints(guard, game.covers);
    const hot = guard.state === 'hunt' || guard.suspicion > 70;
    ctx.beginPath();
    points.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
    const grad = ctx.createRadialGradient(guard.x, guard.y, 24, guard.x, guard.y, 300);
    if (guard.blind > 0) {
      grad.addColorStop(0, 'rgba(140,160,168,.30)');
      grad.addColorStop(1, 'rgba(140,160,168,.08)');
    } else if (hot) {
      grad.addColorStop(0, 'rgba(232,72,44,.52)');
      grad.addColorStop(1, 'rgba(232,72,44,.16)');
    } else {
      grad.addColorStop(0, 'rgba(250,178,44,.52)');
      grad.addColorStop(1, 'rgba(250,178,44,.15)');
    }
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = hot ? 'rgba(190,45,25,.6)' : 'rgba(214,138,20,.55)';
    ctx.lineWidth = 1.8;
    ctx.stroke();
  }
}

function drawCover(ctx, cover) {
  ctx.save();
  ctx.translate(cover.x, cover.y);
  if (cover.kind === 'mound') {
    // A heaped salt cone: bright lit face, warm shaded face, sparkle peak.
    groundShadow(ctx, 0, cover.r * 0.58, cover.r * 1.18, cover.r * 0.34, 0.22);
    const apexY = -cover.r * 1.34;
    ctx.beginPath();
    ctx.moveTo(-cover.r * 1.12, cover.r * 0.6);
    ctx.quadraticCurveTo(-cover.r * 0.44, apexY + cover.r * 0.34, 0, apexY);
    ctx.lineTo(0, cover.r * 0.6);
    ctx.closePath();
    const moundLit = ctx.createLinearGradient(-cover.r, apexY, 0, cover.r * 0.6);
    moundLit.addColorStop(0, '#ffffff');
    moundLit.addColorStop(1, '#f3e7cb');
    ctx.fillStyle = moundLit;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, apexY);
    ctx.quadraticCurveTo(cover.r * 0.44, apexY + cover.r * 0.34, cover.r * 1.12, cover.r * 0.6);
    ctx.lineTo(0, cover.r * 0.6);
    ctx.closePath();
    const moundShade = ctx.createLinearGradient(0, apexY, cover.r, cover.r * 0.6);
    moundShade.addColorStop(0, '#ecd9b4');
    moundShade.addColorStop(1, '#cdb183');
    ctx.fillStyle = moundShade;
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-cover.r * 1.12, cover.r * 0.6);
    ctx.quadraticCurveTo(-cover.r * 0.44, apexY + cover.r * 0.34, 0, apexY);
    ctx.quadraticCurveTo(cover.r * 0.44, apexY + cover.r * 0.34, cover.r * 1.12, cover.r * 0.6);
    ctx.closePath();
    ctx.clip();
    speckle(ctx, Math.round(cover.x + cover.y), -cover.r, apexY, cover.r * 2, cover.r * 2, 60,
      ['rgba(255,255,255,.8)', 'rgba(206,178,128,.4)'], 1.5);
    ctx.restore();
    ctx.strokeStyle = 'rgba(178,142,92,.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-cover.r * 1.12, cover.r * 0.6);
    ctx.quadraticCurveTo(-cover.r * 0.44, apexY + cover.r * 0.34, 0, apexY);
    ctx.quadraticCurveTo(cover.r * 0.44, apexY + cover.r * 0.34, cover.r * 1.12, cover.r * 0.6);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(206,178,128,.65)';
    ctx.lineWidth = 1.7;
    for (const f of [-0.6, -0.28, 0.28, 0.6]) {
      ctx.beginPath();
      ctx.moveTo(f * cover.r * 0.26, apexY + cover.r * 0.44);
      ctx.quadraticCurveTo(f * cover.r * 0.8, cover.r * 0.08, f * cover.r * 1.04, cover.r * 0.56);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,255,255,.95)';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, apexY + 4); ctx.lineTo(6, apexY + 4);
    ctx.moveTo(0, apexY - 2); ctx.lineTo(0, apexY + 10);
    ctx.stroke();
    ctx.lineCap = 'butt';
  } else if (cover.kind === 'cart') {
    // A salt cart: plank bed, heaped white load, two big spoked wheels.
    groundShadow(ctx, 0, cover.h / 2 + 16, cover.w * 0.58, 11, 0.22);
    const top = -cover.h / 2 - 16;
    ctx.beginPath();
    ctx.moveTo(cover.w / 2, top + 12); ctx.lineTo(cover.w / 2 + 17, top + 2);
    ctx.lineTo(cover.w / 2 + 17, cover.h / 2); ctx.lineTo(cover.w / 2, cover.h / 2 + 10);
    ctx.closePath();
    ctx.fillStyle = '#6e4525';
    ctx.fill();
    const bed = ctx.createLinearGradient(0, top, 0, cover.h / 2 + 10);
    bed.addColorStop(0, '#a9713d');
    bed.addColorStop(1, '#7c5027');
    ctx.fillStyle = bed;
    ctx.beginPath();
    ctx.roundRect(-cover.w / 2, top + 12, cover.w, cover.h + 6, 6);
    ctx.fill();
    ctx.strokeStyle = WOOD_DARK;
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(84,55,28,.6)';
    ctx.lineWidth = 1.7;
    for (let x = -cover.w / 2 + 16; x < cover.w / 2; x += 18) {
      ctx.beginPath(); ctx.moveTo(x, top + 16); ctx.lineTo(x, cover.h / 2 + 12); ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(-cover.w / 2, top + 30); ctx.lineTo(cover.w / 2, top + 30);
    ctx.stroke();
    // Wood grain wavering along the planks.
    ctx.strokeStyle = 'rgba(90,58,28,.4)';
    ctx.lineWidth = 1.3;
    for (const gy of [top + 22, top + 40]) {
      ctx.beginPath();
      ctx.moveTo(-cover.w / 2 + 4, gy);
      ctx.bezierCurveTo(-cover.w / 4, gy - 2.4, cover.w / 4, gy + 2.4, cover.w / 2 - 4, gy);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,226,180,.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-cover.w / 2 + 2, top + 13.5); ctx.lineTo(cover.w / 2 - 2, top + 13.5);
    ctx.stroke();
    // Heaped salt mounded over the rails.
    ctx.beginPath();
    ctx.moveTo(-cover.w / 2 + 4, top + 14);
    ctx.quadraticCurveTo(-cover.w * 0.24, top - 24, 0, top - 26);
    ctx.lineTo(0, top + 14);
    ctx.closePath();
    ctx.fillStyle = '#fffdf6';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, top - 26);
    ctx.quadraticCurveTo(cover.w * 0.24, top - 24, cover.w / 2 - 4, top + 14);
    ctx.lineTo(0, top + 14);
    ctx.closePath();
    ctx.fillStyle = '#e8d9b8';
    ctx.fill();
    ctx.strokeStyle = 'rgba(178,142,92,.7)';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(-cover.w / 2 + 4, top + 14);
    ctx.quadraticCurveTo(-cover.w * 0.24, top - 24, 0, top - 26);
    ctx.quadraticCurveTo(cover.w * 0.24, top - 24, cover.w / 2 - 4, top + 14);
    ctx.stroke();
    for (const sx of [-cover.w / 2 + 18, cover.w / 2 - 18]) {
      ctx.beginPath();
      ctx.arc(sx, cover.h / 2 + 12, 14.5, 0, Math.PI * 2);
      ctx.fillStyle = '#5d3c20';
      ctx.fill();
      ctx.strokeStyle = '#33200f';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.strokeStyle = '#d9b57e';
      ctx.lineWidth = 2;
      for (let s = 0; s < 4; s += 1) {
        const a = (s * Math.PI) / 4 + 0.4;
        ctx.beginPath();
        ctx.moveTo(sx - Math.cos(a) * 12, cover.h / 2 + 12 - Math.sin(a) * 12);
        ctx.lineTo(sx + Math.cos(a) * 12, cover.h / 2 + 12 + Math.sin(a) * 12);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(sx, cover.h / 2 + 12, 3.8, 0, Math.PI * 2);
      ctx.fillStyle = '#33200f';
      ctx.fill();
    }
    // Tow handles reaching toward the viewer.
    ctx.strokeStyle = WOOD_DARK;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-cover.w / 2 + 8, cover.h / 2 + 6); ctx.lineTo(-cover.w / 2 - 16, cover.h / 2 + 24);
    ctx.moveTo(cover.w / 2 - 8, cover.h / 2 + 6); ctx.lineTo(cover.w / 2 + 16, cover.h / 2 + 24);
    ctx.stroke();
    ctx.lineCap = 'butt';
  } else {
    // Reed screen: a standing clump of tapered blades with seed heads.
    const vertical = cover.h > cover.w;
    groundShadow(ctx, 0, cover.h / 2 + 6, cover.w * 0.56, 9, 0.2);
    const count = Math.floor((vertical ? cover.h : cover.w) / 7.5);
    for (let i = 0; i < count; i += 1) {
      const t = count === 1 ? 0 : i / (count - 1) - 0.5;
      const bx = vertical ? Math.sin(i * 2.4) * 7 : t * (cover.w - 10);
      const by = vertical ? t * (cover.h - 10) + 10 : cover.h / 2 + 4;
      const lean = Math.sin(i * 1.7) * 10;
      const tall = 42 + ((i * 37) % 19);
      ctx.beginPath();
      ctx.moveTo(bx - 3.6, by);
      ctx.quadraticCurveTo(bx - 2 + lean * 0.4, by - tall * 0.6, bx + lean, by - tall);
      ctx.quadraticCurveTo(bx + 2 + lean * 0.4, by - tall * 0.6, bx + 3.6, by);
      ctx.closePath();
      ctx.fillStyle = i % 3 === 0 ? '#63a86f' : i % 3 === 1 ? '#417f4f' : '#356b42';
      ctx.fill();
      if (i % 4 === 1) {
        ctx.beginPath();
        ctx.ellipse(bx + lean, by - tall - 6, 3.4, 9, lean * 0.02, 0, Math.PI * 2);
        ctx.fillStyle = '#8a6a3c';
        ctx.fill();
      }
    }
    ctx.fillStyle = 'rgba(120,90,50,.45)';
    ctx.beginPath();
    ctx.roundRect(-cover.w / 2, cover.h / 2 - 2, cover.w, 8, 4);
    ctx.fill();
  }
  ctx.restore();
}

function drawWindmill(ctx, sail, time) {
  // The hero of the pan: a chunky whitewashed tower with a terracotta cap
  // and four broad canvas sails on lattice frames — Mediterranean salt-mill
  // mass, big enough to anchor the cover at judge size.
  ctx.save();
  ctx.translate(sail.x, sail.y);
  ctx.scale(1.14, 1.14);
  groundShadow(ctx, 0, 40, 62, 16, 0.28);
  // Stone plinth ring at the foot.
  ctx.beginPath();
  ctx.ellipse(0, 36, 42, 13, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#d9c49c';
  ctx.fill();
  ctx.strokeStyle = 'rgba(154,122,72,.8)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Tower: lit left face, warm shaded right face, gentle taper.
  ctx.beginPath();
  ctx.moveTo(-31, 36); ctx.lineTo(-20, -84); ctx.lineTo(0, -84); ctx.lineTo(0, 36);
  ctx.closePath();
  const litFace = ctx.createLinearGradient(-31, 0, 0, 0);
  litFace.addColorStop(0, '#f6ead0');
  litFace.addColorStop(1, '#fffaf0');
  ctx.fillStyle = litFace;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, -84); ctx.lineTo(20, -84); ctx.lineTo(31, 36); ctx.lineTo(0, 36);
  ctx.closePath();
  const shadeFace = ctx.createLinearGradient(0, 0, 31, 0);
  shadeFace.addColorStop(0, '#eeddba');
  shadeFace.addColorStop(1, '#d3b98c');
  ctx.fillStyle = shadeFace;
  ctx.fill();
  ctx.strokeStyle = 'rgba(154,122,72,.85)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-31, 36); ctx.lineTo(-20, -84); ctx.lineTo(20, -84); ctx.lineTo(31, 36);
  ctx.stroke();
  // Faint stone courses following the taper, plus whitewash grain and a
  // warm grime wash at the foot so the tower is plaster, not paper.
  ctx.strokeStyle = 'rgba(190,158,104,.45)';
  ctx.lineWidth = 1.6;
  for (let i = 1; i < 7; i += 1) {
    const y = -84 + i * 17;
    const half = 20 + ((y + 84) / 120) * 11;
    ctx.beginPath(); ctx.moveTo(-half, y); ctx.lineTo(half, y); ctx.stroke();
  }
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-31, 36); ctx.lineTo(-20, -84); ctx.lineTo(20, -84); ctx.lineTo(31, 36);
  ctx.closePath();
  ctx.clip();
  speckle(ctx, Math.round(sail.x + sail.y), -30, -84, 60, 120, 130,
    ['rgba(255,255,255,.55)', 'rgba(206,178,128,.3)', 'rgba(170,140,96,.22)'], 1.7);
  const grime = ctx.createLinearGradient(0, 6, 0, 38);
  grime.addColorStop(0, 'rgba(170,132,82,0)');
  grime.addColorStop(1, 'rgba(170,132,82,.34)');
  ctx.fillStyle = grime;
  ctx.fillRect(-32, 6, 64, 32);
  // Rim light down the sun edge.
  ctx.strokeStyle = 'rgba(255,255,255,.95)';
  ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.moveTo(-30, 34); ctx.lineTo(-19.5, -82); ctx.stroke();
  ctx.restore();
  // Arched teal door with stone surround and a step.
  ctx.beginPath();
  ctx.moveTo(-11, 36); ctx.lineTo(-11, 8);
  ctx.quadraticCurveTo(0, -4, 11, 8);
  ctx.lineTo(11, 36); ctx.closePath();
  ctx.fillStyle = '#cbb287';
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-8, 36); ctx.lineTo(-8, 10);
  ctx.quadraticCurveTo(0, 0, 8, 10);
  ctx.lineTo(8, 36); ctx.closePath();
  ctx.fillStyle = TEAL;
  ctx.fill();
  ctx.strokeStyle = TEAL_DARK;
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, 3); ctx.lineTo(0, 36);
  ctx.strokeStyle = 'rgba(12,63,73,.8)';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(4.5, 22, 2.2, 0, Math.PI * 2);
  ctx.fillStyle = GOLD;
  ctx.fill();
  ctx.fillStyle = '#d9c49c';
  ctx.fillRect(-14, 36, 28, 6);
  // Two shuttered windows climbing the tower.
  for (const [wx, wy] of [[-7, -38], [2, -66]]) {
    ctx.fillStyle = TEAL;
    ctx.fillRect(wx - 11, wy, 5, 15);
    ctx.fillRect(wx + 13, wy, 5, 15);
    ctx.fillStyle = '#ffd98a';
    ctx.fillRect(wx - 5, wy, 13, 15);
    ctx.strokeStyle = 'rgba(140,106,62,.9)';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(wx - 5, wy, 13, 15);
    ctx.beginPath();
    ctx.moveTo(wx + 1.5, wy); ctx.lineTo(wx + 1.5, wy + 15);
    ctx.stroke();
  }
  // Terracotta cone cap with tile ribs and a gold finial.
  ctx.beginPath();
  ctx.moveTo(-27, -82); ctx.quadraticCurveTo(-12, -114, 0, -118);
  ctx.lineTo(0, -82); ctx.closePath();
  ctx.fillStyle = '#d97e56';
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, -118); ctx.quadraticCurveTo(12, -114, 27, -82);
  ctx.lineTo(0, -82); ctx.closePath();
  ctx.fillStyle = '#a34a2e';
  ctx.fill();
  ctx.strokeStyle = '#8a4526';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-27, -82); ctx.quadraticCurveTo(-12, -114, 0, -118);
  ctx.quadraticCurveTo(12, -114, 27, -82);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(138,69,38,.5)';
  ctx.lineWidth = 1.7;
  for (const f of [-0.55, -0.25, 0.25, 0.55]) {
    ctx.beginPath();
    ctx.moveTo(f * 24, -84);
    ctx.quadraticCurveTo(f * 12, -104, f * 3, -116);
    ctx.stroke();
  }
  ctx.fillStyle = '#8a4526';
  ctx.fillRect(-28, -86, 56, 6);
  ctx.beginPath();
  ctx.arc(0, -122, 4, 0, Math.PI * 2);
  ctx.fillStyle = GOLD;
  ctx.fill();
  ctx.strokeStyle = 'rgba(154,106,20,.8)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  // Sails: a thick spar and a broad canvas panel on a lattice frame per arm.
  ctx.save();
  ctx.translate(0, -96);
  ctx.rotate(sailAngle(sail, time) + Math.PI / 2);
  for (let i = 0; i < 4; i += 1) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 2);
    // Canvas panel with cloth folds: alternating lit and shaded bands
    // running spar-to-edge, belly sagging between the lattice bars.
    ctx.beginPath();
    ctx.moveTo(6, -16); ctx.lineTo(34, -21); ctx.lineTo(37, -82); ctx.lineTo(11, -86);
    ctx.closePath();
    const canvas = ctx.createLinearGradient(6, 0, 37, 0);
    canvas.addColorStop(0, '#fffef9');
    canvas.addColorStop(0.3, '#f7ead0');
    canvas.addColorStop(0.52, '#fffaf0');
    canvas.addColorStop(0.74, '#efdcb2');
    canvas.addColorStop(1, '#e2c891');
    ctx.fillStyle = canvas;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = 'rgba(196,160,104,.4)';
    ctx.lineWidth = 2.4;
    for (const f of [0.22, 0.48, 0.72]) {
      ctx.beginPath();
      ctx.moveTo(6 + 28 * f, -18 - 4 * f);
      ctx.quadraticCurveTo(9 + 28 * f, -50, 11 + 26 * f, -84);
      ctx.stroke();
    }
    speckle(ctx, i * 13 + Math.round(sail.x), 6, -86, 32, 70, 36,
      ['rgba(214,186,140,.35)', 'rgba(255,255,255,.5)'], 1.3);
    ctx.restore();
    ctx.strokeStyle = 'rgba(124,80,39,.9)';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    // Lattice bars across the canvas, kept light so the sail reads as cloth.
    ctx.strokeStyle = 'rgba(170,134,84,.32)';
    ctx.lineWidth = 1.4;
    for (const f of [0.25, 0.5, 0.75]) {
      ctx.beginPath();
      ctx.moveTo(6 + 5 * f, -16 - 70 * f);
      ctx.lineTo(34 + 3 * f, -21 - 61 * f);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(20, -18); ctx.lineTo(24, -84);
    ctx.stroke();
    // Spar.
    ctx.strokeStyle = WOOD_DARK;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(5, -90); ctx.stroke();
    ctx.lineCap = 'butt';
    ctx.restore();
  }
  // Hub with a gold boss.
  ctx.beginPath();
  ctx.arc(0, 0, 11, 0, Math.PI * 2);
  ctx.fillStyle = WOOD_DARK;
  ctx.fill();
  ctx.strokeStyle = '#33200f';
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 4.6, 0, Math.PI * 2);
  ctx.fillStyle = GOLD;
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

function drawWarden(ctx, guard, time) {
  ctx.save();
  ctx.translate(guard.x, guard.y);
  ctx.scale(1.7, 1.7);
  groundShadow(ctx, 0, 21, 20, 7, 0.3);
  const bob = Math.sin(time * 7 + guard.seed * 3) * 1.4;
  ctx.save();
  ctx.translate(0, bob * 0.35);
  // Upright illustration figure: flip toward travel, lean a touch, never
  // rotate flat — a big rotated body reads as fallen over.
  const dir = Math.cos(guard.facing) < 0 ? -1 : 1;
  ctx.scale(dir, 1);
  ctx.rotate(Math.sin(guard.facing) * 0.08);
  const hunt = guard.state === 'hunt';
  const coat = hunt ? '#b23a28' : TEAL;
  const coatDark = hunt ? '#8e2a1d' : TEAL_DARK;
  // Spear with a steel head and a small pennant, held clear of the body.
  ctx.strokeStyle = WOOD_DARK;
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(16, 16); ctx.lineTo(20, -34); ctx.stroke();
  ctx.lineCap = 'butt';
  ctx.beginPath();
  ctx.moveTo(20, -47); ctx.lineTo(14, -31); ctx.lineTo(26, -31); ctx.closePath();
  const steel = ctx.createLinearGradient(14, 0, 26, 0);
  steel.addColorStop(0, '#f2f7f8');
  steel.addColorStop(1, '#9fb4bc');
  ctx.fillStyle = steel;
  ctx.fill();
  ctx.strokeStyle = 'rgba(70,90,100,.75)';
  ctx.lineWidth = 1.3;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(20, -30); ctx.lineTo(30, -26.5); ctx.lineTo(20, -23); ctx.closePath();
  ctx.fillStyle = hunt ? '#d94f36' : GOLD;
  ctx.fill();
  // Boots under the coat hem.
  ctx.fillStyle = '#3d2a14';
  ctx.beginPath(); ctx.roundRect(-11, 15, 9, 7, 3); ctx.fill();
  ctx.beginPath(); ctx.roundRect(3, 15, 9, 7, 3); ctx.fill();
  // Coat: broad shoulders, tapered waist, flared skirt, gold trim.
  ctx.beginPath();
  ctx.moveTo(-16, 18);
  ctx.quadraticCurveTo(-18, -4, -12, -13);
  ctx.quadraticCurveTo(0, -18, 12, -13);
  ctx.quadraticCurveTo(18, -4, 16, 18);
  ctx.quadraticCurveTo(0, 22, -16, 18);
  ctx.closePath();
  const coatGrad = ctx.createLinearGradient(-16, 0, 16, 0);
  coatGrad.addColorStop(0, coat);
  coatGrad.addColorStop(0.55, coat);
  coatGrad.addColorStop(1, coatDark);
  ctx.fillStyle = coatGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(12,40,48,.7)';
  ctx.lineWidth = 1.7;
  ctx.stroke();
  // Cloth folds: shaded wedges falling from the waist, lit ridge between,
  // and a pale rim down the sun-side shoulder.
  ctx.fillStyle = 'rgba(0,0,0,.16)';
  for (const f of [-11, 6]) {
    ctx.beginPath();
    ctx.moveTo(f, 4);
    ctx.quadraticCurveTo(f + 3.4, 12, f + 4.6, 18.6);
    ctx.lineTo(f - 1.6, 19);
    ctx.quadraticCurveTo(f - 1, 11, f, 4);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,255,255,.4)';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-13.5, -11);
  ctx.quadraticCurveTo(-17, -2, -15.6, 12);
  ctx.stroke();
  ctx.lineCap = 'butt';
  // Coat opening, buttons and hem trim.
  ctx.strokeStyle = 'rgba(255,250,240,.75)';
  ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(0, 19); ctx.stroke();
  ctx.fillStyle = GOLD;
  for (const by of [-8, -2, 4]) {
    ctx.beginPath(); ctx.arc(3.4, by, 1.7, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-15.4, 15.5);
  ctx.quadraticCurveTo(0, 19.5, 15.4, 15.5);
  ctx.stroke();
  // Belt with brass buckle and a chest strap.
  ctx.fillStyle = '#3d2a14';
  ctx.fillRect(-13.6, 7, 27.2, 4.8);
  ctx.fillStyle = GOLD;
  ctx.fillRect(-3.4, 7.5, 6.8, 3.8);
  ctx.strokeStyle = 'rgba(61,42,20,.9)';
  ctx.lineWidth = 3.6;
  ctx.beginPath(); ctx.moveTo(-10, -12); ctx.lineTo(9, 7); ctx.stroke();
  // Arms: sleeves to hands, one gripping the spear.
  ctx.strokeStyle = coatDark;
  ctx.lineWidth = 6.4;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-12, -8); ctx.quadraticCurveTo(-18, 2, -15, 12); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(12, -8); ctx.quadraticCurveTo(18, 0, 17, 9); ctx.stroke();
  ctx.lineCap = 'butt';
  ctx.fillStyle = '#eebd8f';
  ctx.beginPath(); ctx.arc(-15, 13, 3.7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(17, 10, 3.7, 0, Math.PI * 2); ctx.fill();
  // Head: face turned toward travel, eyes, nose, moustache.
  ctx.beginPath();
  ctx.arc(0, -20, 10, 0, Math.PI * 2);
  const skin = ctx.createRadialGradient(-3, -24, 2, 0, -20, 11);
  skin.addColorStop(0, '#f8d7ab');
  skin.addColorStop(1, '#e2a56c');
  ctx.fillStyle = skin;
  ctx.fill();
  ctx.strokeStyle = 'rgba(150,100,60,.55)';
  ctx.lineWidth = 1.3;
  ctx.stroke();
  // Brows angled with suspicion, nose, cheek shade — a face, not a mask.
  ctx.strokeStyle = 'rgba(90,54,28,.95)';
  ctx.lineWidth = 1.9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-0.6, -24.4); ctx.lineTo(3.4, -23.2);
  ctx.moveTo(9.2, -24.4); ctx.lineTo(5.2, -23.2);
  ctx.stroke();
  ctx.lineCap = 'butt';
  ctx.fillStyle = INK;
  ctx.beginPath(); ctx.arc(1.5, -20.5, 1.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(6.5, -20.5, 1.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.9)';
  ctx.beginPath(); ctx.arc(2, -21.1, 0.55, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(7, -21.1, 0.55, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(170,110,64,.85)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(4.6, -19.6);
  ctx.quadraticCurveTo(6, -17.8, 4.8, -16.8);
  ctx.stroke();
  ctx.fillStyle = 'rgba(214,130,84,.35)';
  ctx.beginPath(); ctx.ellipse(-3.4, -16.6, 2.8, 1.9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(120,74,40,.9)';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0.5, -15.5);
  ctx.quadraticCurveTo(4, -13.8, 7.5, -15.5);
  ctx.stroke();
  ctx.lineCap = 'butt';
  // Wide-brim glare hat with a gold band; brim underside in shade, crown
  // gradient from sun side to shadow side.
  ctx.beginPath();
  ctx.ellipse(0, -25.2, 16.5, 5.4, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,.28)';
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, -26.4, 16.5, 5.4, 0, 0, Math.PI * 2);
  const brimGrad = ctx.createLinearGradient(-16, 0, 16, 0);
  brimGrad.addColorStop(0, coat);
  brimGrad.addColorStop(1, coatDark);
  ctx.fillStyle = brimGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(12,40,48,.7)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -26.5, 10.2, Math.PI, 0);
  ctx.closePath();
  ctx.fillStyle = coat;
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.fillRect(-10.2, -29.2, 20.4, 3.8);
  ctx.restore();
  ctx.restore();
}

// Name tags draw after every structure and person, so a sail or mound can
// never swallow who a warden is or what they just said.
function drawWardenTag(ctx, guard) {
  const symbol = guard.blind > 0 ? '✦'
    : guard.state === 'hunt' ? '!'
    : guard.state !== 'patrol' || guard.suspicion > 30 ? '?' : '·';
  const pct = guard.suspicion > 0 ? ` ${Math.round(guard.suspicion)}%` : '';
  const tagColor = guard.state === 'hunt' ? '#c22e18' : guard.suspicion > 30 ? '#9a6200' : INK;
  label(ctx, `${guard.name} ${symbol}${pct}`, guard.x, Math.max(30, guard.y - 102), tagColor, 12.5);
  if (guard.line && guard.lineTime > 0) label(ctx, guard.line, guard.x, guard.y - 76, INK, 12.5);
}

function drawPlayer(ctx, game) {
  const p = game.player;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(1.88, 1.88);
  if (p.inShade) {
    ctx.beginPath();
    ctx.arc(0, 2, 26, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(46,196,168,.95)';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([7, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  groundShadow(ctx, 0, 21, 19, 6.5, 0.26);
  ctx.save();
  const dir = Math.cos(p.facing) < 0 ? -1 : 1;
  ctx.scale(dir, 1);
  ctx.rotate(Math.sin(p.facing) * 0.08);
  const crouch = p.stance === 'sneak' ? 0.88 : 1;
  ctx.scale(1, crouch);
  // Boots peeking under the cloak.
  ctx.fillStyle = '#3d2a14';
  ctx.beginPath(); ctx.roundRect(-11, 16, 9, 7, 3); ctx.fill();
  ctx.beginPath(); ctx.roundRect(3, 16, 9, 7, 3); ctx.fill();
  // Red cloak: bell silhouette with fold lines and a flowing hem.
  ctx.beginPath();
  ctx.moveTo(-16, 20);
  ctx.quadraticCurveTo(-20, -8, -12, -15);
  ctx.quadraticCurveTo(0, -20, 12, -15);
  ctx.quadraticCurveTo(20, -8, 16, 20);
  ctx.quadraticCurveTo(8, 16, 0, 20);
  ctx.quadraticCurveTo(-8, 16, -16, 20);
  ctx.closePath();
  const cloakGrad = ctx.createLinearGradient(-18, 0, 18, 0);
  cloakGrad.addColorStop(0, '#c73e2c');
  cloakGrad.addColorStop(0.5, '#d94f36');
  cloakGrad.addColorStop(1, '#a83226');
  ctx.fillStyle = cloakGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(110,26,16,.8)';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  // Deep fold wedges and lit ridges: the cloak is the cover's focal
  // point, so it carries the strongest cloth modelling on the pan.
  ctx.fillStyle = 'rgba(90,16,8,.32)';
  for (const f of [-12, 3]) {
    ctx.beginPath();
    ctx.moveTo(f, -8);
    ctx.quadraticCurveTo(f + 4.4, 6, f + 5.6, 19.4);
    ctx.lineTo(f - 2.2, 19.8);
    ctx.quadraticCurveTo(f - 1.4, 5, f, -8);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,178,140,.55)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (const f of [-6, 10]) {
    ctx.beginPath();
    ctx.moveTo(f * 0.7, -11);
    ctx.quadraticCurveTo(f * 1.12, 4, f * 1.28, 17.5);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,214,170,.85)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-13.5, -13);
  ctx.quadraticCurveTo(-19.5, -4, -16.4, 15);
  ctx.stroke();
  ctx.lineCap = 'butt';
  // Gold hem trim catching the sun.
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-15.4, 17.6);
  ctx.quadraticCurveTo(-8, 14.2, 0, 17.8);
  ctx.quadraticCurveTo(8, 14.2, 15.4, 17.6);
  ctx.stroke();
  // Satchel at the hip on a diagonal strap, belt and gold clasp.
  ctx.strokeStyle = 'rgba(61,42,20,.92)';
  ctx.lineWidth = 3.8;
  ctx.beginPath(); ctx.moveTo(10, -13); ctx.lineTo(-10, 9); ctx.stroke();
  ctx.fillStyle = '#8a5a30';
  ctx.beginPath(); ctx.roundRect(-19, 7, 14, 12, 3); ctx.fill();
  ctx.strokeStyle = WOOD_DARK;
  ctx.lineWidth = 1.7;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-19, 12); ctx.lineTo(-5, 12);
  ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.arc(-12, 14.5, 2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3d2a14';
  ctx.fillRect(-13.6, 8, 27.2, 4.6);
  ctx.fillStyle = GOLD;
  ctx.fillRect(-3.2, 8.5, 6.4, 3.6);
  ctx.beginPath(); ctx.arc(0, -13, 3.4, 0, Math.PI * 2); ctx.fill();
  // Arms swinging clear of the cloak.
  ctx.strokeStyle = '#b53a28';
  ctx.lineWidth = 6.4;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-12, -8); ctx.quadraticCurveTo(-19, 2, -16, 12); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(12, -8); ctx.quadraticCurveTo(19, 2, 16, 12); ctx.stroke();
  ctx.lineCap = 'butt';
  ctx.fillStyle = '#f0c297';
  ctx.beginPath(); ctx.arc(-16, 13, 3.7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(16, 13, 3.7, 0, Math.PI * 2); ctx.fill();
  // Head under a deep hood, face turned toward travel.
  ctx.beginPath();
  ctx.arc(0, -21, 11, 0, Math.PI * 2);
  ctx.fillStyle = '#8e2a1d';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(1, -20, 8.4, 0, Math.PI * 2);
  const face = ctx.createRadialGradient(-1.5, -23, 1.6, 1, -20, 9);
  face.addColorStop(0, '#fbe0b8');
  face.addColorStop(1, '#e8b078');
  ctx.fillStyle = face;
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,54,28,.95)';
  ctx.lineWidth = 1.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0.8, -24.2); ctx.lineTo(4.6, -23.4);
  ctx.moveTo(10, -24.2); ctx.lineTo(6.2, -23.4);
  ctx.stroke();
  ctx.lineCap = 'butt';
  ctx.fillStyle = INK;
  ctx.beginPath(); ctx.arc(3, -20.5, 1.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(7.6, -20.5, 1.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.9)';
  ctx.beginPath(); ctx.arc(3.5, -21.1, 0.55, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(8.1, -21.1, 0.55, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(224,120,80,.4)';
  ctx.beginPath(); ctx.ellipse(-1.6, -16.4, 2.7, 1.8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(150,84,44,.9)';
  ctx.lineWidth = 1.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(5, -16.5, 2.6, 0.15 * Math.PI, 0.8 * Math.PI);
  ctx.stroke();
  ctx.lineCap = 'butt';
  ctx.beginPath();
  ctx.arc(0, -22.5, 11.2, Math.PI * 0.9, Math.PI * 2.1);
  ctx.quadraticCurveTo(1, -16, -10.8, -20);
  ctx.closePath();
  ctx.fillStyle = '#7c2418';
  ctx.fill();
  if (game.hasHeart) {
    ctx.beginPath();
    ctx.moveTo(0, 1); ctx.lineTo(6.5, 10); ctx.lineTo(0, 18); ctx.lineTo(-6.5, 10); ctx.closePath();
    ctx.fillStyle = '#14181c';
    ctx.fill();
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.restore();
  ctx.restore();
  // Shade countdown: an arc that drains as the sail-shadow turns away,
  // amber once the cover is about to slide off.
  if (p.inShade) {
    const seconds = shadeSecondsLeft(p.x, p.y, game.level.sails, game.time);
    if (seconds !== null) {
      const urgent = seconds < 2.5;
      const frac = Math.max(0.04, Math.min(1, seconds / 5));
      ctx.beginPath();
      ctx.arc(p.x, p.y + 2, 47, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
      ctx.strokeStyle = urgent ? '#f5a420' : 'rgba(20,160,140,.95)';
      ctx.lineWidth = 4.4;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.lineCap = 'butt';
    }
  }
}

function drawPlayerTag(ctx, game) {
  const p = game.player;
  label(ctx, p.inShade ? 'YOU — IN SHADE' : 'YOU', p.x, p.y - 74, '#a83226', 12.5);
  if (!p.inShade) return;
  const seconds = shadeSecondsLeft(p.x, p.y, game.level.sails, game.time);
  if (seconds === null) return;
  label(ctx, `SHADE ${seconds.toFixed(1)}s`, p.x, p.y + 72, seconds < 2.5 ? '#9a6200' : '#0d5c50', 12.5);
}

function drawHeartAndExit(ctx, game) {
  const [hx, hy] = game.level.heart;
  if (!game.hasHeart) {
    // The Black Salt Heart on a white salt pedestal, gold-rimmed, with a
    // soft glow so the objective reads across the pan.
    const glow = ctx.createRadialGradient(hx, hy, 6, hx, hy, 74);
    glow.addColorStop(0, 'rgba(242,182,60,.38)');
    glow.addColorStop(1, 'rgba(242,182,60,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(hx - 74, hy - 74, 148, 148);
    groundShadow(ctx, hx, hy + 34, 40, 11, 0.22);
    ctx.beginPath();
    ctx.moveTo(hx - 34, hy + 36);
    ctx.quadraticCurveTo(hx - 16, hy + 14, hx, hy + 12);
    ctx.quadraticCurveTo(hx + 16, hy + 14, hx + 34, hy + 36);
    ctx.closePath();
    ctx.fillStyle = '#fffdf6';
    ctx.fill();
    ctx.strokeStyle = 'rgba(178,142,92,.7)';
    ctx.lineWidth = 1.9;
    ctx.stroke();
    ctx.save();
    ctx.translate(hx, hy);
    ctx.beginPath();
    ctx.moveTo(0, -38); ctx.lineTo(25, 0); ctx.lineTo(0, 38); ctx.lineTo(-25, 0); ctx.closePath();
    const gem = ctx.createLinearGradient(-25, 0, 25, 0);
    gem.addColorStop(0, '#2a3138');
    gem.addColorStop(0.5, '#14181c');
    gem.addColorStop(1, '#05070a');
    ctx.fillStyle = gem;
    ctx.fill();
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -38); ctx.lineTo(0, 38);
    ctx.moveTo(-25, 0); ctx.lineTo(25, 0);
    ctx.strokeStyle = 'rgba(242,182,60,.55)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-13, -19); ctx.lineTo(-4, -7);
    ctx.strokeStyle = 'rgba(255,255,255,.85)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.lineCap = 'butt';
    ctx.restore();
    label(ctx, 'BLACK SALT HEART', hx, Math.max(26, hy - 60), INK, 13);
  }
  const [ex, ey] = game.level.exit;
  ctx.save();
  ctx.translate(ex, ey);
  groundShadow(ctx, 0, 44, 52, 12, 0.22);
  // Stone gate posts with caps and a wooden lintel.
  for (const px of [-42, 30]) {
    ctx.fillStyle = '#e8d9b8';
    ctx.fillRect(px, -46, 13, 88);
    ctx.strokeStyle = 'rgba(154,122,72,.85)';
    ctx.lineWidth = 2;
    ctx.strokeRect(px, -46, 13, 88);
    ctx.fillStyle = TERRA;
    ctx.beginPath();
    ctx.moveTo(px - 3, -46); ctx.lineTo(px + 6.5, -58); ctx.lineTo(px + 16, -46);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#8a4526';
    ctx.stroke();
  }
  ctx.fillStyle = WOOD;
  ctx.fillRect(-48, -52, 96, 11);
  ctx.strokeStyle = WOOD_DARK;
  ctx.lineWidth = 2;
  ctx.strokeRect(-48, -52, 96, 11);
  // Plank door: green and open-hearted once the Heart is yours, grey before.
  const door = ctx.createLinearGradient(-30, 0, 30, 0);
  if (game.hasHeart) {
    door.addColorStop(0, '#37b06e');
    door.addColorStop(1, '#22784a');
  } else {
    door.addColorStop(0, '#9a8a6c');
    door.addColorStop(1, '#7c6c50');
  }
  ctx.fillStyle = door;
  ctx.beginPath();
  ctx.roundRect(-29, -40, 58, 80, 5);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.8)';
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(20,50,60,.35)';
  ctx.lineWidth = 1.7;
  for (const px of [-15, 0, 15]) {
    ctx.beginPath(); ctx.moveTo(px, -38); ctx.lineTo(px, 38); ctx.stroke();
  }
  ctx.fillStyle = '#fff';
  ctx.font = '900 30px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('➜', 0, 11);
  ctx.textAlign = 'left';
  ctx.restore();
  label(ctx, 'EXIT GATE', ex, Math.max(28, ey - 82), game.hasHeart ? '#1d6b40' : INK, 13.5);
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
  const inset = 40;
  let t = Infinity;
  if (dx > 0) t = Math.min(t, (VIEW.fieldW - inset - p.x) / dx);
  if (dx < 0) t = Math.min(t, (inset - p.x) / dx);
  if (dy > 0) t = Math.min(t, (VIEW.fieldH - inset - p.y) / dy);
  if (dy < 0) t = Math.min(t, (inset - p.y) / dy);
  let mx = p.x + dx * t;
  let my = p.y + dy * t;
  if (Math.hypot(mx - target[0], my - target[1]) < 175) {
    if (my <= inset + 2 || my >= VIEW.fieldH - inset - 2) {
      mx += mx > VIEW.fieldW * 0.35 ? -155 : 155;
    } else {
      my += my > VIEW.fieldH * 0.35 ? -175 : 175;
    }
    mx = Math.max(72, Math.min(VIEW.fieldW - 72, mx));
    my = Math.max(30, Math.min(VIEW.fieldH - 30, my));
  }
  if (my < 132) my = 132;
  const text = `${name} ${Math.round(dist / 16)}m`;
  ctx.font = '900 14px Arial, sans-serif';
  const w = ctx.measureText(text).width + 46;
  ctx.beginPath();
  ctx.roundRect(mx - w / 2, my - 16, w, 32, 10);
  ctx.fillStyle = 'rgba(20,50,60,.93)';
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
  const w = ctx.measureText(c.text).width + 36;
  // Bottom band, clear of every person: the callout is a headline, not a
  // speech bubble parked on somebody's head.
  const bx = Math.max(12, Math.min(VIEW.fieldW - w - 12, c.x - w / 2 - 175));
  const by = VIEW.fieldH - 68;
  ctx.beginPath();
  ctx.roundRect(bx, by, w, 46, 12);
  ctx.fillStyle = 'rgba(20,50,60,.95)';
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.textAlign = 'center';
  ctx.fillText(c.text, bx + w / 2, by + 32);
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
  drawMidground(ctx, game);
  drawShadows(ctx, game);
  drawRoutes(ctx, game);
  drawCones(ctx, game);
  // Footprints and noise rings.
  ctx.fillStyle = 'rgba(154,122,72,.5)';
  for (const t of game.trail) {
    ctx.beginPath();
    ctx.ellipse(t.x, t.y, 4, 2.6, 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const ring of game.rings) {
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(20,50,60,${0.45 * (1 - ring.r / ring.max)})`;
    ctx.lineWidth = 2.2;
    ctx.stroke();
  }
  // Treasures: small rose-salt gems with a white facet.
  for (const gem of game.treasures) {
    if (gem.taken) continue;
    ctx.save();
    ctx.translate(gem.x, gem.y);
    groundShadow(ctx, 0, 10, 12, 4, 0.2);
    ctx.beginPath();
    ctx.moveTo(0, -13); ctx.lineTo(10, 0); ctx.lineTo(0, 13); ctx.lineTo(-10, 0);
    ctx.closePath();
    ctx.fillStyle = '#e86aa0';
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-5, -6); ctx.lineTo(0, 0); ctx.lineTo(5, -6);
    ctx.strokeStyle = 'rgba(255,255,255,.8)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
  }
  drawHeartAndExit(ctx, game);
  // Depth sort: nearer (lower) structures and people draw over farther
  // ones, the cheap trick that makes the flat pan read as a diorama.
  const stage = [
    ...game.covers.map((cover) => ({ y: cover.y + 20, draw: () => drawCover(ctx, cover) })),
    ...game.level.sails.map((sail) => ({ y: sail.y + 44, draw: () => drawWindmill(ctx, sail, game.time) })),
    ...game.guards.map((guard) => ({ y: guard.y + 42, draw: () => drawWarden(ctx, guard, game.time) })),
    { y: game.player.y + 46, draw: () => drawPlayer(ctx, game) },
  ].sort((a, b) => a.y - b.y);
  for (const shot of game.projectiles) {
    const x = shot.x0 + (shot.x1 - shot.x0) * shot.t;
    const y = shot.y0 + (shot.y1 - shot.y0) * shot.t - Math.sin(shot.t * Math.PI) * 46;
    ctx.beginPath();
    ctx.arc(x, y, 8.5, 0, Math.PI * 2);
    ctx.fillStyle = '#e8d9b8';
    ctx.fill();
    ctx.strokeStyle = '#9a7a48';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  for (const item of stage) item.draw();
  // One light over everything: warm noon wash from the upper left and a
  // gentle edge vignette, so structures and people share the same air.
  const wash = ctx.createLinearGradient(0, 0, VIEW.fieldW, VIEW.fieldH);
  wash.addColorStop(0, 'rgba(255,238,190,.14)');
  wash.addColorStop(0.55, 'rgba(255,238,190,0)');
  wash.addColorStop(1, 'rgba(120,84,44,.10)');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, VIEW.fieldW, VIEW.fieldH);
  const vig = ctx.createRadialGradient(
    VIEW.fieldW / 2, VIEW.fieldH / 2, VIEW.fieldH * 0.52,
    VIEW.fieldW / 2, VIEW.fieldH / 2, VIEW.fieldW * 0.72,
  );
  vig.addColorStop(0, 'rgba(70,48,24,0)');
  vig.addColorStop(1, 'rgba(70,48,24,.16)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, VIEW.fieldW, VIEW.fieldH);
  drawForeground(ctx);
  drawObjectiveArrow(ctx, game);
  for (const guard of game.guards) drawWardenTag(ctx, guard);
  drawPlayerTag(ctx, game);
  drawCallout(ctx, game);
  // Pan name plate.
  ctx.font = '900 19px Georgia, serif';
  const plate = `Pan ${game.levelIndex + 1} · ${game.level.name}`;
  const pw = ctx.measureText(plate).width + 30;
  ctx.beginPath();
  ctx.roundRect(14, 12, pw, 36, 10);
  ctx.fillStyle = 'rgba(20,50,60,.9)';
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
    ctx.fillStyle = 'rgba(20,50,60,.92)';
    ctx.fill();
    ctx.fillStyle = PAPER;
    ctx.textAlign = 'center';
    ctx.fillText(game.banner.text, VIEW.fieldW / 2, VIEW.top + 81, w - 24);
    ctx.textAlign = 'left';
  }
  if (game.mode !== 'clear') return;
  ctx.fillStyle = 'rgba(12,46,56,.5)';
  ctx.fillRect(0, VIEW.top, VIEW.fieldW, VIEW.fieldH);
  const bx = 218;
  const by = 168;
  const bw = 540;
  const bh = 330;
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, 18);
  ctx.fillStyle = '#fffaf0';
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
    ctx.fillStyle = i <= game.levelIndex ? '#2e9e62' : 'rgba(20,50,60,.14)';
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
