const { test, expect } = require('@playwright/test');

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pdc-welcome-reporte', String(Date.now())));
  await page.goto('/');
});

test("bips, vibration et voix s'allument et s'éteignent d'un appui, et le choix est gardé", async ({ page }) => {
  await page.evaluate(() => {
    launch();
    show('timer');
  });
  await page.getByRole('checkbox', { name: 'Vibration' }).click();
  await expect(page.locator('#optVib')).not.toBeChecked();
  await expect(page.locator('#optSound')).toBeChecked();
  await page.reload();
  await expect(page.locator('#optVib')).not.toBeChecked();
});

test("« Souffle » n'apparaît que pour une séance qui s'en sert", async ({ page }) => {
  await page.evaluate(() => {
    theme = 'full';
    launch();
    show('timer');
  });
  await expect(page.locator('#optSound')).toBeVisible();
  await expect(page.locator('#souffleOpt')).toBeHidden();
  await page.evaluate(() => {
    theme = 'pilates';
    launch();
    show('timer');
  });
  await expect(page.locator('#souffleOpt')).toBeVisible();
});

test('les réglages de son tiennent dans un petit écran', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.evaluate(() => {
    theme = 'pilates';
    launch();
    show('timer');
  });
  const trop = await page.evaluate(
    () => [...document.querySelectorAll('.sons .opts span')].filter(s => s.scrollWidth > s.clientWidth).length,
  );
  expect(trop).toBe(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
