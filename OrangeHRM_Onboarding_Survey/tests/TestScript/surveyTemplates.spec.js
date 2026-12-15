const path = require('node:path');
const { test, expect } = require('@playwright/test');
const LoginPageAction = require('../PageAction/LoginPageAction');
const SurveyTemplatesPageAction = require('../PageAction/SurveyTemplatesPageAction');
const { readCsvFile } = require('../BaseLibrary/csvReader');

const CSV_PATH = path.resolve(__dirname, '../../test-data/surveyTemplatesData.csv');
const csvRows = readCsvFile(CSV_PATH);
const tc25Rows = csvRows.filter((row) => row.testCase === 'TC_Surveys_25');
const tc26Rows = csvRows.filter((row) => row.testCase === 'TC_Surveys_26');
const tc27Rows = csvRows.filter((row) => row.testCase === 'TC_Surveys_27');
const tc31Row = csvRows.find((row) => row.testCase === 'TC_Surveys_31') || { expected: 'Required' };
const tc32Row = csvRows.find((row) => row.testCase === 'TC_Surveys_32') || { value: 'Zzzz@123' };

async function loginAndOpenTemplates(page) {
  const loginAction = new LoginPageAction(page);
  const templateAction = new SurveyTemplatesPageAction(page);

  await loginAction.openLoginPage();
  await loginAction.login(
    process.env.ORANGEHRM_USER || 'admin',
    process.env.ORANGEHRM_PASS || '12345678'
  );
  await templateAction.openSurveyTemplates();
  return templateAction;
}

test.describe('TS_Surveys_04 - Survey Templates Creation and Search', () => {
  test('TC_Surveys_25: create survey templates with valid names from CSV', async ({ page }) => {
    test.setTimeout(240000);
    const templateAction = await loginAndOpenTemplates(page);

    for (const row of tc25Rows) {
      const listed = await templateAction.createSurveyTemplate(row.value);
      expect(listed).toBe(true);
    }
  });

  test('TC_Surveys_26: search template by exact name from CSV', async ({ page }) => {
    const templateAction = await loginAndOpenTemplates(page);

    for (const row of tc26Rows) {
      const displayed = await templateAction.searchTemplates(row.value);
      expect(displayed).toEqual([row.expected]);
      await templateAction.clearSearch();
    }
  });

  test('TC_Surveys_27: search template with lower, upper, and partial text from CSV', async ({ page }) => {
    const templateAction = await loginAndOpenTemplates(page);

    for (const row of tc27Rows) {
      const displayed = await templateAction.searchTemplates(row.value);
      expect(displayed.length).toBeGreaterThan(0);
      for (const name of displayed) {
        expect(name.toLowerCase()).toContain(row.expected.toLowerCase());
      }
      await templateAction.clearSearch();
    }
  });

  test('TC_Surveys_31: blank template name shows Required message and keeps modal open', async ({ page }) => {
    const templateAction = await loginAndOpenTemplates(page);
    const result = await templateAction.tryCreateBlankTemplate();

    expect(result.errorMessage).toMatch(new RegExp(tc31Row.expected, 'i'));
    expect(result.modalOpen).toBe(true);
    expect(result.currentUrl).toMatch(/\/app\/survey\/templates$/);
    expect(result.countAfter).toBe(result.countBefore);
  });

  test('TC_Surveys_32: non-existent template search shows zero cards and recovers after clear', async ({ page }) => {
    const templateAction = await loginAndOpenTemplates(page);
    const result = await templateAction.searchMissingTemplateAndClear(tc32Row.value);

    expect(result.cardsDuringSearch.length).toBe(0);
    expect(result.searchUrl).not.toMatch(/\/403|\/404/);
    expect(result.searchUrl).toMatch(/\/app\/survey\/templates/);
    expect(result.cardsAfterClear).toBe(result.baselineCount);
  });
});
