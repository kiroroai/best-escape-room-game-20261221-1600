// inventory.js: the bar along the bottom of the frame and the item icons
// drawn inside it. Icons are plain canvas shapes, big enough to name at a
// glance: screwdriver, glass fuse, folded note, brass key.

export const INVENTORY_SLOTS = [
  { key: 'screwdriver', label: 'screwdriver' },
  { key: 'fuse', label: 'glass fuse' },
  { key: 'note', label: 'harbour note' },
  { key: 'brassKey', label: 'brass key' },
];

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

export function drawBrassKeyIcon(ctx, cx, cy, scale = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.rotate(0.5);
  ctx.strokeStyle = '#c9973f';
  ctx.fillStyle = '#c9973f';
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
  ctx.restore();
}

const ICON_DRAWERS = {
  screwdriver: drawScrewdriverIcon,
  fuse: drawFuseIcon,
  note: drawNoteIcon,
  brassKey: drawBrassKeyIcon,
};

/**
 * Draw the inventory bar. `hoverKey` brightens a slot; empty slots keep a
 * faint outline so the player can see what the room still owes them.
 */
export function drawInventoryBar(ctx, state, hoverKey) {
  ctx.fillStyle = '#0c2220';
  ctx.fillRect(0, 612, 1280, 108);
  ctx.fillStyle = '#c9973f';
  ctx.fillRect(0, 612, 1280, 2);

  ctx.fillStyle = '#e8dcc0';
  ctx.font = '600 15px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('IN YOUR POCKETS', 36, 648);
  ctx.fillStyle = 'rgba(232,220,192,0.55)';
  ctx.font = '13px Georgia, serif';
  ctx.fillText('click an item to look at it', 36, 672);

  INVENTORY_SLOTS.forEach((slot, index) => {
    const rect = inventorySlotRect(index);
    const held = state.inventory[slot.key];
    ctx.fillStyle = held ? '#173f3a' : 'rgba(23,63,58,0.35)';
    roundedRect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
    ctx.fill();
    ctx.strokeStyle = hoverKey === slot.key && held ? '#ffb84d' : 'rgba(201,151,63,0.55)';
    ctx.lineWidth = hoverKey === slot.key && held ? 2.5 : 1.5;
    roundedRect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
    ctx.stroke();
    if (held) {
      ICON_DRAWERS[slot.key](ctx, rect.x + rect.w / 2, rect.y + 30, 0.95);
      ctx.fillStyle = '#e8dcc0';
      ctx.font = '600 14px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(slot.label, rect.x + rect.w / 2, rect.y + 64);
    } else {
      ctx.fillStyle = 'rgba(232,220,192,0.28)';
      ctx.font = '600 14px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('· · ·', rect.x + rect.w / 2, rect.y + 44);
    }
  });
  ctx.textAlign = 'left';
}
