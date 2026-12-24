const { test, expect } = require('@playwright/test');

test('invitation : Installer déclenche l’invite du navigateur', async ({ page }) => {
  // L'invitation attend une première séance enregistrée, et que la fenêtre de connexion soit écartée
  await page.addInitScript(() => {
    localStorage.setItem('pdc-welcome-reporte', String(Date.now()));
    localStorage.setItem(
      'pdc-hist',
      '[{"id":"a","date":"2026-12-20T10:00:00.000Z","theme":"haut","level":"normal","dur":600,"ex":[],"keys":[]}]',
    );
  });
  await page.goto('/');
  await page.evaluate(() => {
    const e = new Event('beforeinstallprompt');
    e.prompt = () => {
      window.__invite = true;
    };
    e.userChoice = Promise.resolve({ outcome: 'accepted' });
    window.dispatchEvent(e);
    afficherInstall();
  });
  await page.locator('.sheetBg.open [data-i="oui"]').click();
  expect(await page.evaluate(() => window.__invite)).toBe(true);
});

test('invitation : Plus tard masque la proposition pendant 7 jours', async ({ page }) => {
  // L'invitation attend une première séance enregistrée, et que la fenêtre de connexion soit écartée
  await page.addInitScript(() => {
    localStorage.setItem('pdc-welcome-reporte', String(Date.now()));
    localStorage.setItem(
      'pdc-hist',
      '[{"id":"a","date":"2026-12-20T10:00:00.000Z","theme":"haut","level":"normal","dur":600,"ex":[],"keys":[]}]',
    );
  });
  await page.goto('/');
  await page.evaluate(() => {
    const e = new Event('beforeinstallprompt');
    e.prompt = () => {};
    e.userChoice = Promise.resolve({ outcome: 'dismissed' });
    window.dispatchEvent(e);
    afficherInstall();
  });
  await page.locator('.sheetBg.open [data-i="non"]').click();
  await expect(page.locator('[aria-label="Installer l\'application"]')).toHaveCount(0);
  const reporte = await page.evaluate(() => {
    afficherInstall();
    return document.querySelectorAll('[aria-label="Installer l\'application"]').length;
  });
  expect(reporte).toBe(0);
});

test('invitation : attend que la fenêtre de connexion soit fermée', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    document.getElementById('welcome').classList.remove('hidden');
    const e = new Event('beforeinstallprompt');
    e.prompt = () => {};
    e.userChoice = Promise.resolve({ outcome: 'dismissed' });
    window.dispatchEvent(e);
    afficherInstall();
  });
  await expect(page.locator('[aria-label="Installer l\'application"]')).toHaveCount(0);
});

test('connexion : Plus tard masque l’invitation pendant 7 jours', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    showWelcome();
  });
  await expect(page.locator('#welcome')).not.toHaveClass(/hidden/);
  await page.locator('#wLater').click();
  await expect(page.locator('#welcome')).toHaveClass(/hidden/);
  await page.evaluate(() => {
    showWelcome();
  });
  await expect(page.locator('#welcome')).toHaveClass(/hidden/);
  const t = await page.evaluate(() => +localStorage.getItem('pdc-welcome-reporte'));
  expect(Date.now() - t).toBeLessThan(60000);
});

test('compte : le bouton Installer explique quoi faire même après « Plus tard »', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => document.getElementById('welcome'));
  await page.evaluate(() => {
    localStorage.setItem('pdc-install-reporte', String(Date.now()));
    document.getElementById('welcome').classList.add('hidden');
  });
  await page.evaluate(() => openPriv());
  await expect(page.locator('#privInstall')).toBeVisible();
  await page.evaluate(() => document.getElementById('privInstall').click());
  await expect(page.locator('[aria-label="Installer l\'application"]')).toBeVisible();
  await expect(page.locator('[aria-label="Installer l\'application"]')).toContainText('menu');
});

test('hub : l’adresse ?installer ouvre directement la fenêtre d’installation', async ({ page }) => {
  await page.goto('/?installer');
  await expect(page.locator('[aria-label="Installer l\'application"]')).toBeVisible({ timeout: 8000 });
  expect(page.url()).not.toContain('installer');
  await expect(page.locator('#welcome')).toHaveClass(/hidden/);
});
