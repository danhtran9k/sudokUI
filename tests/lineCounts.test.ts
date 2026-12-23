import { describe, it, expect } from 'vitest';
import { bit } from '../src/engine/board';
import { digitCorners, lineCandidateHighlights, lineCorners, lineCounts } from '../src/state/lineCounts';
import type { CellState } from '../src/state/gameStore';

const blank = (): CellState[] => Array.from({ length: 81 }, () => ({
  value: 0, given: false, corner: 0, center: 0, excluded: 0, colors: []
}));

describe('row and column counts', () => {
  it('lists each line\'s missing digits with the places marked for them', () => {
    const cells = blank();
    cells[0].value = 5;
    cells[1].corner = bit(3) | bit(7);
    cells[2].center = bit(3);
    cells[4].corner = cells[4].center = bit(3);
    const { rows, cols } = lineCounts(cells, false);
    expect(rows[0].has(5)).toBe(false);
    expect(rows[0].size).toBe(8);
    expect(rows[0].get(3)).toBe(3);
    expect(rows[0].get(7)).toBe(1);
    expect(rows[0].get(1)).toBe(0);
    expect(cols[0].has(5)).toBe(false);
    expect(cols[1].get(3)).toBe(1);
    expect(rows[1].size).toBe(9);
  });

  it('marks a digit that claims: its places in one box that has it elsewhere', () => {
    const cells = blank();
    // row 2 (index 1): 5 only at r2c4 and r2c6, both in box 2
    cells[9 + 3].corner = bit(5) | bit(7);
    cells[9 + 5].corner = bit(5);
    cells[9 + 0].corner = bit(1);
    // 7 only at r2c4 and r2c8: two boxes, no claim
    cells[9 + 7].corner = bit(7);
    // box 2 has 5 outside row 2 at r1c5
    cells[4].corner = bit(5);
    const { rows, rowClaims } = lineCounts(cells, false, undefined, 2);
    expect(rows[1].get(5)).toBe(2);
    expect(rowClaims[1].has(5)).toBe(true);
    expect(rowClaims[1].has(7)).toBe(false);
    // nothing left to take: no claim
    cells[4].corner = 0;
    expect(lineCounts(cells, false, undefined, 2).rowClaims[1].has(5)).toBe(false);
    // another count than the filter: no claim
    cells[4].corner = bit(5);
    expect(lineCounts(cells, false, undefined, 3).rowClaims[1].has(5)).toBe(false);
  });

  it('highlights candidates by row or by column, never both', () => {
    const cells = blank();
    // 5 twice in row 1 (r1c1, r1c4), and twice in column 1 (r1c1, r5c1)
    for (const i of [0, 3, 36]) cells[i].corner = bit(5);
    expect(lineCandidateHighlights(cells, false, 2, 'row')).toEqual(new Map([[0, bit(5)], [3, bit(5)]]));
    expect(lineCandidateHighlights(cells, false, 2, 'col')).toEqual(new Map([[0, bit(5)], [36, bit(5)]]));
  });

  it('finds the right angles between two-place rows', () => {
    const id = (r: number, c: number) => (r - 1) * 9 + c - 1;
    const at = (...rc: [number, number][]) => {
      const cells = blank();
      for (const [r, c] of rc) cells[id(r, c)].corner = bit(7);
      return cells;
    };
    // both sides stand: an X-Wing's rectangle
    expect(lineCorners(at([2, 3], [2, 8], [7, 3], [7, 8]), false, 7, 'row')).toEqual({
      strong: [[id(2, 3), id(2, 8)], [id(7, 3), id(7, 8)]],
      weak: [[id(2, 3), id(7, 3)], [id(2, 8), id(7, 8)]]
    });
    // one side, the loose ends in the same three columns: a Skyscraper's
    expect(lineCorners(at([2, 3], [2, 8], [7, 3], [7, 9]), false, 7, 'row').weak).toEqual([[id(2, 3), id(7, 3)]]);
    // and with the loose ends far apart: a link for a longer chain
    expect(lineCorners(at([2, 3], [2, 8], [7, 3], [7, 5]), false, 7, 'row').weak).toEqual([[id(2, 3), id(7, 3)]]);
    // fins in the box of the loose end: with the X-Wing's corner there, and without (sashimi)
    for (const rest of [[8, 9], [7, 8, 9], [7, 9]]) {
      expect(lineCorners(at([2, 3], [2, 8], [7, 3], ...rest.map((c): [number, number] => [7, c])), false, 7, 'row')).toEqual({
        strong: [[id(2, 3), id(2, 8)]],
        weak: [[id(2, 3), id(7, 3)]]
      });
    }
    // a finned line's places in a third box, no shared column: nothing
    for (const cells of [
      at([2, 3], [2, 8], [7, 3], [7, 5], [7, 9]),
      at([2, 3], [2, 8], [7, 1], [7, 9])
    ]) expect(lineCorners(cells, false, 7, 'row')).toEqual({ strong: [], weak: [] });
    // another digit, and the same shape read by columns
    expect(lineCorners(at([2, 3], [2, 8], [7, 3], [7, 8]), false, 6, 'row').weak).toEqual([]);
    expect(lineCorners(at([3, 2], [8, 2], [3, 7], [9, 7]), false, 7, 'col').weak).toEqual([[id(3, 2), id(3, 7)]]);
  });

  it('gathers a digit\'s right angles from rows and columns, and where two-place lines meet', () => {
    const id = (r: number, c: number) => (r - 1) * 9 + c - 1;
    // the 3s of a player's board (23 December 2026)
    const rows: [number, number[]][] = [[1, [5, 8]], [3, [6, 7, 8]], [4, [3, 7]], [5, [2, 3, 7, 8]], [7, [5, 9]], [8, [2, 6, 9]], [9, [2, 3, 5]]];
    const cells = blank();
    for (const [r, cs] of rows) for (const c of cs) cells[id(r, c)].corner = bit(3);
    expect(digitCorners(cells, false, 3)).toEqual({
      // a Skyscraper's rows 1 and 7; columns 6 and 9, joined in row 8; row 7 meets column 9
      strong: [[id(1, 5), id(1, 8)], [id(7, 5), id(7, 9)], [id(3, 6), id(8, 6)], [id(7, 9), id(8, 9)]],
      weak: [[id(1, 5), id(7, 5)], [id(8, 6), id(8, 9)]]
    });
    // later in that game: rows 4 and 9 share only column 3, a link of the chain
    // r4c7 = r4c3 - r9c3 = r9c5 - r1c5 = r1c8, which takes the 3 out of r3c7 and r5c8
    const later = blank();
    for (const [r, cs] of [[1, [5, 8]], [3, [6, 7, 8]], [4, [3, 7]], [5, [2, 3, 8]], [7, [5, 9]], [8, [2, 6, 9]], [9, [3, 5]]] as [number, number[]][]) {
      for (const c of cs) later[id(r, c)].corner = bit(3);
    }
    const chain = digitCorners(later, false, 3);
    for (const side of [[id(4, 3), id(4, 7)], [id(9, 3), id(9, 5)], [id(1, 5), id(1, 8)]]) expect(chain.strong).toContainEqual(side);
    for (const side of [[id(4, 3), id(9, 3)], [id(1, 5), id(9, 5)]]) expect(chain.weak).toContainEqual(side);
    // an X-Wing whose columns have two places too: four strong sides, each once
    const wing = blank();
    for (const [r, c] of [[2, 3], [2, 8], [7, 3], [7, 8]]) wing[id(r, c)].corner = bit(3);
    const { strong, weak } = digitCorners(wing, false, 3);
    expect([strong.length, weak.length]).toEqual([4, 0]);
  });

  it('reads the auto candidates when they are on', () => {
    const cells = blank();
    for (let c = 0; c < 7; c++) cells[c].value = c + 1;
    const { rows } = lineCounts(cells, true);
    expect([...rows[0].keys()]).toEqual([8, 9]);
    expect(rows[0].get(8)).toBe(2);
    expect(rows[0].get(9)).toBe(2);
  });
});
