// SAILMENDER — flight.js: how the THREADBARE flies.
// applyThrust turns the helm (keys or autopilot) into acceleration and
// burns light for every second of it; updateDrift then lets go —
// hand-written gravity pulls the ship, drag settles it, and the same
// gravity shears the woven sail: the closer and faster the pass, the
// harder the fray. Temperature follows the star and the nearest
// planet; past 900 K the fray doubles. In open starlight the sail
// recharges — the resource and the danger are one.
import {
  THRUST_ACCEL, DRAG, MAX_SPEED, LIGHT_BURN_THRUST, MAP_W, MAP_H,
  GRAVITY_MU, FRAY_RATE, HEAT_FRAY_K, LIGHT_RECHARGE,
} from './config.js';
import { planetPos } from './sectors.js';
import { frayPanel } from './sailIntegrity.js';

export function applyThrust(state, input, dt) {
  const ship = state.ship;
  const up = shipUpgrades(state);
  let ax = 0, ay = 0;
  if (input.keys.has('KeyW') || input.keys.has('ArrowUp')) ay -= 1;
  if (input.keys.has('KeyS') || input.keys.has('ArrowDown')) ay += 1;
  if (input.keys.has('KeyA') || input.keys.has('ArrowLeft')) ax -= 1;
  if (input.keys.has('KeyD') || input.keys.has('ArrowRight')) ax += 1;
  if (state.navTarget) {
    const dx = state.navTarget.x - ship.x, dy = state.navTarget.y - ship.y;
    const d = Math.hypot(dx, dy);
    if (d < 60) state.navTarget = null;
    else { ax = dx / d; ay = dy / d; }
  }
  const mag = Math.hypot(ax, ay);
  ship.thrusting = false;
  if (mag > 0 && state.light > 0) {
    ax /= mag; ay /= mag;
    ship.vx += ax * THRUST_ACCEL * up.thrust * dt;
    ship.vy += ay * THRUST_ACCEL * up.thrust * dt;
    ship.angle = Math.atan2(ay, ax);
    ship.thrusting = true;
    const burn = LIGHT_BURN_THRUST * dt;
    state.light = Math.max(0, state.light - burn);
    state.stats.lightBurned += burn;
  }
  return ship;
}

export function updateDrift(state, dt) {
  const ship = state.ship;
  const up = shipUpgrades(state);
  applyGravity(state, dt);
  const dragF = Math.exp(-DRAG * dt);
  ship.vx *= dragF;
  ship.vy *= dragF;
  const sp = Math.hypot(ship.vx, ship.vy);
  if (sp > MAX_SPEED) { ship.vx *= MAX_SPEED / sp; ship.vy *= MAX_SPEED / sp; }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = Math.max(20, Math.min(MAP_W - 20, ship.x));
  ship.y = Math.max(20, Math.min(MAP_H - 20, ship.y));
  // open starlight recharges the sail — but not inside a gravity well
  if (ship.shear <= 0.01) {
    state.light = Math.min(up.lightMax, state.light + LIGHT_RECHARGE * up.scoop * dt);
  }
  ship.trail.push({ x: ship.x, y: ship.y });
  if (ship.trail.length > 26) ship.trail.shift();
  return ship;
}

export function newShip(x, y) {
  return {
    x, y, vx: 0, vy: 0, angle: -Math.PI / 2, thrusting: false,
    trail: [],
    // six woven panels of the sail; fray lands on the panel that faces
    // the planet doing the shearing
    panels: [100, 100, 100, 100, 100, 100],
    tempK: 240,
    shear: 0,
    nearest: null,
  };
}

export function shipUpgrades(state) {
  const owned = (id) => state.upgrades.some((u) => u.id === id && u.owned);
  return {
    thrust: owned('engine') ? 1.45 : 1,
    scanRange: owned('scanner3') ? 2.2 : owned('scanner2') ? 1.6 : 1,
    shield: owned('shield'),
    oreCap: owned('cargo') ? 55 : 30,
    sungasCap: owned('cargo') ? 30 : 15,
    priceMul: owned('refinery') ? 1.2 : 1,
    scoop: owned('scoop') ? 2 : 1,
    plating: owned('plating') ? 0.5 : 1,
    lightMax: owned('tank') ? 140 : 100,
  };
}

// Gravity + fray for one step. Returns the fray event size (or 0).
export function applyGravity(state, dt) {
  const ship = state.ship;
  let fx = 0, fy = 0, worst = null;
  for (const w of state.world.worlds) {
    const c = planetPos(w, state.time);
    const dx = c.x - ship.x, dy = c.y - ship.y;
    const d2 = dx * dx + dy * dy;
    const d = Math.sqrt(d2) || 1;
    const well = w.r * 3.4;
    if (d > well * 2.2) continue;
    const a = (GRAVITY_MU * w.r) / Math.max(d2, 900);
    fx += (dx / d) * a;
    fy += (dy / d) * a;
    const shear = Math.pow(Math.max(0, 1 - d / well), 2);
    if (shear > 0 && (!worst || shear > worst.shear)) worst = { w, c, d, shear };
  }
  ship.vx += fx * dt;
  ship.vy += fy * dt;
  ship.shear = worst ? worst.shear : 0;
  ship.nearest = worst;
  // temperature: star heat falls with distance, planet heat rises close in
  const sd = Math.hypot(ship.x - 1800, ship.y - 1200);
  let temp = 190 + 52000 / Math.max(sd, 120);
  if (worst) temp += 620 * worst.shear;
  ship.tempK = temp;
  let frayed = 0;
  if (worst && state.mode === 'play') {
    const up = shipUpgrades(state);
    const heatMul = temp > HEAT_FRAY_K ? 2 : 1;
    const tideMul = 1 + 0.12 * (state.sol - 1);
    frayed = worst.shear * FRAY_RATE * heatMul * tideMul * up.plating * dt;
    if (frayed > 0) {
      const ang = Math.atan2(worst.c.y - ship.y, worst.c.x - ship.x);
      const panel = ((Math.round(((ang + Math.PI) / (2 * Math.PI)) * 6) % 6) + 6) % 6;
      frayPanel(ship, panel, frayed * 2.2);
      state.stats.frayTotal += frayed;
    }
  }
  return frayed;
}

export function nearestStation(state) {
  let best = null, bd = 1e9;
  for (const s of state.world.stations) {
    const d = Math.hypot(s.x - state.ship.x, s.y - state.ship.y);
    if (d < bd) { bd = d; best = s; }
  }
  return { station: best, dist: bd };
}

export function nearestPlanet(state) {
  let best = null, bc = null, bd = 1e9;
  for (const w of state.world.worlds) {
    const c = planetPos(w, state.time);
    const d = Math.hypot(c.x - state.ship.x, c.y - state.ship.y);
    if (d < bd) { bd = d; best = w; bc = c; }
  }
  return { world: best, center: bc, dist: bd };
}
