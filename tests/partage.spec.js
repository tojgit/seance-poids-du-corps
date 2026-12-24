const { test, expect } = require('@playwright/test');
const { FAKE_MODULE } = require('./fake-supabase');
const fs = require('fs');

const { SUPA } = require('./fake-supabase');
const SEANCE = {
  id: 's1',
  date: '2026-12-01T10:00:00.000Z',
  updated_at: '2026-12-01T10:00:00.000Z',
  theme: 'full',
  level: 'normal',
  dur: 1860,
  ex: ['Pompes', 'Squat', 'Fentes'],
  keys: [],
  effort: 4,
  energie: 2,
  gene: 3,
  note: 'Dos un peu raide',
};

test.beforeEach(async ({ page }) => {
  await page.route(SUPA, route => route.fulfill({ contentType: 'application/javascript', body: FAKE_MODULE }));
  page.on('dialog', d => d.accept());
  // Force le repli (téléchargement) : le partage natif n'est pas disponible en test
  await page.addInitScript(() => {
    navigator.canShare = () => false;
  });
});

async function ouvrir(page) {
  await page.goto('/');
  await page.evaluate(seance => {
    localStorage.clear();
    localStorage.setItem('pdc-hist', JSON.stringify([seance]));
    // La fenêtre de bienvenue (ouverte 600 ms après le chargement) masquerait le choix de l'image
    localStorage.setItem('pdc-welcome-reporte', String(Date.now()));
  }, SEANCE);
  await page.reload();
  await page.waitForFunction(() => document.getElementById('welcome'));
  await page.evaluate(() => document.getElementById('welcome').classList.add('hidden'));
}

test('la carte est une image PNG de la taille prévue', async ({ page }) => {
  await ouvrir(page);
  const res = await page.evaluate(async seance => {
    const b = await dessinerCarte(resumeSeance(seance));
    return { type: b.type, size: b.size };
  }, SEANCE);
  expect(res.type).toBe('image/png');
  expect(res.size).toBeGreaterThan(10000);
});

test('la carte et le texte ne contiennent pas les indicateurs de santé ni la remarque', async ({ page }) => {
  await ouvrir(page);
  const res = await page.evaluate(seance => {
    const r = resumeSeance(seance);
    return { cles: Object.keys(r), texte: texteResume(r) };
  }, SEANCE);
  expect(res.cles).not.toContain('energie');
  expect(res.cles).not.toContain('gene');
  expect(res.cles).not.toContain('note');
  expect(res.texte).not.toMatch(/Énergie|Gêne|douleur|raide/);
  expect(res.texte).toContain('4/5');
  expect(res.texte).toContain('3 exercices');
});

test("depuis l'historique, « Partager » télécharge la carte en repli", async ({ page }) => {
  await ouvrir(page);
  await page.evaluate(() => openHist());
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    (async () => {
      await page.evaluate(() => document.querySelector('[data-share="s1"]').click());
      await page.locator('.sheetBg.open [data-p="tout"]').click();
      await expect(page.locator('.pSheet .pSlide img')).toHaveCount(3);
      await page.locator('.pPoints button').nth(2).click();
      await expect(page.locator('.pNom')).toContainText('Orange');
      await page.locator('.pSheet [data-a="oui"]').click();
    })(),
  ]);
  expect(download.suggestedFilename()).toBe('seance-2026-12-01.png');
  const chemin = await download.path();
  const octets = fs.readFileSync(chemin);
  expect(octets.slice(1, 4).toString('ascii')).toBe('PNG');
  // Le style choisi est retenu pour la prochaine fois
  expect(await page.evaluate(() => localStorage.getItem('pdc-carte-style'))).toBe('orange');
});

test("les 3 styles d'image se dessinent, sans données de santé", async ({ page }) => {
  await ouvrir(page);
  const res = await page.evaluate(async seance => {
    const r = resumeSeance(seance);
    const tailles = [];
    for (const [s] of CARTE.styles) {
      const b = await dessinerCarte(r, s);
      tailles.push(b.size);
    }
    return { tailles, styles: CARTE.styles.map(x => x[0]), numero: r.numero, serie: r.serie, top: r.zonesTop };
  }, SEANCE);
  expect(res.styles).toEqual(['affiche', 'carnet', 'orange']);
  res.tailles.forEach(t => expect(t).toBeGreaterThan(10000));
  expect(res.numero).toBe(1);
  expect(res.serie).toBe(1);
});

test("à la fin de séance, le bouton Partager n'apparaît qu'après un enregistrement", async ({ page }) => {
  await ouvrir(page);
  await expect(page.locator('#partageFin')).toBeHidden();
  // Écran de fin de séance tel qu'il s'affiche à la fin d'une séance
  await page.evaluate(() => {
    show('timer');
    $('doneBox').classList.remove('hidden');
    pendingSess = { theme: 'full', level: 'normal', dur: 1800, ex: ['Pompes'], keys: [] };
    $('bilan').classList.remove('hidden');
    $('bilanOk').classList.add('hidden');
  });
  await page.evaluate(() => $('bilanSave').click());
  await expect(page.locator('#partageFin')).toBeVisible();
});

test("les images et le texte reprennent l'historique de la période choisie", async ({ page }) => {
  await ouvrir(page);
  const res = await page.evaluate(async seance => {
    const ancienne = { ...seance, id: 's0', date: '2025-05-01T10:00:00.000Z', dur: 3600 };
    const tout = resumeSeance(seance, [ancienne, seance], 'tout');
    const annee = resumeSeance(seance, [seance], 'annee');
    for (const s of CARTE.styles) {
      await dessinerCarte(annee, s[0]);
      await dessinerCarte(tout, s[0]);
    }
    return { tout: texteResume(tout), annee: texteResume(annee), hiTout: infosHisto(tout).titre, hiAn: infosHisto(annee).titre };
  }, SEANCE);
  expect(res.tout).toContain('2 séances depuis mai 2025, 1 h 31 au total');
  expect(res.annee).toContain('En 2026 : 1 séance, 31 min au total');
  expect(res.hiTout).toBe('MON HISTORIQUE');
  expect(res.hiAn).toBe('MON ANNÉE 2026');
});
