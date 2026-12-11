// Met à jour automatiquement la version et le nom du cache hors ligne.
// Source de la version : la première entrée « ## x.y.z » du CHANGELOG.
// Le cache porte un empreinte du fichier index.html : toute modification
// de la page change le cache, sans oublier de numéro à incrémenter.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const write = (f, s) => { if (read(f) !== s) fs.writeFileSync(path.join(root, f), s); };

const changelog = read('CHANGELOG.md');
const m = changelog.match(/^## (\d+\.\d+\.\d+)/m);
if (!m) throw new Error('Aucune version trouvée dans CHANGELOG.md');
const version = m[1];

let html = read('index.html');
if (!/const APP_VERSION="[^"]*";/.test(html)) throw new Error('const APP_VERSION absente de index.html');
html = html.replace(/const APP_VERSION="[^"]*";/, `const APP_VERSION="${version}";`);
write('index.html', html);

const hash = crypto.createHash('sha256').update(html).digest('hex').slice(0, 10);
const cache = `seances-${version}-${hash}`;
let sw = read('sw.js');
if (!/const CACHE="[^"]*";/.test(sw)) throw new Error('const CACHE absente de sw.js');
sw = sw.replace(/const CACHE="[^"]*";/, `const CACHE="${cache}";`);
write('sw.js', sw);

console.log(`Version ${version}, cache ${cache}`);
