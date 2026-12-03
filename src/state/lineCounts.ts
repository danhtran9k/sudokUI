import type { CellState } from './gameStore';
import { engineGrid } from './gameStore';
import { bit, UNITS } from '../engine/board';
import type { Grid } from '../engine/board';

/** One row's or column's count: each digit still missing from the line, with
 *  how many of the line's empty cells may still take it (the auto candidates,
 *  or the player's own marks when auto candidates are off). */
export type LineCount = Map<number, number>;

/** The counts for the nine rows and the nine columns, in that order. */
export function lineCounts(cells: CellState[], auto: boolean, grid?: Grid): { rows: LineCount[]; cols: LineCount[] } {
  const cands = auto ? (grid ?? engineGrid(cells)).cands : null;
  const count = (line: number[]): LineCount => {
    const out: LineCount = new Map();
    for (let d = 1; d <= 9; d++) {
      if (line.some((i) => cells[i].value === d)) continue;
      const mask = bit(d);
      out.set(d, line.filter((i) => !cells[i].value && ((cands ? cands[i] : cells[i].corner | cells[i].center) & mask)).length);
    }
    return out;
  };
  return { rows: UNITS.slice(0, 9).map(count), cols: UNITS.slice(9, 18).map(count) };
}
