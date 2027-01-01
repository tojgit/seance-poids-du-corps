// Historique et bilans — découpé depuis index.html (ordre de chargement : voir index.html)
let pendingSess = null;
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now() + "-" + Math.random().toString(16).slice(2));
const esc = t => String(t).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
function histAll() {
  try {
    return JSON.parse(localStorage.getItem("pdc-hist") || "[]");
  } catch (e) {
    logErr("stockage", e);
    return [];
  }
}
function histLocal() {
  return histAll().filter(e => !e.deleted);
}
const stamp = e => e.updated_at || e.date || "";
// Identifiants de séances connus du serveur : une séance qui a disparu du serveur a été supprimée ailleurs
function syncedIds() {
  try {
    return new Set(JSON.parse(localStorage.getItem("pdc-synced") || "[]"));
  } catch (e) {
    logErr("stockage", e);
    return new Set();
  }
}
function markSynced(ids) {
  try {
    const s = syncedIds();
    ids.forEach(i => s.add(i));
    localStorage.setItem("pdc-synced", JSON.stringify([...s].slice(-20000)));
  } catch (e) {
    logErr("stockage", e);
  }
}
// Tout l'historique est gardé (plus de limite à 500 séances : une séance fait ~300 octets)
function saveHistLocal(a) {
  try {
    localStorage.setItem("pdc-hist", JSON.stringify(a));
  } catch (e) {
    logErr("stockage", e);
  }
}
// Lit TOUTES les séances du compte, page par page : le serveur ne renvoie qu'un nombre limité de lignes
// par requête (1000 par défaut). Une page en erreur fait échouer toute la lecture, pour ne jamais
// prendre pour supprimée une séance simplement non lue.
const PAGE_SEANCES = 1000;
async function lireSeancesCompte(c) {
  const tout = [];
  for (let de = 0; ; de += PAGE_SEANCES) {
    const { data, error } = await c
      .from("seances")
      .select("id,data")
      .eq("user_id", sbUser.id)
      .order("created_at", { ascending: false })
      .order("id", { ascending: true })
      .range(de, de + PAGE_SEANCES - 1);
    if (error) throw error;
    const page = data || [];
    tout.push(...page);
    if (page.length < PAGE_SEANCES) return tout;
  }
}
async function cloudUpsertSession(e) {
  if (!sbUser) return false;
  try {
    const c = await getSB();
    const { error } = await c.from("seances").upsert({ id: e.id, user_id: sbUser.id, data: e }, { onConflict: "id" });
    if (error) throw error;
    markSynced([e.id]);
    return true;
  } catch (err) {
    logErr("séances", err);
    return false;
  }
}
function cloudAddSession(e) {
  return cloudUpsertSession(e);
}
async function syncHist() {
  if (!sbUser) return;
  try {
    const c = await getSB();
    const data = await lireSeancesCompte(c);
    const remote = new Map(data.map(r => [r.id, r.data]));
    const known = syncedIds();
    // Séance connue du serveur mais absente : supprimée par une autre version ou un autre appareil
    const gone = new Set([...known].filter(id => !remote.has(id)));
    // Fusion par identifiant : la version la plus récente (updated_at) gagne ; pas de doublon possible
    const map = new Map(
      histAll()
        .filter(e => !gone.has(e.id))
        .map(e => [e.id, e]),
    );
    remote.forEach((v, k) => {
      const l = map.get(k);
      if (!l || stamp(v) > stamp(l)) map.set(k, v);
    });
    const merged = [...map.values()].sort((x, y) => stamp(y).localeCompare(stamp(x)));
    saveHistLocal(merged);
    // Envoi : séances locales jamais connues du serveur, ou plus récentes que la version distante
    const toPush = merged.filter(e => {
      const r = remote.get(e.id);
      return r ? stamp(e) > stamp(r) : !known.has(e.id);
    });
    markSynced([...remote.keys()]);
    if (toPush.length) {
      const { error: e2 } = await c.from("seances").upsert(
        toPush.map(e => ({ id: e.id, user_id: sbUser.id, data: e })),
        { onConflict: "id" },
      );
      if (e2) throw e2;
      markSynced(toPush.map(e => e.id));
    }
    if (!$("vHist").classList.contains("hidden")) renderHist();
  } catch (err) {
    logErr("séances", err);
  }
}
function bilanReset() {
  $("gNote").value = "";
  curseursReset();
  $("bilan").classList.remove("hidden");
  $("bilanOk").classList.add("hidden");
  $("doneBox").classList.remove("bilanFait");
}
let derniereSeance = null;
$("partageFin").onclick = () => {
  if (derniereSeance) partagerSeance(derniereSeance);
};
$("bilanSave").onclick = () => {
  if (!pendingSess) return;
  const e = {
    id: uid(),
    date: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    theme: pendingSess.theme,
    level: pendingSess.level,
    dur: pendingSess.dur,
    ex: pendingSess.ex,
    keys: pendingSess.keys,
    effort: +$("gEff").value,
    energie: +$("gEne").value,
    gene: +$("gGene").value,
    note: $("gNote").value.trim().slice(0, 500),
  };
  tropheesMaj();
  const avant = histLocal()
    .map(x => x.date || "")
    .sort()
    .pop();
  const arr = histAll();
  arr.unshift(e);
  saveHistLocal(arr);
  cloudAddSession(e);
  if (cur && cur.prog) progRessenti(e.effort, e.gene);
  pendingSess = null;
  derniereSeance = e;
  $("partageFin").classList.remove("hidden");
  const gain = eclSeance(avant);
  tropheesFin(tropheesMaj(), true);
  $("bilan").classList.add("hidden");
  $("bilanOk").classList.remove("hidden");
  $("doneBox").classList.add("bilanFait");
  bouVictoire(gain);
};
$("bilanSkip").onclick = () => {
  tropheesFin([], false);
  pendingSess = null;
  derniereSeance = null;
  $("partageFin").classList.add("hidden");
  $("bilan").classList.add("hidden");
  $("bilanOk").classList.remove("hidden");
  $("finVic").classList.add("hidden");
  $("doneBox").classList.add("bilanFait");
};
$("histBack").onclick = () => show("choose");
function openHist() {
  pageEntiere("vHist", "hist");
  histVues = HIST_PAGE;
  renderHist();
  window.scrollTo(0, 0);
}
function redoSession(e) {
  const keys = (e.keys || (e.ex || []).map(n => Object.keys(EX).find(k => EX[k].name === n))).filter(k => k && EX[k]);
  if (!keys.length) return;
  siSeanceLibre(() => {
    if (THEMES[e.theme]) theme = e.theme;
    if (LEVELS[e.level]) level = e.level;
    pending = tirageDe(theme);
    launch({ ...draw(theme, eq, recent), circuit: keys, warn: false });
    show("timer");
  });
}
async function deleteSession(id) {
  if (!confirm("Supprimer cette séance de l'historique ? Cette action est irréversible.")) return;
  // Marqueur de suppression horodaté : il se propage aux autres appareils à la synchronisation
  // Le marqueur garde toutes les données de la séance : une ancienne version peut le lire sans planter
  const orig = histAll().find(x => x.id === id) || { id };
  const tomb = { ...orig, deleted: true, updated_at: new Date().toISOString() };
  saveHistLocal(histAll().map(x => (x.id === id ? tomb : x)));
  renderHist();
  if (sbUser) {
    const ok = await cloudUpsertSession(tomb);
    if (!ok) showToast("Séance supprimée sur cet appareil. Elle sera retirée du compte à la prochaine synchronisation.");
  }
}
$("histList").onclick = ev => {
  if (ev.target.closest("[data-plus]")) {
    histVues += HIST_PAGE;
    renderHist();
    return;
  }
  const d = ev.target.closest("[data-del]");
  if (d) {
    deleteSession(d.dataset.del);
    return;
  }
  const p = ev.target.closest("[data-share]");
  if (p) {
    const e = histLocal().find(x => x.id === p.dataset.share);
    if (e) partagerSeance(e);
    return;
  }
  const b = ev.target.closest("[data-redo]");
  if (!b) return;
  const e = histLocal().find(x => x.id === b.dataset.redo);
  if (e) redoSession(e);
};
