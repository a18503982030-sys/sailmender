// EMBERLIGHT SURVEY — missions.js: 16 missions, 9 upgrades, 12 achievements.
// Every discovery changes the next move: missions unlock the far belt,
// upgrades unlock locked worlds, and the Atlas only completes if you keep
// flying further while the tide tightens.
import { MISSION_DEFS, UPGRADE_DEFS, ACHIEVEMENT_DEFS } from './config.js';
import { surveyedCount } from './world.js';

export function newProgress() {
  return {
    missions: MISSION_DEFS.map((m) => ({ ...m, progress: 0, done: false })),
    upgrades: UPGRADE_DEFS.map((u) => ({ ...u, owned: false })),
    achievements: ACHIEVEMENT_DEFS.map((a) => ({ ...a, got: false })),
  };
}

export function missionById(state, id) {
  return state.missions.find((m) => m.id === id);
}

export function setMission(state, id, value) {
  const m = missionById(state, id);
  if (!m || m.done) return;
  m.progress = Math.min(m.target, Math.max(m.progress, value));
  if (m.progress >= m.target) completeMission(state, m);
}

export function addMission(state, id, amount) {
  const m = missionById(state, id);
  if (!m || m.done) return;
  m.progress = Math.min(m.target, m.progress + amount);
  if (m.progress >= m.target) completeMission(state, m);
}

function completeMission(state, m) {
  m.done = true;
  const reward = 60 + state.missions.filter((x) => x.done).length * 10;
  state.credits += reward;
  state.banner = { text: 'MISSION COMPLETE: ' + m.name.toUpperCase(), sub: '+' + reward + 'cr  •  ' + state.missions.filter((x) => x.done).length + ' / 16 missions', t: 3.2 };
  state.stats.missionsDone = state.missions.filter((x) => x.done).length;
}

export function grantAchievement(state, id) {
  const a = state.achievements.find((x) => x.id === id);
  if (!a || a.got) return;
  a.got = true;
  state.log.unshift({ sol: state.sol, text: 'ACHIEVEMENT — ' + a.name + ': ' + a.desc });
  state.log = state.log.slice(0, 8);
}

export function buyUpgrade(state, id) {
  const u = state.upgrades.find((x) => x.id === id);
  if (!u || u.owned) return 'already owned';
  if (state.credits < u.cost) return 'not enough credits';
  state.credits -= u.cost;
  u.owned = true;
  state.stats.upgradesOwned = state.upgrades.filter((x) => x.owned).length;
  state.log.unshift({ sol: state.sol, text: 'UPGRADE — ' + u.name + ' installed (' + u.cost + 'cr).' });
  state.log = state.log.slice(0, 8);
  if (u.id === 'scanner2' || u.id === 'scanner3') setMission(state, 'scanner', 1);
  if (u.id === 'engine') setMission(state, 'engine', 1);
  if (state.stats.upgradesOwned >= 5) grantAchievement(state, 'upgrader');
  return 'ok';
}

// Called every frame: progress that is read off live state, not events.
export function tickMissions(state) {
  setMission(state, 'survey3', surveyedCount(state.world));
  setMission(state, 'survey7', surveyedCount(state.world));
  setMission(state, 'survey11', surveyedCount(state.world));
  setMission(state, 'atlas', surveyedCount(state.world));
  setMission(state, 'ore10', state.stats.oreMined);
  setMission(state, 'helium5', state.stats.heliumMined);
  setMission(state, 'data20', state.stats.dataSold);
  setMission(state, 'rich', state.credits);
  if (state.ship.x > 2600) setMission(state, 'farbelt', 1);
  const kestrel = state.world.worlds.find((w) => w.name === 'Kestrel Deep');
  if (kestrel && kestrel.surveyed >= 100) setMission(state, 'kestrel', 1);
  if (surveyedCount(state.world) >= 10) grantAchievement(state, 'cartographer');
  if (surveyedCount(state.world) >= 14) grantAchievement(state, 'atlas');
  if (state.stats.oreMined >= 25) grantAchievement(state, 'rockhound');
  if (state.stats.heliumMined >= 15) grantAchievement(state, 'heliumhunter');
  if (state.credits >= 2000) grantAchievement(state, 'rich');
}
