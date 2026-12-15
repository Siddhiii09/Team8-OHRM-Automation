/**
 * Page Object for Onboarding > Preboarding and Preboarding Stage Progress pages.
 */
class OnboardingStageProgressPageObject {
  /**
   * @param {import('playwright').Page} listPage
   */
  constructor(listPage) {
    this.listPage = listPage;
    this.onboardingMenuLink = listPage.locator('a[href="#/preboarding/preboardingEmployees"]').first();
    this.recordsHeader = listPage.locator('h5.orangehrm-table-header-text');
    this.tableRows = listPage.locator('.oxd-table-body .oxd-table-row');
  }

  /**
   * Locator for a new hire link inside the Preboarding list table.
   * @param {string} name
   * @returns {import('playwright').Locator}
   */
  newHireLink(name) {
    return this.tableRows.filter({ hasText: name }).first().locator('a.oxd-table-cell-link').first();
  }

  newHireProgressCell(name) {
    return this.tableRows.filter({ hasText: name }).first().locator('.oxd-table-cell').nth(6);
  }

  /**
   * Locators scoped to the Stage Progress tab.
   * @param {import('playwright').Page} progressPage
   */
  forProgressPage(progressPage) {
    return {
      pageTitle: progressPage.locator('.page-title, li.page-title').first(),
      leftPanel: progressPage.locator('.preboarding-stage-progress-left-panel'),
      rightPanel: progressPage.locator('.preboarding-stage-progress-right-panel'),
      rightSpinner: progressPage.locator('.preboarding-stage-progress-right-panel .oxd-loading-spinner'),
      switchInput: progressPage.locator('.preboarding-stage-progress-quick-search-wrapper input[data-test="searchInput"]'),
      switchOptions: progressPage.locator('.preboarding-stage-progress-quick-search-wrapper .oxd-autocomplete-option'),
      switchDropdown: progressPage.locator('.preboarding-stage-progress-quick-search-wrapper .oxd-autocomplete-dropdown'),
      newHirePhoto: progressPage.locator('.preboarding-stage-progress-left-panel .profile-image-card .img-tag'),
      newHireName: progressPage.locator('.preboarding-stage-progress-left-panel .preboarding-employee-name'),
      progressCount: progressPage.locator('.preboarding-stage-progress-left-panel .preboarding-progress-percentage'),
      progressSegments: progressPage.locator('.preboarding-stage-progress-left-panel .preboarding-progress-chip'),
      filledProgressSegments: progressPage.locator('.preboarding-stage-progress-left-panel .preboarding-progress-chip.--completed'),
      stageSteps: progressPage.locator('.preboarding-stage-progress-left-panel .preboarding-step'),
      sendButton: progressPage.locator('.preboarding-stage-progress-right-panel button:has-text("Send")'),
      stageItem: (stageTitle) =>
        progressPage.locator('.preboarding-stage-progress-left-panel').getByText(stageTitle, { exact: false }).first(),
    };
  }
}

module.exports = OnboardingStageProgressPageObject;
