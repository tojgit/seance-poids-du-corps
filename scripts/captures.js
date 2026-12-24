// Refait les captures d'écran de la fiche d'installation (captures/), avec un historique fictif.
// Serveur local à lancer avant : python3 -m http.server 8123
const path = require('path');
const { chromium } = require('@playwright/test');

const historique = Array.from({ length: 18 }, (_, i) => ({
  id: 'demo' + i,
  date: new Date(Date.now() - (i * 2.4 + 0.2) * 864e5).toISOString(),
  theme: ['full', 'haut', 'bas', 'abdos', 'stretch', 'pilates'][i % 6],
  level: ['normal', 'intense', 'doux'][i % 3],
  dur: 1500 + (i % 4) * 180,
  ex: ['Squats', 'Pompes'],
  keys: ['squat', 'pompes', 'planche', 'fentes'],
  effort: 3,
  energie: 4,
  gene: 1,
  note: '',
}));

(async () => {
  const nav = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  const page = await nav.newPage({
    viewport: { width: 360, height: 640 },
    deviceScaleFactor: 3,
    colorScheme: 'light',
    serviceWorkers: 'block',
  });
  await page.addInitScript(h => {
    sessionStorage.setItem('pdc-intro', '1');
    localStorage.setItem('pdc-welcome-reporte', String(Date.now()));
    localStorage.setItem('pdc-hist', JSON.stringify(h));
  }, historique);
  await page.goto('http://127.0.0.1:8123/');
  await page.waitForTimeout(800);
  const prendre = async (nom, faire) => {
    await page.evaluate(faire);
    await page.waitForTimeout(900);
    await page.screenshot({ path: path.join(__dirname, '../captures', nom + '.png') });
  };
  await prendre('1-accueil', () => document.querySelector('[data-m=libre]').click());
  await prendre('2-minuteur', () => {
    launch();
    show('timer');
    go(steps.findIndex(s => s.type === 'work'));
  });
  await prendre('3-programmes', () => {
    pause();
    lancee = false;
    openProg('liste');
  });
  await prendre('4-programme', () => openProg('fiche', 'reprise'));
  await prendre('5-stats', () => {
    openHist();
    openStats();
  });
  await nav.close();
})();
