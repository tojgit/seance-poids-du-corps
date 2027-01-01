// Personnage 3D : montre le mouvement à la place du petit bonhomme en bâtons, qui reste en secours (téléphone sans WebGL2, fichiers absents).
// Une seule image 3D pour toute l'appli : elle passe de la vignette du minuteur à la fiche du mouvement.
// vitrines : autres scènes où il apparaît, prioritaires quand elles sont à l'écran (boutique, fin de séance) : {boite, mouv, debut}
const PERSO = { vitrines: {}, moteur: null, scene: null, canvas: null, ex: null, cam: null, tour: 0, vu: 0, pret: false };
// Teintes du style Néon (les autres sont dans js/boutique.js) : corps en lumière (linéaire), tapis en couleur d'écran
const PERSO_NEON = {
  peau: [0.0023, 0.0033, 0.0098],
  bas: [1, 0.0432, 0.2255],
  haut: [0.0462, 0.6293, 1],
  vif: [1, 0.1441, 0.0098],
  sem: [0.0462, 0.6293, 1],
  tapis: [0.0784, 0.0941, 0.1608],
  bord: [0.16, 0.34, 0.62],
  obj: [0.012, 0.022, 0.055],
  obj2: [1, 0.68, 0.06],
  arete: [0.05, 0.42, 0.75],
  ombre: 0.75,
};
const persoFichier = f =>
  new Promise((ok, non) => {
    const s = document.createElement("script");
    s.src = `js/${f}.js?v=${APP_VERSION}`;
    s.onload = ok;
    s.onerror = () => non(new Error("fichier absent : " + f));
    document.head.appendChild(s);
  });
let persoCharge = null;
// Les fichiers du personnage (environ 200 Ko) arrivent après la page, pour ne pas retarder l'ouverture de l'appli
function chargerPerso() {
  persoCharge ||= Promise.all(["perso-corps", "perso-moteur", "perso-mouvements"].map(persoFichier))
    .then(() => {
      PERSO.moteur = PersoMoteur(PERSO_CORPS);
      demarrerPerso();
    })
    .catch(e => {
      persoCharge = null;
      logErr("personnage", e);
    });
  return persoCharge;
}
function demarrerPerso() {
  const c = document.createElement("canvas");
  c.className = "perso";
  c.setAttribute("aria-hidden", "true");
  const scene = PERSO.moteur.creer(c);
  if (!scene) return;
  PERSO.canvas = c;
  PERSO.scene = scene;
  PERSO.ex = PERSO.cam = null;
  // Mémoire graphique reprise par le téléphone : les bâtons reviennent, puis le personnage dès que possible
  c.addEventListener("webglcontextlost", () => {
    PERSO.scene = null;
    PERSO.pret = false;
    persoEn3d(false);
    c.remove();
    setTimeout(demarrerPerso, 1500);
  });
  PERSO.pret = true;
}
const persoEn3d = on => document.querySelectorAll(".fig").forEach(f => f.classList.toggle("en3d", on));
// Dessine l'image courante ; renvoie faux si le personnage n'est pas disponible (les bâtons prennent le relais)
function drawPerso(t) {
  const V = PERSO.pret && [PERSO.vitrines.bout, PERSO.vitrines.fin].find(v => v && v.boite.clientWidth),
    mouv = V ? V.mouv : curAnim,
    M = PERSO.pret && PERSO_MOUV[mouv];
  if (!M) {
    if (PERSO.pret) persoEn3d(false);
    return false;
  }
  if (document.hidden || t - PERSO.vu < 30) return true;
  const fiche = $("sheet").classList.contains("open"),
    boite = V ? V.boite : (fiche ? $("fig") : $("figMini")).parentElement,
    c = PERSO.canvas;
  if (!boite.classList.contains("en3d")) persoEn3d(true);
  if (c.parentElement !== boite) {
    // Devant le décor, derrière le reste
    const d = boite.querySelector(":scope > .decor");
    if (d) d.after(c);
    else boite.prepend(c);
    PERSO.tour = 0;
  }
  const l = c.clientWidth,
    h = c.clientHeight;
  if (!l || !h) return true;
  PERSO.vu = t;
  try {
    const d = Math.min(2, window.devicePixelRatio || 1),
      L = Math.round(l * d),
      H = Math.round(h * d);
    if (c.width !== L || c.height !== H) {
      c.width = L;
      c.height = H;
      PERSO.cam = null;
    }
    if (PERSO.ex !== mouv || (V && PERSO.debut !== V.debut)) {
      PERSO.ex = mouv;
      PERSO.debut = V ? V.debut : t;
      PERSO.cam = null;
      PERSO.tour = 0;
      PERSO.scene.muscles(M.muscles);
    }
    PERSO.cam ||= PERSO.moteur.cadrer(M, L / H, M.cam.y + PERSO.tour);
    // Deuxième côté : le mouvement passe de l'autre côté, comme dans un miroir
    c.classList.toggle("autreCote", !V && !fiche && sideDone && !!EX[curAnim].sides);
    const s = Math.max(0, t - PERSO.debut) / 1000;
    PERSO.scene.dessiner(PERSO.moteur.aLInstant(M, s), PERSO.cam, bouTeintes(), M.obj, s);
  } catch (e) {
    logErr("personnage", e);
    PERSO.pret = false;
    persoEn3d(false);
    c.remove();
    return false;
  }
  return true;
}
// Fiche du mouvement, boutique et fin de séance : le doigt fait tourner le personnage
for (const boite of [$("fig").parentElement, $("bScene"), $("finScene")]) {
  let x0 = null;
  boite.addEventListener("pointerdown", e => {
    if (!PERSO.pret || PERSO.canvas.parentElement !== boite) return;
    x0 = e.clientX;
    boite.setPointerCapture(e.pointerId);
  });
  boite.addEventListener("pointermove", e => {
    if (x0 === null) return;
    PERSO.tour -= (e.clientX - x0) * 0.012;
    x0 = e.clientX;
    PERSO.cam = null;
  });
  for (const f of ["pointerup", "pointercancel"]) boite.addEventListener(f, () => (x0 = null));
}
if (document.readyState === "complete") setTimeout(chargerPerso, 300);
else addEventListener("load", () => setTimeout(chargerPerso, 300));
