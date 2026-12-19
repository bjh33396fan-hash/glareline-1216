// ROLE: fixed screenshot scenes — the same game, posed at its most readable moments.

export const SHOT_NAMES = ['cover', 'pans', 'hunt', 'clear'];

function place(game, levelIndex, time, player, stance = 'sneak') {
  game.loadLevel(levelIndex, true);
  game.time = time;
  game.elapsed = 74;
  game.player.x = player[0];
  game.player.y = player[1];
  game.player.facing = player[2] ?? -0.4;
  game.player.stance = stance;
  game.banner = null;
}

export function applyShot(game, name) {
  if (name === 'cover') {
    // Pan 3: red cloak on the edge of the turning shade, cones crossing past it.
    place(game, 2, 22.9, [452, 392, -0.5]);
    game.guards[0].x = 612; game.guards[0].y = 286; game.guards[0].facing = 2.55;
    game.guards[0].state = 'suspicious'; game.guards[0].suspicion = 68;
    game.guards[0].line = 'There — the loose shadow! Pin it before noon!'; game.guards[0].lineTime = 9;
    game.guards[1].x = 300; game.guards[1].y = 190; game.guards[1].facing = 0.65;
    game.guards[1].suspicion = 31;
    game.guards[3].x = 700; game.guards[3].y = 500; game.guards[3].facing = -2.2;
    game.callout = { text: 'YOU ARE THE SHADOW — NEAR MISS 68%', x: 452, y: 392, until: 999 };
    // Ally faction on show: the dog has just barked a warden away.
    game.allies[1].barkUntil = 999;
    game.rings.push({ x: game.allies[1].x, y: game.allies[1].y, r: 58, max: 150 });
    game.treasures[0].taken = true;
    game.treasuresTaken = 1;
  } else if (name === 'pans') {
    // Pan 5: three windmills, three turning shadows, calm wardens.
    place(game, 4, 4.2, [488, 520, -1.57], 'walk');
    game.elapsed = 31;
    game.guards.forEach((guard, i) => { guard.suspicion = i === 1 ? 14 : 0; });
    game.callout = { text: 'RIDE THE TURNING SHADE', x: 488, y: 520, until: 999 };
  } else if (name === 'hunt') {
    // Pan 8: spotted, hunted, a salt pouch pulling a warden away and a
    // salt-mist burst breaking sight behind the thief.
    place(game, 7, 13.8, [520, 356, 0.25], 'sprint');
    game.mists.push({ x: 428, y: 414, r: 88, until: 999, born: 10 });
    game.elapsed = 118;
    game.hasHeart = true;
    game.spotted = 1;
    game.guards[0].x = 392; game.guards[0].y = 300; game.guards[0].facing = 0.35;
    game.guards[0].state = 'hunt'; game.guards[0].suspicion = 100;
    game.guards[0].line = 'It’s wearing the girl! Tear it off her!'; game.guards[0].lineTime = 9;
    game.guards[5].x = 700; game.guards[5].y = 250; game.guards[5].facing = 2.4;
    game.guards[5].state = 'investigate'; game.guards[5].suspicion = 54;
    game.guards[5].line = 'What was that?'; game.guards[5].lineTime = 9;
    game.projectiles.push({ x0: 520, y0: 356, x1: 760, y1: 470, t: 0.55 });
    game.rings.push({ x: 520, y: 356, r: 62, max: 105 });
    game.callout = { text: 'THE SHADOWLESS ARE HUNTING YOU', x: 520, y: 356, until: 999 };
    game.allies[1].barkUntil = 999;
  } else if (name === 'clear') {
    place(game, 3, 7.4, [486, 500, -1.57], 'walk');
    game.hasHeart = true;
    game.treasuresTaken = 2;
    game.treasures[0].taken = true;
    game.treasures[1].taken = true;
    game.mode = 'clear';
    game.lastRating = 'S — GHOST';
    game.lastTime = '1:47';
  }
  game.refreshPlayerShade();
  return SHOT_NAMES.includes(name);
}
