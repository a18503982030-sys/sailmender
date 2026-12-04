// SAILMENDER — missions.js: 16 missions, 9 upgrades, 12 medals.
// Every discovery changes the next move: charting fills the Atlas,
// fiber mends the sail, and the outer planets only open as the Atlas
// grows — while the star flares harder every Sol.
import { MISSION_DEFS, UPGRADE_DEFS, MEDAL_DEFS, STAR_X, STAR_Y } from './config.js';
import { surveyedCount } from './world.js';

export const MISSION_REWARDS = {
  launch: 70, survey3: 90, anomaly: 60, ore10: 80, sale: 60, helium5: 90,
  scanner: 70, farbelt: 120, survey7: 140, outrun: 100, data20: 120,
  engine: 90, survey11: 180, kestrel: 220, rich: 150, atlas: 400,
};

export function newProgress() {
  return {
    missions: MISSION_DEFS.map((d) => ({ id: d.id, name: d.name, target: d.target, progress: 0, done: false })),
    upgrades: UPGRADE_DEFS.map((d) => ({ id: d.id, name: d.name, cost: d.cost, desc: d.desc, owned: false })),
    medals: MEDAL_DEFS.map((d) => ({ id: d.id, name: d.name, desc: d.desc, earned: false })),
  };
}

export function setMission(state, id, value) {
  const m = state.missions.find((x) => x.id === id);
  if (m) m.progress = Math.max(m.progress, Math.min(m.target, value));
}
export function addMission(state, id, delta) {
  const m = state.missions.find((x) => x.id === id);
  if (m) m.progress = Math.min(m.target, m.progress + delta);
}

export function grantMedal(state, id, fx) {
  const a = state.medals.find((x) => x.id === id);
  if (!a || a.earned) return;
  a.earned = true;
  fx.banner('MEDAL: ' + a.name.toUpperCase(), a.desc);
  fx.sfx('medal');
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

export function shipLightMax(state) {
  return state.upgrades.some((u) => u.id === 'tank' && u.owned) ? 140 : 100;
}

export function tickMissions(state, fx) {
  const sc = surveyedCount(state.world);
  setMission(state, 'survey3', sc);
  setMission(state, 'survey7', sc);
  setMission(state, 'survey11', sc);
  setMission(state, 'anomaly', state.stats.discoveries >= 1 ? 1 : 0);
  setMission(state, 'atlas', state.stats.discoveries);
  setMission(state, 'ore10', state.stats.oreGathered);
  setMission(state, 'helium5', state.stats.sungasGathered);
  setMission(state, 'sale', state.stats.sales);
  setMission(state, 'outrun', state.stats.outran);
  setMission(state, 'data20', state.stats.dataDelivered);
  setMission(state, 'rich', state.credits);
  const kestrel = state.world.worlds.find((w) => w.name === 'Kestrel Deep');
  if (kestrel && kestrel.surveyed >= 100) setMission(state, 'kestrel', 1);
  const starDist = Math.hypot(state.ship.x - STAR_X, state.ship.y - STAR_Y);
  if (starDist > 1200) { setMission(state, 'farbelt', 1); grantMedal(state, 'fartraveller', fx); }
  if (sc >= 10) grantMedal(state, 'cartographer', fx);
  if (state.stats.discoveries >= 28) grantMedal(state, 'atlas', fx);
  if (state.stats.oreGathered >= 25) grantMedal(state, 'rockhound', fx);
  if (state.stats.sungasGathered >= 15) grantMedal(state, 'heliumhunter', fx);
  if (state.credits >= 2000) grantMedal(state, 'rich', fx);
  for (const m of state.missions) {
    if (!m.done && m.progress >= m.target) {
      m.done = true;
      const reward = MISSION_REWARDS[m.id] || 50;
      state.credits += reward;
      fx.banner('MISSION COMPLETE: ' + m.name.toUpperCase(), '+' + reward + 'cr  •  ' + state.missions.filter((x) => x.done).length + ' / 16 missions');
      fx.log('Mission complete: ' + m.name + ' (+' + reward + 'cr).');
      fx.sfx('mission');
    }
  }
}
