// Invitation à installer l'appli sur l'écran d'accueil.
// Android (Chrome) : bouton « Installer » qui ouvre l'invite du navigateur.
// iPhone (Safari) : pas d'invite automatique, donc on explique comment faire.
// « Plus tard » masque la proposition pendant 7 jours (comme les autres applis du Tiroir). Rien n'est affiché si l'appli est déjà installée.
// Elle attend que l'invitation à se connecter soit fermée.
const INSTALL_DELAI_JOURS=7;
let installPrompt=null;

const estInstallee=()=>matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
const estIphone=()=>/iPhone|iPad|iPod/.test(navigator.userAgent);

function reportee(){
  try{const t=+localStorage.getItem("pdc-install-reporte");return !!t&&Date.now()-t<INSTALL_DELAI_JOURS*864e5;}
  catch(e){return false;}
}
function reporter(){try{localStorage.setItem("pdc-install-reporte",String(Date.now()));}catch(e){}}

// force : demandé depuis la page Compte, on ignore le délai et on explique quoi faire même sans invite du navigateur
function afficherInstall(force){
  if(estInstallee())return;
  if(!force&&reportee())return;
  const w=document.getElementById("welcome");
  if(!force&&w&&!w.classList.contains("hidden")){setTimeout(afficherInstall,3000);return;}
  const iphone=!installPrompt&&estIphone();
  if(!installPrompt&&!iphone&&!force)return;
  const fond=document.createElement("div");fond.className="sheetBg";
  fond.innerHTML=`<div class="sheet" role="dialog" aria-label="Installer l'application">
    <h3 style="margin:4px 0 12px;font:800 20px 'Barlow Condensed';text-transform:uppercase;letter-spacing:.5px">Installer l'application</h3>
    <p style="margin:0 0 16px">${installPrompt
      ?"Ajoutez l'appli sur l'écran d'accueil pour l'ouvrir en un geste, même hors connexion."
      :iphone?"Touchez le bouton Partager de Safari, puis « Sur l'écran d'accueil ». L'appli s'ouvrira ensuite comme une application, sans barre d'adresse."
      :"Dans le menu ⋮ du navigateur, choisis « Installer l'application » ou « Ajouter à l'écran d'accueil ». Après une désinstallation, le navigateur peut mettre un moment avant de proposer à nouveau l'installation automatiquement."}</p>
    <div class="hiAct">${installPrompt?'<button class="reroll" data-i="oui">Installer</button>':""}<button class="reroll" data-i="non">${force?"Fermer":"Plus tard"}</button></div>
  </div>`;
  const fin=()=>{fond.classList.remove("open");setTimeout(()=>fond.remove(),250);};
  fond.onclick=async ev=>{
    if(ev.target===fond){if(!force)reporter();fin();return;}
    const b=ev.target.closest("[data-i]");if(!b)return;
    if(b.dataset.i==="oui"&&installPrompt){
      const p=installPrompt;installPrompt=null;
      fin();
      try{p.prompt();const c=await p.userChoice;if(c.outcome!=="accepted"&&!force)reporter();}
      catch(e){logErr("installation",e)}
    }else{if(!force)reporter();fin();}
  };
  document.body.appendChild(fond);
  requestAnimationFrame(()=>fond.classList.add("open"));
}

window.addEventListener("beforeinstallprompt",e=>{
  e.preventDefault();installPrompt=e;
  setTimeout(afficherInstall,4000);
});
window.addEventListener("appinstalled",()=>{installPrompt=null;});
if(estIphone())setTimeout(afficherInstall,4000);
