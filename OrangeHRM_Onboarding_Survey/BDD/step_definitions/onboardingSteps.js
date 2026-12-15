const assert = require('node:assert/strict');
const { Given, When, Then } = require('@cucumber/cucumber');
const LoginPageAction = require('../../tests/PageAction/LoginPageAction');
const OnboardingPageAction = require('../../tests/PageAction/OnboardingPageAction');
const testData = require('../../test-data/onboardingData.json');

async function typeMatchingQuery(world, query) {
  world.expectHeaderChange = true;
  const { selected } = await world.onboardingAction.enterSearchQuery(query);
  assert.equal(selected, true, `Expected autocomplete option for "${query}"`);
}

async function assertMatchingRecords(world, query, verifyCount) {
  world.filteredInfo = await world.onboardingAction.getRecordsCountInfo();
  const listDetails = await world.onboardingAction.getListDetails();

  if (verifyCount) {
    assert.match(world.filteredInfo.headerText, /^\(\d+\)\s+Preboarding New Hires? Found$/);
    assert.equal(listDetails.rowCount, world.filteredInfo.count, 'Header records count should match table rows');
  }

  assert.ok(listDetails.rows.length > 0, `Expected matching records for "${query}"`);
  for (const rowText of listDetails.rows) {
    assert.ok(
      rowText.toLowerCase().includes(query.toLowerCase()),
      `Expected row "${rowText}" to contain "${query}"`
    );
  }
}

Given('I am logged in to OrangeHRM', async function () {
  this.loginAction = new LoginPageAction(this.page);
  this.onboardingAction = new OnboardingPageAction(this.page);

  const username = process.env.ORANGEHRM_USER || testData.credentials.username;
  const password = process.env.ORANGEHRM_PASS || testData.credentials.password;

  await this.loginAction.openLoginPage(this.baseURL);
  await this.loginAction.login(username, password);
});

Given('I open the Onboarding page', async function () {
  await this.onboardingAction.navigateToOnboarding();
  this.initialInfo = await this.onboardingAction.getRecordsCountInfo();
  this.expectHeaderChange = true;
  assert.ok(this.initialInfo.count > 0, 'Expected initial onboarding records to be greater than 0');
});

When('I click the search box', async function () {
  await this.onboardingAction.clickSearchBox();
});

When('I type {string}', async function (query) {
  await typeMatchingQuery(this, query);
});

When('I type {string} in the search box', async function (query) {
  await typeMatchingQuery(this, query);
});

When('I type a missing name {string}', async function (missingName) {
  this.expectHeaderChange = false;
  const { selected, options } = await this.onboardingAction.enterSearchQuery(missingName);
  this.lastAutocompleteOptions = options;
  assert.equal(selected, false, `Did not expect match for "${missingName}"`);
});

When('I search for {string}', async function (name) {
  this.expectHeaderChange = true;
  await this.onboardingAction.clickSearchBox();
  await typeMatchingQuery(this, name);
  await this.onboardingAction.submitSearch({ previousHeaderText: this.initialInfo.headerText });
});

When('I click the search icon', async function () {
  const previousHeaderText = this.expectHeaderChange ? this.initialInfo.headerText : '';
  await this.onboardingAction.submitSearch({ previousHeaderText });
});

Then('I see records matching {string} with the updated count', async function (query) {
  await assertMatchingRecords(this, query, true);
});

Then('I see records matching {string}', async function (query) {
  await assertMatchingRecords(this, query, false);
});

Then(
  'I see email {string}, phone {string}, and joined date {string}',
  async function (expectedEmail, expectedContact, expectedJoinedDate) {
    this.filteredInfo = await this.onboardingAction.getRecordsCountInfo();
    assert.ok(this.filteredInfo.count > 0, 'Expected at least 1 matching row');

    const details = await this.onboardingAction.getRowDetails(0);
    assert.equal(details.email, expectedEmail, 'Email should match test data');
    assert.equal(details.contactNumber, expectedContact, 'Contact Number should match test data');
    assert.equal(details.joinedDate, expectedJoinedDate, 'Joined Date should match test data');
  }
);

Then('I see a no-results message', async function () {
  assert.ok(
    (this.lastAutocompleteOptions || []).some((o) => /no results found/i.test(o)),
    'Expected "No results found" message in autocomplete'
  );
});

Then("I don't see {string} in the list", async function (missingName) {
  const { rows } = await this.onboardingAction.getListDetails();
  assert.equal(rows.some((r) => r.toLowerCase().includes(missingName.toLowerCase())), false);
});

When('I clear the search box', async function () {
  const previousHeaderText =
    this.filteredInfo && this.filteredInfo.headerText !== this.initialInfo.headerText
      ? this.filteredInfo.headerText
      : '';
  await this.onboardingAction.clearSearchAndReset(previousHeaderText);
});

Then('I see the full list again', async function () {
  const resetInfo = await this.onboardingAction.getRecordsCountInfo();
  assert.equal(resetInfo.count, this.initialInfo.count, 'Expected full records count after clearing search');
});
