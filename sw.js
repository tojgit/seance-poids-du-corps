// Le numéro de cache (CACHE) est généré par scripts/build.js : ne pas le modifier à la main.
const CACHE = "seances-1.48.1-9f975f87b2";
// Les voix ont leur propre cache, gardé d'une version à l'autre : son nom ne change que si un son change (build.js)
const SONS = "sons-dc24ab8a2f";
const ASSETS = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "icon-192.png",
  "icon-512.png",
  "badge-96.png",
  "fonts/archivo-latin.woff2",
  "fonts/figtree-latin.woff2",
  "vendor/supabase.js",
  "css/accueil.css",
  "css/base.css",
  "css/boutique.css",
  "css/compte.css",
  "css/eclair.css",
  "css/fin.css",
  "css/historique.css",
  "css/lancement.css",
  "css/partage.css",
  "css/programmes.css",
  "css/seance.css",
  "css/stats.css",
  "css/trophees.css",
  "js/animations.js",
  "js/app.js",
  "js/boutique.js",
  "js/choix.js",
  "js/compte.js",
  "js/defis.js",
  "js/eclair.js",
  "js/etat.js",
  "js/etincelles.js",
  "js/etirements.js",
  "js/exercices.js",
  "js/fin.js",
  "js/glisser.js",
  "js/historique.js",
  "js/installation.js",
  "js/journal.js",
  "js/main.js",
  "js/partage.js",
  "js/perso-corps.js",
  "js/perso-moteur.js",
  "js/perso-mouvements.js",
  "js/perso.js",
  "js/pilates.js",
  "js/programmes.js",
  "js/rappels.js",
  "js/retour.js",
  "js/rond.js",
  "js/saison.js",
  "js/son.js",
  "js/statistiques.js",
  "js/surprise.js",
  "js/themes.js",
  "js/trophees.js",
];

// Installation : on prépare le cache, sans prendre le contrôle tout de suite.
// La nouvelle version attend que la page demande l'activation (bannière « Mettre à jour »).
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS))));
self.addEventListener("message", e => {
  if (e.data === "SKIP_WAITING") self.skipWaiting();
});
self.addEventListener("activate", e =>
  e.waitUntil(
    caches
      .keys()
      .then(ks => Promise.all(ks.filter(k => ![CACHE, SONS, "seances-etat"].includes(k)).map(k => caches.delete(k))))
      .then(() => self.clients.claim()),
  ),
);

self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const url = e.request.url;
  // Seulement les fichiers de ce site : les requêtes des extensions du navigateur ne sont pas mises en cache
  if (!url.startsWith(self.location.origin)) return;
  const isPage =
    e.request.mode === "navigate" || url.endsWith("index.html") || url.endsWith("/") || url.includes("/js/") || url.includes("/css/");
  if (isPage) {
    // Page principale et code de l'app (js/, css/) : réseau d'abord, cache seulement hors ligne.
    // Ainsi la page et ses scripts restent toujours de la même version, même avant l'activation de la mise à jour.
    e.respondWith(
      fetch(e.request)
        .then(resp => {
          const copy = resp.clone();
          caches
            .open(CACHE)
            .then(c => c.put(e.request, copy))
            .catch(() => {});
          return resp;
        })
        .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match("index.html"))),
    );
    return;
  }
  if (url.includes("/sounds/")) {
    e.respondWith(
      caches.open(SONS).then(c =>
        c.match(e.request).then(
          r =>
            r ||
            fetch(e.request).then(resp => {
              if (resp.status === 200) c.put(e.request, resp.clone()).catch(() => {});
              return resp;
            }),
        ),
      ),
    );
    return;
  }
  // Icônes, manifest : cache d'abord (ils changent rarement)
  e.respondWith(
    caches.match(e.request).then(
      r =>
        r ||
        fetch(e.request).then(resp => {
          const copy = resp.clone();
          caches
            .open(CACHE)
            .then(c => c.put(e.request, copy))
            .catch(() => {});
          return resp;
        }),
    ),
  );
});

// Image d'une notification, lue dans le cache et transmise dans la notification elle-même (data:).
// Avec une simple adresse, le navigateur la télécharge au moment d'afficher : appli fermée, cela peut
// échouer, et Android met alors un rond gris avec l'initiale du site à la place du logo.
async function imageNotif(nom) {
  try {
    const r = (await caches.match(nom)) || (await fetch(nom));
    if (!r.ok) return nom;
    const octets = new Uint8Array(await r.arrayBuffer());
    let s = "";
    for (const o of octets) s += String.fromCharCode(o);
    return "data:image/png;base64," + btoa(s);
  } catch (err) {
    return nom;
  }
}
// Programme en cours : son texte, préparé par l'appli (progNoter dans js/programmes.js), remplace le message habituel
async function etapeProgramme() {
  try {
    const r = await (await caches.open("seances-etat")).match("etape-programme");
    if (!r) return null;
    const m = await r.json();
    return { titre: m.titre, corps: m.corps[Math.floor(Date.now() / 864e5) % m.corps.length] };
  } catch (err) {
    return null;
  }
}
async function afficherRappel(d) {
  const eclair = d.type === "eclair",
    prog = eclair ? null : await etapeProgramme(),
    aussi = d.eclair ? " Ton éclair du jour t'attend aussi." : "";
  if (prog) d = prog;
  const [icon, badge] = await Promise.all([imageNotif("icon-192.png"), imageNotif("badge-96.png")]);
  return self.registration.showNotification(d.titre || "Pompes et compagnie", {
    body: (d.corps || "C'est l'heure de ta séance.") + aussi,
    icon,
    badge,
    tag: eclair ? "rappel-eclair" : "rappel-seance",
    renotify: true,
    data: { url: prog ? "./?programme" : "./", programme: !!prog },
  });
}
// 1.20.0 : rappels de séance envoyés par Supabase (fonction envoi-rappels)
self.addEventListener("push", e => {
  let d;
  try {
    d = e.data ? e.data.json() : {};
  } catch (err) {
    d = { corps: e.data && e.data.text() };
  }
  e.waitUntil(afficherRappel(d));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then(ws => {
      const w = ws.find(x => x.url.startsWith(self.registration.scope));
      if (w && e.notification.data && e.notification.data.programme) w.postMessage("PROGRAMME");
      return w ? w.focus() : clients.openWindow((e.notification.data && e.notification.data.url) || "./");
    }),
  );
});
