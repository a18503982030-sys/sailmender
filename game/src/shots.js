// EMBERLIGHT SURVEY — shots.js: screenshot presets.
// Each preset is a real game state, built from the same fields the live
// game writes: the HUD, the mission list, the log and the ledger all read
// this state, so every number in a screenshot agrees with every other.
// The game freezes on a preset (?shot=...) so the frame is repeatable.
import { surveyedCount } from './world.js';

function setWorlds(state, surveyedIds, starsById) {
  for (const w of state.world.worlds) {
    if (surveyedIds.includes(w.id)) {
      w.surveyed = 100; w.discovered = true;
      w.stars = starsById[w.id] || 3;
    } else { w.surveyed = 0; w.discovered = false; w.stars = 0; }
  }
}

function setMissions(state, doneIds, progress) {
  for (const m of state.missions) {
    m.done = doneIds.includes(m.id);
    m.progress = m.done ? m.target : (progress[m.id] || 0);
  }
  state.stats.missionsDone = doneIds.length;
}

function setAchievements(state, gotIds) {
  for (const a of state.achievements) a.got = gotIds.includes(a.id);
}

function setUpgrades(state, ownedIds) {
  for (const u of state.upgrades) u.owned = ownedIds.includes(u.id);
  state.stats.upgradesOwned = ownedIds.length;
  state.fuelMax = ownedIds.includes('tank') ? 140 : 100;
}

const DONE_13 = ['launch', 'survey3', 'anomaly', 'ore10', 'sale', 'helium5', 'scanner', 'farbelt', 'survey7', 'outrun', 'data20', 'rich', 'survey11'];

export function applyShot(state, name) {
  if (name === 'cover') return applyCover(state);
  if (name === 'flight') return applyFlight(state);
  if (name === 'yard') return applyYard(state);
  if (name === 'end') return applyEnd(state);
  return applyCover(state);
}

function applyCover(state) {
  state.mode = 'play';
  state.time = 312;
  state.sol = 4;
  state.solTimeLeft = 73;
  state.fuel = 62;
  state.credits = 1840;
  state.ore = 18;
  state.helium = 9;
  state.data = 41;
  setUpgrades(state, ['tank', 'scanner2', 'cargo', 'refinery', 'shield', 'scoop']);
  setWorlds(state, ['w0', 'w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7', 'w8', 'w9', 'w10', 'w11'],
    { w0: 3, w1: 3, w2: 3, w3: 5, w4: 4, w5: 3, w6: 4, w7: 5, w8: 4, w9: 3, w10: 4, w11: 5 });
  setMissions(state, DONE_13, { engine: 0, kestrel: 0, atlas: 12 });
  setAchievements(state, ['firstlight', 'firstscan', 'firstsale', 'rockhound', 'heliumhunter', 'fartraveller', 'choirdodger', 'cartographer', 'upgrader']);
  state.stats = { fuelBurned: 412, oreMined: 31, heliumMined: 17, dataSold: 20, scans: 23, discoveries: 12, anomalies: 2, missionsDone: 13, upgradesOwned: 6 };
  state.world.anomalies[0].found = true;
  state.world.anomalies[1].found = true;
  state.ship.x = 2780; state.ship.y = 760;
  state.ship.vx = 40; state.ship.vy = -20;
  state.ship.angle = Math.atan2(1200 - 760, 3300 - 2780);
  state.ship.thrusting = false;
  state.ship.trail = [{ x: 2740, y: 780, t: 0.4 }, { x: 2700, y: 800, t: 0.25 }];
  state.navTarget = { x: 3300, y: 1200, name: 'Kestrel Deep' };
  state.scan = { active: true, x: 2780, y: 760, r: 210, maxR: 420 };
  state.raider = { active: true, x: 2620, y: 920, vx: 60, vy: 40, angle: 0.6, chasing: true, stealCd: 0, warned: true };
  state.banner = { text: 'DISCOVERED: HOLLOW MASS — HELIUM-3 RICH', sub: '+3 survey data  •  12 / 14 worlds surveyed', t: 2.0 };
  state.log = [
    { sol: 4, text: 'Sold 10 ore at Far Belt Refinery (+150cr).' },
    { sol: 4, text: 'Discovered Hollow Mass — helium-3 rich (+3 data).' },
    { sol: 3, text: 'Outran a VOID CHOIR raider near Brass Thorn.' },
    { sol: 3, text: 'Scanner Mk II installed — far belt unlocked.' },
    { sol: 2, text: 'First sale: 8 ore (+112cr).' },
    { sol: 1, text: 'Left Emberlight Station.' },
  ];
  state.flash = '';
}

function applyFlight(state) {
  state.mode = 'play';
  state.time = 148;
  state.sol = 2;
  state.solTimeLeft = 88;
  state.fuel = 71;
  state.credits = 382;
  state.ore = 6;
  state.helium = 2;
  state.data = 12;
  setUpgrades(state, []);
  setWorlds(state, ['w0', 'w1', 'w2'], { w0: 3, w1: 3, w2: 3 });
  setMissions(state, ['launch', 'survey3', 'anomaly', 'sale'], { ore10: 6, helium5: 2, survey7: 3, data20: 0, farbelt: 0 });
  setAchievements(state, ['firstlight', 'firstscan', 'firstsale']);
  state.stats = { fuelBurned: 96, oreMined: 14, heliumMined: 2, dataSold: 0, scans: 6, discoveries: 3, anomalies: 1, missionsDone: 4, upgradesOwned: 0 };
  state.world.anomalies[0].found = true;
  state.ship.x = 1150; state.ship.y = 900;
  state.ship.vx = 120; state.ship.vy = 60;
  state.ship.angle = Math.atan2(1050 - 900, 1050 - 1150);
  state.ship.thrusting = true;
  state.ship.trail = [
    { x: 1120, y: 885, t: 0.45 }, { x: 1090, y: 870, t: 0.35 }, { x: 1060, y: 855, t: 0.25 },
    { x: 1030, y: 840, t: 0.15 }, { x: 1000, y: 825, t: 0.05 },
  ];
  state.navTarget = { x: 1050, y: 1050, name: 'Blue Cinder' };
  state.scan = { active: true, x: 1150, y: 900, r: 150, maxR: 260 };
  state.raider = { active: false, x: 2700, y: 900, vx: 0, vy: 0, angle: 0, chasing: false, stealCd: 0, warned: false };
  state.banner = null;
  state.log = [
    { sol: 2, text: 'Sold 8 ore at Emberlight Station (+112cr).' },
    { sol: 2, text: 'Anomaly charted near Rust Hollow (+5 data).' },
    { sol: 1, text: 'Surveyed Pale Tarn — 3 stars.' },
    { sol: 1, text: 'Left Emberlight Station.' },
  ];
  state.flash = '';
}

function applyYard(state) {
  state.mode = 'shop';
  state.time = 208;
  state.sol = 3;
  state.solTimeLeft = 54;
  state.fuel = 48;
  state.credits = 860;
  state.ore = 14;
  state.helium = 6;
  state.data = 22;
  setUpgrades(state, ['scanner2', 'tank']);
  setWorlds(state, ['w0', 'w1', 'w2', 'w3', 'w4', 'w5'], { w0: 3, w1: 3, w2: 3, w3: 5, w4: 4, w5: 3 });
  setMissions(state, ['launch', 'survey3', 'anomaly', 'ore10', 'sale', 'helium5', 'scanner'], { survey7: 6, data20: 0, farbelt: 0 });
  setAchievements(state, ['firstlight', 'firstscan', 'firstsale', 'rockhound']);
  state.stats = { fuelBurned: 210, oreMined: 26, heliumMined: 8, dataSold: 0, scans: 11, discoveries: 6, anomalies: 1, missionsDone: 7, upgradesOwned: 2 };
  state.world.anomalies[0].found = true;
  state.ship.x = 2560; state.ship.y = 1500;
  state.ship.vx = 0; state.ship.vy = 0;
  state.ship.angle = -Math.PI / 2;
  state.ship.thrusting = false;
  state.ship.trail = [];
  state.navTarget = null;
  state.scan = { active: false, x: 0, y: 0, r: 0, maxR: 0 };
  state.raider = { active: false, x: 2700, y: 900, vx: 0, vy: 0, angle: 0, chasing: false, stealCd: 0, warned: false };
  state.shopStation = state.world.stations[1];
  state.banner = null;
  state.log = [
    { sol: 3, text: 'Docked at Far Belt Refinery.' },
    { sol: 3, text: 'Sold 12 ore (+132cr).' },
    { sol: 2, text: 'Scanner Mk II installed (200cr).' },
    { sol: 2, text: 'First sale: 8 ore (+112cr).' },
    { sol: 1, text: 'Left Emberlight Station.' },
  ];
  state.flash = '';
}

function applyEnd(state) {
  state.mode = 'end';
  state.endReason = 'atlas';
  state.time = 720;
  state.sol = 6;
  state.solTimeLeft = 0;
  state.fuel = 34;
  state.credits = 2310;
  state.ore = 0;
  state.helium = 0;
  state.data = 0;
  setUpgrades(state, ['tank', 'engine', 'scanner2', 'scanner3', 'shield', 'cargo', 'refinery', 'scoop']);
  const allWorlds = state.world.worlds.map((w) => w.id);
  setWorlds(state, allWorlds, { w0: 3, w1: 3, w2: 3, w3: 5, w4: 4, w5: 3, w6: 4, w7: 5, w8: 4, w9: 3, w10: 4, w11: 5, w12: 3, w13: 5 });
  setMissions(state, state.missions.map((m) => m.id), {});
  setAchievements(state, state.achievements.map((a) => a.id));
  state.stats = { fuelBurned: 1180, oreMined: 64, heliumMined: 33, dataSold: 41, scans: 38, discoveries: 14, anomalies: 3, missionsDone: 16, upgradesOwned: 8 };
  for (const a of state.world.anomalies) a.found = true;
  state.ship.x = 3300; state.ship.y = 1200;
  state.ship.vx = 0; state.ship.vy = 0;
  state.ship.angle = -Math.PI / 2;
  state.ship.thrusting = false;
  state.ship.trail = [];
  state.navTarget = null;
  state.scan = { active: false, x: 0, y: 0, r: 0, maxR: 0 };
  state.raider = { active: false, x: 2700, y: 900, vx: 0, vy: 0, angle: 0, chasing: false, stealCd: 0, warned: false };
  state.banner = null;
  state.log = [
    { sol: 6, text: 'Atlas complete — all 14 worlds surveyed.' },
    { sol: 6, text: 'Sold the last of the helium-3 (+342cr).' },
    { sol: 5, text: 'Charted Kestrel Deep — helium-3 rich.' },
    { sol: 5, text: 'Engine Mk II installed.' },
    { sol: 4, text: 'Reached the Far Belt.' },
  ];
  state.flash = '';
}
