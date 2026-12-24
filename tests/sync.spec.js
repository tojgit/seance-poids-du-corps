const { test, expect } = require('@playwright/test');
const { FAKE_MODULE } = require('./fake-supabase');

const { SUPA } = require('./fake-supabase');
const USER = { id: 'user-a', email: 'a@test.fr' };
const SEANCE = {
  id: 'a1',
  date: '2026-12-01T10:00:00.000Z',
  updated_at: '2026-12-01T10:00:00.000Z',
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

async function seed(page, { db = {}, local = {} }) {
  await page.goto('/');
  await page.evaluate(
    ({ db, local }) => {
      localStorage.clear();
      localStorage.setItem('fake-sb', JSON.stringify({ session: { user: { id: 'user-a', email: 'a@test.fr' } }, ...db }));
      localStorage.setItem('pdc-acc', '1');
      Object.entries(local).forEach(([k, v]) => localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)));
    },
    { db, local },
  );
  await page.reload();
}
const fakeDb = page => page.evaluate(() => JSON.parse(localStorage.getItem('fake-sb') || '{}'));
const localGet = (page, k) => page.evaluate(k => localStorage.getItem(k), k);

test('une suppression faite sur un autre appareil ne fait pas revenir la séance', async ({ page }) => {
  const tomb = { id: SEANCE.id, deleted: true, updated_at: '2026-12-10T08:00:00.000Z' };
  await seed(page, {
    db: { seances: [{ id: SEANCE.id, user_id: USER.id, data: tomb }] },
    local: { 'pdc-hist': [SEANCE], 'pdc-owner': USER.id },
  });
  await expect
    .poll(async () => {
      const h = JSON.parse((await localGet(page, 'pdc-hist')) || '[]');
      return h.find(e => e.id === SEANCE.id)?.deleted === true;
    })
    .toBe(true);
  const db = await fakeDb(page);
  const rows = (db.seances || []).filter(r => r.id === SEANCE.id);
  expect(rows).toHaveLength(1);
  expect(rows[0].data.deleted).toBe(true);
});

test('une séance supprimée localement est renvoyée comme suppression', async ({ page }) => {
  await seed(page, {
    db: { seances: [{ id: SEANCE.id, user_id: USER.id, data: SEANCE }] },
    local: { 'pdc-hist': [SEANCE], 'pdc-owner': USER.id },
  });
  await page.evaluate(() => {
    window.confirm = () => true;
  });
  await page.click('#accBtn');
  await page.click('#accHist');
  await page.locator('#histList summary').first().click();
  await page.click('[data-del="a1"]');
  await expect
    .poll(async () => {
      const rows = (await fakeDb(page)).seances || [];
      return rows.find(r => r.id === SEANCE.id)?.data.deleted === true;
    })
    .toBe(true);
});

test('deux appareils : chaque réglage garde la valeur la plus récente', async ({ page }) => {
  await seed(page, {
    db: {
      profiles: [
        {
          user_id: USER.id,
          data: {
            mat: { Pompes: 1 },
            excl: ['p2'],
            ts: { mat: '2026-12-05T00:00:00.000Z', excl: '2026-12-02T00:00:00.000Z' },
          },
        },
      ],
    },
    local: {
      'pdc-mat': { Gainage: 1 },
      'pdc-excl': ['p1'],
      'pdc-ts': { mat: '2026-12-01T00:00:00.000Z', excl: '2026-12-10T00:00:00.000Z' },
      'pdc-owner': USER.id,
    },
  });
  // Matériel : le distant est plus récent, il est appliqué
  await expect.poll(() => localGet(page, 'pdc-mat')).toBe(JSON.stringify({ Pompes: 1 }));
  // Exclusions : le local est plus récent, il est conservé et renvoyé au serveur
  const local = JSON.parse(await localGet(page, 'pdc-excl'));
  expect(local).toEqual(['p1']);
  await expect
    .poll(async () => {
      const row = ((await fakeDb(page)).profiles || []).find(p => p.user_id === USER.id);
      return row && row.data.excl ? JSON.stringify(row.data.excl) : null;
    })
    .toBe(JSON.stringify(['p1']));
});

test("une séance supprimée par l'ancienne version n'est pas renvoyée au compte", async ({ page }) => {
  // a1 était connue du serveur, puis supprimée en dur par une ancienne version (absente du compte)
  await seed(page, {
    db: { seances: [] },
    local: { 'pdc-hist': [SEANCE], 'pdc-owner': USER.id, 'pdc-synced': [SEANCE.id] },
  });
  await expect.poll(async () => (await localGet(page, 'pdc-hist')) || '').toBe('[]');
  const rows = (await fakeDb(page)).seances || [];
  expect(rows.find(r => r.id === SEANCE.id)).toBeUndefined();
});

test('une séance nouvelle, hors ligne, est bien envoyée au compte', async ({ page }) => {
  // a2 n'a jamais été connue du serveur (enregistrée hors ligne) : elle doit partir
  const NEW = { ...SEANCE, id: 'a2', updated_at: '2026-12-11T10:00:00.000Z' };
  await seed(page, {
    db: { seances: [] },
    local: { 'pdc-hist': [NEW], 'pdc-owner': USER.id, 'pdc-synced': [] },
  });
  await expect
    .poll(async () => {
      const rows = (await fakeDb(page)).seances || [];
      return rows.some(r => r.id === 'a2');
    })
    .toBe(true);
});

test("pas de doublon : une séance présente des deux côtés n'apparaît qu'une fois", async ({ page }) => {
  await seed(page, {
    db: { seances: [{ id: SEANCE.id, user_id: USER.id, data: SEANCE }] },
    local: { 'pdc-hist': [SEANCE, SEANCE], 'pdc-owner': USER.id },
  });
  await page.waitForTimeout(1500);
  const hist = JSON.parse(await localGet(page, 'pdc-hist'));
  expect(hist.filter(e => e.id === SEANCE.id)).toHaveLength(1);
  const rows = ((await fakeDb(page)).seances || []).filter(r => r.id === SEANCE.id);
  expect(rows).toHaveLength(1);
});

test("des réglages envoyés par l'ancienne version (sans horodatage) sont bien appliqués", async ({ page }) => {
  await seed(page, {
    db: { profiles: [{ user_id: USER.id, data: { mat: { Pompes: 1 }, excl: [] } }] },
    local: { 'pdc-mat': { Gainage: 1 }, 'pdc-owner': USER.id, 'pdc-ts': { mat: '2026-12-10T00:00:00.000Z' } },
  });
  await expect.poll(() => localGet(page, 'pdc-mat')).toBe(JSON.stringify({ Pompes: 1 }));
});

test("plus de 1000 séances sur le compte : aucune n'est prise pour supprimée ni perdue", async ({ page }) => {
  const N = 1250;
  const rows = [],
    ids = [];
  for (let i = 0; i < N; i++) {
    const id = 'n' + String(i).padStart(5, '0');
    const d = new Date(Date.UTC(2023, 0, 1) + i * 864e5).toISOString();
    ids.push(id);
    rows.push({ id, user_id: USER.id, created_at: d, data: { ...SEANCE, id, date: d, updated_at: d } });
  }
  // Toutes ces séances sont déjà connues comme synchronisées et présentes localement
  const local = rows.map(r => r.data).reverse();
  await seed(page, { db: { seances: rows }, local: { 'pdc-hist': local, 'pdc-synced': ids, 'pdc-owner': USER.id } });
  await page.waitForTimeout(1500);
  await expect
    .poll(async () => {
      const h = JSON.parse((await localGet(page, 'pdc-hist')) || '[]');
      return h.filter(e => !e.deleted).length;
    })
    .toBe(N);
  const db = await fakeDb(page);
  expect(db.seances.filter(r => r.data.deleted)).toHaveLength(0);
});

test('nouveau téléphone : programme, objectif, trophées, but de la semaine et séances reviennent du compte', async ({ page }) => {
  await seed(page, { db: { seances: [{ id: SEANCE.id, user_id: USER.id, data: SEANCE }] }, local: { 'pdc-owner': USER.id } });
  await page.waitForFunction(() => sbUser && !syncing);
  // Premier appareil : tout passe par les vraies fonctions d'enregistrement
  const avant = await page.evaluate(() => {
    PROG = progLire({
      id: PROGRAMMES[0].id,
      obj: 'stable',
      niv: 'doux',
      fait: ['2026-12-20T10:00:00.000Z'],
      dur: [900],
      finis: [{ id: PROGRAMMES[1].id, date: '2026-12-10T10:00:00.000Z' }],
    });
    progSauver();
    tropheesMaj();
    openStats();
    const o = document.getElementById('stObjectif');
    o.selectedIndex = o.options.length - 1;
    o.dispatchEvent(new Event('change'));
    return { prog: PROG, tro: TRO, but: objectif() };
  });
  expect(Object.keys(avant.tro).length).toBeGreaterThan(0);
  expect(avant.but).not.toBe(90);
  await expect.poll(async () => ((await fakeDb(page)).profiles || [])[0]?.data.but).toBe(avant.but);
  // Second appareil : il ne connaît que le compte
  await page.evaluate(() => {
    const sb = localStorage.getItem('fake-sb');
    localStorage.clear();
    localStorage.setItem('fake-sb', sb);
    localStorage.setItem('pdc-acc', '1');
  });
  await page.reload();
  await expect.poll(() => page.evaluate(() => ({ prog: PROG, tro: TRO, but: objectif() }))).toEqual(avant);
  await expect.poll(() => page.evaluate(() => histLocal().length)).toBe(1);
});
