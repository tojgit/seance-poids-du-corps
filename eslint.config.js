// Contrôle du code (npm run lint). Les fichiers de js/ sont de simples scripts qui partagent leurs variables :
// on relève ce que chacun déclare, pour repérer un nom mal écrit ou déclaré deux fois.
const fs = require('fs');
const path = require('path');
const espree = require('espree');
const js = require('@eslint/js');
const globals = require('globals');

const dossier = path.join(__dirname, 'js');
const nomsDe = motif =>
  motif.type === 'Identifier'
    ? [motif.name]
    : motif.type === 'ObjectPattern'
      ? motif.properties.flatMap(p => nomsDe(p.value || p.argument))
      : motif.type === 'ArrayPattern'
        ? motif.elements.filter(Boolean).flatMap(nomsDe)
        : nomsDe(motif.left || motif.argument);
const declares = {};
for (const f of fs.readdirSync(dossier).filter(f => f.endsWith('.js'))) {
  for (const n of espree.parse(fs.readFileSync(path.join(dossier, f), 'utf8'), { ecmaVersion: 'latest' }).body) {
    const noms =
      n.type === 'VariableDeclaration' ? n.declarations.flatMap(d => nomsDe(d.id)) : n.type === 'FunctionDeclaration' ? [n.id.name] : [];
    for (const nom of noms) {
      if (declares[nom]) throw new Error(`« ${nom} » est déclaré dans js/${declares[nom]} et dans js/${f}`);
      declares[nom] = f;
    }
  }
}
const partages = Object.fromEntries(Object.keys(declares).map(n => [n, 'writable']));

const regles = {
  ...js.configs.recommended.rules,
  // Un catch vide est voulu : stockage ou son indisponible, l'appli continue
  'no-empty': ['error', { allowEmptyCatch: true }],
  'no-unused-vars': ['error', { vars: 'local', args: 'none', caughtErrors: 'none' }],
};

module.exports = [
  { ignores: ['vendor/', 'node_modules/', 'supabase/', 'test-results/', 'playwright-report/'] },
  {
    files: ['js/**/*.js'],
    languageOptions: { ecmaVersion: 'latest', sourceType: 'script', globals: { ...globals.browser, ...partages } },
    rules: { ...regles, 'no-redeclare': 'off' },
  },
  { files: ['sw.js'], languageOptions: { ecmaVersion: 'latest', sourceType: 'script', globals: globals.serviceworker }, rules: regles },
  {
    files: ['tests/**/*.js', 'scripts/**/*.js', '*.config.js'],
    languageOptions: { ecmaVersion: 'latest', sourceType: 'commonjs', globals: { ...globals.node, ...globals.browser, ...partages } },
    rules: { ...regles, 'no-redeclare': 'off' },
  },
];
