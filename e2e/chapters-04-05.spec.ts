import { expect, test } from '@playwright/test';

async function scrollToChapterFraction(
  page: import('@playwright/test').Page,
  id: string,
  fraction: number,
) {
  await page.evaluate(
    ([chapter, f]) => {
      const el = document.getElementById(chapter as string)!;
      const top = el.getBoundingClientRect().top + window.scrollY;
      const span = el.offsetHeight - window.innerHeight;
      window.scrollTo(0, top + span * (f as number));
    },
    [id, fraction] as const,
  );
  await page.waitForTimeout(400);
}

for (const locale of ['en', 'fa'] as const) {
  test(`04: "Frontend Developer" is DOM text at the end of the chapter (${locale})`, async ({
    page,
  }) => {
    await page.goto(`/${locale}`);
    await scrollToChapterFraction(page, 'law-to-logic', 1);
    const label = page.getByTestId('law-to-label');
    await expect(label).toBeVisible();
    await expect(label).toContainText(locale === 'en' ? 'Frontend Developer' : 'فرانت‌اند');
  });

  test(`05: the badge is in the accessibility tree with its label (${locale})`, async ({
    page,
  }) => {
    await page.goto(`/${locale}`);
    await scrollToChapterFraction(page, 'bootcamp', 1);
    const badge = page.getByRole('img', {
      name: locale === 'en' ? '1st in class — Bamdad Bootcamp' : /بامداد/,
    });
    await expect(badge).toBeVisible();
  });
}
