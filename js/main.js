// Démarrage et service worker — découpé depuis index.html (ordre de chargement : voir index.html)
const seanceReprise=restaurerEnCours();
choose();header();plan();render();
if(seanceReprise){show("timer");setTimeout(()=>showToast("Séance retrouvée, là où tu en étais"),300);}
if(new URLSearchParams(location.search).has("programme")){history.replaceState(null,"",location.pathname);progDepuisRappel();}
initAuth().catch(()=>{});
if("serviceWorker" in navigator){window.addEventListener("load",async()=>{
  try{
    const reg=await navigator.serviceWorker.register("sw.js");
    if(!reg)return;
    const offer=()=>{$("updBar").classList.remove("hidden");$("updGo").onclick=()=>{if(reg.waiting)reg.waiting.postMessage("SKIP_WAITING");};};
    if(reg.waiting&&navigator.serviceWorker.controller)offer();
    reg.addEventListener("updatefound",()=>{const w=reg.installing;if(!w)return;w.addEventListener("statechange",()=>{if(w.state==="installed"&&navigator.serviceWorker.controller)offer();});});
    let reloaded=false;
    navigator.serviceWorker.addEventListener("controllerchange",()=>{if(!reloaded){reloaded=true;location.reload();}});
    reg.update().catch(()=>{});
    // Appli restée ouverte : on vérifie aussi les mises à jour au retour dans l'appli
    document.addEventListener("visibilitychange",()=>{if(!document.hidden)reg.update().catch(()=>{});});
  }catch(e){logErr("sw",e)}
});}
