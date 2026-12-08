import { bit, UNITS } from '../engine/board';
import type { Grid } from '../engine/board';
import { engineGrid } from './gameStore';
import type { CellState } from './gameStore';

/** Digits with 2 through `count` marked positions in a box, by cell.
 * Manual marks include both layers, so Snyder corner notes count too.
 * A digit already placed in the box never qualifies. */
export function boxCandidateHighlights(cells: CellState[], auto: boolean, count: 2 | 3 | 4, grid?: Grid): Map<number, number> {
  const out = new Map<number, number>();
  const cands = auto ? (grid ?? engineGrid(cells)).cands : null;
  for (const box of UNITS.slice(18)) {
    for (let d = 1; d <= 9; d++) {
      if (box.some((i) => cells[i].value === d)) continue;
      const mask = bit(d);
      const positions = box.filter((i) => !cells[i].value && ((cands ? cands[i] : cells[i].corner | cells[i].center) & mask));
      if (positions.length >= 2 && positions.length <= count)
        for (const i of positions) out.set(i, (out.get(i) ?? 0) | mask);
    }
  }
  return out;
}
