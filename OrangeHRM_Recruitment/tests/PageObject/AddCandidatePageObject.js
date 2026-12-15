class AddCandidatePageObject {
  /**
   * @param {import('playwright').Page} page
   */
  constructor(page) {
    this.page = page;
    this.recruitmentMenu = page.locator('#menu_item_193').first();
    this.candidatesTab = page.locator('a.top-level-menu-item', { hasText: 'Candidates' });
    this.addCandidateButton = page.locator('.candidate-list button[tooltip="Add Candidate"]');
    this.modal = page.locator('.oxd-dialog-sheet');
    this.modalSpinner = this.modal.locator('.oxd-loading-spinner');
    this.firstNameInput = page.locator('#addCandidateForm_firstName');
    this.lastNameInput = page.locator('#addCandidateForm_lastName');
    this.emailInput = page.locator('#addCandidateForm_email');
    this.contactInput = page.locator('#addCandidateForm_contactNo');
    this.vacancySelect = this.modal
      .locator('.oxd-input-group', { has: page.locator('label[for="addCandidateForm_vacancy"]') })
      .locator('.oxd-select-text');
    this.vacancyOption = (vacancyName) =>
      this.modal.locator('.oxd-select-dropdown').getByText(vacancyName, { exact: true }).first();
    this.resumeInput = page.locator('#addCandidateForm_file');
    this.saveButton = this.modal.locator('button[type="submit"]');
    this.filterButton = page.locator('.candidate-list button[tooltip="Filter Candidates"]');
    this.activeVacanciesOnlyCheckbox = page.locator('#filterCandidateForm_activeVacanciesOnly');
    this.searchInput = page.locator('.oxd-autocomplete-search-wrapper input[placeholder="Search"]');
    this.searchButton = page.locator('.oxd-autocomplete-search-wrapper button.oxd-icon-button');
    this.candidateRows = page.locator('.candidate-list .oxd-table-card');
    this.skeletonLoader = page.locator('.candidate-list .oxd-skeleton');
    this.fieldErrorByLabel = (labelText) =>
      this.modal
        .locator('.oxd-input-group', {
          has: page.locator('label', { hasText: new RegExp(`^${labelText}$`) }),
        })
        .locator('.oxd-input-field-error-message');
  }
}

module.exports = AddCandidatePageObject;
