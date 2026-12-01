// HARVEST HOLLOW — boot and loop. One job: own the canvas, the clock and the
// screen flow; the world, the renderer and the input do everything else.

import { W, H } from './config.js';
import { createWorld, startGame, stepParticles } from './world.js';
import { draw } from './render.js';
import { attachInput } from './input.js';
import { createSound } from './sound.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || '7');

const canvas = document.getElementById('game');
canvas.width = W;
canvas.height = H;
const ctx = canvas.getContext('2d');

let world = shotName ? stageShot(shotName, seed) : createWorld(seed);
const sound = createSound();

world.onRestart = () => {
  world = startGame(world);
  sound.resume();
};

attachInput(canvas, world, sound);

// Fixed-step loop: the world advances in real time, the drawing follows.
let last = performance.now();
let shotReady = false;

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (world.screen !== 'title' || !shotName) world.time += dt;
  if (shotName) world.time = 1.6; // frozen frame for a reproducible screenshot
  stepParticles(world, dt);
  draw(ctx, world);
  if (shotName && !shotReady) {
    shotReady = true;
    window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

// Screen-reader status line, updated on the big moments.
const status = document.getElementById('status');
setInterval(() => {
  if (!status) return;
  status.textContent = world.screen === 'play'
    ? `Day ${world.day} of 24. ${world.coins} coins. ${world.earned} earned of a 300 goal.`
    : world.screen === 'over'
      ? `Season over. Earned ${world.earned} coins.`
      : 'Harvest Hollow. Press Enter to start.';
}, 1000);
