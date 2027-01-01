# Pompes et compagnie

Auparavant « Séances poids du corps » (nom changé le 30/12/2026). Nom court sous l'icône : Pompes & Cie. Le dépôt et l'adresse gardent l'ancien nom, pour que personne ne perde ses données.

Appli web (PWA) de séances de poids du corps : minuteur guidé à la voix, thèmes, programmes, matériel, historique et trophées.
En ligne sur https://seances.tiroirdeshabitudes.com

## Structure

L'appli n'a besoin d'aucun outil pour tourner : le navigateur charge directement ces fichiers.

- `index.html` : la page (structure seulement)
- `css/` : les styles, un fichier par écran, chargés dans l'ordre de `index.html`
  - `base.css` : couleurs des thèmes clair et sombre, polices, en-tête, cartes, boutons, fenêtres
  - `accueil.css`, `seance.css` (minuteur), `fin.css`, `programmes.css`, `trophees.css`, `historique.css`, `stats.css`, `compte.css` (réglages, rappels, options), `partage.css`, `lancement.css`
- `js/` : le code, un fichier par sujet. Ce sont de simples scripts qui partagent leurs variables, chargés dans l'ordre de `index.html`
- `sounds/` : voix de guidage (mp3). `sounds/voix/lea` et `sounds/voix/pierre` : une phrase par fichier, nommé d'après le texte (`cleVoix`)
- `fonts/` : Archivo et Figtree (licence OFL)
- `js/eclair.js`, `js/boutique.js`, `js/etincelles.js`, `js/defis.js` : éclair du jour, boutique, séance mystère et défi minute
- `js/perso*.js` : personnage 3D des mouvements (corps tiré de MakeHuman, licence CC0 ; moteur maison)
- `vendor/supabase.js` : bibliothèque de connexion, générée par `npm run vendor`
- `manifest.webmanifest`, `icon-*.png`, `captures/` : installation sur téléphone
- `sw.js` : mode hors ligne et réception des rappels
- `supabase/` : base de données et fonctions côté serveur (voir `supabase/README.md`)
- `CHANGELOG.md` : journal des versions

## Publier une version

1. Travailler dans une branche.
2. Ajouter une entrée `## x.y.z` en haut de `CHANGELOG.md` : c'est elle qui donne le numéro de version.
3. Lancer `npm run format`. La commande met en forme le code, puis écrit la version, le nom du cache hors ligne et la liste des fichiers à garder. **Rien de tout cela ne se modifie à la main.**
4. Ouvrir une Pull Request. GitHub vérifie le code et lance les tests.
5. Une fois fusionnée dans `main`, GitHub Pages la publie.

## Commandes

```
npm install
npm run lint     # contrôle du code (ESLint) et de la mise en forme (Prettier)
npm test         # tests Playwright
npm run format   # mise en forme, version et cache
npm run vendor   # après un changement de version de @supabase/supabase-js
node scripts/captures.js   # refait captures/ (serveur local sur le port 8123)
```

Les tests utilisent le Chrome installé (`/usr/bin/google-chrome`, ou la variable `CHROME_PATH`), sinon le Chromium de Playwright. Supabase y est remplacé par une fausse base en mémoire : aucun compte réel n'est touché.

## Voix

Après un nouvel exercice ou une nouvelle phrase, refaire les voix avec `scripts/voix/` (voir `generer.py`). Un test échoue s'il manque un fichier.
Crédits : Piper, corpus SIWIS (CC BY 4.0) et UPMC « pierre » (CC BY-SA 4.0). Mode anglais optionnel (`MODE_ANGLAIS` dans `generer.py`, désactivé) : en_US-kristin (domaine public) et en_US-joe (CC0).
