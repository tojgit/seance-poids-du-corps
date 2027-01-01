// Trophées et carte de fin de programme (1.24.0)
// Chaque trophée correspond à une étape précise, calculée depuis l'historique et les programmes finis.
// TRO garde les trophées gagnés {id:date} : supprimer une séance ou faire une pause n'en retire aucun.
const TRO_FAMILLES = ["Programmes", "Séances", "Régularité", "Curiosité"];
const TRO_SEANCES = [5, 15, 30, 50, 100, 200],
  TRO_SEMAINES = [2, 4, 8, 12, 26, 52],
  TRO_DOUX = 10;
function troLire(d) {
  const o = {};
  if (d && typeof d === "object")
    Object.keys(d).forEach(k => {
      if (typeof d[k] === "string") o[k] = d[k];
    });
  return o;
}
let TRO = {};
try {
  TRO = troLire(JSON.parse(localStorage.getItem("pdc-tro") || "null"));
} catch (e) {
  logErr("stockage", e);
}
function troSauver() {
  try {
    localStorage.setItem("pdc-tro", JSON.stringify(TRO));
  } catch (e) {
    logErr("stockage", e);
  }
}
// Trophées reçus du compte : on garde tous ceux des deux côtés, avec la date la plus ancienne
function tropheesFusion(d) {
  const r = troLire(d);
  Object.keys(r).forEach(k => {
    if (!TRO[k] || r[k] < TRO[k]) TRO[k] = r[k];
  });
  troSauver();
}

// ---------- Calcul ----------
// Parcourt l'historique dans l'ordre : compteurs actuels et date à laquelle chaque étape a été atteinte
function troBilan() {
  const l = histLocal()
      .filter(e => e.date)
      .sort((a, b) => a.date.localeCompare(b.date)),
    dates = {},
    themes = new Set(),
    B = { seances: l.length, semaines: 0, doux: 0, themes: 0, dates };
  const note = (id, d) => {
    if (!dates[id]) dates[id] = d;
  };
  let sem = null,
    suite = 0;
  l.forEach((e, i) => {
    if (TRO_SEANCES.includes(i + 1)) note("s" + (i + 1), e.date);
    const w = weekStart(e.date);
    if (!sem || w.getTime() !== sem.getTime()) {
      const attendue = sem && new Date(sem);
      if (attendue) attendue.setDate(attendue.getDate() + 7);
      suite = attendue && attendue.getTime() === w.getTime() ? suite + 1 : 1;
      sem = w;
      if (TRO_SEMAINES.includes(suite)) note("r" + suite, e.date);
    }
    if (THEMES[e.theme]) {
      themes.add(e.theme);
      if (themes.size === Object.keys(THEMES).length) note("c1", e.date);
    }
    if (calme(e.theme) && ++B.doux === TRO_DOUX) note("c2", e.date);
  });
  B.themes = themes.size;
  // Semaines d'affilée en cours : la série tient encore si la dernière séance date de cette semaine ou de la précédente
  if (sem) {
    const lim = weekStart(Date.now());
    lim.setDate(lim.getDate() - 7);
    if (sem >= lim) B.semaines = suite;
  }
  PROG.finis.forEach(f => note(f.id, f.date));
  if (PROG.finis.length >= PROGRAMMES.length)
    note(
      "c3",
      PROG.finis
        .map(f => f.date)
        .sort()
        .pop(),
    );
  return B;
}
// Enregistre les étapes atteintes et renvoie les trophées gagnés depuis le dernier appel
function tropheesMaj() {
  const d = troBilan().dates,
    neufs = Object.keys(d).filter(k => !TRO[k]);
  if (neufs.length) {
    neufs.forEach(k => (TRO[k] = d[k]));
    troSauver();
    cloudSave();
  }
  return neufs;
}
// Liste complète : « but » dit l'étape à atteindre, « gagne » l'étape atteinte
function trophees() {
  const B = troBilan(),
    L = [];
  PROGRAMMES.forEach(p => {
    const nb = progEtapes(p).length,
      enCours = PROG.id === p.id;
    L.push({
      fam: 0,
      id: p.id,
      nom: p.nom,
      p,
      sur: nb,
      fait: enCours ? PROG.fait.length : 0,
      unite: "étape",
      but: `Faire les ${nb} étapes du programme`,
      gagne: `Les ${nb} étapes du programme sont faites`,
      court: `${nb} étapes`,
    });
  });
  TRO_SEANCES.forEach(x =>
    L.push({
      fam: 1,
      id: "s" + x,
      num: x,
      nom: `${x} séances`,
      sur: x,
      fait: B.seances,
      unite: "séance",
      but: `Enregistrer ${x} séances, libres ou de programme`,
      gagne: `${x} séances enregistrées`,
      court: `${x} séances`,
    }),
  );
  TRO_SEMAINES.forEach(x =>
    L.push({
      fam: 2,
      id: "r" + x,
      sem: x,
      nom: x === 52 ? "Un an" : x === 26 ? "Six mois" : `${x} semaines`,
      sur: x,
      fait: B.semaines,
      unite: "semaine",
      but: `Faire au moins une séance par semaine, ${x} semaines d'affilée`,
      gagne: `Au moins une séance par semaine, ${x} semaines d'affilée`,
      court: x > 12 ? `${x} semaines d'affilée` : "d'affilée",
    }),
  );
  const nt = Object.keys(THEMES).length,
    np = PROGRAMMES.length;
  L.push(
    {
      fam: 3,
      id: "c1",
      forme: "points",
      nom: "Touche-à-tout",
      sur: nt,
      fait: B.themes,
      unite: "thème",
      but: `Faire une séance dans chacun des ${nt} thèmes`,
      gagne: `Une séance faite dans chacun des ${nt} thèmes`,
      court: `${nt} thèmes essayés`,
    },
    {
      fam: 3,
      id: "c2",
      forme: "ondes",
      nom: "Tout en douceur",
      sur: TRO_DOUX,
      fait: B.doux,
      unite: "séance",
      but: `Faire ${TRO_DOUX} séances d'étirements ou de Pilates`,
      gagne: `${TRO_DOUX} séances d'étirements ou de Pilates`,
      court: `${TRO_DOUX} étirements ou Pilates`,
    },
    {
      fam: 3,
      id: "c3",
      forme: "anneaux",
      nom: "La couronne",
      sur: np,
      fait: PROG.finis.length,
      unite: "programme",
      but: `Finir les ${np} programmes`,
      gagne: `Les ${np} programmes sont finis`,
      court: `${np} programmes finis`,
    },
  );
  L.forEach(t => {
    t.ok = !!TRO[t.id];
    t.date = TRO[t.id];
  });
  return L;
}
// Le plus proche : celui dont la plus grande part est déjà faite
const tropheeProchain = () =>
  trophees()
    .filter(t => !t.ok && (t.fam || t.fait) && t.fait < t.sur)
    .sort((a, b) => b.fait / b.sur - a.fait / a.sur)[0] || null;
const troReste = t => `Encore ${pluriel(t.sur - t.fait, t.unite)}${t.fam === 2 ? " d'affilée" : ""}`;
const troBarre = t => `<span class="tBar"><i style="width:${Math.round((t.fait / t.sur) * 100)}%"></i></span>`;

// ---------- Dessins : des trophées en tubes de néon (d'après la photo choisie par Thomas) ----------
// Programmes : coupe ; séances : étoile ; régularité : flamme et lauriers ; curiosité : boussole, lotus, couronne.
// Couleurs [bord du tube, tube, reflet, halo] dans index.html (--n-…), une série par thème : sur fond clair, les tubes
// sont plus soutenus et le blanc devient encre. Un trophée à gagner est une enseigne éteinte.
const NEON = Object.fromEntries(
  ["rose", "jaune", "cyan", "blanc", "vert", "violet", "eteint"].map(n => [n, [0, 1, 2, 3].map(i => `var(--n-${n}-${i})`)]),
);
// Chiffres en un seul trait, comme un tube plié, dans une case de 16 sur 28
const NEON_CHIFFRES = {
  0: "M8 0C2 0 0 5 0 14S2 28 8 28 16 23 16 14 14 0 8 0Z",
  1: "M3 5L10 0V28",
  2: "M1 7C1 2 4 0 8 0S15 3 15 8C15 15 4 19 1 28H16",
  3: "M1 4C4 -1 15 -1 15 7C15 12 11 13 7 13C12 13 16 15 16 20.5C16 30 3 30 0 23",
  4: "M12 28V0L0 20H16",
  5: "M15 0H3L1 12C6 8 16 10 16 19C16 30 3 30 0 23",
  6: "M13 0C4 4 0 12 0 19C0 25 3 28 8 28S16 24 16 19 13 11 8 11 1 14 0 19",
  8: "M8 13C3 13 1 10 1 6.5S4 0 8 0 15 3 15 6.5 13 13 8 13C3 13 0 16 0 20.5S3 28 8 28 16 25 16 20.5 13 13 8 13Z",
};
document.body.insertAdjacentHTML(
  "beforeend",
  `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><filter id="tHalo" filterUnits="userSpaceOnUse" x="-30" y="-30" width="260" height="290"><feGaussianBlur stdDeviation="8"/></filter></defs></svg>`,
);
const troPt = (r, a, cx, cy) => {
  const x = ((a - 90) * Math.PI) / 180;
  return [+(cx + r * Math.cos(x)).toFixed(1), +(cy + r * Math.sin(x)).toFixed(1)];
};
const troEtoile = (cx, cy, R, r, n) => {
  let s = "";
  for (let i = 0; i < n * 2; i++) s += (i ? "L" : "M") + troPt(i % 2 ? r : R, (i * 180) / n, cx, cy);
  return s + "Z";
};
// Un tube : tracé, couleur, épaisseur, fond teinté (verre éclairé), transformation et son échelle
const tube = (d, c, w, fond, t, k) => ({ d, c, w: (w || 6) / (k || 1), fond, t });
// Chaque tube superpose halo, ombre portée, bord, corps et reflet
function neonDessin(l, allume) {
  const couche = (f, dx, dy) =>
    `<g${dx || dy ? ` transform="translate(${dx} ${dy})"` : ""}>${l
      .map(p => {
        const a = f(p, NEON[allume ? p.c : "eteint"]);
        return a ? `<path d="${p.d}"${p.t ? ` transform="${p.t}"` : ""} ${a}/>` : "";
      })
      .join("")}</g>`;
  const trait = (c, w) => `fill="none" stroke="${c}" stroke-width="${+w.toFixed(2)}"`;
  return (
    `<g stroke-linecap="round" stroke-linejoin="round">` +
    (allume
      ? `<g filter="url(#tHalo)" style="opacity:var(--n-halo)">${couche((p, c) => `fill="${p.fond ? c[3] : "none"}" fill-opacity=".35" stroke="${c[3]}" stroke-width="${+(p.w * 2.6).toFixed(2)}"`)}</g>`
      : "") +
    couche((p, c) => p.fond && `fill="${c[1]}" style="fill-opacity:${allume ? "var(--n-verre)" : 0.1}"`) +
    couche(p => trait("var(--n-ombre)", p.w * 1.05), 1.6, 2.2) +
    couche((p, c) => trait(c[0], p.w)) +
    couche((p, c) => trait(c[1], p.w * 0.76), -0.3, -0.5) +
    couche((p, c) => trait(c[2], p.w * 0.3), -0.6, -1) +
    `</g>`
  );
}
function neonNombre(v, cx, cy, h, c) {
  const s = String(v),
    k = h / 28,
    pas = 22 * k,
    x0 = cx - ((s.length - 1) * pas + 16 * k) / 2;
  return [...s].map((n, i) =>
    tube(
      NEON_CHIFFRES[n],
      c,
      h > 30 ? 5.6 : 4.8,
      false,
      `translate(${(x0 + i * pas).toFixed(1)} ${(cy - h / 2).toFixed(1)}) scale(${k.toFixed(3)})`,
      k,
    ),
  );
}
const neonEclair = (cx, cy, sens, c) =>
  tube("M-3 -17L9 -13L4 -2L11 1L-6 19L-3 4L-10 1Z", c, 4.4, true, `translate(${cx} ${cy}) scale(${sens} 1) rotate(-14)`);
const neonBrillant = (x, y, r, c) => tube(`M${x} ${y - r}V${y + r}M${x - r} ${y}H${x + r}`, c, 3.6);
// Socle à deux marches, avec sa plaque
const neonSocle = c => [
  tube("M80 184H120V196H80Z", c, 5, true),
  tube("M62 196H138V213H62Z", c, 5.6, true),
  tube("M86 204.5H114", "blanc", 3.4),
];
function neonTubes(t) {
  if (t.p) {
    // Chaque programme a ses couleurs ; la coupe reste dorée
    const [anses, socle] = [
      ["rose", "cyan"],
      ["cyan", "rose"],
      ["violet", "cyan"],
      ["vert", "rose"],
      ["rose", "violet"],
      ["cyan", "vert"],
    ][Math.max(0, PROGRAMMES.indexOf(t.p)) % 6];
    const A = ANIM[t.p.f].f,
      q = A[A.length - 1],
      [x, y, w] = progCadre(t.p.f).split(" ").map(Number),
      k = 64 / w,
      tr = `translate(${(100 - (x + w / 2) * k).toFixed(1)} ${(76 - (y + w / 2) * k).toFixed(1)}) scale(${k.toFixed(3)})`,
      h = q.head;
    return [
      tube("M55 50C20 42 18 92 68 104M145 50C180 42 182 92 132 104", anses, 6),
      tube("M56 57C36 55 36 82 62 91M144 57C164 55 164 82 138 91", anses, 3.4),
      tube("M54 40H146C146 88 134 120 100 127C66 120 54 88 54 40Z", "jaune", 6.4, true),
      tube("M48 30H152", "jaune", 6.4),
      tube("M94 129V146C94 156 84 160 82 182M106 129V146C106 156 116 160 118 182", "jaune", 5),
      tube("M86 145H114", anses, 5),
      tube(BONES.map(([a, b]) => `M${q[a]}L${q[b]}`).join("") + `M${h[0]} ${h[1] - 8}a8 8 0 1 1 -.1 0`, "blanc", 4.2, false, tr, k),
      tube(troEtoile(100, 12, 10, 4.6, 5), "blanc", 3.4, true),
      neonBrillant(70, 14, 5, anses),
      neonBrillant(130, 14, 5, anses),
      neonEclair(34, 140, 1, socle),
      neonEclair(166, 140, -1, socle),
      ...neonSocle(socle),
    ];
  }
  const rang = t.num ? Math.floor(TRO_SEANCES.indexOf(t.num) / 2) : t.sem ? Math.floor(TRO_SEMAINES.indexOf(t.sem) / 2) : 2;
  if (t.num) {
    // Plus il y a de séances, plus l'enseigne est riche : éclairs, puis double contour
    const c = ["cyan", "rose", "jaune"][rang],
      c2 = ["rose", "jaune", "rose"][rang],
      l = [tube(troEtoile(100, 84, 70, 37, 5), c, 6.4, true)];
    if (rang > 1)
      l.unshift(
        tube(
          [0, 1, 2, 3, 4]
            .map(i => {
              const a = i * 72;
              return `M${troPt(66, a - 19, 100, 84)}L${troPt(85, a, 100, 84)}L${troPt(66, a + 19, 100, 84)}`;
            })
            .join(""),
          c2,
          4,
        ),
      );
    else l.push(neonBrillant(42, 32, 7, c2), neonBrillant(158, 32, 7, c2));
    if (rang > 0) l.push(neonEclair(28, 146, 1, "violet"), neonEclair(172, 146, -1, "violet"));
    return [
      ...l,
      ...neonNombre(t.num, 100, 88, t.num > 99 ? 25 : t.num > 9 ? 30 : 36, "blanc"),
      tube("M88 136L82 182M112 136L118 182", c, 5),
      tube("M87 160H113", c2, 4.4),
      ...neonSocle(c2),
    ];
  }
  if (t.sem) {
    const l = [],
      c = ["vert", "cyan", "jaune"][rang];
    for (const s of [-1, 1]) {
      const f = [];
      for (let i = 0; i < 6; i++) {
        const a = 180 + s * (24 + i * 22),
          [x, y] = troPt(67, a, 100, 88),
          d = a + s * (s > 0 ? 48 : 48);
        f.push(`M${troPt(0, 0, x, y)}Q${troPt(10, d + 42 * s, x, y)} ${troPt(21, d, x, y)}Q${troPt(10, d - 42 * s, x, y)} ${x} ${y}Z`);
      }
      l.push(
        tube(f.join(""), c, 3.6, true),
        tube(`M${troPt(62, 180 + s * 8, 100, 88)}A62 62 0 0 ${s > 0 ? 1 : 0} ${troPt(62, 180 + s * 138, 100, 88)}`, c, 3.6),
      );
    }
    l.push(
      tube(
        "M103 14C106 40 140 56 140 94C140 119 122 135 100 135C78 135 60 119 60 94C60 77 70 68 74 52C83 58 87 66 88 74C98 60 103 38 103 14Z",
        rang > 1 ? "rose" : "jaune",
        6.2,
        true,
      ),
    );
    if (rang > 0) l.push(neonBrillant(38, 18, 6, "blanc"), neonBrillant(162, 18, 6, "blanc"));
    return [
      ...l,
      ...neonNombre(t.sem, 100, 101, t.sem > 9 ? 30 : 36, "blanc"),
      tube("M93 142C94 158 86 166 84 182M107 142C106 158 114 166 116 182", "jaune", 5),
      ...neonSocle(rang > 1 ? "violet" : "rose"),
    ];
  }
  const pied = (c, c2) => [
    tube("M92 142C94 158 86 166 84 182M108 142C106 158 114 166 116 182", c, 5),
    tube("M88 158H112", c2, 4.4),
    ...neonSocle(c2),
  ];
  // Boussole : une branche par direction, un repère par thème
  if (t.forme === "points")
    return [
      tube("M100 20A58 58 0 1 1 99.9 20", "cyan", 6.2, true),
      tube(
        Array.from({ length: t.sur }, (_, i) => `M${troPt(45, (i * 360) / t.sur, 100, 78)}L${troPt(48, (i * 360) / t.sur, 100, 78)}`).join(
          "",
        ),
        "jaune",
        6,
      ),
      tube(troEtoile(100, 78, 36, 11, 4), "rose", 5, true),
      tube("M100 75A3 3 0 1 1 99.9 75", "blanc", 4),
      neonBrillant(32, 30, 7, "jaune"),
      neonBrillant(168, 30, 7, "jaune"),
      ...pied("cyan", "violet"),
    ];
  // Lotus posé sur l'eau
  if (t.forme === "ondes")
    return [
      tube("M100 24C124 48 124 82 100 108C76 82 76 48 100 24Z", "rose", 6, true),
      tube("M78 50C62 48 54 50 50 52C52 82 70 102 96 108M122 50C138 48 146 50 150 52C148 82 130 102 104 108", "rose", 5.4),
      tube("M50 76C38 78 30 82 26 86C40 106 66 114 96 110M150 76C162 78 170 82 174 86C160 106 134 114 104 110", "violet", 5),
      tube("M100 50V84", "blanc", 3.6),
      tube("M40 128q10 -10 20 0t20 0t20 0t20 0t20 0t20 0", "cyan", 5),
      neonBrillant(58, 24, 6, "jaune"),
      neonBrillant(142, 24, 6, "jaune"),
      ...pied("cyan", "cyan"),
    ];
  // Couronne aux six joyaux, un par programme
  return [
    tube("M50 116L36 50L70 78L100 28L130 78L164 50L150 116Z", "jaune", 6.4, true),
    tube("M50 130H150", "jaune", 6),
    tube(
      [
        [36, 40],
        [100, 18],
        [164, 40],
      ]
        .map(([x, y]) => `M${x} ${y - 6}a6 6 0 1 1 -.1 0`)
        .join(""),
      "rose",
      4.4,
      true,
    ),
    tube(
      [
        [74, 100],
        [100, 96],
        [126, 100],
      ]
        .map(([x, y]) => `M${x} ${y - 7}a7 7 0 1 1 -.1 0`)
        .join(""),
      "cyan",
      4.4,
      true,
    ),
    neonEclair(30, 146, 1, "violet"),
    neonEclair(170, 146, -1, "violet"),
    ...pied("jaune", "rose"),
  ];
}
function medaille(t, cl) {
  return `<svg class="tMed${t.ok ? "" : " non"} ${cl || ""}" viewBox="0 0 200 222" role="img" aria-label="Trophée ${t.nom}, ${t.ok ? "gagné" : "à gagner"}">${neonDessin(neonTubes(t), t.ok)}</svg>`;
}

// ---------- Page « Mes trophées » et accès depuis les stats ----------
function tropheesLien() {
  tropheesMaj();
  const L = trophees(),
    g = L.filter(t => t.ok),
    t = g.slice().sort((a, b) => b.date.localeCompare(a.date))[0] || L.find(x => x.id === "s" + TRO_SEANCES[0]);
  $("troLien").innerHTML =
    `<button data-p="trophees"><span class="tNuit">${medaille(t)}</span><span><b>Mes trophées</b><small>${g.length} sur ${L.length}</small></span><i aria-hidden="true">›</i></button>`;
}
function tropheesPage() {
  tropheesMaj();
  const L = trophees(),
    t = tropheeProchain();
  return (
    `${btnRetour("stats")}<h2 class="pTitre">Mes trophées</h2><p class="pSous">${L.filter(x => x.ok).length} sur ${L.length}. Un trophée gagné reste gagné.</p>` +
    (t
      ? `<div class="tUne"><div><div><p>Le plus proche</p><h3>${t.nom}</h3><p>${troReste(t)}</p>${troBarre(t)}</div><span class="tNuit">${medaille({ ...t, ok: true })}</span></div><button class="go" data-p="${t.p ? "fiche" : "accueil"}">${t.p ? "Voir le programme" : "Faire une séance"}</button></div>`
      : "") +
    TRO_FAMILLES.map((f, i) => {
      const l = L.filter(x => x.fam === i);
      return `<h3 class="pH3 tFam">${f}<small>${l.filter(x => x.ok).length} sur ${l.length}</small></h3><div class="tGr tNuit">${l.map(x => `<button data-t="${x.id}">${medaille(x)}${x.nom}${x.court === x.nom ? "" : `<small>${x.court}</small>`}</button>`).join("")}</div>`;
    }).join("")
  );
}
function tropheesDetail(id) {
  const t = trophees().find(x => x.id === id);
  if (!t) return;
  const fini = t.p && PROG.finis.some(f => f.id === t.id);
  const fond = document.createElement("div");
  fond.className = "sheetBg";
  fond.innerHTML = `<div class="sheet tFiche" role="dialog" aria-label="Trophée ${t.nom}"><div class="tNuit">${medaille(t, "tAllume")}</div><h3>${t.nom}</h3><p>${t.ok ? t.gagne : t.but}.</p><p><b>${t.ok ? "Gagné le " + new Date(t.date).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }) : `${t.fait} sur ${t.sur}`}</b></p>
    ${fini ? `<button class="go" data-a="carte">Partager ma carte</button>` : t.ok ? "" : `<button class="go" data-a="aller">${t.p ? "Voir le programme" : t.id === "c3" ? "Voir les programmes" : "Faire une séance"}</button>`}<button class="reroll" data-a="fermer">Fermer</button></div>`;
  fond.onclick = ev => {
    const b = ev.target.closest("[data-a]");
    if (ev.target !== fond && !b) return;
    fond.classList.remove("open");
    setTimeout(() => fond.remove(), 250);
    if (!b) return;
    if (b.dataset.a === "carte") partagerProgramme(t.id);
    if (b.dataset.a === "aller") {
      if (t.p) openProg("fiche", t.id);
      else if (t.id === "c3") PROG_ACTIONS.liste();
      else show("choose");
    }
  };
  document.body.appendChild(fond);
  requestAnimationFrame(() => fond.classList.add("open"));
}

// ---------- Fin de séance et de programme ----------
// Trophée gagné : un popup descend du haut de l'écran puis repart seul. Plusieurs trophées passent l'un après l'autre.
let troFile = [],
  troMontre = false;
function tropheesPopup(ids, delai) {
  eclTrophees(ids);
  troFile.push(...ids);
  setTimeout(troSuivant, delai || 0);
}
function troSuivant() {
  if (troMontre || !troFile.length) return;
  const id = troFile.shift(),
    t = trophees().find(x => x.id === id);
  if (!t) {
    troSuivant();
    return;
  }
  troMontre = true;
  const el = document.createElement("div");
  el.className = "tPop";
  el.setAttribute("role", "status");
  el.innerHTML = `<button>${medaille(t, "tAllume")}<span><small>Trophée gagné</small><b>${t.nom}</b><em>${t.gagne}</em></span></button>`;
  let fini = false;
  const partir = () => {
    if (fini) return;
    fini = true;
    clearTimeout(minuteur);
    el.classList.remove("on");
    setTimeout(() => {
      el.remove();
      troMontre = false;
      troSuivant();
    }, 400);
  };
  const minuteur = setTimeout(partir, 6000);
  let y0 = null;
  el.addEventListener("pointerdown", e => {
    y0 = e.clientY;
  });
  // Un geste vers le haut le range ; un appui ouvre le trophée
  el.addEventListener("pointermove", e => {
    if (y0 !== null && y0 - e.clientY > 12) {
      y0 = null;
      partir();
    }
  });
  el.querySelector("button").onclick = () => {
    if (fini) return;
    partir();
    tropheesDetail(t.id);
  };
  document.body.appendChild(el);
  void el.offsetWidth;
  el.classList.add("on");
  vib([60, 60, 120]);
}
function tropheesFin(neufs, enregistree) {
  const p = progFin && progFin.fini ? progDe(progFin.p.suite) : null,
    t = enregistree && !p && tropheeProchain();
  $("finSuite").innerHTML =
    (p
      ? `<div class="tEt"><h3>Et maintenant ?</h3><div class="tChoix"><button data-id="${p.id}">${progFig(p.f)}<b>${p.nom}</b><small>Le programme suivant</small></button><button data-p="libre">${progFig("squatSaute")}<b>Séance libre</b><small>Le thème que tu veux</small></button></div></div>`
      : "") +
    (t
      ? `<button class="tProch" data-p="trophees"><span class="tNuit">${medaille({ ...t, ok: true })}</span><span><small>${troReste(t)} avant le trophée «&nbsp;${t.nom}&nbsp;»</small>${troBarre(t)}</span></button>`
      : "");
  progAnimer();
  tropheesPopup(neufs, 500);
}
function tropheesFiniHtml(F) {
  const r = resumeProgramme(F.p.id);
  return `<div class="tHero">${progAnneau(F.p, F.nb, F.neuf)}</div><p class="tGain">Programme terminé</p><h3 class="tNom"><span>${F.p.nom}</span></h3><div class="pChif">${r.chiffres.map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join("")}</div><button class="finGo" data-carte="${F.p.id}">Partager ma carte</button>`;
}

// ---------- Carte de fin de programme (image PNG, mêmes styles que la carte de séance) ----------
// Aucune donnée de santé : programme, nombre de séances, durée et exercices repères seulement
function resumeProgramme(id) {
  const p = progDe(id),
    f = PROG.finis.find(x => x.id === id) || {},
    nb = progEtapes(p).length;
  const sec = f.sec || progPlan(p).reduce((t, e) => t + e.min * 60, 0);
  const sem = f.debut && f.date ? Math.max(1, Math.ceil((new Date(f.date) - new Date(f.debut) + 1) / (7 * JOUR))) : p.pal.length;
  const [de, a] = f.pals || [p.pal[0], p.pal[p.pal.length - 1]];
  // Même effort du début à la fin (« Garder la forme ») : pas d'écart à montrer
  let ecarts = a > de ? progEcarts(p, [de, a]).filter(x => x[1] !== x[2]) : [];
  // Pilates : pas de repère, c'est le temps de tenue qui progresse
  if (!ecarts.length && a > de && calme(p.sem[0])) {
    const T = PALIERS_TENUE[p.sem[0]];
    ecarts = [["Tenue", `${T[de]} s`, `${T[a]} s`]];
  }
  return {
    id,
    nom: p.nom,
    f: p.f,
    nb,
    chiffres: [
      [String(nb), "séances"],
      [String(sem), sem > 1 ? "semaines" : "semaine"],
      [dureeTotale(Math.round(sec / 60)), "de sport"],
    ],
    ecarts,
  };
}
function texteProgramme(r) {
  return [`Programme terminé : ${r.nom}`, r.chiffres.map(([v, l]) => `${v} ${l}`).join(", ")]
    .concat(
      r.ecarts.map(([n, a, b]) => `${n} : ${a} → ${b}`),
      CARTE.signature,
    )
    .join("\n");
}
function carteAnneau(g, x, y, r, ep, n, c) {
  g.strokeStyle = c;
  g.lineWidth = ep;
  g.lineCap = "round";
  const pas = (2 * Math.PI) / n,
    j = ep / r / 2 + 0.035;
  for (let i = 0; i < n; i++) {
    g.beginPath();
    g.arc(x, y, r, -Math.PI / 2 + i * pas + j, -Math.PI / 2 + (i + 1) * pas - j);
    g.stroke();
  }
}
function carteFigurine(g, k, x, y, t, c) {
  const A = ANIM[k].f,
    p = A[A.length - 1],
    [a, b, w] = progCadre(k).split(" ").map(Number),
    z = t / w;
  g.save();
  g.translate(x - (a + w / 2) * z, y - (b + w / 2) * z);
  g.scale(z, z);
  g.lineCap = "round";
  g.lineWidth = 7;
  g.strokeStyle = g.fillStyle = c;
  const base = g.globalAlpha;
  BONES.forEach(([q, s, d]) => {
    g.globalAlpha = d ? base * 0.45 : base;
    g.beginPath();
    g.moveTo(p[q][0], p[q][1]);
    g.lineTo(p[s][0], p[s][1]);
    g.stroke();
  });
  g.globalAlpha = base;
  g.beginPath();
  g.arc(p.head[0], p.head[1], 8.5, 0, 2 * Math.PI);
  g.fill();
  g.restore();
}
function carteChiffres(g, r, y, M, c1, c2) {
  const w = (CARTE.largeur - 2 * M) / 3;
  r.chiffres.forEach(([v, l], i) => {
    const x = M + i * w;
    g.fillStyle = c1;
    texteAjuste(g, v, x, y, w - 24, 76, 900);
    g.fillStyle = c2;
    texteAjuste(g, l, x, y + 46, w - 24, 32, 600, CARTE.texte);
  });
}
// Exercice du début, flèche, exercice de la fin : la taille s'adapte pour tenir sur une ligne
function carteEcart(g, r, y, M, c1, c2) {
  const e = r.ecarts[0];
  if (!e) return;
  g.fillStyle = c2;
  texteAjuste(g, `${e[0]}, du début à la fin`, M, y, 700, 30, 600, CARTE.texte);
  const max = CARTE.largeur - 2 * M - 98;
  let t = 42;
  do {
    g.font = `800 ${t}px ${CARTE.police}`;
    t -= 2;
  } while (g.measureText(e[1]).width + g.measureText(e[2]).width > max && t > 18);
  g.fillStyle = c1;
  g.fillText(e[1], M, y + 56);
  const x = M + g.measureText(e[1]).width + 26,
    fy = y + 42;
  g.strokeStyle = c1;
  g.lineWidth = 6;
  g.lineCap = "round";
  g.beginPath();
  g.moveTo(x, fy);
  g.lineTo(x + 46, fy);
  g.moveTo(x + 30, fy - 15);
  g.lineTo(x + 46, fy);
  g.lineTo(x + 30, fy + 15);
  g.stroke();
  g.fillText(e[2], x + 72, y + 56);
}
const CARTES_PROG = {
  affiche(g, r, W, H) {
    const K = CARTE.couleurs,
      M = 90;
    g.fillStyle = K.encre;
    g.fillRect(0, 0, W, H);
    dessinerLogo(g, M, M - 10, 84, K.accent, K.clair);
    carteAnneau(g, W / 2, 430, 300, 34, r.nb, K.accent);
    carteFigurine(g, r.f, W / 2, 430, 400, K.clair);
    g.fillStyle = K.gris;
    texteAjuste(g, "Programme terminé", M, 850, W - 2 * M, 40, 700, CARTE.texte);
    const t = r.nom.toUpperCase();
    let z = 98;
    do {
      z -= 2;
      g.font = `900 ${z}px ${CARTE.police}`;
    } while (g.measureText(t).width > W - 2 * M - 36);
    g.fillStyle = K.jaune;
    g.fillRect(M, 878, g.measureText(t).width + 36, z * 1.2);
    g.fillStyle = K.encre;
    g.fillText(t, M + 18, 878 + z * 0.96);
    carteChiffres(g, r, 1108, M, K.clair, K.gris);
    carteEcart(g, r, 1222, M, K.clair, K.gris);
  },
  carnet(g, r, W, H) {
    const K = CARTE.couleurs,
      M = 80;
    g.fillStyle = K.papier;
    g.fillRect(0, 0, W, H);
    dessinerLogo(g, M, M, 92, K.accent, K.encre);
    g.fillStyle = K.mut;
    g.textAlign = "right";
    texteAjuste(g, CARTE.signature, W - M, M + 58, 700, 32, 700, CARTE.texte);
    g.textAlign = "left";
    ["PROGRAMME", "TERMINÉ"].forEach((t, i) => {
      const y = 330 + i * 112;
      g.font = `900 104px ${CARTE.police}`;
      g.fillStyle = K.jaune;
      g.fillRect(M, y - 92, g.measureText(t).width + 28, 112);
      g.fillStyle = K.encre;
      g.fillText(t, M + 14, y);
    });
    g.save();
    g.shadowColor = "rgba(0,0,0,.08)";
    g.shadowBlur = 34;
    g.shadowOffsetY = 12;
    g.fillStyle = K.blanc;
    rectArrondi(g, M, 520, W - 2 * M, 400, 36);
    g.fill();
    g.restore();
    carteAnneau(g, M + 200, 720, 140, 18, r.nb, K.accent);
    carteFigurine(g, r.f, M + 200, 720, 190, K.encre);
    const l = lignesNom(r.nom);
    g.fillStyle = K.encre;
    l.forEach((t, i) => texteAjuste(g, t, M + 390, 745 - (l.length - 1) * 38 + i * 76, W - 2 * M - 430, 70, 900));
    carteChiffres(g, r, 1040, M, K.encre, K.mut);
    if (r.ecarts.length) {
      g.fillStyle = "#e4e1d8";
      g.fillRect(M, 1126, W - 2 * M, 2);
    }
    carteEcart(g, r, 1192, M, K.encre, K.mut);
  },
  orange(g, r, W, H) {
    const K = CARTE.couleurs,
      M = 90;
    g.fillStyle = K.accent;
    g.fillRect(0, 0, W, H);
    g.save();
    g.globalAlpha = 0.2;
    carteAnneau(g, 760, 330, 430, 60, r.nb, K.blanc);
    g.restore();
    carteFigurine(g, r.f, 700, 340, 470, K.blanc);
    const l = lignesNom(r.nom),
      y = 1012 - (l.length - 1) * 132;
    g.fillStyle = K.blanc;
    texteAjuste(g, "Programme terminé", M, y - 140, W - 2 * M, 42, 700, CARTE.texte);
    g.fillStyle = K.encre;
    l.forEach((t, i) => texteAjuste(g, t, M - 4, y + i * 132, W - 2 * M, 146, 900));
    carteChiffres(g, r, 1150, M, K.blanc, K.blanc);
    g.fillStyle = K.blanc;
    texteAjuste(g, CARTE.signature, M, H - 68, W - 2 * M, 32, 700, CARTE.texte);
  },
};
// Nom du programme sur deux lignes au plus, coupé au plus équilibré
function lignesNom(nom) {
  const m = nom.toUpperCase().split(" ");
  if (m.length < 2) return m;
  let mieux = null;
  for (let i = 1; i < m.length; i++) {
    const a = m.slice(0, i).join(" "),
      b = m.slice(i).join(" "),
      l = Math.max(a.length, b.length);
    if (!mieux || l < mieux.l) mieux = { l, t: [a, b] };
  }
  return mieux.t;
}
async function dessinerCarteProgramme(r, style) {
  try {
    await Promise.all(["900 90px Archivo", "800 42px Archivo", "700 30px Figtree", "600 30px Figtree"].map(f => document.fonts.load(f)));
  } catch (e) {
    logErr("partage", e);
  }
  const c = document.createElement("canvas");
  c.width = CARTE.largeur;
  c.height = CARTE.hauteur;
  CARTES_PROG[style](c.getContext("2d"), r, c.width, c.height);
  return new Promise((ok, ko) => c.toBlob(b => (b ? ok(b) : ko(new Error("carte non générée"))), "image/png"));
}
async function partagerProgramme(id) {
  if (!progDe(id)) return;
  const r = resumeProgramme(id);
  let blobs;
  try {
    blobs = await Promise.all(CARTE.styles.map(s => dessinerCarteProgramme(r, s[0])));
  } catch (e) {
    logErr("partage", e);
    showToast("Impossible de créer l'image");
    return;
  }
  await envoyerImage(blobs, `programme-${id}.png`, "Programme terminé", texteProgramme(r));
}
