class AddVacancyPageObject {
  /**
   * @param {import('playwright').Page} page
   */
  constructor(page) {
    this.page = page;
    this.recruitmentMenu = page.locator('#menu_item_193').first();
    this.vacanciesTab = page.locator('a.top-level-menu-item', { hasText: 'Vacancies' });
    this.addVacancyButton = page.locator('.vacancy-list-container button[tooltip="Add Vacancy"]');
    this.vacancyRows = page.locator('.vacancy-list-container .oxd-table-card');
    this.skeletonLoader = page.locator('.vacancy-list-container .oxd-skeleton');
    this.searchInput = page.locator('.vacancy-list-container .oxd-autocomplete-search-wrapper input[placeholder="Search"]');
    this.searchButton = page.locator('.vacancy-list-container .oxd-autocomplete-search-wrapper button.oxd-icon-button');
    this.vacancyRow = (vacancyName) =>
      page.locator('.vacancy-list-container .oxd-table-card', { hasText: vacancyName }).first();

    this.formSpinner = page.locator('.oxd-loading-spinner');
    this.vacancyNameInput = page.locator('input[id*="vacancyName"]');
    this.dropdownTrigger = (labelText) =>
      page
        .locator('.oxd-input-group', { has: page.locator('label', { hasText: new RegExp(`^${labelText}$`) }) })
        .locator('.oxd-select-text');
    this.dropdownOption = (labelText, optionText) =>
      page
        .locator('.oxd-input-group', { has: page.locator('label', { hasText: new RegExp(`^${labelText}$`) }) })
        .locator('.oxd-select-dropdown [role="option"]')
        .getByText(optionText, { exact: true })
        .first();
    this.hiringManagerInput = page.locator('input[id*="hiringManager"]');
    this.autocompleteOption = (text) =>
      page.locator('.oxd-autocomplete-dropdown .oxd-autocomplete-option', { hasText: text }).first();
    this.positionsInput = page.locator('input[id*="numberOfPositions"]');
    this.saveAndContinueButton = page.locator('button[type="submit"]', { hasText: 'Save and Continue' });
    this.workflowHeading = page.locator('.oxd-text, h4, h5, h6, a, button', { hasText: 'Workflow' }).first();
    this.rowCheckbox = (vacancyName) =>
      this.vacancyRow(vacancyName).locator('.checkbox-cell .oxd-checkbox-input');
    this.deleteSelectedButton = page.locator('.vacancy-list-container button', { hasText: 'Delete Selected' });
    this.confirmDeleteButton = page.locator('.oxd-dialog-sheet button', { hasText: 'Yes, Delete' });
  }
}

module.exports = AddVacancyPageObject;
