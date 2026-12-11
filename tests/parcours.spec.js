const { test, expect } = require('@playwright/test');
const { FAKE_MODULE } = require('./fake-supabase');

const SUPA = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
const SEANCE = { id: 'h1', date: '2026-12-01T10:00:00.000Z', updated_at: '2026-12-01T10:00:00.000Z', theme: 'full', level: 'normal', dur: 1800, ex: ['Pompes'], keys: [], effort: 3, energie: 3, gene: 1, note: '' };

test.beforeEach(async ({ page }) => {
  await page.route(SUPA, route => route.fulfill({ contentType: 'application/javascript', body: FAKE_MODULE }));
  page.on('dialog', d => d.accept());
});

// Ferme l'écran d'accueil s'il s'affiche (première visite)
// La carte apparaît avec un léger retard : on attend qu'elle soit là, puis on la masque
async function closeWelcome(page) {
  await page.waitForFunction(() => document.getElementById('welcome'));
  await page.evaluate(() => document.getElementById('welcome').classList.add('hidden'));
}

test('lancement : le bouton GO ouvre le minuteur', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await closeWelcome(page);
  await page.evaluate(() => document.getElementById('goBtn').click());
  await expect(page.locator('#vTimer')).toBeVisible();
  await expect(page.locator('#sec')).not.toHaveText('');
});

test('minuteur : le décompte avance quand on lance la lecture', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await closeWelcome(page);
  await page.evaluate(() => document.getElementById('goBtn').click());
  const before = await page.locator('#totalLeft').textContent();
  await page.evaluate(() => document.getElementById('play').click());
  await page.waitForTimeout(2200);
  const after = await page.locator('#totalLeft').textContent();
  expect(after).not.toBe(before);
  await page.evaluate(() => document.getElementById('play').click()); // pause
});

test('historique : une séance enregistrée s\'affiche dans l\'historique', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(seance => {
    localStorage.clear();
    localStorage.setItem('pdc-hist', JSON.stringify([seance]));
  }, SEANCE);
  await page.reload();
  await closeWelcome(page);
  await page.evaluate(() => openHist());
  await expect(page.locator('#vHist')).toBeVisible();
  await expect(page.locator('#histList')).toContainText('Pompes');
});

test('mode clair : le fond passe en couleur claire', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('pdc-ui', 'light'); });
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-ui', 'light');
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(bg).toBe('rgb(244, 244, 241)'); // #f4f4f1
});

test('mode sombre : le fond reste sombre', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('pdc-ui', 'dark'); });
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-ui', 'dark');
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(bg).not.toBe('rgb(244, 244, 241)');
});
