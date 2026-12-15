const path = require('path');
const { spawn } = require('child_process');
const { BROWSERS } = require('./browserUtils');

const CUCUMBER_BIN = path.resolve(
  __dirname,
  '../../node_modules/@cucumber/cucumber/bin/cucumber.js'
);

/**
 * Run Cucumber tests in parallel for a single browser and write per-browser reports.
 * @param {string} browser
 * @param {string[]} extraArgs
 * @returns {Promise<{ browser: string, status: 'PASSED' | 'FAILED' }>}
 */
function runTestsForBrowser(browser, extraArgs) {
  return new Promise((resolve) => {
    console.log(`[${browser}] Starting parallel test run...`);

    const args = [
      CUCUMBER_BIN,
      '--format',
      'progress',
      '--format',
      `html:reports/cucumber-report-${browser}.html`,
      '--format',
      `json:reports/cucumber-report-${browser}.json`,
      ...extraArgs,
    ];

    const child = spawn(process.execPath, args, {
      stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env, BROWSER: browser },
    });

    let stdoutBuffer = '';
    let stderrBuffer = '';

    child.stdout.on('data', (chunk) => {
      stdoutBuffer += chunk.toString();
    });
    child.stderr.on('data', (chunk) => {
      stderrBuffer += chunk.toString();
    });

    child.on('close', (code) => {
      const status = code === 0 ? 'PASSED' : 'FAILED';
      console.log(`\n=== [${browser}] ${status} ===`);
      if (stdoutBuffer.trim()) console.log(stdoutBuffer.trim());
      if (stderrBuffer.trim()) console.error(stderrBuffer.trim());
      resolve({ browser, status });
    });
  });
}

/** Run Cucumber tests across all browsers in parallel. */
async function runCrossBrowser() {
  const extraArgs = process.argv.slice(2);
  const results = await Promise.all(
    BROWSERS.map((browser) => runTestsForBrowser(browser, extraArgs))
  );

  console.log('\n=== Cross-Browser Summary ===');
  for (const item of results) {
    console.log(`${item.browser}: ${item.status}`);
  }

  const hasFailure = results.some((r) => r.status === 'FAILED');
  process.exit(hasFailure ? 1 : 0);
}

runCrossBrowser();
