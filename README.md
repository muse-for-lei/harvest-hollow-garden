[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/muse-for-lei/harvest-hollow-garden/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/muse-for-lei/harvest-hollow-garden/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

# HARVEST HOLLOW

A four-season garden game in plain HTML and hand-written ES modules — no
library, no network request, no build step. Open `game/index.html` in desktop
Chrome and garden.

**Play:** Mouse to plant, water and harvest; keys 1/2/3 pick seeds, W takes the
watering can, X takes the shovel, SPACE ends the day, P pauses, M mutes. Twelve
beds in a 4×3 garden, three crops — Radish (quick and cheap), Tomato (steady),
Pumpkin (slow and rich) — each growing through five visible stages from seed
mound to ripe fruit. Soil moisture carries between days: watered beds grow,
dry beds wilt. Pests land from Day 4 — click the bug to shoo it away before it
eats a crop.

**Seasons:** Six days each, Spring → Summer → Autumn → Winter, with a calendar
on screen. Each season pays double for one crop (Radish in Spring, Tomato in
Summer, Pumpkin in Autumn); Winter grows everything slowly but pays 1.5× on
everything. Rainy days water every bed for free.

**Goal:** Earn $300 by the end of Day 24. Buy seeds in the shop, harvest ripe
crops for coins, and plan around what the coming season rewards.

**Files:** `game/index.html` boots `game/src/main.js`; `config.js` holds every
tuning number and colour; `world.js` is the simulation (planting, moisture,
growth, pests, seasons); `render.js` paints the garden, HUD and screens;
`input.js` reads mouse and keyboard; `sound.js` synthesizes effects with Web
Audio; `random.js` seeds the weather and pests; `shots.js` stages
deterministic screenshot scenes (`?shot=start|garden|water|harvest&seed=N`).

MIT licensed.
