// État, voix et réglages — découpé depuis index.html (ordre de chargement : voir index.html)
// ================= ÉTAT =================
const COLORS = { prep: "--warm", warm: "--warm", work: "--work", flow: "--stretch", rest: "--rest", stretch: "--stretch" };
const $ = id => document.getElementById(id);
const C = 2 * Math.PI * 108;
$("ring").style.strokeDasharray = C;
let theme = "full",
  level = "normal";
let eq = { chair: true };
try {
  const s = JSON.parse(localStorage.getItem("pdc-choice") || "{}");
  if (THEMES[s.t]) theme = s.t;
  if (LEVELS[s.l]) level = s.l;
  if (s.e && typeof s.e === "object") eq = s.e;
} catch (e) {
  logErr("stockage", e);
}
let recent = new Set();
try {
  (JSON.parse(localStorage.getItem("pdc-last") || "[]") || []).forEach(k => recent.add(k));
} catch (e) {
  logErr("stockage", e);
}
let EXCL = new Set();
try {
  EXCL = new Set(JSON.parse(localStorage.getItem("pdc-excl") || "[]"));
} catch (e) {
  logErr("stockage", e);
}
const MAT_DEF = { kb: 1, db: 1, band: 1 };
let TS = {};
try {
  TS = JSON.parse(localStorage.getItem("pdc-ts") || "{}");
} catch (e) {
  logErr("stockage", e);
}
function touch(k) {
  if (applying) return;
  TS[k] = new Date().toISOString();
  try {
    localStorage.setItem("pdc-ts", JSON.stringify(TS));
  } catch (e) {
    logErr("stockage", e);
  }
}
let MAT = {};
try {
  MAT = JSON.parse(localStorage.getItem("pdc-mat") || "{}");
} catch (e) {
  logErr("stockage", e);
}
function saveMat() {
  touch("mat");
  try {
    localStorage.setItem("pdc-mat", JSON.stringify(MAT));
  } catch (e) {
    logErr("stockage", e);
  }
  cloudSave();
}
function saveEx() {
  touch("excl");
  try {
    localStorage.setItem("pdc-excl", JSON.stringify([...EXCL]));
  } catch (e) {
    logErr("stockage", e);
  }
  cloudSave();
}
const ZONE_OF = {
  pompesGenoux: "Pectoraux",
  pompesLarges: "Pectoraux",
  pompesLentes: "Pectoraux",
  pompesArcher: "Pectoraux",
  pompesHindou: "Épaules",
  planchePike: "Épaules",
  sphinx: "Bras",
  tirageSol: "Dos",
  angesSol: "Dos",
  superY: "Dos",
  ours: "Abdos",
  squatDemi: "Cuisses",
  talonsFesses: "Cardio",
  boxe: "Cardio",
  demiBurpees: "Cardio",
  plancheJacks: "Cardio",
  talons: "Cardio",
  jacks: "Cardio",
  mountain: "Cardio",
  burpees: "Cardio",
  squatSaute: "Cardio",
  skaters: "Cardio",
  corde: "Cardio",
  fentesSautees: "Cardio",
  pompes: "Pectoraux",
  pike: "Pectoraux",
  pompesDiamant: "Pectoraux",
  floorPress: "Pectoraux",
  upDown: "Pectoraux",
  pompesPieds: "Pectoraux",
  pompesRotation: "Pectoraux",
  taps: "Épaules",
  pressKb: "Épaules",
  elevLat: "Épaules",
  thruster: "Épaules",
  developpeEpaules: "Épaules",
  dips: "Bras",
  curl: "Bras",
  curlElastique: "Bras",
  dipsSol: "Bras",
  curlMarteau: "Bras",
  extTriceps: "Bras",
  superman: "Dos",
  rowingKb: "Dos",
  rowingHaltere: "Dos",
  tirageElastique: "Dos",
  pullApart: "Dos",
  tractions: "Dos",
  birdDog: "Dos",
  cobra: "Dos",
  rowingInverse: "Dos",
  crunch: "Abdos",
  planche: "Abdos",
  releves: "Abdos",
  planteLat: "Abdos",
  velo: "Abdos",
  russianTwist: "Abdos",
  genouxSuspendu: "Abdos",
  inchworm: "Abdos",
  deadBug: "Abdos",
  hollow: "Abdos",
  inclinaisonLat: "Abdos",
  planchePlusBras: "Abdos",
  pont: "Fessiers",
  swing: "Fessiers",
  sdtKb: "Fessiers",
  marcheLat: "Fessiers",
  pontUneJambe: "Fessiers",
  soulevePDT: "Fessiers",
  hipThrust: "Fessiers",
  squatLent: "Cuisses",
  squat: "Cuisses",
  fentes: "Cuisses",
  chaise: "Cuisses",
  fentesLat: "Cuisses",
  gobletSquat: "Cuisses",
  fentesHalteres: "Cuisses",
  bulgare: "Cuisses",
  squatSumo: "Cuisses",
  fentesArriere: "Cuisses",
  squatProfond: "Cuisses",
  stepUp: "Cuisses",
  fentesMarchees: "Cuisses",
  mollets: "Mollets",
  bras: "Mobilité & étirements",
  hanches: "Mobilité & étirements",
  stFessier: "Mobilité & étirements",
  stEpaule: "Mobilité & étirements",
  chatVache: "Mobilité & étirements",
  chienTeteBas: "Mobilité & étirements",
  fenteBasse: "Mobilité & étirements",
  pigeon: "Mobilité & étirements",
  torsion: "Mobilité & étirements",
  papillon: "Mobilité & étirements",
  aiguille: "Mobilité & étirements",
  respiration: "Mobilité & étirements",
  stQuad: "Mobilité & étirements",
  stIschio: "Mobilité & étirements",
  stPec: "Mobilité & étirements",
  stDos: "Mobilité & étirements",
  cent: "Abdos",
  roule: "Abdos",
  natation: "Dos",
  jambeLat: "Fessiers",
  stMollets: "Mobilité & étirements",
  stTriceps: "Mobilité & étirements",
  stBiceps: "Mobilité & étirements",
  stDorsaux: "Mobilité & étirements",
  stAbdos: "Mobilité & étirements",
};
const zoneOf = k => ZONE_OF[k] || (typeof PILATES_ZONES !== "undefined" && PILATES_ZONES[k]) || "Autre";
// Tirage de chaque thème : il reste le même tant qu'on ne touche pas « Autre combinaison » et que la séance n'est pas faite,
// même si on change de thème ou si on ferme l'appli
const CLE_TIRAGES = "pdc-tirages";
let TIRAGES = {};
try {
  TIRAGES = JSON.parse(localStorage.getItem(CLE_TIRAGES) || "{}") || {};
} catch (e) {
  logErr("stockage", e);
}
function garderTirage(th, d) {
  TIRAGES[th] = { circuit: d.circuit, warm: d.warm, cool: d.cool };
  try {
    localStorage.setItem(CLE_TIRAGES, JSON.stringify(TIRAGES));
  } catch (e) {
    logErr("stockage", e);
  }
  return d;
}
// Tirage gardé pour ce thème. Matériel décoché ou exercice exclu : seuls les exercices devenus impossibles sont remplacés
function tirageDe(th) {
  const t = TIRAGES[th];
  if (!t || !["circuit", "warm", "cool"].every(p => Array.isArray(t[p]) && t[p].length)) return garderTirage(th, draw(th, eq, recent));
  const possible = k => EX[k] && !EXCL.has(k) && (!EX[k].eq || eq[EX[k].eq]),
    complet = t.circuit.length === THEMES[th].slots.length,
    gardes = new Set(t.circuit.filter(possible));
  const d = draw(th, eq, recent, EXCL, (creneau, i, used) => {
    // Un créneau resté vide décale les suivants : on cherche alors l'exercice gardé qui lui convient
    const k = complet ? t.circuit[i] : t.circuit.find(x => gardes.has(x) && !used.has(x) && creneau.includes(x));
    return gardes.has(k) && !used.has(k) ? k : pick(creneau, new Set([...used, ...gardes]), eq, recent);
  });
  if (t.warm.every(possible)) d.warm = t.warm;
  // Les étirements suivent les muscles du circuit : ils ne changent qu'avec lui
  if (t.cool.every(possible) && d.circuit.join() === t.circuit.join()) d.cool = t.cool;
  return garderTirage(th, d);
}
// Séance faite : la prochaine de ce thème aura d'autres exercices. Un programme ou un « Refaire » ne touche pas au tirage
function renouvelerTirage() {
  const t = TIRAGES[curTheme];
  if (cur.prog || !t || t.circuit.join() !== cur.circuit.join()) return;
  delete TIRAGES[curTheme];
  const d = tirageDe(curTheme);
  if (curTheme === theme) pending = d;
}
// `pending` : séance choisie à l'accueil. `cur` : séance du minuteur, toujours une copie
let pending = tirageDe(theme),
  cur = { ...pending };
let steps = build(cur, level),
  TOTAL = totalOf(steps);
const LOAD_Q = { doux: 0.25, normal: 0.4, intense: 0.9 };
function loadOf(k, lv = level) {
  const e = EX[k];
  if (!e || !e.eq || !MAT_DEF[e.eq]) return "";
  let list = (MAT[e.eq] || []).slice();
  if (!list.length) return "";
  if (e.eq !== "band") list.sort((a, b) => a - b);
  const q = LOAD_Q[lv] ?? 0.4;
  const v = list[Math.min(list.length - 1, Math.floor(q * list.length))];
  return e.eq === "band" ? "élastique " + v : v + " kg";
}
// Le nom d'un élastique est écrit par l'utilisateur : il passe toujours par esc() avant d'entrer dans la page
const tagOf = k => (EX[k].eq ? `<span class="tag">${EQSHORT[EX[k].eq]}${loadOf(k) ? " · " + esc(loadOf(k)) : ""}</span>` : "");
// Étirements en plus en cours (voir etirements.js), sinon null
let bonus = null;
let idx = 0,
  left = steps[0].dur,
  running = false,
  timer = null,
  lastTick = 0,
  actx = null,
  wake = null,
  finished = false,
  lastWhole = null,
  lancee = false,
  // Le chrono a tourné au moins une fois : seule une séance démarrée peut être reprise
  demarree = false;

const fmt = s => {
  s = Math.max(0, Math.ceil(s));
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
};
const elapsedBefore = i => {
  let a = 0;
  for (let j = 0; j < i; j++) a += durTotale(steps[j]);
  return a;
};
// Temps mort du changement de côté déjà écoulé dans l'étape en cours
const pauseFaite = () => (sideDone && aCotes(steps[idx]) ? PAUSE_COTE - Math.max(0, pauseCote) : 0);
function nextLabel(i) {
  for (let j = i + 1; j < steps.length; j++) {
    const s = steps[j];
    if (s.type !== "rest") return (mystereCache(s.ex, i) ? "Surprise" : EX[s.ex].name) + " · " + s.dur + " s";
  }
  return "Fin de séance";
}
let curTheme = theme,
  curLevel = level;
// Le titre tient toujours sur une ligne (les noms longs sont écrits plus petit) : rien ne bouge quand on change de thème
function titreSeance(nom, sous) {
  $("hTitle").firstChild.textContent = nom;
  $("hTitle").classList.toggle("long", nom.length > 18);
  $("hSub").textContent = sous;
}
const enMinutes = s => "≈ " + Math.round(s / 60) + " min";
function header() {
  $("souffleOpt").classList.toggle("hidden", !(THEMES[curTheme] && THEMES[curTheme].souffle));
  if (bonus) {
    etirEntete();
    return;
  }
  if (cur.defi || cur.mystere) {
    titreSeance(
      cur.defi ? "Défi minute" : "Séance mystère",
      cur.defi ? `${EX[cur.defi].name} · 60 secondes` : `Niveau ${LEVELS[curLevel].name.toLowerCase()} · ${enMinutes(TOTAL)}`,
    );
    return;
  }
  const pr = cur && cur.prog && progDe(cur.prog.id);
  if (pr) {
    titreSeance(pr.nom, `Étape ${cur.prog.i + 1} sur ${progEtapes(pr).length} · ${THEMES[curTheme].name} · ${enMinutes(TOTAL)}`);
    return;
  }
  titreSeance(THEMES[curTheme].name, `Niveau ${LEVELS[curLevel].name.toLowerCase()} · ${enMinutes(TOTAL)}`);
}
function selHeader() {
  titreSeance(THEMES[theme].name, `Niveau ${LEVELS[level].name.toLowerCase()} · ${enMinutes(totalOf(build(pending, level)))}`);
}
function render() {
  const s = steps[idx],
    e = EX[s.ex],
    L = regleDe(cur, curLevel);
  sauverEnCours();
  // Étape reprise après la moitié (séance retrouvée) : le côté a déjà été changé
  sideDone = aCotes(s) && left < s.dur / 2 - 0.5;
  pauseCote = 0;
  clearTimeout(flashT);
  $("sub").classList.remove("flash");
  $("ring").classList.remove("pauseCote");
  document.documentElement.style.setProperty("--acc", `var(${COLORS[s.type]})`);
  $("phase").textContent = s.label + (s.round ? ` · Tour ${s.round}/${L.rounds}` : "");
  const isRest = s.type === "rest" || s.type === "prep",
    surprise = mystereCache(s.ex, idx);
  $("miniBtn").classList.toggle("cachee", surprise);
  $("name").textContent = isRest ? (s.type === "prep" ? "C'est parti !" : "Respire") : e.name;
  const avec = e.eq ? " · avec " + EQUIP[e.eq].toLowerCase() : "";
  const sides = e.sides && !isRest ? " · ↔ change de côté à mi-temps" : "";
  const souffleTxt = souffleActif() && e.souffle && !isRest ? "Souffle : " + e.souffle : "";
  $("sub").textContent = souffleTxt
    ? souffleTxt + sides
    : isRest
      ? "Prochain : " + (surprise ? "surprise" + avec : e.name + avec + (e.sides ? " · 2 côtés" : ""))
      : s.type === "flow"
        ? "Respire lentement, sans forcer" + sides
        : (s.type === "work"
            ? e.eq
              ? "Avec " +
                EQUIP[e.eq].toLowerCase() +
                (loadOf(s.ex, curLevel)
                  ? " · charge conseillée : " + loadOf(s.ex, curLevel)
                  : " · choisis une charge pour 10-15 rép propres")
              : "Enchaîne les répétitions proprement"
            : s.type === "warm"
              ? "Rythme modéré, on chauffe" + avec
              : "Relâche et respire") + (s.type === "work" || s.type === "warm" || s.type === "stretch" ? sides : "");
  $("howTitle").textContent = isRest ? "Prochain mouvement : " + e.name : "Le mouvement";
  $("desc").textContent = e.desc;
  $("sheetName").textContent = e.name;
  $("miniLbl").textContent = surprise ? "Encore un peu de patience" : isRest ? "À suivre · détails ⤢" : "Détails ⤢";
  curAnim = s.ex;
  $("demo").href =
    "https://www.youtube.com/results?search_query=" + encodeURIComponent(e.name + " exercice poids du corps bonne technique");
  $("cues").innerHTML = (e.souffle ? [`<b>Respiration :</b> ${e.souffle}`] : [])
    .concat(e.cues)
    .map(c => `<li>${c}</li>`)
    .join("");
  $("vars").style.display = e.hard === "—" ? "none" : "grid";
  $("easy").textContent = e.easy;
  $("hard").textContent = e.hard;
  const circuitStep = ["work", "rest", "flow"].includes(s.type) && cur.circuit.includes(s.ex);
  $("vEasy").classList.toggle("rec", circuitStep && L.rec === "easy");
  $("vHard").classList.toggle("rec", circuitStep && L.rec === "hard");
  $("nextName").textContent = nextLabel(idx);
  $("stepCount").textContent = `Étape ${idx + 1}/${steps.length}`;
  tickUI();
}
function tickUI() {
  const s = steps[idx];
  $("sec").textContent = left >= 60 ? fmt(left) : Math.ceil(left);
  $("secLbl").textContent = left >= 60 ? "min" : "secondes";
  $("ring").style.strokeDashoffset = C * (1 - left / s.dur);
  const done = elapsedBefore(idx) + (s.dur - left) + pauseFaite();
  $("bar").style.width = (done / TOTAL) * 100 + "%";
  $("totalLeft").textContent = "Reste " + fmt(TOTAL - done);
}
function beep(f = 880, d = 0.12, v = 0.25) {
  if (!$("optSound").checked || !actx) return;
  baisserMusique(d + 1.2);
  try {
    const o = actx.createOscillator(),
      g = actx.createGain();
    o.frequency.value = f;
    o.type = "sine";
    g.gain.setValueAtTime(v, actx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + d);
    o.connect(g).connect(sortieSon());
    o.start();
    o.stop(actx.currentTime + d);
  } catch (e) {
    logErr("app", e);
  }
}
let sideDone = false,
  flashT = null,
  frVoice = null,
  pauseCote = 0,
  sousTitreAvant = "";
// Choix de la voix de synthèse : on prend la plus naturelle disponible sur l'appareil
// (voix « naturelles », « neuronales », « en ligne », « améliorées », ou voix Google), sauf si l'utilisateur en a choisi une.
// Sans choix (« pdc-voix » vide ou absent) : Léa, qui connaît toutes les phrases, donc une seule voix par séance.
// « @origine » = premiers enregistrements de l'appli ; il leur manque des exercices, Léa les complète.
const VOIX_DEFAUT = "@lea";
let VOIX_CHOIX = VOIX_DEFAUT;
try {
  VOIX_CHOIX = localStorage.getItem("pdc-voix") || VOIX_DEFAUT;
} catch (e) {
  logErr("stockage", e);
}
function noteVoix(v) {
  let n = 0;
  const nm = v.name || "";
  if (/^fr(-|_)FR/i.test(v.lang)) n += 3;
  else if (/^fr/i.test(v.lang)) n += 2;
  else return -1;
  if (/natural|naturel|neural|neuron|online|en ligne|premium|enhanced|amélior|wavenet|studio/i.test(nm)) n += 6;
  if (/google/i.test(nm)) n += 4;
  if (/denise|henri|vivienne|remy|rémy|eloise|éloïse|amélie|audrey|aurélie|thomas|marie|julie|paul|hortense|yves|virginie/i.test(nm))
    n += 1;
  if (v.localService === false) n += 1;
  if (/compact|espeak|robot/i.test(nm)) n -= 5;
  return n;
}
function voixFr() {
  try {
    return speechSynthesis
      .getVoices()
      .filter(v => noteVoix(v) >= 0)
      .sort((a, b) => noteVoix(b) - noteVoix(a));
  } catch (e) {
    return [];
  }
}
// Voix enregistrées (fichiers audio intégrés, marchent sur tous les téléphones et hors connexion).
// Chaque phrase a son fichier sounds/voix/<voix>/<clé>.mp3, la clé étant calculée à partir du texte (cleVoix).
// Pour ajouter une phrase : la prononcer avec say()/playVoice(), puis relancer scripts/voix (voir generer.py).
const VOIX_PACKS = { "@lea": { nom: "lea", lib: "Léa (conseillée)" }, "@pierre": { nom: "pierre", lib: "Pierre (voix enregistrée)" } };
const PHRASES_FIXES = [
  "C'est parti",
  "Change de côté",
  "Avec changement de côté",
  "On passe aux étirements",
  "Étirements terminés, bravo",
  "Séance terminée, bravo",
  "Inspire par le nez, les côtes s'ouvrent. Expire par la bouche, le nombril rentre.",
];
function cleVoix(t) {
  let h = 5381;
  t = String(t).trim();
  for (let i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0;
  return h.toString(36);
}
const packBuf = {};
const packCharge = {};
// Voix enregistrée à utiliser : celle choisie, ou null si une voix du téléphone encore disponible est choisie
const voixPack = () =>
  VOIX_PACKS[VOIX_CHOIX] ? VOIX_CHOIX : VOIX_CHOIX !== "@origine" && voixFr().some(v => v.name === VOIX_CHOIX) ? null : VOIX_DEFAUT;
const adressePhrase = (id, t) => `sounds/voix/${VOIX_PACKS[id].nom}/${cleVoix(t)}.mp3`;
function phrasesConnues() {
  const s = new Set(PHRASES_FIXES);
  Object.keys(EX).forEach(k => {
    s.add(spoken(k));
    if (EX[k].souffle) s.add(EX[k].souffle);
  });
  if (typeof RAPPELS_SOUFFLE !== "undefined") RAPPELS_SOUFFLE.forEach(t => s.add(t));
  return [...s];
}
const packAttente = {};
// Une phrase, chargée une seule fois ; la promesse donne le son, ou null s'il est introuvable
function chargerPhrase(id, t) {
  const k = cleVoix(t),
    c = id + k,
    B = (packBuf[id] = packBuf[id] || {});
  if (B[k]) return Promise.resolve(B[k]);
  return (packAttente[c] =
    packAttente[c] ||
    fetch(adressePhrase(id, t))
      .then(r => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
      .then(ab => new Promise((ok, ko) => actx.decodeAudioData(ab, ok, ko)))
      .then(b => (B[k] = b))
      .catch(() => {
        delete packAttente[c];
        return null;
      }));
}
function chargerPack(id) {
  if (!VOIX_PACKS[id] || !actx || packCharge[id]) return;
  packCharge[id] = true;
  phrasesConnues().forEach(t => chargerPhrase(id, t));
}
function jouerSon(b) {
  baisserMusique(b.duration + 1);
  try {
    const src = actx.createBufferSource();
    src.buffer = b;
    src.connect(sortieSon());
    src.start();
    return true;
  } catch (e) {
    logErr("app", e);
    return false;
  }
}
// Joue la phrase enregistrée. Pas encore chargée (tout début de séance) : on l'attend un court instant
// avant de se rabattre sur la voix du téléphone. Renvoie false si aucune voix enregistrée n'est à utiliser.
function jouerPack(t) {
  const id = voixPack();
  if (!id || !actx) return false;
  const b = (packBuf[id] || {})[cleVoix(t)];
  if (b) return jouerSon(b);
  let fini = false;
  const suite = x => {
    if (fini) return;
    fini = true;
    if (!$("optVoice").checked) return;
    if (!x || !jouerSon(x)) synthese(t);
  };
  chargerPhrase(id, t).then(suite);
  setTimeout(() => suite(null), 1500);
  return true;
}
// Appli installée : la voix choisie est gardée sur le téléphone à l'avance, pour marcher hors connexion
// même avant la première séance (le service worker range chaque fichier, voir sw.js)
async function garderVoix() {
  const id = voixPack();
  if (!id || !navigator.onLine || (navigator.connection && navigator.connection.saveData)) return;
  for (const t of phrasesConnues()) {
    try {
      if (!(await caches.match(adressePhrase(id, t)))) await (await fetch(adressePhrase(id, t))).arrayBuffer();
    } catch (e) {
      return;
    }
  }
}
function pickVoice() {
  try {
    const v = voixFr();
    frVoice = (VOIX_CHOIX && v.find(x => x.name === VOIX_CHOIX)) || v[0] || null;
    remplirVoix();
    if (voixPack()) chargerPack(voixPack());
  } catch (e) {
    logErr("app", e);
  }
}
function remplirVoix() {
  const sel = $("voixSel");
  if (!sel) return;
  const v = voixFr();
  sel.innerHTML =
    Object.entries(VOIX_PACKS)
      .map(([id, P]) => `<option value="${id}">${P.lib}</option>`)
      .join("") +
    `<option value="@origine">Voix d'origine</option>` +
    (v.length
      ? `<optgroup label="Voix du téléphone">` +
        v.map(x => `<option value="${x.name.replace(/"/g, "&quot;")}">${x.name.replace(/</g, "&lt;")}</option>`).join("") +
        `</optgroup>`
      : "");
  sel.value = VOIX_CHOIX === "@origine" ? VOIX_CHOIX : voixPack() || VOIX_CHOIX;
}
try {
  pickVoice();
  speechSynthesis.onvoiceschanged = pickVoice;
} catch (e) {
  logErr("app", e);
}
// Voix enregistrée (lue comme les bips, marche partout) + secours : synthèse vocale du navigateur
const VOICE_KEYS = [
  "pompesGenoux",
  "pompesLarges",
  "pompesLentes",
  "pompesArcher",
  "pompesHindou",
  "sphinx",
  "tirageSol",
  "angesSol",
  "superY",
  "planchePike",
  "ours",
  "squatDemi",
  "talonsFesses",
  "boxe",
  "demiBurpees",
  "plancheJacks",
  "talons",
  "jacks",
  "bras",
  "hanches",
  "squatLent",
  "squat",
  "pompes",
  "fentes",
  "pont",
  "mountain",
  "crunch",
  "planche",
  "dips",
  "superman",
  "taps",
  "pike",
  "chaise",
  "fentesLat",
  "mollets",
  "planteLat",
  "releves",
  "velo",
  "burpees",
  "squatSaute",
  "skaters",
  "pompesDiamant",
  "swing",
  "gobletSquat",
  "rowingKb",
  "pressKb",
  "sdtKb",
  "russianTwist",
  "floorPress",
  "rowingHaltere",
  "curl",
  "elevLat",
  "fentesHalteres",
  "thruster",
  "tirageElastique",
  "pullApart",
  "curlElastique",
  "marcheLat",
  "tractions",
  "genouxSuspendu",
  "corde",
  "stepUp",
  "bulgare",
  "squatSumo",
  "fentesArriere",
  "fentesSautees",
  "pontUneJambe",
  "upDown",
  "inchworm",
  "deadBug",
  "hollow",
  "stFessier",
  "stEpaule",
  "chatVache",
  "birdDog",
  "chienTeteBas",
  "fenteBasse",
  "pigeon",
  "torsion",
  "papillon",
  "cobra",
  "aiguille",
  "squatProfond",
  "inclinaisonLat",
  "respiration",
  "stQuad",
  "stIschio",
  "stPec",
  "stDos",
  "_go",
  "_side",
  "_etir",
  "_etirFin",
  "_avecCote",
  "_done",
];
const vbuf = {};
let vLoaded = false;
function ensureAudio() {
  if (!actx) {
    try {
      actx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
      logErr("app", e);
    }
  }
  if (actx && actx.state === "suspended") actx.resume().catch(() => {});
  if (actx && voixPack()) chargerPack(voixPack());
  if (actx && !vLoaded && VOIX_CHOIX === "@origine") {
    vLoaded = true;
    VOICE_KEYS.forEach(k => {
      fetch("sounds/" + k + ".mp3")
        .then(r => r.arrayBuffer())
        .then(ab =>
          actx.decodeAudioData(
            ab,
            b => {
              vbuf[k] = b;
            },
            () => {},
          ),
        )
        .catch(() => {});
    });
  }
}
function playVoice(key, text) {
  if (!$("optVoice").checked) return;
  if (VOIX_CHOIX === "@origine" && actx && vbuf[key] && jouerSon(vbuf[key])) return;
  say(text);
}
function say(t) {
  if (!$("optVoice").checked) return;
  if (jouerPack(t)) return;
  synthese(t);
}
function synthese(t) {
  if (!("speechSynthesis" in window)) return;
  baisserMusique(3);
  try {
    const u = new SpeechSynthesisUtterance(t);
    u.lang = "fr-FR";
    u.rate = 1;
    u.pitch = 1;
    if (frVoice) {
      u.voice = frVoice;
      u.lang = frVoice.lang;
    }
    speechSynthesis.speak(u);
  } catch (e) {
    logErr("app", e);
  }
}
const spoken = k =>
  EX[k].name
    .replace(/\(.*?\)/g, "")
    .replace(/\bKB\b/, "kettlebell")
    .trim();
function announceNext() {
  const n = steps[idx + 1];
  if (n && !mystereCache(n.ex, idx) && n.type !== "rest") annonceExercice(n);
}
// Nom de l'exercice, puis « Avec changement de côté » s'il se fait d'un côté puis de l'autre
function dureeVoix(key, text) {
  const id = voixPack(),
    b = (VOIX_CHOIX === "@origine" && vbuf[key]) || (id && (packBuf[id] || {})[cleVoix(text)]);
  return b && b.duration ? b.duration : 1.6;
}
function annonceExercice(s) {
  const t = spoken(s.ex);
  playVoice(s.ex, t);
  if (aCotes(s)) setTimeout(() => playVoice("_avecCote", "Avec changement de côté"), Math.round(dureeVoix(s.ex, t) * 1000) + 250);
}
// Pilates : rappels du souffle pendant les positions
const souffleActif = () => !!(THEMES[curTheme] && THEMES[curTheme].souffle) && !!$("optBreath") && $("optBreath").checked;
let rappelIdx = 0,
  dernierRappel = 0;
function rappelSouffle(w) {
  const s = steps[idx],
    e = EX[s.ex];
  if (!souffleActif() || !["flow", "warm", "stretch"].includes(s.type)) return;
  const ecoule = s.dur - w;
  // Au début de la position : le rythme propre à l'exercice
  if (ecoule === 2) {
    dernierRappel = 2;
    if (e.souffle) say(e.souffle);
    return;
  }
  // Ensuite, un court rappel régulier, loin des autres annonces (changement de côté, exercice suivant)
  if (ecoule - dernierRappel >= RAPPEL_TOUTES_S && w > 9 && !(e.sides && Math.abs(w - s.dur / 2) < 5)) {
    dernierRappel = ecoule;
    const t = rappelIdx++ % 3 === 2 && e.souffle ? e.souffle : RAPPELS_SOUFFLE[rappelIdx % RAPPELS_SOUFFLE.length];
    say(t);
  }
}
function sideCue() {
  beep(523, 0.16, 0.3);
  setTimeout(() => beep(784, 0.16, 0.3), 190);
  setTimeout(() => beep(523, 0.16, 0.3), 380);
  vib([120, 80, 120, 80, 120]);
  setTimeout(() => playVoice("_side", "Change de côté"), 300);
  // Temps mort de 3 s : le chrono de l'exercice attend que l'on ait changé de côté
  pauseCote = PAUSE_COTE;
  const el = $("sub");
  sousTitreAvant = el.textContent;
  el.textContent = "↔ Change de côté · " + PAUSE_COTE;
  el.classList.add("flash");
  $("ring").classList.add("pauseCote");
  clearTimeout(flashT);
}
function finPauseCote() {
  pauseCote = 0;
  beep(1100, 0.25, 0.3);
  vib(200);
  const el = $("sub");
  el.classList.remove("flash");
  el.textContent = sousTitreAvant;
  $("ring").classList.remove("pauseCote");
}
// Annonce du passage aux étirements (au début de la transition qui mène au premier étirement)
function annonceEtirements() {
  const s = steps[idx],
    n = steps[idx + 1];
  if (!n || n.type !== "stretch" || s.type === "stretch") return;
  setTimeout(() => playVoice("_etir", "On passe aux étirements"), 450);
  const el = $("sub"),
    prev = el.textContent;
  el.textContent = "On passe aux étirements";
  el.classList.add("flash");
  clearTimeout(flashT);
  flashT = setTimeout(() => {
    el.classList.remove("flash");
    el.textContent = prev;
  }, 4000);
}
function vib(p) {
  if ($("optVib").checked && navigator.vibrate) {
    try {
      navigator.vibrate(p);
    } catch (e) {
      logErr("app", e);
    }
  }
}
// Séance en cours gardée dans le téléphone : un rechargement de page ne la fait plus perdre (12 h maximum)
const CLE_EN_COURS = "pdc-en-cours";
let dernierSave = 0;
function sauverEnCours() {
  if (!lancee || !demarree || finished || bonus) {
    effacerEnCours();
    return;
  }
  try {
    localStorage.setItem(
      CLE_EN_COURS,
      JSON.stringify({ v: 1, cur, theme: curTheme, level: curLevel, idx, left: Math.max(0, left), t: Date.now() }),
    );
    dernierSave = Date.now();
  } catch (e) {
    logErr("stockage", e);
  }
}
function effacerEnCours() {
  try {
    localStorage.removeItem(CLE_EN_COURS);
  } catch (e) {}
}
// On quitte le minuteur sans avoir touché ▶ : la séance n'a pas commencé, il n'y a rien à reprendre
function oublierNonDemarree() {
  if (!lancee || demarree || finished || bonus) return;
  lancee = false;
  effacerEnCours();
}
function restaurerEnCours() {
  try {
    const d = JSON.parse(localStorage.getItem(CLE_EN_COURS) || "null");
    if (
      !d ||
      d.v !== 1 ||
      Date.now() - d.t > 12 * 3600e3 ||
      !THEMES[d.theme] ||
      !LEVELS[d.level] ||
      !d.cur ||
      !Array.isArray(d.cur.circuit)
    )
      return false;
    const cles = ["circuit", "warm", "cool"].flatMap(k => (Array.isArray(d.cur[k]) ? d.cur[k] : []));
    if (!cles.every(k => EX[k])) return false;
    const st = build(d.cur, d.level);
    if (!st.length) return false;
    cur = d.cur;
    curTheme = d.theme;
    curLevel = d.level;
    steps = st;
    TOTAL = totalOf(steps);
    idx = Math.min(steps.length - 1, Math.max(0, d.idx | 0));
    left = +d.left > 0 ? Math.min(steps[idx].dur, +d.left) : steps[idx].dur;
    lancee = demarree = true;
    return true;
  } catch (e) {
    logErr("stockage", e);
    return false;
  }
}
window.addEventListener("pagehide", () => {
  if (lancee && !finished) sauverEnCours();
});
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden" && lancee && !finished) sauverEnCours();
});
// Au-delà de cette absence (en secondes) entre deux passages du chrono, l'appli était en veille
const VEILLE_S = 5;
let enVeille = false;
function direVeille() {
  if (enVeille && !document.hidden) {
    enVeille = false;
    showToast("L'appli était en veille : séance en pause. Touche ▶ pour reprendre.", 6000);
  }
}
document.addEventListener("visibilitychange", direVeille);
function loop() {
  const now = performance.now(),
    dt = (now - lastTick) / 1000;
  lastTick = now;
  // Le téléphone a endormi l'appli : la séance attend là où elle en était, au lieu d'avancer au hasard
  if (dt > VEILLE_S) {
    pause();
    enVeille = true;
    direVeille();
    return;
  }
  if (pauseCote > 0) {
    pauseCote -= dt;
    if (pauseCote <= 0) finPauseCote();
    else $("sub").textContent = "↔ Change de côté · " + Math.ceil(pauseCote);
    if (Date.now() - dernierSave > 3000) sauverEnCours();
    tickUI();
    return;
  }
  left -= dt;
  const w = Math.ceil(left);
  if (w !== lastWhole) {
    lastWhole = w;
    // La musique baisse juste avant l'annonce et le décompte, pour qu'on entende aussi leur début
    // De 7 à 4 s, elle reste basse même si l'annonce est courte : sinon elle remonterait un instant avant les bips
    if (w === 7 && steps[idx].dur > 8) baisserMusique(3.5);
    else if (w === 4) baisserMusique(1.5);
    if (w <= 3 && w >= 1) beep(660, 0.1);
    if (w === 6 && steps[idx].dur > 8) announceNext();
    rappelSouffle(w);
  }
  const cs = steps[idx];
  if (!sideDone && aCotes(cs) && left <= cs.dur / 2) {
    sideDone = true;
    left = cs.dur / 2;
    sideCue();
    tickUI();
    return;
  }
  if (left <= 0) {
    if (idx < steps.length - 1) {
      idx++;
      left = steps[idx].dur;
      lastWhole = null;
      dernierRappel = 0;
      const t = steps[idx].type;
      beep(t === "work" || t === "flow" ? 1100 : 880, 0.35, 0.3);
      vib(t === "work" ? [200, 80, 200] : 300);
      render();
      annonceEtirements();
      mystereAnnonce();
    } else {
      finish();
      return;
    }
  }
  if (Date.now() - dernierSave > 3000) sauverEnCours();
  tickUI();
}
function lockScreen() {
  try {
    navigator.wakeLock &&
      navigator.wakeLock
        .request("screen")
        .then(l => (wake = l))
        .catch(() => {});
  } catch (e) {
    logErr("app", e);
  }
}
function start() {
  if (finished) reset();
  ensureAudio();
  if (idx === 0 && left >= steps[0].dur - 0.5) setTimeout(() => playVoice("_go", "C'est parti"), 150);
  running = demarree = true;
  lastTick = performance.now();
  clearInterval(timer);
  timer = setInterval(loop, 100);
  $("icoPlay").classList.add("hidden");
  $("icoPause").classList.remove("hidden");
  $("play").setAttribute("aria-label", "Mettre en pause");
  lockScreen();
}
function pause() {
  running = false;
  clearInterval(timer);
  rendreMusique();
  if (lancee && !finished) sauverEnCours();
  try {
    speechSynthesis.cancel();
  } catch (e) {
    logErr("app", e);
  }
  $("icoPlay").classList.remove("hidden");
  $("icoPause").classList.add("hidden");
  $("play").setAttribute("aria-label", "Démarrer");
  try {
    wake && wake.release();
    wake = null;
  } catch (e) {
    logErr("app", e);
  }
}
function finish() {
  if (bonus) {
    etirFin();
    return;
  }
  if (cur.defi) {
    defiFin();
    return;
  }
  pause();
  finished = true;
  left = 0;
  tickUI();
  $("bar").style.width = "100%";
  beep(990, 0.5, 0.3);
  vib([300, 100, 300, 100, 500]);
  setTimeout(() => playVoice("_done", "Séance terminée, bravo"), 700);
  closeSheet();
  $("nextCard").classList.add("hidden");
  $("doneBox").classList.remove("hidden");
  pendingSess = { theme: curTheme, level: curLevel, dur: TOTAL, ex: cur.circuit.map(k => EX[k].name), keys: cur.circuit.slice() };
  progValider(1);
  renouvelerTirage();
  progFinRendre();
  $("doneTitre").textContent = "Séance terminée";
  $("stopBtn").classList.add("hidden");
  effacerEnCours();
  $("etirBtn").classList.remove("hidden");
  bilanReset();
}
// Arrêt avant la fin : temps réellement fait et exercices du circuit déjà commencés
function tempsFait() {
  return elapsedBefore(idx) + Math.max(0, (steps[idx].dur || 0) - (left || 0)) + pauseFaite();
}
function arreterSeance() {
  const avant = running;
  pause();
  const fait = tempsFait(),
    min = Math.round(fait / 60);
  const fond = document.createElement("div");
  fond.className = "sheetBg";
  fond.innerHTML = `<div class="sheet stopSheet" role="dialog" aria-label="Arrêter la séance">
    <h3>Arrêter la séance ?</h3><p>Tu en es à ${min} min, étape ${idx + 1}/${steps.length}.</p>
    <div class="stopCh">
      ${fait >= 60 && !cur.defi ? `<button data-s="garder">Terminer et enregistrer<small>Les ${min} min faites vont dans ton historique</small></button>` : ""}
      <button data-s="jeter">Arrêter sans enregistrer<small>Rien n'est gardé, retour au choix de séance</small></button>
      <button data-s="continuer">Continuer la séance</button>
    </div></div>`;
  const fin = () => {
    fond.classList.remove("open");
    setTimeout(() => fond.remove(), 250);
  };
  fond.onclick = ev => {
    const b = ev.target.closest("[data-s]");
    if (ev.target === fond || (b && b.dataset.s === "continuer")) {
      fin();
      if (avant) start();
      return;
    }
    if (!b) return;
    fin();
    if (b.dataset.s === "garder") terminerTot(fait);
    else {
      lancee = false;
      reset();
      show("choose");
      showToast("Séance arrêtée");
    }
  };
  document.body.appendChild(fond);
  requestAnimationFrame(() => fond.classList.add("open"));
}
// Toute nouvelle séance passe par ici : si une autre est déjà lancée, on demande d'abord laquelle garder
function siSeanceLibre(demarrer) {
  if (!lancee || finished) {
    rondLancement(demarrer);
    return;
  }
  const avant = running;
  pause();
  const min = Math.round(tempsFait() / 60),
    nom = bonus ? "Étirements en plus" : cur.defi ? "Défi minute" : cur.mystere ? "Séance mystère" : THEMES[curTheme].name,
    perte = bonus
      ? pendingSess
        ? "La séance d'avant est enregistrée dans ton historique"
        : "La séance d'avant est déjà terminée"
      : min
        ? `${min > 1 ? `Les ${min} min faites ne seront pas enregistrées` : "La minute faite ne sera pas enregistrée"}`
        : "Rien n'est enregistré pour celle en cours";
  const fond = document.createElement("div");
  fond.className = "sheetBg";
  fond.innerHTML = `<div class="sheet stopSheet" role="dialog" aria-label="Séance déjà lancée">
    <h3>Une séance est déjà lancée</h3><p>${nom}, étape ${idx + 1}/${steps.length}.</p>
    <div class="stopCh">
      <button data-s="reprendre">Continuer la séance en cours<small>Tu la reprends là où tu en étais</small></button>
      <button data-s="jeter">L'arrêter et démarrer la nouvelle<small>${perte}</small></button>
    </div></div>`;
  fond.onclick = ev => {
    const b = ev.target.closest("[data-s]");
    if (ev.target !== fond && !b) return;
    fond.onclick = null;
    fond.classList.remove("open");
    setTimeout(() => fond.remove(), 250);
    if (b && b.dataset.s === "jeter") {
      // Étirements en plus : la séance terminée juste avant attend encore son bilan, on ne la perd pas
      if (bonus && pendingSess) $("bilanSave").click();
      rondLancement(demarrer);
      return;
    }
    if (b) show("timer");
    if (avant) start();
  };
  document.body.appendChild(fond);
  requestAnimationFrame(() => fond.classList.add("open"));
}
function terminerTot(fait) {
  const vus = new Set(
    steps
      .slice(0, idx + 1)
      .map(s => s.ex)
      .filter(k => k && cur.circuit.includes(k)),
  );
  const keys = cur.circuit.filter(k => vus.has(k));
  pause();
  finished = true;
  closeSheet();
  effacerEnCours();
  $("nextCard").classList.add("hidden");
  $("doneBox").classList.remove("hidden");
  $("stopBtn").classList.add("hidden");
  progValider(TOTAL ? fait / TOTAL : 0);
  renouvelerTirage();
  progFinRendre();
  $("doneTitre").textContent = "Séance arrêtée";
  $("etirBtn").classList.add("hidden");
  pendingSess = { theme: curTheme, level: curLevel, dur: Math.round(fait), ex: keys.map(k => EX[k].name), keys };
  bilanReset();
}
$("stopBtn").onclick = arreterSeance;
function reset() {
  finished = false;
  idx = 0;
  left = steps[0].dur;
  lastWhole = null;
  $("nextCard").classList.remove("hidden");
  $("doneBox").classList.add("hidden");
  $("stopBtn").classList.remove("hidden");
  render();
}
function go(i) {
  if (finished) reset();
  const avant = idx;
  idx = Math.max(0, Math.min(steps.length - 1, i));
  left = steps[idx].dur;
  lastWhole = null;
  render();
  if (running && idx > avant) {
    annonceEtirements();
    mystereAnnonce();
  }
}

try {
  const o = JSON.parse(localStorage.getItem("pdc-opts") || "{}");
  ["optSound", "optVib", "optVoice", "optBreath"].forEach(id => {
    if (typeof o[id] === "boolean") $(id).checked = o[id];
  });
} catch (e) {
  logErr("stockage", e);
}
["optSound", "optVib", "optVoice", "optBreath"].forEach(
  id =>
    ($(id).onchange = () => {
      try {
        const o = {};
        ["optSound", "optVib", "optVoice", "optBreath"].forEach(i => (o[i] = $(i).checked));
        localStorage.setItem("pdc-opts", JSON.stringify(o));
      } catch (e) {
        logErr("stockage", e);
      }
    }),
);
$("voixSel").onchange = () => {
  VOIX_CHOIX = $("voixSel").value;
  try {
    localStorage.setItem("pdc-voix", VOIX_CHOIX);
  } catch (e) {
    logErr("stockage", e);
  }
  ensureAudio();
  pickVoice();
};
$("voixAide").onclick = () => {
  const n = $("voixNote"),
    ouvert = n.classList.toggle("hidden");
  $("voixAide").setAttribute("aria-expanded", String(!ouvert));
};
remplirVoix();
function openSheet() {
  if (mystereCache(steps[idx].ex, idx)) return;
  $("sheet").classList.add("open");
  $("howCard").scrollTop = 0;
}
function closeSheet() {
  $("sheet").classList.remove("open");
}
$("miniBtn").onclick = openSheet;
$("name").onclick = openSheet;
$("sheetClose").onclick = closeSheet;
$("sheetClose2").onclick = closeSheet;
$("sheet").onclick = e => {
  if (e.target === $("sheet")) closeSheet();
};
$("play").onclick = () => (running ? pause() : start());
$("next").onclick = () => go(idx + 1);
$("prev").onclick = () => {
  const s = steps[idx];
  s.dur - left > 3 ? go(idx) : go(idx - 1);
};
document.addEventListener("visibilitychange", () => {
  if (running && document.visibilityState === "visible") lockScreen();
});
