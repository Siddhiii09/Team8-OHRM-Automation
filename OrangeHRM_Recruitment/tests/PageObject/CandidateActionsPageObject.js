class CandidateActionsPageObject {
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
    this.candidateRow = (name) =>
      page.locator('.candidate-list .oxd-table-card', { hasText: name }).first();
    this.candidateRowByStage = (name, stage) =>
      page
        .locator('.candidate-list .oxd-table-card', { hasText: name })
        .filter({ hasText: stage })
        .first();
    this.stageCell = (name) => this.candidateRow(name).locator('.oxd-table-cell:nth-child(7)');
    this.stageCellByStage = (name, stage) =>
      this.candidateRowByStage(name, stage).locator('.oxd-table-cell:nth-child(7)');
    this.stageSelectTrigger = (name, fromStage) =>
      (fromStage ? this.stageCellByStage(name, fromStage) : this.stageCell(name)).locator(
        '.oxd-select-text'
      );
    this.stageOption = (name, stage, fromStage) =>
      (fromStage ? this.stageCellByStage(name, fromStage) : this.stageCell(name))
        .locator('.oxd-select-dropdown [role="option"]', { hasText: stage })
        .first();
    this.stageFilterCount = (stage) =>
      page
        .locator('.candidate-list .oxd-status-tab-panel-filter', {
          has: page.locator('.oxd-status-tab-panel-filter-name', {
            hasText: new RegExp(`^${stage}$`),
          }),
        })
        .locator('.oxd-status-tab-panel-filter-count');
    this.rowCheckbox = (name) =>
      this.candidateRow(name).locator('.checkbox-cell .oxd-checkbox-input');
    this.selectedHeader = page.locator('.orangehrm-table-header-text');
    this.actionsTrigger = page.locator('.bulk-actions button.oxd-select-dropdown-trigger');
    this.bulkActionsContainer = page.locator('.bulk-actions');
    this.addCandidateButton = page.locator('.candidate-list button[tooltip="Add Candidate"]');
    this.modal = page.locator('.oxd-dialog-sheet');
    this.modalSpinner = this.modal.locator('.oxd-loading-spinner');
    this.firstNameInput = page.locator('#addCandidateForm_firstName');
    this.lastNameInput = page.locator('#addCandidateForm_lastName');
    this.emailInput = page.locator('#addCandidateForm_email');
    this.vacancySelect = this.modal
      .locator('.oxd-input-group', { has: page.locator('label[for="addCandidateForm_vacancy"]') })
      .locator('.oxd-select-text');
    this.vacancyOption = (vacancyName) =>
      this.modal.locator('.oxd-select-dropdown').getByText(vacancyName, { exact: true }).first();
    this.resumeInput = page.locator('#addCandidateForm_file');
    this.saveButton = this.modal.locator('button[type="submit"]');
    this.threeDotButton = (name) =>
      this.candidateRow(name).locator('button:has(i.bi-three-dots-vertical)');
    this.dropdownMenu = page.locator('.oxd-dropdown-menu');
    this.downloadResumeOption = this.dropdownMenu
      .getByText('Download Resume', { exact: true });
    this.filterButton = page.locator('.candidate-list button[tooltip="Filter Candidates"]');
    this.activeVacanciesOnlyCheckbox = page.locator('#filterCandidateForm_activeVacanciesOnly');
    this.filterSubmitButton = this.modal.locator('button[type="submit"]');
    this.exportButton = (format) =>
      page.locator(`button.${format.toLowerCase()}-export-button`);
    this.checkedCheckboxes = page.locator('.candidate-list .oxd-table-card .checkbox-cell input:checked');
  }
}

module.exports = CandidateActionsPageObject;
