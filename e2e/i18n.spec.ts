import { expect, test } from '@playwright/test';

test('lang and dir attributes', async ({ page }) => {
  await page.goto('/en');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  await page.goto('/fa');
  await expect(page.locator('html')).toHaveAttribute('lang', 'fa');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
});

test('root redirects by Accept-Language', async ({ browser }) => {
  for (const [header, expected] of [
    ['fa-IR,fa;q=0.9', '/fa'],
    ['en-US,en;q=0.9', '/en'],
  ] as const) {
    // Chromium derives Accept-Language from the context locale; extraHTTPHeaders is overridden.
    const ctx = await browser.newContext({ locale: header.split(',')[0] });
    const page = await ctx.newPage();
    await page.goto('/');
    expect(new URL(page.url()).pathname).toBe(expected);
    await ctx.close();
  }
});

test('NEXT_LOCALE cookie overrides the header', async ({ browser }) => {
  const ctx = await browser.newContext({ extraHTTPHeaders: { 'Accept-Language': 'fa-IR' } });
  await ctx.addCookies([{ name: 'NEXT_LOCALE', value: 'en', url: 'http://localhost:3000' }]);
  const page = await ctx.newPage();
  await page.goto('/');
  expect(new URL(page.url()).pathname).toBe('/en');
  await ctx.close();
});

test('locale switcher round-trips', async ({ page }) => {
  await page.goto('/en');
  await page.getByRole('link', { name: /فارسی/ }).click();
  await expect(page).toHaveURL(/\/fa$/);
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await page.getByRole('link', { name: /English/ }).click();
  await expect(page).toHaveURL(/\/en$/);
});
