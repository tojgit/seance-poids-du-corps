// Statistiques — découpé depuis index.html (ordre de chargement : voir index.html)
const ST={period:90,theme:"all",mode:"evo",metric:"min"};
const PERIODS=[[30,"1 mois"],[60,"2 mois"],[90,"3 mois"],[180,"6 mois"],[365,"1 an"],[0,"Tout"]];
function keysOf(e){return (e.keys||(e.ex||[]).map(n=>Object.keys(EX).find(k=>EX[k].name===n))).filter(k=>k&&EX[k]);}
function weekStart(d){const x=new Date(d);x.setHours(0,0,0,0);x.setDate(x.getDate()-((x.getDay()+6)%7));return x;}
function statsEntries(){
  const cut=ST.period?Date.now()-ST.period*86400000:0;
  return histLocal().filter(e=>new Date(e.date).getTime()>=cut&&(ST.theme==="all"||e.theme===ST.theme));
}
function renderStats(){
  $("stPeriod").innerHTML=PERIODS.map(([d,n])=>`<button data-p="${d}" class="${ST.period===d?"on":""}">${n}</button>`).join("");
  $("stTheme").innerHTML=`<button data-t="all" class="${ST.theme==="all"?"on":""}">Tous les thèmes</button>`+Object.entries(THEMES).map(([k,t])=>`<button data-t="${k}" class="${ST.theme===k?"on":""}">${t.name}</button>`).join("");
  $("stMode").innerHTML=[["evo","Évolution"],["zone","Parties du corps"]].map(([k,n])=>`<button data-m="${k}" class="${ST.mode===k?"on":""}">${n}</button>`).join("");
  $("stMetric").innerHTML=ST.mode==="evo"?[["min","Minutes"],["count","Séances"]].map(([k,n])=>`<button data-x="${k}" class="${ST.metric===k?"on":""}">${n}</button>`).join(""):"";
  const list=statsEntries();
  const total=Math.round(list.reduce((t,e)=>t+(e.dur||0),0)/60);
  $("stNote").textContent=list.length?`${list.length} séance${list.length>1?"s":""} · ${total} min sur la période.`:"Aucune séance sur cette période.";
  if(!list.length){$("stChart").innerHTML="<p class='note'>Pas encore de données à afficher.</p>";return;}
  if(ST.mode==="zone")renderZones(list);else renderEvo(list);
}
const ZCOL={"Pectoraux":"#ef5350","Épaules":"#ff8a65","Bras":"#ffca28","Dos":"#66bb6a","Abdos":"#26c6da","Fessiers":"#ec407a","Cuisses":"#42a5f5","Mollets":"#7e57c2","Cardio":"#b0bec5","Mobilité & étirements":"#9ccc65","Autre":"#8a8e98"};
function renderEvo(list){
  const start=weekStart(ST.period?Date.now()-ST.period*86400000:Math.min(...list.map(e=>new Date(e.date).getTime())));
  const end=weekStart(Date.now());
  const bins=[];for(let d=new Date(start);d<=end;d.setDate(d.getDate()+7))bins.push(new Date(d));
  const byBin=bins.map(()=>({}));
  const seen=new Set();
  list.forEach(e=>{
    const i=bins.findIndex(b=>b.getTime()===weekStart(e.date).getTime());if(i<0)return;
    if(ST.metric==="count"){byBin[i]["_"]=(byBin[i]["_"]||0)+1;seen.add("_");return;}
    const ks=keysOf(e);if(!ks.length)return;
    const per=(e.dur||0)/60/ks.length;
    ks.forEach(k=>{const z=zoneOf(k);byBin[i][z]=(byBin[i][z]||0)+per;seen.add(z);});
  });
  const totals=byBin.map(o=>Object.values(o).reduce((t,v)=>t+v,0));
  const max=Math.max(1,...totals);
  const W=320,H=180,pad=24,bw=(W-pad*2)/bins.length;
  const bars=byBin.map((o,i)=>{
    let y=H-pad;
    return Object.entries(o).map(([z,v])=>{
      const h=(v/max)*(H-pad-10);y-=h;
      const col=z==="_"?"var(--warm)":(ZCOL[z]||ZCOL.Autre);
      return `<rect x="${(pad+i*bw+bw*0.15).toFixed(1)}" y="${y.toFixed(1)}" width="${(bw*0.7).toFixed(1)}" height="${h.toFixed(1)}" fill="${col}"><title>${bins[i].toLocaleDateString("fr-FR")} · ${z==="_"?"":esc(z)+" · "}${Math.round(v*10)/10}${ST.metric==="min"?" min":""}</title></rect>`;
    }).join("");
  }).join("");
  const step=Math.max(1,Math.ceil(bins.length/5));
  const labels=bins.map((b,i)=>i%step===0?`<text x="${(pad+i*bw+bw/2).toFixed(1)}" y="${H-6}" font-size="9" text-anchor="middle" class="rmut">${b.getDate()}/${b.getMonth()+1}</text>`:"").join("");
  const legend=ST.metric==="min"?[...seen].sort().map(z=>`<span style="display:inline-flex;align-items:center;gap:4px"><i style="width:10px;height:10px;border-radius:3px;background:${ZCOL[z]||ZCOL.Autre};display:inline-block"></i>${esc(z)}</span>`).join(""):"";
  $("stChart").innerHTML=`<div style="font-size:12px;color:var(--mut);margin-bottom:4px">${ST.metric==="min"?"Minutes par semaine, par zone du corps":"Séances par semaine"} (max ${Math.round(max*10)/10})</div><svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block">${bars}${labels}</svg><div style="display:flex;flex-wrap:wrap;gap:8px 12px;font-size:12px;color:var(--mut);margin-top:6px">${legend}</div>`;
}
const RADAR_ZONES=["Pectoraux","Épaules","Bras","Dos","Abdos","Fessiers","Cuisses","Mollets","Cardio","Mobilité & étirements"];
function zoneMinutes(list){
  const z={};RADAR_ZONES.forEach(n=>z[n]=0);
  list.forEach(e=>{const ks=keysOf(e);if(!ks.length)return;const per=(e.dur||0)/60/ks.length;ks.forEach(k=>{const n=zoneOf(k);if(n in z)z[n]+=per;});});
  return z;
}
function renderZones(list){
  const now=Date.now(),P=ST.period*86400000;
  const cur=zoneMinutes(list);
  const prevList=ST.period?histLocal().filter(e=>{const t=new Date(e.date).getTime();return t>=now-2*P&&t<now-P&&(ST.theme==="all"||e.theme===ST.theme);}):[];
  const prev=zoneMinutes(prevList);
  const max=Math.max(1,...RADAR_ZONES.map(n=>Math.max(cur[n],prev[n])));
  const C=150,R=105,n=RADAR_ZONES.length;
  const pt=(i,v)=>{const ang=-Math.PI/2+i*2*Math.PI/n;const r=R*v/max;return [C+r*Math.cos(ang),C+r*Math.sin(ang)];};
  const poly=vals=>vals.map((v,i)=>pt(i,v).map(x=>x.toFixed(1)).join(",")).join(" ");
  const rings=[0.25,0.5,0.75,1].map(f=>`<polygon points="${RADAR_ZONES.map((_,i)=>pt(i,max*f).map(x=>x.toFixed(1)).join(",")).join(" ")}" fill="none" class="rgrid" stroke-width="1"/>`).join("");
  const axes=RADAR_ZONES.map((_,i)=>{const [x,y]=pt(i,max);return `<line x1="${C}" y1="${C}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" class="rgrid"/>`;}).join("");
  const labels=RADAR_ZONES.map((name,i)=>{const ang=-Math.PI/2+i*2*Math.PI/n;const x=C+(R+22)*Math.cos(ang),y=C+(R+22)*Math.sin(ang);const anchor=Math.abs(Math.cos(ang))<0.2?"middle":(Math.cos(ang)>0?"start":"end");return `<text x="${x.toFixed(1)}" y="${(y+4).toFixed(1)}" font-size="10" class="rlab" text-anchor="${anchor}">${esc(name.replace(" & étirements",""))}</text>`;}).join("");
  const curPts=RADAR_ZONES.map(k=>cur[k]);
  const prevPts=RADAR_ZONES.map(k=>prev[k]);
  const prevLayer=ST.period?`<polygon points="${poly(prevPts)}" fill="none" class="rprev"/>`:"";
  const curLayer=`<polygon points="${poly(curPts)}" fill="var(--warm)" fill-opacity=".35" stroke="var(--warm)" stroke-width="2"/>`;
  const legend=ST.period?`<div style="font-size:12px;color:var(--mut);display:flex;gap:14px;justify-content:center;margin-top:4px"><span><b style="color:var(--warm)">■</b> Période choisie</span><span><b style="color:#8a8e98">- - -</b> Période précédente</span></div>`:"";
  const total=curPts.reduce((t,v)=>t+v,0)||1;
  const top=RADAR_ZONES.map((k,i)=>[k,cur[k]]).sort((x,y)=>y[1]-x[1]).filter(x=>x[1]>0).slice(0,3).map(([k,v])=>`${esc(k)} (${Math.round(v/total*100)} %)`).join(" · ");
  $("stChart").innerHTML=`<svg viewBox="-40 0 380 300" width="100%" style="display:block;max-width:400px;margin:0 auto">${rings}${axes}${prevLayer}${curLayer}${labels}</svg>${legend}<p class="note" style="text-align:center">Zones les plus travaillées : ${top||"–"}</p><p class="note" style="font-size:11px">Temps estimé : réparti à parts égales entre les exercices d'une séance.</p>`;
}
$("stPeriod").onclick=ev=>{const b=ev.target.closest("[data-p]");if(b){ST.period=+b.dataset.p;renderStats();}};
$("stTheme").onclick=ev=>{const b=ev.target.closest("[data-t]");if(b){ST.theme=b.dataset.t;renderStats();}};
$("stMode").onclick=ev=>{const m=ev.target.closest("[data-m]");if(m){ST.mode=m.dataset.m;renderStats();}};
$("stMetric").onclick=ev=>{const x=ev.target.closest("[data-x]");if(x){ST.metric=x.dataset.x;renderStats();}};
function openStats(){
  ["vHist"].forEach(id=>$(id).classList.add("hidden"));
  $("vStats").classList.remove("hidden");renderStats();window.scrollTo(0,0);
}
$("statsBtn").onclick=openStats;
$("statsBack").onclick=()=>{$("vStats").classList.add("hidden");openHist();};
function renderHist(){
  const a=histLocal().sort((x,y)=>y.date.localeCompare(x.date));
  const mins=Math.round(a.reduce((t,e)=>t+(e.dur||0),0)/60);
  const avg=a.length?(a.reduce((t,e)=>t+(e.effort||0),0)/a.length).toFixed(1):"–";
  $("histStats").innerHTML=`<b>${a.length}</b> séance${a.length>1?"s":""} · <b>${mins}</b> min au total · effort moyen <b>${avg}/5</b>`+(sbUser?"":"<p>Historique sur cet appareil. Connecte-toi pour le retrouver ailleurs.</p>");
  $("histList").innerHTML=a.length?a.map(e=>`<div class="hi"><h3>${esc(THEMES[e.theme]?THEMES[e.theme].name:e.theme)} · ${esc(LEVELS[e.level]?LEVELS[e.level].name:e.level)}</h3>
    <small>${new Date(e.date).toLocaleString("fr-FR",{dateStyle:"medium",timeStyle:"short"})} · ${Math.round((e.dur||0)/60)} min</small>
    <p>Effort ${e.effort}/5 · Énergie ${e.energie}/5 · Gêne ${e.gene}/5</p>
    ${e.note?`<p>« ${esc(e.note)} »</p>`:""}
    <p>${(e.ex||[]).map(esc).join(" · ")}</p>
    <div class="hiAct"><button class="reroll" data-share="${esc(e.id)}">Partager</button><button class="reroll" data-redo="${esc(e.id)}">Refaire cette séance</button><button class="reroll danger" data-del="${esc(e.id)}">Supprimer</button></div></div>`).join(""):"<p class='note'>Aucune séance enregistrée pour l'instant.</p>";
}

