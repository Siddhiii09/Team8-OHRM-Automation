const { Given, When, Then } = require('@cucumber/cucumber');
const LoginPageAction = require('../../tests/PageAction/LoginPageAction');
const CandidateActionsPageAction = require('../../tests/PageAction/CandidateActionsPageAction');

const LOGIN_URL = 'https://apurvabirajdar-trials821.orangehrmlive.com/auth/login';
const USERNAME = 'admin';
const PASSWORD = '12345678';

Given('I sign in to OrangeHRM for candidate actions', async function () {
  this.loginAction = new LoginPageAction(this.page);
  await this.loginAction.login(LOGIN_URL, USERNAME, PASSWORD);
});

Given('I go to Recruitment for candidate actions', async function () {
  this.actionsHandler = new CandidateActionsPageAction(this.page);
  await this.actionsHandler.openRecruitmentModule();
});

Given('I open Candidates tab for candidate actions', async function () {
  await this.actionsHandler.clickCandidatesTab();
});

When('I open the Stage dropdown for {string}', async function (candidateName) {
  await this.actionsHandler.ensureCandidateInStage(candidateName, 'Application Received');
  this.previousShortlistedCount = await this.actionsHandler.getStageCount('Shortlisted');
  await this.actionsHandler.openStageDropdown(candidateName, 'Application Received');
});

When('I change the stage of {string} to {string}', async function (candidateName, newStage) {
  await this.actionsHandler.selectStage(candidateName, newStage, 'Application Received');
});

Then(
  '{string} shows stage {string} and the {string} count increases by 1',
  async function (candidateName, expectedStage, countStage) {
    await this.actionsHandler.verifyStageUpdatedAndCountIncreased(
      candidateName,
      expectedStage,
      this.previousShortlistedCount
    );
  }
);

When('I select the checkbox for {string}', async function (candidateName) {
  await this.actionsHandler.selectCandidateCheckbox(candidateName);
});

When('I click the Actions dropdown', async function () {
  await this.actionsHandler.clickActionsDropdown();
});

Then('I see {string} and Actions lists {string}', async function (selectedText, optionsCsv) {
  const expectedOptions = optionsCsv.split(',').map((opt) => opt.trim());
  await this.actionsHandler.verifySelectedCountAndActions(selectedText, expectedOptions);
});

When('I open the three-dot menu for {string}', async function (candidateName) {
  await this.actionsHandler.openThreeDotMenu(candidateName);
});

When('I click Download Resume', async function () {
  this.downloadedResume = await this.actionsHandler.downloadResume();
});

Then('the resume file for {string} is downloaded and opens correctly', async function (candidateName) {
  await this.actionsHandler.verifyDownloadedFileOpens(this.downloadedResume);
});

When('I click the {string} export button on Candidates', async function (format) {
  this.exportedFile = await this.actionsHandler.exportCandidates(format);
});

Then('a {string} file is downloaded matching the candidates shown on screen', async function (format) {
  await this.actionsHandler.verifyExportedFileMatchesScreen(this.exportedFile, format);
});

When('no candidate checkbox is selected', async function () {
  await this.actionsHandler.ensureNoCandidateSelected();
});

Then('the Actions button is not displayed', async function () {
  await this.actionsHandler.verifyBulkActionsHidden();
});

Then('no bulk action can be performed', async function () {
  await this.actionsHandler.verifyBulkActionsHidden();
});

When('I open the three-dot menu for candidate without resume {string}', async function (candidateName) {
  await this.actionsHandler.openThreeDotMenuWithoutResume(candidateName);
});

Then('Download Resume is unavailable', async function () {
  await this.actionsHandler.verifyDownloadResumeUnavailable();
});

Then('no resume file is downloaded', async function () {
  await this.actionsHandler.verifyDownloadResumeUnavailable();
});
