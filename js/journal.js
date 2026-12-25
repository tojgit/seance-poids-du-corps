// Journal d'erreurs et version (chargé en premier) — découpé depuis index.html (ordre de chargement : voir index.html)
const APP_VERSION = "1.40.0";
function logRead() {
  try {
    return JSON.parse(localStorage.getItem("pdc-log") || "[]");
  } catch (e) {
    return [];
  }
}
function logHtml() {
  const a = logRead();
  return a.length
    ? a
        .slice(0, 20)
        .map(
          e =>
            `<p class="note" style="font-size:12px">${new Date(e.t).toLocaleString("fr-FR")} · ${esc(e.w)} · ${esc(e.m) || "(sans détail)"}</p>`,
        )
        .join("")
    : '<p class="note">Aucune erreur enregistrée.</p>';
}
function logErr(where, err) {
  try {
    const a = JSON.parse(localStorage.getItem("pdc-log") || "[]");
    a.unshift({ t: new Date().toISOString(), w: where, m: String((err && err.message) || err || "").slice(0, 200), v: APP_VERSION });
    localStorage.setItem("pdc-log", JSON.stringify(a.slice(0, 50)));
  } catch (e) {}
}
