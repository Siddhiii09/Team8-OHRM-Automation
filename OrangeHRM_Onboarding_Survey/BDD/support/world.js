const { World, setWorldConstructor, setDefaultTimeout } = require('@cucumber/cucumber');

setDefaultTimeout(240 * 1000);

class CustomWorld extends World {
  constructor(options) {
    super(options);
    this.browser = null;
    this.context = null;
    this.page = null;
    this.baseURL = process.env.BASE_URL || 'https://apurvabirajdar-trials821.orangehrmlive.com';
  }
}

setWorldConstructor(CustomWorld);
