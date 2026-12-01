// HARVEST HOLLOW — tuning, crops, seasons and layout. One job: every number
// the game runs on lives here, so balance changes never touch the simulation.

export const W = 1280;
export const H = 720;

// --- Seasons ---------------------------------------------------------------
export const SEASONS = [
  { name: 'Spring', color: '#ff9ecf', skyTop: '#a8dcff', skyBottom: '#eaf7ff', grass: '#79c94f', hill: '#5da83e', leaf: '#4e9b47' },
  { name: 'Summer', color: '#ffb02e', skyTop: '#5fb8f5', skyBottom: '#d9f1ff', grass: '#58b03a', hill: '#3f8f2c', leaf: '#2f7d33' },
  { name: 'Autumn', color: '#e8710a', skyTop: '#f5b96a', skyBottom: '#ffedca', grass: '#c98a3d', hill: '#a86a28', leaf: '#b3541e' },
  { name: 'Winter', color: '#7fa8d8', skyTop: '#b9cde4', skyBottom: '#eef3f8', grass: '#cdd9c2', hill: '#a9bfa0', leaf: '#7d9b76' },
];
export const DAYS_PER_SEASON = 6;
export const TOTAL_DAYS = 24;
export const GOAL_COINS = 300;

// --- Crops -----------------------------------------------------------------
// days: sunny days to ripen (winter growth is halved, so it takes twice as long).
// price: coins when harvested. favSeason: the season that pays double for it.
export const CROPS = {
  radish:  { key: 'radish',  name: 'Radish',  seed: 2,  days: 2, price: 6,  favSeason: 0, fruit: '#e2543e', leaf: '#3f9e4d', desc: 'Quick & cheap' },
  tomato:  { key: 'tomato',  name: 'Tomato',  seed: 6,  days: 4, price: 18, favSeason: 1, fruit: '#e23b2e', leaf: '#2f7d33', desc: 'Steady earner' },
  pumpkin: { key: 'pumpkin', name: 'Pumpkin', seed: 12, days: 6, price: 40, favSeason: 2, fruit: '#ef7d1a', leaf: '#3a7d2c', desc: 'Slow & rich' },
};
export const CROP_KEYS = ['radish', 'tomato', 'pumpkin'];

// Growth points: a crop needs days*2 points to ripen; a watered day gives 2
// points (1 in winter). Stage cutoffs on the 0..1 growth fraction.
export const GROWTH_PER_DAY = 2;
export const GROWTH_PER_DAY_WINTER = 1;
export const MOISTURE_DECAY = 40;   // per day
export const MOISTURE_NEED = 25;    // below this a crop does not grow
export const WATER_COST = 20;        // tank units per watering
export const TANK_MAX = 100;         // refilled every morning
export const DRY_LIMIT = 2;          // dry days in a row before a crop wilts
export const PEST_EAT = 0.34;        // growth fraction a pest eats per day
export const PEST_KILL_DAYS = 2;     // days a pest stays before the crop is gone

export const START_COINS = 30;
export const START_SEEDS = { radish: 4, tomato: 2, pumpkin: 1 };
export const WINTER_PRICE_BONUS = 1.5; // winter pays a premium on everything

// --- Layout (1280x720) ----------------------------------------------------
export const TOP_H = 60;
export const LEFT_W = 212;
export const RIGHT_X = 1068;
export const GARDEN = { x: 236, y: 84, cols: 4, rows: 3, w: 190, h: 158, gapX: 18, gapY: 16 };
export const BOTTOM_Y = 648;

export function plotRect(i) {
  const col = i % GARDEN.cols;
  const row = Math.floor(i / GARDEN.cols);
  return {
    x: GARDEN.x + col * (GARDEN.w + GARDEN.gapX),
    y: GARDEN.y + row * (GARDEN.h + GARDEN.gapY),
    w: GARDEN.w,
    h: GARDEN.h,
  };
}

// --- Palette ---------------------------------------------------------------
export const UI = {
  panel: '#fff8e7',
  panelEdge: '#d9c49a',
  ink: '#4a3220',
  softInk: '#7a5c3e',
  green: '#4e9b47',
  greenDark: '#35702f',
  gold: '#e8a13a',
  red: '#d84a35',
  blue: '#3a7bd5',
  soilDry: '#b0825a',
  soilWet: '#7a5230',
  soilEdge: '#5d3d22',
};
