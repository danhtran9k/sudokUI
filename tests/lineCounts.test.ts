import { describe, it, expect } from 'vitest';
import { bit } from '../src/engine/board';
import { lineCandidateHighlights, lineCounts } from '../src/state/lineCounts';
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

  it('reads the auto candidates when they are on', () => {
    const cells = blank();
    for (let c = 0; c < 7; c++) cells[c].value = c + 1;
    const { rows } = lineCounts(cells, true);
    expect([...rows[0].keys()]).toEqual([8, 9]);
    expect(rows[0].get(8)).toBe(2);
    expect(rows[0].get(9)).toBe(2);
  });
});
