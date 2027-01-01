// Ce qu'il faut envoyer à un appareil, maintenant : "seance", "eclair" ou rien. Une notification par jour au plus.
// Fichier à part, sans dépendance : il est vérifié par tests/rappel-eclair.spec.js.
export type Moment = { date: string; jour: number; minute: number };
export type Reglage = {
  actif: boolean; jours: number[]; minute: number; fait_le: string | null; envoye_le: string | null;
  eclair_actif: boolean; eclair_minute: number; eclair_pris_le: string | null; eclair_envoye_le: string | null; eclair_ignores: number;
};
// Au-delà, on n'insiste pas : les rappels d'éclair reprennent au prochain éclair pris
export const IGNORES_MAX = 5;
// Fenêtre de 15 minutes après l'heure choisie (la tâche passe toutes les 15 minutes)
const cEstLHeure = (m: Moment, minute: number) => m.minute >= minute && m.minute - minute < 15;
export const eclairAttend = (l: Reglage, m: Moment) => l.eclair_actif && l.eclair_pris_le !== m.date;

export function aEnvoyer(l: Reglage, m: Moment): "seance" | "eclair" | null {
  if (l.envoye_le === m.date || l.eclair_envoye_le === m.date) return null;
  const seancePrevue = l.actif && l.jours.includes(m.jour) && l.fait_le !== m.date;
  if (seancePrevue && cEstLHeure(m, l.minute)) return "seance";
  // Séance encore à venir aujourd'hui : son rappel parlera aussi de l'éclair
  if (seancePrevue && l.minute > m.minute) return null;
  return eclairAttend(l, m) && l.eclair_ignores < IGNORES_MAX && cEstLHeure(m, l.eclair_minute) ? "eclair" : null;
}
