/**
 * Allure 3 report config, read automatically by `allure generate`.
 * singleFile bundles the whole report into one index.html, so the CI artifact
 * opens with a double-click instead of needing a local web server.
 */
export default {
  name: 'Playwright E2E Framework',
  output: './allure-report',
  plugins: {
    awesome: {
      options: {
        reportName: 'Playwright E2E Framework',
        singleFile: true,
        theme: 'auto',
        groupBy: ['parentSuite', 'suite', 'subSuite'],
      },
    },
  },
};
