// Surprise « Coach caché » : cinq touches rapides sur le logo font surgir la figurine,
// qui enchaîne des jumping jacks. Chaque touche sur elle déclenche une pompe, comptée.
(() => {
  const logo = $("logo");
  if (!logo) return;
  const PHRASES = [
    "Encore une !",
    "Allez, on lâche rien !",
    "Joli !",
    "Gainage, gainage !",
    "Respire…",
    "Tu chauffes !",
    "Plus bas !",
    "Ça pique, hein ?",
    "Champion·ne !",
  ];
  const PALIERS = { 10: "10 pompes. Respect.", 20: "20 ! Tu veux une vraie séance ?", 50: "50 pompes cachées. Légende." };
  let touches = [],
    coach = null;

  logo.addEventListener("click", () => {
    logo.classList.remove("tic");
    void logo.offsetWidth;
    logo.classList.add("tic");
    const t = Date.now();
    touches = touches.filter(x => t - x < 1500);
    touches.push(t);
    if (touches.length >= 5) {
      touches = [];
      coach ? coach.encore() : ouvrir();
    }
  });

  function ouvrir() {
    const el = document.createElement("div");
    el.className = "coach";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-label", "Coach caché");
    el.innerHTML = `<button class="coachX" aria-label="Fermer">×</button>
      <div class="coachBulle" aria-live="polite">Tu m'as trouvé ! Touche-moi pour une pompe.</div>
      <button class="coachFig" aria-label="Faire une pompe"><svg viewBox="15 0 125 108" aria-hidden="true"></svg></button>
      <div class="coachN"><b>0</b> pompe</div>`;
    document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add("on"));
    const F = makeFig(el.querySelector("svg")),
      $b = el.querySelector(".coachBulle"),
      $n = el.querySelector(".coachN");
    let n = 0,
      mode = "jacks",
      t0 = performance.now(),
      raf = 0,
      veille = 0,
      fini = false;
    const pose = (A, t) => {
      const k0 = ((t / 1000 / A.p) * A.f.length) % A.f.length,
        i = Math.floor(k0),
        fr = k0 - i,
        k = (1 - Math.cos(fr * Math.PI)) / 2;
      const a = A.f[i],
        b = A.f[(i + 1) % A.f.length];
      return j => [a[j][0] + (b[j][0] - a[j][0]) * k, a[j][1] + (b[j][1] - a[j][1]) * k + 3];
    };
    function dessine(t) {
      let pt;
      if (mode === "pompe") {
        const d = (t - t0) / 700; // une pompe = 0,7 s
        if (d >= 1) {
          mode = "jacks";
          t0 = t;
        }
        const A = ANIM.pompes,
          k = (1 - Math.cos(Math.min(d, 1) * 2 * Math.PI)) / 2,
          a = A.f[0],
          b = A.f[1];
        pt = j => [a[j][0] + (b[j][0] - a[j][0]) * k, a[j][1] + (b[j][1] - a[j][1]) * k + 3];
      }
      if (mode === "jacks") pt = pose(ANIM.jacks || ANIM.squat, t - t0);
      BONES.forEach((bn, m) => {
        const l = F.lines[m],
          p = pt(bn[0]),
          q = pt(bn[1]);
        l.setAttribute("x1", p[0]);
        l.setAttribute("y1", p[1]);
        l.setAttribute("x2", q[0]);
        l.setAttribute("y2", q[1]);
      });
      const h = pt("head");
      F.head.setAttribute("cx", h[0]);
      F.head.setAttribute("cy", h[1]);
      if (!fini) raf = requestAnimationFrame(dessine);
    }
    raf = requestAnimationFrame(dessine);
    const dodo = () => {
      clearTimeout(veille);
      veille = setTimeout(() => {
        $b.textContent = n ? `Bravo, ${n} pompe${n > 1 ? "s" : ""} ! À plus.` : "Bon, je retourne me cacher.";
        setTimeout(fermer, 1600);
      }, 9000);
    };
    function pompe() {
      n++;
      mode = "pompe";
      t0 = performance.now();
      $n.innerHTML = `<b>${n}</b> pompe${n > 1 ? "s" : ""}`;
      $n.classList.remove("pop");
      void $n.offsetWidth;
      $n.classList.add("pop");
      $b.textContent = PALIERS[n] || PHRASES[Math.floor(Math.random() * PHRASES.length)];
      try {
        navigator.vibrate && navigator.vibrate(15);
      } catch (e) {}
      dodo();
    }
    function fermer() {
      if (fini) return;
      fini = true;
      cancelAnimationFrame(raf);
      clearTimeout(veille);
      coach = null;
      el.classList.remove("on");
      setTimeout(() => el.parentNode && el.parentNode.removeChild(el), 300);
    }
    el.querySelector(".coachFig").addEventListener("click", pompe);
    el.querySelector(".coachX").addEventListener("click", fermer);
    dodo();
    coach = {
      encore: () => {
        $b.textContent = "Je suis déjà là ! Touche-moi.";
        dodo();
      },
    };
  }
})();
