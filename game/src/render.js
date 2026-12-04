// EMBERLIGHT SURVEY — render.js: everything the player sees.
// One canvas, one camera, one source of truth: the HUD, the side bar, the
// log and the ledger all read the same state object, so a screenshot can
// never show a number the game does not actually hold.
import { VIEW_W, VIEW_H, GAME_NAME, GAME_TAGLINE, RIVAL_NAME, FUEL_TIDE_NOTE } from './config.js';
import { fuelPrice, orePrice, heliumPrice, DATA_PRICE } from './config.js';
import { surveyedCount, totalStars } from './world.js';
import { ledgerLines } from './log.js';
import { scanRange } from './scan.js';

const TOP_H = 46;
const SIDE_W = 300;
const BOT_H = 30;

const KIND_COLOR = { rock: '#b0703c', ice: '#9fd8ff', gas: '#c07dff', ember: '#ff7a2a' };

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(6,12,26,0.82)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(120,180,255,0.25)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}

function bar(ctx, x, y, w, h, frac, color) {
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, h);
}

export function render(state, ctx) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#050914';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  if (state.mode === 'title') { drawTitle(state, ctx); return; }
  drawSpace(state, ctx);
  drawTopBar(state, ctx);
  drawSideBar(state, ctx);
  drawLogPanel(state, ctx);
  drawLedgerPanel(state, ctx);
  drawHotkeys(state, ctx);
  drawBanner(state, ctx);
  if (state.mode === 'shop') drawShop(state, ctx);
  if (state.mode === 'end') drawEnd(state, ctx);
  if (state.paused) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 34px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED — press P to resume', VIEW_W / 2, VIEW_H / 2);
    ctx.textAlign = 'left';
  }
}

function camera(state) {
  const s = state.ship;
  return {
    x: Math.max(0, Math.min(3600 - (VIEW_W - SIDE_W), s.x - (VIEW_W - SIDE_W) / 2)),
    y: Math.max(0, Math.min(2400 - VIEW_H, s.y - VIEW_H / 2)),
  };
}

function drawSpace(state, ctx) {
  const cam = camera(state);
  state.cam = cam;
  ctx.save();
  // Starfield with a slow twinkle.
  for (const st of state.world.stars) {
    const sx = st.x - cam.x, sy = st.y - cam.y;
    if (sx < -4 || sx > VIEW_W - SIDE_W + 4 || sy < -4 || sy > VIEW_H + 4) continue;
    const tw = 0.45 + 0.55 * Math.abs(Math.sin(state.time * 0.7 + st.tw));
    ctx.globalAlpha = tw;
    ctx.fillStyle = '#cfe6ff';
    ctx.fillRect(sx, sy, st.r, st.r);
  }
  ctx.globalAlpha = 1;
  // Ore and helium pickups.
  for (const f of state.world.oreFields) {
    if (f.taken) continue;
    const sx = f.x - cam.x, sy = f.y - cam.y;
    if (sx < 0 || sx > VIEW_W - SIDE_W || sy < 0 || sy > VIEW_H) continue;
    const p = 0.6 + 0.4 * Math.sin(state.time * 2 + f.pulse);
    ctx.fillStyle = f.kind === 'ore' ? '#ffb347' : '#7df9ff';
    ctx.globalAlpha = p;
    ctx.beginPath(); ctx.arc(sx, sy, f.kind === 'ore' ? 4 : 5, 0, 6.29); ctx.fill();
    ctx.globalAlpha = 1;
  }
  // Anomaly sites pulse.
  for (const a of state.world.anomalies) {
    const sx = a.x - cam.x, sy = a.y - cam.y;
    if (a.found) continue;
    ctx.strokeStyle = '#ff5df2';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(sx, sy, 12 + 4 * Math.sin(state.time * 3), 0, 6.29); ctx.stroke();
    ctx.fillStyle = '#ff5df2';
    ctx.font = '11px monospace'; ctx.textAlign = 'center';
    ctx.fillText('? ANOMALY', sx, sy - 20);
    ctx.textAlign = 'left';
  }
  // Worlds.
  for (const w of state.world.worlds) {
    const sx = w.x - cam.x, sy = w.y - cam.y;
    if (sx < -80 || sx > VIEW_W - SIDE_W + 80 || sy < -80 || sy > VIEW_H + 80) continue;
    const col = KIND_COLOR[w.kind] || '#888';
    const g = ctx.createRadialGradient(sx - w.radius * 0.3, sy - w.radius * 0.3, 2, sx, sy, w.radius);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.25, col);
    g.addColorStop(1, '#0a0f22');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(sx, sy, w.radius, 0, 6.29); ctx.fill();
    if (w.kind === 'gas') {
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(sx, sy, w.radius + 12, 7, -0.4, 0, 6.29); ctx.stroke();
    }
    if (w.locked && !state.upgrades.some((u) => (u.id === 'scanner2' || u.id === 'scanner3') && u.owned) && surveyedCount(state.world) < 5) {
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.beginPath(); ctx.arc(sx, sy, w.radius, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#ffb347';
      ctx.font = 'bold 11px monospace'; ctx.textAlign = 'center';
      ctx.fillText('LOCKED', sx, sy + 4);
      ctx.textAlign = 'left';
    }
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px monospace'; ctx.textAlign = 'center';
    ctx.fillText(w.name.toUpperCase(), sx, sy - w.radius - 8);
    if (w.surveyed >= 100) {
      ctx.fillStyle = '#ffd34d';
      ctx.font = '12px monospace';
      ctx.fillText('★'.repeat(w.stars) + '☆'.repeat(5 - w.stars), sx, sy + w.radius + 16);
    } else if (w.surveyed > 0) {
      ctx.fillStyle = '#9fd8ff';
      ctx.font = '11px monospace';
      ctx.fillText('SURVEY ' + Math.round(w.surveyed) + '%', sx, sy + w.radius + 16);
    }
    ctx.textAlign = 'left';
  }
  // Stations.
  for (const st of state.world.stations) {
    const sx = st.x - cam.x, sy = st.y - cam.y;
    ctx.strokeStyle = '#57d9ff';
    ctx.lineWidth = 3;
    ctx.strokeRect(sx - 34, sy - 14, 68, 28);
    ctx.fillStyle = '#57d9ff';
    ctx.font = 'bold 11px monospace'; ctx.textAlign = 'center';
    ctx.fillText(st.name.toUpperCase(), sx, sy - 22);
    ctx.font = '10px monospace';
    ctx.fillText(st.home ? 'HOME • DOCK [F]' : 'REFINERY • DOCK [F]', sx, sy + 30);
    ctx.textAlign = 'left';
  }
  // Nav target line.
  if (state.navTarget) {
    const tx = state.navTarget.x - cam.x, ty = state.navTarget.y - cam.y;
    ctx.strokeStyle = 'rgba(255,211,77,0.8)';
    ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.moveTo(state.ship.x - cam.x, state.ship.y - cam.y); ctx.lineTo(tx, ty); ctx.stroke();
    ctx.setLineDash([]);
  }
  // Scan ring with range feedback.
  if (state.scan.active) {
    const sx = state.scan.x - cam.x, sy = state.scan.y - cam.y;
    ctx.strokeStyle = 'rgba(87,217,255,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(sx, sy, state.scan.r, 0, 6.29); ctx.stroke();
    ctx.strokeStyle = 'rgba(87,217,255,0.25)';
    ctx.beginPath(); ctx.arc(sx, sy, state.scan.maxR, 0, 6.29); ctx.stroke();
    ctx.fillStyle = '#57d9ff';
    ctx.font = '11px monospace';
    ctx.fillText('SCAN ' + Math.round(state.scan.r) + ' / ' + state.scan.maxR, sx + 12, sy - state.scan.r - 6);
  } else {
    ctx.strokeStyle = 'rgba(87,217,255,0.18)';
    ctx.beginPath(); ctx.arc(state.ship.x - cam.x, state.ship.y - cam.y, scanRange(state), 0, 6.29); ctx.stroke();
  }
  drawRaider(state, ctx, cam);
  drawShip(state, ctx, cam);
  ctx.restore();
}

function drawShip(state, ctx, cam) {
  const s = state.ship;
  const sx = s.x - cam.x, sy = s.y - cam.y;
  for (const p of s.trail) {
    ctx.fillStyle = 'rgba(255,154,60,' + (p.t * 1.2).toFixed(2) + ')';
    ctx.beginPath(); ctx.arc(p.x - cam.x, p.y - cam.y, 3 + p.t * 4, 0, 6.29); ctx.fill();
  }
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(s.angle + Math.PI / 2);
  if (s.thrusting) {
    ctx.fillStyle = '#ff9a3c';
    ctx.beginPath(); ctx.moveTo(-6, 10); ctx.lineTo(0, 24 + Math.random() * 8); ctx.lineTo(6, 10); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#e8f2ff';
  ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(10, 10); ctx.lineTo(0, 5); ctx.lineTo(-10, 10); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ff9a3c';
  ctx.beginPath(); ctx.arc(0, -2, 3, 0, 6.29); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 11px monospace'; ctx.textAlign = 'center';
  ctx.fillText('YOU', sx, sy - 22);
  ctx.textAlign = 'left';
}

function drawRaider(state, ctx, cam) {
  const r = state.raider;
  if (!r.active) return;
  const sx = r.x - cam.x, sy = r.y - cam.y;
  if (sx < -60 || sx > VIEW_W - SIDE_W + 60 || sy < -60 || sy > VIEW_H + 60) return;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(r.angle);
  ctx.fillStyle = '#ff3b5c';
  ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(9, 8); ctx.lineTo(3, 4); ctx.lineTo(-3, 4); ctx.lineTo(-9, 8); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#ff3b5c';
  ctx.font = 'bold 11px monospace'; ctx.textAlign = 'center';
  ctx.fillText(RIVAL_NAME + ' RAIDER', sx, sy - 20);
  ctx.textAlign = 'left';
}

function drawTopBar(state, ctx) {
  ctx.fillStyle = '#0a1226';
  ctx.fillRect(0, 0, VIEW_W, TOP_H);
  ctx.fillStyle = '#ff9a3c';
  ctx.font = 'bold 15px monospace';
  ctx.fillText(GAME_NAME, 12, 29);
  const up = state.upgrades.filter((u) => u.owned).length;
  let x = 225;
  const cell = (label, value, color, w) => {
    ctx.fillStyle = '#8fa8c8';
    ctx.font = '10px monospace';
    ctx.fillText(label, x, 15);
    ctx.fillStyle = color || '#fff';
    ctx.font = 'bold 15px monospace';
    ctx.fillText(value, x, 33);
    x += w;
  };
  cell('FUEL', Math.floor(state.fuel) + '/' + state.fuelMax, state.fuel < 25 ? '#ff5d5d' : '#ffd34d', 100);
  bar(ctx, x - 100, 38, 80, 4, state.fuel / state.fuelMax, state.fuel < 25 ? '#ff5d5d' : '#ffd34d');
  cell('CREDITS', state.credits + 'cr', '#7dff9a', 100);
  cell('ORE', String(state.ore), '#ffb347', 60);
  cell('HELIUM-3', String(state.helium), '#7df9ff', 80);
  cell('DATA', String(state.data), '#c07dff', 60);
  cell('SOL', state.sol + '/6', '#fff', 60);
  cell('TIME', fmtTime(state.solTimeLeft), '#fff', 70);
  const done = state.missions.filter((m) => m.done).length;
  cell('MISSIONS', done + '/16', '#7dff9a', 90);
  cell('SURVEY ★', totalStars(state.world) + '/70', '#ffd34d', 85);
  ctx.fillStyle = '#8fa8c8';
  ctx.font = '10px monospace';
  ctx.fillText('UPGRADES', x, 15);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px monospace';
  const rankStars = '★'.repeat(Math.min(5, Math.floor(done / 4))) + '☆'.repeat(5 - Math.min(5, Math.floor(done / 4)));
  ctx.fillText(up + '/9 ' + rankStars, x, 33);
  if (state.flash) {
    ctx.fillStyle = '#ff5d5d';
    ctx.font = 'bold 12px monospace';
    ctx.fillText(state.flash, 12, TOP_H + 16);
  }
}

function drawSideBar(state, ctx) {
  const x = VIEW_W - SIDE_W, y = TOP_H;
  panel(ctx, x, y, SIDE_W, VIEW_H - TOP_H - BOT_H);
  ctx.fillStyle = '#ffd34d';
  ctx.font = 'bold 13px monospace';
  ctx.fillText('MISSIONS  (' + state.missions.filter((m) => m.done).length + '/16)', x + 12, y + 22);
  let my = y + 42;
  ctx.font = '11px monospace';
  for (const m of state.missions) {
    ctx.fillStyle = m.done ? '#7dff9a' : '#dfe9ff';
    ctx.fillText((m.done ? '✓ ' : '○ ') + m.name, x + 12, my);
    ctx.fillStyle = m.done ? '#7dff9a' : '#8fa8c8';
    ctx.textAlign = 'right';
    ctx.fillText(Math.min(m.target, m.progress) + '/' + m.target, x + SIDE_W - 12, my);
    ctx.textAlign = 'left';
    my += 20;
  }
  my += 6;
  ctx.fillStyle = '#ffd34d';
  ctx.font = 'bold 13px monospace';
  ctx.fillText('SURVEY STARS  (' + totalStars(state.world) + '/70)', x + 12, my);
  my += 20;
  ctx.font = '10px monospace';
  const worlds = state.world.worlds;
  for (let row = 0; row < 7; row++) {
    for (let col = 0; col < 2; col++) {
      const w = worlds[row * 2 + col];
      if (!w) continue;
      const cx = x + 12 + col * 148;
      ctx.fillStyle = w.surveyed >= 100 ? '#ffd34d' : w.surveyed > 0 ? '#9fd8ff' : '#5a6b8a';
      ctx.fillText(w.name + ' ' + (w.surveyed >= 100 ? '★'.repeat(w.stars) : Math.round(w.surveyed) + '%'), cx, my);
    }
    my += 17;
  }
  my += 8;
  ctx.fillStyle = '#ff3b5c';
  ctx.font = 'bold 11px monospace';
  ctx.fillText('RIVAL: ' + RIVAL_NAME + ' — raiders patrol', x + 12, my);
  my += 16;
  ctx.fillStyle = '#8fa8c8';
  ctx.font = '10px monospace';
  ctx.fillText('the Far Belt. Shield or speed', x + 12, my);
  my += 14;
  ctx.fillText('beats them. They strip cargo.', x + 12, my);
  my += 18;
  const got = state.achievements.filter((a) => a.got).length;
  ctx.fillStyle = '#c07dff';
  ctx.font = 'bold 11px monospace';
  ctx.fillText('ACHIEVEMENTS  ' + got + '/12', x + 12, my);
  my += 16;
  ctx.fillStyle = '#dfe9ff';
  ctx.font = '10px monospace';
  for (const a of state.achievements.filter((a) => a.got).slice(0, 4)) {
    ctx.fillText('★ ' + a.name, x + 12, my);
    my += 14;
  }
}

function drawLogPanel(state, ctx) {
  const x = 12, y = VIEW_H - BOT_H - 158, w = 420, h = 158;
  panel(ctx, x, y, w, h);
  ctx.fillStyle = '#57d9ff';
  ctx.font = 'bold 12px monospace';
  ctx.fillText('DISCOVERY LOG', x + 10, y + 18);
  ctx.font = '11px monospace';
  let ly = y + 38;
  const entries = state.log.slice(0, 6);
  if (entries.length === 0) {
    ctx.fillStyle = '#8fa8c8';
    ctx.fillText('No discoveries yet. Fly out and press E to scan.', x + 10, ly);
  }
  for (const e of entries) {
    ctx.fillStyle = '#dfe9ff';
    ctx.fillText('S' + e.sol + '  ' + e.text, x + 10, ly);
    ly += 19;
  }
}

function drawLedgerPanel(state, ctx) {
  const x = 444, y = VIEW_H - BOT_H - 158, w = VIEW_W - SIDE_W - 444 - 12, h = 158;
  panel(ctx, x, y, w, h);
  const prices = { fuel: fuelPrice(state.sol), ore: orePrice(state.sol), helium: heliumPrice(state.sol), data: DATA_PRICE };
  ctx.fillStyle = '#ffd34d';
  ctx.font = 'bold 12px monospace';
  ctx.fillText("TODAY'S LEDGER — SOL " + state.sol + '  •  ' + FUEL_TIDE_NOTE, x + 10, y + 18);
  ctx.font = 'bold 13px monospace';
  ctx.fillStyle = '#fff';
  ctx.fillText('FUEL ' + prices.fuel + 'cr/10u    ORE ' + prices.ore + 'cr    HELIUM-3 ' + prices.helium + 'cr    DATA ' + prices.data + 'cr', x + 10, y + 44);
  ctx.font = '11px monospace';
  ctx.fillStyle = '#dfe9ff';
  const lines = ledgerLines(state, prices);
  ctx.fillText(lines[1], x + 10, y + 66);
  ctx.fillText(lines[2], x + 10, y + 86);
  ctx.fillStyle = '#7dff9a';
  ctx.fillText('SELL ALL NOW: +' + (state.ore * prices.ore + state.helium * prices.helium + state.data * prices.data) + 'cr   •   REFUEL 10u: -' + prices.fuel + 'cr', x + 10, y + 108);
  ctx.fillStyle = '#ff3b5c';
  ctx.fillText('RIVAL ' + RIVAL_NAME + ': last seen Far Belt — cargo at risk if caught drifting.', x + 10, y + 130);
}

function drawHotkeys(state, ctx) {
  ctx.fillStyle = '#0a1226';
  ctx.fillRect(0, VIEW_H - BOT_H, VIEW_W, BOT_H);
  ctx.fillStyle = '#8fa8c8';
  ctx.font = '11px monospace';
  ctx.fillText('WASD / ARROWS thrust   •   E scan   •   F dock / shop   •   X burn 10 data for 15 fuel   •   CLICK world = autopilot   •   M mute   •   P pause   •   R restart', 12, VIEW_H - 10);
}

function drawBanner(state, ctx) {
  const b = state.banner;
  if (!b || b.t <= 0) return;
  const alpha = Math.min(1, b.t);
  const scale = 1 + Math.max(0, b.t - 2.6) * 0.12;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(VIEW_W / 2 - SIDE_W / 2, 150);
  ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(6,12,26,0.85)';
  const w = 640;
  ctx.fillRect(-w / 2, -34, w, 76);
  ctx.strokeStyle = '#ffd34d';
  ctx.lineWidth = 2;
  ctx.strokeRect(-w / 2, -34, w, 76);
  ctx.fillStyle = '#ffd34d';
  ctx.font = 'bold 26px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(b.text, 0, 0);
  ctx.fillStyle = '#dfe9ff';
  ctx.font = '13px monospace';
  ctx.fillText(b.sub || '', 0, 24);
  ctx.restore();
  ctx.textAlign = 'left';
}

function drawTitle(state, ctx) {
  drawSpace(state, ctx);
  ctx.fillStyle = 'rgba(3,6,16,0.78)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#ff9a3c';
  ctx.font = 'bold 52px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(GAME_NAME, VIEW_W / 2, 170);
  ctx.fillStyle = '#ffd34d';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('14 WORLDS  •  16 MISSIONS  •  9 UPGRADES  •  12 ACHIEVEMENTS', VIEW_W / 2, 210);
  ctx.fillStyle = '#fff';
  ctx.font = '16px monospace';
  ctx.fillText(GAME_TAGLINE, VIEW_W / 2, 250);
  ctx.fillStyle = '#dfe9ff';
  ctx.font = '14px monospace';
  ctx.fillText('Fuel burns. The flare tide raises fuel prices +2cr every Sol.', VIEW_W / 2, 290);
  ctx.fillText('Survey worlds, sell ore and helium-3, buy upgrades — and get home', VIEW_W / 2, 314);
  ctx.fillText('before Sol 6 ends. The VOID CHOIR hunts the Far Belt.', VIEW_W / 2, 338);
  ctx.fillStyle = '#7dff9a';
  ctx.font = 'bold 15px monospace';
  ctx.fillText("TODAY'S PRICES — FUEL 8cr/10u  •  ORE 12cr  •  HELIUM-3 30cr  •  DATA 15cr", VIEW_W / 2, 392);
  ctx.fillStyle = '#fff';
  ctx.font = '14px monospace';
  ctx.fillText('WASD thrust  •  E scan  •  F dock  •  Click a world to autopilot  •  X emergency fuel', VIEW_W / 2, 440);
  const pulse = 0.6 + 0.4 * Math.sin(state.time * 3);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffd34d';
  ctx.font = 'bold 22px monospace';
  ctx.fillText('CLICK OR PRESS ENTER TO LAUNCH', VIEW_W / 2, 510);
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

function drawShop(state, ctx) {
  ctx.fillStyle = 'rgba(3,6,16,0.88)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const w = 680, h = 560, x = (VIEW_W - w) / 2, y = (VIEW_H - h) / 2;
  panel(ctx, x, y, w, h);
  ctx.fillStyle = '#57d9ff';
  ctx.font = 'bold 20px monospace';
  ctx.fillText(state.shopStation.name.toUpperCase() + ' — TRADE & UPGRADES', x + 20, y + 34);
  const prices = { fuel: fuelPrice(state.sol), ore: orePrice(state.sol), helium: heliumPrice(state.sol) };
  ctx.fillStyle = '#fff';
  ctx.font = '13px monospace';
  ctx.fillText('Credits: ' + state.credits + 'cr   •   Fuel: ' + Math.floor(state.fuel) + '/' + state.fuelMax + '   •   Ore: ' + state.ore + '   •   Helium: ' + state.helium + '   •   Data: ' + state.data, x + 20, y + 60);
  ctx.fillStyle = '#ffd34d';
  ctx.fillText('TRADE  (Sol ' + state.sol + ' prices — fuel rises +2cr next Sol)', x + 20, y + 92);
  ctx.fillStyle = '#dfe9ff';
  ctx.font = '12px monospace';
  const trades = [
    '1  Buy 10 fuel — ' + prices.fuel + 'cr',
    '2  Sell all ore — +' + (state.ore * prices.ore) + 'cr  (' + state.ore + ' × ' + prices.ore + 'cr)',
    '3  Sell all helium-3 — +' + (state.helium * prices.helium) + 'cr  (' + state.helium + ' × ' + prices.helium + 'cr)',
    '4  Sell all data — +' + (state.data * DATA_PRICE) + 'cr  (' + state.data + ' × ' + DATA_PRICE + 'cr)',
  ];
  let ty = y + 116;
  for (const t of trades) { ctx.fillText(t, x + 20, ty); ty += 22; }
  ctx.fillStyle = '#ffd34d';
  ctx.font = 'bold 13px monospace';
  ctx.fillText('UPGRADES  (click, or press 5–0 / Q / W / E)', x + 20, ty + 8);
  ty += 34;
  ctx.font = '12px monospace';
  state.shopRows = [];
  const keys = ['5', '6', '7', '8', '9', '0', 'Q', 'W', 'E'];
  state.upgrades.forEach((u, i) => {
    const row = { x: x + 20, y: ty - 14, w: w - 40, h: 24, id: u.id };
    state.shopRows.push(row);
    ctx.fillStyle = u.owned ? '#7dff9a' : '#dfe9ff';
    ctx.fillText('[' + keys[i] + ']  ' + u.name + ' — ' + u.cost + 'cr  ' + (u.owned ? 'OWNED ✓' : u.desc), x + 20, ty);
    ty += 24;
  });
  ctx.fillStyle = '#8fa8c8';
  ctx.font = '12px monospace';
  ctx.fillText('Press 1–4 to trade, click an upgrade to buy it, F / Esc to undock.', x + 20, y + h - 18);
}

function drawEnd(state, ctx) {
  ctx.fillStyle = 'rgba(3,6,16,0.82)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const done = state.missions.filter((m) => m.done).length;
  const got = state.achievements.filter((a) => a.got).length;
  const score = state.credits + done * 100 + surveyedCount(state.world) * 50 + got * 40;
  ctx.fillStyle = '#ffd34d';
  ctx.font = 'bold 40px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(state.endReason === 'atlas' ? 'ATLAS COMPLETE!' : state.endReason === 'stranded' ? 'STRANDED IN THE DARK' : 'THE TIDE HAS TURNED', VIEW_W / 2, 180);
  ctx.fillStyle = '#fff';
  ctx.font = '18px monospace';
  ctx.fillText('Final score: ' + score + '   •   Missions ' + done + '/16   •   Worlds surveyed ' + surveyedCount(state.world) + '/14', VIEW_W / 2, 230);
  ctx.fillText('Credits ' + state.credits + 'cr   •   Survey stars ' + totalStars(state.world) + '/70   •   Achievements ' + got + '/12', VIEW_W / 2, 262);
  ctx.fillStyle = '#dfe9ff';
  ctx.font = '14px monospace';
  const rank = score >= 2600 ? 'S — Master Surveyor' : score >= 2000 ? 'A — Seasoned Chartmaker' : score >= 1400 ? 'B — Solid Drifter' : score >= 800 ? 'C — Rookie Pilot' : 'D — Keep Flying';
  ctx.fillText('Rank: ' + rank, VIEW_W / 2, 310);
  ctx.fillText('Fuel burned: ' + Math.round(state.stats.fuelBurned) + 'u   •   Ore mined: ' + state.stats.oreMined + '   •   Scans: ' + state.stats.scans + '   •   Discoveries: ' + state.stats.discoveries, VIEW_W / 2, 342);
  const pulse = 0.6 + 0.4 * Math.sin(state.time * 3);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffd34d';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('PRESS R TO FLY AGAIN', VIEW_W / 2, 410);
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

export function fmtTime(sec) {
  const s = Math.max(0, Math.ceil(sec));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}
