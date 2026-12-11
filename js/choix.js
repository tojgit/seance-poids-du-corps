// Écran de choix — découpé depuis index.html (ordre de chargement : voir index.html)
// ================= CHOIX =================
function choose(){
  bindAcc();
  cloudSave();
  $("themes").innerHTML=Object.entries(THEMES).map(([k,t])=>`<button data-t="${k}" class="${k===theme?"on":""}"><b>${t.name}</b><span>${t.desc}</span></button>`).join("");
  $("levels").innerHTML=Object.entries(LEVELS).map(([k,l])=>`<button data-l="${k}" class="${k===level?"on":""}"><div class="fl">${[1,2,3].map(n=>`<i class="${n<=l.f?"f":""}"></i>`).join("")}</div><b>${l.name}</b><span>${l.desc}</span></button>`).join("");
  $("eqs").innerHTML=Object.entries(EQUIP).map(([k,n])=>`<button data-e="${k}" class="${eq[k]?"on":""}">${n}</button>`).join("");
  $("eqs").querySelectorAll("button").forEach(b=>b.onclick=()=>{const k=b.dataset.e;eq[k]=!eq[k];if(!eq[k])delete eq[k];pending=draw(theme,eq,recent);choose()});
  document.querySelectorAll("[data-mat]").forEach(inp=>{const k=inp.dataset.mat;inp.value=(MAT[k]||[]).join(", ");inp.onchange=()=>{
    let v=inp.value.split(",").map(x=>x.trim()).filter(Boolean);
    if(k!=="band"){v=[...new Set(v.map(Number).filter(n=>n>0&&isFinite(n)))].sort((a,b)=>a-b);}
    if(v.length)MAT[k]=v;else delete MAT[k];saveMat();choose();};});
  $("themes").querySelectorAll("button").forEach(b=>b.onclick=()=>{theme=b.dataset.t;pending=draw(theme,eq,recent);choose()});
  $("levels").querySelectorAll("button").forEach(b=>b.onclick=()=>{level=b.dataset.l;choose()});
  const L=LEVELS[level],tot=totalOf(build(pending,level)),cl=pending.circuit,fl=pending.flow;
  $("eqWrap").classList.toggle("off",fl);
  $("sumDur").textContent="≈ "+Math.round(tot/60)+" min";
  $("sumTxt").innerHTML=fl?`${cl.length} positions · ${FLOW[level].hold} s chacune<br>enchaînement calme, sans matériel`:`${cl.length} exercices · ${L.rounds} tours<br>${L.work} s effort / ${L.rest} s récup`;
  $("sumEx").innerHTML=cl.map(k=>EX[k].name+tagOf(k)).join(" · ")+(fl||cl.some(k=>EX[k].eq)?"":"<br>Poids du corps uniquement");
  $("excl").innerHTML=Object.keys(EX).sort((a,b)=>EX[a].name.localeCompare(EX[b].name,"fr")).map(k=>`<button data-x="${k}" class="${EXCL.has(k)?"ex":""}">${EX[k].name}</button>`).join("");
  $("excl").querySelectorAll("button").forEach(b=>b.onclick=()=>{const k=b.dataset.x;EXCL.has(k)?EXCL.delete(k):EXCL.add(k);saveEx();pending=draw(theme,eq,recent);choose()});
  $("exclCount").textContent=EXCL.size?`(${EXCL.size} exclu${EXCL.size>1?"s":""})`:"";
  $("exclReset").onclick=()=>{EXCL.clear();saveEx();pending=draw(theme,eq,recent);choose()};
  if(pending.warn)$("sumEx").innerHTML+="<br><span style='color:var(--warm)'>Trop d'exercices exclus pour ce thème : un exercice de secours a été ajouté.</span>";
  selHeader();
}
$("rerollBtn").onclick=()=>{
  const before=pending.circuit.join();let n=0;
  do{pending=draw(theme,eq,new Set([...recent,...pending.circuit]));n++;}while(pending.circuit.join()===before&&n<10);
  choose();
};
$("goBtn").onclick=()=>{launch();show("timer");};
function launch(){
  pause();cur=pending;steps=build(cur,level);TOTAL=totalOf(steps);
  recent=new Set(cur.circuit);
  try{const nc=JSON.stringify({t:theme,l:level,e:eq});if(nc!==localStorage.getItem("pdc-choice")){localStorage.setItem("pdc-choice",nc);touch("choice");}localStorage.setItem("pdc-last",JSON.stringify(cur.circuit))}catch(e){logErr("stockage",e)}
  pending=draw(theme,eq,recent);
  ensureAudio();
  curTheme=theme;curLevel=level;
  reset();header();plan(cur);
}

// ================= DÉTAIL =================
