import { argosScreenshot } from '@argos-ci/playwright';
import { test } from '../page-objects/fixtures';

test.describe('Page Object Model', () => {
  test('navigates through every page-object route', async ({ pageManager }) => {
    const nav = pageManager.navigateTo();
    await nav.navigateToFormsPage();
    await nav.navigateToDatePickerPage();
    await nav.navigateToSmartTablePage();
    await nav.navigateToToastrPage();
    await nav.navigateToTooltipPage();
  });

  test('selects a date 17 days ahead', async ({ pageManager }) => {
    await pageManager.navigateTo().navigateToDatePickerPage();
    await pageManager.onDatePickerPage().selectCommonDatePickerDateFromToday(17);
  });

  test('captures Argos visual snapshots @visual', async ({ page, pageManager }) => {
    // Locally this saves to ./screenshots; the Argos reporter uploads on CI.
    await pageManager.navigateTo().navigateToFormsPage();
    await argosScreenshot(page, 'formsLayoutsPage', { fullPage: true });
    await pageManager.navigateTo().navigateToDatePickerPage();
    await argosScreenshot(page, 'datePickerPage', { fullPage: true });
  });
});
