const fs = require('fs');
const path = require('path');
const xlsx = require('xlsx');
const { Given, When, Then } = require('@cucumber/cucumber');
const { expect } = require('@playwright/test');
const LoginPageAction = require('../../tests/PageAction/LoginPageAction');
const CandidateFiltersPageAction = require('../../tests/PageAction/CandidateFiltersPageAction');

const LOGIN_URL = 'https://apurvabirajdar-trials821.orangehrmlive.com/auth/login';
const USERNAME = 'admin';
const PASSWORD = '12345678';

Given('I log in to OrangeHRM to filter candidates', async function () {
  this.loginAction = new LoginPageAction(this.page);
  await this.loginAction.login(LOGIN_URL, USERNAME, PASSWORD);
});

Given('I navigate to the Recruitment page', async function () {
  this.filtersAction = new CandidateFiltersPageAction(this.page);
  await this.filtersAction.openRecruitmentModule();
});

Given('I select the Candidates tab', async function () {
  await this.filtersAction.clickCandidatesTab();
});

When('I select the {string} stage in the left panel', async function (stageName) {
  this.expectedStageCount = await this.filtersAction.getFilterCount(stageName);
  await this.filtersAction.clickStageFilter(stageName);
});

Then(
  'I see only {string} candidates and the matching stage count',
  async function (stageName) {
    await this.filtersAction.verifyStageResults(stageName, this.expectedStageCount);
  }
);

When('I click {string} in the left panel', async function (filterName) {
  this.expectedAllCount = await this.filtersAction.getFilterCount(filterName);
  await this.filtersAction.clickStageFilter(filterName);
});

Then('I see the full candidate list with the All Candidates count', async function () {
  await this.filtersAction.verifyAllCandidatesCount(this.expectedAllCount);
});

When('I open the All Vacancies dropdown', async function () {
  await this.filtersAction.openAllVacanciesDropdown();
});

When('I choose {string} from the vacancy dropdown', async function (vacancyName) {
  await this.filtersAction.selectVacancy(vacancyName);
});

Then('I see only candidates who applied for {string}', async function (vacancyName) {
  await this.filtersAction.verifyVacancyFilteredResults(vacancyName);
});

When(
  'I filter candidates using each name from the Excel sheet {string}',
  async function (excelPath) {
    const workbook = xlsx.readFile(path.resolve(excelPath));
    const sheetName = workbook.SheetNames[0];
    const rows = xlsx.utils.sheet_to_json(workbook.Sheets[sheetName]);

    for (const row of rows) {
      await this.filtersAction.filterByCandidateAndVerify(row.candidateName);
    }
    this.verifiedExcelCandidateCount = rows.length;
  }
);

Then('every candidate from the Excel sheet is shown one by one', async function () {
  expect(this.verifiedExcelCandidateCount).toBeGreaterThan(1);
});

When(
  'I filter candidates using each name from the JSON file {string}',
  async function (jsonPath) {
    const rows = JSON.parse(fs.readFileSync(path.resolve(jsonPath), 'utf8'));

    for (const row of rows) {
      await this.filtersAction.filterByCandidateAndVerify(row.candidateName);
    }
    this.verifiedJsonCandidateCount = rows.length;
  }
);

Then('every candidate from the JSON file is shown one by one', async function () {
  expect(this.verifiedJsonCandidateCount).toBeGreaterThan(1);
});

When('I open the Filter Candidates popup', async function () {
  await this.filtersAction.openFilterModal();
});

When(
  'I enter Date Applied From {string} and To {string}',
  async function (fromDate, toDate) {
    await this.filtersAction.enterDateAppliedRange(fromDate, toDate);
  }
);

When('I submit the Filter Candidates form', async function () {
  await this.filtersAction.submitFilterModal();
});

Then(
  'every displayed candidate applied between {string} and {string}',
  async function (fromDate, toDate) {
    await this.filtersAction.verifyDateAppliedRange(fromDate, toDate);
  }
);

When(
  'I enter Search Text {string} and Job Title {string}',
  async function (searchText, jobTitle) {
    await this.filtersAction.enterSearchTextAndJobTitle(searchText, jobTitle);
  }
);

When('I click the Reset icon in Filter Candidates', async function () {
  await this.filtersAction.resetFilterModal();
});

Then('all Filter Candidates fields are cleared back to defaults', async function () {
  await this.filtersAction.verifyFilterFieldsCleared();
});

When('I click Search in Filter Candidates', async function () {
  await this.filtersAction.clickFilterSearch();
});

Then('I see date range error messages on both date fields', async function () {
  await this.filtersAction.verifyInvalidDateRangeErrors();
});

Then('the candidate filter is not applied and the popup stays open', async function () {
  await this.filtersAction.verifyFilterModalOpen();
});

When('I type {string} in the Candidate filter field', async function (candidateName) {
  await this.filtersAction.typeCandidateFilterName(candidateName);
});

Then('I see no matching hint for {string}', async function (candidateName) {
  await this.filtersAction.verifyNoCandidateHintShown(candidateName);
});

Then('the filter shows an invalid selection and returns no candidate', async function () {
  await this.filtersAction.verifyInvalidCandidateFilterNotSubmitted();
});
