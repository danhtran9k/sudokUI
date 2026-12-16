import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useGame, engineGrid } from '../src/state/gameStore';
import { useSettings } from '../src/state/settings';
import { RELAX_TIMING } from '../src/config/relax';
import { bit, UNITS } from '../src/engine/board';

vi.hoisted(() => {
  const saved = new Map<string, string>();
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => saved.get(k) ?? null,
    setItem: (k: string, v: string) => void saved.set(k, v),
    removeItem: (k: string) => void saved.delete(k)
  };
});
const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';
const game = () => useGame.getState();
beforeEach(() => {
  vi.useFakeTimers();
  useSettings.getState().set({ relaxEnabled: false, relaxAutoSingle: true, confirmAssist: true });
  game().startGame(EASY, 196, 'Easy');
  game().setMode('digit');
  game().select([], false);
  useGame.setState({ autoCandidates: true });
});
afterEach(() => { vi.clearAllTimers(); vi.useRealTimers(); });
/** the player puts a correct digit in an empty cell (not one of `avoid`) */
const fill = (digit: number, avoid: number[] = []) => {
  const sol = game().info!.solution;
  const cell = game().cells.findIndex((c, i) => !c.value && sol[i] === String(digit) && !avoid.includes(i));
  game().select([cell], false);
  game().input(digit);
  return cell;
};

describe('Relax: only visible single-candidate cells', () => {
  it('enabling turns on candidates without either confirmation, and waits for a placed digit to fill', async () => {
    const cells = game().cells.map((c) => ({ ...c }));
    cells[0].corner = bit(1); // unknown corner notes would normally ask first
    useGame.setState({ cells, autoCandidates: false, markContract: 'unknown' });
    game().setRelaxEnabled(true);
    expect(game().autoCandidates).toBe(true);
    expect(game().pendingAssist).toBeNull();
    expect(game().contractPrompt).toBe(false);
    expect(game().relaxAnimation).toBeNull();
    const values = game().cells.map((c) => c.value);
    await vi.runAllTimersAsync();
    expect(game().cells.map((c) => c.value)).toEqual(values);
    game().numberKey(5); // a tap that fills nothing does not start it either
    await vi.runAllTimersAsync();
    expect(game().cells.map((c) => c.value)).toEqual(values);
    game().numberKey(5);
    fill(5);
    expect(game().relaxAnimation?.phase).toBe('fade');
    await vi.runAllTimersAsync();
    expect(game().assisted).toBe(true);
  });

  it('shows candidates when Relax switches them on, and preserves an existing hidden display', () => {
    useSettings.getState().set({ hideMarks: true });
    useGame.setState({ autoCandidates: false });
    game().setRelaxEnabled(true);
    expect(useSettings.getState().hideMarks).toBe(false);
    expect(game().autoCandidates).toBe(true);
    useSettings.getState().set({ hideMarks: true });
    game().setRelaxEnabled(false);
    game().setRelaxEnabled(true);
    expect(useSettings.getState().hideMarks).toBe(true);
    useSettings.getState().set({ hideMarks: false });
  });

  it('fills one cell per 500 ms, only when its displayed list has one candidate; Undo restores the batch', async () => {
    game().setRelaxEnabled(true);
    fill(5);
    const before = game().cells;
    let count = 0;
    const unsubscribe = useGame.subscribe((current, previous) => {
      if (current.cells === previous.cells) return;
      const grid = engineGrid(previous.cells);
      for (let i = 0; i < 81; i++) {
        if (!previous.cells[i].value && current.cells[i].value) {
          expect(grid.cands[i]).toBe(bit(current.cells[i].value));
          count++;
        }
      }
    });
    try {
      expect(game().cells).toEqual(before);
      await vi.advanceTimersByTimeAsync(RELAX_TIMING.fadeOutMs);
      expect(count).toBe(1);
      expect(game().relaxAnimation?.phase).toBe('reveal');
      await vi.advanceTimersByTimeAsync(RELAX_TIMING.fadeInMs);
      expect(count).toBe(1);
      await vi.runAllTimersAsync();
      expect(count).toBeGreaterThan(1);
    } finally { unsubscribe(); }
    const after = game().cells;
    expect(game().history).toHaveLength(2); // the player's digit, then the run
    expect(game().relaxAnimation).toBeNull();
    game().undo();
    expect(game().cells).toEqual(before);
    game().redo();
    expect(game().cells).toEqual(after);
  });

  it('enabling fills nothing; a placed digit then also fills box hidden singles', async () => {
    const puzzle = '.4.......3......9...189.6.32....1.3.97..3..26.3.6....58.6.273...9......7.......1.';
    game().startGame(puzzle, 446, 'Easy');
    useGame.setState({ autoCandidates: true });
    const before = game().cells;
    const grid = engineGrid(before);
    expect(grid.cands.some((c, i) => !grid.values[i] && c !== 0 && (c & (c - 1)) === 0)).toBe(false);
    expect(UNITS.some((u) => !u.some((i) => grid.values[i] === 1) && u.filter((i) => !grid.values[i] && (grid.cands[i] & bit(1))).length === 1)).toBe(true);
    game().setRelaxEnabled(true);
    await vi.runAllTimersAsync();
    expect(game().cells).toEqual(before);
    expect(game().history).toHaveLength(0);
    fill(1);
    const placed = game().cells;
    await vi.runAllTimersAsync();
    expect(game().cells).not.toEqual(placed);
    expect(game().history).toHaveLength(2);
  });

  it('enables candidates but does not fill when Auto-single is unchecked', async () => {
    useSettings.getState().set({ relaxAutoSingle: false });
    useGame.setState({ autoCandidates: false });
    const before = game().cells.map((c) => c.value);
    game().setRelaxEnabled(true);
    await vi.runAllTimersAsync();
    expect(game().autoCandidates).toBe(true);
    expect(game().cells.map((c) => c.value)).toEqual(before);
  });

  it('cancels pending placements when disabled', async () => {
    game().setRelaxEnabled(true);
    fill(5);
    const before = game().cells;
    game().setRelaxEnabled(false);
    await vi.runAllTimersAsync();
    expect(game().cells).toEqual(before);
    expect(game().relaxAnimation).toBeNull();
  });

  it('Undo during a sequence cancels the rest', async () => {
    game().setRelaxEnabled(true);
    fill(5);
    const before = game().cells;
    await vi.advanceTimersByTimeAsync(RELAX_TIMING.fadeOutMs);
    game().undo();
    await vi.runAllTimersAsync();
    expect(game().cells).toEqual(before);
    expect(game().relaxAnimation).toBeNull();
  });

  it('does not continue into another game', async () => {
    game().setRelaxEnabled(true);
    fill(5);
    game().startGame(EASY, 196, 'Easy');
    const before = game().cells;
    await vi.runAllTimersAsync();
    expect(game().cells).toEqual(before);
    expect(game().relaxAnimation).toBeNull();
  });
  it('placing a 2 also fills newly exposed naked singles of other digits', async () => {
    const solution = game().info!.solution;
    // Leave all 2s empty, plus one 3. This gives both naked 2s and
    // multi-candidate {2,3} cells without relying on pencil exclusions.
    const extra = solution.indexOf('3');
    const puzzle = [...solution].map((d, i) => d === '2' || i === extra ? '.' : d).join('');
    game().startGame(puzzle, 196, 'Easy');
    useGame.setState({ autoCandidates: true });
    useSettings.getState().set({ relaxEnabled: true });
    const start = engineGrid(game().cells);
    expect(start.cands.some((c, i) => !start.values[i] && c === bit(2))).toBe(true);
    expect(start.cands.some((c, i) => !start.values[i] && c === (bit(2) | bit(3)))).toBe(true);
    // a tap alone fills nothing
    game().numberKey(2);
    await vi.runAllTimersAsync();
    expect(game().history).toHaveLength(0);
    game().numberKey(2);
    // the player puts in one of the naked 2s
    game().select([start.cands.findIndex((c, i) => !start.values[i] && c === bit(2))], false);
    game().input(2);
    const before = game().cells;
    const unsubscribe = useGame.subscribe((current, previous) => {
      if (current.cells === previous.cells) return;
      const candidates = engineGrid(previous.cells);
      for (let i = 0; i < 81; i++) {
        if (current.cells[i].value !== previous.cells[i].value) {
          expect(candidates.cands[i]).toBe(bit(current.cells[i].value));
        }
      }
    });
    try {
      await vi.runAllTimersAsync();
    } finally { unsubscribe(); }
    expect(game().cells.some((c, i) => c.value !== before[i].value)).toBe(true);
    expect(game().cells[extra].value).toBe(3); // a newly naked 3 is filled in the same run
    expect(game().history).toHaveLength(2);
    game().undo();
    expect(game().cells).toEqual(before);
  });

  it('after a placed 2, fills r3c4 as the only 2 in the top-middle box despite its {2,5,9} candidates', async () => {
    const puzzle = ['25...7..6', '7..4...8.', '14.......', '...82..6.',
      '815346927', '.2..75...', '.......31', '.3...2..8', '48.6...79'].join('');
    game().startGame(puzzle, 196, 'Easy');
    useGame.setState({ autoCandidates: true });
    useSettings.getState().set({ relaxEnabled: true });
    const before = game().cells;
    const grid = engineGrid(before);
    expect(grid.cands[21]).toBe(bit(2) | bit(5) | bit(9));
    expect(UNITS[19].filter((i) => !grid.values[i] && (grid.cands[i] & bit(2)))).toEqual([21]);
    fill(2, [21]);
    const placed = game().cells;
    await vi.runAllTimersAsync();
    expect(game().cells[21].value).toBe(2);
    expect(game().history).toHaveLength(2);
    game().undo();
    expect(game().cells).toEqual(placed);
    game().undo();
    expect(game().cells).toEqual(before);
  });

  it.each([0, 9])('does not fill a hidden single found only in row/column unit %s', async (unit) => {
    const solution = game().info!.solution;
    const target = UNITS[unit].find((i) => solution[i] === '2')!;
    const cells = game().cells.map((c, i) => ({ ...c, value: 0, given: false,
      corner: 0, center: 0, excluded: UNITS[unit].includes(i) && i !== target ? bit(2) : 0 }));
    useGame.setState({ cells, autoCandidates: true });
    useSettings.getState().set({ relaxEnabled: true });
    game().numberKey(2);
    await vi.runAllTimersAsync();
    expect(game().cells).toEqual(cells);
    expect(game().relaxAnimation).toBeNull();
    expect(game().history).toHaveLength(0);
  });

  it('after a placed 1, fills the lone 9 in the middle box and its 1', async () => {
    const puzzle = ['258..7..6', '7..4...82', '14.2.87..', '...82..6.',
      '815346927', '.2..7581.', '....84.31', '.3...2..8', '48.6...79'].join('');
    game().startGame(puzzle, 196, 'Easy');
    useGame.setState({ autoCandidates: true });
    useSettings.getState().set({ relaxEnabled: true });
    const before = game().cells;
    expect(engineGrid(before).cands[48]).toBe(bit(9)); // r6c4
    fill(1, [32]);
    expect(game().relaxAnimation?.cell).toBe(48);
    await vi.advanceTimersByTimeAsync(RELAX_TIMING.fadeOutMs);
    expect(game().cells[48].value).toBe(9);
    await vi.runAllTimersAsync();
    expect(game().cells[32].value).toBe(1); // r4c6, the other empty cell of that box
    expect(game().history).toHaveLength(2);
    game().undo();
    game().undo();
    expect(game().cells).toEqual(before);
  });

});
