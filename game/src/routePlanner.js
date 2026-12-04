// SAILMENDER — routePlanner.js: what a route costs before you fly it.
// Fuel and time make every route a trade-off, so the planner prices a
// planet before the autopilot commits: the distance from the ship to
// the planet's present position, flown at the THREADBARE's working
// cruise, burning light for the thrusting share of the way. The same
// two numbers — fuel and days — are what the route preview shows.
import { LIGHT_BURN_THRUST, SOL_SECONDS, PX_PER_AU } from './config.js';
import { planetPos } from './sectors.js';

// Working cruise in px/s: the ship spends part of every route
// accelerating, coasting on starlight recharge and braking to land.
const CRUISE_SPEED = 190;
// Share of the route flown under thrust (the rest is drift).
const THRUST_SHARE = 0.6;

export function routeDistance(state, w) {
  const c = planetPos(w, state.time);
  return { center: c, dist: Math.hypot(c.x - state.ship.x, c.y - state.ship.y) };
}

// Estimated light the route burns, in sail units.
export function fuelCostTo(state, w) {
  const { dist } = routeDistance(state, w);
  const seconds = dist / CRUISE_SPEED;
  return Math.max(1, Math.round(seconds * LIGHT_BURN_THRUST * THRUST_SHARE));
}

// Estimated Sols the route takes, at the same working cruise.
export function daysTo(state, w) {
  const { dist } = routeDistance(state, w);
  const seconds = dist / CRUISE_SPEED;
  return Math.max(1, Math.round(seconds / SOL_SECONDS));
}

// The one-line summary the route preview and the log both quote.
export function routeSummary(state, w) {
  const { dist } = routeDistance(state, w);
  return {
    name: w.name,
    fuel: fuelCostTo(state, w),
    days: daysTo(state, w),
    au: dist / PX_PER_AU,
  };
}
