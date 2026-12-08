// Neon Harbor Pinball — the table itself: every wall, bumper, sling,
// target, rollover and the ramp, as plain geometry the physics in
// physics.js collides with and the renderer in render.js draws.
// Coordinates are the 1280x800 logical view; the table spans x 40..1000
// and the right-hand panel (x 1020..1260) holds the scoreboard.
import { BUMPER, FLIPPER, PLUNGER, ROLLOVER, INLANE } from './config.js';

// A wall segment the ball bounces off: {ax, ay, bx, by}.
function seg(ax, ay, bx, by) {
  return { ax, ay, bx, by };
}

// The top arch, a polyline curving over the table from the plunger lane
// (right) to the left wall. A launched ball rides it left and drops in.
// The first two segments are the lane's ceiling: they catch the rising
// ball and turn it left, over the divider, into the playfield.
const ARCH = [
  [1000, 120], [960, 70], [900, 45], [760, 35], [640, 30], [520, 28],
  [400, 30], [280, 45], [170, 75], [110, 105], [40, 140],
];

// The ramp: a curved channel up the table's left side. Two walls form it:
// the outer wall (left) and the inner wall (right) with an entrance gap
// at the bottom and an exit gap near the top. The ball enters moving up,
// climbs the channel and drops out near the top rollovers.
const RAMP_OUTER = [
  [180, 560], [168, 470], [160, 380], [156, 290], [158, 210], [160, 170],
];
const RAMP_INNER = [
  [250, 560], [240, 470], [234, 380], [232, 300], [230, 250],
];
const RAMP_TOP = [160, 170, 230, 170]; // cap across the channel's top

export function buildTable() {
  const walls = [];

  // Outer boundary: arch, left wall, funnels to the flippers, bottom
  // wall with the drain gap, plunger lane walls and divider.
  for (let i = 0; i < ARCH.length - 1; i++) {
    walls.push(seg(ARCH[i][0], ARCH[i][1], ARCH[i + 1][0], ARCH[i + 1][1]));
  }
  walls.push(seg(40, 140, 40, 770)); // left wall
  walls.push(seg(40, 600, 290, 690)); // left funnel
  // The funnels stop just short of the flipper pivots: a funnel that
  // ends exactly on a pivot leaves a notch where a slow ball wedges
  // between the funnel and the flipper cap. Ending short, the ball
  // rolls off the funnel's end and drops onto the flipper.
  walls.push(seg(290, 690, 385, 712));
  // Bottom walls slope down toward the drain gap: a ball that rolls off
  // a flipper tip funnels into the drain instead of resting on a flat.
  walls.push(seg(40, 770, 495, 792)); // bottom wall, left of the drain
  walls.push(seg(545, 792, 1000, 770)); // bottom wall, right of the drain
  walls.push(seg(1000, 120, 1000, 770)); // plunger lane outer wall
  walls.push(seg(PLUNGER.laneLeft, 140, PLUNGER.laneLeft, 600)); // divider
  walls.push(seg(PLUNGER.laneLeft, 600, 750, 690)); // right funnel
  walls.push(seg(750, 690, 655, 712));

  // Ramp channel walls.
  for (let i = 0; i < RAMP_OUTER.length - 1; i++) {
    walls.push(seg(RAMP_OUTER[i][0], RAMP_OUTER[i][1], RAMP_OUTER[i + 1][0], RAMP_OUTER[i + 1][1]));
  }
  for (let i = 0; i < RAMP_INNER.length - 1; i++) {
    walls.push(seg(RAMP_INNER[i][0], RAMP_INNER[i][1], RAMP_INNER[i + 1][0], RAMP_INNER[i + 1][1]));
  }
  walls.push(seg(RAMP_TOP[0], RAMP_TOP[1], RAMP_TOP[2], RAMP_TOP[3]));

  // The three pop bumpers, in a triangle under the top rollovers.
  const bumpers = [
    { x: 400, y: 250, r: BUMPER.radius, flash: 0 },
    { x: 520, y: 190, r: BUMPER.radius, flash: 0 },
    { x: 640, y: 250, r: BUMPER.radius, flash: 0 },
  ];

  // Slingshots: triangles above the flippers. `face` is the edge the
  // ball strikes (first two points); a hit there kicks the ball back.
  const slings = [
    {
      points: [[320, 545], [430, 625], [320, 655]],
      face: 0, flash: 0,
    },
    {
      points: [[720, 545], [610, 625], [720, 655]],
      face: 0, flash: 0,
    },
  ];

  // Stand-up target bank, mid-table, faces down toward the flippers.
  const targets = [
    { x: 440, y: 400, lit: false },
    { x: 520, y: 400, lit: false },
    { x: 600, y: 400, lit: false },
  ];

  // Top rollovers: light N, E, O. All three lit arms the jackpot ramp.
  const rollovers = [
    { x: 270, y: 150, r: ROLLOVER.radius, letter: 'N', lit: false },
    { x: 520, y: 120, r: ROLLOVER.radius, letter: 'E', lit: false },
    { x: 770, y: 150, r: ROLLOVER.radius, letter: 'O', lit: false },
  ];

  // Inlane rollovers on the funnels: light H (left) and R (right).
  // Both lit together pay a bonus and reset.
  const inlanes = [
    { x: 330, y: 665, r: INLANE.radius, letter: 'H', lit: false },
    { x: 710, y: 665, r: INLANE.radius, letter: 'R', lit: false },
  ];

  return { walls, bumpers, slings, targets, rollovers, inlanes };
}

/** The ramp channel's climb zone: a ball moving up inside it gets a lift. */
export const RAMP_ZONE = { left: 165, right: 245, top: 180, bottom: 545 };
export const RAMP_SENSOR = { x: 205, y: 320, r: 20 };

/** True when the ball centre is inside the ramp channel. */
export function inRampZone(ball) {
  return (
    ball.x > RAMP_ZONE.left &&
    ball.x < RAMP_ZONE.right &&
    ball.y > RAMP_ZONE.top &&
    ball.y < RAMP_ZONE.bottom
  );
}
