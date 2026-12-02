import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/** Scrolls so the `layers` chapter progress equals `p` (same range rule as the scroll engine). */
async function scrollToLayersProgress(page: Page, p: number) {
  // Chapter 07 swaps its SSR card stack for the 3D rail after hydration, which changes the page
  // height; measure only once that has settled.
  await page
    .locator('article[data-active]')
    .first()
    .waitFor({ state: 'attached', timeout: 5000 })
    .catch(() => {});
  await page.waitForTimeout(300);
  await page.evaluate((offset) => {
    const el = document.querySelector<HTMLElement>('section[data-chapter="layers"]')!;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const end = top + el.offsetHeight - window.innerHeight;
    window.scrollTo({ top: top + (end - top) * offset, behavior: 'instant' });
  }, p);
}

for (const locale of ['en', 'fa'] as const) {
  test.describe(`layers ${locale}`, () => {
    test('ordered list of 7 with the current one marked', async ({ page }) => {
      await page.goto(`/${locale}`);
      const items = page.locator('#layers ol > li');
      await expect(items).toHaveCount(7);
      await expect(page.locator('#layers ol > li[aria-current="step"]')).toHaveCount(1);
      await scrollToLayersProgress(page, 0.25 + (0.6 * 3.5) / 7); // middle of layer 4
      await expect(items.nth(3)).toHaveAttribute('aria-current', 'step');
      await scrollToLayersProgress(page, 0.25 + (0.6 * 0.5) / 7);
      await expect(items.nth(0)).toHaveAttribute('aria-current', 'step');
    });

    test('mini-map ticks are keyboard operable and jump to a layer', async ({ page }) => {
      await page.goto(`/${locale}`);
      await scrollToLayersProgress(page, 0.5);
      const ticks = page.locator('#layers nav button');
      await expect(ticks).toHaveCount(7);
      await ticks.nth(5).focus();
      await page.keyboard.press('Enter');
      await expect(page.locator('#layers ol > li').nth(5)).toHaveAttribute('aria-current', 'step', {
        timeout: 2000,
      });
      await expect(ticks.nth(5)).toBeFocused();
    });

    test('axe', async ({ page }) => {
      await page.goto(`/${locale}`);
      await scrollToLayersProgress(page, 0.5);
      await page.waitForTimeout(600); // let the 300 ms crossfade settle (axe reads mid-fade colors)
      const results = await new AxeBuilder({ page }).include('#layers').analyze();
      expect(results.violations).toEqual([]);
    });
  });
}

test('low tier shows the CSS 3D card stack', async ({ page }) => {
  await page.goto('/en?tier=low');
  await scrollToLayersProgress(page, 0.5);
  await expect(page.locator('#layers [data-layers-cards]')).toBeVisible();
});

test('no WebGL still renders the card stack and list', async ({ page }) => {
  await page.goto('/en?webgl=0');
  await scrollToLayersProgress(page, 0.5);
  await expect(page.locator('#layers [data-layers-cards]')).toBeVisible();
  await expect(page.locator('#layers ol > li')).toHaveCount(7);
});
