// ROLE: the evidence rail — the lost shadow, detection state, warden
// roster, ally faction help, legend, tools, and the not-the-girl hook.
// The rail is framed as the salt-works ledger board: dark teal board,
// timber edge against the painted field, gold rules and wooden tool
// tags, so the evidence layer belongs to the same picture.

import { VIEW } from './render.js';
import { TOOLS, STORY, countContent } from './levels.js';
import { worstState } from './guards.js';

const INK = '#10262e';
const PAPER = '#f7ecd2';
const GOLD = '#ffd23e';

function box(ctx, x, y, w, h, fill) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 9);
  ctx.fillStyle = fill;
  ctx.fill();
}

// Timber edge: vertical planks with grain, the ledger board's frame
// where it meets the painted field and under the top bar.
function timberEdge(ctx, x, y, w, h) {
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, '#5d4326');
  grad.addColorStop(0.5, '#8a5a33');
  grad.addColorStop(1, '#4e3618');
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(40,24,8,.6)';
  ctx.lineWidth = 1.2;
  const step = w > h ? 46 : 13;
  for (let p = step; p < (w > h ? w : h); p += step) {
    ctx.beginPath();
    if (w > h) { ctx.moveTo(x + p, y); ctx.lineTo(x + p - 2, y + h); }
    else { ctx.moveTo(x, y + p); ctx.lineTo(x + w, y + p - 2); }
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,210,62,.5)';
  if (w > h) ctx.fillRect(x, y + h - 2, w, 2);
  else ctx.fillRect(x + w - 2, y, 2, h);
}

export function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function drawHud(ctx, game) {
  const counts = countContent();
  ctx.fillStyle = INK;
  ctx.fillRect(0, 0, VIEW.w, VIEW.top);
  ctx.fillStyle = GOLD;
  ctx.font = '900 25px Georgia, serif';
  ctx.fillText('GLARELINE', 18, 36);
  ctx.fillStyle = PAPER;
  ctx.font = '700 16.5px Georgia, serif';
  ctx.fillText(
    game.hasHeart
      ? 'Pin pulled — run the turning shade before she forgets you'
      : 'You are not the girl in red — you are the shadow she lost at noon',
    196, 34,
  );
  ctx.textAlign = 'right';
  ctx.font = '900 21px Arial, sans-serif';
  // The noon countdown: thirteen minutes before she forgets her shadow.
  ctx.fillStyle = '#ff8a70';
  ctx.fillText(`NOON ${formatTime(Math.max(0, 780 - game.elapsed))}`, 1138, 35);
  ctx.font = '700 15px Arial, sans-serif';
  ctx.fillStyle = game.spotted ? '#ff8a70' : '#8fe3b0';
  ctx.fillText(game.spotted ? `SPOTTED ×${game.spotted}` : 'UNSEEN', 1258, 34);
  ctx.textAlign = 'left';

  timberEdge(ctx, 0, VIEW.top - 5, VIEW.w, 5);
  const x = VIEW.railX;
  ctx.fillStyle = '#14333d';
  ctx.fillRect(x, VIEW.top, VIEW.w - x, VIEW.bottom - VIEW.top);
  timberEdge(ctx, x, VIEW.top, 7, VIEW.bottom - VIEW.top);
  const state = worstState(game.guards);
  const stateColor = state === 'HUNTING' ? '#e8482c' : state === 'CALM' ? '#2e9e62' : GOLD;
  box(ctx, x + 14, VIEW.top + 12, 276, 62, stateColor);
  ctx.beginPath();
  ctx.roundRect(x + 14, VIEW.top + 12, 276, 62, 9);
  ctx.strokeStyle = 'rgba(62,38,16,.65)';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(x + 18.5, VIEW.top + 16.5, 267, 53, 6);
  ctx.strokeStyle = 'rgba(255,250,238,.4)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = state === 'SUSPICIOUS' || state === 'SEARCHING' ? INK : '#fff';
  ctx.font = '900 30px Arial, sans-serif';
  ctx.fillText(state === 'SUSPICIOUS' ? 'SUSPICIOUS ?' : state, x + 30, VIEW.top + 53);

  const peak = Math.round(Math.max(0, ...game.guards.map((g) => g.suspicion)));
  ctx.fillStyle = PAPER;
  ctx.font = '700 14px Arial, sans-serif';
  ctx.fillText('DETECTION', x + 16, VIEW.top + 98);
  ctx.textAlign = 'right';
  ctx.fillText(`${peak}%`, x + 288, VIEW.top + 98);
  ctx.textAlign = 'left';
  // Detection trough: carved channel in the ledger board, amber fill.
  box(ctx, x + 14, VIEW.top + 106, 276, 14, 'rgba(0,0,0,.42)');
  ctx.beginPath();
  ctx.roundRect(x + 14, VIEW.top + 106, 276, 14, 7);
  ctx.strokeStyle = 'rgba(168,116,63,.8)';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  if (peak > 0) {
    const fillW = Math.max(14, 276 * peak / 100);
    const fillGrad = ctx.createLinearGradient(x + 14, 0, x + 14 + fillW, 0);
    fillGrad.addColorStop(0, peak > 70 ? '#c73e2c' : '#e8a020');
    fillGrad.addColorStop(1, peak > 70 ? '#ff6a4a' : GOLD);
    box(ctx, x + 14, VIEW.top + 106, fillW, 14, fillGrad);
  }

  const rows = [
    ['VISIBILITY', game.player.inMist ? 'IN SALT MIST' : game.player.inShade ? 'IN SAIL-SHADE' : 'IN THE GLARE'],
    ['STANCE', game.player.stance.toUpperCase()],
    ['NOISE', game.player.noiseLabel],
    ['SHADOW PIN', game.hasHeart ? 'PULLED' : 'STILL PINNED'],
    ['TREASURES', `${game.treasuresTaken}/${game.treasures.length} this pan`],
    ['ALLIES', game.player.allyCover ? 'WORKER COVER — HALF SEEN' : 'WORKER + DOG HELP YOU'],
  ];
  let y = VIEW.top + 138;
  for (const [name, value] of rows) {
    ctx.fillStyle = 'rgba(247,236,210,.62)';
    ctx.font = '700 12.5px Arial, sans-serif';
    ctx.fillText(name, x + 16, y);
    ctx.fillStyle = value.includes('SHADE') || value === 'PULLED' || value.includes('COVER') ? '#8fe3b0' : PAPER;
    ctx.font = '800 14.5px Arial, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(value, x + 288, y);
    ctx.textAlign = 'left';
    y += 17;
  }

  y += 2;
  ctx.fillStyle = GOLD;
  ctx.font = '900 14px Arial, sans-serif';
  ctx.fillText('WARDENS ON THIS PAN', x + 16, y);
  y += 6;
  for (const guard of game.guards) {
    y += 15.5;
    ctx.beginPath();
    ctx.arc(x + 24, y - 5, 6, 0, Math.PI * 2);
    ctx.fillStyle = guard.state === 'hunt' ? '#e8482c' : guard.suspicion > 34 ? GOLD : '#2ea8a0';
    ctx.fill();
    ctx.fillStyle = PAPER;
    ctx.font = '700 14px Arial, sans-serif';
    ctx.fillText(guard.name, x + 38, y);
    ctx.textAlign = 'right';
    ctx.font = '700 12.5px Arial, sans-serif';
    ctx.fillStyle = 'rgba(247,236,210,.75)';
    const labelText = guard.blind > 0 ? 'BLINDED' : guard.state.toUpperCase();
    ctx.fillText(guard.suspicion > 8 ? `${labelText} ${Math.round(guard.suspicion)}%` : labelText, x + 288, y);
    ctx.textAlign = 'left';
  }

  y += 16;
  ctx.fillStyle = GOLD;
  ctx.font = '900 14px Arial, sans-serif';
  ctx.fillText('READ THE SALT', x + 16, y);
  const legend = [
    ['#f5a420', 'vision cone — stay out, or break sight'],
    ['#0a404a', 'sail-shadow — where you can breathe'],
    ['#ffffff', 'salt mound / cart / reed — cover'],
    ['#f49bb4', 'brine pool — slow and splashing'],
    ['#c73e2c', 'the girl in red — your lost host'],
    ['#2e9e62', 'ALLY salt folk — cover + dog bark'],
  ];
  for (const [color, text] of legend) {
    y += 14.5;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x + 16, y - 11, 18, 13, 3);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.5)';
    ctx.stroke();
    ctx.fillStyle = PAPER;
    ctx.font = '13px Arial, sans-serif';
    ctx.fillText(text, x + 42, y);
  }

  // STORY: six lines of stakes — you are the shadow, not the girl.
  y += 15;
  ctx.fillStyle = GOLD;
  ctx.font = '900 13.5px Arial, sans-serif';
  ctx.fillText('STORY — YOU ARE THE SHADOW', x + 16, y);
  ctx.fillStyle = 'rgba(247,236,210,.92)';
  ctx.font = 'italic 700 12px Georgia, serif';
  for (const line of STORY.rail) {
    y += 10;
    ctx.fillText(line, x + 16, y);
  }
  y += 12;
  ctx.fillStyle = 'rgba(247,236,210,.8)';
  ctx.font = '700 12.5px Arial, sans-serif';
  ctx.fillText(`${counts.pans} pans · ${counts.wardens} wardens · ${counts.allies} allies`, x + 16, y);
  ctx.fillText(`${counts.sailShadows} sail-shadows · ${counts.covers} covers · ${counts.pools} pools`, x + 16, y + 13);
  ctx.fillText(`${counts.treasures} treasures · ${counts.tools} tools`, x + 16, y + 26);

  y += 40;
  ctx.fillStyle = GOLD;
  ctx.font = '900 13px Arial, sans-serif';
  ctx.fillText('THE EIGHT PANS', x + 16, y);
  for (let i = 0; i < counts.pans; i += 1) {
    const cx = x + 27 + i * 34;
    // Wooden pan pegs on the ledger board, painted by state.
    ctx.beginPath();
    ctx.arc(cx, y + 17, 11, 0, Math.PI * 2);
    const pegGrad = ctx.createRadialGradient(cx - 4, y + 13, 2, cx, y + 17, 11);
    if (i < game.levelIndex) { pegGrad.addColorStop(0, '#4cc47e'); pegGrad.addColorStop(1, '#1d6b40'); }
    else if (i === game.levelIndex) { pegGrad.addColorStop(0, '#ffe27a'); pegGrad.addColorStop(1, '#d9a51f'); }
    else { pegGrad.addColorStop(0, '#8a6a48'); pegGrad.addColorStop(1, '#5d4326'); }
    ctx.fillStyle = pegGrad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(40,24,8,.8)';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, y + 17, 8, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,250,238,.35)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = i === game.levelIndex ? INK : PAPER;
    ctx.font = '900 13px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(i < game.levelIndex ? '✓' : String(i + 1), cx, y + 22);
    ctx.textAlign = 'left';
  }

  ctx.fillStyle = INK;
  ctx.fillRect(0, VIEW.bottom, VIEW.w, VIEW.h - VIEW.bottom);
  timberEdge(ctx, 0, VIEW.bottom, VIEW.w, 5);
  let tx = 16;
  for (const tool of TOOLS) {
    // Wooden tool tag with a parchment key chip.
    box(ctx, tx, VIEW.bottom + 9, 176, 38, 'rgba(122,84,40,.32)');
    ctx.beginPath();
    ctx.roundRect(tx, VIEW.bottom + 9, 176, 38, 9);
    ctx.strokeStyle = 'rgba(168,116,63,.75)';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(168,116,63,.3)';
    ctx.lineWidth = 1;
    for (const gy of [VIEW.bottom + 20, VIEW.bottom + 36]) {
      ctx.beginPath();
      ctx.moveTo(tx + 6, gy);
      ctx.quadraticCurveTo(tx + 88, gy + 2, tx + 170, gy - 1);
      ctx.stroke();
    }
    ctx.fillStyle = GOLD;
    ctx.font = '900 12px Arial, sans-serif';
    ctx.fillText(tool.key, tx + 10, VIEW.bottom + 33);
    ctx.fillStyle = PAPER;
    ctx.font = '700 13.5px Arial, sans-serif';
    ctx.fillText(`${tool.name} ×${game.toolStock[tool.id]}`, tx + 56, VIEW.bottom + 33);
    tx += 186;
  }
  ctx.fillStyle = 'rgba(247,236,210,.85)';
  ctx.font = '12.5px Arial, sans-serif';
  ctx.fillText('WASD move · SHIFT sneak · SPACE sprint · E take · R restart', 772, VIEW.bottom + 33);
}
