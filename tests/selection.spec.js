const { test, expect } = require('@playwright/test');

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pdc-welcome-reporte', String(Date.now())));
  await page.goto('/');
});
const theme = (page, t) => page.locator(`#themes [data-t="${t}"]`);
async function rienDeChoisi(page) {
  await expect(page.locator('#vChoose')).toBeVisible();
  await expect(page.locator('#themes button.on')).toHaveCount(0);
  await expect(page.locator('#etape2')).toBeHidden();
  await expect(page.locator('#hTitle')).toContainText('À choisir');
  await expect(page.locator('#tPlan')).toBeDisabled();
}
async function ouvrirCardio(page) {
  await theme(page, 'cardio').click();
  await theme(page, 'cardio').click();
  await expect(page.locator('#etape2')).toBeVisible();
}

test('aucune séance sélectionnée à l’ouverture, ni au retour après une séance arrêtée ou en pause', async ({ page }) => {
  await rienDeChoisi(page);
  await ouvrirCardio(page);
  await page.locator('#goBtn').click();
  await expect(page.locator('#vTimer')).toBeVisible();
  await expect(page.locator('#rond')).toHaveCount(0);
  await page.click('#play');
  // Simple retour : la séance en cours attend, mais rien n'est sélectionné
  await page.click('#logo');
  await rienDeChoisi(page);
  await page.click('#tTimer');
  await page.click('#stopBtn');
  await page.locator('.stopSheet [data-s]:not([data-s="garder"]):not([data-s="continuer"])').click();
  await rienDeChoisi(page);
  // js/retour.js remet l'historique au niveau de l'accueil 60 ms après le geste : recharger pendant ce retour l'annulerait
  await expect.poll(() => page.evaluate(() => (history.state && history.state.niveau) || 0)).toBe(0);
  await page.reload();
  await rienDeChoisi(page);
});

test('retour depuis « Ma séance » : désélectionné, mais le même thème retrouve la même combinaison', async ({ page }) => {
  await ouvrirCardio(page);
  const avant = await page.evaluate(() => pending.circuit.join());
  await page.click('#tPlan');
  await expect(page.locator('#vPlan')).toBeVisible();
  await page.click('#tChoose');
  await rienDeChoisi(page);
  await theme(page, 'cardio').click();
  await expect(page.locator('#etape2')).toBeHidden();
  expect(await page.evaluate(() => pending.circuit.join())).toBe(avant);
});

test('toucher le vide désélectionne, toucher un réglage non', async ({ page }) => {
  await ouvrirCardio(page);
  await page.locator('#levels button').first().click();
  await page.locator('#sumTxt').click();
  await page.locator('#prudence').click();
  await expect(theme(page, 'cardio')).toHaveClass(/on/);
  // Sous le titre « Thème », à droite : rien à toucher
  await page.locator('#vChoose > .lbl').click({ position: { x: 200, y: 4 } });
  await rienDeChoisi(page);
  // Le niveau choisi reste
  expect(await page.evaluate(() => level)).toBe(await page.locator('#levels button.on').getAttribute('data-l'));
  // Marge à côté de l'appli, sur grand écran
  await theme(page, 'full').click();
  await page.mouse.click(5, 400);
  await rienDeChoisi(page);
  // Le volet du compte n'est pas du vide
  await theme(page, 'full').click();
  await page.click('#accBtn');
  await page.locator('#reglages').click({ position: { x: 3, y: 3 } });
  await expect(theme(page, 'full')).toHaveClass(/on/);
});
