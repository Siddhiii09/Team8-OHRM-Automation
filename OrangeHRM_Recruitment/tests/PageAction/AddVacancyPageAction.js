const { expect } = require('@playwright/test');
const BaseClass = require('../BaseClass/BaseClass');
const AddVacancyPageObject = require('../PageObject/AddVacancyPageObject');

class AddVacancyPageAction extends BaseClass {
  /**
   * @param {import('playwright').Page} page
   */
  constructor(page) {
    super(page);
    this.addVacancyPage = new AddVacancyPageObject(page);
  }

  /** Open the Recruitment (ATS) module from the left navigation menu. */
  async openRecruitmentModule() {
    await this.addVacancyPage.recruitmentMenu.click();
    await this.addVacancyPage.vacanciesTab.waitFor({ state: 'visible', timeout: 90000 });
  }

  /** Wait for the Vacancies list table to finish loading. */
  async _waitForVacanciesList() {
    await this.addVacancyPage.addVacancyButton.waitFor({ state: 'visible', timeout: 90000 });
    await this.addVacancyPage.skeletonLoader.first().waitFor({ state: 'detached', timeout: 90000 }).catch(() => {});
    await expect(this.addVacancyPage.vacancyRows.first()).toContainText(/\w+/, { timeout: 90000 });
  }

  /** Click the Vacancies tab and wait for the vacancies list to load. */
  async clickVacanciesTab() {
    await this.addVacancyPage.vacanciesTab.click();
    await this._waitForVacanciesList();
  }

  /** Click '+ Add Vacancy' and wait for the Create Vacancy form to load. */
  async clickAddVacancy() {
    await this.addVacancyPage.addVacancyButton.click();
    await this.addVacancyPage.vacancyNameInput.waitFor({ state: 'visible', timeout: 90000 });
    await this.addVacancyPage.formSpinner.first().waitFor({ state: 'detached', timeout: 30000 }).catch(() => {});
  }

  /**
   * Select an option from a labeled dropdown on the Create Vacancy form.
   * @param {string} labelText
   * @param {string} optionText
   */
  async _selectDropdownOption(labelText, optionText) {
    await this.addVacancyPage.dropdownTrigger(labelText).click();
    const option = this.addVacancyPage.dropdownOption(labelText, optionText);
    await option.waitFor({ state: 'visible', timeout: 30000 });
    await option.click();
  }

  /**
   * Enter mandatory details in the Create Vacancy form.
   * @param {{ vacancy: string, jobTitle: string, location: string, hiringManager: string, positions: string }} details
   */
  async enterVacancyDetails({ vacancy, jobTitle, location, hiringManager, positions }) {
    await this.addVacancyPage.vacancyNameInput.fill(vacancy);
    await this._selectDropdownOption('Job Title', jobTitle);
    await this._selectDropdownOption('Location', location);

    await this.addVacancyPage.hiringManagerInput.fill(hiringManager);
    const managerOption = this.addVacancyPage.autocompleteOption(hiringManager);
    await managerOption.waitFor({ state: 'visible', timeout: 30000 });
    await managerOption.click();

    await this.addVacancyPage.positionsInput.fill(String(positions));
  }

  /** Click Save and Continue and wait for the Workflow tab to open. */
  async clickSaveAndContinue() {
    await this.addVacancyPage.saveAndContinueButton.click();
    await expect(this.page).toHaveURL(/tabIndex\/2/, { timeout: 45000 });
  }

  /**
   * Verify Workflow tab opened after saving, then navigate to Vacancies and confirm the vacancy appears.
   * @param {string} vacancyName
   */
  async verifyWorkflowOpenedAndVacancyListed(vacancyName) {
    await expect(this.page).toHaveURL(/tabIndex\/2/, { timeout: 30000 });
    await expect(this.addVacancyPage.workflowHeading).toBeVisible({ timeout: 20000 });

    const vacanciesUrl = `${this.page.url().split('#')[0]}#/recruitment/vacancies`;
    await this.navigateTo(vacanciesUrl);
    await this._waitForVacanciesList();

    await this.addVacancyPage.searchInput.fill(vacancyName);
    await this.addVacancyPage.searchButton.click();
    await this.addVacancyPage.skeletonLoader.first().waitFor({ state: 'detached', timeout: 30000 }).catch(() => {});
    await expect(this.addVacancyPage.vacancyRow(vacancyName)).toBeVisible({ timeout: 30000 });

    await this.deleteVacancyIfExists(vacancyName);
  }

  /**
   * Delete a vacancy row if visible in the current Vacancies table so repeated runs stay clean.
   * @param {string} vacancyName
   */
  async deleteVacancyIfExists(vacancyName) {
    const count = await this.addVacancyPage.vacancyRow(vacancyName).count();
    if (count > 0) {
      await this.addVacancyPage.rowCheckbox(vacancyName).click();
      await this.addVacancyPage.deleteSelectedButton.click();
      await this.addVacancyPage.confirmDeleteButton.waitFor({ state: 'visible', timeout: 15000 });
      await this.addVacancyPage.confirmDeleteButton.click();
      await this.addVacancyPage.confirmDeleteButton.waitFor({ state: 'detached', timeout: 30000 }).catch(() => {});
    }
  }
}

module.exports = AddVacancyPageAction;
