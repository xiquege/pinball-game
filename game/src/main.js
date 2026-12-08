// Neon Harbor Pinball — bootstrap and the one loop. Input is read every
// frame, the game advances in fixed 1/60 s steps, and the renderer
// paints what is there. Screens: title, play, paused and game over.
// Ball flow: serve a ball to the plunger, launch it, play until it
// drains (ball save may give it back), then the next ball, then over.
//
// ?seed=N fixes the attract-mode drift. ?shot=start|play|bonus|end
// (with &seed=N) stages that scene instead of running the loop, paints
// it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, GAME, PLUNGER } from './config.js';
import { createRandom } from './random.js';
import { buildTable } from './table.js';
import { createBall, createFlipper, stepBall, stepFlipper, launchSpeed, STEP } from './physics.js';
import { createRules, applyEvents, stepRules, rearmSensors, nudge, armBallSave } from './rules.js';
import { createAudio } from './audio.js';
import {
  ACTION_CONFIRM, ACTION_PAUSE, ACTION_MUTE, ACTION_RESTART,
  ACTION_NUDGE, ACTION_PLUNGER_DOWN, ACTION_PLUNGER_UP, createInput,
} from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './scenes.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const rng = createRandom(seed);
const table = buildTable();
const rules = createRules();
const audio = createAudio();
const renderer = createRenderer(canvas);

const state = {
  table,
  rules,
  balls: [],
  flippers: [createFlipper('left'), createFlipper('right')],
  ballsLeft: GAME.ballsPerGame,
  score: 0,
  best: 0,
  plunger: { charging: false, charge: 0 },
  particles: [],
  time: 0,
  muted: false,
};

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts one visit.
  }
}

function burst(x, y, color, count, speed = 260) {
  for (let i = 0; i < count; i++) {
    const a = rng() * Math.PI * 2;
    const v = speed * (0.4 + rng() * 0.8);
    state.particles.push({
      x, y,
      vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80,
      life: 0.5 + rng() * 0.7, t: 0,
      color, size: 2 + rng() * 3,
    });
  }
}

/** Put a fresh ball on the plunger, ready to launch. */
function serveBall() {
  const ball = createBall(PLUNGER.ballX, PLUNGER.restY);
  ball.state = 'lane';
  state.balls = [ball];
  state.plunger.charging = false;
  state.plunger.charge = 0;
}

/** Launch the waiting ball with the charged power. */
function launchBall() {
  const ball = state.balls.find((b) => b.state === 'lane');
  if (!ball) return false;
  const power = state.plunger.charge;
  ball.state = 'play';
  ball.vy = -launchSpeed(power);
  ball.vx = 0;
  state.plunger.charging = false;
  state.plunger.charge = 0;
  armBallSave(rules);
  audio.launch();
  return true;
}

function runShot(name) {
  const scene = stageShot(name, state, rng);
  let painted = 0;
  function paint() {
    renderer.draw(state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  state.best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    rules.score = 0;
    rules.combo = 0;
    rules.multiplier = 1;
    rules.multiballReady = false;
    rules.multiballActive = false;
    rules.feed = [];
    rules.banner = null;
    rules.tilted = false;
    rules.tiltTimer = 0;
    state.ballsLeft = GAME.ballsPerGame;
    state.particles = [];
    for (const b of table.bumpers) b.flash = 0;
    for (const s of table.slings) s.flash = 0;
    for (const t of table.targets) t.lit = false;
    for (const r of table.rollovers) r.lit = false;
    for (const r of table.inlanes) r.lit = false;
    serveBall();
    screen = SCREEN_PLAY;
    announce('Playing. Three balls. Hold Space to launch.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    state.score = rules.score;
    if (rules.score > state.best) {
      state.best = rules.score;
      saveBest(state.best);
    }
    audio.gameOver();
    announce(`Game over. Final score ${rules.score}. Best ${state.best}.`);
  }

  function drainBall(ball) {
    ball.state = 'gone';
    state.balls = state.balls.filter((b) => b.state !== 'gone');
    audio.drain();
    if (rules.ballSaveTimer > 0 && !rules.multiballActive) {
      // Ball save: the ball comes back to the plunger, free.
      addFeed('BALL SAVED!');
      audio.ballSave();
      serveBall();
      return;
    }
    if (state.balls.length > 0) {
      // Multiball: the other ball keeps playing.
      if (state.balls.length === 1) rules.multiballActive = false;
      return;
    }
    state.ballsLeft -= 1;
    rules.combo = 0;
    rules.multiplier = 1;
    if (state.ballsLeft > 0) {
      serveBall();
      announce(`${state.ballsLeft} ${state.ballsLeft === 1 ? 'ball' : 'balls'} left. Hold Space to launch.`);
    } else {
      endGame();
    }
  }

  function addFeed(text) {
    rules.feed.unshift({ text, t: 0 });
    if (rules.feed.length > 4) rules.feed.pop();
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      state.muted = audio.toggleMute();
    }
    if (actions & ACTION_RESTART && screen !== SCREEN_TITLE) {
      startGame();
      return;
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) {
      audio.unlock();
      startGame();
      return;
    }
    if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
    if (actions & ACTION_NUDGE && screen === SCREEN_PLAY && !rules.tilted) {
      nudge(rules, state.balls, audio);
    }
    if (actions & ACTION_PLUNGER_DOWN && screen === SCREEN_PLAY) {
      const ball = state.balls.find((b) => b.state === 'lane');
      if (ball) {
        state.plunger.charging = true;
        state.plunger.charge = 0;
        audio.unlock();
      }
    }
    if (actions & ACTION_PLUNGER_UP && screen === SCREEN_PLAY) {
      if (state.plunger.charging) launchBall();
    }
  }

  function step() {
    state.time += STEP;
    // Flipper keys are live every step; a tilt freezes them.
    const pressed = input.flippers();
    state.flippers[0].pressed = pressed.left && !rules.tilted;
    state.flippers[1].pressed = pressed.right && !rules.tilted;
    for (const f of state.flippers) stepFlipper(f, STEP);

    // Plunger charge builds while held.
    if (state.plunger.charging) {
      state.plunger.charge = Math.min(1, state.plunger.charge + STEP / 1.15);
    }

    // Decay bumper / sling flashes.
    for (const b of table.bumpers) b.flash = Math.max(0, b.flash - STEP * 5);
    for (const s of table.slings) s.flash = Math.max(0, s.flash - STEP * 5);

    // Particles drift and fade.
    for (const p of state.particles) {
      p.t += STEP;
      p.x += p.vx * STEP;
      p.y += p.vy * STEP;
      p.vy += 300 * STEP;
    }
    state.particles = state.particles.filter((p) => p.t < p.life);

    if (screen === SCREEN_TITLE) {
      // Attract mode: a ghost ball rolls around the bumpers so the
      // title screen already shows the table alive.
      if (state.balls.length === 0) {
        const ghost = createBall(520, 300);
        ghost.state = 'play';
        ghost.vx = 120;
        ghost.vy = -40;
        state.balls = [ghost];
      }
      const ghost = state.balls[0];
      const events = {};
      stepBall(ghost, table, state.flippers, STEP, events);
      if (events.bumper !== undefined) burst(ghost.x, ghost.y, '#ff2e88', 8, 160);
      const ghostSpeed = Math.hypot(ghost.vx, ghost.vy);
      if (ghost.y > 780 || ghost.x < 60 || ghost.x > 990 || (ghostSpeed < 30 && ghost.y > 600)) {
        ghost.x = 520;
        ghost.y = 300;
        ghost.vx = 120 + rng() * 120;
        ghost.vy = -40;
      }
      return;
    }
    if (screen !== SCREEN_PLAY) return;

    stepRules(rules, STEP);
    const liveBalls = state.balls.filter((b) => b.state === 'play' || b.state === 'lane');
    for (const ball of [...liveBalls]) {
      if (ball.state !== 'play') continue;
      const events = {};
      stepBall(ball, table, state.flippers, STEP, events);
      // Ball search: a ball that sits nearly still for a while (a
      // notch in the geometry, a soft landing) gets a kick toward the
      // middle so the game never dead-ends on a stuck ball.
      const speed = Math.hypot(ball.vx, ball.vy);
      ball.still = speed < 25 ? (ball.still ?? 0) + STEP : 0;
      if (ball.still > 2.5) {
        ball.still = 0;
        ball.vx += ball.x < 520 ? 240 : -240;
        ball.vy -= 340;
        addFeed('BALL SEARCH — nudged!');
      }
      // A ball that fell back down the shooter lane and came to rest
      // there is served back to the plunger instead of sitting dead.
      if (
        ball.state === 'play' &&
        ball.x > 935 && ball.y > 650 &&
        Math.hypot(ball.vx, ball.vy) < 60
      ) {
        ball.state = 'lane';
        ball.x = PLUNGER.ballX;
        ball.y = PLUNGER.restY;
        ball.vx = 0;
        ball.vy = 0;
        continue;
      }
      const before = rules.score;
      applyEvents(rules, table, events, audio);
      if (events.bumper !== undefined) burst(ball.x, ball.y, '#ff2e88', 10);
      if (events.sling !== undefined) burst(ball.x, ball.y, '#ffb020', 8);
      if (events.ramp) burst(ball.x, ball.y, '#7c5cff', 22, 320);
      if (rules.score > before && events.ramp && rules.multiballActive) {
        burst(ball.x, ball.y, '#ffd23f', 40, 420);
      }
      if (events.drained) drainBall(ball);
    }
    rearmSensors(rules, table, state.balls);

    // Multiball: the jackpot serves a second ball into the lane and
    // auto-launches it a beat later.
    if (rules.multiballActive && state.balls.length === 1 && state.balls[0].state === 'play') {
      if (!state.multiballServed) {
        state.multiballServed = true;
        state.multiballTimer = 0.8;
      }
    }
    if (state.multiballServed && state.multiballTimer !== undefined) {
      state.multiballTimer -= STEP;
      if (state.multiballTimer <= 0) {
        state.multiballServed = false;
        state.multiballTimer = undefined;
        const extra = createBall(PLUNGER.ballX, PLUNGER.restY);
        extra.state = 'play';
        extra.vy = -launchSpeed(0.65);
        state.balls.push(extra);
        armBallSave(rules);
        audio.launch();
      }
    }
    if (!rules.multiballActive) {
      state.multiballServed = false;
      state.multiballTimer = undefined;
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    state.score = rules.score;
    renderer.draw(state, screen, state.best);
  }

  // Leaving the tab pauses a running game rather than draining unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  // Fit the 1280x800 view into the window, keeping its aspect.
  function fit() {
    const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 800);
    canvas.style.width = `${Math.floor(1280 * scale)}px`;
    canvas.style.height = `${Math.floor(800 * scale)}px`;
  }
  window.addEventListener('resize', fit);
  fit();

  announce('Neon Harbor Pinball. Press Enter or click to play.');
  // Expose the live state for the play-test driver.
  window.__pinball = { state, get screen() { return screen; }, rules, table };
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
