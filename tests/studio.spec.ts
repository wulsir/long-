import { expect, test } from '@playwright/test';

const preview = process.env.PREVIEW_URL || 'http://localhost:4173/';

test('the B preview opens in 3D, travels, reads and returns only via the switch', async ({ page }) => {
  test.setTimeout(90000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => localStorage.setItem('physics-music', 'off'));
  await page.goto(preview);
  await expect(page.getByRole('heading', { name: 'physics long' })).toBeVisible();
  await expect(page.locator('#fxHero.on.ready')).toBeVisible({ timeout: 20000 });
  const world = page.locator('.studio');
  const topics = page.getByRole('navigation', { name: '主題單元' });
  await page.getByRole('button', { name: '單元地圖' }).click();
  await expect(page.locator('.map-pins button')).toHaveCount(8);
  await page.getByRole('button', { name: '前往物理與 AI' }).click();
  await expect(page.locator('[data-method="stairs"]')).toBeVisible();
  await expect(page.locator('.lab-entries h3')).toHaveCount(9, { timeout: 10000 });
  await page.getByRole('button', { name: '巡場方式' }).click();
  await page.getByRole('button', { name: '盪鞦韆' }).click();
  await topics.getByRole('button', { name: '延伸入口' }).click();
  await expect(page.locator('[data-method="swing"]')).toBeVisible();
  await page.getByRole('button', { name: /基礎邏輯/ }).click();
  await page.getByRole('button', { name: '開始測驗' }).click();
  await page.keyboard.press('1');
  await expect(page.getByRole('button', { name: '下一題' })).toBeEnabled();
  await page.keyboard.press('Escape');
  await expect(world).toHaveAttribute('data-unit', 'links');
  await topics.getByRole('button', { name: '文章摘錄' }).click();
  await page.getByRole('button', { name: '直接抵達' }).click();
  await page.getByRole('searchbox').fill('宿命');
  await expect(page.locator('#section-archive li a')).toHaveCount(1);
  await page.getByRole('button', { name: '返回 2D 網站' }).click();
  await expect(page.locator('#section-archive')).toBeInViewport();
  await page.getByRole('button', { name: '切換 3D 網站' }).click();
  await expect(world).toHaveAttribute('data-unit', 'archive');
  expect(errors).toEqual([]);
});

test('mobile keeps the original atmosphere dock and all topics in the scene', async ({ page }) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(preview);
  const dock = page.locator('#fxFab');
  await expect(dock).toBeVisible();
  expect(await dock.boundingBox()).toEqual({ width: 44, height: 44, x: 330, y: 784 });
  await dock.click();
  await expect(page.locator('#fxList button')).toHaveCount(5);
  await page.locator('#fxLevel [data-l="1"]').click();
  await expect(page.locator('#fxLeaves .fxlf')).toHaveCount(16);
  await page.keyboard.press('Escape');
  await expect(page.locator('#fxPanel')).toBeHidden();
  for (const id of ['lab', 'links', 'slip', 'rhythm', 'heatmap', 'archive', 'activity']) {
    await page.getByRole('button', { name: '下一站', exact: true }).click();
    await expect(page.locator(`.studio #section-${id}`)).toBeVisible();
    await expect(page.locator('.edition')).toBeVisible();
  }
});
