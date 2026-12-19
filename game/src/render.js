// ROLE: drawing the noon salt works — illustrated sprite people, windmills
// and salt-work buildings standing on an illustrated salt-pan ground,
// code-drawn glare, brine, sail-shade and cones over both, the lost
// shadow riding the girl in red through eight pans. Sprites and ground
// are AI-generated illustrations (see README), colour-matched to one
// warm noon grade so figures sit in the field instead of on it; every
// sprite draw falls back to the code-drawn figure below if the asset
// has not loaded, so the field never blanks. Sprites ship at 2x display
// resolution, unsharp-masked, and are drawn with high-quality smoothing
// on integer pixel bounds so edges stay crisp at judge size. Code-drawn
// furniture (exit gate, labels, gems, badges, banner) is painted in the
// same hand — parchment tags, wood grain, faceted salt crystal — so no
// flat UI shape sits on the watercolour field.

import { conePoints } from './vision.js';
import { shadowWedges, sailAngle, shadeSecondsLeft, inSailShadow } from './sailshadow.js';
import { STORY } from './levels.js';

export const VIEW = { top: 54, fieldW: 976, fieldH: 610, railX: 976, bottom: 664, w: 1280, h: 720 };

// --- Sprite assets -------------------------------------------------------
// Loaded once; `ready` flips when every image has settled (loaded or
// failed), which is what screenshot mode waits for before shot ready.
const SPRITE_NAMES = ['girl', 'warden', 'warden2', 'shadow', 'windmill', 'barn', 'mound', 'cart', 'pool',
  'captain', 'crossbow', 'cook', 'lantern', 'worker', 'dog',
  'merchant', 'lookout', 'courier', 'drummer', 'priestess', 'cat'];

// The shadowless cast: seven illustrated warden kinds share the 36
// patrols — the telescope captain, the crossbow braid, the cook with
// his ladle, the lantern keeper, the masked drummer whose beat sets
// the patrol pace, and the two spear wardens — dealt round-robin by
// guard seed and pan so no pan fields the same face twice and every
// pan reads as a different crew. Same sprite grade as the girl: 2x,
// warm-matched, feathered, contact-shadowed.
const WARDEN_CAST = ['captain', 'crossbow', 'cook', 'lantern', 'drummer', 'warden', 'warden2'];

// The salt folk rotate by pan: the cover ally is by turns the worker,
// the salt merchant, the priestess and the courier boy; the noise
// ally is by turns the black cat and the salt dog. Same help either
// way — cover beside the tall ally, a pulled warden at the small
// one's cry — different faces on every pan.
const COVER_CAST = [
  { sprite: 'worker', label: 'ALLY · SALT WORKER — COVER' },
  { sprite: 'merchant', label: 'ALLY · SALT MERCHANT — COVER' },
  { sprite: 'priestess', label: 'ALLY · SALT PRIESTESS — COVER' },
  { sprite: 'lookout', label: 'ALLY · OLD LOOKOUT — COVER' },
  { sprite: 'courier', label: 'ALLY · COURIER BOY — COVER' },
];
const NOISE_CAST = [
  { sprite: 'cat', label: 'ALLY · BLACK CAT — MEOWS', cry: 'ALLY · BLACK CAT — MEOW!' },
  { sprite: 'dog', label: 'ALLY · SALT DOG — BARKS', cry: 'ALLY · SALT DOG — WOOF!' },
];
function wardenSprite(guard, game) {
  const pan = game ? game.levelIndex : 0;
  return WARDEN_CAST[(guard.seed * 5 + pan) % WARDEN_CAST.length];
}
export const sprites = {};
export const spritesReady = new Promise((resolve) => {
  let settled = 0;
  const total = SPRITE_NAMES.length + 1; // + the illustrated ground
  const done = () => { settled += 1; if (settled >= total) resolve(); };
  for (const name of SPRITE_NAMES) {
    const img = new Image();
    img.onload = () => { sprites[name] = img; done(); };
    img.onerror = done;
    img.src = `assets/${name}.png`;
  }
  const bg = new Image();
  bg.onload = () => { sprites.bg = bg; done(); };
  bg.onerror = done;
  bg.src = 'assets/bg.jpg';
  setTimeout(resolve, 4000);
});

// Draw a sprite standing on (x, groundY) at the given height, with an
// optional facing flip, bob offset and sway rotation for animation.
// opts.squash (0..1) is the walk-cycle footfall: the figure compresses
// a breath vertically and widens a breath horizontally around its feet,
// so a still illustration reads as weight shifting step to step.
// Returns false when the asset is unavailable so callers can fall back.
function drawSprite(ctx, name, x, groundY, height, opts = {}) {
  const img = sprites[name];
  if (!img) return false;
  // Integer destination bounds: fractional sizes force a second resample
  // pass that softens the 2x source; whole pixels keep edges sharp.
  const squash = opts.squash || 0;
  const h = Math.round(height * (1 - squash * 0.045));
  const w = Math.round(h * (img.naturalWidth / img.naturalHeight) * (1 + squash * 0.05));
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.translate(Math.round(x), Math.round(groundY + (opts.bob || 0)));
  if (opts.flip) ctx.scale(-1, 1);
  if (opts.sway) ctx.rotate(opts.sway);
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
  // Ambient grade: figures in sail-shade cool and darken with the field,
  // figures in glare keep the warm noon light, so sprites share the
  // ground's light instead of floating over it as stickers.
  ctx.filter = opts.shade
    ? 'brightness(.78) saturate(.82) hue-rotate(8deg)'
    : 'brightness(1.03) saturate(1.04) sepia(.12)';
  ctx.drawImage(img, -Math.round(w / 2), -h, w, h);
  ctx.restore();
  return true;
}

// Soft contact shadow: a radial pool of shade under the feet, darkest
// at the centre and feathering out, grounding every sprite on the pan.
function groundShadow(ctx, x, y, rx) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, 0.3);
  const grad = ctx.createRadialGradient(0, 0, rx * 0.15, 0, 0, rx);
  grad.addColorStop(0, 'rgba(74,48,24,.5)');
  grad.addColorStop(0.62, 'rgba(74,48,24,.28)');
  grad.addColorStop(1, 'rgba(74,48,24,0)');
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.restore();
}

// One walk cycle for every figure: phase advances with stride rate,
// bob peaks mid-step, squash peaks at footfall, sway rolls the
// shoulders. Rate and lift scale with urgency, so a hunting warden
// visibly hurries and a sneaking girl visibly creeps.
function walkCycle(time, seed, rate, lift) {
  const phase = time * rate + seed * 3.1;
  const step = Math.sin(phase);
  return {
    bob: -Math.abs(step) * lift,
    squash: Math.max(0, Math.cos(phase * 2)) * 0.9,
    sway: step * 0.028,
    footfall: Math.abs(Math.cos(phase)),
  };
}

// Salt dust kicked at the feet on hard steps: two pale puffs that
// swell and fade with the footfall, grounding the stride in the pan.
function saltDust(ctx, x, y, strength, spread) {
  if (strength < 0.55) return;
  ctx.save();
  ctx.fillStyle = `rgba(250,244,226,${0.34 * (strength - 0.4)})`;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(x + side * spread, y, 7 + strength * 6, 3.4 + strength * 2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// State badge over a warden's head, big enough to read at judge size:
// a calm dot on patrol, an amber ? when suspicious, a teal ? while
// investigating or searching, a pulsing red ! on the hunt, a star
// when blinded. The name tag below it keeps name and percentage.
function stateBadge(ctx, guard, x, y, time) {
  const hunt = guard.state === 'hunt';
  const alert = hunt || guard.blind > 0 || guard.state !== 'patrol' || guard.suspicion > 30;
  const glyph = guard.blind > 0 ? '✦' : hunt ? '!'
    : guard.state === 'investigate' || guard.state === 'search' ? '?' : '?';
  const fill = guard.blind > 0 ? '#7a5fd0' : hunt ? '#c22e18'
    : guard.state === 'investigate' || guard.state === 'search' ? '#14606e' : '#e8930c';
  const r = alert ? 11 + (hunt ? Math.sin(time * 7) * 1.6 : 0) : 5;
  ctx.save();
  if (hunt) {
    ctx.beginPath();
    ctx.arc(x, y, r + 5 + Math.sin(time * 7) * 2.4, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(232,72,44,.75)';
    ctx.lineWidth = 2.6;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = alert ? fill : 'rgba(20,96,110,.55)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(247,236,210,.95)';
  ctx.lineWidth = 2;
  ctx.stroke();
  if (alert) {
    ctx.fillStyle = '#fff8ea';
    ctx.font = `900 ${hunt ? 16 : 14}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(glyph, x, y + 1);
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
  }
  ctx.restore();
}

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

// Parchment tag: translucent warm paper, hand-inked double edge and
// a soft drop shadow. The fill stays see-through on purpose — text
// must never blanket the painting; the salt pan shows through every
// tag while the inked edge and haloed text keep it readable.
function parchment(ctx, bx, by, w, h, r = 6) {
  ctx.save();
  ctx.shadowColor = 'rgba(74,48,24,.28)';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 2;
  const grad = ctx.createLinearGradient(bx, by, bx, by + h);
  grad.addColorStop(0, 'rgba(253,244,220,.58)');
  grad.addColorStop(1, 'rgba(240,220,182,.52)');
  ctx.beginPath();
  ctx.roundRect(bx, by, w, h, r);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.roundRect(bx, by, w, h, r);
  ctx.strokeStyle = 'rgba(122,84,40,.75)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(bx + 2.5, by + 2.5, w - 5, h - 5, Math.max(2, r - 2));
  ctx.strokeStyle = 'rgba(122,84,40,.3)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

// Wood grain: vertical planks with wavy grain lines and iron bands,
// shared by the exit gate, banner and name plate.
function woodPlanks(ctx, bx, by, w, h, base = '#8a5a33') {
  const grad = ctx.createLinearGradient(bx, by, bx + w, by);
  grad.addColorStop(0, base);
  grad.addColorStop(0.5, '#a8743f');
  grad.addColorStop(1, '#7a4e28');
  ctx.fillStyle = grad;
  ctx.fillRect(bx, by, w, h);
  ctx.strokeStyle = 'rgba(62,38,16,.55)';
  ctx.lineWidth = 1.4;
  const planks = Math.max(2, Math.round(w / 15));
  for (let i = 1; i < planks; i += 1) {
    const px = bx + (w / planks) * i;
    ctx.beginPath();
    ctx.moveTo(px, by);
    ctx.quadraticCurveTo(px + 2, by + h / 2, px - 1, by + h);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,226,180,.28)';
  ctx.lineWidth = 1;
  for (let i = 0; i < planks; i += 1) {
    const px = bx + (w / planks) * (i + 0.45);
    ctx.beginPath();
    ctx.moveTo(px, by + 3);
    ctx.quadraticCurveTo(px - 2, by + h / 2, px + 1, by + h - 3);
    ctx.stroke();
  }
}

function label(ctx, text, x, y, fill = INK, size = 13) {
  ctx.font = `800 ${size}px Arial, sans-serif`;
  const w = ctx.measureText(text).width + 18;
  const bx = Math.max(6, Math.min(VIEW.fieldW - w - 6, x - w / 2));
  parchment(ctx, bx, y - size - 7, w, size + 11, 6);
  // Haloed ink: a pale stroke under the fill carries readability now
  // that the tag itself is translucent over the painting.
  ctx.textAlign = 'center';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(253,246,226,.85)';
  ctx.lineWidth = 3;
  ctx.strokeText(text, bx + w / 2, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, bx + w / 2, y);
  ctx.textAlign = 'left';
}

// Per-pan grade over the shared illustrated ground: eight pans read as
// eight places (rose dawn pans, teal brine pans, white noon pans) from
// one painting, cropped at a different offset each pan.
const PAN_TINTS = [
  'rgba(255,214,170,.10)', 'rgba(170,225,215,.12)', 'rgba(255,190,180,.10)',
  'rgba(190,215,255,.10)', 'rgba(255,230,180,.12)', 'rgba(180,235,205,.12)',
  'rgba(255,200,205,.12)', 'rgba(255,220,160,.14)',
];

function drawGround(ctx, game) {
  const rand = seeded(game.levelIndex + 7);
  if (sprites.bg) {
    // Illustrated salt-pan ground: same watercolour hand as the sprites,
    // so people and field share one picture. Crop drifts per pan.
    const img = sprites.bg;
    const cropW = img.naturalWidth * 0.82;
    const cropH = cropW * (VIEW.fieldH / VIEW.fieldW);
    const ox = Math.round((game.levelIndex % 4) * (img.naturalWidth - cropW) / 3);
    const oy = Math.round((game.levelIndex % 2) * Math.max(0, img.naturalHeight - cropH));
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, ox, oy, Math.round(cropW), Math.round(cropH), 0, 0, VIEW.fieldW, VIEW.fieldH);
    ctx.fillStyle = PAN_TINTS[game.levelIndex % PAN_TINTS.length];
    ctx.fillRect(0, 0, VIEW.fieldW, VIEW.fieldH);
    // Warm noon wash, stronger toward the horizon, unifying the grade.
    const wash = ctx.createLinearGradient(0, 0, 0, VIEW.fieldH);
    wash.addColorStop(0, 'rgba(255,226,170,.16)');
    wash.addColorStop(1, 'rgba(214,150,80,.10)');
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, VIEW.fieldW, VIEW.fieldH);
    // Noon sun glow high over the pans and a soft vignette at the
    // edges: light falls across the painting instead of lying flat,
    // and the eye is led to the play centre.
    const sun = ctx.createRadialGradient(VIEW.fieldW * 0.72, -80, 60, VIEW.fieldW * 0.72, -80, 720);
    sun.addColorStop(0, 'rgba(255,240,200,.34)');
    sun.addColorStop(0.55, 'rgba(255,226,170,.10)');
    sun.addColorStop(1, 'rgba(255,226,170,0)');
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, VIEW.fieldW, VIEW.fieldH);
    const vig = ctx.createRadialGradient(
      VIEW.fieldW / 2, VIEW.fieldH / 2, VIEW.fieldH * 0.52,
      VIEW.fieldW / 2, VIEW.fieldH / 2, VIEW.fieldW * 0.72);
    vig.addColorStop(0, 'rgba(60,36,14,0)');
    vig.addColorStop(1, 'rgba(60,36,14,.20)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, VIEW.fieldW, VIEW.fieldH);
    // Foreground salt sparkle along the near edge: a nearer plane
    // than the pans, so the field gains depth front to back.
    ctx.strokeStyle = 'rgba(255,255,255,.75)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 36; i += 1) {
      const x = rand() * VIEW.fieldW;
      const y = VIEW.fieldH - 8 - rand() * 66;
      const s = 3 + rand() * 4;
      ctx.beginPath();
      ctx.moveTo(x - s, y); ctx.lineTo(x + s, y);
      ctx.moveTo(x, y - s); ctx.lineTo(x, y + s);
      ctx.stroke();
    }
    // Faint levee lines only, keeping the gameplay grid legible over art.
    ctx.strokeStyle = 'rgba(150,100,55,.20)';
    ctx.lineWidth = 3;
    for (let x = 122; x < VIEW.fieldW; x += 163) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 18, VIEW.fieldH); ctx.stroke();
    }
    for (let y = 102; y < VIEW.fieldH; y += 127) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(VIEW.fieldW, y - 14); ctx.stroke();
    }
    return;
  }
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.fieldH);
  grad.addColorStop(0, '#f3dfae');
  grad.addColorStop(1, '#e3c184');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.fieldW, VIEW.fieldH);
  // Checker of worked pan cells: alternating warm tints give the flat salt a grid.
  for (let cx = 0; cx < 6; cx += 1) {
    for (let cy = 0; cy < 5; cy += 1) {
      if ((cx + cy + game.levelIndex) % 2 === 0) continue;
      ctx.fillStyle = 'rgba(146,166,140,.34)';
      ctx.fillRect(cx * 163, cy * 122, 163, 122);
    }
  }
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
  // Salt-crystal sparkles and old cart ruts pressed into the crust.
  ctx.strokeStyle = 'rgba(255,255,255,.85)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 52; i += 1) {
    const x = rand() * VIEW.fieldW;
    const y = rand() * VIEW.fieldH;
    ctx.beginPath();
    ctx.moveTo(x - 4, y); ctx.lineTo(x + 4, y);
    ctx.moveTo(x, y - 4); ctx.lineTo(x, y + 4);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(150,105,55,.4)';
  ctx.lineWidth = 3;
  for (const off of [-9, 9]) {
    ctx.beginPath();
    ctx.moveTo(-10, 452 + off);
    ctx.bezierCurveTo(300, 410 + off, 640, 492 + off, VIEW.fieldW + 10, 430 + off);
    ctx.stroke();
  }
  for (let i = 0; i < 26; i += 1) {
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
    if (sprites.pool) {
      // Illustrated brine pool: pink water in a white salt-crust rim,
      // stretched to the pool's gameplay ellipse.
      const w = Math.round(p.rx * 1.85);
      const h = Math.round(p.ry * 2.35);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(sprites.pool, Math.round(p.x - w / 2), Math.round(p.y - h / 2), w, h);
      continue;
    }
    // Irregular brine shoreline instead of a perfect ellipse: seeded
    // radius wobble with a white salt-crust rim, same pink v5 water.
    const rand = seeded(Math.round(p.x * 3 + p.y));
    const wobble = Array.from({ length: 14 }, () => 0.88 + rand() * 0.2);
    const shore = (scale) => {
      ctx.beginPath();
      for (let i = 0; i <= 14; i += 1) {
        const a = (i / 14) * Math.PI * 2;
        const w = wobble[i % 14] * scale;
        const x = p.x + Math.cos(a) * p.rx * w;
        const y = p.y + Math.sin(a) * p.ry * w;
        if (i === 0) ctx.moveTo(x, y);
        else {
          const pa = ((i - 0.5) / 14) * Math.PI * 2;
          ctx.quadraticCurveTo(
            p.x + Math.cos(pa) * p.rx * w * 1.02,
            p.y + Math.sin(pa) * p.ry * w * 1.02,
            x, y,
          );
        }
      }
      ctx.closePath();
    };
    shore(0.87);
    ctx.fillStyle = 'rgba(255,252,244,.9)';
    ctx.fill();
    shore(0.82);
    ctx.fillStyle = '#e58aa5';
    ctx.fill();
    ctx.strokeStyle = '#c95f82';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(p.x - p.rx * 0.25, p.y - p.ry * 0.25, p.rx * 0.45, p.ry * 0.4, -0.3, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,220,232,.65)';
    ctx.fill();
    // Brine glints: two bright arcs so pools read as liquid, not paint.
    ctx.strokeStyle = 'rgba(255,255,255,.8)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.rx * 0.72, p.ry * 0.66, 0, Math.PI * 1.08, Math.PI * 1.52);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.rx * 0.5, p.ry * 0.44, 0, Math.PI * 0.12, Math.PI * 0.44);
    ctx.stroke();
  }
}

// Midground works buildings along the pan edges: storehouse, drying racks,
// cart track and channel bridges, so each pan has built depth behind the play.
function drawMidground(ctx, game) {
  const flip = game.levelIndex % 2 === 1;
  const hutX = flip ? 58 : VIEW.fieldW - 168;
  if (sprites.barn) {
    // Illustrated salt storehouse on the top edge, sacks and barrel included.
    groundShadow(ctx, hutX + 55, 112, 78);
    drawSprite(ctx, 'barn', hutX + 55, 122, 106, { flip });
  } else {
  // Salt storehouse with a gabled roof and stacked sacks.
  ctx.fillStyle = 'rgba(120,85,45,.35)';
  ctx.beginPath(); ctx.ellipse(hutX + 55, 104, 62, 12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8dcc0';
  ctx.fillRect(hutX, 52, 110, 52);
  ctx.strokeStyle = '#8a6a3c'; ctx.lineWidth = 2.4;
  ctx.strokeRect(hutX, 52, 110, 52);
  ctx.beginPath();
  ctx.moveTo(hutX - 10, 54); ctx.lineTo(hutX + 55, 18); ctx.lineTo(hutX + 120, 54); ctx.closePath();
  ctx.fillStyle = '#b0563a'; ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#5d4326';
  ctx.fillRect(hutX + 42, 70, 26, 34);
  ctx.strokeStyle = 'rgba(138,106,60,.7)'; ctx.lineWidth = 1.6;
  for (let i = 1; i < 4; i += 1) {
    ctx.beginPath(); ctx.moveTo(hutX, 52 + i * 13); ctx.lineTo(hutX + 110, 52 + i * 13); ctx.stroke();
  }
  }
  // Drying racks: posts with white salt sheets along the top edge.
  const rackX = flip ? VIEW.fieldW - 330 : 220;
  for (let r = 0; r < 3; r += 1) {
    const x = rackX + r * 78;
    ctx.strokeStyle = '#7a5a34'; ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(x, 78); ctx.lineTo(x, 30); ctx.moveTo(x + 62, 78); ctx.lineTo(x + 62, 30);
    ctx.moveTo(x - 4, 32); ctx.lineTo(x + 66, 32);
    ctx.stroke();
    // Salt sheet sagging between the rails, warm shadow under the fold.
    const sheet = ctx.createLinearGradient(x, 34, x, 68);
    sheet.addColorStop(0, 'rgba(255,252,244,.95)');
    sheet.addColorStop(1, 'rgba(238,220,188,.92)');
    ctx.beginPath();
    ctx.moveTo(x + 4, 34);
    ctx.lineTo(x + 58, 34);
    ctx.quadraticCurveTo(x + 56, 56, x + 50, 68);
    ctx.quadraticCurveTo(x + 31, 62, x + 12, 68);
    ctx.quadraticCurveTo(x + 6, 56, x + 4, 34);
    ctx.closePath();
    ctx.fillStyle = sheet;
    ctx.fill();
    ctx.strokeStyle = 'rgba(170,125,70,.6)'; ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 6, 51);
    ctx.quadraticCurveTo(x + 31, 56, x + 56, 51);
    ctx.strokeStyle = 'rgba(170,125,70,.45)';
    ctx.stroke();
    ctx.fillStyle = '#7a4e28';
    for (const px of [x + 9, x + 53]) {
      ctx.beginPath(); ctx.arc(px, 35, 2.4, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Cart track crossing the lower pan: twin rails on sleepers.
  ctx.strokeStyle = 'rgba(110,80,45,.75)'; ctx.lineWidth = 3;
  for (const off of [-8, 8]) {
    ctx.beginPath();
    ctx.moveTo(-6, 512 + off);
    ctx.quadraticCurveTo(VIEW.fieldW / 2, 478 + off, VIEW.fieldW + 6, 522 + off);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(140,105,60,.8)'; ctx.lineWidth = 4;
  for (let i = 0; i < 22; i += 1) {
    const t = i / 21;
    const x = t * VIEW.fieldW;
    const y = (1 - t) * (1 - t) * 512 + 2 * (1 - t) * t * 478 + t * t * 522;
    ctx.beginPath(); ctx.moveTo(x, y - 13); ctx.lineTo(x, y + 13); ctx.stroke();
  }
  // Plank bridges over the brine channels.
  for (const [bx, by, vertical] of [[132, 300, true], [620, 562, false]]) {
    ctx.save();
    ctx.translate(bx, by);
    if (vertical) ctx.rotate(Math.PI / 2);
    for (let i = -3; i <= 3; i += 1) {
      ctx.fillStyle = i % 2 ? '#c9a468' : '#b98f52';
      ctx.fillRect(i * 13 - 6, -26, 12, 52);
      ctx.strokeStyle = 'rgba(90,64,32,.6)'; ctx.lineWidth = 1.2;
      ctx.strokeRect(i * 13 - 6, -26, 12, 52);
    }
    ctx.restore();
  }
}

// Foreground edge dressing only: sacks, barrels and reeds in the corners,
// never over the play field's people or labels.
function drawForeground(ctx, game) {
  const corners = [[26, VIEW.fieldH - 8], [VIEW.fieldW - 26, VIEW.fieldH - 8]];
  for (const [cx, cy] of corners) {
    const dir = cx < VIEW.fieldW / 2 ? 1 : -1;
    for (let i = 0; i < 3; i += 1) {
      const x = cx + dir * i * 30;
      const y = cy - (i === 1 ? 20 : 0);
      // Stitched salt sack: canvas gradient, seam stitches, tied neck.
      const sack = ctx.createRadialGradient(x - 6, y - 22, 4, x, y - 14, 20);
      sack.addColorStop(0, '#f2e4c2');
      sack.addColorStop(1, '#cbb181');
      ctx.beginPath();
      ctx.ellipse(x, y - 14, 19, 16, 0, 0, Math.PI * 2);
      ctx.fillStyle = sack; ctx.fill();
      ctx.strokeStyle = '#9a7a48'; ctx.lineWidth = 2; ctx.stroke();
      ctx.strokeStyle = 'rgba(122,84,40,.65)'; ctx.lineWidth = 1.4;
      ctx.setLineDash([3.4, 2.6]);
      ctx.beginPath();
      ctx.ellipse(x, y - 14, 15.5, 12.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(x - 8, y - 27); ctx.quadraticCurveTo(x, y - 34, x + 8, y - 27);
      ctx.strokeStyle = '#9a7a48'; ctx.lineWidth = 2;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x - 7, y - 26); ctx.lineTo(x + 7, y - 26);
      ctx.strokeStyle = '#7a4e28'; ctx.lineWidth = 2.6;
      ctx.stroke();
    }
    const bx = cx + dir * 104;
    // Coopered salt barrel: bulged staves, iron hoops, salt heaped top.
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(bx - 14, cy - 42);
    ctx.quadraticCurveTo(bx - 19, cy - 22, bx - 14, cy);
    ctx.lineTo(bx + 14, cy);
    ctx.quadraticCurveTo(bx + 19, cy - 22, bx + 14, cy - 42);
    ctx.closePath();
    ctx.clip();
    woodPlanks(ctx, bx - 19, cy - 44, 38, 46, '#96683a');
    ctx.restore();
    ctx.beginPath();
    ctx.moveTo(bx - 14, cy - 42);
    ctx.quadraticCurveTo(bx - 19, cy - 22, bx - 14, cy);
    ctx.lineTo(bx + 14, cy);
    ctx.quadraticCurveTo(bx + 19, cy - 22, bx + 14, cy - 42);
    ctx.closePath();
    ctx.strokeStyle = '#5d3c20'; ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.strokeStyle = '#3a3f45'; ctx.lineWidth = 3.4;
    for (const hy of [cy - 34, cy - 10]) {
      ctx.beginPath();
      ctx.moveTo(bx - 17, hy);
      ctx.quadraticCurveTo(bx, hy + 3, bx + 17, hy);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.ellipse(bx, cy - 43, 14, 5, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#fffaf0'; ctx.fill();
    ctx.strokeStyle = 'rgba(170,125,70,.7)'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.strokeStyle = 'rgba(74,122,74,.9)'; ctx.lineWidth = 3;
    for (let i = 0; i < 7; i += 1) {
      const x = cx + dir * (140 + i * 9);
      ctx.beginPath();
      ctx.moveTo(x, cy);
      ctx.quadraticCurveTo(x + dir * 6, cy - 34, x + dir * (10 + (i % 3) * 5), cy - 52 - (i % 3) * 9);
      ctx.stroke();
    }
  }
}

function drawShadows(ctx, game) {
  for (const sail of game.level.sails) {
    for (const w of shadowWedges(sail, game.time)) {
      ctx.beginPath();
      ctx.moveTo(sail.x, sail.y);
      ctx.arc(sail.x, sail.y, w.reach, w.angle - w.spread / 2, w.angle + w.spread / 2);
      ctx.closePath();
      // Multiply-blended shade so the painted pan texture shows through
      // the shadow instead of being covered by a flat teal wedge.
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = 'rgba(52,128,142,.95)';
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = 'rgba(8,56,66,.42)';
      ctx.fill();
      // A defined shade edge: the border you breathe inside stays readable
      // where amber cones wash over it.
      ctx.strokeStyle = 'rgba(10,72,84,.75)';
      ctx.lineWidth = 2.2;
      ctx.stroke();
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
      // Carved wooden route marker pegged into the pan.
      ctx.beginPath();
      ctx.ellipse(x, y + 7, 9, 3.4, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(74,48,24,.35)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x, y, 9, 0, Math.PI * 2);
      const peg = ctx.createRadialGradient(x - 3, y - 3, 2, x, y, 9);
      peg.addColorStop(0, '#e8c890');
      peg.addColorStop(1, '#a8743f');
      ctx.fillStyle = peg;
      ctx.fill();
      ctx.strokeStyle = 'rgba(74,48,24,.85)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y, 6.4, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(74,48,24,.4)';
      ctx.lineWidth = 1;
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
    // Screen-blended cone light: amber glare lifts the painted ground
    // rather than painting over it, keeping texture inside the cone.
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = guard.blind > 0 ? 'rgba(60,70,75,.35)' : hot ? 'rgba(200,55,20,.78)' : 'rgba(220,140,15,.78)';
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = guard.blind > 0 ? 'rgba(120,140,150,.10)' : hot ? 'rgba(232,72,44,.28)' : 'rgba(245,164,32,.28)';
    ctx.fill();
    // Bright core: the inner half of the cone is where detection is
    // fastest, and it makes the cone the scene's main readable shape.
    ctx.beginPath();
    points.forEach(([x, y], i) => {
      const cx = guard.x + (x - guard.x) * 0.55;
      const cy = guard.y + (y - guard.y) * 0.55;
      if (i === 0) ctx.moveTo(cx, cy); else ctx.lineTo(cx, cy);
    });
    ctx.closePath();
    ctx.fillStyle = guard.blind > 0 ? 'rgba(120,140,150,.10)' : hot ? 'rgba(255,90,50,.45)' : 'rgba(255,190,40,.45)';
    ctx.fill();
    ctx.beginPath();
    points.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
    ctx.strokeStyle = hot ? 'rgba(180,38,18,.9)' : 'rgba(190,110,10,.85)';
    ctx.lineWidth = 2.8;
    ctx.stroke();
  }
}

function drawCover(ctx, cover) {
  // Illustrated cover: salt mound with shovel, or the sack-loaded cart.
  if (cover.kind === 'mound' && sprites.mound) {
    groundShadow(ctx, cover.x, cover.y + cover.r * 0.55, cover.r * 1.05);
    drawSprite(ctx, 'mound', cover.x, cover.y + cover.r * 0.62, cover.r * 1.85);
    return;
  }
  if (cover.kind === 'cart' && sprites.cart) {
    groundShadow(ctx, cover.x, cover.y + cover.h / 2 + 6, cover.w * 0.62);
    drawSprite(ctx, 'cart', cover.x, cover.y + cover.h / 2 + 8, cover.h * 1.9);
    return;
  }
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
    // Dark outline + shaded right face: cover must read as a solid
    // blocker that cuts cones, not a white paper triangle.
    ctx.beginPath();
    ctx.moveTo(0, -cover.r * 1.25);
    ctx.quadraticCurveTo(cover.r * 0.55, -cover.r * 0.2, cover.r, cover.r * 0.55);
    ctx.lineTo(0, cover.r * 0.55);
    ctx.closePath();
    ctx.fillStyle = 'rgba(196,158,102,.55)';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-cover.r, cover.r * 0.55);
    ctx.quadraticCurveTo(0, -cover.r * 1.25, cover.r, cover.r * 0.55);
    ctx.closePath();
    ctx.strokeStyle = 'rgba(110,76,38,.9)';
    ctx.lineWidth = 2.6;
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
    // Reed screen: woven withy hurdle — upright reed blades with seed
    // heads lashed between two horizontal withies, no flat green blobs.
    const vertical = cover.h > cover.w;
    ctx.save();
    if (vertical) ctx.rotate(Math.PI / 2);
    const len = vertical ? cover.h : cover.w;
    const thick = vertical ? cover.w : cover.h;
    ctx.beginPath();
    ctx.ellipse(0, thick / 2 + 4, len / 2, 7, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(74,48,24,.3)';
    ctx.fill();
    const blades = Math.floor(len / 7);
    for (let i = 0; i < blades; i += 1) {
      const x = -len / 2 + 4 + i * 7;
      const sway = Math.sin(i * 2.4) * 3;
      const top = -thick / 2 - 8 - (i % 3) * 4;
      ctx.strokeStyle = i % 2 ? '#4c9159' : '#356b42';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, thick / 2);
      ctx.quadraticCurveTo(x + sway, 0, x + sway * 1.6, top);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(214,190,120,.9)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(x + sway * 1.6, top);
      ctx.lineTo(x + sway * 1.6 + 1.5, top - 7);
      ctx.stroke();
    }
    ctx.lineCap = 'butt';
    for (const wy of [-thick / 4, thick / 4]) {
      ctx.strokeStyle = '#7a5a34';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-len / 2, wy);
      ctx.quadraticCurveTo(0, wy + 3, len / 2, wy);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,226,180,.4)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-len / 2, wy - 1.4);
      ctx.quadraticCurveTo(0, wy + 1.6, len / 2, wy - 1.4);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
}

function drawWindmill(ctx, sail, time) {
  if (sprites.windmill) {
    // Illustrated windmill; its turning sail-shadow wedges are drawn
    // code-side in drawShadows, and a slow sway keeps the tower alive.
    groundShadow(ctx, sail.x, sail.y + 36, 52);
    drawSprite(ctx, 'windmill', sail.x, sail.y + 38, 204, {
      sway: Math.sin(time * 0.7 + sail.x) * 0.006,
    });
    return;
  }
  ctx.save();
  ctx.translate(sail.x, sail.y);
  ctx.scale(1.18, 1.18);
  ctx.beginPath();
  ctx.ellipse(0, 26, 32, 10, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(120,85,45,.32)';
  ctx.fill();
  // Tower in two noon faces: lit salt-white left, warm shade right,
  // with a door and one lit window so it reads as a building, not a post.
  ctx.beginPath();
  ctx.moveTo(-17, 28); ctx.lineTo(-9, -34); ctx.lineTo(0, -34); ctx.lineTo(0, 28); ctx.closePath();
  ctx.fillStyle = '#f2e7cd';
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, 28); ctx.lineTo(0, -34); ctx.lineTo(9, -34); ctx.lineTo(17, 28); ctx.closePath();
  ctx.fillStyle = '#d9c49c';
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-17, 28); ctx.lineTo(-9, -34); ctx.lineTo(9, -34); ctx.lineTo(17, 28); ctx.closePath();
  ctx.strokeStyle = 'rgba(120,90,55,.75)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#5d4326';
  ctx.beginPath();
  ctx.roundRect(-5, 8, 10, 20, 5);
  ctx.fill();
  ctx.fillStyle = '#ffd23e';
  ctx.fillRect(-3, -22, 6, 8);
  ctx.strokeStyle = 'rgba(120,90,55,.8)';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(-3, -22, 6, 8);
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
    ctx.moveTo(0, 0); ctx.lineTo(8, -68); ctx.lineTo(24, -68); ctx.lineTo(10, 0); ctx.closePath();
    ctx.fillStyle = 'rgba(255,250,238,.96)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,90,55,.85)';
    ctx.lineWidth = 1.7;
    ctx.stroke();
    // Sail lattice: two cross-bars so the canvas reads as cloth on a frame.
    ctx.strokeStyle = 'rgba(150,115,70,.55)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(4, -24); ctx.lineTo(15, -24);
    ctx.moveTo(6, -46); ctx.lineTo(20, -46);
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

function drawWarden(ctx, guard, time, game) {
  const name = wardenSprite(guard, game);
  // Stature by kind: the cook and captain loom, the lantern keeper
  // is slight — silhouettes differ before faces do.
  const stature = name === 'cook' || name === 'captain' ? 132 : name === 'lantern' ? 118 : 124;
  if (sprites[name]) {
    // Illustrated warden on a full walk cycle: stride rate and lift
    // rise with urgency (patrol amble, suspicious prowl, hunt charge),
    // flipped toward facing, leaning into the hunt, salt dust at the
    // feet on hard steps. Cone origin dot + name tag stay code-drawn.
    const hunt = guard.state === 'hunt';
    const prowl = guard.state === 'suspicious' || guard.state === 'investigate' || guard.state === 'search';
    const cycle = walkCycle(time, guard.seed, hunt ? 10.5 : prowl ? 7.6 : 6, hunt ? 5 : prowl ? 3.8 : 3.2);
    groundShadow(ctx, guard.x, guard.y + 26, 26 - cycle.bob * 1.6);
    saltDust(ctx, guard.x, guard.y + 27, hunt ? cycle.footfall : cycle.footfall * 0.72, 15);
    drawSprite(ctx, name, guard.x, guard.y + 28, stature, {
      flip: Math.cos(guard.facing) < -0.25,
      bob: cycle.bob,
      squash: cycle.squash,
      sway: cycle.sway + (hunt ? Math.cos(guard.facing) * 0.045 : 0),
      shade: game ? inSailShadow(guard.x, guard.y, game.level.sails, time) : false,
    });
    const fx = Math.cos(guard.facing);
    const fy = Math.sin(guard.facing);
    ctx.beginPath();
    ctx.arc(guard.x + fx * 16, guard.y + 22 + fy * 6, 4, 0, Math.PI * 2);
    ctx.fillStyle = guard.state === 'hunt' ? '#e8482c' : '#f5a420';
    ctx.fill();
    ctx.strokeStyle = 'rgba(16,38,46,.8)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    const symbol = guard.blind > 0 ? '✦'
      : guard.state === 'hunt' ? '!'
      : guard.state !== 'patrol' || guard.suspicion > 30 ? '?' : '·';
    const pct = guard.suspicion > 0 ? ` ${Math.round(guard.suspicion)}%` : '';
    const tagColor = guard.state === 'hunt' ? '#c22e18' : guard.suspicion > 30 ? '#9a6200' : INK;
    label(ctx, `${guard.name} ${symbol}${pct}`, guard.x, Math.max(28, guard.y - 104), tagColor, 12.5);
    stateBadge(ctx, guard, guard.x + 46, Math.max(20, guard.y - 126), time);
    if (guard.line && guard.lineTime > 0) label(ctx, guard.line, guard.x, guard.y - 80, INK, 12.5);
    return;
  }
  drawWardenCode(ctx, guard, time);
}

function drawWardenCode(ctx, guard, time) {
  ctx.save();
  ctx.translate(guard.x, guard.y);
  ctx.scale(1.55, 1.55);
  ctx.beginPath();
  ctx.ellipse(0, 17, 15, 6, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(90,60,30,.35)';
  ctx.fill();
  const bob = Math.sin(time * 7 + guard.seed * 3) * 1.6;
  // Upright billboard: wardens never rotate whole-body (that read as
  // fallen chess pieces). Facing shows in the visor offset, the spear
  // side, and the cone origin dot at the feet.
  const fx = Math.cos(guard.facing);
  const fy = Math.sin(guard.facing);
  ctx.save();
  ctx.translate(0, bob * 0.4);
  ctx.scale(fx < -0.25 ? -1 : 1, 1);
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
  // Brass belt and a lit shoulder so the uniform has volume at judge size.
  ctx.fillStyle = GOLD;
  ctx.fillRect(-11, 4, 22, 3.4);
  ctx.beginPath();
  ctx.moveTo(-12, 14); ctx.quadraticCurveTo(-13, -6, -4, -12); ctx.quadraticCurveTo(-7, 2, -7, 14); ctx.closePath();
  ctx.fillStyle = 'rgba(255,255,255,.20)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(8,32,40,.9)';
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -15, 10, 0, Math.PI * 2);
  ctx.fillStyle = '#e8b98a';
  ctx.fill();
  ctx.strokeStyle = 'rgba(8,32,40,.85)';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -17, 10.5, Math.PI * 1.05, Math.PI * 1.95);
  ctx.lineTo(0, -17);
  ctx.closePath();
  ctx.fillStyle = '#0d3d47';
  ctx.fill();
  ctx.fillStyle = GOLD;
  ctx.fillRect(-10, -19, 20, 4);
  // Glare visor pushed toward facing: two dark eye slits read at 768.
  const vx = Math.max(-4, Math.min(4, fx * 4));
  ctx.fillStyle = '#10262e';
  ctx.beginPath(); ctx.roundRect(vx - 7, -15.5, 14, 4.6, 2.3); ctx.fill();
  ctx.fillStyle = '#ffd23e';
  ctx.fillRect(vx - 4.5, -14.2, 3, 1.8);
  ctx.fillRect(vx + 1.8, -14.2, 3, 1.8);
  ctx.restore();
  // Cone origin dot: the vision cone visibly starts at this warden.
  ctx.beginPath();
  ctx.arc(fx * 10, 14 + fy * 4, 3.6, 0, Math.PI * 2);
  ctx.fillStyle = guard.state === 'hunt' ? '#e8482c' : '#f5a420';
  ctx.fill();
  ctx.strokeStyle = 'rgba(16,38,46,.8)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();
  // Name tag above the head: who, what state, how suspicious — never over the body.
  const symbol = guard.blind > 0 ? '✦'
    : guard.state === 'hunt' ? '!'
    : guard.state !== 'patrol' || guard.suspicion > 30 ? '?' : '·';
  const pct = guard.suspicion > 0 ? ` ${Math.round(guard.suspicion)}%` : '';
  const tagColor = guard.state === 'hunt' ? '#c22e18' : guard.suspicion > 30 ? '#9a6200' : INK;
  label(ctx, `${guard.name} ${symbol}${pct}`, guard.x, Math.max(28, guard.y - 80), tagColor, 12.5);
  if (guard.line && guard.lineTime > 0) label(ctx, guard.line, guard.x, guard.y - 56, INK, 12.5);
}

function drawPlayer(ctx, game) {
  const p = game.player;
  if (sprites.girl) {
    // The girl in red as an illustrated sprite, her lost shadow beside
    // her as its own dark sprite: breathing in shade, stretched thin
    // and faint in the glare. Stance drives bob and lean.
    const t = game.time;
    // Stance is a gait: sprint strides long and kicks salt, sneak
    // creeps low with barely a bob, walk rolls between. The cloak
    // sway lags the stride so the red cloth trails her steps.
    const gait = p.stance === 'sprint' ? walkCycle(t, 7, 11.5, 5.4)
      : p.stance === 'sneak' ? walkCycle(t, 7, 4.6, 1.1)
        : walkCycle(t, 7, 7.4, 3);
    const bob = gait.bob + (p.stance === 'sneak' ? 3.2 : 0);
    if (p.inShade) {
      ctx.beginPath();
      ctx.arc(p.x, p.y + 2, 42, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(64,224,196,.9)';
      ctx.lineWidth = 2.6;
      ctx.setLineDash([6, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    groundShadow(ctx, p.x, p.y + 30, 30 - bob * 1.8);
    if (p.stance === 'sprint') saltDust(ctx, p.x - 8, p.y + 35, gait.footfall, 17);
    // Her lost shadow trails half a step behind her facing, breathing
    // tall in sail-shade and stretching thin and faint in the glare —
    // it follows her the way a shadow should, never quite attached.
    const breathe = 1 + Math.sin(t * 2.4) * 0.045;
    const trail = p.stance === 'sprint' ? 58 : 46;
    drawSprite(ctx, 'shadow',
      p.x - Math.cos(p.facing) * trail * 0.55 + 30,
      p.y + 38 - Math.sin(p.facing) * 8,
      (p.inShade ? 96 : 76) * breathe, {
        alpha: p.inShade ? 0.96 : 0.52,
        squash: p.inShade ? 0 : 0.85,
        sway: Math.sin(t * 1.8) * 0.04 + gait.sway * 0.7,
        flip: Math.cos(p.facing) < -0.25,
      });
    drawSprite(ctx, 'girl', p.x - 8, p.y + 34, 138, {
      flip: Math.cos(p.facing) < -0.25,
      bob,
      squash: gait.squash * (p.stance === 'sneak' ? 0.5 : 1),
      sway: gait.sway * 1.5 + (p.stance === 'sprint' ? Math.cos(p.facing) * 0.05 : 0)
        + Math.sin(t * 2.2) * 0.012,
      shade: p.inShade,
    });
    label(ctx, p.inShade ? 'YOU — IN SHADE, BREATHING' : 'YOU — HER LOST SHADOW', p.x, p.y - 104, '#8e2a1d', 12.5);
    if (p.inShade) {
      const seconds = shadeSecondsLeft(p.x, p.y, game.level.sails, game.time);
      if (seconds !== null) {
        const urgent = seconds < 2.5;
        const frac = Math.max(0.04, Math.min(1, seconds / 5));
        ctx.beginPath();
        ctx.arc(p.x, p.y + 2, 48, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
        ctx.strokeStyle = urgent ? '#f5a420' : 'rgba(20,160,140,.95)';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.lineCap = 'butt';
        label(ctx, `SHADE ${seconds.toFixed(1)}s`, p.x, p.y + 62, urgent ? '#9a6200' : '#0d5c50', 12.5);
      }
    }
    return;
  }
  drawPlayerCode(ctx, game);
}

function drawPlayerCode(ctx, game) {
  const p = game.player;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(1.62, 1.62);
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
  // The lost shadow itself: a dark girl-shaped pool at her feet with
  // two pale eyes, stretching away from the noon sun.
  ctx.save();
  ctx.translate(10, 20);
  ctx.rotate(0.5);
  ctx.beginPath();
  ctx.ellipse(0, 0, 22, 8, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(10,26,34,.78)';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(16, -2, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#dff6ef';
  ctx.beginPath(); ctx.arc(14.5, -3, 1.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(18.5, -3, 1.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.save();
  // Upright like the wardens; facing flips the cloak, never topples her.
  ctx.scale(Math.cos(p.facing) < -0.25 ? -1 : 1, 1);
  const crouch = p.stance === 'sneak' ? 0.86 : 1;
  ctx.scale(1, crouch);
  ctx.beginPath();
  ctx.moveTo(-13, 18); ctx.quadraticCurveTo(-16, -10, 0, -15); ctx.quadraticCurveTo(16, -10, 13, 18);
  ctx.quadraticCurveTo(0, 12, -13, 18);
  ctx.closePath();
  ctx.fillStyle = '#c73e2c';
  ctx.fill();
  // Cloak fold shading: lit left fold, deep right fold.
  ctx.beginPath();
  ctx.moveTo(-12, 16); ctx.quadraticCurveTo(-14, -8, -5, -14); ctx.quadraticCurveTo(-8, 2, -7, 15); ctx.closePath();
  ctx.fillStyle = 'rgba(255,180,150,.35)';
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(12, 16); ctx.quadraticCurveTo(14, -8, 6, -14); ctx.quadraticCurveTo(9, 2, 8, 15); ctx.closePath();
  ctx.fillStyle = 'rgba(90,20,12,.35)';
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
  label(ctx, p.inShade ? 'YOU — IN SHADE, BREATHING' : 'YOU — HER LOST SHADOW', p.x, p.y - 62, '#8e2a1d', 12.5);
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
    // Faceted black salt crystal: four shaded faces, a pale glint and
    // a warm halo, so the pin reads as a cut stone in the painting.
    const halo = ctx.createRadialGradient(0, 0, 6, 0, 0, 46);
    halo.addColorStop(0, 'rgba(255,210,62,.38)');
    halo.addColorStop(1, 'rgba(255,210,62,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(0, 0, 46, 0, Math.PI * 2); ctx.fill();
    const faces = [
      ['#2c343c', [0, -30], [20, 0], [0, 0]],
      ['#1a2026', [20, 0], [0, 30], [0, 0]],
      ['#10141a', [0, 30], [-20, 0], [0, 0]],
      ['#232b33', [-20, 0], [0, -30], [0, 0]],
    ];
    for (const [color, a, b, c] of faces) {
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    }
    ctx.beginPath();
    ctx.moveTo(0, -30); ctx.lineTo(20, 0); ctx.lineTo(0, 30); ctx.lineTo(-20, 0); ctx.closePath();
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -30); ctx.lineTo(0, 30); ctx.moveTo(-20, 0); ctx.lineTo(20, 0);
    ctx.strokeStyle = 'rgba(255,210,62,.55)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-7, -16); ctx.lineTo(-2, -22); ctx.lineTo(1, -14); ctx.lineTo(-4, -10);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255,244,200,.75)';
    ctx.fill();
    ctx.restore();
    // Near the top edge the objective arrow sits over the label, so the
    // pin label drops below the heart instead of clipping under it.
    label(ctx, 'BLACK SALT HEART — YOUR PIN', hx, hy < 140 ? hy + 54 : hy - 44, INK, 13);
  }
  const [ex, ey] = game.level.exit;
  // Salt-works timber gate: stone footings, grain-plank double doors,
  // iron strap hinges and a carved arrow board — built from the same
  // wood and stone as the barn and carts, not a flat UI button. The
  // doors glow green only once the pin is pulled and the way is open.
  ctx.save();
  ctx.translate(ex, ey);
  groundShadow(ctx, 0, 38, 52);
  for (const sx of [-1, 1]) {
    // Stone footing blocks under each post.
    ctx.fillStyle = '#b8a888';
    ctx.beginPath(); ctx.roundRect(sx * 34 - 11, 24, 22, 15, 3); ctx.fill();
    ctx.strokeStyle = 'rgba(90,72,44,.8)'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(sx * 34 - 11, 31); ctx.lineTo(sx * 34 + 11, 31); ctx.stroke();
    // Timber post with grain and a cap.
    woodPlanks(ctx, sx * 34 - 6, -48, 12, 76, '#7a4e28');
    ctx.strokeStyle = 'rgba(52,32,12,.85)'; ctx.lineWidth = 1.8;
    ctx.strokeRect(sx * 34 - 6, -48, 12, 76);
    ctx.fillStyle = '#5d3c20';
    ctx.beginPath();
    ctx.moveTo(sx * 34 - 10, -48); ctx.lineTo(sx * 34, -58); ctx.lineTo(sx * 34 + 10, -48);
    ctx.closePath(); ctx.fill();
  }
  // Lintel beam across the top.
  woodPlanks(ctx, -46, -54, 92, 13, '#7a4e28');
  ctx.strokeStyle = 'rgba(52,32,12,.85)'; ctx.lineWidth = 1.8;
  ctx.strokeRect(-46, -54, 92, 13);
  // Double doors, slightly ajar light between them when open.
  for (const sx of [-1, 1]) {
    const dx = sx < 0 ? -28 : 2;
    woodPlanks(ctx, dx, -40, 26, 68, game.hasHeart ? '#6e7a3a' : '#8a5a33');
    ctx.strokeStyle = 'rgba(52,32,12,.9)'; ctx.lineWidth = 2;
    ctx.strokeRect(dx, -40, 26, 68);
    // Iron strap hinges.
    ctx.fillStyle = '#3a3f45';
    for (const hy of [-28, 14]) {
      ctx.fillRect(sx < 0 ? dx : dx + 8, hy, 18, 5);
      ctx.beginPath();
      ctx.arc(sx < 0 ? dx + 15 : dx + 11, hy + 2.5, 2.2, 0, Math.PI * 2);
      ctx.fillStyle = '#c9ccd2'; ctx.fill(); ctx.fillStyle = '#3a3f45';
    }
    // Ring handle.
    ctx.beginPath();
    ctx.arc(sx < 0 ? -6 : 6, -2, 5, 0, Math.PI * 2);
    ctx.strokeStyle = '#2e3238'; ctx.lineWidth = 2.6; ctx.stroke();
  }
  if (game.hasHeart) {
    const glow = ctx.createLinearGradient(-4, 0, 4, 0);
    glow.addColorStop(0, 'rgba(120,255,170,0)');
    glow.addColorStop(0.5, 'rgba(150,255,190,.85)');
    glow.addColorStop(1, 'rgba(120,255,170,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-4, -40, 8, 68);
  }
  // Carved arrow board nailed to the lintel.
  woodPlanks(ctx, -17, -52, 34, 11, '#a8743f');
  ctx.strokeStyle = 'rgba(52,32,12,.8)'; ctx.lineWidth = 1.4;
  ctx.strokeRect(-17, -52, 34, 11);
  ctx.fillStyle = '#fdf3d8';
  ctx.beginPath();
  ctx.moveTo(-9, -48.5); ctx.lineTo(3, -48.5); ctx.lineTo(3, -51.5);
  ctx.lineTo(11, -46.5); ctx.lineTo(3, -41.5); ctx.lineTo(3, -44.5);
  ctx.lineTo(-9, -44.5); ctx.closePath(); ctx.fill();
  ctx.restore();
  label(ctx, 'EXIT GATE', ex, ey - 68, game.hasHeart ? '#1d6b40' : INK, 13.5);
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
  // Wooden way-marker board, same stained planks as the pan sign.
  ctx.save();
  ctx.shadowColor = 'rgba(40,24,8,.45)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 2;
  ctx.beginPath();
  ctx.roundRect(mx - w / 2, my - 16, w, 32, 7);
  ctx.clip();
  woodPlanks(ctx, mx - w / 2, my - 16, w, 32, '#5d4326');
  ctx.fillStyle = 'rgba(10,30,38,.6)';
  ctx.fillRect(mx - w / 2, my - 16, w, 32);
  ctx.restore();
  ctx.beginPath();
  ctx.roundRect(mx - w / 2, my - 16, w, 32, 7);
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

// Salt-mist bursts: soft white brine fog wardens cannot see into,
// drawn translucent so the red cloak still reads inside it.
function drawMists(ctx, game) {
  for (const mist of game.mists || []) {
    const age = Math.min(1, (game.time - (mist.born ?? game.time)) / 0.7);
    const fade = Math.min(1, Math.max(0, (mist.until - game.time) / 1.4));
    const r = mist.r * (0.55 + 0.45 * age);
    const rand = seeded(Math.round(mist.x + mist.y));
    for (let i = 0; i < 14; i += 1) {
      const a = rand() * Math.PI * 2;
      const d = rand() * r * 0.72;
      const px = mist.x + Math.cos(a) * d;
      const py = mist.y + Math.sin(a) * d * 0.72 - 14;
      const pr = 16 + rand() * 30;
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(252,250,244,${0.34 * fade})`;
      ctx.fill();
    }
    ctx.beginPath();
    ctx.ellipse(mist.x, mist.y + 6, r * 0.94, r * 0.6, 0, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255,255,255,${0.55 * fade})`;
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 6]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawCallout(ctx, game) {
  const c = game.callout;
  if (!c || game.time > c.until) return;
  // Bottom band, clear of people and labels: the drama line reads as a
  // banner across the foreground instead of covering the play centre.
  let size = 27;
  ctx.font = `900 ${size}px Arial, sans-serif`;
  while (ctx.measureText(c.text).width > VIEW.fieldW - 190 && size > 17) {
    size -= 1;
    ctx.font = `900 ${size}px Arial, sans-serif`;
  }
  const w = ctx.measureText(c.text).width + 40;
  const bx = (VIEW.fieldW - w) / 2;
  const by = VIEW.fieldH - 62;
  // Painted sign board: dark stained planks, gold rule, corner nails.
  ctx.save();
  ctx.shadowColor = 'rgba(40,24,8,.5)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3;
  ctx.beginPath();
  ctx.roundRect(bx, by, w, 46, 9);
  ctx.clip();
  ctx.globalAlpha = 0.42;
  woodPlanks(ctx, bx, by, w, 46, '#3d2c18');
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(10,30,38,.38)';
  ctx.fillRect(bx, by, w, 46);
  ctx.restore();
  ctx.beginPath();
  ctx.roundRect(bx, by, w, 46, 9);
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(bx + 4, by + 4, w - 8, 38, 6);
  ctx.strokeStyle = 'rgba(255,210,62,.35)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = '#c9ccd2';
  for (const [nx, ny] of [[bx + 9, by + 9], [bx + w - 9, by + 9], [bx + 9, by + 37], [bx + w - 9, by + 37]]) {
    ctx.beginPath(); ctx.arc(nx, ny, 2.2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.textAlign = 'center';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(20,14,4,.8)';
  ctx.lineWidth = 4;
  ctx.strokeText(c.text, bx + w / 2, by + 32);
  ctx.fillStyle = GOLD;
  ctx.fillText(c.text, bx + w / 2, by + 32);
  ctx.textAlign = 'left';
}

// The ally faction: two salt folk on every pan, on your side against
// the shadowless wardens, faces rotating by pan (worker, merchant,
// priestess, lookout, courier; black cat or salt dog). The tall
// ally's ground is cover (green dashed ring; detection halves inside
// it), the small one's cry pulls the nearest warden away. Same
// sprite grade, contact shadow and shade-cooling as everyone.
function drawFolk(ctx, game) {
  const t = game.time;
  for (const a of game.allies || []) {
    const isDog = a.kind === 'dog';
    const cast = isDog
      ? NOISE_CAST[game.levelIndex % NOISE_CAST.length]
      : COVER_CAST[game.levelIndex % COVER_CAST.length];
    if (!isDog) {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(a.x, a.y + 4, 118, 52, 0, 0, Math.PI * 2);
      ctx.fillStyle = game.player.allyCover ? 'rgba(46,158,98,.20)' : 'rgba(46,158,98,.10)';
      ctx.fill();
      ctx.setLineDash([8, 6]);
      ctx.strokeStyle = 'rgba(29,107,64,.75)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
    const barkingNow = isDog && t < (a.barkUntil || 0);
    const covering = !isDog && game.player.allyCover;
    if (sprites[cast.sprite]) {
      // Allies react: the tall ally straightens and waves you in
      // while cover is active; cat or dog hops through its cry,
      // then settles to a panting idle.
      const cycle = isDog
        ? walkCycle(t, a.x, barkingNow ? 13 : 5.2, barkingNow ? 6.5 : 1.6)
        : walkCycle(t, a.x, covering ? 5.6 : 3.1, covering ? 3 : 1.6);
      groundShadow(ctx, a.x, a.y + 4, (isDog ? 20 : 24) - cycle.bob * 1.4);
      if (barkingNow) saltDust(ctx, a.x, a.y + 7, cycle.footfall, 13);
      drawSprite(ctx, cast.sprite, a.x, a.y + 6, isDog ? 54 : 106, {
        flip: isDog ? Math.sin(t * 0.7 + a.x) > 0 : a.x > 488,
        bob: cycle.bob,
        squash: cycle.squash,
        sway: cycle.sway * (isDog ? 2.2 : 1.4),
        shade: inSailShadow(a.x, a.y, game.level.sails, t),
      });
      if (covering) {
        ctx.save();
        ctx.fillStyle = '#2e9e62';
        ctx.font = '900 17px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText('♥', a.x + 30, a.y - 92 + Math.sin(t * 5) * 3);
        ctx.textAlign = 'left';
        ctx.restore();
      }
    }
    const barking = isDog && t < (a.barkUntil || 0);
    label(ctx, barking ? cast.cry : cast.label,
      a.x, a.y - (isDog ? 62 : 112), '#1d6b40', 12);
  }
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
    // Rose salt crystal on a tiny crust mound: faceted faces, glint
    // and contact shadow instead of a flat pink UI diamond.
    ctx.save();
    ctx.translate(gem.x, gem.y);
    ctx.beginPath();
    ctx.ellipse(0, 10, 15, 5, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,250,238,.85)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(170,125,70,.55)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    const bob = Math.sin(game.time * 2.2 + gem.x) * 1.6;
    ctx.translate(0, bob);
    const gemFaces = [
      ['#f49bb4', [0, -13], [10, -2], [0, 2]],
      ['#e86aa0', [10, -2], [0, 13], [0, 2]],
      ['#c94f7e', [0, 13], [-10, -2], [0, 2]],
      ['#f7b8c8', [-10, -2], [0, -13], [0, 2]],
    ];
    for (const [color, a, b, c] of gemFaces) {
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    }
    ctx.beginPath();
    ctx.moveTo(0, -13); ctx.lineTo(10, -2); ctx.lineTo(0, 13); ctx.lineTo(-10, -2);
    ctx.closePath();
    ctx.strokeStyle = 'rgba(122,36,66,.8)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-4, -8); ctx.lineTo(-1, -11); ctx.lineTo(1, -6); ctx.lineTo(-2, -4);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    ctx.fill();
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
  drawFolk(ctx, game);
  for (const guard of game.guards) drawWarden(ctx, guard, game.time, game);
  drawPlayer(ctx, game);
  drawMists(ctx, game);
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
  drawForeground(ctx, game);
  drawObjectiveArrow(ctx, game);
  drawCallout(ctx, game);
  // Pan name plate.
  ctx.font = '900 19px Georgia, serif';
  const plate = `Pan ${game.levelIndex + 1} · ${game.level.name}`;
  const pw = ctx.measureText(plate).width + 30;
  // Carved wooden pan sign, nailed at both ends.
  ctx.save();
  ctx.shadowColor = 'rgba(40,24,8,.45)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 2;
  ctx.beginPath();
  ctx.roundRect(14, 12, pw, 36, 7);
  ctx.clip();
  woodPlanks(ctx, 14, 12, pw, 36, '#5d4326');
  ctx.fillStyle = 'rgba(10,30,38,.55)';
  ctx.fillRect(14, 12, pw, 36);
  ctx.restore();
  ctx.beginPath();
  ctx.roundRect(14, 12, pw, 36, 7);
  ctx.strokeStyle = 'rgba(255,210,62,.55)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = '#c9ccd2';
  for (const nx of [22, 14 + pw - 8]) {
    ctx.beginPath(); ctx.arc(nx, 30, 2.4, 0, Math.PI * 2); ctx.fill();
  }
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
  // Parchment certificate: warm paper gradient, double inked rule and
  // corner flourishes, matching the tags pinned on the field.
  ctx.save();
  ctx.shadowColor = 'rgba(20,12,4,.55)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  const paperGrad = ctx.createLinearGradient(bx, by, bx, by + bh);
  paperGrad.addColorStop(0, '#fdf6e0');
  paperGrad.addColorStop(1, '#f2e2bc');
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, 14);
  ctx.fillStyle = paperGrad;
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, 14);
  ctx.strokeStyle = '#a8743f';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(bx + 9, by + 9, bw - 18, bh - 18, 9);
  ctx.strokeStyle = 'rgba(168,116,63,.55)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(168,116,63,.8)';
  ctx.lineWidth = 2;
  for (const [cx, cy, sx, sy] of [
    [bx + 18, by + 18, 1, 1], [bx + bw - 18, by + 18, -1, 1],
    [bx + 18, by + bh - 18, 1, -1], [bx + bw - 18, by + bh - 18, -1, -1],
  ]) {
    ctx.beginPath();
    ctx.moveTo(cx + sx * 22, cy);
    ctx.quadraticCurveTo(cx, cy, cx, cy + sy * 22);
    ctx.stroke();
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  ctx.font = '900 34px Georgia, serif';
  ctx.fillText(game.levelIndex >= 7 ? 'SHE LOOKS DOWN' : 'PAN CLEARED', bx + bw / 2, by + 58);
  ctx.font = '900 44px Arial, sans-serif';
  ctx.fillStyle = '#1d6b40';
  ctx.fillText(game.lastRating, bx + bw / 2, by + 118);
  ctx.fillStyle = INK;
  ctx.font = '700 19px Arial, sans-serif';
  ctx.fillText(`Time ${game.lastTime}   ·   Spotted ×${game.spotted}   ·   Treasures ${game.treasuresTaken}/${game.treasures.length}`, bx + bw / 2, by + 162);
  for (let i = 0; i < 8; i += 1) {
    const cx = bx + bw / 2 - 140 + i * 40;
    ctx.beginPath();
    ctx.arc(cx, by + 214, 17, 0, Math.PI * 2);
    const certPeg = ctx.createRadialGradient(cx - 6, by + 208, 3, cx, by + 214, 17);
    if (i <= game.levelIndex) { certPeg.addColorStop(0, '#4cc47e'); certPeg.addColorStop(1, '#1d6b40'); }
    else { certPeg.addColorStop(0, '#cbb181'); certPeg.addColorStop(1, '#9a7a48'); }
    ctx.fillStyle = certPeg;
    ctx.fill();
    ctx.strokeStyle = 'rgba(74,48,24,.8)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, by + 214, 13.4, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,250,238,.4)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = i <= game.levelIndex ? '#fff' : INK;
    ctx.font = '900 15px Arial, sans-serif';
    ctx.fillText(i <= game.levelIndex ? '✓' : String(i + 1), cx, by + 220);
  }
  ctx.fillStyle = INK;
  ctx.font = 'italic 700 15px Georgia, serif';
  ctx.fillText(game.levelIndex >= 7 ? STORY.ending : STORY.panEnding, bx + bw / 2, by + 258, bw - 44);
  ctx.font = '700 17px Arial, sans-serif';
  // Any fresh key or click advances (see advanceFromClear in main.js).
  ctx.fillText(game.levelIndex >= 7 ? 'Press any key to run the salt works again' : 'Press any key for the next pan', bx + bw / 2, by + 292);
  ctx.textAlign = 'left';
}
