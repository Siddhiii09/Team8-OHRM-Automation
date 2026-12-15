const BasePage = require('../BaseLibrary/BasePage');
const OnboardingPageObject = require('../PageObject/OnboardingPageObject');

/**
 * Page Actions for the OrangeHRM Onboarding (Preboarding New Hires) page.
 */
class OnboardingPageAction extends BasePage {
  /**
   * @param {import('playwright').Page} page
   */
  constructor(page) {
    super(page);
    this.onboardingPO = new OnboardingPageObject(page);
  }

  /**
   * Navigate to the Onboarding page via the left navigation menu and wait for rows to load.
   */
  async navigateToOnboarding() {
    await this.clickElement(this.onboardingPO.onboardingMenuLink);
    await this.page.waitForURL('**/preboarding/preboardingEmployees**', { timeout: 30000 });
    await this.waitForTableReady();
  }

  /**
   * Wait for table rows and header to finish loading without skeletons.
   */
  async waitForTableReady() {
    await this.onboardingPO.recordsHeader.waitFor({ state: 'visible', timeout: 45000 });
    await this.waitForSkeletonsToClear(45000);
  }

  /**
   * Click the Search box.
   */
  async clickSearchBox() {
    await this.clickElement(this.onboardingPO.searchInput);
  }

  /**
   * Enter a search query into the Search box, wait for autocomplete results, and select a match if available.
   * @param {string} query
   * @returns {Promise<{ selected: boolean, options: string[] }>}
   */
  async enterSearchQuery(query) {
    await this.fillInput(this.onboardingPO.searchInput, query);

    await this.page.waitForFunction(
      () => {
        const opts = Array.from(document.querySelectorAll('.oxd-autocomplete-dropdown .oxd-autocomplete-option'));
        return opts.length > 0 && !opts.every((o) => /searching/i.test(o.textContent || ''));
      },
      null,
      { timeout: 30000 }
    );

    const options = (await this.onboardingPO.autocompleteOptions.allTextContents()).map((t) => t.trim());
    const hasNoResults = options.length === 0 || options.every((o) => /no results found/i.test(o));

    if (!hasNoResults) {
      const matchingOption = this.onboardingPO.autocompleteOption(query);
      if ((await matchingOption.count()) > 0) {
        await matchingOption.click();
        return { selected: true, options };
      }
    }

    return { selected: false, options };
  }

  /**
   * Enter a name into the Search box and select the matching autocomplete suggestion.
   * @param {string} name
   * @returns {Promise<boolean>}
   */
  async enterSearchName(name) {
    const { selected } = await this.enterSearchQuery(name);
    return selected;
  }

  /**
   * Click the search icon (or press Enter) and wait for results to load.
   * @param {{ useEnter?: boolean, previousHeaderText?: string }} [options]
   */
  async submitSearch({ useEnter = false, previousHeaderText = '' } = {}) {
    if (useEnter) {
      await this.onboardingPO.searchInput.press('Enter');
    } else {
      await this.clickElement(this.onboardingPO.searchIconButton);
    }

    if (previousHeaderText) {
      await this.page
        .waitForFunction(
          (prev) => {
            const h5 = document.querySelector('h5.orangehrm-table-header-text');
            return h5 && h5.textContent.trim() !== prev && document.querySelectorAll('.oxd-skeleton').length === 0;
          },
          previousHeaderText,
          { timeout: 15000 }
        )
        .catch(() => {});
    }

    await this.waitForTableReady();
  }

  /**
   * Read the header text and parse the numeric records count.
   * @returns {Promise<{ headerText: string, count: number }>}
   */
  async getRecordsCountInfo() {
    await this.waitForTableReady();
    const headerText = (await this.onboardingPO.recordsHeader.textContent())?.trim() || '';
    const match = headerText.match(/\((\d+)\)/);
    const count = match ? Number(match[1]) : 0;
    return { headerText, count };
  }

  /**
   * Get visible table row count and normalized row text values.
   * @returns {Promise<{ rowCount: number, rows: string[] }>}
   */
  async getListDetails() {
    await this.waitForTableReady();
    const rawRows = await this.onboardingPO.tableRows.allTextContents();
    const rows = rawRows.map((text) => text.replace(/\s+/g, ' ').trim());
    return { rowCount: rows.length, rows };
  }

  /**
   * Read Name, Email, Contact Number, and Joined Date from a table row.
   * @param {number} [rowIndex=0]
   * @returns {Promise<{ name: string, email: string, contactNumber: string, joinedDate: string }>}
   */
  async getRowDetails(rowIndex = 0) {
    await this.waitForTableReady();
    const cells = this.onboardingPO.rowCells(rowIndex);
    const { NAME, EMAIL, CONTACT_NUMBER, JOINED_DATE } = this.onboardingPO.columns;

    const readCell = async (index) => ((await cells.nth(index).innerText()) || '').trim();

    return {
      name: await readCell(NAME),
      email: await readCell(EMAIL),
      contactNumber: await readCell(CONTACT_NUMBER),
      joinedDate: await readCell(JOINED_DATE),
    };
  }

  /**
   * Clear the Search box and reset the list via the search icon.
   * @param {string} [previousHeaderText='']
   */
  async clearSearchAndReset(previousHeaderText = '') {
    await this.clearInput(this.onboardingPO.searchInput);
    await this.submitSearch({ useEnter: false, previousHeaderText });
  }
}

module.exports = OnboardingPageAction;
