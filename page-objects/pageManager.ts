import { Page } from '@playwright/test';
import { NavigationPage } from './navigationpage';
import { FormLayoutPage } from './formLayoutPage';
import { DatePickerPage } from './datePickerPage';

/** Single entry point to every page object, sharing one Page. */
export class PageManager {
  private readonly navigationPage: NavigationPage;
  private readonly formLayoutPage: FormLayoutPage;
  private readonly datePickerPage: DatePickerPage;

  constructor(page: Page) {
    this.navigationPage = new NavigationPage(page);
    this.formLayoutPage = new FormLayoutPage(page);
    this.datePickerPage = new DatePickerPage(page);
  }

  navigateTo() {
    return this.navigationPage;
  }

  onFormLayoutPage() {
    return this.formLayoutPage;
  }

  onDatePickerPage() {
    return this.datePickerPage;
  }
}
