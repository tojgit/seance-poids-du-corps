// 1.40.0 : lancement d'une séance. Un rond part du bouton touché, remplit l'écran, puis se réduit au même endroit
// et laisse voir la séance. Toute séance démarrée par siSeanceLibre() (js/etat.js) passe par ici.
const ROND = { grandit: 460, plein: 90, reduit: 560 };
// Point de départ de chaque clic
const rondDepuis = new WeakMap();
let rondEnCours = false;
// Sans geste (séance ouverte par le code), pas de rond.
// D'où part le rond : la pastille d'un bouton à glisser, sinon l'endroit touché, sinon le milieu du bouton (clavier)
document.addEventListener(
  "click",
  e => {
    const b = e.target.closest && e.target.closest("button, .row, [data-s]");
    if (!b) return;
    const r = b.getBoundingClientRect();
    let point = e.clientX || e.clientY ? [e.clientX, e.clientY] : [r.left + r.width / 2, r.top + r.height / 2];
    if (b.classList.contains("glis")) point = [r.left + 32 + (parseFloat(b.style.getPropertyValue("--g")) || 0), r.top + r.height / 2];
    rondDepuis.set(e, point);
  },
  true,
);
function rondLancement(demarrer) {
  if (rondEnCours) return;
  // window.event : le clic en cours de traitement, rien en dehors d'un geste
  const point = rondDepuis.get(window.event);
  if (!point || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    demarrer();
    return;
  }
  rondEnCours = true;
  // Le son doit être débloqué pendant le geste, pas après l'animation
  ensureAudio();
  const [x, y] = point,
    rayon = Math.ceil(Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))) + 4,
    fond = document.createElement("div"),
    rond = document.createElement("i");
  fond.id = "rond";
  fond.setAttribute("aria-hidden", "true");
  rond.style.cssText = `left:${x - rayon}px;top:${y - rayon}px;width:${2 * rayon}px;height:${2 * rayon}px`;
  fond.appendChild(rond);
  document.body.appendChild(fond);
  // La suite attend la vraie fin du mouvement : un téléphone lent peut le commencer en retard (délai de secours si rien ne vient)
  const anime = (de, vers, duration, easing, suite) => {
    const a = rond.animate([{ transform: `scale(${de})` }, { transform: `scale(${vers})` }], { duration, easing, fill: "both" });
    let fait = false;
    const passer = () => {
      if (fait) return;
      fait = true;
      a.finish();
      suite();
    };
    a.onfinish = passer;
    setTimeout(passer, duration + 700);
  };
  anime(0, 1, ROND.grandit, "cubic-bezier(0.55, 0, 0.3, 1)", () => {
    // L'écran change derrière le rond, quand il couvre tout
    try {
      demarrer();
    } finally {
      document.dispatchEvent(new Event("ecran"));
      setTimeout(
        () =>
          anime(1, 0, ROND.reduit, "cubic-bezier(0.7, 0, 0.45, 1)", () => {
            fond.remove();
            rondEnCours = false;
          }),
        ROND.plein,
      );
    }
  });
}
