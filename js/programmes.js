// 1.21.0 : programmes prédéfinis. Un programme est une suite de séances (les étapes) : on avance quand une séance
// est faite, jamais avec le calendrier, donc on n'est jamais en retard. Un seul programme à la fois.
// L'avancée est gardée dans pdc-prog et suit le compte (snapshot/applyData dans compte.js).

// Paliers d'effort, du plus doux au plus fort : plus fins que les trois niveaux des séances libres.
// Les enchaînements calmes (Pilates, étirements) progressent par le temps de tenue. « niv » sert aux charges et à l'historique.
const PALIERS = [
  { niv: "doux", rounds: 2, work: 30, rest: 30, rr: 60 },
  { niv: "doux", rounds: 3, work: 30, rest: 30, rr: 60 },
  { niv: "normal", rounds: 3, work: 40, rest: 20, rr: 90 },
  { niv: "intense", rounds: 3, work: 45, rest: 15, rr: 75 },
  { niv: "intense", rounds: 4, work: 45, rest: 15, rr: 60 },
];
const PALIERS_TENUE = { stretch: [45, 50, 55, 60, 60], pilates: [35, 50, 65, 75, 90] };
// sem : thèmes d'une semaine, dans l'ordre ; pal : palier de chaque semaine ; f : figurine ;
// reperes : pour un thème, le créneau (son rang dans THEMES) tenu par chaque repère ; suite : programme proposé ensuite
const PROGRAMMES = [
  {
    id: "reprise",
    nom: "La reprise",
    f: "squat",
    desc: "Se remettre en mouvement, sans se cramer dès la première semaine.",
    sem: ["full", "stretch", "full"],
    pal: [0, 0, 1, 2],
    reperes: { full: { 0: "squat", 1: "pousser", 6: "gainage" } },
    suite: "ventre",
  },
  {
    id: "ventre",
    nom: "Ventre solide",
    f: "velo",
    desc: "Une sangle abdominale qui tient, du gainage court au gainage long.",
    sem: ["abdos", "pilates", "abdos"],
    pal: [0, 1, 2, 3],
    reperes: { abdos: { 1: "gainage", 3: "ventre" } },
    suite: "haut",
  },
  {
    id: "haut",
    nom: "Bras et dos",
    f: "pompes",
    desc: "Pompes, tirages et gainage pour renforcer tout le haut du corps.",
    sem: ["haut", "abdos", "haut"],
    pal: [0, 1, 1, 2, 3, 4],
    reperes: { haut: { 0: "pousser", 1: "tirer", 2: "epaules" } },
    suite: "bas",
  },
  {
    id: "bas",
    nom: "Jambes fortes",
    f: "fentes",
    desc: "Cuisses, fessiers et mollets, avec une séance complète au milieu.",
    sem: ["bas", "full", "bas"],
    pal: [1, 2, 3, 4],
    reperes: { bas: { 0: "squat", 1: "fente", 2: "pont" } },
    suite: "cardio",
  },
  {
    id: "cardio",
    nom: "Du souffle",
    f: "squatSaute",
    desc: "Tenir plus longtemps quand ça monte dans les tours.",
    sem: ["cardio", "stretch", "cardio"],
    pal: [0, 1, 2, 3],
    reperes: { cardio: { 1: "saut", 4: "burpee" } },
    suite: "reprise",
  },
  {
    id: "pilates",
    nom: "Pilates pas à pas",
    f: "birdDog",
    desc: "Apprendre le souffle, puis tenir chaque position plus longtemps.",
    sem: ["pilates", "pilates"],
    pal: [0, 0, 1, 1, 2, 2, 3, 3],
    suite: "ventre",
  },
];
// Repères : des mouvements qui reviennent chaque semaine et se durcissent, une variante par palier, sans matériel.
const REPERES = {
  pousser: { nom: "Pompes", ech: ["pompesGenoux", "pompes", "pompes", "pompesLentes", "pompesArcher"] },
  epaules: { nom: "Épaules", ech: ["ours", "planchePike", "pike", "pike", "pompesHindou"] },
  tirer: { nom: "Dos", ech: ["superY", "superman", "superman", "tirageSol", "angesSol"] },
  squat: { nom: "Squats", ech: ["squat", "squat", "squatLent", "squatDemi", "squatSaute"] },
  fente: { nom: "Fentes", ech: ["fentesArriere", "fentesArriere", "fentes", "fentesMarchees", "fentesSautees"] },
  pont: { nom: "Fessiers", ech: ["pont", "pont", "pontUneJambe", "pontUneJambe", "pontUneJambe"] },
  gainage: { nom: "Gainage", ech: ["planche", "planche", "planchePlusBras", "legPullFront", "upDown"] },
  ventre: { nom: "Bas du ventre", ech: ["deadBug", "deadBug", "releves", "hollow", "hollow"] },
  burpee: { nom: "Burpees", ech: ["demiBurpees", "demiBurpees", "burpees", "burpees", "burpees"] },
  saut: { nom: "Sauts", ech: ["squat", "squatSaute", "squatSaute", "fentesSautees", "fentesSautees"] },
};
const progDe = id => PROGRAMMES.find(p => p.id === id) || null;
// Objectif : « monter » suit les paliers du programme (décalés d'un cran selon le niveau), « stable » garde le même effort
// du début à la fin. Un programme en cours garde les paliers des étapes déjà faites (PROG.pals).
const PROG_DECAL = { doux: -1, normal: 0, intense: 1 },
  PROG_STABLE = { doux: 1, normal: 2, intense: 3 };
const PROG_OBJ = { monter: "Progresser", stable: "Garder la forme" };
let progBrouillon = { id: null, obj: "monter", niv: "normal" };
const progReglage = p => (PROG.id === p.id ? PROG : progBrouillon.id === p.id ? progBrouillon : { obj: "monter", niv: "normal" });
const progPal = p => {
  const { obj, niv } = progReglage(p);
  return p.pal.map(n => (obj === "stable" ? PROG_STABLE[niv] : Math.max(0, Math.min(PALIERS.length - 1, n + PROG_DECAL[niv]))));
};
const progEtapes = p =>
  progPal(p).flatMap((n, s) =>
    p.sem.map((t, j) => {
      const i = s * p.sem.length + j;
      return { t, s, n: PROG.id === p.id && i < PROG.fait.length && PROG.pals[i] != null ? PROG.pals[i] : n };
    }),
  );
const calme = t => !!PALIERS_TENUE[t];

// ---------- Avancée ----------
// {id, obj:"monter"|"stable", niv:"doux"|"normal"|"intense", pals:[palier de chaque étape faite], fait:[dates des étapes faites], dur:[secondes par étape], adj:-1|0|1 (réglage de la prochaine étape), finis:[{id,date,debut,sec,pals:[premier, dernier]}]}
function progLire(d) {
  const o = { id: null, obj: "monter", niv: "normal", pals: [], fait: [], dur: [], adj: 0, finis: [] };
  if (!d || typeof d !== "object") return o;
  if (Array.isArray(d.finis)) o.finis = d.finis.filter(x => x && progDe(x.id));
  const p = progDe(d.id);
  if (p && Array.isArray(d.fait) && d.fait.length < p.pal.length * p.sem.length) {
    o.id = d.id;
    o.fait = d.fait.slice();
    if (PROG_OBJ[d.obj]) o.obj = d.obj;
    if (d.niv in PROG_DECAL) o.niv = d.niv;
    // Étapes faites avant 1.28.0 : le palier prévu par le programme
    o.pals = o.fait.map((_, i) => (Array.isArray(d.pals) && PALIERS[d.pals[i]] ? d.pals[i] : p.pal[Math.floor(i / p.sem.length)]));
    o.dur = Array.isArray(d.dur) ? d.dur.slice(0, o.fait.length) : [];
    o.adj = [-1, 1].includes(d.adj) ? d.adj : 0;
  }
  return o;
}
let PROG = progLire(null);
try {
  PROG = progLire(JSON.parse(localStorage.getItem("pdc-prog") || "null"));
} catch (e) {
  logErr("stockage", e);
}
function progSauver() {
  touch("prog");
  try {
    localStorage.setItem("pdc-prog", JSON.stringify(PROG));
  } catch (e) {
    logErr("stockage", e);
  }
  progNoter();
  cloudSave();
}
// Réglage reçu du compte (voir applyData)
function progAppliquer(d) {
  PROG = progLire(d);
  try {
    localStorage.setItem("pdc-prog", JSON.stringify(PROG));
  } catch (e) {
    logErr("stockage", e);
  }
  if (document.documentElement.dataset.vue === "prog") progRendre(true);
}

// Rappels : le texte de la prochaine étape est rangé sur le téléphone, et le service worker le met à la place
// du message habituel quand un rappel arrive (afficherRappel dans sw.js). Rien de l'avancée ne part au serveur des rappels.
const PROG_NOTIF_CACHE = "seances-etat",
  PROG_NOTIF_CLE = "etape-programme";
function progMessage() {
  const p = progDe(PROG.id);
  if (!p) return null;
  const E = progEtapes(p),
    i = PROG.fait.length,
    n = E.length,
    quoi = `${THEMES[E[i].t].name}, ${progPlan(p)[i].min} min.`;
  return {
    titre: `${p.nom} : étape ${i + 1} sur ${n}`,
    corps:
      i === 0
        ? [`Ta première séance t'attend : ${quoi}`]
        : i === n - 1
          ? [`C'est la dernière étape ! ${quoi}`]
          : i === n / 2
            ? [`Tu es à la moitié du programme. Au menu : ${quoi}`]
            : [
                `Au menu : ${quoi} ${i > 1 ? `Déjà ${i} séances faites.` : "Une séance déjà faite."}`,
                `On reprend où tu en étais : ${quoi} Encore ${n - i} séances.`,
              ],
  };
}
let progNote = null,
  progNoteFile = Promise.resolve();
function progNoter() {
  const t = JSON.stringify(progMessage());
  if (t === progNote || !("caches" in window)) return;
  progNote = t;
  progNoteFile = progNoteFile
    .then(() => caches.open(PROG_NOTIF_CACHE))
    .then(c => (t === "null" ? c.delete(PROG_NOTIF_CLE) : c.put(PROG_NOTIF_CLE, new Response(t))))
    .catch(e => logErr("rappels", e));
}
// Rappel touché : on arrive sur la fiche du programme, sauf si une séance est en cours ou attend son bilan
function progDepuisRappel() {
  if (PROG.id && !(lancee && !finished) && !pendingSess) openProg("fiche", PROG.id);
}
if ("serviceWorker" in navigator)
  navigator.serviceWorker.addEventListener("message", e => {
    if (e.data === "PROGRAMME") progDepuisRappel();
  });

// Palier de l'étape i, avec le réglage du dernier ressenti s'il s'agit de la prochaine
function progPalier(p, i) {
  const n = progEtapes(p)[i].n;
  return PROG.id === p.id && i === PROG.fait.length ? Math.max(0, Math.min(PALIERS.length - 1, n + PROG.adj)) : n;
}
function progPreparer(d, t, n) {
  const P = PALIERS[n];
  return calme(t) ? { ...d, tenue: PALIERS_TENUE[t][n] } : { ...d, regle: { rounds: P.rounds, work: P.work, rest: P.rest, rr: P.rr } };
}
// ---------- Contenu des étapes ----------
// Toutes les étapes sont préparées d'avance, toujours de la même façon pour un même matériel et les mêmes exclusions :
// les repères suivent le palier, et chaque autre créneau prend l'exercice le moins vu depuis le début du programme.
const progFois = id => {
  const f = PROG.finis.find(x => x.id === id);
  return f ? f.date : "";
};
// Petit générateur (mulberry32) lancé avec un texte : même texte, même suite de nombres
function progGraine(t) {
  let h = 1779033703;
  for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 3432918353) >>> 0;
  return () => {
    h = (h + 0x6d2b79f5) >>> 0;
    let x = Math.imul(h ^ (h >>> 15), 1 | h);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}
// Variante du repère pour ce palier ; si elle est exclue, la plus proche en dessous, puis au-dessus
function progRepere(r, n) {
  const e = REPERES[r].ech,
    ok = k => !EXCL.has(k) && (!EX[k].eq || eq[EX[k].eq]);
  return (
    e
      .slice(0, n + 1)
      .reverse()
      .concat(e.slice(n + 1))
      .find(ok) || null
  );
}
const progPlans = {};
function progPlan(p) {
  const cle = JSON.stringify([
    eq,
    [...EXCL],
    progFois(p.id),
    progEtapes(p).map(e => e.n),
    PROG.id === p.id && PROG.adj ? [PROG.fait.length, PROG.adj] : 0,
  ]);
  if (progPlans[p.id] && progPlans[p.id].cle === cle) return progPlans[p.id].l;
  const vus = {},
    avant = {},
    libre = hasard;
  hasard = progGraine(p.id + progFois(p.id));
  try {
    const l = progEtapes(p).map((e, i) => {
      const n = progPalier(p, i),
        R = (p.reperes || {})[e.t] || {},
        fixes = {};
      Object.keys(R).forEach(c => {
        const k = progRepere(R[c], n);
        if (k) fixes[c] = k;
      });
      const pris = new Set(Object.values(fixes)),
        deja = avant[e.t] || [];
      const d = draw(e.t, eq, new Set(), EXCL, (creneau, c, mis) => {
        if (fixes[c] && !mis.has(fixes[c])) return fixes[c];
        const ok = creneau.filter(k => EX[k] && !mis.has(k) && !pris.has(k) && !EXCL.has(k) && (!EX[k].eq || eq[EX[k].eq]));
        let mieux = null,
          note = Infinity;
        ok.forEach(k => {
          const s = (vus[k] || 0) + (deja.includes(k) ? 1.5 : 0) - (EX[k].eq ? 0.6 : 0) + hasard() * 0.5;
          if (s < note) {
            note = s;
            mieux = k;
          }
        });
        return mieux;
      });
      d.circuit.forEach(k => (vus[k] = (vus[k] || 0) + 1));
      avant[e.t] = d.circuit;
      const s = progPreparer(d, e.t, n),
        niv = PALIERS[n].niv;
      return {
        d: { ...s, prog: { id: p.id, i } },
        p,
        i,
        t: e.t,
        n,
        niv,
        reperes: Object.values(fixes).filter(k => d.circuit.includes(k)),
        min: Math.round(totalOf(build(s, niv)) / 60),
      };
    });
    progPlans[p.id] = { cle, l };
    return l;
  } finally {
    hasard = libre;
  }
}
function progProchaine() {
  const p = progDe(PROG.id);
  return p ? progPlan(p)[PROG.fait.length] : null;
}
const progExos = s => s.d.circuit.map(k => (s.reperes.includes(k) ? `<b>${EX[k].name}</b>` : EX[k].name)).join(", ");
const progDetail = (t, n) =>
  calme(t)
    ? `${THEMES[t].slots.length} positions, ${PALIERS_TENUE[t][n]} s chacune`
    : `${PALIERS[n].rounds} tours, ${PALIERS[n].work} s d'effort, ${PALIERS[n].rest} s de récup`;
function progBornes(p) {
  const d = progPlan(p).map(s => s.min);
  return [Math.min(...d), Math.max(...d)];
}

function progLancerEtape() {
  const s = progProchaine();
  if (!s) return;
  siSeanceLibre(() => {
    lancerSeance(s.d, s.t, s.niv);
    show("timer");
  });
}
// Fin de séance : l'étape est validée si la séance est allée au bout, ou au moins aux trois quarts
let progFin = null;
function progValider(part) {
  progFin = null;
  const s = cur && cur.prog;
  if (!s || PROG.id !== s.id || PROG.fait.length !== s.i) return;
  const p = progDe(s.id),
    nb = progEtapes(p).length;
  if (part < 0.75) {
    progFin = { p, i: s.i, nb, rate: true };
    return;
  }
  tropheesMaj();
  const plan = progPlan(p);
  PROG.dur[PROG.fait.length] = Math.round(part * TOTAL);
  PROG.pals[PROG.fait.length] = progPalier(p, s.i);
  PROG.fait.push(new Date().toISOString());
  PROG.adj = 0;
  const fini = PROG.fait.length >= nb;
  if (fini) {
    const sec = plan.reduce((t, e, i) => t + (PROG.dur[i] || e.min * 60), 0);
    PROG.finis = PROG.finis
      .filter(x => x.id !== p.id)
      .concat({ id: p.id, date: new Date().toISOString(), debut: PROG.fait[0], sec, pals: [PROG.pals[0], PROG.pals[nb - 1]] });
    PROG.id = null;
    PROG.fait = [];
    PROG.dur = [];
    PROG.pals = [];
    tropheesPopup(tropheesMaj(), 3200);
  }
  progFin = { p, i: s.i, nb, fini, neuf: true };
  progSauver();
}
// Bilan : « Très dur » ou une gêne forte allège l'étape suivante, « Très facile » la renforce
function progRessenti(effort, gene) {
  if (!progFin || progFin.fini || progFin.rate || PROG.id !== progFin.p.id) return;
  // « Garder la forme » : on allège si besoin, on ne renforce pas
  const veut = effort >= 5 || gene >= 4 ? -1 : effort <= 1 && PROG.obj !== "stable" ? 1 : 0;
  const avant = progEtapes(progFin.p)[PROG.fait.length].n;
  PROG.adj = veut;
  progSauver();
  const fait = progPalier(progFin.p, PROG.fait.length) - avant;
  progFin.mot =
    fait < 0
      ? "La prochaine étape sera un cran plus légère."
      : fait > 0
        ? "La prochaine étape montera d'un cran."
        : veut < 0
          ? "Tu es déjà au rythme le plus doux : fais des pauses quand tu veux."
          : "";
  progFinRendre();
}

// ---------- Dessins ----------
// Cadre serré autour de tous les temps du mouvement, pour centrer la figurine
function progCadre(k) {
  const q = ANIM[k].f.flatMap(p =>
    Object.keys(p)
      .filter(a => a !== "R")
      .flatMap(a => {
        const m = a === "head" ? 9 : 3,
          c = p[a];
        return [
          [c[0] - m, c[1] - m],
          [c[0] + m, c[1] + m],
        ];
      }),
  );
  const x = q.map(c => c[0]),
    y = q.map(c => c[1]),
    a = Math.min(...x),
    b = Math.max(...x),
    c = Math.min(...y),
    d = Math.max(...y),
    t = Math.max(b - a, d - c, 96);
  return `${(a + b - t) / 2} ${(c + d - t) / 2} ${t} ${t}`;
}
function progFig(k) {
  const p = ANIM[k].f[ANIM[k].f.length - 1];
  return `<svg class="pFig" data-f="${k}" viewBox="${progCadre(k)}" aria-hidden="true">${BONES.map(([a, b, c]) => `<line class="${c || ""}" x1="${p[a][0]}" y1="${p[a][1]}" x2="${p[b][0]}" y2="${p[b][1]}"/>`).join("")}<circle cx="${p.head[0]}" cy="${p.head[1]}" r="8.5"/></svg>`;
}
let progAnim = 0;
function progBouger(ts) {
  const l = [...document.querySelectorAll("svg.pFig")].filter(s => s.getClientRects().length);
  if (!l.length || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    progAnim = 0;
    return;
  }
  l.forEach(s => {
    const A = ANIM[s.dataset.f],
      n = A.f.length,
      u = ((ts / 1000 / A.p) % 1) * n,
      i = Math.floor(u),
      k = (1 - Math.cos((u - i) * Math.PI)) / 2,
      a = A.f[i],
      b = A.f[(i + 1) % n];
    const pt = j => [a[j][0] + (b[j][0] - a[j][0]) * k, a[j][1] + (b[j][1] - a[j][1]) * k],
      li = s.querySelectorAll("line");
    BONES.forEach(([x, y], m) => {
      const c = pt(x),
        d = pt(y);
      li[m].setAttribute("x1", c[0]);
      li[m].setAttribute("y1", c[1]);
      li[m].setAttribute("x2", d[0]);
      li[m].setAttribute("y2", d[1]);
    });
    const h = pt("head"),
      c = s.querySelector("circle");
    c.setAttribute("cx", h[0]);
    c.setAttribute("cy", h[1]);
  });
  progAnim = requestAnimationFrame(progBouger);
}
function progAnimer() {
  if (!progAnim) progAnim = requestAnimationFrame(progBouger);
}
// L'anneau du logo, un segment par séance ; le point marque la prochaine étape
function progAnneau(p, fait, neuf) {
  const n = progEtapes(p).length,
    r = 88,
    g = 8.6,
    pas = 360 / n,
    pt = a => {
      const x = ((a - 90) * Math.PI) / 180;
      return (100 + r * Math.cos(x)).toFixed(2) + " " + (100 + r * Math.sin(x)).toFixed(2);
    };
  let s = "";
  for (let i = 0; i < n; i++) {
    if (i === fait && !neuf) {
      const [x, y] = pt((i + 0.5) * pas).split(" ");
      s += `<circle cx="${x}" cy="${y}" r="8"/>`;
      continue;
    }
    const lg = ((((pas - g) * Math.PI) / 180) * r + 1).toFixed(1),
      nv = neuf && i === fait - 1;
    s += `<path class="${i < fait ? "f" : ""}${nv ? " neuf" : ""}"${nv ? ` style="--d:${lg};stroke-dasharray:${lg}"` : ""} d="M${pt(i * pas + g / 2)}A${r} ${r} 0 0 1 ${pt((i + 1) * pas - g / 2)}"/>`;
  }
  return `<span class="pAnn" role="img" aria-label="${pluriel(Math.max(0, fait), "séance")} sur ${n}"><svg viewBox="0 0 200 200">${s}</svg>${progFig(p.f)}</span>`;
}

// ---------- Accueil ----------
// Deux onglets, un seul contenu à la fois : « Programme » ou « Séance libre ». Sans choix, le programme en cours passe devant.
let progMode = null;
const progModeLu = () => progMode || (PROG.id ? "prog" : "libre");
function progAccueil() {
  progNoter();
  const el = $("progAccueil"),
    vue = document.documentElement.dataset.vue || "choose",
    on = vue === "choose" && !$("vChoose").classList.contains("hidden") && !(lancee && !finished),
    prog = on && progModeLu() === "prog";
  $("modeBar").classList.toggle("hidden", !on);
  el.classList.toggle("hidden", !prog);
  document.documentElement.classList.toggle("modeProg", prog);
  $("modeBar")
    .querySelectorAll("button")
    .forEach(b => b.setAttribute("aria-pressed", (b.dataset.m === "prog") === prog));
  // « Ma séance » n'a rien à montrer sans programme en cours ou sans thème choisi
  $("tPlan").disabled = prog ? !PROG.id : !CHOISI && vue !== "timer" && vue !== "plan";
  if (!prog) return;
  const s = progProchaine();
  el.innerHTML = s
    ? `<div class="pCarte"><button class="pVoir" data-p="fiche" aria-label="Voir le programme ${s.p.nom}">${progAnneau(s.p, s.i)}<span><b>${s.p.nom}</b><small>Étape ${s.i + 1} sur ${progEtapes(s.p).length}</small><small>${THEMES[s.t].name}, ${s.min}&nbsp;min</small></span><i aria-hidden="true">›</i></button><button class="go glis" data-p="etape">Faire l'étape ${s.i + 1}</button></div><button class="pAutre" data-p="liste">Voir les autres programmes</button>`
    : `<p class="lbl">Choisis ton programme</p>${progCartes()}`;
  progAnimer();
}
// Passage d'un onglet à l'autre, au toucher ou en glissant : la page sort d'un côté, l'autre entre du côté opposé
const modeVues = () => ["progAccueil", "hTitle", "vChoose"].map($);
const modePlace = x => modeVues().forEach(v => (v.style.translate = x ? x + "px" : ""));
const modeCalme = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
function modeAnimer(de, a, ms) {
  return modeCalme()
    ? Promise.resolve()
    : Promise.all(
        modeVues().map(v =>
          v
            .animate(
              {
                translate: [de + "px", a + "px"],
                opacity: [1 - Math.min(1, Math.abs(de) / innerWidth), 1 - Math.min(1, Math.abs(a) / innerWidth)],
              },
              { duration: ms, easing: "cubic-bezier(.2,.7,.3,1)" },
            )
            .finished.catch(() => {}),
        ),
      );
}
let modeBouge = false;
async function modeAller(m, x = 0) {
  if (modeBouge || m === progModeLu()) return;
  const sens = m === "libre" ? -1 : 1,
    l = innerWidth;
  modeBouge = true;
  document.documentElement.classList.add("modeGlisse");
  if (x) await modeAnimer(x, sens * l, 130);
  progMode = m;
  modePlace(0);
  progAccueil();
  if (x) window.scrollTo(0, 0);
  await modeAnimer(-sens * l * (x ? 1 : 0.35), 0, 260);
  document.documentElement.classList.remove("modeGlisse");
  modeBouge = false;
}
$("modeBar").addEventListener("click", ev => {
  const b = ev.target.closest("button");
  if (b) modeAller(b.dataset.m);
});
(() => {
  let g = null;
  // Les bords restent au geste « retour » d'Android ; le volet du compte et les fenêtres ne glissent pas
  document.addEventListener(
    "touchstart",
    e => {
      const t = e.touches[0];
      g = null;
      if (
        e.touches.length > 1 ||
        modeBouge ||
        $("modeBar").classList.contains("hidden") ||
        t.clientX < 24 ||
        t.clientX > innerWidth - 24 ||
        e.target.closest("header,#volet,input,select,.glis,.sheetBg,.tPop,[role=dialog]")
      )
        return;
      g = { x: t.clientX, y: t.clientY, t: e.timeStamp, d: 0, pris: false };
    },
    { passive: true },
  );
  document.addEventListener(
    "touchmove",
    e => {
      if (!g) return;
      if (e.touches.length > 1) {
        lacher();
        return;
      }
      const t = e.touches[0],
        dx = t.clientX - g.x,
        dy = t.clientY - g.y;
      if (!g.pris) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 8) return;
        if (Math.abs(dx) < Math.abs(dy) * 1.3) {
          g = null;
          return;
        }
        g.pris = true;
        document.documentElement.classList.add("modeGlisse");
      }
      if (e.cancelable) e.preventDefault();
      // Vers un côté sans onglet, la page résiste
      g.d = (progModeLu() === "prog" ? dx < 0 : dx > 0) ? dx : dx * 0.18;
      g.brut = dx;
      modePlace(g.d);
    },
    { passive: false },
  );
  function lacher() {
    const d = g ? g.d : 0,
      pris = g && g.pris;
    g = null;
    if (!pris) return;
    modePlace(0);
    modeAnimer(d, 0, 220).then(() => {
      if (!modeBouge && !(g && g.pris)) document.documentElement.classList.remove("modeGlisse");
    });
  }
  document.addEventListener("touchend", e => {
    if (!g || !g.pris) {
      g = null;
      return;
    }
    const bon = progModeLu() === "prog" ? g.brut < 0 : g.brut > 0,
      v = Math.abs(g.brut) / Math.max(1, e.timeStamp - g.t);
    if (bon && (Math.abs(g.brut) > innerWidth * 0.28 || (Math.abs(g.brut) > 36 && v > 0.45))) {
      const d = g.d;
      g = null;
      modeAller(progModeLu() === "prog" ? "libre" : "prog", d);
    } else lacher();
  });
  document.addEventListener("touchcancel", lacher);
})();

// ---------- Choix et fiche ----------
let progVue = "liste",
  progVu = null,
  progOuv = -1;
function openProg(vue, id) {
  progVue = vue;
  if (id) progVu = id;
  progOuv = -1;
  progObjOuv = false;
  if (progBrouillon.id !== progVu || vue === "liste") progBrouillon = { id: null, obj: "monter", niv: "normal" };
  if (vue !== "trophees") progMode = "prog";
  if ($("volet").dataset.ouvert === "1") voletCompte(false);
  ["vChoose", "vTimer", "vPlan", "vStats", "vHist", "vPriv"].forEach(v => $(v).classList.add("hidden"));
  ["tChoose", "tPlan"].forEach(t => $(t).classList.remove("on"));
  document.documentElement.dataset.vue = "prog";
  $("vProg").classList.remove("hidden");
  majReprendre();
  progAccueil();
  progRendre();
}
function progRendre(garde) {
  $("vProg").innerHTML =
    progVue === "trophees" ? tropheesPage() : progVue === "fiche" && progDe(progVu) ? progFiche(progDe(progVu)) : progListe();
  progAnimer();
  if (!garde) window.scrollTo(0, 0);
}
const progJour = d => new Date(d).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
// Bouton retour en haut des pages (même dessin dans index.html)
const btnRetour = vers =>
  `<button class="retour" data-p="${vers}"><span aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M19 12H5M11 6l-6 6 6 6"/></svg></span>Retour</button>`;
const progListe = () => `${btnRetour("accueil")}<h2 class="pTitre">Choisis ton programme</h2>${progCartes()}`;
// Une affiche par programme : sa couleur (.pc-<id> dans index.html), sa figurine, et une marche par séance,
// plus haute quand la séance dure plus longtemps. Les marches déjà faites sont pleines.
function progCartes() {
  return PROGRAMMES.map(p => {
    const [a, b] = progBornes(p),
      L = progPlan(p),
      n = L.length,
      f = PROG.finis.find(x => x.id === p.id),
      act = p.id === PROG.id,
      fait = act ? PROG.fait.length : f ? n : 0;
    return (
      `<button class="pProg pc-${p.id}" data-id="${p.id}"><span class="pTxt"><b>${p.nom}</b><small>${p.desc}</small></span>${progFig(p.f)}` +
      `<span class="pMarches" aria-hidden="true">${L.map((s, i) => `<i${i < fait ? ' class="f"' : ""} style="height:${Math.round(35 + 65 * (b > a ? (s.min - a) / (b - a) : 1))}%"></i>`).join("")}</span>` +
      `<span class="pMeta"><em>${act ? `En cours, ${fait} sur ${n}` : `${n} séances`}</em><em>${a} à ${b}&nbsp;min</em>${f && !act ? `<em class="ok">✓ Terminé le ${new Date(f.date).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}</em>` : ""}</span></button>`
    );
  }).join("");
}
// Repères du programme : de la variante de la première semaine à celle de la dernière
function progEcarts(p, [de, a] = [progPal(p)[0], progPal(p).pop()]) {
  const ids = [...new Set(Object.values(p.reperes || {}).flatMap(o => Object.values(o)))];
  const nom = (r, n) => {
    const k = progRepere(r, n);
    return k ? EX[k].name : "";
  };
  return ids.map(r => [REPERES[r].nom, nom(r, de), nom(r, a)]).filter(x => x[1]);
}
function progReperes(p) {
  const l = progEcarts(p);
  return l.length
    ? `<h3 class="pH3">${l.some(x => x[1] !== x[2]) ? "Tes repères, de plus en plus durs" : "Tes exercices repères"}</h3><dl class="pRep">${l.map(([t, a, b]) => `<div><dt>${t}</dt><dd>${a}${a !== b ? `<i aria-label="puis">→</i>${b}` : ""}</dd></div>`).join("")}</dl>`
    : "";
}
// Choix de l'objectif et du niveau : avant de lancer, ou replié sous l'étape du jour quand le programme est en cours
function progObjectif(p) {
  const act = PROG.id === p.id,
    { obj, niv } = progReglage(p);
  const corps = `<div class="pObj" role="group" aria-label="Objectif">${Object.keys(PROG_OBJ)
    .map(
      k =>
        `<button data-obj="${k}" aria-pressed="${k === obj}"><span class="pMini" aria-hidden="true">${[30, 45, 60, 80, 100].map(x => `<i style="height:${k === "stable" ? 62 : x}%"></i>`).join("")}</span><b>${PROG_OBJ[k]}</b><small>${k === "stable" ? "Le même effort du début à la fin" : "Un peu plus dur chaque semaine"}</small></button>`,
    )
    .join("")}</div>
    <p class="pNivT">${obj === "stable" ? "Ton niveau" : "Niveau de départ"}</p><div class="pNiv" role="group" aria-label="Niveau">${Object.keys(
      PROG_DECAL,
    )
      .map(k => `<button data-niv="${k}" aria-pressed="${k === niv}">${LEVELS[k].name}</button>`)
      .join("")}</div>`;
  return act
    ? `<details class="pChange"${progObjOuv ? " open" : ""}><summary><span><b>${PROG_OBJ[obj]}</b>Niveau ${LEVELS[niv].name.toLowerCase()}</span><em>Changer</em></summary>${corps}<p class="pCap">Change les étapes qui restent. Celles déjà faites sont gardées.</p></details>`
    : `<h3 class="pH3">Ton objectif</h3>${corps}`;
}
let progObjOuv = false;
function progRegler(d) {
  const p = progDe(progVu);
  if (!p) return;
  const { obj, niv } = progReglage(p),
    r = { obj: d.obj || obj, niv: d.niv || niv };
  if (PROG.id === p.id) {
    progObjOuv = true;
    Object.assign(PROG, r);
    progSauver();
  } else progBrouillon = { id: p.id, ...r };
  progRendre(true);
  const b = $("vProg").querySelector(d.obj ? `[data-obj="${d.obj}"]` : `[data-niv="${d.niv}"]`);
  if (b) b.focus({ preventScroll: true });
}
function progFiche(p) {
  const E = progEtapes(p),
    P = progPlan(p),
    act = PROG.id === p.id,
    f = act ? PROG.fait.length : -1,
    [a, b] = progBornes(p),
    dense = p.pal.length > 5;
  let h = `${btnRetour(act ? "accueil" : "liste")}<div class="pHero">${progAnneau(p, f)}</div><h2 class="pTitre"><span>${p.nom}</span></h2>
    <p class="pSous">${act ? (f ? `${pluriel(f, "séance")} faite${f > 1 ? "s" : ""}, encore ${E.length - f}.` : "C'est lancé. Ta première séance t'attend.") : p.desc}</p>`;
  if (act) {
    const s = progProchaine(),
      ecart = s.n - E[f].n;
    h += `<div class="pNow"><h3>Étape ${f + 1} : ${THEMES[s.t].name}</h3><p>${s.min} min. ${progDetail(s.t, s.n)}.</p>${ecart ? `<p class="pAdj">${ecart < 0 ? "Allégée" : "Renforcée"} d'après ton dernier bilan</p>` : ""}<p>${progExos(s)}</p><button class="go glis" data-p="etape">Commencer</button><p class="prudence">${PRUDENCE}</p></div>`;
    if (!RAP.actif)
      h += `<div class="pRap"><span><b>Un petit rappel ?</b>${p.sem.length === 2 ? "Mardi et vendredi" : "Lundi, mercredi, vendredi"} à ${rapHH(RAP.min)}</span><button data-p="rappel">Activer</button></div>`;
    h += progObjectif(p);
  } else
    h += `<div class="pChif"><div><b>${E.length}</b><span>séances</span></div><div><b>${p.pal.length}</b><span>semaines</span></div><div><b>${a} à ${b}</b><span>minutes</span></div></div>${progObjectif(p)}<p class="prudence">${PRUDENCE}</p>`;
  h += `<h3 class="pH3">${progReglage(p).obj === "stable" ? "L'effort reste le même" : "L'effort monte doucement"}</h3><div class="pHaut${dense ? " dense" : ""}" aria-hidden="true">${p.pal
    .map(
      (n, s) =>
        `<div><span>${p.sem
          .map((t, j) => {
            const i = s * p.sem.length + j;
            return `<i class="${act && i < f ? "f" : act && i === f ? "c" : ""}" style="height:${Math.round((P[i].min / b) * 100)}%"></i>`;
          })
          .join("")}</span><small>${dense ? "S" : "Sem. "}${s + 1}</small></div>`,
    )
    .join(
      "",
    )}</div><p class="pCap">Une barre par séance, plus haute quand elle dure plus longtemps.</p>${progReperes(p)}<h3 class="pH3">Les ${E.length} étapes</h3>`;
  h += E.map((e, i) => {
    const ok = act && i < f,
      o = progOuv === i;
    return (
      (i % p.sem.length ? "" : `<p class="pSem">Semaine ${e.s + 1}</p>`) +
      `<div class="pEt${ok ? " ok" : ""}"><button data-o="${i}" aria-expanded="${o}"><i>${ok ? "✓" : i + 1}</i><span><b>${THEMES[e.t].name}</b><small>${ok ? "Faite " + progJour(PROG.fait[i]) : act && i === f ? "C'est la prochaine" : P[i].min + " min"}</small></span><em aria-hidden="true">›</em></button>${o ? `<p>${progDetail(e.t, P[i].n)}.<br>${progExos(P[i])}</p>` : ""}</div>`
    );
  }).join("");
  return (
    h +
    (act
      ? `<button class="pStop" data-p="stop">Arrêter ce programme</button>`
      : `<div class="pBas"><button class="go" data-p="lancer">Lancer le programme</button></div>`)
  );
}
function progDemander(titre, texte, oui, fait) {
  const fond = document.createElement("div");
  fond.className = "sheetBg";
  fond.innerHTML = `<div class="sheet stopSheet" role="dialog" aria-label="${titre}"><h3>${titre}</h3><p>${texte}</p><div class="stopCh"><button data-s="garder">${oui}</button><button data-s="continuer">Annuler</button></div></div>`;
  fond.onclick = ev => {
    const b = ev.target.closest("[data-s]");
    if (ev.target !== fond && !b) return;
    fond.classList.remove("open");
    setTimeout(() => fond.remove(), 250);
    if (b && b.dataset.s === "garder") fait();
  };
  document.body.appendChild(fond);
  requestAnimationFrame(() => fond.classList.add("open"));
}
function progLancer(id) {
  const go = () => {
    const { obj, niv } = progReglage(progDe(id));
    PROG = { ...PROG, id, obj, niv, pals: [], fait: [], dur: [], adj: 0 };
    progSauver();
    openProg("fiche", id);
  };
  const p = progDe(PROG.id);
  if (p && p.id !== id)
    progDemander(
      "Changer de programme ?",
      `Un seul programme à la fois. ${p.nom} s'arrêtera à l'étape ${PROG.fait.length + 1}. Tes séances enregistrées restent dans l'historique.`,
      "Changer de programme",
      go,
    );
  else go();
}
async function progRappel() {
  const p = progDe(PROG.id);
  if (!p) return;
  if (!(await rapActiver())) {
    showToast($("rapEtat").textContent);
    return;
  }
  RAP.jours = p.sem.length === 2 ? [2, 5] : [1, 3, 5];
  RAP.actif = true;
  rapSauver();
  progRendre(true);
  showToast("Rappels activés. Pour les régler : Compte, Mon planning.");
}
const PROG_ACTIONS = {
  accueil: () => show("choose"),
  libre: () => {
    progMode = "libre";
    show("choose");
  },
  // Sans programme en cours, la liste est l'accueil lui-même
  liste: () => {
    if (PROG.id) openProg("liste");
    else {
      progMode = "prog";
      show("choose");
    }
  },
  fiche: () => openProg("fiche", PROG.id),
  etape: progLancerEtape,
  lancer: () => progLancer(progVu),
  rappel: progRappel,
  stats: () => openStats(),
  trophees: () => openProg("trophees"),
  stop: () =>
    progDemander(
      "Arrêter ce programme ?",
      "Tes séances enregistrées restent dans l'historique. Pour le reprendre, il faudra repartir de l'étape 1.",
      "Arrêter le programme",
      () => {
        PROG = { ...PROG, id: null, pals: [], fait: [], dur: [], adj: 0 };
        progSauver();
        show("choose");
      },
    ),
};
function progClic(ev) {
  const b = ev.target.closest("button");
  if (!b) return;
  const d = b.dataset;
  if (d.id) openProg("fiche", d.id);
  else if (d.obj || d.niv) progRegler(d);
  else if (d.t) tropheesDetail(d.t);
  else if (d.carte) partagerProgramme(d.carte);
  else if (d.o) {
    progOuv = progOuv === +d.o ? -1 : +d.o;
    progRendre(true);
  } else if (PROG_ACTIONS[d.p]) PROG_ACTIONS[d.p]();
}
["progAccueil", "vProg", "finProg", "finSuite", "troLien"].forEach(id => $(id).addEventListener("click", progClic));

// ---------- Écran de fin ----------
function progFinRendre() {
  const el = $("finProg"),
    F = progFin;
  el.classList.toggle("hidden", !F);
  $("doneBox").classList.toggle("progFini", !!(F && F.fini));
  if (!F) return;
  el.classList.toggle("fini", !!F.fini);
  if (F.fini) {
    el.innerHTML = tropheesFiniHtml(F);
    F.neuf = F.neuf && !F.vu;
    F.vu = true;
    progAnimer();
    return;
  }
  const f = F.rate ? F.i : F.i + 1,
    reste = F.nb - f;
  let t;
  if (F.rate) t = `<b>${F.p.nom}</b><p>L'étape ${F.i + 1} n'est pas validée : elle t'attend pour la prochaine fois.</p>`;
  else {
    const e = progEtapes(F.p)[f];
    t = `<b>${F.p.nom}</b><p>Étape ${f} faite, encore ${pluriel(reste, "séance")}. Ensuite : ${THEMES[e.t].name}.</p>`;
  }
  el.innerHTML = progAnneau(F.p, f, F.neuf) + `<div>${t}${F.mot ? `<p class="pAdj" role="status">${F.mot}</p>` : ""}</div>`;
  F.neuf = F.neuf && !F.vu;
  F.vu = true;
  progAnimer();
}
