const { test, expect } = require('@playwright/test');

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pdc-welcome-reporte', String(Date.now())));
  await page.goto('/');
});

test("bips, vibration et voix s'allument et s'éteignent d'un appui, et le choix est gardé", async ({ page }) => {
  await page.evaluate(() => {
    launch();
    show('timer');
  });
  await page.getByRole('checkbox', { name: 'Vibration' }).click();
  await expect(page.locator('#optVib')).not.toBeChecked();
  await expect(page.locator('#optSound')).toBeChecked();
  await page.reload();
  await expect(page.locator('#optVib')).not.toBeChecked();
});

test("« Souffle » n'apparaît que pour une séance qui s'en sert", async ({ page }) => {
  await page.evaluate(() => {
    theme = 'full';
    launch();
    show('timer');
  });
  await expect(page.locator('#optSound')).toBeVisible();
  await expect(page.locator('#souffleOpt')).toBeHidden();
  await page.evaluate(() => {
    theme = 'pilates';
    launch();
    show('timer');
  });
  await expect(page.locator('#souffleOpt')).toBeVisible();
});

test('les réglages de son tiennent dans un petit écran', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.evaluate(() => {
    theme = 'pilates';
    launch();
    show('timer');
  });
  const trop = await page.evaluate(
    () => [...document.querySelectorAll('.sons .opts span')].filter(s => s.scrollWidth > s.clientWidth).length,
  );
  expect(trop).toBe(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

const minuteur = page =>
  page.evaluate(() => {
    launch();
    show('timer');
  });

test('volume : le haut-parleur ouvre le réglage, le choix est gardé', async ({ page }) => {
  await minuteur(page);
  await expect(page.locator('#sonPan')).toBeHidden();
  await page.locator('#sonBtn').click();
  await expect(page.locator('#sonPan')).toBeVisible();
  await expect(page.locator('[data-n="normal"]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('[data-n="tresfort"]').click();
  await expect(page.locator('[data-n="tresfort"]')).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(() => sortieSon() !== actx.destination && ampli.niveau)).toBe(4);
  // Ailleurs que sur Android, la musique ne peut pas être baissée : l'option n'est pas proposée
  await expect(page.locator('#musiqueOpt')).toBeHidden();
  await page.reload();
  expect(await page.evaluate(() => SON.niv)).toBe('tresfort');
});

test('volume : plus fort à chaque cran, sans saturer', async ({ page }) => {
  const r = await page.evaluate(async () => {
    const mp3 = await (await fetch(adressePhrase('@lea', 'Change de côté'))).arrayBuffer();
    const mesure = async (g, bip) => {
      const c = new OfflineAudioContext(1, 48000 * 1.5, 48000);
      let src;
      if (bip) {
        src = c.createOscillator();
        src.frequency.value = 660;
      } else {
        src = c.createBufferSource();
        src.buffer = await c.decodeAudioData(mp3.slice(0));
      }
      const v = c.createGain();
      v.gain.value = bip ? 0.25 : 1;
      src.connect(v).connect(g > 1 ? chaineSon(c, g).entree : c.destination);
      src.start();
      const d = (await c.startRendering()).getChannelData(0);
      let max = 0,
        s = 0;
      for (const x of d) {
        max = Math.max(max, Math.abs(x));
        s += x * x;
      }
      return { max, db: 10 * Math.log10(s / d.length) };
    };
    const out = [];
    for (const bip of [false, true]) out.push(await Promise.all(Object.values(SON_NIVEAUX).map(g => mesure(g, bip))));
    return out;
  });
  for (const [normal, fort, tresfort] of r) {
    expect(fort.db).toBeGreaterThan(normal.db + 4);
    expect(tresfort.db).toBeGreaterThan(fort.db + 3);
    expect(tresfort.max).toBeLessThanOrEqual(1);
  }
});

test.describe('sur Android', () => {
  test.use({ userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 Chrome/140.0.0.0 Mobile Safari/537.36' });

  test("baisser la musique : fichiers de 5 s au plus, seulement si l'option est cochée, arrêtés à la pause", async ({ page }) => {
    await page.evaluate(() => {
      window.lus = [];
      const jouer = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () {
        window.lus.push(this);
        return jouer.call(this);
      };
    });
    await minuteur(page);
    await page.locator('#sonBtn').click();
    await page.locator('#voixTest').click();
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => window.lus.length)).toBe(0);
    await page.locator('#optMusique').click();
    await expect.poll(() => page.evaluate(() => window.lus.length)).toBeGreaterThan(0);
    const r = await page.evaluate(async () => {
      // L'essai du son lancé par la case doit se taire : sa voix, en retard sur une machine lente, ajouterait un fichier
      essaiSon++;
      rendreMusique();
      window.lus.length = 0;
      baisserMusique(30);
      baisserMusique(1);
      const a = window.lus[0];
      while (!(a.duration > 0 && !a.paused)) await new Promise(r => setTimeout(r, 20));
      const joue = a.duration;
      pause();
      return { n: window.lus.length, joue, arrete: a.paused };
    });
    expect(r.n).toBe(1);
    expect(r.joue).toBeLessThan(5);
    expect(r.arrete).toBe(true);
    await page.reload();
    await expect(page.locator('#optMusique')).toBeChecked();
  });

  // Une annonce courte, ou qui ne part pas, ne laisse pas non plus la musique remonter avant les bips
  for (const annonce of [true, false])
    test(`décompte : la musique reste basse de la première annonce au dernier bip${annonce ? '' : ', même sans annonce'}`, async ({
      page,
    }) => {
      if (!annonce) await page.evaluate(() => (window.announceNext = () => {}));
      const trous = await page.evaluate(async () => {
        SON.musique = true;
        launch();
        show('timer');
        go(2);
        start();
        left = 7.5;
        lastWhole = null;
        const i = idx,
          out = [];
        let commence = false;
        while (idx === i) {
          await new Promise(r => setTimeout(r, 50));
          commence = commence || left < 6.8;
          if (commence && performance.now() > musiqueJusqua) out.push(left);
        }
        pause();
        return out;
      });
      expect(trous).toEqual([]);
    });

  test('le réglage du son tient dans un petit écran', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await minuteur(page);
    await page.locator('#sonBtn').click();
    await expect(page.locator('#musiqueOpt')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  });
});
