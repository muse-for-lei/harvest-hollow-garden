// HARVEST HOLLOW — input. One job: turn mouse and keyboard events into
// world actions. It never draws; render.js owns the zones it reads here.

import { CROP_KEYS, plotRect } from './config.js';
import { plantAt, waterAt, harvestAt, shovelAt, shooPest, buySeed, endDay, isRipe } from './world.js';
import {
  seedCardRect, seedBuyRect, toolRect, endDayRect, pauseRect, muteRect, pointIn,
} from './render.js';

export function attachInput(canvas, world, sound) {
  const toGame = (e) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (canvas.width / rect.width),
      y: (e.clientY - rect.top) * (canvas.height / rect.height),
    };
  };

  canvas.addEventListener('mousemove', (e) => {
    const p = toGame(e);
    world.mouse.x = p.x;
    world.mouse.y = p.y;
  });
  canvas.addEventListener('mousedown', (e) => {
    const p = toGame(e);
    world.mouse.x = p.x;
    world.mouse.y = p.y;
    world.mouse.down = true;
  });
  canvas.addEventListener('mouseup', () => { world.mouse.down = false; });
  canvas.addEventListener('click', (e) => {
    const p = toGame(e);
    handleClick(world, p.x, p.y, sound);
  });

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    handleKey(world, e.key, sound);
  });
}

function handleClick(world, x, y, sound) {
  if (world.screen === 'title') {
    world.screen = 'play';
    sound.resume();
    return;
  }
  if (world.screen === 'over') {
    if (typeof world.onRestart === 'function') world.onRestart();
    return;
  }
  if (world.screen === 'paused') {
    world.screen = 'play';
    return;
  }
  // Top-right buttons
  if (pointIn(pauseRect(), x, y)) { world.screen = 'paused'; return; }
  if (pointIn(muteRect(), x, y)) { world.muted = !world.muted; sound.muted = world.muted; return; }
  // End Day
  if (pointIn(endDayRect(), x, y)) {
    if (endDay(world)) sound.day();
    return;
  }
  // Seed shop: buy button first, then card to select
  for (let i = 0; i < CROP_KEYS.length; i++) {
    if (pointIn(seedBuyRect(i), x, y)) {
      if (buySeed(world, CROP_KEYS[i])) sound.coin();
      else sound.error();
      return;
    }
    if (pointIn(seedCardRect(i), x, y)) {
      world.selected = { kind: 'seed', crop: CROP_KEYS[i] };
      sound.click();
      return;
    }
  }
  // Tools
  if (pointIn(toolRect('water'), x, y)) {
    world.selected = { kind: 'water' };
    sound.click();
    return;
  }
  if (pointIn(toolRect('shovel'), x, y)) {
    world.selected = { kind: 'shovel' };
    sound.click();
    return;
  }
  // Garden beds
  for (let i = 0; i < 12; i++) {
    if (pointIn(plotRect(i), x, y)) {
      clickPlot(world, i, sound);
      return;
    }
  }
}

function clickPlot(world, i, sound) {
  const plot = world.plots[i];
  // Pests are always shooed first, whatever tool is in hand.
  if (plot.pest) {
    if (shooPest(world, i)) sound.shoo();
    return;
  }
  // A ripe crop is always harvested on click.
  if (isRipe(plot)) {
    if (harvestAt(world, i)) sound.harvest();
    return;
  }
  const sel = world.selected;
  let ok = false;
  if (sel.kind === 'seed') ok = plantAt(world, i);
  else if (sel.kind === 'water') ok = waterAt(world, i);
  else if (sel.kind === 'shovel') ok = shovelAt(world, i);
  if (ok) {
    if (sel.kind === 'seed') sound.plant();
    else if (sel.kind === 'water') sound.water();
    else sound.shovel();
  } else {
    sound.error();
  }
}

function handleKey(world, key, sound) {
  const k = key.toLowerCase();
  if (world.screen === 'title' && (k === 'enter' || k === ' ')) {
    world.screen = 'play';
    sound.resume();
    return;
  }
  if (world.screen === 'over' && (k === 'enter' || k === ' ')) {
    if (typeof world.onRestart === 'function') world.onRestart();
    return;
  }
  if (k === 'p') {
    if (world.screen === 'play') world.screen = 'paused';
    else if (world.screen === 'paused') world.screen = 'play';
    return;
  }
  if (k === 'm') { world.muted = !world.muted; sound.muted = world.muted; return; }
  if (world.screen !== 'play') return;
  if (k === '1') world.selected = { kind: 'seed', crop: 'radish' };
  else if (k === '2') world.selected = { kind: 'seed', crop: 'tomato' };
  else if (k === '3') world.selected = { kind: 'seed', crop: 'pumpkin' };
  else if (k === 'w') world.selected = { kind: 'water' };
  else if (k === 'x') world.selected = { kind: 'shovel' };
  else if (k === ' ' || k === 'enter') {
    if (endDay(world)) sound.day();
  }
}
