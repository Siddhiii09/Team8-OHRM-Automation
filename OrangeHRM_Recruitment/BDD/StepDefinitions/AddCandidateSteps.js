const fs = require('fs');
const path = require('path');
const xlsx = require('xlsx');
const { Given, When, Then } = require('@cucumber/cucumber');
const { expect } = require('@playwright/test');
const LoginPageAction = require('../../tests/PageAction/LoginPageAction');
const AddCandidatePageAction = require('../../tests/PageAction/AddCandidatePageAction');

const LOGIN_URL = 'https://apurvabirajdar-trials821.orangehrmlive.com/auth/login';
const USERNAME = 'admin';
const PASSWORD = '12345678';

Given('I sign in to OrangeHRM to add candidates', async function () {
  this.loginAction = new LoginPageAction(this.page);
  await this.loginAction.login(LOGIN_URL, USERNAME, PASSWORD);
});

Given('I open Recruitment for adding candidates', async function () {
  this.addCandidateAction = new AddCandidatePageAction(this.page);
  await this.addCandidateAction.openRecruitmentModule();
});

Given('I am on the Candidates tab to add', async function () {
  await this.addCandidateAction.clickCandidatesTab();
});

When('I click the Add Candidate button', async function () {
  await this.addCandidateAction.openAddCandidateModal();
});

When(
  'I enter candidate details for {string} {string} with email {string}, contact {string}, and vacancy {string}',
  async function (firstName, lastName, email, contact, vacancy) {
    this.mandatoryOnly = false;
    await this.addCandidateAction.fillCandidateDetails({
      firstName,
      lastName,
      email,
      contact,
      vacancy,
    });
  }
);

When(
  'I enter mandatory candidate details for {string} {string} with email {string}',
  async function (firstName, lastName, email) {
    this.mandatoryOnly = true;
    await this.addCandidateAction.fillCandidateDetails({ firstName, lastName, email });
  }
);

When('I click Save on the Add Candidate form', async function () {
  await this.addCandidateAction.clickSave();
});

Then('I see the newly added candidate {string} in the Candidates list', async function (fullName) {
  await this.addCandidateAction.searchAndVerifyCandidate(fullName, {
    includeNoVacancy: Boolean(this.mandatoryOnly),
  });
});

When(
  'I add and verify each candidate from the Excel sheet {string}',
  async function (excelPath) {
    const workbook = xlsx.readFile(path.resolve(excelPath));
    const sheetName = workbook.SheetNames[0];
    const rows = xlsx.utils.sheet_to_json(workbook.Sheets[sheetName]);

    for (const row of rows) {
      await this.addCandidateAction.openAddCandidateModal();
      await this.addCandidateAction.fillCandidateDetails(row);
      await this.addCandidateAction.clickSave();
      await this.addCandidateAction.searchAndVerifyCandidate(`${row.firstName} ${row.lastName}`);
    }
    this.addedExcelCount = rows.length;
  }
);

Then('every candidate from the Excel sheet is added to the Candidates list', async function () {
  expect(this.addedExcelCount).toBeGreaterThan(0);
});

When(
  'I add and verify each candidate from the JSON file {string}',
  async function (jsonPath) {
    const rows = JSON.parse(fs.readFileSync(path.resolve(jsonPath), 'utf8'));

    for (const row of rows) {
      await this.addCandidateAction.openAddCandidateModal();
      await this.addCandidateAction.fillCandidateDetails(row);
      await this.addCandidateAction.clickSave();
      await this.addCandidateAction.searchAndVerifyCandidate(`${row.firstName} ${row.lastName}`);
    }
    this.addedJsonCount = rows.length;
  }
);

Then('every candidate from the JSON file is added to the Candidates list', async function () {
  expect(this.addedJsonCount).toBeGreaterThan(0);
});

When('I add and verify each candidate from the data table:', async function (dataTable) {
  const rows = dataTable.hashes();

  for (const row of rows) {
    await this.addCandidateAction.openAddCandidateModal();
    await this.addCandidateAction.fillCandidateDetails(row);
    await this.addCandidateAction.clickSave();
    await this.addCandidateAction.searchAndVerifyCandidate(`${row.firstName} ${row.lastName}`);
  }
  this.addedTableCount = rows.length;
});

Then('every candidate from the data table is added to the Candidates list', async function () {
  expect(this.addedTableCount).toBeGreaterThan(0);
});

When(
  'I enter candidate details with blank First Name, Last Name {string}, and Email {string}',
  async function (lastName, email) {
    await this.addCandidateAction.fillCandidateDetails({ lastName, email });
  }
);

When('I submit the Add Candidate form', async function () {
  await this.addCandidateAction.submitAddCandidateForm();
});

Then(
  'I see a {string} error for First Name and an email format error for Email',
  async function (firstNameError) {
    await this.addCandidateAction.verifyFieldValidationError('First Name', firstNameError);
    await this.addCandidateAction.verifyFieldValidationError(
      'Email',
      /Expected format:\s*admin@example\.com/i
    );
  }
);

Then('the candidate is not saved and the Add Candidate popup stays open', async function () {
  await this.addCandidateAction.verifyModalRemainsOpen();
});
