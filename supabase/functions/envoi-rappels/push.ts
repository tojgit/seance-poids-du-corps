// Envoi Web Push commun aux fonctions rappels et envoi-rappels (copie identique dans chaque dossier).
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";

export const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

let config: Record<string, string> | null = null;
export async function lireConfig() {
  if (config) return config;
  const { data, error } = await db.rpc("rappels_config");
  if (error) throw error;
  config = Object.fromEntries((data ?? []).map((r: { nom: string; valeur: string }) => [r.nom, r.valeur]));
  webpush.setVapidDetails("https://seances.tiroirdeshabitudes.com", config.rappels_vapid_public, config.rappels_vapid_prive);
  return config;
}

export const MESSAGES = [
  ["C'est l'heure de ta séance", "Ta séance du jour t'attend. Quelques minutes et c'est fait."],
  ["On s'y met ?", "Ta séance du jour est prête. Lance-la quand tu veux."],
  ["Petit rappel", "Tu avais prévu une séance aujourd'hui. Un tour et tu verras."],
  ["Ton tapis t'attend", "Une séance aujourd'hui, et ta semaine est sur les rails."],
];
// Éclair du jour (js/eclair.js)
export const MESSAGES_ECLAIR = [
  ["Ton éclair du jour t'attend", "Une seconde pour le charger, et ta série continue."],
  ["Un éclair à prendre", "Garde le doigt dessus : tes watts montent, et ta série aussi."],
  ["Pense à ton éclair", "Il est encore éteint aujourd'hui. Une seconde suffit."],
];

type Ligne = { endpoint: string; p256dh: string; auth: string };
// Renvoie "ok", "parti" (abonnement expiré, à supprimer) ou "erreur"
export async function envoyer(l: Ligne, titre: string, corps: string, plus: Record<string, unknown> = {}) {
  await lireConfig();
  try {
    await webpush.sendNotification({ endpoint: l.endpoint, keys: { p256dh: l.p256dh, auth: l.auth } },
      JSON.stringify({ titre, corps, ...plus }), { TTL: 3600, urgency: "normal" });
    return "ok";
  } catch (e) {
    const code = (e as { statusCode?: number }).statusCode;
    if (code === 404 || code === 410) return "parti";
    console.error("push", code, String((e as Error).message ?? e));
    return "erreur";
  }
}
