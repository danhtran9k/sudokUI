import { bit, CELL_UNITS, UNITS } from '../engine/board';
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

/** Digits that point, by cell: 2 through `count` places in a box, all of them
 *  in one row or one column, and that line still has the digit outside the
 *  box, so a Pointing takes it out there. Marked under the candidates, as a
 *  claim is in the count strips (lineCounts.ts); which cells lose it is left
 *  to the player. */
export function boxPointings(cells: CellState[], auto: boolean, count: 2 | 3 | 4, grid?: Grid): Map<number, number> {
  const out = new Map<number, number>();
  const cands = auto ? (grid ?? engineGrid(cells)).cands : null;
  const has = (i: number, mask: number) => !cells[i].value && ((cands ? cands[i] : cells[i].corner | cells[i].center) & mask) !== 0;
  for (const box of UNITS.slice(18)) {
    for (let d = 1; d <= 9; d++) {
      if (box.some((i) => cells[i].value === d)) continue;
      const mask = bit(d);
      const places = box.filter((i) => has(i, mask));
      if (places.length < 2 || places.length > count) continue;
      for (const k of [0, 1]) {
        const line = CELL_UNITS[places[0]][k];
        if (!places.every((i) => CELL_UNITS[i][k] === line)) continue;
        if (UNITS[line].some((i) => !box.includes(i) && has(i, mask)))
          for (const i of places) out.set(i, (out.get(i) ?? 0) | mask);
      }
    }
  }
  return out;
}
