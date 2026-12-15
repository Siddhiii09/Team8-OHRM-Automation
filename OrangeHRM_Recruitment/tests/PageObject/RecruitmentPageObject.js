class RecruitmentPageObject {
  /**
   * @param {import('playwright').Page} page
   */
  constructor(page) {
    this.page = page;
    this.recruitmentMenu = page.locator('#menu_item_193').first();
    this.candidatesTab = page.locator('a.top-level-menu-item', { hasText: 'Candidates' });
    this.searchInput = page.locator('.oxd-autocomplete-search-wrapper input[placeholder="Search"]');
    this.searchButton = page.locator('.oxd-autocomplete-search-wrapper button.oxd-icon-button');
    this.candidateRows = page.locator('.candidate-list .oxd-table-card');
    this.skeletonLoader = page.locator('.candidate-list .oxd-skeleton');
    this.tableHeaderCount = page.locator('.orangehrm-table-header-text');
    this.candidateHeaderCell = page.locator('.candidate-list .oxd-table-header-cell', { hasText: 'Candidate' });
    this.candidateSortIcon = this.candidateHeaderCell.locator('.oxd-table-header-sort-icon');
    this.sortOption = (order) => this.candidateHeaderCell.locator('.oxd-table-header-sort-dropdown-item', { hasText: order });
    this.candidateNameCells = page.locator('.candidate-list .oxd-table-card .oxd-table-cell:nth-child(3)');
    this.noDataMessage = page.locator('.candidate-list', { hasText: 'No Data Found' });
    this.errorToast = page.locator('.oxd-toast--error');
  }
}

module.exports = RecruitmentPageObject;
