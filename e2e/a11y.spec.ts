import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/**
 * Task 18: axe matrix (locale x theme x state) plus keyboard, target-size, reflow and
 * focus-visibility checks. Zero serious/critical violations; contrast is checked with axe's
 * own rule (it samples the DOM colours; WebGL pixels are covered by the report's manual pass).
 */

const LOCALES = ['en', 'fa'] as const;
const THEMES = ['dark', 'light'] as const;
const CHAPTERS = [
  'entrance',
  'hero',
  'transformation',
  'law-to-logic',
  'bootcamp',
  'orbit',
  'projects',
  'layers',
  'human',
  'connection',
] as const;

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];

async function open(page: Page, locale: string, theme: string, hash = '') {
  await page.addInitScript((t) => {
    try {
      localStorage.setItem('theme', t);
    } catch {
      /* storage unavailable */
    }
  }, theme);
  await page.goto(`/${locale}${hash}`);
  await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
  // Hydrated once an interactive list flags itself.
  await page.locator('ol[data-ready="true"]').first().waitFor({ state: 'attached' });
}

async function scan(page: Page, include?: string) {
  let builder = new AxeBuilder({ page }).withTags(TAGS);
  if (include) builder = builder.include(include);
  const { violations } = await builder.analyze();
  const blocking = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(
    blocking.map((v) => ({
      id: v.id,
      impact: v.impact,
      nodes: v.nodes.slice(0, 4).map((n) => `${n.target.join(' ')} :: ${n.failureSummary}`),
    })),
  ).toEqual([]);
}

for (const locale of LOCALES) {
  for (const theme of THEMES) {
    test.describe(`${locale} / ${theme}`, () => {
      test('top of page', async ({ page }) => {
        await open(page, locale, theme);
        await scan(page);
      });

      for (const id of CHAPTERS) {
        test(`chapter ${id} in view`, async ({ page }) => {
          await open(page, locale, theme);
          await page.evaluate((cid) => {
            const el = document.getElementById(cid);
            if (el)
              window.scrollTo({ top: el.offsetTop + el.offsetHeight * 0.4, behavior: 'instant' });
          }, id);
          await page.waitForTimeout(400);
          await scan(page);
        });
      }

      test('projects dialog open', async ({ page }) => {
        // Deep link opens the same modal deterministically; the keyboard flow is in projects.spec.ts.
        await open(page, locale, theme, '?project=legal-office');
        await expect(page.getByRole('dialog')).toBeVisible();
        await scan(page);
      });

      test('mobile menu open', async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 800 });
        await open(page, locale, theme);
        await page.locator('button[aria-haspopup="dialog"]').focus();
        await page.keyboard.press('Enter');
        await expect(page.getByRole('dialog')).toBeVisible();
        await scan(page);
      });

      test('contact error and success states', async ({ page }) => {
        await open(page, locale, theme, '#connection');
        const form = page.locator('[data-contact-form]');
        await form.locator('button[type="submit"]').click();
        await expect(form.locator('[aria-invalid="true"]').first()).toBeVisible();
        await scan(page, '[data-contact-form]');

        await page.route('**/api/contact', (route) =>
          route.fulfill({ status: 200, json: { ok: true } }),
        );
        await form.locator('#contact-name').fill('Ada Lovelace');
        await form.locator('#contact-email').fill('ada@example.com');
        await form.locator('#contact-message').fill('Hello, this is a test message.');
        await form.locator('button[type="submit"]').click();
        await expect(form.locator('[data-state="success"]')).toBeVisible();
        await scan(page, '[data-contact-form]');
      });
    });
  }
}

test.describe('structure and semantics', () => {
  for (const locale of LOCALES) {
    test(`${locale}: landmarks, labelled sections, hidden canvas`, async ({ page }) => {
      await open(page, locale, 'dark');
      await expect(page.locator('html')).toHaveAttribute('lang', locale);
      await expect(page.locator('html')).toHaveAttribute('dir', locale === 'fa' ? 'rtl' : 'ltr');
      for (const sel of ['header', 'main', 'footer', 'nav']) {
        expect(await page.locator(sel).count()).toBeGreaterThan(0);
      }
      const unlabelled = await page.evaluate(() =>
        [...document.querySelectorAll('main section[data-chapter]')]
          .filter((s) => {
            const id = s.getAttribute('aria-labelledby');
            const t = id ? document.getElementById(id) : null;
            return !t || !t.textContent?.trim();
          })
          .map((s) => s.id),
      );
      expect(unlabelled).toEqual([]);
      const canvasExposed = await page.evaluate(
        () =>
          [...document.querySelectorAll('canvas')].filter((c) => !c.closest('[aria-hidden="true"]'))
            .length,
      );
      expect(canvasExposed).toBe(0);
      await expect(
        page.locator('canvas[tabindex], [aria-hidden="true"] a[href], [aria-hidden="true"] button'),
      ).toHaveCount(0);
    });
  }

  test('English snippets inside Persian carry lang="en"', async ({ page }) => {
    await open(page, 'fa', 'dark');
    const bad = await page.evaluate(() => {
      const latin = /[A-Za-z]{3,}/;
      const out: string[] = [];
      for (const el of document.querySelectorAll('main *')) {
        if (el.children.length) continue;
        const text = el.textContent ?? '';
        if (!latin.test(text) || /[\u0600-\u06FF]/.test(text) || text.includes('TODO:')) continue;
        if (
          el.closest(
            '[lang="en"], [aria-hidden="true"], script, style, noscript, svg, code, [dir="ltr"]',
          )
        )
          continue;
        out.push(text.trim().slice(0, 40));
      }
      return out;
    });
    // Proper nouns and tech names (inside <bdi>/<code>) are tolerated; stray Latin prose is not.
    expect(bad.filter((t) => t.split(/\s+/).length > 2)).toEqual([]);
  });
});

test.describe('keyboard', () => {
  test('focus is never hidden behind the fixed header', async ({ page }) => {
    await open(page, 'en', 'dark');
    const hidden: string[] = [];
    for (let i = 0; i < 70; i++) {
      await page.keyboard.press('Tab');
      const res = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null;
        const header = document.querySelector('header');
        if (!el || el === document.body || !header || header.contains(el)) return null;
        const r = el.getBoundingClientRect();
        const h = header.getBoundingClientRect().bottom;
        const sticky = getComputedStyle(el).position;
        if (r.width === 0 || r.height === 0) return null;
        return r.top < h - 1 && r.bottom > 0 && sticky !== 'fixed'
          ? `${el.tagName}.${el.className}`.slice(0, 80)
          : null;
      });
      if (res) hidden.push(res);
    }
    expect(hidden).toEqual([]);
  });

  test('every tabbable control shows a visible focus indicator', async ({ page }) => {
    await open(page, 'en', 'light');
    const missing: string[] = [];
    for (let i = 0; i < 60; i++) {
      await page.keyboard.press('Tab');
      const res = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null;
        if (!el || el === document.body) return null;
        const cs = getComputedStyle(el);
        const outline = cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2;
        const shadow = cs.boxShadow !== 'none';
        const inGroup = el.matches(':focus-visible');
        return inGroup && !outline && !shadow
          ? `${el.tagName} ${el.getAttribute('aria-label') ?? el.textContent?.trim().slice(0, 30)}`
          : null;
      });
      if (res) missing.push(res);
    }
    expect(missing).toEqual([]);
  });

  test('orbit: aria-current node always matches the visible panel', async ({ page }) => {
    await open(page, 'en', 'dark');
    const at = async (p: number) => {
      await page.evaluate((q) => {
        const s = document.getElementById('orbit')!;
        window.scrollTo({
          top: s.offsetTop + (s.offsetHeight - innerHeight) * q,
          behavior: 'instant',
        });
      }, p);
      await page.waitForTimeout(600);
    };
    const synced = async () => {
      const current = page.locator('#orbit ol button[aria-current="true"]');
      await expect(current).toHaveCount(1);
      const name = (await current.locator('.sr-only').innerText()).trim();
      await expect(page.locator('#orbit [data-orbit-panel] > div:not([inert]) h3')).toContainText(
        name,
      );
      // Exactly one tab stop in the list.
      await expect(page.locator('#orbit ol button[tabindex="0"]')).toHaveCount(1);
    };
    for (const p of [0.1, 0.45, 0.9, 0.3]) {
      await at(p);
      await synced();
    }
    await page.locator('#orbit ol button').nth(2).focus();
    await page.keyboard.press('ArrowRight');
    await synced();
  });

  test('layers: list and mini-map agree on the current step', async ({ page }) => {
    await open(page, 'en', 'dark');
    for (const p of [0.1, 0.4, 0.7, 0.95]) {
      await page.evaluate((q) => {
        const s = document.getElementById('layers')!;
        window.scrollTo({
          top: s.offsetTop + (s.offsetHeight - innerHeight) * q,
          behavior: 'instant',
        });
      }, p);
      await page.waitForTimeout(600);
      const list = page.locator('#layers ol > li[aria-current="step"]');
      const map = page.locator('#layers nav [aria-current="step"]');
      await expect(list).toHaveCount(1);
      await expect(map).toHaveCount(1);
      const idx = (sel: string) =>
        page.evaluate((s) => {
          const el = document.querySelector(s)!;
          const items = [...(el.closest('ol, ul')?.children ?? [])];
          return items.indexOf(el.closest('li') as Element);
        }, sel);
      expect(await idx('#layers nav [aria-current="step"]')).toBe(
        await idx('#layers ol > li[aria-current="step"]'),
      );
    }
  });
});

test.describe('target size, reflow and spacing', () => {
  test('interactive targets are at least 24x24 CSS px (inline links exempt)', async ({ page }) => {
    await open(page, 'en', 'dark');
    const small = await page.evaluate(() => {
      const out: string[] = [];
      const sel =
        'button, [role="button"], input:not([type="hidden"]), select, textarea, summary, a[href]';
      for (const el of document.querySelectorAll<HTMLElement>(sel)) {
        const cs = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0 || cs.visibility === 'hidden') continue;
        if (el.closest('.sr-only, [aria-hidden="true"], [inert]')) continue;
        if (el.matches('a') && cs.display === 'inline') continue; // inline-in-text exception
        if (r.width < 24 || r.height < 24) {
          out.push(
            `${el.tagName} ${el.getAttribute('aria-label') ?? el.textContent?.trim().slice(0, 24)} ${Math.round(r.width)}x${Math.round(r.height)}`,
          );
        }
      }
      return out;
    });
    expect(small).toEqual([]);
  });

  for (const locale of LOCALES) {
    test(`${locale}: 320px reflow has no horizontal page scroll`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await open(page, locale, 'dark');
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(1);
    });

    test(`${locale}: WCAG 1.4.12 text spacing does not clip content`, async ({ page }) => {
      await open(page, locale, 'dark');
      await page.addStyleTag({
        content: `*{line-height:1.5 !important;letter-spacing:0.12em !important;word-spacing:0.16em !important}p{margin-bottom:2em !important}`,
      });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(1);
    });
  }

  test('reduced motion: no running CSS animations on load', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page, 'en', 'dark');
    await page.waitForTimeout(500);
    const running = await page.evaluate(() =>
      document
        .getAnimations()
        .filter(
          (a) =>
            a.playState === 'running' &&
            (a.effect?.getComputedTiming().iterations ?? 1) === Infinity,
        )
        .map((a) => (a as CSSAnimation).animationName ?? a.id),
    );
    expect(running).toEqual([]);
  });
});
