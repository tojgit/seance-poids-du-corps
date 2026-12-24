// 1.16.0 : « Encore un peu d'étirements ? » en fin de séance.
// On choisit une ou plusieurs zones et 2, 4 ou 6 étirements ; ceux déjà faits dans la séance (ou dans un tour
// d'étirements en plus) ne sont pas repris. Le minuteur les enchaîne puis revient sur l'écran de fin.
const ETIR_ZONES_LISTE = ["Dos", "Cuisses", "Épaules", "Fessiers", "Pectoraux", "Mollets", "Bras", "Abdos"];
const ETIR_NB = [
  [2, "Rapide"],
  [4, "Conseillé"],
  [6, "À fond"],
];
// Étirements doux qui complètent quand une zone en a trop peu (ex. mollets)
const ETIR_COMPLEMENT = ["stDos", "chienTeteBas", "stIschio", "torsion", "chatVache", "stPec", "stQuad", "stEpaule"];
let etirChoix = null,
  etirTout = false,
  etirNb = 4,
  etirFaits = new Set(),
  etirSauve = null;
const etirDuree = k => (EX[k].cd || 30) + (EX[k].sides ? PAUSE_COTE : 0);
const etirTravail = () => new Set(((cur && cur.circuit) || []).map(zoneOf).filter(z => ETIR_ZONES_LISTE.includes(z)));
function etirDejaFaits() {
  return new Set([...((cur && cur.cool) || []), ...etirFaits]);
}
function etirProgramme() {
  const zs = etirTout ? new Set(ETIR_ZONES_LISTE) : etirChoix;
  if (!zs.size) return [];
  const deja = etirDejaFaits(),
    ok = k => EX[k] && !deja.has(k) && !EXCL.has(k);
  const cands = Object.keys(ETIRE_ZONES).filter(k => ok(k) && ETIRE_ZONES[k].some(z => zs.has(z)));
  const compte = {};
  zs.forEach(z => (compte[z] = 0));
  const pris = [];
  while (pris.length < etirNb) {
    let best = null,
      bs = -1;
    cands.forEach(k => {
      if (pris.includes(k)) return;
      const sc = ETIRE_ZONES[k].filter(z => zs.has(z)).reduce((a, z) => a + 1 / (1 + compte[z]), 0) + Math.random() * 0.01;
      if (sc > bs) {
        bs = sc;
        best = k;
      }
    });
    if (!best) break;
    pris.push(best);
    ETIRE_ZONES[best].forEach(z => {
      if (z in compte) compte[z]++;
    });
  }
  const complet = pris.length;
  ETIR_COMPLEMENT.forEach(k => {
    if (pris.length < etirNb && ok(k) && !pris.includes(k)) pris.push(k);
  });
  pris.complete = complet;
  return pris;
}
function etirOuvrir() {
  const trav = etirTravail();
  if (!etirChoix) etirChoix = new Set(trav.size ? trav : ["Dos"]);
  const fond = document.createElement("div");
  fond.className = "sheetBg";
  fond.innerHTML = `<div class="sheet etirSheet" role="dialog" aria-label="Étirements en plus">
    <span class="lbl">Étirements en plus</span><h3>Où ça tire ?</h3>
    <p class="note">Une ou plusieurs zones. « Travaillé » = sollicité pendant ta séance. Les étirements déjà faits ne reviennent pas.</p>
    <div class="themes etirZones"></div>
    <span class="lbl">Combien d'étirements ?</span><div class="etirNb"></div>
    <span class="lbl">Au programme</span><ol class="etirProg"></ol><p class="note etirInfo"></p>
    <button class="etirGo"></button><button class="etirNon">Non merci</button></div>`;
  let prog = [];
  const dessiner = () => {
    fond.querySelector(".etirZones").innerHTML =
      ETIR_ZONES_LISTE.map(z => {
        const on = !etirTout && etirChoix.has(z);
        return `<button data-z="${z}" class="${on ? "on" : ""}" aria-pressed="${on}"><b>${z}</b>${trav.has(z) ? "<i>Travaillé</i>" : ""}</button>`;
      }).join("") +
      `<button data-z="*" class="${etirTout ? "on" : ""}" aria-pressed="${etirTout}"><b>Tout le corps</b><span>Un peu de tout, en douceur</span></button>`;
    fond.querySelector(".etirNb").innerHTML = ETIR_NB.map(
      ([n, t]) =>
        `<button data-n="${n}" class="${n === etirNb ? "on" : ""}" aria-pressed="${n === etirNb}"><b>${n}</b><span>≈ ${Math.round((n * 30) / 60)} min</span><em>${t}</em></button>`,
    ).join("");
    prog = etirProgramme();
    fond.querySelector(".etirProg").innerHTML =
      prog
        .map(k => `<li>${EX[k].name}<small>${EX[k].sides ? "2 × " + (EX[k].cd || 30) / 2 + " s" : (EX[k].cd || 30) + " s"}</small></li>`)
        .join("") || `<li class="vide">Choisis au moins une zone</li>`;
    fond.querySelector(".etirInfo").textContent =
      prog.length && prog.complete < prog.length
        ? "Peu d'étirements nouveaux pour cette zone : complété avec des étirements doux pour tout le corps."
        : "";
    const tot = prog.reduce((a, k) => a + etirDuree(k), 0),
      go = fond.querySelector(".etirGo");
    go.textContent = prog.length ? "C'est parti · " + (tot < 60 ? tot + " s" : "≈ " + Math.round(tot / 60) + " min") : "Choisis une zone";
    go.disabled = !prog.length;
  };
  const fin = () => {
    fond.classList.remove("open");
    setTimeout(() => fond.remove(), 300);
  };
  fond.onclick = ev => {
    if (ev.target === fond || ev.target.closest(".etirNon")) {
      fin();
      return;
    }
    const z = ev.target.closest("[data-z]"),
      n = ev.target.closest("[data-n]");
    if (z) {
      if (z.dataset.z === "*") etirTout = !etirTout;
      else {
        etirTout = false;
        etirChoix.has(z.dataset.z) ? etirChoix.delete(z.dataset.z) : etirChoix.add(z.dataset.z);
      }
      dessiner();
    } else if (n) {
      etirNb = +n.dataset.n;
      dessiner();
    } else if (ev.target.closest(".etirGo") && prog.length) {
      fin();
      etirLancer(prog);
    }
  };
  dessiner();
  document.body.appendChild(fond);
  requestAnimationFrame(() => fond.classList.add("open"));
}
function etirLancer(prog) {
  if (!bonus) etirSauve = { steps, TOTAL };
  bonus = { zones: etirTout ? "Tout le corps" : [...etirChoix].join(", ") };
  prog.forEach(k => etirFaits.add(k));
  steps = prog.map(k => ({ type: "stretch", dur: EX[k].cd || 30, ex: k, label: "Étirements en plus" }));
  TOTAL = totalOf(steps);
  finished = false;
  idx = 0;
  left = steps[0].dur;
  lastWhole = null;
  $("nextCard").classList.remove("hidden");
  $("doneBox").classList.add("hidden");
  $("stopBtn").classList.add("hidden");
  etirEntete();
  render();
  window.scrollTo(0, 0);
  ensureAudio();
  setTimeout(() => playVoice("_etir", "On passe aux étirements"), 150);
  setTimeout(() => annonceExercice(steps[0]), 2100);
  start();
}
function etirEntete() {
  const z = bonus.zones.toLowerCase();
  titreSeance("Étirements en plus", z.charAt(0).toUpperCase() + z.slice(1) + " · " + enMinutes(Math.max(60, TOTAL)));
}
// Fin des étirements en plus : retour à l'écran de fin (bilan gardé tel quel)
function etirFin() {
  const fait = TOTAL;
  pause();
  finished = true;
  left = 0;
  tickUI();
  $("bar").style.width = "100%";
  beep(990, 0.5, 0.3);
  vib([300, 100, 300]);
  setTimeout(() => playVoice("_etirFin", "Étirements terminés, bravo"), 700);
  if (pendingSess) pendingSess.dur += Math.round(fait);
  etirQuitter();
  closeSheet();
  $("nextCard").classList.add("hidden");
  $("doneBox").classList.remove("hidden");
  $("stopBtn").classList.add("hidden");
  $("doneTitre").textContent = "Étirements terminés";
  $("etirBtnTitre").textContent = "Encore d'autres étirements ?";
  window.scrollTo(0, 0);
}
function etirQuitter() {
  if (!bonus) return;
  bonus = null;
  if (etirSauve) {
    steps = etirSauve.steps;
    TOTAL = etirSauve.TOTAL;
    etirSauve = null;
  }
  idx = steps.length - 1;
  left = 0;
  header();
}
// Une nouvelle séance remet tout à zéro
function etirRaz() {
  etirQuitter();
  etirFaits = new Set();
  etirChoix = null;
  etirTout = false;
  $("etirBtnTitre").textContent = "Encore un peu d'étirements ?";
}
$("etirBtn").onclick = etirOuvrir;
