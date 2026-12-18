import { faker } from '@faker-js/faker';
import { test } from '../page-objects/fixtures';

// The pageManager fixture opens the app before each test, so no beforeEach is needed.
test('submits both forms with generated data', async ({ page, pageManager }, testInfo) => {
  const fullName = faker.person.fullName();
  const email = faker.internet.email({ firstName: fullName.split(' ')[0], provider: 'test.com' });

  await pageManager.navigateTo().navigateToFormsPage();
  await pageManager.onFormLayoutPage().submitUsingTheGridFormWithCredentialsAndSelectOptions(email, fullName, 'Option 2');

  // Attached to the HTML report instead of written into the repo.
  await testInfo.attach('inline-form', {
    body: await page.locator('nb-card', { hasText: 'Inline form' }).screenshot(),
    contentType: 'image/png',
  });

  await pageManager.onFormLayoutPage().submitInlineFormWithNameEmailAndCheckbox(fullName, email, true);
});
