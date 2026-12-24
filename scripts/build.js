// Met à jour automatiquement la version, le cache hors ligne et la liste des fichiers à mettre en cache.
// Source de la version : la première entrée « ## x.y.z » du CHANGELOG.
// Le cache porte une empreinte de index.html et de tous les fichiers css/ et js/ : toute modification
// change le cache, sans oublier de numéro à incrémenter.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const write = (f, s) => {
  if (read(f) !== s) fs.writeFileSync(path.join(root, f), s);
};

const changelog = read('CHANGELOG.md');
const m = changelog.match(/^## (\d+\.\d+\.\d+)/m);
if (!m) throw new Error('Aucune version trouvée dans CHANGELOG.md');
const version = m[1];

// La version vit dans js/journal.js (chargé en premier)
const journal = read('js/journal.js');
if (!/const APP_VERSION = "[^"]*";/.test(journal)) throw new Error('const APP_VERSION absente de js/journal.js');
write('js/journal.js', journal.replace(/const APP_VERSION = "[^"]*";/, `const APP_VERSION = "${version}";`));

// Les scripts et les styles de index.html portent ?v=<version> : le navigateur ne peut pas garder un ancien
// script dans son cache HTTP alors que la page est déjà la nouvelle.
write('index.html', read('index.html').replace(/((?:src|href)="(?:js|css)\/[\w-]+\.(?:js|css))(\?v=[^"]*)?"/g, `$1?v=${version}"`));

const jsFiles = fs
  .readdirSync(path.join(root, 'js'))
  .filter(f => f.endsWith('.js'))
  .sort();
const cssFiles = fs
  .readdirSync(path.join(root, 'css'))
  .filter(f => f.endsWith('.css'))
  .sort();
const hasher = crypto.createHash('sha256').update(read('index.html')).update(read('manifest.webmanifest'));
jsFiles.forEach(f => hasher.update(read('js/' + f)));
cssFiles.forEach(f => hasher.update(read('css/' + f)));
// Fichiers qui changent rarement : polices et outil de connexion, hébergés avec l'appli
const fixes = ['fonts/archivo-latin.woff2', 'fonts/figtree-latin.woff2', 'vendor/supabase.js'];
fixes.forEach(f => hasher.update(fs.readFileSync(path.join(root, f))));
const hash = hasher.digest('hex').slice(0, 10);
const cache = `seances-${version}-${hash}`;

let sw = read('sw.js');
if (!/const CACHE = "[^"]*";/.test(sw)) throw new Error('const CACHE absente de sw.js');
sw = sw.replace(/const CACHE = "[^"]*";/, `const CACHE = "${cache}";`);
// Cache des voix : son nom suit le contenu de sounds/
const sons = crypto.createHash('sha256');
const lister = d =>
  fs
    .readdirSync(path.join(root, d), { withFileTypes: true })
    .sort((a, b) => (a.name < b.name ? -1 : 1))
    .forEach(f => {
      const c = d + '/' + f.name;
      if (f.isDirectory()) lister(c);
      else if (c.endsWith('.mp3')) sons.update(c).update(fs.readFileSync(path.join(root, c)));
    });
lister('sounds');
if (!/const SONS = "[^"]*";/.test(sw)) throw new Error('const SONS absente de sw.js');
sw = sw.replace(/const SONS = "[^"]*";/, `const SONS = "sons-${sons.digest('hex').slice(0, 10)}";`);
const assets = [
  './',
  'index.html',
  'manifest.webmanifest',
  'icon-192.png',
  'icon-512.png',
  'badge-96.png',
  ...fixes,
  ...cssFiles.map(f => 'css/' + f),
  ...jsFiles.map(f => 'js/' + f),
];
if (!/const ASSETS = \[[^\]]*\];/.test(sw)) throw new Error('const ASSETS absente de sw.js');
sw = sw.replace(/const ASSETS = \[[^\]]*\];/, `const ASSETS = [\n${assets.map(a => `  "${a}",\n`).join('')}];`);
write('sw.js', sw);

console.log(`Version ${version}, cache ${cache}`);
