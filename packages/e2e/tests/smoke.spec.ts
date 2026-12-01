import { test, expect } from '@playwright/test';

test('app loads and shows the roll controls', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Dicecaster' })).toBeVisible();
  await expect(page.getByRole('button', { name: /roll/i })).toBeVisible();
  await expect(page.getByText('Press Roll to start')).toBeVisible();
});
