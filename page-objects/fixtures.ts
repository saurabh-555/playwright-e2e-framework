import { test as base } from '@playwright/test';
import { PageManager } from './pageManager';

type Fixtures = {
  /** PageManager bound to a page already opened on the app's home route. */
  pageManager: PageManager;
};

/**
 * Project test object. Specs import { test, expect } from here instead of
 * @playwright/test, so setup lives in one place rather than in every beforeEach.
 */
export const test = base.extend<Fixtures>({
  pageManager: async ({ page }, use) => {
    await page.goto('/');
    await use(new PageManager(page));
  },
});

export { expect } from '@playwright/test';
