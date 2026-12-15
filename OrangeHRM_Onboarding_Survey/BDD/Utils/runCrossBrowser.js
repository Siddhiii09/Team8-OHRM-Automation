const { spawn } = require('node:child_process');
const path = require('node:path');
const { BROWSERS } = require('./browserUtils');

const PROJECT_ROOT = path.resolve(__dirname, '../..');
const CUCUMBER_BIN = path.join(PROJECT_ROOT, 'node_modules', '@cucumber', 'cucumber', 'bin', 'cucumber.js');

/**
 * Prefix and forward child process output so parallel browser logs stay readable.
 * @param {NodeJS.ReadableStream} stream
 * @param {string} browserName
 * @param {NodeJS.WritableStream} target
 */
function forwardOutput(stream, browserName, target) {
  let buffer = '';
  stream.on('data', (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      if (line.length > 0) {
        target.write(`[${browserName}] ${line}\n`);
      }
    }
  });
  stream.on('end', () => {
    if (buffer.length > 0) {
      target.write(`[${browserName}] ${buffer}\n`);
    }
  });
}

/**
 * Run Cucumber BDD tests on a single browser asynchronously.
 * @param {string} browserName
 * @param {string[]} [extraArgs=[]]
 * @returns {Promise<{ browser: string, passed: boolean, exitCode: number }>}
 */
function runTestsInBrowser(browserName, extraArgs = []) {
  console.log(`=== Starting BDD tests on: ${browserName} ===`);

  const args = [CUCUMBER_BIN];
  if (!extraArgs.includes('--format')) {
    args.push('--format', 'summary', '--format', `html:reports/cucumber-${browserName}.html`);
  }
  args.push(...extraArgs);

  return new Promise((resolve) => {
    const child = spawn(process.execPath, args, {
      cwd: PROJECT_ROOT,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: {
        ...process.env,
        BROWSER: browserName,
      },
    });

    forwardOutput(child.stdout, browserName, process.stdout);
    forwardOutput(child.stderr, browserName, process.stderr);

    child.on('error', (err) => {
      console.error(`[${browserName}] Failed to start: ${err.message}`);
      resolve({ browser: browserName, passed: false, exitCode: 1 });
    });

    child.on('close', (code) => {
      const exitCode = code ?? 1;
      resolve({
        browser: browserName,
        passed: exitCode === 0,
        exitCode,
      });
    });
  });
}

/**
 * Run Cucumber BDD tests in parallel across all configured browsers.
 * @param {string[]} [browsers=BROWSERS]
 * @param {string[]} [extraArgs=[]]
 * @returns {Promise<Array<{ browser: string, passed: boolean, exitCode: number }>>}
 */
async function runCrossBrowserTests(browsers = BROWSERS, extraArgs = []) {
  const results = await Promise.all(
    browsers.map((browser) => runTestsInBrowser(browser, extraArgs))
  );

  console.log('\n=== Parallel Cross-Browser Test Summary ===');
  for (const item of results) {
    console.log(`${item.browser}: ${item.passed ? 'PASSED' : `FAILED (exit code ${item.exitCode})`}`);
  }

  return results;
}

if (require.main === module) {
  const rawArgs = process.argv.slice(2);
  const browsersArg = rawArgs.find((arg) => arg.startsWith('--browsers='));
  const selectedBrowsers = browsersArg
    ? browsersArg.replace('--browsers=', '').split(',').map((b) => b.trim()).filter(Boolean)
    : BROWSERS;
  const extraArgs = rawArgs.filter((arg) => !arg.startsWith('--browsers='));

  runCrossBrowserTests(selectedBrowsers, extraArgs).then((results) => {
    const hasFailure = results.some((item) => !item.passed);
    process.exit(hasFailure ? 1 : 0);
  });
}

module.exports = {
  runTestsInBrowser,
  runCrossBrowserTests,
};
