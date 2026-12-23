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

/** The right angles of one digit: a row (or column) where it has exactly two
 *  places, and another line with a place straight below or above one of them.
 *  `strong` holds the two-place lines, `weak` the sides that leave them at a
 *  right angle. The other line qualifies in one of two ways:
 *  - It has two places as well. Both sides standing is an X-Wing's rectangle;
 *    one is a Skyscraper's, or, with its loose ends in different boxes' lines,
 *    a link that takes nothing out alone but carries a longer chain.
 *  - It has more, and all but the one at the corner lie in one box: a finned
 *    or sashimi X-Wing's line. That box's places together are the far end:
 *    not the corner, then one of them. It must lie in the same three columns
 *    (rows) as the first line's loose end. Only the angle is given, not the
 *    fins.
 *  What a shape takes out, if anything, is left to the player. */
export function lineCorners(cells: CellState[], auto: boolean, digit: number, lines: 'row' | 'col', grid?: Grid): {
  strong: [number, number][]; weak: [number, number][];
} {
  const cands = auto ? (grid ?? engineGrid(cells)).cands : null;
  const mask = bit(digit);
  const across = (i: number) => (lines === 'row' ? i % 9 : Math.floor(i / 9));
  const chute = (i: number) => Math.floor(across(i) / 3);
  const all = (lines === 'row' ? UNITS.slice(0, 9) : UNITS.slice(9, 18)).map((line) =>
    line.some((i) => cells[i].value === digit)
      ? []
      : line.filter((i) => !cells[i].value && ((cands ? cands[i] : cells[i].corner | cells[i].center) & mask))
  );
  const pairs = all.filter((p): p is [number, number] => p.length === 2);
  const strong = new Set<number[]>();
  const weak: [number, number][] = [];
  pairs.forEach((p, k) => {
    for (const q of pairs.slice(k + 1)) {
      const sides = p.flatMap((a) => q.filter((b) => across(a) === across(b)).map((b): [number, number] => [a, b]));
      if (!sides.length) continue;
      strong.add(p).add(q);
      weak.push(...sides);
    }
    for (const q of all) {
      if (q.length < 3) continue;
      for (const [a, end] of [p, [p[1], p[0]]]) {
        const corner = q.find((i) => across(i) === across(a));
        // a corner in the far end's box leaves the line in one box: a claim, not a fin
        if (corner === undefined || chute(corner) === chute(end)) continue;
        if (!q.every((i) => i === corner || chute(i) === chute(end))) continue;
        strong.add(p);
        weak.push([a, corner]);
      }
    }
  });
  return { strong: pairs.filter((p) => strong.has(p)), weak };
}

/** Every right angle of one digit, for the Corner highlight: those of its rows
 *  and of its columns (lineCorners), and each cell where a row and a column
 *  that both have exactly two places meet. A side that is itself a two-place
 *  line is given once, as strong. */
export function digitCorners(cells: CellState[], auto: boolean, digit: number, grid?: Grid): {
  strong: [number, number][]; weak: [number, number][];
} {
  const mask = bit(digit);
  const cands = auto ? (grid ?? engineGrid(cells)).cands : null;
  const pairsOf = (lines: number[][]) => lines
    .filter((line) => !line.some((i) => cells[i].value === digit))
    .map((line) => line.filter((i) => !cells[i].value && ((cands ? cands[i] : cells[i].corner | cells[i].center) & mask)))
    .filter((p): p is [number, number] => p.length === 2);
  const strong = new Map<string, [number, number]>();
  const weak = new Map<string, [number, number]>();
  const put = (to: Map<string, [number, number]>, [a, b]: [number, number]) => to.set(`${Math.min(a, b)}-${Math.max(a, b)}`, [a, b]);
  for (const lines of ['row', 'col'] as const) {
    const found = lineCorners(cells, auto, digit, lines, grid);
    found.strong.forEach((p) => put(strong, p));
    found.weak.forEach((p) => put(weak, p));
  }
  const cols = pairsOf(UNITS.slice(9, 18));
  for (const row of pairsOf(UNITS.slice(0, 9))) {
    for (const col of cols) {
      if (!row.some((i) => col.includes(i))) continue;
      put(strong, row);
      put(strong, col);
    }
  }
  strong.forEach((_, k) => weak.delete(k));
  return { strong: [...strong.values()], weak: [...weak.values()] };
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
