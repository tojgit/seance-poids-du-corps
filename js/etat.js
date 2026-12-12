// État, voix et réglages — découpé depuis index.html (ordre de chargement : voir index.html)
// ================= ÉTAT =================
const COLORS={prep:"--warm",warm:"--warm",work:"--work",flow:"--stretch",rest:"--rest",stretch:"--stretch"};
const $=id=>document.getElementById(id);
const C=2*Math.PI*108; $("ring").style.strokeDasharray=C;
let theme="full",level="normal";
let eq={chair:true};
try{const s=JSON.parse(localStorage.getItem("pdc-choice")||"{}");if(THEMES[s.t])theme=s.t;if(LEVELS[s.l])level=s.l;if(s.e&&typeof s.e==="object")eq=s.e;}catch(e){logErr("stockage",e)}
let recent=new Set();
try{(JSON.parse(localStorage.getItem("pdc-last")||"[]")||[]).forEach(k=>recent.add(k))}catch(e){logErr("stockage",e)}
let EXCL=new Set();try{EXCL=new Set(JSON.parse(localStorage.getItem("pdc-excl")||"[]"))}catch(e){logErr("stockage",e)}
const MAT_DEF={kb:1,db:1,band:1};
let TS={};try{TS=JSON.parse(localStorage.getItem("pdc-ts")||"{}")}catch(e){logErr("stockage",e)}
function touch(k){if(applying)return;TS[k]=new Date().toISOString();try{localStorage.setItem("pdc-ts",JSON.stringify(TS))}catch(e){logErr("stockage",e)}}
let MAT={};try{MAT=JSON.parse(localStorage.getItem("pdc-mat")||"{}")}catch(e){logErr("stockage",e)}
function saveMat(){touch("mat");try{localStorage.setItem("pdc-mat",JSON.stringify(MAT))}catch(e){logErr("stockage",e)}cloudSave();}
function saveEx(){touch("excl");try{localStorage.setItem("pdc-excl",JSON.stringify([...EXCL]))}catch(e){logErr("stockage",e)}cloudSave();}
const ZONE_OF={talons:"Cardio",jacks:"Cardio",mountain:"Cardio",burpees:"Cardio",squatSaute:"Cardio",skaters:"Cardio",corde:"Cardio",fentesSautees:"Cardio",pompes:"Pectoraux",pike:"Pectoraux",pompesDiamant:"Pectoraux",floorPress:"Pectoraux",upDown:"Pectoraux",pompesPieds:"Pectoraux",pompesRotation:"Pectoraux",taps:"Épaules",pressKb:"Épaules",elevLat:"Épaules",thruster:"Épaules",developpeEpaules:"Épaules",dips:"Bras",curl:"Bras",curlElastique:"Bras",dipsSol:"Bras",curlMarteau:"Bras",extTriceps:"Bras",superman:"Dos",rowingKb:"Dos",rowingHaltere:"Dos",tirageElastique:"Dos",pullApart:"Dos",tractions:"Dos",birdDog:"Dos",cobra:"Dos",rowingInverse:"Dos",crunch:"Abdos",planche:"Abdos",releves:"Abdos",planteLat:"Abdos",velo:"Abdos",russianTwist:"Abdos",genouxSuspendu:"Abdos",inchworm:"Abdos",deadBug:"Abdos",hollow:"Abdos",inclinaisonLat:"Abdos",planchePlusBras:"Abdos",pont:"Fessiers",swing:"Fessiers",sdtKb:"Fessiers",marcheLat:"Fessiers",pontUneJambe:"Fessiers",soulevePDT:"Fessiers",hipThrust:"Fessiers",squatLent:"Cuisses",squat:"Cuisses",fentes:"Cuisses",chaise:"Cuisses",fentesLat:"Cuisses",gobletSquat:"Cuisses",fentesHalteres:"Cuisses",bulgare:"Cuisses",squatSumo:"Cuisses",fentesArriere:"Cuisses",squatProfond:"Cuisses",stepUp:"Cuisses",fentesMarchees:"Cuisses",mollets:"Mollets",bras:"Mobilité & étirements",hanches:"Mobilité & étirements",stFessier:"Mobilité & étirements",stEpaule:"Mobilité & étirements",chatVache:"Mobilité & étirements",chienTeteBas:"Mobilité & étirements",fenteBasse:"Mobilité & étirements",pigeon:"Mobilité & étirements",torsion:"Mobilité & étirements",papillon:"Mobilité & étirements",aiguille:"Mobilité & étirements",respiration:"Mobilité & étirements",stQuad:"Mobilité & étirements",stIschio:"Mobilité & étirements",stPec:"Mobilité & étirements",stDos:"Mobilité & étirements",cent:"Abdos",roule:"Abdos",natation:"Dos",jambeLat:"Fessiers",stMollets:"Mobilité & étirements",stTriceps:"Mobilité & étirements",stBiceps:"Mobilité & étirements",stDorsaux:"Mobilité & étirements",stAbdos:"Mobilité & étirements"};
const zoneOf=k=>ZONE_OF[k]||"Autre";
let cur=draw(theme,eq,recent),pending=cur;
let steps=build(cur,level),TOTAL=totalOf(steps);
const LOAD_Q={doux:.25,normal:.4,intense:.9};
function loadOf(k){
  const e=EX[k];if(!e||!e.eq||!MAT_DEF[e.eq])return "";
  let list=(MAT[e.eq]||[]).slice();
  if(!list.length)return "";
  if(e.eq!=="band")list.sort((a,b)=>a-b);
  const q=LOAD_Q[level]??.4;
  const v=list[Math.min(list.length-1,Math.floor(q*list.length))];
  return e.eq==="band"?"élastique "+v:v+" kg";
}
const tagOf=k=>EX[k].eq?`<span class="tag">${EQSHORT[EX[k].eq]}${loadOf(k)?" · "+loadOf(k):""}</span>`:"";
let idx=0,left=steps[0].dur,running=false,timer=null,lastTick=0,actx=null,wake=null,finished=false,lastWhole=null;

const fmt=s=>{s=Math.max(0,Math.ceil(s));return Math.floor(s/60)+":"+String(s%60).padStart(2,"0")};
const elapsedBefore=i=>{let a=0;for(let j=0;j<i;j++)a+=steps[j].dur;return a};
function nextLabel(i){
  for(let j=i+1;j<steps.length;j++){const s=steps[j];if(s.type!=="rest")return EX[s.ex].name+" · "+s.dur+" s";}
  return "Fin de séance";
}
let curTheme=theme,curLevel=level;
function header(){
  $("hTitle").firstChild.textContent=THEMES[curTheme].name+" · "+LEVELS[curLevel].name;
  $("hSub").textContent="≈ "+Math.round(TOTAL/60)+" min";
}
function selHeader(){
  $("hTitle").firstChild.textContent=THEMES[theme].name+" · "+LEVELS[level].name;
  $("hSub").textContent="≈ "+Math.round(totalOf(build(pending,level))/60)+" min";
}
function render(){
  const s=steps[idx],e=EX[s.ex],L=LEVELS[level];
  sideDone=false;clearTimeout(flashT);$("sub").classList.remove("flash");
  document.documentElement.style.setProperty("--acc",`var(${COLORS[s.type]})`);
  $("phase").textContent=s.label+(s.round?` · Tour ${s.round}/${L.rounds}`:"");
  const isRest=s.type==="rest"||s.type==="prep";
  $("name").textContent=isRest?(s.type==="prep"?"C'est parti !":"Respire"):e.name;
  const avec=e.eq?" · avec "+EQUIP[e.eq].toLowerCase():"";
  const sides=e.sides&&!isRest?" · ↔ change de côté à mi-temps":"";
  $("sub").textContent=isRest?"Prochain : "+e.name+avec+(e.sides?" · 2 côtés":""):s.type==="flow"?"Respire lentement, sans forcer"+sides:(s.type==="work"?(e.eq?"Avec "+EQUIP[e.eq].toLowerCase()+(loadOf(s.ex)?" · charge conseillée : "+loadOf(s.ex):" · choisis une charge pour 10-15 rép propres"):"Enchaîne les répétitions proprement"):s.type==="warm"?"Rythme modéré, on chauffe"+avec:"Relâche et respire")+(s.type==="work"||s.type==="warm"||s.type==="stretch"?sides:"");
  $("howTitle").textContent=isRest?"Prochain mouvement : "+e.name:"Le mouvement";
  $("desc").textContent=e.desc;
  $("sheetName").textContent=e.name;
  $("miniLbl").textContent=isRest?"À suivre · détails ⤢":"Détails ⤢";
  curAnim=s.ex;
  $("demo").href="https://www.youtube.com/results?search_query="+encodeURIComponent(e.name+" exercice poids du corps bonne technique");
  $("cues").innerHTML=e.cues.map(c=>`<li>${c}</li>`).join("");
  $("vars").style.display=(e.hard==="—")?"none":"grid";
  $("easy").textContent=e.easy;$("hard").textContent=e.hard;
  const circuitStep=["work","rest","flow"].includes(s.type)&&cur.circuit.includes(s.ex);
  $("vEasy").classList.toggle("rec",circuitStep&&L.rec==="easy");
  $("vHard").classList.toggle("rec",circuitStep&&L.rec==="hard");
  $("nextName").textContent=nextLabel(idx);
  $("stepCount").textContent=`Étape ${idx+1}/${steps.length}`;
  tickUI();
}
function tickUI(){
  const s=steps[idx];
  $("sec").textContent=left>=60?fmt(left):Math.ceil(left);
  $("secLbl").textContent=left>=60?"min":"secondes";
  $("ring").style.strokeDashoffset=C*(1-left/s.dur);
  const done=elapsedBefore(idx)+(s.dur-left);
  $("bar").style.width=(done/TOTAL*100)+"%";
  $("totalLeft").textContent="Reste "+fmt(TOTAL-done);
}
function beep(f=880,d=.12,v=.25){
  if(!$("optSound").checked||!actx)return;
  try{const o=actx.createOscillator(),g=actx.createGain();o.frequency.value=f;o.type="sine";
  g.gain.setValueAtTime(v,actx.currentTime);g.gain.exponentialRampToValueAtTime(.001,actx.currentTime+d);
  o.connect(g).connect(actx.destination);o.start();o.stop(actx.currentTime+d);}catch(e){logErr("app",e)}
}
let sideDone=false,flashT=null,frVoice=null;
function pickVoice(){try{const v=speechSynthesis.getVoices();frVoice=v.find(x=>/^fr(-|_)FR/i.test(x.lang))||v.find(x=>/^fr/i.test(x.lang))||null;}catch(e){logErr("app",e)}}
try{pickVoice();speechSynthesis.onvoiceschanged=pickVoice;}catch(e){logErr("app",e)}
// Voix enregistrée (lue comme les bips, marche partout) + secours : synthèse vocale du navigateur
const VOICE_KEYS=["talons", "jacks", "bras", "hanches", "squatLent", "squat", "pompes", "fentes", "pont", "mountain", "crunch", "planche", "dips", "superman", "taps", "pike", "chaise", "fentesLat", "mollets", "planteLat", "releves", "velo", "burpees", "squatSaute", "skaters", "pompesDiamant", "swing", "gobletSquat", "rowingKb", "pressKb", "sdtKb", "russianTwist", "floorPress", "rowingHaltere", "curl", "elevLat", "fentesHalteres", "thruster", "tirageElastique", "pullApart", "curlElastique", "marcheLat", "tractions", "genouxSuspendu", "corde", "stepUp", "bulgare", "squatSumo", "fentesArriere", "fentesSautees", "pontUneJambe", "upDown", "inchworm", "deadBug", "hollow", "stFessier", "stEpaule", "chatVache", "birdDog", "chienTeteBas", "fenteBasse", "pigeon", "torsion", "papillon", "cobra", "aiguille", "squatProfond", "inclinaisonLat", "respiration", "stQuad", "stIschio", "stPec", "stDos", "_go", "_side", "_done"];
const vbuf={};let vLoaded=false;
function ensureAudio(){
  if(!actx){try{actx=new (window.AudioContext||window.webkitAudioContext)()}catch(e){logErr("app",e)}}
  if(actx&&actx.state==="suspended")actx.resume().catch(()=>{});
  if(actx&&!vLoaded){vLoaded=true;
    VOICE_KEYS.forEach(k=>{
      fetch("sounds/"+k+".mp3").then(r=>r.arrayBuffer()).then(ab=>actx.decodeAudioData(ab,b=>{vbuf[k]=b},()=>{})).catch(()=>{});
    });
  }
}
function playVoice(key,text){
  if(!$("optVoice").checked)return;
  if(actx&&vbuf[key]){try{const src=actx.createBufferSource(),g=actx.createGain();g.gain.value=1;src.buffer=vbuf[key];src.connect(g).connect(actx.destination);src.start();return;}catch(e){logErr("app",e)}}
  say(text);
}
function say(t){
  if(!$("optVoice").checked||!("speechSynthesis" in window))return;
  try{const u=new SpeechSynthesisUtterance(t);u.lang="fr-FR";u.rate=1.1;if(frVoice)u.voice=frVoice;speechSynthesis.speak(u);}catch(e){logErr("app",e)}
}
const spoken=k=>EX[k].name.replace(/\(.*?\)/g,"").replace(/\bKB\b/,"kettlebell").trim();
function announceNext(){
  const n=steps[idx+1];
  if(n&&n.type!=="rest")playVoice(n.ex,spoken(n.ex));
}
function sideCue(){
  beep(523,.16,.3);setTimeout(()=>beep(784,.16,.3),190);setTimeout(()=>beep(523,.16,.3),380);
  vib([120,80,120,80,120]);setTimeout(()=>playVoice("_side","Change de côté"),600);
  const el=$("sub"),prev=el.textContent;el.textContent="↔ Change de côté !";el.classList.add("flash");
  clearTimeout(flashT);flashT=setTimeout(()=>{el.classList.remove("flash");el.textContent=prev;},3500);
}
function vib(p){if($("optVib").checked&&navigator.vibrate){try{navigator.vibrate(p)}catch(e){logErr("app",e)}}}
function loop(){
  const now=performance.now(),dt=(now-lastTick)/1000;lastTick=now;
  left-=dt;
  const w=Math.ceil(left);
  if(w!==lastWhole){lastWhole=w;if(w<=3&&w>=1)beep(660,.1);if(w===6&&steps[idx].dur>8)announceNext();}
  const cs=steps[idx];
  if(!sideDone&&EX[cs.ex].sides&&cs.type!=="rest"&&cs.type!=="prep"&&left<=cs.dur/2){sideDone=true;sideCue();}
  if(left<=0){
    if(idx<steps.length-1){idx++;left=steps[idx].dur;lastWhole=null;
      const t=steps[idx].type;beep(t==="work"||t==="flow"?1100:880,.35,.3);vib(t==="work"?[200,80,200]:300);render();}
    else{finish();return;}
  }
  tickUI();
}
function lockScreen(){try{navigator.wakeLock&&navigator.wakeLock.request("screen").then(l=>wake=l).catch(()=>{})}catch(e){logErr("app",e)}}
function start(){
  if(finished)reset();
  ensureAudio();
  if(idx===0&&left>=steps[0].dur-.5)setTimeout(()=>playVoice("_go","C'est parti"),150);
  running=true;lastTick=performance.now();clearInterval(timer);timer=setInterval(loop,100);
  $("icoPlay").classList.add("hidden");$("icoPause").classList.remove("hidden");
  lockScreen();
}
function pause(){
  running=false;clearInterval(timer);try{speechSynthesis.cancel()}catch(e){logErr("app",e)}
  $("icoPlay").classList.remove("hidden");$("icoPause").classList.add("hidden");
  try{wake&&wake.release();wake=null}catch(e){logErr("app",e)}
}
function finish(){
  pause();finished=true;left=0;tickUI();$("bar").style.width="100%";
  beep(990,.5,.3);vib([300,100,300,100,500]);setTimeout(()=>playVoice("_done","Séance terminée, bravo"),700);
  closeSheet();$("nextCard").classList.add("hidden");$("doneBox").classList.remove("hidden");
  pendingSess={theme:curTheme,level:curLevel,dur:TOTAL,ex:cur.circuit.map(k=>EX[k].name),keys:cur.circuit.slice()};
  bilanReset();
}
function reset(){finished=false;idx=0;left=steps[0].dur;lastWhole=null;$("nextCard").classList.remove("hidden");$("doneBox").classList.add("hidden");render();}
function go(i){if(finished)reset();idx=Math.max(0,Math.min(steps.length-1,i));left=steps[idx].dur;lastWhole=null;render();}

try{const o=JSON.parse(localStorage.getItem("pdc-opts")||"{}");["optSound","optVib","optVoice"].forEach(id=>{if(typeof o[id]==="boolean")$(id).checked=o[id];});}catch(e){logErr("stockage",e)}
["optSound","optVib","optVoice"].forEach(id=>$(id).onchange=()=>{try{const o={};["optSound","optVib","optVoice"].forEach(i=>o[i]=$(i).checked);localStorage.setItem("pdc-opts",JSON.stringify(o));}catch(e){logErr("stockage",e)}});
function openSheet(){$("sheet").classList.add("open");$("howCard").scrollTop=0;}
function closeSheet(){$("sheet").classList.remove("open");}
$("miniBtn").onclick=openSheet;$("name").onclick=openSheet;
$("sheetClose").onclick=closeSheet;$("sheetClose2").onclick=closeSheet;
$("sheet").onclick=e=>{if(e.target===$("sheet"))closeSheet();};
$("play").onclick=()=>running?pause():start();
$("next").onclick=()=>go(idx+1);
$("prev").onclick=()=>{const s=steps[idx];(s.dur-left>3)?go(idx):go(idx-1)};
document.addEventListener("visibilitychange",()=>{if(running&&document.visibilityState==="visible")lockScreen()});

