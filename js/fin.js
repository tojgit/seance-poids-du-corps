// 1.17.0 : écran de fin de séance à part entière (le minuteur et le dernier exercice disparaissent)
// et curseurs du bilan fluides : on glisse, le mot change à chaque cran, le rond se cale en douceur.
const CURSEURS = [
  {
    id: "gEff",
    nom: "Effort ressenti",
    def: 3,
    c: "var(--orange)",
    mots: ["Très facile", "Facile", "Moyen", "Dur", "Très dur"],
    ech: ["Facile", "Très dur"],
  },
  {
    id: "gEne",
    nom: "Énergie",
    def: 3,
    c: "var(--rest)",
    mots: ["À plat", "Fatigué", "Correcte", "En forme", "Au top"],
    ech: ["À plat", "Au top"],
  },
  {
    id: "gGene",
    nom: "Gêne ou douleur",
    def: 1,
    c: "var(--stretch)",
    mots: ["Aucune", "Légère", "Modérée", "Forte", "Très forte"],
    ech: ["Aucune", "Très forte"],
  },
];
const CUR_BORD = 9,
  curPos = v => `calc(${CUR_BORD}px + (100% - ${2 * CUR_BORD}px) * ${(v - 1) / 4})`;
$("curseurs").innerHTML = CURSEURS.map(
  c => `<div class="cur" style="--c:${c.c}">
  <div class="curH"><span id="l-${c.id}">${c.nom}</span><b class="curVal" id="m-${c.id}"></b></div>
  <div class="piste" id="p-${c.id}" role="slider" tabindex="0" aria-labelledby="l-${c.id}" aria-valuemin="1" aria-valuemax="5">
    <i class="pFond"></i><i class="pPlein"></i><span class="pPts">${"<i></i>".repeat(5)}</span><i class="pPouce"></i></div>
  <div class="curEch"><span>${c.ech[0]}</span><span>${c.ech[1]}</span></div></div>`,
).join("");
function curPoser(c, v, x) {
  const p = $("p-" + c.id),
    pl = p.querySelector(".pPlein"),
    po = p.querySelector(".pPouce");
  const l = x == null ? curPos(v) : x + "px";
  po.style.left = l;
  pl.style.width = l;
  p.querySelectorAll(".pPts i").forEach((i, k) => i.classList.toggle("on", k < v));
  p.setAttribute("aria-valuenow", v);
  p.setAttribute("aria-valuetext", c.mots[v - 1]);
  const inp = $(c.id),
    m = $("m-" + c.id);
  if (+inp.value !== v || !m.textContent) {
    const change = !!m.textContent && +inp.value !== v;
    inp.value = v;
    m.textContent = c.mots[v - 1];
    if (change) {
      m.classList.remove("anim");
      void m.offsetWidth;
      m.classList.add("anim");
      try {
        navigator.vibrate && $("optVib").checked && navigator.vibrate(8);
      } catch (e) {}
    }
  }
}
function curseursReset() {
  CURSEURS.forEach(c => {
    $("m-" + c.id).textContent = "";
    curPoser(c, c.def);
  });
}
CURSEURS.forEach(c => {
  const p = $("p-" + c.id);
  const lire = ev => {
    const r = p.getBoundingClientRect(),
      x = Math.max(CUR_BORD, Math.min(r.width - CUR_BORD, ev.clientX - r.left));
    return [x, Math.round(((x - CUR_BORD) / (r.width - 2 * CUR_BORD)) * 4) + 1];
  };
  p.addEventListener("pointerdown", ev => {
    try {
      p.setPointerCapture(ev.pointerId);
    } catch (e) {}
    p.classList.add("glisse");
    const [x, v] = lire(ev);
    curPoser(c, v, x);
  });
  p.addEventListener("pointermove", ev => {
    if (!p.classList.contains("glisse")) return;
    const [x, v] = lire(ev);
    curPoser(c, v, x);
  });
  const fin = () => {
    if (!p.classList.contains("glisse")) return;
    p.classList.remove("glisse");
    curPoser(c, +$(c.id).value);
  };
  p.addEventListener("pointerup", fin);
  p.addEventListener("pointercancel", fin);
  p.addEventListener("keydown", ev => {
    const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[ev.key];
    if (d) {
      ev.preventDefault();
      curPoser(c, Math.max(1, Math.min(5, +$(c.id).value + d)));
    }
  });
});
curseursReset();

// Résumé de la séance en haut de l'écran de fin
function finRemplir() {
  const th = THEMES[curTheme],
    lv = LEVELS[curLevel];
  $("finTheme").textContent = bonus ? "Étirements en plus" : (th ? th.name : "") + (lv ? " · " + lv.name : "");
  const dur = pendingSess ? pendingSess.dur : etirSauve ? etirSauve.TOTAL : TOTAL;
  const nbEx = pendingSess ? pendingSess.keys.length : cur ? cur.circuit.length : 0;
  const nbEt = (cur && cur.cool ? cur.cool.length : 0) + etirFaits.size;
  const pl = (n, m) => n + " " + (n > 1 ? m + "s" : m);
  $("finChiffres").innerHTML = [
    [Math.max(1, Math.round(dur / 60)), "minute"],
    [nbEx, "exercice"],
    [nbEt, "étirement"],
  ]
    .map(([n, m]) => `<div><b data-n="${n}">${n}</b><span>${pl(n, m).replace(/^\d+ /, "")}</span></div>`)
    .join("");
  const a = document.querySelector(".finAnneau");
  a.classList.remove("trace");
  void a.offsetWidth;
  a.classList.add("trace");
  finFete();
}
// 1.18.0 : fête néon de fin. Le titre s'allume mot par mot, les chiffres défilent depuis 0,
// et une nappe de synthé avec une basse ronde s'ouvre quand l'anneau s'allume puis s'éteint avec la lueur.
const finCalme = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
function finFete() {
  const t = $("doneTitre"),
    box = $("doneBox");
  t.innerHTML = t.textContent
    .trim()
    .split(/\s+/)
    .map(m => `<span class="m">${m.replace(/</g, "&lt;")}</span>`)
    .join(" ");
  box.classList.remove("finJoue");
  void box.offsetWidth;
  box.classList.add("finJoue");
  if (finCalme()) return;
  const jeton = (finFete.jeton = (finFete.jeton || 0) + 1);
  document.querySelectorAll("#finChiffres b").forEach((b, k) => {
    const n = +(b.dataset.n || b.textContent);
    b.textContent = "0";
    const t0 = performance.now() + 1850 + k * 150;
    const f = t => {
      if (finFete.jeton !== jeton) return;
      const x = Math.min(1, Math.max(0, (t - t0) / 800));
      b.textContent = Math.round(n * (1 - Math.pow(1 - x, 3)));
      if (x < 1) requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  });
  finSynthe();
}
function finSynthe() {
  if (!$("optSound").checked || !actx) return;
  baisserMusique(4.5);
  try {
    const t = actx.currentTime + 1.15,
      out = actx.createGain();
    out.gain.value = 1.3;
    out.connect(sortieSon());
    [174.61, 261.63, 329.63, 392, 440].forEach(fr => {
      [
        ["sawtooth", -6, 0.02],
        ["sawtooth", 6, 0.02],
        ["triangle", 0, 0.035],
      ].forEach(([ty, dt, v]) => {
        const o = actx.createOscillator(),
          f = actx.createBiquadFilter(),
          g = actx.createGain();
        o.type = ty;
        o.frequency.value = fr;
        o.detune.value = dt;
        f.type = "lowpass";
        f.Q.value = 1.2;
        f.frequency.setValueAtTime(260, t);
        f.frequency.exponentialRampToValueAtTime(1700, t + 0.9);
        f.frequency.exponentialRampToValueAtTime(420, t + 3.6);
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(v, t + 0.5);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 3.8);
        o.connect(f).connect(g).connect(out);
        o.start(t);
        o.stop(t + 3.9);
      });
    });
    [
      [87.31, "sine", 0.17],
      [87.31, "triangle", 0.05],
      [174.61, "sine", 0.045],
      [43.65, "sine", 0.1],
    ].forEach(([fr, ty, v]) => {
      const o = actx.createOscillator(),
        f = actx.createBiquadFilter(),
        g = actx.createGain();
      o.type = ty;
      o.frequency.setValueAtTime(fr * 0.94, t);
      o.frequency.exponentialRampToValueAtTime(fr, t + 0.25);
      f.type = "lowpass";
      f.frequency.value = 320;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(v, t + 0.12);
      g.gain.setTargetAtTime(v * 0.6, t + 0.4, 0.5);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 3.8);
      o.connect(f).connect(g).connect(out);
      o.start(t);
      o.stop(t + 3.9);
    });
  } catch (e) {
    logErr("app", e);
  }
}
// Quand l'écran de fin s'affiche, il prend toute la place : plus de minuteur ni de dernier exercice
let finVisible = false;
new MutationObserver(() => {
  const on = !$("doneBox").classList.contains("hidden");
  document.documentElement.classList.toggle("finSeance", on);
  // seulement quand l'écran apparaît (la fête change aussi les classes de #doneBox)
  if (on && !finVisible) {
    setTimeout(finRemplir, 0);
    window.scrollTo(0, 0);
    if (typeof rapSeanceFaite === "function") rapSeanceFaite();
  }
  finVisible = on;
}).observe($("doneBox"), { attributes: true, attributeFilter: ["class"] });
$("bilanSave").addEventListener("click", () => {
  $("finOkTitre").textContent = "Séance enregistrée";
  $("finResume").textContent = "";
});
$("bilanSkip").addEventListener("click", () => {
  $("finOkTitre").textContent = "Bilan passé";
  $("finResume").textContent = "Cette séance n'est pas ajoutée à ton historique.";
});
