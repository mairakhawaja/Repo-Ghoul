import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// Mood is shown as text: "Mood: <strong>ghoul</strong>" inside the pet card.
const mood = (page: Page) => page.locator('.pet-mood strong');
// The page sets data-motion="idle" when nothing is animating. Axe and layout checks look at the
// settled page, not a frame in the middle of a fade.
const settle = (page: Page) =>
  page.waitForSelector('.world[data-motion="idle"]', { timeout: 15000 });

test('healthy is the default scenario', async ({ page }) => {
  await page.goto('/');
  await expect(mood(page)).toHaveText('happy');
  await expect(page.getByText('Demo mode')).toBeVisible();
});

test('Break it turns Mulch into a ghoul', async ({ page }) => {
  await page.goto('/');
  await expect(mood(page)).toHaveText('happy');
  await page.getByRole('button', { name: 'Break it' }).click();
  await expect(mood(page)).toHaveText('ghoul');
  await expect(page.getByRole('button', { name: 'Break it' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.getByRole('img', { name: /ghoul/ })).toBeVisible();
});

test('Heal it revives Mulch', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Break it' }).click();
  await expect(mood(page)).toHaveText('ghoul');
  await page.getByRole('button', { name: 'Heal it' }).click();
  await expect(mood(page)).toHaveText('revived');
  await expect(page.getByRole('link', { name: /^[0-9a-f]{7}$/ })).toHaveAttribute(
    'href',
    /\/commit\/[0-9a-f]{40}$/,
  );
});

test('Reset returns to healthy from every scenario', async ({ page }) => {
  await page.goto('/');
  for (const button of ['Break it', 'Heal it']) {
    await page.getByRole('button', { name: button }).click();
    await expect(page.getByRole('button', { name: button })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await page.getByRole('button', { name: 'Reset' }).click();
    await expect(mood(page)).toHaveText('happy');
  }
});

for (const [button, expected] of [
  ['Reset', 'happy'],
  ['Break it', 'ghoul'],
  ['Heal it', 'revived'],
] as const) {
  test(`axe finds no critical or serious issues: ${expected}`, async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: button }).click();
    await expect(mood(page)).toHaveText(expected);
    await settle(page);
    const { violations } = await new AxeBuilder({ page }).analyze();
    const bad = violations.filter((v) => v.impact === 'critical' || v.impact === 'serious');
    expect(bad.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([]);
  });
}

test.describe('at 360px', () => {
  test.use({ viewport: { width: 360, height: 640 } });
  for (const [button, expected] of [
    ['Reset', 'happy'],
    ['Break it', 'ghoul'],
    ['Heal it', 'revived'],
  ] as const) {
    test(`no horizontal overflow and 44px targets: ${expected}`, async ({ page }) => {
      await page.goto('/');
      await page.getByRole('button', { name: button }).click();
      await expect(mood(page)).toHaveText(expected);
      await settle(page);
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
      expect(targets.length).toBeGreaterThan(0);
      for (const t of targets.filter((t) => t.h > 0)) {
        expect(t.w, `${t.name} width`).toBeGreaterThanOrEqual(44);
        expect(t.h, `${t.name} height`).toBeGreaterThanOrEqual(44);
      }
    });
  }
});
