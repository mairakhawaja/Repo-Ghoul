import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
// The replay runs on timers, so these tests use Playwright's fake clock and move time by hand.
const health = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('.health-number .t-digit')].map((d) => d.textContent).join(''),
  );
const counter = (page: Page) => page.locator('.replay-count');
async function openReplay(page: Page) {
  await page.clock.install();
  await page.goto('/');
  await page.clock.runFor(2000); // the hatch
  await page.getByRole('button', { name: "Watch the Vet's visit" }).click();
  await expect(page.getByText('Replay of a real Vet session in Kiro.')).toBeVisible();
}
test('opens from the Vet card, labelled as a replay, and the device shows the real start state', async ({
  page,
}) => {
  await openReplay(page);
  await expect(page.getByRole('heading', { name: "The Vet's visit" })).toBeFocused();
  await expect(page.locator('.lcd-badge')).toHaveText('Replay');
  await expect(counter(page)).toHaveText('Step 1 of 14');
  expect(await health(page)).toBe('16');
  await expect(page.locator('.world')).toHaveAttribute('data-mood', 'ghoul');
  await expect(page.getByRole('img', { name: /ghoul/ })).toBeVisible();
});
test('Next and Previous step through, and health rises on the device at each rescan', async ({
  page,
}) => {
  await openReplay(page);
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  const next = page.getByRole('button', { name: 'Next' });
  const expected = [
    '16',
    '16',
    '16',
    '46',
    '46',
    '46',
    '61',
    '61',
    '61',
    '74',
    '74',
    '74',
    '90',
    '90',
  ];
  for (let i = 1; i < expected.length; i += 1) {
    await next.click();
    await expect(counter(page)).toHaveText(`Step ${i + 1} of 14`);
    expect(await health(page), `step ${i + 1}`).toBe(expected[i]);
  }
  await expect(page.locator('.world')).toHaveAttribute('data-mood', 'happy');
  await expect(next).toHaveAttribute('aria-disabled', 'true');
  // Playwright waits for aria-disabled buttons to become enabled, so force the no-op click.
  await next.click({ force: true });
  await expect(counter(page)).toHaveText('Step 14 of 14');
  await page.getByRole('button', { name: 'Previous' }).click();
  await expect(counter(page)).toHaveText('Step 13 of 14');
});
test('plays by itself, Pause stops it, Play carries on, and it stops at the end', async ({
  page,
}) => {
  await openReplay(page);
  await page.clock.runFor(9100);
  await expect(counter(page)).toHaveText('Step 2 of 14');
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  await page.clock.runFor(60_000);
  await expect(counter(page)).toHaveText('Step 2 of 14');
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await page.clock.runFor(9100);
  await expect(counter(page)).toHaveText('Step 3 of 14');
  // React renders outside the fake clock, so move time one step at a time. Every step is up
  // for at most 9s, so 9.1s always reaches the next one.
  for (let i = 4; i <= 14; i += 1) {
    await page.clock.runFor(9100);
    await expect(counter(page)).toHaveText(`Step ${i} of 14`);
  }
  await page.clock.runFor(9100);
  await expect(counter(page)).toHaveText('Step 14 of 14');
  await expect(page.getByRole('button', { name: 'Replay from the start' })).toBeVisible();
  expect(await health(page)).toBe('90');
});
test('Back to chart and Escape close it, put focus back, and the device returns to the scenario', async ({
  page,
}) => {
  await openReplay(page);
  await page.getByRole('button', { name: 'Back to chart' }).click();
  await expect(page.getByRole('heading', { name: "Vet's chart" })).toBeVisible();
  await expect(page.getByRole('button', { name: "Watch the Vet's visit" })).toBeFocused();
  await expect(page.locator('.lcd-badge')).toHaveCount(0);
  expect(await health(page)).toBe('100');
  await page.getByRole('button', { name: "Watch the Vet's visit" }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { name: "Vet's chart" })).toBeVisible();
  await expect(page.getByRole('button', { name: "Watch the Vet's visit" })).toBeFocused();
});
test('a device key ends the replay and plays that scenario', async ({ page }) => {
  await openReplay(page);
  await page.getByRole('button', { name: 'Break it' }).click();
  await expect(page.getByText('Replay of a real Vet session in Kiro.')).toHaveCount(0);
  await expect(page.locator('.pet-mood strong')).toHaveText('ghoul');
  await page.clock.runFor(3000);
  // The broken scenario offers the replay from the "Fix with the Vet" panel too.
  await expect(
    page.locator('.vet--alert').getByRole('button', { name: "Watch the Vet's visit" }),
  ).toBeVisible();
});
test('axe finds no critical or serious issues with the replay open', async ({ page }) => {
  await openReplay(page);
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  const { violations } = await new AxeBuilder({ page }).analyze();
  const bad = violations.filter((v) => v.impact === 'critical' || v.impact === 'serious');
  expect(bad.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([]);
});
test.describe('at 360px', () => {
  test.use({ viewport: { width: 360, height: 640 } });
  test('the replay has no horizontal overflow and 44px targets', async ({ page }) => {
    await openReplay(page);
    await page.getByRole('button', { name: 'Pause', exact: true }).click();
    for (const id of [0, 9]) {
      if (id)
        for (let i = 0; i < id; i += 1) await page.getByRole('button', { name: 'Next' }).click();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
      const targets = await page.locator('button, a[href]').evaluateAll((els) =>
        els.map((el) => {
          const r = el.getBoundingClientRect();
          return { name: el.textContent?.trim() ?? '', w: r.width, h: r.height };
        }),
      );
      for (const t of targets.filter((t) => t.h > 0)) {
        expect(t.w, `${t.name} width`).toBeGreaterThanOrEqual(44);
        expect(t.h, `${t.name} height`).toBeGreaterThanOrEqual(44);
      }
    }
  });
});
