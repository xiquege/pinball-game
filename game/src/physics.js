// Neon Harbor Pinball — the physics: one ball, gravity, walls, pop
// bumpers, slingshots and the two flippers. Everything runs in small
// substeps so a fast ball never tunnels through a wall.
import { BALL, FLIPPER, DRAIN, PLUNGER, BUMPER, SLING } from './config.js';
import { inRampZone } from './table.js';

const SUBSTEPS = 4;
export const STEP = 1 / 60;

export function createBall(x, y) {
  return {
    x, y, vx: 0, vy: 0, r: BALL.radius,
    // 'lane' (on the plunger, awaiting launch), 'play', or 'gone'.
    state: 'lane',
    // Ramp scoring re-arms once the ball leaves the channel.
    rampArmed: true,
    trail: [],
  };
}

/** A flipper: pivot, current angle, angular velocity, and which side. */
export function createFlipper(side) {
  const pivot = side === 'left' ? FLIPPER.leftPivot : FLIPPER.rightPivot;
  return {
    side,
    px: pivot.x, py: pivot.y,
    // Left flipper angles run clockwise from rest (down-right) to up;
    // the right flipper mirrors it. `sign` folds the mirror into one
    // set of equations: angle = sign * theta, theta in [up, rest].
    sign: side === 'left' ? 1 : -1,
    theta: FLIPPER.restAngle,
    omega: 0,
    pressed: false,
  };
}

/** Tip position of a flipper from its current angle. The mirror is in
 * the x direction only: the tip is `sign * cos(theta)` across and
 * `sin(theta)` down, so rest is down toward the drain on both sides
 * and up is up on both sides. (Negating the angle itself, as an
 * earlier draft did, flips the right flipper upside down.) */
export function flipperTip(f) {
  return {
    x: f.px + Math.cos(f.theta) * FLIPPER.length * f.sign,
    y: f.py + Math.sin(f.theta) * FLIPPER.length,
  };
}

// ---- collision helpers ---------------------------------------------------

// Closest point on segment (ax,ay)-(bx,by) to (px,py).
function closestOnSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  let t = len2 === 0 ? 0 : ((px - ax) * dx + (py - ay) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  return { x: ax + t * dx, y: ay + t * dy, t };
}

// Push the ball out of a segment and reflect the velocity component
// along the segment normal. Returns the impact speed along the normal.
function collideSegment(ball, s, restitution) {
  const c = closestOnSegment(ball.x, ball.y, s.ax, s.ay, s.bx, s.by);
  let nx = ball.x - c.x;
  let ny = ball.y - c.y;
  const d = Math.hypot(nx, ny);
  if (d >= ball.r || d === 0) return 0;
  nx /= d;
  ny /= d;
  ball.x += nx * (ball.r - d);
  ball.y += ny * (ball.r - d);
  const vn = ball.vx * nx + ball.vy * ny;
  if (vn < 0) {
    ball.vx -= (1 + restitution) * vn * nx;
    ball.vy -= (1 + restitution) * vn * ny;
    return -vn;
  }
  return 0;
}

// Same, against a circle (a pop bumper): returns the impact speed.
function collideCircle(ball, cx, cy, r, restitution) {
  let nx = ball.x - cx;
  let ny = ball.y - cy;
  const d = Math.hypot(nx, ny);
  const min = ball.r + r;
  if (d >= min || d === 0) return 0;
  nx /= d;
  ny /= d;
  ball.x += nx * (min - d);
  ball.y += ny * (min - d);
  const vn = ball.vx * nx + ball.vy * ny;
  if (vn < 0) {
    ball.vx -= (1 + restitution) * vn * nx;
    ball.vy -= (1 + restitution) * vn * ny;
    return -vn;
  }
  return 0;
}

// ---- the step ------------------------------------------------------------

/**
 * Advance one ball by `dt` seconds. `events` collects what happened so
 * rules.js can score it: { bumper, sling, target, rollover, inlane,
 * ramp, drained }. The flippers are read for their surface velocity.
 */
export function stepBall(ball, table, flippers, dt, events) {
  if (ball.state !== 'play') return;

  const h = dt / SUBSTEPS;
  for (let i = 0; i < SUBSTEPS; i++) {
    ball.vy += BALL.gravity * h;

    // The ramp carries a ball that is climbing it, so a good shot
    // always makes the top instead of stalling halfway up.
    if (inRampZone(ball) && ball.vy > -350) ball.vy -= 2600 * h;

    const speed = Math.hypot(ball.vx, ball.vy);
    if (speed > BALL.maxSpeed) {
      ball.vx = (ball.vx / speed) * BALL.maxSpeed;
      ball.vy = (ball.vy / speed) * BALL.maxSpeed;
    }

    ball.x += ball.vx * h;
    ball.y += ball.vy * h;

    // Walls.
    for (const w of table.walls) collideSegment(ball, w, 0.35);

    // Pop bumpers: a hard kick away from the centre, plus an event.
    for (let b = 0; b < table.bumpers.length; b++) {
      const bumper = table.bumpers[b];
      const hit = collideCircle(ball, bumper.x, bumper.y, bumper.r, 0.6);
      if (hit > 40) {
        const dd = Math.hypot(ball.x - bumper.x, ball.y - bumper.y) || 1;
        ball.vx += ((ball.x - bumper.x) / dd) * BUMPER.kick;
        ball.vy += ((ball.y - bumper.y) / dd) * BUMPER.kick;
        bumper.flash = 1;
        events.bumper = b;
      }
    }

    // Slingshots: every edge is a wall; the face edge also kicks.
    for (let s = 0; s < table.slings.length; s++) {
      const sling = table.slings[s];
      const p = sling.points;
      for (let e = 0; e < 3; e++) {
        const a = p[e];
        const b = p[(e + 1) % 3];
        const hit = collideSegment(ball, { ax: a[0], ay: a[1], bx: b[0], by: b[1] }, 0.4);
        if (hit > 60 && e === sling.face) {
          // Kick along the face normal, away from the sling body.
          const ex = b[0] - a[0];
          const ey = b[1] - a[1];
          const len = Math.hypot(ex, ey);
          let nx = -ey / len;
          let ny = ex / len;
          // The normal must point away from the triangle's third point.
          const mx = (p[0][0] + p[1][0] + p[2][0]) / 3;
          const my = (p[0][1] + p[1][1] + p[2][1]) / 3;
          if ((mx - a[0]) * nx + (my - a[1]) * ny > 0) {
            nx = -nx;
            ny = -ny;
          }
          ball.vx += nx * SLING.kick;
          ball.vy += ny * SLING.kick;
          sling.flash = 1;
          events.sling = s;
        }
      }
    }

    // Stand-up targets: thin horizontal bars the ball bounces off.
    for (let t = 0; t < table.targets.length; t++) {
      const target = table.targets[t];
      const hit = collideSegment(
        ball,
        { ax: target.x - 22, ay: target.y, bx: target.x + 22, by: target.y },
        0.55,
      );
      if (hit > 60) events.target = t;
    }

    // Flippers: capsules whose surface velocity throws the ball. The
    // capsule starts a little out from the pivot: a full cap at the
    // pivot wedges a slow ball between the funnel wall and the flipper.
    for (const f of flippers) {
      const tip = flipperTip(f);
      const inset = 14 / FLIPPER.length;
      const sx = f.px + (tip.x - f.px) * inset;
      const sy = f.py + (tip.y - f.py) * inset;
      const c = closestOnSegment(ball.x, ball.y, sx, sy, tip.x, tip.y);
      let nx = ball.x - c.x;
      let ny = ball.y - c.y;
      const d = Math.hypot(nx, ny);
      const min = ball.r + FLIPPER.radius;
      if (d >= min || d === 0) continue;
      nx /= d;
      ny /= d;
      ball.x += nx * (min - d);
      ball.y += ny * (min - d);
      // Surface velocity at the contact point: omega x radius.
      const rx = c.x - f.px;
      const ry = c.y - f.py;
      const omega = f.sign * f.omega;
      const svx = -omega * ry;
      const svy = omega * rx;
      const rvx = ball.vx - svx;
      const rvy = ball.vy - svy;
      const vn = rvx * nx + rvy * ny;
      if (vn < 0) {
        ball.vx -= 1.5 * vn * nx;
        ball.vy -= 1.5 * vn * ny;
        // A snapping flipper adds its own upward throw at the tip.
        if (Math.abs(f.omega) > 12) {
          ball.vy -= 60;
        }
      }
    }
  }

  // Ramp sensor: one score per entry into the channel.
  const dx = ball.x - 205;
  const dy = ball.y - 320;
  if (ball.rampArmed && dx * dx + dy * dy < 20 * 20) {
    ball.rampArmed = false;
    events.ramp = true;
  } else if (!inRampZone(ball)) {
    ball.rampArmed = true;
  }

  // Sensors: rollovers and inlanes only score, they never collide.
  for (let i = 0; i < table.rollovers.length; i++) {
    const r = table.rollovers[i];
    const ddx = ball.x - r.x;
    const ddy = ball.y - r.y;
    if (ddx * ddx + ddy * ddy < (r.r + ball.r) * (r.r + ball.r)) {
      events.rollover = i;
    }
  }
  for (let i = 0; i < table.inlanes.length; i++) {
    const r = table.inlanes[i];
    const ddx = ball.x - r.x;
    const ddy = ball.y - r.y;
    if (ddx * ddx + ddy * ddy < (r.r + ball.r) * (r.r + ball.r)) {
      events.inlane = i;
    }
  }

  // The drain: past the bottom wall, between the flipper tips.
  if (ball.y > DRAIN.y) events.drained = true;

  // Trail for the renderer (last few positions, for the motion blur).
  ball.trail.push({ x: ball.x, y: ball.y });
  if (ball.trail.length > 6) ball.trail.shift();
}

/** Move a flipper toward its pressed or rest angle for one step. */
export function stepFlipper(f, dt) {
  const target = f.pressed ? FLIPPER.upAngle : FLIPPER.restAngle;
  const speed = f.pressed ? FLIPPER.upSpeed : FLIPPER.downSpeed;
  const dir = target > f.theta ? 1 : -1;
  const next = f.theta + dir * speed * dt;
  if ((dir > 0 && next >= target) || (dir < 0 && next <= target)) {
    f.theta = target;
    f.omega = 0;
  } else {
    f.theta = next;
    f.omega = dir * speed;
  }
}

/** Launch speed for a plunger held `charge` seconds (0..1). */
export function launchSpeed(charge01) {
  return PLUNGER.minPower + (PLUNGER.maxPower - PLUNGER.minPower) * charge01;
}
