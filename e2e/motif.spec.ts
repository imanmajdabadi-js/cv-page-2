import { expect, test } from '@playwright/test';

const STATES = [
  'seed',
  'structure',
  'unfold',
  'grid',
  'network',
  'converge',
  'ring',
  'constellation',
  'stack',
  'calm',
  'resolved',
] as const;

// Visual smoke only: WebGL output varies by GPU, so screenshots are attached as artifacts, not diffed.
for (const id of STATES) {
  test(`motif state ${id} renders`, async ({ page }, testInfo) => {
    await page.goto(`/en?debug&state=${id}`);
    await expect(page.locator('[data-scene="canvas"] canvas')).toBeAttached({ timeout: 10_000 });
    await page.waitForTimeout(1500);
    await testInfo.attach(`motif-${id}.png`, {
      body: await page.screenshot(),
      contentType: 'image/png',
    });
  });
}
