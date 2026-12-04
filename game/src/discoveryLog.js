// SAILMENDER — discoveryLog.js: the discovery log and the loom ledger.
// Every entry is stamped with its Sol and written from the same state
// the HUD shows, so the log, the missions and the gauges never
// disagree. The ledger is the day's sums: prices, holdings, and what
// selling everything aboard would bank before the tide turns.
import { lightPrice, orePrice, sungasPrice, DATA_PRICE } from './config.js';

export function addLog(state, text) {
  state.log.unshift({ sol: state.sol, text });
  if (state.log.length > 30) state.log.pop();
}

// The day's ledger: prices and holdings, so the player can do the sums.
export function ledgerLines(state) {
  const sol = state.sol;
  const sellAll = state.ore * orePrice(sol) + state.sungas * sungasPrice(sol) + state.data * DATA_PRICE;
  return {
    title: 'LOOM LEDGER — SOL ' + sol + '  •  Light +2cr/Sol — sell before the tide turns',
    prices: 'LIGHT ' + lightPrice(sol) + 'cr/10u    ORE ' + orePrice(sol) + 'cr    SUNGAS ' + sungasPrice(sol) + 'cr    CHARTS ' + DATA_PRICE + 'cr',
    holding: state.ore + ' ore (' + state.ore * orePrice(sol) + 'cr)  •  ' + state.sungas + ' sungas (' + state.sungas * sungasPrice(sol) + 'cr)  •  ' + state.data + ' charts (' + state.data * DATA_PRICE + 'cr)  •  ' + state.fiber + ' fiber',
    next: 'NEXT TIDE: light cells +2cr at Sol ' + Math.min(6, sol + 1) + ' — and the flare frays 12% harder',
    sell: 'SELL ALL: +' + sellAll + 'cr  •  REFILL 10 LIGHT: −' + lightPrice(sol) + 'cr  •  MEND 1 fiber = +7% sail',
  };
}
