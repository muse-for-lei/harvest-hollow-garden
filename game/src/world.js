// HARVEST HOLLOW — simulation. One job: the garden's rules. Planting,
// watering, growth, moisture, pests, wilting, seasons, days and scoring.
// It knows nothing about drawing or input; render.js and input.js call in.

import {
  CROPS, CROP_KEYS, SEASONS, DAYS_PER_SEASON, TOTAL_DAYS, GOAL_COINS,
  GROWTH_PER_DAY, GROWTH_PER_DAY_WINTER, MOISTURE_DECAY, MOISTURE_NEED,
  WATER_COST, TANK_MAX, DRY_LIMIT, PEST_EAT, PEST_KILL_DAYS,
  START_COINS, START_SEEDS, WINTER_PRICE_BONUS,
} from './config.js';
import { makeRng } from './random.js';

export function seasonOf(day) {
  return Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

// Coins a crop sells for on a given day: double in its favourite season,
// winter pays a premium on everything.
export function priceOf(cropKey, day) {
  const crop = CROPS[cropKey];
  const season = seasonOf(day);
  let price = crop.price;
  if (season === crop.favSeason) price *= 2;
  if (season === 3) price = Math.round(price * WINTER_PRICE_BONUS);
  return price;
}

export function emptyPlot() {
  return { crop: null, points: 0, moisture: 50, dryDays: 0, pest: false, pestDays: 0, wilted: false, justWatered: 0 };
}

export function createWorld(seed) {
  const rng = makeRng(seed);
  const world = {
    seed,
    rng,
    screen: 'title', // title | play | paused | over
    day: 1,
    coins: START_COINS,
    earned: 0,
    seeds: { ...START_SEEDS },
    harvested: { radish: 0, tomato: 0, pumpkin: 0 },
    plots: Array.from({ length: 12 }, () => emptyPlot()),
    tank: TANK_MAX,
    weather: 'sunny', // sunny | rain | cloudy
    forecast: 'sunny',
    selected: { kind: 'seed', crop: 'radish' },
    log: [],
    particles: [],
    floaters: [], // {x,y,text,color,life}
    stats: { planted: 0, watered: 0, harvested: 0, pestsShooed: 0, daysPlayed: 0 },
    result: null, // {win, coins, harvested, days}
    time: 0,
    shooFlash: 0,
    mouse: { x: 640, y: 360, down: false },
    muted: false,
    onRestart: null,
  };
  say(world, 'Welcome to Harvest Hollow! Plant seeds, water them, harvest by Day 24.');
  return world;
}

export function say(world, text) {
  world.log.unshift(text);
  if (world.log.length > 4) world.log.pop();
}

export function stageOf(plot) {
  if (!plot.crop) return -1;
  const crop = CROPS[plot.crop];
  const frac = plot.points / (crop.days * GROWTH_PER_DAY);
  if (frac <= 0) return 0; // seed mound
  if (frac < 0.34) return 1; // sprout
  if (frac < 0.67) return 2; // young plant
  if (frac < 1) return 3; // grown, almost ripe
  return 4; // ripe, ready to harvest
}

export function isRipe(plot) {
  return !!plot.crop && stageOf(plot) === 4;
}

export function growthFrac(plot) {
  if (!plot.crop) return 0;
  const crop = CROPS[plot.crop];
  return Math.min(1, plot.points / (crop.days * GROWTH_PER_DAY));
}

// --- Player actions. Each returns true when it did something. ------------

export function plantAt(world, i) {
  const plot = world.plots[i];
  const sel = world.selected;
  if (sel.kind !== 'seed') return false;
  if (plot.crop || plot.wilted) return false;
  if (world.seeds[sel.crop] <= 0) {
    say(world, `No ${CROPS[sel.crop].name} seeds left — buy more in the seed shop.`);
    return false;
  }
  plot.crop = sel.crop;
  plot.points = 0;
  plot.dryDays = 0;
  plot.pest = false;
  world.seeds[sel.crop] -= 1;
  world.stats.planted += 1;
  burst(world, plot, 'sprout');
  say(world, `Planted ${CROPS[sel.crop].name}. Keep its soil damp to grow.`);
  return true;
}

export function waterAt(world, i) {
  const plot = world.plots[i];
  if (!plot.crop || plot.wilted) return false;
  if (world.tank < WATER_COST) {
    say(world, 'The watering can is empty — it refills every morning.');
    return false;
  }
  if (plot.moisture >= 100) {
    say(world, 'That soil is already soaked.');
    return false;
  }
  plot.moisture = 100;
  plot.justWatered = 1;
  world.tank -= WATER_COST;
  world.stats.watered += 1;
  burst(world, plot, 'water');
  return true;
}

export function harvestAt(world, i) {
  const plot = world.plots[i];
  if (!isRipe(plot) || plot.wilted) return false;
  const price = priceOf(plot.crop, world.day);
  world.coins += price;
  world.earned += price;
  world.harvested[plot.crop] += 1;
  world.stats.harvested += 1;
  const cx = plotCenterX(i);
  floatText(world, cx, plotTopY(i) + 10, `+$${price}`, '#e8a13a');
  burst(world, plot, 'harvest');
  say(world, `Harvested ${CROPS[plot.crop].name} for $${price}.`);
  world.plots[i] = emptyPlot();
  world.plots[i].moisture = 60;
  return true;
}

export function shovelAt(world, i) {
  const plot = world.plots[i];
  if (!plot.wilted && !plot.crop) return false;
  if (isRipe(plot)) return false; // ripe crops are harvested, never shovelled
  const hadCrop = !!plot.crop;
  world.plots[i] = emptyPlot();
  say(world, hadCrop ? 'Cleared the bed.' : 'Cleared the wilted plant.');
  return true;
}

export function shooPest(world, i) {
  const plot = world.plots[i];
  if (!plot.pest) return false;
  plot.pest = false;
  plot.pestDays = 0;
  world.stats.pestsShooed += 1;
  world.shooFlash = 0.6;
  burst(world, plot, 'shoo');
  say(world, 'Shooed the pest away! Check your beds every morning.');
  return true;
}

export function buySeed(world, cropKey) {
  const crop = CROPS[cropKey];
  if (world.coins < crop.seed) {
    say(world, `Not enough coins for ${crop.name} seeds ($${crop.seed}).`);
    return false;
  }
  world.coins -= crop.seed;
  world.seeds[cropKey] += 1;
  say(world, `Bought 1 ${crop.name} seed for $${crop.seed}.`);
  return true;
}

// --- Day advance -----------------------------------------------------------
// One call = the player ends the day. Growth, moisture, pests, weather and
// seasons all move here; nothing here reads the mouse or the clock.
export function endDay(world) {
  if (world.screen !== 'play') return false;
  const season = seasonOf(world.day);
  const winter = season === 3;
  const rainy = world.weather === 'rain';

  for (const plot of world.plots) {
    if (plot.justWatered > 0) plot.justWatered -= 1;
    if (!plot.crop) {
      plot.moisture = Math.max(0, plot.moisture - 10);
      continue;
    }
    if (plot.wilted) continue;
    // Rain waters every bed for free.
    if (rainy) plot.moisture = Math.min(100, plot.moisture + 50);
    // Pests eat first, then the plant grows if the soil is damp.
    if (plot.pest) {
      plot.pestDays += 1;
      plot.points = Math.max(0, plot.points - PEST_EAT * CROPS[plot.crop].days * GROWTH_PER_DAY);
      if (plot.pestDays >= PEST_KILL_DAYS) {
        say(world, `A pest ate the ${CROPS[plot.crop].name} clean!`);
        Object.assign(plot, emptyPlot());
        continue;
      }
    }
    if (plot.moisture >= MOISTURE_NEED) {
      plot.points += winter ? GROWTH_PER_DAY_WINTER : GROWTH_PER_DAY;
      plot.dryDays = 0;
    } else {
      plot.dryDays += 1;
      if (plot.dryDays >= DRY_LIMIT) {
        plot.wilted = true;
        say(world, `A ${CROPS[plot.crop].name} wilted from thirst — shovel it out.`);
      }
    }
    plot.moisture = Math.max(0, plot.moisture - MOISTURE_DECAY);
  }

  // Tomorrow's weather: rain is common in spring, rare in winter.
  const rainChance = season === 0 ? 0.35 : season === 1 ? 0.2 : season === 2 ? 0.25 : 0.12;
  const roll = world.rng.next();
  world.weather = roll < rainChance ? 'rain' : roll < rainChance + 0.25 ? 'cloudy' : 'sunny';
  world.forecast = world.weather;

  // Pests arrive from Day 4, more often as the season wears on.
  if (world.day >= 4) {
    const chance = Math.min(0.55, 0.12 + world.day * 0.015);
    if (world.rng.chance(chance)) spawnPest(world);
  }

  world.tank = TANK_MAX;
  world.day += 1;
  world.stats.daysPlayed += 1;
  if (world.weather === 'rain') say(world, 'Rain overnight — every bed is damp this morning.');
  else if (world.day <= TOTAL_DAYS) say(world, `Day ${world.day} — ${SEASONS[seasonOf(world.day)].name}.`);

  if (world.day > TOTAL_DAYS) finishGame(world);
  return true;
}

function spawnPest(world) {
  const planted = world.plots.map((p, i) => (p.crop && !p.wilted && !p.pest ? i : -1)).filter((i) => i >= 0);
  if (planted.length === 0) return;
  const i = planted[Math.floor(world.rng.next() * planted.length)];
  world.plots[i].pest = true;
  world.plots[i].pestDays = 0;
  say(world, `A pest landed on your ${CROPS[world.plots[i].crop].name}! Click it to shoo it away.`);
}

function finishGame(world) {
  const win = world.earned >= GOAL_COINS;
  world.result = {
    win,
    coins: world.coins,
    earned: world.earned,
    harvested: { ...world.harvested },
    days: TOTAL_DAYS,
  };
  world.screen = 'over';
  say(world, win ? 'Goal reached — a golden harvest!' : 'The season ended. Try a richer planting plan!');
}

export function startGame(world) {
  const fresh = createWorld(world.seed);
  fresh.screen = 'play';
  return fresh;
}

// --- Particles & floaters (rendered by render.js, stepped by main.js) ------
import { plotRect } from './config.js';

export function plotCenterX(i) { const r = plotRect(i); return r.x + r.w / 2; }
export function plotTopY(i) { return plotRect(i).y; }

function burst(world, plot, kind) {
  const i = world.plots.indexOf(plot);
  const cx = plotCenterX(i);
  const cy = plotTopY(i) + 90;
  const colors = kind === 'water' ? ['#6db9f2', '#3a7bd5', '#a8dcff']
    : kind === 'harvest' ? ['#ffd76a', '#e8a13a', '#fff3c4']
    : kind === 'shoo' ? ['#ff8a7a', '#d84a35'] : ['#8fd07a', '#4e9b47'];
  for (let n = 0; n < 14; n++) {
    world.particles.push({
      x: cx + (world.rng.next() - 0.5) * 70,
      y: cy + (world.rng.next() - 0.5) * 30,
      vx: (world.rng.next() - 0.5) * 60,
      vy: kind === 'water' ? 60 + world.rng.next() * 60 : -30 - world.rng.next() * 70,
      life: 0.7 + world.rng.next() * 0.4,
      maxLife: 1.1,
      color: colors[n % colors.length],
      size: 3 + world.rng.next() * 4,
      kind,
    });
  }
}

function floatText(world, x, y, text, color) {
  world.floaters.push({ x, y, text, color, life: 1.4, maxLife: 1.4 });
}

export function stepParticles(world, dt) {
  for (const p of world.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.kind === 'water') p.vy += 160 * dt;
    else p.vy += 40 * dt;
    p.life -= dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  for (const f of world.floaters) {
    f.y -= 34 * dt;
    f.life -= dt;
  }
  world.floaters = world.floaters.filter((f) => f.life > 0);
  if (world.shooFlash > 0) world.shooFlash -= dt;
}
