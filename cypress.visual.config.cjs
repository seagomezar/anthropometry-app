const fs = require('node:fs');
const path = require('node:path');
const { defineConfig } = require('cypress');

const visualOutDir = path.resolve(__dirname, '.reviews', 'visual-qa');

module.exports = defineConfig({
  e2e: {
    baseUrl: 'http://localhost:3000',
    specPattern: 'cypress/visual/**/*.cy.js',
    supportFile: 'cypress/support/e2e.js',
    screenshotsFolder: path.join(visualOutDir, 'screenshots'),
    trashAssetsBeforeRuns: true,
    video: false,
    viewportWidth: 1440,
    viewportHeight: 900,
    setupNodeEvents(on, config) {
      on('before:browser:launch', (browser, launchOptions) => {
        if (browser.name === 'electron' && browser.isHeadless) {
          launchOptions.preferences.width = 1440;
          launchOptions.preferences.height = 1024;
        }
        return launchOptions;
      });
      on('task', {
        writeVisualAudit(payload) {
          fs.mkdirSync(visualOutDir, { recursive: true });
          const outFile = path.join(visualOutDir, 'dom-audit.json');
          fs.writeFileSync(outFile, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
          return outFile;
        },
      });
      return config;
    },
  },
});
