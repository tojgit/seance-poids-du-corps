// Thème saisonnier : la saison est calculée à chaque ouverture à partir de la date du téléphone.
// Rien à mettre à jour à la main. La couleur d'accent et la lueur de fond sont définies en CSS
// (voir html[data-saison] dans index.html) ; ce fichier règle seulement la saison.
// hiver : déc. à févr. | printemps : mars à mai | été : juin à août | automne : sept. à nov.
const SAISONS = {
  hiver: { mois: [12, 1, 2] },
  printemps: { mois: [3, 4, 5] },
  ete: { mois: [6, 7, 8] },
  automne: { mois: [9, 10, 11] },
};

function saisonCourante(d = new Date()) {
  const m = d.getMonth() + 1;
  return Object.keys(SAISONS).find(k => SAISONS[k].mois.includes(m));
}

try {
  document.documentElement.dataset.saison = saisonCourante();
} catch (e) {
  logErr("saison", e);
}
