// EMBERLIGHT SURVEY — main.js: state, the game loop and the rules that
// tie the systems together: the Sol clock, the flare tide, the Void Choir
// raider, pickups, docking and the end of the run.
import { SOL_SECONDS, TOTAL_SOLS, KEYS, fuelPrice } from './config.js';
import { buildWorld, surveyedCount, isWorldOpen } from './world.js';
import { newShip, updateShip, nearestStation, shipUpgrades } from './ship.js';
import { startScan, updateScan } from './scan.js';
import { newProgress, tickMissions, setMission, addMission, buyUpgrade, grantAchievement } from './missions.js';
import { addLog } from './log.js';
import { sfx, ensureAudio, toggleMute } from './audio.js';
import { render } from './render.js';
import { createInput, canvasPoint, handleClick, trade } from './ui.js';
import { applyShot } from './shots.js';

export function createState() {
  const world = buildWorld();
  const progress = newProgress();
  const state = {
    mode: 'title',
    paused: false,
    time: 0,
    sol: 1,
    solTimeLeft: SOL_SECONDS,
    fuel: 100,
    fuelMax: 100,
    credits: 120,
    ore: 0,
    helium: 0,
    data: 0,
    ship: newShip(380, 1150),
    world,
    navTarget: null,
    scan: { active: false, x: 0, y: 0, r: 0, maxR: 0 },
    banner: null,
    log: [],
    flash: '',
    flashT: 0,
    missions: progress.missions,
    upgrades: progress.upgrades,
    achievements: progress.achievements,
    stats: { fuelBurned: 0, oreMined: 0, heliumMined: 0, dataSold: 0, scans: 0, discoveries: 0, anomalies: 0, missionsDone: 0, upgradesOwned: 0 },
    raider: { active: false, x: 2700, y: 900, vx: 0, vy: 0, angle: 0, chasing: false, stealCd: 0, warned: false },
    cam: { x: 0, y: 0 },
    speed: 0,
    shopStation: null,
    shopRows: [],
    endReason: '',
    strandedT: 0,
    frozen: false,
  };
  state.log = [{ sol: 1, text: 'Emberlight Station: fuel 8cr/10u, ore 12cr, helium 30cr. The tide rises every Sol.' }];
  return state;
}

const fx = {
  discovery(state, w) {
    const rich = w.helium >= 6 ? 'HELIUM-3 RICH' : w.ore >= 9 ? 'ORE RICH' : 'CHARTED';
    state.banner = { text: 'DISCOVERED: ' + w.name.toUpperCase() + ' — ' + rich, sub: '+3 survey data  •  ' + surveyedCount(state.world) + ' / 14 worlds surveyed', t: 3.2 };
    addLog(state, 'Discovered ' + w.name + ' — ' + rich.toLowerCase() + ' (+3 data).');
    sfx.discovery();
    grantAchievement(state, 'firstscan');
  },
  anomaly(state, a) {
    state.banner = { text: 'ANOMALY CHARTED', sub: '+5 survey data  •  the sector keeps secrets', t: 3.0 };
    addLog(state, 'Anomaly charted at ' + Math.round(a.x) + ', ' + Math.round(a.y) + ' (+5 data).');
    setMission(state, 'anomaly', 1);
    sfx.discovery();
  },
  emptyScan(state) {
    state.flash = 'Scan clear — nothing new in range. Fly further out.';
    state.flashT = 2.5;
  },
};

function startRun(state) {
  const fresh = createState();
  Object.assign(state, fresh);
  state.mode = 'play';
  addLog(state, 'Left Emberlight Station. Survey the sector before Sol 6 ends.');
  sfx.dock();
}

function endRun(state, reason) {
  if (state.mode === 'end') return;
  state.mode = 'end';
  state.endReason = reason;
  if (reason === 'atlas') grantAchievement(state, 'atlas');
  if (reason === 'time' && state.fuel > 0) grantAchievement(state, 'survivor');
  addLog(state, reason === 'atlas' ? 'Atlas complete — all 14 worlds surveyed.' : 'Run over: ' + reason + '.');
}

function nextSol(state) {
  if (state.sol >= TOTAL_SOLS) { endRun(state, 'time'); return; }
  state.sol += 1;
  state.solTimeLeft = SOL_SECONDS;
  const up = shipUpgrades(state);
  const tax = up.plating ? 2 : 5;
  state.fuel = Math.max(0, state.fuel - tax);
  state.banner = { text: 'SOL ' + state.sol + ' — THE TIDE RISES', sub: 'Fuel now ' + fuelPrice(state.sol) + 'cr/10u  •  flare tax -' + tax + ' fuel', t: 3.2 };
  addLog(state, 'Sol ' + state.sol + ': fuel price now ' + fuelPrice(state.sol) + 'cr/10u. Flare tax -' + tax + ' fuel.');
  sfx.alarm();
}

function updateRaider(state, dt) {
  const r = state.raider;
  if (state.sol < 2 && !r.active) return;
  if (!r.active) {
    r.active = true;
    r.x = state.ship.x + 700; r.y = state.ship.y - 300;
    addLog(state, 'WARNING — VOID CHOIR raider sighted in the Far Belt.');
  }
  const dx = state.ship.x - r.x, dy = state.ship.y - r.y;
  const dist = Math.hypot(dx, dy);
  const speed = 130 + state.sol * 8;
  if (dist < 520) {
    r.chasing = true;
    r.vx = (dx / dist) * speed; r.vy = (dy / dist) * speed;
  } else {
    r.chasing = false;
    const wx = 2700 + 300 * Math.sin(state.time * 0.1);
    const wy = 1100 + 300 * Math.cos(state.time * 0.13);
    const px = wx - r.x, py = wy - r.y, pd = Math.hypot(px, py) || 1;
    r.vx = (px / pd) * 90; r.vy = (py / pd) * 90;
  }
  r.x += r.vx * dt; r.y += r.vy * dt;
  r.angle = Math.atan2(r.vy, r.vx) + Math.PI / 2;
  // Caught: the Choir strips cargo unless the shield is fitted.
  if (dist < 60) {
    r.stealCd -= dt;
    if (r.stealCd <= 0) {
      r.stealCd = 1.2;
      const shield = state.upgrades.some((u) => u.id === 'shield' && u.owned);
      if (!shield && (state.ore > 0 || state.credits > 0)) {
        if (state.ore > 0) { state.ore -= 1; state.stats.oreMined = Math.max(0, state.stats.oreMined - 1); }
        else state.credits = Math.max(0, state.credits - 15);
        state.flash = 'VOID CHOIR stripped your cargo! Shield or speed beats them.';
        state.flashT = 2.5;
        sfx.alarm();
      }
    }
  }
  // Outrun: fast and pulling away while chased.
  if (r.chasing && state.speed > 230 && dist > 300 && dist < 520) {
    setMission(state, 'outrun', 1);
    grantAchievement(state, 'choirdodger');
  }
}

function updatePickups(state) {
  const capOre = state.upgrades.some((u) => u.id === 'cargo' && u.owned) ? 65 : 40;
  const capHe = state.upgrades.some((u) => u.id === 'cargo' && u.owned) ? 35 : 20;
  for (const f of state.world.oreFields) {
    if (f.taken) continue;
    if (Math.hypot(state.ship.x - f.x, state.ship.y - f.y) < 24) {
      if (f.kind === 'ore' && state.ore < capOre) {
        f.taken = true; state.ore += 1; state.stats.oreMined += 1;
        addMission(state, 'ore10', 1);
        sfx.pickup();
      } else if (f.kind === 'helium' && state.helium < capHe) {
        f.taken = true; state.helium += 1; state.stats.heliumMined += 1;
        addMission(state, 'helium5', 1);
        sfx.pickup();
      }
    }
  }
}

function updateSurveyProximity(state, dt) {
  for (const w of state.world.worlds) {
    if (w.surveyed >= 100) continue;
    if (!isWorldOpen(state, w)) continue;
    const d = Math.hypot(state.ship.x - w.x, state.ship.y - w.y);
    if (d < w.radius + 40) {
      w.surveyed = Math.min(100, w.surveyed + 5 * dt);
      if (w.surveyed >= 100 && !w.discovered) {
        w.discovered = true;
        w.stars = 3 + (w.helium >= 6 ? 2 : w.ore >= 9 ? 1 : 0);
        state.data += 3;
        state.stats.discoveries += 1;
        fx.discovery(state, w);
      }
    }
  }
}

function update(state, dt, input) {
  state.time += dt;
  if (state.banner) { state.banner.t -= dt; if (state.banner.t <= 0) state.banner = null; }
  if (state.flashT > 0) { state.flashT -= dt; if (state.flashT <= 0) state.flash = ''; }
  if (state.mode !== 'play' || state.paused || state.frozen) return;
  state.solTimeLeft -= dt;
  if (state.solTimeLeft <= 0) nextSol(state);
  if (state.mode !== 'play') return;
  updateShip(state, dt, input);
  const home = state.world.stations[0];
  if (Math.hypot(state.ship.x - home.x, state.ship.y - home.y) > 200) {
    setMission(state, 'launch', 1);
    grantAchievement(state, 'firstlight');
  }
  updateScan(state, dt, fx);
  updatePickups(state);
  updateSurveyProximity(state, dt);
  updateRaider(state, dt);
  tickMissions(state);
  if (state.missions.every((m) => m.done)) endRun(state, 'atlas');
  // Stranded: no fuel, no data to burn, drifting far from any station.
  if (state.fuel <= 0 && state.data < 10) {
    const near = nearestStation(state);
    if (near.dist > 200) {
      state.strandedT += dt;
      if (state.strandedT > 20) endRun(state, 'stranded');
    } else state.strandedT = 0;
  } else state.strandedT = 0;
}

function salvage(state) {
  if (state.mode !== 'play') return;
  if (state.data < 10) { state.flash = 'Need 10 data to burn for emergency fuel.'; state.flashT = 2.5; return; }
  state.data -= 10;
  state.fuel = Math.min(state.fuelMax, state.fuel + 15);
  addLog(state, 'Burned 10 survey data for 15 emergency fuel.');
  sfx.sale();
}

function openShop(state, station) {
  state.shopStation = station;
  state.mode = 'shop';
  sfx.dock();
}

function closeShop(state) {
  state.mode = 'play';
  state.shopStation = null;
}

export function boot() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const state = createState();
  const input = createInput();
  const params = new URLSearchParams(location.search);
  const shot = params.get('shot');
  if (shot) {
    applyShot(state, shot);
    state.frozen = true;
    render(state, ctx);
    document.title = 'EMBERLIGHT SURVEY — ' + shot;
    window.EMBERLIGHT = { state, input };
    return { state, input };
  }

  const keymap = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right' };
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const dir = keymap[e.code];
    if (dir) { input[dir] = true; e.preventDefault(); }
    if (e.code === 'Enter' && state.mode === 'title') { ensureAudio(); startRun(state); }
    if (e.code === KEYS.restart && (state.mode === 'end' || state.mode === 'play')) { ensureAudio(); startRun(state); }
    if (e.code === KEYS.scan && state.mode === 'play') { ensureAudio(); if (startScan(state)) sfx.scan(); }
    if (e.code === KEYS.dock) {
      if (state.mode === 'shop') closeShop(state);
      else if (state.mode === 'play') {
        const near = nearestStation(state);
        if (near.dist < 130) openShop(state, near.station);
        else { state.flash = 'Too far from a station to dock.'; state.flashT = 2; }
      }
    }
    if (e.code === KEYS.salvage) salvage(state);
    if (e.code === KEYS.mute) { const m = toggleMute(); state.flash = m ? 'Sound muted.' : 'Sound on.'; state.flashT = 1.5; }
    if (e.code === KEYS.pause && state.mode === 'play') state.paused = !state.paused;
    if (e.code === KEYS.close && state.mode === 'shop') closeShop(state);
    if (state.mode === 'shop') {
      const tradeKeys = { Digit1: 'fuel', Digit2: 'ore', Digit3: 'helium', Digit4: 'data' };
      if (tradeKeys[e.code]) { const msg = trade(state, tradeKeys[e.code]); state.flash = msg; state.flashT = 2; sfx.sale(); }
      const upKeys = ['Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'KeyQ', 'KeyW', 'KeyE'];
      const idx = upKeys.indexOf(e.code);
      if (idx >= 0 && state.upgrades[idx]) {
        const res = buyUpgrade(state, state.upgrades[idx].id);
        state.flash = res === 'ok' ? state.upgrades[idx].name + ' installed.' : res === 'already owned' ? 'Already owned.' : 'Not enough credits.';
        state.flashT = 2;
        if (res === 'ok') sfx.mission();
      }
    }
  });
  window.addEventListener('keyup', (e) => {
    const dir = keymap[e.code];
    if (dir) input[dir] = false;
  });
  canvas.addEventListener('click', (e) => {
    ensureAudio();
    const p = canvasPoint(canvas, e.clientX, e.clientY);
    handleClick(state, p.x, p.y, {
      launch: () => startRun(state),
      restart: () => startRun(state),
      openShop: (st) => openShop(state, st),
      buy: (id) => {
        const res = buyUpgrade(state, id);
        state.flash = res === 'ok' ? 'Upgrade installed.' : res === 'already owned' ? 'Already owned.' : 'Not enough credits.';
        state.flashT = 2;
        if (res === 'ok') sfx.mission();
      },
    });
  });

  window.EMBERLIGHT = { state, input };
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(state, dt, input);
    render(state, ctx);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return { state, input };
}

document.addEventListener('DOMContentLoaded', boot);
