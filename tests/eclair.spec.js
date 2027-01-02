const { test, expect } = require('@playwright/test');
const { FAKE_MODULE, SUPA } = require('./fake-supabase');

const ouvrir = async (page, local = {}) => {
  await page.addInitScript(l => {
    sessionStorage.setItem('pdc-intro', '1');
    if (localStorage.getItem('pdc-welcome-reporte')) return;
    localStorage.setItem('pdc-welcome-reporte', String(Date.now()));
    Object.entries(l).forEach(([k, v]) => localStorage.setItem(k, JSON.stringify(v)));
  }, local);
  await page.goto('/');
};
// Date locale d'il y a n jours
const jour = n => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const jours = l => Object.fromEntries(l.map(n => [jour(n), 5]));
test('éclair : un toucher rapporte 5 watts, une fois par jour, et l’éclair s’allume en grand', async ({ page }) => {
  await ouvrir(page);
  await page.click('#ecl');
  await expect(page.locator('#eclMot')).toContainText('+5 watts');
  await expect(page.locator('#eclMot .eclGros')).toBeVisible();
  // Il part bien du petit éclair de l'en-tête
  const ecart = await page.evaluate(() => {
    const gros = document.querySelector('.eclGros');
    eclEnvol();
    $('eclMot').style.transition = 'none';
    gros.getAnimations().forEach(a => (a.pause(), (a.currentTime = 0)));
    const g = gros.getBoundingClientRect(),
      e = $('ecl').getBoundingClientRect();
    return Math.hypot(g.x + g.width / 2 - e.x - e.width / 2, g.y + g.height / 2 - e.y - e.height / 2);
  });
  expect(ecart).toBeLessThan(25);
  // Un deuxième toucher dans la foulée n'ouvre pas la boutique par surprise
  await page.click('#ecl');
  await expect(page.locator('#bout')).toBeHidden();
  await page.waitForTimeout(1000);
  // Déjà pris : toucher l'éclair ouvre la boutique, la touche retour la ferme
  await page.click('#ecl');
  await expect(page.locator('#bout')).toBeVisible();
  await expect(page.locator('#solde')).toHaveText('45');
  await page.waitForFunction(() => history.state && history.state.niveau === 1);
  await page.goBack();
  await expect(page.locator('#bout')).toBeHidden();
  await expect(page.locator('#vChoose')).toBeVisible();
});

test('éclair : le clavier suffit', async ({ page }) => {
  await ouvrir(page);
  await page.focus('#ecl');
  await page.keyboard.press('Enter');
  await expect(page.locator('#ecl')).toHaveClass(/on/);
});

test('éclair : septième jour, piles de secours et paliers', async ({ page }) => {
  await ouvrir(page, { 'pdc-eclair': { j: jours([1, 2, 3, 4, 5, 6]) } });
  await page.click('#ecl');
  await expect(page.locator('#eclMot')).toContainText('+30 watts');
  const serie = j =>
    page.evaluate(d => {
      ECL = eclLire(d);
      return eclBilan();
    }, j);
  // Un jour oublié : couvert par la pile d'une séance, sinon retour au dernier palier
  expect(await serie({ j: jours([1, 3, 4]), s: { [jour(4)]: 40 } })).toMatchObject({ serie: 3, piles: 0 });
  expect(await serie({ j: jours([1, 3, 4]) })).toMatchObject({ serie: 1, record: 2 });
  expect(await serie({ j: jours([2, 3, 4, 5, 6, 7, 8, 9, 10]) })).toMatchObject({ serie: 7, record: 9 });
  expect(await serie({ j: jours([1, 2]), s: { [jour(1)]: 40, [jour(2)]: 40, [jour(3)]: 40 } })).toMatchObject({ serie: 2, piles: 2 });
  // Pas encore pris aujourd'hui : rien n'est perdu
  expect(await serie({ j: jours([1]) })).toMatchObject({ serie: 1, oubli: null });
});

test('séance enregistrée : 40 watts et une pile, une seule fois par jour ; 20 de plus après une semaine sans séance', async ({ page }) => {
  await ouvrir(page, {
    'pdc-hist': [
      { id: 'a', date: new Date(Date.now() - 20 * 864e5).toISOString(), theme: 'full', level: 'normal', dur: 900, ex: [], keys: [] },
    ],
  });
  const seance = () =>
    page.evaluate(() => {
      launch();
      show('timer');
      finish();
      $('bilanSave').click();
    });
  await seance();
  await expect(page.locator('#finGain')).toContainText('+60');
  await expect(page.locator('#finPile')).toContainText('pile de secours');
  await expect(page.locator('#finMot')).not.toBeEmpty();
  await seance();
  await expect(page.locator('#finPile')).toContainText('Une seule séance par jour');
  expect(await page.evaluate(() => [eclWatts(), eclBilan().piles])).toEqual([100, 1]);
});

test('boutique : on essaie, on prend, et le choix habille le personnage partout', async ({ page }) => {
  await ouvrir(page, { 'pdc-eclair': { j: { [jour(0)]: 300 } } });
  await page.waitForFunction(() => PERSO.pret);
  await page.click('#ecl');
  await page.click('[data-o="3"]');
  await page.click('[data-id="or"]');
  await expect(page.locator('#achat')).toContainText('Encore 60 watts');
  expect(await page.evaluate(() => [bouTeintes() === bouObjet('or').t, bouMis('perso').id])).toEqual([true, 'simple']);
  await page.click('[data-o="1"]');
  await page.click('[data-id="plage"]');
  await page.click('#achat');
  expect(await page.evaluate(() => [eclWatts(), ECL.mis.decor, ECL.a])).toEqual([140, 'plage', { plage: 200 }]);
  await page.click('#bX');
  await expect(page.locator('#miniBtn .decor svg')).toHaveCount(1);
  await page.evaluate(() => {
    launch();
    show('timer');
  });
  await expect(page.locator('#miniBtn canvas.perso')).toBeVisible();
});

test('le personnage part en gris, sauf pour qui avait déjà l’appli', async ({ page, browser }) => {
  await ouvrir(page);
  expect(await page.evaluate(() => bouMis('perso').id)).toBe('simple');
  const ctx = await browser.newContext({ baseURL: 'http://127.0.0.1:8123', serviceWorkers: 'block' });
  const p2 = await ctx.newPage();
  await ouvrir(p2, { 'pdc-choice': { t: 'full', l: 'normal', e: {} } });
  expect(await p2.evaluate(() => [bouMis('perso').id, eclWatts()])).toEqual(['neon', 40]);
  await ctx.close();
});

test('compte : les gains et les objets de deux appareils se réunissent', async ({ page }) => {
  await page.route(SUPA, r => r.fulfill({ contentType: 'application/javascript', body: FAKE_MODULE }));
  await ouvrir(page, {
    'pdc-acc': 1,
    'pdc-eclair': { j: jours([0, 1]), a: { rose: 80 }, t: { s5: 50 } },
    'fake-sb': {
      session: { user: { id: 'user-a', email: 'a@test.fr' } },
      profiles: [
        {
          user_id: 'user-a',
          data: {
            theme: 'full',
            ecl: { j: jours([1, 2]), s: { [jour(2)]: 40 }, a: { rose: 80 }, mis: { eclair: 'rose' }, d: { squat: 30 } },
            ts: { ecl: '2027-01-01T10:00:00.000Z' },
          },
        },
      ],
    },
  });
  await expect.poll(() => page.evaluate(() => [eclWatts(), eclBilan().serie, ECL.mis.eclair, ECL.d.squat])).toEqual([65, 3, 'rose', 30]);
  await expect
    .poll(() => page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('fake-sb')).profiles[0].data.ecl.j).length))
    .toBe(3);
});

test('séance mystère : les exercices restent cachés jusqu’à leur tour', async ({ page }) => {
  await ouvrir(page, { 'pdc-eclair': { j: { [jour(0)]: 5 }, a: { mystere: 200 } } });
  await page.click('#ecl');
  await page.click('[data-id="mystere"]');
  await page.click('#achat');
  await expect(page.locator('#hTitle')).toContainText('Séance mystère');
  await expect(page.locator('#bout')).toBeHidden();
  const k = await page.evaluate(() => {
    go(steps.findIndex(s => s.type === 'work') - 1);
    return EX[steps[idx].ex].name;
  });
  await expect(page.locator('#sub')).toContainText('surprise');
  await expect(page.locator('#nextName')).toContainText('Surprise');
  expect(await page.evaluate(() => $('vTimer').innerText)).not.toContain(k);
  await page.click('#miniBtn');
  await expect(page.locator('#sheet')).not.toHaveClass(/open/);
  await page.evaluate(() => go(idx + 1));
  await expect(page.locator('#name')).toHaveText(k);
});

test('défi minute : 60 secondes, un score, un record, rien dans l’historique', async ({ page }) => {
  await ouvrir(page, { 'pdc-eclair': { j: { [jour(0)]: 5 }, a: { minute: 80 }, d: { squat: 25 } } });
  await page.click('#ecl');
  await page.click('[data-id="minute"]');
  await page.click('#achat');
  await expect(page.locator('.defi [data-d="squat"]')).toContainText('Record : 25');
  await page.click('.defi [data-d="squat"]');
  await expect(page.locator('#hTitle')).toContainText('Défi minute');
  expect(await page.evaluate(() => steps.map(s => s.dur))).toEqual([10, 60]);
  await page.evaluate(() => finish());
  await page.click('.defi [data-d="+"]');
  await page.click('.defi [data-d="garder"]');
  await expect(page.locator('#vChoose')).toBeVisible();
  expect(await page.evaluate(() => [ECL.d.squat, histLocal().length, lancee])).toEqual([26, 0, false]);
});
