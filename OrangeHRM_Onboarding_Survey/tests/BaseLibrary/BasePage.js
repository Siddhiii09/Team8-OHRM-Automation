/**
 * Base page helper wrapping common Playwright interactions.
 */
class BasePage {
    /**
     * @param {import('playwright').Page} page
     */
    constructor(page) {
      this.page = page;
    }

    /**
     * Navigate to a path or URL.
     * @param {string} urlOrPath
     */
    async navigateTo(urlOrPath) {
      await this.page.goto(urlOrPath, { waitUntil: 'domcontentloaded', timeout: 60000 });
    }

    /**
     * Click a locator after waiting for it to be visible.
     * @param {import('playwright').Locator} locator
     */
    async clickElement(locator) {
      await locator.waitFor({ state: 'visible', timeout: 30000 });
      await locator.click();
    }

    /**
     * Fill text into an input locator.
     * @param {import('playwright').Locator} locator
     * @param {string} value
     */
    async fillInput(locator, value) {
      await locator.waitFor({ state: 'visible', timeout: 30000 });
      await locator.fill(value);
    }

    /**
     * Clear an input locator.
     * @param {import('playwright').Locator} locator
     */
    async clearInput(locator) {
      await locator.waitFor({ state: 'visible', timeout: 30000 });
      await locator.fill('');
    }

    /**
     * Wait until all OXD loading skeletons disappear from the page.
     * @param {number} [timeout=30000]
     */
    async waitForSkeletonsToClear(timeout = 30000) {
      await this.page.waitForFunction(
        () => document.querySelectorAll('.oxd-skeleton').length === 0,
        null,
        { timeout }
      );
    }
  }

module.exports = BasePage;
