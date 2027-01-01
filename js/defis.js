// 1.48.0 : les deux bonus de la boutique qui se jouent. Ils passent par le minuteur habituel (js/etat.js) :
// cur.mystere cache les exercices jusqu'à leur tour, cur.defi est un mouvement seul, pendant 60 secondes.

// ---------- Séance mystère ----------
const MYSTERE_THEMES = ["full", "haut", "bas", "abdos", "cardio"];
function mystereLancer() {
  bouFermer();
  siSeanceLibre(() => {
    const l = MYSTERE_THEMES.filter(t => t !== curTheme),
      t = l[Math.floor(Math.random() * l.length)];
    lancerSeance({ ...draw(t, eq, recent), mystere: true }, t, level);
    show("timer");
  });
}
// L'exercice k est-il encore une surprise à l'étape i ?
const mystereCache = (k, i) =>
  !!cur.mystere && cur.circuit.includes(k) && !steps.slice(0, i + 1).some(s => s.ex === k && (s.type === "work" || s.type === "flow"));
// Premier passage d'un exercice caché : il se dévoile, et la voix le nomme
function mystereAnnonce() {
  const s = steps[idx];
  if (!cur.mystere || s.type !== "work" || steps.slice(0, idx).some(x => x.type === "work" && x.ex === s.ex)) return;
  setTimeout(() => annonceExercice(s), 450);
}

// ---------- Défi minute ----------
const DEFI_MOUV = ["burpees", "pompes", "squat", "jacks", "mountain", "crunch"];
const defiSteps = k => [
  { type: "prep", dur: 10, ex: k, label: "Prépare-toi" },
  { type: "work", dur: 60, ex: k, label: "Défi minute" },
];
function defiFenetre(nom, html, clic) {
  const fond = document.createElement("div");
  fond.className = "sheetBg";
  fond.innerHTML = `<div class="sheet stopSheet defi" role="dialog" aria-label="${nom}">${html}</div>`;
  fond.onclick = ev => {
    const b = ev.target.closest("[data-d]");
    if (ev.target !== fond && !b) return;
    if (b && clic(b.dataset.d, fond) === false) return;
    fond.onclick = null;
    fond.classList.remove("open");
    setTimeout(() => fond.remove(), 250);
    if (!b) clic(null, fond);
  };
  document.body.appendChild(fond);
  requestAnimationFrame(() => fond.classList.add("open"));
}
function defiChoisir() {
  const l = DEFI_MOUV.filter(k => EX[k] && !EXCL.has(k));
  defiFenetre(
    "Défi minute",
    `<h3>Défi minute</h3><p>60 secondes, un seul mouvement. Compte tes répétitions, puis essaie de faire mieux la prochaine fois.</p>
    <div class="defiCh">${(l.length ? l : DEFI_MOUV).map(k => `<button data-d="${k}">${progFig(k)}<b>${EX[k].name}</b><small>${ECL.d[k] ? `Record : ${ECL.d[k]}` : "Pas encore essayé"}</small></button>`).join("")}</div>`,
    k => {
      if (!k) return;
      bouFermer();
      siSeanceLibre(() => {
        lancerSeance({ circuit: [k], warm: [], cool: [], defi: k }, "cardio", level);
        show("timer");
      });
    },
  );
  progAnimer();
}
// Fin des 60 secondes (appelée par finish() dans js/etat.js) : on note son score
function defiFin() {
  const k = cur.defi,
    record = ECL.d[k] || 0;
  pause();
  finished = true;
  left = 0;
  tickUI();
  beep(990, 0.5, 0.3);
  vib([300, 100, 300, 100, 500]);
  closeSheet();
  effacerEnCours();
  const sortir = () => {
    lancee = false;
    reset();
    show("choose");
  };
  defiFenetre(
    "Ton score",
    `<h3>Terminé !</h3><p>${EX[k].name} : combien de répétitions en 60 secondes ?${record ? ` Ton record est de ${record}.` : ""}</p>
    <div class="defiScore"><button data-d="-" aria-label="Une de moins">−</button><input id="defiNb" type="number" inputmode="numeric" min="0" max="300" value="${record || 20}" aria-label="Nombre de répétitions"><button data-d="+" aria-label="Une de plus">+</button></div>
    <div class="stopCh"><button data-s="garder" data-d="garder">Garder mon score</button><button data-s="continuer" data-d="passer">Ne rien noter</button></div>`,
    a => {
      const n = Math.max(0, Math.min(300, Math.round(+$("defiNb").value || 0)));
      if (a === "-" || a === "+") {
        $("defiNb").value = Math.max(0, n + (a === "+" ? 1 : -1));
        return false;
      }
      if (a === "garder" && n > record) {
        ECL.d[k] = n;
        eclSauver();
        showToast(record ? `Nouveau record : ${n}, soit ${n - record} de plus !` : `${n} répétitions : c'est ton record à battre.`, 4000);
      } else if (a === "garder") showToast(n === record ? "Record égalé !" : `${n} répétitions. Ton record reste ${record}.`, 4000);
      sortir();
    },
  );
}
