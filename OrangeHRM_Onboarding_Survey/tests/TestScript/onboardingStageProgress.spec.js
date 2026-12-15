const { test, expect } = require('@playwright/test');
const LoginPageAction = require('../PageAction/LoginPageAction');
const OnboardingStageProgressPageAction = require('../PageAction/OnboardingStageProgressPageAction');
const testData = require('../../test-data/onboardingStageProgressData.json');

async function loginAndOpenPreboarding(page) {
  const loginAction = new LoginPageAction(page);
  const progressAction = new OnboardingStageProgressPageAction(page);

  const username = process.env.ORANGEHRM_USER || testData.credentials.username;
  const password = process.env.ORANGEHRM_PASS || testData.credentials.password;

  await loginAction.openLoginPage();
  await loginAction.login(username, password);
  await progressAction.openPreboardingList();
  return progressAction;
}

test.describe('TS_Onboarding_02 - Preboarding Stage Progress', () => {
  test('TC_Onboarding_10: opening a new hire opens their Stage Progress page', async ({ page }) => {
    const progressAction = await loginAndOpenPreboarding(page);

    for (const newHire of testData.openProgressNewHires) {
      await progressAction.openNewHireProgress(newHire);
      const summary = await progressAction.getProgressSummary();

      expect(summary.title).toContain('Preboarding Stage Progress');
      expect(summary.headerTitle).toContain('Preboarding Stage Progress');
      expect(summary.leftText.toLowerCase()).toContain(newHire.toLowerCase());

      await progressAction.goBackToList();
    }
  });

  test('TC_Onboarding_11: switching new hire updates name and progress count', async ({ page }) => {
    const progressAction = await loginAndOpenPreboarding(page);
    await progressAction.openNewHireProgress(testData.defaultNewHire);

    for (const newHire of testData.switchNewHires) {
      await progressAction.switchNewHire(newHire);
      const summary = await progressAction.getProgressSummary();

      expect(summary.leftText.toLowerCase()).toContain(newHire.toLowerCase());
      expect(summary.leftText).toMatch(/\d+\/\d+/);
    }
  });

  test('TC_Onboarding_12: selecting each stage shows its title, status, and content', async ({ page }) => {
    const progressAction = await loginAndOpenPreboarding(page);
    await progressAction.openNewHireProgress(testData.stageDetailsNewHire);

    for (const stage of testData.stages) {
      const { stageTitle, rightText } = await progressAction.selectStageAndReadDetails(stage);

      expect(rightText.toLowerCase()).toContain(stageTitle.toLowerCase());
      expect(rightText).toMatch(/Pending|Completed|In Progress|Approved|Submitted|Not Started/i);
      expect(rightText.length).toBeGreaterThan(stageTitle.length + 10);
    }
  });

  test('TC_Onboarding_13: progress count matches list percentage and filled bar segments', async ({ page }) => {
    const progressAction = await loginAndOpenPreboarding(page);

    for (const row of testData.progressComparisonData) {
      const listPercent = await progressAction.getListProgressPercent(row.name);
      await progressAction.openNewHireProgress(row.name);
      const details = await progressAction.getProgressDetails();

      expect(listPercent).toBe(row.listPercent);
      expect(details.progressCount).toBe(row.progressCount);
      expect(details.totalSegments).toBe(12);
      expect(details.filledSegments).toBe(row.filledSegments);

      const [completed, total] = details.progressCount.split('/').map(Number);
      expect(listPercent).toBe(`${Math.floor((completed / total) * 100)}%`);

      await progressAction.goBackToList();
    }
  });

  test('TC_Onboarding_14: Preboarding Stage Progress page displays all layout items and stages', async ({ page }) => {
    const progressAction = await loginAndOpenPreboarding(page);
    await progressAction.openNewHireProgress(testData.defaultNewHire);

    const layout = await progressAction.getLayoutDetails();
    const expected = testData.layoutVerification;

    expect(layout.pageTitle).toBe(expected.pageTitle);
    expect(layout.switchVisible).toBe(true);
    expect(layout.switchPlaceholder).toBe(expected.switchPlaceholder);
    expect(layout.photoVisible).toBe(true);
    expect(layout.newHireName.length).toBeGreaterThan(0);
    expect(layout.progressCount).toMatch(/^\d+\/12$/);
    expect(layout.totalSegments).toBe(expected.totalSegments);

    const combinedStageText = layout.stages.map((s) => s.text).join('\n');
    for (const stageTitle of expected.expectedStages) {
      expect(combinedStageText).toContain(stageTitle);
    }

    for (const stage of layout.stages) {
      expect(stage.statusCircleVisible).toBe(true);
      expect(stage.lines.length).toBeGreaterThanOrEqual(2);
    }
  });

  test('TC_Onboarding_16: Welcome Send button is disabled for a new hire without email', async ({ page }) => {
    const progressAction = await loginAndOpenPreboarding(page);
    await progressAction.openNewHireProgress(testData.noEmailNewHire);

    const result = await progressAction.verifyWelcomeSendDisabled(testData.welcomeStageTitle);
    expect(result.isDisabled).toBe(true);
    expect(result.clickBlocked).toBe(true);
    expect(result.rightText).toMatch(/Pending/i);
  });

  test('TC_Onboarding_17: Switch Preboarding New Hire shows no suggestions for non-existent name', async ({ page }) => {
    const progressAction = await loginAndOpenPreboarding(page);
    await progressAction.openNewHireProgress(testData.defaultNewHire);

    const result = await progressAction.searchMissingSwitchNewHire(testData.missingSwitchName);
    expect(result.dropdownText).toMatch(/No results found/i);
    expect(result.afterName).toBe(result.beforeName);
    expect(result.leftPanelVisible).toBe(true);
    expect(result.pageUrl).toMatch(/preboardingStageProgress/);
  });
});
