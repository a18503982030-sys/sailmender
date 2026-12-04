// EMBERLIGHT SURVEY — configuration: every number the game balances on.
// One exhaustible resource (fuel) and one tightening cycle (the flare tide):
// each Sol the fuel price rises +2cr and the tide window shrinks, so every
// route is a decision: burn fuel now, or sell before the tide turns.
export const GAME_NAME = 'EMBERLIGHT SURVEY';
export const GAME_TAGLINE = 'Burn fuel to survey. Every Sol the flare tide raises fuel prices — sell ore before the tide turns.';
export const WORLD_COUNT = 14;
export const MISSION_COUNT = 16;
export const UPGRADE_COUNT = 9;
export const ACHIEVEMENT_COUNT = 12;

export const VIEW_W = 1280;
export const VIEW_H = 800;
export const SOL_SECONDS = 120;
export const TOTAL_SOLS = 6;
export const MAP_W = 3600;
export const MAP_H = 2400;

export const FUEL_MAX_BASE = 100;
export const FUEL_BURN_THRUST = 9;      // fuel per second of thrust
export const FUEL_SCAN_COST = 2;
export const FUEL_SALVAGE_DATA = 10;    // burn data for emergency fuel
export const FUEL_SALVAGE_GAIN = 15;

export const THRUST_ACCEL = 170;
export const DRAG = 0.12;               // gentle drift: velocity decays slowly
export const MAX_SPEED = 340;

// Prices are the ledger: fuel rises every Sol, ore and helium move on a
// fixed Sol table so the player can compute gain and loss at a glance.
export function fuelPrice(sol) { return 8 + 2 * (sol - 1); }       // per 10 fuel
export function orePrice(sol) { return [12, 14, 11, 15, 13, 16][sol - 1] || 12; }
export function heliumPrice(sol) { return [30, 32, 28, 35, 33, 38][sol - 1] || 30; }
export const DATA_PRICE = 15;            // credits per survey data point
export const FUEL_TIDE_NOTE = 'Fuel +2cr / Sol — sell before the tide turns';

export const RIVAL_NAME = 'VOID CHOIR';
export const RIVAL_TIP = 'Raiders strip cargo if they catch you drifting. Shield or speed beats them.';

export const KEYS = {
  thrust: ['KeyW', 'ArrowUp'],
  back: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  scan: 'KeyE',
  dock: 'KeyF',
  salvage: 'KeyX',
  mute: 'KeyM',
  pause: 'KeyP',
  restart: 'KeyR',
  close: 'Escape',
};

export const UPGRADE_DEFS = [
  { id: 'tank', name: 'Tank Mk II', cost: 220, desc: 'Fuel tank +40. Fly further per fill.' },
  { id: 'engine', name: 'Engine Mk II', cost: 260, desc: 'Thrust +45%. Outrun the Void Choir.' },
  { id: 'scanner2', name: 'Scanner Mk II', cost: 200, desc: 'Scan range +60%. See further, plan better.' },
  { id: 'scanner3', name: 'Scanner Mk III', cost: 420, desc: 'Scan range +120% and reveals rich sites.' },
  { id: 'shield', name: 'Choir Shield', cost: 380, desc: 'Void Choir cannot strip your cargo.' },
  { id: 'cargo', name: 'Cargo Hold', cost: 180, desc: 'Carry +25 ore and +15 helium-3.' },
  { id: 'refinery', name: 'Refinery Cut', cost: 300, desc: 'Sell prices +20% at every station.' },
  { id: 'scoop', name: 'Solar Scoop', cost: 340, desc: 'Regain fuel slowly near the ember star.' },
  { id: 'plating', name: 'Flare Plating', cost: 240, desc: 'Flare tides cost half the fuel they used to.' },
];

export const MISSION_DEFS = [
  { id: 'launch', name: 'Leave Emberlight Station', desc: 'Thrust away from the home station.', target: 1 },
  { id: 'survey3', name: 'Survey 3 worlds', desc: 'Scan worlds up close to survey them.', target: 3 },
  { id: 'anomaly', name: 'Scan an anomaly', desc: 'Press E near a pulsing anomaly site.', target: 1 },
  { id: 'ore10', name: 'Mine 10 ore', desc: 'Fly through ore fields to collect ore.', target: 10 },
  { id: 'sale', name: 'First sale at a refinery', desc: 'Dock (F) and sell ore or helium-3.', target: 1 },
  { id: 'helium5', name: 'Collect 5 helium-3', desc: 'Helium-3 drifts near gas giants.', target: 5 },
  { id: 'scanner', name: 'Buy a scanner upgrade', desc: 'Any scanner upgrade at a station shop.', target: 1 },
  { id: 'farbelt', name: 'Reach the Far Belt', desc: 'Cross x > 2600 into the far belt.', target: 1 },
  { id: 'survey7', name: 'Survey 7 worlds', desc: 'Keep charting the sector.', target: 7 },
  { id: 'outrun', name: 'Outrun the Void Choir', desc: 'Escape a raider chase with speed.', target: 1 },
  { id: 'data20', name: 'Deliver 20 survey data', desc: 'Data sells for 15cr each at a station.', target: 20 },
  { id: 'engine', name: 'Buy an engine upgrade', desc: 'Engine Mk II at a station shop.', target: 1 },
  { id: 'survey11', name: 'Survey 11 worlds', desc: 'Nearly the whole sector charted.', target: 11 },
  { id: 'kestrel', name: 'Chart Kestrel Deep', desc: 'Survey the far helium world.', target: 1 },
  { id: 'rich', name: 'Hold 1,500 credits', desc: 'Bank 1,500cr at once.', target: 1500 },
  { id: 'atlas', name: 'Complete the Atlas', desc: 'Survey all 14 worlds before Sol 6 ends.', target: 14 },
];

export const ACHIEVEMENT_DEFS = [
  { id: 'firstlight', name: 'First Light', desc: 'Left the home station.' },
  { id: 'firstscan', name: 'First Scan', desc: 'Ran the first survey scan.' },
  { id: 'firstsale', name: 'First Sale', desc: 'Sold cargo at a refinery.' },
  { id: 'rockhound', name: 'Rockhound', desc: 'Mined 25 ore in one run.' },
  { id: 'heliumhunter', name: 'Helium Hunter', desc: 'Collected 15 helium-3 in one run.' },
  { id: 'fartraveller', name: 'Far Traveller', desc: 'Reached the Far Belt.' },
  { id: 'choirdodger', name: 'Choir Dodger', desc: 'Outran the Void Choir.' },
  { id: 'rich', name: 'Comfortable', desc: 'Held 2,000 credits at once.' },
  { id: 'cartographer', name: 'Cartographer', desc: 'Surveyed 10 worlds.' },
  { id: 'atlas', name: 'Atlas Complete', desc: 'Surveyed all 14 worlds.' },
  { id: 'upgrader', name: 'Well Equipped', desc: 'Owned 5 upgrades at once.' },
  { id: 'survivor', name: 'Tide Survivor', desc: 'Finished Sol 6 with fuel left.' },
];
