// Volume de l'appli et baisse de la musique des autres applis (panneau du haut-parleur, sous la voix)
// Le volume du téléphone est commun à la musique et à l'appli : pour passer devant, l'appli amplifie ses propres sons.
const SON_NIVEAUX = { normal: 1, fort: 2, tresfort: 4 };
let SON = { niv: "normal", musique: false };
try {
  const s = JSON.parse(localStorage.getItem("pdc-son") || "{}");
  if (Object.hasOwn(SON_NIVEAUX, s.niv)) SON.niv = s.niv;
  SON.musique = s.musique === true;
} catch (e) {
  logErr("stockage", e);
}
// Tous les sons de l'appli passent par ici. Au-dessus de « Normal » : les écarts de niveau sont resserrés, puis le son
// est amplifié et ses pointes arrondies (sans quoi il grésillerait). Voix : environ +6 dB en Fort, +10 dB en Très fort.
let ampli = null;
const COURBE_MAX = 8;
function chaineSon(ctx, niveau) {
  const serre = ctx.createDynamicsCompressor(),
    gain = ctx.createGain(),
    arrondi = ctx.createWaveShaper();
  serre.threshold.value = -18;
  serre.knee.value = 6;
  serre.ratio.value = 3;
  serre.attack.value = 0.003;
  serre.release.value = 0.15;
  gain.gain.value = niveau / COURBE_MAX;
  arrondi.curve = Float32Array.from({ length: 4097 }, (_, i) => 0.92 * Math.tanh((i / 2048 - 1) * COURBE_MAX));
  arrondi.oversample = "4x";
  serre.connect(gain).connect(arrondi).connect(ctx.destination);
  return { ctx, niveau, entree: serre };
}
function sortieSon() {
  const n = SON_NIVEAUX[SON.niv];
  if (n === 1) return actx.destination;
  if (!ampli || ampli.ctx !== actx || ampli.niveau !== n) ampli = chaineSon(actx, n);
  return ampli.entree;
}

// Baisser la musique : une page web ne peut pas régler le volume d'une autre appli. Mais quand Chrome lit un court
// fichier audio (5 s au plus), il demande à Android de baisser les autres applis le temps de ce fichier ; au-delà
// de 5 s, Android couperait la musique. Les bips et la voix (Web Audio) ne demandent rien : on joue donc à côté
// un fichier silencieux. Ailleurs que sur Android, cela n'a pas d'effet : l'option n'est pas proposée.
const MUSIQUE_POSSIBLE = /Android/i.test(navigator.userAgent);
const SILENCE_MAX = 4.5;
const silences = {};
const silencesEnCours = new Set();
let musiqueJusqua = 0;
function silence(d) {
  if (silences[d]) return silences[d];
  const f = 8000,
    n = Math.round(d * f),
    v = new DataView(new ArrayBuffer(44 + n)),
    mot = (o, t) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  mot(0, "RIFF");
  v.setUint32(4, 36 + n, true);
  mot(8, "WAVEfmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, f, true);
  v.setUint32(28, f, true);
  v.setUint16(32, 1, true);
  v.setUint16(34, 8, true);
  mot(36, "data");
  v.setUint32(40, n, true);
  new Uint8Array(v.buffer, 44).fill(128);
  return (silences[d] = URL.createObjectURL(new Blob([v.buffer], { type: "audio/wav" })));
}
// Garde la musique basse pendant encore « duree » secondes. Les demandes se chevauchent : la musique ne remonte
// pas entre deux bips.
function baisserMusique(duree) {
  if (!SON.musique || !MUSIQUE_POSSIBLE) return;
  const d = Math.min(SILENCE_MAX, Math.ceil(duree * 2) / 2),
    t = performance.now();
  if (t + duree * 1000 <= musiqueJusqua) return;
  try {
    const a = new Audio(silence(d)),
      fin = () => silencesEnCours.delete(a);
    musiqueJusqua = t + d * 1000;
    silencesEnCours.add(a);
    a.onended = fin;
    a.play().catch(() => {
      fin();
      musiqueJusqua = 0;
    });
  } catch (e) {
    logErr("app", e);
  }
}
function rendreMusique() {
  silencesEnCours.forEach(a => a.pause());
  silencesEnCours.clear();
  musiqueJusqua = 0;
}

// Panneau du haut-parleur
function majSon() {
  document.querySelectorAll("#sonNiv button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.n === SON.niv)));
  $("optMusique").checked = SON.musique;
}
function garderSon() {
  try {
    localStorage.setItem("pdc-son", JSON.stringify(SON));
  } catch (e) {
    logErr("stockage", e);
  }
  majSon();
}
// Deux bips puis la voix, comme pendant une séance, même si les bips ou la voix sont coupés
let essaiSon = 0;
async function ecouterSon() {
  const n = ++essaiSon,
    texte = "Change de côté",
    force = (id, f) => {
      const c = $(id),
        avant = c.checked;
      c.checked = true;
      f();
      c.checked = avant;
    };
  ensureAudio();
  try {
    speechSynthesis.cancel();
  } catch (e) {}
  baisserMusique(3);
  // Voix enregistrée pas encore chargée : on charge la phrase de test tout de suite
  if (voixPack() && actx) await chargerPhrase(voixPack(), texte);
  const plusTard = (ms, f) => setTimeout(() => n === essaiSon && f(), ms);
  plusTard(300, () => force("optSound", () => beep(660, 0.1)));
  plusTard(800, () => force("optSound", () => beep(1100, 0.35, 0.3)));
  plusTard(1400, () => force("optVoice", () => playVoice("_side", texte)));
}
$("sonBtn").onclick = () => {
  const ferme = $("sonPan").classList.toggle("hidden");
  $("sonBtn").setAttribute("aria-expanded", String(!ferme));
};
$("sonNiv").onclick = e => {
  const b = e.target.closest("[data-n]");
  if (!b) return;
  SON.niv = b.dataset.n;
  garderSon();
  ecouterSon();
};
$("optMusique").onchange = () => {
  SON.musique = $("optMusique").checked;
  garderSon();
  if (SON.musique) ecouterSon();
  else rendreMusique();
};
$("voixTest").onclick = ecouterSon;
$("musiqueOpt").classList.toggle("hidden", !MUSIQUE_POSSIBLE);
majSon();
