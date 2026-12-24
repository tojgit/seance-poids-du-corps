// Prépare vendor/supabase.js : la bibliothèque de connexion, hébergée avec l'appli.
// À relancer (npm run vendor) après avoir changé la version de @supabase/supabase-js dans package.json.
const path = require('path');
const { version } = require('@supabase/supabase-js/package.json');

require('esbuild').buildSync({
  stdin: { contents: 'export { createClient } from "@supabase/supabase-js";', resolveDir: path.join(__dirname, '..') },
  bundle: true,
  minify: true,
  format: 'esm',
  platform: 'browser',
  target: 'es2020',
  legalComments: 'none',
  banner: { js: `/* @supabase/supabase-js ${version}, licence MIT. Fichier généré par scripts/vendor.js */` },
  outfile: path.join(__dirname, '../vendor/supabase.js'),
});
console.log('vendor/supabase.js', version);
