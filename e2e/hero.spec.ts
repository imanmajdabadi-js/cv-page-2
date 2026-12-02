import { expect, test } from '@playwright/test';

for (const locale of ['en', 'fa'] as const) {
  test.describe(`hero ${locale}`, () => {
    test('h1 is visible at load and is the only h1', async ({ page }) => {
      await page.goto(`/${locale}`);
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('h1')).toBeVisible();
      await expect(page.locator('h1')).toHaveCSS('opacity', '1');
    });

    test('low tier at 360px: nothing overflows horizontally', async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 });
      await page.goto(`/${locale}?tier=low`);
      await expect(page.locator('h1')).toBeVisible();
      const { scrollWidth, innerWidth } = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
      const boxes = await page.locator('[data-hero-stage] h1 > span > span').evaluateAll((els) =>
        els.map((e) => {
          const r = e.getBoundingClientRect();
          return { left: r.left, right: r.right };
        }),
      );
      expect(boxes.length).toBeGreaterThanOrEqual(2);
      for (const b of boxes) {
        expect(b.left).toBeGreaterThanOrEqual(-1);
        expect(b.right).toBeLessThanOrEqual(361);
      }
    });
  });
}

test('the hero composition is gone after the transformation and returns on scroll up', async ({
  page,
}) => {
  await page.goto('/en?webgl=0');
  const stage = page.locator('[data-hero-stage]');
  await expect(stage).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(stage).toBeHidden();
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(stage).toBeVisible();
});
