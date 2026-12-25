const { test, expect } = require('@playwright/test');

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pdc-welcome-reporte', String(Date.now())));
});
async function lancer(page) {
  await page.locator('[data-t="full"]').click();
  await page.locator('[data-t="full"]').click();
  await page.locator('#goBtn').click();
}

test('lancer une séance : le rond couvre tout l’écran avant que la séance apparaisse, puis s’en va', async ({ page }) => {
  await page.goto('/');
  // Au moment où le minuteur s'ouvre, le rond doit contenir les quatre coins de l'écran
  await page.evaluate(() => {
    const avant = show;
    window.show = v => {
      window.show = avant;
      const r = document.querySelector('#rond i').getBoundingClientRect(),
        x = r.left + r.width / 2,
        y = r.top + r.height / 2;
      window.couvre = [
        [0, 0],
        [innerWidth, 0],
        [0, innerHeight],
        [innerWidth, innerHeight],
      ].every(c => Math.hypot(c[0] - x, c[1] - y) <= r.width / 2);
      avant(v);
    };
  });
  await lancer(page);
  await expect(page.locator('#rond')).toHaveCount(1);
  await expect(page.locator('#vChoose')).toBeVisible();
  await expect(page.locator('#vTimer')).toBeVisible();
  expect(await page.evaluate(() => window.couvre)).toBe(true);
  await expect(page.locator('#rond')).toHaveCount(0);
  // La touche « retour » connaît le nouvel écran
  await page.goBack();
  await expect(page.locator('#vChoose')).toBeVisible();
});

test("lancer une séance : pas de rond si le téléphone demande moins d'animations", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await lancer(page);
  await expect(page.locator('#vTimer')).toBeVisible({ timeout: 300 });
  await expect(page.locator('#rond')).toHaveCount(0);
});

test('séance ouverte par le code juste après un toucher : pas de rond, elle démarre tout de suite', async ({ page }) => {
  await page.goto('/');
  const r = await page.evaluate(() => {
    document.getElementById('logo').click();
    let ouverte = false;
    siSeanceLibre(() => (ouverte = true));
    return { ouverte, rond: !!document.getElementById('rond') };
  });
  expect(r).toEqual({ ouverte: true, rond: false });
});

test('arrêter des étirements en plus pour une nouvelle séance : le rond se joue aussi', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    launch();
    show('timer');
    finish();
    etirChoix = new Set(['Dos']);
    etirLancer(['stDos', 'stPec']);
    show('choose');
  });
  await lancer(page);
  await page.locator('.sheetBg.open .stopSheet [data-s="jeter"]').click();
  await expect(page.locator('#rond')).toHaveCount(1);
  await expect(page.locator('#vTimer')).toBeVisible();
  await expect(page.locator('#rond')).toHaveCount(0);
});
