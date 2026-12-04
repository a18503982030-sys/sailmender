// SAILMENDER — scanner.js: the survey scan.
// Press E: scanBody fires an expanding ring that pings the sector. A
// planet inside the ring is charted — crossing 50% names its outer
// discovery, reaching 100% names the deep discovery and shakes loose
// loom fiber. The ring is the feedback: you see exactly how far your
// shuttle reaches, and the result card names what the ring just found.
import { LIGHT_SCAN_COST } from './config.js';
import { planetPos } from './sectors.js';
import { isWorldOpen } from './discoveries.js';
import { shipUpgrades } from './flight.js';

export function scanBody(state) {
  if (state.scan.active) return false;
  if (state.light < LIGHT_SCAN_COST) { state.flash = 'Not enough light to scan.'; return false; }
  state.light -= LIGHT_SCAN_COST;
  state.stats.scans += 1;
  state.scan = { active: true, x: state.ship.x, y: state.ship.y, r: 10, maxR: 260 * shipUpgrades(state).scanRange };
  return true;
}

export function revealAnomaly(state, w, idx, fx) {
  const d = w.discoveries[idx];
  if (d.found) return;
  d.found = true;
  state.data += 3;
  state.stats.discoveries += 1;
  fx.banner('DISCOVERY: ' + d.name.toUpperCase(), w.name + '  •  +3 charts  •  ' + state.stats.discoveries + ' / 28 in the Atlas');
  fx.log('Discovered “' + d.name + '” on ' + w.name + ' (+3 charts).');
  fx.sfx('discover');
  fx.achievement('anomaly');
}

export function updateScan(state, dt, fx) {
  const scan = state.scan;
  if (!scan.active) return;
  scan.r += 340 * dt;
  for (const w of state.world.worlds) {
    const c = planetPos(w, state.time);
    const d = Math.hypot(c.x - scan.x, c.y - scan.y);
    if (d > scan.r + w.r || w.surveyed >= 100) continue;
    if (!isWorldOpen(state.world, w)) continue;
    const gain = d < scan.r * 0.5 ? 34 : 17;
    const before = w.surveyed;
    w.surveyed = Math.min(100, w.surveyed + gain);
    if (before < 50 && w.surveyed >= 50) revealAnomaly(state, w, 0, fx);
    if (w.surveyed >= 100 && before < 100) {
      revealAnomaly(state, w, 1, fx);
      state.fiber += w.fiber;
      fx.log(w.name + ' charted — shook loose ' + w.fiber + ' loom fiber.');
      fx.sfx('survey');
    }
  }
  if (scan.r >= scan.maxR) scan.active = false;
}
