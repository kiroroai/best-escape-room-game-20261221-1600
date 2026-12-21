// room-art.js: draws the tide office in one frame. The palette is kept on a
// short leash on purpose: green-teal walls, old wood, brass, paper, and one
// amber desk lamp as the only warm light. The red wax seal is the single
// loud accent. Every lock and clue the player needs is visible in this
// frame: drawer dial, signal poster, buoy painting, fuse panel, wall safe
// with its keypad, and the chained door.

import { PAINTED_BUOYS, formatClock, hintStage, locksBeaten } from './puzzles.js';
import { drawLampOilIcon, drawScrewdriverIcon } from './inventory.js';

export const PALETTE = {
  wall: '#173f3a',
  wallDark: '#0f2e2c',
  wood: '#4a2f1d',
  woodLight: '#6b4426',
  brass: '#c9973f',
  amber: '#ffb84d',
  paper: '#e8dcc0',
  sealRed: '#a62b25',
  ink: '#14201e',
  water: '#2e6f73',
};

// Clickable regions, matched to the drawing below. Order is priority.
export const ROOM_HOTSPOTS = [
  { id: 'drawer', label: 'desk drawer dial', x: 150, y: 446, w: 292, h: 104 },
  { id: 'rug', label: 'lifted rug corner', x: 296, y: 532, w: 230, h: 80 },
  { id: 'fusebox', label: 'fuse panel', x: 660, y: 326, w: 140, h: 112 },
  { id: 'safe', label: 'wall safe keypad', x: 880, y: 106, w: 176, h: 224 },
  { id: 'door', label: 'chained door', x: 1088, y: 80, w: 160, h: 460 },
  { id: 'poster', label: 'signal flag poster', x: 336, y: 92, w: 204, h: 248 },
  { id: 'painting', label: 'buoy painting', x: 608, y: 92, w: 244, h: 204 },
  { id: 'oilcrate', label: 'lamp oil crate', x: 846, y: 484, w: 142, h: 82 },
  { id: 'valve', label: 'brass stopcock', x: 988, y: 424, w: 76, h: 122 },
  { id: 'window', label: 'rainy window', x: 80, y: 92, w: 238, h: 258 },
  { id: 'clock', label: 'wall clock', x: 540, y: 100, w: 64, h: 64 },
  { id: 'desk', label: 'harbour ledger', x: 452, y: 398, w: 196, h: 52 },
];

export const HINT_BUTTON = { x: 1086, y: 574, w: 118, h: 32 };
export const MUTE_BUTTON = { x: 1196, y: 12, w: 68, h: 32 };

function rect(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
}

function line(ctx, x1, y1, x2, y2, stroke, width = 2) {
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

/** The four harbour symbols used on the poster and the drawer dial. */
export function drawHarbourSymbol(ctx, name, cx, cy, size, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(2, size * 0.11);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const s = size / 2;
  if (name === 'anchor') {
    ctx.beginPath();
    ctx.arc(0, -s * 0.78, s * 0.24, 0, Math.PI * 2);
    ctx.stroke();
    line(ctx, 0, -s * 0.54, 0, s * 0.82, color, ctx.lineWidth);
    line(ctx, -s * 0.55, -s * 0.28, s * 0.55, -s * 0.28, color, ctx.lineWidth);
    ctx.beginPath();
    ctx.arc(0, s * 0.05, s * 0.78, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * s * 0.78, s * 0.28);
      ctx.lineTo(side * s * 0.52, s * 0.3);
      ctx.lineTo(side * s * 0.72, s * 0.58);
      ctx.closePath();
      ctx.fill();
    }
  } else if (name === 'moon') {
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.85, Math.PI * 0.32, Math.PI * 1.68);
    ctx.quadraticCurveTo(-s * 0.08, 0, Math.cos(Math.PI * 0.32) * s * 0.85, Math.sin(Math.PI * 0.32) * s * 0.85);
    ctx.closePath();
    ctx.fill();
  } else if (name === 'bell') {
    ctx.beginPath();
    ctx.moveTo(-s * 0.62, s * 0.55);
    ctx.quadraticCurveTo(-s * 0.55, -s * 0.45, 0, -s * 0.62);
    ctx.quadraticCurveTo(s * 0.55, -s * 0.45, s * 0.62, s * 0.55);
    ctx.closePath();
    ctx.fill();
    rect(ctx, -s * 0.78, s * 0.55, s * 1.56, s * 0.16, color);
    ctx.beginPath();
    ctx.arc(0, s * 0.92, s * 0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -s * 0.78, s * 0.16, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    // star
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const radius = i % 2 === 0 ? s * 0.95 : s * 0.42;
      const angle = -Math.PI / 2 + (i * Math.PI) / 5;
      const px = Math.cos(angle) * radius;
      const py = Math.sin(angle) * radius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

const POSTER_ROWS = [
  { symbol: 'anchor', word: 'ANCHOR', flag: '#a62b25', stripe: '#e8dcc0' },
  { symbol: 'bell', word: 'BELL', flag: '#c9973f', stripe: '#14201e' },
  { symbol: 'moon', word: 'MOON', flag: '#1d5a52', stripe: '#e8dcc0' },
];

/** The clue in plain sight: three signal flags, top to bottom. */
export function drawSignalPoster(ctx, x, y, w, h) {
  rect(ctx, x + 4, y + 6, w, h, 'rgba(0,0,0,0.35)');
  rect(ctx, x, y, w, h, PALETTE.paper);
  ctx.strokeStyle = '#a08c60';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = 'center';
  ctx.font = `700 ${Math.round(w * 0.105)}px Georgia, serif`;
  ctx.fillText('HARBOUR', x + w / 2, y + h * 0.11);
  ctx.fillText('SIGNALS', x + w / 2, y + h * 0.19);
  line(ctx, x + w * 0.14, y + h * 0.225, x + w * 0.86, y + h * 0.225, '#a08c60', 2);
  POSTER_ROWS.forEach((row, i) => {
    const rowY = y + h * (0.27 + i * 0.24);
    const flagX = x + w * 0.1;
    const flagW = w * 0.34;
    const flagH = h * 0.17;
    // swallowtail signal flag
    ctx.fillStyle = row.flag;
    ctx.beginPath();
    ctx.moveTo(flagX, rowY);
    ctx.lineTo(flagX + flagW, rowY);
    ctx.lineTo(flagX + flagW * 0.82, rowY + flagH / 2);
    ctx.lineTo(flagX + flagW, rowY + flagH);
    ctx.lineTo(flagX, rowY + flagH);
    ctx.closePath();
    ctx.fill();
    rect(ctx, flagX, rowY + flagH * 0.42, flagW * 0.9, flagH * 0.16, row.stripe);
    drawHarbourSymbol(ctx, row.symbol, x + w * 0.52, rowY + flagH / 2, h * 0.15, PALETTE.ink);
    ctx.fillStyle = PALETTE.ink;
    let wordSize = Math.round(w * 0.1);
    ctx.font = `700 ${wordSize}px Georgia, serif`;
    while (ctx.measureText(row.word).width > w * 0.32 && wordSize > 8) {
      wordSize -= 1;
      ctx.font = `700 ${wordSize}px Georgia, serif`;
    }
    ctx.textAlign = 'left';
    ctx.fillText(row.word, x + w * 0.64, rowY + flagH / 2 + wordSize * 0.36);
    ctx.textAlign = 'center';
  });
  ctx.fillStyle = 'rgba(20,32,30,0.6)';
  ctx.font = `italic ${Math.round(w * 0.072)}px Georgia, serif`;
  ctx.fillText('read top to bottom', x + w / 2, y + h * 0.965);
  ctx.textAlign = 'left';
}

/**
 * The buoy painting. Numbers are UV ink: invisible until the lamp over the
 * frame is lit. Deeper buoys sit lower under the painted tide line.
 */
export function drawBuoyPainting(ctx, x, y, w, h, uvOn, detailed = false) {
  // gilt frame
  rect(ctx, x - 8, y - 8, w + 16, h + 16, '#7a5a24');
  rect(ctx, x - 4, y - 4, w + 8, h + 8, PALETTE.brass);
  // night sea inside the painting
  const sky = ctx.createLinearGradient(0, y, 0, y + h);
  sky.addColorStop(0, uvOn ? '#2a2350' : '#1c2f3d');
  sky.addColorStop(0.55, uvOn ? '#33265e' : '#23404a');
  sky.addColorStop(1, uvOn ? '#1d2b52' : '#17333a');
  rect(ctx, x, y, w, h, sky);
  // moon in the painting
  ctx.fillStyle = '#e8dcc0';
  ctx.beginPath();
  ctx.arc(x + w * 0.86, y + h * 0.16, h * 0.07, 0, Math.PI * 2);
  ctx.fill();
  const waterY = y + h * 0.58;
  rect(ctx, x, waterY, w, h * 0.42, uvOn ? 'rgba(38,52,110,0.85)' : 'rgba(23,63,74,0.9)');
  ctx.strokeStyle = 'rgba(232,220,192,0.35)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 5; i += 1) {
    const wy = waterY + h * (0.08 + i * 0.08);
    ctx.beginPath();
    for (let px = 0; px <= w; px += 16) {
      const py = wy + Math.sin((px + i * 30) * 0.08) * 2;
      if (px === 0) ctx.moveTo(x + px, py);
      else ctx.lineTo(x + px, py);
    }
    ctx.stroke();
  }
  // tide staff on the left edge of the painting
  if (detailed) {
    ctx.fillStyle = 'rgba(232,220,192,0.85)';
    ctx.font = `600 ${Math.round(h * 0.055)}px Georgia, serif`;
    ctx.textAlign = 'left';
    ctx.fillText('TIDE', x + 8, y + h * 0.12);
    for (let tick = 0; tick < 5; tick += 1) {
      const ty = waterY - h * 0.16 + tick * h * 0.08;
      line(ctx, x + 8, ty, x + 8 + (tick % 2 === 0 ? 22 : 13), ty, 'rgba(232,220,192,0.7)', 2);
    }
  }
  PAINTED_BUOYS.forEach((buoy, i) => {
    const bx = x + w * (0.18 + i * 0.22);
    const sink = (buoy.depth - 1) * h * 0.055;
    const bodyTop = waterY - h * 0.2 + sink;
    const bodyW = w * 0.13;
    const bodyH = h * 0.3;
    // mast and lamp
    line(ctx, bx, bodyTop - h * 0.16, bx, bodyTop + 4, '#0e1a1c', Math.max(2, w * 0.008));
    ctx.fillStyle = uvOn ? '#d8c8ff' : '#ffb84d';
    ctx.beginPath();
    ctx.arc(bx, bodyTop - h * 0.18, Math.max(3, h * 0.022), 0, Math.PI * 2);
    ctx.fill();
    // conical buoy body with a white band
    ctx.fillStyle = buoy.paint;
    ctx.beginPath();
    ctx.moveTo(bx - bodyW / 2, bodyTop + bodyH);
    ctx.lineTo(bx - bodyW * 0.3, bodyTop);
    ctx.lineTo(bx + bodyW * 0.3, bodyTop);
    ctx.lineTo(bx + bodyW / 2, bodyTop + bodyH);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(232,220,192,0.9)';
    const bandY = bodyTop + bodyH * 0.6;
    ctx.beginPath();
    ctx.moveTo(bx - bodyW * 0.42, bandY + bodyH * 0.18);
    ctx.lineTo(bx - bodyW * 0.37, bandY);
    ctx.lineTo(bx + bodyW * 0.37, bandY);
    ctx.lineTo(bx + bodyW * 0.42, bandY + bodyH * 0.18);
    ctx.closePath();
    ctx.fill();
    // reflection
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(bx - bodyW / 2, waterY + h * 0.3, bodyW, 3);
    // the UV number on the body
    ctx.textAlign = 'center';
    ctx.font = `700 ${Math.round(h * (detailed ? 0.17 : 0.15))}px Georgia, serif`;
    if (uvOn) {
      ctx.shadowColor = '#9fd8ff';
      ctx.shadowBlur = 14;
      ctx.fillStyle = '#d9f2ff';
    } else {
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(217,242,255,0.07)';
    }
    ctx.fillText(String(buoy.number), bx, bodyTop + bodyH * 0.46);
    ctx.shadowBlur = 0;
  });
  if (uvOn) {
    // violet wash from the lamp, strongest at the top of the canvas
    const wash = ctx.createLinearGradient(0, y, 0, y + h);
    wash.addColorStop(0, 'rgba(140,110,255,0.28)');
    wash.addColorStop(1, 'rgba(140,110,255,0.02)');
    rect(ctx, x, y, w, h, wash);
  }
  ctx.textAlign = 'left';
}

function drawWindow(ctx, time, dawn) {
  const x = 84;
  const y = 96;
  const w = 230;
  const h = 250;
  rect(ctx, x - 8, y - 8, w + 16, h + 16, PALETTE.wood);
  const sky = ctx.createLinearGradient(0, y, 0, y + h);
  if (dawn) {
    sky.addColorStop(0, '#7d94a8');
    sky.addColorStop(0.6, '#d9a06a');
    sky.addColorStop(1, '#f2c184');
  } else {
    sky.addColorStop(0, '#0d1b26');
    sky.addColorStop(0.62, '#16303c');
    sky.addColorStop(1, '#1d4048');
  }
  rect(ctx, x, y, w, h, sky);
  // moon, half behind cloud
  ctx.fillStyle = dawn ? 'rgba(232,220,192,0.5)' : '#e8dcc0';
  ctx.beginPath();
  ctx.arc(x + 172, y + 52, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = dawn ? 'rgba(125,148,168,0.8)' : 'rgba(13,27,38,0.85)';
  ctx.beginPath();
  ctx.ellipse(x + 146, y + 70, 46, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  // harbour water and a far lighthouse
  const seaY = y + h * 0.68;
  rect(ctx, x, seaY, w, h * 0.32, dawn ? '#4a6a72' : '#12262e');
  ctx.strokeStyle = 'rgba(232,220,192,0.4)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 4; i += 1) {
    const wy = seaY + 12 + i * 16;
    ctx.beginPath();
    for (let px = 0; px <= w; px += 14) {
      const py = wy + Math.sin((px + i * 40 + time * 22) * 0.07) * 2;
      if (px === 0) ctx.moveTo(x + px, py);
      else ctx.lineTo(x + px, py);
    }
    ctx.stroke();
  }
  rect(ctx, x + 26, seaY - 44, 12, 44, '#0e1a1c');
  ctx.fillStyle = '#ffb84d';
  ctx.beginPath();
  ctx.arc(x + 32, seaY - 50, 5, 0, Math.PI * 2);
  ctx.fill();
  if (!dawn) {
    ctx.fillStyle = 'rgba(255,184,77,0.13)';
    ctx.beginPath();
    ctx.moveTo(x + 32, seaY - 50);
    ctx.lineTo(x + w, seaY - 86);
    ctx.lineTo(x + w, seaY - 30);
    ctx.closePath();
    ctx.fill();
  }
  // rain on the glass
  if (!dawn) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.strokeStyle = 'rgba(190,220,225,0.5)';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 46; i += 1) {
      const rx = x + ((i * 53 + time * 130) % (w + 40)) - 20;
      const ry = y + ((i * 97 + time * 340) % (h + 30)) - 15;
      line(ctx, rx, ry, rx - 4, ry + 13, 'rgba(190,220,225,0.5)', 1.4);
    }
    ctx.restore();
  }
  // muntins
  rect(ctx, x + w / 2 - 4, y, 8, h, PALETTE.wood);
  rect(ctx, x, y + h / 2 - 4, w, 8, PALETTE.wood);
  ctx.strokeStyle = '#2c1c10';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  // sill with a dripping plant pot
  rect(ctx, x - 12, y + h + 6, w + 24, 10, PALETTE.woodLight);
}

function drawClock(ctx) {
  const cx = 572;
  const cy = 132;
  ctx.fillStyle = PALETTE.wood;
  ctx.beginPath();
  ctx.arc(cx, cy, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.paper;
  ctx.beginPath();
  ctx.arc(cx, cy, 25, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 12; i += 1) {
    const angle = (i * Math.PI) / 6;
    line(
      ctx,
      cx + Math.sin(angle) * 20,
      cy - Math.cos(angle) * 20,
      cx + Math.sin(angle) * 23,
      cy - Math.cos(angle) * 23,
      PALETTE.ink,
      2,
    );
  }
  // 11:47, thirteen minutes to midnight and the top of the tide
  const hourAngle = ((11 + 47 / 60) / 12) * Math.PI * 2;
  const minuteAngle = (47 / 60) * Math.PI * 2;
  line(ctx, cx, cy, cx + Math.sin(hourAngle) * 13, cy - Math.cos(hourAngle) * 13, PALETTE.ink, 4);
  line(ctx, cx, cy, cx + Math.sin(minuteAngle) * 20, cy - Math.cos(minuteAngle) * 20, PALETTE.ink, 3);
  ctx.fillStyle = PALETTE.sealRed;
  ctx.beginPath();
  ctx.arc(cx, cy, 3.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawSafe(ctx, state) {
  const x = 884;
  const y = 110;
  const w = 168;
  const h = 216;
  rect(ctx, x + 6, y + 8, w, h, 'rgba(0,0,0,0.4)');
  rect(ctx, x, y, w, h, '#22302e');
  ctx.strokeStyle = '#0c1715';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  rect(ctx, x + 10, y + 10, w - 20, h - 20, '#2b3d3a');
  ctx.strokeStyle = 'rgba(201,151,63,0.5)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x + 10, y + 10, w - 20, h - 20);
  // rivets
  ctx.fillStyle = '#101c1a';
  for (const [rx, ry] of [[18, 18], [w - 18, 18], [18, h - 18], [w - 18, h - 18]]) {
    ctx.beginPath();
    ctx.arc(x + rx, y + ry, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.paper;
  ctx.font = '700 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('WALL SAFE', x + w / 2, y + 34);
  if (state.safeOpen) {
    rect(ctx, x + 22, y + 48, w - 44, h - 76, '#0a1210');
    ctx.fillStyle = 'rgba(232,220,192,0.6)';
    ctx.font = 'italic 14px Georgia, serif';
    ctx.fillText('empty now', x + w / 2, y + h / 2 + 8);
    // door swung toward the viewer
    ctx.fillStyle = '#31463f';
    ctx.beginPath();
    ctx.moveTo(x + 10, y + 10);
    ctx.lineTo(x - 34, y + 34);
    ctx.lineTo(x - 34, y + h - 20);
    ctx.lineTo(x + 10, y + h - 10);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#0c1715';
    ctx.stroke();
  } else {
    // handle wheel
    const hx = x + 48;
    const hy = y + 118;
    ctx.strokeStyle = PALETTE.brass;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(hx, hy, 30, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 3; i += 1) {
      const angle = (i * Math.PI * 2) / 3 + 0.5;
      line(ctx, hx, hy, hx + Math.cos(angle) * 30, hy + Math.sin(angle) * 30, PALETTE.brass, 5);
    }
    ctx.fillStyle = PALETTE.brass;
    ctx.beginPath();
    ctx.arc(hx, hy, 8, 0, Math.PI * 2);
    ctx.fill();
    // keypad: display plus a 3x4 grid, readable as a keypad at a glance
    const kx = x + 96;
    const ky = y + 52;
    rect(ctx, kx, ky, 56, 20, '#0a1a14');
    ctx.fillStyle = '#7fe0a8';
    ctx.font = '700 14px monospace';
    const shown = (state.keypadEntry + '····').slice(0, 4);
    ctx.fillText(state.keypadLockoutLeft > 0 ? 'LOCK' : shown, kx + 28, ky + 15);
    for (let row = 0; row < 4; row += 1) {
      for (let col = 0; col < 3; col += 1) {
        const bx = kx + col * 20;
        const by = ky + 28 + row * 24;
        rect(ctx, bx, by, 16, 19, '#16211e');
        ctx.strokeStyle = 'rgba(201,151,63,0.65)';
        ctx.lineWidth = 1;
        ctx.strokeRect(bx, by, 16, 19);
        ctx.fillStyle = PALETTE.paper;
        ctx.font = '600 11px Georgia, serif';
        const label = row < 3 ? String(row * 3 + col + 1) : ['C', '0', ''][col];
        ctx.fillText(label, bx + 8, by + 14);
      }
    }
  }
  ctx.textAlign = 'left';
}

function drawFusePanel(ctx, state) {
  const x = 664;
  const y = 330;
  const w = 132;
  const h = 104;
  rect(ctx, x + 4, y + 6, w, h, 'rgba(0,0,0,0.35)');
  rect(ctx, x, y, w, h, '#31413c');
  ctx.strokeStyle = '#101c1a';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = PALETTE.paper;
  ctx.font = '700 14px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('FUSE', x + w / 2, y + 22);
  if (!state.fusePanelOpen) {
    for (const [sx, sy] of [[14, 36], [w - 14, 36], [14, h - 14], [w - 14, h - 14]]) {
      ctx.fillStyle = '#9aa0a6';
      ctx.beginPath();
      ctx.arc(x + sx, y + sy, 6, 0, Math.PI * 2);
      ctx.fill();
      line(ctx, x + sx - 4, y + sy, x + sx + 4, y + sy, '#3c444a', 2);
    }
    // warning stripe
    ctx.save();
    ctx.beginPath();
    ctx.rect(x + 24, y + 44, w - 48, 26);
    ctx.clip();
    for (let i = -2; i < 8; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? PALETTE.brass : PALETTE.ink;
      ctx.beginPath();
      ctx.moveTo(x + 24 + i * 16, y + 70);
      ctx.lineTo(x + 36 + i * 16, y + 44);
      ctx.lineTo(x + 46 + i * 16, y + 44);
      ctx.lineTo(x + 34 + i * 16, y + 70);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  } else {
    rect(ctx, x + 14, y + 32, w - 28, h - 46, '#0d1715');
    // clips, with the fuse seated between them once installed
    rect(ctx, x + 26, y + 58, 14, 22, PALETTE.brass);
    rect(ctx, x + w - 40, y + 58, 14, 22, PALETTE.brass);
    if (state.fuseInstalled) {
      rect(ctx, x + 40, y + 62, w - 80, 14, 'rgba(214,232,228,0.9)');
      line(ctx, x + 40, y + 69, x + w - 40, y + 69, '#8a5a20', 2);
      ctx.fillStyle = '#b9a7ff';
      ctx.beginPath();
      ctx.arc(x + w - 20, y + 22, 4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(232,220,192,0.55)';
      ctx.font = 'italic 12px Georgia, serif';
      ctx.fillText('empty clips', x + w / 2, y + 50);
    }
  }
  ctx.textAlign = 'left';
}

export function drawPadlock(ctx, cx, cy, scale = 1, open = false) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  // shackle
  ctx.strokeStyle = '#9aa0a6';
  ctx.lineWidth = 9;
  ctx.beginPath();
  if (open) ctx.arc(6, -26, 20, Math.PI * 0.95, Math.PI * 2.05);
  else ctx.arc(0, -22, 20, Math.PI, Math.PI * 2);
  ctx.stroke();
  // brass body
  const body = ctx.createLinearGradient(-30, 0, 30, 0);
  body.addColorStop(0, '#a87c2e');
  body.addColorStop(0.5, '#e0b45c');
  body.addColorStop(1, '#a87c2e');
  rect(ctx, -30, -22, 60, 52, body);
  ctx.strokeStyle = '#6e4f16';
  ctx.lineWidth = 2;
  ctx.strokeRect(-30, -22, 60, 52);
  // keyhole
  ctx.fillStyle = '#2c1e08';
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.fill();
  rect(ctx, -3, 0, 6, 14, '#2c1e08');
  ctx.restore();
}

function drawChain(ctx, x1, y1, x2, y2, sag) {
  const links = 16;
  for (let i = 0; i <= links; i += 1) {
    const t = i / links;
    const px = x1 + (x2 - x1) * t;
    const py = y1 + (y2 - y1) * t + Math.sin(t * Math.PI) * sag;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(Math.atan2(y2 - y1, x2 - x1) + (i % 2 === 0 ? 0.5 : -0.5));
    ctx.strokeStyle = '#7d848a';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 8, 5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawDoor(ctx, state, dawn) {
  const x = 1092;
  const y = 84;
  const w = 152;
  const h = 452;
  rect(ctx, x - 10, y - 10, w + 20, h + 10, '#2c1c10');
  if (state.doorUnlocked) {
    // dawn through the open doorway: street, sea, first sun
    const sky = ctx.createLinearGradient(0, y, 0, y + h);
    sky.addColorStop(0, '#8fa8ba');
    sky.addColorStop(0.55, '#e8b478');
    sky.addColorStop(1, '#f6d29a');
    rect(ctx, x, y, w, h, sky);
    ctx.fillStyle = '#fff0c8';
    ctx.beginPath();
    ctx.arc(x + w * 0.62, y + h * 0.52, 30, 0, Math.PI * 2);
    ctx.fill();
    rect(ctx, x, y + h * 0.6, w, h * 0.16, '#5a7d84');
    rect(ctx, x, y + h * 0.76, w, h * 0.24, '#6e5a44');
    // the door itself, swung inward
    ctx.fillStyle = '#5a3a20';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 62, y + 34);
    ctx.lineTo(x - 62, y + h - 26);
    ctx.lineTo(x, y + h);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#2c1c10';
    ctx.lineWidth = 3;
    ctx.stroke();
    // chain hanging loose on its hook
    drawChain(ctx, x - 58, y + 190, x - 20, y + 300, 26);
    drawPadlock(ctx, x - 16, y + 316, 0.8, true);
    return;
  }
  // closed plank door
  for (let i = 0; i < 4; i += 1) {
    rect(ctx, x + i * (w / 4), y, w / 4 - 2, h, i % 2 === 0 ? '#5a3a20' : '#52341c');
  }
  ctx.strokeStyle = 'rgba(30,18,8,0.6)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 7; i += 1) {
    const gx = x + 14 + i * 20;
    ctx.beginPath();
    ctx.moveTo(gx, y + 10);
    ctx.bezierCurveTo(gx + 4, y + h * 0.35, gx - 4, y + h * 0.65, gx + 2, y + h - 12);
    ctx.stroke();
  }
  // small wired window, night or first light
  rect(ctx, x + 42, y + 36, 68, 84, dawn ? '#d9a06a' : '#12262e');
  ctx.strokeStyle = '#2c1c10';
  ctx.lineWidth = 4;
  ctx.strokeRect(x + 42, y + 36, 68, 84);
  line(ctx, x + 76, y + 36, x + 76, y + 120, '#2c1c10', 4);
  // iron bands and handle
  rect(ctx, x, y + 150, w, 14, '#23282c');
  rect(ctx, x, y + h - 70, w, 14, '#23282c');
  ctx.fillStyle = '#23282c';
  ctx.beginPath();
  ctx.arc(x + 24, y + 252, 11, 0, Math.PI * 2);
  ctx.fill();
  // the harbour chain and padlock, the third lock
  drawChain(ctx, x - 6, y + 196, x + w + 4, y + 268, 20);
  drawChain(ctx, x - 6, y + 300, x + w + 4, y + 232, 14);
  drawPadlock(ctx, x + w / 2, y + 252, 1.15, false);
  ctx.fillStyle = PALETTE.paper;
  ctx.font = '700 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('HARBOUR OFFICE', x + w / 2, y + h - 88);
  ctx.textAlign = 'left';
}

function drawDesk(ctx, state, time) {
  // body
  rect(ctx, 120, 446, 528, 112, PALETTE.wood);
  rect(ctx, 120, 446, 528, 10, '#3a2413');
  // drawer front with the three-symbol dial
  const dx = 150;
  const dy = 462;
  const dw = 292;
  const dh = 80;
  rect(ctx, dx, dy, dw, dh, state.drawerOpen ? '#241708' : '#5a3a20');
  ctx.strokeStyle = '#2c1c10';
  ctx.lineWidth = 3;
  ctx.strokeRect(dx, dy, dw, dh);
  if (state.drawerOpen) {
    // pulled-out drawer: dark interior above, dial front still facing you
    ctx.fillStyle = 'rgba(232,220,192,0.5)';
    ctx.font = 'italic 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('drawer open, fuse and note taken', dx + dw / 2, dy + 20);
    ctx.fillStyle = '#5a3a20';
    ctx.fillRect(dx + 10, dy + 30, dw - 20, dh - 22);
    ctx.strokeStyle = '#2c1c10';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(dx + 10, dy + 30, dw - 20, dh - 22);
    state.dial.forEach((symbol, i) => {
      const cx = dx + 62 + i * 84;
      const cy = dy + 59;
      ctx.fillStyle = '#2c1c10';
      ctx.beginPath();
      ctx.arc(cx, cy, 19, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PALETTE.brass;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx, cy, 19, 0, Math.PI * 2);
      ctx.stroke();
      drawHarbourSymbol(ctx, symbol, cx, cy, 24, PALETTE.paper);
    });
    ctx.textAlign = 'left';
  } else {
    ctx.fillStyle = PALETTE.paper;
    ctx.font = '700 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('DRAWER DIAL', dx + dw / 2, dy + 20);
    state.dial.forEach((symbol, i) => {
      const cx = dx + 62 + i * 84;
      const cy = dy + 52;
      ctx.fillStyle = '#2c1c10';
      ctx.beginPath();
      ctx.arc(cx, cy, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PALETTE.brass;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, 24, 0, Math.PI * 2);
      ctx.stroke();
      drawHarbourSymbol(ctx, symbol, cx, cy, 30, PALETTE.paper);
      // index mark at the top of each wheel
      ctx.fillStyle = PALETTE.amber;
      ctx.beginPath();
      ctx.moveTo(cx - 5, cy - 30);
      ctx.lineTo(cx + 5, cy - 30);
      ctx.lineTo(cx, cy - 23);
      ctx.closePath();
      ctx.fill();
    });
    ctx.textAlign = 'left';
  }
  // cupboard door on the right of the desk
  rect(ctx, 466, 462, 158, 80, '#52341c');
  ctx.strokeStyle = '#2c1c10';
  ctx.lineWidth = 3;
  ctx.strokeRect(466, 462, 158, 80);
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath();
  ctx.arc(606, 502, 6, 0, Math.PI * 2);
  ctx.fill();
  // desktop
  rect(ctx, 104, 428, 560, 20, PALETTE.woodLight);
  rect(ctx, 104, 428, 560, 5, '#7d5430');
  // ledger, letter with wax seal, ink bottle
  ctx.save();
  ctx.translate(492, 419);
  ctx.rotate(-0.04);
  rect(ctx, -62, -13, 124, 18, '#31413c');
  rect(ctx, -62, -13, 124, 4, PALETTE.paper);
  ctx.fillStyle = PALETTE.paper;
  ctx.font = '700 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('TIDE LEDGER', 0, 1);
  ctx.restore();
  ctx.save();
  ctx.translate(392, 420);
  ctx.rotate(0.09);
  rect(ctx, -34, -10, 68, 14, PALETTE.paper);
  ctx.fillStyle = PALETTE.sealRed;
  ctx.beginPath();
  ctx.arc(16, -3, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  rect(ctx, 566, 404, 16, 22, '#101c1a');
  rect(ctx, 570, 398, 8, 7, PALETTE.brass);
  // the amber lamp, the room's only warm light
  const lampX = 612;
  const flicker = 1 + Math.sin(time * 9) * 0.012 + Math.sin(time * 23) * 0.008;
  const glow = ctx.createRadialGradient(lampX, 372, 8, lampX, 372, 300 * flicker);
  glow.addColorStop(0, 'rgba(255,184,77,0.34)');
  glow.addColorStop(0.5, 'rgba(255,160,60,0.13)');
  glow.addColorStop(1, 'rgba(255,160,60,0)');
  rect(ctx, lampX - 310, 62, 620, 500, glow);
  rect(ctx, lampX - 22, 420, 44, 9, '#2c1c10');
  line(ctx, lampX, 420, lampX, 382, PALETTE.brass, 6);
  ctx.fillStyle = '#8a5a20';
  ctx.beginPath();
  ctx.moveTo(lampX - 36, 384);
  ctx.lineTo(lampX - 18, 344);
  ctx.lineTo(lampX + 18, 344);
  ctx.lineTo(lampX + 36, 384);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.amber;
  ctx.beginPath();
  ctx.ellipse(lampX, 384, 36, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.textAlign = 'left';
}

function drawFloorAndRug(ctx, state, time) {
  // floorboards in shallow perspective
  const floor = ctx.createLinearGradient(0, 470, 0, 612);
  floor.addColorStop(0, '#3d2817');
  floor.addColorStop(1, '#54371f');
  rect(ctx, 0, 470, 1280, 142, floor);
  ctx.strokeStyle = 'rgba(24,14,6,0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 10; i += 1) {
    line(ctx, 640 + (i - 5) * 90, 470, 640 + (i - 5) * 190, 612, 'rgba(24,14,6,0.55)', 2);
  }
  line(ctx, 0, 512, 1280, 512, 'rgba(24,14,6,0.4)', 2);
  line(ctx, 0, 562, 1280, 562, 'rgba(24,14,6,0.4)', 2);
  // rug with a diamond border
  ctx.fillStyle = '#5e2a24';
  ctx.beginPath();
  ctx.moveTo(372, 524);
  ctx.lineTo(912, 524);
  ctx.lineTo(992, 612);
  ctx.lineTo(292, 612);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#c9973f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(392, 534);
  ctx.lineTo(894, 534);
  ctx.lineTo(962, 606);
  ctx.lineTo(324, 606);
  ctx.closePath();
  ctx.stroke();
  ctx.fillStyle = 'rgba(201,151,63,0.5)';
  for (let i = 0; i < 7; i += 1) {
    const cx = 452 + i * 66;
    const cy = 564;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 11);
    ctx.lineTo(cx + 15, cy);
    ctx.lineTo(cx, cy + 11);
    ctx.lineTo(cx - 15, cy);
    ctx.closePath();
    ctx.fill();
  }
  // lifted corner, screwdriver beneath until taken
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.moveTo(292, 612);
  ctx.lineTo(372, 524);
  ctx.lineTo(452, 612);
  ctx.closePath();
  ctx.fill();
  if (!state.inventory.screwdriver) {
    drawScrewdriverIcon(ctx, 368, 580, 1.05);
  }
  ctx.fillStyle = '#8a4638';
  ctx.beginPath();
  ctx.moveTo(372, 524);
  ctx.lineTo(452, 612);
  ctx.lineTo(372, 612);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#c9973f';
  ctx.lineWidth = 2;
  ctx.stroke();
  // tide water creeping from under the door, wider as the clock runs down
  const flood = 1 - state.timeLeft / (12 * 60);
  const reach = 90 + flood * 640;
  ctx.fillStyle = 'rgba(46,111,115,0.55)';
  ctx.beginPath();
  ctx.moveTo(1280, 612);
  ctx.lineTo(1280 - reach, 612);
  ctx.quadraticCurveTo(1280 - reach * 0.55, 556 - flood * 26, 1092, 540 - flood * 20);
  ctx.lineTo(1244, 536 - flood * 20);
  ctx.lineTo(1280, 548);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(190,230,232,0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let px = 0; px <= reach; px += 18) {
    const py = 600 - Math.sin(px * 0.05 + time * 2.4) * 3 - flood * 30 * (px / reach);
    if (px === 0) ctx.moveTo(1280 - px, py);
    else ctx.lineTo(1280 - px, py);
  }
  ctx.stroke();
  // bucket catching the window drip
  ctx.fillStyle = '#5a646a';
  ctx.beginPath();
  ctx.moveTo(700, 518);
  ctx.lineTo(756, 518);
  ctx.lineTo(748, 558);
  ctx.lineTo(708, 558);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#39424a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(728, 518, 27, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PALETTE.water;
  ctx.beginPath();
  ctx.ellipse(728, 520, 27, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  const dripY = 448 + ((time * 130) % 66);
  ctx.fillStyle = 'rgba(190,230,232,0.8)';
  ctx.beginPath();
  ctx.ellipse(728, dripY, 2.4, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  // crate of lamp oil under the safe, foreground weight on the right.
  // The full can sits on top until taken: rust's answer, in plain sight.
  rect(ctx, 852, 492, 128, 66, '#5a3a20');
  ctx.strokeStyle = '#2c1c10';
  ctx.lineWidth = 3;
  ctx.strokeRect(852, 492, 128, 66);
  line(ctx, 852, 514, 980, 514, '#2c1c10', 2.5);
  line(ctx, 852, 536, 980, 536, '#2c1c10', 2.5);
  ctx.fillStyle = 'rgba(232,220,192,0.85)';
  ctx.font = '700 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('LAMP OIL', 900, 530);
  ctx.textAlign = 'left';
  if (!state.inventory.lampOil && !state.keyOiled) {
    drawLampOilIcon(ctx, 952, 470, 0.92);
  } else {
    // straw poking from the opened crate, can gone
    ctx.strokeStyle = 'rgba(201,151,63,0.8)';
    ctx.lineWidth = 2;
    for (const [sx, tilt] of [[938, -8], [950, 2], [962, 9]]) {
      ctx.beginPath();
      ctx.moveTo(sx, 494);
      ctx.lineTo(sx + tilt, 472);
      ctx.stroke();
    }
  }
  drawStopcock(ctx, state);
}

/**
 * The brass stopcock on the pipe by the door: one turn slows the flood.
 * The wheel sits turned once used, and its plate names the job.
 */
function drawStopcock(ctx, state) {
  const pipeX = 1024;
  // vertical pipe from wainscot to floor, elbow into the wall
  rect(ctx, pipeX - 9, 428, 18, 118, '#5a646a');
  rect(ctx, pipeX - 9, 428, 6, 118, '#7d8a86');
  rect(ctx, pipeX - 15, 440, 30, 10, '#39424a');
  rect(ctx, pipeX - 15, 524, 30, 10, '#39424a');
  // valve body and wheel
  const cx = pipeX;
  const cy = 484;
  ctx.fillStyle = '#8a5a20';
  ctx.beginPath();
  ctx.arc(cx, cy, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(state.valveTurned ? 0.9 : 0.15);
  ctx.strokeStyle = state.valveTurned ? '#a87c2e' : '#c9973f';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(0, 0, 27, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 4; i += 1) {
    const angle = (i * Math.PI) / 2;
    line(ctx, 0, 0, Math.cos(angle) * 27, Math.sin(angle) * 27, ctx.strokeStyle, 5);
  }
  ctx.restore();
  ctx.fillStyle = '#6e4f16';
  ctx.beginPath();
  ctx.arc(cx, cy, 7, 0, Math.PI * 2);
  ctx.fill();
  // plate naming the job, readable before the note is even found
  rect(ctx, cx - 38, 416, 76, 20, PALETTE.paper);
  ctx.strokeStyle = '#a08c60';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(cx - 38, 416, 76, 20);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '700 11.5px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.valveTurned ? 'SLOWED' : 'STOPCOCK', cx, 430);
  ctx.textAlign = 'left';
}

/** Top bar: title, the three lock chips, tide countdown, mute. */
export function drawHud(ctx, state, muted) {
  rect(ctx, 0, 0, 1280, 56, '#0c2220');
  rect(ctx, 0, 54, 1280, 2, PALETTE.brass);
  ctx.fillStyle = PALETTE.paper;
  ctx.font = '700 24px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('THE TIDE OFFICE', 28, 37);
  ctx.fillStyle = 'rgba(232,220,192,0.6)';
  ctx.font = 'italic 14px Georgia, serif';
  ctx.fillText('one room, three locks, rising water', 282, 37);
  const names = ['1 DRAWER', '2 SAFE', '3 DOOR'];
  locksBeaten(state).forEach((beaten, i) => {
    const x = 566 + i * 128;
    ctx.fillStyle = beaten ? '#1d5a52' : 'rgba(23,63,58,0.6)';
    ctx.beginPath();
    ctx.roundRect(x, 12, 116, 32, 6);
    ctx.fill();
    ctx.strokeStyle = beaten ? PALETTE.amber : 'rgba(201,151,63,0.6)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = beaten ? PALETTE.amber : 'rgba(232,220,192,0.75)';
    ctx.font = '700 14px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(names[i], x + (beaten ? 50 : 58), 33);
    if (beaten) {
      // drawn tick, not a glyph: serif fallbacks drop the checkmark
      ctx.strokeStyle = PALETTE.amber;
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x + 88, 28);
      ctx.lineTo(x + 94, 34);
      ctx.lineTo(x + 104, 21);
      ctx.stroke();
      ctx.lineCap = 'butt';
    }
  });
  // tide countdown, red under two minutes
  ctx.textAlign = 'right';
  ctx.fillStyle = state.timeLeft < 120 && state.screen === 'room' ? '#e0685c' : PALETTE.paper;
  ctx.font = '700 26px Georgia, serif';
  ctx.fillText(formatClock(state.timeLeft), 1180, 38);
  ctx.fillStyle = 'rgba(232,220,192,0.6)';
  ctx.font = '12px Georgia, serif';
  ctx.fillText('TIDE', 1180, 16);
  // mute button
  ctx.strokeStyle = 'rgba(201,151,63,0.7)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(MUTE_BUTTON.x, MUTE_BUTTON.y, MUTE_BUTTON.w, MUTE_BUTTON.h, 6);
  ctx.stroke();
  ctx.fillStyle = PALETTE.paper;
  ctx.font = '600 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(muted ? 'muted' : 'sound', MUTE_BUTTON.x + MUTE_BUTTON.w / 2, MUTE_BUTTON.y + 21);
  ctx.textAlign = 'left';
}

/**
 * Message line above the inventory. The hint button is always there in
 * the room: three levels deep per stage, and its three pips show how
 * deep the current stage's hints have gone.
 */
export function drawMessageLine(ctx, state, focusId) {
  ctx.fillStyle = 'rgba(8,24,22,0.88)';
  ctx.fillRect(0, 568, 1280, 44);
  ctx.fillStyle = PALETTE.paper;
  ctx.font = '17px Georgia, serif';
  ctx.textAlign = 'left';
  let text = state.message;
  while (ctx.measureText(text).width > 1024 && text.length > 4) {
    text = `${text.slice(0, -2)}…`;
  }
  ctx.fillText(text, 28, 597);
  if (state.screen === 'room') {
    ctx.fillStyle = '#1d5a52';
    ctx.beginPath();
    ctx.roundRect(HINT_BUTTON.x, HINT_BUTTON.y, HINT_BUTTON.w, HINT_BUTTON.h, 6);
    ctx.fill();
    ctx.strokeStyle = PALETTE.amber;
    ctx.lineWidth = focusId === 'hint' ? 3.5 : 1.5;
    ctx.stroke();
    ctx.fillStyle = PALETTE.amber;
    ctx.font = '700 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('HINT', HINT_BUTTON.x + 38, HINT_BUTTON.y + 21);
    // level pips: filled means that depth of hint has been shown
    const shown = state.hintLevels[hintStage(state)] || 0;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(HINT_BUTTON.x + 74 + i * 15, HINT_BUTTON.y + 16, 4.5, 0, Math.PI * 2);
      if (i < shown) {
        ctx.fillStyle = PALETTE.amber;
        ctx.fill();
      } else {
        ctx.strokeStyle = 'rgba(255,184,77,0.65)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }
    ctx.textAlign = 'left';
  }
}

/**
 * The whole room. `hoverId` / `focusId` name a hotspot to outline so mouse
 * and keyboard players both see what a press will touch.
 */
export function drawTideOfficeRoom(ctx, state, time, hoverId, focusId) {
  const dawn = state.doorUnlocked;
  // walls: teal panels over darker wainscot, damp creeping up from the floor
  rect(ctx, 0, 56, 1280, 414, dawn ? '#2a4a44' : PALETTE.wall);
  ctx.strokeStyle = 'rgba(10,28,26,0.5)';
  ctx.lineWidth = 2;
  for (let x = 64; x < 1280; x += 64) line(ctx, x, 56, x, 392, 'rgba(10,28,26,0.35)', 2);
  rect(ctx, 0, 392, 1280, 78, dawn ? '#1d3833' : PALETTE.wallDark);
  rect(ctx, 0, 388, 1280, 6, PALETTE.wood);
  const damp = ctx.createLinearGradient(0, 400, 0, 470);
  damp.addColorStop(0, 'rgba(20,50,48,0)');
  damp.addColorStop(1, 'rgba(16,44,44,0.75)');
  rect(ctx, 0, 400, 1280, 70, damp);
  // vignette: the corners of the office stay unlit
  const shade = ctx.createRadialGradient(640, 330, 320, 640, 330, 860);
  shade.addColorStop(0, 'rgba(0,0,0,0)');
  shade.addColorStop(1, 'rgba(0,0,0,0.42)');
  rect(ctx, 0, 56, 1280, 556, shade);

  drawWindow(ctx, time, dawn);
  drawSignalPoster(ctx, 340, 96, 196, 240);
  drawClock(ctx);
  // UV lamp bar over the painting
  rect(ctx, 636, 78, 188, 10, '#23282c');
  if (state.uvLampOn) {
    const uvGlow = ctx.createLinearGradient(0, 88, 0, 300);
    uvGlow.addColorStop(0, 'rgba(150,120,255,0.30)');
    uvGlow.addColorStop(1, 'rgba(150,120,255,0)');
    ctx.fillStyle = uvGlow;
    ctx.beginPath();
    ctx.moveTo(644, 88);
    ctx.lineTo(816, 88);
    ctx.lineTo(848, 300);
    ctx.lineTo(612, 300);
    ctx.closePath();
    ctx.fill();
    rect(ctx, 644, 84, 172, 4, '#c9b8ff');
  }
  drawBuoyPainting(ctx, 612, 96, 236, 196, state.uvLampOn, false);
  // tide chart pinned up between the fuse panel and the safe
  rect(ctx, 814, 344, 56, 76, PALETTE.paper);
  ctx.strokeStyle = '#a08c60';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(814, 344, 56, 76);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '700 10px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('TIDES', 842, 360);
  ctx.strokeStyle = PALETTE.water;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let px = 0; px <= 44; px += 4) {
    const py = 388 + Math.sin(px * 0.22) * 9;
    if (px === 0) ctx.moveTo(820 + px, py);
    else ctx.lineTo(820 + px, py);
  }
  ctx.stroke();
  ctx.fillStyle = PALETTE.sealRed;
  ctx.beginPath();
  ctx.arc(842, 348, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.textAlign = 'left';
  drawFusePanel(ctx, state);
  drawSafe(ctx, state);
  drawDoor(ctx, state, dawn);
  // coat and harbourmaster's cap on hooks by the window
  line(ctx, 44, 150, 44, 330, '#2c1c10', 5);
  ctx.fillStyle = '#24343a';
  ctx.beginPath();
  ctx.moveTo(44, 176);
  ctx.lineTo(16, 330);
  ctx.lineTo(72, 330);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#16222a';
  ctx.beginPath();
  ctx.ellipse(44, 158, 26, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  rect(ctx, 30, 138, 28, 16, '#16222a');
  drawFloorAndRug(ctx, state, time);
  drawDesk(ctx, state, time);

  // hotspot outline for hover and keyboard focus
  const marked = ROOM_HOTSPOTS.find((spot) => spot.id === (focusId || hoverId));
  if (marked && state.screen === 'room' && !state.panel) {
    ctx.strokeStyle = focusId ? PALETTE.amber : 'rgba(255,184,77,0.75)';
    ctx.lineWidth = focusId ? 3 : 2;
    ctx.setLineDash(focusId ? [] : [7, 6]);
    ctx.beginPath();
    ctx.roundRect(marked.x - 4, marked.y - 4, marked.w + 8, marked.h + 8, 8);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}
