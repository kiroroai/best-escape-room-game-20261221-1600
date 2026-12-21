// main.js: boot, input and the frame loop. The rules live in puzzles.js,
// the room in room-art.js, close-ups in zoom-panels.js; this file wires
// mouse and keyboard to them and keeps the tide coming.

import {
  clearKeypadEntry,
  combineItems,
  createGameState,
  cycleDialWheel,
  liftRugCorner,
  pressKeypadDigit,
  takeHint,
  takeLampOil,
  tickTide,
  tryOpenDrawer,
  tryUnlockDoor,
  workFusePanel,
  workStopcock,
} from './puzzles.js';
import {
  drawHud,
  drawMessageLine,
  drawTideOfficeRoom,
  HINT_BUTTON,
  MUTE_BUTTON,
  ROOM_HOTSPOTS,
} from './room-art.js';
import { drawEndScreen, drawTitleScreen, drawZoomPanel, panelButtons } from './zoom-panels.js';
import { drawInventoryBar, INVENTORY_SLOTS, inventorySlotRect, slotLabel } from './inventory.js';
import { isMuted, sounds, toggleMute, wakeAudio } from './audio.js';
import { stageShot } from './shots.js';

const VIEW_W = 1280;
const VIEW_H = 720;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');

let state = createGameState();
const shotName = new URLSearchParams(location.search).get('shot');
if (shotName) stageShot(shotName, state);

let hoverId = null;
let focusId = null;
let mouse = { x: -100, y: -100 };
let lastMessage = '';

function resize() {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(window.innerWidth * ratio);
  canvas.height = Math.round(window.innerHeight * ratio);
}
window.addEventListener('resize', resize);
resize();

function toGameCoords(event) {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  const offsetX = (window.innerWidth - VIEW_W * scale) / 2;
  const offsetY = (window.innerHeight - VIEW_H * scale) / 2;
  return {
    x: (event.clientX - offsetX) / scale,
    y: (event.clientY - offsetY) / scale,
  };
}

function inside(point, rect) {
  return point.x >= rect.x && point.x <= rect.x + rect.w && point.y >= rect.y && point.y <= rect.y + rect.h;
}

/** What a press at this point would touch, as an id string. */
function targetAt(point) {
  if (inside(point, MUTE_BUTTON)) return 'mute';
  if (state.screen !== 'room') {
    const button = panelButtons(state).find((candidate) => inside(point, candidate));
    return button ? button.id : null;
  }
  // The pocket bar and hint button stay live under a close-up, so a
  // combine can happen while the chained door fills the screen.
  if (inside(point, HINT_BUTTON)) return 'hint';
  for (let i = 0; i < INVENTORY_SLOTS.length; i += 1) {
    const slot = INVENTORY_SLOTS[i];
    if (state.inventory[slot.key] && inside(point, inventorySlotRect(i))) return `item:${slot.key}`;
  }
  if (state.panel) {
    const button = panelButtons(state).find((candidate) => inside(point, candidate));
    return button ? button.id : null;
  }
  const spot = ROOM_HOTSPOTS.find((candidate) => inside(point, candidate));
  return spot ? `spot:${spot.id}` : null;
}

/** Keyboard focus order follows what is on screen. */
function focusableIds() {
  if (state.screen !== 'room') {
    return panelButtons(state).map((button) => button.id);
  }
  const ids = state.panel
    ? panelButtons(state).map((button) => button.id)
    : ROOM_HOTSPOTS.map((spot) => `spot:${spot.id}`);
  for (const slot of INVENTORY_SLOTS) {
    if (state.inventory[slot.key]) ids.push(`item:${slot.key}`);
  }
  ids.push('hint');
  ids.push('mute');
  return ids;
}

function say(message) {
  state.message = message;
}

function examineSpot(id) {
  if (id === 'drawer') {
    if (state.drawerOpen) say('The drawer hangs open. Fuse and note are already in your pockets.');
    else {
      state.panel = 'dial';
      sounds.click();
    }
  } else if (id === 'rug') {
    const result = liftRugCorner(state);
    if (result.ok) sounds.woodClunk();
    else sounds.click();
  } else if (id === 'fusebox') {
    state.panel = 'fusebox';
    sounds.click();
  } else if (id === 'safe') {
    if (state.safeOpen) say('The safe stands open and empty. The brass key did its job.');
    else {
      state.panel = 'keypad';
      sounds.click();
    }
  } else if (id === 'door') {
    state.panel = 'door';
    sounds.chainRattle();
  } else if (id === 'poster') {
    state.panel = 'poster';
    sounds.click();
  } else if (id === 'painting') {
    state.panel = 'painting';
    sounds.click();
  } else if (id === 'window') {
    say('Rain, harbour water, and the tide shouldering the pier. It is coming in under the door.');
    sounds.splash();
  } else if (id === 'clock') {
    say('The clock stopped at 11:47 years ago. The tide keeps its own time, and it is faster.');
    sounds.click();
  } else if (id === 'desk') {
    say('The tide ledger, tonight\u2019s page ruled and empty. Vane expects it dry by morning.');
    sounds.click();
  } else if (id === 'oilcrate') {
    const result = takeLampOil(state);
    if (result.ok) sounds.woodClunk();
    else sounds.click();
  } else if (id === 'valve') {
    const wasTurned = state.valveTurned;
    const result = workStopcock(state);
    if (result.ok && state.valveTurned && !wasTurned) sounds.valveGrind();
    else sounds.click();
  }
}

const ITEM_PICKUP_LINES = {
  screwdriver: 'Screwdriver in hand. Click another pocket item to combine, or the fuse panel to use it.',
  fuse: 'Glass fuse in hand. Click another pocket item to combine, or the fuse panel to fit it.',
  note: 'Harbour note in hand. Click it again to read, or click another item to combine.',
  lampOil: 'Lamp oil in hand. Click the rusty brass key to oil it, or click the door padlock.',
  brassKey: 'Rusty brass key in hand. Its teeth are seized; click the lamp oil to free them.',
};

function finishCombine(first, second) {
  const result = combineItems(state, first, second);
  state.selectedItem = null;
  if (result.ok) {
    sounds.oilCombine();
    window.setTimeout(() => {
      state.combineFlash = false;
    }, 3000);
  } else {
    sounds.combineRefuse();
  }
  return result;
}

/**
 * Pocket clicks: first click picks an item up, second click on another
 * item combines them. Clicking the held item again reads the note, or
 * puts anything else back down.
 */
function pressItem(key) {
  if (state.selectedItem && state.selectedItem !== key) {
    finishCombine(state.selectedItem, key);
    return;
  }
  if (state.selectedItem === key) {
    state.selectedItem = null;
    if (key === 'note') {
      state.panel = 'note';
    } else if (key === 'brassKey') {
      say(
        state.keyOiled
          ? 'An oiled brass key, teeth clean. The padlock on the chain is its other half.'
          : 'A heavy brass key, teeth orange with rust. It will stick in any lock like this.',
      );
    } else if (key === 'lampOil') {
      say('A full can of lamp oil, thin spout. Seized metal is its whole purpose.');
    } else if (key === 'screwdriver') {
      say('A flathead screwdriver. Four slotted screws somewhere are about to regret it.');
    } else if (key === 'fuse') {
      say('A glass fuse, wire intact. Something in this room is dark that should not be.');
    }
    sounds.click();
    return;
  }
  state.selectedItem = key;
  say(
    key === 'brassKey' && state.keyOiled
      ? 'Oiled brass key in hand. Click the chained door to finish this.'
      : ITEM_PICKUP_LINES[key],
  );
  sounds.click();
}

/** A held item used on a room hotspot. Returns true when it consumed the click. */
function useSelectedOnSpot(id) {
  const held = state.selectedItem;
  if (!held) return false;
  if (held === 'lampOil' && id === 'door') {
    if (state.inventory.brassKey && !state.keyOiled) {
      finishCombine('lampOil', 'brassKey');
    } else {
      state.selectedItem = null;
      say(
        state.keyOiled
          ? 'The key is oiled already. Oil on the padlock chain only makes it slippery.'
          : 'Oil on the padlock alone will not open it. The key itself wants oiling, once you hold it.',
      );
      sounds.combineRefuse();
    }
    return true;
  }
  if (held === 'brassKey' && id === 'door') {
    state.selectedItem = null;
    state.panel = 'door';
    sounds.chainRattle();
    return true;
  }
  if ((held === 'screwdriver' || held === 'fuse') && id === 'fusebox') {
    state.selectedItem = null;
    state.panel = 'fusebox';
    sounds.click();
    return true;
  }
  const spot = ROOM_HOTSPOTS.find((candidate) => candidate.id === id);
  const slot = INVENTORY_SLOTS.find((candidate) => candidate.key === held);
  state.selectedItem = null;
  say(`The ${slotLabel(slot, state)} does nothing for the ${spot ? spot.label : 'room'}.`);
  sounds.combineRefuse();
  return true;
}

function pressPanelButton(id) {
  if (id === 'close') {
    state.panel = null;
    sounds.click();
  } else if (id === 'begin') {
    state.screen = 'room';
    say('Locked in with the ledger. The rug corner by the desk does not lie flat.');
    sounds.splash();
  } else if (id === 'again') {
    state = createGameState();
    state.screen = 'room';
    say('Another night, same tide. Three locks, twelve minutes.');
    sounds.click();
  } else if (id.startsWith('wheel:')) {
    cycleDialWheel(state, Number(id.slice('wheel:'.length)));
    sounds.dialTick();
  } else if (id === 'openDrawer') {
    const result = tryOpenDrawer(state);
    if (result.ok) {
      state.panel = null;
      sounds.brassUnlock();
      sounds.woodClunk();
    } else {
      sounds.refuseBuzz();
    }
  } else if (id.startsWith('digit:')) {
    const result = pressKeypadDigit(state, id.slice('digit:'.length));
    if (result.partial) sounds.keypadBeep();
    else if (result.ok) {
      state.panel = null;
      sounds.brassUnlock();
    } else sounds.refuseBuzz();
  } else if (id === 'keypadClear' || id === 'keypadBack') {
    if (id === 'keypadClear') clearKeypadEntry(state);
    else state.keypadEntry = state.keypadEntry.slice(0, -1);
    sounds.keypadBeep();
  } else if (id === 'workFuse') {
    const wasOpen = state.fusePanelOpen;
    const result = workFusePanel(state);
    if (result.ok && state.fuseInstalled) {
      state.panel = null;
      sounds.fuseHum();
      sounds.brassUnlock();
    } else if (result.ok && !wasOpen) {
      sounds.woodClunk();
    } else if (!result.ok) {
      sounds.refuseBuzz();
    }
  } else if (id === 'unlockDoor') {
    // Oil in hand at the padlock means oil the key, not force it.
    if (state.selectedItem === 'lampOil' && state.inventory.brassKey && !state.keyOiled) {
      finishCombine('lampOil', 'brassKey');
      return;
    }
    state.selectedItem = null;
    const result = tryUnlockDoor(state);
    if (result.ok) {
      sounds.chainRattle();
      sounds.brassUnlock();
      sounds.dawnChime();
    } else {
      sounds.chainRattle();
    }
  }
}

function activate(id) {
  if (!id) return;
  wakeAudio();
  if (id === 'mute') {
    toggleMute();
    return;
  }
  if (id === 'hint') {
    takeHint(state);
    sounds.click();
    return;
  }
  if (id.startsWith('spot:')) {
    const spotId = id.slice('spot:'.length);
    if (!useSelectedOnSpot(spotId)) examineSpot(spotId);
  } else if (id.startsWith('item:')) pressItem(id.slice('item:'.length));
  else pressPanelButton(id);
}

canvas.addEventListener('pointermove', (event) => {
  mouse = toGameCoords(event);
  hoverId = targetAt(mouse);
  canvas.style.cursor = hoverId ? 'pointer' : 'default';
});

canvas.addEventListener('pointerdown', (event) => {
  mouse = toGameCoords(event);
  activate(targetAt(mouse));
});

window.addEventListener('keydown', (event) => {
  if (event.key === 'Tab') {
    event.preventDefault();
    const ids = focusableIds();
    const at = ids.indexOf(focusId);
    const step = event.shiftKey ? -1 : 1;
    focusId = ids[(at + step + ids.length) % ids.length];
    wakeAudio();
  } else if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    activate(focusId || (state.screen === 'title' ? 'begin' : null));
  } else if (event.key === 'Escape') {
    if (state.panel) {
      state.panel = null;
      sounds.click();
    } else if (state.selectedItem) {
      state.selectedItem = null;
      sounds.click();
    }
    focusId = null;
  } else if ((event.key === 'h' || event.key === 'H') && state.screen === 'room') {
    activate('hint');
  } else if (state.panel === 'keypad' && /^[0-9]$/.test(event.key)) {
    activate(`digit:${event.key}`);
  } else if (state.panel === 'keypad' && event.key === 'Backspace') {
    activate('keypadBack');
  }
});

function hoverLabel() {
  if (!hoverId || state.screen !== 'room') return null;
  if (hoverId.startsWith('spot:')) {
    const spot = ROOM_HOTSPOTS.find((candidate) => candidate.id === hoverId.slice(5));
    return spot ? spot.label : null;
  }
  if (hoverId.startsWith('item:')) {
    const slot = INVENTORY_SLOTS.find((candidate) => candidate.key === hoverId.slice(5));
    return slot ? slotLabel(slot, state) : null;
  }
  if (hoverId === 'hint') return 'hint: three levels, press again for deeper';
  return null;
}

function draw(time) {
  const scale = Math.min(canvas.width / VIEW_W, canvas.height / VIEW_H);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#081716';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - VIEW_W * scale) / 2, (canvas.height - VIEW_H * scale) / 2);

  const roomHover = hoverId && hoverId.startsWith('spot:') ? hoverId.slice(5) : null;
  const roomFocus = focusId && focusId.startsWith('spot:') ? focusId.slice(5) : null;
  drawTideOfficeRoom(ctx, state, time, roomHover, roomFocus);
  drawHud(ctx, state, isMuted());

  if (state.screen === 'title') drawTitleScreen(ctx, hoverId, focusId);
  else if (state.screen === 'escaped' || state.screen === 'flooded') drawEndScreen(ctx, state, hoverId, focusId);
  else if (state.panel) drawZoomPanel(ctx, state, hoverId, focusId);

  // Message, hint and pockets draw last: they stay live and readable
  // under a close-up, where a combine may need to happen.
  drawMessageLine(ctx, state, focusId);
  const itemHover = hoverId && hoverId.startsWith('item:') ? hoverId.slice(5) : null;
  const itemFocus = focusId && focusId.startsWith('item:') ? focusId.slice(5) : null;
  drawInventoryBar(ctx, state, itemHover, itemFocus);

  const label = hoverLabel();
  if (label) {
    ctx.font = '600 15px Georgia, serif';
    const width = ctx.measureText(label).width + 20;
    const x = Math.min(mouse.x + 14, VIEW_W - width - 8);
    const y = Math.max(mouse.y - 38, 64);
    ctx.fillStyle = 'rgba(8,24,22,0.92)';
    ctx.beginPath();
    ctx.roundRect(x, y, width, 28, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(201,151,63,0.8)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#e8dcc0';
    ctx.fillText(label, x + 10, y + 19);
  }

  if (state.message !== lastMessage) {
    lastMessage = state.message;
    statusLine.textContent = state.message;
  }
}

let lastTimestamp = performance.now();
let framesDrawn = 0;
function frame(timestamp) {
  const dt = Math.min((timestamp - lastTimestamp) / 1000, 0.1);
  lastTimestamp = timestamp;
  if (!shotName && tickTide(state, dt) === 'flooded') sounds.splash();
  draw(shotName ? 4.2 : timestamp / 1000);
  framesDrawn += 1;
  if (shotName && framesDrawn >= 3) window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
