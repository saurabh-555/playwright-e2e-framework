import { Page } from '@playwright/test';

/**
 * Base class for page objects: holds the shared Page reference.
 * Waiting is left to Playwright's auto-waiting and web-first assertions;
 * fixed sleeps make tests slow and still flaky, so none are provided here.
 */
export class HelperBase {
  constructor(protected readonly page: Page) {}
}
