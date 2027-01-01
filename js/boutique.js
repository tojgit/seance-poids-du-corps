// 1.48.0 : la boutique de l'éclair du jour. On essaie tout avant de prendre ; rien ne se paie en argent, rien n'est tiré au hasard.
// Les objets en place habillent toute l'appli : couleurs et décor du personnage (js/perso.js), fin de séance (js/historique.js).
const BOU_ECLAIR = "M13.6 2 4.8 13.6h5.9L9.6 22l9.1-12h-6.1z";
const bouTeinte = (bas, haut, vif, bord) => ({ ...PERSO_NEON, bas, haut, vif, sem: haut, bord });
const BOU_OBJETS = [
  // Au départ : gris, une seule teinte. Seuls les muscles qui travaillent restent en orange, pour comprendre le mouvement
  {
    id: "simple",
    r: "perso",
    nom: "Simple",
    prix: 0,
    f: "linear-gradient(#c3c8d1,#737a87)",
    t: {
      ...bouTeinte([0.13, 0.145, 0.17], [0.13, 0.145, 0.17], [0.85, 0.16, 0.03], [0.12, 0.13, 0.16]),
      peau: [0.085, 0.095, 0.115],
      sem: [0.13, 0.145, 0.17],
      arete: [0.2, 0.22, 0.26],
      obj2: [0.3, 0.32, 0.36],
    },
  },
  { id: "neon", r: "perso", nom: "Néon", prix: 80, f: "linear-gradient(#35c4ff,#ff3f80)", t: PERSO_NEON },
  {
    id: "braise",
    r: "perso",
    nom: "Braise",
    prix: 80,
    f: "linear-gradient(#ffc53d,#f0321e)",
    t: bouTeinte([1, 0.03, 0.01], [1, 0.45, 0.04], [1, 0.75, 0.2], [0.62, 0.22, 0.1]),
  },
  {
    id: "menthe",
    r: "perso",
    nom: "Menthe",
    prix: 80,
    f: "linear-gradient(#b9ffdc,#10a878)",
    t: bouTeinte([0.01, 0.45, 0.22], [0.35, 1, 0.6], [1, 0.5, 0.05], [0.1, 0.5, 0.36]),
  },
  {
    id: "orage",
    r: "perso",
    nom: "Orage",
    prix: 200,
    f: "linear-gradient(#ffe14d,#6c35e8)",
    t: bouTeinte([0.2, 0.04, 1], [1, 0.72, 0.06], [1, 0.1, 0.5], [0.36, 0.2, 0.72]),
  },
  {
    id: "or",
    r: "perso",
    nom: "Tout en or",
    prix: 400,
    f: "linear-gradient(135deg,#fff3b8,#d99a1b 55%,#8a5708)",
    t: { ...bouTeinte([0.9, 0.38, 0.03], [1, 0.66, 0.16], [1, 0.9, 0.5], [0.72, 0.5, 0.14]), peau: [0.19, 0.095, 0.012] },
  },
  { id: "jaune", r: "eclair", nom: "Jaune", prix: 0, c: "#f5a91c" },
  { id: "rose", r: "eclair", nom: "Rose", prix: 80, c: "#f0487f" },
  { id: "cyan", r: "eclair", nom: "Bleu", prix: 80, c: "#19a9d0" },
  {
    id: "mystere",
    r: "bonus",
    nom: "Séance mystère",
    prix: 200,
    e: "?",
    d: "Les exercices restent cachés. Tu les découvres un par un, pendant la séance.",
    m: "mystere",
  },
  {
    id: "minute",
    r: "bonus",
    nom: "Défi minute",
    prix: 80,
    e: "60″",
    d: "Un seul mouvement, 60 secondes. Note ton score, puis essaie de le battre.",
    m: "burpees",
  },
  {
    id: "pile",
    r: "bonus",
    nom: "Pile en plus",
    prix: 60,
    e: "+1",
    d: "Recharge une pile de secours, pour un jour oublié. Deux piles au maximum.",
  },
  { id: "calme", r: "coach", nom: "Bienveillant", prix: 0, e: "♥", d: "« Beau travail. Prends le temps de souffler. »" },
  { id: "pote", r: "coach", nom: "Le pote", prix: 80, e: "Hé", d: "« T'as vu ça ? Ton canapé doit être jaloux. »" },
  { id: "sergent", r: "coach", nom: "Le sergent", prix: 200, e: "!", d: "« Séance terminée, soldat ! Demain, même heure ! »" },
  { id: "studio", r: "decor", nom: "Studio", prix: 0, f: "#232a45" },
  { id: "toits", r: "decor", nom: "Toits, la nuit", prix: 200, f: "linear-gradient(#1b1f4b 45%,#5a3f8c 46% 60%,#0c0e20 61%)" },
  { id: "plage", r: "decor", nom: "Plage, le soir", prix: 200, f: "linear-gradient(#3c2461,#c4506c 52%,#15506a 53% 72%,#5d4640 73%)" },
  { id: "ring", r: "decor", nom: "Ring", prix: 200, f: "repeating-linear-gradient(#181229 0 9px,#f0487f 9px 12px)" },
  {
    id: "lune",
    r: "decor",
    nom: "Sur la Lune",
    prix: 400,
    f: "radial-gradient(circle at 68% 30%,#4f9be8 0 8px,#05060f 9px 20px,#05060f 60%),#05060f",
  },
  { id: "etoile", r: "geste", nom: "Saut en étoile", prix: 0, e: "★", m: "jacks" },
  { id: "boxeur", r: "geste", nom: "Boxeur", prix: 80, e: "KO", m: "boxe" },
  { id: "patineur", r: "geste", nom: "Patineur", prix: 80, e: "↔", m: "skaters" },
  { id: "fusee", r: "geste", nom: "Fusée", prix: 200, e: "↑", m: "squatSaute" },
  { id: "anneau", r: "fete", nom: "Anneau", prix: 0, f: "radial-gradient(#141829 46%,#f5a91c 50% 60%,#141829 64%)" },
  { id: "etincelles", r: "fete", nom: "Étincelles", prix: 200, f: "repeating-conic-gradient(#ffcf4a 0 9deg,#141829 9deg 36deg)" },
];
const BOU_ONGLETS = [
  ["Bonus", { bonus: "Nouvelles façons de jouer", coach: "Ton du coach" }],
  ["Décors", { decor: "Où tu t'entraînes" }],
  ["Victoire", { geste: "Geste du personnage en fin de séance", fete: "Effet de lumière" }],
  ["Couleurs", { perso: "Personnage", eclair: "Éclair" }],
];
const bouAlea = (i, n) => (((i * 7919 + 13) % 997) / 997) * n;
// Couleur des ronds en style : la feuille du bonhomme en bâtons (.fig circle) ne doit pas les repeindre
const bouEtoiles = n =>
  Array.from(
    { length: n },
    (_, i) =>
      `<circle cx="${bouAlea(i, 400).toFixed(0)}" cy="${bouAlea(i * 3 + 5, 380).toFixed(0)}" r="${i % 4 ? 0.9 : 1.6}" style="fill:#fff" opacity="${i % 3 ? 0.5 : 0.9}"/>`,
  ).join("");
const BOU_DECORS = {
  studio: "",
  toits: `<defs><linearGradient id="gT" x2="0" y2="1"><stop stop-color="#10123a"/><stop offset=".8" stop-color="#5a3f8c"/></linearGradient></defs><path fill="url(#gT)" d="M0 0h400v500H0z"/>${bouEtoiles(40)}<circle cx="322" cy="322" r="17" style="fill:#fff0c9"/>${[38, 62, 44, 80, 52, 96, 40, 70, 48, 86, 58].map((h, i) => `<path fill="#191b3d" d="M${i * 38 - 6} ${424 - h}h36v${h + 20}h-36z"/>${[0, 1, 2, 3, 4, 5].map(k => ((i + k * 2) % 3 ? "" : `<path fill="#ffcf6b" d="M${i * 38 + 1 + (k % 2) * 13} ${431 - h + Math.floor(k / 2) * 14}h6v7h-6z"/>`)).join("")}`).join("")}<path fill="#0c0e20" d="M0 430h400v70H0z"/><path fill="#262a4d" d="M0 426h400v6H0z"/>`,
  plage: `<defs><linearGradient id="gP" x2="0" y2="1"><stop stop-color="#1d1842"/><stop offset=".55" stop-color="#6d2f6b"/><stop offset=".82" stop-color="#d0586a"/></linearGradient></defs><path fill="url(#gP)" d="M0 0h400v500H0z"/><circle cx="92" cy="404" r="30" style="fill:#ffb469"/><path fill="#123f58" d="M0 404h400v50H0z"/><path stroke="#ffb469" stroke-width="2.5" stroke-linecap="round" opacity=".75" d="M68 412h48M76 420h32M82 428h20"/><path fill="#3f3138" d="M0 444q100-9 200 0t200-2v60H0z"/><path fill="none" stroke="#150f26" stroke-width="7" stroke-linecap="round" d="M352 456q-4-62 8-112"/><path fill="#150f26" d="M360 344q-36-22-58 8 32-10 58-8zm0 0q-16-36-50-28 34 8 50 28zm0 0q10-36 42-32-26 10-42 32zm0 0q34-14 48 14-22-14-48-14z"/>`,
  ring: `<defs><radialGradient id="gR" cy=".72"><stop stop-color="#4b2a68"/><stop offset="1" stop-color="#0d0a1a"/></radialGradient></defs><path fill="url(#gR)" d="M0 0h400v500H0z"/><path fill="#fff" opacity=".07" d="M60 0h50l90 460H40zM340 0h-50l-90 460h160z"/>${Array.from({ length: 26 }, (_, i) => `<circle cx="${i * 16}" cy="${352 + (i % 3) * 7}" r="8" style="fill:#171126"/>`).join("")}<path fill="#171126" d="M0 360h400v60H0z"/><path stroke="#f0487f" stroke-width="4" d="M0 354h400"/><path stroke="#f5f3ee" stroke-width="4" d="M0 378h400"/><path stroke="#35c4ff" stroke-width="4" d="M0 402h400"/><path fill="#d9d5e6" d="M22 338h10v92H22zM368 338h10v92h-10z"/><path fill="#211a38" d="M0 424h400v76H0z"/>`,
  lune: `<path fill="#05060f" d="M0 0h400v500H0z"/>${bouEtoiles(90)}<circle cx="318" cy="340" r="27" style="fill:#2f78d0"/><path fill="#58b26e" d="M300 328q14-12 24-4t-4 14-14 6-6-16zm22 22q12-8 18 0-4 12-14 14z"/><path fill="#3b3d4b" d="M0 426q90-22 200-10t200-4v90H0z"/><g fill="#2a2c38"><ellipse cx="56" cy="446" rx="28" ry="6"/><ellipse cx="342" cy="452" rx="36" ry="7"/><ellipse cx="128" cy="480" rx="22" ry="5"/></g>`,
};

// Des identifiants propres à chaque dessin : un dégradé d'une page cachée ne sert pas à une autre
const bouSvgDecor = (id, n, cadre = "0 0 400 500") =>
  `<svg viewBox="${cadre}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${BOU_DECORS[id].replace(/id="(g.)"/g, `id="$1-${n}"`).replace(/url\(#(g.)\)/g, `url(#$1-${n})`)}</svg>`;
function bouDecor(boite, id, n) {
  let d = boite.querySelector(":scope > .decor");
  if (!d) {
    d = document.createElement("div");
    d.className = "decor";
    d.setAttribute("aria-hidden", "true");
    boite.prepend(d);
  }
  if (d.dataset.d === id) return;
  d.dataset.d = id;
  d.innerHTML = BOU_DECORS[id] ? bouSvgDecor(id, n) : "";
}
const bouObjet = id => BOU_OBJETS.find(o => o.id === id),
  bouAMoi = o => !o.prix || o.id in ECL.a;
// Objet en place dans un rayon ; celui de départ si le choix reçu n'est pas (ou plus) à nous
function bouMis(r) {
  const o = bouObjet(ECL.mis[r]);
  return o && o.r === r && bouAMoi(o) ? o : bouObjet(ECL_DEPART[r]);
}
let bouOnglet = 0,
  bouChoix = null,
  bouCompte = false,
  bouFaitT = 0,
  bouMystT = 0;
const bouOuverte = () => $("bout").classList.contains("vu");
// Couleurs du personnage : celles essayées dans la boutique, sinon celles en place
const bouTeintes = () => (bouOuverte() && bouChoix && bouChoix.r === "perso" ? bouChoix : bouMis("perso")).t;

// ---------- Scène ----------
function bouJouer(mouv) {
  PERSO.vitrines.bout = { boite: $("bScene"), mouv, debut: performance.now() };
}
// Séance mystère : un mouvement différent toutes les deux secondes, caché puis nommé
const BOU_MYST = ["squat", "mountain", "fentes", "boxe", "superman"];
function bouMontrer(o) {
  clearInterval(bouMystT);
  const bu = $("bulle"),
    su = $("surp");
  bu.hidden = !o || !o.d;
  bu.textContent = (o && o.d) || "";
  if (o && o.m === "mystere") {
    let i = 0;
    const un = () => {
      const m = BOU_MYST[i++ % BOU_MYST.length];
      bouJouer(m);
      su.textContent = EX[m].name;
      su.hidden = false;
      $("bScene").classList.remove("devoile");
      void su.offsetWidth;
      $("bScene").classList.add("devoile");
    };
    un();
    bouMystT = setInterval(un, 2600);
    return;
  }
  su.hidden = true;
  $("bScene").classList.remove("devoile");
  bouJouer((o && o.m) || bouMis("geste").m);
}
function bouGerbes(boite, duree) {
  if (finCalme()) return;
  boite.querySelectorAll(".gerbe").forEach(x => x.remove());
  const c = document.createElement("canvas");
  c.className = "gerbe";
  c.setAttribute("aria-hidden", "true");
  boite.append(c);
  Etincelles.creer(c).jouer(duree);
}
function bouFete(boite, id) {
  boite.querySelectorAll(".eclAnneau,.gerbe").forEach(x => x.remove());
  if (id === "etincelles") {
    bouGerbes(boite, 2.6);
    return;
  }
  const a = document.createElement("i");
  a.className = "eclAnneau";
  boite.querySelector(".decor").after(a);
  setTimeout(() => a.remove(), 3600);
}

// ---------- Images : de vraies photos du personnage, prises à la première ouverture ----------
const BOU_PHOTOS = {};
function bouPhotos() {
  if (BOU_PHOTOS.etoile || !PERSO.pret) return;
  const c = document.createElement("canvas");
  c.width = 300;
  c.height = 225;
  const g = c.getContext("2d");
  const photo = (cle, mouv, t, teintes, buste) => {
    const M = PERSO_MOUV[mouv];
    PERSO.canvas.width = c.width;
    PERSO.canvas.height = c.height;
    PERSO.scene.muscles(M.muscles);
    const cam = { ...PERSO.moteur.cadrer(M, c.width / c.height, buste ? 0.45 : M.cam.y) };
    if (buste) {
      cam.c = [0, 1.28, 0];
      cam.d *= 0.5;
    }
    PERSO.scene.dessiner(PERSO.moteur.aLInstant(M, t), cam, teintes, M.obj, t);
    g.clearRect(0, 0, c.width, c.height);
    g.drawImage(PERSO.canvas, 0, 0);
    BOU_PHOTOS[cle] = c.toDataURL();
  };
  try {
    for (const o of BOU_OBJETS) if (o.r === "perso") photo(o.id, "jacks", 0.02, o.t, true);
    const gris = bouObjet("simple").t;
    photo("etoile", "jacks", 0.55, gris);
    photo("boxeur", "boxe", 0.35, gris);
    photo("patineur", "skaters", 0.5, gris);
    photo("fusee", "squatSaute", 0.9, gris);
    photo("minute", "burpees", 0.9, gris);
    photo("mystere", "fentes", 0.9, gris);
    const e = document.createElement("canvas");
    e.width = 300;
    e.height = 225;
    Etincelles.creer(e).photo();
    BOU_PHOTOS.etincelles = e.toDataURL();
  } catch (e) {
    logErr("boutique", e);
  }
  // Le personnage reprend son cadrage et ses muscles à la prochaine image
  PERSO.ex = PERSO.cam = null;
}
const BOU_MOTS = { calme: "Beau travail.", pote: "T'as vu ça ?", sergent: "Soldat\u00a0!" };
const BOU_STUDIO =
  '<svg viewBox="0 0 400 300" aria-hidden="true"><path fill="#161b30" d="M0 205h400v95H0z"/><path fill="#fff" opacity=".1" d="M180 0h40l100 236H80z"/><ellipse cx="200" cy="236" rx="120" ry="24" fill="#8d9ccc" opacity=".4"/><path fill="#0b0e1b" d="M176 0h48l8 20h-64z"/></svg>';
function bouImage(o) {
  const ph = BOU_PHOTOS[o.id] ? `<img src="${BOU_PHOTOS[o.id]}" alt="">` : o.f ? `<i class="bouTeinte" style="background:${o.f}"></i>` : "";
  if (o.r === "decor") return BOU_DECORS[o.id] ? bouSvgDecor(o.id, "v" + o.id, "0 262 400 238") : BOU_STUDIO;
  if (o.r === "eclair")
    return `<svg class="grand" viewBox="0 0 24 24" aria-hidden="true" style="--c:${o.c}"><path d="${BOU_ECLAIR}"/></svg>`;
  if (o.r === "coach") return `<q class="${o.id}">${BOU_MOTS[o.id]}</q>`;
  if (o.id === "anneau") return '<i class="ann2"></i>';
  if (o.id === "pile") return '<span class="gpile"><i></i><i></i><i></i></span>';
  if (o.id === "mystere") return `${ph}<em>?</em>`;
  if (o.id === "minute") return `${ph}<em class="mn">60 s</em>`;
  return ph;
}

// ---------- Ouvrir, essayer, prendre ----------
function bouOuvrir() {
  bouChoix = null;
  $("eclMot").classList.remove("vu");
  // Personnage pas encore arrivé : les images suivent dès qu'il est là
  if (PERSO.pret) bouPhotos();
  else
    chargerPerso().then(() => {
      if (!bouOuverte()) return;
      bouPhotos();
      bouAfficher();
    });
  $("bout").classList.add("vu");
  $("bout").scrollTop = 0;
  PERSO.tour = 0;
  bouMontrer(null);
  bouAfficher();
  $("bX").focus({ preventScroll: true });
}
function bouFermer() {
  if (!bouOuverte()) return;
  clearInterval(bouMystT);
  $("bout").classList.remove("vu");
  $("bScene")
    .querySelectorAll(".eclAnneau,.gerbe")
    .forEach(x => x.remove());
  delete PERSO.vitrines.bout;
  bouChoix = null;
  eclAfficher();
}
$("bX").onclick = bouFermer;
addEventListener("keydown", e => {
  if (e.key === "Escape" && !document.querySelector(".sheetBg.open")) bouFermer();
});
$("rayons").onclick = e => {
  const k = e.target.closest("[data-id]");
  if (!k) return;
  bouChoix = bouObjet(k.dataset.id);
  clearTimeout(bouFaitT);
  $("achat").className = "";
  if (bouAMoi(bouChoix) && bouChoix.r !== "bonus") {
    ECL.mis[bouChoix.r] = bouChoix.id;
    eclSauver(true);
  } else bouAfficher();
  $("rayons").querySelector(`[data-id="${bouChoix.id}"]`).focus({ preventScroll: true });
  bouMontrer(bouChoix);
  if (bouChoix.r === "fete") bouFete($("bScene"), bouChoix.id);
};
$("onglets").onclick = e => {
  const o = e.target.closest("[data-o]");
  if (!o) return;
  bouOnglet = +o.dataset.o;
  bouChoix = null;
  bouMontrer(null);
  bouAfficher();
  $("bout").scrollTop = 0;
  $("onglets").children[bouOnglet].focus({ preventScroll: true });
};
function bouCompter(de, a) {
  const t0 = performance.now();
  bouCompte = true;
  const pas = t => {
    const k = Math.min(1, Math.max(0, (t - t0) / 700));
    $("solde").textContent = Math.round(de + (a - de) * (1 - (1 - k) ** 3));
    if (k < 1) requestAnimationFrame(pas);
    else {
      bouCompte = false;
      $("solde").textContent = eclWatts();
    }
  };
  requestAnimationFrame(pas);
}
$("achat").onclick = () => {
  const o = bouChoix;
  if (!o) return;
  // Bonus déjà pris : le même bouton le lance
  if (bouAMoi(o)) {
    if (o.id === "mystere") mystereLancer();
    if (o.id === "minute") defiChoisir();
    return;
  }
  const avant = eclWatts();
  if (avant < o.prix || (o.id === "pile" && eclBilan().piles >= ECL_PILES)) return;
  if (o.id === "pile") ECL.p[new Date().toISOString()] = o.prix;
  else ECL.a[o.id] = o.prix;
  if (o.r !== "bonus") ECL.mis[o.r] = o.id;
  vib([20, 60, 40]);
  eclSauver(true);
  bouCompter(avant, eclWatts());
  const sc = $("bScene");
  sc.classList.remove("gagne");
  void sc.offsetWidth;
  sc.classList.add("gagne");
  bouGerbes(sc, 0.5);
  const a = $("achat");
  a.hidden = false;
  a.className = "fait";
  a.textContent = o.id === "pile" ? "Pile rechargée" : "C'est à toi";
  clearTimeout(bouFaitT);
  bouFaitT = setTimeout(() => {
    a.className = "";
    bouAfficher();
  }, 1700);
};
function bouAfficher() {
  // Le personnage s'entraîne dans ce décor partout : vignette du minuteur, fiche du mouvement, fin de séance
  const decor = bouMis("decor").id;
  bouDecor($("figMini").parentElement, decor, "mini");
  bouDecor($("fig").parentElement, decor, "fiche");
  bouDecor($("finScene"), decor, "fin");
  if (!bouOuverte()) return;
  const essai = r => (bouChoix && bouChoix.r === r ? bouChoix.id : bouMis(r).id),
    B = eclBilan(),
    W = eclWatts();
  document.documentElement.dataset.eclair = essai("eclair");
  bouDecor($("bScene"), essai("decor"), "bout");
  $("onglets").innerHTML = BOU_ONGLETS.map(
    ([n], i) => `<button role="tab" data-o="${i}" aria-selected="${i === bouOnglet}">${n}</button>`,
  ).join("");
  if (!bouCompte) $("solde").textContent = W;
  $("eclSerie").innerHTML = `<b>${eclJours(B.serie)}</b><small>record ${B.record}</small>`;
  $("bSem").innerHTML = eclSemaine(B);
  $("piles").innerHTML = [1, 2].map(i => `<i class="pile ${i <= B.piles ? "ok" : ""}"></i>`).join("");
  $("piles").setAttribute("aria-label", `${B.piles} pile${B.piles > 1 ? "s" : ""} de secours sur ${ECL_PILES}`);
  $("rayons").innerHTML = Object.entries(BOU_ONGLETS[bouOnglet][1])
    .map(
      ([r, n]) =>
        `<section class="rayon r-${r}"><h2>${n}</h2><div class="objs">${BOU_OBJETS.filter(o => o.r === r)
          .map(o => {
            const moi = bouAMoi(o),
              part = Math.min(100, (W / o.prix) * 100),
              etat =
                r !== "bonus" && bouMis(r).id === o.id
                  ? '<span class="px porte">En place</span>'
                  : moi
                    ? `<span class="px">${r === "bonus" ? "À toi, lance-le" : "À toi"}</span>`
                    : `<span class="px prix"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="${BOU_ECLAIR}"/></svg>${o.prix}${part < 100 ? `<i class="part"><i style="width:${part}%"></i></i>` : ""}</span>`;
            return `<button class="obj ${moi ? "moi" : ""}" data-id="${o.id}" aria-pressed="${r === "bonus" ? bouChoix === o : essai(r) === o.id}"><span class="vue v-${o.r} v-${o.id}">${bouImage(o)}</span><b>${o.nom}</b>${etat}</button>`;
          })
          .join("")}</div></section>`,
    )
    .join("");
  const a = $("achat"),
    o = bouChoix,
    lancer = !!o && o.r === "bonus" && bouAMoi(o),
    manque = o && !lancer ? o.prix - W : 0,
    plein = !!o && o.id === "pile" && B.piles >= ECL_PILES;
  if (a.className === "fait") return;
  a.hidden = !o || (bouAMoi(o) && !lancer);
  a.classList.toggle("non", manque > 0 || plein);
  if (!a.hidden)
    a.textContent = lancer
      ? o.id === "mystere"
        ? "Lancer une séance mystère"
        : "Choisir mon mouvement"
      : plein
        ? "Tes deux piles sont déjà pleines"
        : manque > 0
          ? `Encore ${manque} watts : ${Math.ceil(manque / ECL_GAIN.seance)} séance${manque > ECL_GAIN.seance ? "s" : ""}`
          : `Prendre pour ${o.prix} watts`;
}

// ---------- Fin de séance enregistrée ----------
const COACH = {
  calme: [
    "Beau travail. Prends le temps de souffler.",
    "Bravo. Ton corps te dira merci.",
    "C'est fait, et c'est bien. Repose-toi.",
    "Chaque séance compte, celle-ci aussi.",
    "Tu peux être content de toi.",
  ],
  pote: [
    "T'as vu ça ? Ton canapé doit être jaloux.",
    "Franchement, respect. Allez, à la douche !",
    "Ça, c'est fait. On dit quoi ? On dit bravo.",
    "Tes muscles ont déposé une plainte. Classée sans suite.",
    "Même pas mal ! Bon, demain peut-être un peu.",
  ],
  sergent: [
    "Séance terminée, soldat ! Demain, même heure !",
    "Mission accomplie ! Rompez !",
    "Pas mal, recrue ! J'ai failli sourire !",
    "Le tapis demande grâce ! Accordée, pour aujourd'hui !",
    "Objectif atteint ! Hydratation immédiate, exécution !",
  ],
};
// g : ce que la séance a rapporté (eclSeance), null si une autre a déjà été récompensée aujourd'hui
function bouVictoire(g) {
  const textes = COACH[bouMis("coach").id];
  // Téléphone sans personnage 3D : la coche habituelle reste
  $("finVic").classList.toggle("sans", !PERSO.pret);
  $("finVic").classList.remove("hidden");
  $("finGain").innerHTML = g ? `+${g.watts} <small>watts</small>` : "";
  $("finMot").textContent = textes[Math.floor(Math.random() * textes.length)];
  $("finPile").textContent = g
    ? [g.retour && "Content de te revoir : 20 watts en plus.", g.pile && "Une pile de secours rechargée."].filter(Boolean).join(" ")
    : "Une seule séance par jour rapporte des watts. Pense à te reposer.";
  if (!PERSO.pret) return;
  PERSO.tour = 0;
  PERSO.vitrines.fin = { boite: $("finScene"), mouv: bouMis("geste").m, debut: performance.now() };
  bouFete($("finScene"), bouMis("fete").id);
}
bouAfficher();
