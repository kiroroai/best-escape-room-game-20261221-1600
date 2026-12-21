// puzzles.js: the whole lock chain as pure state and rules. No DOM, no canvas,
// so the chain can be played through in Node exactly as a player plays it.
//
// The chain, in order:
//   1. A screwdriver hides under the lifted corner of the rug.
//   2. The desk drawer opens on a three-symbol dial. The signal-flag poster
//      on the wall shows the order in plain sight: anchor, bell, moon.
//      Inside: a fuse and the harbourmaster's note.
//   3. The screwdriver opens the fuse panel; the fuse lights the small UV
//      lamp over the buoy painting. The painting's numbers are UV ink, so
//      they only read under that lamp: order the buoys deepest first.
//   4. That order is the wall safe's keypad code. Inside: the brass key.
//   5. The brass key opens the chained, padlocked door before the tide
//      fills the office.

export const DIAL_SYMBOLS = ['anchor', 'moon', 'bell', 'star'];
export const DIAL_SOLUTION = ['anchor', 'bell', 'moon'];

// Buoys left to right in the painting. `depth` is how far each sits under
// its painted tide line; deepest first spells the safe code.
export const PAINTED_BUOYS = [
  { number: 8, depth: 3, paint: '#b8452e' },
  { number: 1, depth: 1, paint: '#c9973f' },
  { number: 3, depth: 4, paint: '#3e7d74' },
  { number: 6, depth: 2, paint: '#e8dcc0' },
];
export const SAFE_CODE = [...PAINTED_BUOYS]
  .sort((a, b) => b.depth - a.depth)
  .map((buoy) => String(buoy.number))
  .join('');

export const TIDE_SECONDS = 12 * 60;
export const KEYPAD_LOCKOUT_SECONDS = 20;
export const HINT_STALL_SECONDS = 90;

export function createGameState() {
  return {
    screen: 'title', // title | room | escaped | flooded
    panel: null, // dial | keypad | poster | painting | note | fusebox | door
    message: 'The tide is coming under the door. Three locks between you and the street.',
    inventory: { screwdriver: false, fuse: false, note: false, brassKey: false },
    rugLifted: false,
    dial: ['star', 'star', 'star'],
    drawerOpen: false,
    fusePanelOpen: false,
    fuseInstalled: false,
    uvLampOn: false,
    keypadEntry: '',
    keypadWrongStreak: 0,
    keypadLockoutLeft: 0,
    safeOpen: false,
    doorUnlocked: false,
    elapsed: 0,
    timeLeft: TIDE_SECONDS,
    secondsSinceProgress: 0,
    failures: 0,
    hintUnlocked: false,
    hintsUsed: 0,
  };
}

function progress(state, message) {
  state.message = message;
  state.secondsSinceProgress = 0;
  return { ok: true, message };
}

function refuse(state, message, countsAsFailure = false) {
  state.message = message;
  if (countsAsFailure) {
    state.failures += 1;
    if (state.failures >= 3) state.hintUnlocked = true;
  }
  return { ok: false, message };
}

/** Lock 0: the screwdriver under the rug corner. */
export function liftRugCorner(state) {
  if (state.inventory.screwdriver) {
    return refuse(state, 'Only dust under the rug now. The screwdriver is already in your pocket.');
  }
  state.rugLifted = true;
  state.inventory.screwdriver = true;
  return progress(state, 'Under the lifted rug corner: a flathead screwdriver, still dry. Taken.');
}

/** Turn one dial wheel of the desk drawer to its next symbol. */
export function cycleDialWheel(state, wheelIndex) {
  if (state.drawerOpen) return refuse(state, 'The drawer is already open.');
  const at = DIAL_SYMBOLS.indexOf(state.dial[wheelIndex]);
  state.dial[wheelIndex] = DIAL_SYMBOLS[(at + 1) % DIAL_SYMBOLS.length];
  return { ok: true, message: state.message };
}

/** Lock 1: try the drawer dial against the poster's order. */
export function tryOpenDrawer(state) {
  if (state.drawerOpen) return refuse(state, 'The drawer hangs open, empty but for dust.');
  const matches = state.dial.every((symbol, i) => symbol === DIAL_SOLUTION[i]);
  if (!matches) {
    return refuse(
      state,
      'The dial clicks, then refuses. Three harbour symbols, in some order the room already knows.',
      true,
    );
  }
  state.drawerOpen = true;
  state.inventory.fuse = true;
  state.inventory.note = true;
  return progress(
    state,
    'Anchor, bell, moon. The drawer slides open: a glass fuse and a note in the harbourmaster\u2019s hand.',
  );
}

/** The fuse panel: screws first, then the fuse itself. */
export function workFusePanel(state) {
  if (state.fuseInstalled) {
    return refuse(state, 'The fuse sits warm in its clips. The little lamp over the painting hums violet.');
  }
  if (!state.fusePanelOpen) {
    if (!state.inventory.screwdriver) {
      return refuse(state, 'Four slotted screws hold the fuse panel shut. You need a screwdriver.');
    }
    state.fusePanelOpen = true;
    if (!state.inventory.fuse) {
      return progress(state, 'Screws out. Inside, one empty pair of fuse clips, waiting.');
    }
  }
  if (!state.inventory.fuse) {
    return refuse(state, 'The empty clips wait for a fuse of the right size.');
  }
  state.inventory.fuse = false;
  state.fuseInstalled = true;
  state.uvLampOn = true;
  return progress(
    state,
    'The fuse seats with a click. Over the buoy painting, a small lamp wakes up violet.',
  );
}

/** Lock 2: one keypad digit. Four digits submit themselves. */
export function pressKeypadDigit(state, digit) {
  if (state.safeOpen) return refuse(state, 'The safe door stands open. The brass key is yours already.');
  if (state.keypadLockoutLeft > 0) {
    return refuse(state, `The keypad is sulking. ${Math.ceil(state.keypadLockoutLeft)} seconds of lockout left.`);
  }
  state.keypadEntry += digit;
  if (state.keypadEntry.length < SAFE_CODE.length) {
    return { ok: true, message: state.message, partial: true };
  }
  const entered = state.keypadEntry;
  state.keypadEntry = '';
  if (entered !== SAFE_CODE) {
    state.keypadWrongStreak += 1;
    if (state.keypadWrongStreak >= 3) {
      state.keypadWrongStreak = 0;
      state.keypadLockoutLeft = KEYPAD_LOCKOUT_SECONDS;
      state.hintUnlocked = true;
      return refuse(
        state,
        'Three wrong codes. The safe locks you out for a spell. Guessing will not float; read the painting.',
        true,
      );
    }
    return refuse(state, 'A flat buzz. The safe keeps its secret.', true);
  }
  state.safeOpen = true;
  state.inventory.brassKey = true;
  return progress(state, 'Deepest buoy first. The safe sighs open on a heavy brass key.');
}

export function clearKeypadEntry(state) {
  state.keypadEntry = '';
  return { ok: true, message: state.message };
}

/** Lock 3: the chained door and its padlock. */
export function tryUnlockDoor(state) {
  if (state.doorUnlocked) return refuse(state, 'The chain hangs loose. Morning is right there.');
  if (!state.inventory.brassKey) {
    return refuse(
      state,
      'A harbour chain and a padlock the size of a fist. The keyhole is brass-shaped and patient.',
    );
  }
  state.doorUnlocked = true;
  state.screen = 'escaped';
  state.panel = null;
  return progress(state, 'The brass key turns like it was oiled yesterday. You step out into the dawn.');
}

/** Advance the tide. Returns 'flooded' on the tick the water wins. */
export function tickTide(state, dtSeconds) {
  if (state.screen !== 'room') return null;
  state.elapsed += dtSeconds;
  state.timeLeft = Math.max(0, TIDE_SECONDS - state.elapsed);
  state.secondsSinceProgress += dtSeconds;
  if (state.secondsSinceProgress >= HINT_STALL_SECONDS) state.hintUnlocked = true;
  if (state.keypadLockoutLeft > 0) {
    state.keypadLockoutLeft = Math.max(0, state.keypadLockoutLeft - dtSeconds);
  }
  if (state.timeLeft <= 0) {
    state.screen = 'flooded';
    state.panel = null;
    state.message = 'The tide takes the office, desk, dial, safe and all.';
    return 'flooded';
  }
  return null;
}

/** How many of the three locks are beaten, for the HUD chips. */
export function locksBeaten(state) {
  return [state.drawerOpen, state.safeOpen, state.doorUnlocked];
}

/** The next honest nudge, based on the first unbeaten step. */
export function nextHint(state) {
  if (!state.inventory.screwdriver) {
    return 'Hint: the rug corner by the desk leg does not lie flat. Something is under it.';
  }
  if (!state.drawerOpen) {
    return 'Hint: the signal-flag poster lists three harbour symbols top to bottom. The drawer dial wants that order.';
  }
  if (!state.uvLampOn) {
    return 'Hint: the fuse belongs in the panel under the painting. The screwdriver opens it.';
  }
  if (!state.safeOpen) {
    return 'Hint: under the violet lamp the painting shows numbered buoys. The safe code reads them deepest first.';
  }
  if (!state.doorUnlocked) {
    return 'Hint: the brass key fits the padlock on the door chain. Nearly there.';
  }
  return 'Hint: you are already out. Enjoy the dawn.';
}

export function formatClock(totalSeconds) {
  const whole = Math.max(0, Math.ceil(totalSeconds));
  const minutes = Math.floor(whole / 60);
  const seconds = whole % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}
