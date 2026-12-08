// Neon Harbor Pinball — tuning, table size, scoring and palette.
// One place for every number the rest of the game reads: table geometry
// lives in table.js, but the sizes, speeds and point values live here.
export const VIEW_W = 1280;
export const VIEW_H = 800;

// Table playfield (the side panel on the right holds the scoreboard).
export const TABLE = {
  left: 40,
  right: 1000,
  top: 20,
  bottom: 780,
  centerX: 520,
};

export const BALL = {
  radius: 11,
  gravity: 1500,
  maxSpeed: 1650,
  // A ball slower than this on the plunger lane is "resting" and ready.
  restSpeed: 24,
};

export const FLIPPER = {
  length: 105,
  radius: 13,
  restAngle: 0.52, // radians below horizontal, tip toward the drain
  upAngle: -0.52, // radians above horizontal when the player flips
  upSpeed: 26, // rad/s snapping up
  downSpeed: 9, // rad/s falling back
  leftPivot: { x: 400, y: 715 },
  rightPivot: { x: 640, y: 715 },
};

// The drain gap in the bottom wall, between the flipper tips.
export const DRAIN = { left: 495, right: 545, y: 800 };

// Plunger lane on the table's right edge.
export const PLUNGER = {
  laneLeft: 930,
  laneRight: 1000,
  ballX: 965,
  restY: 748,
  minPower: 520, // launch speed at a tap
  maxPower: 1680, // launch speed at a full hold
  chargeTime: 1.15, // seconds to reach full power
};

export const BUMPER = { radius: 34, kick: 560, points: 100 };
export const SLING = { points: 50, kick: 420 };
export const ROLLOVER = { radius: 16, points: 150 };
export const INLANE = { radius: 14, points: 250 };
export const TARGET = { points: 200, bankBonus: 1000 };
export const RAMP = { points: 500, sensorRadius: 20 };
export const JACKPOT = 5000;

// Combo: every scoring hit inside the window adds one; six hits raise
// the multiplier by one step, up to x5. A drain clears it.
export const COMBO = { window: 2.5, hitsPerStep: 6, maxMultiplier: 5 };

// The first seconds after a launch the drain gives the ball back.
export const BALL_SAVE_SECONDS = 8;

export const GAME = {
  ballsPerGame: 3,
  tiltNudges: 3, // nudges inside the window tilt the table
  tiltWindow: 4, // seconds
  tiltFreeze: 4, // seconds the flippers stay dead after a tilt
};

export const BEST_KEY = 'neon-harbor-pinball-best';

// Neon harbor palette: deep water blues, cyan and magenta neon, warm amber.
export const COLORS = {
  bg: '#070d1d',
  panel: '#0b1526',
  panelEdge: '#1c3358',
  playfield: '#0a1a33',
  playfieldGlow: '#123a6b',
  wall: '#2de2ff',
  wallDim: '#1a7fa8',
  bumper: '#ff2e88',
  bumperRing: '#ff7ab8',
  sling: '#ffb020',
  target: '#ffe14d',
  rollover: '#2de2ff',
  ramp: '#7c5cff',
  flipper: '#f5f7ff',
  flipperEdge: '#2de2ff',
  ball: '#f8fbff',
  ballShade: '#9db4d6',
  text: '#eaf6ff',
  dimText: '#7fa8c9',
  amber: '#ffb020',
  magenta: '#ff2e88',
  cyan: '#2de2ff',
  green: '#37e08b',
  red: '#ff4757',
};
