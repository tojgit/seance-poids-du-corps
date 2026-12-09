// Version du cache : à incrémenter à chaque mise en ligne
const CACHE="seances-v1.0.10";
const ASSETS=["./","index.html","manifest.webmanifest","icon-192.png","icon-512.png"];
self.addEventListener("install",e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{
  if(e.request.method!=="GET")return;
  const isPage=e.request.mode==="navigate"||e.request.url.endsWith("index.html")||e.request.url.endsWith("/");
  if(isPage){
    // La page principale vient toujours du réseau si possible : pas de version périmée
    e.respondWith(fetch(e.request).then(resp=>{const copy=resp.clone();caches.open(CACHE).then(c=>c.put(e.request,copy));return resp;})
      .catch(()=>caches.match(e.request).then(r=>r||caches.match("index.html"))));
    return;
  }
  // Sons, icônes, manifest : cache d'abord (ils changent rarement)
  e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(resp=>{const copy=resp.clone();caches.open(CACHE).then(c=>c.put(e.request,copy));return resp;})));
});
