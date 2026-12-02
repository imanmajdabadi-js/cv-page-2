import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/** Buttons are inert until React hydrates; the list flags itself when it has. */
const ready = (page: Page) => page.locator('#projects ol[data-ready="true"]').waitFor();

const button = (page: Page, id: string) => page.locator(`[data-project="${id}"] button`).first();

test('keyboard: View project opens the dialog, Tab stays inside, Esc returns focus', async ({
  page,
}) => {
  await page.goto('/en');
  await ready(page);
  const trigger = button(page, 'idicorp');
  await trigger.focus();
  await page.keyboard.press('Enter');

  const dialog = page.getByRole('dialog', { name: 'IDICorp' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText('Problem', { exact: true })).toBeVisible();
  await expect(dialog.getByText('Tech stack', { exact: true })).toBeVisible();
  await expect(page).toHaveURL(/[?&]project=idicorp/);

  // Native modal dialog: the page behind is inert, so focus only ever lands in the dialog
  // (or leaves to browser UI, i.e. the body), never on the content behind it.
  let landedInDialog = 0;
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Tab');
    const where = await page.evaluate(() => {
      const el = document.activeElement;
      if (el?.closest('dialog')) return 'dialog';
      return el === document.body || el === document.documentElement ? 'browser' : 'page';
    });
    expect(where).not.toBe('page');
    if (where === 'dialog') landedInDialog++;
  }
  expect(landedInDialog).toBeGreaterThan(3);

  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect(page).not.toHaveURL(/project=/);
});

test('gallery is keyboard operable and null links are hidden', async ({ page }) => {
  await page.goto('/en');
  await ready(page);
  await button(page, 'legal-office').focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Legal Office Management System' });
  await expect(dialog.getByText('Screenshot 1 of 2')).toBeVisible();
  await dialog.getByRole('button', { name: 'Next screenshot' }).focus();
  await page.keyboard.press('Enter');
  await expect(dialog.getByText('Screenshot 2 of 2')).toBeVisible();
  await expect(dialog.getByRole('link', { name: /Live demo/ })).toHaveCount(0);
  await expect(dialog.getByRole('link', { name: /Repository/ })).toHaveCount(0);
  await dialog.getByRole('button', { name: 'Next project' }).click();
  await expect(page.getByRole('dialog', { name: 'IDICorp' })).toBeVisible();
});

test('deep link opens the project and closing removes the param', async ({ page }) => {
  await page.goto('/en?project=idicorp');
  const dialog = page.getByRole('dialog', { name: 'IDICorp' });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Close dialog' }).click();
  await expect(dialog).toBeHidden();
  await expect(page).not.toHaveURL(/project=/);
});

test('fa deep link works in RTL', async ({ page }) => {
  await page.goto('/fa?project=idicorp');
  await expect(page.getByRole('dialog')).toBeVisible();
});

test('axe scan with the dialog open', async ({ page }) => {
  await page.goto('/en?project=idicorp');
  await expect(page.getByRole('dialog', { name: 'IDICorp' })).toBeVisible();
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
});

test('tier low / no WebGL: DOM stack of cards, buttons work', async ({ page }) => {
  await page.goto('/en?webgl=0');
  await ready(page);
  await expect(page.locator('#projects article')).toHaveCount(5);
  await button(page, 'peygirino').click();
  await expect(page.getByRole('dialog', { name: 'Peygirino Client Dashboard' })).toBeVisible();
});

test('JavaScript disabled: every project and its details are in the HTML', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto('/en');
  const section = page.locator('#projects');
  for (const name of [
    'Legal Office Management System',
    'IDICorp',
    'Peygirino Client Dashboard',
    'Rooz Persian ToDo',
    'Advanced Sticky Note',
  ]) {
    await expect(section.getByRole('heading', { name, level: 3 })).toBeVisible();
  }
  await expect(section.getByText('Problem').first()).toBeVisible();
  await expect(section.getByText('Tech stack').first()).toBeVisible();
  await ctx.close();
});
