const FILTER_CONTAINER_MAP = {
  Location: '#report_multiselect_filter_location',
  'Job Title': '#report_multiselect_filter_job_title',
  'Employment Status': '#report_multiselect_filter_employment_status',
};

/**
 * Page Object for TS_Surveys_03 (Survey Reports: Detailed and Summary Reports).
 */
class SurveyReportsPageObject {
  /**
   * @param {import('playwright').Page} page
   */
  constructor(page) {
    this.page = page;
    this.onboardingAnchor = page.locator('a[href="#/preboarding/preboardingEmployees"]').first();
    this.moreMenuLink = page.locator('a').filter({ hasText: /More/i }).first();
    this.surveysMenuLink = page.locator('a[href="#/app/1/3/list"]').first();
    this.tableRows = page.locator('.oxd-table-body .oxd-table-row');

    this.activeTab = page.locator('.top-level-menu-item.active').first();
    this.backToCampaignsButton = page.locator('a[data-tooltip="Survey Campaigns"]').first();
    this.generateButton = page.locator('button:has-text("Generate")').first();
    this.submissionStatusDropdown = page.locator('oxd-dropdown[name="report_select_filter_submission_status"]').first();
    this.reportTableRows = page.locator('table tbody tr, .oxd-table-body .oxd-table-row');
  }

  /**
   * Locate the Detailed Report or Summary Report icon inside a campaign row.
   * @param {string} campaignName
   * @param {string} tooltipText
   */
  reportIcon(campaignName, tooltipText) {
    return this.tableRows
      .filter({ hasText: campaignName })
      .first()
      .locator(`button[tooltip="${tooltipText}"]`);
  }

  /**
   * Locate a multiselect filter box by filter label.
   * @param {string} filterName
   */
  filterBox(filterName) {
    const selector = FILTER_CONTAINER_MAP[filterName];
    if (!selector) {
      throw new Error(`Unsupported report filter: ${filterName}`);
    }
    return this.page.locator(selector);
  }

  /**
   * Locate the export button (PDF, CSV, XLSX) at the top right of a report.
   * @param {string} format
   */
  exportButton(format) {
    return this.page
      .locator('button.export-icon')
      .filter({ hasText: new RegExp(`^\\s*${format}\\s*$`, 'i') })
      .first();
  }
}

module.exports = SurveyReportsPageObject;
