const { Given, When, Then } = require('@cucumber/cucumber');
const LoginPageAction = require('../../tests/PageAction/LoginPageAction');
const RecruitmentPageAction = require('../../tests/PageAction/RecruitmentPageAction');

const LOGIN_URL = 'https://apurvabirajdar-trials821.orangehrmlive.com/auth/login';
const USERNAME = 'admin';
const PASSWORD = '12345678';

Given('I am logged in to OrangeHRM', async function () {
  this.loginAction = new LoginPageAction(this.page);
  await this.loginAction.login(LOGIN_URL, USERNAME, PASSWORD);
});

Given('I go to the Recruitment module', async function () {
  this.recruitmentAction = new RecruitmentPageAction(this.page);
  await this.recruitmentAction.openRecruitmentModule();
});

Given('I open the Candidates tab', async function () {
  await this.recruitmentAction.clickCandidatesTab();
});

Given('I check the total number of candidates', async function () {
  this.allCandidatesCount = await this.recruitmentAction.getCandidateCount();
});

When('I type {string} into the search box', async function (candidateName) {
  await this.recruitmentAction.enterCandidateName(candidateName);
});

When('I paste {string} repeated {int} times into the search box', async function (char, count) {
  await this.recruitmentAction.enterRepeatedCharacter(char, count);
});

When('I click the search icon', async function () {
  await this.recruitmentAction.clickSearchIcon();
});

When('I clear the search box', async function () {
  await this.recruitmentAction.clearSearchBox();
});

When('I click the sort icon on the Candidate column', async function () {
  await this.recruitmentAction.clickCandidateSortIcon();
});

When('I pick {string}', async function (order) {
  await this.recruitmentAction.selectSortOption(order);
});

Then('I see {string} in the candidate list', async function (candidateName) {
  await this.recruitmentAction.verifyCandidateDisplayed(candidateName);
});

Then('every candidate shown has {string} in their name', async function (partialName) {
  await this.recruitmentAction.verifyAllCandidatesContain(partialName);
});

Then('the candidate count matches the full list again', async function () {
  await this.recruitmentAction.verifyCandidateCount(this.allCandidatesCount);
});

Then('the candidate names are listed from A to Z', async function () {
  await this.recruitmentAction.verifyCandidateNamesSorted('Ascending');
});

Then('the candidate names are listed from Z to A', async function () {
  await this.recruitmentAction.verifyCandidateNamesSorted('Descending');
});

Then('I see a no-results message', async function () {
  await this.recruitmentAction.verifyNoDataMessageVisible();
});

Then("I don't see any candidate cards", async function () {
  await this.recruitmentAction.verifyZeroCandidateCards();
});

Then("I don't see any candidate cards or error alerts", async function () {
  await this.recruitmentAction.verifyZeroCandidateCards();
  await this.recruitmentAction.verifyNoErrorToast();
});

Then("I don't see any candidate cards and the page stays responsive", async function () {
  await this.recruitmentAction.verifyZeroCandidateCards();
  await this.recruitmentAction.verifyPageResponsive();
});
