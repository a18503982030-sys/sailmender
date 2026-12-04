// SAILMENDER — sectors.js: the woven sector and its orbital mechanics.
// Hand-written Kepler-style orbits: every planet circles the Loomstar
// with an angular speed that falls with the 3/2 power of its orbital
// radius, so inner worlds hurry and outer worlds crawl. The 14 planets
// sit in four sector bands by orbital radius. Positions are a pure
// function of run time, so routes are learnable and shots repeatable.
import { MAP_W, MAP_H, STAR_X, STAR_Y, PX_PER_AU, SECTORS } from './config.js';
import { discoveriesFor } from './discoveries.js';

export function makeRng(seed) {
  let s = seed >>> 0;
  return function () {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// [name, orbitPx, angle0, radiusPx, color, kind, fiber, ore, sungas, outer discovery, deep discovery]
const WORLD_DEFS = [
  ['Emberlight', 300, 0.6, 26, '#ffb347', 'home', 3, 6, 0,
    'The First Loom', 'Charter of the Weavers'],
  ['Rust Hollow', 380, 2.4, 22, '#e07a4a', 'ore', 2, 14, 0,
    'The Sunken Anvil', 'Vein of Listening Iron'],
  ['Pale Tarn', 460, 4.4, 20, '#9fd8e8', 'ice', 3, 4, 2,
    'The Mirror Fen', 'A Oar Frozen Mid-Stroke'],
  ['Blue Cinder', 560, 1.2, 24, '#7a9fff', 'gas', 2, 3, 8,
    'The Singing Stacks', 'A Choir of Blue Flames'],
  ['Gravel Choir', 640, 3.4, 21, '#c9b18a', 'ore', 3, 16, 0,
    'The Pebble Mass', 'Graves of the First Weavers'],
  ['Moth Lantern', 740, 5.5, 19, '#ffe9a3', 'ice', 2, 5, 3,
    'The Moth Tithe', 'Lanterns That Burn Underwater'],
  ['Copper Wake', 820, 0.2, 23, '#e89a5a', 'ore', 3, 15, 1,
    'The Copper Furrow', 'A Plough Buried in Orbit'],
  ['Violet Shelf', 920, 2.9, 25, '#b48ae8', 'gas', 2, 4, 9,
    'The Violet Calm', 'Storms Braided Like Hair'],
  ['Ashen Gate', 1010, 4.9, 22, '#a8a8b8', 'ore', 4, 12, 0,
    'The Gate of Ash', 'Keys Melted Into the Lock'],
  ['Quiet Reef', 1100, 1.7, 20, '#7ae8c9', 'ice', 3, 6, 4,
    'The Drowned Bell', 'A Reef That Breathes'],
  ['Brass Thorn', 1190, 3.9, 21, '#d8b45a', 'ore', 4, 13, 1,
    'The Thorn Tithe', 'A Hedge Grown From Nails'],
  ['Hollow Mass', 1290, 5.9, 24, '#c07dff', 'gas', 3, 3, 10,
    'The Hollow Choir', 'A Moon Full of Sungas'],
  ['Last Lantern', 1400, 0.9, 20, '#ffd34d', 'ice', 4, 5, 5,
    'The Last Tithe Lamp', 'The Keeper’s Empty Chair'],
  ['Kestrel Deep', 1520, 3.1, 27, '#ff8ab0', 'gas', 5, 6, 12,
    'The Kestrel’s Roost', 'The Deep Where Sails Are Born'],
];

export function sectorOf(orbitPx) {
  for (let i = 0; i < SECTORS.length; i++) if (orbitPx <= SECTORS[i].maxR) return i;
  return SECTORS.length - 1;
}

// Kepler: period in seconds for a full orbit; angular speed = 2π/period.
export function orbitPeriod(orbitPx) {
  return 260 * Math.pow(orbitPx / 300, 1.5);
}

export function planetPos(w, time) {
  const a = w.angle0 + (2 * Math.PI * time) / orbitPeriod(w.orbit);
  return { x: STAR_X + Math.cos(a) * w.orbit, y: STAR_Y + Math.sin(a) * w.orbit * 0.82, angle: a };
}

export function buildWorld() {
  const rng = makeRng(7);
  const worlds = WORLD_DEFS.map((d, i) => ({
    id: i,
    name: d[0],
    orbit: d[1],
    angle0: d[2],
    r: d[3],
    color: d[4],
    kind: d[5],
    fiber: d[6],
    ore: d[7],
    sungas: d[8],
    discoveries: discoveriesFor(d),
    au: d[1] / PX_PER_AU,
    sector: sectorOf(d[1]),
    surveyed: 0,
    seed: Math.floor(rng() * 100000),
  }));
  const stations = [
    { name: 'Emberlight Loomyard', x: STAR_X - 330, y: STAR_Y + 40, home: true },
    { name: 'Far Belt Loomyard', x: STAR_X + 1080, y: STAR_Y - 620, home: false },
  ];
  const pickups = [];
  for (const w of worlds) {
    const total = w.ore + w.sungas + Math.floor(w.fiber / 2);
    for (let i = 0; i < total; i++) {
      const kind = i < w.ore ? 'ore' : (i < w.ore + w.sungas ? 'sungas' : 'fiber');
      pickups.push({
        planet: w.id,
        kind,
        ang: rng() * Math.PI * 2,
        dist: w.r + 50 + rng() * 150,
        taken: false,
      });
    }
  }
  return { worlds, stations, pickups, time: 0 };
}

export function pickupPos(world, p) {
  const w = world.worlds[p.planet];
  const c = planetPos(w, world.time);
  return { x: c.x + Math.cos(p.ang) * p.dist, y: c.y + Math.sin(p.ang) * p.dist };
}

export function surveyedCount(world) {
  return world.worlds.filter((w) => w.surveyed >= 100).length;
}

export { MAP_W, MAP_H };
