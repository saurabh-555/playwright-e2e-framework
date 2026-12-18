import { test, expect } from '@playwright/test';

// Runs in the "external" project: targets globalsqa.com.
test('drags items into the trash inside an iframe', async ({ page }) => {
  await page.goto('https://www.globalsqa.com/demo-site/draganddrop/');
  const frame = page.frameLocator('[rel-title="Photo Manager"] iframe');
  const trash = frame.locator('#trash');

  // High-level API.
  await frame.locator('li', { hasText: 'High Tatras 2' }).dragTo(trash);

  // Low-level mouse control, for widgets that ignore synthetic drag events.
  await frame.locator('li', { hasText: 'High Tatras 4' }).hover();
  await page.mouse.down();
  await trash.hover();
  await page.mouse.up();

  await expect(trash.locator('li h5')).toHaveText(['High Tatras 2', 'High Tatras 4']);
});
