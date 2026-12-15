const assert = require('node:assert/strict');
const path = require('node:path');
const { Given, When, Then } = require('@cucumber/cucumber');
const LoginPageAction = require('../../tests/PageAction/LoginPageAction');
const SurveyCampaignsPageAction = require('../../tests/PageAction/SurveyCampaignsPageAction');
const { readExcelSheet } = require('../../tests/BaseLibrary/excelReader');

const EXCEL_PATH = path.resolve(__dirname, '../../test-data/surveyCampaignsData.xlsx');
const configRows = readExcelSheet(EXCEL_PATH, 'Config');
const credentials = configRows[0] || {};
const tc09Rows = readExcelSheet(EXCEL_PATH, 'TC_Surveys_09');
const tc10Rows = readExcelSheet(EXCEL_PATH, 'TC_Surveys_10');
const tc11Rows = readExcelSheet(EXCEL_PATH, 'TC_Surveys_11');
const tc15Config = readExcelSheet(EXCEL_PATH, 'TC_Surveys_15')[0] || {};
const tc16Config = readExcelSheet(EXCEL_PATH, 'TC_Surveys_16')[0] || {};

Given('I open the Survey Campaigns page', async function () {
  this.loginAction = new LoginPageAction(this.page);
  this.surveyAction = new SurveyCampaignsPageAction(this.page);

  const username = process.env.ORANGEHRM_USER || credentials.username;
  const password = process.env.ORANGEHRM_PASS || credentials.password;

  await this.loginAction.openLoginPage(this.baseURL);
  await this.loginAction.login(username, password);
  await this.surveyAction.openSurveyCampaigns();
});

When("I check each campaign's schedule and status details from the Excel sheet", async function () {
  this.tc09Results = [];

  for (const expected of tc09Rows) {
    const actual = await this.surveyAction.findCampaignDetails(expected.Campaign);
    this.tc09Results.push({ expected, actual });
  }
});

Then("every campaign's due date, anonymity, status, and locations match the Excel data", async function () {
  assert.equal(this.tc09Results.length, tc09Rows.length);

  for (const { expected, actual } of this.tc09Results) {
    assert.ok(actual, `Expected campaign "${expected.Campaign}" to be listed`);
    assert.equal(actual.dueDate, expected['Due Date']);
    assert.equal(actual.anonymity, expected.Anonymity);
    assert.equal(actual.status, expected.Status);
    assert.equal(actual.locations, expected.Locations);
  }
});

When("I check each campaign's description and template from the Excel sheet", async function () {
  this.tc10Results = [];

  for (const expected of tc10Rows) {
    const actual = await this.surveyAction.findCampaignDetails(expected.Campaign);
    this.tc10Results.push({ expected, actual });
  }
});

Then("every campaign's description and template match the Excel data", async function () {
  assert.equal(this.tc10Results.length, tc10Rows.length);

  for (const { expected, actual } of this.tc10Results) {
    assert.ok(actual, `Expected campaign "${expected.Campaign}" to be listed`);
    assert.equal(actual.description, expected.Description);
    assert.equal(actual.template, expected.Template);
  }
});

When('I sort the survey campaigns using every parameter set in the Excel sheet', async function () {
  const baselineRows = await this.surveyAction.getAllCampaignRows();
  const baselineNames = baselineRows.map((row) => row.campaignName);
  this.tc11Results = [];

  for (const paramSet of tc11Rows) {
    const sortedRows = await this.surveyAction.sortByColumn(paramSet.Column, paramSet.Order);
    const check = this.surveyAction.verifySortedRows(
      sortedRows,
      baselineNames,
      paramSet.Column,
      paramSet.Order
    );
    this.tc11Results.push({ paramSet, check });
  }
});

Then('every sort order arranges the records correctly without losing or duplicating any campaign', async function () {
  assert.equal(this.tc11Results.length, tc11Rows.length);

  for (const { paramSet, check } of this.tc11Results) {
    assert.equal(check.sameCount, true, `Record count changed on ${paramSet.Column} - ${paramSet.Order}`);
    assert.equal(check.noDuplicates, true, `Duplicate record found on ${paramSet.Column} - ${paramSet.Order}`);
    assert.equal(check.allPresent, true, `Missing record on ${paramSet.Column} - ${paramSet.Order}`);
    assert.equal(
      check.ordered,
      true,
      `Expected ${paramSet.Column} (${paramSet.Order}), got: ${JSON.stringify(check.values)}`
    );
  }
});

When('I select the campaign, click Delete Selected, and click Cancel on the confirmation popup', async function () {
  const targetCampaign = await this.surveyAction.resolveTargetCampaign(
    tc15Config.Campaign,
    tc15Config.FallbackCampaign
  );
  this.cancelDeleteResult = await this.surveyAction.cancelDeleteCampaign(
    targetCampaign,
    tc15Config.CancelButton
  );
});

Then('I see a confirmation message before cancelling', async function () {
  assert.match(this.cancelDeleteResult.dialogText, /Are you sure\?/i);
});

Then('the campaign is not deleted and stays in the list', async function () {
  assert.equal(
    this.cancelDeleteResult.stillPresent,
    true,
    `Expected campaign "${this.cancelDeleteResult.campaignName}" to stay in the list after cancelling delete`
  );
});

When('I log out and try to reopen the Survey Campaigns URL directly and with the Back button', async function () {
  this.logoutResult = await this.surveyAction.logoutAndVerifyProtectedUrl(tc16Config.CampaignsUrl);
});

Then('I am sent back to the login page', async function () {
  assert.match(this.logoutResult.urlAfterPaste, /\/auth\//);
  assert.equal(this.logoutResult.loginVisibleAfterPaste, true);
  assert.match(this.logoutResult.urlAfterBack, /\/auth\//);
  assert.equal(this.logoutResult.loginVisibleAfterBack, true);
});

Then('no survey campaign data is visible', async function () {
  assert.equal(this.logoutResult.surveyRowsAfterPaste, 0);
  assert.equal(this.logoutResult.surveyRowsAfterBack, 0);
});
