const { test, expect } = require('@playwright/test');
const { FAKE_MODULE } = require('./fake-supabase');

const SEANCE = { id: 'a', date: new Date().toISOString(), theme: 'cardio', level: 'doux', dur: 900, ex: ['Squats'], keys: ['squat'] };

test.beforeEach(async ({ page }) => {
  await page.route('**/vendor/supabase.js*', r => r.fulfill({ contentType: 'application/javascript', body: FAKE_MODULE }));
  await page.addInitScript(() => localStorage.setItem('pdc-welcome-reporte', String(Date.now())));
  await page.goto('/');
});
const etat = page => page.evaluate(() => ({ idx, running, circuit: cur.circuit.join(), theme: curTheme }));
const fenetre = page => page.locator('.sheetBg.open .stopSheet');
const choix = (page, s) => page.locator(`.sheetBg.open .stopSheet [data-s="${s}"]`).click();
// Une séance en route à l'étape 5, puis retour à l'accueil par le logo (le chrono continue)
async function enCours(page) {
  await page.evaluate(() => {
    launch();
    go(4);
    show('timer');
    start();
  });
  await page.click('#logo');
  return etat(page);
}

// 1re touche : le thème ; 2e touche : l'étape avec « Lancer la séance »
async function choisirCardio(page) {
  await page.locator('[data-t="cardio"]').click();
  await page.locator('[data-t="cardio"]').click();
}

test('séance libre : aucune question quand rien n’est lancé', async ({ page }) => {
  await page.locator('[data-t="full"]').click();
  await page.locator('[data-t="full"]').click();
  await page.locator('#goBtn').click();
  await expect(page.locator('#vTimer')).toBeVisible();
  await expect(page.locator('.stopSheet')).toHaveCount(0);
});

test('séance libre : continuer celle en cours, ou l’arrêter et démarrer la nouvelle', async ({ page }) => {
  const avant = await enCours(page);
  await choisirCardio(page);
  await page.locator('#goBtn').click();
  await expect(fenetre(page)).toContainText('Une séance est déjà lancée');
  await expect(fenetre(page)).toContainText('étape 5/');
  expect((await etat(page)).running).toBe(false);
  await choix(page, 'reprendre');
  await expect(page.locator('#vTimer')).toBeVisible();
  expect(await etat(page)).toEqual({ ...avant, running: true });
  // À côté de la fenêtre : elle se ferme, on reste à l'accueil et rien ne change
  await page.click('#logo');
  await choisirCardio(page);
  await page.locator('#goBtn').click();
  await fenetre(page).waitFor();
  await page.mouse.click(5, 5);
  await expect(page.locator('.sheetBg.open .stopSheet')).toHaveCount(0);
  await expect(page.locator('#vChoose')).toBeVisible();
  expect(await etat(page)).toEqual({ ...avant, running: true });
  await page.locator('#goBtn').click();
  await choix(page, 'jeter');
  await expect(page.locator('#vTimer')).toBeVisible();
  const apres = await etat(page);
  expect(apres).toMatchObject({ idx: 0, running: false, theme: 'cardio' });
});

test('« Ma séance », programme et historique posent la même question', async ({ page }) => {
  const avant = await enCours(page);
  await page.locator('[data-t="full"]').click();
  await page.click('#tPlan');
  await page.locator('#vPlan .row').nth(2).click();
  await choix(page, 'reprendre');
  expect((await etat(page)).circuit).toBe(avant.circuit);
  await page.click('#logo');
  await page.locator('[data-t="full"]').click();
  await page.click('#tPlan');
  await page.locator('#vPlan .row').nth(2).click();
  await choix(page, 'jeter');
  await expect(page.locator('#vTimer')).toBeVisible();
  // Ligne 3 du détail : étape 4, après la mise en place
  expect((await etat(page)).idx).toBe(3);
  await page.click('#play');

  await page.evaluate(s => {
    localStorage.setItem('pdc-hist', JSON.stringify([s]));
    openHist();
  }, SEANCE);
  await page.locator('#histList details summary').first().click();
  await page.locator('[data-redo]').first().click();
  await fenetre(page).waitFor();
  await choix(page, 'jeter');
  await expect(page.locator('#vTimer')).toBeVisible();
  expect(await etat(page)).toMatchObject({ theme: 'cardio', circuit: 'squat' });

  await page.evaluate(() => {
    progLancer('haut');
  });
  await page.locator('[data-p="etape"]:visible').click();
  await fenetre(page).waitFor();
  await choix(page, 'jeter');
  await expect(page.locator('#vTimer')).toBeVisible();
  expect(await page.evaluate(() => cur.prog.id)).toBe('haut');
});

test('étirements en plus : la séance terminée avant est gardée', async ({ page }) => {
  await page.evaluate(() => {
    launch();
    show('timer');
    finish();
    etirChoix = new Set(['Dos']);
    etirLancer(['stDos', 'stPec']);
  });
  await page.click('#logo');
  await choisirCardio(page);
  await page.locator('#goBtn').click();
  await expect(fenetre(page)).toContainText('Étirements en plus');
  await choix(page, 'jeter');
  await expect(page.locator('#vTimer')).toBeVisible();
  await expect(page.locator('#doneBox')).toBeHidden();
  const r = await page.evaluate(() => ({ n: JSON.parse(localStorage.getItem('pdc-hist')).length, p: pendingSess, b: bonus, t: curTheme }));
  expect(r).toEqual({ n: 1, p: null, b: null, t: 'cardio' });
});
