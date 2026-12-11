// Partage — carte de séance (image PNG) et texte, envoyés via le partage natif du téléphone.
// ============================================================================
// POUR CHANGER LE FORMAT DE LA CARTE, NE MODIFIER QUE L'OBJET CARTE CI-DESSOUS.
// - blocs : les blocs affichés, dans l'ordre (retirer un nom pour le masquer)
// - champs : les infos de la séance ; historique : les infos de l'historique
// - couleurs, titre, signature, dimensions : mise en forme
// - Les données de santé (énergie, gêne) et les remarques ne sont JAMAIS partagées (voir resumeSeance).
// ============================================================================
const CARTE={
  version:2,
  largeur:1080, hauteur:1350,            // format portrait
  titre:"Séance terminée",
  signature:"Séances poids du corps",
  blocs:["entete","radar","seance","historique","pied"],
  radarRayon:130,                        // taille du radar
  tuileHauteur:110,                      // hauteur des cases d'infos
  rayon:24,                              // arrondi des cartes (même esprit que les cartes de thème)
  radarHauteur:460,                      // hauteur de la carte radar
  champs:["date","duree","exercices","effort"],                 // infos de la séance
  historique:["depuis","seances","minutes"],                     // infos de l'historique
  couleurs:{fond:"#0f1115",carte:"#171a21",texte:"#ffffff",mut:"#9aa0ab",accent:"#ff5a3c",barre:"#2a2e38",radar:"rgba(255,90,60,.35)",grille:"#2a2e38"},
  police:'"Barlow Condensed", "Arial Narrow", sans-serif'
};
const LIBELLES_CHAMPS={theme:"Thème",date:"Date",duree:"Durée",exercices:"Exercices",effort:"Effort ressenti",depuis:"Depuis le",seances:"Séances",minutes:"Temps total"};

// Données partagées : uniquement ce qui valorise l'effort (jamais énergie, gêne, remarque)
function resumeSeance(e,hist){
  const h=hist||[e];
  const zones=zoneMinutes([e]);
  const premiere=h.reduce((m,x)=>(!m||x.date<m?x.date:m),null);
  return {
    theme:THEMES[e.theme]?THEMES[e.theme].name:e.theme,
    niveau:LEVELS[e.level]?LEVELS[e.level].name:e.level,
    date:new Date(e.date).toLocaleDateString("fr-FR",{day:"numeric",month:"long",year:"numeric"}),
    duree:Math.round((e.dur||0)/60),
    exercices:(e.ex||[]).length,
    effort:e.effort||null,
    zones:RADAR_ZONES.map(n=>zones[n]||0),
    historique:{
      depuis:premiere?new Date(premiere).toLocaleDateString("fr-FR",{month:"long",year:"numeric"}):"–",
      seances:h.length,
      minutes:Math.round(h.reduce((t,x)=>t+(x.dur||0),0)/60)
    }
  };
}

function valeurChamp(r,c){
  if(c==="theme")return `${r.theme} · ${r.niveau}`;
  if(c==="date")return r.date;
  if(c==="duree")return `${r.duree} min`;
  if(c==="exercices")return `${r.exercices} exercice${r.exercices>1?"s":""}`;
  if(c==="effort")return r.effort?`${r.effort}/5`:"–";
  if(c==="depuis")return r.historique.depuis;
  if(c==="seances")return `${r.historique.seances}`;
  if(c==="minutes")return `${r.historique.minutes} min`;
  return "";
}

function texteResume(r){
  const lignes=[`${CARTE.titre} : ${r.theme} (${r.niveau})`];
  CARTE.champs.forEach(c=>{if(c!=="theme")lignes.push(`${LIBELLES_CHAMPS[c]} : ${valeurChamp(r,c)}`);});
  lignes.push(`Historique : ${r.historique.seances} séance${r.historique.seances>1?"s":""} depuis ${r.historique.depuis}, ${r.historique.minutes} min au total`);
  lignes.push(CARTE.signature);
  return lignes.join("\n");
}

// Écrit un texte en réduisant la taille si besoin, pour qu'il tienne dans maxW
function texteAjuste(g,txt,x,y,maxW,taille,poids){
  let t=taille;
  do{g.font=`${poids} ${t}px ${CARTE.police}`;t-=2;}while(g.measureText(txt).width>maxW&&t>20);
  g.fillText(txt,x,y);
}

// Radar des zones travaillées, dessiné avec les couleurs de CARTE
function dessinerRadar(g,cx,cy,R,valeurs,labels){
  const K=CARTE.couleurs, n=labels.length, max=Math.max(1,...valeurs);
  const pt=(i,v)=>{const ang=-Math.PI/2+i*2*Math.PI/n;const r=R*v/max;return [cx+r*Math.cos(ang),cy+r*Math.sin(ang)];};
  g.strokeStyle=K.grille;g.lineWidth=2;
  [0.25,0.5,0.75,1].forEach(f=>{g.beginPath();labels.forEach((_,i)=>{const [x,y]=pt(i,max*f);i?g.lineTo(x,y):g.moveTo(x,y);});g.closePath();g.stroke();});
  labels.forEach((_,i)=>{const [x,y]=pt(i,max);g.beginPath();g.moveTo(cx,cy);g.lineTo(x,y);g.stroke();});
  g.beginPath();valeurs.forEach((v,i)=>{const [x,y]=pt(i,v);i?g.lineTo(x,y):g.moveTo(x,y);});g.closePath();
  g.fillStyle=K.radar;g.fill();g.strokeStyle=K.accent;g.lineWidth=4;g.stroke();
  g.fillStyle=K.mut;g.font=`600 24px ${CARTE.police}`;g.textBaseline="middle";
  labels.forEach((nom,i)=>{const ang=-Math.PI/2+i*2*Math.PI/n;const x=cx+(R+46)*Math.cos(ang),y=cy+(R+46)*Math.sin(ang);
    g.textAlign=Math.abs(Math.cos(ang))<0.2?"center":(Math.cos(ang)>0?"left":"right");g.fillText(nom,x,y);});
  g.textAlign="left";g.textBaseline="alphabetic";
}

// Couleurs de la carte = couleurs de l'appli au moment du partage (clair ou sombre).
// L'accent et la police restent ceux de CARTE.
function couleursAppli(){
  const st=getComputedStyle(document.documentElement), v=n=>st.getPropertyValue(n).trim();
  const d=CARTE.couleurs;
  return {...d, fond:v("--bg")||d.fond, carte:v("--card")||d.carte, texte:v("--txt")||d.texte,
    mut:v("--mut")||d.mut, barre:v("--line")||d.barre, grille:v("--grid")||d.grille};
}

// Rectangle aux coins arrondis (chemin sans roundRect, compatible partout)
function rectArrondi(g,x,y,w,h,r){
  g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);
  g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();
}

// Dessin de la carte : ne fait qu'appliquer CARTE
async function dessinerCarte(r){
  try{await document.fonts.load(`800 48px "Barlow Condensed"`);}catch(e){logErr("partage",e)}
  const c=document.createElement("canvas");c.width=CARTE.largeur;c.height=CARTE.hauteur;
  const g=c.getContext("2d"), K=couleursAppli(), W=CARTE.largeur, H=CARTE.hauteur, M=80, RY=CARTE.rayon;
  g.fillStyle=K.fond;g.fillRect(0,0,W,H);
  let y=M;
  // Case arrondie style « carte de thème » : fond, bordure fine, libellé et valeur
  const tuile=(x,yy,w,h,lib,val)=>{
    rectArrondi(g,x,yy,w,h,RY);g.fillStyle=K.carte;g.fill();
    g.strokeStyle=K.barre;g.lineWidth=2;g.stroke();
    g.fillStyle=K.mut;texteAjuste(g,lib.toUpperCase(),x+32,yy+40,w-64,26,800);
    g.fillStyle=K.texte;texteAjuste(g,val,x+32,yy+h-26,w-64,46,800);};
  CARTE.blocs.forEach(bloc=>{
    if(bloc==="entete"){
      g.fillStyle=K.accent;rectArrondi(g,M,y,120,10,5);g.fill();
      g.fillStyle=K.texte;texteAjuste(g,CARTE.titre.toUpperCase(),M,y+120,W-2*M,96,800);
      g.fillStyle=K.mut;texteAjuste(g,(r.theme+" · "+r.niveau).toUpperCase(),M,y+180,W-2*M,42,600);
      y+=220;
    }
    if(bloc==="radar"){
      // Carte radar décalée à gauche, zone principale à droite
      const h=CARTE.radarHauteur, w=W-2*M;
      rectArrondi(g,M,y,w,h,RY);g.fillStyle=K.carte;g.fill();
      g.strokeStyle=K.barre;g.lineWidth=2;g.stroke();
      g.fillStyle=K.mut;texteAjuste(g,"ZONES TRAVAILLÉES",M+32,y+40,w-64,26,800);
      const R=CARTE.radarRayon;
      dessinerRadar(g,M+370,y+h/2+30,R,r.zones,RADAR_ZONES);
      const max=Math.max(...r.zones);
      if(max>0){
        const idx=r.zones.indexOf(max), x0=M+650, xw=W-M-x0-32;
        g.fillStyle=K.mut;texteAjuste(g,"ZONE PRINCIPALE",x0,y+h/2-70,xw,24,800);
        g.fillStyle=K.texte;texteAjuste(g,RADAR_ZONES[idx].toUpperCase(),x0,y+h/2-16,xw,54,800);
        g.fillStyle=K.accent;texteAjuste(g,`${max} min`,x0,y+h/2+40,xw,40,800);
      }
      y+=h+24;
    }
    if(bloc==="seance"){
      const cols=2, gap=20, w=(W-2*M-gap)/cols, h=CARTE.tuileHauteur;
      CARTE.champs.forEach((f,i)=>{const col=i%cols,row=Math.floor(i/cols);
        tuile(M+col*(w+gap),y+row*(h+gap),w,h,LIBELLES_CHAMPS[f],valeurChamp(r,f));});
      y+=Math.ceil(CARTE.champs.length/cols)*(h+gap)+6;
    }
    if(bloc==="historique"&&CARTE.historique.length){
      const gap=20, w=(W-2*M-gap*(CARTE.historique.length-1))/CARTE.historique.length, h=CARTE.tuileHauteur;
      g.fillStyle=K.mut;g.font=`800 26px ${CARTE.police}`;g.fillText("TON HISTORIQUE",M,y+24);
      y+=44;
      CARTE.historique.forEach((f,i)=>tuile(M+i*(w+gap),y,w,h,LIBELLES_CHAMPS[f],valeurChamp(r,f)));
      y+=h+gap;
    }
    if(bloc==="pied"){
      g.fillStyle=K.barre;rectArrondi(g,M,H-M-40,W-2*M,2,1);g.fill();
      g.fillStyle=K.mut;g.font=`600 36px ${CARTE.police}`;g.fillText(CARTE.signature,M,H-M+20);
      if(y>H-M-60)console.warn("carte : contenu trop haut ("+y+")");
    }
  });
  return new Promise((ok,ko)=>c.toBlob(b=>b?ok(b):ko(new Error("carte non générée")),"image/png"));
}

// Choix de la période d'historique à partager : tout l'historique ou l'année en cours.
// Renvoie "tout", "annee" ou null (annulé).
function choisirPeriode(){
  return new Promise(ok=>{
    const fond=document.createElement("div");fond.className="sheetBg";
    const annee=new Date().getFullYear();
    fond.innerHTML=`<div class="sheet" role="dialog" aria-label="Historique à partager">
      <h3 style="margin:4px 0 12px;font:800 20px 'Barlow Condensed';text-transform:uppercase;letter-spacing:.5px">Historique à partager</h3>
      <div class="themes">
        <button data-p="tout"><b>Tout l'historique</b><span>Depuis la première séance</span></button>
        <button data-p="annee"><b>Année ${annee}</b><span>Seulement cette année</span></button>
      </div>
      <button class="reroll" data-p="">Annuler</button></div>`;
    const fin=v=>{fond.classList.remove("open");setTimeout(()=>fond.remove(),250);ok(v||null);};
    fond.onclick=ev=>{if(ev.target===fond)fin(null);const b=ev.target.closest("[data-p]");if(b)fin(b.dataset.p);};
    document.body.appendChild(fond);
    requestAnimationFrame(()=>fond.classList.add("open"));
  });
}

// Historique filtré selon la période choisie (la séance partagée est toujours incluse)
function historiquePour(e,periode){
  const tout=histLocal();
  if(periode!=="annee")return tout;
  const an=new Date().getFullYear();
  const filtre=tout.filter(x=>new Date(x.date).getFullYear()===an||x.id===e.id);
  return filtre.length?filtre:[e];
}

// Partage : image + texte si le téléphone le permet, sinon téléchargement de la carte
async function partagerSeance(e){
  const periode=await choisirPeriode();
  if(!periode)return;
  const r=resumeSeance(e,historiquePour(e,periode));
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
