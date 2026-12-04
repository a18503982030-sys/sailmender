// SAILMENDER — render.js: everything the player sees on the canvas.
// One source of truth: the world, the side bar and the ledger all read
// the same state object the DOM gauges (hud.js) read, so a screenshot
// can never show a number the game does not actually hold. The look is
// hand-drawn: wobbly planet outlines, a crosshatched woven sail whose
// six panels tint with damage, stitched dashed routes, and a sail
// cross-section panel that shows the ship's side profile.
import {
  VIEW_W, VIEW_H, GAME_NAME, GAME_RULE, RIVAL_NAME, RIVAL_TIP, SECTORS,
  STAR_X, STAR_Y, PX_PER_AU, HEAT_FRAY_K,
} from './config.js';
import { planetPos, pickupPos, sectorOf } from './sectors.js';
import { isWorldOpen, discoveryCount, rarityBySectorDistance } from './discoveries.js';
import { sailIntegrity } from './sailIntegrity.js';
import { nearestStation } from './flight.js';
import { ledgerLines } from './discoveryLog.js';
import { routeSummary } from './routePlanner.js';
import { lightPrice, orePrice, sungasPrice, DATA_PRICE, MEND_PER_FIBER } from './config.js';
import { UPGRADE_KEYS } from './hud.js';

const TOP_H = 46;
const SIDE_W = 300;
const HOT_H = 22;

function fmtTime(s) {
  const t = Math.max(0, Math.ceil(s));
  return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
}
function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(6,12,26,0.82)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(90,130,190,0.5)';
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}
function bar(ctx, x, y, w, h, frac, color) {
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
}
// hand-drawn wobble: a circle whose radius breathes with seeded harmonics
function wobblyCircle(ctx, x, y, r, seed) {
  ctx.beginPath();
  for (let i = 0; i <= 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    const rr = r * (1 + 0.045 * Math.sin(3 * a + seed) + 0.03 * Math.sin(7 * a + seed * 2.7));
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

// the sail cross-section: side profile of the ship and its six panels
function drawSailSection(ctx, state, x, y, w) {
  ctx.fillStyle = '#8fa8c8';
  ctx.font = 'bold 11px monospace';
  ctx.fillText('SAIL SECTION — SIDE VIEW', x, y);
  const ship = state.ship;
  // mast and hull profile
  ctx.strokeStyle = '#c8d6ee';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 26, y + 12);
  ctx.lineTo(x + 26, y + 74);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 6, y + 74);
  ctx.lineTo(x + 52, y + 74);
  ctx.lineTo(x + 44, y + 84);
  ctx.lineTo(x + 14, y + 84);
  ctx.closePath();
  ctx.stroke();
  // six woven panels as a sail grid beside the profile
  const gx = x + 66, gy = y + 10, pw = (w - 76) / 6, ph = 62;
  for (let i = 0; i < 6; i++) {
    const v = ship.panels[i];
    const hue = v > 60 ? '125,255,154' : v > 30 ? '255,179,71' : '255,93,93';
    ctx.fillStyle = 'rgba(' + hue + ',0.20)';
    ctx.fillRect(gx + i * pw, gy, pw - 2, ph);
    ctx.strokeStyle = 'rgba(' + hue + ',0.85)';
    ctx.strokeRect(gx + i * pw + 0.5, gy + 0.5, pw - 3, ph - 1);
    ctx.strokeStyle = 'rgba(230,238,255,0.28)';
    ctx.beginPath();
    for (let k = 1; k < 4; k++) {
      ctx.moveTo(gx + i * pw + 2, gy + (ph / 4) * k);
      ctx.lineTo(gx + (i + 1) * pw - 4, gy + (ph / 4) * k);
      ctx.moveTo(gx + i * pw + (pw / 4) * k, gy + 2);
      ctx.lineTo(gx + i * pw + (pw / 4) * k, gy + ph - 2);
    }
    ctx.stroke();
    // the torn part of the panel is left un woven
    const torn = ph * (1 - v / 100);
    ctx.fillStyle = 'rgba(5,9,20,0.88)';
    ctx.fillRect(gx + i * pw + 1, gy + ph - torn, pw - 4, torn);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 10px monospace';
    ctx.fillText(Math.round(v) + '', gx + i * pw + 4, gy + ph + 13);
  }
  ctx.fillStyle = ship.tempK > HEAT_FRAY_K ? '#ff5d5d' : '#8fa8c8';
  ctx.font = '11px monospace';
  ctx.fillText('SAIL TEMP ' + Math.round(ship.tempK) + ' K' + (ship.tempK > HEAT_FRAY_K ? ' — OVERHEAT: FRAY ×2' : ''), x, y + 108);
  ctx.fillStyle = '#8fa8c8';
  const sd = Math.hypot(ship.x - STAR_X, ship.y - STAR_Y);
  ctx.fillText('LOOMSTAR ' + (sd / PX_PER_AU).toFixed(2) + ' AU • ' + SECTORS[sectorOf(sd)].name, x, y + 124);
}

function drawSideBar(ctx, state) {
  const x = VIEW_W - SIDE_W;
  panel(ctx, x, TOP_H, SIDE_W, VIEW_H - TOP_H - HOT_H);
  let y = TOP_H + 22;
  ctx.fillStyle = '#ffd34d';
  ctx.font = 'bold 12px monospace';
  const done = state.missions.filter((m) => m.done).length;
  ctx.fillText('MISSIONS  (' + done + '/16)', x + 12, y);
  y += 8;
  ctx.font = '11px monospace';
  for (const m of state.missions) {
    y += 16;
    ctx.fillStyle = m.done ? '#7dff9a' : '#aebdd6';
    const label = (m.done ? '✓ ' : '○ ') + m.name;
    ctx.fillText(label.slice(0, 36), x + 12, y);
    ctx.fillStyle = '#8fa8c8';
    const prog = m.id === 'rich' ? Math.min(state.credits, 1500) + '/1500' : m.progress + '/' + m.target;
    ctx.fillText(prog, x + SIDE_W - 12 - ctx.measureText(prog).width, y);
  }
  y += 22;
  ctx.fillStyle = '#ffd34d';
  ctx.font = 'bold 12px monospace';
  ctx.fillText('STAR ATLAS  (' + discoveryCount(state.world) + '/28)', x + 12, y);
  y += 6;
  ctx.font = '10px monospace';
  const worlds = state.world.worlds;
  for (let i = 0; i < worlds.length; i += 2) {
    y += 14;
    for (let k = 0; k < 2 && i + k < worlds.length; k++) {
      const w = worlds[i + k];
      const cx = x + 12 + k * 144;
      const dots = (w.discoveries[0].found ? '●' : '○') + (w.discoveries[1].found ? '●' : '○');
      ctx.fillStyle = w.surveyed >= 100 ? '#ffd34d' : '#7a8aa5';
      ctx.fillText(w.name.slice(0, 13), cx, y);
      ctx.fillStyle = '#c07dff';
      ctx.fillText(dots, cx + 96, y);
    }
  }
  y += 22;
  ctx.fillStyle = '#ff5d7a';
  ctx.font = 'bold 11px monospace';
  ctx.fillText('RIVAL: ' + RIVAL_NAME, x + 12, y);
  ctx.fillStyle = '#aebdd6';
  ctx.font = '10px monospace';
  const words = RIVAL_TIP.split(' ');
  let line = '', ly = y + 14;
  for (const word of words) {
    if ((line + word).length > 42) { ctx.fillText(line, x + 12, ly); ly += 12; line = ''; }
    line += word + ' ';
  }
  if (line) { ctx.fillText(line, x + 12, ly); ly += 12; }
  drawSailSection(ctx, state, x + 12, ly + 12, SIDE_W - 24);
}

function drawLedger(ctx, state) {
  const w = 528, h = 118, x = 440, y = VIEW_H - HOT_H - h - 6;
  panel(ctx, x, y, w, h);
  const L = ledgerLines(state);
  ctx.fillStyle = '#ffd34d';
  ctx.font = 'bold 11px monospace';
  ctx.fillText(L.title.slice(0, 72), x + 10, y + 17);
  ctx.fillStyle = '#e6eeff';
  ctx.font = 'bold 11px monospace';
  ctx.fillText(L.prices, x + 10, y + 38);
  ctx.font = '11px monospace';
  ctx.fillStyle = '#aebdd6';
  ctx.fillText(L.holding.slice(0, 74), x + 10, y + 56);
  ctx.fillText(L.next, x + 10, y + 72);
  ctx.fillStyle = '#7dff9a';
  ctx.fillText(L.sell.slice(0, 74), x + 10, y + 90);
  ctx.fillStyle = '#ff8ab0';
  ctx.fillText('RIVAL ' + RIVAL_NAME + ': last seen unpicking the Tarn Belt — fiber at risk if caught drifting.', x + 10, y + 106);
}

function drawHotkeys(ctx, state) {
  ctx.fillStyle = '#0a1224';
  ctx.fillRect(0, VIEW_H - HOT_H, VIEW_W, HOT_H);
  ctx.fillStyle = '#8fa8c8';
  ctx.font = '11px monospace';
  ctx.fillText('WASD / ARROWS thrust  •  E scan  •  F dock / land  •  X field-mend (3 fiber)  •  M star map  •  B atlas  •  CLICK planet = autopilot  •  N mute  •  P pause  •  R restart', 10, VIEW_H - 7);
  if (state.flash && state.flashT > 0) {
    ctx.fillStyle = '#ffb347';
    ctx.font = 'bold 12px monospace';
    ctx.fillText(state.flash, 700, VIEW_H - 7);
  }
}

function drawPlanet(ctx, state, w, sx, sy) {
  const open = isWorldOpen(state.world, w);
  // gravity well ring — the danger you can see
  ctx.strokeStyle = 'rgba(255,93,93,0.13)';
  ctx.setLineDash([4, 7]);
  ctx.beginPath();
  ctx.arc(sx, sy, w.r * 3.4, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  wobblyCircle(ctx, sx, sy, w.r, w.seed);
  ctx.fillStyle = open ? 'rgba(20,30,55,0.92)' : 'rgba(14,18,30,0.92)';
  ctx.fill();
  ctx.strokeStyle = open ? w.color : '#55617a';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.lineWidth = 1;
  wobblyCircle(ctx, sx, sy, w.r * 0.55, w.seed + 40);
  ctx.strokeStyle = 'rgba(230,238,255,0.25)';
  ctx.stroke();
  if (w.surveyed > 0) {
    ctx.strokeStyle = '#ffd34d';
    ctx.beginPath();
    ctx.arc(sx, sy, w.r + 6, -Math.PI / 2, -Math.PI / 2 + (w.surveyed / 100) * Math.PI * 2);
    ctx.stroke();
  }
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = open ? '#e6eeff' : '#7a8aa5';
  ctx.fillText(w.name.toUpperCase(), sx, sy - w.r - 12);
  // the far worlds wear their rarity on the chart — RARE gold,
  // MYTHIC pink — so distance itself reads as value; a world riding
  // the top edge wears its tag underneath instead, where the
  // instrument bar cannot cover it
  const rarity = rarityBySectorDistance(w);
  let tagBelow = false;
  if (open && rarity !== 'COMMON') {
    ctx.font = 'bold 9px monospace';
    ctx.fillStyle = rarity === 'MYTHIC' ? '#ff8ad8' : '#ffd34d';
    if (sy - state.camY + 46 - w.r - 24 < 64) { ctx.fillText('◆ ' + rarity, sx, sy + w.r + 42); tagBelow = true; }
    else ctx.fillText('◆ ' + rarity, sx, sy - w.r - 24);
    ctx.font = '10px monospace';
  }
  ctx.font = '10px monospace';
  ctx.fillStyle = '#8fa8c8';
  ctx.fillText(w.au.toFixed(2) + ' AU • ' + SECTORS[w.sector].name, sx, sy + w.r + 16);
  if (!open) {
    ctx.fillStyle = '#ffb347';
    ctx.fillText('SEALED — chart more to open', sx, sy + w.r + 29);
  } else if (w.surveyed >= 100) {
    ctx.fillStyle = '#ffd34d';
    ctx.fillText('◆◆ charted', sx, sy + w.r + (tagBelow ? 55 : 29));
  }
  ctx.textAlign = 'left';
}

function drawShipShape(ctx, state, sx, sy, scale) {
  const ship = state.ship;
  const sail = sailIntegrity(ship);
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ship.angle || 0);
  ctx.scale(scale, scale);
  // the woven sail: one big lateen triangle on a mast — six woven
  // strips from mast to leech, crosshatched, tinted by each panel's
  // integrity; a worn panel's threads bite into the trailing edge.
  const mastTop = -40, base = 8, leech = 34;
  for (let i = 0; i < 6; i++) {
    const v = ship.panels[i];
    const x0 = (leech / 6) * i, x1 = (leech / 6) * (i + 1);
    const top0 = mastTop + ((base - mastTop) / leech) * x0;
    const top1 = mastTop + ((base - mastTop) / leech) * x1;
    const bite = v < 55 ? (55 - v) / 55 * 5 : 0;
    const hue = v > 60 ? '150,200,255' : v > 30 ? '255,179,71' : '255,93,93';
    ctx.fillStyle = 'rgba(' + hue + ',0.34)';
    ctx.beginPath();
    ctx.moveTo(0, mastTop);
    ctx.lineTo(x1, top1 - bite);
    ctx.lineTo(x1, base);
    ctx.lineTo(x0, base);
    ctx.lineTo(x0, top0);
    ctx.closePath();
    ctx.fill();
    // the weave: two cross threads per strip
    ctx.strokeStyle = 'rgba(230,238,255,0.30)';
    ctx.beginPath();
    for (let k = 1; k <= 2; k++) {
      const yy = mastTop + ((base - mastTop) * k) / 3;
      ctx.moveTo(x0 + 1, yy + (x0 / leech) * 14);
      ctx.lineTo(x1 - 1, yy + (x1 / leech) * 14);
    }
    ctx.stroke();
    // frayed threads hang off a torn strip's edge
    if (v < 55) {
      ctx.strokeStyle = 'rgba(255,120,120,0.85)';
      ctx.beginPath();
      for (let t = 0; t < 3; t++) {
        const fx = x0 + 1.5 + t * 2;
        const fy = mastTop + ((base - mastTop) / leech) * fx;
        ctx.moveTo(fx, fy);
        ctx.lineTo(fx + (t - 1) * 2, fy + 4 + (55 - v) / 9);
      }
      ctx.stroke();
    }
  }
  // sail outline + mast
  ctx.strokeStyle = '#e6eeff';
  ctx.beginPath();
  ctx.moveTo(0, mastTop);
  ctx.lineTo(leech, base);
  ctx.lineTo(0, base);
  ctx.closePath();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, mastTop - 3);
  ctx.lineTo(0, base + 4);
  ctx.stroke();
  // hull, slung under the mast
  ctx.fillStyle = '#dfe8fa';
  ctx.beginPath();
  ctx.moveTo(16, 12);
  ctx.lineTo(0, 8);
  ctx.lineTo(-13, 10);
  ctx.lineTo(-9, 16);
  ctx.lineTo(10, 16);
  ctx.closePath();
  ctx.fill();
  if (ship.thrusting) {
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.moveTo(-13, 10);
    ctx.lineTo(-25 - Math.random() * 8, 13);
    ctx.lineTo(-13, 16);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  if (sail < 99.95) {
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = sail < 30 ? '#ff5d5d' : '#ffb347';
    ctx.fillText('SAIL ' + sail.toFixed(1) + '%', sx, sy + 34 * scale);
    ctx.textAlign = 'left';
  }
}

function drawWorld(ctx, state) {
  const camX = state.camX, camY = state.camY;
  ctx.save();
  ctx.translate(-camX, -camY + TOP_H);
  // starfield (deterministic)
  ctx.fillStyle = 'rgba(200,215,255,0.5)';
  for (let i = 0; i < 130; i++) {
    const x = (i * 977) % 3600, y = (i * 613) % 2400;
    if (x > camX - 20 && x < camX + 1000 && y > camY - 20 && y < camY + 780) ctx.fillRect(x, y, 2, 2);
  }
  // sector rings around the Loomstar
  for (let i = 0; i < 3; i++) {
    ctx.strokeStyle = 'rgba(120,150,210,0.16)';
    ctx.setLineDash([10, 12]);
    ctx.beginPath();
    ctx.arc(STAR_X, STAR_Y, SECTORS[i].maxR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(140,165,215,0.55)';
    ctx.font = 'bold 12px monospace';
    ctx.fillText(SECTORS[i + 1].name, STAR_X - SECTORS[i].maxR * 0.72, STAR_Y - SECTORS[i].maxR * 0.72);
  }
  ctx.fillStyle = 'rgba(140,165,215,0.55)';
  ctx.font = 'bold 12px monospace';
  ctx.fillText(SECTORS[0].name, STAR_X + 120, STAR_Y - 330);
  // the Loomstar
  const pulse = 26 + Math.sin(state.time * 2) * 3;
  const grad = ctx.createRadialGradient(STAR_X, STAR_Y, 2, STAR_X, STAR_Y, pulse * 3);
  grad.addColorStop(0, 'rgba(255,220,150,0.95)');
  grad.addColorStop(0.35, 'rgba(255,170,80,0.45)');
  grad.addColorStop(1, 'rgba(255,140,60,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(STAR_X, STAR_Y, pulse * 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('THE LOOMSTAR', STAR_X, STAR_Y + pulse + 18);
  ctx.textAlign = 'left';
  // pickups drift with their planets
  for (const p of state.world.pickups) {
    if (p.taken) continue;
    const pos = pickupPos(state.world, p);
    if (pos.x < camX - 30 || pos.x > camX + 1010 || pos.y < camY - 30 || pos.y > camY + 790) continue;
    ctx.fillStyle = p.kind === 'ore' ? '#ffb347' : p.kind === 'sungas' ? '#7df9ff' : '#e8b4f0';
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, p.kind === 'fiber' ? 4 : 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const w of state.world.worlds) {
    const c = planetPos(w, state.time);
    if (c.x < camX - 130 || c.x > camX + 1110 || c.y < camY - 130 || c.y > camY + 890) continue;
    drawPlanet(ctx, state, w, c.x, c.y);
  }
  for (const s of state.world.stations) {
    ctx.strokeStyle = '#7df9ff';
    ctx.lineWidth = 2;
    ctx.strokeRect(s.x - 11, s.y - 11, 22, 22);
    ctx.lineWidth = 1;
    ctx.fillStyle = '#7df9ff';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(s.name.toUpperCase(), s.x, s.y - 18);
    ctx.textAlign = 'left';
  }
  // autopilot stitch line
  if (state.navTarget) {
    ctx.strokeStyle = 'rgba(255,211,77,0.65)';
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(state.ship.x, state.ship.y);
    ctx.lineTo(state.navTarget.x, state.navTarget.y);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // ship trail
  ctx.strokeStyle = 'rgba(150,190,255,0.4)';
  ctx.beginPath();
  state.ship.trail.forEach((p, i) => { if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
  ctx.stroke();
  // the Unravellers
  if (state.raider.active) {
    ctx.fillStyle = '#ff5d7a';
    ctx.beginPath();
    ctx.moveTo(state.raider.x + 12, state.raider.y);
    ctx.lineTo(state.raider.x - 9, state.raider.y - 8);
    ctx.lineTo(state.raider.x - 9, state.raider.y + 8);
    ctx.closePath();
    ctx.fill();
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('UNRAVELLER', state.raider.x, state.raider.y - 14);
    ctx.textAlign = 'left';
  }
  // scan ring
  if (state.scan.active) {
    ctx.strokeStyle = 'rgba(125,249,255,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(state.scan.x, state.scan.y, state.scan.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(125,249,255,0.25)';
    ctx.beginPath();
    ctx.arc(state.scan.x, state.scan.y, state.scan.maxR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#7df9ff';
    ctx.font = '11px monospace';
    ctx.fillText('SCAN ' + Math.round(state.scan.r) + ' / ' + Math.round(state.scan.maxR), state.scan.x - 34, state.scan.y - state.scan.r - 8);
  }
  // route preview: the priced route to the planet under the helm —
  // a stitched line and its fuel / days cost, before anyone commits
  if (state.routeTarget && state.mode === 'play') {
    const rt = state.routeTarget;
    const c = planetPos(rt, state.time);
    ctx.strokeStyle = 'rgba(255,211,77,0.8)';
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(state.ship.x, state.ship.y);
    ctx.lineTo(c.x, c.y);
    ctx.stroke();
    ctx.setLineDash([]);
    const s = routeSummary(state, rt);
    ctx.font = 'bold 12px monospace';
    ctx.fillStyle = '#ffd34d';
    ctx.fillText('≈ ' + s.fuel + ' LIGHT • ' + s.days + (s.days === 1 ? ' SOL' : ' SOLS') + ' → ' + rt.name.toUpperCase(),
      (state.ship.x + c.x) / 2 - 86, (state.ship.y + c.y) / 2 - 12);
  }
  // scan result card: what the ring is touching right now, named
  if (state.scan.active) {
    let bw = null, bc = null, bd = Infinity;
    for (const w of state.world.worlds) {
      if (w.surveyed <= 0 || w.surveyed >= 100) continue;
      const c = planetPos(w, state.time);
      const d = Math.hypot(c.x - state.scan.x, c.y - state.scan.y);
      if (d <= state.scan.r + w.r && d < bd) { bd = d; bw = w; bc = c; }
    }
    if (bw) {
      const w = bw;
      const cardW = 268, cardH = 56;
      let cx = Math.max(state.camX + 8, Math.min(state.camX + 980 - cardW - 8, bc.x + 34));
      let cy = Math.max(state.camY + 8, Math.min(state.camY + 754 - cardH - 8, bc.y - 84));
      ctx.fillStyle = 'rgba(6,14,26,0.92)';
      ctx.fillRect(cx, cy, cardW, cardH);
      ctx.strokeStyle = '#7df9ff';
      ctx.strokeRect(cx + 0.5, cy + 0.5, cardW - 1, cardH - 1);
      ctx.fillStyle = '#7df9ff';
      ctx.font = 'bold 12px monospace';
      ctx.fillText(w.name.toUpperCase() + ' — SURVEY ' + Math.round(w.surveyed) + '%', cx + 10, cy + 20);
      ctx.fillStyle = '#e6eeff';
      ctx.font = '11px monospace';
      const next = w.surveyed < 50 ? w.discoveries[0] : w.discoveries[1];
      ctx.fillText((w.surveyed < 50 ? 'OUTER DISCOVERY: ' : 'DEEP DISCOVERY: ') + next.name, cx + 10, cy + 38);
      ctx.fillStyle = '#e8b4f0';
      const rw = rarityBySectorDistance(w);
      ctx.fillText((rw === 'COMMON' ? '' : '◆ ' + rw + ' • ') + '100% shakes loose ' + w.fiber + ' loom fiber', cx + 10, cy + 52);
    }
  }
  drawShipShape(ctx, state, state.ship.x, state.ship.y, 1);
  // shear readout — the core rule, with numbers, while it happens
  if (state.ship.shear > 0.03 && state.ship.nearest) {
    const s = state.ship;
    ctx.font = 'bold 12px monospace';
    ctx.fillStyle = '#ff5d5d';
    const d = Math.hypot(s.nearest.c.x - s.x, s.nearest.c.y - s.y);
    ctx.fillText('GRAVITY SHEAR ' + s.shear.toFixed(2) + ' — SAIL FRAYING', s.x - 168, s.y - 64);
    ctx.font = '11px monospace';
    ctx.fillText('DIST ' + (d / PX_PER_AU).toFixed(2) + ' AU • ' + Math.round(s.tempK) + ' K' + (s.tempK > HEAT_FRAY_K ? ' • OVERHEAT ×2' : ''), s.x - 168, s.y - 48);
    // snapped threads
    ctx.strokeStyle = 'rgba(255,120,120,0.75)';
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = state.time * 7 + i * 1.7;
      ctx.moveTo(s.x + Math.cos(a) * 20, s.y + Math.sin(a) * 16);
      ctx.lineTo(s.x + Math.cos(a) * (30 + (i % 3) * 7), s.y + Math.sin(a) * (24 + (i % 3) * 6));
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawBanner(ctx, state) {
  if (!state.banner) return;
  const b = state.banner;
  const w = 660, h = 74, x = (980 - w) / 2, y = 66;
  ctx.fillStyle = 'rgba(8,10,24,0.92)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#ffd34d';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  ctx.lineWidth = 1;
  ctx.fillStyle = '#ffd34d';
  ctx.font = 'bold 19px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(b.title.slice(0, 52), x + w / 2, y + 31);
  ctx.fillStyle = '#c8d6ee';
  ctx.font = '12px monospace';
  ctx.fillText(b.sub.slice(0, 74), x + w / 2, y + 55);
  ctx.textAlign = 'left';
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(3,5,14,0.88)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 54px monospace';
  ctx.fillText(GAME_NAME, VIEW_W / 2, 190);
  ctx.fillStyle = '#e6eeff';
  ctx.font = '16px monospace';
  ctx.fillText('Starlight fills your woven sail, but every close pass frays it —', VIEW_W / 2, 238);
  ctx.fillText('mend it with what the planets give you.', VIEW_W / 2, 262);
  ctx.fillStyle = '#8fa8c8';
  ctx.font = '14px monospace';
  ctx.fillText('4 sectors  •  14 planets  •  28 discoveries  •  16 missions  •  9 upgrades  •  12 medals', VIEW_W / 2, 306);
  ctx.fillStyle = '#aebdd6';
  ctx.font = '13px monospace';
  const lines = [
    'You sail the THREADBARE, a ship whose sail is woven by hand.',
    'Starlight recharges the sail in open space — but gravity shear near a',
    'planet frays it, and past 900 K the fray doubles. Planets give fiber',
    'to mend with, ore and sungas to sell, and 28 named discoveries.',
    'Chart the whole Atlas before Sol 6 ends — or tear trying.',
    '',
    'WASD / ARROWS thrust   E scan   F dock / land   X field-mend',
    'M star map   B atlas   CLICK a planet for autopilot',
  ];
  lines.forEach((l, i) => ctx.fillText(l, VIEW_W / 2, 356 + i * 22));
  ctx.fillStyle = '#ffd34d';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('PRESS ENTER TO CAST OFF', VIEW_W / 2, 590);
  ctx.textAlign = 'left';
}

function drawShop(ctx, state) {
  ctx.fillStyle = 'rgba(3,6,16,0.88)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const w = 680, h = 560, x = (VIEW_W - w) / 2, y = (VIEW_H - h) / 2;
  panel(ctx, x, y, w, h);
  state.shopRows = [];
  const st = state.shopStation;
  ctx.fillStyle = '#7df9ff';
  ctx.font = 'bold 17px monospace';
  ctx.fillText((st ? st.name : 'Loomyard').toUpperCase() + ' — TRADE & UPGRADES', x + 20, y + 32);
  ctx.fillStyle = '#e6eeff';
  ctx.font = '12px monospace';
  ctx.fillText('Credits: ' + state.credits + 'cr  •  Light: ' + Math.floor(state.light) + '  •  Sail: ' + sailIntegrity(state.ship).toFixed(1) + '%  •  Ore: ' + state.ore + '  •  Sungas: ' + state.sungas + '  •  Fiber: ' + state.fiber + '  •  Charts: ' + state.data, x + 20, y + 56);
  let ty = y + 84;
  ctx.fillStyle = '#ffd34d';
  ctx.font = 'bold 12px monospace';
  ctx.fillText('TRADE  (Sol ' + state.sol + ' prices — light cells rise +2cr next Sol)', x + 20, ty);
  ty += 8;
  const sol = state.sol;
  const rows = [
    ['Digit1', '1  Buy 10 light — ' + lightPrice(sol) + 'cr'],
    ['Digit2', '2  Sell all ore — +' + (state.ore * orePrice(sol)) + 'cr  (' + state.ore + ' × ' + orePrice(sol) + 'cr)'],
    ['Digit3', '3  Sell all sungas — +' + (state.sungas * sungasPrice(sol)) + 'cr  (' + state.sungas + ' × ' + sungasPrice(sol) + 'cr)'],
    ['Digit4', '4  Sell all charts — +' + (state.data * DATA_PRICE) + 'cr  (' + state.data + ' × ' + DATA_PRICE + 'cr)'],
    ['Digit5', '5  Mend sail with all fiber — +' + (state.fiber * MEND_PER_FIBER) + '%  (' + state.fiber + ' fiber)'],
  ];
  ctx.font = '12px monospace';
  for (const [code, label] of rows) {
    ty += 20;
    ctx.fillStyle = '#aebdd6';
    ctx.fillText(label, x + 20, ty);
    state.shopRows.push({ x: x + 14, y: ty - 14, w: w - 28, h: 18, code });
  }
  ty += 26;
  ctx.fillStyle = '#ffd34d';
  ctx.font = 'bold 12px monospace';
  ctx.fillText('UPGRADES  (click, or press 6–0 / Q / W / E / T)', x + 20, ty);
  ty += 8;
  state.upgrades.forEach((u, i) => {
    ty += 20;
    const keyLabel = ['6', '7', '8', '9', '0', 'Q', 'W', 'E', 'T'][i];
    ctx.fillStyle = u.owned ? '#7dff9a' : state.credits >= u.cost ? '#e6eeff' : '#7a8aa5';
    ctx.font = '12px monospace';
    ctx.fillText('[' + keyLabel + ']  ' + u.name + ' — ' + u.cost + 'cr' + (u.owned ? '  FITTED ✓' : '  ' + u.desc), x + 20, ty);
    state.shopRows.push({ x: x + 14, y: ty - 14, w: w - 28, h: 18, code: UPGRADE_KEYS[i] });
  });
  ctx.fillStyle = state.flash && state.flashT > 0 ? '#ffb347' : '#8fa8c8';
  ctx.font = '12px monospace';
  ctx.fillText(state.flash && state.flashT > 0 ? state.flash : 'Press 1–5 to trade, click an upgrade to fit it, F / Esc to cast off.', x + 20, y + h - 16);
}

function drawMap(ctx, state) {
  ctx.fillStyle = '#050914';
  ctx.fillRect(0, TOP_H, VIEW_W, VIEW_H - TOP_H);
  const mx = 16, my = TOP_H + 14, mw = VIEW_W - SIDE_W - 32, mh = VIEW_H - TOP_H - HOT_H - 28;
  const sc = Math.min(mw / 3600, mh / 2400);
  const ox = mx + (mw - 3600 * sc) / 2, oy = my + (mh - 2400 * sc) / 2;
  ctx.strokeStyle = 'rgba(90,130,190,0.5)';
  ctx.strokeRect(mx, my, mw, mh);
  for (let i = 0; i < 3; i++) {
    ctx.strokeStyle = 'rgba(120,150,210,0.25)';
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    ctx.arc(ox + STAR_X * sc, oy + STAR_Y * sc, SECTORS[i].maxR * sc, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.fillStyle = '#ffd34d';
  ctx.font = 'bold 12px monospace';
  ctx.fillText('STAR MAP — 4 SECTORS, 14 PLANETS', mx + 10, my + 18);
  SECTORS.forEach((s, i) => {
    ctx.fillStyle = 'rgba(140,165,215,0.8)';
    ctx.font = '11px monospace';
    ctx.fillText(s.name + (i < 3 ? '  < ' + (SECTORS[i].maxR / PX_PER_AU).toFixed(1) + ' AU' : '  > 5.0 AU'), mx + 10, my + 40 + i * 15);
  });
  ctx.fillStyle = '#ffe9b0';
  ctx.beginPath();
  ctx.arc(ox + STAR_X * sc, oy + STAR_Y * sc, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = '9px monospace';
  ctx.fillText('LOOMSTAR', ox + STAR_X * sc - 20, oy + STAR_Y * sc - 9);
  for (const w of state.world.worlds) {
    const c = planetPos(w, state.time);
    const px = ox + c.x * sc, py = oy + c.y * sc;
    ctx.fillStyle = w.color;
    ctx.beginPath();
    ctx.arc(px, py, Math.max(3, w.r * sc), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#aebdd6';
    ctx.font = '9px monospace';
    ctx.fillText(w.name + ' ' + w.au.toFixed(1) + 'AU', px + 6, py + 3);
  }
  for (const s of state.world.stations) {
    ctx.strokeStyle = '#7df9ff';
    ctx.strokeRect(ox + s.x * sc - 4, oy + s.y * sc - 4, 8, 8);
  }
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(ox + state.ship.x * sc, oy + state.ship.y * sc, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = 'bold 10px monospace';
  ctx.fillText('YOU — the THREADBARE', ox + state.ship.x * sc + 8, oy + state.ship.y * sc + 3);
  ctx.fillStyle = '#8fa8c8';
  ctx.font = '12px monospace';
  ctx.fillText('M / Esc — back to the sail', mx + 10, my + mh - 10);
}

function drawLanding(ctx, state) {
  const w = state.landing;
  ctx.fillStyle = '#070d1d';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // sky in the planet's colour, a hand-drawn horizon, the ship at rest
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, '#0a1430');
  grad.addColorStop(0.62, '#16264d');
  grad.addColorStop(0.63, '#0d1526');
  grad.addColorStop(1, '#0d1526');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = 'rgba(200,215,255,0.6)';
  for (let i = 0; i < 90; i++) ctx.fillRect((i * 733) % VIEW_W, (i * 389) % 480, 2, 2);
  ctx.strokeStyle = w.color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= VIEW_W; x += 32) {
    const y = 500 + Math.sin(x * 0.011 + w.seed) * 16 + Math.sin(x * 0.003 + w.seed * 2) * 22;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.lineWidth = 1;
  // the discovery artifact: a standing loom stone with woven threads
  const ax = 830, ay = 396;
  ctx.strokeStyle = '#ffd34d';
  ctx.lineWidth = 3;
  ctx.strokeRect(ax, ay, 90, 92);
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(255,211,77,0.6)';
  ctx.beginPath();
  for (let i = 1; i < 6; i++) {
    ctx.moveTo(ax + (90 / 6) * i, ay + 4);
    ctx.lineTo(ax + (90 / 6) * i, ay + 88);
    ctx.moveTo(ax + 4, ay + (92 / 6) * i);
    ctx.lineTo(ax + 86, ay + (92 / 6) * i);
  }
  ctx.stroke();
  drawShipShape(ctx, state, 430, 458, 1.6);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd34d';
  ctx.font = 'bold 30px monospace';
  ctx.fillText('LANDED — ' + w.name.toUpperCase(), VIEW_W / 2, 120);
  ctx.fillStyle = '#e6eeff';
  ctx.font = '15px monospace';
  ctx.fillText(w.au.toFixed(2) + ' AU • ' + SECTORS[w.sector].name + ' • charted ' + Math.round(w.surveyed) + '%', VIEW_W / 2, 150);
  ctx.font = '16px monospace';
  ctx.fillStyle = '#c07dff';
  ctx.fillText('DISCOVERY: “' + w.discoveries[0].name + '”' + (w.discoveries[1].found ? '   •   “' + w.discoveries[1].name + '”' : ''), VIEW_W / 2, 196);
  ctx.fillStyle = '#aebdd6';
  ctx.font = '13px monospace';
  ctx.fillText('The weavers who came before left their work standing. You gather ' + w.fiber + ' loom fiber from the site.', VIEW_W / 2, 226);
  ctx.fillText('Fiber in hold: ' + state.fiber + '  •  Sail: ' + sailIntegrity(state.ship).toFixed(1) + '%  •  Mend at a loomyard: 1 fiber = +7%', VIEW_W / 2, 252);
  ctx.fillStyle = '#ffd34d';
  ctx.font = 'bold 15px monospace';
  ctx.fillText('F / ESC — LIFT OFF', VIEW_W / 2, 620);
  ctx.textAlign = 'left';
}


// drawSailProfile: a compact cross-section strip — the THREADBARE in
// profile (mast, triangular sail, hull) beside the six panel bars.
function drawSailProfile(ctx, state, x, y, w) {
  ctx.fillStyle = '#ffd34d';
  ctx.font = 'bold 12px monospace';
  ctx.fillText('SAIL CROSS-SECTION — SAIL ' + sailIntegrity(state.ship).toFixed(1) + '%', x, y + 4);
  ctx.strokeStyle = '#e6eeff';
  ctx.beginPath();
  ctx.moveTo(x + 26, y + 14);
  ctx.lineTo(x + 62, y + 52);
  ctx.lineTo(x + 26, y + 52);
  ctx.closePath();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 26, y + 11);
  ctx.lineTo(x + 26, y + 58);
  ctx.stroke();
  ctx.fillStyle = '#dfe8fa';
  ctx.beginPath();
  ctx.moveTo(x + 44, y + 58);
  ctx.lineTo(x + 28, y + 54);
  ctx.lineTo(x + 16, y + 56);
  ctx.lineTo(x + 20, y + 62);
  ctx.lineTo(x + 40, y + 62);
  ctx.closePath();
  ctx.fill();
  state.ship.panels.forEach((v, i) => {
    const bx = x + 96 + (i % 3) * 300, by = y + 16 + Math.floor(i / 3) * 24;
    ctx.fillStyle = '#8fa8c8';
    ctx.font = '11px monospace';
    ctx.fillText('PANEL ' + (i + 1), bx, by + 4);
    ctx.fillStyle = 'rgba(120,140,170,0.25)';
    ctx.fillRect(bx + 62, by - 6, 180, 9);
    ctx.fillStyle = v > 60 ? '#7dd87d' : v > 30 ? '#ffb347' : '#ff5d5d';
    ctx.fillRect(bx + 62, by - 6, (180 * v) / 100, 9);
    ctx.fillStyle = '#e6eeff';
    ctx.fillText(Math.round(v) + '%', bx + 250, by + 4);
  });
}

function drawAtlas(ctx, state) {
  ctx.fillStyle = 'rgba(3,6,16,0.9)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const w = 1080, h = 640, x = (VIEW_W - w) / 2, y = (VIEW_H - h) / 2;
  panel(ctx, x, y, w, h);
  ctx.fillStyle = '#ffd34d';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('THE STAR ATLAS — ' + discoveryCount(state.world) + ' / 28 DISCOVERIES', x + 20, y + 34);
  ctx.font = '11px monospace';
  const worlds = state.world.worlds;
  for (let col = 0; col < 2; col++) {
    let ty = y + 66;
    for (let i = col * 7; i < col * 7 + 7; i++) {
      const wd = worlds[i];
      const cx = x + 20 + col * 536;
      ctx.fillStyle = wd.surveyed >= 100 ? '#ffd34d' : '#aebdd6';
      ctx.font = 'bold 12px monospace';
      ctx.fillText(wd.name, cx, ty);
      ctx.fillStyle = '#8fa8c8';
      ctx.font = '11px monospace';
      const rar = rarityBySectorDistance(wd);
      ctx.fillText(wd.au.toFixed(2) + ' AU • ' + SECTORS[wd.sector].name + (rar === 'COMMON' ? '' : ' • ◆ ' + rar) + ' • ' + Math.round(wd.surveyed) + '%', cx + 130, ty);
      ty += 15;
      for (const d of wd.discoveries) {
        ctx.fillStyle = d.found ? '#c07dff' : '#55617a';
        ctx.fillText((d.found ? '● ' : '○ ') + (d.found ? '“' + d.name + '”' : 'an unnamed discovery'), cx + 14, ty);
        ty += 14;
      }
      ty += 10;
    }
  }
  // sail cross-section: the ship in profile, integrity by panel —
  // the same six numbers the shear is eating, drawn as structure
  drawSailProfile(ctx, state, x + 20, y + h - 196, w - 40);
  let ty = y + h - 118;
  ctx.fillStyle = '#ffd34d';
  ctx.font = 'bold 12px monospace';
  ctx.fillText('MEDALS  (' + state.medals.filter((a) => a.earned).length + '/12)', x + 20, ty);
  ty += 6;
  ctx.font = '11px monospace';
  state.medals.forEach((a, i) => {
    const cx = x + 20 + (i % 4) * 264;
    const cy = ty + Math.floor(i / 4) * 16 + 14;
    ctx.fillStyle = a.earned ? '#ffd34d' : '#55617a';
    ctx.fillText((a.earned ? '◆ ' : '◇ ') + a.name, cx, cy);
  });
  ty += 62;
  ctx.fillStyle = '#ffd34d';
  ctx.font = 'bold 12px monospace';
  ctx.fillText('UPGRADES FITTED  (' + state.upgrades.filter((u) => u.owned).length + '/9)', x + 20, ty);
  ctx.fillStyle = '#aebdd6';
  ctx.font = '11px monospace';
  const owned = state.upgrades.filter((u) => u.owned).map((u) => u.name).join('  •  ') || 'none yet';
  ctx.fillText(owned.slice(0, 120), x + 20, ty + 18);
  ctx.fillStyle = '#8fa8c8';
  ctx.fillText('B / Esc — back to the sail', x + 20, y + h - 12);
}

function drawEnd(ctx, state) {
  ctx.fillStyle = 'rgba(3,5,14,0.9)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  const titles = {
    atlas: 'THE ATLAS IS COMPLETE',
    survivor: 'THE TIDE SETTLES',
    torn: 'THE SAIL TORE',
    adrift: 'ADRIFT IN THE DARK',
  };
  ctx.fillStyle = state.endReason === 'atlas' ? '#ffd34d' : '#e6eeff';
  ctx.font = 'bold 40px monospace';
  ctx.fillText(titles[state.endReason] || 'THE RUN ENDS', VIEW_W / 2, 190);
  const medals = state.medals.filter((a) => a.earned).length;
  const stars = state.world.worlds.reduce((n, w) => n + Math.round(w.surveyed / 20), 0);
  const score = state.credits + state.missions.filter((m) => m.done).length * 100 + stars * 10 + medals * 40 + Math.round(sailIntegrity(state.ship)) * 2;
  ctx.fillStyle = '#e6eeff';
  ctx.font = '17px monospace';
  ctx.fillText('Final score: ' + score + '   •   Missions ' + state.missions.filter((m) => m.done).length + '/16   •   Discoveries ' + discoveryCount(state.world) + '/28', VIEW_W / 2, 250);
  ctx.fillText('Credits ' + state.credits + 'cr   •   Planets charted ' + state.world.worlds.filter((w) => w.surveyed >= 100).length + '/14   •   Medals ' + medals + '/12', VIEW_W / 2, 282);
  ctx.fillStyle = '#8fa8c8';
  ctx.font = '14px monospace';
  ctx.fillText('Light burned: ' + Math.round(state.stats.lightBurned) + 'u   •   Ore gathered: ' + state.stats.oreGathered + '   •   Scans: ' + state.stats.scans + '   •   Sail frayed: ' + state.stats.frayTotal.toFixed(0) + '%', VIEW_W / 2, 322);
  ctx.fillStyle = '#ffd34d';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('PRESS R TO SAIL AGAIN', VIEW_W / 2, 380);
  ctx.textAlign = 'left';
}

export function render(state, ctx) {
  ctx.fillStyle = '#050914';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  if (state.mode === 'map') {
    drawMap(ctx, state);
    return;
  }
  if (state.mode === 'landing') {
    drawLanding(ctx, state);
    return;
  }
  if (state.mode === 'atlas') {
    drawAtlas(ctx, state);
    return;
  }
  drawWorld(ctx, state);
  drawSideBar(ctx, state);
  drawLedger(ctx, state);
  drawBanner(ctx, state);
  if (state.mode === 'shop') drawShop(ctx, state);
  if (state.mode === 'end') drawEnd(ctx, state);
  if (state.mode === 'title') drawTitle(ctx, state);
  if (state.paused && state.mode === 'play') {
    ctx.fillStyle = 'rgba(3,5,14,0.6)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 30px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', VIEW_W / 2, VIEW_H / 2);
    ctx.textAlign = 'left';
  }
  drawHotkeys(ctx, state);
}
