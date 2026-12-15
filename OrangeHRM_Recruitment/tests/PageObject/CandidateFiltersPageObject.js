class CandidateFiltersPageObject {
  /**
   * @param {import('playwright').Page} page
   */
  constructor(page) {
    this.page = page;
    this.recruitmentMenu = page.locator('#menu_item_193').first();
    this.candidatesTab = page.locator('a.top-level-menu-item', { hasText: 'Candidates' });
    this.tableHeaderCount = page.locator('.orangehrm-table-header-text');
    this.candidateRows = page.locator('.candidate-list .oxd-table-card');
    this.candidateVacancyCells = page.locator('.candidate-list .oxd-table-card .oxd-table-cell:nth-child(3)');
    this.candidateStageCells = page.locator('.candidate-list .oxd-table-card .oxd-table-cell:nth-child(7)');
    this.skeletonLoader = page.locator('.candidate-list .oxd-skeleton');
    this.stageFilterItem = (stage) =>
      page.locator('.candidate-list .oxd-status-tab-panel-filter', {
        has: page.locator('.oxd-status-tab-panel-filter-name', { hasText: new RegExp(`^${stage}$`) }),
      });
    this.stageFilterCount = (stage) =>
      this.stageFilterItem(stage).locator('.oxd-status-tab-panel-filter-count');
    this.allVacanciesDropdownTrigger = page.locator(
      '.candidate-list .oxd-status-tab-panel-body button.oxd-select-dropdown-trigger'
    );
    this.vacancyOption = (vacancyName) =>
      page
        .locator('.candidate-list .oxd-status-tab-panel-body .oxd-select-wrapper')
        .getByText(vacancyName, { exact: true })
        .first();
    this.filterButton = page.locator('.candidate-list button[tooltip="Filter Candidates"]');
    this.filterModal = page.locator('.oxd-dialog-sheet');
    this.filterModalSpinner = this.filterModal.locator('.oxd-loading-spinner');
    this.resetButton = this.filterModal.locator('button[tooltip="Reset"]');
    this.searchTextInput = page.locator('#filterCandidateForm_searchText');
    this.candidateFilterInput = page.locator('#filterCandidateForm_candidatesQuickSearch');
    this.jobTitleInput = page.locator('#filterCandidateForm_jobTitleIds');
    this.dateAppliedFromInput = page.locator('#filterCandidateForm_from');
    this.dateAppliedToInput = page.locator('#filterCandidateForm_to');
    this.autocompleteOption = (text) =>
      page.locator('.oxd-autocomplete-dropdown .oxd-autocomplete-option', { hasText: text }).first();
    this.filterSearchButton = this.filterModal.locator('button[type="submit"]');
    this.candidateDateAppliedCells = page.locator('.candidate-list .oxd-table-card .oxd-table-cell:nth-child(6)');
    this.filterFieldErrors = this.filterModal.locator('.oxd-input-field-error-message');
    this.autocompleteDropdown = page.locator('.oxd-autocomplete-dropdown');
    this.autocompleteOptions = page.locator('.oxd-autocomplete-dropdown .oxd-autocomplete-option');
  }
}

module.exports = CandidateFiltersPageObject;
