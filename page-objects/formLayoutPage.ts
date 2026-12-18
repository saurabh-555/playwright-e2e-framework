import { HelperBase } from './helperBase';

/** Actions on the Forms > Form Layouts page. */
export class FormLayoutPage extends HelperBase {
  /**
   * Fills and submits the "Using the Grid" form.
   * @param email email address
   * @param password password
   * @param optionText radio label to select, e.g. "Option 2"
   */
  async submitUsingTheGridFormWithCredentialsAndSelectOptions(email: string, password: string, optionText: string) {
    const form = this.page.locator('nb-card', { hasText: 'Using the Grid' });
    await form.getByRole('textbox', { name: 'Email' }).fill(email);
    await form.getByRole('textbox', { name: 'Password' }).fill(password);
    // Nebular hides the native <input> behind a styled span, so force is required.
    await form.getByRole('radio', { name: optionText }).check({ force: true });
    await form.getByRole('button').click();
  }

  /**
   * Fills and submits the "Inline form".
   * @param name full name
   * @param email email address
   * @param rememberMe ticks the "Remember me" checkbox when true
   */
  async submitInlineFormWithNameEmailAndCheckbox(name: string, email: string, rememberMe: boolean) {
    const form = this.page.locator('nb-card', { hasText: 'Inline form' });
    await form.getByRole('textbox', { name: 'Jane Doe' }).fill(name);
    await form.getByRole('textbox', { name: 'Email' }).fill(email);
    if (rememberMe) {
      await form.getByRole('checkbox').check({ force: true });
    }
    await form.getByRole('button').click();
  }
}
