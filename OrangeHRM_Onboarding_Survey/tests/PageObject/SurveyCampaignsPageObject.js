/**
 * Page Object for TS_Surveys_02 (Surveys > Survey Campaigns list).
 */
class SurveyCampaignsPageObject {
  /**
   * @param {import('playwright').Page} page
   */
  constructor(page) {
    this.page = page;
    this.onboardingAnchor = page.locator('a[href="#/preboarding/preboardingEmployees"]').first();
    this.moreMenuLink = page.locator('a').filter({ hasText: /More/i }).first();
    this.surveysMenuLink = page.locator('a[href="#/app/1/3/list"]').first();
    this.tableRows = page.locator('.oxd-table-body .oxd-table-row');
    this.deleteSelectedButton = page.locator('button:has-text("Delete Selected")').first();
    this.confirmDialog = page.locator('.oxd-dialog-sheet').first();
    this.logoutLink = page.locator('a[href="/auth/logout"]').first();
    this.loginUsernameInput = page.locator('#txtUsername');
  }

  /**
   * Locate the selection checkbox inside a campaign row.
   * @param {string} campaignName
   */
  rowCheckbox(campaignName) {
    return this.tableRows
      .filter({ hasText: campaignName })
      .first()
      .locator('.oxd-checkbox-input, label')
      .first();
  }

  /**
   * Locate the Cancel button inside the delete confirmation dialog.
   * @param {string} cancelLabel
   */
  confirmCancelButton(cancelLabel = 'No, Cancel') {
    return this.confirmDialog.locator('button').filter({ hasText: cancelLabel }).first();
  }

  /**
   * Locate a table header cell by its column title.
   * @param {string} columnName
   */
  headerCell(columnName) {
    return this.page.locator('.oxd-table-header-cell').filter({ hasText: columnName }).first();
  }

  /**
   * Locate the sort icon inside a sortable column header.
   * @param {string} columnName
   */
  sortIcon(columnName) {
    return this.headerCell(columnName).locator('.oxd-table-header-sort-icon');
  }

  /**
   * Locate the Ascending/Descending option inside a column's sort dropdown.
   * @param {string} columnName
   * @param {string} order
   */
  sortOption(columnName, order) {
    return this.headerCell(columnName)
      .locator('.oxd-table-header-sort-dropdown-item')
      .filter({ hasText: new RegExp(order, 'i') })
      .first();
  }
}

module.exports = SurveyCampaignsPageObject;
