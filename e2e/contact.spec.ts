import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// Runs against the API in mock mode (dev: RESEND_API_KEY unset; CI production build: CONTACT_E2E_MOCK=1).

test('keyboard-only fill and submit shows the success panel', async ({ page }) => {
  await page.goto('/en#connection');
  const name = page.getByLabel('Name', { exact: true });
  await name.scrollIntoViewIfNeeded();
  await name.focus();
  await page.keyboard.type('Ada Lovelace');
  await page.keyboard.press('Tab');
  await page.keyboard.type('ada@example.com');
  await page.keyboard.press('Tab');
  await page.keyboard.type('Hello, this is a test message.');
  // Honeypot must be skipped: next Tab lands on the submit button.
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Send message' })).toBeFocused();
  await page.keyboard.press('Enter');
  const heading = page.getByRole('heading', { name: 'Message sent' });
  await expect(heading).toBeFocused();
  const results = await new AxeBuilder({ page }).include('[data-contact-form]').analyze();
  expect(results.violations).toEqual([]);
});

test('empty submit shows errors, focuses the first field and passes axe', async ({ page }) => {
  await page.goto('/en#connection');
  await page.locator('ol[data-ready="true"]').first().waitFor({ state: 'attached' });
  await page.getByRole('button', { name: 'Send message' }).click();
  await expect(page.getByLabel('Name', { exact: true })).toBeFocused();
  await expect(page.getByLabel('Name', { exact: true })).toHaveAttribute('aria-invalid', 'true');
  const results = await new AxeBuilder({ page }).include('[data-contact-form]').analyze();
  expect(results.violations).toEqual([]);
});

test('server error keeps the input and shows an alert', async ({ page }) => {
  await page.route('**/api/contact', (route) =>
    route.fulfill({ status: 429, json: { ok: false, code: 'rate_limited' } }),
  );
  await page.goto('/en#connection');
  await page.getByLabel('Name', { exact: true }).fill('Ada Lovelace');
  await page.getByLabel('Email', { exact: true }).fill('ada@example.com');
  await page.getByLabel('Message', { exact: true }).fill('Hello, this is a test message.');
  await page.getByRole('button', { name: 'Send message' }).click();
  await expect(page.locator('[data-state="error"]')).toBeVisible();
  await expect(page.getByLabel('Name', { exact: true })).toHaveValue('Ada Lovelace');
  const results = await new AxeBuilder({ page }).include('[data-contact-form]').analyze();
  expect(results.violations).toEqual([]);
});

test('Persian form is RTL with an LTR email field', async ({ page }) => {
  await page.goto('/fa#connection');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.getByLabel('ایمیل')).toHaveAttribute('dir', 'ltr');
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('the form posts and redirects back to the page', async ({ page }) => {
    await page.goto('/en');
    await page.locator('#contact-name').fill('Ada Lovelace');
    await page.locator('#contact-email').fill('ada@example.com');
    await page.locator('#contact-message').fill('Hello, this is a test message.');
    await page.getByRole('button', { name: 'Send message' }).click();
    await expect(page).toHaveURL(/sent=1/);
  });
});
