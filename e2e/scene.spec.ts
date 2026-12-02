import { expect, test } from '@playwright/test';

// Requires the layout (task 05) to mount <Experience/>.
test('canvas mounts after idle and is aria-hidden', async ({ page }) => {
  await page.goto('/en');
  const layer = page.locator('[data-scene="canvas"]');
  await expect(layer).toHaveAttribute('aria-hidden', 'true');
  await expect(layer.locator('canvas')).toBeAttached({ timeout: 5000 });
});

test('?webgl=0 renders the static fallback and no canvas', async ({ page }) => {
  await page.goto('/en?webgl=0');
  await expect(page.locator('[data-scene="fallback"]')).toBeVisible();
  await expect(page.locator('canvas')).toHaveCount(0);
  await expect(page.locator('h1')).toBeVisible();
});

test('?debug shows the overlay', async ({ page }) => {
  await page.goto('/en?debug');
  await expect(page.locator('[data-scene="debug"]')).toBeVisible();
});
