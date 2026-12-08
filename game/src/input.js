// Neon Harbor Pinball — keyboard and mouse. Flippers on the arrow keys
// (or Z / M), the plunger on Space or Down (hold to charge, release to
// launch), Enter to start, P to pause, M to mute, R to restart, N to
// nudge. The mouse flips too: press the left or right half of the
// table, and press-and-hold the plunger lane to charge the launch.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;
export const ACTION_RESTART = 8;
export const ACTION_NUDGE = 16;
export const ACTION_PLUNGER_DOWN = 32;
export const ACTION_PLUNGER_UP = 64;

export function createInput(canvas) {
  let actions = 0;
  const keys = new Set();
  let leftDown = false;
  let rightDown = false;
  let plungerHeld = false;
  let mouseLeft = false;
  let mouseRight = false;
  let mousePlunger = false;

  function queue(action) {
    actions |= action;
  }

  function flipperState() {
    return {
      left: leftDown || mouseLeft,
      right: rightDown || mouseRight,
    };
  }

  function onKeyDown(e) {
    if (e.repeat) {
      if (e.code === 'Space' || e.code === 'ArrowDown') e.preventDefault();
      return;
    }
    switch (e.code) {
      case 'ArrowLeft':
      case 'KeyZ':
        leftDown = true;
        e.preventDefault();
        break;
      case 'ArrowRight':
      case 'KeyM':
        rightDown = true;
        e.preventDefault();
        break;
      case 'Space':
      case 'ArrowDown':
        plungerHeld = true;
        queue(ACTION_PLUNGER_DOWN);
        e.preventDefault();
        break;
      case 'Enter':
        queue(ACTION_CONFIRM);
        break;
      case 'KeyP':
        queue(ACTION_PAUSE);
        break;
      case 'KeyM':
        // M is the right flipper while held; a tap also mutes is too
        // confusing, so mute lives on KeyM only via the action queue
        // when no flipper press is active. (Mute is on KeyU instead.)
        break;
      case 'KeyU':
        queue(ACTION_MUTE);
        break;
      case 'KeyR':
        queue(ACTION_RESTART);
        break;
      case 'KeyN':
        queue(ACTION_NUDGE);
        break;
      default:
        break;
    }
  }

  function onKeyUp(e) {
    switch (e.code) {
      case 'ArrowLeft':
      case 'KeyZ':
        leftDown = false;
        break;
      case 'ArrowRight':
      case 'KeyM':
        rightDown = false;
        break;
      case 'Space':
      case 'ArrowDown':
        plungerHeld = false;
        queue(ACTION_PLUNGER_UP);
        break;
      default:
        break;
    }
  }

  // Mouse: which part of the table the press landed on decides the job.
  // The canvas is scaled to the window, so map client pixels back to
  // the 1280x800 logical view first.
  function logicalPoint(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * 1280,
      y: ((e.clientY - rect.top) / rect.height) * 800,
    };
  }

  function onMouseDown(e) {
    const p = logicalPoint(e);
    if (p.x >= 930 && p.y > 500) {
      mousePlunger = true;
      queue(ACTION_PLUNGER_DOWN);
    } else if (p.x < 520) {
      mouseLeft = true;
    } else {
      mouseRight = true;
    }
  }

  function onMouseUp(e) {
    if (mousePlunger) {
      mousePlunger = false;
      queue(ACTION_PLUNGER_UP);
    }
    mouseLeft = false;
    mouseRight = false;
  }

  function onClick(e) {
    // A click anywhere also confirms on the title / game-over screens;
    // the game loop only acts on it there, so it is safe during play.
    const p = logicalPoint(e);
    if (p.x < 930 || p.y <= 500) queue(ACTION_CONFIRM);
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);
  canvas.addEventListener('click', onClick);

  return {
    flippers() {
      return flipperState();
    },
    get plungerHeld() {
      return plungerHeld || mousePlunger;
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
