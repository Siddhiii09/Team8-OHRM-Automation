const path = require('node:path');
const { test, expect } = require('@playwright/test');
const LoginPageAction = require('../PageAction/LoginPageAction');
const SurveyReportsPageAction = require('../PageAction/SurveyReportsPageAction');
const { readExcelSheet } = require('../BaseLibrary/excelReader');

const EXCEL_PATH = path.resolve(__dirname, '../../test-data/surveyReportsData.xlsx');
const credentials = readExcelSheet(EXCEL_PATH, 'Config')[0] || {};
const tc17Rows = readExcelSheet(EXCEL_PATH, 'TC_Surveys_17');
const tc18Rows = readExcelSheet(EXCEL_PATH, 'TC_Surveys_18');
const tc19Rows = readExcelSheet(EXCEL_PATH, 'TC_Surveys_19');
const tc20Rows = readExcelSheet(EXCEL_PATH, 'TC_Surveys_20');
const tc23Row = readExcelSheet(EXCEL_PATH, 'TC_Surveys_23')[0] || {};
const tc24Row = readExcelSheet(EXCEL_PATH, 'TC_Surveys_24')[0] || {};

async function loginAndOpenCampaigns(page) {
  const loginAction = new LoginPageAction(page);
  const reportAction = new SurveyReportsPageAction(page);

  await loginAction.openLoginPage();
  await loginAction.login(
    process.env.ORANGEHRM_USER || credentials.username,
    process.env.ORANGEHRM_PASS || credentials.password
  );
  await reportAction.openSurveyCampaigns();
  return reportAction;
}

test.describe('TS_Surveys_03 - Survey Reports and Filters', () => {
  test('TC_Surveys_17: open Detailed and Summary reports with matching campaign name and tab', async ({ page }) => {
    const reportAction = await loginAndOpenCampaigns(page);

    for (const row of tc17Rows) {
      const result = await reportAction.openCampaignReportAndVerify(
        row.Campaign,
        row.Tooltip,
        row.ReportType
      );
      expect(result.hasExpectedTitle).toBe(true);
      expect(result.tabText).toBe(row.ReportType);
      await reportAction.goBackToCampaigns();
    }
  });

  test('TC_Surveys_18: filter Detailed Survey Report by Location, Job Title, and Employment Status', async ({ page }) => {
    const reportAction = await loginAndOpenCampaigns(page);
    await reportAction.openDetailedReport(tc18Rows[0].Campaign);

    for (const row of tc18Rows) {
      const result = await reportAction.applyMultiselectFilterAndGenerate(row.Filter, row.Value);
      expect(result.suggestionText.toLowerCase()).toBe(row.Value.toLowerCase());
      expect(
        /\(\d+\)\s*Records?\s*Found/i.test(result.recordsInfo) ||
          /No Results Found/i.test(result.recordsInfo) ||
          result.rowCount === 0
      ).toBe(true);
    }
  });

  test('TC_Surveys_19: filter Detailed Survey Report by Submission Status', async ({ page }) => {
    const reportAction = await loginAndOpenCampaigns(page);
    await reportAction.openDetailedReport(tc19Rows[0].Campaign);

    for (const row of tc19Rows) {
      const result = await reportAction.filterBySubmissionStatus(row.SubmissionStatus);
      expect(result.recordsInfo).toMatch(/\(\d+\)\s*Records?\s*Found/i);
      expect(result.bodyText).toContain(row.ExpectedParticipant);
      expect(result.bodyText).toContain(row.ExpectedStatus);
    }
  });

  test('TC_Surveys_20: export Detailed Survey Report in PDF, CSV, and XLSX formats', async ({ page }) => {
    const reportAction = await loginAndOpenCampaigns(page);
    await reportAction.openDetailedReport(tc20Rows[0].Campaign);
    await reportAction.generateReport();

    for (const row of tc20Rows) {
      const result = await reportAction.exportReportAndInspect(row.Format);
      expect(result.fileSize).toBeGreaterThan(0);
      expect(result.filename.toLowerCase()).toMatch(new RegExp(`\\.${row.Format.toLowerCase()}$`));
      expect(result.validContent).toBe(true);
    }
  });

  test('TC_Surveys_23: Summary Survey Report ignores non-existent Location filter', async ({ page }) => {
    const reportAction = await loginAndOpenCampaigns(page);
    await reportAction.openSummaryReport(tc23Row.Campaign);

    const result = await reportAction.testInvalidFilter(tc23Row.Filter, tc23Row.InvalidValue);
    expect(result.validSuggestions).toBe(0);
    expect(result.selectedChips).toBe(0);
    expect(result.currentUrl).not.toMatch(/\/403|\/404/);
  });

  test('TC_Surveys_24: Submitted status shows empty result when no participant has submitted', async ({ page }) => {
    const reportAction = await loginAndOpenCampaigns(page);
    await reportAction.openDetailedReport(tc24Row.Campaign);

    const result = await reportAction.filterBySubmissionStatus(tc24Row.SubmissionStatus);
    expect(result.recordsInfo).toMatch(/No Results Found|\(0\)\s*Records?\s*Found/i);
    expect(result.bodyText).not.toContain(tc24Row.ExcludedParticipant);
    expect(page.url()).not.toMatch(/\/403|\/404/);
  });
});
