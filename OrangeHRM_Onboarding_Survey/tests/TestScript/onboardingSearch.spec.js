const { test, expect } = require('@playwright/test');
const LoginPageAction = require('../PageAction/LoginPageAction');
const OnboardingPageAction = require('../PageAction/OnboardingPageAction');
const testData = require('../../test-data/onboardingData.json');

/**
 * Log in and navigate to the Onboarding page, returning action instance and initial records info.
 * @param {import('@playwright/test').Page} page
 */
async function openOnboardingPage(page) {
  const loginAction = new LoginPageAction(page);
  const onboardingAction = new OnboardingPageAction(page);

  const username = process.env.ORANGEHRM_USER || testData.credentials.username;
  const password = process.env.ORANGEHRM_PASS || testData.credentials.password;

  await loginAction.openLoginPage();
  await loginAction.login(username, password);
  await onboardingAction.navigateToOnboarding();

  const initialInfo = await onboardingAction.getRecordsCountInfo();
  expect(initialInfo.count).toBeGreaterThan(0);

  return { onboardingAction, initialInfo };
}

test.describe('Onboarding Page - Search and Record Verification', () => {
  test('should search each name from test data, verify list and records count, and clear the search box', async ({ page }) => {
    const { onboardingAction, initialInfo } = await openOnboardingPage(page);

    for (const row of testData.onboardingSearchData) {
      // 1. Click the Search box
      await onboardingAction.clickSearchBox();

      // 2. Enter <Name> from the test data
      const selected = await onboardingAction.enterSearchName(row.name);
      expect(selected, `Expected autocomplete option for "${row.name}"`).toBe(true);

      // 3. Click the search icon
      await onboardingAction.submitSearch({ previousHeaderText: initialInfo.headerText });

      // 4. Check the list and the records count
      const filteredInfo = await onboardingAction.getRecordsCountInfo();
      const listDetails = await onboardingAction.getListDetails();

      expect(filteredInfo.headerText).toMatch(/^\(\d+\)\s+Preboarding New Hires? Found$/);
      expect(filteredInfo.count).toBeGreaterThan(0);
      expect(listDetails.rowCount).toBe(filteredInfo.count);
      for (const rowText of listDetails.rows) {
        expect(rowText.toLowerCase()).toContain(row.name.toLowerCase());
      }

      // 5. Clear the box and repeat for each data row
      await onboardingAction.clearSearchAndReset(filteredInfo.headerText);
      const resetInfo = await onboardingAction.getRecordsCountInfo();
      expect(resetInfo.count).toBe(initialInfo.count);
    }
  });

  test('should search each text from test data, check list and records count, and clear the search box', async ({ page }) => {
    const { onboardingAction, initialInfo } = await openOnboardingPage(page);

    for (const row of testData.textSearchData) {
      // 1. Click the Search box
      await onboardingAction.clickSearchBox();

      // 2. Enter <Text> from the test data
      const { selected, options } = await onboardingAction.enterSearchQuery(row.text);
      expect(selected, `Expected autocomplete match=${row.shouldMatch} for "${row.text}"`).toBe(row.shouldMatch);

      // 3. Click the search icon
      await onboardingAction.submitSearch({
        previousHeaderText: row.shouldMatch ? initialInfo.headerText : '',
      });

      // 4. Check the list and the records count
      const filteredInfo = await onboardingAction.getRecordsCountInfo();
      const listDetails = await onboardingAction.getListDetails();

      expect(filteredInfo.headerText).toMatch(/^\(\d+\)\s+Preboarding New Hires? Found$/);
      expect(listDetails.rowCount).toBe(filteredInfo.count);

      if (row.shouldMatch) {
        expect(filteredInfo.count).toBeGreaterThan(0);
        for (const rowText of listDetails.rows) {
          expect(rowText.toLowerCase()).toContain(row.text.toLowerCase());
        }
      } else {
        expect(options.some((o) => /no results found/i.test(o))).toBe(true);
        expect(filteredInfo.count).toBe(initialInfo.count);
      }

      // 5. Clear the box and repeat for each data row
      const prevHeader = filteredInfo.headerText !== initialInfo.headerText ? filteredInfo.headerText : '';
      await onboardingAction.clearSearchAndReset(prevHeader);
      const resetInfo = await onboardingAction.getRecordsCountInfo();
      expect(resetInfo.count).toBe(initialInfo.count);
    }
  });

  test('should search each name from test data and verify Email, Contact Number and Joined Date', async ({ page }) => {
    const { onboardingAction, initialInfo } = await openOnboardingPage(page);

    for (const row of testData.employeeDetailsData) {
      // 1. Search <Name> from the test data
      await onboardingAction.clickSearchBox();
      const selected = await onboardingAction.enterSearchName(row.name);
      expect(selected, `Expected autocomplete option for "${row.name}"`).toBe(true);
      await onboardingAction.submitSearch({ previousHeaderText: initialInfo.headerText });

      // 2. Read Email, Contact Number and Joined Date
      const filteredInfo = await onboardingAction.getRecordsCountInfo();
      expect(filteredInfo.count).toBeGreaterThan(0);
      const details = await onboardingAction.getRowDetails(0);

      // 3. Compare them with the test data
      expect(details.name.toLowerCase()).toContain(row.name.toLowerCase());
      expect(details.email).toBe(row.email);
      expect(details.contactNumber).toBe(row.contactNumber);
      expect(details.joinedDate).toBe(row.joinedDate);

      // 4. Clear and repeat for each data row
      await onboardingAction.clearSearchAndReset(filteredInfo.headerText);
      const resetInfo = await onboardingAction.getRecordsCountInfo();
      expect(resetInfo.count).toBe(initialInfo.count);
    }
  });

  test('should enter Search Text, check the list, clear box, and repeat for each parameter set', async ({ page }) => {
    const { onboardingAction, initialInfo } = await openOnboardingPage(page);

    for (const searchText of testData.searchTextParams) {
      // 1. Enter <Search Text> in the Search box
      const { selected } = await onboardingAction.enterSearchQuery(searchText);
      expect(selected).toBe(true);

      // 2. Click the search icon
      await onboardingAction.submitSearch({ previousHeaderText: initialInfo.headerText });

      // 3. Check the list
      const { rows } = await onboardingAction.getListDetails();
      expect(rows.length).toBeGreaterThan(0);
      expect(rows.every((r) => r.toLowerCase().includes(searchText.toLowerCase()))).toBe(true);

      // 4. Clear the box and repeat
      const currentInfo = await onboardingAction.getRecordsCountInfo();
      await onboardingAction.clearSearchAndReset(currentInfo.headerText);
    }
  });

  test('should validate search with a name that does not exist', async ({ page }) => {
    const { onboardingAction } = await openOnboardingPage(page);

    for (const missingName of testData.nonExistentNames) {
      // 1. Click the Search box
      await onboardingAction.clickSearchBox();

      // 2. Enter the test data
      const { selected, options } = await onboardingAction.enterSearchQuery(missingName);
      expect(selected).toBe(false);
      expect(options.some((o) => /no results found/i.test(o))).toBe(true);

      // 3. Click the search icon
      await onboardingAction.submitSearch();
      const { rows } = await onboardingAction.getListDetails();
      expect(rows.some((r) => r.toLowerCase().includes(missingName.toLowerCase()))).toBe(false);
    }
  });
});
