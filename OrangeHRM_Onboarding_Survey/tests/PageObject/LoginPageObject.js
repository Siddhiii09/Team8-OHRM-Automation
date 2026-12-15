/**
 * Page Object for the OrangeHRM Login page.
 */
class LoginPageObject {
  /**
   * @param {import('playwright').Page} page
   */
  constructor(page) {
    this.page = page;
    this.usernameInput = page.locator('#txtUsername');
    this.passwordInput = page.locator('#txtPassword');
    this.loginButton = page.locator('button[type="submit"]');
  }
}

module.exports = LoginPageObject;
