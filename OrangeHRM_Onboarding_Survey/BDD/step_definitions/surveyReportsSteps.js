const assert = require('node:assert/strict');
const path = require('node:path');
const { Given, When, Then } = require('@cucumber/cucumber');
const LoginPageAction = require('../../tests/PageAction/LoginPageAction');
const SurveyReportsPageAction = require('../../tests/PageAction/SurveyReportsPageAction');
const { readExcelSheet } = require('../../tests/BaseLibrary/excelReader');

const EXCEL_PATH = path.resolve(__dirname, '../../test-data/surveyReportsData.xlsx');
const credentials = readExcelSheet(EXCEL_PATH, 'Config')[0] || {};
const tc17Rows = readExcelSheet(EXCEL_PATH, 'TC_Surveys_17');
const tc18Rows = readExcelSheet(EXCEL_PATH, 'TC_Surveys_18');
const tc19Rows = readExcelSheet(EXCEL_PATH, 'TC_Surveys_19');
const tc20Rows = readExcelSheet(EXCEL_PATH, 'TC_Surveys_20');
const tc23Row = readExcelSheet(EXCEL_PATH, 'TC_Surveys_23')[0] || {};
const tc24Row = readExcelSheet(EXCEL_PATH, 'TC_Surveys_24')[0] || {};

Given('I open the Survey Campaigns page for reports', async function () {
  this.loginAction = new LoginPageAction(this.page);
  this.reportAction = new SurveyReportsPageAction(this.page);

  const username = process.env.ORANGEHRM_USER || credentials.username;
  const password = process.env.ORANGEHRM_PASS || credentials.password;

  await this.loginAction.openLoginPage(this.baseURL);
  await this.loginAction.login(username, password);
  await this.reportAction.openSurveyCampaigns();
});

When('I open each campaign report from the Excel sheet', async function () {
  this.reportResults = [];

  for (const row of tc17Rows) {
    const result = await this.reportAction.openCampaignReportAndVerify(
      row.Campaign,
      row.Tooltip,
      row.ReportType
    );
    this.reportResults.push({ row, result });
    await this.reportAction.goBackToCampaigns();
  }
});

Then('every report shows the campaign title and report tab name', async function () {
  assert.equal(this.reportResults.length, tc17Rows.length);

  for (const { row, result } of this.reportResults) {
    assert.equal(
      result.hasExpectedTitle,
      true,
      `Expected page title "${result.expectedTitle}" to be displayed`
    );
    assert.equal(
      result.tabText,
      row.ReportType,
      `Expected active tab to show "${row.ReportType}"`
    );
  }
});

Given('I open the Detailed Survey Report for filtering', async function () {
  await this.reportAction.openDetailedReport(tc18Rows[0].Campaign);
});

When('I apply each filter value from the Excel sheet and click Generate', async function () {
  this.filterResults = [];

  for (const row of tc18Rows) {
    const result = await this.reportAction.applyMultiselectFilterAndGenerate(row.Filter, row.Value);
    this.filterResults.push({ row, result });
  }
});

Then('every filter shows its suggestion and updates the report records', async function () {
  assert.equal(this.filterResults.length, tc18Rows.length);

  for (const { row, result } of this.filterResults) {
    assert.equal(
      result.suggestionText.toLowerCase(),
      row.Value.toLowerCase(),
      `Expected suggestion "${row.Value}" for ${row.Filter}`
    );
    const updatedCleanly =
      /\(\d+\)\s*Records?\s*Found/i.test(result.recordsInfo) ||
      /No Results Found/i.test(result.recordsInfo) ||
      result.rowCount === 0;
    assert.equal(updatedCleanly, true, `Expected filtered records result for ${row.Filter}`);
  }
});

Given('I open the Detailed Survey Report for submission status filtering', async function () {
  await this.reportAction.openDetailedReport(tc19Rows[0].Campaign);
});

When('I select each Submission Status from the Excel sheet and click Generate', async function () {
  this.submissionResults = [];

  for (const row of tc19Rows) {
    const result = await this.reportAction.filterBySubmissionStatus(row.SubmissionStatus);
    this.submissionResults.push({ row, result });
  }
});

Then('every Submission Status shows the expected records and updated count', async function () {
  assert.equal(this.submissionResults.length, tc19Rows.length);

  for (const { row, result } of this.submissionResults) {
    assert.match(
      result.recordsInfo,
      /\(\d+\)\s*Records?\s*Found/i,
      `Expected records count for Submission Status "${row.SubmissionStatus}"`
    );
    assert.ok(
      result.bodyText.includes(row.ExpectedParticipant),
      `Expected participant "${row.ExpectedParticipant}" for Submission Status "${row.SubmissionStatus}"`
    );
    assert.ok(
      result.bodyText.includes(row.ExpectedStatus),
      `Expected status "${row.ExpectedStatus}" for Submission Status "${row.SubmissionStatus}"`
    );
  }
});

Given('I open the Detailed Survey Report and click Generate', async function () {
  await this.reportAction.openDetailedReport(tc20Rows[0].Campaign);
  await this.reportAction.generateReport();
});

When('I export the report in each format from the Excel sheet', async function () {
  this.exportResults = [];

  for (const row of tc20Rows) {
    const result = await this.reportAction.exportReportAndInspect(row.Format);
    this.exportResults.push(result);
  }
});

Then('every exported file downloads in its format and matches the screen data', async function () {
  assert.equal(this.exportResults.length, tc20Rows.length);

  for (const result of this.exportResults) {
    assert.ok(result.fileSize > 0, `Expected non-empty downloaded ${result.format} file`);
    assert.ok(
      result.filename.toLowerCase().endsWith(`.${result.format.toLowerCase()}`),
      `Expected .${result.format.toLowerCase()} filename, got "${result.filename}"`
    );
    assert.equal(result.validContent, true, `Expected valid exported content for ${result.format}`);
  }
});

Given('I open the Summary Survey Report of a campaign', async function () {
  await this.reportAction.openSummaryReport(tc23Row.Campaign);
});

When('I type an invalid Location from the Excel sheet and click Generate', async function () {
  this.invalidFilterResult = await this.reportAction.testInvalidFilter(
    tc23Row.Filter,
    tc23Row.InvalidValue
  );
});

Then('no matching location suggestion appears', async function () {
  assert.equal(this.invalidFilterResult.validSuggestions, 0);
});

Then('the invalid value is not added as a filter and no error page appears', async function () {
  assert.equal(this.invalidFilterResult.selectedChips, 0);
  assert.doesNotMatch(this.invalidFilterResult.currentUrl, /\/403|\/404/);
});

Given('I open the Detailed Survey Report for submitted status check', async function () {
  await this.reportAction.openDetailedReport(tc24Row.Campaign);
});

When('I choose Submitted in Submission Status and click Generate', async function () {
  this.submittedResult = await this.reportAction.filterBySubmissionStatus(tc24Row.SubmissionStatus);
});

Then('I see an empty Submitted result with no participants', async function () {
  assert.match(this.submittedResult.recordsInfo, /No Results Found|\(0\)\s*Records?\s*Found/i);
  assert.equal(this.submittedResult.bodyText.includes(tc24Row.ExcludedParticipant), false);
});

Then('no error page appears', async function () {
  assert.doesNotMatch(this.page.url(), /\/403|\/404/);
});
