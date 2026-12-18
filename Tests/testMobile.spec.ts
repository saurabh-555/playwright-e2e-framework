import { test, expect } from '@playwright/test';

// Runs in the "mobile" project (iPhone 15), where the sidebar starts collapsed.
test('fills an input on a mobile viewport', async ({ page, isMobile }) => {
  await page.goto('/');
  const sidebarToggle = page.locator('.sidebar-toggle');

  if (isMobile) await sidebarToggle.click();
  await page.getByText('Forms').click();
  await page.getByText('Form Layouts').click();
  if (isMobile) await sidebarToggle.click();

  const emailInput = page.locator('nb-card', { hasText: 'Using the grid' }).getByRole('textbox', { name: 'Email' });
  await emailInput.fill('test@test.com');
  await emailInput.clear();
  await emailInput.pressSequentially('test@test.com');
  await expect(emailInput).toHaveValue('test@test.com');
});
