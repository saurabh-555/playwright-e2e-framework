/**
 * Prints a Markdown results table from allure-report/summary.json for the
 * GitHub Actions job summary. Usage: node allure-summary.mjs >> "$GITHUB_STEP_SUMMARY"
 * Reads PROJECT and ALLURE_URL (artifact download link) from the environment.
 */
import { readFileSync } from 'node:fs';

const { stats = {}, status = 'unknown', duration } = JSON.parse(
  readFileSync('allure-report/summary.json', 'utf8'),
);
const project = process.env.PROJECT || 'tests';
const url = process.env.ALLURE_URL;

const order = ['passed', 'failed', 'broken', 'flaky', 'skipped', 'unknown'];
const icon = { passed: '✅', failed: '❌', broken: '⚠️', flaky: '🔁', skipped: '⏭️', unknown: '❔' };
const rows = order
  .filter((key) => stats[key])
  .map((key) => `| ${icon[key]} ${key} | ${stats[key]} |`);

const lines = [
  `## Allure report: ${project}`,
  '',
  `Overall status: **${status}**, ${stats.total ?? 0} tests` +
    (duration ? ` in ${Math.round(duration / 1000)} s` : ''),
  '',
  '| Result | Count |',
  '| --- | --- |',
  ...rows,
  '',
  url
    ? `[Download the Allure report](${url}), unzip it and open \`index.html\`.`
    : 'The Allure report is attached to this run under Artifacts.',
  '',
];
console.log(lines.join('\n'));
