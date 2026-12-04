// EMBERLIGHT SURVEY — world.js: the sector itself.
// A fixed seed lays out the same 14 worlds, 2 stations, anomaly sites and
// ore fields every run, so routes are learnable and screenshots repeatable.
import { MAP_W, MAP_H } from './config.js';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const WORLD_SPECS = [
  // name, x, y, radius, kind, ore, helium, locked
  ['Emberlight', 300, 1150, 46, 'ember', 0, 0, false],
  ['Pale Tarn', 620, 700, 30, 'ice', 4, 1, false],
  ['Rust Hollow', 700, 1650, 34, 'rock', 8, 0, false],
  ['Blue Cinder', 1050, 1050, 38, 'gas', 2, 6, false],
  ['Gravel Choir', 1150, 420, 26, 'rock', 9, 0, false],
  ['Moth Lantern', 1400, 1750, 30, 'ice', 5, 2, false],
  ['Copper Wake', 1700, 900, 32, 'rock', 10, 1, false],
  ['Violet Shelf', 1900, 1450, 36, 'gas', 3, 7, false],
  ['Ashen Gate', 2150, 600, 28, 'rock', 11, 0, true],
  ['Quiet Reef', 2300, 1900, 34, 'ice', 6, 3, true],
  ['Brass Thorn', 2600, 1100, 30, 'rock', 12, 1, true],
  ['Hollow Mass', 2850, 700, 40, 'gas', 4, 9, true],
  ['Last Lantern', 3050, 1750, 32, 'ice', 7, 4, true],
  ['Kestrel Deep', 3300, 1200, 44, 'gas', 5, 12, true],
];

export function buildWorld() {
  const rng = mulberry32(7);
  const stars = [];
  for (let i = 0; i < 420; i++) {
    stars.push({ x: rng() * MAP_W, y: rng() * MAP_H, r: 0.6 + rng() * 1.6, tw: rng() * 6.28 });
  }
  const worlds = WORLD_SPECS.map(([name, x, y, radius, kind, ore, helium, locked], i) => ({
    id: 'w' + i, name, x, y, radius, kind, ore, helium,
    locked, surveyed: 0, stars: 0, discovered: false,
  }));
  const stations = [
    { id: 'st0', name: 'Emberlight Station', x: 300, y: 1150, radius: 58, home: true },
    { id: 'st1', name: 'Far Belt Refinery', x: 2620, y: 1500, radius: 58, home: false },
  ];
  const anomalies = [
    { id: 'a0', x: 950, y: 1450, found: false },
    { id: 'a1', x: 2050, y: 1150, found: false },
    { id: 'a2', x: 3150, y: 950, found: false },
  ];
  const oreFields = [];
  for (let i = 0; i < 46; i++) {
    const w = worlds[1 + Math.floor(rng() * 13)];
    const a = rng() * 6.28, d = w.radius + 30 + rng() * 130;
    oreFields.push({ x: w.x + Math.cos(a) * d, y: w.y + Math.sin(a) * d, kind: rng() < 0.72 ? 'ore' : 'helium', taken: false, pulse: rng() * 6.28 });
  }
  return { stars, worlds, stations, anomalies, oreFields, rng };
}

export function worldById(world, id) {
  return world.worlds.find((w) => w.id === id);
}

export function surveyedCount(world) {
  return world.worlds.filter((w) => w.surveyed >= 100).length;
}

export function totalStars(world) {
  return world.worlds.reduce((s, w) => s + w.stars, 0);
}

// A world is locked until the player owns a scanner upgrade or has
// surveyed enough of the near sector: distance itself is the reward gate.
export function isWorldOpen(state, w) {
  if (!w.locked) return true;
  if (state.upgrades.some((u) => (u.id === 'scanner2' || u.id === 'scanner3') && u.owned)) return true;
  return surveyedCount(state.world) >= 5;
}
