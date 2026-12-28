const { test, expect } = require('@playwright/test');
const { FAKE_MODULE } = require('./fake-supabase');

const { SUPA } = require('./fake-supabase');
const SEANCE = {
  id: 'h1',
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
  await expect(page.locator('#vTimer')).toBeVisible();
  const before = await page.locator('#totalLeft').textContent();
  await page.evaluate(() => document.getElementById('play').click());
  await page.waitForTimeout(2200);
  const after = await page.locator('#totalLeft').textContent();
  expect(after).not.toBe(before);
  await page.evaluate(() => document.getElementById('play').click()); // pause
});

test("historique : une séance enregistrée s'affiche dans l'historique", async ({ page }) => {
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
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('pdc-ui', 'light');
  });
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-ui', 'light');
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(bg).toBe('rgb(250, 249, 246)'); // #faf9f6
});

test('mode sombre : le fond reste sombre', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('pdc-ui', 'dark');
  });
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-ui', 'dark');
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(bg).not.toBe('rgb(244, 244, 241)');
});

test('nouveau look : logo anneau + point, nom de la séance surligné et en entier', async ({ page }) => {
  await page.goto('/');
  await closeWelcome(page);
  await expect(page.locator('#logo .lgArc')).toHaveCount(1);
  await expect(page.locator('#logo .lgPoint')).toHaveCount(1);
  await page.evaluate(() => document.querySelectorAll('#themes button')[1].click());
  const nom = await page.locator('#themes button.on > b').textContent();
  await expect(page.locator('#hTitle .titreMark')).toContainText(nom);
  // Le titre n'est pas coupé : pas de débordement masqué
  const coupe = await page.evaluate(() => {
    const h = document.getElementById('hTitle');
    return h.scrollWidth > h.clientWidth + 1;
  });
  expect(coupe).toBe(false);
});

test('thème en deux touches : la 2e touche ouvre la carte avec une flèche et montre matériel, niveau et lancement', async ({ page }) => {
  await page.goto('/');
  await closeWelcome(page);
  await expect(page.locator('#etape2')).toBeHidden();
  await expect(page.locator('#astuce')).toBeVisible();
  // 1re touche sur un autre thème : il est choisi, l'étape 2 reste cachée
  await page.evaluate(() => document.querySelector('#themes button:not(.on)').click());
  await expect(page.locator('#themes button.on')).toHaveCount(1);
  await expect(page.locator('#etape2')).toBeHidden();
  // 2e touche sur le thème choisi : flèche et étape 2
  await page.evaluate(() => document.querySelector('#themes button.on').click());
  await expect(page.locator('#themes button.on.ouvert .thGo')).toHaveCount(1);
  await expect(page.locator('#etape2')).toBeVisible();
  await expect(page.locator('#goBtn')).toBeVisible();
  await expect(page.locator('#astuce')).toBeHidden();
  // Changer ensuite de thème garde l'étape 2 ouverte, la flèche suit
  await page.evaluate(() => document.querySelector('#themes button:not(.on)').click());
  await expect(page.locator('#themes button.on.ouvert')).toHaveCount(1);
  await expect(page.locator('#etape2')).toBeVisible();
});

test('« Mon matériel » et « Exercices à exclure » sont rangés dans le Compte', async ({ page }) => {
  await page.goto('/');
  await closeWelcome(page);
  await expect(page.locator('#reglages')).toBeHidden();
  await page.evaluate(() => document.getElementById('accBtn').click());
  await expect(page.locator('#acc')).toBeVisible();
  await expect(page.locator('#reglages')).toBeVisible();
  await expect(page.locator('#reglages')).toContainText('Mon matériel');
  await expect(page.locator('#reglages')).toContainText('Exercices à exclure');
  // 1.14.0 : le volet du compte s'ouvre tout en haut, au-dessus de « Ta séance »
  await expect(page.locator('#volet.open')).toHaveCount(1);
  const yAcc = (await page.locator('#acc').boundingBox()).y,
    yTitre = (await page.locator('#hTitle').boundingBox()).y;
  expect(yAcc).toBeLessThan(yTitre);
  await page.evaluate(() => document.getElementById('accBtn').click());
  await expect(page.locator('#reglages')).toBeHidden();
});

test("minuteur : l'explication des voix s'ouvre avec le « ? »", async ({ page }) => {
  await page.goto('/');
  await closeWelcome(page);
  await page.evaluate(() => document.getElementById('goBtn').click());
  await expect(page.locator('html')).toHaveAttribute('data-vue', 'timer');
  await expect(page.locator('#voixNote')).toBeHidden();
  await page.evaluate(() => document.getElementById('voixAide').click());
  await expect(page.locator('#voixNote')).toBeVisible();
  await expect(page.locator('#voixAide')).toHaveAttribute('aria-expanded', 'true');
});

test('le titre garde la même hauteur quel que soit le thème (les cartes ne bougent pas)', async ({ page }) => {
  await page.goto('/');
  await closeWelcome(page);
  const hauteurs = await page.evaluate(() => {
    const out = [];
    document.querySelectorAll('#themes button').forEach((_, i) => {
      document.querySelectorAll('#themes button')[i].click();
      out.push(document.getElementById('themes').getBoundingClientRect().top);
    });
    return out;
  });
  expect(new Set(hauteurs.map(h => Math.round(h))).size).toBe(1);
});

test('voix enregistrées : Léa et Pierre sont proposées et chaque phrase a son fichier', async ({ page }) => {
  await page.goto('/');
  await closeWelcome(page);
  const opts = await page.evaluate(() => [...document.querySelectorAll('#voixSel option')].map(o => o.value));
  expect(opts).toEqual(expect.arrayContaining(['@lea', '@pierre', '@origine']));
  const manquants = await page.evaluate(async () => {
    const out = [];
    for (const v of ['lea', 'pierre'])
      for (const t of phrasesConnues()) {
        const r = await fetch(`sounds/voix/${v}/${cleVoix(t)}.mp3`, { method: 'HEAD' });
        if (!r.ok) out.push(v + ' : ' + t);
      }
    return out;
  });
  expect(manquants).toEqual([]);
});

test('voix enregistrée choisie : les annonces jouent le fichier, sans synthèse du navigateur', async ({ page }) => {
  await page.goto('/');
  await closeWelcome(page);
  await page.evaluate(() => document.getElementById('goBtn').click());
  const r = await page.evaluate(async () => {
    const sel = document.getElementById('voixSel');
    sel.value = '@pierre';
    sel.dispatchEvent(new Event('change'));
    // attend le chargement des fichiers
    for (let i = 0; i < 50 && !(packBuf['@pierre'] && packBuf['@pierre'][cleVoix('Change de côté')]); i++)
      await new Promise(r => setTimeout(r, 100));
    let synthese = 0;
    const orig = speechSynthesis.speak.bind(speechSynthesis);
    speechSynthesis.speak = () => {
      synthese++;
    };
    playVoice('_side', 'Change de côté');
    speechSynthesis.speak = orig;
    return { synthese, charge: !!packBuf['@pierre'][cleVoix('Change de côté')], memo: localStorage.getItem('pdc-voix') };
  });
  expect(r.charge).toBe(true);
  expect(r.synthese).toBe(0);
  expect(r.memo).toBe('@pierre');
});

test("1.9.0 : le logo ramène à l'accueil, « Reprendre » remplace l'onglet Minuteur", async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.click('#inviteX');
  await expect(page.locator('#tTimer')).toBeHidden();
  await page.locator('[data-t="full"]').click();
  await page.click('#tPlan');
  await expect(page.locator('#tTimer')).toBeHidden();
  await page.locator('#vPlan .row').first().click();
  await expect(page.locator('#vTimer')).toBeVisible();
  await expect(page.locator('#tTimer')).toBeHidden();
  // Une séance se reprend une fois démarrée
  await page.click('#play');
  await page.click('#logo');
  await expect(page.locator('#vChoose')).toBeVisible();
  await expect(page.locator('#tTimer')).toBeVisible();
  await expect(page.locator('#tTimer')).toContainText('Reprendre ta séance');
  await expect(page.locator('#repInfo')).toContainText('Étape');
  await page.click('#tTimer');
  await expect(page.locator('#vTimer')).toBeVisible();
  await page.click('#tPlan');
  await page.click('#logo');
  await expect(page.locator('#vChoose')).toBeVisible();
  await expect(page.locator('.coach')).toHaveCount(0);
});

test('1.9.1 : réglages du Compte en cartes avec résumé et recherche', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('pdc-welcome-reporte', String(Date.now()));
    localStorage.setItem('pdc-mat', JSON.stringify({ kb: [8, 12] }));
    localStorage.setItem('pdc-excl', JSON.stringify(['burpees']));
  });
  await page.goto('/');
  await page.click('#accBtn');
  await expect(page.locator('#matResume')).toHaveText('Kettlebells 8, 12 kg');
  await expect(page.locator('#exclResume')).toContainText('1 exclu');
  await expect(page.locator('#exclResume')).toContainText('Burpees');
  await page.locator('.exclC summary').click();
  await page.fill('#exclCherche', 'pompe');
  const visibles = page.locator('#excl button:visible');
  expect(await visibles.count()).toBeGreaterThan(0);
  for (const t of await visibles.allTextContents()) expect(t.toLowerCase()).toContain('pompe');
  await visibles.first().click();
  await expect(page.locator('#exclResume')).toContainText('2 exclus');
  await expect(page.locator('#exclCherche')).toHaveValue('pompe');
  await page.fill('#exclCherche', 'zzz');
  await expect(page.locator('#exclRien')).toBeVisible();
});

test('1.10.0 : statistiques en volets (chiffres clés, régularité, semaines, zones, ressenti, records)', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('pdc-welcome-reporte', String(Date.now()));
    const j = 864e5,
      now = Date.now();
    localStorage.setItem(
      'pdc-hist',
      JSON.stringify([
        {
          id: 'a',
          date: new Date(now - 1 * j).toISOString(),
          theme: 'full',
          level: 'normal',
          dur: 1800,
          keys: ['pompes', 'burpees'],
          ex: ['Pompes', 'Burpees'],
          effort: 3,
          energie: 4,
          gene: 1,
        },
        {
          id: 'b',
          date: new Date(now - 9 * j).toISOString(),
          theme: 'cardio',
          level: 'normal',
          dur: 2400,
          keys: ['jacks'],
          ex: ['Jumping jacks'],
          effort: 4,
          energie: 3,
          gene: 1,
        },
      ]),
    );
  });
  await page.goto('/');
  await page.evaluate(() => {
    openHist();
    openStats();
  });
  await expect(page.locator('#hTitle')).toBeHidden();
  await expect(page.locator('#stKpi .stK')).toHaveCount(4);
  await expect(page.locator('#stKpi')).toContainText('70');
  await expect(page.locator('#stVolets details')).toHaveCount(5);
  await expect(page.locator('#stVolets details[data-v="reg"]')).toHaveAttribute('open', '');
  await expect(page.locator('#stVolets details[data-v="rec"] summary')).toContainText('Plus longue : 40 min');
  await page.locator('#stVolets details[data-v="sem"] summary').click();
  await page.selectOption('#stObjectif', '60');
  expect(await page.evaluate(() => localStorage.getItem('pdc-objectif'))).toBe('60');
  await expect(page.locator('#stVolets details[data-v="sem"] summary')).toContainText('/ 60 min');
  await expect(page.locator('#stVolets details[data-v="sem"]')).toHaveAttribute('open', '');
  await page.selectOption('#stTheme', 'cardio');
  await expect(page.locator('#stKpi .stK').first()).toContainText('1');
  await page.selectOption('#stTheme', 'pilates');
  await expect(page.locator('#stNote')).toContainText('Aucune séance');
});

test('1.12.0 : arrêter la séance en cours (enregistrer ce qui est fait, ou abandonner)', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pdc-welcome-reporte', String(Date.now())));
  await page.goto('/');
  await page.locator('[data-t="full"]').click();
  await page.click('#tPlan');
  await page.locator('#vPlan .row').nth(6).click();
  await expect(page.locator('#stopBtn')).toBeVisible();
  // Abandon : rien n'est enregistré, retour au choix, plus de « Reprendre »
  await page.click('#stopBtn');
  await expect(page.locator('.sheetBg.open .stopSheet')).toBeVisible();
  await page.locator('.sheetBg.open .stopSheet [data-s="continuer"]').click();
  await expect(page.locator('#vTimer')).toBeVisible();
  await page.click('#stopBtn');
  await page.locator('.sheetBg.open .stopSheet [data-s="jeter"]').click();
  await expect(page.locator('#vChoose')).toBeVisible();
  await expect(page.locator('#tTimer')).toBeHidden();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('pdc-hist') || '[]').length)).toBe(0);
  // Enregistrer : le bilan s'ouvre avec la durée réellement faite
  await page.locator('[data-t="full"]').click();
  await page.click('#tPlan');
  await page.locator('#vPlan .row').nth(6).click();
  await page.click('#stopBtn');
  await page.locator('.sheetBg.open .stopSheet [data-s="garder"]').click();
  await expect(page.locator('#doneTitre')).toContainText('Séance arrêtée');
  await expect(page.locator('#stopBtn')).toBeHidden();
  await page.click('#bilanSave');
  const h = await page.evaluate(() => JSON.parse(localStorage.getItem('pdc-hist') || '[]'));
  expect(h.length).toBe(1);
  const total = await page.evaluate(() => TOTAL);
  expect(h[0].dur).toBeGreaterThan(0);
  expect(h[0].dur).toBeLessThan(total);
});

test('1.12.1 : la séance en cours survit à un rechargement de page', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pdc-welcome-reporte', String(Date.now())));
  await page.goto('/');
  // js/retour.js recale l'historique du navigateur juste après un toucher : recharger pendant ce temps annule l'un des deux
  const historique = niveau => page.waitForFunction(n => ((history.state && history.state.niveau) || 0) === n, niveau);
  await page.locator('[data-t="full"]').click();
  await page.click('#tPlan');
  await page.locator('#vPlan .row').nth(8).click();
  // L'écran change derrière le rond de lancement
  await expect(page.locator('#vTimer')).toBeVisible();
  await expect(page.locator('#rond')).toHaveCount(0);
  await page.click('#play');
  const avant = await page.evaluate(() => ({ idx, circuit: cur.circuit.join(), theme: curTheme, level: curLevel }));
  await page.evaluate(() => pause());
  await historique(1);
  await page.reload();
  await expect(page.locator('#vTimer')).toBeVisible();
  const apres = await page.evaluate(() => ({ idx, circuit: cur.circuit.join(), theme: curTheme, level: curLevel, running }));
  expect(apres.idx).toBe(avant.idx);
  expect(apres.circuit).toBe(avant.circuit);
  expect(apres.theme).toBe(avant.theme);
  expect(apres.running).toBe(false);
  // Le bouton Reprendre est là sur l'accueil
  await page.click('#logo');
  await historique(0);
  await expect(page.locator('#tTimer')).toBeVisible();
  // Arrêter sans enregistrer : plus rien au rechargement
  await page.click('#tTimer');
  await historique(1);
  await page.click('#stopBtn');
  await page.locator('.sheetBg.open .stopSheet [data-s="jeter"]').click();
  await historique(0);
  await page.reload();
  await expect(page.locator('#vChoose')).toBeVisible();
  await expect(page.locator('#tTimer')).toBeHidden();
});

test('1.16.0 : changement de côté annoncé avec 3 s de temps mort, et annonce des étirements', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pdc-welcome-reporte', String(Date.now())));
  await page.goto('/');
  await page.locator('[data-t="full"]').click();
  await page.click('#tPlan');
  await page.locator('#vPlan .row').nth(6).click();
  await expect(page.locator('#vTimer')).toBeVisible();
  // Tous les étirements tenus d'un côté puis de l'autre sont marqués « 2 côtés »
  const sansCotes = await page.evaluate(() =>
    ['stMollets', 'stTriceps', 'stBiceps', 'stDorsaux', 'jambeLat', 'stQuad', 'stFessier', 'stEpaule'].filter(k => !EX[k].sides),
  );
  expect(sansCotes).toEqual([]);
  // Étape « Gainage latéral » de 40 s, juste avant la moitié
  const r = await page.evaluate(async () => {
    pause();
    steps = [
      { type: 'work', dur: 40, ex: 'planteLat', label: 'Effort' },
      { type: 'rest', dur: 20, ex: 'stQuad', label: 'Place aux étirements' },
      { type: 'stretch', dur: 30, ex: 'stQuad', label: 'Retour au calme' },
    ];
    TOTAL = totalOf(steps);
    idx = 0;
    left = 20.3;
    render();
    const dits = [];
    const vrai = playVoice;
    playVoice = (k, t) => {
      dits.push(t);
    };
    start();
    await new Promise(r => setTimeout(r, 1200));
    const pendant = { left, txt: document.getElementById('sub').textContent, pauseCote };
    await new Promise(r => setTimeout(r, 2600));
    const apres = { left, pauseCote, txt: document.getElementById('sub').textContent };
    // Passage aux étirements
    left = 0.2;
    await new Promise(r => setTimeout(r, 1200));
    const etir = { idx, txt: document.getElementById('sub').textContent, phase: document.getElementById('phase').textContent };
    pause();
    playVoice = vrai;
    return { pendant, apres, etir, dits, total: TOTAL };
  });
  expect(r.total).toBe(96); // 40 + 20 + 30 + 2 × 3 s de temps mort
  expect(r.pendant.txt).toContain('Change de côté');
  expect(r.pendant.left).toBe(20);
  expect(r.pendant.pauseCote).toBeGreaterThan(0);
  expect(r.apres.pauseCote).toBe(0);
  expect(r.apres.left).toBeLessThan(20);
  expect(r.etir.idx).toBe(1);
  expect(r.etir.txt).toBe('On passe aux étirements');
  expect(r.etir.phase).toContain('Place aux étirements');
  expect(r.dits).toEqual(expect.arrayContaining(['Change de côté', 'On passe aux étirements']));
});

test('1.16.0 : étirements en plus en fin de séance, sans refaire ceux de la séance', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pdc-welcome-reporte', String(Date.now())));
  await page.goto('/');
  await page.locator('[data-t="full"]').click();
  await page.click('#tPlan');
  await page.locator('#vPlan .row').nth(6).click();
  // L'écran change derrière le rond de lancement
  await expect(page.locator('#vTimer')).toBeVisible();
  await expect(page.locator('#rond')).toHaveCount(0);
  await page.evaluate(() => {
    pause();
    idx = steps.length - 1;
    left = 0.1;
    finish();
  });
  await expect(page.locator('#etirBtn')).toBeVisible();
  await page.click('#etirBtn');
  const sheet = page.locator('.sheetBg.open .etirSheet');
  await expect(sheet).toBeVisible();
  await sheet.locator('[data-z="*"]').click();
  await sheet.locator('[data-n="6"]').click();
  const r = await page.evaluate(() => ({ prog: etirProgramme(), cool: cur.cool.slice() }));
  expect(r.prog.length).toBe(6);
  expect(r.prog.filter(k => r.cool.includes(k))).toEqual([]);
  await sheet.locator('.etirGo').click();
  await expect(page.locator('#phase')).toContainText('Étirements en plus');
  await expect(page.locator('#doneBox')).toBeHidden();
  const premier = await page.evaluate(() => steps.map(s => s.ex));
  // Fin des étirements : retour à l'écran de fin, bilan gardé, et un 2e tour ne reprend rien de déjà fait
  await page.evaluate(() => {
    pause();
    go(steps.length - 1);
    sideDone = true;
    left = 0.05;
    start();
  });
  await expect(page.locator('#doneTitre')).toContainText('Étirements terminés');
  await expect(page.locator('#bilan')).toBeVisible();
  const deux = await page.evaluate(() => {
    etirTout = true;
    etirNb = 6;
    return etirProgramme();
  });
  expect(deux.filter(k => premier.includes(k) || r.cool.includes(k))).toEqual([]);
  // Le minuteur d'origine est rétabli, et l'enregistrement compte le temps en plus
  const etat = await page.evaluate(() => ({ bonus, n: steps.length, dur: pendingSess.dur, total: TOTAL }));
  expect(etat.bonus).toBeNull();
  expect(etat.n).toBeGreaterThan(10);
  expect(etat.dur).toBeGreaterThan(etat.total);
});

test('1.16.1 : un exercice à deux côtés est annoncé « avec changement de côté » avant de démarrer', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pdc-welcome-reporte', String(Date.now())));
  await page.goto('/');
  await page.locator('[data-t="full"]').click();
  await page.click('#tPlan');
  await page.locator('#vPlan .row').nth(6).click();
  const dits = await page.evaluate(async () => {
    pause();
    const dits = [];
    playVoice = (k, t) => dits.push(t);
    steps = [
      { type: 'rest', dur: 20, ex: 'bulgare', label: 'Récup' },
      { type: 'work', dur: 40, ex: 'bulgare', label: 'Effort' },
      { type: 'rest', dur: 20, ex: 'squat', label: 'Récup' },
      { type: 'work', dur: 40, ex: 'squat', label: 'Effort' },
    ];
    TOTAL = totalOf(steps);
    idx = 0;
    announceNext();
    idx = 2;
    announceNext();
    await new Promise(r => setTimeout(r, 2600));
    return dits;
  });
  expect(dits).toEqual(['Fentes bulgares', 'Squats', 'Avec changement de côté']);
});

test('1.17.0 : écran de fin à part entière et curseurs du bilan', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pdc-welcome-reporte', String(Date.now())));
  await page.goto('/');
  await page.locator('[data-t="full"]').click();
  await page.click('#tPlan');
  await page.locator('#vPlan .row').nth(6).click();
  // L'écran change derrière le rond de lancement
  await expect(page.locator('#vTimer')).toBeVisible();
  await expect(page.locator('#rond')).toHaveCount(0);
  await page.evaluate(() => {
    pause();
    playVoice = () => {};
    go(steps.length - 1);
    finish();
  });
  await expect(page.locator('#doneBox')).toBeVisible();
  // Le minuteur, l'exercice et le titre de séance disparaissent
  await expect(page.locator('#sec')).toBeHidden();
  await expect(page.locator('#name')).toBeHidden();
  await expect(page.locator('#hTitle')).toBeHidden();
  await expect(page.locator('#finChiffres div')).toHaveCount(3);
  // Glisser l'effort vers la droite : le mot suit, la valeur est enregistrée
  const box = await page.locator('#p-gEff').boundingBox();
  await page.mouse.move(box.x + box.width * 0.5, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width - 2, box.y + box.height / 2, { steps: 6 });
  await page.mouse.up();
  await expect(page.locator('#m-gEff')).toHaveText('Très dur');
  await page.locator('#p-gGene').focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#m-gGene')).toHaveText('Légère');
  await page.click('#bilanSave');
  await expect(page.locator('#finOkTitre')).toHaveText('Séance enregistrée');
  const h = await page.evaluate(() => JSON.parse(localStorage.getItem('pdc-hist'))[0]);
  expect([h.effort, h.energie, h.gene]).toEqual([5, 3, 2]);
  // Une autre vue garde son titre
  await page.click('#tChoose');
  await expect(page.locator('#hTitle')).toBeVisible();
});

test('1.18.0 : fête néon de fin de séance', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    $('doneTitre').textContent = 'Séance terminée';
    $('finChiffres').innerHTML = '<div><b data-n="12">12</b><span>minutes</span></div>';
    finFete();
  });
  await expect(page.locator('#doneBox')).toHaveClass(/finJoue/);
  await expect(page.locator('#doneTitre .m')).toHaveCount(2);
  await expect(page.locator('#doneTitre')).toHaveText('Séance terminée');
  await expect(page.locator('#doneBox .finNeon circle')).toHaveCount(4);
  await expect(page.locator('#finChiffres b')).toHaveText('12', { timeout: 5000 });
});

test('1.19.0 : bouton « Mes stats » visible et image de partage à enregistrer', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pdc-welcome-reporte', String(Date.now())));
  await page.goto('/');
  await page.evaluate(seance => localStorage.setItem('pdc-hist', JSON.stringify([seance])), SEANCE);
  await page.reload();
  await page.evaluate(() => openHist());
  await expect(page.locator('#statsBtn')).toHaveText('Mes stats');
  await page.click('#statsBtn');
  await expect(page.locator('#vStats')).toBeVisible();
  await page.click('#statsBack');
  await page.click('#histStats');
  await expect(page.locator('#vStats')).toBeVisible();
  // Partage : « Enregistrer l'image » télécharge la carte au lieu d'ouvrir le partage
  await page.evaluate(() => openHist());
  await page.locator('#histList summary').first().click();
  await page.locator('[data-share]').first().click();
  await page.click('.sheet [data-p="tout"]');
  const dl = page.waitForEvent('download');
  await page.click('.pSave');
  const d = await dl;
  expect(d.suggestedFilename()).toMatch(/^seance-.*\.png$/);
});

test('1.20.0 : réglage « Mes rappels » (jours, heure, interrupteur)', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pdc-welcome-reporte', String(Date.now())));
  await page.goto('/');
  await page.evaluate(() => {
    voletCompte(true);
    $('rapCarte').open = true;
  });
  // 1.20.4 : les rappels ont leur rubrique, à part du matériel et des exercices exclus
  expect(await page.locator('#reglages > .regTitre, #reglages > .regCarte summary b').allTextContents()).toEqual([
    'Mon planning',
    'Mes rappels',
    'Mes réglages',
    'Mon matériel',
    'Exercices à exclure',
  ]);
  await expect(page.locator('#rapResume')).toHaveText('Désactivés');
  await expect(page.locator('#rapJours button')).toHaveCount(7);
  await expect(page.locator('#rapH')).toHaveText('18:30');
  // Sans notifications possibles (pas de service worker en test), l'interrupteur explique pourquoi et reste coupé
  await page.click('#rapInter');
  await expect(page.locator('#rapEtat')).not.toBeEmpty();
  await expect(page.locator('#rapInter')).toHaveAttribute('aria-checked', 'false');
  // Les réglages se gardent sur le téléphone
  await page.evaluate(() => {
    RAP.actif = true;
    rapMaj();
  });
  await page.click('#rapRacc [data-r="1,2,3,4,5"]');
  await page.click('#rapPlus');
  await expect(page.locator('#rapResume')).toHaveText('En semaine à 18:45');
  const r = await page.evaluate(() => JSON.parse(localStorage.getItem('pdc-rappels')));
  expect(r.jours.sort()).toEqual([1, 2, 3, 4, 5]);
  expect(r.min).toBe(18 * 60 + 45);
  // 1.20.1 : navigateur sans service de notification → rappels coupés et explication
  await page.evaluate(() => rapEchec(Object.assign(new Error('Registration failed - push service error'), { name: 'AbortError' }), 'x'));
  await expect(page.locator('#rapInter')).toHaveAttribute('aria-checked', 'false');
  await expect(page.locator('#rapEtat')).toContainText('Chrome');
});
