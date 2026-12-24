// Statistiques (1.10.0) : en-tête « Mes stats », filtres compacts, chiffres clés,
// puis des volets dépliables : régularité, semaines + objectif, parties du corps, ressenti, records.
const ST = { period: 90, theme: "all" };
const PERIODS = [
  [30, "1 mois"],
  [60, "2 mois"],
  [90, "3 mois"],
  [180, "6 mois"],
  [365, "1 an"],
  [0, "Tout"],
];
const RADAR_ZONES = ["Pectoraux", "Épaules", "Bras", "Dos", "Abdos", "Fessiers", "Cuisses", "Mollets", "Cardio", "Mobilité & étirements"];
// Thème à proposer pour rééquilibrer une zone peu travaillée
const ZONE_THEME = {
  Pectoraux: "haut",
  Épaules: "haut",
  Bras: "haut",
  Dos: "haut",
  Abdos: "abdos",
  Fessiers: "bas",
  Cuisses: "bas",
  Mollets: "bas",
  Cardio: "cardio",
  "Mobilité & étirements": "stretch",
};
const JOUR = 86400000;
let stOuverts = null;

function keysOf(e) {
  return (e.keys || (e.ex || []).map(n => Object.keys(EX).find(k => EX[k].name === n))).filter(k => k && EX[k]);
}
function weekStart(d) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return x;
}
function dayStart(d) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}
function duTheme(e) {
  return ST.theme === "all" || e.theme === ST.theme;
}
function statsEntries() {
  const cut = ST.period ? Date.now() - ST.period * JOUR : 0;
  return histLocal().filter(e => new Date(e.date).getTime() >= cut && duTheme(e));
}
function statsPrecedentes() {
  if (!ST.period) return null;
  const now = Date.now(),
    P = ST.period * JOUR;
  return histLocal().filter(e => {
    const t = new Date(e.date).getTime();
    return t >= now - 2 * P && t < now - P && duTheme(e);
  });
}
function zoneMinutes(list) {
  const z = {};
  RADAR_ZONES.forEach(n => (z[n] = 0));
  list.forEach(e => {
    const ks = keysOf(e);
    if (!ks.length) return;
    const per = (e.dur || 0) / 60 / ks.length;
    ks.forEach(k => {
      const n = zoneOf(k);
      if (n in z) z[n] += per;
    });
  });
  return z;
}
function minutes(list) {
  return Math.round(list.reduce((t, e) => t + (e.dur || 0), 0) / 60);
}
function objectif() {
  const v = +localStorage.getItem("pdc-objectif");
  return v > 0 ? v : 90;
}
const pl = (n, mot) => `${n} ${mot}${n > 1 ? "s" : ""}`;
const nombre = n => String(Math.round(n * 10) / 10).replace(".", ",");
const dateCourte = d => new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });

// Semaines consécutives avec au moins une séance, jusqu'à cette semaine (ou la précédente si celle-ci est encore vide)
function serie() {
  const sem = new Set(
    histLocal()
      .filter(duTheme)
      .map(e => weekStart(e.date).getTime()),
  );
  let w = weekStart(Date.now());
  if (!sem.has(w.getTime())) w.setDate(w.getDate() - 7);
  let n = 0;
  while (sem.has(w.getTime())) {
    n++;
    w.setDate(w.getDate() - 7);
  }
  return n;
}
function delta(cur, prev, pct) {
  if (prev == null) return "";
  if (pct && !prev) return "";
  const d = pct ? Math.round(((cur - prev) / prev) * 100) : cur - prev;
  if (d === 0) return `<i class="eg">=</i>`;
  return `<i class="${d > 0 ? "up" : "down"}">${d > 0 ? "▲ +" : "▼ "}${d}${pct ? " %" : ""}</i>`;
}

function renderStats() {
  $("stPeriod").innerHTML = PERIODS.map(([d, n]) => `<option value="${d}"${ST.period === d ? " selected" : ""}>${n}</option>`).join("");
  $("stTheme").innerHTML =
    `<option value="all">Tous les thèmes</option>` +
    Object.entries(THEMES)
      .map(([k, t]) => `<option value="${k}"${ST.theme === k ? " selected" : ""}>${esc(t.name)}</option>`)
      .join("");
  const list = statsEntries(),
    prev = statsPrecedentes();
  const eff = list.filter(e => e.effort);
  const effMoy = eff.length ? eff.reduce((t, e) => t + e.effort, 0) / eff.length : null;
  const s = serie();
  $("stKpi").innerHTML = [
    [list.length, pl(list.length, "séance").replace(/^\d+ /, ""), delta(list.length, prev && prev.length, false)],
    [minutes(list), "minutes", delta(minutes(list), prev && minutes(prev), true)],
    [s, s > 1 ? "semaines d'affilée" : "semaine d'affilée", "", s ? "chaud" : ""],
    [effMoy == null ? "–" : nombre(effMoy), "effort /5", ""],
  ]
    .map(([v, l, d, c]) => `<div class="stK ${c || ""}"><b>${v}</b><small>${l}</small>${d || ""}</div>`)
    .join("");
  $("stNote").textContent = list.length ? "" : "Aucune séance sur cette période.";
  if (!list.length) {
    $("stVolets").innerHTML = "";
    return;
  }
  const V = [voletRegularite(list), voletSemaines(list), voletZones(list), voletRessenti(list), voletRecords(list)];
  // Garde ouverts les volets ouverts à l'écran (l'événement « toggle » arrive après coup)
  const affiches = $("stVolets").querySelectorAll("details");
  if (affiches.length) stOuverts = new Set([...affiches].filter(d => d.open).map(d => d.dataset.v));
  if (!stOuverts) stOuverts = new Set(["reg"]);
  $("stVolets").innerHTML = V.map(
    v =>
      `<details class="regCarte stV" data-v="${v.id}"${stOuverts.has(v.id) ? " open" : ""}><summary><span class="regIco" aria-hidden="true"><svg viewBox="0 0 24 24">${v.ico}</svg></span><span class="regTxt"><b>${v.titre}</b><small>${v.resume}</small></span><span class="regChev" aria-hidden="true"></span></summary><div class="regCorps">${v.corps}</div></details>`,
  ).join("");
  $("stVolets")
    .querySelectorAll("details")
    .forEach(d =>
      d.addEventListener("toggle", () => {
        d.open ? stOuverts.add(d.dataset.v) : stOuverts.delete(d.dataset.v);
      }),
    );
  const o = $("stObjectif");
  if (o)
    o.onchange = () => {
      try {
        localStorage.setItem("pdc-objectif", o.value);
      } catch (e) {
        logErr("stockage", e);
      }
      touch("but");
      cloudSave();
      renderStats();
    };
}

function voletRegularite(list) {
  const nbSem = ST.period ? Math.min(16, Math.max(5, Math.ceil(ST.period / 7))) : 16;
  const fin = weekStart(Date.now()),
    debut = new Date(fin);
  debut.setDate(debut.getDate() - 7 * (nbSem - 1));
  const parJour = {};
  list.forEach(e => {
    const k = dayStart(e.date).getTime();
    parJour[k] = (parJour[k] || 0) + (e.dur || 0) / 60;
  });
  const auj = dayStart(Date.now()).getTime();
  let actifs = 0,
    cases = "";
  for (let w = 0; w < nbSem; w++)
    for (let j = 0; j < 7; j++) {
      const d = new Date(debut);
      d.setDate(d.getDate() + w * 7 + j);
      const t = d.getTime(),
        m = parJour[t] || 0;
      if (m) actifs++;
      const cl = t > auj ? "f" : !m ? "v" : m < 20 ? "a" : m < 32 ? "b" : "c";
      cases += `<i class="${cl}" style="grid-column:${w + 1};grid-row:${j + 1}" title="${d.toLocaleDateString("fr-FR")}${m ? " · " + Math.round(m) + " min" : ""}"></i>`;
    }
  const jours = ["L", "M", "M", "J", "V", "S", "D"].map((l, j) => `<span style="grid-row:${j + 1}">${l}</span>`).join("");
  return {
    id: "reg",
    titre: "Régularité",
    ico: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/>',
    resume: `${pl(actifs, "jour")} actif${actifs > 1 ? "s" : ""} sur ${nbSem} semaines`,
    corps: `<div class="stHeat"><div class="stJours">${jours}</div><div class="stCases" style="grid-template-columns:repeat(${nbSem},1fr)">${cases}</div></div><div class="stLeg">moins <i class="v"></i><i class="a"></i><i class="b"></i><i class="c"></i> plus</div>`,
  };
}

function voletSemaines(list) {
  const obj = objectif(),
    nbSem = ST.period ? Math.min(16, Math.max(4, Math.ceil(ST.period / 7))) : 16;
  const fin = weekStart(Date.now());
  const sems = [];
  for (let i = nbSem - 1; i >= 0; i--) {
    const d = new Date(fin);
    d.setDate(d.getDate() - 7 * i);
    sems.push(d);
  }
  const val = sems.map(d =>
    Math.round(list.filter(e => weekStart(e.date).getTime() === d.getTime()).reduce((t, e) => t + (e.dur || 0), 0) / 60),
  );
  const max = Math.max(obj * 1.15, ...val, 1),
    cette = val[val.length - 1];
  const atteint = val.filter(v => v >= obj).length;
  const barres = val
    .map((v, i) => {
      const last = i === val.length - 1;
      return `<div class="stBc"><span>${last || v === Math.max(...val) ? v || "" : ""}</span><b class="${last ? "cur" : ""}${v >= obj ? " ok" : ""}" style="height:${((v / max) * 100).toFixed(1)}%" title="Semaine du ${sems[i].toLocaleDateString("fr-FR")} · ${v} min"></b></div>`;
    })
    .join("");
  const opts = [30, 45, 60, 90, 120, 150, 180, 240]
    .map(m => `<option value="${m}"${m === obj ? " selected" : ""}>${m} min</option>`)
    .join("");
  const pas = Math.max(1, Math.ceil(nbSem / 4));
  const axe = sems
    .map((d, i) =>
      i === sems.length - 1 ? "<span>cette sem.</span>" : i % pas === 0 ? `<span>${d.getDate()}/${d.getMonth() + 1}</span>` : "",
    )
    .filter(Boolean)
    .join("");
  return {
    id: "sem",
    titre: "Semaines",
    ico: '<path d="M5 20V11M10 20V5M15 20v-7M20 20V9"/>',
    resume: `Cette semaine : <i>${cette}</i> / ${obj} min`,
    corps: `<div class="stObj"><label>Objectif par semaine <select id="stObjectif">${opts}</select></label></div><div class="stBars">${barres}<div class="stLigne" style="bottom:${((obj / max) * 100).toFixed(1)}%"></div></div><div class="stAxe">${axe}</div><p class="note">Objectif atteint ${pl(atteint, "semaine")} sur ${nbSem}.</p>`,
  };
}

function voletZones(list) {
  const z = zoneMinutes(list),
    tot = Object.values(z).reduce((t, v) => t + v, 0) || 1;
  const tri = RADAR_ZONES.map(n => [n, (z[n] / tot) * 100]).sort((a, b) => b[1] - a[1]);
  const max = tri[0][1] || 1;
  const bas = ST.theme === "all" ? tri.slice(-2) : [];
  const lignes = tri
    .map(
      ([n, p], i) =>
        `<div class="stZ${i < 3 && p > 0 ? " top" : ""}${bas.some(b => b[0] === n) ? " faible" : ""}"><span>${esc(n.replace(" & étirements", ""))}</span><em><b style="width:${((p / max) * 100).toFixed(1)}%"></b></em><small>${Math.round(p)} %</small></div>`,
    )
    .join("");
  let conseil = "";
  if (bas.length) {
    const th = [...new Set(bas.map(b => ZONE_THEME[b[0]]))].filter(k => THEMES[k]);
    conseil = `<div class="stConseil">À travailler : <b>${esc(bas[1][0])}</b> et <b>${esc(bas[0][0])}</b>. Essaie ${th.map(k => "« " + esc(THEMES[k].name) + " »").join(" ou ")} cette semaine.</div>`;
  }
  return {
    id: "zon",
    titre: "Parties du corps",
    ico: '<circle cx="12" cy="5" r="2.4"/><path d="M12 8v7M7 11h10M12 15l-4 6M12 15l4 6"/>',
    resume: `Surtout ${esc(tri[0][0].replace(" & étirements", ""))}${bas.length ? " · à travailler : " + esc(bas[1][0].replace(" & étirements", "")) : ""}`,
    corps: lignes + conseil + `<p class="note stPetit">Temps estimé : réparti à parts égales entre les exercices d'une séance.</p>`,
  };
}

function voletRessenti(list) {
  const a = list
    .filter(e => e.effort || e.energie)
    .sort((x, y) => x.date.localeCompare(y.date))
    .slice(-12);
  const ico = '<path d="M3 12h4l3-7 4 14 3-7h4"/>';
  if (a.length < 2)
    return {
      id: "res",
      titre: "Ressenti",
      ico,
      resume: "Note au moins 2 séances pour voir la courbe",
      corps: `<p class="note">Le ressenti vient du bilan noté en fin de séance (effort, énergie, gêne).</p>`,
    };
  const W = 320,
    H = 110,
    x = i => 12 + i * ((W - 24) / (a.length - 1)),
    y = v => H - 12 - ((v - 1) / 4) * (H - 24);
  const ligne = (k, cl) =>
    `<polyline class="${cl}" points="${a.map((e, i) => `${x(i).toFixed(1)},${y(e[k] || 1).toFixed(1)}`).join(" ")}"/>`;
  const grille = [1, 3, 5]
    .map(
      v =>
        `<line x1="0" x2="${W}" y1="${y(v)}" y2="${y(v)}" class="g"/><text x="${W}" y="${y(v) - 3}" text-anchor="end" class="rmut" font-size="9">${v}</text>`,
    )
    .join("");
  const moy = (arr, k) => (arr.length ? arr.reduce((t, e) => t + (e[k] || 0), 0) / arr.length : 0);
  const m = Math.floor(a.length / 2),
    dE = moy(a.slice(m), "energie") - moy(a.slice(0, m), "energie");
  const tendance = Math.abs(dE) < 0.3 ? "Énergie stable" : dE > 0 ? "Énergie en hausse" : "Énergie en baisse";
  return {
    id: "res",
    titre: "Ressenti",
    ico,
    resume: `${tendance} · effort moyen ${nombre(moy(a, "effort"))}/5`,
    corps: `<svg viewBox="0 0 ${W} ${H}" width="100%" class="stRes">${grille}${ligne("effort", "le")}${ligne("energie", "ln")}</svg><div class="stLl"><span><b></b>Effort</span><span><b class="n"></b>Énergie</span></div><p class="note stPetit">${a.length > 1 ? a.length + " dernières séances notées" : "Dernière séance notée"}.</p>`,
  };
}

function voletRecords(list) {
  const longue = list.reduce((b, e) => ((e.dur || 0) > (b ? b.dur || 0 : -1) ? e : b), null);
  const parSem = {};
  list.forEach(e => {
    const k = weekStart(e.date).getTime();
    parSem[k] = (parSem[k] || 0) + 1;
  });
  const [semK, semN] = Object.entries(parSem).sort((a, b) => b[1] - a[1] || b[0] - a[0])[0];
  const fin = new Date(+semK);
  fin.setDate(fin.getDate() + 6);
  const parTh = {};
  list.forEach(e => (parTh[e.theme] = (parTh[e.theme] || 0) + 1));
  const [thK, thN] = Object.entries(parTh).sort((a, b) => b[1] - a[1])[0];
  const thNom = THEMES[thK] ? THEMES[thK].name : thK;
  const cartes = [
    [
      "Plus longue",
      `${Math.round((longue.dur || 0) / 60)} min`,
      `${esc(THEMES[longue.theme] ? THEMES[longue.theme].name : longue.theme)} · ${dateCourte(longue.date)}`,
    ],
    ["Meilleure semaine", pl(semN, "séance"), `du ${dateCourte(+semK)} au ${dateCourte(fin)}`],
    [ST.theme === "all" ? "Thème favori" : "Ce thème", esc(thNom), pl(thN, "séance")],
  ];
  return {
    id: "rec",
    titre: "Records",
    ico: '<path d="M8 4h8v5a4 4 0 0 1-8 0V4ZM8 6H5v1a3 3 0 0 0 3 3M16 6h3v1a3 3 0 0 1-3 3M12 13v4M8 20h8"/>',
    resume: `Plus longue : ${Math.round((longue.dur || 0) / 60)} min · meilleure semaine : ${pl(semN, "séance")}`,
    corps: `<div class="stRec">${cartes.map(([t, v, s]) => `<div><span>${t}</span><b>${v}</b><small>${s}</small></div>`).join("")}</div>`,
  };
}

$("stPeriod").onchange = ev => {
  ST.period = +ev.target.value;
  renderStats();
};
$("stTheme").onchange = ev => {
  ST.theme = ev.target.value;
  renderStats();
};
function openStats() {
  pageEntiere("vStats", "stats");
  renderStats();
  tropheesLien();
  window.scrollTo(0, 0);
}
$("statsBtn").onclick = openStats;
$("histStats").onclick = openStats;
$("bilanStats").onclick = openStats;
$("statsBack").onclick = () => {
  $("vStats").classList.add("hidden");
  openHist();
};

// Historique : une ligne par séance, rangée par mois ; le détail et les actions s'ouvrent au toucher
const HIST_PAGE = 60;
let histVues = HIST_PAGE;
const histIcone = t => (THEME_FIG[t] ? progFig(THEME_FIG[t]).replace('class="pFig"', 'class="hFig"') : "");
function histLigne(e) {
  const niv = LEVELS[e.level] ? LEVELS[e.level].name : e.level,
    d = new Date(e.date),
    id = esc(e.id);
  const mesure = (nom, v) => `<span><b>${esc(v == null ? "–" : v)}<i>/5</i></b>${nom}</span>`;
  return `<details class="regCarte hi"><summary><span class="hIco th-${esc(e.theme)}" aria-hidden="true">${histIcone(e.theme)}</span><span class="regTxt"><b>${esc(THEMES[e.theme] ? THEMES[e.theme].name : e.theme)}</b><small>${d.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" })} · ${Math.round((e.dur || 0) / 60)} min · ${esc(niv)}</small></span><span class="regChev" aria-hidden="true"></span></summary>
    <div class="regCorps"><div class="hMes">${mesure("Effort", e.effort)}${mesure("Énergie", e.energie)}${mesure("Gêne", e.gene)}</div>
    ${e.note ? `<p class="hNote">« ${esc(e.note)} »</p>` : ""}
    <p>${(e.ex || []).map(esc).join(" · ")}</p>
    <div class="hiAct"><button class="reroll" data-redo="${id}">Refaire</button><button class="reroll" data-share="${id}">Partager</button><button class="hSuppr" data-del="${id}">Supprimer</button></div></div></details>`;
}
function renderHist() {
  const a = histLocal().sort((x, y) => y.date.localeCompare(x.date));
  const mins = Math.round(a.reduce((t, e) => t + (e.dur || 0), 0) / 60);
  const avg = a.length ? (a.reduce((t, e) => t + (e.effort || 0), 0) / a.length).toFixed(1).replace(".", ",") : "–";
  $("histStats").innerHTML =
    `<b>${a.length}</b> séance${a.length > 1 ? "s" : ""} · <b>${mins}</b> min au total · effort moyen <b>${avg}/5</b>` +
    (sbUser
      ? ""
      : compteInjoignable
        ? "<p>Hors connexion : tes séances seront envoyées à ton compte au retour du réseau.</p>"
        : "<p>Historique sur cet appareil. Connecte-toi pour le retrouver ailleurs.</p>");
  const mois = e => new Date(e.date).toLocaleDateString("fr-FR", { month: "long", year: "numeric" }),
    parMois = {};
  a.forEach(e => {
    const m = mois(e);
    parMois[m] = (parMois[m] || 0) + 1;
  });
  let dernier = "";
  $("histList").innerHTML = a.length
    ? a
        .slice(0, histVues)
        .map(e => {
          const m = mois(e),
            t = m === dernier ? "" : `<p class="lbl regTitre hMois">${m}<span>${pluriel(parMois[m], "séance")}</span></p>`;
          dernier = m;
          return t + histLigne(e);
        })
        .join("") + (a.length > histVues ? `<button class="reroll hPlus" data-plus>Voir les séances plus anciennes</button>` : "")
    : "<p class='note'>Aucune séance enregistrée pour l'instant.</p>";
}
