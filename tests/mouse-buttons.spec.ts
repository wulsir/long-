import { expect, test } from '@playwright/test';

const preview = process.env.PREVIEW_URL || 'http://localhost:4173/';

test('the 3D view moves only while the left or right mouse button is held', async ({ page }) => {
  test.setTimeout(90000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => localStorage.setItem('physics-music', 'off'));
  await page.goto(preview);
  await expect(page.getByRole('heading', { name: 'physics long' })).toBeVisible();
  await expect(page.locator('#fxHero.on.ready')).toBeVisible({ timeout: 20000 });

  // In map mode the deep-sky layer mirrors the camera pan, so its inline
  // transform is a direct probe of whether the view moved.
  await page.getByRole('button', { name: '單元地圖' }).click();
  await expect(page.locator('.map-pins button')).toHaveCount(8);
  const sky = page.locator('.deep-sky');
  const world = page.locator('.studio');
  const { width, height } = page.viewportSize()!;

  // A point where the stage itself (not a button overlay) receives pointers.
  const okForDrag = (x: number, y: number) =>
    page.evaluate(
      ([px, py]) => {
        const el = document.elementFromPoint(px, py);
        return !!el && !el.closest('button') && !!el.closest('.studio-stage');
      },
      [x, y] as const,
    );

  await page.mouse.move(width / 2, height / 2);
  await page.waitForTimeout(800);
  const settled = await sky.getAttribute('style');

  // Hovering the stage alone must never steer the camera.
  await page.mouse.move(width * 0.85, height * 0.2);
  await page.waitForTimeout(800);
  expect(await sky.getAttribute('style')).toBe(settled);
  await page.mouse.move(width * 0.12, height * 0.35);
  await page.waitForTimeout(800);
  expect(await sky.getAttribute('style')).toBe(settled);

  // A held left button drags the view.
  const pressX = width * 0.22;
  const pressY = height * 0.3;
  expect(await okForDrag(pressX, pressY)).toBe(true);
  await page.mouse.move(pressX, pressY);
  await page.mouse.down();
  await page.mouse.move(pressX + 200, pressY - 60, { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(800);
  expect(await sky.getAttribute('style')).not.toBe(settled);
  await expect(page.locator('.reset-view')).toBeVisible();

  // Reset returns the view to the starting composition.
  await page.locator('.reset-view').click();
  await expect(page.locator('.reset-view')).toBeHidden();
  await page.waitForTimeout(800);
  expect(await sky.getAttribute('style')).toBe(settled);

  // A held right button drags the view too, without navigating away.
  await page.mouse.move(pressX, pressY);
  await page.mouse.down({ button: 'right' });
  await page.mouse.move(pressX + 200, pressY + 60, { steps: 8 });
  await page.mouse.up({ button: 'right' });
  await page.waitForTimeout(800);
  expect(await sky.getAttribute('style')).not.toBe(settled);
  await expect(page.locator('.reset-view')).toBeVisible();
  await expect(world).toHaveAttribute('data-view', 'map');
  await expect(world).toHaveAttribute('data-unit', 'hero');

  // The browser context menu is suppressed on the stage so right-drag works.
  const prevented = await page.evaluate(() => {
    const el = document.querySelector('.studio-stage')!;
    const ev = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
    el.dispatchEvent(ev);
    return ev.defaultPrevented;
  });
  expect(prevented).toBe(true);

  // A right click (no drag) never opens a unit either.
  await page.locator('.reset-view').click();
  await page.getByRole('button', { name: '返回單元' }).click();
  await expect(world).toHaveAttribute('data-view', 'room');
  await page.waitForTimeout(400);
  await page.mouse.move(width * 0.72, height * 0.35);
  await page.mouse.down({ button: 'right' });
  await page.mouse.up({ button: 'right' });
  await page.waitForTimeout(400);
  await expect(world).toHaveAttribute('data-open', 'false');

  expect(errors).toEqual([]);
});
