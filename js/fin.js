// 1.17.0 : écran de fin de séance à part entière (le minuteur et le dernier exercice disparaissent)
// et curseurs du bilan fluides : on glisse, le mot change à chaque cran, le rond se cale en douceur.
const CURSEURS=[
  {id:"gEff",nom:"Effort ressenti",def:3,c:"var(--orange)",mots:["Très facile","Facile","Moyen","Dur","Très dur"],ech:["Facile","Très dur"]},
  {id:"gEne",nom:"Énergie",def:3,c:"var(--rest)",mots:["À plat","Fatigué","Correcte","En forme","Au top"],ech:["À plat","Au top"]},
  {id:"gGene",nom:"Gêne ou douleur",def:1,c:"var(--stretch)",mots:["Aucune","Légère","Modérée","Forte","Très forte"],ech:["Aucune","Très forte"]}
];
const CUR_BORD=9,curPos=v=>`calc(${CUR_BORD}px + (100% - ${2*CUR_BORD}px) * ${(v-1)/4})`;
$("curseurs").innerHTML=CURSEURS.map(c=>`<div class="cur" style="--c:${c.c}">
  <div class="curH"><span id="l-${c.id}">${c.nom}</span><b class="curVal" id="m-${c.id}"></b></div>
  <div class="piste" id="p-${c.id}" role="slider" tabindex="0" aria-labelledby="l-${c.id}" aria-valuemin="1" aria-valuemax="5">
    <i class="pFond"></i><i class="pPlein"></i><span class="pPts">${"<i></i>".repeat(5)}</span><i class="pPouce"></i></div>
  <div class="curEch"><span>${c.ech[0]}</span><span>${c.ech[1]}</span></div></div>`).join("");
function curPoser(c,v,x){
  const p=$("p-"+c.id),pl=p.querySelector(".pPlein"),po=p.querySelector(".pPouce");
  const l=x==null?curPos(v):x+"px";po.style.left=l;pl.style.width=l;
  p.querySelectorAll(".pPts i").forEach((i,k)=>i.classList.toggle("on",k<v));
  p.setAttribute("aria-valuenow",v);p.setAttribute("aria-valuetext",c.mots[v-1]);
  const inp=$(c.id),m=$("m-"+c.id);
  if(+inp.value!==v||!m.textContent){
    const change=!!m.textContent&&+inp.value!==v;
    inp.value=v;m.textContent=c.mots[v-1];
    if(change){m.classList.remove("anim");void m.offsetWidth;m.classList.add("anim");try{navigator.vibrate&&$("optVib").checked&&navigator.vibrate(8)}catch(e){}}
  }
}
function curseursReset(){CURSEURS.forEach(c=>{$("m-"+c.id).textContent="";curPoser(c,c.def);});}
CURSEURS.forEach(c=>{
  const p=$("p-"+c.id);
  const lire=ev=>{const r=p.getBoundingClientRect(),x=Math.max(CUR_BORD,Math.min(r.width-CUR_BORD,ev.clientX-r.left));return [x,Math.round((x-CUR_BORD)/(r.width-2*CUR_BORD)*4)+1];};
  p.addEventListener("pointerdown",ev=>{try{p.setPointerCapture(ev.pointerId)}catch(e){}p.classList.add("glisse");const [x,v]=lire(ev);curPoser(c,v,x);});
  p.addEventListener("pointermove",ev=>{if(!p.classList.contains("glisse"))return;const [x,v]=lire(ev);curPoser(c,v,x);});
  const fin=()=>{if(!p.classList.contains("glisse"))return;p.classList.remove("glisse");curPoser(c,+$(c.id).value);};
  p.addEventListener("pointerup",fin);p.addEventListener("pointercancel",fin);
  p.addEventListener("keydown",ev=>{const d={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1}[ev.key];if(d){ev.preventDefault();curPoser(c,Math.max(1,Math.min(5,+$(c.id).value+d)));}});
});
curseursReset();

// Résumé de la séance en haut de l'écran de fin
function finRemplir(){
  const th=THEMES[curTheme],lv=LEVELS[curLevel];
  $("finTheme").textContent=(bonus?"Étirements en plus":(th?th.name:"")+(lv?" · "+lv.name:""));
  const dur=pendingSess?pendingSess.dur:(etirSauve?etirSauve.TOTAL:TOTAL);
  const nbEx=pendingSess?pendingSess.keys.length:(cur?cur.circuit.length:0);
  const nbEt=(cur&&cur.cool?cur.cool.length:0)+etirFaits.size;
  const pl=(n,m)=>n+" "+(n>1?m+"s":m);
  $("finChiffres").innerHTML=[[Math.max(1,Math.round(dur/60)),"minute"],[nbEx,"exercice"],[nbEt,"étirement"]]
    .map(([n,m])=>`<div><b>${n}</b><span>${pl(n,m).replace(/^\d+ /,"")}</span></div>`).join("");
  const a=document.querySelector(".finAnneau");a.classList.remove("trace");void a.offsetWidth;a.classList.add("trace");
}
// Quand l'écran de fin s'affiche, il prend toute la place : plus de minuteur ni de dernier exercice
new MutationObserver(()=>{
  const on=!$("doneBox").classList.contains("hidden");
  document.documentElement.classList.toggle("finSeance",on);
  if(on){setTimeout(finRemplir,0);window.scrollTo(0,0);}
}).observe($("doneBox"),{attributes:true,attributeFilter:["class"]});
$("bilanSave").addEventListener("click",()=>{
  $("finOkTitre").textContent="Séance enregistrée";
  $("finResume").textContent=CURSEURS.map(c=>c.nom.split(" ")[0]+" : "+c.mots[$(c.id).value-1].toLowerCase()).join(" · ");
});
$("bilanSkip").addEventListener("click",()=>{$("finOkTitre").textContent="Bilan passé";$("finResume").textContent="Cette séance n'est pas ajoutée à ton historique.";});
