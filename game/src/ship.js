// EMBERLIGHT SURVEY — ship.js: thrust, drift and docking.
// Thrust is visible (flame + trail), drift is real (velocity decays slowly,
// never snaps to zero), so flying feels like flying, not sliding on rails.
import { THRUST_ACCEL, DRAG, MAX_SPEED, FUEL_BURN_THRUST, MAP_W, MAP_H } from './config.js';

export function newShip(x, y) {
  return { x, y, vx: 0, vy: 0, angle: -Math.PI / 2, thrusting: false, trail: [] };
}

export function shipUpgrades(state) {
  const owned = (id) => state.upgrades.some((u) => u.id === id && u.owned);
  return {
    engine: owned('engine') ? 1.45 : 1,
    tank: owned('tank') ? 140 : 100,
    scoop: owned('scoop'),
    plating: owned('plating'),
    shield: owned('shield'),
  };
}

export function updateShip(state, dt, input) {
  const s = state.ship;
  const up = shipUpgrades(state);
  const accel = THRUST_ACCEL * up.engine;
  let thrusting = false;
  if (state.mode === 'play' && state.fuel > 0) {
    let ax = 0, ay = 0;
    if (input.up) { ay -= 1; thrusting = true; }
    if (input.down) { ay += 1; thrusting = true; }
    if (input.left) { ax -= 1; thrusting = true; }
    if (input.right) { ax += 1; thrusting = true; }
    if (ax !== 0 || ay !== 0) {
      const len = Math.hypot(ax, ay);
      s.vx += (ax / len) * accel * dt;
      s.vy += (ay / len) * accel * dt;
      s.angle = Math.atan2(ay, ax);
      state.fuel = Math.max(0, state.fuel - FUEL_BURN_THRUST * dt);
      state.stats.fuelBurned += FUEL_BURN_THRUST * dt;
    }
    // Autopilot: click a world to fly toward it, thrusting in that direction.
    if (state.navTarget && !thrusting) {
      const t = state.navTarget;
      const dx = t.x - s.x, dy = t.y - s.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 40) { state.navTarget = null; }
      else if (state.fuel > 0) {
        s.vx += (dx / dist) * accel * 0.8 * dt;
        s.vy += (dy / dist) * accel * 0.8 * dt;
        s.angle = Math.atan2(dy, dx);
        thrusting = true;
        state.fuel = Math.max(0, state.fuel - FUEL_BURN_THRUST * 0.8 * dt);
      }
    }
  }
  // Drift: velocity decays slowly, never instantly.
  const decay = Math.exp(-DRAG * dt);
  s.vx *= decay; s.vy *= decay;
  const speed = Math.hypot(s.vx, s.vy);
  if (speed > MAX_SPEED) { s.vx *= MAX_SPEED / speed; s.vy *= MAX_SPEED / speed; }
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  s.x = Math.max(20, Math.min(MAP_W - 20, s.x));
  s.y = Math.max(20, Math.min(MAP_H - 20, s.y));
  s.thrusting = thrusting;
  // Solar scoop: slow fuel regain near the ember star (Emberlight world).
  if (up.scoop) {
    const star = state.world.worlds[0];
    const d = Math.hypot(s.x - star.x, s.y - star.y);
    if (d < 320) state.fuel = Math.min(up.tank, state.fuel + 1.6 * dt);
  }
  // Exhaust trail, newest first, capped so it never grows unbounded.
  if (thrusting) s.trail.unshift({ x: s.x, y: s.y, t: 0.5 });
  for (const p of s.trail) p.t -= dt;
  s.trail = s.trail.filter((p) => p.t > 0).slice(0, 40);
  state.speed = speed;
}

export function nearestStation(state) {
  let best = null, bestD = Infinity;
  for (const st of state.world.stations) {
    const d = Math.hypot(state.ship.x - st.x, state.ship.y - st.y);
    if (d < bestD) { bestD = d; best = st; }
  }
  return { station: best, dist: bestD };
}
