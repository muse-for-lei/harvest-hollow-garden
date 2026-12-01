// HARVEST HOLLOW — rendering. One job: draw the world on the canvas.
// It never changes the world; input.js owns clicks, world.js owns rules.

import {
  W, H, CROPS, CROP_KEYS, SEASONS, DAYS_PER_SEASON, TOTAL_DAYS, GOAL_COINS,
  TOP_H, LEFT_W, RIGHT_X, GARDEN, BOTTOM_Y, UI, MOISTURE_NEED, plotRect,
} from './config.js';
import { seasonOf, dayInSeason, priceOf, stageOf, isRipe, growthFrac } from './world.js';

// --- Click zones (input.js imports these so clicks match what is drawn) ---
export function seedCardRect(idx) {
  return { x: 12, y: 100 + idx * 102, w: 188, h: 92 };
}
export function seedBuyRect(idx) {
  const c = seedCardRect(idx);
  return { x: c.x + c.w - 62, y: c.y + c.h - 34, w: 54, h: 26 };
}
export function toolRect(kind) {
  // kind: 'water' | 'shovel'
  return { x: 12, y: kind === 'water' ? 444 : 498, w: 188, h: 46 };
}
export function endDayRect() {
  return { x: 1016, y: 660, w: 236, h: 46 };
}
export function pauseRect() { return { x: 1150, y: 14, w: 32, h: 32 }; }
export function muteRect() { return { x: 1188, y: 14, w: 32, h: 32 }; }

function inRect(x, y, r) { return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h; }
export function pointIn(r, x, y) { return inRect(x, y, r); }

// --- Small drawing helpers -------------------------------------------------
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h) {
  rr(ctx, x, y, w, h, 12);
  ctx.fillStyle = UI.panel;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = UI.panelEdge;
  ctx.stroke();
}

function text(ctx, s, x, y, size, color, align = 'left', bold = false) {
  ctx.font = `${bold ? 'bold ' : ''}${size}px Georgia, 'Times New Roman', serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

// Word-wrap a string to lines that fit maxW at the given size. Panel text
// (garden log, weather, tank note) must never spill past its panel edge,
// so anything that can run long goes through this instead of fillText.
function wrapText(ctx, s, maxW, size) {
  ctx.font = `${size}px Georgia, 'Times New Roman', serif`;
  const words = String(s).split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    const trial = cur ? cur + ' ' + w : w;
    if (ctx.measureText(trial).width <= maxW || !cur) cur = trial;
    else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  return lines;
}

function leaf(ctx, x, y, len, ang, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.28, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function droplet(ctx, x, y, s, color = '#3a7bd5') {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - s);
  ctx.bezierCurveTo(x + s * 0.8, y - s * 0.1, x + s * 0.7, y + s * 0.7, x, y + s * 0.7);
  ctx.bezierCurveTo(x - s * 0.7, y + s * 0.7, x - s * 0.8, y - s * 0.1, x, y - s);
  ctx.fill();
}

// --- Main entry ------------------------------------------------------------
export function draw(ctx, world) {
  drawSky(ctx, world);
  drawGardenBackdrop(ctx, world);
  drawTopBar(ctx, world);
  drawLeftPanel(ctx, world);
  drawRightPanel(ctx, world);
  drawBottomBar(ctx, world);
  drawParticles(ctx, world);
  drawFloaters(ctx, world);
  if (world.screen === 'title') drawTitle(ctx, world);
  else if (world.screen === 'paused') drawPaused(ctx, world);
  else if (world.screen === 'over') drawGameOver(ctx, world);
  if (world.screen === 'play' && world.selected.kind === 'water') drawWateringCan(ctx, world);
  if (world.weather === 'rain' && world.screen === 'play') drawRain(ctx, world);
}

// --- Sky, hills, fence ------------------------------------------------------
function drawSky(ctx, world) {
  const season = SEASONS[seasonOf(world.day)];
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, season.skyTop);
  g.addColorStop(0.55, season.skyBottom);
  g.addColorStop(0.551, season.grass);
  g.addColorStop(1, season.grass);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // Sun
  const sunX = 1180, sunY = 92;
  ctx.fillStyle = '#ffd94a';
  ctx.beginPath(); ctx.arc(sunX, sunY, 26, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,217,74,0.25)';
  ctx.beginPath(); ctx.arc(sunX, sunY, 40, 0, Math.PI * 2); ctx.fill();
  // Drifting clouds
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const [cx, cy, s] of [[220, 70, 1], [640, 46, 0.7], [950, 78, 0.85]]) {
    const ox = ((world.time * 6 + cx) % 1400) - 60;
    ctx.beginPath();
    ctx.ellipse(ox, cy, 46 * s, 15 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(ox + 30 * s, cy + 5 * s, 34 * s, 12 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Rolling hills
  ctx.fillStyle = season.hill;
  ctx.beginPath();
  ctx.moveTo(0, 400);
  ctx.quadraticCurveTo(320, 330, 640, 392);
  ctx.quadraticCurveTo(960, 450, 1280, 380);
  ctx.lineTo(1280, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fill();
}

function drawGardenBackdrop(ctx, world) {
  // Wooden fence behind the beds
  ctx.fillStyle = '#8a6a42';
  ctx.fillRect(GARDEN.x - 14, GARDEN.y - 26, GARDEN.cols * (GARDEN.w + GARDEN.gapX) - GARDEN.gapX + 28, 10);
  ctx.fillStyle = '#a87f52';
  for (let i = 0; i <= 4; i++) {
    const x = GARDEN.x - 14 + i * ((GARDEN.cols * (GARDEN.w + GARDEN.gapX) - GARDEN.gapX + 28) / 4);
    ctx.fillRect(x - 5, GARDEN.y - 34, 10, 40);
  }
  // Beds
  for (let i = 0; i < 12; i++) drawPlot(ctx, world, i);
}

function soilColor(moisture) {
  // dry #b0825a -> wet #7a5230
  const t = moisture / 100;
  const r = Math.round(176 + (122 - 176) * t);
  const g = Math.round(130 + (82 - 130) * t);
  const b = Math.round(90 + (48 - 90) * t);
  return `rgb(${r},${g},${b})`;
}

function drawPlot(ctx, world, i) {
  const plot = world.plots[i];
  const r = plotRect(i);
  // Soil
  rr(ctx, r.x, r.y, r.w, r.h, 14);
  ctx.fillStyle = soilColor(plot.moisture);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = UI.soilEdge;
  ctx.stroke();
  // Furrows
  ctx.strokeStyle = 'rgba(0,0,0,0.12)';
  ctx.lineWidth = 2;
  for (let f = 1; f <= 3; f++) {
    const y = r.y + (r.h / 4) * f;
    ctx.beginPath(); ctx.moveTo(r.x + 12, y); ctx.lineTo(r.x + r.w - 12, y); ctx.stroke();
  }
  // Moisture bar
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(r.x + 12, r.y + r.h - 16, r.w - 24, 6);
  ctx.fillStyle = plot.moisture >= MOISTURE_NEED ? '#5aa7e8' : '#e8a13a';
  ctx.fillRect(r.x + 12, r.y + r.h - 16, (r.w - 24) * (plot.moisture / 100), 6);
  if (plot.moisture < 25 && plot.crop && !plot.wilted) {
    text(ctx, 'DRY', r.x + r.w - 12, r.y + 20, 13, '#ffe08a', 'right', true);
  }
  if (plot.wilted && plot.crop) {
    drawWilted(ctx, r);
    text(ctx, 'WILTED', r.x + r.w / 2, r.y + 24, 13, '#ffd2c4', 'center', true);
  } else if (plot.crop) {
    drawPlant(ctx, world, i, r);
  } else {
    text(ctx, 'empty bed', r.x + r.w / 2, r.y + r.h / 2 + 5, 14, 'rgba(255,255,255,0.45)', 'center');
  }
  if (plot.pest) drawPest(ctx, world, r);
  if (isRipe(plot) && !plot.wilted) {
    const bob = Math.sin(world.time * 4 + i) * 3;
    ctx.save();
    ctx.strokeStyle = '#ffd94a';
    ctx.lineWidth = 3;
    ctx.shadowColor = '#ffd94a';
    ctx.shadowBlur = 12;
    rr(ctx, r.x + 3, r.y + 3, r.w - 6, r.h - 6, 12);
    ctx.stroke();
    ctx.restore();
    text(ctx, 'READY!', r.x + r.w / 2, r.y + 22 + bob, 14, '#ffe08a', 'center', true);
  }
}

function drawWilted(ctx, r) {
  const cx = r.x + r.w / 2;
  const base = r.y + r.h - 30;
  ctx.strokeStyle = '#8a7a5a';
  ctx.lineWidth = 4;
  for (const [dx, lean] of [[-28, -0.5], [0, 0.15], [28, 0.5]]) {
    ctx.beginPath();
    ctx.moveTo(cx + dx, base);
    ctx.quadraticCurveTo(cx + dx + lean * 30, base - 30, cx + dx + lean * 55, base - 42);
    ctx.stroke();
  }
  ctx.fillStyle = '#9a8a68';
  ctx.beginPath(); ctx.ellipse(cx - 24, base - 44, 12, 5, -0.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(cx + 4, base - 40, 12, 5, 0.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(cx + 30, base - 44, 12, 5, 0.5, 0, Math.PI * 2); ctx.fill();
}

function drawPest(ctx, world, r) {
  const cx = r.x + r.w / 2 + Math.sin(world.time * 9) * 6;
  const cy = r.y + 52 + Math.cos(world.time * 7) * 3;
  ctx.fillStyle = '#2e2a26';
  ctx.beginPath(); ctx.ellipse(cx, cy, 13, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#2e2a26';
  ctx.lineWidth = 2;
  for (const s of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(cx + s * 6, cy - 8); ctx.lineTo(cx + s * 12, cy - 16); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + s * 12, cy + 2); ctx.lineTo(cx + s * 20, cy + 6); ctx.stroke();
  }
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(cx - 4, cy - 2, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + 4, cy - 2, 2.5, 0, Math.PI * 2); ctx.fill();
  // "!" bubble
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(cx + 22, cy - 26, 11, 0, Math.PI * 2); ctx.fill();
  text(ctx, '!', cx + 22, cy - 21, 15, '#d84a35', 'center', true);
}

// --- Plants -----------------------------------------------------------------
function drawPlant(ctx, world, i, r) {
  const plot = world.plots[i];
  const crop = CROPS[plot.crop];
  const stage = stageOf(plot);
  const sway = Math.sin(world.time * 1.8 + i * 1.3) * 0.04;
  const cx = r.x + r.w / 2;
  const base = r.y + r.h - 28;
  ctx.save();
  ctx.translate(cx, base);
  ctx.rotate(sway);
  if (stage === 0) {
    // Seed mound
    ctx.fillStyle = '#6b4423';
    ctx.beginPath(); ctx.ellipse(0, 0, 26, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8dcc0';
    ctx.beginPath(); ctx.arc(-8, -4, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(7, -3, 3, 0, Math.PI * 2); ctx.fill();
  } else {
    const scale = stage === 1 ? 0.45 : stage === 2 ? 0.7 : stage === 3 ? 0.9 : 1;
    ctx.scale(scale, scale);
    drawCropPlant(ctx, plot.crop, stage, crop);
  }
  ctx.restore();
}

function drawCropPlant(ctx, key, stage, crop) {
  const leaf = crop.leaf;
  if (key === 'radish') {
    // Leaves fan out; ripe roots shoulder out of the soil.
    ctx.strokeStyle = leaf; ctx.lineWidth = 5;
    for (const a of [-0.7, -0.25, 0.25, 0.7]) {
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(a * 30, -28, a * 42, -46); ctx.stroke();
    }
    for (const a of [-0.7, -0.25, 0.25, 0.7]) leafAt(ctx, a * 42, -48, 16, a, leaf);
    if (stage >= 3) {
      ctx.fillStyle = '#e2543e';
      ctx.beginPath(); ctx.ellipse(-14, -2, 11, 9, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(12, -2, 11, 9, 0, 0, Math.PI * 2); ctx.fill();
      if (stage === 4) {
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.ellipse(-14, -6, 6, 3, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(12, -6, 6, 3, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
  } else if (key === 'tomato') {
    // Bushy plant; green fruit ripens red.
    ctx.strokeStyle = '#3a6b2f'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(6, -30, 0, -58); ctx.stroke();
    for (const [x, y, a] of [[-26, -26, -0.9], [26, -30, 0.9], [-14, -48, -0.5], [16, -50, 0.5]]) {
      leafAt(ctx, x, y, 18, a, leaf);
    }
    const fruitColor = stage === 4 ? '#e23b2e' : stage === 3 ? '#c96a3a' : '#7fae4a';
    const fruits = stage === 1 ? [] : stage === 2 ? [[-12, -34]] : [[-16, -30], [14, -38], [0, -18]];
    for (const [fx, fy] of fruits) {
      ctx.fillStyle = fruitColor;
      ctx.beginPath(); ctx.arc(fx, fy, stage === 4 ? 11 : 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath(); ctx.arc(fx - 3, fy - 3, 3, 0, Math.PI * 2); ctx.fill();
    }
  } else {
    // Pumpkin: broad leaves, a big round fruit when ripe.
    ctx.strokeStyle = '#3a6b2f'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-8, -24, -4, -44); ctx.stroke();
    for (const [x, y, a] of [[-34, -16, -1.0], [32, -20, 1.0], [-18, -40, -0.6], [20, -42, 0.6]]) {
      leafAt(ctx, x, y, 22, a, leaf);
    }
    if (stage >= 3) {
      const pr = stage === 4 ? 24 : 13;
      ctx.fillStyle = stage === 4 ? '#ef7d1a' : '#8fae4a';
      ctx.beginPath(); ctx.ellipse(0, -12, pr, pr * 0.85, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 2;
      for (const dx of [-pr * 0.45, 0, pr * 0.45]) {
        ctx.beginPath(); ctx.ellipse(dx, -12, 3, pr * 0.8, 0, 0, Math.PI * 2); ctx.stroke();
      }
      if (stage === 4) {
        ctx.fillStyle = 'rgba(255,255,255,0.3)';
        ctx.beginPath(); ctx.ellipse(-8, -22, 6, 4, -0.4, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
}

function leafAt(ctx, x, y, len, ang, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.3, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// --- Top bar: title, coins, season calendar, goal --------------------------
function drawTopBar(ctx, world) {
  ctx.fillStyle = 'rgba(74,50,32,0.92)';
  ctx.fillRect(0, 0, W, TOP_H);
  // Title with a leaf mark
  leaf(ctx, 30, 34, 26, -0.5, '#7ec850');
  leaf(ctx, 40, 30, 22, 0.6, '#5da83e');
  text(ctx, 'HARVEST HOLLOW', 56, 39, 26, '#fff3d6', 'left', true);
  // Coins
  ctx.fillStyle = '#ffd94a';
  ctx.beginPath(); ctx.arc(330, 30, 13, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, '$', 330, 35, 15, '#8a6d00', 'center', true);
  text(ctx, `${world.coins}`, 350, 38, 24, '#fff3d6', 'left', true);
  // Season calendar: four season cells with day dots
  const calX = 480, cellW = 96, gap = 6;
  SEASONS.forEach((s, si) => {
    const x = calX + si * (cellW + gap);
    const current = seasonOf(world.day) === si;
    rr(ctx, x, 10, cellW, 40, 8);
    ctx.fillStyle = current ? s.color : 'rgba(255,255,255,0.14)';
    ctx.fill();
    if (current) { ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke(); }
    text(ctx, s.name, x + cellW / 2, 26, 13, current ? '#3a2410' : '#e8dcc0', 'center', true);
    for (let d = 0; d < DAYS_PER_SEASON; d++) {
      const dx = x + 14 + d * 13;
      ctx.fillStyle = current && d < dayInSeason(world.day) ? '#fff' : 'rgba(255,255,255,0.35)';
      ctx.beginPath(); ctx.arc(dx, 39, 4, 0, Math.PI * 2); ctx.fill();
    }
  });
  // Goal progress
  text(ctx, `GOAL $${GOAL_COINS}`, 920, 24, 13, '#e8dcc0', 'left', true);
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  rr(ctx, 920, 30, 190, 12, 6); ctx.fill();
  ctx.fillStyle = '#7ec850';
  rr(ctx, 920, 30, 190 * Math.min(1, world.earned / GOAL_COINS), 12, 6); ctx.fill();
  text(ctx, `Day ${Math.min(world.day, TOTAL_DAYS)} / ${TOTAL_DAYS}`, 920, 58, 12, '#cbb98f', 'left');
  // Pause / mute buttons
  for (const [r, label] of [[pauseRect(), 'II'], [muteRect(), world.muted ? 'X' : 'S']]) {
    rr(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fill();
    text(ctx, label, r.x + r.w / 2, r.y + 22, 14, '#fff3d6', 'center', true);
  }
}

// --- Left panel: seed shop + tools ------------------------------------------
function drawLeftPanel(ctx, world) {
  panel(ctx, 4, TOP_H + 8, LEFT_W - 8, BOTTOM_Y - TOP_H - 16);
  text(ctx, 'SEED SHOP', 20, 92, 14, UI.softInk, 'left', true);
  CROP_KEYS.forEach((key, idx) => {
    const crop = CROPS[key];
    const c = seedCardRect(idx);
    const selected = world.selected.kind === 'seed' && world.selected.crop === key;
    rr(ctx, c.x, c.y, c.w, c.h, 10);
    ctx.fillStyle = selected ? '#e2f3d8' : '#fff';
    ctx.fill();
    ctx.lineWidth = selected ? 3 : 1.5;
    ctx.strokeStyle = selected ? UI.green : UI.panelEdge;
    ctx.stroke();
    // Crop swatch: a mini plant
    ctx.save();
    ctx.translate(c.x + 26, c.y + 58);
    ctx.scale(0.55, 0.55);
    drawCropPlant(ctx, key, 4, crop);
    ctx.restore();
    text(ctx, crop.name, c.x + 52, c.y + 26, 17, UI.ink, 'left', true);
    text(ctx, crop.desc, c.x + 52, c.y + 44, 11, UI.softInk, 'left');
    text(ctx, `${crop.days}d  ·  sells $${priceOf(key, world.day)}`, c.x + 52, c.y + 62, 12, UI.ink, 'left');
    text(ctx, `x${world.seeds[key]}`, c.x + 52, c.y + 82, 15, UI.greenDark, 'left', true);
    const b = seedBuyRect(idx);
    rr(ctx, b.x, b.y, b.w, b.h, 6);
    ctx.fillStyle = world.coins >= crop.seed ? UI.gold : '#c9b896';
    ctx.fill();
    text(ctx, `BUY $${crop.seed}`, b.x + b.w / 2, b.y + 18, 11, '#fff', 'center', true);
    if (selected) text(ctx, 'SELECTED', c.x + c.w - 8, c.y + 18, 10, UI.greenDark, 'right', true);
  });
  text(ctx, 'TOOLS', 20, 436, 14, UI.softInk, 'left', true);
  drawToolButton(ctx, world, 'water', 'Watering Can', `Tank ${world.tank}% — W`);
  drawToolButton(ctx, world, 'shovel', 'Shovel', 'Clear a bed — X');
  // Tank meter
  const tx = 12, ty = 560;
  text(ctx, 'WATER TANK', tx + 4, ty, 11, UI.softInk, 'left', true);
  ctx.fillStyle = '#e5d9bd';
  rr(ctx, tx, ty + 8, 188, 14, 7); ctx.fill();
  ctx.fillStyle = '#5aa7e8';
  rr(ctx, tx, ty + 8, 188 * (world.tank / 100), 14, 7); ctx.fill();
  droplet(ctx, tx + 188 * (world.tank / 100), ty + 15, 7);
  wrapText(ctx, 'Refills every morning. Rain waters free.', 184, 11).forEach((line, li) => {
    text(ctx, line, tx + 4, ty + 42 + li * 16, 11, UI.softInk, 'left');
  });
}

function drawToolButton(ctx, world, kind, label, sub) {
  const r = toolRect(kind);
  const selected = world.selected.kind === kind;
  rr(ctx, r.x, r.y, r.w, r.h, 10);
  ctx.fillStyle = selected ? '#dcefe0' : '#fff';
  ctx.fill();
  ctx.lineWidth = selected ? 3 : 1.5;
  ctx.strokeStyle = selected ? UI.green : UI.panelEdge;
  ctx.stroke();
  if (kind === 'water') drawCanIcon(ctx, r.x + 26, r.y + 23, 1);
  else {
    ctx.strokeStyle = '#8a6a42'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(r.x + 18, r.y + 36); ctx.lineTo(r.x + 30, r.y + 12); ctx.stroke();
    ctx.fillStyle = '#a8a8a8';
    ctx.beginPath(); ctx.ellipse(r.x + 32, r.y + 12, 7, 9, 0.5, 0, Math.PI * 2); ctx.fill();
  }
  text(ctx, label, r.x + 48, r.y + 21, 15, UI.ink, 'left', true);
  text(ctx, sub, r.x + 48, r.y + 38, 11, UI.softInk, 'left');
}

function drawCanIcon(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#3a7bd5';
  rr(ctx, -12, -8, 22, 16, 4); ctx.fill();
  ctx.strokeStyle = '#2a5da8'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(10, -2); ctx.lineTo(20, -10); ctx.stroke();
  ctx.fillStyle = '#5aa7e8';
  ctx.beginPath(); ctx.arc(21, -11, 4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// --- Right panel: basket, season bonus, weather, log -------------------------
function drawRightPanel(ctx, world) {
  panel(ctx, RIGHT_X, TOP_H + 8, W - RIGHT_X - 4, BOTTOM_Y - TOP_H - 16);
  const x = RIGHT_X + 14;
  text(ctx, 'HARVEST BASKET', x, 92, 14, UI.softInk, 'left', true);
  CROP_KEYS.forEach((key, idx) => {
    const y = 104 + idx * 30;
    const crop = CROPS[key];
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.arc(x + 10, y + 8, 8, 0, Math.PI * 2); ctx.fill();
    text(ctx, crop.name, x + 26, y + 13, 14, UI.ink, 'left');
    text(ctx, `x${world.harvested[key]}`, x + 150, y + 13, 14, UI.greenDark, 'right', true);
  });
  text(ctx, `Earned $${world.earned} of $${GOAL_COINS}`, x, 214, 13, UI.ink, 'left', true);
  ctx.fillStyle = '#e5d9bd';
  rr(ctx, x, 222, 180, 10, 5); ctx.fill();
  ctx.fillStyle = '#7ec850';
  rr(ctx, x, 222, 180 * Math.min(1, world.earned / GOAL_COINS), 10, 5); ctx.fill();
  // Season bonus
  const season = SEASONS[seasonOf(world.day)];
  const fav = CROP_KEYS.find((k) => CROPS[k].favSeason === seasonOf(world.day));
  panel(ctx, x - 4, 252, 188, 96);
  text(ctx, `${season.name.toUpperCase()} BONUS`, x + 6, 276, 12, season.color === '#7fa8d8' ? '#3a6a9a' : '#8a5a00', 'left', true);
  if (seasonOf(world.day) === 3) {
    text(ctx, 'Winter: slow growth,', x + 6, 298, 13, UI.ink, 'left');
    text(ctx, 'but every crop sells', x + 6, 316, 13, UI.ink, 'left');
    text(ctx, 'for 1.5x.', x + 6, 334, 13, UI.ink, 'left');
  } else {
    text(ctx, `${CROPS[fav].name} sells double`, x + 6, 298, 13, UI.ink, 'left');
    text(ctx, `this season ($${priceOf(fav, world.day)}).`, x + 6, 316, 13, UI.ink, 'left');
    text(ctx, 'Plant it now!', x + 6, 334, 13, UI.greenDark, 'left', true);
  }
  // Weather (wrapped: the rainy-day suffix is long for this panel)
  text(ctx, 'WEATHER', x, 384, 12, UI.softInk, 'left', true);
  const wIcon = world.weather === 'rain' ? 'Rain' : world.weather === 'cloudy' ? 'Cloudy' : 'Sunny';
  const wText = `Today: ${wIcon}${world.weather === 'rain' ? ' — free watering!' : ''}`;
  wrapText(ctx, wText, 190, 13).slice(0, 2).forEach((line, li) => {
    text(ctx, line, x, 404 + li * 18, 13, UI.ink, 'left');
  });
  // Garden log (wrapped: the welcome line is ~2x the panel width)
  text(ctx, 'GARDEN LOG', x, 436, 12, UI.softInk, 'left', true);
  const logLines = [];
  for (const line of world.log.slice(0, 4)) logLines.push(...wrapText(ctx, line, 190, 12));
  logLines.slice(0, 8).forEach((line, li) => {
    text(ctx, line, x, 458 + li * 18, 12, li === 0 ? UI.ink : UI.softInk, 'left');
  });
}

// --- Bottom bar ----------------------------------------------------------------
function drawBottomBar(ctx, world) {
  ctx.fillStyle = 'rgba(74,50,32,0.92)';
  ctx.fillRect(0, BOTTOM_Y, W, H - BOTTOM_Y);
  const hint = hintText(world);
  text(ctx, hint, 24, BOTTOM_Y + 30, 15, '#fff3d6', 'left');
  text(ctx, '1/2/3 seeds · W water · X shovel · SPACE end day · P pause', 24, BOTTOM_Y + 54, 12, '#cbb98f', 'left');
  const b = endDayRect();
  rr(ctx, b.x, b.y, b.w, b.h, 10);
  ctx.fillStyle = '#e8a13a'; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = '#b97d16'; ctx.stroke();
  text(ctx, `END DAY ${Math.min(world.day, TOTAL_DAYS)}  →`, b.x + b.w / 2, b.y + 30, 18, '#fff', 'center', true);
}

function hintText(world) {
  if (world.screen !== 'play') return 'Harvest Hollow — a four-season garden game.';
  const ripe = world.plots.some((p) => isRipe(p));
  if (ripe) return 'Something is ripe — click it to harvest!';
  if (world.plots.some((p) => p.pest)) return 'A pest is eating your crop — click the bug to shoo it!';
  if (world.plots.some((p) => p.crop && p.moisture < 25)) return 'A bed is dry — water it or the crop will wilt.';
  if (world.selected.kind === 'seed') return `Planting ${CROPS[world.selected.crop].name} — click an empty bed.`;
  if (world.selected.kind === 'water') return 'Watering can in hand — click a planted bed to water it.';
  return 'Shovel in hand — click a wilted or unwanted plant to clear it.';
}

// --- Particles, floaters, rain, watering can ----------------------------------
function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFloaters(ctx, world) {
  for (const f of world.floaters) {
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    text(ctx, f.text, f.x, f.y, 20, f.color, 'center', true);
  }
  ctx.globalAlpha = 1;
}

function drawRain(ctx, world) {
  ctx.strokeStyle = 'rgba(120,160,220,0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 40; i++) {
    const x = ((i * 137 + world.time * 320) % 1300) - 10;
    const y = ((i * 89 + world.time * 520) % 700);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 8, y + 22); ctx.stroke();
  }
}

function drawWateringCan(ctx, world) {
  const mx = world.mouse.x, my = world.mouse.y;
  if (mx < GARDEN.x - 20 || mx > RIGHT_X || my < TOP_H || my > BOTTOM_Y) return;
  ctx.save();
  ctx.translate(mx, my - 10);
  ctx.rotate(-0.25);
  ctx.fillStyle = '#3a7bd5';
  rr(ctx, -22, -14, 40, 28, 6); ctx.fill();
  ctx.strokeStyle = '#2a5da8'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(18, -4); ctx.lineTo(38, -22); ctx.stroke();
  ctx.fillStyle = '#5aa7e8';
  ctx.beginPath(); ctx.arc(40, -24, 7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // Droplets falling from the spout
  if (world.mouse.down) {
    for (let i = 0; i < 5; i++) {
      const dy = ((world.time * 300 + i * 22) % 60);
      droplet(ctx, mx + 40 - dy * 0.1, my - 30 + dy, 4);
    }
  }
}

// --- Screens -------------------------------------------------------------------
function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(40,28,16,0.45)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 290, 150, 700, 420);
  leaf(ctx, 640, 210, 60, -0.4, '#4e9b47');
  leaf(ctx, 665, 200, 50, 0.7, '#7ec850');
  text(ctx, 'HARVEST HOLLOW', 640, 250, 54, '#4a3220', 'center', true);
  text(ctx, 'A four-season garden game', 640, 284, 22, '#7a5c3e', 'center');
  text(ctx, 'Plant seeds · Water the beds · Harvest before Day 24', 640, 330, 18, '#4a3220', 'center');
  text(ctx, 'Earn $300 to win. Each season pays double for one crop —', 640, 360, 16, '#7a5c3e', 'center');
  text(ctx, 'and winter pays a premium on everything. Watch for pests!', 640, 384, 16, '#7a5c3e', 'center');
  text(ctx, 'Mouse to plant, water and harvest  ·  1/2/3 seeds  ·  SPACE ends the day', 640, 428, 15, '#4a3220', 'center');
  const pulse = 0.75 + Math.sin(world.time * 3) * 0.25;
  ctx.globalAlpha = pulse;
  text(ctx, 'CLICK OR PRESS ENTER TO START', 640, 500, 22, '#35702f', 'center', true);
  ctx.globalAlpha = 1;
  text(ctx, 'Best harvest this session: $' + world.earned, 640, 540, 14, '#7a5c3e', 'center');
}

function drawPaused(ctx, world) {
  ctx.fillStyle = 'rgba(40,28,16,0.55)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 440, 280, 400, 160);
  text(ctx, 'PAUSED', 640, 350, 40, '#4a3220', 'center', true);
  text(ctx, 'Press P or click to keep gardening', 640, 392, 16, '#7a5c3e', 'center');
}

function drawGameOver(ctx, world) {
  ctx.fillStyle = 'rgba(40,28,16,0.5)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 340, 130, 600, 460);
  const res = world.result;
  text(ctx, res.win ? 'GOLDEN HARVEST!' : 'SEASON OVER', 640, 200, 44, res.win ? '#b8860b' : '#4a3220', 'center', true);
  text(ctx, res.win ? `You earned $${res.earned} — the $${GOAL_COINS} goal is beaten!` : `You earned $${res.earned} of the $${GOAL_COINS} goal.`, 640, 240, 18, '#7a5c3e', 'center');
  const rows = [
    ['Radishes harvested', res.harvested.radish],
    ['Tomatoes harvested', res.harvested.tomato],
    ['Pumpkins harvested', res.harvested.pumpkin],
    ['Days gardened', res.days],
    ['Coins in hand', `$${res.coins}`],
  ];
  rows.forEach(([label, val], i) => {
    const y = 290 + i * 34;
    text(ctx, label, 420, y, 17, '#4a3220', 'left');
    text(ctx, String(val), 860, y, 17, '#35702f', 'right', true);
  });
  const pulse = 0.75 + Math.sin(world.time * 3) * 0.25;
  ctx.globalAlpha = pulse;
  text(ctx, 'PRESS ENTER TO PLAY AGAIN', 640, 540, 20, '#35702f', 'center', true);
  ctx.globalAlpha = 1;
}
