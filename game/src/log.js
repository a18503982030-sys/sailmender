// EMBERLIGHT SURVEY — log.js: the discovery log.
// Every entry is stamped with its Sol and written from the same state the
// HUD shows, so the log, the missions and the top bar can never disagree.
export function addLog(state, text) {
  state.log.unshift({ sol: state.sol, text });
  state.log = state.log.slice(0, 8);
}

export function pushLog(state, text) {
  addLog(state, text);
}

// The day's ledger: prices the player can compute gain and loss from.
export function ledgerLines(state, prices) {
  return [
    'SOL ' + state.sol + ' LEDGER — fuel ' + prices.fuel + 'cr/10u  •  ore ' + prices.ore + 'cr  •  helium ' + prices.helium + 'cr  •  data ' + prices.data + 'cr',
    'HOLDING: ' + state.ore + ' ore (' + (state.ore * prices.ore) + 'cr)  •  ' + state.helium + ' helium (' + (state.helium * prices.helium) + 'cr)  •  ' + state.data + ' data (' + (state.data * prices.data) + 'cr)',
    'NEXT TIDE: fuel +' + 2 + 'cr at Sol ' + Math.min(6, state.sol + 1) + ' — sell before the tide turns',
  ];
}
