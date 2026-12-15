const path = require('node:path');
const { test, expect } = require('@playwright/test');
const LoginPageAction = require('../PageAction/LoginPageAction');
const SurveyCampaignsPageAction = require('../PageAction/SurveyCampaignsPageAction');
const { readExcelSheet } = require('../BaseLibrary/excelReader');

const EXCEL_PATH = path.resolve(__dirname, '../../test-data/surveyCampaignsData.xlsx');
const credentials = readExcelSheet(EXCEL_PATH, 'Config')[0] || {};
const tc09Rows = readExcelSheet(EXCEL_PATH, 'TC_Surveys_09');
const tc10Rows = readExcelSheet(EXCEL_PATH, 'TC_Surveys_10');
const tc11Rows = readExcelSheet(EXCEL_PATH, 'TC_Surveys_11');
const tc15Config = readExcelSheet(EXCEL_PATH, 'TC_Surveys_15')[0] || {};
const tc16Config = readExcelSheet(EXCEL_PATH, 'TC_Surveys_16')[0] || {};

async function loginAndOpenSurveyCampaigns(page) {
  const loginAction = new LoginPageAction(page);
  const surveyAction = new SurveyCampaignsPageAction(page);

  await loginAction.openLoginPage();
  await loginAction.login(
    process.env.ORANGEHRM_USER || credentials.username,
    process.env.ORANGEHRM_PASS || credentials.password
  );
  await surveyAction.openSurveyCampaigns();
  return surveyAction;
}

test.describe('TS_Surveys_02 - Survey Campaigns List and Sorting', () => {
  test('TC_Surveys_09: verify due date, anonymity, status, and locations from Excel', async ({ page }) => {
    const surveyAction = await loginAndOpenSurveyCampaigns(page);

    for (const expected of tc09Rows) {
      const actual = await surveyAction.findCampaignDetails(expected.Campaign);
      expect(actual).not.toBeNull();
      expect(actual.dueDate).toBe(expected['Due Date']);
      expect(actual.anonymity).toBe(expected.Anonymity);
      expect(actual.status).toBe(expected.Status);
      expect(actual.locations).toBe(expected.Locations);
    }
  });

  test('TC_Surveys_10: verify description and template from Excel', async ({ page }) => {
    const surveyAction = await loginAndOpenSurveyCampaigns(page);

    for (const expected of tc10Rows) {
      const actual = await surveyAction.findCampaignDetails(expected.Campaign);
      expect(actual).not.toBeNull();
      expect(actual.description).toBe(expected.Description);
      expect(actual.template).toBe(expected.Template);
    }
  });

  test('TC_Surveys_11: verify sorting by column and order without losing or duplicating records', async ({ page }) => {
    const surveyAction = await loginAndOpenSurveyCampaigns(page);
    const baselineRows = await surveyAction.getAllCampaignRows();
    const baselineNames = baselineRows.map((row) => row.campaignName);

    for (const paramSet of tc11Rows) {
      const sortedRows = await surveyAction.sortByColumn(paramSet.Column, paramSet.Order);
      const check = surveyAction.verifySortedRows(
        sortedRows,
        baselineNames,
        paramSet.Column,
        paramSet.Order
      );

      expect(check.sameCount).toBe(true);
      expect(check.noDuplicates).toBe(true);
      expect(check.allPresent).toBe(true);
      expect(check.ordered, `Sorted values for ${paramSet.Column} (${paramSet.Order}): ${check.values}`).toBe(true);
    }
  });

  test('TC_Surveys_15: cancelling delete keeps the campaign in the list', async ({ page }) => {
    const surveyAction = await loginAndOpenSurveyCampaigns(page);
    const targetCampaign = await surveyAction.resolveTargetCampaign(
      tc15Config.Campaign,
      tc15Config.FallbackCampaign
    );

    const result = await surveyAction.cancelDeleteCampaign(targetCampaign, tc15Config.CancelButton);
    expect(result.dialogText).toMatch(/Are you sure\?/i);
    expect(result.stillPresent).toBe(true);
  });

  test('TC_Surveys_16: Survey Campaigns page cannot be opened after logout', async ({ page }) => {
    const surveyAction = await loginAndOpenSurveyCampaigns(page);
    const result = await surveyAction.logoutAndVerifyProtectedUrl(tc16Config.CampaignsUrl);

    expect(result.urlAfterPaste).toMatch(/\/auth\//);
    expect(result.loginVisibleAfterPaste).toBe(true);
    expect(result.surveyRowsAfterPaste).toBe(0);

    expect(result.urlAfterBack).toMatch(/\/auth\//);
    expect(result.loginVisibleAfterBack).toBe(true);
    expect(result.surveyRowsAfterBack).toBe(0);
  });
});
