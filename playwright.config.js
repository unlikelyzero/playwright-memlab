// @ts-check
const { defineConfig, devices } = require('@playwright/test');
const { test } = require('./fixtures/memlab-fixture');

/**
 * @see https://playwright.dev/docs/test-configuration
 */
module.exports = defineConfig({
  testDir: './tests',
  /* Run tests in files in parallel */
  fullyParallel: true,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,
  /* No retries */
  retries: 0,
  /* One worker */
  workers: 1,
  /* Reporters to use. See https://playwright.dev/docs/test-reporters */
  reporter: [
    ['list'],
    ['html', { open: 'never' }],
    ['json', { outputFile: 'test-results/results.json' }],
    ['junit', { outputFile: 'test-results/results.xml' }]
  ],
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    /* Base URL to use in actions like `await page.goto('/')`. */
    baseURL: 'http://localhost:3000',

    /* Collect trace when retrying the failed test. See https://playwright.dev/docs/trace-viewer */
    trace: 'retain-on-failure',
    /* Take screenshot on failure */
    screenshot: 'only-on-failure',
    /* Record video on failure */
    video: 'retain-on-failure',
  },

  /* Configure projects for different test types */
  projects: [
    {
      name: 'chrome-memlab',
      testMatch: [
        '**/leak-scenarios/**/*.spec.js',
        '**/framework/**/*.spec.js'
      ],
      use: { 
        ...devices['Desktop Chrome'],
        // Browser arguments for MemLab integration
        launchOptions: {
          args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage',
            '--disable-accelerated-2d-canvas',
            '--no-first-run',
            '--no-zygote',
            '--disable-gpu',
            '--disable-web-security',
            '--disable-features=VizDisplayCompositor',
            '--enable-precise-memory-info',
            '--js-flags=--expose-gc'
          ]
        }
      },
    },
    {
      name: 'chromium',
      testMatch: [
        '**/functional/**/*.spec.js'
      ],
      use: { 
        ...devices['Desktop Chrome']
      },
    },
    {
      name: 'firefox',
      testMatch: [
        '**/functional/**/*.spec.js'
      ],
      use: { 
        ...devices['Desktop Firefox']
      },
    },
    {
      name: 'webkit',
      testMatch: [
        '**/functional/**/*.spec.js'
      ],
      use: { 
        ...devices['Desktop Safari']
      },
    },
  ],

  /* Run your local dev server before starting the tests */
  webServer: {
    command: 'npm run start',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
  },
});
