import { describe, it, expect } from 'vitest';
import { bit } from '../src/engine/board';
import { lineCounts } from '../src/state/lineCounts';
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

  it('reads the auto candidates when they are on', () => {
    const cells = blank();
    for (let c = 0; c < 7; c++) cells[c].value = c + 1;
    const { rows } = lineCounts(cells, true);
    expect([...rows[0].keys()]).toEqual([8, 9]);
    expect(rows[0].get(8)).toBe(2);
    expect(rows[0].get(9)).toBe(2);
  });
});
