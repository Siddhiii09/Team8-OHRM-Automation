const fs = require('node:fs');
const BasePage = require('../BaseLibrary/BasePage');
const SurveyReportsPageObject = require('../PageObject/SurveyReportsPageObject');
const { readFirstExcelSheet } = require('../BaseLibrary/excelReader');

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Page Actions for TS_Surveys_03 (Survey Detailed & Summary Reports).
 */
class SurveyReportsPageAction extends BasePage {
  /**
   * @param {import('playwright').Page} page
   */
  constructor(page) {
    super(page);
    this.po = new SurveyReportsPageObject(page);
  }

  /**
   * Navigate from dashboard to Surveys > Survey Campaigns and wait for campaign rows.
   */
  async openSurveyCampaigns() {
    await this.po.onboardingAnchor.waitFor({ state: 'visible', timeout: 60000 });

    if (!(await this.po.surveysMenuLink.isVisible().catch(() => false))) {
      await this.po.moreMenuLink.click();
    }

    await this.po.surveysMenuLink.waitFor({ state: 'visible', timeout: 30000 });
    await this.po.surveysMenuLink.click();
    await this.page.waitForURL('**/app/1/3/list**', { waitUntil: 'domcontentloaded', timeout: 45000 });
    await this.waitForCampaignListReady();
  }

  /**
   * Wait for Survey Campaigns table rows to finish loading.
   */
  async waitForCampaignListReady() {
    try {
      await this.waitForCampaignRows(35000);
    } catch {
      await this.page.reload({ waitUntil: 'domcontentloaded', timeout: 45000 });
      await this.waitForCampaignRows(45000);
    }
  }

  async waitForCampaignRows(timeout = 45000) {
    await this.waitForSkeletonsToClear(timeout).catch(() => {});
    await this.page.waitForFunction(
      () => {
        const spinner = document.querySelector('.oxd-loading-spinner');
        const rows = Array.from(document.querySelectorAll('.oxd-table-body .oxd-table-row'));
        const hasRow = rows.some((row) => {
          const cells = row.querySelectorAll('.oxd-table-cell');
          return cells.length >= 8 && (cells[1]?.innerText || '').trim().length > 0;
        });
        return !spinner && hasRow;
      },
      null,
      { timeout }
    );
  }

  /**
   * Wait until the report page finishes loading its heading and filters.
   * @param {string} [expectedHeading]
   */
  async waitForReportReady(expectedHeading = '') {
    await this.page.waitForFunction(
      (heading) => {
        const txt = document.body.innerText || '';
        const loaded = txt.includes('Generate') && !txt.includes('\nLoading');
        if (!loaded) return false;
        return heading ? txt.includes(heading) : true;
      },
      expectedHeading,
      { timeout: 45000 }
    );
    await this.page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {});
  }

  /**
   * Open Detailed or Summary Report from a campaign row and check heading and tab name.
   * @param {string} campaignName
   * @param {string} tooltipText
   * @param {string} reportType
   */
  async openCampaignReportAndVerify(campaignName, tooltipText, reportType) {
    const icon = this.po.reportIcon(campaignName, tooltipText);
    await icon.waitFor({ state: 'visible', timeout: 20000 });
    await icon.click();

    const expectedTitle = `${campaignName} - ${reportType}`;
    await this.waitForReportReady(expectedTitle);

    const bodyText = await this.page.locator('body').innerText();
    const tabText = ((await this.po.activeTab.innerText()) || '').trim();

    return {
      expectedTitle,
      hasExpectedTitle: bodyText.includes(expectedTitle),
      tabText,
    };
  }

  /**
   * Click the top Survey Campaigns back arrow to return to the campaign list.
   */
  async goBackToCampaigns() {
    await this.po.backToCampaignsButton.waitFor({ state: 'visible', timeout: 20000 });
    await this.po.backToCampaignsButton.click();
    await this.page.waitForURL('**/app/1/3/list**', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await this.waitForCampaignListReady();
  }

  /**
   * Open the Detailed Survey Report for a campaign and wait until ready.
   * @param {string} campaignName
   */
  async openDetailedReport(campaignName) {
    const icon = this.po.reportIcon(campaignName, 'Detailed Report');
    await icon.waitFor({ state: 'visible', timeout: 20000 });
    await icon.click();
    await this.waitForReportReady(`${campaignName} - Detailed Survey Report`);
  }

  /**
   * Type a filter value in Location, Job Title, or Employment Status, select suggestion,
   * click Generate, read results, then clear the chip for the next row.
   * @param {string} filterName
   * @param {string} value
   */
  async applyMultiselectFilterAndGenerate(filterName, value) {
    const box = this.po.filterBox(filterName);
    const input = box.locator('input');
    await input.waitFor({ state: 'visible', timeout: 20000 });
    await input.click();
    await input.fill(value);

    const suggestion = box
      .locator('ul.dropdown-menu li a')
      .filter({ hasText: new RegExp(`^\\s*${escapeRegExp(value)}\\s*$`, 'i') })
      .first();
    await suggestion.waitFor({ state: 'visible', timeout: 15000 });
    const suggestionText = ((await suggestion.innerText()) || '').trim();
    await suggestion.click();

    const selectedChip = box.locator('.multiselect-selected-item p.choice-text').first();
    await selectedChip.waitFor({ state: 'visible', timeout: 10000 });

    await this.po.generateButton.click();
    await this.page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
    await this.page.waitForFunction(
      () => !(document.body.innerText || '').includes('\nLoading'),
      null,
      { timeout: 30000 }
    );
    await this.page.waitForTimeout(1000);

    const bodyText = await this.page.locator('body').innerText();
    const recordMatch = bodyText.match(/\(\d+\)\s*Records?\s*Found|No Results Found/i);
    const rowCount = await this.po.reportTableRows.count();

    // Clear selected chip so the next filter row starts cleanly
    const removeBtn = box.locator('button.btn-remove-item').first();
    if (await removeBtn.isVisible().catch(() => false)) {
      await removeBtn.click();
      await this.page.waitForTimeout(400);
    }

    return {
      filterName,
      value,
      suggestionText,
      recordsInfo: recordMatch ? recordMatch[0] : '',
      rowCount,
      bodyText,
    };
  }

  /**
   * Select a Submission Status option, click Generate, and read the listed records.
   * @param {string} statusValue
   */
  async filterBySubmissionStatus(statusValue) {
    const dropdown = this.po.submissionStatusDropdown;
    await dropdown.locator('.custom-dropdown').waitFor({ state: 'visible', timeout: 20000 });
    await dropdown.locator('.custom-dropdown').click();

    const option = dropdown
      .locator('ul li')
      .filter({ hasText: new RegExp(`^\\s*${escapeRegExp(statusValue)}\\s*$`, 'i') })
      .first();
    await option.waitFor({ state: 'visible', timeout: 10000 });
    await option.click();

    await this.po.generateButton.click();
    await this.page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
    await this.page.waitForFunction(
      () => !(document.body.innerText || '').includes('\nLoading'),
      null,
      { timeout: 30000 }
    );
    await this.page.waitForTimeout(1000);

    const bodyText = await this.page.locator('body').innerText();
    const recordMatch = bodyText.match(/\(\d+\)\s*Records?\s*Found|No Results Found/i);

    return {
      statusValue,
      recordsInfo: recordMatch ? recordMatch[0] : '',
      bodyText,
    };
  }

  /**
   * Click Generate on the Detailed Survey Report so report rows are populated before export.
   */
  async generateReport() {
    await this.po.generateButton.click();
    await this.page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
    await this.page.waitForFunction(
      () => !(document.body.innerText || '').includes('\nLoading'),
      null,
      { timeout: 30000 }
    );
    await this.page.waitForTimeout(800);
  }

  /**
   * Export the Detailed Survey Report in PDF, CSV, or XLSX and inspect the downloaded file.
   * @param {string} format
   */
  async exportReportAndInspect(format) {
    const btn = this.po.exportButton(format);
    await btn.waitFor({ state: 'visible', timeout: 20000 });

    const [download] = await Promise.all([
      this.page.waitForEvent('download', { timeout: 30000 }),
      btn.click(),
    ]);

    const filePath = await download.path();
    const filename = download.suggestedFilename();
    const fileSize = filePath ? fs.statSync(filePath).size : 0;
    const upperFormat = format.toUpperCase();

    let validContent = false;
    if (filePath && fileSize > 0) {
      if (upperFormat === 'PDF') {
        const header = fs.readFileSync(filePath).subarray(0, 5).toString('utf8');
        validContent = header === '%PDF-';
      } else if (upperFormat === 'CSV') {
        const csvText = fs.readFileSync(filePath, 'utf8');
        validContent =
          csvText.includes('Participant') &&
          csvText.includes('Status of Submission') &&
          csvText.includes('Amy Elliot');
      } else if (upperFormat === 'XLSX') {
        const rows = readFirstExcelSheet(filePath);
        validContent =
          rows.length > 0 &&
          rows.some((r) => r.Participant === 'Amy Elliot' && r['Status of Submission'] === 'Not Submitted');
      }
    }

    return {
      format: upperFormat,
      filename,
      fileSize,
      validContent,
    };
  }

  /**
   * Open the Summary Survey Report for a campaign and wait until ready.
   * @param {string} campaignName
   */
  async openSummaryReport(campaignName) {
    const icon = this.po.reportIcon(campaignName, 'Summary Report');
    await icon.waitFor({ state: 'visible', timeout: 20000 });
    await icon.click();
    await this.waitForReportReady(`${campaignName} - Summary Survey Report`);
  }

  /**
   * Type a non-existent filter value in Summary Survey Report, check suggestions, and click Generate.
   * @param {string} filterName
   * @param {string} invalidValue
   */
  async testInvalidFilter(filterName, invalidValue) {
    const box = this.po.filterBox(filterName);
    const input = box.locator('input');
    await input.waitFor({ state: 'visible', timeout: 20000 });
    await input.click();
    await input.fill(invalidValue);
    await this.page.waitForTimeout(800);

    const options = (await box.locator('ul.dropdown-menu li').allInnerTexts()).map((t) => t.trim());
    const validSuggestions = (await box.locator('ul.dropdown-menu li:not(.noResultsFound)').count());

    await this.generateReport();
    const selectedChips = await box.locator('.multiselect-selected-item').count();
    const currentUrl = this.page.url();

    return {
      options,
      validSuggestions,
      selectedChips,
      currentUrl,
    };
  }
}

module.exports = SurveyReportsPageAction;
