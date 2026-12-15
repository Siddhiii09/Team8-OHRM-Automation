const fs = require('fs');
const path = require('path');
const xlsx = require('xlsx');
const { Given, When, Then } = require('@cucumber/cucumber');
const { expect } = require('@playwright/test');
const LoginPageAction = require('../../tests/PageAction/LoginPageAction');
const VacanciesPageAction = require('../../tests/PageAction/VacanciesPageAction');

const LOGIN_URL = 'https://apurvabirajdar-trials821.orangehrmlive.com/auth/login';
const USERNAME = 'admin';
const PASSWORD = '12345678';

Given('I sign in to OrangeHRM as admin', async function () {
  this.loginAction = new LoginPageAction(this.page);
  await this.loginAction.login(LOGIN_URL, USERNAME, PASSWORD);
});

Given('I open the Recruitment section', async function () {
  this.vacanciesAction = new VacanciesPageAction(this.page);
  await this.vacanciesAction.openRecruitmentModule();
});

Given('I switch to the Vacancies tab', async function () {
  await this.vacanciesAction.clickVacanciesTab();
});

When('I search for each vacancy title from the Excel sheet {string}', async function (excelPath) {
  const workbook = xlsx.readFile(path.resolve(excelPath));
  const sheetName = workbook.SheetNames[0];
  const rows = xlsx.utils.sheet_to_json(workbook.Sheets[sheetName]);

  for (const row of rows) {
    await this.vacanciesAction.searchAndVerifyVacancy(row.vacancyTitle);
  }
  this.verifiedExcelCount = rows.length;
});

Then('every searched vacancy from the Excel sheet is shown in the list', async function () {
  expect(this.verifiedExcelCount).toBeGreaterThan(0);
});

When('I click the sort icon on the Vacancy column', async function () {
  await this.vacanciesAction.clickVacancySortIcon();
});

When('I choose {string} sort order', async function (order) {
  await this.vacanciesAction.selectSortOption(order);
});

Then('the vacancy titles are listed from A to Z', async function () {
  await this.vacanciesAction.verifyVacancyTitlesSorted('Ascending');
});

Then('the vacancy titles are listed from Z to A', async function () {
  await this.vacanciesAction.verifyVacancyTitlesSorted('Descending');
});

When('I search for each vacancy title from the CSV file {string}', async function (csvPath) {
  const lines = fs.readFileSync(path.resolve(csvPath), 'utf8').trim().split(/\r?\n/);
  const titles = lines.slice(1).map((line) => line.trim()).filter(Boolean);

  for (const title of titles) {
    await this.vacanciesAction.searchAndVerifyVacancy(title);
  }
  this.verifiedCsvCount = titles.length;
});

Then('every searched vacancy from the CSV file is shown in the list', async function () {
  expect(this.verifiedCsvCount).toBeGreaterThan(0);
});

When('I open the Filter Vacancies popup', async function () {
  await this.vacanciesAction.openFilterModal();
});

When('I select location {string}', async function (locationName) {
  await this.vacanciesAction.selectLocationFilter(locationName);
});

When('I type and pick hiring manager {string}', async function (managerName) {
  await this.vacanciesAction.selectHiringManagerFilter(managerName);
});

When('I click Search in the Filter Vacancies popup', async function () {
  await this.vacanciesAction.submitFilterModal();
});

Then('every vacancy shown is located at {string}', async function (locationName) {
  await this.vacanciesAction.verifyFilteredByLocation(locationName);
});

Then('every vacancy shown has hiring manager {string}', async function (managerName) {
  await this.vacanciesAction.verifyFilteredByHiringManager(managerName);
});

When('I hover on the {string} vacancy row', async function (title) {
  await this.vacanciesAction.hoverVacancyRow(title);
});

When('I click the View Candidates icon for {string}', async function (title) {
  await this.vacanciesAction.clickViewCandidatesIcon(title);
});

Then(
  'I see the stage-wise candidate count popup with {string} for {string}',
  async function (stage, title) {
    await this.vacanciesAction.verifyStageCandidateCountPopup(title, stage);
  }
);

When('I type {string} into the vacancy search box', async function (title) {
  await this.vacanciesAction.enterVacancyTitle(title);
});

When('I click the vacancy search icon', async function () {
  await this.vacanciesAction.clickSearchIcon();
});

Then('I see a no-records message for vacancies', async function () {
  await this.vacanciesAction.verifyNoVacanciesMessageVisible();
});

Then("I don't see any vacancy cards", async function () {
  await this.vacanciesAction.verifyZeroVacancyCards();
});

When('I enter From date {string} and To date {string}', async function (fromDate, toDate) {
  await this.vacanciesAction.enterFilterDates(fromDate, toDate);
});

When('I submit the Filter Vacancies form', async function () {
  await this.vacanciesAction.clickFilterSearch();
});

Then('I see a date range validation message', async function () {
  await this.vacanciesAction.verifyDateValidationMessageVisible();
});

Then('the filter is not applied and the popup stays open', async function () {
  await this.vacanciesAction.verifyFilterModalRemainsOpen();
});
