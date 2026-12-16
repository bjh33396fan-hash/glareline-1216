// ROLE: the evidence rail — detection state, warden roster, legend, tools, objective.

import { VIEW } from './render.js';
import { TOOLS, countContent } from './levels.js';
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

export function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function drawHud(ctx, game) {
  const counts = countContent();
  // Top objective bar.
  ctx.fillStyle = INK;
  ctx.fillRect(0, 0, VIEW.w, VIEW.top);
  ctx.fillStyle = GOLD;
  ctx.font = '900 25px Georgia, serif';
  ctx.fillText('GLARELINE', 18, 36);
  ctx.fillStyle = PAPER;
  ctx.font = '700 17px Arial, sans-serif';
  const objective = game.hasHeart
    ? 'Objective: reach the EXIT GATE unseen'
    : 'Objective: steal the BLACK SALT HEART, then reach the exit';
  ctx.fillText(objective, 196, 34);
  ctx.textAlign = 'right';
  ctx.font = '900 21px Arial, sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText(formatTime(game.elapsed), 1138, 35);
  ctx.font = '700 15px Arial, sans-serif';
  ctx.fillStyle = game.spotted ? '#ff8a70' : '#8fe3b0';
  ctx.fillText(game.spotted ? `SPOTTED ×${game.spotted}` : 'UNSEEN', 1258, 34);
  ctx.textAlign = 'left';

  // Right evidence rail.
  const x = VIEW.railX;
  ctx.fillStyle = '#14333d';
  ctx.fillRect(x, VIEW.top, VIEW.w - x, VIEW.bottom - VIEW.top);
  const state = worstState(game.guards);
  const stateColor = state === 'HUNTING' ? '#e8482c' : state === 'CALM' ? '#2e9e62' : GOLD;
  box(ctx, x + 14, VIEW.top + 12, 276, 62, stateColor);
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
  box(ctx, x + 14, VIEW.top + 106, 276, 14, 'rgba(255,255,255,.18)');
  if (peak > 0) box(ctx, x + 14, VIEW.top + 106, Math.max(14, 276 * peak / 100), 14, peak > 70 ? '#e8482c' : GOLD);

  const rows = [
    ['VISIBILITY', game.player.inShade ? 'IN SAIL-SHADE' : 'IN THE GLARE'],
    ['STANCE', game.player.stance.toUpperCase()],
    ['NOISE', game.player.noiseLabel],
    ['HEART', game.hasHeart ? 'TAKEN' : 'NOT YET'],
    ['TREASURES', `${game.treasuresTaken}/${game.treasures.length} this pan`],
  ];
  let y = VIEW.top + 146;
  for (const [name, value] of rows) {
    ctx.fillStyle = 'rgba(247,236,210,.62)';
    ctx.font = '700 12.5px Arial, sans-serif';
    ctx.fillText(name, x + 16, y);
    ctx.fillStyle = value.includes('SHADE') || value === 'TAKEN' ? '#8fe3b0' : PAPER;
    ctx.font = '800 14.5px Arial, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(value, x + 288, y);
    ctx.textAlign = 'left';
    y += 24;
  }

  y += 4;
  ctx.fillStyle = GOLD;
  ctx.font = '900 14px Arial, sans-serif';
  ctx.fillText('WARDENS ON THIS PAN', x + 16, y);
  y += 8;
  for (const guard of game.guards) {
    y += 21;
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
    const label = guard.blind > 0 ? 'BLINDED' : guard.state.toUpperCase();
    ctx.fillText(guard.suspicion > 8 ? `${label} ${Math.round(guard.suspicion)}%` : label, x + 288, y);
    ctx.textAlign = 'left';
  }

  y += 30;
  ctx.fillStyle = GOLD;
  ctx.font = '900 14px Arial, sans-serif';
  ctx.fillText('READ THE SALT', x + 16, y);
  const legend = [
    ['#f5a420', 'vision cone — stay out, or break sight'],
    ['#0a404a', 'sail-shadow — slow to be seen here'],
    ['#ffffff', 'salt mound / cart / reed — cover'],
    ['#f49bb4', 'brine pool — slow and splashing'],
    ['#c73e2c', 'you, in the red cloak'],
  ];
  for (const [color, text] of legend) {
    y += 21;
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

  y += 30;
  ctx.fillStyle = 'rgba(247,236,210,.8)';
  ctx.font = '700 13px Arial, sans-serif';
  ctx.fillText(`${counts.pans} pans · ${counts.wardens} wardens · ${counts.sailShadows} sail-shadows`, x + 16, y);
  ctx.fillText(`${counts.covers} covers · ${counts.treasures} treasures · ${counts.tools} tools`, x + 16, y + 20);

  y += 48;
  ctx.fillStyle = GOLD;
  ctx.font = '900 14px Arial, sans-serif';
  ctx.fillText('THE SIX PANS', x + 16, y);
  for (let i = 0; i < counts.pans; i += 1) {
    const cx = x + 34 + i * 44;
    ctx.beginPath();
    ctx.arc(cx, y + 26, 15, 0, Math.PI * 2);
    ctx.fillStyle = i < game.levelIndex ? '#2e9e62' : i === game.levelIndex ? GOLD : 'rgba(255,255,255,.16)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.55)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = i === game.levelIndex ? INK : PAPER;
    ctx.font = '900 13px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(i < game.levelIndex ? '✓' : String(i + 1), cx, y + 31);
    ctx.textAlign = 'left';
  }

  // Bottom tool and key bar.
  ctx.fillStyle = INK;
  ctx.fillRect(0, VIEW.bottom, VIEW.w, VIEW.h - VIEW.bottom);
  let tx = 16;
  for (const tool of TOOLS) {
    const left = game.toolStock[tool.id];
    box(ctx, tx, VIEW.bottom + 9, 238, 38, 'rgba(255,255,255,.09)');
    ctx.fillStyle = GOLD;
    ctx.font = '900 13px Arial, sans-serif';
    ctx.fillText(tool.key, tx + 12, VIEW.bottom + 33);
    ctx.fillStyle = PAPER;
    ctx.font = '700 14.5px Arial, sans-serif';
    ctx.fillText(`${tool.name} ×${left}`, tx + 66, VIEW.bottom + 33);
    tx += 250;
  }
  ctx.fillStyle = 'rgba(247,236,210,.85)';
  ctx.font = '13.5px Arial, sans-serif';
  ctx.fillText('WASD move · SHIFT sneak · SPACE sprint · E take · R restart · M mute', 782, VIEW.bottom + 33);
}
