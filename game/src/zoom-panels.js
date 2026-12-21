// zoom-panels.js: close-up views for the locks and clues. A panel always
// shows the clue beside the lock it feeds, so the player reasons from what
// is on screen: poster next to dial, painting next to keypad.

import { drawBuoyPainting, drawHarbourSymbol, drawPadlock, drawSignalPoster, PALETTE } from './room-art.js';
import {
  drawBrassKeyIcon,
  drawFuseIcon,
  drawLampOilIcon,
  drawNoteIcon,
  drawScrewdriverIcon,
} from './inventory.js';
import { formatClock } from './puzzles.js';

const CARD = { x: 190, y: 88, w: 900, h: 460 };
const CLOSE_BUTTON = { id: 'close', label: 'close  (Esc)', x: 952, y: 104, w: 118, h: 36 };

const DIAL_WHEEL_CENTERS = [0, 1, 2].map((i) => ({ x: 640 + i * 150, y: 300 }));
const KEYPAD_ORIGIN = { x: 800, y: 238 };
const KEYPAD_LABELS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'del'];

/** Every clickable button of the current panel or end screen. */
export function panelButtons(state) {
  if (state.screen === 'title') {
    return [{ id: 'begin', label: 'Begin the night shift', x: 490, y: 452, w: 300, h: 56 }];
  }
  if (state.screen === 'escaped' || state.screen === 'flooded') {
    return [{ id: 'again', label: 'Play again', x: 400, y: 468, w: 240, h: 52 }];
  }
  if (!state.panel) return [];
  const buttons = [CLOSE_BUTTON];
  if (state.panel === 'dial' && !state.drawerOpen) {
    DIAL_WHEEL_CENTERS.forEach((center, i) => {
      buttons.push({
        id: `wheel:${i}`,
        label: `turn wheel ${i + 1}`,
        x: center.x - 58,
        y: center.y - 58,
        w: 116,
        h: 116,
      });
    });
    buttons.push({ id: 'openDrawer', label: 'Try the drawer', x: 650, y: 452, w: 280, h: 52 });
  }
  if (state.panel === 'keypad' && !state.safeOpen) {
    KEYPAD_LABELS.forEach((label, i) => {
      buttons.push({
        id: label === 'C' ? 'keypadClear' : label === 'del' ? 'keypadBack' : `digit:${label}`,
        label,
        x: KEYPAD_ORIGIN.x + (i % 3) * 76,
        y: KEYPAD_ORIGIN.y + Math.floor(i / 3) * 66,
        w: 64,
        h: 54,
      });
    });
  }
  if (state.panel === 'fusebox' && !state.fuseInstalled) {
    const label = !state.fusePanelOpen
      ? 'Unscrew the panel'
      : state.inventory.fuse
        ? 'Fit the glass fuse'
        : 'The clips are empty';
    buttons.push({ id: 'workFuse', label, x: 490, y: 452, w: 300, h: 52 });
  }
  if (state.panel === 'door' && !state.doorUnlocked) {
    const label = !state.inventory.brassKey
      ? 'Rattle the chain'
      : state.keyOiled
        ? 'Turn the oiled key'
        : 'Force the rusty key';
    buttons.push({ id: 'unlockDoor', label, x: 490, y: 452, w: 300, h: 52 });
  }
  return buttons;
}

function drawButton(ctx, button, hoverId, focusId, primary = false) {
  const active = hoverId === button.id || focusId === button.id;
  ctx.fillStyle = primary ? (active ? '#8a5a20' : '#6e4a1a') : active ? '#1d5a52' : '#173f3a';
  ctx.beginPath();
  ctx.roundRect(button.x, button.y, button.w, button.h, 8);
  ctx.fill();
  ctx.strokeStyle = focusId === button.id ? PALETTE.amber : 'rgba(201,151,63,0.8)';
  ctx.lineWidth = focusId === button.id ? 3 : 1.5;
  ctx.stroke();
  ctx.fillStyle = PALETTE.paper;
  ctx.font = `700 ${button.h > 44 ? 19 : 15}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.fillText(button.label, button.x + button.w / 2, button.y + button.h / 2 + 7);
  ctx.textAlign = 'left';
}

function drawCard(ctx, title) {
  ctx.fillStyle = 'rgba(4,14,13,0.72)';
  ctx.fillRect(0, 56, 1280, 556);
  ctx.fillStyle = '#102825';
  ctx.beginPath();
  ctx.roundRect(CARD.x, CARD.y, CARD.w, CARD.h, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = PALETTE.paper;
  ctx.font = '700 27px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(title, CARD.x + 36, CARD.y + 48);
}

function caption(ctx, text, x, y, width) {
  ctx.fillStyle = 'rgba(232,220,192,0.82)';
  ctx.font = '16px Georgia, serif';
  ctx.textAlign = 'left';
  const words = text.split(' ');
  let lineText = '';
  let lineY = y;
  for (const word of words) {
    const trial = lineText ? `${lineText} ${word}` : word;
    if (ctx.measureText(trial).width > width && lineText) {
      ctx.fillText(lineText, x, lineY);
      lineText = word;
      lineY += 22;
    } else {
      lineText = trial;
    }
  }
  if (lineText) ctx.fillText(lineText, x, lineY);
}

function drawDialPanel(ctx, state, hoverId, focusId) {
  drawCard(ctx, 'The drawer dial');
  drawSignalPoster(ctx, 232, 158, 232, 332);
  caption(ctx, 'The poster by the desk. Three signal flags, read top to bottom.', 232, 518, 250);
  ctx.fillStyle = 'rgba(232,220,192,0.82)';
  ctx.font = '16px Georgia, serif';
  ctx.fillText('Click a wheel to turn it to the next harbour symbol.', 540, 196);
  DIAL_WHEEL_CENTERS.forEach((center, i) => {
    const symbol = state.dial[i];
    ctx.fillStyle = '#241708';
    ctx.beginPath();
    ctx.arc(center.x, center.y, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = focusId === `wheel:${i}` ? PALETTE.amber : PALETTE.brass;
    ctx.lineWidth = focusId === `wheel:${i}` ? 4 : 3;
    ctx.beginPath();
    ctx.arc(center.x, center.y, 56, 0, Math.PI * 2);
    ctx.stroke();
    // knurling ticks around the wheel
    ctx.strokeStyle = 'rgba(201,151,63,0.55)';
    ctx.lineWidth = 2;
    for (let tick = 0; tick < 12; tick += 1) {
      const angle = (tick * Math.PI) / 6;
      ctx.beginPath();
      ctx.moveTo(center.x + Math.cos(angle) * 48, center.y + Math.sin(angle) * 48);
      ctx.lineTo(center.x + Math.cos(angle) * 54, center.y + Math.sin(angle) * 54);
      ctx.stroke();
    }
    drawHarbourSymbol(ctx, symbol, center.x, center.y, 62, PALETTE.paper);
    ctx.fillStyle = PALETTE.amber;
    ctx.beginPath();
    ctx.moveTo(center.x - 8, center.y - 72);
    ctx.lineTo(center.x + 8, center.y - 72);
    ctx.lineTo(center.x, center.y - 60);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.paper;
    ctx.font = '700 16px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(symbol.toUpperCase(), center.x, center.y + 84);
    ctx.textAlign = 'left';
  });
}

function drawKeypadPanel(ctx, state) {
  drawCard(ctx, 'The wall safe');
  drawBuoyPainting(ctx, 232, 158, 400, 300, state.uvLampOn, true);
  caption(
    ctx,
    state.uvLampOn
      ? 'Under the violet lamp the buoys show their numbers. The note said: deepest first.'
      : 'Four painted buoys. Whatever numbers they carry are not showing in lamplight.',
    232,
    492,
    410,
  );
  // keypad body
  ctx.fillStyle = '#22302e';
  ctx.beginPath();
  ctx.roundRect(776, 150, 268, 368, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(201,151,63,0.6)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // display
  ctx.fillStyle = '#0a1a14';
  ctx.fillRect(800, 172, 220, 48);
  ctx.textAlign = 'center';
  if (state.keypadLockoutLeft > 0) {
    ctx.fillStyle = '#e0685c';
    ctx.font = '700 24px monospace';
    ctx.fillText(`LOCKED ${Math.ceil(state.keypadLockoutLeft)}s`, 910, 205);
  } else {
    ctx.fillStyle = '#7fe0a8';
    ctx.font = '700 32px monospace';
    ctx.fillText((state.keypadEntry + '····').slice(0, 4).split('').join(' '), 910, 208);
  }
  ctx.textAlign = 'left';
}

function drawPosterPanel(ctx) {
  drawCard(ctx, 'Harbour signals');
  drawSignalPoster(ctx, 500, 140, 280, 380);
  caption(
    ctx,
    'Pinned where the night clerk can see it from the desk. Somebody underlined the order twice.',
    232,
    220,
    240,
  );
}

function drawPaintingPanel(ctx, state) {
  drawCard(ctx, 'Buoys at high water');
  drawBuoyPainting(ctx, 340, 150, 600, 330, state.uvLampOn, true);
  caption(
    ctx,
    state.uvLampOn
      ? 'Violet light wakes the numbers up. One buoy rides far lower than the rest.'
      : 'A harbour painting, salt-faded. The little lamp above the frame is dark.',
    340,
    516,
    600,
  );
}

function drawNotePanel(ctx) {
  drawCard(ctx, 'The harbourmaster\u2019s note');
  ctx.save();
  ctx.translate(640, 330);
  ctx.rotate(-0.015);
  ctx.fillStyle = PALETTE.paper;
  ctx.fillRect(-250, -168, 500, 336);
  ctx.strokeStyle = '#a08c60';
  ctx.lineWidth = 2;
  ctx.strokeRect(-250, -168, 500, 336);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'italic 20px Georgia, serif';
  const lines = [
    'Night clerk,',
    '',
    'The violet lamp over the buoys',
    'wants a fresh fuse. The safe',
    'takes the buoys deepest first.',
    '',
    'The brass key in the safe will',
    'be rusty. Oil it before the chain.',
    'If she rises fast, the stopcock',
    'by the door buys a minute. Once.',
    '',
    'E. Vane, harbourmaster',
  ];
  lines.forEach((text, i) => ctx.fillText(text, -208, -130 + i * 26));
  ctx.fillStyle = PALETTE.sealRed;
  ctx.beginPath();
  ctx.arc(196, 122, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,220,200,0.55)';
  ctx.beginPath();
  ctx.arc(187, 112, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFusePanelZoom(ctx, state) {
  drawCard(ctx, 'The fuse panel');
  const x = 470;
  const y = 160;
  const w = 340;
  const h = 250;
  ctx.fillStyle = '#31413c';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#101c1a';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = PALETTE.paper;
  ctx.font = '700 22px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('FUSE', x + w / 2, y + 38);
  if (!state.fusePanelOpen) {
    for (const [sx, sy] of [[34, 70], [w - 34, 70], [34, h - 34], [w - 34, h - 34]]) {
      ctx.fillStyle = '#9aa0a6';
      ctx.beginPath();
      ctx.arc(x + sx, y + sy, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#3c444a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x + sx - 10, y + sy);
      ctx.lineTo(x + sx + 10, y + sy);
      ctx.stroke();
    }
    caption(ctx, 'Four slotted screws. A screwdriver would make short work of them.', x - 120, y + h + 34, 580);
  } else {
    ctx.fillStyle = '#0d1715';
    ctx.fillRect(x + 30, y + 60, w - 60, h - 92);
    ctx.fillStyle = PALETTE.brass;
    ctx.fillRect(x + 62, y + 118, 30, 52);
    ctx.fillRect(x + w - 92, y + 118, 30, 52);
    if (state.fuseInstalled) {
      drawFuseIcon(ctx, x + w / 2, y + 144, 2.6);
      caption(ctx, 'The fuse is seated and warm. The lamp over the painting hums violet.', x - 120, y + h + 34, 580);
    } else {
      caption(ctx, 'One empty pair of clips, sized for a glass fuse.', x - 60, y + h + 34, 460);
    }
  }
  ctx.textAlign = 'left';
}

function drawDoorPanel(ctx, state) {
  drawCard(ctx, 'The chained door');
  // chain swag across the panel
  for (let i = 0; i <= 22; i += 1) {
    const t = i / 22;
    const px = 300 + t * 680;
    const py = 210 + Math.sin(t * Math.PI) * 56;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(i % 2 === 0 ? 0.5 : -0.5);
    ctx.strokeStyle = '#7d848a';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(0, 0, 15, 9, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  drawPadlock(ctx, 640, 300, 2.1, state.doorUnlocked);
  if (state.inventory.brassKey && !state.doorUnlocked) {
    drawBrassKeyIcon(ctx, 812, 360, 1.5, state.keyOiled);
    ctx.fillStyle = state.keyOiled ? PALETTE.amber : '#e0685c';
    ctx.font = '700 16px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.keyOiled ? 'oiled: ready to turn' : 'rusty: will not turn', 812, 416);
    ctx.textAlign = 'left';
    if (state.inventory.lampOil && !state.keyOiled) {
      drawLampOilIcon(ctx, 468, 360, 1.3);
      ctx.fillStyle = PALETTE.paper;
      ctx.font = '700 16px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('lamp oil', 468, 416);
      ctx.textAlign = 'left';
    }
  }
  caption(
    ctx,
    !state.inventory.brassKey
      ? 'A harbour chain, a fist-sized padlock, water at the threshold. The key is in this room.'
      : state.keyOiled
        ? 'Oil worked into the teeth, rust gone. One turn and the chain falls.'
        : state.inventory.lampOil
          ? 'Seized with rust, and you carry lamp oil. Combine them in your pockets: oil, then key.'
          : 'Seized with rust. It wants oil first, and this harbour office stores oil somewhere.',
    260,
    438,
    760,
  );
}

/** Draw whichever zoom panel is open, plus its buttons. */
export function drawZoomPanel(ctx, state, hoverId, focusId) {
  if (!state.panel) return;
  if (state.panel === 'dial') drawDialPanel(ctx, state, hoverId, focusId);
  else if (state.panel === 'keypad') drawKeypadPanel(ctx, state);
  else if (state.panel === 'poster') drawPosterPanel(ctx);
  else if (state.panel === 'painting') drawPaintingPanel(ctx, state);
  else if (state.panel === 'note') drawNotePanel(ctx);
  else if (state.panel === 'fusebox') drawFusePanelZoom(ctx, state);
  else if (state.panel === 'door') drawDoorPanel(ctx, state);
  for (const button of panelButtons(state)) {
    if (button.id.startsWith('wheel:')) continue; // wheels are drawn as wheels
    drawButton(ctx, button, hoverId, focusId, button.id !== 'close');
  }
}

/** Title card over the dark room: story, controls, one honest button. */
export function drawTitleScreen(ctx, hoverId, focusId) {
  ctx.fillStyle = 'rgba(4,14,13,0.66)';
  ctx.fillRect(0, 56, 1280, 556);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.paper;
  ctx.font = '700 64px Georgia, serif';
  ctx.fillText('THE TIDE OFFICE', 640, 196);
  ctx.fillStyle = PALETTE.amber;
  ctx.font = 'italic 21px Georgia, serif';
  ctx.fillText('The harbourmaster locked you in with the ledger. The tide did not get the memo.', 640, 238);
  ctx.fillStyle = 'rgba(232,220,192,0.88)';
  ctx.font = '18px Georgia, serif';
  const lines = [
    'One room. Three locks: a symbol dial, a keypad safe, a chained door.',
    'Every clue is already in the room, hidden in plain sight.',
    'Pocket items combine: click one, then the thing it belongs on.',
    'The water under the door gives you twelve minutes.',
    '',
    'Mouse to look and click. Tab and Enter work too. H asks for a hint.',
  ];
  lines.forEach((text, i) => ctx.fillText(text, 640, 282 + i * 27));
  ctx.textAlign = 'left';
  for (const button of panelButtons({ screen: 'title' })) drawButton(ctx, button, hoverId, focusId, true);
}

/** Win or lose card, with the run summary the brief asks for. */
export function drawEndScreen(ctx, state, hoverId, focusId) {
  ctx.fillStyle = state.screen === 'escaped' ? 'rgba(30,26,14,0.45)' : 'rgba(8,30,36,0.72)';
  ctx.fillRect(0, 56, 1280, 556);
  ctx.fillStyle = 'rgba(12,34,32,0.92)';
  ctx.beginPath();
  ctx.roundRect(240, 150, 560, 300, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'center';
  if (state.screen === 'escaped') {
    ctx.fillStyle = PALETTE.paper;
    ctx.font = '700 44px Georgia, serif';
    ctx.fillText('OUT BEFORE THE TIDE', 520, 224);
    ctx.fillStyle = 'rgba(232,220,192,0.88)';
    ctx.font = '19px Georgia, serif';
    ctx.fillText(`Escaped in ${formatClock(state.elapsed)} with ${formatClock(state.timeLeft)} of tide to spare.`, 520, 268);
    ctx.fillText('Dial, keypad, rust, chain: every answer was in the room.', 520, 300);
    const hints = state.hintsUsed > 0 ? `Hints used: ${state.hintsUsed}` : 'No hints used';
    const valve = state.valveTurned ? 'stopcock turned once' : 'stopcock untouched';
    ctx.fillText(`${hints}. The ${valve}. The ledger stayed dry.`, 520, 332);
    drawScrewdriverIcon(ctx, 370, 392, 1);
    drawNoteIcon(ctx, 470, 392, 0.95);
    drawLampOilIcon(ctx, 570, 392, 0.95);
    drawBrassKeyIcon(ctx, 670, 392, 1, true);
  } else {
    ctx.fillStyle = '#bfe0e2';
    ctx.font = '700 44px Georgia, serif';
    ctx.fillText('THE TIDE TOOK THE OFFICE', 520, 224);
    ctx.fillStyle = 'rgba(232,220,192,0.88)';
    ctx.font = '19px Georgia, serif';
    ctx.fillText('Twelve minutes of harbour water, and the locks kept their secrets.', 520, 268);
    ctx.fillText('The clues are still in the room. They always were.', 520, 300);
    ctx.fillText(state.hintsUsed > 0 ? `Hints used: ${state.hintsUsed}.` : 'No hints used.', 520, 332);
    drawNoteIcon(ctx, 640, 386, 0.95);
  }
  ctx.textAlign = 'left';
  for (const button of panelButtons(state)) drawButton(ctx, button, hoverId, focusId, true);
}
