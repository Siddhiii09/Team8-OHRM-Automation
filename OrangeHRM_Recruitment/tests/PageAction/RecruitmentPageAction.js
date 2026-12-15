const { expect } = require('@playwright/test');
const BaseClass = require('../BaseClass/BaseClass');
const RecruitmentPageObject = require('../PageObject/RecruitmentPageObject');

class RecruitmentPageAction extends BaseClass {
  /**
   * @param {import('playwright').Page} page
   */
  constructor(page) {
    super(page);
    this.recruitmentPage = new RecruitmentPageObject(page);
  }

  /** Open the Recruitment (ATS) module from the left navigation menu. */
  async openRecruitmentModule() {
    await this.recruitmentPage.recruitmentMenu.click();
    await this.recruitmentPage.candidatesTab.waitFor({ state: 'visible', timeout: 30000 });
  }

  /** Click the Candidates tab and wait for the candidate list to finish loading. */
  async clickCandidatesTab() {
    await this.recruitmentPage.candidatesTab.click();
    await this.recruitmentPage.searchInput.waitFor({ state: 'visible', timeout: 30000 });
    await this.recruitmentPage.skeletonLoader.first().waitFor({ state: 'detached', timeout: 30000 }).catch(() => {});
    await expect(this.recruitmentPage.candidateRows.first()).toContainText(/\w+/, { timeout: 30000 });
  }

  /**
   * Enter a candidate name in the search box.
   * @param {string} candidateName
   */
  async enterCandidateName(candidateName) {
    await this.recruitmentPage.searchInput.fill('');
    await this.recruitmentPage.searchInput.fill(candidateName);
  }

  /** Click the search icon button. */
  async clickSearchIcon() {
    await this.recruitmentPage.searchButton.click();
  }

  /**
   * Verify a matching candidate row is visible in the list.
   * @param {string} candidateName
   */
  async verifyCandidateDisplayed(candidateName) {
    const matchingRow = this.recruitmentPage.candidateRows.filter({ hasText: candidateName }).first();
    await expect(matchingRow).toBeVisible({ timeout: 20000 });
  }

  /**
   * Verify all displayed candidate rows contain the partial search text.
   * @param {string} partialName
   */
  async verifyAllCandidatesContain(partialName) {
    const pattern = new RegExp(partialName, 'i');
    await expect(async () => {
      const rows = await this.recruitmentPage.candidateRows.allInnerTexts();
      expect(rows.length).toBeGreaterThan(0);
      for (const rowText of rows) {
        expect(rowText).toMatch(pattern);
      }
    }).toPass({ timeout: 20000 });
  }

  /**
   * Read the candidate count number from the table header (e.g., 45 from "(45) Candidates Found").
   * @returns {Promise<number>}
   */
  async getCandidateCount() {
    const headerText = await this.recruitmentPage.tableHeaderCount.innerText();
    const match = headerText.match(/\((\d+)\)/);
    return match ? Number(match[1]) : 0;
  }

  /** Clear the search input box. */
  async clearSearchBox() {
    await this.recruitmentPage.searchInput.fill('');
  }

  /**
   * Verify the displayed candidate count matches the expected count.
   * @param {number} expectedCount
   */
  async verifyCandidateCount(expectedCount) {
    await expect(this.recruitmentPage.tableHeaderCount).toContainText(`(${expectedCount})`, { timeout: 20000 });
  }

  /** Click the sort icon on the Candidate column header. */
  async clickCandidateSortIcon() {
    await this.recruitmentPage.candidateSortIcon.click();
  }

  /**
   * Select a sort order ("Ascending" or "Descending") from the sort dropdown.
   * @param {'Ascending' | 'Descending'} order
   */
  async selectSortOption(order) {
    await this.recruitmentPage.sortOption(order).click();
  }

  /**
   * Verify candidate names are sorted in the requested order.
   * @param {'Ascending' | 'Descending'} order
   */
  async verifyCandidateNamesSorted(order) {
    await expect(async () => {
      const skeletonCount = await this.recruitmentPage.skeletonLoader.count();
      expect(skeletonCount).toBe(0);

      const cellTexts = await this.recruitmentPage.candidateNameCells.allInnerTexts();
      const names = cellTexts.map((t) => t.split('\n')[0].trim()).filter(Boolean);
      expect(names.length).toBeGreaterThan(1);

      const sorted = [...names].sort((a, b) =>
        order === 'Ascending'
          ? a.localeCompare(b, undefined, { sensitivity: 'base' })
          : b.localeCompare(a, undefined, { sensitivity: 'base' })
      );
      expect(names).toEqual(sorted);
    }).toPass({ timeout: 25000 });
  }

  /**
   * Enter a repeated character string into the search box.
   * @param {string} char
   * @param {number} count
   */
  async enterRepeatedCharacter(char, count) {
    await this.enterCandidateName(char.repeat(count));
  }

  /** Verify zero candidates are displayed and the no-data message is shown. */
  async verifyNoDataMessageVisible() {
    await expect(this.recruitmentPage.tableHeaderCount).toContainText('(0)', { timeout: 20000 });
    await expect(this.recruitmentPage.noDataMessage).toBeVisible();
  }

  /** Verify zero candidate cards are shown in the list. */
  async verifyZeroCandidateCards() {
    await expect(this.recruitmentPage.candidateRows).toHaveCount(0);
  }

  /** Verify the search input remains visible and responsive. */
  async verifyPageResponsive() {
    await expect(this.recruitmentPage.searchInput).toBeVisible();
  }

  /** Verify no error toast is displayed on the page. */
  async verifyNoErrorToast() {
    await expect(this.recruitmentPage.errorToast).toHaveCount(0);
  }
}

module.exports = RecruitmentPageAction;
