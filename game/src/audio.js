// Procedural WebAudio: ice rumble, stone clacks, brush swishes, gong chimes.
let ctx = null, muted = false;
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', gain = 0.12, slide = 0) {
  if (muted) return; const c = ac(); if (!c) return;
  const o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur);
}
function noise(dur, gain = 0.08, freq = 900) {
  if (muted) return; const c = ac(); if (!c) return;
  const n = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const src = c.createBufferSource(); src.buffer = buf;
  const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq;
  const g = c.createGain(); g.gain.value = gain;
  src.connect(f).connect(g).connect(c.destination); src.start();
}
export const sfx = {
  toggleMute() { muted = !muted; return muted; },
  get muted() { return muted; },
  throwStone() { noise(0.5, 0.05, 420); },
  clack(hard = 1) { tone(1900, 0.07, 'triangle', 0.10 * hard); noise(0.06, 0.10 * hard, 2600); },
  brush() { noise(0.16, 0.045, 1500); },
  score() { tone(523, 0.5, 'sine', 0.12); setTimeout(() => tone(784, 0.7, 'sine', 0.12), 130); },
  gong() { tone(196, 1.4, 'sine', 0.16); tone(294, 1.1, 'sine', 0.07); },
  click() { tone(880, 0.06, 'triangle', 0.06); },
};
