import { expect, test } from '@playwright/test';

const preview = process.env.PREVIEW_URL || 'http://localhost:4173/';

test('the room sweeps 180° and zooms from the face out to the all-units overview', async ({ page }) => {
  test.setTimeout(90000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => localStorage.setItem('physics-music', 'off'));
  await page.goto(preview);
  await expect(page.getByRole('heading', { name: 'physics long' })).toBeVisible();
  await expect(page.locator('#fxHero.on.ready')).toBeVisible({ timeout: 20000 });

  // Tilt hard down and hard back up: the sweep now runs to the zenith and the
  // nadir (180°) and must render both poles without breaking.
  await page.mouse.move(640, 300);
  await page.mouse.down();
  await page.mouse.move(640, 640, { steps: 12 });
  await page.mouse.up();
  await page.waitForTimeout(400);
  await page.mouse.down();
  await page.mouse.move(640, 40, { steps: 16 });
  await page.mouse.up();
  await page.waitForTimeout(400);
  await expect(page.locator('.reset-view')).toBeVisible();

  // Deep zoom-in reaches the face close-up; the view must stay healthy.
  for (let i = 0; i < 12; i++) {
    await page.mouse.wheel(0, -400);
    await page.waitForTimeout(60);
  }
  await page.waitForTimeout(600);

  // Pulling back past the room's floor lifts out to the overview of every unit.
  for (let i = 0; i < 18; i++) {
    await page.mouse.wheel(0, 500);
    await page.waitForTimeout(60);
  }
  await expect(page.locator('.studio')).toHaveAttribute('data-view', 'map');
  await expect(page.locator('.map-pins button:visible')).toHaveCount(8);
  await expect(page.locator('.map-pins button[hidden]')).toHaveCount(0);

  // The overview is a terminus: zooming out further keeps the map in place.
  await page.mouse.wheel(0, 500);
  await page.waitForTimeout(400);
  await expect(page.locator('.studio')).toHaveAttribute('data-view', 'map');

  expect(errors).toEqual([]);
});
