// shots.js: screenshot staging. Each shot is a real game state a player
// reaches by playing the chain, frozen at a readable moment:
//   cover   late room: safe open, rusty key and lamp oil in the pockets,
//           oil picked up to combine, hint button waiting
//   keypad  the safe close-up, painting clue beside the keypad
//   dial    the drawer close-up, poster clue beside the symbol wheels
//   escaped dawn through the open door, run summary on top

import { TIDE_SECONDS } from './puzzles.js';

function setElapsed(state, seconds) {
  state.elapsed = seconds;
  state.timeLeft = TIDE_SECONDS - seconds;
  state.secondsSinceProgress = 0;
}

function reachUvLamp(state) {
  state.screen = 'room';
  state.inventory.screwdriver = true;
  state.rugLifted = true;
  state.dial = ['anchor', 'bell', 'moon'];
  state.drawerOpen = true;
  state.inventory.note = true;
  state.fusePanelOpen = true;
  state.fuseInstalled = true;
  state.uvLampOn = true;
}

export function stageShot(name, state) {
  if (name === 'dial') {
    state.screen = 'room';
    state.inventory.screwdriver = true;
    state.rugLifted = true;
    state.dial = ['anchor', 'bell', 'star'];
    state.panel = 'dial';
    state.hintLevels = { drawer: 1 };
    state.hintsUsed = 1;
    state.message = 'Hint 1/3: The drawer dial wants three harbour symbols. The room is already showing the order.';
    setElapsed(state, 95);
  } else if (name === 'keypad') {
    reachUvLamp(state);
    state.panel = 'keypad';
    state.keypadEntry = '38';
    state.message = 'Deepest buoy first. Two digits in, the safe is listening.';
    setElapsed(state, 330);
  } else if (name === 'escaped') {
    reachUvLamp(state);
    state.safeOpen = true;
    state.inventory.brassKey = true;
    state.keyOiled = true;
    state.oilCrateOpened = true;
    state.valveExamined = true;
    state.valveTurned = true;
    state.hintsUsed = 2;
    state.doorUnlocked = true;
    state.screen = 'escaped';
    state.message = 'The oiled key turns smooth as harbour water. You step out into the dawn.';
    setElapsed(state, 402);
  } else {
    // cover: the whole room late in the escape. The safe stands open, the
    // rusty key and the lamp oil can sit in the pockets with the oil
    // picked up to combine, and the chained door still waits.
    reachUvLamp(state);
    state.safeOpen = true;
    state.inventory.brassKey = true;
    state.inventory.lampOil = true;
    state.oilCrateOpened = true;
    state.keyRustKnown = true;
    state.selectedItem = 'lampOil';
    state.panel = null;
    state.message = 'The rusted key stuck fast in the padlock. Lamp oil in hand: now click the key.';
    setElapsed(state, 430);
  }
  return state;
}
