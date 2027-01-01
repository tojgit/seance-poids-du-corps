// Séances poids du corps : enregistrer, couper ou tester un rappel de séance (appelé depuis l'appli).
// La table public.rappels n'est accessible qu'ici (service role) : l'appli n'y touche jamais directement.
import { db, envoyer, MESSAGES } from "./push.ts";

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const rep = (corps: unknown, status = 200) => new Response(JSON.stringify(corps), { status, headers: { ...CORS, "Content-Type": "application/json" } });
const fuseauOk = (tz: string) => { try { new Intl.DateTimeFormat("fr", { timeZone: tz }); return true; } catch { return false; } };
const jourOk = (j: unknown) => typeof j === "string" && /^\d{4}-\d{2}-\d{2}$/.test(j) && !isNaN(Date.parse(j));

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method !== "POST") return rep({ erreur: "POST attendu" }, 405);
  let b: any;
  try { b = await req.json(); } catch { return rep({ erreur: "JSON invalide" }, 400); }
  const sub = b?.sub, endpoint = String(sub?.endpoint ?? b?.endpoint ?? "");
  if (!/^https:\/\/[^\s]{10,1100}$/.test(endpoint)) return rep({ erreur: "abonnement invalide" }, 400);

  if (b.action === "enregistrer") {
    const jours = Array.isArray(b.jours) ? [...new Set(b.jours.map(Number))].filter((d) => Number.isInteger(d) && d >= 0 && d <= 6) : [];
    const minute = Number(b.minute), tz = String(b.tz || "Europe/Paris");
    const p256dh = String(sub?.keys?.p256dh ?? ""), auth = String(sub?.keys?.auth ?? "");
    if (!Number.isInteger(minute) || minute < 0 || minute > 1439 || !fuseauOk(tz) || !p256dh || !auth || p256dh.length > 200 || auth.length > 100)
      return rep({ erreur: "réglage invalide" }, 400);
    // Éclair du jour (1.48.0) : absent des anciennes versions de l'appli, son réglage reste alors tel quel
    const eclair: Record<string, unknown> = {};
    if (b.eclair && typeof b.eclair === "object") {
      const em = Number(b.eclair.minute);
      if (!Number.isInteger(em) || em < 0 || em > 1439) return rep({ erreur: "réglage invalide" }, 400);
      Object.assign(eclair, { eclair_actif: b.eclair.actif === true, eclair_minute: em, eclair_ignores: 0 });
      if (jourOk(b.eclair.pris)) eclair.eclair_pris_le = b.eclair.pris;
    }
    const { error } = await db.from("rappels").upsert({ endpoint, p256dh, auth, jours, minute, tz, actif: b.actif !== false, maj_le: new Date().toISOString(), ...eclair });
    return error ? rep({ erreur: error.message }, 500) : rep({ ok: true });
  }
  if (b.action === "supprimer") {
    const { error } = await db.from("rappels").delete().eq("endpoint", endpoint);
    return error ? rep({ erreur: error.message }, 500) : rep({ ok: true });
  }
  // Séance faite, ou éclair pris : pas de rappel ce jour-là
  if (b.action === "fait" || b.action === "eclair") {
    if (!jourOk(b.jour)) return rep({ erreur: "jour invalide" }, 400);
    const { error } = await db.from("rappels").update(b.action === "fait" ? { fait_le: b.jour } : { eclair_pris_le: b.jour, eclair_ignores: 0 }).eq("endpoint", endpoint);
    return error ? rep({ erreur: error.message }, 500) : rep({ ok: true });
  }
  if (b.action === "essai") {
    // Seulement vers un abonnement déjà enregistré : le rappel d'essai part du serveur, comme un vrai
    const { data } = await db.from("rappels").select("endpoint,p256dh,auth").eq("endpoint", endpoint).maybeSingle();
    if (!data) return rep({ erreur: "abonnement inconnu" }, 404);
    const [t, c] = MESSAGES[Math.floor(Math.random() * MESSAGES.length)];
    const r = await envoyer(data, t, c);
    if (r === "parti") await db.from("rappels").delete().eq("endpoint", endpoint);
    return rep({ ok: r === "ok", resultat: r });
  }
  return rep({ erreur: "action inconnue" }, 400);
});
