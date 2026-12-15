const BasePage = require('../BaseLibrary/BasePage');
const SurveyTemplatesPageObject = require('../PageObject/SurveyTemplatesPageObject');

/**
 * Page Actions for TS_Surveys_04 (Surveys > Survey Templates).
 */
class SurveyTemplatesPageAction extends BasePage {
  /**
   * @param {import('playwright').Page} page
   */
  constructor(page) {
    super(page);
    this.po = new SurveyTemplatesPageObject(page);
  }

  /**
   * Navigate from dashboard to Surveys > Survey Templates and wait for template cards.
   */
  async openSurveyTemplates() {
    await this.po.onboardingAnchor.waitFor({ state: 'visible', timeout: 60000 });

    if (!(await this.po.surveysMenuLink.isVisible().catch(() => false))) {
      await this.po.moreMenuLink.click();
    }

    await this.po.surveysMenuLink.waitFor({ state: 'visible', timeout: 30000 });
    await this.po.surveysMenuLink.click({ noWaitAfter: true });
    await this.page.waitForURL('**/app/1/3/list**', { waitUntil: 'domcontentloaded', timeout: 60000 });

    await this.po.surveyTemplatesTab.waitFor({ state: 'visible', timeout: 45000 });
    await this.po.surveyTemplatesTab.click({ noWaitAfter: true });
    await this.page.waitForURL('**/app/survey/templates**', { waitUntil: 'domcontentloaded', timeout: 60000 });
    await this.waitForTemplatesLoaded();
  }

  /**
   * Wait for template cards and loading indicators to settle.
   * @param {number} [timeout=120000]
   */
  async waitForTemplatesLoaded(timeout = 120000) {
    await this.page.waitForFunction(
      () =>
        document.querySelectorAll('p.orangehrm-form-card-header-text').length > 0 &&
        !document.querySelector('.oxd-loading-spinner, .oxd-skeleton'),
      null,
      { timeout }
    );
    await this.po.templateTitles.first().waitFor({ state: 'visible', timeout: 30000 });
  }

  /**
   * Read all visible survey template names.
   * @returns {Promise<string[]>}
   */
  async getTemplateNames() {
    return (await this.po.templateTitles.allInnerTexts()).map((t) => t.trim()).filter(Boolean);
  }

  /**
   * Delete a template by exact title if it already exists on the page.
   * @param {string} title
   */
  async deleteTemplateIfExists(title) {
    let attempts = 0;
    while ((await this.po.templateTitles.filter({ hasText: title }).count()) > 0 && attempts < 3) {
      attempts += 1;
      const card = this.po.cardByTitle(title);
      const dotsBtn = card.locator('button.tab-dropdown-button');
      const deleteItem = card.locator('.tab-dropdown-item').filter({ hasText: /Delete/i }).first();

      await dotsBtn.click();
      await deleteItem.waitFor({ state: 'visible', timeout: 10000 });
      await deleteItem.evaluate((el) => el.click());

      await this.po.confirmDeleteButton.waitFor({ state: 'visible', timeout: 15000 });
      await this.po.confirmDeleteButton.click();
      await this.po.confirmDeleteButton.waitFor({ state: 'hidden', timeout: 15000 }).catch(() => {});
      await this.page.waitForTimeout(1200);
      await this.waitForTemplatesLoaded().catch(() => {});
    }
  }

  /**
   * Create a survey template via + Add Survey Template modal, return to Survey Templates,
   * and check that the new template is listed.
   * @param {string} templateName
   */
  async createSurveyTemplate(templateName) {
    await this.deleteTemplateIfExists(templateName);

    await this.po.addTemplateButton.waitFor({ state: 'visible', timeout: 20000 });
    await this.po.addTemplateButton.click();

    await this.po.templateNameInput.waitFor({ state: 'visible', timeout: 20000 });
    await this.po.templateNameInput.fill(templateName);
    await this.po.saveModalButton.click();

    await this.page.waitForURL(/\/app\/survey\/templates\/\d+/, { timeout: 30000 });

    // Return to Survey Templates list to check the created template
    await this.po.backArrowLink.click({ timeout: 5000 }).catch(async () => {
      await this.navigateTo('/client/#/app/survey/templates');
    });
    await this.page.waitForURL(/\/app\/survey\/templates$/, { timeout: 30000 });
    await this.waitForTemplatesLoaded();

    const names = await this.getTemplateNames();
    return names.some((n) => n.toLowerCase() === templateName.toLowerCase());
  }

  /**
   * Enter a search term in the Survey Templates Search box, trigger search,
   * and return the displayed template names.
   * @param {string} query
   * @returns {Promise<string[]>}
   */
  async searchTemplates(query) {
    await this.po.searchInput.waitFor({ state: 'visible', timeout: 20000 });
    await this.po.searchInput.click();
    await this.po.searchInput.fill(query);

    // Let the autocomplete call resolve before clicking the search icon
    await this.page.waitForFunction(
      () => {
        const opts = Array.from(document.querySelectorAll('.oxd-autocomplete-dropdown .oxd-autocomplete-option'));
        return opts.length > 0 && !opts.every((o) => /searching/i.test(o.innerText));
      },
      null,
      { timeout: 15000 }
    ).catch(() => {});

    await this.po.searchButton.click();
    await this.page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {});
    await this.page.waitForTimeout(1500);
    await this.page.waitForFunction(
      () => !document.querySelector('.oxd-loading-spinner, .oxd-skeleton'),
      null,
      { timeout: 20000 }
    ).catch(() => {});
    await this.po.templateTitles.first().waitFor({ state: 'visible', timeout: 15000 }).catch(() => {});

    return this.getTemplateNames();
  }

  /**
   * Clear the Search box and reload all templates.
   */
  async clearSearch() {
    await this.po.searchInput.click();
    await this.po.searchInput.fill('');
    await this.po.searchButton.click();
    await this.page.waitForTimeout(1000);
    await this.waitForTemplatesLoaded();
  }

  /**
   * Open + Add Survey Template, leave Name blank, click Save, and inspect validation state.
   */
  async tryCreateBlankTemplate() {
    const countBefore = await this.po.templateTitles.count();

    await this.po.addTemplateButton.waitFor({ state: 'visible', timeout: 20000 });
    await this.po.addTemplateButton.click();
    await this.po.templateNameInput.waitFor({ state: 'visible', timeout: 20000 });
    await this.po.saveModalButton.click();

    await this.po.nameErrorMessage.waitFor({ state: 'visible', timeout: 10000 });
    const errorMessage = ((await this.po.nameErrorMessage.innerText()) || '').trim();
    const modalOpen = await this.po.createModal.isVisible();
    const currentUrl = this.page.url();

    await this.po.cancelModalButton.click();
    await this.po.createModal.waitFor({ state: 'hidden', timeout: 10000 });
    const countAfter = await this.po.templateTitles.count();

    return { errorMessage, modalOpen, currentUrl, countBefore, countAfter };
  }

  /**
   * Search for a non-existent template, check 0 cards and no error page, then clear the box.
   * @param {string} missingName
   */
  async searchMissingTemplateAndClear(missingName) {
    const baselineCount = await this.po.templateTitles.count();
    const cardsDuringSearch = await this.searchTemplates(missingName);
    const searchUrl = this.page.url();

    await this.clearSearch();
    const cardsAfterClear = await this.po.templateTitles.count();

    return {
      baselineCount,
      cardsDuringSearch,
      searchUrl,
      cardsAfterClear,
    };
  }
}

module.exports = SurveyTemplatesPageAction;
