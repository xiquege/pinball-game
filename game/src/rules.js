// Neon Harbor Pinball — the rules: scoring, combos and the multiplier,
// the NEO rollovers that arm the jackpot, multiball, ball save, tilt,
// and the feed of recent events the scoreboard shows.
import {
  BUMPER, SLING, ROLLOVER, INLANE, TARGET, RAMP, JACKPOT,
  COMBO, BALL_SAVE_SECONDS, GAME,
} from './config.js';

export function createRules() {
  return {
    score: 0,
    combo: 0,
    comboTimer: 0,
    multiplier: 1,
    multiballReady: false,
    multiballActive: false,
    ballsInPlay: 0,
    ballSaveTimer: 0,
    // Nudge / tilt bookkeeping.
    nudgeTimes: [],
    tiltTimer: 0,
    tilted: false,
    // Recent events for the scoreboard ticker, newest first.
    feed: [],
    // One-shot banners the renderer shows big on the table.
    banner: null,
    bannerTimer: 0,
    // Rollover / target re-arm: a sensor scores once per pass.
    rolloverArmed: [true, true, true],
    inlaneArmed: [true, true],
    targetArmed: [true, true, true],
    lastEvent: null,
  };
}

function addFeed(rules, text) {
  rules.feed.unshift({ text, t: 0 });
  if (rules.feed.length > 4) rules.feed.pop();
}

function showBanner(rules, text, sub) {
  rules.banner = { text, sub: sub ?? '' };
  rules.bannerTimer = 2.2;
}

/** Score `base` points through the current multiplier; track the combo. */
function award(rules, base, label) {
  const points = base * rules.multiplier;
  rules.score += points;
  rules.combo += 1;
  rules.comboTimer = COMBO.window;
  const nextMult = Math.min(
    COMBO.maxMultiplier,
    1 + Math.floor(rules.combo / COMBO.hitsPerStep),
  );
  if (nextMult > rules.multiplier) {
    rules.multiplier = nextMult;
    addFeed(rules, `MULTIPLIER x${rules.multiplier}!`);
  }
  rules.lastEvent = label;
  return points;
}

/**
 * Feed one physics step's events into the rules. `sfx` is the audio
 * module (or null in tests); every scored hit plays its sound here.
 */
export function applyEvents(rules, table, events, sfx) {
  if (events.bumper !== undefined) {
    const b = table.bumpers[events.bumper];
    if (!rules.tilted) {
      const pts = award(rules, BUMPER.points, 'bumper');
      addFeed(rules, `BUMPER +${pts}`);
      if (sfx) sfx.bumper();
    }
    b.flash = 1;
  }

  if (events.sling !== undefined) {
    const s = table.slings[events.sling];
    if (!rules.tilted) {
      const pts = award(rules, SLING.points, 'sling');
      addFeed(rules, `SLING +${pts}`);
      if (sfx) sfx.sling();
    }
    s.flash = 1;
  }

  if (events.target !== undefined && rules.targetArmed[events.target]) {
    rules.targetArmed[events.target] = false;
    const t = table.targets[events.target];
    if (!rules.tilted) {
      const pts = award(rules, TARGET.points, 'target');
      addFeed(rules, `TARGET +${pts}`);
      if (sfx) sfx.target();
    }
    t.lit = true;
    if (table.targets.every((q) => q.lit)) {
      rules.score += TARGET.bankBonus * rules.multiplier;
      addFeed(rules, `TARGET BANK +${TARGET.bankBonus * rules.multiplier}`);
      showBanner(rules, 'TARGET BANK!', `+${TARGET.bankBonus * rules.multiplier}`);
      if (sfx) sfx.bank();
      for (const q of table.targets) q.lit = false;
    }
  }

  if (events.rollover !== undefined && rules.rolloverArmed[events.rollover]) {
    rules.rolloverArmed[events.rollover] = false;
    const r = table.rollovers[events.rollover];
    if (!rules.tilted) {
      const pts = award(rules, ROLLOVER.points, 'rollover');
      addFeed(rules, `${r.letter} +${pts}`);
      if (sfx) sfx.rollover();
    }
    r.lit = true;
    if (table.rollovers.every((q) => q.lit) && !rules.multiballReady) {
      rules.multiballReady = true;
      addFeed(rules, 'NEO COMPLETE — JACKPOT RAMP LIT!');
      showBanner(rules, 'NEO COMPLETE!', 'Hit the ramp for the jackpot');
      if (sfx) sfx.neo();
    }
  }

  if (events.inlane !== undefined && rules.inlaneArmed[events.inlane]) {
    rules.inlaneArmed[events.inlane] = false;
    const lane = table.inlanes[events.inlane];
    if (!rules.tilted) {
      const pts = award(rules, INLANE.points, 'inlane');
      addFeed(rules, `${lane.letter} +${pts}`);
      if (sfx) sfx.rollover();
    }
    lane.lit = true;
    if (table.inlanes.every((q) => q.lit)) {
      rules.score += 1000 * rules.multiplier;
      addFeed(rules, `HARBOR LANES +${1000 * rules.multiplier}`);
      showBanner(rules, 'HARBOR LANES!', `+${1000 * rules.multiplier}`);
      if (sfx) sfx.bank();
      for (const q of table.inlanes) q.lit = false;
    }
  }

  if (events.ramp) {
    if (!rules.tilted) {
      if (rules.multiballReady) {
        rules.multiballReady = false;
        rules.multiballActive = true;
        rules.score += JACKPOT;
        addFeed(rules, `JACKPOT +${JACKPOT}`);
        showBanner(rules, 'JACKPOT!', `+${JACKPOT} — MULTIBALL!`);
        if (sfx) sfx.jackpot();
        for (const q of table.rollovers) q.lit = false;
        rules.lastEvent = 'jackpot';
      } else {
        const pts = award(rules, RAMP.points, 'ramp');
        addFeed(rules, `RAMP +${pts}`);
        showBanner(rules, 'RAMP!', `+${pts}`);
        if (sfx) sfx.ramp();
      }
    }
  }
}

/** Per-frame housekeeping: combo decay, banners, lamps, ball save. */
export function stepRules(rules, dt) {
  if (rules.comboTimer > 0) {
    rules.comboTimer -= dt;
    if (rules.comboTimer <= 0) {
      rules.combo = 0;
      rules.multiplier = 1;
    }
  }
  if (rules.bannerTimer > 0) {
    rules.bannerTimer -= dt;
    if (rules.bannerTimer <= 0) rules.banner = null;
  }
  if (rules.ballSaveTimer > 0) rules.ballSaveTimer -= dt;
  if (rules.tiltTimer > 0) {
    rules.tiltTimer -= dt;
    if (rules.tiltTimer <= 0) {
      rules.tilted = false;
      rules.nudgeTimes = [];
    }
  }
  for (const item of rules.feed) item.t += dt;
  rules.feed = rules.feed.filter((item) => item.t < 6);
}

/** Re-arm a sensor once the ball has rolled off it. */
export function rearmSensors(rules, table, balls) {
  const near = (x, y, r) =>
    balls.some((b) => b.state === 'play' && (b.x - x) ** 2 + (b.y - y) ** 2 < (r + 14) ** 2);
  table.rollovers.forEach((r, i) => {
    if (!near(r.x, r.y, r.r)) rules.rolloverArmed[i] = true;
  });
  table.inlanes.forEach((r, i) => {
    if (!near(r.x, r.y, r.r)) rules.inlaneArmed[i] = true;
  });
  table.targets.forEach((t, i) => {
    if (!near(t.x, t.y, 30)) rules.targetArmed[i] = true;
  });
}

/**
 * A nudge: shove every live ball sideways. Too many nudges in the
 * window tilt the table: no scoring, dead flippers, for a few seconds.
 * Returns 'nudge' | 'tilt' | null.
 */
export function nudge(rules, balls, sfx) {
  const now = performance.now() / 1000;
  rules.nudgeTimes = rules.nudgeTimes.filter((t) => now - t < GAME.tiltWindow);
  rules.nudgeTimes.push(now);
  if (rules.nudgeTimes.length >= GAME.tiltNudges) {
    rules.tilted = true;
    rules.tiltTimer = GAME.tiltFreeze;
    showBanner(rules, 'TILT!', 'Flippers dead — easy on the table');
    addFeed(rules, 'TILT!');
    if (sfx) sfx.tilt();
    return 'tilt';
  }
  const dir = rules.nudgeTimes.length % 2 === 0 ? 1 : -1;
  for (const b of balls) {
    if (b.state === 'play') {
      b.vx += dir * 260;
      b.vy -= 60;
    }
  }
  if (sfx) sfx.nudge();
  return 'nudge';
}

/** Arm the ball-save lamp when a ball is launched. */
export function armBallSave(rules) {
  rules.ballSaveTimer = BALL_SAVE_SECONDS;
}
