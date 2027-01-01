// 1.30.0 : la touche « retour » du téléphone remonte d'un écran au lieu de fermer l'appli.
// L'historique du navigateur a une entrée par écran ouvert au-dessus de l'accueil ; elle est posée juste après un geste,
// car Chrome saute les entrées ajoutées sans geste. À l'accueil, « retour » quitte l'appli comme d'habitude.
(() => {
  const visible = id => !$(id).classList.contains("hidden");
  const fenetres = () => [...document.querySelectorAll(".sheetBg.open")];
  // Écrans ouverts au-dessus de l'accueil
  function profondeur() {
    let n = 0;
    if (visible("vStats")) n = 2;
    else if (visible("vProg")) n = progVue === "trophees" ? 3 : progVue === "fiche" && PROG.id && PROG.id !== progVu ? 2 : 1;
    else if (["vTimer", "vPlan", "vHist", "vPriv"].some(visible)) n = 1;
    else if ($("volet").dataset.ouvert === "1") n = 1;
    return n + (bouOuverte() ? 1 : 0) + fenetres().length;
  }
  // Ferme ce qui est devant, avec les mêmes effets que le bouton de l'écran
  function reculer() {
    const f = fenetres().pop();
    if (f) {
      f.click();
      return;
    }
    if (bouOuverte()) bouFermer();
    else if (visible("vStats")) $("statsBack").click();
    else if (visible("vProg")) $("vProg").querySelector(".retour").click();
    else if (visible("vTimer")) {
      // Séance en cours : elle se met en pause et « Reprendre » l'attend à l'accueil. Bilan pas encore validé : la séance est enregistrée.
      if (pendingSess) {
        $("bilanSave").click();
        show("choose");
        showToast("Séance enregistrée");
      } else {
        if (!finished) pause();
        show("choose");
      }
    } else if (["vPlan", "vHist", "vPriv"].some(visible)) show("choose");
    else if ($("volet").dataset.ouvert === "1") voletCompte(false);
  }
  let pose = (history.state && history.state.niveau) || 0,
    attente = false,
    prevu = 0,
    secours = 0;
  function accorder() {
    if (attente) return;
    const n = profondeur();
    if (n < pose) {
      attente = true;
      history.go(n - pose);
      // Sans réponse du navigateur, on repart de ce que dit l'historique
      clearTimeout(secours);
      secours = setTimeout(() => {
        attente = false;
        pose = (history.state && history.state.niveau) || 0;
      }, 800);
      return;
    }
    while (pose < n) history.pushState({ niveau: ++pose }, "");
  }
  const bientot = () => {
    clearTimeout(prevu);
    prevu = setTimeout(accorder, 60);
  };
  addEventListener("popstate", e => {
    pose = (e.state && e.state.niveau) || 0;
    if (attente) {
      attente = false;
      clearTimeout(secours);
      bientot();
      return;
    }
    for (let i = 0; i < 8 && profondeur() > pose; i++) reculer();
    bientot();
  });
  document.addEventListener("click", bientot);
  // Séance ouverte après l'animation du rond (js/rond.js)
  document.addEventListener("ecran", bientot);
  // Fenêtres ouvertes après un calcul (images de partage)
  new MutationObserver(bientot).observe(document.body, { childList: true });
  if (pose) accorder();
})();
