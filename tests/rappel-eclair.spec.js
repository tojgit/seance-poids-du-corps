const { test, expect } = require('@playwright/test');
// Le même fichier que celui envoyé sur le serveur
const { aEnvoyer } = require('../supabase/functions/envoi-rappels/regles.ts');

const M = (minute, jour = 1) => ({ date: '2027-01-04', jour, minute });
const L = o => ({
  actif: false,
  jours: [1],
  minute: 1110,
  fait_le: null,
  envoye_le: null,
  eclair_actif: true,
  eclair_minute: 1140,
  eclair_pris_le: null,
  eclair_envoye_le: null,
  eclair_ignores: 0,
  ...o,
});

test('rappel de l’éclair : à l’heure choisie, s’il n’est pas pris, et pas plus de cinq fois sans réponse', () => {
  expect(aEnvoyer(L(), M(1139))).toBe(null);
  expect(aEnvoyer(L(), M(1140))).toBe('eclair');
  expect(aEnvoyer(L(), M(1155))).toBe(null);
  expect(aEnvoyer(L({ eclair_pris_le: '2027-01-04' }), M(1140))).toBe(null);
  expect(aEnvoyer(L({ eclair_pris_le: '2027-01-03' }), M(1140))).toBe('eclair');
  expect(aEnvoyer(L({ eclair_envoye_le: '2027-01-04' }), M(1145))).toBe(null);
  expect(aEnvoyer(L({ eclair_ignores: 5 }), M(1140))).toBe(null);
  expect(aEnvoyer(L({ eclair_actif: false }), M(1140))).toBe(null);
});

test('rappel de séance et d’éclair : une seule notification par jour', () => {
  // La séance passe d'abord, l'éclair se tait ensuite
  expect(aEnvoyer(L({ actif: true }), M(1110))).toBe('seance');
  expect(aEnvoyer(L({ actif: true, envoye_le: '2027-01-04' }), M(1140))).toBe(null);
  // Séance prévue plus tard : son rappel parlera de l'éclair
  expect(aEnvoyer(L({ actif: true, minute: 1200 }), M(1140))).toBe(null);
  expect(aEnvoyer(L({ actif: true, minute: 1200 }), M(1200))).toBe('seance');
  // Séance déjà faite, ou pas de séance ce jour-là : l'éclair est rappelé
  expect(aEnvoyer(L({ actif: true, minute: 1200, fait_le: '2027-01-04' }), M(1140))).toBe('eclair');
  expect(aEnvoyer(L({ actif: true }), M(1140, 2))).toBe('eclair');
  // Rappels de séance seuls : rien ne change
  expect(aEnvoyer(L({ actif: true, eclair_actif: false }), M(1110))).toBe('seance');
  expect(aEnvoyer(L({ actif: true, eclair_actif: false, fait_le: '2027-01-04' }), M(1110))).toBe(null);
});

test('réglage : l’interrupteur de la boutique et celui du compte vont ensemble, le serveur reçoit tout', async ({ page, context }) => {
  await context.grantPermissions(['notifications']);
  await page.addInitScript(() => localStorage.setItem('pdc-welcome-reporte', String(Date.now())));
  const envois = [];
  await page.route('**/functions/v1/rappels', r => {
    envois.push(r.request().postDataJSON());
    return r.fulfill({ json: { ok: true } });
  });
  await page.goto('/');
  await page.evaluate(() => {
    // Abonnement factice : pas de service de notification dans le navigateur de test
    rapAbonnement = async () => ({
      endpoint: 'https://push.test/abcdefghijk',
      toJSON: () => ({ endpoint: 'https://push.test/abcdefghijk' }),
    });
    ECL.j[eclJour()] = 5;
    eclAfficher();
  });
  await page.click('#ecl');
  await page.click('#bRap');
  await expect(page.locator('#bRap')).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('#rapEclInter')).toHaveAttribute('aria-checked', 'true');
  await expect.poll(() => envois.length).toBe(1);
  expect(envois[0]).toMatchObject({
    action: 'enregistrer',
    actif: false,
    eclair: { actif: true, minute: 1140, pris: await page.evaluate(() => eclJour()) },
  });
  await expect(page.locator('#rapResume')).toHaveText('Éclair à 19:00');
  // Plus aucun rappel : la ligne est effacée du serveur
  await page.click('#bRap');
  await expect.poll(() => envois.at(-1).action).toBe('supprimer');
});
