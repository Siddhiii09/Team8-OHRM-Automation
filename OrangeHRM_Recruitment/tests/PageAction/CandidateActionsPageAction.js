const fs = require('fs');
const os = require('os');
const path = require('path');
const XLSX = require('xlsx');
const { expect } = require('@playwright/test');
const BaseClass = require('../BaseClass/BaseClass');
const CandidateActionsPageObject = require('../PageObject/CandidateActionsPageObject');

const SAMPLE_RESUME_PATH = path.resolve('tests/TestData/sampleResume.txt');
const DOWNLOAD_DIR = path.join(os.tmpdir(), 'pw-orangehrm-downloads');

class CandidateActionsPageAction extends BaseClass {
  /**
   * @param {import('playwright').Page} page
   */
  constructor(page) {
    super(page);
    this.actionsPage = new CandidateActionsPageObject(page);
  }

  /** Open the Recruitment (ATS) module from the left navigation menu. */
  async openRecruitmentModule() {
    await this.actionsPage.recruitmentMenu.click();
    await this.actionsPage.candidatesTab.waitFor({ state: 'visible', timeout: 90000 });
  }

  /** Click the Candidates tab and wait for the initial candidate list to load. */
  async clickCandidatesTab() {
    await this.actionsPage.candidatesTab.click();
    await this.actionsPage.searchInput.waitFor({ state: 'visible', timeout: 90000 });
    await this.actionsPage.skeletonLoader.first().waitFor({ state: 'detached', timeout: 90000 }).catch(() => {});
    await expect(this.actionsPage.candidateRows.first()).toContainText(/\w+/, { timeout: 90000 });
  }

  /**
   * Type a candidate name in the Search box, click Search, and wait for loading to settle.
   * @param {string} candidateName
   */
  async searchCandidate(candidateName) {
    await this.actionsPage.searchInput.fill('');
    await this.actionsPage.searchInput.fill(candidateName);
    await this.actionsPage.searchButton.click();
    await this.actionsPage.skeletonLoader.first().waitFor({ state: 'detached', timeout: 30000 }).catch(() => {});
  }

  /**
   * Search for a candidate so their row is visible in the table.
   * @param {string} candidateName
   */
  async findCandidate(candidateName) {
    await this.searchCandidate(candidateName);
    await expect(this.actionsPage.candidateRow(candidateName)).toBeVisible({ timeout: 30000 });
  }

  /**
   * Read the left-panel count for a given stage.
   * @param {string} stageName
   * @returns {Promise<number>}
   */
  async getStageCount(stageName) {
    const text = await this.actionsPage.stageFilterCount(stageName).innerText();
    return Number(text.trim());
  }

  /**
   * Add a candidate, optionally assigning the Sales Manager vacancy and sample resume.
   * @param {string} candidateName
   * @param {boolean} [withVacancyAndResume=true]
   */
  async _addCandidate(candidateName, withVacancyAndResume = true) {
    const [firstName, ...rest] = candidateName.split(' ');
    const lastName = rest.join(' ') || 'Candidate';

    await this.actionsPage.addCandidateButton.click();
    await this.actionsPage.modal.waitFor({ state: 'visible', timeout: 30000 });
    await this.actionsPage.modalSpinner.waitFor({ state: 'detached', timeout: 30000 }).catch(() => {});
    await this.actionsPage.firstNameInput.fill(firstName);
    await this.actionsPage.lastNameInput.fill(lastName);
    await this.actionsPage.emailInput.fill(`${firstName.toLowerCase()}.${lastName.toLowerCase()}@test.com`);

    if (withVacancyAndResume) {
      await this.actionsPage.vacancySelect.click();
      await this.actionsPage.vacancyOption('Sales Manager').click();
      await this.actionsPage.resumeInput.setInputFiles(SAMPLE_RESUME_PATH);
    }

    await this.actionsPage.saveButton.click();
    await this.actionsPage.modal.waitFor({ state: 'detached', timeout: 45000 });
    await this.actionsPage.skeletonLoader.first().waitFor({ state: 'detached', timeout: 45000 }).catch(() => {});
  }

  /**
   * Ensure at least one row for `candidateName` exists in `stageName`, adding one if needed.
   * @param {string} candidateName
   * @param {string} stageName
   */
  async ensureCandidateInStage(candidateName, stageName) {
    await this.searchCandidate(candidateName);

    const count = await this.actionsPage.candidateRowByStage(candidateName, stageName).count();
    if (count === 0) {
      await this._addCandidate(candidateName);
    }

    await this.resetSearch();
  }

  /**
   * Ensure `candidateName` exists in the list with an uploaded resume, adding one if missing.
   * @param {string} candidateName
   */
  async ensureCandidateWithResume(candidateName) {
    await this.searchCandidate(candidateName);

    const count = await this.actionsPage.candidateRow(candidateName).count();
    if (count === 0) {
      await this._addCandidate(candidateName);
      await this.searchCandidate(candidateName);
    }

    await expect(this.actionsPage.candidateRow(candidateName)).toBeVisible({ timeout: 30000 });
  }

  /**
   * Open the inline Stage dropdown for a candidate row currently in `fromStage`.
   * @param {string} candidateName
   * @param {string} [fromStage]
   */
  async openStageDropdown(candidateName, fromStage) {
    await this.findCandidate(candidateName);
    await this.actionsPage.stageSelectTrigger(candidateName, fromStage).click();
  }

  /**
   * Select a new stage from the candidate's Stage dropdown.
   * @param {string} candidateName
   * @param {string} stageName
   * @param {string} [fromStage]
   */
  async selectStage(candidateName, stageName, fromStage) {
    await this.actionsPage.stageOption(candidateName, stageName, fromStage).click();
  }

  /**
   * Clear the search box and click Search so the full list and left-panel counts reload.
   */
  async resetSearch() {
    await this.actionsPage.searchInput.fill('');
    await this.actionsPage.searchButton.click();
    await this.actionsPage.skeletonLoader.first().waitFor({ state: 'detached', timeout: 30000 }).catch(() => {});
  }

  /**
   * Verify the candidate's Stage column updated and the left-panel stage count increased by 1.
   * @param {string} candidateName
   * @param {string} expectedStage
   * @param {number} previousCount
   */
  async verifyStageUpdatedAndCountIncreased(candidateName, expectedStage, previousCount) {
    await expect(
      this.actionsPage.candidateRowByStage(candidateName, expectedStage)
    ).toBeVisible({ timeout: 20000 });
    await this.resetSearch();
    await expect(async () => {
      const updatedCount = await this.getStageCount(expectedStage);
      expect(updatedCount).toBe(previousCount + 1);
    }).toPass({ timeout: 20000 });
  }

  /**
   * Select the checkbox of a candidate row.
   * @param {string} candidateName
   */
  async selectCandidateCheckbox(candidateName) {
    await this.findCandidate(candidateName);
    await this.actionsPage.rowCheckbox(candidateName).click();
  }

  /** Click the bulk Actions dropdown trigger. */
  async clickActionsDropdown() {
    await this.actionsPage.actionsTrigger.click();
  }

  /**
   * Verify the selected count text and all expected Actions options are shown.
   * @param {string} selectedText
   * @param {string[]} expectedOptions
   */
  async verifySelectedCountAndActions(selectedText, expectedOptions) {
    const pattern = new RegExp(selectedText.trim().replace(/[()]/g, '\\$&').replace(/\s+/g, '\\s+'));
    await expect(this.actionsPage.selectedHeader).toContainText(pattern, { timeout: 10000 });

    for (const option of expectedOptions) {
      await expect(this.actionsPage.bulkActionsContainer).toContainText(option, { timeout: 10000 });
    }
  }

  /**
   * Save a Playwright Download to a temporary downloads directory.
   * @param {import('playwright').Download} download
   * @returns {Promise<{ fileName: string, filePath: string }>}
   */
  async _saveDownload(download) {
    fs.mkdirSync(DOWNLOAD_DIR, { recursive: true });
    const fileName = download.suggestedFilename();
    const filePath = path.join(DOWNLOAD_DIR, `${Date.now()}_${fileName}`);
    await download.saveAs(filePath);
    return { fileName, filePath };
  }

  /**
   * Ensure `candidateName` exists with a resume and open their row's three-dot menu.
   * @param {string} candidateName
   */
  async openThreeDotMenu(candidateName) {
    await this.ensureCandidateWithResume(candidateName);
    await this.actionsPage.threeDotButton(candidateName).click();
    await expect(this.actionsPage.downloadResumeOption).toBeVisible({ timeout: 10000 });
  }

  /**
   * Click Download Resume from the open three-dot menu and save the downloaded file.
   * @returns {Promise<{ fileName: string, filePath: string }>}
   */
  async downloadResume() {
    const [download] = await Promise.all([
      this.page.waitForEvent('download', { timeout: 30000 }),
      this.actionsPage.downloadResumeOption.click(),
    ]);
    return this._saveDownload(download);
  }

  /**
   * Verify a downloaded file exists, is non-empty, and can be read.
   * @param {{ fileName: string, filePath: string }} downloadInfo
   */
  async verifyDownloadedFileOpens(downloadInfo) {
    expect(fs.existsSync(downloadInfo.filePath)).toBe(true);
    const stats = fs.statSync(downloadInfo.filePath);
    expect(stats.size).toBeGreaterThan(0);
    const content = fs.readFileSync(downloadInfo.filePath);
    expect(content.length).toBeGreaterThan(0);
  }

  /**
   * Click the export button (`CSV` or `XLSX`) and save the downloaded file along with visible rows.
   * @param {string} format
   */
  async exportCandidates(format) {
    const screenRows = await this.actionsPage.candidateRows.allInnerTexts();
    const [download] = await Promise.all([
      this.page.waitForEvent('download', { timeout: 30000 }),
      this.actionsPage.exportButton(format).click(),
    ]);
    const saved = await this._saveDownload(download);
    return { ...saved, screenRows };
  }

  /**
   * Verify the exported CSV/XLSX file opens, matches the requested format, and contains screen candidates.
   * @param {{ fileName: string, filePath: string, screenRows: string[] }} exportInfo
   * @param {string} format
   */
  async verifyExportedFileMatchesScreen(exportInfo, format) {
    expect(exportInfo.fileName.toLowerCase()).toMatch(new RegExp(`\\.${format.toLowerCase()}$`));
    expect(fs.existsSync(exportInfo.filePath)).toBe(true);

    const workbook = XLSX.readFile(exportInfo.filePath);
    const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(firstSheet, { header: 1 });
    expect(rows.length).toBeGreaterThan(1);

    const headers = rows[0].map((cell) => String(cell || '').trim());
    const nameColIndex = headers.indexOf('Candidate Name');
    expect(nameColIndex).toBeGreaterThan(-1);

    const exportedNames = rows
      .slice(1)
      .map((row) => String(row[nameColIndex] || '').trim())
      .filter(Boolean);
    expect(exportedNames.length).toBeGreaterThan(0);

    for (const rowText of exportInfo.screenRows.slice(0, 5)) {
      const matched = exportedNames.some((name) => rowText.includes(name));
      expect(matched).toBe(true);
    }
  }

  /** Verify no candidate checkboxes are currently selected. */
  async ensureNoCandidateSelected() {
    const checkedCount = await this.actionsPage.checkedCheckboxes.count();
    expect(checkedCount).toBe(0);
  }

  /** Verify the bulk Actions button is not displayed when no candidate is selected. */
  async verifyBulkActionsHidden() {
    await expect(this.actionsPage.actionsTrigger).toBeHidden({ timeout: 10000 });
    expect(await this.actionsPage.bulkActionsContainer.count()).toBe(0);
  }

  /** Ensure "Active Vacancies Only" filter is unchecked so candidates without a vacancy appear. */
  async _includeInactiveOrNoVacancyCandidates() {
    await this.actionsPage.filterButton.click();
    await this.actionsPage.modal.waitFor({ state: 'visible', timeout: 15000 });
    await this.actionsPage.modalSpinner.waitFor({ state: 'detached', timeout: 30000 }).catch(() => {});
    if (await this.actionsPage.activeVacanciesOnlyCheckbox.isChecked()) {
      await this.actionsPage.activeVacanciesOnlyCheckbox.uncheck({ force: true });
    }
    await this.actionsPage.filterSubmitButton.click();
    await this.actionsPage.modal.waitFor({ state: 'detached', timeout: 30000 });
    await this.actionsPage.skeletonLoader.first().waitFor({ state: 'detached', timeout: 30000 }).catch(() => {});
  }

  /**
   * Inspect matching rows for `candidateName` and leave the three-dot menu open on one with no resume.
   * @param {string} candidateName
   * @returns {Promise<boolean>}
   */
  async _openRowMenuWithoutResume(candidateName) {
    const rows = this.actionsPage.candidateRows.filter({ hasText: candidateName });
    const count = await rows.count();
    for (let i = 0; i < count; i++) {
      await rows.nth(i).locator('button:has(i.bi-three-dots-vertical)').click();
      await expect(this.actionsPage.dropdownMenu.first()).toBeVisible({ timeout: 10000 });
      const optionCount = await this.actionsPage.downloadResumeOption.count();
      if (optionCount === 0 || (await this.actionsPage.downloadResumeOption.first().isDisabled())) {
        return true;
      }
      await this.page.mouse.click(5, 5);
      await expect(this.actionsPage.dropdownMenu).toBeHidden({ timeout: 5000 }).catch(() => {});
    }
    return false;
  }

  /**
   * Ensure a row for `candidateName` without a resume exists and open its three-dot menu.
   * @param {string} candidateName
   */
  async openThreeDotMenuWithoutResume(candidateName) {
    await this._includeInactiveOrNoVacancyCandidates();
    await this.searchCandidate(candidateName);

    let found = await this._openRowMenuWithoutResume(candidateName);
    if (!found) {
      await this._addCandidate(candidateName, false);
      await this.searchCandidate(candidateName);
      found = await this._openRowMenuWithoutResume(candidateName);
    }

    expect(found).toBe(true);
  }

  /** Verify Download Resume is unavailable or disabled so no resume can be downloaded. */
  async verifyDownloadResumeUnavailable() {
    await expect(this.actionsPage.dropdownMenu.first()).toBeVisible({ timeout: 10000 });
    const count = await this.actionsPage.downloadResumeOption.count();
    if (count > 0) {
      await expect(this.actionsPage.downloadResumeOption.first()).toBeDisabled();
    } else {
      expect(count).toBe(0);
    }
  }
}

module.exports = CandidateActionsPageAction;
