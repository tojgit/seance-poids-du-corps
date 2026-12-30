const { test, expect } = require('@playwright/test');
const { FAKE_MODULE } = require('./fake-supabase');

const { SUPA } = require('./fake-supabase');
const USER_A = { id: 'user-a', email: 'a@test.fr' };
const USER_B = { id: 'user-b', email: 'b@test.fr' };
const SEANCE_A = {
  id: 'a1',
  date: '2026-12-01T10:00:00.000Z',
  theme: 'full',
  level: 'normal',
  dur: 1800,
  ex: ['Pompes'],
  keys: [],
  effort: 3,
  energie: 3,
  gene: 1,
  note: '',
};

test.beforeEach(async ({ page }) => {
  await page.route(SUPA, route => route.fulfill({ contentType: 'application/javascript', body: FAKE_MODULE }));
  page.on('dialog', d => d.accept());
});

// Initialise la fausse base et l'état local, puis recharge la page.
async function seed(page, { session, db = {}, local = {} }) {
  await page.goto('/');
  await page.evaluate(
    ({ session, db, local }) => {
      localStorage.clear();
      localStorage.setItem('fake-sb', JSON.stringify({ session, ...db }));
      if (session) localStorage.setItem('pdc-acc', '1');
      Object.entries(local).forEach(([k, v]) => localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)));
    },
    { session, db, local },
  );
  await page.reload();
}

const fakeDb = page => page.evaluate(() => JSON.parse(localStorage.getItem('fake-sb') || '{}'));

test('la suppression du compte efface les données en ligne et déconnecte', async ({ page }) => {
  await seed(page, {
    session: { user: USER_A },
    db: {
      profiles: [{ user_id: USER_A.id, data: { mat: {}, excl: [] } }],
      seances: [{ id: SEANCE_A.id, user_id: USER_A.id, data: SEANCE_A }],
    },
    local: { 'pdc-hist': [SEANCE_A], 'pdc-owner': USER_A.id },
  });

  await page.click('#accBtn');
  await page.click('#accPriv');
  await page.click('#privDel');

  await expect.poll(async () => (await fakeDb(page)).session ?? null).toBeNull();
  const db = await fakeDb(page);
  expect((db.profiles || []).filter(p => p.user_id === USER_A.id)).toHaveLength(0);
  expect((db.seances || []).filter(s => s.user_id === USER_A.id)).toHaveLength(0);
  await expect(page.locator('#privBody')).toContainText("Tu n'es pas connecté");
  expect(await page.evaluate(() => localStorage.getItem('pdc-acc'))).toBeNull();
});

test("changer de compte sur le même appareil ne reprend pas les séances de l'ancien compte", async ({ page }) => {
  await seed(page, {
    session: { user: USER_A },
    db: { seances: [{ id: SEANCE_A.id, user_id: USER_A.id, data: SEANCE_A }] },
    local: { 'pdc-hist': [SEANCE_A], 'pdc-owner': USER_A.id },
  });

  // Déconnexion puis connexion avec un autre e-mail, sur le même navigateur.
  await page.evaluate(user => {
    const d = JSON.parse(localStorage.getItem('fake-sb'));
    d.session = { user };
    localStorage.setItem('fake-sb', JSON.stringify(d));
  }, USER_B);
  await page.reload();

  await expect.poll(() => page.evaluate(() => localStorage.getItem('pdc-owner'))).toBe(USER_B.id);
  const hist = await page.evaluate(() => JSON.parse(localStorage.getItem('pdc-hist') || '[]'));
  expect(hist.find(e => e.id === SEANCE_A.id)).toBeUndefined();

  const db = await fakeDb(page);
  expect((db.seances || []).filter(s => s.user_id === USER_B.id && s.id === SEANCE_A.id)).toHaveLength(0);
  expect((db.seances || []).filter(s => s.user_id === USER_A.id)).toHaveLength(1);
});

test("le bouton Compte ramène à l'accueil depuis le minuteur", async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.click('#inviteX');
  await page.locator('[data-t="full"]').click();
  await page.click('#tPlan');
  await page.locator('#vPlan .row').first().click();
  await expect(page.locator('#vTimer')).toBeVisible();
  await expect(page.locator('#vChoose')).toBeHidden();
  await page.click('#accBtn');
  await expect(page.locator('#vChoose')).toBeVisible();
  await expect(page.locator('#acc')).toBeVisible();
});

test("Options : changer l'apparence, ouvrir le diagnostic, revenir à la connexion", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pdc-welcome-reporte', String(Date.now())));
  await page.goto('/');
  await page.click('#accBtn');
  await page.click('#accPriv');
  await page.getByRole('button', { name: 'Sombre' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-ui', 'dark');
  await expect(page.getByRole('button', { name: 'Sombre' })).toHaveAttribute('aria-pressed', 'true');
  await page.locator('.diag summary').click();
  await expect(page.locator('#logCopy')).toBeVisible();
  await page.locator('#privCo').click();
  await expect(page.locator('#accMail')).toBeVisible();
});

test('Connexion par code : demande, code faux, appli rechargée entre-temps, puis bon code', async ({ page }) => {
  await page.goto('/');
  await page.click('#accBtn');
  await page.fill('#accMail', 'c@test.fr');
  await page.click('#accGo');
  await expect(page.locator('#codeForm')).toContainText('c@test.fr');
  await expect(page.locator('#accCode')).toBeFocused();

  // Trop court : rien n'est envoyé
  await page.fill('#accCode', '12');
  await page.click('#codeGo');
  await expect(page.locator('#codeNote')).toContainText('tous les chiffres');

  await page.fill('#accCode', '000000');
  await page.click('#codeGo');
  await expect(page.locator('#codeNote')).toContainText("n'est pas le bon");

  // Un redessin de l'accueil ne perd pas la saisie
  await page.fill('#accCode', '123');
  await page.evaluate(() => bindAcc());
  await expect(page.locator('#accCode')).toHaveValue('123');

  // Le téléphone a rechargé l'appli pendant la lecture de l'e-mail
  await page.reload();
  await expect(page.locator('#accCode')).toBeVisible();
  await expect(page.locator('#welcome')).toBeHidden();
  await page.fill('#accCode', '123 456');
  await page.press('#accCode', 'Enter');
  await expect(page.locator('#acc .accMoi')).toHaveText('c@test.fr');
  await expect(page.locator('#toast')).toContainText('Connecté en tant que c@test.fr');
  expect(await page.evaluate(() => localStorage.getItem('pdc-code'))).toBeNull();
  // js/retour.js recale l'historique du navigateur (le volet est ouvert : un cran). Recharger pendant ce temps peut sortir de l'appli
  await page.waitForFunction(() => history.state && history.state.niveau === 1);
  await page.reload();
  await expect(page.locator('#accBtn')).toHaveClass(/on/);
});

test("Connexion par code : depuis la fenêtre d'invitation, puis changer d'adresse", async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => showWelcome());
  await page.fill('#wMail', 'faute@test.fr');
  await page.click('#wGo');
  await expect(page.locator('#welcome')).toBeHidden();
  await expect(page.locator('#accCode')).toBeVisible();
  await page.click('#codeRenvoi');
  await expect(page.locator('#codeNote')).toContainText('Nouvel e-mail envoyé');
  await page.click('#codeChanger');
  await expect(page.locator('#accMail')).toHaveValue('faute@test.fr');
});

test("Connexion par code : une demande de plus d'une heure est oubliée", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('pdc-acc', '1');
    localStorage.setItem('pdc-code', JSON.stringify({ mail: 'c@test.fr', t: Date.now() - 61 * 6e4 }));
  });
  await page.goto('/');
  await page.click('#accBtn');
  await expect(page.locator('#accMail')).toBeVisible();
  await expect(page.locator('#accCode')).toHaveCount(0);
});
