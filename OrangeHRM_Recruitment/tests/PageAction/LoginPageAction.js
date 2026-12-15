const BaseClass = require('../BaseClass/BaseClass');
const LoginPageObject = require('../PageObject/LoginPageObject');

class LoginPageAction extends BaseClass {
  /**
   * @param {import('playwright').Page} page
   */
  constructor(page) {
    super(page);
    this.loginPage = new LoginPageObject(page);
  }

  /**
   * Log in to OrangeHRM with the given credentials.
   * @param {string} url
   * @param {string} username
   * @param {string} password
   */
  async login(url, username, password) {
    await this.navigateTo(url);
    await this.loginPage.usernameInput.fill(username);
    await this.loginPage.passwordInput.fill(password);
    await this.loginPage.loginButton.click();
    await this.page.locator('#menu_item_193').first().waitFor({ state: 'visible', timeout: 240000 });
  }
}

module.exports = LoginPageAction;
