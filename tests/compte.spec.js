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
