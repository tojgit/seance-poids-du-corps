const { test, expect } = require('@playwright/test');
const { FAKE_MODULE } = require('./fake-supabase');

const { SUPA } = require('./fake-supabase');
const jours = n => Array.from({ length: n }, (_, i) => new Date(Date.UTC(2026, 11, 1 + i)).toISOString());

test.beforeEach(async ({ page }) => {
  await page.route(SUPA, route => route.fulfill({ contentType: 'application/javascript', body: FAKE_MODULE }));
  await page.addInitScript(() => localStorage.setItem('pdc-welcome-reporte', String(Date.now())));
});
// Ouvre l'appli avec une avancée déjà enregistrée
async function ouvrir(page, prog, autres = {}) {
  await page.goto('/');
  await page.evaluate(l => Object.entries(l).forEach(([k, v]) => localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v))), {
    ...(prog ? { 'pdc-prog': prog } : {}),
    ...autres,
  });
  await page.reload();
}
const avancee = page => page.evaluate(() => JSON.parse(localStorage.getItem('pdc-prog') || 'null'));

test("lancer un programme, faire une étape : l'avancée est affichée et gardée", async ({ page }) => {
  await ouvrir(page);
  const avant = await page.evaluate(() => [theme, level]);
  // L'accueil ouvre sur la séance libre ; l'onglet Programme montre directement les six programmes
  await expect(page.locator('#themes')).toBeVisible();
  await page.locator('#modeBar [data-m="prog"]').click();
  await expect(page.locator('.pProg')).toHaveCount(6);
  await page.locator('[data-id="reprise"]').click();
  await expect(page.locator('.pEt')).toHaveCount(12);
  await page.getByRole('button', { name: 'Lancer le programme' }).click();
  const prevus = await page.evaluate(() => progProchaine().d.circuit);
  await page.getByRole('button', { name: 'Commencer' }).click();
  await expect(page.locator('#vTimer')).toBeVisible();
  await expect(page.locator('#hTitle')).toContainText('La reprise');
  await expect(page.locator('#hSub')).toContainText('Étape 1 sur 12');
  // La séance contient les exercices annoncés, au rythme de l'étape, sans toucher au choix des séances libres
  expect(await page.evaluate(() => cur.circuit)).toEqual(prevus);
  expect(
    await page.evaluate(() =>
      steps
        .filter(s => s.type === 'work')
        .map(s => s.round)
        .pop(),
    ),
  ).toBe(2);
  expect(await page.evaluate(() => [theme, level])).toEqual(avant);
  await page.evaluate(() => finish());
  await expect(page.locator('#finProg')).toContainText('Étape 1 faite, encore 11 séances');
  await page.reload();
  await expect(page.locator('.pCarte')).toContainText('Étape 2 sur 12');
});

test('accueil : programme et séance libre ne sont jamais affichés ensemble', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await ouvrir(page, { id: 'pilates', fait: jours(3), adj: 0, finis: [] });
  // Programme en cours : l'appli s'ouvre dessus, et le bouton dit quelle étape on lance
  await expect(page.locator('.pCarte .go')).toBeInViewport();
  await expect(page.locator('.pCarte .go')).toHaveText("Faire l'étape 4");
  await expect(page.locator('#themes')).toBeHidden();
  await expect(page.locator('#hTitle')).toBeHidden();
  await page.locator('#tPlan').click();
  await expect(page.locator('.pEt')).toHaveCount(16);
  await page.locator('#tChoose').click();
  // offsetTop : la place dans la page, sans l'animation d'arrivée
  const place = () => page.locator('#modeBar').evaluate(e => e.offsetTop);
  const haut = await place();
  await page.locator('#modeBar [data-m="libre"]').click();
  await expect(page.locator('#themes')).toBeVisible();
  await expect(page.locator('#hTitle')).toBeVisible();
  await expect(page.locator('.pCarte')).toBeHidden();
  expect(await place()).toBe(haut);
  await page.locator('[data-t="full"]').click();
  await page.locator('#tPlan').click();
  await expect(page.locator('#vPlan')).toBeVisible();
  // Séance libre en cours : les onglets laissent la place à « Reprendre »
  await page.evaluate(() => {
    launch();
    show('timer');
    start();
    show('choose');
  });
  await expect(page.locator('#modeBar')).toBeHidden();
  await expect(page.locator('#themes')).toBeVisible();
  await expect(page.locator('#tTimer')).toBeVisible();
});

test.describe('au doigt', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 740 } });
  test("accueil : on change d'onglet en glissant, sans lancer ce qui est sous le doigt", async ({ page }) => {
    await ouvrir(page, { id: 'pilates', fait: jours(3), adj: 0, finis: [] });
    const cdp = await page.context().newCDPSession(page);
    const glisser = async (x1, y1, x2, y2) => {
      const t = (type, p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p[0], y: p[1] }] : [] });
      await t('touchStart', [x1, y1]);
      for (let i = 1; i <= 8; i++) await t('touchMove', [x1 + ((x2 - x1) * i) / 8, y1 + ((y2 - y1) * i) / 8]);
      await t('touchEnd');
      await expect(page.locator('html')).not.toHaveClass(/modeGlisse/);
    };
    const onglet = m => expect(page.locator(`#modeBar [data-m="${m}"]`)).toHaveAttribute('aria-pressed', 'true');
    await onglet('prog');
    // Départ au bord de l'écran : laissé au navigateur
    await glisser(386, 500, 90, 500);
    await onglet('prog');
    // Départ sur la carte du programme : sa fiche ne s'ouvre pas
    const b = await page.locator('.pVoir').boundingBox(),
      y = b.y + b.height / 2;
    await glisser(320, y, 90, y + 10);
    await onglet('libre');
    await expect(page.locator('#themes')).toBeVisible();
    await expect(page.locator('#vProg')).toBeHidden();
    const theme = await page.evaluate(() => window.eval('theme'));
    // Pas d'onglet de ce côté, ou défilement vertical : rien ne change
    await glisser(320, 400, 90, 400);
    await glisser(200, 500, 260, 300);
    await onglet('libre');
    await glisser(90, 400, 320, 400);
    await onglet('prog');
    await expect(page.locator('.pCarte')).toBeVisible();
    expect(await page.evaluate(() => window.eval('theme'))).toBe(theme);
    expect(await page.evaluate(() => [scrollX, getComputedStyle(document.getElementById('progAccueil')).translate])).toEqual([0, 'none']);
  });
  test("bouton à glisser : un toucher ne lance rien, glisser jusqu'au bout lance l'étape", async ({ page }) => {
    await ouvrir(page, { id: 'pilates', fait: jours(3), adj: 0, finis: [] });
    const cdp = await page.context().newCDPSession(page),
      go = page.locator('.pCarte .glis');
    await page.waitForTimeout(700);
    const b = await go.boundingBox(),
      y = b.y + b.height / 2,
      x0 = b.x + 30;
    const glisser = async x => {
      const t = (type, p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p, y }] : [] });
      await t('touchStart', x0);
      for (let i = 1; i <= 8; i++) await t('touchMove', x0 + ((x - x0) * i) / 8);
      await t('touchEnd');
    };
    await go.tap();
    await expect(go).toHaveClass(/montre/);
    // Trop court : la pastille revient, et l'onglet ne change pas
    await glisser(x0 + 90);
    await expect.poll(() => go.evaluate(e => e.style.getPropertyValue('--g'))).toBe('0px');
    await page.waitForTimeout(300);
    await expect(page.locator('#vTimer')).toBeHidden();
    await expect(page.locator('#modeBar [data-m="prog"]')).toHaveAttribute('aria-pressed', 'true');
    await glisser(b.x + b.width - 12);
    await expect(page.locator('#vTimer')).toBeVisible();
    await expect(page.locator('#hSub')).toContainText('Étape 4 sur 16');
  });
  test('« Lancer le programme » se touche, « Commencer » se glisse', async ({ page }) => {
    await ouvrir(page);
    await page.evaluate(() => openProg('fiche', 'reprise'));
    await page.getByRole('button', { name: 'Lancer le programme' }).tap();
    await expect(page.locator('.pNow .glis')).toHaveText('Commencer');
    await page.locator('.pNow .glis').tap();
    await expect(page.locator('.pNow .glis')).toHaveClass(/montre/);
    await expect(page.locator('#vTimer')).toBeHidden();
  });
  test('bouton à glisser : le clavier le déclenche', async ({ page }) => {
    await ouvrir(page, { id: 'pilates', fait: jours(3), adj: 0, finis: [] });
    await page.locator('.pCarte .glis').press('Enter');
    await expect(page.locator('#vTimer')).toBeVisible();
  });
});

test("bilan : une séance très dure allège l'étape suivante, et elle seule", async ({ page }) => {
  await ouvrir(page, { id: 'haut', fait: jours(6), adj: 0, finis: [] });
  await page.evaluate(() => {
    progLancerEtape();
    finish();
    progRessenti(5, 1);
  });
  await expect(page.locator('#finProg')).toContainText('un cran plus légère');
  expect(await page.evaluate(() => [progProchaine().n, progEtapes(progDe('haut'))[7].n])).toEqual([0, 1]);
  await page.evaluate(() => {
    progLancerEtape();
    finish();
  });
  expect(await page.evaluate(() => progProchaine().n)).toBe(1);
});

test("bilan : le curseur d'effort de l'écran de fin règle l'étape suivante", async ({ page }) => {
  await ouvrir(page, { id: 'haut', fait: jours(6), adj: 0, finis: [] });
  await page.evaluate(() => {
    progLancerEtape();
    finish();
  });
  await page.locator('#gEff').evaluate(e => {
    e.value = 1;
    e.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await page.locator('#bilanSave').click();
  await expect(page.locator('#finProg')).toContainText("montera d'un cran");
  expect((await avancee(page)).adj).toBe(1);
});

test("une étape n'est validée qu'une fois, et pas si la séance est arrêtée trop tôt", async ({ page }) => {
  await ouvrir(page, { id: 'ventre', fait: jours(2), adj: 0, finis: [] });
  await page.evaluate(() => {
    progLancerEtape();
    terminerTot(TOTAL * 0.4);
  });
  await expect(page.locator('#finProg')).toContainText("n'est pas validée");
  expect((await avancee(page)).fait).toHaveLength(2);
  await page.evaluate(() => {
    progLancerEtape();
    terminerTot(TOTAL * 0.8);
  });
  expect((await avancee(page)).fait).toHaveLength(3);
  await page.evaluate(() => {
    reset();
    finish();
  });
  expect((await avancee(page)).fait).toHaveLength(3);
});

test('une séance libre ne fait pas avancer le programme', async ({ page }) => {
  await ouvrir(page, { id: 'ventre', fait: jours(2), adj: 0, finis: [] });
  await page.evaluate(() => {
    launch();
    show('timer');
    finish();
  });
  await expect(page.locator('#finProg')).toBeHidden();
  expect((await avancee(page)).fait).toHaveLength(2);
});

test('dernière étape : programme terminé, puis marqué dans la liste', async ({ page }) => {
  await ouvrir(page, { id: 'cardio', fait: jours(11), adj: 0, finis: [] });
  await page.evaluate(() => {
    progLancerEtape();
    finish();
  });
  await expect(page.locator('#finProg')).toContainText('Programme terminé');
  await expect(page.locator('#finProg .pChif')).toContainText(/\d+\s*semaine/);
  // La suite est proposée après le bilan, pour ne pas perdre la séance en partant trop tôt
  await page.locator('#bilanSave').click();
  await page.locator('#finSuite').getByRole('button', { name: 'La reprise' }).click();
  await expect(page.getByRole('button', { name: 'Lancer le programme' })).toBeVisible();
  await page.locator('#vProg [data-p="liste"]').click();
  await expect(page.locator('#progAccueil [data-id="cardio"]')).toContainText('Terminé le');
  // Une marche par séance, toutes pleines pour un programme fini, vides pour les autres
  await expect(page.locator('[data-id="cardio"] .pMarches i.f')).toHaveCount(12);
  await expect(page.locator('[data-id="haut"] .pMarches i')).toHaveCount(18);
  await expect(page.locator('[data-id="haut"] .pMarches i.f')).toHaveCount(0);
});

test('une étape en cours est reprise après une actualisation', async ({ page }) => {
  await ouvrir(page, { id: 'pilates', fait: jours(4), adj: 0, finis: [] });
  await page.evaluate(() => {
    progLancerEtape();
    go(8);
    start();
  });
  await page.reload();
  await expect(page.locator('#hSub')).toContainText('Étape 5 sur 16');
  expect(await page.evaluate(() => steps.find(s => s.type === 'flow').dur)).toBe(50);
  await page.evaluate(() => finish());
  expect((await avancee(page)).fait).toHaveLength(5);
});

test('changer ou arrêter demande une confirmation', async ({ page }) => {
  await ouvrir(page, { id: 'bas', fait: jours(3), adj: 0, finis: [] });
  await page.evaluate(() => openProg('fiche', 'haut'));
  await page.getByRole('button', { name: 'Lancer le programme' }).click();
  await page.getByRole('button', { name: 'Annuler' }).click();
  expect((await avancee(page)).id).toBe('bas');
  await expect(page.locator('.stopSheet')).toHaveCount(0);
  await page.getByRole('button', { name: 'Lancer le programme' }).click();
  await page.getByRole('button', { name: 'Changer de programme' }).click();
  await expect(page.locator('.pNow')).toContainText('Étape 1');
  expect((await avancee(page)).id).toBe('haut');
  await expect(page.locator('.stopSheet')).toHaveCount(0);
  await page.getByRole('button', { name: 'Arrêter ce programme' }).click();
  await page.getByRole('button', { name: 'Arrêter le programme' }).click();
  await expect(page.locator('#progAccueil .pProg')).toHaveCount(6);
  expect((await avancee(page)).id).toBeNull();
});

test("compte : l'avancée la plus récente l'emporte, dans les deux sens", async ({ page }) => {
  const u = { id: 'user-a', email: 'a@test.fr' };
  const base = data => JSON.stringify({ session: { user: u }, profiles: [{ user_id: u.id, data }], seances: [] });
  const loin = { id: 'haut', fait: jours(5), adj: 0, finis: [] };
  // Le compte est plus récent
  await ouvrir(
    page,
    { id: 'bas', fait: jours(1), adj: 0, finis: [] },
    {
      'pdc-owner': u.id,
      'pdc-acc': '1',
      'pdc-ts': { prog: '2026-12-01T00:00:00.000Z' },
      'fake-sb': base({ prog: loin, ts: { prog: '2026-12-05T00:00:00.000Z' } }),
    },
  );
  await expect(page.locator('.pCarte')).toContainText('Étape 6 sur 18');
  // Un compte où aucun programme n'a été lancé n'efface pas celui du téléphone
  await ouvrir(
    page,
    { id: 'bas', fait: jours(1), adj: 0, finis: [] },
    { 'pdc-ts': { prog: '2026-12-06T00:00:00.000Z' }, 'fake-sb': base({ prog: { id: null, fait: [], adj: 0, finis: [] }, ts: {} }) },
  );
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('fake-sb')).profiles[0].data.prog.id)).toBe('bas');
  await expect(page.locator('.pCarte')).toContainText('Étape 2 sur 12');
});

test('les repères se durcissent de semaine en semaine et le reste varie', async ({ page }) => {
  await ouvrir(page);
  const r = await page.evaluate(() => {
    eq = {};
    EXCL = new Set();
    const l = progPlan(progDe('haut')),
      pompes = l.filter(s => s.t === 'haut').map(s => s.d.circuit[0]);
    delete progPlans.haut;
    const encore = progPlan(progDe('haut')).map(s => s.d.circuit);
    EXCL = new Set(['pompesArcher']);
    const sansArcher = progPlan(progDe('haut')).map(s => s.d.circuit);
    return {
      pompes: [...new Set(pompes)],
      stable: JSON.stringify(encore) === JSON.stringify(l.map(s => s.d.circuit)),
      doublons: PROGRAMMES.flatMap(p => progPlan(p)).filter(
        s => new Set(s.d.circuit).size !== s.d.circuit.length || s.d.circuit.length !== THEMES[s.t].slots.length,
      ).length,
      differents: new Set(l.flatMap(s => s.d.circuit)).size,
      max: Math.max(...Object.values(l.flatMap(s => s.d.circuit).reduce((a, k) => ((a[k] = (a[k] || 0) + 1), a), {}))),
      sansArcher: sansArcher[17][0],
      reste: sansArcher.flat().includes('pompesArcher'),
      hasardRendu: hasard === Math.random,
    };
  });
  expect(r.pompes).toEqual(['pompesGenoux', 'pompes', 'pompesLentes', 'pompesArcher']);
  expect(r.stable).toBe(true);
  expect(r.doublons).toBe(0);
  expect(r.differents).toBeGreaterThanOrEqual(26);
  expect(r.max).toBeLessThanOrEqual(9);
  expect(r.sansArcher).toBe('pompesLentes');
  expect(r.reste).toBe(false);
  expect(r.hasardRendu).toBe(true);
});

test('la fiche montre les repères et les exercices de chaque étape', async ({ page }) => {
  await ouvrir(page);
  await page.evaluate(() => openProg('fiche', 'haut'));
  await expect(page.locator('.pRep')).toContainText('Pompes sur les genoux→Pompes archer');
  await page.locator('.pEt button').last().click();
  await expect(page.locator('.pEt p b').first()).toHaveText('Pompes archer');
  // Tous les exercices ont une figurine et une zone
  expect(await page.evaluate(() => Object.keys(EX).filter(k => !ANIM[k] || zoneOf(k) === 'Autre'))).toEqual([]);
});

test('objectif : garder la forme reste au même effort, le niveau décale la progression', async ({ page }) => {
  await ouvrir(page);
  await page.evaluate(() => openProg('fiche', 'haut'));
  const paliers = () =>
    page.evaluate(() =>
      progPlan(progDe('haut'))
        .filter((_, i) => i % 3 === 0)
        .map(s => s.n),
    );
  expect(await paliers()).toEqual([0, 1, 1, 2, 3, 4]);
  await page.getByRole('button', { name: 'Intense' }).click();
  expect(await paliers()).toEqual([1, 2, 2, 3, 4, 4]);
  await page.locator('[data-obj="stable"]').click();
  expect(await paliers()).toEqual([3, 3, 3, 3, 3, 3]);
  await expect(page.locator('#vProg')).toContainText("L'effort reste le même");
  await page.getByRole('button', { name: 'Lancer le programme' }).click();
  expect(await avancee(page)).toMatchObject({ id: 'haut', obj: 'stable', niv: 'intense' });
  // « Très facile » ne renforce pas quand on veut rester stable, « Très dur » allège toujours
  await page.evaluate(() => {
    progLancerEtape();
    finish();
    progRessenti(1, 0);
  });
  expect((await avancee(page)).adj).toBe(0);
  await page.evaluate(() => progRessenti(5, 0));
  expect((await avancee(page)).adj).toBe(-1);
});

test('objectif : changer en cours de route ne touche que les étapes qui restent', async ({ page }) => {
  // Avancée enregistrée avant l'arrivée des objectifs : le programme continue comme prévu
  await ouvrir(page, { id: 'reprise', fait: jours(7), adj: 0, finis: [] });
  const paliers = () => page.evaluate(() => progPlan(progDe('reprise')).map(s => s.n));
  expect(await paliers()).toEqual([0, 0, 0, 0, 0, 0, 1, 1, 1, 2, 2, 2]);
  await page.locator('.pVoir').click();
  await page.locator('.pChange summary').click();
  await page.locator('[data-obj="stable"]').click();
  await expect(page.locator('.pChange summary')).toContainText('Garder la forme');
  await page.locator('[data-niv="doux"]').click();
  expect(await paliers()).toEqual([0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1]);
  await page.locator('[data-niv="intense"]').click();
  await page.reload();
  expect(await paliers()).toEqual([0, 0, 0, 0, 0, 0, 1, 3, 3, 3, 3, 3]);
  expect((await avancee(page)).fait).toHaveLength(7);
});

test("objectif : la carte de fin ne montre un écart que si l'effort a monté", async ({ page }) => {
  await ouvrir(page, { id: 'cardio', obj: 'stable', niv: 'normal', pals: Array(11).fill(2), fait: jours(11), adj: 0, finis: [] });
  expect(
    await page.evaluate(() => {
      progLancerEtape();
      finish();
      return resumeProgramme('cardio').ecarts;
    }),
  ).toEqual([]);
  await ouvrir(page, {
    id: 'haut',
    niv: 'doux',
    pals: [0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3],
    fait: jours(17),
    adj: 0,
    finis: [],
  });
  expect(
    await page.evaluate(() => {
      progLancerEtape();
      finish();
      return resumeProgramme('haut').ecarts[0];
    }),
  ).toEqual(['Pompes', 'Pompes sur les genoux', 'Pompes lentes']);
});
