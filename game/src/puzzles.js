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
//   4. That order is the wall safe's keypad code. Inside: the brass key,
//      its teeth orange with rust from the damp safe.
//   5. The rusted key sticks in the door padlock. A can of lamp oil sits
//      in the crate stencilled LAMP OIL under the safe; combine the oil
//      with the key in your pockets, then the oiled key turns.
//   Side valve: the brass stopcock by the door slows the water coming
//      under it, once, for ninety seconds. The note clues it.
//
// Hints are always available, three levels deep per stage: a direction,
// then the place to look, then the exact step. Each new level counts.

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
export const STOPCOCK_SECONDS = 90;

export function createGameState() {
  return {
    screen: 'title', // title | room | escaped | flooded
    panel: null, // dial | keypad | poster | painting | note | fusebox | door
    message: 'The tide is coming under the door. Three locks between you and the street.',
    inventory: {
      screwdriver: false,
      fuse: false,
      note: false,
      lampOil: false,
      brassKey: false,
    },
    selectedItem: null, // pocket item picked up to combine or use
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
    keyOiled: false,
    keyRustKnown: false,
    oilCrateOpened: false,
    valveExamined: false,
    valveTurned: false,
    combineFlash: false, // set on a fresh combine, for the inventory ring
    doorUnlocked: false,
    elapsed: 0,
    timeLeft: TIDE_SECONDS,
    secondsSinceProgress: 0,
    failures: 0,
    hintLevels: {}, // stage -> deepest hint level shown (0 to 3)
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
  if (countsAsFailure) state.failures += 1;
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
  return progress(
    state,
    'Deepest buoy first. The safe sighs open on a heavy brass key, its teeth orange with rust.',
  );
}

export function clearKeypadEntry(state) {
  state.keypadEntry = '';
  return { ok: true, message: state.message };
}

/** The lamp oil can in the crate under the safe. */
export function takeLampOil(state) {
  if (state.inventory.lampOil) {
    return refuse(state, 'The crate holds straw and empty bottles now. The oil can is in your pocket.');
  }
  if (state.keyOiled) {
    return refuse(state, 'Straw, empty bottles, and the smell of lamp oil. The key is oiled already.');
  }
  state.oilCrateOpened = true;
  state.inventory.lampOil = true;
  return progress(
    state,
    'In the lamp oil crate, one full can with a thin spout. Taken. Rust hates this stuff.',
  );
}

const COMBINE_REFUSALS = {
  'lampOil+note': 'Lamp oil on the harbourmaster\u2019s note would ruin the ink. Nothing happens.',
  'lampOil+screwdriver': 'The screwdriver turns fine already. Save the oil for something seized.',
  'fuse+lampOil': 'Oil and a glass fuse. The lamp over the painting would not thank you.',
  'brassKey+note': 'The key scratches the note and learns nothing. Paper is not a lock.',
  'brassKey+screwdriver': 'Key against screwdriver: a small clink, no progress. One of them wants a lock.',
  'note+screwdriver': 'You could pin the note to the desk. The tide would still come in.',
  'fuse+note': 'The fuse rolls across the note. Neither opens anything that way.',
  'fuse+screwdriver': 'Prying at a glass fuse with a screwdriver ends one way. You stop.',
};

/**
 * Combine two pocket items. Only one pair in this room truly fits:
 * lamp oil on the rusted brass key. Every other pair answers plainly,
 * so experimenting costs nothing but a click.
 */
export function combineItems(state, first, second) {
  const pair = [first, second].sort().join('+');
  if (pair === 'brassKey+lampOil') {
    if (state.keyOiled) {
      return refuse(state, 'The key is oiled and turning sweetly already. No second coat needed.');
    }
    state.inventory.lampOil = false;
    state.keyOiled = true;
    state.combineFlash = true;
    return progress(
      state,
      'Oil along the rusted teeth, worked in with a thumb. The brass key comes up clean: oiled brass key.',
    );
  }
  const refusal = COMBINE_REFUSALS[pair];
  if (refusal) return refuse(state, refusal, true);
  return refuse(state, 'Those two have nothing to say to each other.', true);
}

/**
 * The brass stopcock by the door. First touch reads the plate, second
 * turn slows the water under the door once, for ninety seconds.
 */
export function workStopcock(state) {
  if (state.valveTurned) {
    return refuse(state, 'The stopcock is shut hard. It bought its minute; there is no second one.');
  }
  if (!state.valveExamined) {
    state.valveExamined = true;
    return progress(
      state,
      'A brass stopcock on the pipe by the door. Its plate reads: SHUT TO SLOW THE FLOOD. Once, by the look of the rust.',
    );
  }
  state.valveTurned = true;
  state.elapsed = Math.max(0, state.elapsed - STOPCOCK_SECONDS);
  state.timeLeft = Math.max(0, TIDE_SECONDS - state.elapsed);
  return progress(
    state,
    'The wheel grinds round and the water under the door slackens to a trickle. Ninety seconds bought.',
  );
}

/** Lock 3: the chained door and its padlock. Rust first, then oil. */
export function tryUnlockDoor(state) {
  if (state.doorUnlocked) return refuse(state, 'The chain hangs loose. Morning is right there.');
  if (!state.inventory.brassKey) {
    return refuse(
      state,
      'A harbour chain and a padlock the size of a fist. The keyhole is brass-shaped and patient.',
    );
  }
  if (!state.keyOiled) {
    state.keyRustKnown = true;
    return refuse(
      state,
      state.inventory.lampOil
        ? 'The rusted key slides in, then sticks fast. Oil it first: click the lamp oil in your pockets, then the key.'
        : 'The rusted key slides in, then sticks fast. Rust has seized its teeth. It wants oil before it will turn.',
      true,
    );
  }
  state.doorUnlocked = true;
  state.screen = 'escaped';
  state.panel = null;
  return progress(state, 'The oiled key turns smooth as harbour water. You step out into the dawn.');
}

/** Advance the tide. Returns 'flooded' on the tick the water wins. */
export function tickTide(state, dtSeconds) {
  if (state.screen !== 'room') return null;
  state.elapsed += dtSeconds;
  state.timeLeft = Math.max(0, TIDE_SECONDS - state.elapsed);
  state.secondsSinceProgress += dtSeconds;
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

/** The stage the player is on, for tiered hints. First unbeaten step. */
export function hintStage(state) {
  if (!state.inventory.screwdriver) return 'rug';
  if (!state.drawerOpen) return 'drawer';
  if (!state.uvLampOn) return 'fuse';
  if (!state.safeOpen) return 'safe';
  if (!state.keyOiled && !state.inventory.lampOil) return 'oil';
  if (!state.keyOiled) return 'combine';
  if (!state.doorUnlocked) return 'door';
  return 'done';
}

// Three levels per stage: direction, place, exact step. Written for this
// room and no other: every level names something the player can see.
export const HINTS = {
  rug: [
    'Something in this room is hidden where a clerk would kick it loose. Look low, near the desk.',
    'The rug corner by the desk leg does not lie flat. Something flat and useful is under it.',
    'Click the lifted rug corner, left of the desk. Take the screwdriver hiding under it.',
  ],
  drawer: [
    'The drawer dial wants three harbour symbols. The room is already showing the order.',
    'The signal-flag poster by the desk lists the symbols top to bottom, in plain sight.',
    'Set the wheels to anchor, bell, moon, then press Try the drawer.',
  ],
  fuse: [
    'The drawer gave you a fuse, and something in this room is dark that should not be.',
    'The little lamp over the buoy painting wants that fuse. The fuse panel under the painting is screwed shut.',
    'Open the fuse panel close-up, unscrew it with the screwdriver, then fit the glass fuse.',
  ],
  safe: [
    'Under the violet lamp, the buoy painting is showing numbers it hid in lamplight.',
    'The note said deepest first: the buoy sitting lowest under the painted tide line leads the code.',
    `Read the buoys deepest first and the keypad code is ${SAFE_CODE}. Type it on the safe.`,
  ],
  oil: [
    'The brass key is rusted stiff. A harbour office keeps something for seized metal.',
    'Under the safe sits a crate stencilled LAMP OIL. That is the harbour answer to rust.',
    'Click the lamp oil crate under the safe and take the can, then combine it with the key in your pockets.',
  ],
  combine: [
    'You are carrying both halves of the answer: lamp oil, and a key that will not turn.',
    'Pocket items combine. Pick one up, then click the thing it belongs on.',
    'Click the lamp oil slot, then click the rusty brass key slot. Then take the oiled key to the door.',
  ],
  door: [
    'The oiled key and the padlock on the chain are the last pair in the room.',
    'Click the chained door on the right. Water, chain, key: finish it.',
    'Open the door close-up and press Turn the oiled key.',
  ],
  done: [
    'You are already out. Enjoy the dawn.',
    'You are already out. Enjoy the dawn.',
    'You are already out. Enjoy the dawn.',
  ],
};

/**
 * Take the next hint for the current stage. Levels deepen per stage and
 * stay deep; hintsUsed counts each new level revealed, so the end screen
 * can say honestly what the escape cost.
 */
export function takeHint(state) {
  const stage = hintStage(state);
  const shown = state.hintLevels[stage] || 0;
  const level = Math.min(shown + 1, 3);
  if (level > shown) {
    state.hintLevels[stage] = level;
    state.hintsUsed += 1;
  }
  let text = HINTS[stage][level - 1];
  if (!state.valveTurned && state.timeLeft <= 180 && stage !== 'done') {
    text += ' And the stopcock by the door still waits, if the water is winning.';
  }
  const message = `Hint ${level}/3: ${text}`;
  state.message = message;
  return { ok: true, message, stage, level };
}

/** Peek at the deepest hint shown for the current stage, without counting. */
export function nextHint(state) {
  const stage = hintStage(state);
  const level = Math.max(1, state.hintLevels[stage] || 0);
  return `Hint ${level}/3: ${HINTS[stage][level - 1]}`;
}

export function formatClock(totalSeconds) {
  const whole = Math.max(0, Math.ceil(totalSeconds));
  const minutes = Math.floor(whole / 60);
  const seconds = whole % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}
