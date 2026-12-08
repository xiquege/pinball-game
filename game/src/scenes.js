// Neon Harbor Pinball — deterministic screenshot scenes. Each one sets
// the game to a moment that shows the table at its most complete: the
// title, a mid-game rally, a multiball jackpot, and game over. The
// play-test and the screenshots both drive these, never hand-edited
// pixels: every shot is a real render of the game's own code.
import { PLUNGER } from './config.js';
import { createBall } from './physics.js';

function resetTable(state) {
  for (const b of state.table.bumpers) b.flash = 0;
  for (const s of state.table.slings) s.flash = 0;
  for (const t of state.table.targets) t.lit = false;
  for (const r of state.table.rollovers) r.lit = false;
  for (const r of state.table.inlanes) r.lit = false;
  state.particles = [];
  state.rules.feed = [];
  state.rules.banner = null;
  state.rules.bannerTimer = 0;
  state.rules.combo = 0;
  state.rules.multiplier = 1;
  state.rules.multiballReady = false;
  state.rules.multiballActive = false;
  state.rules.ballSaveTimer = 0;
  state.rules.tilted = false;
  state.rules.score = 0;
  state.score = 0;
}

function putBall(state, x, y, vx, vy) {
  const ball = createBall(x, y);
  ball.state = 'play';
  ball.vx = vx;
  ball.vy = vy;
  ball.trail = [
    { x: x - vx * 0.05, y: y - vy * 0.05 },
    { x: x - vx * 0.035, y: y - vy * 0.035 },
    { x: x - vx * 0.02, y: y - vy * 0.02 },
  ];
  state.balls = [ball];
  return ball;
}

function burstAt(state, rng, x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const a = rng() * Math.PI * 2;
    const v = 120 + rng() * 260;
    state.particles.push({
      x, y,
      vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60,
      life: 0.7 + rng() * 0.9, t: rng() * 0.4,
      color, size: 2 + rng() * 3,
    });
  }
}

export function stageShot(name, state, rng) {
  resetTable(state);
  state.best = 48200;

  if (name === 'start') {
    // Title screen over a live table: a ball mid-flight by the bumpers.
    state.ballsLeft = 3;
    const ball = putBall(state, 560, 330, 240, -160);
    ball.trail = [
      { x: 480, y: 390 }, { x: 510, y: 365 }, { x: 535, y: 348 },
    ];
    state.table.bumpers[1].flash = 0.6;
    state.rules.feed = [{ text: 'NEON HARBOR PINBALL', t: 0 }];
    return { screen: 'title', best: state.best };
  }

  if (name === 'play') {
    // Mid-game rally: a real score, a combo running, N and E lit, the
    // ball screaming off the middle bumper toward the ramp.
    state.rules.score = 12450;
    state.score = 12450;
    state.rules.combo = 9;
    state.rules.comboTimer = 1.8;
    state.rules.multiplier = 2;
    state.ballsLeft = 2;
    state.rules.ballSaveTimer = 4.2;
    state.table.rollovers[0].lit = true;
    state.table.rollovers[1].lit = true;
    state.table.targets[0].lit = true;
    state.table.inlanes[0].lit = true;
    state.table.bumpers[1].flash = 1;
    state.table.slings[0].flash = 0.7;
    const ball = putBall(state, 560, 300, 320, -420);
    ball.trail = [
      { x: 470, y: 430 }, { x: 500, y: 385 }, { x: 530, y: 345 },
    ];
    burstAt(state, rng, 520, 190, '#ff2e88', 14);
    state.rules.feed = [
      { text: 'BUMPER +200', t: 0.4 },
      { text: 'E +300', t: 1.2 },
      { text: 'MULTIPLIER x2!', t: 1.6 },
    ];
    return { screen: 'play', best: state.best };
  }

  if (name === 'bonus') {
    // The jackpot moment: two balls live, MULTIBALL lit, the banner up.
    state.rules.score = 48200;
    state.score = 48200;
    state.rules.combo = 14;
    state.rules.comboTimer = 2.1;
    state.rules.multiplier = 3;
    state.rules.multiballActive = true;
    state.ballsLeft = 2;
    state.table.rollovers.forEach((r) => { r.lit = true; });
    state.table.targets.forEach((t) => { t.lit = true; });
    state.table.bumpers[0].flash = 1;
    state.table.bumpers[2].flash = 1;
    const ball = putBall(state, 205, 340, 60, -380);
    ball.trail = [
      { x: 190, y: 480 }, { x: 195, y: 430 }, { x: 200, y: 385 },
    ];
    const second = createBall(700, 480);
    second.state = 'play';
    second.vx = -260;
    second.vy = -120;
    second.trail = [
      { x: 790, y: 540 }, { x: 755, y: 515 }, { x: 725, y: 498 },
    ];
    state.balls.push(second);
    burstAt(state, rng, 205, 320, '#7c5cff', 26);
    burstAt(state, rng, 520, 190, '#ffd23f', 22);
    state.rules.banner = { text: 'JACKPOT!', sub: '+5000 — MULTIBALL!' };
    state.rules.bannerTimer = 2.0;
    state.rules.feed = [
      { text: 'JACKPOT +5000', t: 0.3 },
      { text: 'NEO COMPLETE — JACKPOT RAMP LIT!', t: 1.4 },
      { text: 'RAMP +1500', t: 2.2 },
    ];
    return { screen: 'play', best: state.best };
  }

  if (name === 'end') {
    // Game over with a new high score, confetti over the table.
    state.rules.score = 52300;
    state.score = 52300;
    state.best = 52300;
    state.ballsLeft = 0;
    state.rules.multiplier = 1;
    state.rules.feed = [
      { text: 'JACKPOT +5000', t: 0.5 },
      { text: 'TARGET BANK +3000', t: 1.5 },
    ];
    const ball = createBall(PLUNGER.ballX, PLUNGER.restY);
    ball.state = 'lane';
    state.balls = [ball];
    burstAt(state, rng, 520, 380, '#ffd23f', 40);
    burstAt(state, rng, 400, 250, '#ff2e88', 24);
    burstAt(state, rng, 640, 250, '#2de2ff', 24);
    return { screen: 'over', best: state.best };
  }

  throw new Error(`unknown shot: ${name}`);
}
