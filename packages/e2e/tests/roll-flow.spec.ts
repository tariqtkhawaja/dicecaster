import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('app loads and shows the roll controls', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Dicecaster' })).toBeVisible();
  await expect(page.getByRole('button', { name: /roll/i })).toBeVisible();
  await expect(page.getByText('Press Roll to start')).toBeVisible();
});

test('default expression is 1D4+0 and die type buttons are shown', async ({ page }) => {
  await expect(page.getByText('1D4+0')).toBeVisible();
  for (const die of ['D4', 'D6', 'D8', 'D10', 'D12', 'D20', 'D100']) {
    await expect(page.getByRole('button', { name: die, exact: true })).toBeVisible();
  }
});

test('selecting a die type updates the expression', async ({ page }) => {
  await page.getByRole('button', { name: 'D20', exact: true }).click();
  await expect(page.getByText('1D20+0')).toBeVisible();
});

test('count controls update the expression', async ({ page }) => {
  const countGroup = page.getByText('Count').locator('..');
  await countGroup.getByRole('button', { name: '+' }).click();
  await expect(page.getByText('2D4+0')).toBeVisible();
});

test('modifier controls update the expression', async ({ page }) => {
  const modGroup = page.getByText('Mod', { exact: true }).locator('..');
  await modGroup.getByRole('button', { name: '+' }).click();
  await expect(page.getByText('1D4+1')).toBeVisible();
});

test('rolling a die shows the result with a valid total', async ({ page }) => {
  await page.getByRole('button', { name: 'D20', exact: true }).click();
  await page.getByRole('button', { name: /roll/i }).click();

  // The landed die remains on the table alongside its result.
  await expect(page.getByText('Press Roll to start')).toBeHidden();
  await expect(page.getByText(/Dice:/)).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText(/Total:/)).toBeVisible();

  const total = await page.getByText(/Total:/).locator('..').textContent();
  const totalValue = parseInt(total!.match(/Total:\s*(-?\d+)/)![1], 10);
  expect(totalValue).toBeGreaterThanOrEqual(1);
  expect(totalValue).toBeLessThanOrEqual(20);
  await expect(page.locator('canvas')).toBeVisible();
});

test('roll disables the roll button during animation', async ({ page }) => {
  await page.getByRole('button', { name: /roll/i }).click();
  await expect(page.getByRole('button', { name: /roll/i })).toBeDisabled();
  await expect(page.getByRole('button', { name: /roll/i })).toBeEnabled({ timeout: 15_000 });
});

test('3D scene mounts a canvas during rolling', async ({ page }) => {
  await page.getByRole('button', { name: 'D20', exact: true }).click();
  await page.getByRole('button', { name: /roll/i }).click();
  const canvas = page.locator('canvas');
  await expect(canvas).toBeVisible({ timeout: 10_000 });
});

test('roll appears in history after settling', async ({ page }) => {
  await page.getByRole('button', { name: 'D20', exact: true }).click();
  await page.getByRole('button', { name: /roll/i }).click();

  await page.getByRole('button', { name: 'History' }).click();
  const history = page.getByRole('complementary');
  await expect(history.getByText('1D20+0')).toBeVisible({ timeout: 15_000 });
  await expect(history.getByText(/No rolls yet/)).toBeHidden();
});

test('D100 returns a valid percentile', async ({ page }) => {
  await page.getByRole('button', { name: 'D100', exact: true }).click();
  await expect(page.getByText('1D100+0')).toBeVisible();

  await page.getByRole('button', { name: /roll/i }).click();
  await expect(page.getByText(/Dice:/)).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText(/Total:/)).toBeVisible();

  const total = await page.getByText(/Total:/).locator('..').textContent();
  const totalValue = parseInt(total!.match(/Total:\s*(-?\d+)/)![1], 10);
  expect(totalValue).toBeGreaterThanOrEqual(1);
  expect(totalValue).toBeLessThanOrEqual(100);
});

test('a large mobile roll keeps its original dice when controls change', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'D100' }).click();
  const add = page.getByRole('group', { name: 'Count' }).getByRole('button', { name: '+' });
  await add.evaluate(async (button) => {
    for (let i = 1; i < 100; i++) { (button as HTMLButtonElement).click(); await Promise.resolve(); }
  });
  await expect(page.getByText('100D100+0')).toBeVisible();
  await page.getByRole('button', { name: 'Roll' }).click();
  await page.getByRole('button', { name: 'D6' }).click();
  await expect(page.getByText(/Total:/)).toBeVisible({ timeout: 8000 });
  await expect(page.locator('canvas')).toBeVisible();
  const values = (await page.locator('.breakdown').innerText()).match(/\d+/g);
  expect(values).toHaveLength(100);
  expect(await page.evaluate(() => document.body.scrollWidth)).toBe(390);
});
