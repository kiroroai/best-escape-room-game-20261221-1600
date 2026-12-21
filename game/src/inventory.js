// inventory.js: the bar along the bottom of the frame and the item icons
// drawn inside it. Icons are plain canvas shapes, big enough to name at a
// glance: screwdriver, glass fuse, folded note, lamp oil can, brass key.
// The key wears its state: rust spots until the oil combine, then a clean
// shine and an oil drop. An empty slot is a stitched canvas pocket, and a
// spent item (fuse fitted, oil used up) stays as a pale ghost with a tick,
// so every slot reads as a state the player caused, never a placeholder.
// Clicking one item selects it; clicking a second combines them, and the
// bar says so.

export const INVENTORY_SLOTS = [
  { key: 'screwdriver', label: 'screwdriver' },
  { key: 'fuse', label: 'glass fuse' },
  { key: 'note', label: 'harbour note' },
  { key: 'lampOil', label: 'lamp oil' },
  { key: 'brassKey', label: 'brass key' },
];

/** The label a slot wears right now: the key is rusty until it is oiled. */
export function slotLabel(slot, state) {
  if (slot.key === 'brassKey') return state.keyOiled ? 'oiled brass key' : 'rusty brass key';
  return slot.label;
}

const SLOT_W = 150;
const SLOT_H = 74;
const BAR_Y = 628;

export function inventorySlotRect(index) {
  return { x: 356 + index * (SLOT_W + 14), y: BAR_Y, w: SLOT_W, h: SLOT_H };
}

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawScrewdriverIcon(ctx, cx, cy, scale = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.rotate(-0.7);
  // amber handle with grip ridges
  ctx.fillStyle = '#b06a28';
  roundedRect(ctx, -34, -8, 34, 16, 7);
  ctx.fill();
  ctx.strokeStyle = 'rgba(60,32,10,0.55)';
  ctx.lineWidth = 2;
  for (const gx of [-26, -18, -10]) {
    ctx.beginPath();
    ctx.moveTo(gx, -7);
    ctx.lineTo(gx, 7);
    ctx.stroke();
  }
  // steel shaft and flat tip
  ctx.fillStyle = '#c8ccd0';
  ctx.fillRect(0, -3, 30, 6);
  ctx.fillStyle = '#9aa0a6';
  ctx.beginPath();
  ctx.moveTo(30, -3);
  ctx.lineTo(40, -1.5);
  ctx.lineTo(40, 1.5);
  ctx.lineTo(30, 3);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawFuseIcon(ctx, cx, cy, scale = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  // brass end caps
  ctx.fillStyle = '#c9973f';
  roundedRect(ctx, -30, -9, 13, 18, 3);
  ctx.fill();
  roundedRect(ctx, 17, -9, 13, 18, 3);
  ctx.fill();
  ctx.fillStyle = 'rgba(90,58,16,0.6)';
  ctx.fillRect(-30, -2, 13, 3);
  ctx.fillRect(17, -2, 13, 3);
  // glass tube with the wire inside
  ctx.fillStyle = 'rgba(214,232,228,0.85)';
  ctx.fillRect(-17, -7, 34, 14);
  ctx.strokeStyle = '#7d8a86';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(-17, -7, 34, 14);
  ctx.strokeStyle = '#8a5a20';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-17, 0);
  ctx.lineTo(-4, 0);
  ctx.lineTo(0, -4);
  ctx.lineTo(4, 4);
  ctx.lineTo(8, 0);
  ctx.lineTo(17, 0);
  ctx.stroke();
  ctx.restore();
}

export function drawNoteIcon(ctx, cx, cy, scale = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.rotate(-0.06);
  ctx.fillStyle = '#e8dcc0';
  ctx.fillRect(-22, -26, 44, 52);
  ctx.strokeStyle = '#a08c60';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(-22, -26, 44, 52);
  // handwriting lines
  ctx.strokeStyle = 'rgba(40,52,66,0.75)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 4; row += 1) {
    const y = -14 + row * 10;
    ctx.beginPath();
    ctx.moveTo(-15, y);
    ctx.lineTo(row === 3 ? 2 : 15, y);
    ctx.stroke();
  }
  // red wax seal, the one loud colour in the room
  ctx.fillStyle = '#a62b25';
  ctx.beginPath();
  ctx.arc(11, 17, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,220,200,0.5)';
  ctx.beginPath();
  ctx.arc(8.5, 14.5, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawBrassKeyIcon(ctx, cx, cy, scale = 1, oiled = false) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.rotate(0.5);
  ctx.strokeStyle = oiled ? '#e0b45c' : '#a87c2e';
  ctx.fillStyle = oiled ? '#e0b45c' : '#a87c2e';
  ctx.lineWidth = 6;
  // bow
  ctx.beginPath();
  ctx.arc(-24, 0, 12, 0, Math.PI * 2);
  ctx.stroke();
  // shaft
  ctx.fillRect(-13, -3.5, 42, 7);
  // collar and teeth
  ctx.fillRect(2, -7, 6, 14);
  ctx.fillRect(20, 3, 6, 12);
  ctx.fillRect(29, 3, 6, 9);
  if (oiled) {
    // clean shine along the shaft, one oil drop on the teeth
    ctx.strokeStyle = 'rgba(255,240,200,0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-10, -2);
    ctx.lineTo(26, -2);
    ctx.stroke();
    ctx.fillStyle = '#ffb84d';
    ctx.beginPath();
    ctx.ellipse(26, 17, 3.4, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // rust: orange-brown blotches eating the teeth and bow
    ctx.fillStyle = '#9a4a1e';
    for (const [rx, ry, rr] of [[-30, -6, 4.5], [-18, 8, 3.5], [4, 4, 4], [22, 10, 4.5], [31, 7, 3.6], [12, -3, 3]]) {
      ctx.beginPath();
      ctx.arc(rx, ry, rr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(154,74,30,0.65)';
    for (const [rx, ry, rr] of [[-24, 2, 3], [16, 2, 2.6], [26, -2, 2.4]]) {
      ctx.beginPath();
      ctx.arc(rx, ry, rr, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawLampOilIcon(ctx, cx, cy, scale = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  // tin can body with a stencilled band
  ctx.fillStyle = '#7d8a86';
  roundedRect(ctx, -17, -8, 34, 34, 4);
  ctx.fill();
  ctx.strokeStyle = '#39424a';
  ctx.lineWidth = 2;
  roundedRect(ctx, -17, -8, 34, 34, 4);
  ctx.stroke();
  ctx.fillStyle = '#e8dcc0';
  ctx.fillRect(-17, 4, 34, 13);
  ctx.fillStyle = '#14201e';
  ctx.font = '700 10px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('OIL', 0, 14);
  // conical top and thin spout, the harbour oil can shape
  ctx.fillStyle = '#5a646a';
  ctx.beginPath();
  ctx.moveTo(-17, -8);
  ctx.lineTo(-6, -20);
  ctx.lineTo(8, -20);
  ctx.lineTo(17, -8);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#39424a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(6, -19);
  ctx.lineTo(24, -30);
  ctx.stroke();
  ctx.fillStyle = '#ffb84d';
  ctx.beginPath();
  ctx.ellipse(27, -27, 2.8, 4.2, 0.4, 0, Math.PI * 2);
  ctx.fill();
  // handle
  ctx.strokeStyle = '#39424a';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(-19, 8, 9, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();
  ctx.restore();
  ctx.textAlign = 'left';
}

const ICON_DRAWERS = {
  screwdriver: drawScrewdriverIcon,
  fuse: drawFuseIcon,
  note: drawNoteIcon,
  lampOil: drawLampOilIcon,
  brassKey: drawBrassKeyIcon,
};

/**
 * A slot with nothing in it yet: a canvas pocket, flap folded down and
 * stitched round the edge, sagging a little in the middle. The stitching
 * and the label say the emptiness is the point: room still owed.
 */
function drawEmptyPocket(ctx, rect) {
  const cx = rect.x + rect.w / 2;
  const top = rect.y + 9;
  const halfW = 42;
  const bottom = rect.y + 48;
  // pouch body, sides bowing out then curving under
  ctx.fillStyle = '#24463d';
  ctx.beginPath();
  ctx.moveTo(cx - halfW, top);
  ctx.quadraticCurveTo(cx - halfW - 3, top + 22, cx - halfW + 10, bottom - 6);
  ctx.quadraticCurveTo(cx, bottom + 5, cx + halfW - 10, bottom - 6);
  ctx.quadraticCurveTo(cx + halfW + 3, top + 22, cx + halfW, top);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(201,151,63,0.5)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // folded flap across the mouth, darker than the body
  ctx.fillStyle = '#17332c';
  ctx.beginPath();
  ctx.moveTo(cx - halfW, top);
  ctx.lineTo(cx + halfW, top);
  ctx.quadraticCurveTo(cx, top + 13, cx - halfW, top);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(8,24,22,0.65)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cx - halfW, top);
  ctx.quadraticCurveTo(cx, top + 13, cx + halfW, top);
  ctx.stroke();
  // stitching just inside the seam, cream thread on canvas
  ctx.strokeStyle = 'rgba(232,220,192,0.55)';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(cx - halfW + 6, top + 7);
  ctx.quadraticCurveTo(cx - halfW + 3, top + 24, cx - halfW + 14, bottom - 10);
  ctx.quadraticCurveTo(cx, bottom - 1, cx + halfW - 14, bottom - 10);
  ctx.quadraticCurveTo(cx + halfW - 3, top + 24, cx + halfW - 6, top + 7);
  ctx.stroke();
  ctx.setLineDash([]);
  // two brass rivets pinning the flap corners
  ctx.fillStyle = '#c9973f';
  for (const rx of [cx - halfW + 7, cx + halfW - 7]) {
    ctx.beginPath();
    ctx.arc(rx, top + 5, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(232,220,192,0.62)';
  ctx.font = 'italic 600 13.5px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('empty pocket', cx, rect.y + 64);
}

/**
 * A slot whose item has done its job: the fuse is fitted in the panel, the
 * oil is spent on the key. The icon stays as a pale ghost with a brass
 * tick, so the bar keeps the story of what the player already solved.
 */
function drawSpentSlot(ctx, rect, slotKey, label) {
  const cx = rect.x + rect.w / 2;
  ctx.save();
  ctx.globalAlpha = 0.34;
  ICON_DRAWERS[slotKey](ctx, cx, rect.y + 30, 0.95);
  ctx.restore();
  // brass tick badge: done, not missing
  ctx.fillStyle = '#c9973f';
  ctx.beginPath();
  ctx.arc(cx + 34, rect.y + 42, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#14201e';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(cx + 29.5, rect.y + 42);
  ctx.lineTo(cx + 33, rect.y + 45.5);
  ctx.lineTo(cx + 39, rect.y + 38);
  ctx.stroke();
  ctx.fillStyle = 'rgba(232,220,192,0.72)';
  ctx.font = '600 14px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, cx, rect.y + 64);
}

/**
 * Draw the inventory bar. `hoverKey` brightens a slot, the selected item
 * (picked up to combine) wears a solid amber ring and a tag saying what
 * to click next, and a fresh combine flashes the key slot. Empty slots
 * are stitched pockets; spent items stay as ticked ghosts.
 */
export function drawInventoryBar(ctx, state, hoverKey, focusKey) {
  ctx.fillStyle = '#0c2220';
  ctx.fillRect(0, 612, 1280, 108);
  ctx.fillStyle = '#c9973f';
  ctx.fillRect(0, 612, 1280, 2);

  ctx.fillStyle = '#e8dcc0';
  ctx.font = '600 15px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('IN YOUR POCKETS', 36, 644);
  ctx.fillStyle = 'rgba(232,220,192,0.62)';
  ctx.font = '13px Georgia, serif';
  ctx.fillText('click an item, then another', 36, 666);
  ctx.fillText('item to combine them', 36, 684);

  INVENTORY_SLOTS.forEach((slot, index) => {
    const rect = inventorySlotRect(index);
    const held = state.inventory[slot.key];
    const selected = held && state.selectedItem === slot.key;
    const focused = held && focusKey === slot.key;
    ctx.fillStyle = selected ? '#1d5a52' : held ? '#173f3a' : 'rgba(23,63,58,0.35)';
    roundedRect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
    ctx.fill();
    if (selected || focused) {
      ctx.strokeStyle = '#ffb84d';
      ctx.lineWidth = 3.5;
    } else if (hoverKey === slot.key && held) {
      ctx.strokeStyle = '#ffb84d';
      ctx.lineWidth = 2.5;
    } else {
      ctx.strokeStyle = 'rgba(201,151,63,0.55)';
      ctx.lineWidth = 1.5;
    }
    roundedRect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
    ctx.stroke();
    if (held) {
      if (slot.key === 'brassKey') {
        drawBrassKeyIcon(ctx, rect.x + rect.w / 2, rect.y + 30, 0.95, state.keyOiled);
      } else {
        ICON_DRAWERS[slot.key](ctx, rect.x + rect.w / 2, rect.y + 30, 0.95);
      }
      ctx.fillStyle = selected ? '#ffb84d' : '#e8dcc0';
      ctx.font = '600 14px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(slotLabel(slot, state), rect.x + rect.w / 2, rect.y + 64);
      if (selected) {
        // tag above the slot: the combine is half done, say what is next
        ctx.fillStyle = '#ffb84d';
        roundedRect(ctx, rect.x + 14, rect.y - 26, rect.w - 28, 22, 6);
        ctx.fill();
        ctx.fillStyle = '#14201e';
        ctx.font = '700 12.5px Georgia, serif';
        ctx.fillText('now click its pair', rect.x + rect.w / 2, rect.y - 11);
      }
      if (slot.key === 'brassKey' && state.combineFlash) {
        ctx.strokeStyle = 'rgba(255,184,77,0.9)';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 5]);
        roundedRect(ctx, rect.x - 6, rect.y - 6, rect.w + 12, rect.h + 12, 10);
        ctx.stroke();
        ctx.setLineDash([]);
        // tag sits left of the slot: above it is the hint button's ground
        ctx.fillStyle = '#ffb84d';
        roundedRect(ctx, rect.x - 122, rect.y + 24, 112, 22, 6);
        ctx.fill();
        ctx.fillStyle = '#14201e';
        ctx.font = '700 12.5px Georgia, serif';
        ctx.fillText('combined: oiled', rect.x - 66, rect.y + 39);
      }
    } else if (slot.key === 'fuse' && state.fuseInstalled) {
      drawSpentSlot(ctx, rect, slot.key, 'fuse fitted');
    } else if (slot.key === 'lampOil' && state.keyOiled) {
      drawSpentSlot(ctx, rect, slot.key, 'oil spent');
    } else {
      drawEmptyPocket(ctx, rect);
    }
  });
  ctx.textAlign = 'left';
}
