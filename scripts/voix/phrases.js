// Liste toutes les phrases que l'appli peut prononcer (noms d'exercices, souffle, rappels, annonces)
// et les écrit dans phrases.json. Usage : npx http-server ou python3 -m http.server 8123 à la racine, puis
//   node scripts/voix/phrases.js
const { chromium } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
  const p = await b.newPage();
  await p.goto(process.env.URL || 'http://127.0.0.1:8123/index.html');
  await p.waitForFunction(() => typeof PHRASES_FIXES !== 'undefined');
  const liste = await p.evaluate(() => {
    const s = new Set(PHRASES_FIXES);
    Object.keys(EX).forEach(k => {
      s.add(spoken(k));
      if (EX[k].souffle) s.add(EX[k].souffle);
    });
    RAPPELS_SOUFFLE.forEach(t => s.add(t));
    return [...s].map(t => ({ texte: t, fichier: cleVoix(t) }));
  });
  fs.writeFileSync(path.join(__dirname, 'phrases.json'), JSON.stringify(liste, null, 1) + '\n');
  console.log(liste.length + ' phrases');
  await b.close();
})();
