const ONBOARDING_COLUMNS = {
  NAME: 1,
  EMAIL: 2,
  CONTACT_NUMBER: 3,
  JOINED_DATE: 4,
  PREBOARDING_START_DATE: 5,
  PROGRESS: 6,
};

/**
 * Page Object for the OrangeHRM Onboarding (Preboarding New Hires) page.
 */
class OnboardingPageObject {
  /**
   * @param {import('playwright').Page} page
   */
  constructor(page) {
    this.page = page;
    this.columns = ONBOARDING_COLUMNS;
    this.onboardingMenuLink = page.locator('a[href="#/preboarding/preboardingEmployees"]').first();
    this.searchInput = page.locator('.oxd-autocomplete-search-wrapper input[data-test="autocompleteSelect"]');
    this.autocompleteOptions = page.locator('.oxd-autocomplete-dropdown .oxd-autocomplete-option');
    this.searchIconButton = page.locator('.oxd-autocomplete-search-wrapper button.oxd-icon-button');
    this.recordsHeader = page.locator('h5.orangehrm-table-header-text');
    this.tableRows = page.locator('.oxd-table-body .oxd-table-row');
  }

  /**
   * Locator for a matching autocomplete dropdown option.
   * @param {string} text
   * @returns {import('playwright').Locator}
   */
  autocompleteOption(text) {
    return this.autocompleteOptions.filter({ hasText: text }).first();
  }

  /**
   * Locator for all cells in a specific table row.
   * @param {number} [rowIndex=0]
   * @returns {import('playwright').Locator}
   */
  rowCells(rowIndex = 0) {
    return this.tableRows.nth(rowIndex).locator('.oxd-table-cell');
  }
}

module.exports = OnboardingPageObject;
