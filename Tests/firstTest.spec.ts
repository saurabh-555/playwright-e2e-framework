import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.getByText('Forms').click();
  await page.getByText('Form Layouts').click();
});

test('locator syntax reference', async ({ page }) => {
  // Creating a locator does not query the DOM; only actions and assertions do.
  // The lines below are a syntax reference, ordered from most to least preferred.
  await page.locator('input').first().click(); // tag name
  page.locator('#inputEmail1'); // id
  page.locator('.shape-rectangle'); // class
  page.locator("[placeholder='Email']"); // attribute
  page.locator("input[placeholder='Email'][nbinput]"); // combined selectors
  page.locator(":text('using')"); // partial text
  page.locator(":text-is('Using the Grid')"); // exact text
  page.locator("//*[@id='inputEmail1']"); // XPath: brittle, avoid
});

test('user-facing locators', async ({ page }) => {
  // Role, label, placeholder, text and test-id locators match what a user sees,
  // so they survive markup refactors better than CSS.
  await page.getByRole('textbox', { name: 'Email' }).first().click();
  await page.getByRole('button', { name: 'Sign in' }).first().click();
  await page.getByLabel('Email').first().click();
  await page.getByPlaceholder('Jane Doe').click();
  await page.getByText('Remember me').first().click();
  await page.getByTestId('SignIn').click();
  await page.getByTitle('IoT Dashboard').click();
});

test('locating child elements', async ({ page }) => {
  await page.locator('nb-card nb-radio :text-is("Option 1")').click();
  await page.locator('nb-card').locator('nb-radio').locator(':text-is("Option 2")').click();
  await page.locator('nb-card').getByRole('button', { name: 'Sign in' }).first().click();
  // Index-based selection breaks when cards are reordered: last resort only.
  await page.locator('nb-card').nth(4).getByRole('button').click();
});

test('locating parent elements', async ({ page }) => {
  const emailIn = (card: ReturnType<typeof page.locator>) => card.getByRole('textbox', { name: 'Email' });

  await emailIn(page.locator('nb-card', { hasText: 'Using the Grid' })).click();
  await emailIn(page.locator('nb-card', { has: page.locator('#inputEmail1') })).click();
  await emailIn(page.locator('nb-card').filter({ hasText: 'Basic form' })).click();
  await emailIn(page.locator('nb-card').filter({ has: page.locator('.status-danger') })).click();
  await emailIn(page.locator('nb-card').filter({ has: page.locator('nb-checkbox') }).filter({ hasText: 'Sign in' })).click();
  // '..' steps up one level, like XPath.
  await emailIn(page.locator(':text-is("Using the Grid")').locator('..')).click();
});

test('reusing locators', async ({ page }) => {
  // Locators are lazy descriptions, so one can be stored and reused for
  // actions, child lookups and assertions.
  const basicForm = page.locator('nb-card', { hasText: 'Basic form' });
  const email = basicForm.getByRole('textbox', { name: 'Email' });
  const password = basicForm.getByRole('textbox', { name: 'Password' });

  await email.fill('user@test.com');
  await password.fill('Welcome123');
  await basicForm.locator('nb-checkbox').click();
  await basicForm.getByRole('button').click();

  await expect(email).toHaveValue('user@test.com');
});

test('extracting values', async ({ page }) => {
  const basicForm = page.locator('nb-card').filter({ hasText: 'Basic form' });
  const email = basicForm.getByRole('textbox', { name: 'Email' });

  // Single text value.
  expect(await basicForm.locator('button').textContent()).toEqual('Submit');
  // All text values.
  expect(await page.locator('nb-radio').allTextContents()).toContain('Option 1');
  // Input value.
  await email.fill('user@test.com');
  expect(await email.inputValue()).toEqual('user@test.com');
  // Attribute value.
  expect(await email.getAttribute('placeholder')).toEqual('Email');
});

test('assertion types', async ({ page }) => {
  const submitButton = page.locator('nb-card').filter({ hasText: 'Basic form' }).locator('button');

  // Generic assertion: evaluates once, no retry.
  expect(await submitButton.textContent()).toEqual('Submit');
  // Locator (web-first) assertion: retries until the expect timeout. Prefer this.
  await expect(submitButton).toHaveText('Submit');
  // Soft assertion: records a failure but lets the test continue.
  await expect.soft(submitButton).toHaveText('Submit');
  await submitButton.click();
});
