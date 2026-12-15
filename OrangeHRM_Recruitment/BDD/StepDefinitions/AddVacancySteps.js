const { Given, When, Then } = require('@cucumber/cucumber');
const LoginPageAction = require('../../tests/PageAction/LoginPageAction');
const AddVacancyPageAction = require('../../tests/PageAction/AddVacancyPageAction');

const LOGIN_URL = 'https://apurvabirajdar-trials821.orangehrmlive.com/auth/login';
const USERNAME = 'admin';
const PASSWORD = '12345678';

Given('I log in to OrangeHRM for adding vacancies', async function () {
  this.loginAction = new LoginPageAction(this.page);
  await this.loginAction.login(LOGIN_URL, USERNAME, PASSWORD);
});

Given('I open Recruitment for adding vacancies', async function () {
  this.addVacancyAction = new AddVacancyPageAction(this.page);
  await this.addVacancyAction.openRecruitmentModule();
});

Given('I open the Vacancies tab', async function () {
  await this.addVacancyAction.clickVacanciesTab();
});

When('I click Add Vacancy', async function () {
  await this.addVacancyAction.clickAddVacancy();
});

When('I enter the vacancy details', async function (dataTable) {
  const details = dataTable.rowsHash();
  this.createdVacancy = details.vacancy;
  await this.addVacancyAction.enterVacancyDetails(details);
});

When('I click Save and Continue', async function () {
  await this.addVacancyAction.clickSaveAndContinue();
});

Then('the vacancy is saved, Workflow opens, and {string} appears in Vacancies', async function (vacancyName) {
  await this.addVacancyAction.verifyWorkflowOpenedAndVacancyListed(vacancyName);
});
