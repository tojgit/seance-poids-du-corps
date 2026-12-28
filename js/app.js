// Navigation (détail, plan, accueil) — découpé depuis index.html (ordre de chargement : voir index.html)
function plan(src = cur) {
  const lv = src.prog ? curLevel : level,
    L = regleDe(src, lv),
    cl = src.circuit,
    st = build(src, lv);
  const blk = (title, sub, rows) => `<div class="blk"><h2>${title}<small>${sub}</small></h2>${rows}</div>`;
  const row = (k, t, c, i) =>
    `<div class="row" data-i="${i}"><i class="dot" style="background:var(${c})"></i><div><b>${EX[k].name}${tagOf(k)}${EX[k].sides ? '<span class="tag" style="color:var(--mut);border-color:var(--line)">2 côtés</span>' : ""}</b><span>${EX[k].desc}</span></div><div class="t">${t}</div></div>`;
  const fi = (k, type) => st.findIndex(s => s.ex === k && s.type === type);
  let h = blk("1 · Échauffement", src.warm.length + " min", src.warm.map(k => row(k, "1 min", "--warm", fi(k, "warm"))).join(""));
  const tip =
    L.rec === "easy"
      ? "Niveau doux : prends la variante « plus facile » sans hésiter, l'objectif est de bouger proprement."
      : L.rec === "hard"
        ? "Niveau intense : vise la variante « plus dur » dès que tu peux, et garde une technique propre jusqu'au bout."
        : "Fais un maximum de répétitions propres. Note ton nombre au tour 1 et essaie de le tenir ensuite.";
  if (src.flow) {
    const F = FLOW[lv];
    const hold = src.tenue || (src.holds && src.holds[lv]) || F.hold;
    const noteFlow = src.souffle
      ? `<p class="note"><b>Le Pilates, c'est d'abord le souffle.</b> Respiration latérale : inspire par le nez en ouvrant les côtes sur les côtés et dans le dos, expire par la bouche en rentrant le nombril. En général, on inspire pour préparer et on expire pendant l'effort. Ne bloque jamais ta respiration. Mouvements lents, précis et contrôlés : la qualité compte plus que le nombre. La voix te rappelle le rythme de chaque exercice. <a href="https://tiroirdeshabitudes.com/carnet/respiration-pilates/" target="_blank" rel="noopener" style="color:inherit;font-weight:700">En savoir plus sur la respiration ›</a></p>`
      : `<p class="note">Respire lentement et profondément. Cherche une tension agréable, jamais une douleur. Sur les positions « 2 côtés », un signal te dit quand changer.</p>`;
    h += blk(
      "2 · Enchaînement",
      `${hold}s par position · 10s pour se placer`,
      cl.map(k => row(k, hold + " s", "--stretch", fi(k, "flow"))).join("") + noteFlow,
    );
  } else
    h += blk(
      `2 · Circuit ×${L.rounds}`,
      `${L.work}s effort / ${L.rest}s récup · ${L.rr}s entre tours`,
      cl.map(k => row(k, L.work + " s", "--work", fi(k, "work"))).join("") + `<p class="note">${tip}</p>`,
    );
  h += blk(
    "3 · Retour au calme",
    Math.round(src.cool.reduce((a, k) => a + (EX[k].cd || 30), 0) / 60) + " min",
    src.cool.map(k => row(k, (EX[k].cd || 30) + " s", "--stretch", fi(k, "stretch"))).join(""),
  );
  h += `<p class="note">${src !== cur ? "Séance sélectionnée, pas encore lancée. Touche un exercice pour la démarrer." : "Touche un exercice pour y aller directement dans le minuteur."}</p>`;
  $("vPlan").innerHTML = h;
  $("vPlan")
    .querySelectorAll(".row")
    .forEach(
      r =>
        (r.onclick = () => {
          const aller = () => {
            etirQuitter();
            if (src !== cur) launch();
            go(+r.dataset.i);
            show("timer");
          };
          if (src !== cur) siSeanceLibre(aller);
          else aller();
        }),
    );
}
function show(v) {
  if (v !== "timer") oublierNonDemarree();
  document.documentElement.dataset.vue = v;
  closeSheet();
  $("vHist").classList.add("hidden");
  $("vStats").classList.add("hidden");
  $("vPriv").classList.add("hidden");
  $("vProg").classList.add("hidden");
  ["Choose", "Timer", "Plan"].forEach(n => {
    $("v" + n).classList.toggle("hidden", v !== n.toLowerCase());
    $("t" + n).classList.toggle("on", v === n.toLowerCase());
  });
  if (v === "choose") {
    deselectionner();
    choose();
  }
  if (v === "plan") {
    plan(pending);
    selHeader();
  }
  if (v === "timer") {
    header();
    lancee = true;
  }
  majReprendre();
  progAccueil();
  proposerCompte();
  window.scrollTo(0, 0);
}
// Historique, stats et confidentialité : une page à part entière, sans rien de l'accueil au-dessus (Compte, onglets, programme)
function pageEntiere(id, vue) {
  oublierNonDemarree();
  ["vChoose", "vTimer", "vPlan", "vHist", "vStats", "vPriv", "vProg"].forEach(v => $(v).classList.toggle("hidden", v !== id));
  ["tChoose", "tPlan"].forEach(t => $(t).classList.remove("on"));
  const v = $("volet"),
    d = v.firstElementChild;
  if (v.dataset.ouvert === "1") {
    [v, d].forEach(e => (e.style.transition = "none"));
    voletCompte(false);
    void v.offsetHeight;
    [v, d].forEach(e => (e.style.transition = ""));
  }
  document.documentElement.dataset.vue = vue;
  proposerCompte();
  majReprendre();
  progAccueil();
}
function majReprendre() {
  const v = document.documentElement.dataset.vue,
    on = lancee && !finished && (v === "choose" || v === "plan");
  $("tTimer").classList.toggle("hidden", !on);
  document.documentElement.classList.toggle("enCours", on);
  if (!on) return;
  const reste = Math.max(0, Math.round(((left || 0) + steps.slice(idx + 1).reduce((t, s) => t + (s.dur || 0), 0)) / 60));
  $("repInfo").textContent = `Étape ${idx + 1}/${steps.length} · ≈ ${reste} min restantes`;
}
$("logo").addEventListener("click", () => {
  if (
    document.documentElement.dataset.vue !== "choose" ||
    !$("vHist").classList.contains("hidden") ||
    !$("vStats").classList.contains("hidden") ||
    !$("vPriv").classList.contains("hidden")
  )
    show("choose");
});
$("tChoose").onclick = () => show("choose");
$("tTimer").onclick = () => show("timer");
// « Ma séance » suit l'onglet de l'accueil : la fiche du programme en cours, ou la séance libre
$("tPlan").onclick = () => (document.documentElement.classList.contains("modeProg") && PROG.id ? openProg("fiche", PROG.id) : show("plan"));
