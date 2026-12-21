// Le numéro de cache (CACHE) est généré par scripts/build.js : ne pas le modifier à la main.
const CACHE="seances-1.17.0-cd3b0878c2";
const ASSETS=["./","index.html","manifest.webmanifest","icon-192.png","icon-512.png","js/animations.js","js/app.js","js/choix.js","js/compte.js","js/etat.js","js/etirements.js","js/exercices.js","js/fin.js","js/historique.js","js/installation.js","js/journal.js","js/main.js","js/partage.js","js/pilates.js","js/saison.js","js/statistiques.js","js/surprise.js","js/themes.js"];

// Installation : on prépare le cache, sans prendre le contrôle tout de suite.
// La nouvelle version attend que la page demande l'activation (bannière « Mettre à jour »).
self.addEventListener("install",e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS))));
self.addEventListener("message",e=>{if(e.data==="SKIP_WAITING")self.skipWaiting();});
self.addEventListener("activate",e=>e.waitUntil(
  caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k))))
    .then(()=>self.clients.claim())));

self.addEventListener("fetch",e=>{
  if(e.request.method!=="GET")return;
  const url=e.request.url;
  // Seulement les fichiers de ce site : les requêtes des extensions du navigateur ne sont pas mises en cache
  if(!url.startsWith(self.location.origin))return;
  const isPage=e.request.mode==="navigate"||url.endsWith("index.html")||url.endsWith("/")||url.includes("/js/");
  if(isPage){
    // Page principale et code de l'app (js/) : réseau d'abord, cache seulement hors ligne.
    // Ainsi la page et ses scripts restent toujours de la même version, même avant l'activation de la mise à jour.
    e.respondWith(fetch(e.request).then(resp=>{const copy=resp.clone();caches.open(CACHE).then(c=>c.put(e.request,copy)).catch(()=>{});return resp;})
      .catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match("index.html"))));
    return;
  }
  // Sons, icônes, manifest : cache d'abord (ils changent rarement)
  e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(resp=>{const copy=resp.clone();caches.open(CACHE).then(c=>c.put(e.request,copy)).catch(()=>{});return resp;})));
});
