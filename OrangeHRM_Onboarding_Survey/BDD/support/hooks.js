const fs = require('node:fs');
const path = require('node:path');
const { Before, AfterStep, After } = require('@cucumber/cucumber');
const { launchBrowser } = require('../Utils/browserUtils');

const SCREENSHOT_DIR = path.resolve(__dirname, '../../reports/screenshots');
const VIDEO_DIR = path.resolve(__dirname, '../../reports/videos');
let stepCounter = 0;

function getActivePage(world) {
  const openPages = world.context ? world.context.pages().filter((p) => !p.isClosed()) : [];
  return openPages[openPages.length - 1] || world.page;
}

Before(async function () {
  const headless = process.env.HEADLESS !== 'false';
  const browserName = process.env.BROWSER || this.parameters?.browser || 'chromium';
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  fs.mkdirSync(VIDEO_DIR, { recursive: true });
  this.browserName = browserName;

  this.browser = await launchBrowser(browserName, headless);
  this.context = await this.browser.newContext({
    baseURL: this.baseURL,
    recordVideo: { dir: VIDEO_DIR },
  });
  this.page = await this.context.newPage();
});

AfterStep(async function ({ pickleStep }) {
  const activePage = getActivePage(this);
  if (!activePage || activePage.isClosed()) return;

  try {
    stepCounter += 1;
    const safeName = (pickleStep?.text || 'step')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '')
      .slice(0, 50);
    const fileName = `${this.browserName || 'chromium'}-${String(stepCounter).padStart(3, '0')}-${safeName}.png`;
    const screenshot = await activePage.screenshot({
      path: path.join(SCREENSHOT_DIR, fileName),
    });
    this.attach(screenshot, 'image/png');
  } catch {
    // Ignore transient screenshot errors if the page closed during a step
  }
});

After(async function () {
  const video = this.page ? this.page.video() : null;

  if (this.context) {
    await this.context.close();
  }
  if (video) {
    try {
      const videoPath = await video.path();
      if (videoPath && fs.existsSync(videoPath)) {
        const videoBuffer = fs.readFileSync(videoPath);
        this.attach(videoBuffer, 'video/webm');
      }
    } catch {
      // Ignore if video was not finalized
    }
  }
  if (this.browser) {
    await this.browser.close();
  }
});
