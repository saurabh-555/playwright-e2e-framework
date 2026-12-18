# Playwright E2E Framework

End-to-end test framework built with Playwright Test and TypeScript: page objects, custom fixtures,
cross-browser and mobile projects, Allure and Argos reporting, and a GitHub Actions pipeline.

The system under test is the ngx-admin Angular 14 dashboard by Akveo, which lives in `src/`.
The framework started from Artem Bondar's Playwright course and has since been restructured and extended.

## Requirements

| Tool | Version | Why |
| --- | --- | --- |
| Node.js | 20 or newer (CI uses 22) | `@playwright/test` 1.58 and `@faker-js/faker` 10 require Node >= 20 |
| npm | 10 or newer | ships with Node 20+ |
| Playwright | 1.58.0, pinned exactly | must match the `mcr.microsoft.com/playwright:v1.58.0-jammy` Docker image and the cached browsers |

## Setup

```bash
npm ci --force
npx playwright install chromium firefox webkit
```

`--force` is required. `package-lock.json` was generated with it, and it keeps peer dependencies such as
`webpack` that the Angular 14 builder needs. `--legacy-peer-deps` omits them and `ng serve` then fails
with `Cannot find module 'webpack'`.

## Running tests

`npx playwright test` works on its own: the config starts the Angular dev server, waits for it, runs every
project and stops the server afterwards.

| Command | What it runs |
| --- | --- |
| `npx playwright test` / `npm test` | all projects: chromium, firefox, mobile, external |
| `npm run test:chromium` | the main suite in Chromium (what CI runs) |
| `npm run test:firefox` | the main suite in Firefox |
| `npm run test:mobile` | `testMobile.spec.ts` on an iPhone 15 profile |
| `npm run test:external` | specs that hit third-party demo sites |
| `npm run test:smoke` | tests tagged `@smoke`, Chromium only |
| `npm run test:ui` | Playwright UI mode for debugging |
| `npm run test:update-snapshots` | regenerate `toHaveScreenshot` baselines |
| `npm run test:prod` | Chromium suite against a deployed app; needs `BASE_URL` |
| `npm run report` | open the last Playwright HTML report |

Run one file or one test:

```bash
npx playwright test uiComponent.spec.ts --project=chromium
npx playwright test -g "web tables"
```

### Tags

| Tag | Meaning |
| --- | --- |
| `@smoke` | fast checks for a quick signal |
| `@regression` | longer data-driven flows |
| `@visual` | screenshot comparisons (local baselines or Argos) |

Filter with `--grep @smoke` or exclude with `--grep-invert @visual`.

## Dev server, host and port

The app is served at `http://127.0.0.1:4200`, not `http://localhost:4200`.

On Node 17 and later, `localhost` can resolve to IPv6 `::1` while `ng serve` listens on IPv4, or the reverse.
Playwright's readiness check and `page.goto` then hit the wrong address and the run hangs or fails with
`ECONNREFUSED`. Using the IPv4 literal on both sides removes that ambiguity.

- `npm start` serves on `127.0.0.1:4200`.
- Locally, if `npm start` is already running, Playwright reuses that server instead of starting a second one.
- On CI, Playwright always starts its own server.

### Port 4200 already in use

`ng serve` exits with `Port 4200 is already in use` when another process holds the port, typically a
dev server left over from an earlier run. Either stop it or use another port:

```bash
# find what holds the port (Windows PowerShell)
Get-NetTCPConnection -LocalPort 4200 -State Listen | Select-Object OwningProcess
# then stop that process ID
Stop-Process -Id <pid>

# or run on another port
PORT=4300 npx playwright test           # bash
$env:PORT=4300; npx playwright test     # PowerShell
```

`PORT` changes both the dev server port and the `baseURL` the tests use.

### Testing a deployed environment

```bash
BASE_URL=https://<env-host>/ npm run test:prod
```

With `BASE_URL` set, no local dev server is started.

## Project structure

```
Tests/                          spec files (testDir)
  *.spec.ts-snapshots/          toHaveScreenshot baselines, per browser and OS
page-objects/
  fixtures.ts                   project `test` with the `pageManager` fixture
  pageManager.ts                single entry point to all page objects
  navigationpage.ts             sidebar navigation, waits for each route
  formLayoutPage.ts             Forms > Form Layouts actions
  datePickerPage.ts             Forms > Datepicker, past and future dates
  helperBase.ts                 shared base class
playwright.config.ts            main config
playwright-prod.config.ts       config for a deployed BASE_URL
.github/workflows/playwright.yml CI pipeline
```

### Writing a test

Import `test` and `expect` from the fixtures file. The `pageManager` fixture opens the app before the test body runs:

```ts
import { test, expect } from '../page-objects/fixtures';

test('submits the inline form', async ({ page, pageManager }) => {
  await pageManager.navigateTo().navigateToFormsPage();
  await pageManager.onFormLayoutPage().submitInlineFormWithNameEmailAndCheckbox('Jane Doe', 'jane@test.com', true);
  await expect(page.locator('nb-card', { hasText: 'Inline form' })).toBeVisible();
});
```

Conventions:

- Prefer user-facing locators: `getByRole`, `getByLabel`, `getByPlaceholder`, `getByText`.
- Use web-first assertions (`await expect(locator).toHaveText(...)`). They retry until the expect timeout.
- Do not use `page.waitForTimeout`. Wait on a URL, an element state or a network response instead.
- Use `@faker-js/faker` or obviously fake values (`user@test.com`) for test data. Never use real personal data.
- Do not commit `test.only`. CI fails the run when it finds one (`forbidOnly`).

## Configuration summary

| Setting | Local | CI |
| --- | --- | --- |
| Parallelism | `fullyParallel`, workers = half the CPU cores | `fullyParallel`, 2 workers |
| Retries | 0 | 2 |
| Test timeout | 60 s (90 s for the external project) | same |
| Expect / action / navigation timeout | 10 s / 15 s / 60 s | same |
| Trace | on first retry | on first retry |
| Screenshot / video | kept on failure | kept on failure |
| Reporters | list, HTML, Allure | GitHub annotations, dot, HTML, JUnit, Argos, Allure |
| Local screenshot assertions | checked | skipped (`ignoreSnapshots`), Argos covers visual review |

## Reports

### Playwright HTML report

Written to `playwright-report/`. Open it with `npm run report`.

### Allure report

Every run writes raw results to `allure-results/` through `allure-playwright`. The report is built with the
Allure 3 CLI, which runs on Node and needs no Java:

```bash
npm run allure:generate   # allure-results/ -> allure-report/
npm run allure:open       # serve allure-report/ in the browser
npm run allure:clean      # delete both folders
```

Passing `--reporter=<name>` on the command line replaces every reporter in the config, Allure included,
so no Allure results are written for that run.

`allure-results/` accumulates across runs until it is cleaned. Run `npm run allure:clean` before a run
when the report should cover that run only.

### Argos visual testing

`UsePOM.spec.ts` captures full-page screenshots with `argosScreenshot`. On CI, the Argos reporter uploads
them when the `ARGOS_TOKEN` repository secret is set. Locally they are saved to `screenshots/`, which is gitignored.

### Screenshot baselines

The committed `toHaveScreenshot` baselines are for Windows (`*-win32.png`). Font rendering differs between
operating systems, so CI on Linux skips these assertions. To create Linux baselines, run inside the
Playwright Docker image:

```bash
docker run --rm -v "$(pwd)":/work -w /work mcr.microsoft.com/playwright:v1.58.0-jammy \
  bash -c "npm ci --force && npx playwright test --project=chromium --grep @visual --update-snapshots"
```

## CI

`.github/workflows/playwright.yml` runs on pushes and pull requests to `main`/`master`, and on manual dispatch.

1. Ubuntu 24.04 runner, pinned because Playwright 1.58 has no browser builds for newer Ubuntu releases.
   Update it together with `@playwright/test`.
2. Node 22 with the npm cache.
3. `npm ci --force`.
4. Installs only the browser the selected project needs, with its system packages.
5. Runs the tests. Pushes and pull requests run `npx playwright test --project=chromium`.
6. Uploads the Playwright HTML report and the Allure report (kept 14 days), plus `test-results/` with
   traces and videos when the run fails (kept 7 days). Artifact names end with the project, e.g.
   `allure-report-firefox`.

A newer push to the same branch cancels the run in progress. The job has read-only repository permissions
and a 45-minute timeout.

Secrets: `ARGOS_TOKEN` (optional). Without it, the Argos upload is skipped and the run still passes.

### Running a chosen set of tests on CI

Open **Actions > Playwright Tests > Run workflow**, pick the branch and fill in:

| Input | Values | Example |
| --- | --- | --- |
| `project` | `chromium` (default), `firefox`, `mobile`, `external`, `all` | `firefox` |
| `grep` | a tag or part of a test title; empty runs everything | `@smoke`, `web tables` |
| `spec` | one spec file name; empty runs every file | `uiComponent.spec.ts` |

The step log prints the exact command, e.g. `npx playwright test --project=firefox --grep @smoke`.
`mobile` installs WebKit (iPhone 15 profile) and `all` installs Chromium, Firefox and WebKit.

## Troubleshooting

| Symptom | Cause and fix |
| --- | --- |
| `Cannot find module 'webpack'` from `ng serve` | dependencies installed without `--force`; run `npm ci --force` |
| `Executable doesn't exist ... chromium_headless_shell-NNNN` | browsers do not match the Playwright version; run `npx playwright install` |
| `Port 4200 is already in use` | see [Port 4200 already in use](#port-4200-already-in-use) |
| `page.goto: Timeout` on the first tests | `ng serve` was still compiling; rerun, or start `npm start` first so it is reused |
| Snapshot mismatch on another OS | baselines are per OS; see [Screenshot baselines](#screenshot-baselines) |
| CI: `Playwright does not support chromium on ubuntuNN.NN-x64` | the runner OS is newer than this Playwright version; keep `runs-on` pinned, or upgrade `@playwright/test` and then the runner |

## Licence

The test framework (`Tests/`, `page-objects/`, Playwright configs, CI workflow and this README) is
all rights reserved; no licence is granted.

The Angular application in `src/` is ngx-admin by Akveo, used under the MIT License. Its copyright
notice is in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). npm dependencies keep their own licences.
