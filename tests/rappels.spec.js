const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

// Ici le vrai service worker tourne : c'est lui qui affiche les rappels
test.use({ serviceWorkers: 'allow' });

const enData = f => 'data:image/png;base64,' + fs.readFileSync(path.join(__dirname, '..', f)).toString('base64');

// Prépare l'envoi d'un rappel au service worker, comme le ferait le serveur
async function preparer(page, context) {
  await context.grantPermissions(['notifications']);
  const cdp = await context.newCDPSession(page);
  const enregistrement = new Promise(ok =>
    cdp.on('ServiceWorker.workerRegistrationUpdated', e => {
      if (e.registrations[0]) ok(e.registrations[0].registrationId);
    }),
  );
  await cdp.send('ServiceWorker.enable');
  await page.goto('/');
  const registrationId = await enregistrement;
  // La première visite ne recharge plus la page : il suffit que le service worker ait pris le contrôle
  await page.waitForFunction(() => navigator.serviceWorker.controller && document.readyState === 'complete');

  const envoyer = d =>
    cdp.send('ServiceWorker.deliverPushMessage', {
      origin: 'http://127.0.0.1:8123',
      registrationId,
      data: JSON.stringify({ titre: 'Petit rappel', corps: 'Tu avais prévu une séance.', ...d }),
    });
  // Envoie le rappel et rend ce qui est affiché. Chrome oublie une notification si on demande la liste pendant
  // qu'elle s'affiche : on lit donc une seule fois, un peu après l'envoi, et on renvoie le rappel si besoin.
  return async d => {
    await envoyer(d);
    await page.waitForTimeout(1000);
    return lireNotif(page);
  };
}
const lireNotif = page =>
  page.evaluate(async () => {
    const [n] = await (await navigator.serviceWorker.ready).getNotifications();
    return n ? { titre: n.title, corps: n.body, icone: n.icon, badge: n.badge, url: n.data.url } : null;
  });

test('un rappel reçu sans réseau porte le logo et la petite icône de l’appli', async ({ page, context }) => {
  const envoyer = await preparer(page, context);
  await context.setOffline(true);
  await expect.poll(envoyer, { timeout: 10000 }).toEqual({
    titre: 'Petit rappel',
    corps: 'Tu avais prévu une séance.',
    icone: enData('icon-192.png'),
    badge: enData('badge-96.png'),
    url: './',
  });
});

test('programme en cours : le rappel dit à quelle étape on en est, puis redevient normal', async ({ page, context }) => {
  await page.addInitScript(() => localStorage.setItem('pdc-welcome-reporte', String(Date.now())));
  const envoyer = await preparer(page, context);
  let n;
  await page.evaluate(() => {
    PROG = { ...PROG, id: 'ventre', fait: Array(4).fill(new Date().toISOString()) };
    progSauver();
    return progNoteFile;
  });
  await context.setOffline(true);
  await expect.poll(async () => (n = await envoyer())?.titre, { timeout: 10000 }).toBe('Ventre solide : étape 5 sur 12');
  expect(n.corps).toMatch(/Pilates, \d+ min\. (Déjà 4 séances faites|Encore 8 séances)\./);
  expect(n.url).toBe('./?programme');
  // Une étape de plus : le texte suit
  await page.evaluate(() => {
    progLancerEtape();
    finish();
    return progNoteFile;
  });
  await expect.poll(async () => (n = await envoyer())?.titre, { timeout: 10000 }).toBe('Ventre solide : étape 6 sur 12');
  // Programme arrêté : message habituel
  await page.evaluate(() => {
    PROG = { ...PROG, id: null, fait: [] };
    progSauver();
    return progNoteFile;
  });
  await expect.poll(async () => (n = await envoyer())?.titre, { timeout: 10000 }).toBe('Petit rappel');
});

test('toucher le rappel ouvre la fiche du programme', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('pdc-welcome-reporte', String(Date.now()));
    if (!localStorage.getItem('pdc-prog'))
      localStorage.setItem('pdc-prog', JSON.stringify({ id: 'haut', fait: [new Date().toISOString()], adj: 0, finis: [] }));
  });
  await page.goto('/?programme');
  await expect(page.locator('.pNow')).toContainText('Étape 2');
  expect(new URL(page.url()).search).toBe('');
  // Pas de changement d'écran au milieu d'une séance
  await page.evaluate(() => {
    progLancerEtape();
    progDepuisRappel();
  });
  await expect(page.locator('#vTimer')).toBeVisible();
});

test('rappel de l’éclair : son propre message, même avec un programme ; celui de séance en parle aussi', async ({ page, context }) => {
  await page.addInitScript(() => localStorage.setItem('pdc-welcome-reporte', String(Date.now())));
  const envoyer = await preparer(page, context);
  await page.evaluate(() => {
    PROG = { ...PROG, id: 'ventre', fait: [new Date().toISOString()] };
    progSauver();
    return progNoteFile;
  });
  let n;
  await expect
    .poll(async () => (n = await envoyer({ type: 'seance', eclair: true }))?.titre, { timeout: 10000 })
    .toBe('Ventre solide : étape 2 sur 12');
  expect(n.corps).toMatch(/Ton éclair du jour t'attend aussi\.$/);
  await page.evaluate(async () => (await (await navigator.serviceWorker.ready).getNotifications()).forEach(x => x.close()));
  await expect
    .poll(async () => (n = await envoyer({ type: 'eclair', titre: 'Un éclair à prendre', corps: 'Garde le doigt dessus.' }))?.titre, {
      timeout: 10000,
    })
    .toBe('Un éclair à prendre');
  expect(n).toMatchObject({ corps: 'Garde le doigt dessus.', url: './' });
});
