const BasePage = require('../BaseLibrary/BasePage');
const SurveyCampaignsPageObject = require('../PageObject/SurveyCampaignsPageObject');

const COLUMN_FIELD_MAP = {
  'Campaign Name': 'campaignName',
  'Due Date': 'dueDate',
  Anonymity: 'anonymity',
  Status: 'status',
};

/**
 * Page Actions for TS_Surveys_02 (Surveys > Survey Campaigns).
 */
class SurveyCampaignsPageAction extends BasePage {
  /**
   * @param {import('playwright').Page} page
   */
  constructor(page) {
    super(page);
    this.po = new SurveyCampaignsPageObject(page);
  }

  /**
   * Navigate from dashboard to Surveys > Survey Campaigns and wait for table rows.
   */
  async openSurveyCampaigns() {
    await this.po.onboardingAnchor.waitFor({ state: 'visible', timeout: 60000 });

    if (!(await this.po.surveysMenuLink.isVisible().catch(() => false))) {
      await this.po.moreMenuLink.click();
    }

    await this.po.surveysMenuLink.waitFor({ state: 'visible', timeout: 30000 });
    await this.po.surveysMenuLink.click();
    await this.page.waitForURL('**/app/1/3/list**', { waitUntil: 'domcontentloaded', timeout: 45000 });

    try {
      await this.waitForTableDataLoaded(35000);
    } catch {
      await this.page.reload({ waitUntil: 'domcontentloaded', timeout: 45000 });
      await this.waitForTableDataLoaded(45000);
    }
  }

  /**
   * Wait until skeletons/spinners disappear and at least one campaign row is populated.
   * @param {number} [timeout=45000]
   */
  async waitForTableDataLoaded(timeout = 45000) {
    await this.waitForSkeletonsToClear(timeout).catch(() => {});
    await this.page.waitForFunction(
      () => {
        const spinner = document.querySelector('.oxd-loading-spinner');
        const rows = Array.from(document.querySelectorAll('.oxd-table-body .oxd-table-row'));
        const hasCampaignRow = rows.some((row) => {
          const cells = row.querySelectorAll('.oxd-table-cell');
          return cells.length >= 8 && (cells[1]?.innerText || '').trim().length > 0;
        });
        return !spinner && hasCampaignRow;
      },
      null,
      { timeout }
    );
  }

  /**
   * Read all campaign rows currently displayed in the Survey Campaigns table.
   * @returns {Promise<Array<{
   *   campaignName: string,
   *   description: string,
   *   template: string,
   *   dueDate: string,
   *   anonymity: string,
   *   status: string,
   *   locations: string
   * }>>}
   */
  async getAllCampaignRows() {
    const rawRows = await this.po.tableRows.evaluateAll((rows) =>
      rows.map((row) =>
        Array.from(row.querySelectorAll('.oxd-table-cell')).map((cell) => cell.innerText.trim())
      )
    );

    return rawRows
      .filter((cells) => cells.length >= 8 && cells[1])
      .map((cells) => ({
        campaignName: cells[1],
        description: cells[2],
        template: cells[3],
        dueDate: cells[4],
        anonymity: cells[5],
        status: cells[6],
        locations: cells[7],
      }));
  }

  /**
   * Find a specific campaign row by its exact Campaign Name.
   * @param {string} campaignName
   */
  async findCampaignDetails(campaignName) {
    const rows = await this.getAllCampaignRows();
    const target = campaignName.trim().toLowerCase();
    return rows.find((row) => row.campaignName.trim().toLowerCase() === target) || null;
  }

  /**
   * Click the sort icon for a column, select Ascending/Descending, and return the sorted rows.
   * @param {string} columnName
   * @param {string} order
   */
  async sortByColumn(columnName, order) {
    const sortIcon = this.po.sortIcon(columnName);
    const option = this.po.sortOption(columnName, order);

    await sortIcon.waitFor({ state: 'visible', timeout: 20000 });
    await sortIcon.click();

    try {
      await option.waitFor({ state: 'visible', timeout: 5000 });
    } catch {
      await sortIcon.click();
      await option.waitFor({ state: 'visible', timeout: 10000 });
    }

    await option.click();
    await this.waitForTableDataLoaded(30000);
    await this.page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {});
    await this.page.waitForTimeout(800);

    return this.getAllCampaignRows();
  }

  /**
   * Check whether a list of sorted campaign rows is ordered correctly by column and direction
   * and preserves all baseline records without loss or duplication.
   * @param {Array<Record<string, string>>} rows
   * @param {string[]} baselineNames
   * @param {string} columnName
   * @param {string} order
   */
  verifySortedRows(rows, baselineNames, columnName, order) {
    const field = COLUMN_FIELD_MAP[columnName];
    if (!field) {
      throw new Error(`Unknown sortable column: ${columnName}`);
    }

    const currentNames = rows.map((r) => r.campaignName);
    const sameCount = currentNames.length === baselineNames.length;
    const noDuplicates = new Set(currentNames).size === baselineNames.length;
    const allPresent = baselineNames.every((name) => currentNames.includes(name));

    const values = rows.map((r) => r[field]);
    const isAscending = order.toLowerCase() === 'ascending';

    let ordered = true;
    for (let i = 1; i < values.length; i++) {
      const cmp = compareColumnValues(values[i - 1], values[i], columnName);
      if ((isAscending && cmp > 0) || (!isAscending && cmp < 0)) {
        ordered = false;
        break;
      }
    }

    return {
      sameCount,
      noDuplicates,
      allPresent,
      ordered,
      values,
      currentNames,
    };
  }

  /**
   * Pick the target test campaign if present, otherwise use the non-destructive fallback campaign.
   * @param {string} preferredName
   * @param {string} fallbackName
   */
  async resolveTargetCampaign(preferredName, fallbackName) {
    const preferred = await this.findCampaignDetails(preferredName);
    if (preferred) {
      return preferred.campaignName;
    }
    const fallback = await this.findCampaignDetails(fallbackName);
    return fallback ? fallback.campaignName : preferredName;
  }

  /**
   * Tick a campaign checkbox, click Delete Selected, cancel the confirmation popup,
   * and check that the campaign stays in the list.
   * @param {string} campaignName
   * @param {string} [cancelLabel='No, Cancel']
   */
  async cancelDeleteCampaign(campaignName, cancelLabel = 'No, Cancel') {
    const checkbox = this.po.rowCheckbox(campaignName);
    await checkbox.waitFor({ state: 'visible', timeout: 15000 });
    await checkbox.click();

    await this.po.deleteSelectedButton.waitFor({ state: 'visible', timeout: 15000 });
    await this.po.deleteSelectedButton.click();

    await this.po.confirmDialog.waitFor({ state: 'visible', timeout: 15000 });
    const dialogText = ((await this.po.confirmDialog.innerText()) || '').trim();

    await this.po.confirmCancelButton(cancelLabel).click();
    await this.po.confirmDialog.waitFor({ state: 'hidden', timeout: 15000 });

    const stillPresent = (await this.findCampaignDetails(campaignName)) !== null;
    return { campaignName, dialogText, stillPresent };
  }

  /**
   * Log out from Survey Campaigns, try reopening the saved URL and using the browser Back button.
   * @param {string} [expectedUrl]
   */
  async logoutAndVerifyProtectedUrl(expectedUrl) {
    const campaignsUrl = expectedUrl || this.page.url();

    await this.po.logoutLink.waitFor({ state: 'visible', timeout: 15000 });
    await this.po.logoutLink.click();
    await this.page.waitForURL('**/auth/**', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await this.po.loginUsernameInput.waitFor({ state: 'visible', timeout: 30000 });

    // Paste the copied Survey Campaigns URL after logout
    await this.navigateTo(campaignsUrl);
    await this.po.loginUsernameInput.waitFor({ state: 'visible', timeout: 30000 });
    const urlAfterPaste = this.page.url();
    const loginVisibleAfterPaste = await this.po.loginUsernameInput.isVisible();
    const surveyRowsAfterPaste = await this.po.tableRows.count();

    // Try the browser Back button
    await this.page.goBack({ waitUntil: 'domcontentloaded', timeout: 15000 }).catch(() => {});
    await this.page.waitForTimeout(1500);
    const urlAfterBack = this.page.url();
    const loginVisibleAfterBack = await this.po.loginUsernameInput.isVisible();
    const surveyRowsAfterBack = await this.po.tableRows.count();

    return {
      urlAfterPaste,
      loginVisibleAfterPaste,
      surveyRowsAfterPaste,
      urlAfterBack,
      loginVisibleAfterBack,
      surveyRowsAfterBack,
    };
  }
}

function compareColumnValues(a, b, columnName) {
  if (columnName === 'Due Date') {
    return Date.parse(a) - Date.parse(b);
  }
  const left = a.toLowerCase();
  const right = b.toLowerCase();
  if (left < right) return -1;
  if (left > right) return 1;
  return 0;
}

module.exports = SurveyCampaignsPageAction;
