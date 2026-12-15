class VacanciesPageObject {
  /**
   * @param {import('playwright').Page} page
   */
  constructor(page) {
    this.page = page;
    this.recruitmentMenu = page.locator('#menu_item_193').first();
    this.vacanciesTab = page.locator('a.top-level-menu-item', { hasText: 'Vacancies' });
    this.searchInput = page.locator('.vacancy-list-container .oxd-autocomplete-search-wrapper input[placeholder="Search"]');
    this.searchButton = page.locator('.vacancy-list-container .oxd-autocomplete-search-wrapper button.oxd-icon-button');
    this.tableHeaderCount = page.locator('.vacancy-list-container .oxd-table-filter-title');
    this.vacancyRows = page.locator('.vacancy-list-container .oxd-table-card');
    this.vacancyTitleCells = page.locator('.vacancy-list-container .oxd-table-card .oxd-table-cell:nth-child(2)');
    this.vacancyStatusCells = page.locator('.vacancy-list-container .oxd-table-card .oxd-table-cell:nth-child(6)');
    this.statusFilterItem = (status) =>
      page.locator('.vacancy-list-container .oxd-table-left-panel--footer li').filter({
        has: page.locator('p.oxd-label', { hasText: new RegExp(`^${status}$`) }),
      });
    this.vacancyHeaderCell = page.locator('.vacancy-list-container .oxd-table-header-cell', { hasText: 'Vacancy' });
    this.vacancySortIcon = this.vacancyHeaderCell.locator('.oxd-table-header-sort-icon');
    this.sortOption = (order) => this.vacancyHeaderCell.locator('.oxd-table-header-sort-dropdown-item', { hasText: order });
    this.skeletonLoader = page.locator('.vacancy-list-container .oxd-skeleton');
    this.filterButton = page.locator('.vacancy-list-container button[tooltip="Filter Vacancies"]');
    this.filterModal = page.locator('.oxd-dialog-sheet');
    this.filterModalSpinner = this.filterModal.locator('.oxd-loading-spinner');
    this.locationDropdownTrigger = this.filterModal.locator('.oxd-input-group', { hasText: 'Location' }).locator('.oxd-select-text');
    this.locationTreeOption = (name) => page.locator('.oxd-select-dropdown-inner tr.oxd-select-option', { hasText: name });
    this.locationDoneButton = page.locator('.oxd-select-dropdown-inner .dropdown-footer-div button', { hasText: 'Done' });
    this.hiringManagerInput = page.locator('#filterVacancyForm_hiringManagerFromFilterModal');
    this.autocompleteOption = (text) => page.locator('.oxd-autocomplete-dropdown .oxd-autocomplete-option', { hasText: text }).first();
    this.filterSearchButton = this.filterModal.locator('button[type="submit"]');
    this.vacancyHiringManagerCells = page.locator('.vacancy-list-container .oxd-table-card .oxd-table-cell:nth-child(3)');
    this.vacancyLocationCells = page.locator('.vacancy-list-container .oxd-table-card .oxd-table-cell:nth-child(4)');
    this.vacancyRowByTitle = (title) => page.locator('.vacancy-list-container .oxd-table-card', { hasText: title }).first();
    this.viewCandidatesItem = (title) => this.vacancyRowByTitle(title).locator('li[tooltip="View Candidates"]');
    this.viewCandidatesButton = (title) => this.viewCandidatesItem(title).locator('button');
    this.viewCandidatesPopup = (title) => this.viewCandidatesItem(title).locator('ul.oxd-dropdown-menu[role="menu"]');
    this.noDataMessage = page.locator('.vacancy-list-container', { hasText: 'No Data Found' });
    this.fromDateInput = page.locator('#filterVacancyForm_publishedDateFrom');
    this.toDateInput = page.locator('#filterVacancyForm_publishedDateTo');
    this.filterFieldErrors = this.filterModal.locator('.oxd-input-field-error-message');
  }
}

module.exports = VacanciesPageObject;
