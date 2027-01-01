// 1.48.0 : l'éclair du jour. À côté du logo, on garde le doigt dessus moins d'une seconde pour gagner des watts,
// dépensés dans la boutique (js/boutique.js). Rien n'est perdu en cas d'oubli, sauf la série, que les piles de secours protègent.
// ECL est un registre : ce qui a été gagné et pris, jamais un solde. Deux appareils se réunissent donc sans rien perdre.
//   j {jour: watts de l'éclair}   s {jour: watts de la séance}   t {trophée: watts}   a {objet: prix payé}
//   p {date et heure: prix d'une pile achetée}   d {mouvement: meilleur score du défi minute}   mis {rayon: objet en place}
const ECL_GAIN = { bienvenue: 40, jour: 5, septieme: 30, seance: 40, retour: 20, trophee: 50 },
  ECL_PILES = 2,
  ECL_RETOUR_JOURS = 7,
  ECL_CHARGE_MS = 900,
  ECL_DEPART = { perso: "simple", eclair: "jaune", fete: "anneau", coach: "calme", decor: "studio", geste: "etoile" };
const eclJour = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const eclDemain = j => {
  const [a, m, d] = j.split("-").map(Number);
  return eclJour(new Date(a, m - 1, d + 1, 12));
};
const eclJours = n => `${n} jour${n > 1 ? "s" : ""}`;
function eclLire(d) {
  const o = { j: {}, s: {}, t: {}, a: {}, p: {}, d: {}, mis: { ...ECL_DEPART } };
  if (!d || typeof d !== "object") return o;
  for (const k of ["j", "s", "t", "a", "p", "d"])
    for (const [c, v] of Object.entries(d[k] || {})) if (Number.isFinite(v) && v >= 0) o[k][c] = v;
  for (const k in ECL_DEPART) if (d.mis && typeof d.mis[k] === "string") o.mis[k] = d.mis[k];
  return o;
}
let ECL = null;
// L'appli servait déjà avant l'éclair : le personnage garde ses couleurs néon, sans rien payer
function eclAncien() {
  ECL.a.neon = 0;
  if (!TS.ecl) ECL.mis.perso = "neon";
}
function eclEcrire() {
  try {
    localStorage.setItem("pdc-eclair", JSON.stringify(ECL));
  } catch (e) {
    logErr("stockage", e);
  }
}
function eclCharger() {
  let d = null,
    ancien = false;
  try {
    d = JSON.parse(localStorage.getItem("pdc-eclair") || "null");
    ancien = !!localStorage.getItem("pdc-choice") || histLocal().length > 0 || compteRelie();
  } catch (e) {
    logErr("stockage", e);
  }
  ECL = eclLire(d);
  if (d) return;
  if (ancien) eclAncien();
  eclEcrire();
}
eclCharger();
function eclSauver(reglage) {
  if (reglage) touch("ecl");
  eclEcrire();
  cloudSave();
  eclAfficher();
}
// Registre reçu du compte : on garde tout ce qui a été gagné des deux côtés. Un objet pris deux fois n'est payé qu'une fois
function eclFusion(d, date) {
  if (!d) {
    eclAncien();
  } else {
    const r = eclLire(d);
    for (const k of ["j", "s", "t", "p", "d"]) for (const c in r[k]) ECL[k][c] = Math.max(ECL[k][c] || 0, r[k][c]);
    for (const c in r.a) ECL.a[c] = c in ECL.a ? Math.min(ECL.a[c], r.a[c]) : r.a[c];
    if (date && date >= (TS.ecl || "")) {
      TS.ecl = date;
      ECL.mis = r.mis;
    }
  }
  eclEcrire();
  eclAfficher();
}
function eclOublier() {
  try {
    localStorage.removeItem("pdc-eclair");
  } catch (e) {}
  ECL = eclLire(null);
  eclAfficher();
}

// ---------- Calcul ----------
const eclSomme = o => Object.values(o).reduce((a, b) => a + b, 0);
const eclWatts = () =>
  Math.max(0, ECL_GAIN.bienvenue + eclSomme(ECL.j) + eclSomme(ECL.s) + eclSomme(ECL.t) - eclSomme(ECL.a) - eclSomme(ECL.p));
// Série, record et piles, rejoués jour par jour. Jour oublié : une pile le couvre, sinon retour au dernier multiple de 7.
// oubli : ce qui est arrivé depuis le dernier éclair, pour le dire au suivant
function eclBilan(auj = eclJour()) {
  const B = { serie: 0, record: 0, piles: 0, oubli: null },
    achats = {};
  for (const k in ECL.p) {
    const j = eclJour(new Date(k));
    achats[j] = (achats[j] || 0) + 1;
  }
  const debut = [...Object.keys(ECL.j), ...Object.keys(ECL.s), ...Object.keys(achats)].sort()[0];
  for (let j = debut; j && j <= auj; j = eclDemain(j)) {
    B.piles = Math.min(ECL_PILES, B.piles + (ECL.s[j] ? 1 : 0) + (achats[j] || 0));
    if (ECL.j[j]) {
      B.serie++;
      B.record = Math.max(B.record, B.serie);
      if (j < auj) B.oubli = null;
    } else if (j < auj && B.serie % 7) {
      B.oubli ||= { piles: 0, chute: false };
      if (B.piles) {
        B.piles--;
        B.oubli.piles++;
      } else {
        B.serie -= B.serie % 7;
        B.oubli.chute = true;
      }
    }
  }
  return B;
}

// ---------- Gains ----------
// Séance enregistrée : une par jour rapporte des watts et recharge une pile. Renvoie ce qu'il faut dire, ou null
function eclSeance(avant) {
  const j = eclJour();
  if (ECL.s[j]) return null;
  const retour = !!avant && Date.now() - new Date(avant).getTime() >= ECL_RETOUR_JOURS * 864e5,
    piles = eclBilan().piles;
  ECL.s[j] = ECL_GAIN.seance + (retour ? ECL_GAIN.retour : 0);
  eclSauver();
  return { watts: ECL.s[j], retour, pile: eclBilan().piles > piles };
}
function eclTrophees(ids) {
  const neufs = ids.filter(id => !ECL.t[id]);
  if (!neufs.length) return;
  neufs.forEach(id => (ECL.t[id] = ECL_GAIN.trophee));
  eclSauver();
}

// ---------- Affichage ----------
// La semaine en sept tubes : le septième, plus large, rapporte 30 watts
function eclSemaine(B, neuf) {
  const n = B.serie ? ((B.serie - 1) % 7) + 1 : 0,
    faits = !ECL.j[eclJour()] && n === 7 ? 0 : n;
  return `<div class="eclSem" aria-hidden="true">${[1, 2, 3, 4, 5, 6, 7].map(i => `<i class="${i <= faits ? "ok" : ""}${neuf && i === faits ? " neuf" : ""}"></i>`).join("")}</div>`;
}
function eclAfficher() {
  const b = $("ecl"),
    pris = !!ECL.j[eclJour()];
  document.documentElement.dataset.eclair = ECL.mis.eclair;
  b.classList.toggle("on", pris);
  b.setAttribute(
    "aria-label",
    pris
      ? `Éclair du jour chargé. ${eclWatts()} watts. Ouvrir la boutique`
      : "Éclair du jour : garde le doigt dessus pour le charger et gagner des watts",
  );
  if (typeof bouAfficher === "function") bouAfficher();
}
let eclMotT = 0;
function eclDire(titre, texte, semaine, duree = 3400) {
  const m = $("eclMot"),
    h = document.querySelector("header").getBoundingClientRect();
  m.innerHTML = `<b>${titre}</b><p>${texte}</p>${semaine || ""}`;
  m.style.top = Math.max(0, h.bottom) + 10 + "px";
  m.classList.add("vu");
  clearTimeout(eclMotT);
  eclMotT = setTimeout(() => m.classList.remove("vu"), duree);
}

// ---------- Le geste ----------
{
  const b = $("ecl");
  let attente = 0,
    chargeFaite = false,
    appuye = false;
  const charger = () => {
    attente = 0;
    chargeFaite = true;
    b.classList.remove("charge");
    const premier = !Object.keys(ECL.j).length,
      auj = eclJour(),
      oubli = eclBilan().oubli;
    ECL.j[auj] = ECL_GAIN.jour;
    const B = eclBilan(),
      reste = 7 - (B.serie % 7);
    if (reste === 7) ECL.j[auj] = ECL_GAIN.septieme;
    vib(60);
    b.classList.add("flash");
    setTimeout(() => b.classList.remove("flash"), 750);
    eclSauver();
    if (typeof rapEclairPris === "function") rapEclairPris();
    eclDire(
      `+${ECL.j[auj]} watts`,
      premier
        ? `Et ${ECL_GAIN.bienvenue} watts de bienvenue. Touche l'éclair pour ouvrir la boutique.`
        : (oubli
            ? oubli.chute
              ? B.serie > 1
                ? "Jour oublié : ta série reprend au dernier palier. "
                : "Jour oublié : ta série repart. Tes watts restent. "
              : "Une pile de secours a couvert ton oubli. "
            : "") +
            (reste === 7
              ? `Semaine complète. ${eclJours(B.serie)} d'affilée !`
              : `${eclJours(B.serie)} de suite. Encore ${eclJours(reste)} pour +30.`),
      eclSemaine(B, true),
      premier || oubli ? 5200 : 3400,
    );
  };
  const presser = () => {
    chargeFaite = false;
    if (ECL.j[eclJour()] || attente) return;
    b.classList.add("charge");
    vib([12, 90, 12, 80, 14, 70, 16, 60, 18, 50, 20]);
    attente = setTimeout(charger, ECL_CHARGE_MS);
  };
  const lacher = () => {
    if (!attente) return;
    clearTimeout(attente);
    attente = 0;
    b.classList.remove("charge");
    vib(0);
    eclDire("Presque !", "Garde le doigt sur l'éclair jusqu'à ce qu'il s'allume.", "", 2200);
  };
  b.addEventListener("pointerdown", e => {
    if (e.button) return;
    appuye = true;
    try {
      b.setPointerCapture(e.pointerId);
    } catch (x) {}
    presser();
  });
  for (const t of ["pointerup", "pointercancel"]) b.addEventListener(t, lacher);
  b.addEventListener("contextmenu", e => e.preventDefault());
  b.addEventListener("click", () => {
    // Clavier ou lecteur d'écran : pas de doigt à garder appuyé, la touche suffit
    if (!appuye && !ECL.j[eclJour()]) presser();
    else if (chargeFaite) chargeFaite = false;
    else if (ECL.j[eclJour()]) bouOuvrir();
    appuye = false;
  });
}
// Appli restée ouverte pendant la nuit : l'éclair du nouveau jour attend
document.addEventListener("visibilitychange", () => document.hidden || eclAfficher());
eclAfficher();
