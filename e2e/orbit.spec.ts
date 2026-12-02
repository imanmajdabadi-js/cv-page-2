import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const COMPANIES = {
  en: [
    'Danesh va Fanavari Bamdad',
    'Golpakhsh Aval / Golrang Industrial Group',
    'Nami Gasht Iranian',
    'Rashin Teb Salamat',
  ],
};

/** Scrolls so the orbit chapter is at local progress `p` (0..1). */
async function scrollToOrbit(page: Page, p: number) {
  await page.evaluate((q) => {
    const s = document.querySelector<HTMLElement>('#orbit')!;
    window.scrollTo(0, s.offsetTop + (s.offsetHeight - window.innerHeight) * q);
  }, p);
  await page.waitForTimeout(400);
}

const activePanelTitle = (page: Page) =>
  page.locator('#orbit [data-orbit-panel] > div:not([inert]) h3');

async function tabIntoOrbit(page: Page) {
  await page.evaluate(() => {
    const h = document.querySelector<HTMLElement>('#orbit-heading')!;
    h.setAttribute('tabindex', '-1');
    h.focus();
  });
  await page.keyboard.press('Tab');
}

for (const locale of ['en', 'fa'] as const) {
  test.describe(`orbit ${locale}`, () => {
    test('Tab enters once, arrows move (mirrored in fa), click focuses a node', async ({
      page,
    }) => {
      await page.goto(`/${locale}`);
      await scrollToOrbit(page, 0.2);
      await expect(page.locator('#orbit ol button[aria-current="true"]')).toHaveCount(1);
      await tabIntoOrbit(page);
      await expect(page.locator('#orbit ol button').first()).toBeFocused();

      const forward = locale === 'fa' ? 'ArrowLeft' : 'ArrowRight';
      await page.keyboard.press(forward);
      await page.keyboard.press(forward);
      await expect(page.locator('#orbit ol button').nth(2)).toHaveAttribute('aria-current', 'true');
      await expect(page.locator('#orbit ol button').nth(2)).toBeFocused();
      if (locale === 'en') await expect(activePanelTitle(page)).toContainText(COMPANIES.en[2]!);

      // a single tab stop: Tab leaves the list
      await page.keyboard.press('Tab');
      await expect(page.locator('#orbit ol button:focus')).toHaveCount(0);

      await page.locator('#orbit ol button').nth(3).click({ force: true });
      await expect(page.locator('#orbit ol button').nth(3)).toHaveAttribute('aria-current', 'true');
      if (locale === 'en') await expect(activePanelTitle(page)).toContainText(COMPANIES.en[3]!);
    });

    test('axe scan inside the chapter', async ({ page }) => {
      await page.goto(`/${locale}`);
      await scrollToOrbit(page, 0.5);
      const results = await new AxeBuilder({ page }).include('#orbit').analyze();
      expect(results.violations).toEqual([]);
    });
  });
}

test('all experience entries are readable with JavaScript disabled', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto('/en');
  const articles = page.locator('#orbit article');
  await expect(articles).toHaveCount(4);
  for (const name of COMPANIES.en) await expect(articles.getByText(name)).toBeVisible();
  await ctx.close();
});
