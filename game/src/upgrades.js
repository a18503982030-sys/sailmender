// SAILMENDER — upgrades.js: the nine fittings a loomyard can weave
// into the THREADBARE, and the buying of them. Upgrades are how a
// discovery changes the next move: a longer shuttle charts from
// further out, a Double Weave outruns the Unravellers, a Battery
// Loom stretches every light cell the sail can hold.
import { setMission, grantMedal } from './missions.js';

export function shipLightMax(state) {
  return state.upgrades.some((u) => u.id === 'tank' && u.owned) ? 140 : 100;
}

export function buyUpgrade(state, id, fx) {
  const u = state.upgrades.find((x) => x.id === id);
  if (!u || u.owned) return false;
  if (state.credits < u.cost) { state.flash = 'Not enough credits.'; return false; }
  state.credits -= u.cost;
  u.owned = true;
  if (id === 'tank') state.light = Math.min(shipLightMax(state), state.light + 40);
  fx.log('Fitted ' + u.name + ' (−' + u.cost + 'cr).');
  fx.sfx('buy');
  if (id === 'scanner2' || id === 'scanner3') setMission(state, 'scanner', 1);
  if (id === 'engine') setMission(state, 'engine', 1);
  if (state.upgrades.filter((x) => x.owned).length >= 5) grantMedal(state, 'upgrader', fx);
  return true;
}
