import { test, expect } from '../page-objects/fixtures';

test.describe('Form Layouts page', () => {
  test.beforeEach(async ({ pageManager }) => {
    await pageManager.navigateTo().navigateToFormsPage();
  });

  test('input fields', async ({ page }) => {
    const emailInput = page.locator('nb-card', { hasText: 'Using the grid' }).getByRole('textbox', { name: 'Email' });
    await emailInput.fill('user@test.com');
    await emailInput.clear();
    await emailInput.pressSequentially('user@test.com');

    // Generic assertion on an extracted value.
    expect(await emailInput.inputValue()).toEqual('user@test.com');
    // Web-first assertion: preferred because it retries.
    await expect(emailInput).toHaveValue('user@test.com');
  });

  test('radio buttons @visual', async ({ page }) => {
    const usingTheGrid = page.locator('nb-card', { hasText: 'Using the grid' });
    const option1 = usingTheGrid.getByRole('radio', { name: 'Option 1' });
    const option2 = usingTheGrid.getByRole('radio', { name: 'Option 2' });

    await option1.check({ force: true });
    await expect(option1).toBeChecked();

    await option2.check({ force: true });
    await expect(option1).not.toBeChecked();
    await expect(option2).toBeChecked();

    // Baselines are win32-only; skipped on CI via ignoreSnapshots in the config.
    await option1.check({ force: true });
    await expect(usingTheGrid).toHaveScreenshot('Form-Layout-page-Radio-buttons-1.png');
  });
});

test('checkboxes', async ({ page, pageManager }) => {
  await pageManager.navigateTo().navigateToToastrPage();

  await page.getByRole('checkbox', { name: 'Hide on click' }).uncheck({ force: true });
  await page.getByRole('checkbox', { name: 'Prevent arising of duplicate toast' }).check({ force: true });

  for (const box of await page.getByRole('checkbox').all()) {
    await box.uncheck({ force: true });
    await expect(box).not.toBeChecked();
  }
});

test('lists and dropdowns @smoke', async ({ page }) => {
  await page.goto('/');
  const themeDropdown = page.locator('ngx-header nb-select');
  const options = page.locator('nb-option-list nb-option');
  const header = page.locator('nb-layout-header');

  await themeDropdown.click();
  await expect(options).toHaveText(['Light', 'Dark', 'Cosmic', 'Corporate']);
  await options.filter({ hasText: 'Cosmic' }).click();
  await expect(header).toHaveCSS('background-color', 'rgb(50, 50, 89)');

  const headerColours: Record<string, string> = {
    Light: 'rgb(255, 255, 255)',
    Dark: 'rgb(34, 43, 69)',
    Cosmic: 'rgb(50, 50, 89)',
    Corporate: 'rgb(255, 255, 255)',
  };
  for (const [theme, colour] of Object.entries(headerColours)) {
    await themeDropdown.click();
    await options.filter({ hasText: theme }).click();
    await expect(header).toHaveCSS('background-color', colour);
  }
});

test('tooltip', async ({ page, pageManager }) => {
  await pageManager.navigateTo().navigateToTooltipPage();

  await page.locator('nb-card', { hasText: 'Tooltip Placements' }).getByRole('button', { name: 'Top' }).hover();
  await expect(page.locator('nb-tooltip')).toHaveText('This is a tooltip');
});

test('browser dialog', async ({ page, pageManager }) => {
  await pageManager.navigateTo().navigateToSmartTablePage();

  // Register before the click: Playwright auto-dismisses unhandled dialogs.
  page.once('dialog', async (dialog) => {
    expect(dialog.message()).toEqual('Are you sure you want to delete?');
    await dialog.accept();
  });
  await page.getByRole('table').locator('tr', { hasText: 'mdo@gmail.com' }).locator('.nb-trash').click();

  await expect(page.locator('table tr').first()).not.toHaveText('mdo@gmail.com');
});

test('web tables @regression', async ({ page, pageManager }) => {
  await pageManager.navigateTo().navigateToSmartTablePage();

  // Edit a row found by any cell text.
  await page.getByRole('row', { name: 'twitter@outlook.com' }).locator('.nb-edit').click();
  await page.locator('input-editor').getByPlaceholder('Age').fill('25');
  await page.locator('.nb-checkmark').click();

  // Edit a row found by the value in a specific column (ID is column 2).
  await page.locator('.ng2-smart-pagination').getByText('2').click();
  const rowWithId11 = page.getByRole('row', { name: '11' }).filter({ has: page.locator('td').nth(1).getByText('11') });
  await rowWithId11.locator('.nb-edit').click();
  await page.locator('input-editor').getByPlaceholder('E-mail').fill('test@test.com');
  await page.locator('.nb-checkmark').click();
  await expect(rowWithId11.locator('td').nth(5)).toHaveText('test@test.com');

  // Filter by age and check every visible row matches.
  const ageFilter = page.locator('input-filter').getByPlaceholder('Age');
  const ageCells = page.locator('tbody tr td:last-child');
  for (const age of ['20', '30', '40']) {
    await ageFilter.fill(age);
    // The filter is debounced: retry until the table has re-rendered.
    await expect(async () => {
      const values = (await ageCells.allTextContents()).map((v) => v.trim());
      expect(values.length).toBeGreaterThan(0);
      expect(values.every((v) => v === age)).toBe(true);
    }).toPass();
  }
  await ageFilter.fill('200');
  await expect(page.getByRole('table')).toContainText('No data found');
});

test('date picker', async ({ pageManager }) => {
  await pageManager.navigateTo().navigateToDatePickerPage();
  // Yesterday: exercises backwards navigation when today is the 1st.
  await pageManager.onDatePickerPage().selectCommonDatePickerDateFromToday(-1);
});

test('slider via mouse movement', async ({ page }) => {
  await page.goto('/');
  const dragger = page.locator('[tabtitle="Temperature"] ngx-temperature-dragger');
  await dragger.scrollIntoViewIfNeeded();

  const box = await dragger.boundingBox();
  if (!box) throw new Error('Temperature dragger is not visible');
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;

  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 100, y);
  await page.mouse.move(x + 100, y + 100);
  await page.mouse.up();

  await expect(dragger).toContainText('30');
});
