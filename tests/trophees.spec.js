const { test, expect } = require('@playwright/test');
const { FAKE_MODULE } = require('./fake-supabase');

const { SUPA } = require('./fake-supabase');
const JOUR = 86400000;
// n séances, la dernière il y a « il » jours, espacées de « pas » jours
const seances = (n, { il = 0, pas = 0, theme = 'full' } = {}) =>
  Array.from({ length: n }, (_, i) => {
    const d = new Date(Date.now() - (il + (n - 1 - i) * pas) * JOUR - (n - i) * 1000).toISOString();
    return { id: 's' + i, date: d, updated_at: d, theme, level: 'normal', dur: 1200, ex: [], keys: [] };
  });

test.beforeEach(async ({ page }) => {
  await page.route(SUPA, route => route.fulfill({ contentType: 'application/javascript', body: FAKE_MODULE }));
  await page.addInitScript(() => {
    localStorage.setItem('pdc-welcome-reporte', String(Date.now()));
    navigator.canShare = () => false;
  });
});
async function ouvrir(page, donnees = {}) {
  await page.goto('/');
  await page.evaluate(l => Object.entries(l).forEach(([k, v]) => localStorage.setItem(k, JSON.stringify(v))), donnees);
  await page.reload();
}
const gagnes = page => page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('pdc-tro') || '{}')).sort());
const finir = page =>
  page.evaluate(() => {
    launch();
    show('timer');
    finish();
    document.getElementById('bilanSave').click();
  });

test('un trophée arrive au bon nombre de séances, pas à chaque séance', async ({ page }) => {
  await ouvrir(page, { 'pdc-hist': seances(3) });
  await finir(page);
  await expect(page.locator('#finSuite')).toContainText('Encore 1 séance');
  await page.waitForTimeout(900);
  await expect(page.locator('.tPop')).toHaveCount(0);
  await finir(page);
  await expect(page.locator('.tPop')).toContainText('5 séances enregistrées');
  // En haut de l'écran, un appui ouvre le trophée
  await expect.poll(async () => Math.round((await page.locator('.tPop').boundingBox()).y)).toBe(10);
  await page.locator('.tPop button').click();
  await expect(page.locator('.tFiche')).toContainText('Gagné le');
  await expect(page.locator('.tPop')).toHaveCount(0);
  await page.getByRole('button', { name: 'Fermer' }).click();
  await finir(page);
  await page.waitForTimeout(900);
  await expect(page.locator('.tPop')).toHaveCount(0);
});

test("plusieurs trophées passent l'un après l'autre, puis disparaissent seuls", async ({ page }) => {
  await page.clock.install();
  await ouvrir(page);
  await page.evaluate(() => tropheesPopup(['s5', 'r2']));
  await page.clock.runFor(100);
  await expect(page.locator('.tPop')).toHaveCount(1);
  await expect(page.locator('.tPop')).toContainText('5 séances');
  await page.clock.runFor(6500);
  await expect(page.locator('.tPop')).toContainText('2 semaines');
  await page.clock.runFor(6500);
  await expect(page.locator('.tPop')).toHaveCount(0);
});

test('les séances déjà faites comptent, sans être fêtées comme nouvelles', async ({ page }) => {
  await ouvrir(page, { 'pdc-hist': seances(16) });
  await finir(page);
  await page.waitForTimeout(900);
  await expect(page.locator('.tPop')).toHaveCount(0);
  expect(await gagnes(page)).toEqual(['s15', 's5']);
  expect(await page.evaluate(() => TRO.s5 === histLocal().sort((a, b) => a.date.localeCompare(b.date))[4].date)).toBe(true);
});

test("semaines d'affilée : une semaine sautée remet le compte à zéro, le trophée reste", async ({ page }) => {
  await ouvrir(page, { 'pdc-hist': seances(4, { pas: 7, il: 28 }) });
  await page.evaluate(() => tropheesMaj());
  expect(await gagnes(page)).toEqual(['r2', 'r4']);
  expect(await page.evaluate(() => troBilan().semaines)).toBe(0);
  await page.evaluate(() => {
    saveHistLocal([]);
    tropheesMaj();
  });
  expect(await gagnes(page)).toEqual(['r2', 'r4']);
});

test('page des trophées : ouverte depuis les stats, chaque trophée dit son étape', async ({ page }) => {
  await page.setViewportSize({ width: 340, height: 740 });
  await ouvrir(page, { 'pdc-hist': seances(6) });
  await page.evaluate(() => openStats());
  await expect(page.locator('#troLien')).toContainText('1 sur 21');
  await page.locator('#troLien button').click();
  await expect(page.locator('#vProg .tGr button')).toHaveCount(21);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(340);
  await page.locator('[data-t="ventre"]').click();
  await expect(page.locator('.tFiche')).toContainText('Faire les 12 étapes du programme');
  await page.getByRole('button', { name: 'Voir le programme' }).click();
  await expect(page.getByRole('button', { name: 'Lancer le programme' })).toBeVisible();
});

test('compte : les trophées des deux appareils sont réunis', async ({ page }) => {
  await ouvrir(page, { 'pdc-tro': { s5: '2026-12-02T10:00:00.000Z', r2: '2026-12-05T10:00:00.000Z' } });
  await page.evaluate(() => applyData({ tro: { s5: '2026-12-01T10:00:00.000Z', c1: '2026-12-03T10:00:00.000Z', x: 3 } }));
  expect(await page.evaluate(() => TRO)).toEqual({
    s5: '2026-12-01T10:00:00.000Z',
    r2: '2026-12-05T10:00:00.000Z',
    c1: '2026-12-03T10:00:00.000Z',
  });
  expect(await page.evaluate(() => snapshot().tro.r2)).toBe('2026-12-05T10:00:00.000Z');
});

test('fin de programme : carte à partager en trois styles, sans donnée de santé', async ({ page }) => {
  const fait = Array.from({ length: 11 }, (_, i) => new Date(Date.now() - (26 - i * 2) * JOUR).toISOString());
  await ouvrir(page, { 'pdc-prog': { id: 'ventre', fait, dur: Array(11).fill(1500), adj: 0, finis: [] } });
  await page.evaluate(() => {
    progLancerEtape();
    finish();
  });
  await expect(page.locator('#finProg')).toContainText('Programme terminé');
  await expect(page.locator('.tPop')).toContainText('Les 12 étapes du programme sont faites');
  await expect(page.locator('#finProg')).toContainText(/4\s*semaines/);
  await page.locator('#finProg').getByRole('button', { name: 'Partager ma carte' }).click();
  await expect(page.locator('.pSlide img')).toHaveCount(3);
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: "Enregistrer l'image" }).click()]);
  expect(dl.suggestedFilename()).toBe('programme-ventre.png');
  const r = await page.evaluate(() => {
    const x = resumeProgramme('ventre');
    return { cles: Object.keys(x), texte: texteProgramme(x) };
  });
  expect(r.cles).toEqual(['id', 'nom', 'f', 'nb', 'chiffres', 'ecarts']);
  expect(r.texte).toContain('12 séances, 4 semaines');
  // Toutes les cartes se dessinent, y compris Pilates qui n'a pas d'exercice repère
  const tailles = await page.evaluate(async () => {
    const l = [];
    for (const p of PROGRAMMES) for (const s of CARTE.styles) l.push((await dessinerCarteProgramme(resumeProgramme(p.id), s[0])).size);
    return l;
  });
  expect(tailles).toHaveLength(18);
  expect(Math.min(...tailles)).toBeGreaterThan(10000);
});

test('écran de fin allégé : après le bilan, il reste le partage et les stats', async ({ page }) => {
  await ouvrir(page, { 'pdc-hist': seances(1) });
  await page.evaluate(() => {
    launch();
    show('timer');
    finish();
  });
  await expect(page.locator('#etirBtn')).toBeVisible();
  await page.locator('#bilanSave').click();
  await expect(page.locator('#etirBtn')).toBeHidden();
  await expect(page.locator('#doneBox button:visible')).toHaveCount(3);
  // Séance suivante : les étirements en plus sont de nouveau proposés
  await page.evaluate(() => {
    launch();
    show('timer');
    finish();
  });
  await expect(page.locator('#etirBtn')).toBeVisible();
});
