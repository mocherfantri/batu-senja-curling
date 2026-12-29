// Match state and rules: ends, hammer, throws, physics, scoring, Bayu AI.
import { HOUSE, HACK, HOG_X, BACK_X, SHEET, STONE_R, ENDS, STONES_PER_END, FRICTION, SWEEP_FRICTION, clamp, dist } from './config.js';
import { sfx } from './audio.js';

export const S = {
  mode: 'title',          // title | aim | charging | sliding | aiAim | endSummary | matchEnd
  paused: false, help: false,
  end: 1, hammer: 0,      // team with last stone this end (0 = player)
  score: [0, 0], endScores: [],
  stones: [], thrown: [0, 0], turnTeam: 1,
  aimAngle: 0, curl: 0, power: 0, chargeDir: 1,
  sweeping: false, brushTrail: [], message: '', messageT: 0,
  aiTimer: 0, aiPlan: null, lastEndText: '', winner: -1, time: 0,
  shotMode: null,
};

export function resetMatch() {
  S.end = 1; S.hammer = 0; S.score = [0, 0]; S.endScores = []; S.winner = -1;
  startEnd();
  S.mode = S.turnTeam === 0 ? 'aim' : 'aiAim'; S.aiTimer = 1.0; S.aiPlan = S.turnTeam === 1 ? planAi() : null;
  say('End 1 — you hold the hammer. Aim with the mouse, hold to charge.');
}
export function startEnd() {
  S.stones = []; S.thrown = [0, 0]; S.brushTrail = [];
  S.turnTeam = 1 - S.hammer;           // non-hammer throws first
  S.aimAngle = 0; S.curl = 0; S.power = 0;
}
export function say(text) { S.message = text; S.messageT = 6; }
export function stonesLeft(team) { return STONES_PER_END - S.thrown[team]; }
export function inHouse(s) { return dist(s, HOUSE) <= HOUSE.r[0] + STONE_R * 0.4; }

export function throwStone(team, angle, power, curl) {
  const speed = 235 + 575 * clamp(power, 0, 1);
  const stone = {
    x: HACK.x, y: HACK.y,
    vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
    team, curl, active: true, justThrown: true, spin: curl * 2.2,
  };
  S.stones.push(stone); S.thrown[team]++;
  S.mode = 'sliding'; S.sweeping = false;
  sfx.throwStone();
  return stone;
}

function resolveRemovals() {
  for (const s of S.stones) {
    if (!s.active) continue;
    if (s.y < SHEET.y + 6 || s.y > SHEET.y + SHEET.h - 6 || s.x > BACK_X) s.active = false;
    else if (s.justThrown && s.x < HOG_X) s.active = false;   // hogged: never crossed
    s.justThrown = false;
  }
  S.stones = S.stones.filter(s => s.active);
}

export function endScore() {
  const inPlay = S.stones.filter(inHouse).map(s => ({ team: s.team, d: dist(s, HOUSE) })).sort((a, b) => a.d - b.d);
  if (!inPlay.length) return { team: -1, points: 0 };
  const team = inPlay[0].team; let points = 0;
  for (const s of inPlay) { if (s.team === team) points++; else break; }
  return { team, points };
}

function finishEnd() {
  const { team, points } = endScore();
  if (team >= 0) { S.score[team] += points; S.hammer = 1 - team; }
  // blank end: hammer stays where it is
  S.endScores.push(team >= 0 ? [team === 0 ? points : 0, team === 1 ? points : 0] : [0, 0]);
  S.lastEndText = team < 0 ? `End ${S.end}: blank end — no score, hammer stays.`
    : `End ${S.end}: ${team === 0 ? 'SENJA' : 'BAYU'} scores ${points}.`;
  sfx.score();
  if (S.end >= ENDS) {
    S.winner = S.score[0] === S.score[1] ? -1 : (S.score[0] > S.score[1] ? 0 : 1);
    S.mode = 'matchEnd'; sfx.gong();
  } else S.mode = 'endSummary';
}
export function nextEnd() {
  S.end++; startEnd(); S.mode = S.turnTeam === 0 ? 'aim' : 'aiAim'; S.aiTimer = 1.1; S.aiPlan = S.turnTeam === 1 ? planAi() : null;
  say(`End ${S.end} — ${S.hammer === 0 ? 'you hold' : 'Bayu holds'} the hammer.`);
}

function afterSlide() {
  resolveRemovals();
  if (S.thrown[0] >= STONES_PER_END && S.thrown[1] >= STONES_PER_END) { finishEnd(); return; }
  S.turnTeam = 1 - S.turnTeam;
  S.aimAngle = 0; S.curl = 0; S.power = 0;
  if (S.turnTeam === 0) { S.mode = 'aim'; say('Your stone. A/D sets curl, hold mouse or Space for power.'); }
  else { S.mode = 'aiAim'; S.aiTimer = 1.15; S.aiPlan = planAi(); }
}

// Bayu picks a shot: take out your shot stone, guard a lead, or draw in.
export function planAi() {
  const mine = S.stones.filter(s => s.team === 1 && inHouse(s));
  const yours = S.stones.filter(s => s.team === 0 && inHouse(s)).sort((a, b) => dist(a, HOUSE) - dist(b, HOUSE));
  const err = () => (Math.random() - 0.5) * 0.022;
  const aimAt = (tx, ty, power, curl = 0) => ({ angle: Math.atan2(ty - HACK.y, tx - HACK.x) + err(), power: power + (Math.random() - 0.5) * 0.035, curl });
  if (yours.length && (!mine.length || dist(yours[0], HOUSE) < Math.min(...mine.map(s => dist(s, HOUSE))))) {
    if (Math.random() < 0.72) return { ...aimAt(yours[0].x, yours[0].y, 0.78), label: 'Bayu goes for the takeout…' };
  }
  if (mine.length && Math.random() < 0.45) {
    const g = mine.sort((a, b) => dist(a, HOUSE) - dist(b, HOUSE))[0];
    return { ...aimAt(g.x - 150, g.y + (Math.random() - 0.5) * 60, 0.30), label: 'Bayu lays a guard…' };
  }
  const tx = HOUSE.x + (Math.random() - 0.5) * 90, ty = HOUSE.y + (Math.random() - 0.5) * 130;
  return { ...aimAt(tx, ty, 0.335), label: 'Bayu draws toward the button…' };
}

export function stepPhysics(dt) {
  let anyMoving = false;
  for (const s of S.stones) {
    if (!s.active) continue;
    const speed = Math.hypot(s.vx, s.vy);
    if (speed <= 0) continue;
    anyMoving = true;
    // curl bends the stone sideways, stronger as it slows
    if (s.curl) {
      const bend = s.curl * 40 * (1 - Math.min(speed, 750) / 1050);
      s.vx += (-s.vy / speed) * bend * dt;
      s.vy += (s.vx / speed) * bend * dt;
    }
    const decel = (S.sweeping && s.justThrown) ? SWEEP_FRICTION : FRICTION;
    const ns = Math.max(0, speed - decel * dt);
    if (ns === 0) { s.vx = 0; s.vy = 0; } else { s.vx *= ns / speed; s.vy *= ns / speed; }
    s.x += s.vx * dt; s.y += s.vy * dt;
    if (S.sweeping && s.justThrown && ns > 60) {
      S.brushTrail.push({ x: s.x + (s.vx / (ns || 1)) * 34, y: s.y + (s.vy / (ns || 1)) * 34, life: 1 });
      if (Math.random() < 0.25) sfx.brush();
    }
  }
  // stone-on-stone: equal mass, near-elastic
  for (let i = 0; i < S.stones.length; i++) for (let j = i + 1; j < S.stones.length; j++) {
    const a = S.stones[i], b = S.stones[j];
    if (!a.active || !b.active) continue;
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), min = STONE_R * 2;
    if (d === 0 || d >= min) continue;
    const nx = dx / d, ny = dy / d, push = (min - d) / 2;
    a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
    const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
    if (rel > 0) {
      const imp = rel * 0.94;
      a.vx -= imp * nx; a.vy -= imp * ny; b.vx += imp * nx; b.vy += imp * ny;
      a.justThrown = a.justThrown && false; b.justThrown = false;
      sfx.clack(clamp(rel / 420, 0.25, 1));
    }
  }
  for (const t of S.brushTrail) t.life -= dt * 0.35;
  S.brushTrail = S.brushTrail.filter(t => t.life > 0);
  if (!anyMoving && S.mode === 'sliding') afterSlide();
}

export function update(dt) {
  S.time += dt;
  if (S.messageT > 0) S.messageT -= dt;
  if (S.paused) return;
  if (S.mode === 'charging') {
    S.power += S.chargeDir * dt * 0.85;
    if (S.power >= 1) { S.power = 1; S.chargeDir = -1; }
    if (S.power <= 0) { S.power = 0; S.chargeDir = 1; }
  } else if (S.mode === 'sliding') {
    // sub-step so fast stones cannot tunnel through each other
    const steps = 4;
    for (let i = 0; i < steps && S.mode === 'sliding'; i++) stepPhysics(dt / steps);
  } else if (S.mode === 'aiAim') {
    S.aiTimer -= dt;
    if (S.aiTimer <= 0 && S.aiPlan) {
      say(S.aiPlan.label);
      throwStone(1, S.aiPlan.angle, S.aiPlan.power, S.aiPlan.curl);
      S.aiPlan = null;
    }
  }
}
