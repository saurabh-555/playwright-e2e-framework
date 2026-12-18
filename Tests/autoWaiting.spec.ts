import { test, expect } from '@playwright/test';

// Runs in the "external" project: targets uitestingplayground.com, whose AJAX
// endpoint responds after ~15 s, so assertions here use a 20 s timeout.
const AJAX_TIMEOUT = 20_000;

test.beforeEach(async ({ page }) => {
  await page.goto('http://uitestingplayground.com/ajax/');
  await page.getByRole('button', { name: 'Button Triggering AJAX Request' }).click();
});

test('auto-waits with a web-first assertion', async ({ page }) => {
  // Preferred: the assertion retries until the text appears or the timeout hits.
  await expect(page.locator('.bg-success')).toHaveText('Data loaded with AJAX get request.', {
    timeout: AJAX_TIMEOUT,
  });
});

test('waits for a specific network response', async ({ page }) => {
  // Alternative when the UI gives no stable signal: wait on the request itself.
  await page.waitForResponse('**/ajaxdata', { timeout: AJAX_TIMEOUT });
  await expect(page.locator('.bg-success')).toHaveText('Data loaded with AJAX get request.');
});

test('extends the timeout for a slow test @smoke', async ({ page }) => {
  // test.slow() triples this test's timeout.
  test.slow();
  await page.locator('.bg-success').click({ timeout: AJAX_TIMEOUT });
});
