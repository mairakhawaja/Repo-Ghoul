import { expect, test, type Page } from '@playwright/test';
// Motion checks. The page sets data-motion="idle" on .world when nothing is animating.
const settle = (page: Page) =>
  page.waitForSelector('.world[data-motion="idle"]', { timeout: 15000 });
const mood = (page: Page) => page.locator('.pet-mood strong');
const loopers = (page: Page) =>
  page.evaluate(
    () =>
      document.getAnimations().filter((a) => a.effect?.getComputedTiming().iterations === Infinity)
        .length,
  );
test('Mulch hatches on first load, then the page settles on the healthy scenario', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.locator('.spore')).toBeVisible();
  await settle(page);
  await expect(page.locator('.spore')).toHaveCount(0);
  await expect(mood(page)).toHaveText('happy');
  await expect(page.getByRole('img', { name: /happy/ })).toBeVisible();
});
test('Break it shakes the device and flickers the screen, then Mulch becomes a ghoul', async ({
  page,
}) => {
  await page.goto('/');
  await settle(page);
  const timings = await page.evaluate(async () => {
    document.querySelector<HTMLButtonElement>('.key--break')?.click();
    await new Promise((r) => setTimeout(r, 60));
    const durations = (selector: string) =>
      (document.querySelector(selector)?.getAnimations() ?? []).map(
        (a) => a.effect?.getComputedTiming().duration,
      );
    return { device: durations('.device'), flicker: durations('.lcd-flicker') };
  });
  expect(timings.device).toContain(300);
  expect(timings.flicker).toContain(300);
  await expect(mood(page)).toHaveText('ghoul');
  await settle(page);
  await expect(page.getByRole('img', { name: /ghoul/ })).toBeVisible();
  await expect(page.locator('.symptoms li')).toHaveCount(5);
  await expect(page.locator('.vet--alert')).toBeVisible();
});
test('Heal it: the Vet flies out, symptoms are crossed off, Mulch revives, the Vet returns', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Break it' }).click();
  await expect(mood(page)).toHaveText('ghoul');
  await settle(page);
  await page.getByRole('button', { name: 'Heal it' }).click();
  await expect(page.locator('.vet-flyer[data-state="hover"]')).toBeVisible();
  await expect(page.locator('.vet-nest[data-away="true"]')).toHaveCount(1);
  await expect(page.locator('.symptoms[data-crossing="true"]')).toBeVisible();
  // The page still shows the ghoul until the Vet has treated him.
  await expect(mood(page)).toHaveText('ghoul');
  await expect(mood(page)).toHaveText('revived');
  await settle(page);
  await expect(page.locator('.vet-flyer')).toBeHidden();
  await expect(page.locator('.vet-nest[data-away]')).toHaveCount(0);
  await expect(page.getByText('Dr. Glow is on call.')).toBeVisible();
});
test('choosing another scenario mid-Heal interrupts it and jumps to the newest one', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Break it' }).click();
  await expect(mood(page)).toHaveText('ghoul');
  await settle(page);
  await page.getByRole('button', { name: 'Heal it' }).click();
  await expect(page.locator('.vet-flyer[data-state="hover"]')).toBeVisible();
  await page.getByRole('button', { name: 'Reset' }).click();
  await expect(mood(page)).toHaveText('happy');
  await settle(page);
  await expect(page.locator('.vet-flyer')).toBeHidden();
  await expect(page.locator('.vet-nest[data-away]')).toHaveCount(0);
  await expect(page.locator('.symptoms[data-crossing]')).toHaveCount(0);
});
test('poking Mulch squishes him and he says a line, with a cooldown, by mouse and keyboard', async ({
  page,
}) => {
  await page.goto('/');
  await settle(page);
  const poke = page.getByRole('button', { name: 'Poke Mulch' });
  const line = page.locator('.lcd-line');
  await poke.click();
  await expect(line).toHaveAttribute('data-said', 'true');
  const first = await line.textContent();
  expect(first?.length).toBeGreaterThan(0);
  // Inside the cooldown a second poke does nothing.
  await poke.click();
  await poke.focus();
  await page.keyboard.press('Enter');
  await expect(line).toHaveText(first ?? '');
  // After the cooldown the keyboard works and he says something different.
  await page.waitForTimeout(1300);
  await poke.focus();
  await page.keyboard.press('Space');
  await expect(line).not.toHaveText(first ?? '');
  await expect(line).toHaveAttribute('data-said', 'true');
});
test('the poke button has a clear focus ring', async ({ page }) => {
  await page.goto('/');
  await settle(page);
  await page.getByRole('button', { name: 'Poke Mulch' }).focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  const outline = await page
    .getByRole('button', { name: 'Poke Mulch' })
    .evaluate((el) => getComputedStyle(el).outlineStyle + ' ' + getComputedStyle(el).outlineWidth);
  expect(outline).toBe('solid 3px');
});
test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });
  test('nothing loops, nothing flies, nothing hatches, and the changes are immediate', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.locator('.spore')).toHaveCount(0);
    await settle(page);
    expect(await loopers(page)).toBe(0);
    await page.getByRole('button', { name: 'Break it' }).click();
    await expect(mood(page)).toHaveText('ghoul');
    await page.getByRole('button', { name: 'Heal it' }).click();
    // No flight: the healed data shows at once, not after the Vet's round trip.
    await expect(mood(page)).toHaveText('revived', { timeout: 1500 });
    await settle(page);
    await expect(page.locator('.vet-flyer')).toBeHidden();
    await expect(page.locator('.sparkles')).toHaveCount(0);
    expect(await loopers(page)).toBe(0);
  });
  test('the poke still works, with no squish', async ({ page }) => {
    await page.goto('/');
    await settle(page);
    await page.getByRole('button', { name: 'Poke Mulch' }).click();
    await expect(page.locator('.lcd-line')).toHaveAttribute('data-said', 'true');
    const squish = await page
      .locator('.mulch')
      .evaluate(
        (el) =>
          el.getAnimations().filter((a) => a.effect?.getComputedTiming().duration === 260).length,
      );
    expect(squish).toBe(0);
  });
});
test('with motion on, the ambient loops run: bob, blink, parallax and drifting spores', async ({
  page,
}) => {
  await page.goto('/');
  await settle(page);
  const names = await page.evaluate(() =>
    document
      .getAnimations()
      .filter((a) => a.effect?.getComputedTiming().iterations === Infinity)
      .map((a) => (a as CSSAnimation).animationName),
  );
  for (const expected of [
    'sprite-bounce',
    'blink',
    'drift-sky',
    'drift-trees',
    'drift-ground',
    'firefly-drift',
  ]) {
    expect(names, expected).toContain(expected);
  }
});
