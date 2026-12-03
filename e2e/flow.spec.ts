import { expect, test, type Page } from '@playwright/test';
// The whole demo path, at desktop and at 360px: hatch, Break, Heal with the Vet's visit, Reset,
// poke, the replay of the real session, and the pause control.
const settle = (page: Page) =>
  page.waitForSelector('.world[data-motion="idle"]', { timeout: 15000 });
const mood = (page: Page) => page.locator('.pet-mood strong');
const health = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('.health-number .t-digit')].map((d) => d.textContent).join(''),
  );
for (const [name, viewport] of [
  ['desktop', { width: 1280, height: 800 }],
  ['360px', { width: 360, height: 740 }],
] as const) {
  test.describe(`full flow at ${name}`, () => {
    test.use({ viewport });
    test('hatch, Break, Heal, Reset, poke and the replay all work in one visit', async ({
      page,
    }) => {
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
      await page.goto('/');
      await expect(page.locator('.spore')).toBeVisible();
      await settle(page);
      await expect(mood(page)).toHaveText('happy');
      expect(await health(page)).toBe('100');
      await page.getByRole('button', { name: 'Break it' }).click();
      await expect(mood(page)).toHaveText('ghoul');
      await settle(page);
      expect(await health(page)).toBe('16');
      await expect(page.getByText('Critical', { exact: true })).toBeVisible();
      await expect(page.locator('.vet--alert')).toBeVisible();
      await page.getByRole('button', { name: 'Heal it' }).click();
      await expect(page.locator('.vet-flyer[data-state="hover"]')).toBeVisible();
      await expect(mood(page)).toHaveText('revived');
      await settle(page);
      expect(await health(page)).toBe('99');
      await expect(page.locator('.vet-flyer')).toBeHidden();
      await page.getByRole('button', { name: 'Reset' }).click();
      await expect(mood(page)).toHaveText('happy');
      await settle(page);
      await page.getByRole('button', { name: 'Poke Mulch' }).click();
      await expect(page.locator('.lcd-line')).toHaveAttribute('data-said', 'true');
      await page.getByRole('button', { name: "Watch the Vet's visit" }).click();
      await expect(page.getByText('Replay of a real Vet session in Kiro.')).toBeVisible();
      await page.getByRole('button', { name: 'Pause', exact: true }).click();
      for (let i = 0; i < 13; i += 1)
        await page.getByRole('button', { name: 'Next' }).click({ force: true });
      expect(await health(page)).toBe('90');
      await expect(
        page.getByRole('link', { name: "See the Vet's diff on GitHub" }),
      ).toHaveAttribute(
        'href',
        /\/compare\/5b63ee9f85ff65e8e7d52f58b97db64f73607053\.\.\.vet-session$/,
      );
      await page.getByRole('button', { name: 'Back to chart' }).click();
      await expect(mood(page)).toHaveText('happy');
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
      expect(errors).toEqual([]);
    });
  });
}
test('Pause animations holds every ambient loop and Play resumes it', async ({ page }) => {
  await page.goto('/');
  await settle(page);
  const states = () =>
    page.evaluate(() => [
      ...new Set(
        document
          .getAnimations()
          .filter((a) => a.effect?.getComputedTiming().iterations === Infinity)
          .map((a) => a.playState),
      ),
    ]);
  expect(await states()).toEqual(['running']);
  const toggle = page.getByRole('button', { name: 'Pause animations' });
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  expect(await states()).toEqual(['paused']);
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  expect(await states()).toEqual(['running']);
});
