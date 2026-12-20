import { execSync, spawn } from 'node:child_process';
import { existsSync, readdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import type { FullResult, Reporter } from '@playwright/test/reporter';

const RESULTS_DIR = 'allure-results';
const REPORT_FILE = path.resolve('allure-report', 'index.html');

/**
 * Local-only reporter: builds the Allure report when a run ends and opens it
 * in the default browser. Listed after allure-playwright in the config so the
 * raw results are complete before generation starts.
 *
 * Skipped on CI (the workflow uploads the report instead), when no test ran
 * (e.g. --list), and when ALLURE_OPEN=0 is set.
 */
class OpenAllureReport implements Reporter {
  private testsRun = 0;

  /** Clears the previous run's results so the report covers this run only. */
  onBegin() {
    if (!existsSync(RESULTS_DIR)) return;
    for (const entry of readdirSync(RESULTS_DIR)) {
      rmSync(path.join(RESULTS_DIR, entry), { recursive: true, force: true });
    }
  }

  onTestEnd() {
    this.testsRun++;
  }

  async onEnd(_result: FullResult) {
    if (process.env.CI || process.env.ALLURE_OPEN === '0' || this.testsRun === 0) return;

    try {
      // allurerc.mjs sets the single-file output in allure-report/index.html.
      execSync('npx allure generate allure-results', { stdio: 'ignore' });
    } catch (error) {
      console.warn(`Allure report generation failed: ${(error as Error).message}`);
      return;
    }
    if (!existsSync(REPORT_FILE)) return;

    console.log(`\nAllure report: ${REPORT_FILE}`);
    openInBrowser(REPORT_FILE);
  }

  printsToStdio() {
    return false;
  }
}

/** Opens a file with the OS default handler without blocking the test process. */
function openInBrowser(file: string) {
  const [command, args] =
    process.platform === 'win32'
      ? // The empty argument is start's window title; Node quotes it as "".
        ['cmd', ['/c', 'start', '', file]]
      : process.platform === 'darwin'
        ? ['open', [file]]
        : ['xdg-open', [file]];
  spawn(command, args, { detached: true, stdio: 'ignore' }).unref();
}

export default OpenAllureReport;
