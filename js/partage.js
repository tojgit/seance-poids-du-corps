// Partage — carte de séance (image PNG) et texte, envoyés via le partage natif du téléphone.
// ============================================================================
// POUR CHANGER LE FORMAT DE LA CARTE, NE MODIFIER QUE L'OBJET CARTE CI-DESSOUS.
// - styles : les images proposées au partage (on swipe entre elles), dans l'ordre
// - champs : les infos de la séance ; historique : les infos de l'historique
// - couleurs, titre, signature, dimensions : mise en forme
// - Les données de santé (énergie, gêne) et les remarques ne sont JAMAIS partagées (voir resumeSeance).
// ============================================================================
const CARTE = {
  version: 3,
  largeur: 1080,
  hauteur: 1350, // format portrait
  titre: "Séance terminée",
  signature: "Séances poids du corps",
  // Les 3 images proposées au partage (on swipe de l'une à l'autre), dans l'ordre affiché
  styles: [
    ["affiche", "Affiche"],
    ["carnet", "Carnet"],
    ["orange", "Orange"],
  ],
  champs: ["date", "duree", "exercices", "effort"], // infos de la séance
  historique: ["depuis", "seances", "minutes"], // infos de l'historique
  couleurs: {
    encre: "#111111",
    papier: "#faf9f6",
    blanc: "#ffffff",
    clair: "#f5f5f2",
    gris: "#9a9890",
    mut: "#6f6d68",
    piste: "#efede7",
    accent: "#ef4f3b",
    jaune: "#ffd84d",
  },
  police: 'Archivo, "Arial", sans-serif',
  texte: 'Figtree, "Arial", sans-serif',
};
const LIBELLES_CHAMPS = {
  theme: "Thème",
  date: "Date",
  duree: "Durée",
  exercices: "Exercices",
  effort: "Effort ressenti",
  depuis: "Depuis le",
  seances: "Séances",
  minutes: "Temps total",
};

// Données partagées : uniquement ce qui valorise l'effort (jamais énergie, gêne, remarque)
function resumeSeance(e, hist, periode) {
  const h = hist || [e];
  const zones = zoneMinutes([e]);
  const premiere = h.reduce((m, x) => (!m || x.date < m ? x.date : m), null);
  const tri = h.slice().sort((x, y) => x.date.localeCompare(y.date));
  const pos = tri.findIndex(x => x.id === e.id),
    numero = pos < 0 ? tri.length + 1 : pos + 1;
  const lundi = weekStart(e.date).getTime(),
    jours = [0, 0, 0, 0, 0, 0, 0];
  let semN = 0;
  h.concat(h.some(x => x.id === e.id) ? [] : [e]).forEach(x => {
    const d = new Date(x.date);
    if (weekStart(d).getTime() === lundi) {
      jours[(d.getDay() + 6) % 7] = 1;
      semN++;
    }
  });
  return {
    theme: THEMES[e.theme] ? THEMES[e.theme].name : e.theme,
    niveau: LEVELS[e.level] ? LEVELS[e.level].name : e.level,
    date: new Date(e.date).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }),
    duree: Math.round((e.dur || 0) / 60),
    exercices: (e.ex || []).length,
    effort: e.effort || null,
    zones: RADAR_ZONES.map(n => zones[n] || 0),
    zonesTop: zonesTop(zones),
    numero: numero,
    semaine: { jours: jours, aujourdhui: (new Date(e.date).getDay() + 6) % 7, seances: semN },
    serie: serieJusqua(h, e.date),
    historique: {
      periode: periode === "annee" ? "annee" : "tout",
      annee: new Date(e.date).getFullYear(),
      depuis: premiere ? new Date(premiere).toLocaleDateString("fr-FR", { month: "long", year: "numeric" }) : "–",
      seances: h.length,
      minutes: Math.round(h.reduce((t, x) => t + (x.dur || 0), 0) / 60),
    },
  };
}

// Les 3 zones les plus travaillées pendant la séance, en % du temps
function zonesTop(z) {
  const tot = Object.values(z).reduce((t, v) => t + v, 0);
  if (!tot) return [];
  return RADAR_ZONES.map(n => [n.replace(" & étirements", ""), Math.round((z[n] / tot) * 100)])
    .filter(x => x[1] > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);
}
// Semaines d'affilée (au moins une séance) jusqu'à la semaine de la date donnée
function serieJusqua(h, date) {
  const sem = new Set(h.map(x => weekStart(x.date).getTime()));
  sem.add(weekStart(date).getTime());
  const w = weekStart(date);
  let n = 0;
  while (sem.has(w.getTime())) {
    n++;
    w.setDate(w.getDate() - 7);
  }
  return n;
}

function valeurChamp(r, c) {
  if (c === "theme") return `${r.theme} · ${r.niveau}`;
  if (c === "date") return r.date;
  if (c === "duree") return `${r.duree} min`;
  if (c === "exercices") return `${r.exercices} exercice${r.exercices > 1 ? "s" : ""}`;
  if (c === "effort") return r.effort ? `${r.effort}/5` : "–";
  if (c === "depuis") return r.historique.depuis;
  if (c === "seances") return `${r.historique.seances}`;
  if (c === "minutes") return `${r.historique.minutes} min`;
  return "";
}

function texteResume(r) {
  const lignes = [`${CARTE.titre} : ${r.theme} (${r.niveau})`];
  CARTE.champs.forEach(c => {
    if (c !== "theme") lignes.push(`${LIBELLES_CHAMPS[c]} : ${valeurChamp(r, c)}`);
  });
  const h = r.historique,
    ns = `${h.seances} séance${h.seances > 1 ? "s" : ""}`;
  lignes.push(
    h.periode === "annee"
      ? `En ${h.annee} : ${ns}, ${dureeTotale(h.minutes)} au total`
      : `Historique : ${ns} depuis ${h.depuis}, ${dureeTotale(h.minutes)} au total`,
  );
  lignes.push(CARTE.signature);
  return lignes.join("\n");
}

// Écrit un texte en réduisant la taille si besoin, pour qu'il tienne dans maxW
function texteAjuste(g, txt, x, y, maxW, taille, poids, police) {
  let t = taille;
  do {
    g.font = `${poids} ${t}px ${police || CARTE.police}`;
    t -= 2;
  } while (g.measureText(txt).width > maxW && t > 18);
  g.fillText(txt, x, y);
  return g.measureText(txt).width;
}
// Rectangle aux coins arrondis (chemin sans roundRect, compatible partout)
function rectArrondi(g, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}
// Logo de l'appli : anneau orange aux 3/4 + point (taille = côté du carré)
function dessinerLogo(g, x, y, taille, couleurAnneau, couleurPoint) {
  const k = taille / 48;
  g.save();
  g.lineCap = "round";
  g.lineWidth = 7 * k;
  g.strokeStyle = couleurAnneau;
  g.beginPath();
  g.arc(x + 24 * k, y + 24 * k, 19 * k, -Math.PI / 2, Math.PI, false);
  g.stroke();
  g.fillStyle = couleurPoint;
  g.beginPath();
  g.arc(x + 10.6 * k, y + 10.6 * k, 4.6 * k, 0, 2 * Math.PI);
  g.fill();
  g.restore();
}
// Une ligne faite de morceaux normaux et gras : [[texte,gras],…]
function ligneMixte(g, morceaux, x, y, taille, couleur, couleurGras, align) {
  const larg = morceaux.map(([t, b]) => {
    g.font = `${b ? 800 : 600} ${taille}px ${CARTE.texte}`;
    return g.measureText(t).width;
  });
  let cx = align === "right" ? x - larg.reduce((a, b) => a + b, 0) : x;
  morceaux.forEach(([t, b], i) => {
    g.font = `${b ? 800 : 600} ${taille}px ${CARTE.texte}`;
    g.fillStyle = b ? couleurGras : couleur;
    g.fillText(t, cx, y);
    cx += larg[i];
  });
}
const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? "s" : ""}`;
// Temps total lisible : « 45 min », « 3 h », « 12 h 05 »
const dureeTotale = m => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? " " + String(m % 60).padStart(2, "0") : ""}`);
// Infos d'historique (discrètes, sous la séance) selon la période choisie au partage
function infosHisto(r) {
  const h = r.historique,
    an = h.periode === "annee";
  return {
    titre: an ? `MON ANNÉE ${h.annee}` : "MON HISTORIQUE",
    chiffres: [
      [String(h.seances), h.seances > 1 ? "séances" : "séance"],
      [dureeTotale(h.minutes), "au total"],
    ],
    detail: an ? `${ordinal(r.numero)} séance de l'année` : `depuis ${h.depuis}`,
  };
}
const ordinal = n => (n === 1 ? "1re" : n + "e");

// Style « Affiche » : fond encre, durée géante, thème surligné, les 7 jours de la semaine
function carteAffiche(g, r, W, H) {
  const K = CARTE.couleurs,
    M = 90;
  g.fillStyle = K.encre;
  g.fillRect(0, 0, W, H);
  dessinerLogo(g, M, M, 96, K.accent, K.clair);
  g.fillStyle = K.gris;
  g.font = `700 30px ${CARTE.texte}`;
  g.textAlign = "right";
  g.fillText(r.date, W - M, M + 60);
  g.textAlign = "left";
  g.fillStyle = K.clair;
  g.font = `900 300px ${CARTE.police}`;
  const nb = String(r.duree);
  g.fillText(nb, M - 8, 560);
  const wn = g.measureText(nb).width;
  g.font = `900 90px ${CARTE.police}`;
  g.fillText("MIN", M + wn + 6, 560);
  g.font = `900 64px ${CARTE.police}`;
  const th = r.theme.toUpperCase();
  const wt = Math.min(g.measureText(th).width, W - 2 * M - 32);
  g.fillStyle = K.jaune;
  g.fillRect(M, 610, wt + 32, 88);
  g.fillStyle = K.encre;
  texteAjuste(g, th, M + 16, 676, W - 2 * M - 32, 64, 900);
  const det = [r.niveau, pluriel(r.exercices, "exercice")].concat(r.effort ? [`effort ${r.effort}/5`] : []).join(" · ");
  g.fillStyle = K.gris;
  texteAjuste(g, det, M, 760, W - 2 * M, 34, 600, CARTE.texte);
  const gap = 18,
    w = (W - 2 * M - gap * 6) / 7,
    y = 850;
  ["L", "M", "M", "J", "V", "S", "D"].forEach((l, i) => {
    const x = M + i * (w + gap),
      on = r.semaine.jours[i],
      auj = i === r.semaine.aujourdhui;
    if (auj) {
      rectArrondi(g, x - 9, y - 9, w + 18, 88, 26);
      g.fillStyle = K.accent;
      g.fill();
      rectArrondi(g, x - 4, y - 4, w + 8, 78, 22);
      g.fillStyle = K.encre;
      g.fill();
    }
    rectArrondi(g, x, y, w, 70, 18);
    g.fillStyle = on ? K.accent : "#26262a";
    g.fill();
    g.fillStyle = K.gris;
    g.font = `700 26px ${CARTE.texte}`;
    g.textAlign = "center";
    g.fillText(l, x + w / 2, y + 112);
    g.textAlign = "left";
  });
  const hi = infosHisto(r),
    hy = 1050;
  g.fillStyle = "#2a2a2e";
  g.fillRect(M, hy, W - 2 * M, 2);
  g.fillStyle = K.gris;
  g.font = `900 22px ${CARTE.police}`;
  g.fillText(hi.titre, M, hy + 56);
  ligneMixte(
    g,
    [
      [hi.chiffres[0][0], true],
      [" " + hi.chiffres[0][1] + "  ·  ", false],
      [hi.chiffres[1][0], true],
      [" " + hi.chiffres[1][1] + "  ·  " + hi.detail, false],
    ],
    M,
    hy + 104,
    30,
    K.gris,
    K.clair,
  );
  const pied = [
    [ordinal(r.semaine.seances) + " séance", true],
    [" cette semaine", false],
  ];
  if (r.serie > 1) pied.push([" · ", false], [r.serie + " semaines", true], [" d'affilée", false]);
  ligneMixte(g, pied, M, H - 80, 30, K.gris, K.clair);
}

// Style « Carnet » : clair comme l'appli, titre surligné, 3 chiffres, top 3 des zones
function carteCarnet(g, r, W, H) {
  const K = CARTE.couleurs,
    M = 80;
  g.fillStyle = K.papier;
  g.fillRect(0, 0, W, H);
  dessinerLogo(g, M, M, 96, K.accent, K.encre);
  g.fillStyle = K.mut;
  g.font = `700 30px ${CARTE.texte}`;
  g.fillText(r.date, M + 122, M + 60);
  g.font = `900 104px ${CARTE.police}`;
  [
    ["SÉANCE", 320],
    ["TERMINÉE", 430],
  ].forEach(([t, y]) => {
    const w = g.measureText(t).width;
    g.fillStyle = K.jaune;
    g.fillRect(M, y - 92, w + 28, 110);
    g.fillStyle = K.encre;
    g.fillText(t, M + 14, y);
  });
  g.fillStyle = K.mut;
  texteAjuste(g, `${r.theme} · ${r.niveau}`, M, 520, W - 2 * M, 36, 600, CARTE.texte);
  const ombre = () => {
    g.shadowColor = "rgba(0,0,0,.07)";
    g.shadowBlur = 34;
    g.shadowOffsetY = 12;
  };
  const sans = () => {
    g.shadowColor = "transparent";
    g.shadowBlur = 0;
    g.shadowOffsetY = 0;
  };
  const gap = 22,
    w = (W - 2 * M - 2 * gap) / 3,
    y = 580;
  [
    [String(r.duree), "minutes"],
    [String(r.exercices), r.exercices > 1 ? "exercices" : "exercice"],
    [r.effort ? r.effort + "/5" : "–", "effort"],
  ].forEach(([v, l], i) => {
    const x = M + i * (w + gap);
    ombre();
    rectArrondi(g, x, y, w, 170, 32);
    g.fillStyle = K.blanc;
    g.fill();
    sans();
    g.fillStyle = i === 2 ? K.accent : K.encre;
    texteAjuste(g, v, x + 30, y + 96, w - 60, 72, 900);
    g.fillStyle = K.mut;
    g.font = `600 26px ${CARTE.texte}`;
    g.fillText(l, x + 30, y + 140);
  });
  if (r.zonesTop.length) {
    const cy = y + 170 + 26,
      ch = 110 + r.zonesTop.length * 62;
    ombre();
    rectArrondi(g, M, cy, W - 2 * M, ch, 32);
    g.fillStyle = K.blanc;
    g.fill();
    sans();
    g.fillStyle = K.mut;
    g.font = `900 22px ${CARTE.police}`;
    g.fillText("ZONES TRAVAILLÉES", M + 40, cy + 58);
    const max = r.zonesTop[0][1] || 1;
    r.zonesTop.forEach(([n, p], i) => {
      const ly = cy + 112 + i * 62;
      g.fillStyle = K.encre;
      texteAjuste(g, n, M + 40, ly + 10, 190, 30, 600, CARTE.texte);
      const bx = M + 260,
        bw = W - 2 * M - 260 - 130;
      rectArrondi(g, bx, ly - 8, bw, 20, 10);
      g.fillStyle = K.piste;
      g.fill();
      rectArrondi(g, bx, ly - 8, Math.max(20, (bw * p) / max), 20, 10);
      g.fillStyle = K.accent;
      g.fill();
      g.fillStyle = K.mut;
      g.font = `700 26px ${CARTE.texte}`;
      g.textAlign = "right";
      g.fillText(p + " %", W - M - 40, ly + 10);
      g.textAlign = "left";
    });
  }
  const hi = infosHisto(r),
    hy = H - 200;
  g.fillStyle = "#e4e1d8";
  g.fillRect(M, hy - 46, W - 2 * M, 2);
  g.fillStyle = K.mut;
  g.font = `900 22px ${CARTE.police}`;
  g.fillText(hi.titre, M, hy);
  ligneMixte(
    g,
    [
      [hi.chiffres[0][0], true],
      [" " + hi.chiffres[0][1] + "  ·  ", false],
      [hi.chiffres[1][0], true],
      [" " + hi.chiffres[1][1], false],
    ],
    W - M,
    hy,
    28,
    K.mut,
    K.encre,
    "right",
  );
  g.fillStyle = K.mut;
  g.font = `700 28px ${CARTE.texte}`;
  g.fillText(CARTE.signature, M, H - 70);
  g.textAlign = "right";
  g.fillText(hi.detail.charAt(0).toUpperCase() + hi.detail.slice(1), W - M, H - 70);
  g.textAlign = "left";
}

// Style « Orange » : fond orange plein, grand anneau du logo, numéro de séance, durée géante
function carteOrange(g, r, W, H) {
  const K = CARTE.couleurs,
    M = 90;
  g.fillStyle = K.accent;
  g.fillRect(0, 0, W, H);
  g.save();
  g.globalAlpha = 0.16;
  dessinerLogo(g, W - 680, -160, 900, K.blanc, K.blanc);
  g.restore();
  g.fillStyle = K.blanc;
  g.globalAlpha = 0.85;
  g.font = `700 30px ${CARTE.texte}`;
  g.fillText(r.date, M, M + 30);
  g.globalAlpha = 1;
  const hi = infosHisto(r);
  g.globalAlpha = 0.8;
  g.font = `900 22px ${CARTE.police}`;
  g.fillText(hi.titre, M, M + 110);
  ligneMixte(
    g,
    [
      [hi.chiffres[0][0], true],
      [" " + hi.chiffres[0][1] + "  ·  ", false],
      [hi.chiffres[1][0], true],
      [" " + hi.chiffres[1][1] + (r.historique.periode === "annee" ? "" : "  ·  " + hi.detail), false],
    ],
    M,
    M + 154,
    30,
    K.blanc,
    K.blanc,
  );
  g.globalAlpha = 1;
  g.font = `900 64px ${CARTE.police}`;
  g.globalAlpha = 0.9;
  g.fillText(r.historique.periode === "annee" ? `SÉANCE N°${r.numero} DE ${r.historique.annee}` : `SÉANCE N°${r.numero}`, M, 520);
  g.globalAlpha = 1;
  g.font = `900 260px ${CARTE.police}`;
  g.fillText(String(r.duree), M - 6, 760);
  g.fillText("MIN", M - 6, 980);
  g.fillStyle = K.encre;
  texteAjuste(g, `${r.theme} · ${r.niveau}`.toUpperCase(), M, 1080, W - 2 * M, 72, 900);
  const chips = [pluriel(r.exercices, "exercice")]
    .concat(r.effort ? [`Effort ${r.effort}/5`] : [])
    .concat(r.zonesTop.length ? ["Surtout " + r.zonesTop[0][0].toLowerCase()] : []);
  let x = M;
  g.font = `700 30px ${CARTE.texte}`;
  chips.forEach(c => {
    const w = g.measureText(c).width + 52;
    if (x + w > W - M) return;
    rectArrondi(g, x, 1130, w, 64, 32);
    g.strokeStyle = "rgba(255,255,255,.75)";
    g.lineWidth = 3;
    g.stroke();
    g.fillStyle = K.blanc;
    g.fillText(c, x + 26, 1173);
    x += w + 16;
  });
  g.fillStyle = K.blanc;
  g.font = `700 30px ${CARTE.texte}`;
  g.fillText(CARTE.signature, M, H - 80);
  g.textAlign = "right";
  g.fillText(r.serie > 1 ? `${r.serie} semaines d'affilée` : `${ordinal(r.numero)} séance`, W - M, H - 80);
  g.textAlign = "left";
}

// Dessin d'une carte dans le style demandé (par défaut le premier de CARTE.styles)
async function dessinerCarte(r, style) {
  try {
    await Promise.all([
      document.fonts.load(`900 64px Archivo`),
      document.fonts.load(`700 30px Figtree`),
      document.fonts.load(`600 30px Figtree`),
    ]);
  } catch (e) {
    logErr("partage", e);
  }
  const c = document.createElement("canvas");
  c.width = CARTE.largeur;
  c.height = CARTE.hauteur;
  const g = c.getContext("2d"),
    W = CARTE.largeur,
    H = CARTE.hauteur;
  const s = style || CARTE.styles[0][0];
  (s === "carnet" ? carteCarnet : s === "orange" ? carteOrange : carteAffiche)(g, r, W, H);
  return new Promise((ok, ko) => c.toBlob(b => (b ? ok(b) : ko(new Error("carte non générée"))), "image/png"));
}

function telechargerImage(blob, nom) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nom;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
// Choix de l'image : les 3 styles côte à côte, on swipe (ou on touche les points), puis « Partager cette image ».
// Renvoie l'index choisi, ou null (annulé). Le dernier style choisi est proposé en premier la fois suivante.
function choisirImage(urls) {
  choisirImage.enregistrer = false;
  return new Promise(ok => {
    let dep = 0;
    try {
      dep = Math.max(
        0,
        CARTE.styles.findIndex(x => x[0] === localStorage.getItem("pdc-carte-style")),
      );
    } catch (e) {}
    const fond = document.createElement("div");
    fond.className = "sheetBg";
    fond.innerHTML = `<div class="sheet pSheet" role="dialog" aria-label="Choisir l'image à partager">
      <h3>Choisis ton image</h3>
      <div class="pCar" tabindex="0">${urls.map((u, i) => `<div class="pSlide"><img src="${u}" alt="Image ${CARTE.styles[i][1]}"></div>`).join("")}</div>
      <div class="pPoints">${CARTE.styles.map((s, i) => `<button data-i="${i}" aria-label="${s[1]}"></button>`).join("")}</div>
      <p class="pNom"></p>
      <button class="pSave" data-a="save"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>Enregistrer l'image</button>
      <div class="pAct"><button class="reroll" data-a="non">Annuler</button><button class="pGo" data-a="oui">Partager cette image</button></div></div>`;
    const car = fond.querySelector(".pCar"),
      pts = [...fond.querySelectorAll(".pPoints button")],
      nom = fond.querySelector(".pNom");
    let idx = dep,
      cible = null,
      minuteur = 0;
    const maj = () => {
      pts.forEach((p, i) => p.classList.toggle("on", i === idx));
      nom.textContent = `${CARTE.styles[idx][1]} · ${idx + 1}/${urls.length}`;
    };
    // Pendant un défilement lancé par l'appli (point touché), l'image visée reste choisie même si le défilement n'est pas fini
    const aller = (i, doux) => {
      idx = Math.max(0, Math.min(urls.length - 1, i));
      cible = idx;
      clearTimeout(minuteur);
      minuteur = setTimeout(() => {
        cible = null;
      }, 900);
      const sl = car.children[idx];
      car.scrollTo({ left: sl.offsetLeft - (car.clientWidth - sl.clientWidth) / 2, behavior: doux ? "smooth" : "auto" });
      maj();
    };
    ["pointerdown", "touchstart", "wheel"].forEach(t =>
      car.addEventListener(
        t,
        () => {
          cible = null;
        },
        { passive: true },
      ),
    );
    car.addEventListener(
      "scroll",
      () => {
        if (cible !== null) return;
        const c = car.scrollLeft + car.clientWidth / 2;
        let best = 0,
          d = 1e9;
        [...car.children].forEach((sl, i) => {
          const m = Math.abs(sl.offsetLeft + sl.clientWidth / 2 - c);
          if (m < d) {
            d = m;
            best = i;
          }
        });
        if (best !== idx) {
          idx = best;
          maj();
        }
      },
      { passive: true },
    );
    car.addEventListener("keydown", ev => {
      if (ev.key === "ArrowRight") aller(idx + 1, true);
      if (ev.key === "ArrowLeft") aller(idx - 1, true);
    });
    const fin = v => {
      fond.classList.remove("open");
      setTimeout(() => fond.remove(), 250);
      if (v !== null) {
        try {
          localStorage.setItem("pdc-carte-style", CARTE.styles[v][0]);
        } catch (e) {}
      }
      ok(v);
    };
    fond.onclick = ev => {
      if (ev.target === fond) return fin(null);
      const p = ev.target.closest("[data-i]");
      if (p) return aller(+p.dataset.i, true);
      const a = ev.target.closest("[data-a]");
      if (a) {
        if (a.dataset.a === "save") {
          choisirImage.enregistrer = true;
          return fin(idx);
        }
        fin(a.dataset.a === "oui" ? idx : null);
      }
      const sl = ev.target.closest(".pSlide");
      if (sl) {
        const i = [...car.children].indexOf(sl);
        if (i !== idx) aller(i, true);
      }
    };
    document.body.appendChild(fond);
    requestAnimationFrame(() => {
      fond.classList.add("open");
      aller(dep, false);
    });
  });
}

// Choix de la période d'historique à partager : tout l'historique ou l'année en cours.
// Renvoie "tout", "annee" ou null (annulé).
function choisirPeriode() {
  return new Promise(ok => {
    const fond = document.createElement("div");
    fond.className = "sheetBg";
    const annee = new Date().getFullYear();
    fond.innerHTML = `<div class="sheet" role="dialog" aria-label="Historique à partager">
      <h3 style="margin:4px 0 12px;font:800 20px Archivo;text-transform:uppercase;letter-spacing:.5px">Historique à partager</h3>
      <div class="themes">
        <button data-p="tout"><b>Tout l'historique</b><span>Depuis la première séance</span></button>
        <button data-p="annee"><b>Année ${annee}</b><span>Seulement cette année</span></button>
      </div>
      <button class="reroll" data-p="">Annuler</button></div>`;
    const fin = v => {
      fond.classList.remove("open");
      setTimeout(() => fond.remove(), 250);
      ok(v || null);
    };
    fond.onclick = ev => {
      if (ev.target === fond) fin(null);
      const b = ev.target.closest("[data-p]");
      if (b) fin(b.dataset.p);
    };
    document.body.appendChild(fond);
    requestAnimationFrame(() => fond.classList.add("open"));
  });
}

// Historique filtré selon la période choisie (la séance partagée est toujours incluse)
function historiquePour(e, periode) {
  const tout = histLocal();
  if (periode !== "annee") return tout;
  const an = new Date().getFullYear();
  const filtre = tout.filter(x => new Date(x.date).getFullYear() === an || x.id === e.id);
  return filtre.length ? filtre : [e];
}

// Partage : choix de l'image parmi les 3 styles, puis image + texte si le téléphone le permet,
// sinon téléchargement de l'image choisie
async function partagerSeance(e) {
  const periode = await choisirPeriode();
  if (!periode) return;
  const r = resumeSeance(e, historiquePour(e, periode), periode);
  const nom = `seance-${(e.date || "").slice(0, 10) || "carte"}.png`;
  let blobs;
  try {
    blobs = await Promise.all(CARTE.styles.map(s => dessinerCarte(r, s[0])));
  } catch (err) {
    logErr("partage", err);
    showToast("Impossible de créer l'image");
    return;
  }
  await envoyerImage(blobs, nom, CARTE.titre, texteResume(r));
}
// Choix parmi les images déjà dessinées (une par style), puis partage ou enregistrement
async function envoyerImage(blobs, nom, titre, texte) {
  const urls = blobs.map(b => URL.createObjectURL(b));
  const i = await choisirImage(urls);
  setTimeout(() => urls.forEach(u => URL.revokeObjectURL(u)), 10000);
  if (i === null) return;
  const blob = blobs[i];
  // 1.19.0 : « Enregistrer l'image » télécharge la carte dans le téléphone (galerie / Téléchargements)
  if (choisirImage.enregistrer) {
    telechargerImage(blob, nom);
    showToast("Image enregistrée");
    return;
  }
  const file = new File([blob], nom, { type: "image/png" });
  const data = { title: titre, text: texte, files: [file] };
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share(data);
    } catch (err) {
      if (err && err.name !== "AbortError") {
        logErr("partage", err);
        showToast("Partage impossible");
      }
    }
    return;
  }
  // Repli : téléchargement de l'image, texte copié si possible
  telechargerImage(blob, nom);
  try {
    await navigator.clipboard.writeText(data.text);
    showToast("Image téléchargée, texte copié");
  } catch (err) {
    showToast("Image téléchargée");
  }
}
