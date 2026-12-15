const assert = require('node:assert/strict');
const { Given, When, Then } = require('@cucumber/cucumber');
const LoginPageAction = require('../../tests/PageAction/LoginPageAction');
const OnboardingStageProgressPageAction = require('../../tests/PageAction/OnboardingStageProgressPageAction');
const stageProgressData = require('../../test-data/onboardingStageProgressData.json');

Given('I open the Preboarding new hires list', async function () {
  this.loginAction = new LoginPageAction(this.page);
  this.stageProgressAction = new OnboardingStageProgressPageAction(this.page);

  const username = process.env.ORANGEHRM_USER || stageProgressData.credentials.username;
  const password = process.env.ORANGEHRM_PASS || stageProgressData.credentials.password;

  await this.loginAction.openLoginPage(this.baseURL);
  await this.loginAction.login(username, password);
  await this.stageProgressAction.openPreboardingList();
});

When('I check the stage progress page for each new hire in the JSON file', async function () {
  this.openedSummaries = [];

  for (const newHire of stageProgressData.openProgressNewHires) {
    await this.stageProgressAction.openNewHireProgress(newHire);
    const summary = await this.stageProgressAction.getProgressSummary();
    this.openedSummaries.push({ newHire, summary });
    await this.stageProgressAction.goBackToList();
  }
});

Then('every selected new hire shows the Preboarding Stage Progress page', async function () {
  assert.equal(this.openedSummaries.length, stageProgressData.openProgressNewHires.length);

  for (const { newHire, summary } of this.openedSummaries) {
    assert.ok(summary.title.includes('Preboarding Stage Progress'), `Expected page title for ${newHire}`);
    assert.ok(summary.headerTitle.includes('Preboarding Stage Progress'), `Expected header title for ${newHire}`);
    assert.ok(
      summary.leftText.toLowerCase().includes(newHire.toLowerCase()),
      `Expected left panel to show "${newHire}"`
    );
  }
});

Given('I am on the stage progress page of a new hire', async function () {
  await this.stageProgressAction.openNewHireProgress(stageProgressData.defaultNewHire);
});

When('I switch to each new hire in the JSON file', async function () {
  this.switchedSummaries = [];

  for (const newHire of stageProgressData.switchNewHires) {
    await this.stageProgressAction.switchNewHire(newHire);
    const summary = await this.stageProgressAction.getProgressSummary();
    this.switchedSummaries.push({ newHire, summary });
  }
});

Then('every switched new hire shows their name and progress count', async function () {
  assert.equal(this.switchedSummaries.length, stageProgressData.switchNewHires.length);

  for (const { newHire, summary } of this.switchedSummaries) {
    assert.ok(
      summary.leftText.toLowerCase().includes(newHire.toLowerCase()),
      `Expected left panel to show "${newHire}"`
    );
    assert.match(summary.leftText, /\d+\/\d+/, `Expected progress count for "${newHire}"`);
  }
});

Given('I am on the stage progress page of the configured new hire', async function () {
  await this.stageProgressAction.openNewHireProgress(stageProgressData.stageDetailsNewHire);
});

When('I open each stage in the JSON file', async function () {
  this.stageResults = [];

  for (const stage of stageProgressData.stages) {
    const result = await this.stageProgressAction.selectStageAndReadDetails(stage);
    this.stageResults.push(result);
  }
});

Then('each stage shows its title, status, and content on the right panel', async function () {
  assert.equal(this.stageResults.length, stageProgressData.stages.length);

  for (const { stageTitle, rightText } of this.stageResults) {
    assert.ok(
      rightText.toLowerCase().includes(stageTitle.toLowerCase()),
      `Expected right panel to include stage title "${stageTitle}"`
    );
    assert.match(rightText, /Pending|Completed|In Progress|Approved|Submitted|Not Started/i, `Expected status for "${stageTitle}"`);
    assert.ok(rightText.length > stageTitle.length + 10, `Expected content for "${stageTitle}"`);
  }
});

When('I compare the list progress percentage and stage progress bar for each new hire in the JSON file', async function () {
  this.progressComparisons = [];

  for (const row of stageProgressData.progressComparisonData) {
    const listPercent = await this.stageProgressAction.getListProgressPercent(row.name);
    await this.stageProgressAction.openNewHireProgress(row.name);
    const details = await this.stageProgressAction.getProgressDetails();
    this.progressComparisons.push({ expected: row, listPercent, details });
    await this.stageProgressAction.goBackToList();
  }
});

Then("every new hire's progress count and filled segments match the list percentage", async function () {
  assert.equal(this.progressComparisons.length, stageProgressData.progressComparisonData.length);

  for (const { expected, listPercent, details } of this.progressComparisons) {
    assert.equal(listPercent, expected.listPercent, `List % mismatch for ${expected.name}`);
    assert.equal(details.progressCount, expected.progressCount, `Progress count mismatch for ${expected.name}`);
    assert.equal(details.totalSegments, 12, `Expected 12 progress bar segments for ${expected.name}`);
    assert.equal(details.filledSegments, expected.filledSegments, `Filled segments mismatch for ${expected.name}`);

    const [completed, total] = details.progressCount.split('/').map(Number);
    const computedPercent = `${Math.floor((completed / total) * 100)}%`;
    assert.equal(listPercent, computedPercent, `List % does not match ${details.progressCount} for ${expected.name}`);
  }
});

When('I look at the page header, left panel, and stage list', async function () {
  this.layoutDetails = await this.stageProgressAction.getLayoutDetails();
});

Then('I see the Preboarding Stage Progress layout and every stage has a title, subtitle, and status circle', async function () {
  const layout = this.layoutDetails;
  const expected = stageProgressData.layoutVerification;

  assert.equal(layout.pageTitle, expected.pageTitle);
  assert.equal(layout.switchVisible, true);
  assert.equal(layout.switchPlaceholder, expected.switchPlaceholder);
  assert.equal(layout.photoVisible, true);
  assert.ok(layout.newHireName.length > 0, 'Expected new hire name to be visible');
  assert.match(layout.progressCount, /^\d+\/12$/);
  assert.equal(layout.totalSegments, expected.totalSegments);

  const combinedStageText = layout.stages.map((s) => s.text).join('\n');
  for (const stageTitle of expected.expectedStages) {
    assert.ok(combinedStageText.includes(stageTitle), `Expected stage list to contain "${stageTitle}"`);
  }

  for (const stage of layout.stages) {
    assert.equal(stage.statusCircleVisible, true, `Expected status circle for stage "${stage.lines[0] || stage.text}"`);
    assert.ok(stage.lines.length >= 2, `Expected title and subtitle for stage "${stage.text}"`);
  }
});

When('I open the new hire without an email address and check the Welcome stage', async function () {
  await this.stageProgressAction.openNewHireProgress(stageProgressData.noEmailNewHire);
  this.welcomeSendCheck = await this.stageProgressAction.verifyWelcomeSendDisabled(stageProgressData.welcomeStageTitle);
});

Then('the Send button is disabled and clicking it does nothing', async function () {
  assert.equal(this.welcomeSendCheck.isDisabled, true);
  assert.equal(this.welcomeSendCheck.clickBlocked, true);
});

Then('no welcome email is sent and the stage stays Pending', async function () {
  assert.match(this.welcomeSendCheck.rightText, /Pending/i);
});

When('I type a name that does not exist into the Switch Preboarding New Hire box', async function () {
  this.missingSwitchResult = await this.stageProgressAction.searchMissingSwitchNewHire(stageProgressData.missingSwitchName);
});

Then('I see a no results message', async function () {
  assert.match(this.missingSwitchResult.dropdownText, /No results found/i);
});

Then('the current new hire stays the same and no error page appears', async function () {
  assert.equal(this.missingSwitchResult.afterName, this.missingSwitchResult.beforeName);
  assert.equal(this.missingSwitchResult.leftPanelVisible, true);
  assert.match(this.missingSwitchResult.pageUrl, /preboardingStageProgress/);
});
