// Konstanta permainan Duel Dua Warna.
export const VIEW = { width: 1280, height: 720 };
export const FLOOR_Y = 612;
export const ARENA = { left: 70, right: 1210 };
export const GRAVITY = 2600; // px per detik kuadrat
export const WALK_SPEED = 330; // px per detik
export const JUMP_VELOCITY = -1080;
export const START_HP = 100;
export const ROUND_SECONDS = 99;
export const ROUNDS_TO_WIN = 2;
export const FIGHTER = { width: 74, height: 176 };
export const METER_MAX = 100;
export const METER_GAIN_ON_HIT = 12;
export const METER_GAIN_ON_TAKE = 8;
export const MOVES = {
  punch: { damage: 7, range: 118, startup: 0.07, active: 0.09, recovery: 0.16, pushback: 90 },
  kick: { damage: 11, range: 142, startup: 0.13, active: 0.11, recovery: 0.24, pushback: 150 },
  special: { damage: 18, range: 300, startup: 0.16, active: 0.18, recovery: 0.34, pushback: 260, meterCost: 50 },
};
export const BLOCK_CHIP = 1;
export const HITSTUN = 0.24;
export const BLOCKSTUN = 0.14;
export const ROUND_INTRO_SECONDS = 1.1;
export const ROUND_END_SECONDS = 1.8;
export const COLORS = {
  p1: { body: '#e63b2e', dark: '#8f1d14', skin: '#ffd9b3', accent: '#ffb3a7' },
  p2: { body: '#2470d8', dark: '#123f7d', skin: '#ffd9b3', accent: '#a9d3ff' },
};
