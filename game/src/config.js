// SAILMENDER — configuration: every number the game balances on.
// The one rule the whole game turns on:
//   "Starlight fills your woven sail, but every close pass frays it;
//    mend it with what you find on the planets."
// Light is spent to fly. Gravity shear near a planet frays the sail (%).
// Fiber found on planets mends it. Heat (Kelvin) doubles the fray.
export const GAME_NAME = 'SAILMENDER';
export const GAME_RULE = 'Starlight fills your woven sail, but every close pass frays it — mend it with what the planets give you.';
export const GAME_TITLE = 'SAILMENDER: Starlight fills your woven sail, but every close pass frays it — mend it with what the planets give you - 4 sectors, 14 planets, 28 discoveries, 9 upgrades';
export const SHIP_NAME = 'THREADBARE';
export const SECTOR_COUNT = 4;
export const PLANET_COUNT = 14;
export const DISCOVERY_COUNT = 28;
export const MISSION_COUNT = 16;
export const UPGRADE_COUNT = 9;
export const MEDAL_COUNT = 12;

export const VIEW_W = 1280;
export const VIEW_H = 800;
export const SOL_SECONDS = 120;
export const TOTAL_SOLS = 6;
export const MAP_W = 3600;
export const MAP_H = 2400;
export const STAR_X = 1800;
export const STAR_Y = 1200;
export const PX_PER_AU = 240;           // orbit radius in px / 240 = AU

export const LIGHT_MAX_BASE = 100;
export const LIGHT_BURN_THRUST = 9;     // light per second of thrust
export const LIGHT_SCAN_COST = 2;
export const LIGHT_RECHARGE = 1.1;      // per second in open starlight
export const SAIL_START = 100;          // integrity percent
export const FRAY_RATE = 9;             // % per second at full shear
export const HEAT_FRAY_K = 900;         // above this Kelvin, fray doubles
export const MEND_PER_FIBER = 7;        // % sail per fiber at a loomyard
export const FIELD_MEND_FIBER = 3;      // emergency mend: 3 fiber
export const FIELD_MEND_GAIN = 10;      // ...for +10% sail, anywhere

export const THRUST_ACCEL = 170;
export const DRAG = 0.12;
export const MAX_SPEED = 340;
export const GRAVITY_MU = 26000;        // hand-written gravity: a = MU * r / d^2
export const LAND_MAX_SPEED = 34;

export const SECTORS = [
  { name: 'EMBER REACH', maxR: 500 },
  { name: 'TARN BELT', maxR: 850 },
  { name: 'CHOIR DEEP', maxR: 1200 },
  { name: 'KESTREL EXPANSE', maxR: 9999 },
];

// Prices are the loom ledger: light cells rise every Sol as the star
// flares harder, so the player can compute gain and loss at a glance.
export function lightPrice(sol) { return 8 + 2 * (sol - 1); }       // per 10 light
export function orePrice(sol) { return [12, 14, 11, 15, 13, 16][sol - 1] || 12; }
export function sungasPrice(sol) { return [30, 32, 28, 35, 33, 38][sol - 1] || 30; }
export const DATA_PRICE = 15;
export const TIDE_NOTE = 'Light cells +2cr / Sol as the star flares — sell before the tide turns';

export const RIVAL_NAME = 'THE UNRAVELLERS';
export const RIVAL_TIP = 'Rival weavers who unravel sails and strip fiber. Shield or speed beats them.';

export const KEYS = {
  scan: 'KeyE',
  dock: 'KeyF',
  mend: 'KeyX',
  map: 'KeyM',
  atlas: 'KeyB',
  mute: 'KeyN',
  pause: 'KeyP',
  restart: 'KeyR',
  close: 'Escape',
};

export const UPGRADE_DEFS = [
  { id: 'tank', name: 'Battery Loom', cost: 220, desc: 'Light store +40. Fly further per charge.' },
  { id: 'engine', name: 'Double Weave', cost: 260, desc: 'Thrust +45%. Outrun the Unravellers.' },
  { id: 'scanner2', name: 'Long Shuttle Mk II', cost: 200, desc: 'Scan range +60%. Chart from further out.' },
  { id: 'scanner3', name: 'Long Shuttle Mk III', cost: 420, desc: 'Scan range +120% and reveals rich sites.' },
  { id: 'shield', name: 'Guard Selvage', cost: 380, desc: 'The Unravellers cannot strip your cargo.' },
  { id: 'cargo', name: 'Deep Pockets', cost: 180, desc: 'Carry +25 ore and +15 sungas.' },
  { id: 'refinery', name: 'Loomyard Cut', cost: 300, desc: 'Sell prices +20% at every loomyard.' },
  { id: 'scoop', name: 'Sun Hem', cost: 340, desc: 'Starlight recharges twice as fast in the open.' },
  { id: 'plating', name: 'Flare Hemming', cost: 240, desc: 'Flare tides fray half as much sail.' },
];

export const MISSION_DEFS = [
  { id: 'launch', name: 'Cast off from Emberlight Loomyard', desc: 'Thrust away from the home loomyard.', target: 1 },
  { id: 'survey3', name: 'Chart 3 planets', desc: 'Scan planets up close to chart them.', target: 3 },
  { id: 'anomaly', name: 'Name a discovery', desc: 'Chart any planet past 50% to name its outer discovery.', target: 1 },
  { id: 'ore10', name: 'Gather 10 ore', desc: 'Fly through ore drifts to gather ballast ore.', target: 10 },
  { id: 'sale', name: 'First sale at a loomyard', desc: 'Dock (F) and sell ore, sungas or charts.', target: 1 },
  { id: 'helium5', name: 'Collect 5 sungas', desc: 'Sungas drifts near gas giants; it sells well.', target: 5 },
  { id: 'scanner', name: 'Fit a Long Shuttle', desc: 'Any scanner upgrade at a loomyard.', target: 1 },
  { id: 'farbelt', name: 'Reach the Kestrel Expanse', desc: 'Sail past 5.0 AU into the outer sector.', target: 1 },
  { id: 'survey7', name: 'Chart 7 planets', desc: 'Keep charting the weave of the sector.', target: 7 },
  { id: 'outrun', name: 'Outrun the Unravellers', desc: 'Escape a rival chase at speed.', target: 1 },
  { id: 'data20', name: 'Deliver 20 charts', desc: 'Charts sell for 15cr each at a loomyard.', target: 20 },
  { id: 'engine', name: 'Weave a Double Weave', desc: 'Fit the Double Weave engine at a loomyard.', target: 1 },
  { id: 'survey11', name: 'Chart 11 planets', desc: 'Nearly the whole sector charted.', target: 11 },
  { id: 'kestrel', name: 'Chart Kestrel Deep', desc: 'Fully chart the far sungas world.', target: 1 },
  { id: 'rich', name: 'Hold 1,500 credits', desc: 'Bank 1,500cr at once.', target: 1500 },
  { id: 'atlas', name: 'Complete the Star Atlas', desc: 'Find all 28 named discoveries before Sol 6 ends.', target: 28 },
];

export const MEDAL_DEFS = [
  { id: 'firstlight', name: 'First Casting', desc: 'Left the home loomyard.' },
  { id: 'firstscan', name: 'First Charting', desc: 'Ran the first survey scan.' },
  { id: 'firstsale', name: 'First Sale', desc: 'Sold cargo at a loomyard.' },
  { id: 'rockhound', name: 'Ore Hound', desc: 'Gathered 25 ore in one run.' },
  { id: 'heliumhunter', name: 'Sungas Hunter', desc: 'Collected 15 sungas in one run.' },
  { id: 'fartraveller', name: 'Far Weaver', desc: 'Reached the Kestrel Expanse.' },
  { id: 'choirdodger', name: 'Unraveller Dodger', desc: 'Outran the Unravellers.' },
  { id: 'rich', name: 'Well Threaded', desc: 'Held 2,000 credits at once.' },
  { id: 'cartographer', name: 'Cartographer', desc: 'Charted 10 planets.' },
  { id: 'atlas', name: 'Atlas Complete', desc: 'Found all 28 discoveries.' },
  { id: 'upgrader', name: 'Well Loomed', desc: 'Owned 5 upgrades at once.' },
  { id: 'survivor', name: 'Tide Survivor', desc: 'Finished Sol 6 with sail to spare.' },
];
