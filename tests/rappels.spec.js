const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

// Ici le vrai service worker tourne : c'est lui qui affiche les rappels
test.use({ serviceWorkers: 'allow' });

const enData = f => 'data:image/png;base64,' + fs.readFileSync(path.join(__dirname, '..', f)).toString('base64');

test('un rappel reçu sans réseau porte le logo et la petite icône de l’appli', async ({ page, context }) => {
  await context.grantPermissions(['notifications']);
  const cdp = await context.newCDPSession(page);
  const enregistrement = new Promise(ok => cdp.on('ServiceWorker.workerRegistrationUpdated', e => {
    if (e.registrations[0]) ok(e.registrations[0].registrationId);
  }));
  await cdp.send('ServiceWorker.enable');
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  const registrationId = await enregistrement;

  await context.setOffline(true);
  await cdp.send('ServiceWorker.deliverPushMessage', {
    origin: 'http://127.0.0.1:8123',
    registrationId,
    data: JSON.stringify({ titre: 'Petit rappel', corps: 'Tu avais prévu une séance.' }),
  });

  const lire = () => page.evaluate(async () => {
    const [n] = await (await navigator.serviceWorker.ready).getNotifications();
    return n ? { titre: n.title, corps: n.body, icone: n.icon, badge: n.badge } : null;
  });
  await expect.poll(lire).toEqual({
    titre: 'Petit rappel',
    corps: 'Tu avais prévu une séance.',
    icone: enData('icon-192.png'),
    badge: enData('badge-96.png'),
  });
});
