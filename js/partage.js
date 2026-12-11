// Partage — carte de séance (image PNG) et texte, envoyés via le partage natif du téléphone.
// ============================================================================
// POUR CHANGER LE FORMAT DE LA CARTE, NE MODIFIER QUE L'OBJET CARTE CI-DESSOUS.
// - champs : les informations affichées, dans l'ordre (retirer une ligne pour la masquer)
// - couleurs, titre, signature, dimensions : mise en forme
// - Les données de santé (énergie, gêne) et les remarques ne sont JAMAIS partagées (voir resumeSeance).
// ============================================================================
const CARTE={
  version:1,
  largeur:1080, hauteur:1350,            // format portrait
  titre:"Séance terminée",
  signature:"Séances poids du corps",
  champs:["theme","date","duree","exercices","effort"],
  couleurs:{fond:"#0f1115",carte:"#171a21",texte:"#ffffff",mut:"#9aa0ab",accent:"#ff5a3c",barre:"#2a2e38"},
  police:'"Barlow Condensed", "Arial Narrow", sans-serif'
};
const LIBELLES_CHAMPS={theme:"Thème",date:"Date",duree:"Durée",exercices:"Exercices",effort:"Effort ressenti"};

// Données partagées : uniquement ce qui valorise l'effort
function resumeSeance(e){
  return {
    theme:THEMES[e.theme]?THEMES[e.theme].name:e.theme,
    niveau:LEVELS[e.level]?LEVELS[e.level].name:e.level,
    date:new Date(e.date).toLocaleDateString("fr-FR",{day:"numeric",month:"long",year:"numeric"}),
    duree:Math.round((e.dur||0)/60),
    exercices:(e.ex||[]).length,
    effort:e.effort||null
  };
}

function valeurChamp(r,c){
  if(c==="theme")return `${r.theme} · ${r.niveau}`;
  if(c==="date")return r.date;
  if(c==="duree")return `${r.duree} min`;
  if(c==="exercices")return `${r.exercices} exercice${r.exercices>1?"s":""}`;
  if(c==="effort")return r.effort?`${r.effort}/5`:"–";
  return "";
}

function texteResume(r){
  const lignes=[`${CARTE.titre} : ${r.theme} (${r.niveau})`];
  CARTE.champs.forEach(c=>{if(c!=="theme")lignes.push(`${LIBELLES_CHAMPS[c]} : ${valeurChamp(r,c)}`);});
  lignes.push(CARTE.signature);
  return lignes.join("\n");
}

// Dessin de la carte : ne fait qu'appliquer CARTE
async function dessinerCarte(r){
  try{await document.fonts.load(`800 48px "Barlow Condensed"`);}catch(e){logErr("partage",e)}
  const c=document.createElement("canvas");c.width=CARTE.largeur;c.height=CARTE.hauteur;
  const g=c.getContext("2d"), K=CARTE.couleurs, W=CARTE.largeur, H=CARTE.hauteur, M=80;
  g.fillStyle=K.fond;g.fillRect(0,0,W,H);
  g.fillStyle=K.accent;g.fillRect(M,M,120,10);
  g.fillStyle=K.texte;g.font=`800 96px ${CARTE.police}`;g.fillText(CARTE.titre.toUpperCase(),M,M+150);
  g.fillStyle=K.mut;g.font=`600 44px ${CARTE.police}`;g.fillText(r.theme.toUpperCase()+" · "+r.niveau.toUpperCase(),M,M+215);
  let y=M+300;
  CARTE.champs.filter(f=>f!=="theme").forEach(f=>{
    g.fillStyle=K.carte;g.fillRect(M,y,W-2*M,150);
    g.fillStyle=K.mut;g.font=`600 36px ${CARTE.police}`;g.fillText(LIBELLES_CHAMPS[f].toUpperCase(),M+40,y+56);
    g.fillStyle=K.texte;g.font=`800 60px ${CARTE.police}`;g.fillText(valeurChamp(r,f),M+40,y+122);
    y+=180;
  });
  g.fillStyle=K.barre;g.fillRect(M,H-M-40,W-2*M,2);
  g.fillStyle=K.mut;g.font=`600 36px ${CARTE.police}`;g.fillText(CARTE.signature,M,H-M+20);
  return new Promise((ok,ko)=>c.toBlob(b=>b?ok(b):ko(new Error("carte non générée")),"image/png"));
}

// Partage : image + texte si le téléphone le permet, sinon téléchargement de la carte
async function partagerSeance(e){
  const r=resumeSeance(e);
  const nom=`seance-${(e.date||"").slice(0,10)||"carte"}.png`;
  let blob;
  try{blob=await dessinerCarte(r);}catch(err){logErr("partage",err);showToast("Impossible de créer la carte");return;}
  const file=new File([blob],nom,{type:"image/png"});
  const data={title:CARTE.titre,text:texteResume(r),files:[file]};
  if(navigator.canShare&&navigator.canShare({files:[file]})){
    try{await navigator.share(data);}
    catch(err){if(err&&err.name!=="AbortError"){logErr("partage",err);showToast("Partage impossible");}}
    return;
  }
  // Repli : téléchargement de la carte, texte copié si possible
  const url=URL.createObjectURL(blob);
  const a=document.createElement("a");a.href=url;a.download=nom;document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),10000);
  try{await navigator.clipboard.writeText(data.text);showToast("Carte téléchargée, texte copié");}
  catch(err){showToast("Carte téléchargée");}
}
