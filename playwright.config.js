const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: 'tests',
  timeout: 30000,
  retries: 0,
  use: {
    baseURL: 'http://127.0.0.1:8123',
    serviceWorkers: 'block',
    // Chrome système si présent (poste local), sinon le Chromium fourni par Playwright (CI)
    launchOptions: {
      // Le personnage 3D est dessiné sans carte graphique pendant les tests
      args: ['--enable-unsafe-swiftshader'],
      executablePath:
        process.env.CHROME_PATH || (require('fs').existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined),
    },
  },
  webServer: {
    command: 'python3 -m http.server 8123 --bind 127.0.0.1',
    url: 'http://127.0.0.1:8123/index.html',
    reuseExistingServer: true,
  },
  projects: [{ name: 'chrome', use: { browserName: 'chromium' } }],
});
