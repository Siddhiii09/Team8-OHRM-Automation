const { expect } = require('@playwright/test');
const BaseClass = require('../BaseClass/BaseClass');
const CandidateFiltersPageObject = require('../PageObject/CandidateFiltersPageObject');

class CandidateFiltersPageAction extends BaseClass {
  /**
   * @param {import('playwright').Page} page
   */
  constructor(page) {
    super(page);
    this.filtersPage = new CandidateFiltersPageObject(page);
  }

  /** Open the Recruitment (ATS) module from the left navigation menu. */
  async openRecruitmentModule() {
    await this.filtersPage.recruitmentMenu.click();
    await this.filtersPage.candidatesTab.waitFor({ state: 'visible', timeout: 90000 });
  }

  /** Click the Candidates tab and wait for the initial candidate list to load. */
  async clickCandidatesTab() {
    await this.filtersPage.candidatesTab.click();
    await this.filtersPage.skeletonLoader.first().waitFor({ state: 'detached', timeout: 90000 }).catch(() => {});
    await expect(this.filtersPage.candidateRows.first()).toContainText(/\w+/, { timeout: 90000 });
  }

  /**
   * Read the expected count shown next to a stage/filter item in the left panel.
   * @param {string} stageName
   * @returns {Promise<number>}
   */
  async getFilterCount(stageName) {
    const countText = await this.filtersPage.stageFilterCount(stageName).innerText();
    return Number(countText.trim());
  }

  /**
   * Click a stage or "All Candidates" item in the left panel.
   * @param {string} stageName
   */
  async clickStageFilter(stageName) {
    await this.filtersPage.stageFilterItem(stageName).click();
  }

  /**
   * Verify the header count and every Stage cell match the selected stage.
   * @param {string} stageName
   * @param {number} expectedCount
   */
  async verifyStageResults(stageName, expectedCount) {
    await expect(this.filtersPage.tableHeaderCount).toContainText(`(${expectedCount})`, { timeout: 30000 });

    await expect(async () => {
      const skeletonCount = await this.filtersPage.skeletonLoader.count();
      expect(skeletonCount).toBe(0);

      const stages = await this.filtersPage.candidateStageCells.allInnerTexts();
      const values = stages.map((s) => s.trim()).filter(Boolean);
      expect(values.length).toBeGreaterThan(0);
      for (const value of values) {
        expect(value).toBe(stageName);
      }
    }).toPass({ timeout: 30000 });
  }

  /**
   * Verify the header count matches All Candidates and candidate rows are visible.
   * @param {number} expectedCount
   */
  async verifyAllCandidatesCount(expectedCount) {
    await expect(this.filtersPage.tableHeaderCount).toContainText(`(${expectedCount})`, { timeout: 30000 });
    await expect(this.filtersPage.candidateRows.first()).toContainText(/\w+/, { timeout: 30000 });
  }

  /** Open the All Vacancies dropdown in the left panel. */
  async openAllVacanciesDropdown() {
    await this.filtersPage.allVacanciesDropdownTrigger.click();
  }

  /**
   * Select a vacancy from the All Vacancies dropdown.
   * @param {string} vacancyName
   */
  async selectVacancy(vacancyName) {
    await this.filtersPage.vacancyOption(vacancyName).click();
  }

  /**
   * Verify every displayed candidate applied for the selected vacancy.
   * @param {string} vacancyName
   */
  async verifyVacancyFilteredResults(vacancyName) {
    await expect(async () => {
      const skeletonCount = await this.filtersPage.skeletonLoader.count();
      expect(skeletonCount).toBe(0);

      const cells = await this.filtersPage.candidateVacancyCells.allInnerTexts();
      const values = cells.map((c) => c.trim()).filter(Boolean);
      expect(values.length).toBeGreaterThan(0);
      for (const value of values) {
        expect(value).toContain(vacancyName);
      }
    }).toPass({ timeout: 30000 });
  }

  /** Open the Filter Candidates modal and wait for it to finish loading. */
  async openFilterModal() {
    await this.filtersPage.filterButton.click();
    await this.filtersPage.filterModal.waitFor({ state: 'visible', timeout: 30000 });
    await this.filtersPage.filterModalSpinner.waitFor({ state: 'detached', timeout: 30000 }).catch(() => {});
  }

  /** Click the Reset (refresh) icon inside the Filter Candidates modal. */
  async resetFilterModal() {
    await this.filtersPage.resetButton.click();
  }

  /** Click Search inside the Filter Candidates modal and wait for it to close. */
  async submitFilterModal() {
    await this.filtersPage.filterSearchButton.click();
    await this.filtersPage.filterModal.waitFor({ state: 'detached', timeout: 30000 }).catch(() => {});
  }

  /**
   * Filter by a candidate name via Filter Candidates autocomplete and verify only that candidate is shown.
   * @param {string} candidateName
   */
  async filterByCandidateAndVerify(candidateName) {
    await this.openFilterModal();
    await this.resetFilterModal();
    await this.filtersPage.candidateFilterInput.fill(candidateName);
    await this.filtersPage.autocompleteOption(candidateName).click();
    await this.submitFilterModal();

    await expect(async () => {
      const skeletonCount = await this.filtersPage.skeletonLoader.count();
      expect(skeletonCount).toBe(0);

      const cells = await this.filtersPage.candidateVacancyCells.allInnerTexts();
      const values = cells.map((c) => c.trim()).filter(Boolean);
      expect(values.length).toBe(1);
      expect(values[0]).toContain(candidateName);
    }).toPass({ timeout: 30000 });
  }

  /**
   * Enter Date Applied From and To values in the Filter Candidates modal.
   * @param {string} fromDate
   * @param {string} toDate
   */
  async enterDateAppliedRange(fromDate, toDate) {
    await this.filtersPage.dateAppliedFromInput.fill(fromDate);
    await this.filtersPage.dateAppliedToInput.fill(toDate);
  }

  /**
   * Verify all displayed candidates have Date Applied within [fromDate, toDate].
   * @param {string} fromDate
   * @param {string} toDate
   */
  async verifyDateAppliedRange(fromDate, toDate) {
    const startTime = Date.parse(fromDate);
    const endTime = Date.parse(toDate);

    await expect(async () => {
      const skeletonCount = await this.filtersPage.skeletonLoader.count();
      expect(skeletonCount).toBe(0);

      const cells = await this.filtersPage.candidateDateAppliedCells.allInnerTexts();
      const dates = cells.map((d) => d.trim()).filter(Boolean);
      expect(dates.length).toBeGreaterThan(0);

      for (const dateText of dates) {
        const appliedTime = Date.parse(dateText);
        expect(appliedTime).toBeGreaterThanOrEqual(startTime);
        expect(appliedTime).toBeLessThanOrEqual(endTime);
      }
    }).toPass({ timeout: 30000 });
  }

  /**
   * Fill Search Text and Job Title fields in the Filter Candidates modal.
   * @param {string} searchText
   * @param {string} jobTitle
   */
  async enterSearchTextAndJobTitle(searchText, jobTitle) {
    await this.filtersPage.searchTextInput.fill(searchText);
    await this.filtersPage.jobTitleInput.fill(jobTitle);
  }

  /** Verify Search Text and Job Title fields are cleared back to empty defaults. */
  async verifyFilterFieldsCleared() {
    await expect(this.filtersPage.searchTextInput).toHaveValue('');
    await expect(this.filtersPage.jobTitleInput).toHaveValue('');
  }

  /** Click Search in Filter Candidates without waiting for the modal to close. */
  async clickFilterSearch() {
    await this.filtersPage.filterSearchButton.click();
  }

  /** Verify validation messages appear for both Date Applied From and To fields. */
  async verifyInvalidDateRangeErrors() {
    await expect(
      this.filtersPage.filterFieldErrors
        .filter({ hasText: /Start date should be on or before end date/i })
        .first()
    ).toBeVisible({ timeout: 10000 });
    await expect(
      this.filtersPage.filterFieldErrors
        .filter({ hasText: /End date should be on or after start date/i })
        .first()
    ).toBeVisible({ timeout: 10000 });
  }

  /** Verify the Filter Candidates modal remains open (filter was not applied). */
  async verifyFilterModalOpen() {
    await expect(this.filtersPage.filterModal).toBeVisible();
  }

  /**
   * Type a candidate name into the Filter Candidates input without selecting a hint.
   * @param {string} candidateName
   */
  async typeCandidateFilterName(candidateName) {
    await this.filtersPage.candidateFilterInput.fill(candidateName);
  }

  /**
   * Verify no matching candidate hint is shown in the autocomplete dropdown.
   * @param {string} candidateName
   */
  async verifyNoCandidateHintShown(candidateName) {
    await expect(this.filtersPage.autocompleteDropdown).not.toContainText('Searching...', {
      timeout: 15000,
    });
    await expect(this.filtersPage.autocompleteDropdown).toContainText(/No results found/i);
    await expect(
      this.filtersPage.autocompleteOptions.filter({ hasText: candidateName })
    ).toHaveCount(0);
  }

  /** Verify an Invalid error is shown and the Filter Candidates modal stays open. */
  async verifyInvalidCandidateFilterNotSubmitted() {
    await expect(
      this.filtersPage.filterFieldErrors.filter({ hasText: /Invalid/i }).first()
    ).toBeVisible({ timeout: 10000 });
    await expect(this.filtersPage.filterModal).toBeVisible();
  }
}

module.exports = CandidateFiltersPageAction;
