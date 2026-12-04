// SAILMENDER — ui.js: keyboard, mouse and the loomyard counter.
// Clicking is how the mouse plays: a planet sets the autopilot, an
// upgrade row buys it. All clicks resolve against the same canvas
// coordinates the renderer draws in.
import { lightPrice, orePrice, sungasPrice, DATA_PRICE, MEND_PER_FIBER } from './config.js';
import { buyUpgrade, shipLightMax } from './upgrades.js';
import { grantMedal } from './missions.js';
import { sailIntegrity, mendEvenly } from './sailIntegrity.js';

export function createInput(canvas) {
  const input = { keys: new Set(), onKey: null, mouse: null };
  addEventListener('keydown', (ev) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(ev.code)) ev.preventDefault();
    if (!ev.repeat) {
      input.keys.add(ev.code);
      if (input.onKey) input.onKey(ev.code);
    } else {
      input.keys.add(ev.code);
    }
  });
  addEventListener('keyup', (ev) => input.keys.delete(ev.code));
  canvas.addEventListener('mousemove', (ev) => { input.mouse = canvasPoint(canvas, ev); });
  return input;
}

export function canvasPoint(canvas, ev) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (ev.clientX - rect.left) * (canvas.width / rect.width),
    y: (ev.clientY - rect.top) * (canvas.height / rect.height),
  };
}

export const UPGRADE_KEYS = ['Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'KeyQ', 'KeyW', 'KeyE', 'KeyT'];

export function trade(state, code, fx) {
  const sol = state.sol;
  const priceMul = state.upgrades.some((u) => u.id === 'refinery' && u.owned) ? 1.2 : 1;
  if (code === 'Digit1') {
    const max = shipLightMax(state);
    if (state.light >= max) { state.flash = 'Light store full.'; return; }
    const cost = lightPrice(sol);
    if (state.credits < cost) { state.flash = 'Not enough credits for light cells.'; return; }
    state.credits -= cost;
    state.light = Math.min(max, state.light + 10);
    fx.log('Bought 10 light (−' + cost + 'cr).');
    fx.sfx('buy');
    return;
  }
  if (code === 'Digit2') {
    if (state.ore <= 0) { state.flash = 'No ore to sell.'; return; }
    const gain = Math.round(state.ore * orePrice(sol) * priceMul);
    fx.log('Sold ' + state.ore + ' ore (+' + gain + 'cr).');
    state.credits += gain;
    state.ore = 0;
    state.stats.sales += 1;
    grantMedal(state, 'firstsale', fx);
    fx.sfx('sell');
    return;
  }
  if (code === 'Digit3') {
    if (state.sungas <= 0) { state.flash = 'No sungas to sell.'; return; }
    const gain = Math.round(state.sungas * sungasPrice(sol) * priceMul);
    fx.log('Sold ' + state.sungas + ' sungas (+' + gain + 'cr).');
    state.credits += gain;
    state.sungas = 0;
    state.stats.sales += 1;
    grantMedal(state, 'firstsale', fx);
    fx.sfx('sell');
    return;
  }
  if (code === 'Digit4') {
    if (state.data <= 0) { state.flash = 'No charts to sell.'; return; }
    const gain = state.data * DATA_PRICE;
    fx.log('Sold ' + state.data + ' charts (+' + gain + 'cr).');
    state.credits += gain;
    state.stats.dataDelivered += state.data;
    state.data = 0;
    state.stats.sales += 1;
    grantMedal(state, 'firstsale', fx);
    fx.sfx('sell');
    return;
  }
  if (code === 'Digit5') {
    if (state.fiber <= 0) { state.flash = 'No fiber to mend with.'; return; }
    if (sailIntegrity(state.ship) >= 99.9) { state.flash = 'The sail is whole.'; return; }
    const used = state.fiber;
    mendEvenly(state.ship, used * MEND_PER_FIBER);
    state.fiber = 0;
    fx.log('Loomyard mended the sail with ' + used + ' fiber (+' + (used * MEND_PER_FIBER) + '%).');
    fx.sfx('buy');
    return;
  }
  const ui = UPGRADE_KEYS.indexOf(code);
  if (ui >= 0 && state.upgrades[ui]) buyUpgrade(state, state.upgrades[ui].id, fx);
}

export function handleClick(state, pt, fx) {
  if (state.mode !== 'shop' || !state.shopRows) return;
  for (const row of state.shopRows) {
    if (pt.x >= row.x && pt.x <= row.x + row.w && pt.y >= row.y && pt.y <= row.y + row.h) {
      trade(state, row.code, fx);
      return;
    }
  }
}
