import { expect, test, type Page } from '@playwright/test';

/** Task 17: whole-journey adaptive checks (tiers, no WebGL, reduced motion, orientation). */

const WIDTHS = [320, 360, 390, 430] as const;
const LOCALES = ['en', 'fa'] as const;

const scrollWidthOf = (page: Page) =>
  page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    client: document.documentElement.clientWidth,
  }));

/** Scrolls the whole page in viewport-sized steps, returning the widest scrollWidth seen. */
async function widestWhileScrolling(page: Page): Promise<{ widest: number; client: number }> {
  const total = await page.evaluate(() => document.documentElement.scrollHeight);
  const step = await page.evaluate(() => Math.round(window.innerHeight * 0.75));
  let widest = 0;
  let client = 0;
  for (let y = 0; y < total; y += step) {
    await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), y);
    const w = await scrollWidthOf(page);
    widest = Math.max(widest, w.scroll);
    client = w.client;
  }
  return { widest, client };
}

for (const locale of LOCALES) {
  test.describe(`no horizontal overflow ${locale}`, () => {
    for (const width of WIDTHS) {
      test(`${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        // WebGL off keeps the run deterministic and covers the DOM-only layouts (CSS 3D stack etc).
        await page.goto(`/${locale}?webgl=0`);
        await page.locator('h1').waitFor();
        const { widest, client } = await widestWhileScrolling(page);
        expect(widest).toBeLessThanOrEqual(client);
      });
    }
  });
}

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('no Lenis and the idle screen never changes', async ({ page }) => {
    await page.goto('/en?webgl=0');
    await page.locator('h1').waitFor();
    await page.waitForTimeout(1500); // Lenis (if wrongly created) is mounted after hydration
    await expect(page.locator('html.lenis')).toHaveCount(0);

    for (const id of ['hero', 'orbit', 'layers', 'connection']) {
      await page.evaluate((chapter) => {
        const el = document.querySelector<HTMLElement>(`section[data-chapter="${chapter}"]`)!;
        window.scrollTo({
          top: el.getBoundingClientRect().top + window.scrollY + el.offsetHeight * 0.3,
          behavior: 'instant',
        });
      }, id);
      await page.waitForTimeout(1500); // crossfades + post-hydration swaps finish
      const a = await page.screenshot();
      await page.waitForTimeout(1500);
      const b = await page.screenshot();
      expect(b.equals(a), `idle motion in ${id}`).toBe(true);
    }
  });
});

test('?webgl=0 journey: fallback poster, every chapter reachable, contact form present', async ({
  page,
}) => {
  await page.goto('/en?webgl=0&debug'); // ?debug exposes window.__experience in prod builds
  await expect(page.locator('[data-scene="fallback"]')).toBeVisible();
  await expect(page.locator('canvas')).toHaveCount(0);
  const ids = await page.evaluate(() =>
    [...document.querySelectorAll('section[data-chapter]')].map((s) =>
      s.getAttribute('data-chapter'),
    ),
  );
  expect(ids).toHaveLength(10);
  for (const id of ids) {
    await page.evaluate((chapter) => {
      document
        .querySelector(`section[data-chapter="${chapter}"]`)!
        .scrollIntoView({ behavior: 'instant' });
    }, id);
    await expect
      .poll(() => page.evaluate(() => window.__experience?.getState().activeChapter), {
        message: `active chapter ${id}`,
      })
      .toBe(id);
    await expect(page.locator(`section[data-chapter="${id}"] :is(h1, h2)`).first()).toBeAttached();
  }
  await expect(page.locator('#connection form')).toBeVisible();
});

test('WebGL context loss falls back to the poster and recovers on restore', async ({ page }) => {
  await page.goto('/en');
  await expect(page.locator('[data-scene="canvas"] canvas')).toBeAttached({ timeout: 8000 });
  await expect(page.locator('[data-scene="fallback"]')).toHaveCount(0);

  await page.evaluate(() => {
    const canvas = document.querySelector<HTMLCanvasElement>('[data-scene="canvas"] canvas')!;
    const gl = (canvas.getContext('webgl2') ?? canvas.getContext('webgl')) as WebGLRenderingContext;
    const ext = gl.getExtension('WEBGL_lose_context')!;
    (window as unknown as { __lose: typeof ext }).__lose = ext;
    ext.loseContext();
  });
  await expect(page.locator('[data-scene="fallback"]')).toBeVisible();
  await expect(page.locator('h1')).toBeVisible();

  await page.evaluate(() =>
    (window as unknown as { __lose: { restoreContext(): void } }).__lose.restoreContext(),
  );
  await expect(page.locator('[data-scene="fallback"]')).toHaveCount(0);
});

test('orientation change keeps scroll progress consistent', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/en?webgl=0&debug');
  await page.locator('h1').waitFor();
  await page.waitForTimeout(1500); // post-hydration layout swaps change the page height
  await page.evaluate(() => {
    const el = document.querySelector<HTMLElement>('section[data-chapter="projects"]')!;
    const end = el.getBoundingClientRect().top + window.scrollY + el.offsetHeight - innerHeight;
    const start = el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: start + (end - start) * 0.5, behavior: 'instant' });
  });
  await expect
    .poll(() => page.evaluate(() => window.__experience?.getState().activeChapter))
    .toBe('projects');

  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForTimeout(500); // resize debounce (150 ms) + ScrollTrigger refresh

  // The store progress must agree with the geometry measured after the rotation.
  const { stored, geometric } = await page.evaluate(() => {
    const el = document.querySelector<HTMLElement>('section[data-chapter="projects"]')!;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const end = top + el.offsetHeight - window.innerHeight;
    return {
      stored: window.__experience!.getState().chapterProgress.projects ?? 0,
      geometric: Math.min(1, Math.max(0, (window.scrollY - top) / (end - top))),
    };
  });
  expect(Math.abs(stored - geometric)).toBeLessThan(0.02);
  // The reader is put back where they were (chapter + progress), not where the clamp landed.
  expect(Math.abs(stored - 0.5)).toBeLessThan(0.05);
  expect(await page.evaluate(() => window.__experience?.getState().activeChapter)).toBe('projects');
  const w = await scrollWidthOf(page);
  expect(w.scroll).toBeLessThanOrEqual(w.client);
});

test('tier override lands on the requested tier', async ({ page }) => {
  for (const tier of ['low', 'medium', 'high'] as const) {
    await page.goto(`/en?tier=${tier}&debug`);
    await expect(page.locator('[data-scene="canvas"] canvas')).toBeAttached({ timeout: 8000 });
    expect(await page.evaluate(() => window.__experience?.getState().tier)).toBe(tier);
  }
});

declare global {
  interface Window {
    __experience?: {
      getState(): {
        reducedMotion: boolean;
        activeChapter: string;
        tier: string;
        chapterProgress: Record<string, number>;
      };
    };
  }
}
