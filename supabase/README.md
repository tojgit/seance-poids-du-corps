# Supabase — rappels de séance

- `migrations/` : SQL appliqué sur le projet (table `rappels`, fonction `rappels_config`, tâche pg_cron `rappels-seances`).
- `functions/rappels` : appelée par l'appli (enregistrer, supprimer, fait, essai). Déployée sans vérification JWT (la clé publishable n'est pas un JWT) ; elle valide elle-même les entrées.
- `functions/envoi-rappels` : appelée toutes les 15 min par pg_cron avec l'en-tête `x-cle` (secret `rappels_cron` du vault).
- `push.ts` est copié à l'identique dans les deux dossiers (une fonction = un dossier au déploiement).
- Les clés VAPID sont dans le vault Supabase. La clé publique est aussi dans `js/rappels.js` (RAP_VAPID) : si on change de clés, il faut mettre à jour les deux, et les abonnements existants sont à refaire.
