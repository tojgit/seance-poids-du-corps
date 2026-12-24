// 1.20.0 : rappels de séance. Le réglage (jours, heure) reste sur le téléphone (pdc-rappels) et
// l'abonnement Web Push est confié à la fonction Supabase « rappels », qui seule écrit dans la table public.rappels.
// La fonction « envoi-rappels » (pg_cron, toutes les 15 min) envoie le rappel ; le service worker l'affiche (sw.js).
const RAP_VAPID = "BEB_OrcGKrVi-AEkNM_HxeMoSYbtc5SvoMLRtUqj9J_dzwb8mE5Je0iMDYfxA-G3-b_DYKw3Qe42tWLoKYCWWvA";
const RAP_URL = SB_URL + "/functions/v1/rappels";
const RAP_NOMS = ["D", "L", "M", "M", "J", "V", "S"],
  RAP_LONGS = ["dim", "lun", "mar", "mer", "jeu", "ven", "sam"],
  RAP_ORDRE = [1, 2, 3, 4, 5, 6, 0];
let RAP = { actif: false, jours: [1, 3, 5], min: 18 * 60 + 30 };
try {
  Object.assign(RAP, JSON.parse(localStorage.getItem("pdc-rappels") || "{}"));
} catch (e) {}
const rapHH = m => String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
const rapPossible = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
const rapIOS = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) && !(navigator.standalone || matchMedia("(display-mode: standalone)").matches);
function rapAppel(corps) {
  return fetch(RAP_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: SB_KEY, Authorization: "Bearer " + SB_KEY },
    body: JSON.stringify(corps),
  }).then(r =>
    r.json().then(j => {
      if (!r.ok) throw new Error(j.erreur || r.status);
      return j;
    }),
  );
}
function rapB64(s) {
  const p = "=".repeat((4 - (s.length % 4)) % 4),
    b = atob((s + p).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(b, c => c.charCodeAt(0));
}
async function rapAbonnement(creer) {
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub && creer) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: rapB64(RAP_VAPID) });
  return sub;
}
function rapMaj() {
  $("rapJours").innerHTML = RAP_ORDRE.map(
    d => `<button aria-pressed="${RAP.jours.includes(d)}" data-d="${d}" aria-label="${RAP_LONGS[d]}">${RAP_NOMS[d]}</button>`,
  ).join("");
  $("rapH").textContent = rapHH(RAP.min);
  const l = RAP_ORDRE.filter(d => RAP.jours.includes(d));
  $("rapResume").innerHTML = !RAP.actif
    ? "Désactivés"
    : !l.length
      ? "Choisis au moins un jour"
      : (l.length === 7
          ? "Tous les jours"
          : l.length === 5 && !RAP.jours.includes(0) && !RAP.jours.includes(6)
            ? "En semaine"
            : l.map(d => RAP_LONGS[d]).join(", ")) +
        " à <i>" +
        rapHH(RAP.min) +
        "</i>";
  $("rapInter").setAttribute("aria-checked", RAP.actif);
  $("rapReglage").classList.toggle("off", !RAP.actif);
}
let rapT = 0;
// Enregistre le réglage sur le téléphone, puis sur le serveur (un peu après le dernier changement)
function rapSauver() {
  try {
    localStorage.setItem("pdc-rappels", JSON.stringify(RAP));
  } catch (e) {}
  rapMaj();
  clearTimeout(rapT);
  rapT = setTimeout(rapEnvoyer, 700);
}
async function rapEnvoyer() {
  if (!rapPossible()) return;
  try {
    const sub = await rapAbonnement(RAP.actif);
    if (!sub) return;
    if (!RAP.actif) {
      await rapAppel({ action: "supprimer", endpoint: sub.endpoint });
      $("rapEtat").textContent = "";
      return;
    }
    await rapAppel({
      action: "enregistrer",
      sub: sub.toJSON(),
      jours: RAP.jours,
      minute: RAP.min,
      tz: Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/Paris",
    });
    $("rapEtat").textContent = "";
  } catch (e) {
    logErr("rappels", e);
    rapEchec(e, "Les rappels n'ont pas pu être enregistrés. Vérifie ta connexion.");
  }
}
// Le navigateur n'a pas de service de notification (Edge sur Android, par exemple) : on coupe et on l'explique
const rapSansService = e => e && (e.name === "AbortError" || /push service/i.test(e.message || ""));
function rapEchec(e, msg) {
  if (!rapSansService(e)) {
    $("rapEtat").textContent = msg;
    return;
  }
  RAP.actif = false;
  try {
    localStorage.setItem("pdc-rappels", JSON.stringify(RAP));
  } catch (err) {}
  rapMaj();
  $("rapEtat").textContent = /EdgA\//.test(navigator.userAgent)
    ? "Edge sur Android ne sait pas recevoir les notifications des sites. Ouvre l'appli dans Chrome (ou installe-la depuis Chrome) pour activer les rappels."
    : "Ce navigateur ne sait pas recevoir les notifications. Ouvre l'appli dans Chrome pour activer les rappels.";
}
async function rapActiver() {
  if (!rapPossible()) {
    $("rapEtat").textContent = rapIOS()
      ? "Sur iPhone, installe d'abord l'appli sur l'écran d'accueil pour recevoir des rappels."
      : "Ce navigateur ne permet pas les notifications.";
    return false;
  }
  if (rapIOS()) {
    $("rapEtat").textContent = "Sur iPhone, installe d'abord l'appli sur l'écran d'accueil pour recevoir des rappels.";
    return false;
  }
  const p = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
  if (p !== "granted") {
    $("rapEtat").textContent = "Les notifications sont bloquées pour l'appli. Autorise-les dans les réglages du téléphone, puis réessaie.";
    return false;
  }
  return true;
}
$("rapInter").onclick = async () => {
  if (!RAP.actif && !(await rapActiver())) return;
  RAP.actif = !RAP.actif;
  rapSauver();
};
$("rapJours").onclick = e => {
  const b = e.target.closest("[data-d]");
  if (!b) return;
  const d = +b.dataset.d;
  RAP.jours = RAP.jours.includes(d) ? RAP.jours.filter(x => x !== d) : [...RAP.jours, d];
  rapSauver();
};
$("rapRacc").onclick = e => {
  const b = e.target.closest("[data-r]");
  if (!b) return;
  RAP.jours = b.dataset.r.split(",").map(Number);
  rapSauver();
};
$("rapMoins").onclick = () => {
  RAP.min = (RAP.min - 15 + 1440) % 1440;
  rapSauver();
};
$("rapPlus").onclick = () => {
  RAP.min = (RAP.min + 15) % 1440;
  rapSauver();
};
// Rappel d'essai : envoyé par le serveur, comme un vrai, pour vérifier toute la chaîne
$("rapTest").onclick = async () => {
  const b = $("rapTest");
  if (!(await rapActiver())) return;
  b.disabled = true;
  $("rapEtat").textContent = "Envoi du rappel d'essai…";
  try {
    if (!RAP.actif) {
      RAP.actif = true;
      try {
        localStorage.setItem("pdc-rappels", JSON.stringify(RAP));
      } catch (e) {}
      rapMaj();
    }
    clearTimeout(rapT);
    const sub = await rapAbonnement(true);
    await rapAppel({
      action: "enregistrer",
      sub: sub.toJSON(),
      jours: RAP.jours,
      minute: RAP.min,
      tz: Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/Paris",
    });
    const r = await rapAppel({ action: "essai", endpoint: sub.endpoint });
    $("rapEtat").textContent = r.ok
      ? "Rappel d'essai envoyé : il arrive dans quelques secondes."
      : "Le rappel d'essai n'est pas parti. Réessaie dans un instant.";
  } catch (e) {
    logErr("rappels", e);
    rapEchec(e, "Le rappel d'essai n'est pas parti. Vérifie ta connexion.");
  }
  b.disabled = false;
};
// Séance faite aujourd'hui : pas de rappel ce jour-là
function rapSeanceFaite() {
  if (!RAP.actif || !rapPossible()) return;
  const d = new Date(),
    jour = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  rapAbonnement(false)
    .then(sub => sub && rapAppel({ action: "fait", endpoint: sub.endpoint, jour }))
    .catch(e => logErr("rappels", e));
}
rapMaj();
