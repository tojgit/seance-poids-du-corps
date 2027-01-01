# Supabase

Le projet est partagé avec les autres applis du Tiroir des Habitudes ; seules les tables de Séances sont décrites ici.

| Table | Contenu | Qui y accède |
| --- | --- | --- |
| `profiles` | Réglages, programme, trophées, objectif et éclair du jour (registre des gains et des objets) d'un compte (une ligne par compte) | Le compte lui-même |
| `seances` | Historique (une ligne par séance) | Le compte lui-même |
| `rappels` | Abonnement aux notifications, jours et heure, rappel de l'éclair du jour (une ligne par appareil, sans lien avec un compte) | Les fonctions serveur seulement |

- `schema-compte.sql` : tables `profiles` et `seances`, règles d'accès et suppression du compte.

## E-mails de connexion

`emails/connexion.html` est à coller dans les deux modèles « Magic link or OTP » (comptes existants) et « Confirm sign up » (nouveaux comptes) du tableau de bord, Authentication > Emails. Objet : « Ta connexion au Tiroir des Habitudes ».

Le modèle est partagé avec Fléchettes, Score de jeux et C’était quand ? : il choisit le nom et le logo d'après l'adresse de retour ; les quatre applis ont un champ pour recopier le code. L'aperçu du tableau de bord n'exécute pas les parties entre accolades ; elles sont remplacées à l'envoi.

## Rappels de séance

- `migrations/` : SQL appliqué sur le projet (table `rappels`, fonction `rappels_config`, tâche pg_cron `rappels-seances`).
- `functions/rappels` : appelée par l'appli (enregistrer, supprimer, fait, eclair, essai). Déployée sans vérification JWT (la clé publishable n'est pas un JWT) ; elle valide elle-même les entrées.
- `functions/envoi-rappels` : appelée toutes les 15 min par pg_cron avec l'en-tête `x-cle` (secret `rappels_cron` du vault). `regles.ts` décide quoi envoyer : une notification par jour au plus, séance ou éclair.
- `push.ts` est copié à l'identique dans les deux dossiers (une fonction = un dossier au déploiement).
- Les clés VAPID sont dans le vault Supabase. La clé publique est aussi dans `js/rappels.js` (RAP_VAPID) : si on change de clés, il faut mettre à jour les deux, et les abonnements existants sont à refaire.
