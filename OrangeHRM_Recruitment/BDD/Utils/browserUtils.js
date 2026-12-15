const os = require('os');
const path = require('path');
const { chromium, firefox } = require('playwright');

const BROWSERS = ['chrome', 'edge', 'firefox'];

/**
 * Launch a persistent browser context with HTTP cache for the requested browser.
 * @param {string} [browserName] - 'chrome', 'edge', 'firefox', or 'chromium'
 */
async function launchBrowserContext(browserName = process.env.BROWSER || 'chromium') {
  const name = browserName.toLowerCase();
  const workerId = process.env.CUCUMBER_WORKER_ID ?? process.pid;
  const cacheDir = path.join(os.tmpdir(), `pw-orangehrm-cache-${name}-${workerId}`);

  if (name === 'firefox') {
    return firefox.launchPersistentContext(cacheDir, { headless: false });
  }

  if (name === 'edge') {
    return chromium.launchPersistentContext(cacheDir, {
      channel: 'msedge',
      headless: false,
    });
  }

  if (name === 'chrome') {
    return chromium.launchPersistentContext(cacheDir, {
      channel: 'chrome',
      headless: false,
    });
  }

  return chromium.launchPersistentContext(cacheDir, { headless: false });
}

module.exports = { BROWSERS, launchBrowserContext };
