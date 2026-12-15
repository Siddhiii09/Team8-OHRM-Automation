const BasePage = require('../BaseLibrary/BasePage');
const LoginPageObject = require('../PageObject/LoginPageObject');

/**
 * Page Actions for the OrangeHRM Login flow.
 */
class LoginPageAction extends BasePage {
  /**
   * @param {import('playwright').Page} page
   */
  constructor(page) {
    super(page);
    this.loginPO = new LoginPageObject(page);
  }

  /**
   * Open the login page.
   * @param {string} [baseUrl='']
   */
  async openLoginPage(baseUrl = '') {
    const target = baseUrl ? `${baseUrl.replace(/\/$/, '')}/auth/login` : '/auth/login';
    await this.navigateTo(target);
  }

  /**
   * Log in with username and password and wait for the dashboard.
   * @param {string} username
   * @param {string} password
   */
  async login(username, password) {
    await this.fillInput(this.loginPO.usernameInput, username);
    await this.fillInput(this.loginPO.passwordInput, password);
    await this.loginPO.loginButton.waitFor({ state: 'visible', timeout: 30000 });
    await this.loginPO.loginButton.click({ noWaitAfter: true });
    await this.page.waitForURL('**/dashboard**', { waitUntil: 'domcontentloaded', timeout: 90000 });
  }
}

module.exports = LoginPageAction;
