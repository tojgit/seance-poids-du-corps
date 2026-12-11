const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const { FAKE_MODULE } = require('./fake-supabase');

const SUPA = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

test.beforeEach(async ({ page }) => {
  await page.route(SUPA, route => route.fulfill({ contentType: 'application/javascript', body: FAKE_MODULE }));
  page.on('dialog', d => d.accept());
});

// Journal : une donnée locale illisible doit être journalisée, pas avalée en silence
test('une erreur de lecture est journalisée et visible dans la page Compte', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('pdc-mat', '{pas du json');
  });
  await page.reload();
  await page.waitForFunction(() => (JSON.parse(localStorage.getItem('pdc-log') || '[]')).length > 0);
  const log = await page.evaluate(() => JSON.parse(localStorage.getItem('pdc-log')));
  expect(log.some(e => e.w === 'stockage')).toBe(true);
  await page.evaluate(() => openPriv());
  await expect(page.locator('#logList')).toContainText('stockage');
  await expect(page.locator('#privBody')).toContainText('Diagnostic · version');
});

test('le bouton Effacer vide le journal', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('pdc-log', JSON.stringify([{ t: new Date().toISOString(), w: 'test', m: 'x', v: '1' }])); });
  await page.reload();
  await page.evaluate(() => openPriv());
  await page.evaluate(() => document.getElementById('logClear').click());
  await expect.poll(() => page.evaluate(() => localStorage.getItem('pdc-log'))).toBeNull();
});

// Service worker : enregistré, cache versionné et pages en réseau d'abord
test.describe('service worker', () => {
  test.use({ serviceWorkers: 'allow' });

  test('enregistré, contrôle la page et cache versionné', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(async () => {
      await navigator.serviceWorker.register('sw.js');
      await navigator.serviceWorker.ready;
    });
    // Le rechargement automatique de la page (prise de contrôle) peut interrompre cette navigation : on attend la page contrôlée
    await page.goto('/').catch(() => {});
    await page.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 15000 });
    const cacheNames = await page.evaluate(() => caches.keys());
    expect(cacheNames.some(n => /^seances-\d+\.\d+\.\d+-[0-9a-f]+$/.test(n))).toBe(true);
    const controlled = await page.evaluate(() => !!navigator.serviceWorker.controller);
    expect(controlled).toBe(true);
  });

  test('une nouvelle version affiche le bandeau de mise à jour', async ({ page }) => {
    // Le navigateur compare les octets de sw.js : on modifie le fichier servi le temps du test, puis on le restaure
    const file = path.join(__dirname, '..', 'sw.js');
    const original = fs.readFileSync(file, 'utf8');
    try {
      await page.goto('/');
      await page.waitForFunction(() => navigator.serviceWorker.controller);
      fs.writeFileSync(file, original + '\n// version de test ' + Date.now() + '\n');
      // Une recharge automatique (prise de contrôle) peut survenir pendant l'appel : on attend la page stable et on relance
      for (let i = 0; i < 5; i++) {
        try {
          await page.waitForLoadState('load');
          await page.evaluate(() => navigator.serviceWorker.getRegistration().then(r => r.update()));
          break;
        } catch (e) {
          if (i === 4) throw e;
        }
      }
      await expect(page.locator('#updBar')).toBeVisible({ timeout: 20000 });
      await expect(page.locator('#updBar')).toContainText('Nouvelle version disponible');
    } finally {
      fs.writeFileSync(file, original);
    }
  });
});
