// Canvas rendering: dusk arena, top-down sheet, house, stones, brush trail, HUD.
import { W, H, SHEET, HOUSE, HACK, HOG_X, BACK_X, STONE_R, ENDS, STONES_PER_END, TEAMS, clamp } from './config.js';
import { S, stonesLeft, endScore } from './state.js';

const FONT = '"Segoe UI", system-ui, sans-serif';
function text(c, str, x, y, size, color, align = 'left', weight = 700) {
  c.font = `${weight} ${size}px ${FONT}`; c.fillStyle = color; c.textAlign = align; c.textBaseline = 'middle';
  c.fillText(str, x, y);
}
function roundRect(c, x, y, w, h, r) {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}

function arena(c) {
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#2b1b4d'); g.addColorStop(0.55, '#59336b'); g.addColorStop(1, '#1c1436');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  // dusk sun + candi silhouettes + lanterns
  const sun = c.createRadialGradient(640, 96, 8, 640, 96, 190);
  sun.addColorStop(0, 'rgba(255,196,86,.95)'); sun.addColorStop(0.35, 'rgba(244,114,182,.45)'); sun.addColorStop(1, 'rgba(244,114,182,0)');
  c.fillStyle = sun; c.fillRect(420, -60, 440, 300);
  c.fillStyle = '#241740';
  for (const [x, s] of [[36, 1], [1180, 1.15], [150, 0.6], [1090, 0.55]]) {
    c.beginPath(); c.moveTo(x - 34 * s, 150); c.lineTo(x - 18 * s, 92 * s + 30); c.lineTo(x - 8 * s, 92 * s + 30);
    c.lineTo(x, 44 * s + 18); c.lineTo(x + 8 * s, 92 * s + 30); c.lineTo(x + 18 * s, 92 * s + 30); c.lineTo(x + 34 * s, 150); c.closePath(); c.fill();
  }
  for (let i = 0; i < 26; i++) {
    const x = 40 + i * 48, y = 30 + Math.sin(i * 1.7 + S.time * 0.7) * 5;
    c.fillStyle = i % 2 ? '#fbbf24' : '#fb7185';
    c.beginPath(); c.ellipse(x, y, 6, 8, 0, 0, 7); c.fill();
    c.fillStyle = 'rgba(251,191,36,.25)'; c.beginPath(); c.arc(x, y, 15, 0, 7); c.fill();
  }
}

function sheet(c) {
  c.save();
  c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 26; c.shadowOffsetY = 10;
  const g = c.createLinearGradient(SHEET.x, 0, SHEET.x + SHEET.w, 0);
  g.addColorStop(0, '#dbeafe'); g.addColorStop(0.6, '#eff6ff'); g.addColorStop(1, '#dbeafe');
  c.fillStyle = g; roundRect(c, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 26); c.fill();
  c.restore();
  c.save(); roundRect(c, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 26); c.clip();
  // pebbled ice sparkle (deterministic)
  c.fillStyle = 'rgba(147,197,253,.5)';
  for (let i = 0; i < 260; i++) {
    const x = SHEET.x + ((i * 173) % SHEET.w), y = SHEET.y + ((i * 97) % SHEET.h);
    c.fillRect(x, y, 2.4, 2.4);
  }
  // centre line, hog line, back line, hack
  c.strokeStyle = 'rgba(37,99,235,.45)'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(SHEET.x, HOUSE.y); c.lineTo(SHEET.x + SHEET.w, HOUSE.y); c.stroke();
  c.strokeStyle = '#dc2626'; c.lineWidth = 7;
  c.beginPath(); c.moveTo(HOG_X, SHEET.y); c.lineTo(HOG_X, SHEET.y + SHEET.h); c.stroke();
  c.strokeStyle = 'rgba(30,41,59,.55)'; c.lineWidth = 4;
  c.beginPath(); c.moveTo(BACK_X, SHEET.y); c.lineTo(BACK_X, SHEET.y + SHEET.h); c.stroke();
  text(c, 'HOG LINE', HOG_X - 8, SHEET.y + 20, 15, '#b91c1c', 'right');
  c.fillStyle = '#334155'; roundRect(c, HACK.x - 26, HACK.y - 30, 16, 60, 5); c.fill();
  text(c, 'HACK', HACK.x - 18, HACK.y - 52, 15, '#475569', 'center');
  c.fillStyle = 'rgba(251,191,36,.10)'; c.fillRect(HOG_X, SHEET.y, HOUSE.x - HOUSE.r[0] - HOG_X, SHEET.h);
  text(c, 'GUARD ZONE', (HOG_X + HOUSE.x - HOUSE.r[0]) / 2, SHEET.y + SHEET.h - 20, 14, '#92400e', 'center');
  c.strokeStyle = 'rgba(37,99,235,.4)'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(HOUSE.x, SHEET.y); c.lineTo(HOUSE.x, SHEET.y + SHEET.h); c.stroke();
  // the house: blue, white, red, button
  const rings = ['#2563eb', '#f8fafc', '#dc2626', '#f8fafc'];
  HOUSE.r.forEach((r, i) => { c.fillStyle = rings[i]; c.beginPath(); c.arc(HOUSE.x, HOUSE.y, r, 0, 7); c.fill(); });
  c.strokeStyle = 'rgba(30,41,59,.35)'; c.lineWidth = 2;
  HOUSE.r.forEach(r => { c.beginPath(); c.arc(HOUSE.x, HOUSE.y, r, 0, 7); c.stroke(); });
  c.fillStyle = '#1e293b'; c.beginPath(); c.arc(HOUSE.x, HOUSE.y, 4, 0, 7); c.fill();
  text(c, 'THE HOUSE', HOUSE.x, HOUSE.y + HOUSE.r[0] + 24, 16, '#475569', 'center');
  // brush trail decals
  for (const t of S.brushTrail) {
    c.fillStyle = `rgba(125,211,252,${0.5 * t.life})`;
    c.beginPath(); c.ellipse(t.x, t.y, 26, 10, 0, 0, 7); c.fill();
    c.strokeStyle = `rgba(255,255,255,${0.75 * t.life})`; c.lineWidth = 2;
    for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(t.x - 20, t.y + k * 4); c.lineTo(t.x + 20, t.y + k * 4); c.stroke(); }
  }
  c.restore();
  c.strokeStyle = 'rgba(255,255,255,.65)'; c.lineWidth = 3; roundRect(c, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 26); c.stroke();
}

function stone(c, s) {
  c.fillStyle = 'rgba(15,23,42,.28)';
  c.beginPath(); c.ellipse(s.x + 4, s.y + 7, STONE_R, STONE_R * 0.72, 0, 0, 7); c.fill();
  const g = c.createRadialGradient(s.x - 6, s.y - 7, 3, s.x, s.y, STONE_R + 2);
  g.addColorStop(0, '#f1f5f9'); g.addColorStop(0.65, '#94a3b8'); g.addColorStop(1, '#475569');
  c.fillStyle = g; c.beginPath(); c.arc(s.x, s.y, STONE_R, 0, 7); c.fill();
  c.strokeStyle = '#334155'; c.lineWidth = 2; c.stroke();
  c.fillStyle = TEAMS[s.team].color; c.beginPath(); c.arc(s.x, s.y, 10.5, 0, 7); c.fill();
  c.strokeStyle = TEAMS[s.team].dark; c.lineWidth = 3;
  c.beginPath(); c.arc(s.x, s.y, 6.5, s.spin + S.time * (Math.hypot(s.vx, s.vy) > 5 ? 1.6 : 0), s.spin + 3.6 + S.time * (Math.hypot(s.vx, s.vy) > 5 ? 1.6 : 0)); c.stroke();
}

function aimGuide(c) {
  if (S.mode !== 'aim' && S.mode !== 'charging' && S.mode !== 'aiAim') return;
  const angle = S.mode === 'aiAim' && S.aiPlan ? S.aiPlan.angle : S.aimAngle;
  const curl = S.mode === 'aiAim' && S.aiPlan ? S.aiPlan.curl : S.curl;
  // predicted path with curl bend
  let x = HACK.x, y = HACK.y, vx = Math.cos(angle), vy = Math.sin(angle);
  c.fillStyle = S.mode === 'aiAim' ? 'rgba(20,184,166,.85)' : 'rgba(245,158,11,.9)';
  for (let i = 0; i < 46; i++) {
    const bend = curl * 0.0016 * (i / 46);
    const nvx = vx - vy * bend * 14, nvy = vy + vx * bend * 14;
    const m = Math.hypot(nvx, nvy); vx = nvx / m; vy = nvy / m;
    x += vx * 17; y += vy * 17;
    if (i % 2 === 0) { c.beginPath(); c.arc(x, y, 3.4, 0, 7); c.fill(); }
  }
  // stone waiting at the hack
  stone(c, { x: HACK.x, y: HACK.y, team: S.turnTeam, vx: 0, vy: 0, spin: 0 });
}

function hud(c) {
  // scoreboard
  c.fillStyle = 'rgba(15,10,36,.82)'; roundRect(c, 330, 52, 620, 82, 16); c.fill();
  c.strokeStyle = 'rgba(251,191,36,.55)'; c.lineWidth = 2; roundRect(c, 330, 52, 620, 82, 16); c.stroke();
  TEAMS.forEach((t, i) => {
    const x = i === 0 ? 470 : 810;
    text(c, t.name, x, 72, 25, t.light, 'center', 900);
    text(c, String(S.score[i]), x, 102, 32, '#fff', 'center', 900);
    // stones remaining pips
    for (let k = 0; k < STONES_PER_END; k++) {
      c.fillStyle = k < stonesLeft(i) ? t.color : 'rgba(255,255,255,.18)';
      c.beginPath(); c.arc(x - 55 + k * 22, 124, 7, 0, 7); c.fill();
    }
  });
  text(c, `END ${S.end} / ${ENDS}`, 640, 80, 24, '#fff', 'center', 900);
  const live = endScore();
  text(c, live.team < 0 ? 'house empty' : `${TEAMS[live.team].name} counting ${live.points}`, 640, 104, 17, '#e2e8f0', 'center');
  text(c, `HAMMER: ${TEAMS[S.hammer].name}`, 640, 126, 14, '#fbbf24', 'center', 900);
  // message + controls
  if (S.messageT > 0 && S.message) {
    c.fillStyle = 'rgba(15,10,36,.78)'; roundRect(c, 352, 636, 576, 40, 12); c.fill();
    text(c, S.message, 640, 657, 17, '#fef3c7', 'center');
  }
  text(c, 'Mouse aim · hold mouse/Space = power · A/D curl · hold Shift/mouse while sliding = brush · P pause · H help · R restart · V sound', 640, 702, 15.5, 'rgba(255,255,255,.75)', 'center', 600);
  // power + curl meters while aiming
  if (S.mode === 'aim' || S.mode === 'charging') {
    c.fillStyle = 'rgba(15,10,36,.8)'; roundRect(c, 70, 636, 268, 46, 12); c.fill();
    text(c, 'POWER', 86, 652, 14, '#fde68a');
    c.fillStyle = 'rgba(255,255,255,.16)'; roundRect(c, 86, 664, 236, 12, 6); c.fill();
    const pg = c.createLinearGradient(86, 0, 322, 0); pg.addColorStop(0, '#22c55e'); pg.addColorStop(0.55, '#f59e0b'); pg.addColorStop(1, '#ef4444');
    c.fillStyle = pg; roundRect(c, 86, 664, 236 * clamp(S.power, 0, 1), 12, 6); c.fill();
    text(c, `CURL ${S.curl === 0 ? 'straight' : S.curl < 0 ? '< left' : 'right >'}`, 952, 652, 16, '#bae6fd');
    if (S.mode === 'aim') text(c, 'hold to charge...', 952, 676, 15, 'rgba(255,255,255,.7)');
  }
  if (S.mode === 'sliding' && S.stones.some(s => s.justThrown && s.team === 0)) {
    c.fillStyle = 'rgba(15,10,36,.72)'; roundRect(c, 380, 158, 520, 38, 12); c.fill();
    text(c, S.sweeping ? 'BRUSHING! stone runs farther...' : 'Hold Shift / mouse to BRUSH your stone', 640, 178, 19, S.sweeping ? '#7dd3fc' : '#fff', 'center', 900);
  }
}

function overlay(c, title, lines, button) {
  c.fillStyle = 'rgba(12,8,32,.68)'; c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(24,16,54,.94)'; roundRect(c, 340, 150, 600, 420, 24); c.fill();
  c.strokeStyle = '#f59e0b'; c.lineWidth = 3; roundRect(c, 340, 150, 600, 420, 24); c.stroke();
  text(c, title, 640, 216, 46, '#fde68a', 'center', 900);
  lines.forEach((l, i) => text(c, l, 640, 272 + i * 34, 20, '#e2e8f0', 'center', 600));
  if (button) {
    c.fillStyle = '#f59e0b'; roundRect(c, 500, 478, 280, 58, 16); c.fill();
    text(c, button, 640, 508, 24, '#451a03', 'center', 900);
  }
}

export function draw(c) {
  arena(c); sheet(c);
  for (const s of S.stones) if (s.active) stone(c, s);
  aimGuide(c);
  hud(c);
  if (S.mode === 'title') overlay(c, 'BATU SENJA CURLING', [
    'Dusk curling on a lantern-lit sheet: you (SENJA, amber)',
    'against Bayu (teal) over 4 ends, 6 stones each.',
    'Aim with the mouse, A/D sets the curl, hold for power,',
    'then BRUSH ahead of your sliding stone to stretch it.',
    'Closest stone to the button scores — hammer throws last.',
  ], '▶  START MATCH');
  else if (S.mode === 'endSummary') overlay(c, `END ${S.end} DONE`, [
    S.lastEndText,
    `Score — SENJA ${S.score[0]} : ${S.score[1]} BAYU`,
    `Next end: ${S.hammer === 0 ? 'you hold' : 'Bayu holds'} the hammer.`,
  ], `▶  END ${S.end + 1}`);
  else if (S.mode === 'matchEnd') overlay(c, S.winner < 0 ? 'A DRAW AT DUSK' : S.winner === 0 ? '🏆 SENJA WINS!' : 'BAYU WINS', [
    `Final score — SENJA ${S.score[0]} : ${S.score[1]} BAYU`,
    S.endScores.map((e, i) => `End ${i + 1}: ${e[0]}–${e[1]}`).join('   '),
    'The lanterns are lit. One more match?',
  ], '↻  PLAY AGAIN');
  if (S.help) overlay(c, 'HOW TO PLAY', [
    'Mouse: aim · hold mouse/Space: charge power, release to throw',
    'A / D: curl left / right (the stone bends as it slows)',
    'Hold Shift or mouse while your stone slides: brush the ice',
    'Brushing = less friction, the stone runs farther and straighter',
    'Stones stopping before the hog line are removed',
    'Only the team with the closest stone scores, one per stone',
    'that beats every opposing stone. Hammer = last stone.',
  ], 'CLOSE (H)');
  if (S.paused) overlay(c, 'PAUSED', ['Press P to keep curling.'], null);
}
