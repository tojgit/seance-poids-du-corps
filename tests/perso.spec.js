const { test, expect } = require('@playwright/test');

const ouvrir = async page => {
  await page.addInitScript(() => {
    sessionStorage.setItem('pdc-intro', '1');
    localStorage.setItem('pdc-welcome-reporte', String(Date.now()));
  });
  await page.goto('/');
};
const minuteur = page =>
  page.evaluate(() => {
    launch();
    show('timer');
    go(steps.findIndex(s => s.type === 'work'));
  });

test('personnage 3D : chaque exercice a son mouvement, sans saut ni position impossible', async ({ page }) => {
  await ouvrir(page);
  await page.waitForFunction(() => PERSO.pret);
  const r = await page.evaluate(() => {
    const faux = [];
    for (const k of Object.keys(EX)) {
      const M = PERSO_MOUV[k];
      if (!M) {
        faux.push(k + ' absent');
        continue;
      }
      PERSO.moteur.cadrer(M, 1);
      const T = M.cles.reduce((s, c) => s + c.va + (c.tient || 0), 0);
      let avant = null;
      for (let t = 0; t < T; t += 1 / 30) {
        const { O } = PERSO.moteur.resoudre(PERSO.moteur.aLInstant(M, t));
        for (const o in O) {
          if (!O[o].every(isFinite)) faux.push(k + ' ' + o);
          if (O[o][1] < -0.12) faux.push(k + ' ' + o + ' sous le sol');
          if (avant && Math.hypot(...O[o].map((x, i) => x - avant[o][i])) > 0.5) faux.push(k + ' ' + o + ' saute');
        }
        avant = O;
      }
    }
    return [...new Set(faux)];
  });
  expect(r).toEqual([]);
});

test('personnage 3D : dans la vignette, puis dans la fiche où il tourne avec le doigt', async ({ page }) => {
  await ouvrir(page);
  await page.waitForFunction(() => PERSO.pret);
  await minuteur(page);
  await expect(page.locator('#miniBtn canvas.perso')).toBeVisible();
  await expect(page.locator('#figMini')).toBeHidden();
  await page.click('#miniBtn');
  const c = page.locator('.sheet .fig canvas.perso');
  await expect(c).toBeVisible();
  await expect(page.locator('canvas.perso')).toHaveCount(1);
  const b = await c.boundingBox();
  await page.mouse.move(b.x + 80, b.y + 100);
  await page.mouse.down();
  await page.mouse.move(b.x + 180, b.y + 100, { steps: 4 });
  await page.mouse.up();
  expect(await page.evaluate(() => PERSO.tour)).toBeLessThan(-0.5);
  await page.click('#sheetClose');
  await expect(page.locator('#miniBtn canvas.perso')).toBeVisible();
});

test('personnage 3D : les bâtons restent si le téléphone ne sait pas le dessiner', async ({ page }) => {
  await page.addInitScript(() => {
    const g = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (t, ...a) {
      return t === 'webgl2' ? null : g.call(this, t, ...a);
    };
  });
  await ouvrir(page);
  await page.waitForFunction(() => typeof PERSO_MOUV !== 'undefined');
  await minuteur(page);
  await expect(page.locator('#figMini')).toBeVisible();
  await expect(page.locator('canvas.perso')).toHaveCount(0);
});
