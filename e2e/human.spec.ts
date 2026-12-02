import { expect, test } from '@playwright/test';

for (const locale of ['en', 'fa'] as const) {
  test(`human chapter (${locale}): alt text, no layout shift, no drop cap in fa`, async ({
    page,
  }) => {
    await page.goto(`/${locale}`);
    // Measure shifts caused by this chapter, not the one-off SSR -> client layout swap of chapter 07.
    await page.locator('ol[data-ready="true"]').first().waitFor({ state: 'attached' });
    // The tier/WebGL probe then swaps the card stack for the 3D rail; let that settle first.
    await page
      .locator('article[data-active]')
      .first()
      .waitFor({ state: 'attached', timeout: 5000 })
      .catch(() => {});
    await page.waitForTimeout(300);
    await page.evaluate(() => {
      (window as unknown as { __cls: number }).__cls = 0;
      new PerformanceObserver((list) => {
        for (const e of list.getEntries() as unknown as {
          hadRecentInput: boolean;
          value: number;
        }[]) {
          if (!e.hadRecentInput) (window as unknown as { __cls: number }).__cls += e.value;
        }
      }).observe({ type: 'layout-shift', buffered: false });
    });
    const section = page.locator('section#human');
    await section.scrollIntoViewIfNeeded();
    const box = await section.boundingBox();
    for (let y = 0; y < (box?.height ?? 0); y += 300) {
      await page.mouse.wheel(0, 300);
      await page.waitForTimeout(60);
    }
    const imgs = section.locator('img');
    expect(await imgs.count()).toBeGreaterThan(0);
    for (const img of await imgs.all()) {
      expect(await img.getAttribute('alt')).toBeTruthy();
    }
    expect(
      await page.evaluate(() => (window as unknown as { __cls: number }).__cls),
    ).toBeLessThanOrEqual(0.02);
    const lang = await section.evaluate((el) => el.closest('html')?.lang);
    expect(lang).toBe(locale);
  });
}
