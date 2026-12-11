# Séances poids du corps

Appli web (PWA) de séances de poids du corps : minuteur, thèmes, niveaux et matériel.

## Structure
- `index.html` : l'appli (structure, styles, logique)
- `sounds/` : voix de guidage (mp3)
- `manifest.webmanifest`, `icon-*.png` : installation sur téléphone
- `sw.js` : mode hors ligne (**incrémenter `CACHE` à chaque mise en ligne**)
- `CHANGELOG.md` : journal des versions

## Méthode
1. Travail dans une branche `feature/...`
2. Pull Request, relecture, puis fusion dans `main`
3. GitHub Pages publie `main`

## Tests

Les tests vérifient la suppression de compte, le changement de compte sur un même appareil et le bouton Compte. Ils utilisent Playwright avec le Chrome installé (`/usr/bin/google-chrome` par défaut, ou la variable `CHROME_PATH`). Supabase est remplacé par une fausse base en mémoire : aucun compte réel n'est touché.

```
npm install
npm test
```
