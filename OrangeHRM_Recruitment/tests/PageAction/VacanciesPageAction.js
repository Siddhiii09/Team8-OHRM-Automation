const { expect } = require('@playwright/test');
const BaseClass = require('../BaseClass/BaseClass');
const VacanciesPageObject = require('../PageObject/VacanciesPageObject');

class VacanciesPageAction extends BaseClass {
  /**
   * @param {import('playwright').Page} page
   */
  constructor(page) {
    super(page);
    this.vacanciesPage = new VacanciesPageObject(page);
  }

  /** Open the Recruitment (ATS) module from the left navigation menu. */
  async openRecruitmentModule() {
    await this.vacanciesPage.recruitmentMenu.click();
    await this.vacanciesPage.vacanciesTab.waitFor({ state: 'visible', timeout: 60000 });
  }

  /** Click the Vacancies tab and wait for the vacancy list to load. */
  async clickVacanciesTab() {
    await this.vacanciesPage.vacanciesTab.click();
    await this.vacanciesPage.searchInput.waitFor({ state: 'visible', timeout: 60000 });
    await expect(this.vacanciesPage.vacancyRows.first()).toContainText(/\w+/, { timeout: 60000 });
  }

  /**
   * Search for a vacancy title and verify a matching row is visible.
   * @param {string} vacancyTitle
   */
  async searchAndVerifyVacancy(vacancyTitle) {
    await this.vacanciesPage.searchInput.fill('');
    await this.vacanciesPage.searchInput.fill(vacancyTitle);
    await this.vacanciesPage.searchButton.click();

    const matchingRow = this.vacanciesPage.vacancyRows.filter({ hasText: vacancyTitle }).first();
    await expect(matchingRow).toBeVisible({ timeout: 30000 });
  }

  /** Click the sort icon on the Vacancy column header. */
  async clickVacancySortIcon() {
    await this.vacanciesPage.vacancySortIcon.click();
  }

  /**
   * Select a sort order ("Ascending" or "Descending") from the sort dropdown.
   * @param {'Ascending' | 'Descending'} order
   */
  async selectSortOption(order) {
    await this.vacanciesPage.sortOption(order).click();
  }

  /**
   * Verify vacancy titles are sorted alphabetically in the requested order.
   * @param {'Ascending' | 'Descending'} order
   */
  async verifyVacancyTitlesSorted(order) {
    await expect(async () => {
      const skeletonCount = await this.vacanciesPage.skeletonLoader.count();
      expect(skeletonCount).toBe(0);

      const cellTexts = await this.vacanciesPage.vacancyTitleCells.allInnerTexts();
      const titles = cellTexts.map((t) => t.split('\n')[0].trim()).filter(Boolean);
      expect(titles.length).toBeGreaterThan(1);

      const sorted = [...titles].sort((a, b) =>
        order === 'Ascending'
          ? a.localeCompare(b, undefined, { sensitivity: 'base' })
          : b.localeCompare(a, undefined, { sensitivity: 'base' })
      );
      expect(titles).toEqual(sorted);
    }).toPass({ timeout: 30000 });
  }

  /** Open the Filter Vacancies modal and wait for it to finish loading. */
  async openFilterModal() {
    await this.vacanciesPage.filterButton.click();
    await this.vacanciesPage.filterModal.waitFor({ state: 'visible', timeout: 30000 });
    await this.vacanciesPage.filterModalSpinner.waitFor({ state: 'detached', timeout: 30000 }).catch(() => {});
  }

  /**
   * Select a location in the Location tree dropdown (expanding parent country if needed).
   * @param {string} locationName
   */
  async selectLocationFilter(locationName) {
    await this.vacanciesPage.locationDropdownTrigger.click();
    const option = this.vacanciesPage.locationTreeOption(locationName);
    if ((await option.count()) === 0) {
      await this.vacanciesPage.locationTreeOption('United States').locator('.icon-td').click();
    }
    await option.locator('.oxd-checkbox-input').click();
    await this.vacanciesPage.locationDoneButton.click();
  }

  /**
   * Type a hiring manager name and choose the matching autocomplete hint.
   * @param {string} managerName
   */
  async selectHiringManagerFilter(managerName) {
    await this.vacanciesPage.hiringManagerInput.fill(managerName);
    await this.vacanciesPage.autocompleteOption(managerName).click();
  }

  /** Click Search inside the Filter Vacancies modal and wait for it to close. */
  async submitFilterModal() {
    await this.vacanciesPage.filterSearchButton.click();
    await this.vacanciesPage.filterModal.waitFor({ state: 'detached', timeout: 30000 }).catch(() => {});
  }

  /**
   * Verify every displayed vacancy row matches the filtered Location.
   * @param {string} locationName
   */
  async verifyFilteredByLocation(locationName) {
    await expect(async () => {
      const cells = await this.vacanciesPage.vacancyLocationCells.allInnerTexts();
      const values = cells.map((c) => c.trim()).filter(Boolean);
      expect(values.length).toBeGreaterThan(0);
      for (const value of values) {
        expect(value).toContain(locationName);
      }
    }).toPass({ timeout: 30000 });
  }

  /**
   * Verify every displayed vacancy row matches the filtered Hiring Manager.
   * @param {string} managerName
   */
  async verifyFilteredByHiringManager(managerName) {
    await expect(async () => {
      const cells = await this.vacanciesPage.vacancyHiringManagerCells.allInnerTexts();
      const values = cells.map((c) => c.trim()).filter(Boolean);
      expect(values.length).toBeGreaterThan(0);
      for (const value of values) {
        expect(value).toContain(managerName);
      }
    }).toPass({ timeout: 30000 });
  }

  /**
   * Hover over a vacancy row matching the given title.
   * @param {string} title
   */
  async hoverVacancyRow(title) {
    await this.vacanciesPage.vacancyRowByTitle(title).hover();
  }

  /**
   * Click the View Candidates icon on the given vacancy row.
   * @param {string} title
   */
  async clickViewCandidatesIcon(title) {
    const btn = this.vacanciesPage.viewCandidatesButton(title);
    await btn.waitFor({ state: 'visible', timeout: 10000 });
    await btn.click();
  }

  /**
   * Verify the stage-wise candidate count popup is visible and shows the expected stage count.
   * @param {string} title
   * @param {string} expectedStage
   */
  async verifyStageCandidateCountPopup(title, expectedStage) {
    const popup = this.vacanciesPage.viewCandidatesPopup(title);
    await expect(popup).toBeVisible({ timeout: 15000 });
    await expect(popup).toContainText(expectedStage);
    await expect(popup).toContainText(/\d+/);
  }

  /**
   * Enter a vacancy title into the search box.
   * @param {string} title
   */
  async enterVacancyTitle(title) {
    await this.vacanciesPage.searchInput.fill('');
    await this.vacanciesPage.searchInput.fill(title);
  }

  /** Click the vacancy search icon button. */
  async clickSearchIcon() {
    await this.vacanciesPage.searchButton.click();
  }

  /** Verify the empty-state no-records message and (0) count are displayed. */
  async verifyNoVacanciesMessageVisible() {
    await expect(this.vacanciesPage.tableHeaderCount).toContainText('(0)', { timeout: 30000 });
    await expect(this.vacanciesPage.noDataMessage).toBeVisible();
  }

  /** Verify zero vacancy cards are displayed in the list. */
  async verifyZeroVacancyCards() {
    await expect(this.vacanciesPage.vacancyRows).toHaveCount(0);
  }

  /**
   * Fill From and To dates inside the Filter Vacancies modal.
   * @param {string} fromDate
   * @param {string} toDate
   */
  async enterFilterDates(fromDate, toDate) {
    await this.vacanciesPage.fromDateInput.fill(fromDate);
    await this.vacanciesPage.toDateInput.fill(toDate);
  }

  /** Click Search in the Filter Vacancies modal without waiting for it to close. */
  async clickFilterSearch() {
    await this.vacanciesPage.filterSearchButton.click();
  }

  /** Verify the date range validation message appears inside the Filter Vacancies modal. */
  async verifyDateValidationMessageVisible() {
    const errorMsg = this.vacanciesPage.filterFieldErrors
      .filter({ hasText: /Start date should be on or before end date/i })
      .first();
    await expect(errorMsg).toBeVisible({ timeout: 10000 });
  }

  /** Verify the Filter Vacancies modal stays open (filter was not applied). */
  async verifyFilterModalRemainsOpen() {
    await expect(this.vacanciesPage.filterModal).toBeVisible();
  }
}

module.exports = VacanciesPageAction;
