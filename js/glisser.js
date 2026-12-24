// 1.29.0 : boutons à glisser (class="go glis") pour commencer une séance, comme un déverrouillage.
// Au doigt, il faut amener la pastille à droite : un simple toucher montre seulement le geste.
// À la souris, au clavier et avec un lecteur d'écran, le bouton marche comme un bouton normal.
(() => {
  let g = null,
    dernier = { t: -1e9, type: "", bouge: false };
  const course = b => b.clientWidth - 64;
  const poser = (b, x) => b.style.setProperty("--g", x + "px");
  const rendre = b => {
    b.classList.remove("tire");
    poser(b, 0);
  };
  document.addEventListener("pointerdown", e => {
    const b = e.target.closest(".glis");
    dernier = { t: e.timeStamp, type: e.pointerType, bouge: false };
    if (g || !b || !e.isPrimary || e.button) return;
    // Le geste part de la moitié gauche : la pastille ou juste à côté
    if (e.clientX - b.getBoundingClientRect().left > b.clientWidth * 0.55) return;
    g = { b, id: e.pointerId, x: e.clientX, d: 0 };
  });
  document.addEventListener("pointermove", e => {
    if (!g || e.pointerId !== g.id) return;
    const dx = e.clientX - g.x;
    if (!dernier.bouge) {
      if (Math.abs(dx) < 6) return;
      dernier.bouge = true;
      g.b.classList.add("tire");
      try {
        g.b.setPointerCapture(g.id);
      } catch (x) {}
    }
    g.d = Math.max(0, Math.min(course(g.b), dx));
    poser(g.b, g.d);
  });
  function fin(e, annule) {
    if (!g || e.pointerId !== g.id) return;
    const { b, d } = g;
    g = null;
    if (!dernier.bouge) return;
    b.classList.remove("tire");
    if (annule || d < course(b) * 0.6) {
      rendre(b);
      return;
    }
    poser(b, course(b));
    vib(18);
    setTimeout(() => {
      dernier.t = -1e9;
      b.click();
      setTimeout(() => rendre(b), 350);
    }, 170);
  }
  document.addEventListener("pointerup", e => fin(e, false));
  document.addEventListener("pointercancel", e => fin(e, true));
  document.addEventListener(
    "click",
    e => {
      const b = e.target.closest && e.target.closest(".glis");
      if (!b || !e.isTrusted || (e.timeStamp - dernier.t > 900 && !dernier.bouge)) return;
      if (dernier.type === "mouse" && !dernier.bouge) return;
      e.preventDefault();
      e.stopPropagation();
      if (dernier.bouge) return;
      b.classList.remove("montre");
      void b.offsetWidth;
      b.classList.add("montre");
    },
    true,
  );
})();
