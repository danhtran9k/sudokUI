import { describe, it, expect } from 'vitest';
import { bit, emptyGrid } from '../src/engine/board';
import { boxCandidateHighlights, boxPointings } from '../src/state/boxCandidates';
import type { CellState } from '../src/state/gameStore';

const blank = (): CellState[] => Array.from({ length: 81 }, () => ({
  value: 0, given: false, corner: 0, center: 0, excluded: 0, colors: []
}));

describe('candidate positions in boxes', () => {
  it('highlights 4 and 7 in the example box, rather than cells with two candidates', () => {
    const cells = blank();
    cells[0].corner = bit(3) | bit(5);
    cells[1].value = 8;
    cells[2].corner = bit(2) | bit(3) | bit(5);
    cells[9].value = 1;
    cells[10].corner = bit(2) | bit(4) | bit(6) | bit(7);
    cells[11].corner = bit(2) | bit(6);
    cells[18].value = 9;
    cells[19].corner = bit(2) | bit(4) | bit(5) | bit(6) | bit(7);
    cells[20].corner = bit(2) | bit(5) | bit(6);
    const found = boxCandidateHighlights(cells, false, 2);
    expect(found.get(10)).toBe(bit(4) | bit(7));
    expect(found.get(19)).toBe(bit(4) | bit(7));
    expect(found.has(11)).toBe(false);
    // 3 is also marked in exactly two positions in this box.
    expect(found.get(0)).toBe(bit(3));
    expect(boxCandidateHighlights(cells, false, 4).get(20)).toBe(bit(5) | bit(6));
  });

  it('counts each cell once across both layers, and each box separately', () => {
    const cells = blank();
    cells[0].corner = cells[0].center = bit(4);
    cells[1].center = bit(4);
    cells[3].center = bit(4);
    expect([...boxCandidateHighlights(cells, false, 2).keys()]).toEqual([0, 1]);
    cells[2].value = 4;
    expect(boxCandidateHighlights(cells, false, 2).size).toBe(0);
  });

  it('uses auto candidates and respects exclusions as the board changes', () => {
    const cells = blank();
    const grid = emptyGrid();
    grid.cands.fill(0);
    for (const i of [0, 1, 2]) grid.cands[i] = bit(7);
    expect(boxCandidateHighlights(cells, true, 2, grid).size).toBe(0);
    expect([...boxCandidateHighlights(cells, true, 3, grid).keys()]).toEqual([0, 1, 2]);
    grid.cands[2] = 0;
    expect([...boxCandidateHighlights(cells, true, 2, grid).keys()]).toEqual([0, 1]);
    expect([...boxCandidateHighlights(cells, true, 4, grid).keys()]).toEqual([0, 1]);
  });

  it.each([false, true])('includes all counts from 2 to the selected maximum (auto: %s)', (auto) => {
    const cells = blank();
    const grid = emptyGrid();
    grid.cands.fill(0);
    const box = [0, 1, 2, 9, 10];
    // Digits 1..5 have respectively 1..5 possible positions in this box.
    for (let d = 1; d <= 5; d++) {
      for (const i of box.slice(0, d)) {
        cells[i].corner |= bit(d);
        grid.cands[i] |= bit(d);
      }
    }
    for (const max of [2, 3, 4] as const) {
      const found = boxCandidateHighlights(cells, auto, max, grid);
      const expectedMask = Array.from({ length: max - 1 }, (_, k) => bit(k + 2))
        .reduce((mask, digit) => mask | digit, 0);
      expect(found.get(0)).toBe(expectedMask);
      expect(found.has(box[max])).toBe(false);
      expect(found.size).toBe(max);
    }
  });
});

describe('pointing', () => {
  it('marks a digit whose box places share a line that has it elsewhere', () => {
    const cells = blank();
    // box 1: 5 only at r1c1 and r1c3, both in row 1; row 1 has 5 at r1c7
    cells[0].corner = bit(5);
    cells[2].corner = bit(5);
    cells[6].corner = bit(5);
    expect(boxPointings(cells, false, 2)).toEqual(new Map([[0, bit(5)], [2, bit(5)]]));
    // nothing left to take in row 1: no pointing
    cells[6].corner = 0;
    expect(boxPointings(cells, false, 2).size).toBe(0);
  });

  it('skips places that sit on no common line, and counts past the limit', () => {
    const cells = blank();
    // box 1: 7 at r1c1 and r2c2, diagonal; both lines have 7 elsewhere
    cells[0].corner = bit(7);
    cells[10].corner = bit(7);
    cells[8].corner = bit(7);
    cells[73].corner = bit(7);
    expect(boxPointings(cells, false, 3).size).toBe(0);
    // column 1: 4 at r1c1, r2c1, r3c1 in box 1, and at r9c1
    for (const i of [0, 9, 18, 72]) cells[i].corner |= bit(4);
    expect(boxPointings(cells, false, 2).has(9)).toBe(false);
    expect(boxPointings(cells, false, 3).get(9)).toBe(bit(4));
  });
});
