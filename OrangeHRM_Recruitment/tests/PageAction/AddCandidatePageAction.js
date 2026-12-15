const path = require('path');
const { expect } = require('@playwright/test');
const BaseClass = require('../BaseClass/BaseClass');
const AddCandidatePageObject = require('../PageObject/AddCandidatePageObject');

const SAMPLE_RESUME_PATH = path.resolve('tests/TestData/sampleResume.txt');

class AddCandidatePageAction extends BaseClass {
  /**
   * @param {import('playwright').Page} page
   */
  constructor(page) {
    super(page);
    this.addCandidatePage = new AddCandidatePageObject(page);
  }

  /** Open the Recruitment (ATS) module from the left navigation menu. */
  async openRecruitmentModule() {
    await this.addCandidatePage.recruitmentMenu.click();
    await this.addCandidatePage.candidatesTab.waitFor({ state: 'visible', timeout: 90000 });
  }

  /** Click the Candidates tab and wait for the initial candidate list to load. */
  async clickCandidatesTab() {
    await this.addCandidatePage.candidatesTab.click();
    await this.addCandidatePage.searchInput.waitFor({ state: 'visible', timeout: 90000 });
    await this.addCandidatePage.skeletonLoader.first().waitFor({ state: 'detached', timeout: 90000 }).catch(() => {});
    await expect(this.addCandidatePage.candidateRows.first()).toContainText(/\w+/, { timeout: 90000 });
  }

  /** Open the Add Candidate modal and wait for it to finish loading. */
  async openAddCandidateModal() {
    await this.addCandidatePage.addCandidateButton.click();
    await this.addCandidatePage.modal.waitFor({ state: 'visible', timeout: 30000 });
    await this.addCandidatePage.modalSpinner.waitFor({ state: 'detached', timeout: 30000 }).catch(() => {});
  }

  /**
   * Fill candidate details in the Add Candidate modal.
   * @param {{ firstName: string, lastName: string, email: string, contact?: string, vacancy?: string }} data
   */
  async fillCandidateDetails({ firstName = '', lastName = '', email = '', contact, vacancy }) {
    if (firstName) {
      await this.addCandidatePage.firstNameInput.fill(firstName);
    }
    if (lastName) {
      await this.addCandidatePage.lastNameInput.fill(lastName);
    }
    if (email) {
      await this.addCandidatePage.emailInput.fill(email);
    }

    if (contact) {
      await this.addCandidatePage.contactInput.fill(String(contact));
    }

    if (vacancy) {
      await this.addCandidatePage.vacancySelect.click();
      await this.addCandidatePage.vacancyOption(vacancy).click();
      await this.addCandidatePage.resumeInput.setInputFiles(SAMPLE_RESUME_PATH);
    }
  }

  /** Click Save and wait for the Add Candidate modal to close. */
  async clickSave() {
    await this.addCandidatePage.saveButton.click();
    await this.addCandidatePage.modal.waitFor({ state: 'detached', timeout: 45000 });
    await this.addCandidatePage.skeletonLoader.first().waitFor({ state: 'detached', timeout: 45000 }).catch(() => {});
  }

  /** Uncheck "Active Vacancies Only" so candidates added without a vacancy are shown. */
  async includeCandidatesWithoutVacancy() {
    await this.addCandidatePage.filterButton.click();
    await this.addCandidatePage.modal.waitFor({ state: 'visible', timeout: 30000 });
    await this.addCandidatePage.modalSpinner.waitFor({ state: 'detached', timeout: 30000 }).catch(() => {});

    if (await this.addCandidatePage.activeVacanciesOnlyCheckbox.isChecked()) {
      await this.addCandidatePage.activeVacanciesOnlyCheckbox.uncheck({ force: true });
    }

    await this.addCandidatePage.saveButton.click();
    await this.addCandidatePage.modal.waitFor({ state: 'detached', timeout: 30000 });
    await this.addCandidatePage.skeletonLoader.first().waitFor({ state: 'detached', timeout: 30000 }).catch(() => {});
  }

  /**
   * Search the newly saved candidate in the Candidates list and verify it appears.
   * @param {string} fullName
   * @param {{ includeNoVacancy?: boolean }} [options]
   */
  async searchAndVerifyCandidate(fullName, { includeNoVacancy = false } = {}) {
    if (!(await this.addCandidatePage.searchInput.isVisible())) {
      await this.clickCandidatesTab();
    }

    if (includeNoVacancy) {
      await this.includeCandidatesWithoutVacancy();
    }

    await this.addCandidatePage.searchInput.fill('');
    await this.addCandidatePage.searchInput.fill(fullName);
    await this.addCandidatePage.searchButton.click();

    const matchingRow = this.addCandidatePage.candidateRows.filter({ hasText: fullName }).first();
    await expect(matchingRow).toBeVisible({ timeout: 30000 });
  }

  /** Click Save without waiting for modal close (used when validation errors keep modal open). */
  async submitAddCandidateForm() {
    await this.addCandidatePage.saveButton.click();
  }

  /**
   * Verify a validation error under a specific form field label.
   * @param {string} labelText
   * @param {string|RegExp} expectedError
   */
  async verifyFieldValidationError(labelText, expectedError) {
    await expect(this.addCandidatePage.fieldErrorByLabel(labelText)).toContainText(expectedError, {
      timeout: 10000,
    });
  }

  /** Verify the Add Candidate modal stays open (candidate was not saved). */
  async verifyModalRemainsOpen() {
    await expect(this.addCandidatePage.modal).toBeVisible({ timeout: 5000 });
  }
}

module.exports = AddCandidatePageAction;
