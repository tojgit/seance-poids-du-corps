// Écran de choix — découpé depuis index.html (ordre de chargement : voir index.html)
// ================= CHOIX =================
// Figurine de chaque tuile de thème ; sa couleur est dans index.html (.th-<thème>)
const THEME_FIG = {
  full: "jacks",
  haut: "pompes",
  bas: "fentes",
  abdos: "velo",
  stretch: "stIschio",
  pilates: "birdDog",
  cardio: "squatSaute",
};
// Conseil affiché avant de commencer, en séance libre et dans les programmes
const PRUDENCE = "Arrête-toi si tu as mal. En cas de blessure, de grossesse ou de problème de santé, demande d'abord l'avis d'un médecin.";
// Thème choisi à l'écran. Faux à l'ouverture et à chaque retour à l'accueil : `theme` garde alors le dernier thème, sans le montrer
let CHOISI = false,
  ETAPE2 = false,
  ANIM_FLECHE = false;
function montrerEtape2(anim) {
  const e = $("etape2");
  if (anim) {
    e.classList.remove("montre");
    void e.offsetWidth;
    e.classList.add("montre");
  }
  setTimeout(
    () => {
      try {
        e.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
      } catch (x) {}
    },
    anim ? 260 : 0,
  );
}
// Plus aucun thème choisi. Matériel et niveau restent, et retoucher le même thème retrouve la même combinaison
function deselectionner() {
  CHOISI = ETAPE2 = ANIM_FLECHE = false;
}
// Toucher le « vide » de l'accueil désélectionne le thème. Le contenu de l'étape 2 n'est pas du vide : un toucher à côté d'un bouton n'y perd rien
const PAS_VIDE = "button,a,input,select,textarea,label,summary,details,[role=dialog],#volet,#etape2 > *";
function toucherVide(e) {
  if (!CHOISI || $("vChoose").classList.contains("hidden") || (progModeLu() === "prog" && !(lancee && !finished))) return;
  // Chemin du toucher, pas e.target.closest : un bouton redessiné par son propre clic n'est déjà plus dans la page
  if (e.composedPath().some(n => n.matches && n.matches(PAS_VIDE))) return;
  deselectionner();
  choose();
}
// .wrap : sur iPhone, un toucher hors bouton ne remonte pas jusqu'à body. body : les marges, sur grand écran
document.querySelector(".wrap").addEventListener("click", toucherVide);
document.body.addEventListener("click", e => e.target === document.body && toucherVide(e));
function choose() {
  bindAcc();
  progAccueil();
  cloudSave();
  // Thème en deux touches : 1re touche = choix, 2e touche sur le thème choisi = la carte s'ouvre en deux
  // avec une flèche, et l'étape 2 (matériel, niveau, résumé, lancement) apparaît.
  $("themes").innerHTML = Object.entries(THEMES)
    .map(([k, t]) => {
      const on = CHOISI && k === theme,
        ouv = on && ETAPE2;
      return `<button data-t="${k}" class="th-${k}${on ? " on" : ""}${ouv ? " ouvert" : ""}${ouv && ANIM_FLECHE ? " anim" : ""}"${ouv ? ' aria-expanded="true"' : ""}>${progFig(THEME_FIG[k])}<b>${t.name}</b><span>${t.desc}</span><i class="thGo" aria-hidden="true"><b>↓</b></i></button>`;
    })
    .join("");
  ANIM_FLECHE = false;
  progAnimer();
  $("astuce").textContent = CHOISI ? "Touche encore ton thème pour continuer" : "Touche un thème pour le choisir";
  $("astuce").classList.toggle("hidden", ETAPE2);
  $("etape2").classList.toggle("hidden", !ETAPE2);
  if (ETAPE2) $("invite").classList.add("hidden");
  $("levels").innerHTML = Object.entries(LEVELS)
    .map(
      ([k, l]) =>
        `<button data-l="${k}" class="${k === level ? "on" : ""}"><div class="fl">${[1, 2, 3].map(n => `<i class="${n <= l.f ? "f" : ""}"></i>`).join("")}</div><b>${l.name}</b><span>${l.desc}</span></button>`,
    )
    .join("");
  $("eqs").innerHTML = Object.entries(EQUIP)
    .map(([k, n]) => `<button data-e="${k}" class="${eq[k] ? "on" : ""}">${n}</button>`)
    .join("");
  $("eqs")
    .querySelectorAll("button")
    .forEach(
      b =>
        (b.onclick = () => {
          const k = b.dataset.e;
          eq[k] = !eq[k];
          if (!eq[k]) delete eq[k];
          pending = tirageDe(theme);
          choose();
        }),
    );
  document.querySelectorAll("[data-mat]").forEach(inp => {
    const k = inp.dataset.mat;
    inp.value = (MAT[k] || []).join(", ");
    inp.onchange = () => {
      let v = inp.value
        .split(",")
        .map(x => x.trim())
        .filter(Boolean);
      if (k !== "band") {
        v = [...new Set(v.map(Number).filter(n => n > 0 && isFinite(n)))].sort((a, b) => a - b);
      }
      if (v.length) MAT[k] = v;
      else delete MAT[k];
      saveMat();
      choose();
    };
  });
  $("themes")
    .querySelectorAll("button")
    .forEach(
      b =>
        (b.onclick = () => {
          const k = b.dataset.t;
          if (CHOISI && k === theme) {
            if (ETAPE2) {
              montrerEtape2();
              return;
            }
            ETAPE2 = true;
            ANIM_FLECHE = true;
            choose();
            montrerEtape2(true);
            return;
          }
          CHOISI = true;
          if (k !== theme) {
            theme = k;
            pending = tirageDe(theme);
          }
          if (ETAPE2) ANIM_FLECHE = true;
          choose();
        }),
    );
  $("prudence").textContent = PRUDENCE;
  $("levels")
    .querySelectorAll("button")
    .forEach(
      b =>
        (b.onclick = () => {
          level = b.dataset.l;
          choose();
        }),
    );
  const L = LEVELS[level],
    tot = totalOf(build(pending, level)),
    cl = pending.circuit,
    fl = pending.flow;
  $("eqWrap").classList.toggle("off", fl);
  $("sumDur").textContent = "≈ " + Math.round(tot / 60) + " min";
  $("sumTxt").innerHTML = fl
    ? `${cl.length} positions · ${FLOW[level].hold} s chacune<br>enchaînement calme, sans matériel`
    : `${cl.length} exercices · ${L.rounds} tours<br>${L.work} s effort / ${L.rest} s récup`;
  $("sumEx").innerHTML =
    cl.map(k => EX[k].name + tagOf(k)).join(" · ") + (fl || cl.some(k => EX[k].eq) ? "" : "<br>Poids du corps uniquement");
  $("excl").innerHTML = Object.keys(EX)
    .sort((a, b) => EX[a].name.localeCompare(EX[b].name, "fr"))
    .map(k => `<button data-x="${k}" class="${EXCL.has(k) ? "ex" : ""}">${EX[k].name}</button>`)
    .join("");
  $("excl")
    .querySelectorAll("button")
    .forEach(
      b =>
        (b.onclick = () => {
          const k = b.dataset.x;
          EXCL.has(k) ? EXCL.delete(k) : EXCL.add(k);
          saveEx();
          pending = tirageDe(theme);
          choose();
        }),
    );
  $("exclCount").textContent = EXCL.size ? `(${EXCL.size} exclu${EXCL.size > 1 ? "s" : ""})` : "";
  majReglages();
  $("exclReset").onclick = () => {
    EXCL.clear();
    saveEx();
    pending = tirageDe(theme);
    choose();
  };
  if (pending.warn)
    $("sumEx").innerHTML +=
      "<br><span style='color:var(--warm)'>Trop d'exercices exclus pour ce thème : un exercice de secours a été ajouté.</span>";
  if (CHOISI) selHeader();
  else titreSeance("À choisir", `Niveau ${LEVELS[level].name.toLowerCase()}`);
}
$("rerollBtn").onclick = () => {
  const before = pending.circuit.join();
  let n = 0;
  do {
    pending = draw(theme, eq, new Set([...recent, ...pending.circuit]));
    n++;
  } while (pending.circuit.join() === before && n < 10);
  garderTirage(theme, pending);
  choose();
};
$("goBtn").onclick = () =>
  siSeanceLibre(() => {
    launch();
    show("timer");
  });
function launch(d = pending) {
  try {
    const nc = JSON.stringify({ t: theme, l: level, e: eq });
    if (nc !== localStorage.getItem("pdc-choice")) {
      localStorage.setItem("pdc-choice", nc);
      touch("choice");
    }
  } catch (e) {
    logErr("stockage", e);
  }
  lancerSeance(d, theme, level);
}
// Démarre une séance déjà tirée : séance libre (launch) ou étape d'un programme (programmes.js)
function lancerSeance(d, th, lv) {
  pause();
  etirRaz();
  lancee = true;
  demarree = false;
  cur = { ...d };
  curTheme = th;
  curLevel = lv;
  steps = build(cur, lv);
  TOTAL = totalOf(steps);
  recent = new Set(cur.circuit);
  try {
    localStorage.setItem("pdc-last", JSON.stringify(cur.circuit));
  } catch (e) {
    logErr("stockage", e);
  }
  ensureAudio();
  reset();
  header();
  if (!cur.defi) plan(cur);
}

// ================= DÉTAIL =================

// 1.9.1 : résumés des réglages (Compte) et recherche dans les exercices à exclure
function majReglages() {
  const LIB = { kb: "Kettlebells", db: "Haltères", band: "Élastiques" };
  const m = Object.keys(LIB)
    .filter(k => Array.isArray(MAT[k]) && MAT[k].length)
    .map(k => LIB[k] + " " + MAT[k].join(", ") + (k === "band" ? "" : " kg"));
  const mr = $("matResume");
  mr.textContent = m.length ? m.join(" · ") : "Aucun poids indiqué";
  mr.classList.toggle("vide", !m.length);
  const ex = [...EXCL]
    .filter(k => EX[k])
    .map(k => EX[k].name)
    .sort((a, b) => a.localeCompare(b, "fr"));
  const er = $("exclResume");
  er.classList.toggle("vide", !ex.length);
  er.innerHTML = ex.length
    ? `<i>${ex.length} exclu${ex.length > 1 ? "s" : ""}</i> · ` + ex.join(", ").replace(/[<>&]/g, "")
    : "Aucun exercice exclu";
  $("exclReset").classList.toggle("hidden", !ex.length);
  filtrerExcl();
}
function sansAccent(t) {
  return t
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}
function filtrerExcl() {
  const q = sansAccent($("exclCherche").value.trim());
  let n = 0;
  $("excl")
    .querySelectorAll("button")
    .forEach(b => {
      const ok = !q || sansAccent(b.textContent).includes(q);
      b.hidden = !ok;
      if (ok) n++;
    });
  $("exclRien").classList.toggle("hidden", n > 0);
}
$("exclCherche").addEventListener("input", filtrerExcl);
