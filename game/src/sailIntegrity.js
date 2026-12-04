// SAILMENDER — sailIntegrity.js: the woven sail itself — six panels,
// one integrity figure, and the two ways it changes: gravity shear
// frays the panel that faces the planet doing the shearing, and loom
// fiber mends the panels back. The sail is the resource and the risk:
// starlight refills it in the open, closeness tears it.

// The one number the run lives by: mean integrity of the six panels.
export function sailIntegrity(ship) {
  return ship.panels.reduce((a, b) => a + b, 0) / ship.panels.length;
}

// Fray one panel (the one facing the shear source) by an amount.
export function frayPanel(ship, panelIdx, amount) {
  ship.panels[panelIdx] = Math.max(0, ship.panels[panelIdx] - amount);
}

// mendSailWithFibre: mend every panel evenly with loom fiber — a
// loomyard re-weave (1 fiber = +7% total) or a field mend with
// needle and thread (3 fibers = +10% total, X key).
export function mendSailWithFibre(ship, totalGain) {
  const gain = totalGain / ship.panels.length;
  ship.panels = ship.panels.map((p) => Math.min(100, p + gain));
}
