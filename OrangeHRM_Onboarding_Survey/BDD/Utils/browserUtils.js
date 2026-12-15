const { chromium, firefox } = require('playwright');

// Browsers used for cross-browser testing
const BROWSERS = ['chrome', 'edge', 'firefox'];

const BROWSER_CONFIG = {
  chrome: { engine: chromium, options: { channel: 'chrome' } },
  edge: { engine: chromium, options: { channel: 'msedge' } },
  firefox: { engine: firefox, options: {} },
  chromium: { engine: chromium, options: {} },
};

/**
 * Launch a Playwright browser by name (chrome, edge, firefox, or chromium).
 * @param {string} [browserName='chromium']
 * @param {boolean} [headless=true]
 * @returns {Promise<import('playwright').Browser>}
 */
async function launchBrowser(browserName = 'chromium', headless = true) {
  const key = browserName.toLowerCase().trim();
  const config = BROWSER_CONFIG[key];

  if (!config) {
    throw new Error(`Unsupported browser "${browserName}". Use one of: ${BROWSERS.join(', ')}`);
  }

  return config.engine.launch({ ...config.options, headless });
}

module.exports = {
  BROWSERS,
  BROWSER_CONFIG,
  launchBrowser,
};
