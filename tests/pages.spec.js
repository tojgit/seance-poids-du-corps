const { test, expect } = require('@playwright/test');

for (const mode of ['prog', 'libre'])
  test(`historique, stats et compte s'ouvrent en page entière (onglet ${mode})`, async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('pdc-welcome-reporte', String(Date.now())));
    await page.goto('/');
    for (const [bouton, vue] of [
      ['#accHist', '#vHist'],
      ['#accStats', '#vStats'],
      ['#accPriv', '#vPriv'],
    ]) {
      await page.locator(`#modeBar [data-m=${mode}]`).click();
      await page.locator('#accBtn').click();
      await page.locator(bouton).click();
      await expect(page.locator(vue)).toBeVisible();
      for (const autre of ['#modeBar', '#progAccueil', '#hTitle', '#vChoose']) await expect(page.locator(autre)).toBeHidden();
      // Rien au-dessus : la page commence juste sous l'en-tête
      const y = await page.evaluate(
        v => document.querySelector(v).getBoundingClientRect().top - document.querySelector('header').getBoundingClientRect().bottom,
        vue,
      );
      expect(y).toBeLessThan(60);
      await page.locator('#logo').click();
      await expect(page.locator('#modeBar')).toBeVisible();
      await expect(page.locator('#progAccueil')).toBeVisible({ visible: mode === 'prog' });
    }
  });
