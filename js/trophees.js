// Trophées et carte de fin de programme (1.24.0)
// Chaque trophée correspond à une étape précise, calculée depuis l'historique et les programmes finis.
// TRO garde les trophées gagnés {id:date} : supprimer une séance ou faire une pause n'en retire aucun.
const TRO_FAMILLES=["Programmes","Séances","Régularité","Curiosité"];
const TRO_SEANCES=[5,15,30,50,100,200],TRO_SEMAINES=[2,4,8,12,26,52],TRO_DOUX=10;
function troLire(d){const o={};if(d&&typeof d==="object")Object.keys(d).forEach(k=>{if(typeof d[k]==="string")o[k]=d[k];});return o;}
let TRO={};
try{TRO=troLire(JSON.parse(localStorage.getItem("pdc-tro")||"null"));}catch(e){logErr("stockage",e)}
function troSauver(){try{localStorage.setItem("pdc-tro",JSON.stringify(TRO))}catch(e){logErr("stockage",e)}}
// Trophées reçus du compte : on garde tous ceux des deux côtés, avec la date la plus ancienne
function tropheesFusion(d){
  const r=troLire(d);Object.keys(r).forEach(k=>{if(!TRO[k]||r[k]<TRO[k])TRO[k]=r[k];});
  troSauver();
}

// ---------- Calcul ----------
// Parcourt l'historique dans l'ordre : compteurs actuels et date à laquelle chaque étape a été atteinte
function troBilan(){
  const l=histLocal().filter(e=>e.date).sort((a,b)=>a.date.localeCompare(b.date)),dates={},themes=new Set(),B={seances:l.length,semaines:0,doux:0,themes:0,dates};
  const note=(id,d)=>{if(!dates[id])dates[id]=d;};
  let sem=null,suite=0;
  l.forEach((e,i)=>{
    if(TRO_SEANCES.includes(i+1))note("s"+(i+1),e.date);
    const w=weekStart(e.date);
    if(!sem||w.getTime()!==sem.getTime()){
      const attendue=sem&&new Date(sem);if(attendue)attendue.setDate(attendue.getDate()+7);
      suite=attendue&&attendue.getTime()===w.getTime()?suite+1:1;sem=w;
      if(TRO_SEMAINES.includes(suite))note("r"+suite,e.date);
    }
    if(THEMES[e.theme]){themes.add(e.theme);if(themes.size===Object.keys(THEMES).length)note("c1",e.date);}
    if(calme(e.theme)&&++B.doux===TRO_DOUX)note("c2",e.date);
  });
  B.themes=themes.size;
  // Semaines d'affilée en cours : la série tient encore si la dernière séance date de cette semaine ou de la précédente
  if(sem){const lim=weekStart(Date.now());lim.setDate(lim.getDate()-7);if(sem>=lim)B.semaines=suite;}
  PROG.finis.forEach(f=>note(f.id,f.date));
  if(PROG.finis.length>=PROGRAMMES.length)note("c3",PROG.finis.map(f=>f.date).sort().pop());
  return B;
}
// Enregistre les étapes atteintes et renvoie les trophées gagnés depuis le dernier appel
function tropheesMaj(){
  const d=troBilan().dates,neufs=Object.keys(d).filter(k=>!TRO[k]);
  if(neufs.length){neufs.forEach(k=>TRO[k]=d[k]);troSauver();cloudSave();}
  return neufs;
}
// Liste complète : « but » dit l'étape à atteindre, « gagne » l'étape atteinte
function trophees(){
  const B=troBilan(),L=[];
  PROGRAMMES.forEach(p=>{const nb=progEtapes(p).length,enCours=PROG.id===p.id;L.push({fam:0,id:p.id,nom:p.nom,p,sur:nb,fait:enCours?PROG.fait.length:0,unite:"étape",but:`Faire les ${nb} étapes du programme`,gagne:`Les ${nb} étapes du programme sont faites`,court:`${nb} étapes`});});
  TRO_SEANCES.forEach(x=>L.push({fam:1,id:"s"+x,num:x,nom:`${x} séances`,sur:x,fait:B.seances,unite:"séance",but:`Enregistrer ${x} séances, libres ou de programme`,gagne:`${x} séances enregistrées`,court:`${x} séances`}));
  TRO_SEMAINES.forEach(x=>L.push({fam:2,id:"r"+x,sem:x,nom:x===52?"Un an":x===26?"Six mois":`${x} semaines`,sur:x,fait:B.semaines,unite:"semaine",but:`Faire au moins une séance par semaine, ${x} semaines d'affilée`,gagne:`Au moins une séance par semaine, ${x} semaines d'affilée`,court:x>12?`${x} semaines d'affilée`:"d'affilée"}));
  const nt=Object.keys(THEMES).length,np=PROGRAMMES.length;
  L.push({fam:3,id:"c1",forme:"points",nom:"Touche-à-tout",sur:nt,fait:B.themes,unite:"thème",but:`Faire une séance dans chacun des ${nt} thèmes`,gagne:`Une séance faite dans chacun des ${nt} thèmes`,court:`${nt} thèmes essayés`},
    {fam:3,id:"c2",forme:"ondes",nom:"Tout en douceur",sur:TRO_DOUX,fait:B.doux,unite:"séance",but:`Faire ${TRO_DOUX} séances d'étirements ou de Pilates`,gagne:`${TRO_DOUX} séances d'étirements ou de Pilates`,court:`${TRO_DOUX} étirements ou Pilates`},
    {fam:3,id:"c3",forme:"anneaux",nom:"Les six anneaux",sur:np,fait:PROG.finis.length,unite:"programme",but:`Finir les ${np} programmes`,gagne:`Les ${np} programmes sont finis`,court:`${np} programmes finis`});
  L.forEach(t=>{t.ok=!!TRO[t.id];t.date=TRO[t.id];});
  return L;
}
// Le plus proche : celui dont la plus grande part est déjà faite
const tropheeProchain=()=>trophees().filter(t=>!t.ok&&(t.fam||t.fait)&&t.fait<t.sur).sort((a,b)=>b.fait/b.sur-a.fait/a.sur)[0]||null;
const troReste=t=>`Encore ${pluriel(t.sur-t.fait,t.unite)}${t.fam===2?" d'affilée":""}`;
const troBarre=t=>`<span class="tBar"><i style="width:${Math.round(t.fait/t.sur*100)}%"></i></span>`;

// ---------- Médailles : une forme par famille ----------
const troPt=(r,a)=>{const x=(a-90)*Math.PI/180;return (100+r*Math.cos(x)).toFixed(1)+" "+(100+r*Math.sin(x)).toFixed(1);};
const TRO_ROSACE=(()=>{let s="";for(let a=0;a<360;a+=3)s+=(a?"L":"M")+troPt(91+5*Math.cos(a*12*Math.PI/180),a);return s+"Z";})();
function medaille(t,cl){
  const ok=t.ok,O="#ef4f3b",N="var(--tn)",J="#ffd84d",B="#fff",off="var(--line)",mt="var(--mut)";let s="";
  const txt=(v,y,sz,c)=>`<text x="100" y="${y}" text-anchor="middle" font-family="Archivo,sans-serif" font-weight="900" font-size="${sz}" fill="${c}">${v}</text>`;
  if(t.p){
    const pas=360/t.sur;if(ok)s+=`<circle cx="100" cy="100" r="78" fill="${O}"/>`;
    for(let i=0;i<t.sur;i++)s+=`<path d="M${troPt(90,i*pas+4)}A90 90 0 0 1 ${troPt(90,(i+1)*pas-4)}" fill="none" stroke="${ok||i<t.fait?O:off}" stroke-width="8" stroke-linecap="round"/>`;
    const A=ANIM[t.p.f].f,q=A[A.length-1],[x,y,c]=progCadre(t.p.f).split(" ").map(Number),k=106/c;
    s+=`<g transform="translate(${100-(x+c/2)*k} ${100-(y+c/2)*k}) scale(${k})" stroke="${ok?B:mt}" stroke-width="7" stroke-linecap="round" fill="${ok?B:mt}"${ok?"":' opacity=".6"'}>${BONES.map(([a,b,d])=>`<line${d?' opacity=".5"':""} x1="${q[a][0]}" y1="${q[a][1]}" x2="${q[b][0]}" y2="${q[b][1]}"/>`).join("")}<circle cx="${q.head[0]}" cy="${q.head[1]}" r="8.5" stroke="none"/></g>`;
  }else if(t.num){
    s+=`<path d="${TRO_ROSACE}" fill="${ok?J:"none"}" stroke="${ok?J:off}" stroke-width="5"/>`+(ok?`<circle cx="100" cy="100" r="72" fill="none" stroke="#121212" stroke-width="4"/>`:"")+txt(t.num,t.num>99?122:128,t.num>99?64:80,ok?"#121212":mt);
  }else if(t.sem){
    s+=ok?`<circle cx="100" cy="100" r="96" fill="${N}"/>`:`<circle cx="100" cy="100" r="94" fill="none" stroke="${off}" stroke-width="5"/>`;
    for(let i=0;i<t.sem;i++){const a=i*360/t.sem;s+=`<path d="M${troPt(66,a)}L${troPt(82,a)}" stroke="${ok?(i%2?J:O):i<t.fait?O:off}" stroke-width="${t.sem>20?5:11}" stroke-linecap="round"/>`;}
    s+=txt(t.sem,120,58,ok?B:mt);
  }else{
    const c=i=>ok?(i%2?J:B):i<t.fait?O:off;
    s+=`<rect x="14" y="14" width="172" height="172" rx="52" fill="${ok?O:"none"}" stroke="${ok?O:off}" stroke-width="5"/>`;
    if(t.forme==="points")for(let i=0;i<t.sur;i++){const [x,y]=i<t.sur-1?troPt(46,i*360/(t.sur-1)).split(" "):[100,100];s+=`<circle cx="${x}" cy="${y}" r="17" fill="${c(i)}"/>`;}
    if(t.forme==="ondes")for(let i=0;i<3;i++)s+=`<path d="M50 ${72+i*28}q12.5 -20 25 0t25 0t25 0t25 0" fill="none" stroke="${ok?c(i):t.fait>i*4?O:off}" stroke-width="10" stroke-linecap="round"/>`;
    if(t.forme==="anneaux")for(let i=0;i<t.sur;i++)s+=`<circle cx="${60+i%3*40}" cy="${i>2?122:78}" r="14" fill="none" stroke="${c(i)}" stroke-width="7"/>`;
  }
  return `<svg class="tMed ${cl||""}" viewBox="0 0 200 200" role="img" aria-label="Trophée ${t.nom}, ${ok?"gagné":"à gagner"}">${s}</svg>`;
}

// ---------- Page « Mes trophées » et accès depuis les stats ----------
function tropheesLien(){
  tropheesMaj();const L=trophees(),g=L.filter(t=>t.ok),t=g.slice().sort((a,b)=>b.date.localeCompare(a.date))[0]||L.find(x=>x.id==="s"+TRO_SEANCES[0]);
  $("troLien").innerHTML=`<button data-p="trophees">${medaille(t)}<span><b>Mes trophées</b><small>${g.length} sur ${L.length}</small></span><i aria-hidden="true">›</i></button>`;
}
function tropheesPage(){
  tropheesMaj();const L=trophees(),t=tropheeProchain();
  return `<button class="reroll" data-p="stats">← Retour</button><h2 class="pTitre">Mes trophées</h2><p class="pSous">${L.filter(x=>x.ok).length} sur ${L.length}. Un trophée gagné reste gagné.</p>`
    +(t?`<div class="tUne"><div><div><p>Le plus proche</p><h3>${t.nom}</h3><p>${troReste(t)}</p>${troBarre(t)}</div>${medaille({...t,ok:true})}</div><button class="go" data-p="${t.p?"fiche":"accueil"}">${t.p?"Voir le programme":"Faire une séance"}</button></div>`:"")
    +TRO_FAMILLES.map((f,i)=>{const l=L.filter(x=>x.fam===i);return `<h3 class="pH3 tFam">${f}<small>${l.filter(x=>x.ok).length} sur ${l.length}</small></h3><div class="tGr">${l.map(x=>`<button data-t="${x.id}">${medaille(x)}${x.nom}${x.court===x.nom?"":`<small>${x.court}</small>`}</button>`).join("")}</div>`;}).join("");
}
function tropheesDetail(id){
  const t=trophees().find(x=>x.id===id);if(!t)return;
  const fini=t.p&&PROG.finis.some(f=>f.id===t.id);
  const fond=document.createElement("div");fond.className="sheetBg";
  fond.innerHTML=`<div class="sheet tFiche" role="dialog" aria-label="Trophée ${t.nom}">${medaille(t)}<h3>${t.nom}</h3><p>${t.ok?t.gagne:t.but}.</p><p><b>${t.ok?"Gagné le "+new Date(t.date).toLocaleDateString("fr-FR",{day:"numeric",month:"long",year:"numeric"}):`${t.fait} sur ${t.sur}`}</b></p>
    ${fini?`<button class="go" data-a="carte">Partager ma carte</button>`:t.ok?"":`<button class="go" data-a="aller">${t.p?"Voir le programme":t.id==="c3"?"Voir les programmes":"Faire une séance"}</button>`}<button class="reroll" data-a="fermer">Fermer</button></div>`;
  fond.onclick=ev=>{
    const b=ev.target.closest("[data-a]");if(ev.target!==fond&&!b)return;
    fond.classList.remove("open");setTimeout(()=>fond.remove(),250);if(!b)return;
    if(b.dataset.a==="carte")partagerProgramme(t.id);
    if(b.dataset.a==="aller"){if(t.p)openProg("fiche",t.id);else if(t.id==="c3")openProg("liste");else show("choose");}
  };
  document.body.appendChild(fond);requestAnimationFrame(()=>fond.classList.add("open"));
}

// ---------- Fin de séance et de programme ----------
// Trophée gagné : un popup descend du haut de l'écran puis repart seul. Plusieurs trophées passent l'un après l'autre.
let troFile=[],troMontre=false;
function tropheesPopup(ids,delai){troFile.push(...ids);setTimeout(troSuivant,delai||0);}
function troSuivant(){
  if(troMontre||!troFile.length)return;
  const id=troFile.shift(),t=trophees().find(x=>x.id===id);if(!t){troSuivant();return;}
  troMontre=true;
  const el=document.createElement("div");el.className="tPop";el.setAttribute("role","status");
  el.innerHTML=`<button>${medaille(t)}<span><small>Trophée gagné</small><b>${t.nom}</b><em>${t.gagne}</em></span></button>`;
  let fini=false;
  const partir=()=>{if(fini)return;fini=true;clearTimeout(minuteur);el.classList.remove("on");setTimeout(()=>{el.remove();troMontre=false;troSuivant();},400);};
  const minuteur=setTimeout(partir,6000);
  let y0=null;
  el.addEventListener("pointerdown",e=>{y0=e.clientY;});
  // Un geste vers le haut le range ; un appui ouvre le trophée
  el.addEventListener("pointermove",e=>{if(y0!==null&&y0-e.clientY>12){y0=null;partir();}});
  el.querySelector("button").onclick=()=>{if(fini)return;partir();tropheesDetail(t.id);};
  document.body.appendChild(el);void el.offsetWidth;el.classList.add("on");vib([60,60,120]);
}
function tropheesFin(neufs,enregistree){
  const p=progFin&&progFin.fini?progDe(progFin.p.suite):null,t=enregistree&&!p&&tropheeProchain();
  $("finSuite").innerHTML=(p?`<div class="tEt"><h3>Et maintenant ?</h3><div class="tChoix"><button data-id="${p.id}">${progFig(p.f)}<b>${p.nom}</b><small>Le programme suivant</small></button><button data-p="accueil">${progFig("squatSaute")}<b>Séance libre</b><small>Le thème que tu veux</small></button></div></div>`:"")
    +(t?`<button class="tProch" data-p="trophees">${medaille(t)}<span><small>${troReste(t)} avant le trophée «&nbsp;${t.nom}&nbsp;»</small>${troBarre(t)}</span></button>`:"");
  progAnimer();tropheesPopup(neufs,500);
}
function tropheesFiniHtml(F){
  const r=resumeProgramme(F.p.id);
  return `<div class="tHero">${progAnneau(F.p,F.nb,F.neuf)}</div><p class="tGain">Programme terminé</p><h3 class="tNom"><span>${F.p.nom}</span></h3><div class="pChif">${r.chiffres.map(([v,l])=>`<div><b>${v}</b><span>${l}</span></div>`).join("")}</div><button class="finGo" data-carte="${F.p.id}">Partager ma carte</button>`;
}

// ---------- Carte de fin de programme (image PNG, mêmes styles que la carte de séance) ----------
// Aucune donnée de santé : programme, nombre de séances, durée et exercices repères seulement
function resumeProgramme(id){
  const p=progDe(id),f=PROG.finis.find(x=>x.id===id)||{},nb=progEtapes(p).length;
  const sec=f.sec||progPlan(p).reduce((t,e)=>t+e.min*60,0);
  const sem=f.debut&&f.date?Math.max(1,Math.ceil((new Date(f.date)-new Date(f.debut)+1)/(7*JOUR))):p.pal.length;
  let ecarts=progEcarts(p).filter(x=>x[1]!==x[2]);
  // Pilates : pas de repère, c'est le temps de tenue qui progresse
  if(!ecarts.length&&calme(p.sem[0])){const T=PALIERS_TENUE[p.sem[0]];ecarts=[["Tenue",`${T[p.pal[0]]} s`,`${T[p.pal[p.pal.length-1]]} s`]];}
  return {id,nom:p.nom,f:p.f,nb,chiffres:[[String(nb),"séances"],[String(sem),sem>1?"semaines":"semaine"],[dureeTotale(Math.round(sec/60)),"de sport"]],ecarts};
}
function texteProgramme(r){
  return [`Programme terminé : ${r.nom}`,r.chiffres.map(([v,l])=>`${v} ${l}`).join(", ")].concat(r.ecarts.map(([n,a,b])=>`${n} : ${a} → ${b}`),CARTE.signature).join("\n");
}
function carteAnneau(g,x,y,r,ep,n,c){
  g.strokeStyle=c;g.lineWidth=ep;g.lineCap="round";const pas=2*Math.PI/n,j=ep/r/2+.035;
  for(let i=0;i<n;i++){g.beginPath();g.arc(x,y,r,-Math.PI/2+i*pas+j,-Math.PI/2+(i+1)*pas-j);g.stroke();}
}
function carteFigurine(g,k,x,y,t,c){
  const A=ANIM[k].f,p=A[A.length-1],[a,b,w]=progCadre(k).split(" ").map(Number),z=t/w;
  g.save();g.translate(x-(a+w/2)*z,y-(b+w/2)*z);g.scale(z,z);g.lineCap="round";g.lineWidth=7;g.strokeStyle=g.fillStyle=c;
  const base=g.globalAlpha;
  BONES.forEach(([q,s,d])=>{g.globalAlpha=d?base*.45:base;g.beginPath();g.moveTo(p[q][0],p[q][1]);g.lineTo(p[s][0],p[s][1]);g.stroke();});
  g.globalAlpha=base;g.beginPath();g.arc(p.head[0],p.head[1],8.5,0,2*Math.PI);g.fill();g.restore();
}
function carteChiffres(g,r,y,M,c1,c2){
  const w=(CARTE.largeur-2*M)/3;
  r.chiffres.forEach(([v,l],i)=>{const x=M+i*w;g.fillStyle=c1;texteAjuste(g,v,x,y,w-24,76,900);g.fillStyle=c2;texteAjuste(g,l,x,y+46,w-24,32,600,CARTE.texte);});
}
// Exercice du début, flèche, exercice de la fin : la taille s'adapte pour tenir sur une ligne
function carteEcart(g,r,y,M,c1,c2){
  const e=r.ecarts[0];if(!e)return;
  g.fillStyle=c2;texteAjuste(g,`${e[0]}, du début à la fin`,M,y,700,30,600,CARTE.texte);
  const max=CARTE.largeur-2*M-98;let t=42;
  do{g.font=`800 ${t}px ${CARTE.police}`;t-=2;}while(g.measureText(e[1]).width+g.measureText(e[2]).width>max&&t>18);
  g.fillStyle=c1;g.fillText(e[1],M,y+56);
  const x=M+g.measureText(e[1]).width+26,fy=y+42;
  g.strokeStyle=c1;g.lineWidth=6;g.lineCap="round";g.beginPath();g.moveTo(x,fy);g.lineTo(x+46,fy);g.moveTo(x+30,fy-15);g.lineTo(x+46,fy);g.lineTo(x+30,fy+15);g.stroke();
  g.fillText(e[2],x+72,y+56);
}
const CARTES_PROG={
  affiche(g,r,W,H){
    const K=CARTE.couleurs,M=90;g.fillStyle=K.encre;g.fillRect(0,0,W,H);
    dessinerLogo(g,M,M-10,84,K.accent,K.clair);carteAnneau(g,W/2,430,300,34,r.nb,K.accent);carteFigurine(g,r.f,W/2,430,400,K.clair);
    g.fillStyle=K.gris;texteAjuste(g,"Programme terminé",M,850,W-2*M,40,700,CARTE.texte);
    const t=r.nom.toUpperCase();let z=98;do{z-=2;g.font=`900 ${z}px ${CARTE.police}`;}while(g.measureText(t).width>W-2*M-36);
    g.fillStyle=K.jaune;g.fillRect(M,878,g.measureText(t).width+36,z*1.2);g.fillStyle=K.encre;g.fillText(t,M+18,878+z*.96);
    carteChiffres(g,r,1108,M,K.clair,K.gris);carteEcart(g,r,1222,M,K.clair,K.gris);
  },
  carnet(g,r,W,H){
    const K=CARTE.couleurs,M=80;g.fillStyle=K.papier;g.fillRect(0,0,W,H);
    dessinerLogo(g,M,M,92,K.accent,K.encre);g.fillStyle=K.mut;g.textAlign="right";texteAjuste(g,CARTE.signature,W-M,M+58,700,32,700,CARTE.texte);g.textAlign="left";
    ["PROGRAMME","TERMINÉ"].forEach((t,i)=>{const y=330+i*112;g.font=`900 104px ${CARTE.police}`;g.fillStyle=K.jaune;g.fillRect(M,y-92,g.measureText(t).width+28,112);g.fillStyle=K.encre;g.fillText(t,M+14,y);});
    g.save();g.shadowColor="rgba(0,0,0,.08)";g.shadowBlur=34;g.shadowOffsetY=12;g.fillStyle=K.blanc;rectArrondi(g,M,520,W-2*M,400,36);g.fill();g.restore();
    carteAnneau(g,M+200,720,140,18,r.nb,K.accent);carteFigurine(g,r.f,M+200,720,190,K.encre);
    const l=lignesNom(r.nom);g.fillStyle=K.encre;l.forEach((t,i)=>texteAjuste(g,t,M+390,745-(l.length-1)*38+i*76,W-2*M-430,70,900));
    carteChiffres(g,r,1040,M,K.encre,K.mut);if(r.ecarts.length){g.fillStyle="#e4e1d8";g.fillRect(M,1126,W-2*M,2);}carteEcart(g,r,1192,M,K.encre,K.mut);
  },
  orange(g,r,W,H){
    const K=CARTE.couleurs,M=90;g.fillStyle=K.accent;g.fillRect(0,0,W,H);
    g.save();g.globalAlpha=.2;carteAnneau(g,760,330,430,60,r.nb,K.blanc);g.restore();carteFigurine(g,r.f,700,340,470,K.blanc);
    const l=lignesNom(r.nom),y=1012-(l.length-1)*132;
    g.fillStyle=K.blanc;texteAjuste(g,"Programme terminé",M,y-140,W-2*M,42,700,CARTE.texte);
    g.fillStyle=K.encre;l.forEach((t,i)=>texteAjuste(g,t,M-4,y+i*132,W-2*M,146,900));
    carteChiffres(g,r,1150,M,K.blanc,K.blanc);g.fillStyle=K.blanc;texteAjuste(g,CARTE.signature,M,H-68,W-2*M,32,700,CARTE.texte);
  }
};
// Nom du programme sur deux lignes au plus, coupé au plus équilibré
function lignesNom(nom){
  const m=nom.toUpperCase().split(" ");if(m.length<2)return m;
  let mieux=null;
  for(let i=1;i<m.length;i++){const a=m.slice(0,i).join(" "),b=m.slice(i).join(" "),l=Math.max(a.length,b.length);if(!mieux||l<mieux.l)mieux={l,t:[a,b]};}
  return mieux.t;
}
async function dessinerCarteProgramme(r,style){
  try{await Promise.all(["900 90px Archivo","800 42px Archivo","700 30px Figtree","600 30px Figtree"].map(f=>document.fonts.load(f)));}catch(e){logErr("partage",e)}
  const c=document.createElement("canvas");c.width=CARTE.largeur;c.height=CARTE.hauteur;
  CARTES_PROG[style](c.getContext("2d"),r,c.width,c.height);
  return new Promise((ok,ko)=>c.toBlob(b=>b?ok(b):ko(new Error("carte non générée")),"image/png"));
}
async function partagerProgramme(id){
  if(!progDe(id))return;
  const r=resumeProgramme(id);let blobs;
  try{blobs=await Promise.all(CARTE.styles.map(s=>dessinerCarteProgramme(r,s[0])));}catch(e){logErr("partage",e);showToast("Impossible de créer l'image");return;}
  await envoyerImage(blobs,`programme-${id}.png`,"Programme terminé",texteProgramme(r));
}
