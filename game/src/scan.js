// EMBERLIGHT SURVEY — scan.js: the survey scan.
// Press E: an expanding ring pings the sector. Anything inside the ring
// answers back — worlds get surveyed, anomalies reveal themselves, and the
// ring itself is the feedback: you see exactly how far your scanner reaches.
import { FUEL_SCAN_COST } from './config.js';
import { isWorldOpen } from './world.js';

export function scanRange(state) {
  let r = 260;
  if (state.upgrades.some((u) => u.id === 'scanner2' && u.owned)) r += 160;
  if (state.upgrades.some((u) => u.id === 'scanner3' && u.owned)) r += 320;
  return r;
}

export function startScan(state) {
  if (state.mode !== 'play') return false;
  if (state.scan.active) return false;
  if (state.fuel < FUEL_SCAN_COST) {
    state.flash = 'Not enough fuel to scan — burn data (X) for emergency fuel.';
    return false;
  }
  state.fuel -= FUEL_SCAN_COST;
  state.scan = { active: true, x: state.ship.x, y: state.ship.y, r: 20, maxR: scanRange(state) };
  state.stats.scans += 1;
  return true;
}

export function updateScan(state, dt, fx) {
  const sc = state.scan;
  if (!sc.active) return;
  sc.r += 520 * dt;
  if (sc.r >= sc.maxR) {
    sc.active = false;
    resolveScan(state, fx);
  }
}

function resolveScan(state, fx) {
  const sc = state.scan;
  let found = 0;
  for (const w of state.world.worlds) {
    const d = Math.hypot(w.x - sc.x, w.y - sc.y);
    if (d < sc.maxR + w.radius && isWorldOpen(state, w)) {
      if (w.surveyed < 100) {
        w.surveyed = Math.min(100, w.surveyed + 34);
        if (w.surveyed >= 100 && !w.discovered) {
          w.discovered = true;
          w.stars = 3 + (w.helium >= 6 ? 2 : w.ore >= 9 ? 1 : 0);
          state.data += 3;
          state.stats.discoveries += 1;
          fx.discovery(state, w);
          found += 1;
        } else {
          state.data += 1;
        }
      }
    }
  }
  for (const a of state.world.anomalies) {
    const d = Math.hypot(a.x - sc.x, a.y - sc.y);
    if (d < sc.maxR && !a.found) {
      a.found = true;
      state.data += 5;
      state.stats.anomalies += 1;
      fx.anomaly(state, a);
      found += 1;
    }
  }
  if (found === 0) fx.emptyScan(state);
}
