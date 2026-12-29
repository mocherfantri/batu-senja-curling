// Batu Senja Curling — shared constants: sheet geometry, teams, physics.
export const W = 1280, H = 720;
export const SHEET = { x: 70, y: 148, w: 1140, h: 472 };
export const HOUSE = { x: 1012, y: 384, r: [152, 104, 58, 24] };
export const HACK = { x: 178, y: 384 };
export const HOG_X = 706;          // a stone stopping short of this is removed
export const BACK_X = 1176;        // past this the stone is out of play
export const STONE_R = 17;
export const ENDS = 4;
export const STONES_PER_END = 6;
export const FRICTION = 96;        // px/s^2 deceleration on the ice
export const SWEEP_FRICTION = 54;  // while brushing ahead of the stone
export const TEAMS = [
  { name: 'SENJA', who: 'You', color: '#f59e0b', dark: '#b45309', light: '#fde68a' },
  { name: 'BAYU', who: 'Bayu (AI)', color: '#14b8a6', dark: '#0f766e', light: '#99f6e4' },
];
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
