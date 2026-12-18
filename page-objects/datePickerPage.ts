import { expect } from '@playwright/test';
import { HelperBase } from './helperBase';

/** Actions on the Forms > Datepicker page. */
export class DatePickerPage extends HelperBase {
  /**
   * Picks a date relative to today in the "Common Datepicker" and asserts the
   * input shows it. Negative offsets select past dates.
   * @param daysFromToday offset in days, e.g. 17 or -1
   */
  async selectCommonDatePickerDateFromToday(daysFromToday: number) {
    const input = this.page.getByPlaceholder('Form Picker');
    await input.click();

    const target = new Date();
    target.setDate(target.getDate() + daysFromToday);
    await this.navigateCalendarTo(target);

    // ng-star-inserted cells belong to the shown month; adjacent-month cells differ.
    await this.page
      .locator('[class="day-cell ng-star-inserted"]')
      .getByText(String(target.getDate()), { exact: true })
      .click();

    const month = target.toLocaleString('en-US', { month: 'short' });
    await expect(input).toHaveValue(`${month} ${target.getDate()}, ${target.getFullYear()}`);
  }

  /** Pages the calendar forward or back until it shows the target month. */
  private async navigateCalendarTo(target: Date) {
    const header = this.page.locator('nb-calendar-view-mode');
    const expectedHeader = `${target.toLocaleString('en-US', { month: 'long' })} ${target.getFullYear()}`;

    const today = new Date();
    const monthDelta =
      (target.getFullYear() - today.getFullYear()) * 12 + (target.getMonth() - today.getMonth());
    const chevron = monthDelta >= 0 ? 'chevron-right' : 'chevron-left';
    const button = this.page.locator(`nb-calendar-pageable-navigation [data-name="${chevron}"]`);

    for (let i = 0; i < Math.abs(monthDelta); i++) {
      await button.click();
    }
    await expect(header).toContainText(expectedHeader);
  }
}
