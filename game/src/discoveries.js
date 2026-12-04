// SAILMENDER — discoveries.js: the 28 named discoveries of the Atlas.
// Every planet carries two: an outer discovery, named when its survey
// crosses 50%, and a deep discovery, named at 100%. Discoveries are the
// game's compass — the count fills the Atlas, unlocks the rich outer
// worlds, and every one pays charts that sell at a loomyard.

// Build the two discovery records a planet definition row carries:
// row[9] is the outer discovery's name, row[10] the deep one's.
export function discoveriesFor(defRow) {
  return [
    { name: defRow[9], found: false },
    { name: defRow[10], found: false },
  ];
}

export function discoveryCount(world) {
  let n = 0;
  for (const w of world.worlds) for (const d of w.discoveries) if (d.found) n++;
  return n;
}

// Rich outer worlds unlock as the Atlas fills: gated by discoveries.
// rarityBySectorDistance: the farther out a world orbits, the rarer
// what it hides — Choir Deep worlds are RARE, Kestrel Expanse worlds
// MYTHIC, and the atlas pays out in that order.
export function rarityBySectorDistance(w) {
  if (w.sector >= 3) return 'MYTHIC';
  if (w.sector === 2) return 'RARE';
  return 'COMMON';
}

export function isWorldOpen(world, w) {
  if (w.orbit <= 1100) return true;
  const found = discoveryCount(world);
  if (w.name === 'Brass Thorn') return found >= 6;
  if (w.name === 'Hollow Mass') return found >= 10;
  if (w.name === 'Last Lantern') return found >= 14;
  if (w.name === 'Kestrel Deep') return found >= 18;
  return true;
}
