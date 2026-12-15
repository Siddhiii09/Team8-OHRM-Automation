/**
 * Page Object for TS_Surveys_04 (Surveys > Survey Templates).
 */
class SurveyTemplatesPageObject {
  /**
   * @param {import('playwright').Page} page
   */
  constructor(page) {
    this.page = page;
    this.onboardingAnchor = page.locator('a[href="#/preboarding/preboardingEmployees"]').first();
    this.moreMenuLink = page.locator('a').filter({ hasText: /More/i }).first();
    this.surveysMenuLink = page.locator('a[href="#/app/1/3/list"]').first();
    this.surveyTemplatesTab = page.locator('a[href="#/app/survey/templates"]:visible').first();

    this.addTemplateButton = page.locator('button:has-text("Add Survey Template")').first();
    this.createModal = page.locator('.oxd-dialog-sheet').first();
    this.templateNameInput = page.locator('#create_form_name');
    this.nameErrorMessage = page.locator('.oxd-dialog-sheet .oxd-input-field-error-message').first();
    this.saveModalButton = page.locator('.oxd-dialog-sheet button[type="submit"]').first();
    this.cancelModalButton = page.locator('.oxd-dialog-sheet button').filter({ hasText: /Cancel/i }).first();
    this.backArrowLink = page.locator('a[href="#/app/survey/templates"]:visible, a:has(i:has-text("arrow_back"))').first();

    this.searchInput = page.locator('input[data-test="autocompleteSelect"]').first();
    this.searchButton = page.locator('.oxd-autocomplete-search-wrapper button').first();
    this.templateTitles = page.locator('p.orangehrm-form-card-header-text');
    this.confirmDeleteButton = page.locator('.oxd-dialog-sheet button').filter({ hasText: /Yes, Delete/i }).first();
  }

  /**
   * Locate a template card container by its title text.
   * @param {string} title
   */
  cardByTitle(title) {
    return this.templateTitles
      .filter({ hasText: title })
      .first()
      .locator('xpath=ancestor::div[.//button[contains(@class,"tab-dropdown-button")]][1]');
  }
}

module.exports = SurveyTemplatesPageObject;
