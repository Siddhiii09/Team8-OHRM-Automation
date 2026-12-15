const assert = require('node:assert/strict');
const path = require('node:path');
const { Given, When, Then } = require('@cucumber/cucumber');
const LoginPageAction = require('../../tests/PageAction/LoginPageAction');
const SurveyTemplatesPageAction = require('../../tests/PageAction/SurveyTemplatesPageAction');
const { readCsvFile } = require('../../tests/BaseLibrary/csvReader');

const CSV_PATH = path.resolve(__dirname, '../../test-data/surveyTemplatesData.csv');
const csvRows = readCsvFile(CSV_PATH);
const tc25Rows = csvRows.filter((row) => row.testCase === 'TC_Surveys_25');

Given('I open the Survey Templates page', async function () {
  this.loginAction = new LoginPageAction(this.page);
  this.templateAction = new SurveyTemplatesPageAction(this.page);

  const username = process.env.ORANGEHRM_USER || 'admin';
  const password = process.env.ORANGEHRM_PASS || '12345678';

  await this.loginAction.openLoginPage(this.baseURL);
  await this.loginAction.login(username, password);
  await this.templateAction.openSurveyTemplates();
});

When('I create every survey template listed in the CSV file', async function () {
  this.createdTemplateResults = [];

  for (const row of tc25Rows) {
    const listed = await this.templateAction.createSurveyTemplate(row.value);
    this.createdTemplateResults.push({ name: row.value, listed });
  }
});

Then('every created template appears on the Survey Templates page', async function () {
  assert.equal(this.createdTemplateResults.length, tc25Rows.length);

  for (const item of this.createdTemplateResults) {
    assert.equal(item.listed, true, `Expected created template "${item.name}" to appear in the list`);
  }
});

When('I search for each template name in the table', async function (dataTable) {
  this.exactSearchResults = [];

  for (const row of dataTable.hashes()) {
    const displayed = await this.templateAction.searchTemplates(row.searchText);
    this.exactSearchResults.push({
      searchText: row.searchText,
      expectedTemplate: row.expectedTemplate,
      displayed,
    });
    await this.templateAction.clearSearch();
  }
});

Then('only the matching template is displayed for each search', async function () {
  for (const item of this.exactSearchResults) {
    assert.equal(
      item.displayed.length,
      1,
      `Expected only 1 template for "${item.searchText}", got ${JSON.stringify(item.displayed)}`
    );
    assert.equal(item.displayed[0], item.expectedTemplate);
  }
});

When('I search templates using each text in the table', async function (dataTable) {
  this.partialSearchResults = [];

  for (const row of dataTable.hashes()) {
    const displayed = await this.templateAction.searchTemplates(row.searchText);
    this.partialSearchResults.push({
      searchText: row.searchText,
      expectedMatch: row.expectedMatch,
      displayed,
    });
    await this.templateAction.clearSearch();
  }
});

Then('matching templates are displayed regardless of letter case or partial text', async function () {
  for (const item of this.partialSearchResults) {
    assert.ok(
      item.displayed.length > 0,
      `Expected at least one matching template for "${item.searchText}"`
    );
    for (const name of item.displayed) {
      assert.ok(
        name.toLowerCase().includes(item.expectedMatch.toLowerCase()),
        `Expected "${name}" to match "${item.expectedMatch}" for search "${item.searchText}"`
      );
    }
  }
});

When('I open Add Survey Template and click Save with a blank name', async function () {
  this.blankTemplateResult = await this.templateAction.tryCreateBlankTemplate();
});

Then('I see a required-field message under Name', async function () {
  assert.match(this.blankTemplateResult.errorMessage, /Required/i);
});

Then('the pop-up stays open and no new template is created', async function () {
  assert.equal(this.blankTemplateResult.modalOpen, true);
  assert.match(this.blankTemplateResult.currentUrl, /\/app\/survey\/templates$/);
  assert.equal(this.blankTemplateResult.countAfter, this.blankTemplateResult.countBefore);
});

When('I search for a non-existent template name and clear the Search box', async function (dataTable) {
  const row = dataTable.hashes()[0];
  this.missingTemplateResult = await this.templateAction.searchMissingTemplateAndClear(row.searchText);
});

Then('no template card is displayed and no error page appears', async function () {
  assert.equal(this.missingTemplateResult.cardsDuringSearch.length, 0);
  assert.doesNotMatch(this.missingTemplateResult.searchUrl, /\/403|\/404/);
  assert.match(this.missingTemplateResult.searchUrl, /\/app\/survey\/templates/);
});

Then('all templates are shown again after clearing the Search box', async function () {
  assert.equal(
    this.missingTemplateResult.cardsAfterClear,
    this.missingTemplateResult.baselineCount
  );
});
