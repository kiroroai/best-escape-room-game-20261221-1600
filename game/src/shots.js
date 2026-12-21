// shots.js: screenshot staging. Each shot is a real game state a player
// reaches by playing the chain, frozen at a readable moment:
//   cover   mid-game room: drawer beaten, UV lamp lit, safe and door ahead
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
    state.message = 'Two wheels agree with the poster. The third is still guessing.';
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
    state.doorUnlocked = true;
    state.screen = 'escaped';
    state.message = 'The brass key turns like it was oiled yesterday. You step out into the dawn.';
    setElapsed(state, 402);
  } else {
    // cover: the whole room mid-escape, every lock and clue in one frame
    reachUvLamp(state);
    state.panel = null;
    state.message = 'The violet lamp woke the painting up. Now the safe wants its numbers.';
    setElapsed(state, 200);
  }
  return state;
}
