// Staged screenshot scenes (?shot=cover|aim|sweep|score): real game state,
// arranged deterministically so the four dossier screenshots show the sheet,
// both teams' stones, the brush trail, and end/hammer/score on screen.
import { HOUSE } from './config.js';
import { S, resetMatch } from './state.js';

function place(team, x, y) { S.stones.push({ x, y, vx: 0, vy: 0, team, curl: 0, active: true, justThrown: false, spin: x * 0.01 }); }

export function stageShot(name) {
  resetMatch();
  S.shotMode = name;
  S.end = 3; S.score = [4, 3]; S.endScores = [[2, 0], [0, 2], [2, 1]]; S.hammer = 0;
  if (name === 'cover') {
    // mid-end house battle, player to throw with the hammer still to come
    place(0, HOUSE.x - 18, HOUSE.y - 26); place(1, HOUSE.x + 44, HOUSE.y + 30);
    place(0, HOUSE.x - 120, HOUSE.y + 74); place(1, HOUSE.x - 196, HOUSE.y - 58);
    place(1, HOUSE.x + 96, HOUSE.y - 84); place(0, HOUSE.x - 262, HOUSE.y + 18);
    S.thrown = [3, 3]; S.turnTeam = 0; S.mode = 'aim'; S.aimAngle = -0.035; S.curl = 1; S.power = 0.42;
    S.message = 'End 3: draw inside Bayu!'; S.messageT = 99;
  } else if (name === 'aim') {
    place(1, HOUSE.x - 30, HOUSE.y + 12); place(0, HOUSE.x + 70, HOUSE.y - 66);
    place(1, HOUSE.x - 238, HOUSE.y - 30);
    S.thrown = [2, 3]; S.turnTeam = 0; S.mode = 'charging'; S.aimAngle = 0.02; S.curl = -1; S.power = 0.66;
    S.message = 'Charging the takeout — release to throw!'; S.messageT = 99;
  } else if (name === 'sweep') {
    place(0, HOUSE.x - 24, HOUSE.y + 20); place(1, HOUSE.x + 58, HOUSE.y - 40);
    place(1, HOUSE.x - 170, HOUSE.y + 88);
    const runner = { x: 640, y: 356, vx: 300, vy: -14, team: 0, curl: 1, active: true, justThrown: true, spin: 1 };
    S.stones.push(runner);
    for (let i = 0; i < 26; i++) S.brushTrail.push({ x: 470 + i * 8.5, y: 372 - i * 0.7 + Math.sin(i) * 7, life: 0.45 + i / 44 });
    S.thrown = [4, 3]; S.turnTeam = 0; S.mode = 'sliding'; S.sweeping = true;
    S.message = 'BRUSH! Stretch the draw past the guard…'; S.messageT = 99;
  } else if (name === 'score') {
    place(0, HOUSE.x - 12, HOUSE.y - 16); place(0, HOUSE.x + 52, HOUSE.y + 44);
    place(1, HOUSE.x - 88, HOUSE.y + 70); place(1, HOUSE.x + 120, HOUSE.y - 58);
    place(0, HOUSE.x - 210, HOUSE.y - 40); place(1, HOUSE.x - 300, HOUSE.y + 26);
    S.thrown = [5, 6]; S.turnTeam = 0; S.mode = 'aim'; S.aimAngle = 0.012; S.curl = 0; S.power = 0.3;
    S.message = 'Hammer stone: SENJA counting 2!'; S.messageT = 99;
  }
}
