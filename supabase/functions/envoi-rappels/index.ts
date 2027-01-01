// Séances poids du corps : envoie les rappels dus. Appelée toutes les 15 minutes par pg_cron (tâche « rappels-seances »),
// avec l'en-tête x-cle = secret rappels_cron du vault.
import { aEnvoyer, eclairAttend } from "./regles.ts";
import { db, envoyer, lireConfig, MESSAGES, MESSAGES_ECLAIR } from "./push.ts";

const JOURS: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
function maintenant(tz: string) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", weekday: "short", hourCycle: "h23" })
    .formatToParts(new Date()).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, jour: JOURS[p.weekday], minute: Number(p.hour) * 60 + Number(p.minute) };
}

Deno.serve(async (req) => {
  const config = await lireConfig();
  if (req.headers.get("x-cle") !== config.rappels_cron) return new Response("interdit", { status: 401 });
  const { data, error } = await db.from("rappels").select("endpoint,p256dh,auth,jours,minute,tz,actif,fait_le,envoye_le,eclair_actif,eclair_minute,eclair_pris_le,eclair_envoye_le,eclair_ignores").or("actif.eq.true,eclair_actif.eq.true");
  if (error) return new Response(error.message, { status: 500 });
  let envoyes = 0, partis = 0;
  for (const l of data ?? []) {
    const m = maintenant(l.tz);
    const quoi = aEnvoyer(l, m);
    if (!quoi) continue;
    const liste = quoi === "eclair" ? MESSAGES_ECLAIR : MESSAGES;
    const [t, c] = liste[(new Date(m.date).getTime() / 864e5) % liste.length | 0];
    // Séance du jour : l'appli ajoute une phrase si l'éclair attend aussi (sw.js)
    const r = await envoyer(l, t, c, { type: quoi, eclair: quoi === "seance" && eclairAttend(l, m) });
    if (r === "ok") {
      envoyes++;
      await db.from("rappels").update(quoi === "eclair" ? { eclair_envoye_le: m.date, eclair_ignores: l.eclair_ignores + 1 } : { envoye_le: m.date }).eq("endpoint", l.endpoint);
    }
    if (r === "parti") { partis++; await db.from("rappels").delete().eq("endpoint", l.endpoint); }
  }
  return new Response(JSON.stringify({ envoyes, partis }), { headers: { "Content-Type": "application/json" } });
});
