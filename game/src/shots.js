// SAILMENDER — shots.js: screenshot presets.
// Each preset is a real game state, built from the same fields the live
// game writes: the HUD, the mission list, the log and the ledger all read
// this state, so every number in a screenshot agrees with every other.
// The game freezes on a preset (?shot=...) so the frame is repeatable.
import { planetPos } from './sectors.js';

function setMission(state, id, progress, done) {
  const m = state.missions.find((x) => x.id === id);
  if (m) { m.progress = progress; m.done = done; }
}
function own(state, id) {
  const u = state.upgrades.find((x) => x.id === id);
  if (u) u.owned = true;
}
function earn(state, id) {
  const a = state.medals.find((x) => x.id === id);
  if (a) a.earned = true;
}

// One late-game state shared by the map, fray and atlas shots:
// Sol 4, 12 of 14 planets charted, 25 of 28 discoveries named,
// 13 of 16 missions done, 6 upgrades fitted, 10 medals earned.
function lateGame(state) {
  state.mode = 'play';
  state.time = 137;
  state.world.time = 137;
  state.sol = 4;
  state.solTimeLeft = 73;
  state.light = 62;
  state.credits = 1840;
  state.ore = 18;
  state.sungas = 9;
  state.data = 41;
  state.fiber = 11;
  const charted = ['Emberlight', 'Rust Hollow', 'Pale Tarn', 'Blue Cinder', 'Gravel Choir', 'Moth Lantern', 'Copper Wake', 'Violet Shelf', 'Ashen Gate', 'Quiet Reef', 'Hollow Mass', 'Last Lantern'];
  for (const w of state.world.worlds) {
    if (charted.includes(w.name)) {
      w.surveyed = 100;
      w.discoveries[0].found = true;
      w.discoveries[1].found = true;
    }
  }
  const brass = state.world.worlds.find((w) => w.name === 'Brass Thorn');
  brass.surveyed = 55;
  brass.discoveries[0].found = true;
  const kestrel = state.world.worlds.find((w) => w.name === 'Kestrel Deep');
  kestrel.surveyed = 20;
  state.stats.discoveries = 25;
  state.stats.oreGathered = 34;
  state.stats.sungasGathered = 17;
  state.stats.scans = 26;
  state.stats.sales = 5;
  state.stats.dataDelivered = 24;
  state.stats.outran = 1;
  state.stats.lightBurned = 812;
  state.stats.frayTotal = 96;
  const doneList = ['launch', 'survey3', 'anomaly', 'ore10', 'sale', 'helium5', 'scanner', 'farbelt', 'survey7', 'outrun', 'data20', 'survey11', 'rich'];
  for (const m of state.missions) {
    if (doneList.includes(m.id)) { m.done = true; m.progress = m.target; }
  }
  setMission(state, 'kestrel', 0, false);
  setMission(state, 'engine', 0, false);
  setMission(state, 'atlas', 25, false);
  setMission(state, 'rich', 1500, true);
  for (const id of ['tank', 'scanner2', 'cargo', 'refinery', 'shield', 'scoop']) own(state, id);
  for (const id of ['firstlight', 'firstscan', 'firstsale', 'rockhound', 'heliumhunter', 'fartraveller', 'choirdodger', 'rich', 'cartographer', 'upgrader']) earn(state, id);
  state.log = [
    { sol: 4, text: 'Sold 10 ore at Far Belt Loomyard (+150cr).' },
    { sol: 4, text: 'Discovered “The Hollow Choir” on Hollow Mass (+3 charts).' },
    { sol: 3, text: 'Outran the Unravellers near Brass Thorn.' },
    { sol: 3, text: 'Long Shuttle Mk II fitted — Choir Deep unlocked.' },
    { sol: 2, text: 'First sale: 8 sungas (+256cr).' },
    { sol: 1, text: 'Cast off from Emberlight Loomyard.' },
  ];
}

export function applyShot(state, name) {
  if (name === 'map') {
    lateGame(state);
    state.mode = 'map';
    state.ship.x = 2450;
    state.ship.y = 1560;
    state.ship.panels = [82, 64, 91, 47, 76, 88];
    state.ship.tempK = 402;
    return;
  }
  if (name === 'fray') {
    lateGame(state);
    const hollow = state.world.worlds.find((w) => w.name === 'Hollow Mass');
    const c = planetPos(hollow, state.time);
    state.ship.x = c.x - 26;
    state.ship.y = c.y + 9;
    state.ship.vx = 120;
    state.ship.vy = -60;
    state.ship.thrusting = true;
    state.ship.trail = [];
    for (let i = 0; i < 14; i++) state.ship.trail.push({ x: state.ship.x - i * 9, y: state.ship.y + i * 4 });
    state.ship.panels = [58, 41, 77, 35, 66, 52];
    state.ship.tempK = 503;
    state.ship.shear = 0.44;
    state.ship.nearest = { w: hollow, c, d: 27.5, shear: 0.44 };
    state.banner = { title: 'GRAVITY SHEAR — THE SAIL IS FRAYING', sub: 'Hollow Mass at 0.11 AU • back off or burn through', t: 0.4 };
    state.raider = { active: true, x: state.ship.x - 330, y: state.ship.y + 210, vx: 0, vy: 0, warned: true, stripped: false, chaseT: 5 };
    state.navTarget = { x: 2882, y: 580 };
    state.camX = Math.max(0, Math.min(3600 - 980, state.ship.x - 490));
    state.camY = Math.max(0, Math.min(2400 - 754, state.ship.y - 377));
    return;
  }

  if (name === 'cover') {
    lateGame(state);
    // the cover frame: t=144 puts five planets and the Loomstar in one
    // 980x754 view — Emberlight, Rust Hollow, Pale Tarn, Gravel Choir,
    // Ashen Gate. The ship thrusts across it toward Pale Tarn, its
    // scan ring is biting into Rust Hollow (55% — one discovery named,
    // the deep one still to come), and the route to Pale Tarn is
    // priced on the dashed preview line.
    // (The route target is Ashen Gate, clear of the ledger panel.)
    state.time = 144;
    state.world.time = 144;
    const rust = state.world.worlds.find((w) => w.name === 'Rust Hollow');
    rust.surveyed = 55;
    rust.discoveries[1].found = false;
    state.stats.discoveries = 24;
    setMission(state, 'atlas', 24, false);
    const tarn = state.world.worlds.find((w) => w.name === 'Ashen Gate');
    state.ship.x = 1960;
    state.ship.y = 1010;
    state.ship.vx = 142;
    state.ship.vy = -112;
    state.ship.angle = Math.atan2(-112, 142);
    state.ship.thrusting = true;
    state.ship.trail = [];
    for (let i = 0; i < 18; i++) state.ship.trail.push({ x: state.ship.x - i * 8.7, y: state.ship.y + i * 6.8 });
    state.ship.panels = [82, 64, 91, 47, 76, 88];
    state.ship.tempK = 402;
    state.ship.shear = 0;
    state.scan = { active: true, x: state.ship.x, y: state.ship.y, r: 210, maxR: 416 };
    state.routeTarget = tarn;
    state.coverTitle = true;
    state.camX = 1550;
    state.camY = 550;
    return;
  }
  if (name === 'banner') {
    lateGame(state);
    const hollow = state.world.worlds.find((w) => w.name === 'Hollow Mass');
    const c = planetPos(hollow, state.time);
    state.ship.x = c.x - 26;
    state.ship.y = c.y + 9;
    state.ship.vx = 120;
    state.ship.vy = -60;
    state.ship.thrusting = true;
    state.ship.trail = [];
    for (let i = 0; i < 14; i++) state.ship.trail.push({ x: state.ship.x - i * 9, y: state.ship.y + i * 4 });
    state.ship.panels = [58, 41, 77, 35, 66, 52];
    state.ship.tempK = 503;
    state.ship.shear = 0.44;
    state.ship.nearest = { w: hollow, c, d: 27.5, shear: 0.44 };
    state.banner = { title: 'DISCOVERY: THE HOLLOW CHOIR', sub: 'Hollow Mass  •  +3 charts  •  25 / 28 in the Atlas', t: 0.4 };
    state.camX = Math.max(0, Math.min(3600 - 980, state.ship.x - 490));
    state.camY = Math.max(0, Math.min(2400 - 754, state.ship.y - 377));
    return;
  }
  if (name === 'landing') {
    lateGame(state);
    const hollow = state.world.worlds.find((w) => w.name === 'Hollow Mass');
    hollow.landed = true;
    state.mode = 'landing';
    state.landing = hollow;
    state.fiber = 14;
    state.ship.panels = [88, 79, 92, 70, 84, 90];
    state.log = [
      { sol: 4, text: 'Landed on Hollow Mass — gathered 3 loom fiber.' },
      { sol: 4, text: 'Discovered “A Moon Full of Sungas” on Hollow Mass (+3 charts).' },
      { sol: 4, text: 'Sold 10 ore at Far Belt Loomyard (+150cr).' },
      { sol: 3, text: 'Outran the Unravellers near Brass Thorn.' },
      { sol: 2, text: 'First sale: 8 sungas (+256cr).' },
      { sol: 1, text: 'Cast off from Emberlight Loomyard.' },
    ];
    return;
  }
  if (name === 'atlas') {
    lateGame(state);
    state.mode = 'atlas';
    state.ship.panels = [82, 64, 91, 47, 76, 88];
    state.ship.tempK = 402;
    return;
  }
}
