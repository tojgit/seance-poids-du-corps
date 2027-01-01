// Thèmes et niveaux — découpé depuis index.html (ordre de chargement : voir index.html)
// ================= THÈMES & NIVEAUX =================
// Chaque thème = des "créneaux" (types de mouvement). À chaque tirage, un exercice est pioché par créneau
// parmi ceux faisables avec le matériel coché.
const THEMES = {
  full: {
    name: "Full body",
    desc: "Tout le corps, équilibré",
    slots: [
      ["squat", "squatSumo", "soulevePDT", "gobletSquat", "thruster"],
      ["pompes", "pompesDiamant", "pompesLarges", "upDown", "floorPress", "dips", "pressKb"],
      ["fentes", "fentesArriere", "fentesMarchees", "fentesLat", "fentesHalteres", "bulgare", "stepUp"],
      ["pont", "pontUneJambe", "hipThrust", "swing", "sdtKb"],
      ["superman", "tirageSol", "angesSol", "rowingKb", "rowingHaltere", "tirageElastique", "tractions", "rowingInverse"],
      ["mountain", "burpees", "jacks", "inchworm", "corde", "skaters", "boxe", "talonsFesses"],
      ["crunch", "planche", "ours", "deadBug", "hollow", "planteLat", "velo", "russianTwist"],
    ],
    cool: [["stQuad", "stIschio"], ["stFessier", "stIschio"], ["stPec", "stEpaule"], ["stDos"]],
  },
  haut: {
    name: "Haut du corps",
    desc: "Pecs, épaules, bras, dos",
    slots: [
      ["pompes", "pompesLarges", "pompesPieds", "pompesRotation", "upDown", "floorPress"],
      ["superman", "tirageSol", "angesSol", "rowingKb", "rowingHaltere", "tirageElastique", "tractions", "rowingInverse"],
      ["pike", "planchePike", "pompesHindou", "pressKb", "developpeEpaules", "extTriceps", "elevLat", "pullApart"],
      ["pompesDiamant", "sphinx", "dips", "dipsSol"],
      [
        "superY",
        "superman",
        "tirageSol",
        "angesSol",
        "rowingKb",
        "rowingHaltere",
        "tirageElastique",
        "tractions",
        "rowingInverse",
        "pullApart",
      ],
      ["taps", "inchworm", "ours", "curl", "curlMarteau", "curlElastique"],
      ["planche", "planteLat", "planchePlusBras", "planchePike", "ours", "hollow", "taps"],
    ],
    cool: [["stPec"], ["stEpaule"], ["stDos"], ["stIschio", "stQuad"]],
  },
  bas: {
    name: "Bas du corps",
    desc: "Cuisses, fessiers, mollets",
    slots: [
      ["squat", "squatDemi", "squatSumo", "soulevePDT", "gobletSquat"],
      ["fentes", "fentesArriere", "fentesMarchees", "fentesHalteres", "bulgare"],
      ["pont", "pontUneJambe", "hipThrust", "swing", "sdtKb"],
      ["fentesLat", "marcheLat", "stepUp", "fentesArriere"],
      ["chaise", "mollets"],
      ["squatSaute", "fentesSautees", "skaters", "swing"],
    ],
    cool: [["stQuad"], ["stIschio"], ["stFessier"], ["stDos"]],
  },
  abdos: {
    name: "Abdos & gainage",
    desc: "Sangle abdominale, lombaires",
    slots: [
      ["crunch", "velo", "russianTwist"],
      ["planche", "hollow", "upDown", "planchePike"],
      ["planteLat", "russianTwist", "velo"],
      ["releves", "genouxSuspendu", "deadBug"],
      ["superman", "superY", "angesSol", "pont"],
      ["mountain", "plancheJacks", "inchworm", "upDown"],
      ["hollow", "deadBug", "crunch", "planche"],
    ],
    cool: [["stDos"], ["stIschio"], ["stFessier", "stPec"], ["stQuad"]],
  },
  stretch: {
    name: "Étirements & gainage doux",
    desc: "Mobilité et souplesse",
    flow: true,
    warm: [["bras"], ["hanches"], ["inclinaisonLat"]],
    slots: [
      ["chatVache"],
      ["birdDog"],
      ["chienTeteBas"],
      ["fenteBasse"],
      ["planche", "upDown"],
      ["pigeon", "stFessier"],
      ["planteLat"],
      ["cobra"],
      ["deadBug", "hollow", "pont"],
      ["torsion"],
      ["squatProfond", "papillon"],
      ["aiguille", "stEpaule"],
      ["superman", "birdDog", "pontUneJambe"],
      ["stIschio", "papillon"],
    ],
    cool: [["stDos"], ["respiration"]],
  },
  pilates: {
    name: "Pilates",
    desc: "Lent, centré sur le souffle",
    flow: true,
    souffle: true,
    // Tenue des positions par niveau : une séance dure environ 15 min (doux) à 30 min (intense)
    hold: { doux: 35, normal: 75, intense: 100 },
    // On commence par apprendre la respiration latérale et placer le bassin
    warm: [["respLaterale"], ["basculeBassin"], ["chatVache"]],
    // Ordre inspiré de la séquence classique du tapis : abdominaux, enroulements, série des jambes,
    // étirements de la colonne, extensions sur le ventre, travail latéral, puis gainage
    slots: [
      ["cent"],
      ["roule", "chestLift"],
      ["cercleJambe"],
      ["rouleBalle", "toeTaps"],
      ["etirementJambe"],
      ["etirementDouble", "deadBug"],
      ["ciseaux", "crissCross"],
      ["spineStretch"],
      ["scie", "spineTwist"],
      ["cygnePrep", "cobra"],
      ["battementJambe", "natation"],
      ["enroulementBassin", "pontUneJambe"],
      ["sideKick", "jambeLat", "coquillage"],
      ["teaser", "hollow"],
      ["legPullFront", "planche", "planteLat"],
      ["natation", "birdDog", "superman"],
    ],
    cool: [["sirene"], ["stDos"], ["respiration"]],
    // La séance se termine toujours par quelques respirations allongées
    fin: ["respiration"],
  },
  cardio: {
    name: "Cardio",
    desc: "Ça monte dans les tours",
    slots: [
      ["jacks", "boxe", "talonsFesses", "corde", "talons"],
      ["squatSaute", "fentesSautees", "swing", "thruster"],
      ["mountain", "plancheJacks", "upDown", "inchworm"],
      ["talons", "talonsFesses", "boxe", "skaters", "stepUp", "corde"],
      ["burpees", "demiBurpees", "thruster", "squatSaute"],
      ["skaters", "jacks", "plancheJacks", "fentesSautees", "mountain"],
    ],
    cool: [["stQuad"], ["stIschio"], ["stFessier", "stPec"], ["stDos"]],
  },
};
const LEVELS = {
  doux: { name: "Doux", desc: "Reprise ou petite forme", work: 30, rest: 30, rounds: 2, rr: 60, f: 1, rec: "easy" },
  normal: { name: "Normal", desc: "La séance classique", work: 40, rest: 20, rounds: 3, rr: 90, f: 2, rec: null },
  intense: { name: "Intense", desc: "Grosse motivation", work: 45, rest: 15, rounds: 4, rr: 60, f: 3, rec: "hard" },
};
const FLOW = { doux: { hold: 45 }, normal: { hold: 60 }, intense: { hold: 75 } };
const EQUIP = {
  chair: "Chaise / banc",
  kb: "Kettlebell",
  db: "Haltères",
  band: "Élastique",
  bar: "Barre de traction",
  rope: "Corde à sauter",
};
const EQSHORT = { chair: "chaise", kb: "KB", db: "haltères", band: "élastique", bar: "barre", rope: "corde" };
const WARM_SLOTS = [["talons", "jacks", "corde"], ["jacks", "talons", "corde"], ["bras"], ["hanches"], ["squatLent", "inchworm"]];

// Étirements de fin de séance : chacun peut couvrir plusieurs zones (ex. « Chien tête en bas » = dos, épaules, mollets, cuisses).
const ETIRE_ZONES = {
  stPec: ["Pectoraux"],
  stEpaule: ["Épaules"],
  stTriceps: ["Bras"],
  stBiceps: ["Bras"],
  stDos: ["Dos"],
  stDorsaux: ["Dos"],
  stAbdos: ["Abdos"],
  chatVache: ["Dos", "Abdos"],
  torsion: ["Abdos", "Dos"],
  sirene: ["Abdos", "Dos"],
  aiguille: ["Dos", "Épaules", "Abdos"],
  chienTeteBas: ["Dos", "Épaules", "Mollets", "Cuisses"],
  stFessier: ["Fessiers"],
  pigeon: ["Fessiers", "Cuisses"],
  fenteBasse: ["Cuisses", "Fessiers"],
  stQuad: ["Cuisses"],
  stIschio: ["Cuisses"],
  papillon: ["Cuisses"],
  stMollets: ["Mollets"],
};
// Quota d'étirements par zone : les grands groupes (cuisses) peuvent en avoir deux
const ETIRE_QUOTA = { Cuisses: 2 };
// Durée maximale de la fin de séance (en secondes) : on ne dépasse pas 4 minutes
const ETIRE_MAX_S = 240;

// Source de hasard : remplacée le temps de préparer un programme, pour qu'il reste le même d'une ouverture à l'autre
let hasard = Math.random;

// Choisit les étirements qui couvrent le plus de zones travaillées, en priorisant ceux qui en couvrent plusieurs
function choisirEtirements(circuit, ex = EXCL, eq = {}) {
  const exclues = new Set(["Cardio", "Mobilité & étirements", "Autre"]);
  const quota = {};
  circuit.map(zoneOf).forEach(z => {
    if (!exclues.has(z)) quota[z] = ETIRE_QUOTA[z] || 1;
  });
  const cands = Object.keys(ETIRE_ZONES).filter(k => EX[k] && !ex.has(k) && (!EX[k].eq || eq[EX[k].eq]));
  const choisis = [];
  let temps = 0;
  for (;;) {
    let best = null,
      bestN = 0;
    cands.forEach(k => {
      if (choisis.includes(k)) return;
      const n = ETIRE_ZONES[k].filter(z => quota[z] > 0).length;
      if (n > bestN || (n === bestN && n > 0 && hasard() < 0.5)) {
        best = k;
        bestN = n;
      }
    });
    if (!best) break;
    const d = EX[best].cd || 30;
    if (temps + d > ETIRE_MAX_S) break;
    choisis.push(best);
    temps += d;
    ETIRE_ZONES[best].forEach(z => {
      if (quota[z] > 0) quota[z]--;
    });
  }
  return choisis;
}

// Tirage pondéré : le matériel coché est favorisé, les exercices de la séance précédente un peu moins probables
function pick(cands, used, eq, recent, ex = EXCL) {
  const ok = cands.filter(k => EX[k] && !used.has(k) && !ex.has(k) && (!EX[k].eq || eq[EX[k].eq]));
  if (!ok.length) return null;
  const w = ok.map(k => (EX[k].eq ? 2.2 : 1) * (recent.has(k) ? 0.35 : 1));
  let r = hasard() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < ok.length; i++) {
    r -= w[i];
    if (r <= 0) return ok[i];
  }
  return ok[ok.length - 1];
}
// « choix » (programmes) : choisit l'exercice d'un créneau à la place du tirage au sort
function draw(th, eq, recent, ex = EXCL, choix = null) {
  recent = recent || new Set();
  const used = new Set(),
    circuit = [],
    warm = [],
    cool = [];
  THEMES[th].slots.forEach((s, i) => {
    const k = choix ? choix(s, i, used) : pick(s, used, eq, recent, ex);
    if (k) {
      used.add(k);
      circuit.push(k);
    }
  });
  const wu = new Set();
  (THEMES[th].warm || WARM_SLOTS).forEach(s => {
    const k = pick(s, wu, eq, new Set(), ex);
    if (k) {
      wu.add(k);
      warm.push(k);
    }
  });
  const cu = new Set();
  choisirEtirements(circuit, ex, eq).forEach(k => {
    cu.add(k);
    cool.push(k);
  });
  if (!cool.length)
    THEMES[th].cool.forEach(s => {
      const k = pick(s, cu, eq, new Set(), ex);
      if (k) {
        cu.add(k);
        cool.push(k);
      }
    });
  (THEMES[th].fin || []).forEach(k => {
    if (EX[k] && !ex.has(k) && !cu.has(k)) {
      cu.add(k);
      cool.push(k);
    }
  });
  let warn = false;
  if (!circuit.length) {
    circuit.push("pompes");
    warn = true;
  }
  if (!warm.length) {
    warm.push("jacks");
    warn = true;
  }
  if (!cool.length) {
    cool.push("stQuad");
    warn = true;
  }
  return { circuit, warm, cool, flow: !!THEMES[th].flow, holds: THEMES[th].hold || null, souffle: !!THEMES[th].souffle, warn };
}
// Rythme d'une séance : celui de l'étape de programme (d.regle, voir programmes.js), sinon celui du niveau
const regleDe = (d, lv) => (d && d.regle ? { ...LEVELS[lv], ...d.regle } : LEVELS[lv]);
function build(d, lv) {
  if (d.defi) return defiSteps(d.defi);
  const L = regleDe(d, lv),
    c = d.circuit,
    st = [];
  st.push({ type: "prep", dur: 10, ex: d.warm[0], label: "Prépare-toi" });
  d.warm.forEach(k => st.push({ type: "warm", dur: 60, ex: k, label: "Échauffement" }));
  if (d.flow) {
    const F = { hold: d.tenue || (d.holds && d.holds[lv]) || FLOW[lv].hold };
    c.forEach(k => {
      st.push({ type: "rest", dur: 10, ex: k, label: "Mise en place" });
      st.push({ type: "flow", dur: F.hold, ex: k, label: "Position" });
    });
    st.push({ type: "rest", dur: 10, ex: d.cool[0], label: "Place aux étirements" });
    d.cool.forEach(k => st.push({ type: "stretch", dur: EX[k].cd || 30, ex: k, label: "Retour au calme" }));
    return st;
  }
  for (let r = 1; r <= L.rounds; r++) {
    c.forEach((k, i) => {
      if (r === 1 && i === 0) st.push({ type: "rest", dur: 20, ex: k, label: "Transition", round: r });
      st.push({ type: "work", dur: L.work, ex: k, label: "Effort", round: r });
      if (i < c.length - 1) st.push({ type: "rest", dur: L.rest, ex: c[i + 1], label: "Récup", round: r });
    });
    if (r < L.rounds) st.push({ type: "rest", dur: L.rr, ex: c[0], label: "Pause entre tours", round: r });
  }
  st.push({ type: "rest", dur: 20, ex: d.cool[0], label: "Place aux étirements" });
  d.cool.forEach(k => st.push({ type: "stretch", dur: EX[k].cd || 30, ex: k, label: "Retour au calme" }));
  return st;
}
// Changement de côté : 3 s de temps mort à mi-parcours pour se replacer (le chrono de l'exercice s'arrête)
const PAUSE_COTE = 3;
const aCotes = s => !!(s && EX[s.ex] && EX[s.ex].sides && s.type !== "rest" && s.type !== "prep");
const durTotale = s => s.dur + (aCotes(s) ? PAUSE_COTE : 0);
const totalOf = st => st.reduce((a, s) => a + durTotale(s), 0);
