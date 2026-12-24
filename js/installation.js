// Invitation à installer l'appli sur l'écran d'accueil.
// Android (Chrome) : bouton « Installer » qui ouvre l'invite du navigateur.
// iPhone (Safari) : pas d'invite automatique, donc on explique comment faire.
// « Plus tard » masque la proposition pendant 7 jours (comme les autres applis du Tiroir). Rien n'est affiché si l'appli est déjà installée.
// Elle attend la première séance enregistrée, puis que l'invitation à se connecter soit fermée.
const INSTALL_DELAI_JOURS = 7;
let installPrompt = null;

const estInstallee = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
// iPhone et iPad : Safari n'a pas d'installation automatique, on montre les étapes avec une flèche vers le bouton Partager
const estIpad = () => /iPad/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const estIos = () => /iPhone|iPod/.test(navigator.userAgent) || estIpad();
const navInterne = () => /FBAN|FBAV|Instagram|Line\/|GSA\/|Snapchat|LinkedInApp/.test(navigator.userAgent);
const partageEnHaut = () => estIpad() || /CriOS|FxiOS|EdgiOS/.test(navigator.userAgent);
function guideIos() {
  if (navInterne())
    return '<p style="margin:0">Cette page est ouverte dans une autre appli. Ouvre-la d’abord dans Safari : touche le menu ⋯ puis « Ouvrir dans Safari ».</p>';
  return (
    '<ol class="guide-ios"><li><span class="n">1</span><span>Touche le bouton <b>Partager</b> <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-4px"><path d="M12 3v12"/><path d="M8 7l4-4 4 4"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg> ' +
    (partageEnHaut() ? "en haut à droite" : "en bas de l’écran") +
    '.</span></li><li><span class="n">2</span><span>Fais défiler et touche <b>« Sur l’écran d’accueil »</b> <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-4px"><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 8v8M8 12h8"/></svg>.</span></li><li><span class="n">3</span><span>Touche <b>Ajouter</b> : l’appli apparaît sur ton écran d’accueil.</span></li></ol>'
  );
}
function flecheIos(parent) {
  if (navInterne()) return;
  const f = document.createElement("div");
  f.className = "fleche-ios " + (partageEnHaut() ? "haut" : "bas");
  f.setAttribute("aria-hidden", "true");
  f.textContent = partageEnHaut() ? "↑" : "↓";
  parent.appendChild(f);
}
const estIphone = estIos;
// Arrivée depuis le bouton « Installer » du hub : adresse …/?installer
const DEMANDE_INSTALL = new URLSearchParams(location.search).has("installer");
if (DEMANDE_INSTALL) {
  try {
    const u = new URLSearchParams(location.search);
    u.delete("installer");
    history.replaceState(null, "", location.pathname + (u.toString() ? "?" + u : ""));
  } catch (e) {}
}

function reportee() {
  try {
    const t = +localStorage.getItem("pdc-install-reporte");
    return !!t && Date.now() - t < INSTALL_DELAI_JOURS * 864e5;
  } catch (e) {
    return false;
  }
}
function reporter() {
  try {
    localStorage.setItem("pdc-install-reporte", String(Date.now()));
  } catch (e) {}
}

// force : demandé depuis la page Compte, on ignore le délai et on explique quoi faire même sans invite du navigateur
function afficherInstall(force) {
  if (estInstallee()) return;
  if (!force && (reportee() || !histLocal().length)) return;
  const w = document.getElementById("welcome");
  if (!force && w && !w.classList.contains("hidden")) {
    setTimeout(afficherInstall, 3000);
    return;
  }
  const iphone = !installPrompt && estIphone();
  if (!installPrompt && !iphone && !force) return;
  const fond = document.createElement("div");
  fond.className = "sheetBg";
  fond.innerHTML = `<div class="sheet" role="dialog" aria-label="Installer l'application">
    <h3 style="margin:4px 0 12px;font:800 20px Archivo;text-transform:uppercase;letter-spacing:.5px">Installer l'application</h3>
    ${iphone ? `<div style="margin:0 0 16px">${guideIos()}</div>` : ""}<p style="margin:0 0 16px${iphone ? ";display:none" : ""}">${
      installPrompt
        ? "Ajoute l'appli sur l'écran d'accueil pour l'ouvrir en un geste, même hors connexion."
        : iphone
          ? ""
          : "Dans le menu ⋮ du navigateur, choisis « Installer l'application » ou « Ajouter à l'écran d'accueil ». Après une désinstallation, le navigateur peut mettre un moment avant de proposer à nouveau l'installation automatiquement."
    }</p>
    <div class="hiAct">${installPrompt ? '<button class="reroll" data-i="oui">Installer</button>' : ""}<button class="reroll" data-i="non">${force ? "Fermer" : "Plus tard"}</button></div>
  </div>`;
  const fin = () => {
    fond.classList.remove("open");
    setTimeout(() => fond.remove(), 250);
  };
  fond.onclick = async ev => {
    if (ev.target === fond) {
      if (!force) reporter();
      fin();
      return;
    }
    const b = ev.target.closest("[data-i]");
    if (!b) return;
    if (b.dataset.i === "oui" && installPrompt) {
      const p = installPrompt;
      installPrompt = null;
      fin();
      try {
        p.prompt();
        const c = await p.userChoice;
        if (c.outcome !== "accepted" && !force) reporter();
      } catch (e) {
        logErr("installation", e);
      }
    } else {
      if (!force) reporter();
      fin();
    }
  };
  if (iphone) {
    fond.classList.add("haut");
    flecheIos(fond);
  }
  document.body.appendChild(fond);
  requestAnimationFrame(() => fond.classList.add("open"));
}
// Venu du hub : on attend quelques secondes l'invite du navigateur, puis on ouvre la fenêtre d'installation
if (DEMANDE_INSTALL) {
  let attente = 0;
  const essai = () => {
    if (estInstallee()) return;
    if (installPrompt || estIphone() || attente >= 5000) {
      afficherInstall(true);
      return;
    }
    attente += 250;
    setTimeout(essai, 250);
  };
  setTimeout(essai, 400);
}

window.addEventListener("beforeinstallprompt", e => {
  e.preventDefault();
  installPrompt = e;
  setTimeout(afficherInstall, 4000);
});
window.addEventListener("appinstalled", () => {
  installPrompt = null;
});
if (estIphone()) setTimeout(afficherInstall, 4000);
