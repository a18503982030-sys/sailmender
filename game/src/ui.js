// EMBERLIGHT SURVEY — ui.js: keyboard, mouse and the shop counter.
// Clicking is how the mouse plays: a world sets the autopilot, a station
// opens trade, an upgrade row buys it. All clicks resolve against the same
// canvas coordinates the renderer draws in.
import { VIEW_W, VIEW_H, fuelPrice, orePrice, heliumPrice, DATA_PRICE } from './config.js';
import { nearestStation } from './ship.js';
import { setMission } from './missions.js';

export function createInput() {
  return { up: false, down: false, left: false, right: false };
}

export function canvasPoint(canvas, clientX, clientY) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (clientX - r.left) * (VIEW_W / r.width),
    y: (clientY - r.top) * (VIEW_H / r.height),
  };
}

export function screenToWorld(state, px, py) {
  const cam = state.cam || { x: 0, y: 0 };
  return { x: px + cam.x, y: py + cam.y };
}

export function handleClick(state, px, py, actions) {
  if (state.mode === 'title') { actions.launch(); return; }
  if (state.mode === 'end') { actions.restart(); return; }
  if (state.mode === 'shop') {
    for (const row of state.shopRows || []) {
      if (px >= row.x && px <= row.x + row.w && py >= row.y && py <= row.y + row.h) {
        actions.buy(row.id);
        return;
      }
    }
    return;
  }
  if (state.mode !== 'play') return;
  const w = screenToWorld(state, px, py);
  // A world click sets the autopilot; a station click docks or flies there.
  for (const world of state.world.worlds) {
    if (Math.hypot(w.x - world.x, w.y - world.y) < world.radius + 14) {
      state.navTarget = { x: world.x, y: world.y, name: world.name };
      state.flash = 'Autopilot set: ' + world.name + '.';
      return;
    }
  }
  for (const st of state.world.stations) {
    if (Math.hypot(w.x - st.x, w.y - st.y) < 90) {
      const near = nearestStation(state);
      if (near.station === st && near.dist < 130) actions.openShop(st);
      else { state.navTarget = { x: st.x, y: st.y, name: st.name }; state.flash = 'Autopilot set: ' + st.name + '.'; }
      return;
    }
  }
  state.navTarget = { x: w.x, y: w.y, name: 'deep space' };
}

// Trade counter: buying fuel and selling cargo, priced off today's ledger.
export function trade(state, kind) {
  const refinery = state.upgrades.some((u) => u.id === 'refinery' && u.owned) ? 1.2 : 1;
  if (kind === 'fuel') {
    const cost = fuelPrice(state.sol);
    if (state.credits < cost) return 'Not enough credits for fuel.';
    if (state.fuel >= state.fuelMax) return 'Tank already full.';
    state.credits -= cost;
    state.fuel = Math.min(state.fuelMax, state.fuel + 10);
    return 'Bought 10 fuel for ' + cost + 'cr.';
  }
  if (kind === 'ore') {
    if (state.ore <= 0) return 'No ore to sell.';
    const gain = Math.round(state.ore * orePrice(state.sol) * refinery);
    state.credits += gain;
    state.stats.dataSold += 0;
    state.log.unshift({ sol: state.sol, text: 'Sold ' + state.ore + ' ore for +' + gain + 'cr.' });
    state.log = state.log.slice(0, 8);
    state.ore = 0;
    completeSaleMission(state);
    return 'Sold ore for +' + gain + 'cr.';
  }
  if (kind === 'helium') {
    if (state.helium <= 0) return 'No helium-3 to sell.';
    const gain = Math.round(state.helium * heliumPrice(state.sol) * refinery);
    state.credits += gain;
    state.log.unshift({ sol: state.sol, text: 'Sold ' + state.helium + ' helium-3 for +' + gain + 'cr.' });
    state.log = state.log.slice(0, 8);
    state.helium = 0;
    completeSaleMission(state);
    return 'Sold helium-3 for +' + gain + 'cr.';
  }
  if (kind === 'data') {
    if (state.data <= 0) return 'No survey data to sell.';
    const gain = Math.round(state.data * DATA_PRICE * refinery);
    state.stats.dataSold += state.data;
    state.credits += gain;
    state.log.unshift({ sol: state.sol, text: 'Sold ' + state.data + ' survey data for +' + gain + 'cr.' });
    state.log = state.log.slice(0, 8);
    state.data = 0;
    completeSaleMission(state);
    return 'Sold data for +' + gain + 'cr.';
  }
  return '';
}

function completeSaleMission(state) {
  setMission(state, 'sale', 1);
}
