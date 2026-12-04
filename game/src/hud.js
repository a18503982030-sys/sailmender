// SAILMENDER — hud.js: the instrument panel over the canvas.
// The gauges are DOM, not canvas, so the numbers stay crisp at any
// size: the fuel gauge and the day counter are the two big dials,
// flanked by the sail gauge, the credits and cargo readouts, and the
// counts. Below sit the discovery log (the last four entries) and the
// route preview — the fuel and days a route costs, priced before the
// autopilot commits. Every figure is written from the same state the
// canvas draws, so the panel can never disagree with the game.
import { discoveryCount } from './discoveries.js';
import { sailIntegrity } from './sailIntegrity.js';
import { routeSummary } from './routePlanner.js';

const el = {};
let lastLogKey = '';
let lastRouteKey = '';

function grab() {
  if (el.root) return;
  for (const id of ['hud', 'fuel-gauge', 'fuel-fill', 'sail-gauge', 'sail-fill', 'day-counter',
    'credits-readout', 'cargo-readout', 'counts-readout', 'discovery-log', 'route-preview',
    'game-title-block']) {
    el[id] = document.getElementById(id);
  }
  el.root = el.hud;
}

function fmtTime(s) {
  const t = Math.max(0, Math.ceil(s));
  return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
}

function setText(node, text) {
  if (node && node._t !== text) { node._t = text; node.textContent = text; }
}

export function updateHud(state) {
  grab();
  if (!el.root) return;
  const show = state.mode === 'play' || state.mode === 'shop' || state.mode === 'map';
  el.root.style.display = show ? '' : 'none';
  if (!show) return;
  const up = state.upgrades;
  const lightMax = up.some((u) => u.id === 'tank' && u.owned) ? 140 : 100;
  setText(el['fuel-gauge'].querySelector('.gauge-value'), Math.floor(state.light) + ' / ' + lightMax);
  el['fuel-fill'].style.width = Math.max(0, Math.min(100, (state.light / lightMax) * 100)) + '%';
  el['fuel-gauge'].classList.toggle('low', state.light < 20);
  const sail = sailIntegrity(state.ship);
  setText(el['sail-gauge'].querySelector('.gauge-value'), sail.toFixed(1) + '%');
  el['sail-fill'].style.width = sail + '%';
  el['sail-gauge'].classList.toggle('low', sail < 30);
  setText(el['day-counter'].querySelector('.gauge-value'), 'SOL ' + state.sol + ' / 6');
  setText(el['day-counter'].querySelector('.gauge-sub'), fmtTime(state.solTimeLeft) + ' LEFT');
  setText(el['credits-readout'], state.credits + ' cr');
  setText(el['cargo-readout'],
    'ORE ' + state.ore + '  •  SUNGAS ' + state.sungas + '  •  FIBER ' + state.fiber + '  •  CHARTS ' + state.data);
  const done = state.missions.filter((m) => m.done).length;
  const medals = state.medals.filter((a) => a.earned).length;
  setText(el['counts-readout'],
    'MISSIONS ' + done + '/16  •  ATLAS ' + discoveryCount(state.world) + '/28  •  MEDALS ' + medals + '/12');
  // the discovery log: the last four entries, newest first
  const logKey = state.log.length + '|' + (state.log[0] ? state.log[0].text : '');
  if (logKey !== lastLogKey) {
    lastLogKey = logKey;
    const ul = el['discovery-log'].querySelector('ul');
    ul.innerHTML = '';
    for (const e of state.log.slice(0, 4)) {
      const li = document.createElement('li');
      li.textContent = 'S' + e.sol + '  ' + e.text;
      ul.appendChild(li);
    }
  }
  // the route preview: priced before the autopilot commits
  const rt = state.mode === 'play' ? state.routeTarget : null;
  const routeKey = rt ? rt.name + '|' + Math.floor(state.time) : '';
  if (routeKey !== lastRouteKey) {
    lastRouteKey = routeKey;
    if (rt) {
      const s = routeSummary(state, rt);
      setText(el['route-preview'], 'ROUTE → ' + s.name.toUpperCase() + '  —  FUEL ≈ ' + s.fuel +
        ' LIGHT  •  ' + s.days + (s.days === 1 ? ' SOL' : ' SOLS') + '  •  ' + s.au.toFixed(2) + ' AU');
      el['route-preview'].style.display = 'block';
    } else {
      el['route-preview'].style.display = 'none';
    }
  }
  el['game-title-block'].style.display = state.coverTitle ? 'block' : 'none';
}
