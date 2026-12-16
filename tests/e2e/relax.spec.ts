import { test, expect } from '@playwright/test';
import { gameOnBoard } from './ready';

const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';

for (const width of [160, 390, 1280]) {
  test.describe(`Relax controls at ${width}px`, () => {
    test.use({ viewport: { width, height: 844 } });
    test('fits the page and turns on visible candidates without filling a digit', async ({ page }) => {
      await page.addInitScript(() => localStorage.setItem('sudokui-welcomed', '1'));
      await page.goto(`/#p=${EASY}`);
      await gameOnBoard(page);
      const controls = page.locator('.board-review-options');
      await expect(controls.getByRole('checkbox')).toHaveCount(4);
      expect(await page.locator('.layout').evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
      const game = () => page.evaluate(() => JSON.parse(localStorage.getItem('sudokui-game-v1')!).state);
      const values = (await game()).cells.map((c: { value: number }) => c.value);
      await page.getByRole('button', { name: 'Hide marks', exact: true }).click();
      const auto = controls.getByRole('checkbox', { name: 'Auto single box/cell', exact: true });
      await auto.check();
      await expect(auto).toBeChecked();
      await expect(page.locator('.marks-hidden')).toHaveCount(0);
      await expect.poll(async () => (await game()).autoCandidates).toBe(true);
      expect((await game()).cells.map((c: { value: number }) => c.value)).toEqual(values);
      await auto.uncheck();
      await expect(auto).not.toBeChecked();
      await controls.getByRole('checkbox', { name: 'Highlight candidate positions in boxes', exact: true }).check();
      await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('sudokui-settings-v1')!).state.highlightBoxCandidates)).toBe(true);
    });
  });
}
