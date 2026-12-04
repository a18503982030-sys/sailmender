// SAILMENDER — main.js: state, the game loop and the rules that tie
// the systems together: the Sol clock, the flare tide, the Unravellers,
// pickups, docking, landing, the sail fray and the end of the run.
import { SOL_SECONDS, TOTAL_SOLS, KEYS, FIELD_MEND_FIBER, FIELD_MEND_GAIN, LAND_MAX_SPEED, STAR_X, STAR_Y } from './config.js';
import { buildWorld, planetPos, pickupPos } from './sectors.js';
import { discoveryCount } from './discoveries.js';
import { newShip, applyThrust, updateDrift, nearestStation, nearestPlanet, shipUpgrades } from './flight.js';
import { sailIntegrity, mendSailWithFibre } from './sailIntegrity.js';
import { scanBody, updateScan, revealAnomaly } from './scanner.js';
import { newProgress, tickMissions, setMission, grantMedal } from './missions.js';
import { addLog } from './discoveryLog.js';
import { updateHud } from './hud.js';
import { sfx, ensureAudio, toggleMute } from './audio.js';
import { render } from './render.js';
import { createInput, canvasPoint, handleClick, trade } from './hud.js';

export function createState() {
  const world = buildWorld();
  const progress = newProgress();
  const state = {
    mode: 'title',
    paused: false,
    time: 0,
    sol: 1,
    solTimeLeft: SOL_SECONDS,
    light: 100,
    credits: 120,
    ore: 0,
    sungas: 0,
    data: 0,
    fiber: 2,
    ship: newShip(1550, 1240),
    world,
    navTarget: null,
    routeTarget: null,
    coverTitle: false,
    scan: { active: false, x: 0, y: 0, r: 0, maxR: 0 },
    banner: null,
    log: [],
    flash: '',
    flashT: 0,
    shopStation: null,
    landing: null,
    endReason: null,
    camX: 0,
    camY: 0,
    raider: { active: false, x: 0, y: 0, vx: 0, vy: 0, warned: false, stripped: false, chaseT: 0 },
    stats: {
      lightBurned: 0, oreGathered: 0, sungasGathered: 0, scans: 0,
      discoveries: 0, sales: 0, dataDelivered: 0, outran: 0, frayTotal: 0,
    },
    ...progress,
  };
  addLog(state, 'Cast off aboard the THREADBARE — a sail woven by hand.');
  return state;
}

function makeFx(state) {
  return {
    banner(title, sub) { state.banner = { title, sub, t: 0 }; },
    log(text) { addLog(state, text); },
    sfx(name) { sfx(name); },
    achievement(id) { grantMedal(state, id, this); },
  };
}

function endRun(state, fx, reason) {
  if (state.mode === 'end') return;
  state.mode = 'end';
  state.endReason = reason;
  if (reason === 'survivor' || reason === 'atlas') grantMedal(state, 'survivor', fx);
  fx.sfx('end');
}

export function finalScore(state) {
  const medals = state.medals.filter((a) => a.earned).length;
  const stars = state.world.worlds.reduce((n, w) => n + Math.round(w.surveyed / 20), 0);
  return state.credits
    + state.missions.filter((m) => m.done).length * 100
    + stars * 10
    + medals * 40
    + Math.round(sailIntegrity(state.ship)) * 2;
}

function spawnRaider(state) {
  const a = Math.random() * Math.PI * 2;
  state.raider = {
    active: true, warned: false, stripped: false, chaseT: 0,
    x: state.ship.x + Math.cos(a) * 700,
    y: state.ship.y + Math.sin(a) * 700,
    vx: 0, vy: 0,
  };
  addLog(state, 'The Unravellers are unpicking a course toward you.');
}

function updateRaider(state, dt, fx) {
  const r = state.raider;
  if (!r.active) {
    if (state.sol >= 2 && Math.random() < dt * 0.008) spawnRaider(state);
    return;
  }
  const dx = state.ship.x - r.x, dy = state.ship.y - r.y;
  const d = Math.hypot(dx, dy) || 1;
  r.vx += (dx / d) * 150 * dt;
  r.vy += (dy / d) * 150 * dt;
  const sp = Math.hypot(r.vx, r.vy);
  const cap = 235;
  if (sp > cap) { r.vx *= cap / sp; r.vy *= cap / sp; }
  r.x += r.vx * dt;
  r.y += r.vy * dt;
  r.chaseT += dt;
  const shipSpeed = Math.hypot(state.ship.vx, state.ship.vy);
  if (d < 300 && !r.warned) {
    r.warned = true;
    fx.banner('THE UNRAVELLERS', 'They are unpicking your wake — outrun them or carry a Guard Selvage.');
    fx.sfx('warn');
  }
  if (d < 46 && !r.stripped) {
    r.stripped = true;
    const up = shipUpgrades(state);
    if (up.shield) {
      fx.log('The Unravellers reached you — the Guard Selvage held.');
    } else {
      const lostFiber = Math.min(state.fiber, 4);
      const lostOre = Math.min(state.ore, 5);
      state.fiber -= lostFiber;
      state.ore -= lostOre;
      fx.banner('SAIL UNPICKED', 'The Unravellers stripped ' + lostFiber + ' fiber and ' + lostOre + ' ore.');
      fx.log('Unravellers stripped ' + lostFiber + ' fiber, ' + lostOre + ' ore.');
      fx.sfx('hit');
    }
  }
  if ((shipSpeed > 245 && d > 420) || r.chaseT > 45) {
    r.active = false;
    if (r.warned && shipSpeed > 200) {
      state.stats.outran += 1;
      grantMedal(state, 'choirdodger', fx);
      fx.log('Outran the Unravellers.');
    }
  }
}

function updatePickups(state, fx) {
  const up = shipUpgrades(state);
  for (const p of state.world.pickups) {
    if (p.taken) continue;
    const pos = pickupPos(state.world, p);
    const d = Math.hypot(pos.x - state.ship.x, pos.y - state.ship.y);
    if (d >= 30) continue;
    if (p.kind === 'ore') {
      if (state.ore >= up.oreCap) { state.flash = 'Ore pockets full.'; continue; }
      state.ore += 1; state.stats.oreGathered += 1;
    } else if (p.kind === 'sungas') {
      if (state.sungas >= up.sungasCap) { state.flash = 'Sungas cells full.'; continue; }
      state.sungas += 1; state.stats.sungasGathered += 1;
    } else {
      state.fiber += 1;
      fx.log('Gathered a tuft of loom fiber (+1).');
    }
    p.taken = true;
    fx.sfx('pickup');
  }
}

export function landOn(state, w, fx) {
  state.mode = 'landing';
  state.landing = w;
  if (!w.discoveries[0].found) revealAnomaly(state, w, 0, fx);
  if (!w.discoveries[1].found) revealAnomaly(state, w, 1, fx);
  if (!w.landed) {
    w.landed = true;
    state.fiber += w.fiber;
    addLog(state, 'Landed on ' + w.name + ' — gathered ' + w.fiber + ' loom fiber.');
  } else {
    addLog(state, 'Landed on ' + w.name + '.');
  }
  fx.sfx('survey');
}

function fieldMend(state, fx) {
  if (sailIntegrity(state.ship) >= 99.9) { state.flash = 'The sail is whole.'; return; }
  if (state.fiber < FIELD_MEND_FIBER) { state.flash = 'Field mend needs ' + FIELD_MEND_FIBER + ' fiber.'; return; }
  state.fiber -= FIELD_MEND_FIBER;
  mendSailWithFibre(state.ship, FIELD_MEND_GAIN);
  fx.log('Field-mended the sail with ' + FIELD_MEND_FIBER + ' fiber (+' + FIELD_MEND_GAIN + '%).');
  fx.sfx('buy');
}

function update(state, dt, input) {
  const fx = makeFx(state);
  if (state.banner) { state.banner.t += dt; if (state.banner.t > 3.4) state.banner = null; }
  if (state.flash !== state._lastFlash) { state._lastFlash = state.flash; state.flashT = 2.5; }
  if (state.flashT > 0) state.flashT -= dt;
  if (state.mode !== 'play' || state.paused) return;
  state.time += dt;
  state.world.time = state.time;
  state.solTimeLeft -= dt;
  if (state.solTimeLeft <= 0) {
    if (state.sol >= TOTAL_SOLS) {
      endRun(state, fx, discoveryCount(state.world) >= 28 ? 'atlas' : 'survivor');
      return;
    }
    state.sol += 1;
    state.solTimeLeft = SOL_SECONDS;
    const up = shipUpgrades(state);
    const tax = 2 * state.sol * (up.plating ? 0.5 : 1);
    state.ship.panels = state.ship.panels.map((p) => Math.max(0, p - tax));
    addLog(state, 'Sol ' + state.sol + ': the star flares — the tide frays every panel by ' + tax.toFixed(0) + '%.');
    fx.banner('SOL ' + state.sol + ' — THE FLARE TIDE RISES', 'Light cells +2cr, fray +12% — sell before the tide turns.');
    fx.sfx('tide');
  }
  applyThrust(state, input, dt);
  updateDrift(state, dt);
  // the planet under the mouse gets a priced route preview
  if (input.mouse) {
    const wx = input.mouse.x + state.camX, wy = input.mouse.y - 46 + state.camY;
    let best = null, bd = 120;
    for (const w of state.world.worlds) {
      const c = planetPos(w, state.time);
      const d = Math.hypot(c.x - wx, c.y - wy);
      if (d < bd) { bd = d; best = w; }
    }
    state.routeTarget = best;
  }
  updateScan(state, dt, fx);
  updatePickups(state, fx);
  updateRaider(state, dt, fx);
  const home = state.world.stations[0];
  if (Math.hypot(state.ship.x - home.x, state.ship.y - home.y) > 200) {
    if (!state.missions.find((m) => m.id === 'launch').done) {
      setMission(state, 'launch', 1);
      grantMedal(state, 'firstlight', fx);
    }
  }
  if (state.stats.scans > 0) grantMedal(state, 'firstscan', fx);
  tickMissions(state, fx);
  if (state.missions.find((m) => m.id === 'atlas').done) { endRun(state, fx, 'atlas'); return; }
  if (sailIntegrity(state.ship) <= 0) { endRun(state, fx, 'torn'); return; }
  const sp = Math.hypot(state.ship.vx, state.ship.vy);
  if (state.light <= 0 && sp < 4 && state.fiber < FIELD_MEND_FIBER && nearestStation(state).dist > 130) {
    endRun(state, fx, 'adrift');
  }
  state.camX = Math.max(0, Math.min(3600 - 980, state.ship.x - 490));
  state.camY = Math.max(0, Math.min(2400 - 754, state.ship.y - 377));
}

function onKey(state, code, input) {
  const fx = makeFx(state);
  ensureAudio();
  if (state.mode === 'title') {
    if (code === 'Enter') { state.mode = 'play'; fx.sfx('start'); }
    return;
  }
  if (code === KEYS.mute) { toggleMute(); return; }
  if (state.mode === 'end') {
    if (code === KEYS.restart) location.reload();
    return;
  }
  if (code === KEYS.restart && state.mode === 'play') { location.reload(); return; }
  if (state.mode === 'map') {
    if (code === KEYS.map || code === KEYS.close) state.mode = 'play';
    return;
  }
  if (state.mode === 'atlas') {
    if (code === KEYS.atlas || code === KEYS.close) state.mode = 'play';
    return;
  }
  if (state.mode === 'landing') {
    if (code === KEYS.dock || code === KEYS.close) {
      state.mode = 'play';
      state.ship.vy -= 60;
      addLog(state, 'Lifted off from ' + state.landing.name + '.');
      state.landing = null;
    }
    return;
  }
  if (state.mode === 'shop') {
    if (code === KEYS.dock || code === KEYS.close) { state.mode = 'play'; state.shopStation = null; return; }
    trade(state, code, fx);
    return;
  }
  if (state.mode !== 'play') return;
  if (code === KEYS.pause) { state.paused = !state.paused; return; }
  if (state.paused) return;
  if (code === KEYS.map) { state.mode = 'map'; return; }
  if (code === KEYS.atlas) { state.mode = 'atlas'; return; }
  if (code === KEYS.scan) { if (scanBody(state)) fx.sfx('scan'); return; }
  if (code === KEYS.mend) { fieldMend(state, fx); return; }
  if (code === KEYS.dock) {
    const near = nearestStation(state);
    if (near.dist < 130) { state.mode = 'shop'; state.shopStation = near.station; fx.sfx('dock'); return; }
    const np = nearestPlanet(state);
    const speed = Math.hypot(state.ship.vx, state.ship.vy);
    if (np.world && np.dist < np.world.r + 30) {
      if (speed > LAND_MAX_SPEED) { state.flash = 'Too fast to land — slow below ' + LAND_MAX_SPEED + '.'; return; }
      landOn(state, np.world, fx);
      return;
    }
    state.flash = 'Nothing to dock with or land on here.';
  }
}

// ----------------------------------------------------------------
// screenshot presets (?shot=cover|banner|landing|atlas|map): a
// frozen late-game frame, composed from real state — never edited
// pixels. lateGame() plays the run forward on paper: Sol 4 of 6,
// most of the atlas charted, the Unravellers already outrun once.
// ----------------------------------------------------------------
function setShotMission(state, id, progress, done) {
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
  setShotMission(state, 'kestrel', 0, false);
  setShotMission(state, 'engine', 0, false);
  setShotMission(state, 'atlas', 25, false);
  setShotMission(state, 'rich', 1500, true);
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

function applyShot(state, name) {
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
    setShotMission(state, 'atlas', 24, false);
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
    // short log lines on the cover — a few words each, readable small
    state.log = [
      { sol: 2, text: 'Long Shuttle Mk II fitted' },
      { sol: 3, text: 'Outran the Unravellers' },
      { sol: 4, text: '◆ Found: The Hollow Choir' },
      { sol: 4, text: 'Ore sold — +150cr' },
    ];
    state.logSeq = 5;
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

export function boot(canvas) {
  const ctx = canvas.getContext('2d');
  const state = createState();
  const input = createInput(canvas);
  const params = new URLSearchParams(location.search);
  const shot = params.get('shot');
  input.onKey = (code) => onKey(state, code, input);
  canvas.addEventListener('mousedown', (ev) => {
    ensureAudio();
    const pt = canvasPoint(canvas, ev);
    if (state.mode === 'shop') { handleClick(state, pt, makeFx(state)); return; }
    if (state.mode === 'play' && !state.paused) {
      for (const w of state.world.worlds) {
        const c = planetPos(w, state.time);
        const sx = c.x - state.camX, sy = c.y - state.camY + 46;
        if (Math.hypot(pt.x - sx, pt.y - sy) < Math.max(24, w.r)) {
          state.navTarget = { x: c.x, y: c.y };
          addLog(state, 'Autopilot set for ' + w.name + ' (' + w.au.toFixed(2) + ' AU).');
          return;
        }
      }
      for (const s of state.world.stations) {
        const sx = s.x - state.camX, sy = s.y - state.camY + 46;
        if (Math.hypot(pt.x - sx, pt.y - sy) < 26) {
          state.navTarget = { x: s.x, y: s.y };
          return;
        }
      }
    }
  });
  if (shot) {
    applyShot(state, shot);
    state.frozen = true;
    render(state, ctx);
    updateHud(state);
    document.title = 'SAILMENDER — ' + shot;
    window.SAILMENDER = { state, input };
    return { state, input };
  }
  window.SAILMENDER = { state, input };
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(state, dt, input);
    render(state, ctx);
    updateHud(state);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return { state, input };
}

const canvasEl = document.getElementById('game');
if (canvasEl) boot(canvasEl);
