const { Before, After, setDefaultTimeout } = require('@cucumber/cucumber');
const { launchBrowserContext } = require('../Utils/browserUtils');

setDefaultTimeout(300 * 1000);

Before(async function () {
  this.context = await launchBrowserContext(process.env.BROWSER);
  await this.context.clearCookies();
  this.page = this.context.pages()[0] || (await this.context.newPage());
  this.page.setDefaultTimeout(120000);
  this.page.setDefaultNavigationTimeout(120000);
});

After(async function () {
  if (this.context) {
    await this.context.close();
  }
});
