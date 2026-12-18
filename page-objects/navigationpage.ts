import { expect } from '@playwright/test';
import { HelperBase } from './helperBase';

/**
 * Sidebar navigation. Each method waits for the target route, so the
 * next step never acts on the page being left.
 */
export class NavigationPage extends HelperBase {
  async navigateToFormsPage() {
    await this.openMenuItem('Forms', 'Form Layouts', /\/pages\/forms\/layouts/);
  }

  async navigateToDatePickerPage() {
    await this.openMenuItem('Forms', 'Datepicker', /\/pages\/forms\/datepicker/);
  }

  async navigateToSmartTablePage() {
    await this.openMenuItem('Tables & Data', 'Smart Table', /\/pages\/tables\/smart-table/);
  }

  async navigateToToastrPage() {
    await this.openMenuItem('Modal & Overlays', 'Toastr', /\/pages\/modal-overlays\/toastr/);
  }

  async navigateToTooltipPage() {
    await this.openMenuItem('Modal & Overlays', 'Tooltip', /\/pages\/modal-overlays\/tooltip/);
  }

  private async openMenuItem(group: string, item: string, expectedUrl: RegExp) {
    await this.expandGroup(group);
    await this.page.getByTitle(item, { exact: true }).click();
    await expect(this.page).toHaveURL(expectedUrl);
  }

  /** Expands a sidebar group only when collapsed: clicking an open group closes it. */
  private async expandGroup(groupTitle: string) {
    const group = this.page.getByTitle(groupTitle, { exact: true });
    if ((await group.getAttribute('aria-expanded')) === 'false') {
      await group.click();
    }
  }
}
