// HARVEST HOLLOW — deterministic screenshot scenes. One job: stage a fixed,
// good-looking world state for each ?shot= name so the parent can re-shoot
// the exact same frame. No gameplay here, only staged state.

import { CROPS, GROWTH_PER_DAY, plotRect } from './config.js';
import { createWorld } from './world.js';

function setPlot(world, i, crop, frac, moisture, opts = {}) {
  const plot = world.plots[i];
  plot.crop = crop;
  plot.points = crop ? frac * CROPS[crop].days * GROWTH_PER_DAY : 0;
  plot.moisture = moisture;
  plot.dryDays = 0;
  plot.pest = !!opts.pest;
  plot.pestDays = opts.pest ? 1 : 0;
  plot.wilted = !!opts.wilted;
  plot.justWatered = opts.watered ? 1 : 0;
}

function baseWorld(seed, day, coins, earned) {
  const world = createWorld(seed);
  world.day = day;
  world.coins = coins;
  world.earned = earned;
  world.screen = 'play';
  world.time = 1.6; // fixed so sway, clouds and bobbing freeze identically
  return world;
}

function stageStart(world) {
  // A lush garden behind the title panel.
  setPlot(world, 0, 'radish', 0.5, 80);
  setPlot(world, 1, 'tomato', 0.8, 70);
  setPlot(world, 2, 'pumpkin', 1, 90);
  setPlot(world, 3, 'radish', 0.2, 60);
  setPlot(world, 4, 'tomato', 0.5, 75);
  setPlot(world, 5, 'pumpkin', 0.6, 65);
  setPlot(world, 6, 'radish', 1, 85);
  setPlot(world, 7, 'tomato', 1, 80);
  setPlot(world, 8, 'pumpkin', 0.3, 70);
  setPlot(world, 9, 'radish', 0.8, 75);
  setPlot(world, 10, 'tomato', 0.3, 60);
  setPlot(world, 11, 'pumpkin', 0.9, 85);
  world.screen = 'title';
}

function stageGarden(world) {
  // Day 9, Summer: every growth stage on show, one pest, one dry bed.
  world.day = 9;
  world.coins = 148;
  world.earned = 210;
  world.seeds = { radish: 2, tomato: 1, pumpkin: 0 };
  world.harvested = { radish: 5, tomato: 3, pumpkin: 1 };
  world.tank = 80;
  setPlot(world, 0, 'pumpkin', 1, 90);      // ripe pumpkin
  setPlot(world, 1, 'tomato', 0.75, 70);    // grown tomato
  setPlot(world, 2, 'radish', 1, 85);       // ripe radish
  setPlot(world, 3, 'tomato', 0.15, 60);    // sprout
  setPlot(world, 4, 'radish', 0.5, 20);     // thirsty radish
  setPlot(world, 5, 'pumpkin', 0.45, 65);   // young pumpkin
  setPlot(world, 6, 'tomato', 1, 80);       // ripe tomato
  setPlot(world, 7, null, 0, 90);           // empty watered bed
  setPlot(world, 8, 'radish', 0.7, 70);
  setPlot(world, 9, 'pumpkin', 0.2, 60);
  setPlot(world, 10, 'tomato', 0.5, 75, { pest: true }); // pest!
  setPlot(world, 11, 'radish', 1, 85);      // ripe radish
  world.selected = { kind: 'seed', crop: 'tomato' };
}

function stageWater(world) {
  // Day 6, Spring: the watering can in hand, mid-pour over a thirsty bed.
  world.day = 6;
  world.coins = 86;
  world.earned = 92;
  world.seeds = { radish: 3, tomato: 2, pumpkin: 1 };
  world.harvested = { radish: 2, tomato: 1, pumpkin: 0 };
  world.tank = 60;
  world.weather = 'sunny';
  setPlot(world, 0, 'radish', 0.6, 70);
  setPlot(world, 1, 'tomato', 0.4, 65);
  setPlot(world, 2, 'pumpkin', 0.3, 60);
  setPlot(world, 3, 'radish', 0.2, 55);
  setPlot(world, 4, 'tomato', 0.55, 30);
  setPlot(world, 5, 'tomato', 0.5, 100, { watered: true }); // being watered
  setPlot(world, 6, 'radish', 0.8, 75);
  setPlot(world, 7, 'pumpkin', 0.6, 70);
  setPlot(world, 8, 'tomato', 0.55, 60);   // young tomato, clearly visible
  setPlot(world, 9, 'radish', 0.45, 65);
  setPlot(world, 10, 'pumpkin', 0.5, 55);   // young pumpkin, clearly visible
  setPlot(world, 11, 'radish', 0.65, 70);
  world.selected = { kind: 'water' };
  const r = plotRect(5);
  world.mouse = { x: r.x + r.w / 2, y: r.y + r.h / 2, down: true };
  // Frozen droplets mid-air under the can's spout.
  for (let i = 0; i < 8; i++) {
    world.particles.push({
      x: r.x + r.w / 2 + 34 + i * 3, y: r.y + 18 + i * 9,
      vx: 0, vy: 40, life: 1, maxLife: 1, color: '#6db9f2', size: 4, kind: 'water',
    });
  }
}

function stageHarvest(world) {
  // Day 15, Autumn: ripe pumpkins and tomatoes everywhere, basket full.
  world.day = 15;
  world.coins = 296;
  world.earned = 268;
  world.seeds = { radish: 1, tomato: 2, pumpkin: 0 };
  world.harvested = { radish: 12, tomato: 8, pumpkin: 4 };
  world.tank = 100;
  setPlot(world, 0, 'pumpkin', 1, 80);   // ripe
  setPlot(world, 1, 'tomato', 1, 85);    // ripe
  setPlot(world, 2, 'radish', 0.6, 70);
  setPlot(world, 3, 'pumpkin', 1, 90);   // ripe
  setPlot(world, 4, 'tomato', 0.7, 65);
  setPlot(world, 5, 'pumpkin', 0.5, 60);
  setPlot(world, 6, 'tomato', 1, 80);    // ripe
  setPlot(world, 7, 'radish', 1, 85);    // ripe
  setPlot(world, 8, 'pumpkin', 0.85, 75);
  setPlot(world, 9, 'tomato', 0.35, 60);
  setPlot(world, 10, 'radish', 0.3, 55);
  setPlot(world, 11, 'pumpkin', 1, 85);  // ripe
  // +$80 floater rides low in the bed: READY! sits at the top (y+22) and
  // the ripe pumpkin fills the middle, so the floater's baseline sits at
  // y+58, clear of both.
  world.floaters.push({
    x: plotRect(0).x + plotRect(0).w / 2, y: plotRect(0).y + 58,
    text: '+$80', color: '#e8a13a', life: 1.4, maxLife: 1.4,
  });
  world.selected = { kind: 'seed', crop: 'pumpkin' };
}

export function stageShot(name, seed) {
  const world = baseWorld(seed, 1, 30, 0);
  if (name === 'start') stageStart(world);
  else if (name === 'garden') stageGarden(world);
  else if (name === 'water') stageWater(world);
  else if (name === 'harvest') stageHarvest(world);
  else stageGarden(world);
  return world;
}

export const SHOT_NAMES = ['start', 'garden', 'water', 'harvest'];
