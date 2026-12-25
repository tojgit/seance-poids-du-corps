const { test, expect } = require('@playwright/test');
const { FAKE_MODULE } = require('./fake-supabase');

test.beforeEach(async ({ page }) => {
  await page.route('**/vendor/supabase.js*', r => r.fulfill({ contentType: 'application/javascript', body: FAKE_MODULE }));
  await page.addInitScript(() => localStorage.setItem('pdc-welcome-reporte', String(Date.now())));
  await page.goto('/');
});
const niveau = (page, n) => expect.poll(() => page.evaluate(() => (history.state && history.state.niveau) || 0)).toBe(n);
const retour = page => page.evaluate(() => history.back());

test("retour : remonte écran par écran, de la fenêtre à l'accueil", async ({ page }) => {
  await page.locator('#accBtn').click();
  await niveau(page, 1);
  await page.locator('#accStats').click();
  await niveau(page, 2);
  await page.locator('#troLien button').click();
  await niveau(page, 3);
  await page.locator('.tGr button').first().click();
  await niveau(page, 4);
  await retour(page);
  await expect(page.locator('.sheetBg.open')).toHaveCount(0);
  await expect(page.locator('#vProg')).toBeVisible();
  await retour(page);
  await expect(page.locator('#vStats')).toBeVisible();
  await retour(page);
  await expect(page.locator('#vHist')).toBeVisible();
  await retour(page);
  await expect(page.locator('#vChoose')).toBeVisible();
  await niveau(page, 0);
});

test("retour : les boutons de l'appli et la touche restent d'accord", async ({ page }) => {
  await page.locator('#modeBar [data-m="prog"]').click();
  await page.locator('[data-id="haut"]').click();
  await niveau(page, 1);
  await page.locator('#vProg [data-p="liste"]').click();
  await niveau(page, 0);
  await page.locator('[data-id="bas"]').click();
  await niveau(page, 1);
  await retour(page);
  await expect(page.locator('#progAccueil .pProg')).toHaveCount(6);
  await niveau(page, 0);
  // Le compte se referme aussi
  await page.locator('#accBtn').click();
  await niveau(page, 1);
  await retour(page);
  await expect(page.locator('#volet')).toHaveAttribute('aria-hidden', 'true');
});

test("retour pendant une séance : en pause, « Reprendre » attend à l'accueil", async ({ page }) => {
  await page.locator('[data-t="full"]').click();
  await page.locator('[data-t="full"]').click();
  await page.locator('#goBtn').click();
  await niveau(page, 1);
  await page.locator('#play').click();
  await retour(page);
  await expect(page.locator('#tTimer')).toBeVisible();
  expect(await page.evaluate(() => running)).toBe(false);
  // Après une actualisation, l'historique repart d'accord avec l'écran affiché
  await page.locator('#tTimer').click();
  await niveau(page, 1);
  await page.reload();
  await expect(page.locator('#vTimer')).toBeVisible();
  await retour(page);
  await expect(page.locator('#vChoose')).toBeVisible();
});

test('retour avant de valider le bilan : la séance est enregistrée', async ({ page }) => {
  await page.evaluate(() => {
    launch();
    show('timer');
    finish();
  });
  await page.locator('#doneTitre').click();
  await niveau(page, 1);
  await retour(page);
  await expect(page.locator('#vChoose')).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('pdc-hist')).length)).toBe(1);
});
