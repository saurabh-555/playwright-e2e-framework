import { defineConfig } from '@playwright/test';
import baseConfig from './playwright.config';

/**
 * Runs the chromium suite against an already-deployed environment.
 * Usage: BASE_URL=https://<env-host>/ npm run test:prod
 * No local dev server is started.
 */
if (!process.env.BASE_URL) {
  throw new Error('playwright-prod.config.ts requires BASE_URL to be set.');
}

export default defineConfig({
  ...baseConfig,
  webServer: undefined,
  use: { ...baseConfig.use, baseURL: process.env.BASE_URL },
  projects: baseConfig.projects?.filter((project) => project.name === 'chromium'),
});
