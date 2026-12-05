import {test, expect} from '@playwright/test';

test('toy lab compares feedback using the real touch grab and toss', async ({browser, baseURL}) => {
  const context = await browser.newContext({hasTouch: true, isMobile: true, viewport: {width: 390, height: 700}});
  try {
    const page = await context.newPage();
    const session = await context.newCDPSession(page);
    await page.goto(baseURL + '/prototype/toy-grab-lab.html');
    const cue = page.locator('#cue');
    const mark = cue.locator('i').first();
    const toys = page.locator('canvas[data-prop-id]');
    await expect(toys).toHaveCount(5);
    await page.getByLabel('Grab effect').selectOption('ripple');
    await page.getByRole('button', {name: 'Preview'}).tap();
    await expect(cue).toHaveAttribute('data-effect', 'ripple');
    await expect(mark).toBeVisible();
    await expect(mark).toBeHidden();

    const fish = page.locator('canvas[data-asset-id="toy_fish"]');
    await expect(fish).toBeVisible();
    const bounds = await fish.boundingBox();
    const x = Math.round(bounds.x + bounds.width / 2);
    const y = Math.round(bounds.y + bounds.height / 2);
    const touch = (type, touchPoints) => session.send('Input.dispatchTouchEvent', {type, touchPoints});
    await touch('touchStart', [{x, y}]);
    await expect(page.locator('#status')).toHaveText('Ready to drag');
    await expect(cue).toHaveCSS('left', x + 'px');
    await touch('touchMove', [{x: x + 38, y}]);
    await expect(cue).toHaveAttribute('data-phase', 'held');
    await expect(page.locator('#status')).toHaveText('Toy grabbed · let go to toss');
    await touch('touchEnd', []);
    await expect(mark).toBeHidden();
    await expect(fish).toHaveAttribute('data-launch', 'throw');
    await page.getByRole('button', {name: 'Reset toys'}).tap();
    await expect(toys).toHaveCount(5);
    const resetFish = await fish.boundingBox();
    const resetX = resetFish.x + resetFish.width / 2;
    const resetY = resetFish.y + resetFish.height / 2;
    await touch('touchStart', [{x: resetX, y: resetY}]);
    await touch('touchMove', [{x: resetX, y: resetY - 75}]);
    await touch('touchMove', [{x: resetX, y: resetY - 120}]);
    await touch('touchEnd', []);
    await expect(mark).toBeHidden();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
    await expect(fish).not.toHaveAttribute('data-launch', 'throw');
  } finally {
    await context.close();
  }
});

test('the default ripple confirms a touch grab and clears on release or cancellation', async ({browser, baseURL}) => {
  const context = await browser.newContext({hasTouch: true, isMobile: true, viewport: {width: 390, height: 700}});
  try {
    const page = await context.newPage();
    await page.goto(baseURL + '/prototype/toy-grab-lab.html');
    const fish = page.locator('canvas[data-asset-id="toy_fish"]');
    await expect(fish).toBeVisible();
    await page.locator('pixel-cat-home').first().evaluate(cat => { delete cat.propScene.onTouchToyGesture; });
    const session = await context.newCDPSession(page);
    const touch = (type, touchPoints) => session.send('Input.dispatchTouchEvent', {type, touchPoints});
    const bounds = await fish.boundingBox();
    const x = Math.round(bounds.x + bounds.width / 2);
    const y = Math.round(bounds.y + bounds.height / 2);
    const ripple = page.locator('[data-pixel-cat-grab-ripple]');

    await fish.tap();
    await expect(ripple).toHaveCount(0);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.waitForTimeout(320);
    await expect(ripple).toHaveCount(0);
    await page.mouse.up();

    await touch('touchStart', [{x, y}]);
    await expect(ripple).toHaveAttribute('data-pixel-cat-grab-ripple', 'ready');
    await expect(ripple).toHaveCSS('width', '58px');
    await expect(ripple).toHaveCSS('left', x + 'px');
    await expect(ripple).toHaveCSS('top', y + 'px');
    await touch('touchCancel', []);
    await expect(ripple).toHaveCount(0);

    await touch('touchStart', [{x, y}]);
    await expect(ripple).toHaveAttribute('data-pixel-cat-grab-ripple', 'ready');
    await touch('touchMove', [{x: x + 30, y}]);
    await expect(ripple).toHaveAttribute('data-pixel-cat-grab-ripple', 'held');
    await expect(ripple).toHaveCSS('left', (x + 30) + 'px');
    await touch('touchEnd', []);
    await expect(ripple).toHaveCount(0);
    await expect(fish).toHaveAttribute('data-launch', 'throw');
  } finally {
    await context.close();
  }
});
