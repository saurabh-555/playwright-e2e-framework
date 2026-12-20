import { defineConfig, devices, type ReporterDescription } from '@playwright/test';

const isCI = !!process.env.CI;

/**
 * The dev server binds to 127.0.0.1 explicitly. On Node 17+ "localhost" can
 * resolve to IPv6 (::1) while `ng serve` listens on IPv4 (or the reverse),
 * which makes the webServer readiness check hang and page.goto fail with
 * ECONNREFUSED. Using the IPv4 literal on both sides removes the ambiguity.
 * BASE_URL overrides the target, e.g. to run against a deployed environment.
 */
// PORT overrides 4200 when that port is taken, e.g. PORT=4300 npx playwright test.
const PORT = Number(process.env.PORT ?? 4200);
const LOCAL_URL = `http://127.0.0.1:${PORT}`;
const BASE_URL = process.env.BASE_URL ?? LOCAL_URL;

/** Specs that hit third-party demo sites instead of the local Angular app. */
const EXTERNAL_SPECS = ['autoWaiting.spec.ts', 'daragAndDropWithiFrame.spec.ts'];
/** Specs written for one specific project; other projects skip them. */
const MOBILE_SPECS = ['testMobile.spec.ts'];

/**
 * Chromium window size. Headless runs (CI, plain `npx playwright test`) use a fixed
 * 1920x1080 viewport so layouts and screenshots are the same on every machine.
 * When watching the browser, the window is maximised instead: `--debug` sets
 * PWDEBUG automatically; for `--headed` runs set HEADED=1.
 */
const MAXIMIZED = !!process.env.PWDEBUG || process.env.HEADED === '1';
// A null viewport cannot be combined with the preset's deviceScaleFactor.
const { deviceScaleFactor: _unused, ...desktopChromeWithoutScale } = devices['Desktop Chrome'];
const MAXIMIZED_CHROME = {
  ...desktopChromeWithoutScale,
  viewport: null,
  launchOptions: { args: ['--start-maximized'] },
};
const FULL_HD_CHROME = { ...devices['Desktop Chrome'], viewport: { width: 1920, height: 1080 } };

// The HTML report stays available through `npm run report`; Allure is the report
// that opens automatically (see OPEN_ALLURE_REPORTER).
const LOCAL_REPORTERS: ReporterDescription[] = [['list'], ['html', { open: 'never' }]];

const CI_REPORTERS: ReporterDescription[] = [
  ['github'],
  ['dot'],
  ['html', { open: 'never' }],
  ['junit', { outputFile: 'test-results/junit.xml' }],
  // Uploads only when ARGOS_TOKEN is present, so forks and local runs skip it.
  ['@argos-ci/playwright/reporter', { uploadToArgos: !!process.env.ARGOS_TOKEN }],
];

/** Raw results for the Allure report; build it with `npm run allure:generate`. */
const ALLURE_REPORTER: ReporterDescription = [
  'allure-playwright',
  {
    resultsDir: 'allure-results',
    detail: true,
    suiteTitle: true,
    environmentInfo: { base_url: BASE_URL, node: process.version, os: process.platform },
  },
];

/** Builds and opens the Allure report after each local run; ALLURE_OPEN=0 turns it off. */
const OPEN_ALLURE_REPORTER: ReporterDescription = ['./reporters/openAllureReport.ts'];

export default defineConfig({
  // Scoped to the test folder so Playwright never scans node_modules or src/.
  testDir: './Tests',
  outputDir: './test-results/artifacts',

  // Every test opens its own page and the app keeps no server-side state,
  // so tests within one file can run in parallel too.
  fullyParallel: true,
  // A stray test.only must not silently shrink the CI run.
  forbidOnly: isCI,
  // Retries hide flakiness locally; on CI they absorb infra noise and record a trace.
  retries: isCI ? 2 : 0,
  // GitHub-hosted runners have 4 vCPUs; ng serve shares them with the browsers.
  workers: isCI ? 2 : undefined,

  // Covers the 60 s navigation timeout below: beforeEach page loads count toward it.
  timeout: 60_000,
  expect: {
    timeout: 10_000,
    toHaveScreenshot: { maxDiffPixels: 250 },
  },
  // Committed baselines are win32-only. CI runs on Linux and uses Argos for
  // visual review, so local toHaveScreenshot checks are skipped there.
  ignoreSnapshots: isCI,

  // Order matters: the opener must come after allure-playwright.
  reporter: isCI
    ? [...CI_REPORTERS, ALLURE_REPORTER]
    : [...LOCAL_REPORTERS, ALLURE_REPORTER, OPEN_ALLURE_REPORTER],

  use: {
    baseURL: BASE_URL,
    // The unminified dev bundle takes ~8 s to load warm and longer while
    // ng serve is still compiling or several workers load it at once.
    navigationTimeout: 60_000,
    actionTimeout: 15_000,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  projects: [
    {
      name: 'chromium',
      use: {
        ...(MAXIMIZED ? MAXIMIZED_CHROME : FULL_HD_CHROME),
      },
      testIgnore: [...EXTERNAL_SPECS, ...MOBILE_SPECS],
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
      testIgnore: [...EXTERNAL_SPECS, ...MOBILE_SPECS],
    },
    {
      name: 'mobile',
      use: { ...devices['iPhone 15'] },
      testMatch: MOBILE_SPECS,
    },
    {
      // Third-party sites are slow and outside our control: isolated here so
      // they never block the main suite. Run with --project=external.
      name: 'external',
      use: { ...devices['Desktop Chrome'], baseURL: undefined },
      testMatch: EXTERNAL_SPECS,
      timeout: 90_000,
    },
  ],

  // Start the Angular app unless BASE_URL points somewhere else.
  webServer: process.env.BASE_URL
    ? undefined
    : {
        // Same host as `npm start`; with the default port an already running
        // `npm start` is reused instead of a second server failing on a busy port.
        command: `npx ng serve --host 127.0.0.1 --port ${PORT}`,
        url: LOCAL_URL,
        // A cold Angular 14 compile takes 1-2 minutes on a CI runner.
        timeout: 180_000,
        // Locally, reuse an `npm start` you already have running.
        reuseExistingServer: !isCI,
        stdout: 'ignore',
        stderr: 'pipe',
      },
});
