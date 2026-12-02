import { expect, test } from '@playwright/test';

// Security headers are applied to production builds only (`next start`, as in CI).
test.describe('security headers + CSP (production build)', () => {
  test('headers present and the app runs under the CSP without violations', async ({ page }) => {
    const response = await page.goto('/en');
    const headers = response?.headers() ?? {};
    if (!headers['content-security-policy']) {
      test.skip(!process.env.CI, 'dev server: headers are production-only');
    }
    expect(headers['content-security-policy']).toContain("default-src 'self'");
    expect(headers['content-security-policy']).not.toContain("'unsafe-eval'");
    expect(headers['content-security-policy']).toContain("frame-ancestors 'none'");
    expect(headers['strict-transport-security']).toContain('max-age=');
    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
    expect(headers['permissions-policy']).toContain('camera=()');
    expect(headers['permissions-policy']).toContain('microphone=()');
    expect(headers['x-frame-options']).toBe('DENY');
  });

  for (const locale of ['en', 'fa']) {
    test(`/${locale}: no CSP violations, theme script ran, canvas mounts`, async ({ page }) => {
      const problems: string[] = [];
      page.on('console', (m) => {
        if (/content security policy|refused to/i.test(m.text())) problems.push(m.text());
      });
      await page.addInitScript(() => {
        document.addEventListener('securitypolicyviolation', (e) => {
          console.error(`Refused to (CSP): ${e.violatedDirective} ${e.blockedURI}`);
        });
      });
      const response = await page.goto(`/${locale}`);
      if (!response?.headers()['content-security-policy']) {
        test.skip(!process.env.CI, 'dev server: headers are production-only');
      }
      await expect(page.locator('html')).toHaveAttribute('data-theme', /dark|light/);
      await page.mouse.wheel(0, 1200);
      await page.waitForTimeout(2500);
      await expect(page.locator('[data-scene="canvas"] canvas')).toBeAttached({ timeout: 8000 });
      // Fonts are self-hosted by next/font: at least one font face must have loaded.
      const fontsLoaded = await page.evaluate(
        () => [...document.fonts].filter((f) => f.status === 'loaded').length,
      );
      expect(fontsLoaded).toBeGreaterThan(0);
      expect(problems).toEqual([]);
    });
  }

  test('/api/contact sends the headers too', async ({ request }) => {
    const res = await request.get('/api/contact');
    expect(res.status()).toBe(405);
    if (!res.headers()['x-content-type-options']) test.skip(!process.env.CI, 'dev server');
    expect(res.headers()['x-content-type-options']).toBe('nosniff');
  });
});
