const { test, expect } = require('@playwright/test');
const { FAKE_MODULE } = require('./fake-supabase');
const { SUPA } = require('./fake-supabase');

test.beforeEach(async ({ page }) => {
  await page.route(SUPA, route => route.fulfill({ contentType: 'application/javascript', body: FAKE_MODULE }));
  await page.goto('/');
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('pdc-choice', JSON.stringify({ t: 'pilates', l: 'normal', e: {} }));
  });
  await page.reload();
  await page.waitForFunction(() => document.getElementById('welcome'));
  await page.evaluate(() => document.getElementById('welcome').classList.add('hidden'));
});

test('pilates : la séance commence par la respiration latérale et finit allongé', async ({ page }) => {
  const r = await page.evaluate(() => {
    const d = draw('pilates', {}, new Set(), new Set());
    const tous = [...d.warm, ...d.circuit, ...d.cool];
    return {
      warm0: d.warm[0],
      fin: d.cool[d.cool.length - 1],
      n: d.circuit.length,
      manquants: tous.filter(k => !EX[k] || !ANIM[k]),
      sansSouffle: d.circuit.filter(k => !EX[k].souffle),
    };
  });
  expect(r.warm0).toBe('respLaterale');
  expect(r.fin).toBe('respiration');
  expect(r.n).toBeGreaterThanOrEqual(14);
  expect(r.manquants).toEqual([]);
  expect(r.sansSouffle).toEqual([]);
});

test('pilates : le rythme du souffle est affiché et rappelé à la voix', async ({ page }) => {
  await page.evaluate(() => document.getElementById('goBtn').click());
  const r = await page.evaluate(() => {
    const dits = [];
    window.say = t => dits.push(t);
    const i = steps.findIndex(s => s.type === 'flow');
    go(i);
    const s = steps[i];
    rappelSouffle(s.dur - 2);
    rappelSouffle(s.dur - 26);
    return { sub: document.getElementById('sub').textContent, dits, souffle: EX[s.ex].souffle };
  });
  expect(r.sub).toContain('Souffle :');
  expect(r.dits[0]).toBe(r.souffle);
  expect(r.dits.length).toBe(2);
});

test('pilates : la case Souffle coupe les rappels', async ({ page }) => {
  await page.evaluate(() => document.getElementById('goBtn').click());
  const n = await page.evaluate(() => {
    document.getElementById('optBreath').checked = false;
    const dits = [];
    window.say = t => dits.push(t);
    const i = steps.findIndex(s => s.type === 'flow');
    go(i);
    rappelSouffle(steps[i].dur - 2);
    return dits.length;
  });
  expect(n).toBe(0);
});

test('voix : le choix est enregistré', async ({ page }) => {
  await expect(page.locator('#voixSel option').first()).toHaveText(/Léa/);
  await page.evaluate(() => {
    const o = document.createElement('option');
    o.value = 'Test';
    document.getElementById('voixSel').appendChild(o);
    document.getElementById('voixSel').value = 'Test';
    document.getElementById('voixSel').dispatchEvent(new Event('change'));
  });
  expect(await page.evaluate(() => localStorage.getItem('pdc-voix'))).toBe('Test');
});
