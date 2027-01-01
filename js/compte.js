// Compte, synchronisation et données — découpé depuis index.html (ordre de chargement : voir index.html)
const SB_URL = "https://hixtbrwowdwakgfgfudy.supabase.co";
const SB_KEY = "sb_publishable_KYvGRMUD-PLFOS8tV37jYw_qSRP4pxc";
let sbRate = 0,
  sb = null,
  sbUser = null,
  syncT = null,
  applying = false,
  syncing = false;
async function getSB() {
  if (!sb) {
    // Hébergé avec l'appli (vendor/). Le navigateur garde en mémoire un chargement raté : on change d'adresse pour réessayer
    const url = new URL("vendor/supabase.js" + (sbRate ? "?essai=" + sbRate : ""), document.baseURI).href;
    try {
      const m = await import(url);
      sb = sb || m.createClient(SB_URL, SB_KEY);
    } catch (e) {
      sbRate++;
      throw e;
    }
  }
  return sb;
}
function snapshot() {
  return { mat: MAT, excl: [...EXCL], eq, theme, level, prog: PROG, tro: TRO, but: objectif(), ecl: ECL, ts: { ...TS } };
}
function cloudSave() {
  if (!sbUser || applying) return;
  clearTimeout(syncT);
  syncT = setTimeout(async () => {
    try {
      const c = await getSB();
      await c.from("profiles").upsert({ user_id: sbUser.id, data: snapshot(), updated_at: new Date().toISOString() });
    } catch (e) {
      logErr("profil", e);
    }
  }, 800);
}
function applyData(d) {
  // Fusion par réglage : la valeur la plus récente (horodatage) l'emporte
  const rts = d.ts || {};
  // Un réglage sans horodatage vient d'une ancienne version : le serveur fait foi
  const newer = k => !rts[k] || rts[k] >= (TS[k] || "");
  applying = true;
  try {
    if (newer("mat") && d.mat && typeof d.mat === "object") {
      MAT = d.mat;
      TS.mat = rts.mat || TS.mat || "";
      try {
        localStorage.setItem("pdc-mat", JSON.stringify(MAT));
      } catch (e) {
        logErr("stockage", e);
      }
    }
    if (newer("excl") && Array.isArray(d.excl)) {
      EXCL = new Set(d.excl);
      TS.excl = rts.excl || TS.excl || "";
      saveEx();
    }
    if (newer("choice") && (d.theme || d.level || d.eq)) {
      if (d.eq && typeof d.eq === "object") eq = d.eq;
      if (THEMES[d.theme]) theme = d.theme;
      if (LEVELS[d.level]) level = d.level;
      TS.choice = rts.choice || TS.choice || "";
      try {
        localStorage.setItem("pdc-choice", JSON.stringify({ t: theme, l: level, e: eq }));
      } catch (e) {
        logErr("stockage", e);
      }
    }
    // Un programme sans horodatage n'a jamais été lancé : il n'efface pas celui commencé sans compte
    if (rts.prog && newer("prog") && d.prog && typeof d.prog === "object") {
      TS.prog = rts.prog || TS.prog || "";
      progAppliquer(d.prog);
    }
    tropheesFusion(d.tro);
    eclFusion(d.ecl, rts.ecl);
    // Objectif de minutes par semaine (Mes stats)
    if (rts.but && newer("but") && +d.but > 0) {
      TS.but = rts.but;
      try {
        localStorage.setItem("pdc-objectif", +d.but);
      } catch (e) {
        logErr("stockage", e);
      }
    }
    try {
      localStorage.setItem("pdc-ts", JSON.stringify(TS));
    } catch (e) {
      logErr("stockage", e);
    }
    pending = tirageDe(theme);
  } finally {
    applying = false;
  }
  choose();
}
function claimLocal(uid) {
  let owner = null;
  try {
    owner = localStorage.getItem("pdc-owner");
  } catch (e) {
    logErr("stockage", e);
  }
  if (owner === uid) return;
  if (owner) {
    try {
      localStorage.removeItem("pdc-hist");
      localStorage.removeItem("pdc-mat");
      localStorage.removeItem("pdc-excl");
      localStorage.removeItem("pdc-ts");
      localStorage.removeItem("pdc-synced");
      localStorage.removeItem("pdc-prog");
      localStorage.removeItem("pdc-tro");
      localStorage.removeItem("pdc-objectif");
    } catch (e) {
      logErr("stockage", e);
    }
    MAT = {};
    EXCL = new Set();
    TS = {};
    PROG = progLire(null);
    TRO = {};
    eclOublier();
  }
  try {
    localStorage.setItem("pdc-owner", uid);
  } catch (e) {
    logErr("stockage", e);
  }
}
async function syncDown() {
  if (!sbUser || syncing) return;
  claimLocal(sbUser.id);
  syncing = true;
  syncHist().catch(() => {});
  try {
    const c = await getSB();
    const { data, error } = await c.from("profiles").select("data").eq("user_id", sbUser.id).maybeSingle();
    if (error) return;
    if (data && data.data && Object.keys(data.data).length) applyData(data.data);
    cloudSave();
  } finally {
    syncing = false;
    choose();
  }
}
let authBusy = false;
// Un compte est relié à cet appareil, mais il ne répond pas (pas de réseau) : ce n'est pas « pas connecté »
let compteInjoignable = false;
const compteRelie = () => {
  try {
    return !!(localStorage.getItem("pdc-acc") && localStorage.getItem("pdc-owner"));
  } catch (e) {
    return false;
  }
};
let toastT = [];
function showToast(msg, duree = 2600) {
  toastT.forEach(clearTimeout);
  const t = $("toast");
  t.textContent = msg;
  t.classList.remove("hidden", "fade");
  toastT = [setTimeout(() => t.classList.add("fade"), duree), setTimeout(() => t.classList.add("hidden"), duree + 500)];
}
// Invitation à créer un compte, en deux temps :
// - avant la première séance, une simple ligne en bas de l'accueil, qui ne cache rien et ne revient pas une fois fermée ;
// - une fois la première séance enregistrée, la fenêtre, au retour à l'accueil ou à l'ouverture suivante.
//   Elle prévient que les séances ne sont que sur cet appareil.
// « Plus tard », la croix ou un appui à côté la masquent une semaine, puis deux, puis un mois à chaque fois,
// comme dans les autres applis du Tiroir des Habitudes.
const WELCOME_DELAIS_JOURS = [7, 14, 30];
function welcomeReportee() {
  try {
    const t = +localStorage.getItem("pdc-welcome-reporte");
    const n = +localStorage.getItem("pdc-welcome-nb") || 1;
    return !!t && Date.now() - t < WELCOME_DELAIS_JOURS[Math.min(n, WELCOME_DELAIS_JOURS.length) - 1] * 864e5;
  } catch (e) {
    return false;
  }
}
const seanceEnregistree = () => histLocal().length > 0;
let authPret = false;
function inviteFermee() {
  try {
    return !!localStorage.getItem("pdc-invite");
  } catch (e) {
    return true;
  }
}
function showWelcome() {
  // Sans réseau, on ne pourrait pas créer de compte : ce sera pour une prochaine fois
  if (sbUser || compteInjoignable || !navigator.onLine || welcomeReportee() || (typeof DEMANDE_INSTALL !== "undefined" && DEMANDE_INSTALL))
    return;
  const n = histLocal().length;
  $("wTitre").textContent = n === 1 ? "Première séance faite. Garde-la !" : "Tes séances ne sont que sur cet appareil";
  $("wNb").textContent = n > 1 ? `tes ${n} séances` : "ta séance";
  $("invite").classList.add("hidden");
  $("welcome").classList.remove("hidden");
}
function proposerCompte() {
  const accueil = document.documentElement.dataset.vue === "choose" || !document.documentElement.dataset.vue;
  const possible = accueil && !ETAPE2 && authPret && !authBusy && !sbUser && !compteInjoignable && !welcomeReportee() && !codeAttendu();
  $("invite").classList.toggle("hidden", !(possible && !seanceEnregistree() && !inviteFermee()));
  if (possible && seanceEnregistree()) showWelcome();
}
// Laisse finir l'animation de lancement
function compteVerifie() {
  setTimeout(
    () => {
      authPret = true;
      proposerCompte();
    },
    document.documentElement.classList.contains("intro") ? 1900 : 600,
  );
}
function fermerInvite() {
  try {
    localStorage.setItem("pdc-invite", "1");
  } catch (e) {}
  $("invite").classList.add("hidden");
}
$("inviteX").onclick = fermerInvite;
$("inviteGo").onclick = () => {
  fermerInvite();
  voletCompte(true);
};
function hideWelcome() {
  $("welcome").classList.add("hidden");
}
function laterWelcome() {
  try {
    localStorage.setItem("pdc-welcome-reporte", String(Date.now()));
    localStorage.setItem("pdc-welcome-nb", String((+localStorage.getItem("pdc-welcome-nb") || 0) + 1));
  } catch (e) {}
  hideWelcome();
}
$("wClose").onclick = laterWelcome;
$("wLater").onclick = laterWelcome;
$("welcome").addEventListener("click", ev => {
  if (ev.target === $("welcome")) laterWelcome();
});
// Connexion par e-mail : il contient un lien et un code. Sur iPhone, le lien s'ouvre dans Safari et pas dans l'appli
// installée : c'est le code, recopié ici, qui la connecte. La demande est gardée, car le téléphone peut recharger
// l'appli pendant qu'on lit son e-mail.
const CODE_DELAI_MIN = 60;
function codeAttendu() {
  try {
    const d = JSON.parse(localStorage.getItem("pdc-code") || "null");
    return d && d.mail && Date.now() - d.t < CODE_DELAI_MIN * 6e4 ? d.mail : null;
  } catch (e) {
    return null;
  }
}
function oublierCode() {
  try {
    localStorage.removeItem("pdc-code");
  } catch (e) {}
}
function erreurConnexion(e) {
  const c = (e && e.code) || "";
  if (c === "otp_expired") return "Ce code n'est pas le bon, ou il a expiré. Vérifie-le, ou demande un nouvel e-mail.";
  if (c === "over_email_send_rate_limit" || c === "over_request_rate_limit" || (e && e.status === 429))
    return "Trop de demandes à la suite. Attends une minute, puis réessaie.";
  if (c === "email_address_invalid" || c === "validation_failed") return "Cette adresse e-mail n'est pas valide.";
  if (!navigator.onLine) return "Pas de réseau pour l'instant. Réessaie une fois connecté à Internet.";
  return "Connexion impossible : " + ((e && e.message) || e);
}
async function envoyerConnexion(mail) {
  const c = await getSB();
  const { error } = await c.auth.signInWithOtp({ email: mail, options: { emailRedirectTo: location.origin + location.pathname } });
  if (error) throw error;
  localStorage.setItem("pdc-acc", "1");
  localStorage.setItem("pdc-code", JSON.stringify({ mail, t: Date.now() }));
}
async function validerCode(mail, code) {
  const c = await getSB();
  const { error } = await c.auth.verifyOtp({ email: mail, token: code, type: "email" });
  if (error) throw error;
  oublierCode();
  await initAuth();
}
$("wGo").onclick = async () => {
  const mail = $("wMail").value.trim();
  if (!mail) return;
  $("wGo").disabled = true;
  try {
    await envoyerConnexion(mail);
    // La suite (recopier le code) se passe dans le volet du compte
    hideWelcome();
    voletCompte(true);
  } catch (e) {
    $("wNote").textContent = erreurConnexion(e);
  } finally {
    $("wGo").disabled = false;
  }
};
// Retour du réseau : on retrouve le compte, ou on envoie ce qui a été fait entre-temps
window.addEventListener("online", () => {
  if (authBusy) return;
  if (sbUser) syncDown().catch(() => {});
  else if (compteInjoignable) initAuth().catch(() => {});
});
let authEcoute = false;
async function initAuth() {
  const url = new URL(location.href);
  const fromLink = url.searchParams.has("token_hash") || /access_token=|type=magiclink/.test(location.hash + location.search);
  if (!localStorage.getItem("pdc-acc") && !fromLink) {
    compteVerifie();
    return;
  }
  // Sans réseau, inutile de faire attendre : le compte sera retrouvé à l'événement « online »
  if (!navigator.onLine && !fromLink && compteRelie()) {
    compteInjoignable = true;
    choose();
    return;
  }
  authBusy = true;
  compteInjoignable = false;
  choose();
  let echec = false;
  try {
    const c = await getSB();
    const th = url.searchParams.get("token_hash"),
      ty = url.searchParams.get("type");
    if (th && ty) {
      await c.auth.verifyOtp({ token_hash: th, type: ty });
    }
    const { data, error } = await c.auth.getSession();
    echec = !!error;
    if (fromLink) {
      history.replaceState(null, "", location.pathname);
    }
    if (data.session) {
      sbUser = data.session.user;
      localStorage.setItem("pdc-acc", "1");
      await syncDown();
    }
    if (!authEcoute) {
      authEcoute = true;
      c.auth.onAuthStateChange((ev, sess) => {
        sbUser = sess ? sess.user : null;
        if (ev === "SIGNED_IN" && sbUser) {
          localStorage.setItem("pdc-acc", "1");
          syncDown();
        }
        if (ev === "SIGNED_OUT") {
          localStorage.removeItem("pdc-acc");
          choose();
        }
      });
    }
  } catch (e) {
    echec = true;
    logErr("app", e);
  } finally {
    compteInjoignable = !sbUser && compteRelie() && (echec || !navigator.onLine);
    authBusy = false;
    choose();
    if (sbUser) {
      oublierCode();
      showToast("✓ Connecté en tant que " + sbUser.email);
    } else {
      compteVerifie();
      // De retour de sa boîte mail : le champ du code est déjà là
      if (codeAttendu()) voletCompte(true);
    }
  }
}
function accBlock() {
  if (authBusy) return `<p class="note"><b>Vérification de ta connexion…</b></p>`;
  const n = histLocal().length,
    t = trophees().filter(x => TRO[x.id]).length;
  const tuile = (id, ico, nom, info, lib) =>
    `<button id="${id}" aria-label="${lib}, ${info}"><span class="regIco" aria-hidden="true"><svg viewBox="0 0 24 24">${ico}</svg></span><b>${nom}</b><small>${info}</small></button>`;
  const tuiles = `<div class="accTuiles">${tuile(
    "accHist",
    '<path d="M4 12a8 8 0 1 0 2.6-5.9L4 8.5"/><path d="M4 4v4.5h4.5M12 8v4.5l3 1.8"/>',
    "Historique",
    n > 1 ? n + " séances" : n + " séance",
    "Mon historique",
  )}${tuile(
    "accStats",
    '<path d="M5 20v-6M12 20V5M19 20v-10"/>',
    "Stats",
    t > 1 ? t + " trophées" : t + " trophée",
    "Mes stats",
  )}${tuile("accPriv", '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/>', "Options", "Thème, données", "Options")}</div>`;
  if (sbUser)
    return `<div class="accTete"><p class="lbl regTitre">Mon compte</p><span class="accMoi">${esc(sbUser.email)}</span></div>${tuiles}`;
  if (compteInjoignable)
    return `<p class="lbl regTitre">Mon compte</p><div class="accCo"><p class="note"><b>Ton compte ne répond pas pour l'instant.</b> Tes séances sont gardées sur ce téléphone, et envoyées dès que la connexion revient.</p></div>${tuiles}`;
  const attendu = codeAttendu();
  if (attendu)
    return `<p class="lbl regTitre">Mon compte</p>
    <form class="accCo" id="codeForm"><p class="note"><b>E-mail envoyé à ${esc(attendu)}.</b> ${
      estIos() && estInstallee()
        ? "Recopie ici le code qu'il contient. Son lien, lui, s'ouvrirait dans Safari."
        : "Recopie ici le code qu'il contient, ou ouvre son lien sur cet appareil."
    }</p>
    <input id="accCode" class="accCode" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="12" placeholder="Code reçu" aria-label="Code reçu par e-mail" aria-describedby="codeNote">
    <p class="note" id="codeNote" role="alert"></p>
    <button class="accLien" id="codeGo">Me connecter</button>
    <div class="codeAutres"><button type="button" id="codeRenvoi">Renvoyer l'e-mail</button><button type="button" id="codeChanger">Changer d'adresse</button></div></form>${tuiles}`;
  return `<p class="lbl regTitre">Mon compte</p>
    <div class="accCo"><p class="note"><b>Tu n'es pas connecté.</b> Avec un compte, tu retrouves tes séances et tes programmes sur tous tes appareils.</p>
    <input id="accMail" type="email" placeholder="ton@email.fr" aria-label="Ton adresse e-mail" autocomplete="email">
    <button class="accLien" id="accGo">Recevoir mon code de connexion</button></div>${tuiles}`;
}
const ACC_ICON =
  '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/></svg>';
function openPriv() {
  pageEntiere("vPriv", "priv");
  renderPriv();
  window.scrollTo(0, 0);
}
function getUI() {
  try {
    return localStorage.getItem("pdc-ui") || "auto";
  } catch (e) {
    return "auto";
  }
}
function applyUI() {
  const m = getUI(),
    l = m === "light" || (m === "auto" && matchMedia("(prefers-color-scheme: light)").matches);
  document.documentElement.dataset.ui = l ? "light" : "dark";
  const tc = document.querySelector('meta[name="theme-color"]');
  if (tc) tc.content = l ? "#f4f4f1" : "#0f1115";
}
function setUI(m) {
  try {
    localStorage.setItem("pdc-ui", m);
  } catch (e) {
    logErr("stockage", e);
  }
  applyUI();
  renderPriv();
}
matchMedia("(prefers-color-scheme: light)").addEventListener("change", applyUI);
// Page « Options » : une carte par rubrique, une ligne par réglage
const OPT_ICO = {
  auto: '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/>',
  light:
    '<circle cx="12" cy="12" r="4"/><path d="M12 3v1.5M12 19.5V21M3 12h1.5M19.5 12H21M5.6 5.6l1.1 1.1M17.3 17.3l1.1 1.1M18.4 5.6l-1.1 1.1M6.7 17.3l-1.1 1.1"/>',
  dark: '<path d="M19.5 14.2A8 8 0 0 1 9.8 4.5a8 8 0 1 0 9.7 9.7z"/>',
  moi: '<circle cx="12" cy="8.5" r="3.6"/><path d="M5 19.5c0-3.4 3.1-5.5 7-5.5s7 2.1 7 5.5"/>',
  sortir: '<path d="M10 4.5H6.5a1.5 1.5 0 0 0-1.5 1.5v12a1.5 1.5 0 0 0 1.5 1.5H10M14.5 8l4 4-4 4M18.5 12H10"/>',
  suppr: '<path d="M5 7h14M9.5 7V5h5v2M7 7l.8 12h8.4L17 7M10.5 11v4.5M13.5 11v4.5"/>',
  installer: '<path d="M12 4v10M8 10.5l4 4 4-4M5 19h14"/>',
  prive: '<rect x="5.5" y="10.5" width="13" height="9" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
  feuille: '<path d="M7 4h7l4 4v12H7z"/><path d="M14 4v4h4M10 12.5h5M10 16h5"/>',
  diag: '<path d="M3.5 12h4l2.5-6 4 12 2.5-6h4"/>',
};
function renderPriv() {
  const ico = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${OPT_ICO[k]}</svg>`;
  const corps = (k, nom, info) =>
    `<span class="regIco" aria-hidden="true">${ico(k)}</span><span class="regTxt"><b>${nom}</b><small>${info}</small></span>`;
  const bouton = (id, k, nom, info, cl = "") =>
    `<button class="optL ${cl}" id="${id}">${corps(k, nom, info)}<span class="regChev" aria-hidden="true"></span></button>`;
  const lien = (url, k, nom, info, ext = ' target="_blank" rel="noopener"') =>
    `<a class="optL" href="${url}"${ext}>${corps(k, nom, info)}<span class="regChev" aria-hidden="true"></span></a>`;
  const groupe = (titre, h) => `<p class="lbl regTitre">${titre}</p><div class="regCarte optG">${h}</div>`;
  const cur = getUI();
  $("privBody").innerHTML =
    `<p class="lbl regTitre">Apparence</p><div class="uiSeg" role="group" aria-label="Apparence">${[
      ["auto", "Auto"],
      ["light", "Clair"],
      ["dark", "Sombre"],
    ]
      .map(([k, l]) => `<button data-ui="${k}" aria-pressed="${cur === k}">${ico(k)}${l}</button>`)
      .join("")}</div>` +
    groupe(
      "Mon compte",
      sbUser
        ? `<div class="optL">${corps("moi", "Connecté", esc(sbUser.email))}</div>` +
            bouton("privOut", "sortir", "Se déconnecter", "Tes données restent dans ton compte") +
            bouton("privDel", "suppr", "Supprimer mon compte", "Avec toutes les données en ligne", "danger")
        : compteInjoignable
          ? `<div class="optL">${corps("moi", "Hors connexion", "Ton compte sera retrouvé au retour du réseau")}</div>`
          : bouton("privCo", "moi", "Me connecter", "Tu n'es pas connecté : tout reste sur cet appareil"),
    ) +
    groupe(
      "L'appli",
      (estInstallee() ? "" : bouton("privInstall", "installer", "Installer l'appli", "Elle marche même hors connexion")) +
        lien("confidentialite.html", "prive", "Confidentialité", "Ce qui est enregistré, et où", "") +
        lien(
          "https://tiroirdeshabitudes.com/applis/seances-poids-du-corps/",
          "feuille",
          "Présentation de l'appli",
          "Une page à envoyer à tes proches",
          "",
        ) +
        `<details class="diag"><summary class="optL">${corps("diag", "Diagnostic", "Version " + APP_VERSION)}<span class="regChev" aria-hidden="true"></span></summary><div class="regCorps"><div id="logList">${logHtml()}</div><div class="hiAct"><button class="reroll" id="logCopy">Copier le journal</button><button class="reroll" id="logClear">Effacer</button></div></div></details>`,
    ) +
    // Ni l'un ni l'autre n'est un réglage : ils ont leur propre forme, après les rubriques
    `<a class="optCarnet" href="https://tiroirdeshabitudes.com/carnet/?appli=seances" target="_blank" rel="noopener"><b>Le Carnet</b><span>Des articles courts pour mieux t'échauffer, bien respirer et progresser.</span><em>Lire les articles ›</em></a>` +
    `<a class="tiroir" href="https://tiroirdeshabitudes.com/" target="_blank" rel="noopener"><span class="tiroir-logo" aria-hidden="true"><i style="background:#1f2a44"></i><i style="background:#3d5a45"></i><i style="background:#c9962f"></i><i style="background:#b8863a"></i></span><span><b>Une appli du Tiroir des Habitudes</b><small>Découvrir les autres applis ›</small></span></a>`;
  $("privBody")
    .querySelectorAll("[data-ui]")
    .forEach(b => (b.onclick = () => setUI(b.dataset.ui)));
  if ($("privInstall")) $("privInstall").onclick = () => afficherInstall(true);
  if ($("privCo"))
    $("privCo").onclick = () => {
      show("choose");
      voletCompte(true);
    };
  $("logCopy").onclick = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(logRead(), null, 1));
      showToast("Journal copié");
    } catch (e) {
      showToast("Copie impossible : sélectionne le texte à la main");
    }
  };
  $("logClear").onclick = () => {
    try {
      localStorage.removeItem("pdc-log");
    } catch (e) {}
    renderPriv();
  };
  const out = $("privOut");
  if (out) out.onclick = signOut;
  const del = $("privDel");
  if (del) del.onclick = deleteAccount;
}
async function signOut() {
  const c = await getSB();
  await c.auth.signOut();
  sbUser = null;
  localStorage.removeItem("pdc-acc");
  choose();
  renderPriv();
}
async function deleteAccount() {
  if (
    !confirm(
      "Supprimer définitivement ton compte et tes réglages en ligne ? Cette action est irréversible. Les réglages de cet appareil restent.",
    )
  )
    return;
  try {
    const c = await getSB();
    const { error } = await c.rpc("delete_my_account");
    if (error) throw error;
    await c.auth.signOut();
    sbUser = null;
    localStorage.removeItem("pdc-acc");
    choose();
    renderPriv();
    alert("Ton compte a été supprimé.");
  } catch (e) {
    alert("Suppression impossible : " + (e.message || e));
  }
}
$("privBack").onclick = () => show("choose");
// Volet du compte (compte, Mon matériel, Exercices à exclure) : tout en haut, il descend et repousse « Ta séance »
function voletCompte(ouvrir) {
  const v = $("volet"),
    els = [$("acc"), $("reglages")];
  clearTimeout(v._t);
  v.dataset.ouvert = ouvrir ? "1" : "";
  if (ouvrir) {
    if (!$("accMail") || !$("accMail").value) bindAcc();
    els.forEach(e => e.classList.remove("hidden"));
    v.setAttribute("aria-hidden", "false");
    requestAnimationFrame(() => requestAnimationFrame(() => v.classList.add("open")));
    window.scrollTo({ top: 0, behavior: "smooth" });
  } else {
    v.classList.remove("open");
    v.setAttribute("aria-hidden", "true");
    v._t = setTimeout(() => els.forEach(e => e.classList.add("hidden")), 460);
  }
}
function bindAcc() {
  const btn = $("accBtn");
  if (btn) {
    btn.classList.toggle("on", !!sbUser);
    const lib = sbUser ? "Compte connecté" : compteInjoignable ? "Compte : hors connexion" : "Compte : non connecté";
    btn.title = lib;
    btn.setAttribute("aria-label", lib);
    btn.innerHTML = sbUser ? (sbUser.email || "?")[0].toUpperCase() : ACC_ICON;
    btn.onclick = () => {
      // Le Compte regroupe aussi « Mon matériel » et « Exercices à exclure »
      if ($("vChoose").classList.contains("hidden")) {
        show("choose");
        voletCompte(true);
      } else voletCompte($("volet").dataset.ouvert !== "1");
    };
  }
  const el = $("acc");
  if (!el) return;
  // L'écran peut se redessiner pendant la saisie : on garde ce qui est déjà tapé
  const saisi = $("accCode") ? $("accCode").value : "";
  el.innerHTML = accBlock();
  const go = $("accGo");
  if (go)
    go.onclick = async () => {
      const mail = $("accMail").value.trim();
      if (!mail) return;
      go.disabled = true;
      try {
        await envoyerConnexion(mail);
        bindAcc();
        $("accCode").focus();
      } catch (e) {
        el.querySelector(".note").textContent = erreurConnexion(e);
        go.disabled = false;
      }
    };
  if ($("codeForm")) brancherCode(saisi);
  const hb = $("accHist");
  if (hb) hb.onclick = openHist;
  const st = $("accStats");
  if (st) st.onclick = openStats;
  const pv = $("accPriv");
  if (pv) pv.onclick = openPriv;
}
function brancherCode(saisi) {
  const mail = codeAttendu(),
    champ = $("accCode"),
    note = $("codeNote"),
    go = $("codeGo");
  champ.value = saisi;
  $("codeForm").onsubmit = async ev => {
    ev.preventDefault();
    const code = champ.value.replace(/\D/g, "");
    if (code.length < 6) {
      note.textContent = "Recopie tous les chiffres du code.";
      champ.focus();
      return;
    }
    go.disabled = true;
    note.textContent = "Vérification…";
    try {
      await validerCode(mail, code);
    } catch (e) {
      note.textContent = erreurConnexion(e);
      go.disabled = false;
    }
  };
  $("codeRenvoi").onclick = async () => {
    try {
      await envoyerConnexion(mail);
      champ.value = "";
      note.textContent = "Nouvel e-mail envoyé. Seul le dernier code fonctionne.";
    } catch (e) {
      note.textContent = erreurConnexion(e);
    }
  };
  $("codeChanger").onclick = () => {
    oublierCode();
    bindAcc();
    $("accMail").value = mail;
    $("accMail").focus();
  };
}
