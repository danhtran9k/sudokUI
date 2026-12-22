import type { CellState } from './gameStore';
import { engineGrid } from './gameStore';
import { bit, CELL_UNITS, UNITS } from '../engine/board';
import type { Grid } from '../engine/board';

/** One row's or column's count: each digit still missing from the line, with
 *  how many of the line's empty cells may still take it (the auto candidates,
 *  or the player's own marks when auto candidates are off). */
export type LineCount = Map<number, number>;

/** Digits with exactly `count` places in a row, or in a column, by cell: the
 *  line's version of the box candidate highlight (boxCandidates.ts), drawn
 *  the same way. A digit already placed in the line never qualifies. */
export function lineCandidateHighlights(cells: CellState[], auto: boolean, count: number, lines: 'row' | 'col', grid?: Grid): Map<number, number> {
  const out = new Map<number, number>();
  const cands = auto ? (grid ?? engineGrid(cells)).cands : null;
  for (const line of lines === 'row' ? UNITS.slice(0, 9) : UNITS.slice(9, 18)) {
    for (let d = 1; d <= 9; d++) {
      if (line.some((i) => cells[i].value === d)) continue;
      const mask = bit(d);
      const places = line.filter((i) => !cells[i].value && ((cands ? cands[i] : cells[i].corner | cells[i].center) & mask));
      if (places.length === count) for (const i of places) out.set(i, (out.get(i) ?? 0) | mask);
    }
  }
  return out;
}

/** The counts for the nine rows and the nine columns, in that order, and with
 *  `claimAt`, the digits of each line that claim: exactly `claimAt` places in
 *  the line, all of them in one box, and that box still has the digit outside
 *  the line, so a Claiming (Box/Line Reduction) takes it out there. The strip
 *  tints them apart; which box and which cells is left to the player. */
export function lineCounts(cells: CellState[], auto: boolean, grid?: Grid, claimAt?: number): {
  rows: LineCount[]; cols: LineCount[]; rowClaims: Set<number>[]; colClaims: Set<number>[];
} {
  const cands = auto ? (grid ?? engineGrid(cells)).cands : null;
  const has = (i: number, mask: number) => !cells[i].value && ((cands ? cands[i] : cells[i].corner | cells[i].center) & mask) !== 0;
  const count = (line: number[]): LineCount => {
    const out: LineCount = new Map();
    for (let d = 1; d <= 9; d++) {
      if (line.some((i) => cells[i].value === d)) continue;
      const mask = bit(d);
      out.set(d, line.filter((i) => has(i, mask)).length);
    }
    return out;
  };
  const claims = (line: number[], counted: LineCount): Set<number> => {
    const out = new Set<number>();
    if (!claimAt) return out;
    for (const [d, n] of counted) {
      if (n !== claimAt) continue;
      const mask = bit(d);
      const places = line.filter((i) => has(i, mask));
      const box = CELL_UNITS[places[0]][2];
      if (!places.every((i) => CELL_UNITS[i][2] === box)) continue;
      if (UNITS[box].some((i) => !line.includes(i) && has(i, mask))) out.add(d);
    }
    return out;
  };
  const rows = UNITS.slice(0, 9).map(count);
  const cols = UNITS.slice(9, 18).map(count);
  return {
    rows, cols,
    rowClaims: rows.map((c, r) => claims(UNITS[r], c)),
    colClaims: cols.map((c, k) => claims(UNITS[9 + k], c))
  };
}
