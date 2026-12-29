// Batu Senja Curling — boot, input (mouse + keyboard), main loop.
import { W, H, HACK, clamp } from './config.js';
import { S, resetMatch, throwStone, nextEnd, update } from './state.js';
import { draw } from './render.js';
import { stageShot } from './shots.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) stageShot(shot);

function toGame(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
}
function inButton(p) { return p.x >= 500 && p.x <= 780 && p.y >= 478 && p.y <= 536; }
function primaryAction() {
  sfx.click();
  if (S.help) { S.help = false; return; }
  if (S.mode === 'title' || S.mode === 'matchEnd') resetMatch();
  else if (S.mode === 'endSummary') nextEnd();
}

canvas.addEventListener('mousemove', e => {
  if (S.mode !== 'aim' && S.mode !== 'charging') return;
  const p = toGame(e);
  S.aimAngle = clamp(Math.atan2(p.y - HACK.y, Math.max(60, p.x - HACK.x)), -0.32, 0.32);
});
canvas.addEventListener('mousedown', e => {
  const p = toGame(e);
  if (S.mode === 'title' || S.mode === 'endSummary' || S.mode === 'matchEnd' || S.help) {
    if (inButton(p)) primaryAction();
    return;
  }
  if (S.mode === 'aim') { S.mode = 'charging'; S.power = 0; S.chargeDir = 1; }
  else if (S.mode === 'sliding') S.sweeping = true;
});
window.addEventListener('mouseup', () => {
  if (S.mode === 'charging') throwStone(0, S.aimAngle, S.power, S.curl);
  S.sweeping = false;
});
window.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (k === 'p' || k === 'escape') S.paused = !S.paused;
  else if (k === 'h') S.help = !S.help;
  else if (k === 'v') sfx.toggleMute();
  else if (k === 'r') resetMatch();
  else if (k === 'enter') primaryAction();
  else if (k === 'a' || k === 'arrowleft') S.curl = clamp(S.curl - 1, -1, 1);
  else if (k === 'd' || k === 'arrowright') S.curl = clamp(S.curl + 1, -1, 1);
  else if (k === 'shift') S.sweeping = true;
  else if (k === ' ' && !e.repeat) {
    e.preventDefault();
    if (S.mode === 'aim') { S.mode = 'charging'; S.power = 0; S.chargeDir = 1; }
    else if (S.mode === 'sliding') S.sweeping = true;
    else primaryAction();
  }
});
window.addEventListener('keyup', e => {
  const k = e.key.toLowerCase();
  if (k === 'shift') S.sweeping = false;
  if (k === ' ' && S.mode === 'charging') throwStone(0, S.aimAngle, S.power, S.curl);
  if (k === ' ') S.sweeping = false;
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!S.shotMode) update(dt); else S.time += dt;
  draw(ctx);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// hooks for the headless playtest (not used by the game itself)
window.__game = { S, resetMatch, throwStone, nextEnd, update, stageShot };
