const { test, expect } = require('@playwright/test');

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pdc-welcome-reporte', String(Date.now())));
  await page.goto('/');
});
const tuile = (page, t) => page.locator(`#themes [data-t="${t}"]`);
const tirage = page => page.evaluate(() => [pending.circuit, pending.warm, pending.cool].join('|'));
async function ouvrir(page, t) {
  await tuile(page, t).click();
  await tuile(page, t).click();
  await expect(page.locator('#etape2')).toBeVisible();
}
const auRepos = page => expect.poll(() => page.evaluate(() => (history.state && history.state.niveau) || 0)).toBe(0);

for (const t of ['full', 'abdos'])
  test(`« Ma séance » (${t}) : ouvrir un exercice puis revenir ne lance rien et garde les exercices`, async ({ page }) => {
    await ouvrir(page, t);
    const avant = await tirage(page);
    await page.click('#tPlan');
    await page.locator('#vPlan .row').nth(2).click();
    await expect(page.locator('#vTimer')).toBeVisible();
    await expect(page.locator('#rond')).toHaveCount(0);
    await expect.poll(() => page.evaluate(() => history.state && history.state.niveau)).toBe(1);
    await page.goBack();
    await expect(page.locator('#vChoose')).toBeVisible();
    await expect(page.locator('#tTimer')).toBeHidden();
    expect(await page.evaluate(() => localStorage.getItem('pdc-en-cours'))).toBeNull();
    await ouvrir(page, t);
    expect(await tirage(page)).toBe(avant);
    // Rien n'est en cours : lancer ne pose pas de question
    await page.locator('#goBtn').click();
    await expect(page.locator('#vTimer')).toBeVisible();
    await expect(page.locator('.stopSheet')).toHaveCount(0);
    expect(await page.evaluate(() => cur.circuit.join())).toBe(avant.split('|')[0]);
    // ▶ touché : cette fois la séance se reprend
    await page.click('#play');
    await page.click('#logo');
    await expect(page.locator('#tTimer')).toBeVisible();
  });

test('chaque thème garde son tirage, même après une actualisation ; seule « Autre combinaison » le change', async ({ page }) => {
  const vus = {};
  for (const t of ['cardio', 'abdos', 'pilates', 'haut']) {
    await tuile(page, t).click();
    vus[t] = await tirage(page);
  }
  for (const t of ['abdos', 'cardio', 'haut', 'pilates']) {
    await tuile(page, t).click();
    expect(await tirage(page)).toBe(vus[t]);
  }
  await auRepos(page);
  await page.reload();
  await ouvrir(page, 'cardio');
  expect(await tirage(page)).toBe(vus.cardio);
  await page.click('#rerollBtn');
  const neuf = await tirage(page);
  expect(neuf).not.toBe(vus.cardio);
  await tuile(page, 'abdos').click();
  expect(await tirage(page)).toBe(vus.abdos);
  await tuile(page, 'cardio').click();
  expect(await tirage(page)).toBe(neuf);
});

test('matériel et exclusions : seuls les exercices devenus impossibles changent', async ({ page }) => {
  const r = await page.evaluate(() => {
    const sortie = [];
    for (const t of Object.keys(THEMES))
      for (let i = 0; i < 40; i++) {
        EXCL.clear();
        eq = { chair: true, kb: true, db: true, band: true, bar: true };
        theme = t;
        const a = garderTirage(t, draw(t, eq, new Set())).circuit;
        // Tout le matériel reste coché : rien ne bouge
        if (tirageDe(t).circuit.join() !== a.join()) sortie.push([t, 'bouge']);
        eq = {};
        EXCL.add(a[0]);
        const b = tirageDe(t).circuit;
        a.forEach((k, n) => {
          const ok = !EX[k].eq && k !== a[0];
          if (ok && b.length === a.length && b[n] !== k) sortie.push([t, 'perdu', k]);
          if (ok && !b.includes(k)) sortie.push([t, 'absent', k]);
          if (!ok && b.includes(k)) sortie.push([t, 'interdit', k]);
        });
        if (new Set(b).size !== b.length) sortie.push([t, 'double']);
      }
    return sortie;
  });
  expect(r).toEqual([]);
});

test('séance faite : nouveau tirage pour ce thème ; « Refaire » n’y touche pas', async ({ page }) => {
  const r = await page.evaluate(() => {
    const autre = tirageDe('abdos').circuit.join();
    const a = pending.circuit.join();
    launch();
    show('timer');
    start();
    const pendant = pending.circuit.join();
    finish();
    const b = pending.circuit.join();
    document.getElementById('bilanSkip').click();
    redoSession({ theme, level, keys: ['squat', 'pompes'] });
    const refait = cur.circuit.join();
    finish();
    return {
      pendant: pendant === a,
      neuf: b !== a,
      refait,
      garde: pending.circuit.join() === b,
      autre: tirageDe('abdos').circuit.join() === autre,
    };
  });
  expect(r).toEqual({ pendant: true, neuf: true, refait: 'squat,pompes', garde: true, autre: true });
});
