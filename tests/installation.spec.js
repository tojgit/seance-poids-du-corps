const { test, expect } = require('@playwright/test');

test('invitation : Installer déclenche l’invite du navigateur', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    const e = new Event('beforeinstallprompt');
    e.prompt = () => { window.__invite = true; };
    e.userChoice = Promise.resolve({ outcome: 'accepted' });
    window.dispatchEvent(e);
    afficherInstall();
  });
  await page.locator('.sheetBg.open [data-i="oui"]').click();
  expect(await page.evaluate(() => window.__invite)).toBe(true);
});

test('invitation : Plus tard masque la proposition pendant 14 jours', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    const e = new Event('beforeinstallprompt');
    e.prompt = () => {};
    e.userChoice = Promise.resolve({ outcome: 'dismissed' });
    window.dispatchEvent(e);
    afficherInstall();
  });
  await page.locator('.sheetBg.open [data-i="non"]').click();
  await expect(page.locator('[aria-label="Installer l\'application"]')).toHaveCount(0);
  const reporte = await page.evaluate(() => { afficherInstall(); return document.querySelectorAll('[aria-label="Installer l\'application"]').length; });
  expect(reporte).toBe(0);
});
