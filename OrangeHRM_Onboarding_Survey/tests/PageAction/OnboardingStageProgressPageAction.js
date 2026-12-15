const BasePage = require('../BaseLibrary/BasePage');
const OnboardingStageProgressPageObject = require('../PageObject/OnboardingStageProgressPageObject');

/**
 * Page Actions for TS_Onboarding_02 (Preboarding Stage Progress).
 */
class OnboardingStageProgressPageAction extends BasePage {
  /**
   * @param {import('playwright').Page} listPage
   */
  constructor(listPage) {
    super(listPage);
    this.po = new OnboardingStageProgressPageObject(listPage);
    this.progressPage = null;
  }

  /**
   * Open Onboarding > Preboarding list and wait for rows to finish loading.
   */
  async openPreboardingList() {
    await this.po.onboardingMenuLink.waitFor({ state: 'visible', timeout: 60000 });
    await this.po.onboardingMenuLink.click();
    await this.page.waitForURL('**/preboarding/preboardingEmployees**', { waitUntil: 'domcontentloaded', timeout: 45000 });
    await this.po.recordsHeader.waitFor({ state: 'visible', timeout: 45000 });
    try {
      await this.waitForSkeletonsToClear(35000);
    } catch {
      await this.page.reload({ waitUntil: 'domcontentloaded', timeout: 45000 });
      await this.po.recordsHeader.waitFor({ state: 'visible', timeout: 45000 });
      await this.waitForSkeletonsToClear(45000);
    }
    await this.po.tableRows.first().waitFor({ state: 'visible', timeout: 30000 });
  }

  /**
   * Click a new hire row in the list and wait for the Stage Progress tab to load.
   * @param {string} newHireName
   * @returns {Promise<import('playwright').Page>}
   */
  async openNewHireProgress(newHireName) {
    const link = this.po.newHireLink(newHireName);
    await link.waitFor({ state: 'visible', timeout: 30000 });

    const [newTab] = await Promise.all([
      this.page.context().waitForEvent('page', { timeout: 30000 }),
      link.click(),
    ]);

    this.progressPage = newTab;
    await this.progressPage.waitForLoadState('domcontentloaded', { timeout: 30000 });
    await this.waitForProgressReady();
    return this.progressPage;
  }

  /**
   * Wait until the Stage Progress left panel has rendered its content.
   */
  async waitForProgressReady() {
    const ui = this.po.forProgressPage(this.progressPage);
    await ui.leftPanel.waitFor({ state: 'visible', timeout: 45000 });
    await this.progressPage.waitForFunction(
      () => {
        const left = document.querySelector('.preboarding-stage-progress-left-panel')?.innerText || '';
        const rightSpinner = document.querySelector('.preboarding-stage-progress-right-panel .oxd-loading-spinner');
        return /\d+\/\d+/.test(left) && !rightSpinner;
      },
      null,
      { timeout: 45000 }
    );
    await this.progressPage.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {});
  }

  /**
   * Read the Stage Progress page title and left panel text.
   * @returns {Promise<{ title: string, headerTitle: string, leftText: string }>}
   */
  async getProgressSummary() {
    await this.waitForProgressReady();
    const ui = this.po.forProgressPage(this.progressPage);
    return {
      title: await this.progressPage.title(),
      headerTitle: ((await ui.pageTitle.innerText()) || '').trim(),
      leftText: ((await ui.leftPanel.innerText()) || '').trim(),
    };
  }

  /**
   * Close the Stage Progress tab and return to the Preboarding list page.
   */
  async goBackToList() {
    if (this.progressPage && !this.progressPage.isClosed()) {
      await this.progressPage.close();
    }
    this.progressPage = null;
    await this.page.bringToFront();
  }

  /**
   * Click the Switch Preboarding New Hire input, select a new hire, and wait for the panel to update.
   * @param {string} newHireName
   */
  async switchNewHire(newHireName) {
    const ui = this.po.forProgressPage(this.progressPage);
    await ui.switchInput.waitFor({ state: 'visible', timeout: 30000 });

    const selectFromDropdown = async () => {
      await ui.switchInput.click();
      await ui.switchInput.fill('');
      await ui.switchInput.fill(newHireName);

      const targetOption = ui.switchOptions.filter({ hasText: newHireName }).first();
      await targetOption.waitFor({ state: 'visible', timeout: 15000 });
      await this.progressPage.waitForTimeout(300);
      await targetOption.click();
    };

    try {
      await selectFromDropdown();
      await this.progressPage.waitForFunction(
        (expected) =>
          (document.querySelector('.preboarding-employee-name')?.innerText || '')
            .toLowerCase()
            .includes(expected.toLowerCase()),
        newHireName,
        { timeout: 15000 }
      );
    } catch {
      const currentName = ((await ui.newHireName.innerText().catch(() => '')) || '').trim();
      if (!currentName.toLowerCase().includes(newHireName.toLowerCase())) {
        await selectFromDropdown();
        await this.progressPage.waitForFunction(
          (expected) =>
            (document.querySelector('.preboarding-employee-name')?.innerText || '')
              .toLowerCase()
              .includes(expected.toLowerCase()),
          newHireName,
          { timeout: 30000 }
        );
      }
    }

    await this.waitForProgressReady();
  }

  /**
   * Click a stage on the left panel and wait for the right panel to finish loading.
   * @param {string} stageLabel
   * @returns {Promise<{ stageTitle: string, rightText: string }>}
   */
  async selectStageAndReadDetails(stageLabel) {
    const stageTitle = stageLabel.split('(')[0].trim();
    const ui = this.po.forProgressPage(this.progressPage);

    const stageItem = ui.stageItem(stageTitle);
    await stageItem.waitFor({ state: 'visible', timeout: 20000 });
    await stageItem.click();

    await this.progressPage.waitForFunction(
      (title) => {
        const right = document.querySelector('.preboarding-stage-progress-right-panel');
        const spinner = right?.querySelector('.oxd-loading-spinner');
        return right && !spinner && (right.innerText || '').toLowerCase().includes(title.toLowerCase());
      },
      stageTitle,
      { timeout: 30000 }
    );

    const rightText = ((await ui.rightPanel.innerText()) || '').trim();
    return { stageTitle, rightText };
  }

  /**
   * Reads the Progress percentage cell for a new hire on the Preboarding list.
   */
  async getListProgressPercent(newHireName) {
    const cell = this.po.newHireProgressCell(newHireName);
    await cell.waitFor({ state: 'visible', timeout: 15000 });
    return ((await cell.innerText()) || '').trim();
  }

  /**
   * Reads the x/12 progress count and progress bar segments on the stage progress page.
   */
  async getProgressDetails() {
    const ui = this.po.forProgressPage(this.progressPage);
    await ui.progressCount.waitFor({ state: 'visible', timeout: 15000 });
    const progressCount = ((await ui.progressCount.innerText()) || '').trim();
    const totalSegments = await ui.progressSegments.count();
    const filledSegments = await ui.filledProgressSegments.count();
    return { progressCount, totalSegments, filledSegments };
  }

  /**
   * Collects layout elements, stage titles/subtitles, and status circles on the progress page.
   */
  async getLayoutDetails() {
    const ui = this.po.forProgressPage(this.progressPage);
    const pageTitle = ((await ui.pageTitle.innerText()) || '').trim();
    const switchVisible = await ui.switchInput.isVisible();
    const switchPlaceholder = await ui.switchInput.getAttribute('placeholder');
    const photoVisible = await ui.newHirePhoto.isVisible();
    const newHireName = ((await ui.newHireName.innerText()) || '').trim();
    const { progressCount, totalSegments } = await this.getProgressDetails();

    const stepCount = await ui.stageSteps.count();
    const stages = [];
    for (let i = 0; i < stepCount; i++) {
      const step = ui.stageSteps.nth(i);
      const text = ((await step.innerText()) || '').trim();
      const statusCircleVisible = await step.locator('.preboarding-step-status').isVisible();
      const lines = text.split('\n').map((s) => s.trim()).filter(Boolean);
      stages.push({ text, lines, statusCircleVisible });
    }

    return {
      pageTitle,
      switchVisible,
      switchPlaceholder,
      photoVisible,
      newHireName,
      progressCount,
      totalSegments,
      stages,
    };
  }

  /**
   * Opens Welcome New Hire stage, checks Send is disabled, tries to click it, and reads right panel status.
   */
  async verifyWelcomeSendDisabled(stageTitle) {
    await this.selectStageAndReadDetails(stageTitle);
    const ui = this.po.forProgressPage(this.progressPage);
    await ui.sendButton.waitFor({ state: 'visible', timeout: 15000 });

    const isDisabled = await ui.sendButton.isDisabled();
    let clickBlocked = false;
    try {
      await ui.sendButton.click({ timeout: 1500 });
    } catch {
      clickBlocked = true;
    }

    const rightText = ((await ui.rightPanel.innerText()) || '').trim();
    return { isDisabled, clickBlocked, rightText };
  }

  /**
   * Types a non-existent name into Switch Preboarding New Hire and reads suggestions and current state.
   */
  async searchMissingSwitchNewHire(missingName) {
    const ui = this.po.forProgressPage(this.progressPage);
    const beforeName = ((await ui.newHireName.innerText()) || '').trim();

    await ui.switchInput.click();
    await ui.switchInput.fill('');
    await ui.switchInput.fill(missingName);

    try {
      await ui.switchDropdown.waitFor({ state: 'visible', timeout: 10000 });
    } catch {
      await ui.switchInput.click();
      await ui.switchInput.fill('');
      await ui.switchInput.fill(missingName);
      await ui.switchDropdown.waitFor({ state: 'visible', timeout: 15000 });
    }

    // Allow autocomplete "Searching...." state to resolve to "No results found"
    await this.progressPage.waitForFunction(
      () => {
        const el = document.querySelector('.preboarding-stage-progress-quick-search-wrapper .oxd-autocomplete-dropdown');
        const txt = (el?.innerText || '').trim();
        return txt.length > 0 && !/searching/i.test(txt);
      },
      null,
      { timeout: 15000 }
    );

    const dropdownText = ((await ui.switchDropdown.innerText()) || '').trim();
    const afterName = ((await ui.newHireName.innerText()) || '').trim();
    const pageUrl = this.progressPage.url();
    const leftPanelVisible = await ui.leftPanel.isVisible();

    return { beforeName, afterName, dropdownText, pageUrl, leftPanelVisible };
  }
}

module.exports = OnboardingStageProgressPageAction;
