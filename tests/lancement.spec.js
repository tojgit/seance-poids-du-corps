const { test, expect } = require('@playwright/test');
const { FAKE_MODULE } = require('./fake-supabase');
const { SUPA } = require('./fake-supabase');
const sansInvitation = page => page.addInitScript(() => localStorage.setItem('pdc-welcome-reporte', String(Date.now())));

test('animation de lancement : une fois par ouverture, puis elle disparaît', async ({ page }) => {
  await sansInvitation(page);
  await page.goto('/');
  await expect(page.locator('#intro')).toHaveCount(0, { timeout: 5000 });
  expect(await page.evaluate(() => sessionStorage.getItem('pdc-intro'))).toBe('1');
  await page.reload();
  await expect(page.locator('html')).not.toHaveClass(/intro/);
});

test("animation de lancement : rien si le téléphone demande moins d'animations", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('#intro')).toBeHidden();
  expect(await page.evaluate(() => sessionStorage.getItem('pdc-intro'))).toBeNull();
});

test.describe('service worker', () => {
  test.use({ serviceWorkers: 'allow' });

  test('première visite : la page ne se recharge pas', async ({ page }) => {
    let n = 0;
    page.on('load', () => n++);
    await page.goto('/');
    await page.waitForFunction(() => navigator.serviceWorker.controller);
    await page.waitForTimeout(800);
    expect(n).toBe(1);
  });

  test('les voix sont gardées à part, et marchent hors connexion', async ({ page, context }) => {
    await sansInvitation(page);
    await page.goto('/');
    await page.waitForFunction(() => navigator.serviceWorker.controller);
    await page.evaluate(() => garderVoix());
    const n = await page.evaluate(async () => {
      const k = (await caches.keys()).find(k => k.startsWith('sons-'));
      return (await (await caches.open(k)).keys()).length;
    });
    expect(n).toBe(await page.evaluate(() => phrasesConnues().length));
    await context.setOffline(true);
    await page.reload();
    const joue = await page.evaluate(async () => {
      ensureAudio();
      return !!(await chargerPhrase('@lea', 'Change de côté'));
    });
    expect(joue).toBe(true);
  });
});

test('voix par défaut : Léa dit tous les exercices, sans la voix du téléphone', async ({ page }) => {
  await sansInvitation(page);
  await page.goto('/');
  const r = await page.evaluate(async () => {
    let tel = 0;
    speechSynthesis.speak = () => {
      tel++;
    };
    ensureAudio();
    const sons = await Promise.all(Object.keys(EX).map(k => chargerPhrase(voixPack(), spoken(k))));
    Object.keys(EX).forEach(k => playVoice(k, spoken(k)));
    return { voix: voixPack(), manque: sons.filter(b => !b).length, tel, choix: document.getElementById('voixSel').value };
  });
  expect(r).toEqual({ voix: '@lea', manque: 0, tel: 0, choix: '@lea' });
});

test('appli mise en veille pendant une séance : pause, sans temps perdu', async ({ page }) => {
  await sansInvitation(page);
  await page.goto('/');
  const r = await page.evaluate(() => {
    launch();
    show('timer');
    go(1);
    start();
    const avant = [idx, Math.round(left)];
    lastTick -= 300000;
    loop();
    return { avant, apres: [idx, Math.round(left)], running };
  });
  expect(r.apres).toEqual(r.avant);
  expect(r.running).toBe(false);
  await expect(page.locator('#toast')).toContainText('séance en pause');
});

test("compte relié mais sans réseau : pas d'invitation, et tout repart au retour du réseau", async ({ page }) => {
  const seance = {
    id: 'h1',
    date: '2026-12-20T10:00:00.000Z',
    updated_at: '2026-12-20T10:00:00.000Z',
    theme: 'full',
    level: 'normal',
    dur: 600,
    ex: ['Squats'],
    keys: ['squat'],
    effort: 3,
    energie: 3,
    gene: 1,
    note: '',
  };
  let reseau = false;
  await page.route(SUPA, r => (reseau ? r.fulfill({ contentType: 'application/javascript', body: FAKE_MODULE }) : r.abort()));
  await page.addInitScript(s => {
    if (localStorage.getItem('fake-sb')) return;
    localStorage.setItem('pdc-acc', '1');
    localStorage.setItem('pdc-owner', 'u1');
    localStorage.setItem('pdc-hist', JSON.stringify([s]));
    localStorage.setItem('fake-sb', JSON.stringify({ session: { user: { id: 'u1', email: 'a@b.fr' } } }));
  }, seance);
  await page.goto('/');
  await page.waitForFunction(() => compteInjoignable);
  await page.waitForTimeout(900);
  await expect(page.locator('#welcome')).toBeHidden();
  await page.locator('#accBtn').click();
  await expect(page.locator('#acc')).toContainText('Ton compte ne répond pas');
  reseau = true;
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect(page.locator('#acc')).toContainText('a@b.fr');
  await expect.poll(() => page.evaluate(() => (JSON.parse(localStorage.getItem('fake-sb')).seances || []).length)).toBe(1);
});

test('historique long : par mois, affiché par morceaux', async ({ page }) => {
  await sansInvitation(page);
  await page.addInitScript(() =>
    localStorage.setItem(
      'pdc-hist',
      JSON.stringify(
        Array.from({ length: 80 }, (_, i) => ({
          id: 'h' + i,
          date: new Date(Date.UTC(2026, 11, 20) - i * 864e5).toISOString(),
          theme: 'haut',
          level: 'normal',
          dur: 1200,
          ex: ['Pompes'],
          keys: ['pompes'],
          effort: 3,
          energie: 3,
          gene: 1,
          note: '',
        })),
      ),
    ),
  );
  await page.goto('/');
  await page.evaluate(() => openHist());
  await expect(page.locator('#histList .hi')).toHaveCount(60);
  await expect(page.locator('.hMois').first()).toContainText('décembre 2026');
  await page.locator('[data-plus]').click();
  await expect(page.locator('#histList .hi')).toHaveCount(80);
  await page.locator('#histList summary').first().click();
  await expect(page.locator('#histList .hi').first()).toContainText('Refaire');
});

test('compte : une ligne discrète avant la première séance, la fenêtre après', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#invite')).toBeVisible();
  await expect(page.locator('#welcome')).toBeHidden();
  await page.locator('#inviteX').click();
  await page.reload();
  await page.waitForFunction(() => authPret);
  await expect(page.locator('#invite')).toBeHidden();
  await page.evaluate(() => {
    launch();
    show('timer');
    pause();
    finished = true;
    pendingSess = { theme: 'haut', level: 'normal', dur: 600, ex: ['Pompes'], keys: ['pompes'] };
    document.getElementById('bilanSave').click();
  });
  await expect(page.locator('#welcome')).toBeHidden();
  await page.evaluate(() => show('choose'));
  await expect(page.locator('#welcome')).toBeVisible();
  await expect(page.locator('#wTitre')).toContainText('Première séance');
});

test("nom d'élastique : affiché comme du texte, jamais comme du code", async ({ page }) => {
  await sansInvitation(page);
  await page.addInitScript(() => localStorage.setItem('pdc-mat', JSON.stringify({ band: ['<img src=x onerror="window.pirate=1">'] })));
  await page.goto('/');
  await page.evaluate(() => {
    pending = { ...pending, circuit: ['pullApart', 'curlElastique'] };
    choose();
    plan(pending);
  });
  await expect(page.locator('#sumEx')).toContainText('<img');
  expect(await page.locator('#sumEx img, #vPlan img').count()).toBe(0);
  expect(await page.evaluate(() => window.pirate)).toBeUndefined();
});

test("rien n'est chargé en dehors de l'appli", async ({ page }) => {
  const dehors = [];
  page.on('request', r => {
    if (!r.url().startsWith('http://127.0.0.1') && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) dehors.push(r.url());
  });
  await page.goto('/');
  const ok = await page.evaluate(async () => {
    await document.fonts.ready;
    await getSB();
    return document.fonts.check('900 20px Archivo') && document.fonts.check('600 14px Figtree');
  });
  expect(ok).toBe(true);
  expect(dehors).toEqual([]);
});

test('conseil de prudence : en séance libre et dans un programme', async ({ page }) => {
  await sansInvitation(page);
  await page.goto('/');
  await page.evaluate(() => {
    ETAPE2 = true;
    choose();
  });
  await expect(page.locator('#prudence')).toContainText("avis d'un médecin");
  await page.evaluate(() => openProg('fiche', 'reprise'));
  await expect(page.locator('#vProg .prudence')).toContainText("avis d'un médecin");
});

test('sans compte : le rappel dit ce qui peut être perdu, et revient de moins en moins souvent', async ({ page }) => {
  await page.addInitScript(() => {
    if (localStorage.getItem('pdc-hist')) return;
    const s = i => ({
      id: 'h' + i,
      date: '2026-12-0' + i + 'T10:00:00.000Z',
      theme: 'haut',
      level: 'normal',
      dur: 600,
      ex: ['Pompes'],
      keys: ['pompes'],
    });
    localStorage.setItem('pdc-hist', JSON.stringify([s(1), s(2), s(3)]));
  });
  const il_y_a = jours => page.evaluate(j => localStorage.setItem('pdc-welcome-reporte', String(Date.now() - j * 864e5)), jours);
  const ouvrir = async () => {
    await page.reload();
    await page.waitForFunction(() => authPret);
  };
  const fenetre = page.locator('#welcome');
  await page.goto('/');
  await expect(fenetre).toBeVisible();
  await expect(fenetre).toContainText('risques de perdre tes 3 séances');
  for (const [avant, apres] of [
    [6, 8],
    [13, 15],
    [29, 31],
    [29, 31],
  ]) {
    await page.locator('#wLater').click();
    await il_y_a(avant);
    await ouvrir();
    await expect(fenetre).toBeHidden();
    await il_y_a(apres);
    await ouvrir();
    await expect(fenetre).toBeVisible();
  }
});
