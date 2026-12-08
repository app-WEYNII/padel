# MonPadel — coach & raquette

PWA de padel en vanilla JS, sans framework ni serveur, publiée sur GitHub Pages : https://app-weynii.github.io/padel/

Elle réunit l'ancienne MonPadel (séances payées, amortissement de la raquette) et Padel Coach (coaching, exercices, générateur de séances, progression), avec en plus le suivi d'un abonnement au club.

## Fichiers

- `index.html` : l'interface (écrans, lecteur de séance, styles).
- `data.js` : tout le contenu (53 exercices, 6 programmes, 9 diagnostics, questionnaire, glossaire). On l'enrichit sans toucher au code.
- `engine.js` : le moteur de règles, pur et testable : scores, priorités, générateur de séances, progression, programmes, tendances, coach, et aussi séances payées, raquette, abonnement et reprise des données de l'ancienne MonPadel.
- `sw.js`, `manifest.json`, `icon-192.png`, `icon-512.png` : installation et hors-ligne.
- `sync.js` : synchro entre appareils avec Supabase (module générique, copie de référence pour les autres apps).
- `tests/engine.test.js` : tests du moteur (`node tests/engine.test.js`).
- `tests/sync.test.js` : tests de la synchro avec un faux serveur, deux appareils simulés (`node tests/sync.test.js`).

## Mise à jour

Pousser sur `main` suffit : le service worker sert le réseau d'abord, donc une nouvelle version arrive à la prochaine ouverture de l'app. **Pas besoin de changer `VERSION` dans `sw.js`** : on ne la change que pour purger un ancien cache.

## Données

Tout est stocké sur l'appareil (localStorage), dans la clé `padelcoach.v1`, via le module `Store` d'`index.html`. Exporte régulièrement tes données (menu ☰ → Sauvegarde) : vider le navigateur les efface.

- `S.sessions` : séances d'entraînement ; `S.matchs` : matchs notés.
- `S.jeu.seances` : séances payées au club (`mode` `seance` avec un prix, ou `abonnement`).
- `S.jeu.abonnements` : périodes d'abonnement. Le coût d'une séance d'abonnement n'est jamais stocké : il est recalculé (prix mensuel ÷ séances du cycle).
- `S.migrations.monpadel` : trace de la reprise des données de l'ancienne MonPadel.

### Synchro entre appareils (optionnelle)

Menu ☰ → Synchro : connexion par code à 6 chiffres reçu par e-mail (comptes créés à la main dans Supabase, inscription désactivée). Sans compte, rien ne change : le SDK Supabase n'est pas chargé et aucun serveur n'est contacté.

- Le localStorage reste la source principale ; chaque élément (séance, match, abonnement, réglage…) est une ligne de la table commune `app_records` du projet Supabase `weynii-backups`, avec `app = 'padel'`.
- La plus récente gagne, élément par élément (`updated_at`), vérifié par le serveur dans `sync_push`. Les suppressions passent par `deleted = true`.
- Modifs hors ligne : file d'attente locale (`monpadel-sync-file`), envoyée au retour du réseau. Récupération au lancement, au retour dans l'app et au retour du réseau.
- Première connexion : copie de secours `monpadel-secours-sync-AAAA-MM-JJ-HHMM`, puis fusion par élément (le cloud gagne si un élément diffère).
- `S.migrations` n'est jamais synchronisé. La session est commune à toutes les apps du domaine (clé `weynii-auth`).
- Import d'un fichier : fusion par défaut (ajoute et met à jour) ; « Remplacer partout » demande une confirmation.

### Reprise de l'ancienne MonPadel

Au premier lancement, les clés `monpadel_sessions` et `monpadel_config` sont converties dans `S.jeu`, après une copie de secours brute (`monpadel-secours-AAAA-MM-JJ`). Ces anciennes clés ne sont jamais modifiées ni supprimées. Une entrée illisible n'est pas jetée : elle apparaît dans « À vérifier ». L'import accepte aussi les anciens fichiers `monpadel-backup-*.json`.

## Règles principales (engine.js)

- Priorité d'une compétence = (10 − score) + objectif (+3) + causes de points perdus (questionnaire +1,5 ; matchs : +1 par occurrence, plafonné à 4) + diagnostic récent (+2) + programme en cours (+3). En dessous du niveau 4, la víbora et le smash comptent moitié.
- Score estimé = 40 % questionnaire + 60 % dernier test. La confiance est faible avec le questionnaire seul, moyenne avec 1 à 2 tests, bonne à partir de 3.
- Progression d'un exercice : 2 séances à 80 % ou plus → version plus difficile ; moyenne sous 40 % → variante simplifiée. Il faut au moins 10 tentatives pour qu'une séance compte.
- Sécurité : pas de frappes hautes le lendemain d'un match, après une gêne modérée au coude, à l'épaule ou au poignet (3 jours), ou si « bras fatigué » est coché. Jour off conseillé après 6 jours d'activité d'affilée.
- Programme : on passe à la semaine suivante quand le critère est atteint, avec au moins 2 séances. Après 3 séances sans l'atteindre, l'app propose les variantes simplifiées.
- Raquette : économie = séances sans location × économie par séance ; amortie quand l'économie atteint le prix de la raquette.
- Abonnement : un cycle court du jour de début à la veille du même jour le mois suivant (ramené au dernier jour des mois courts) ; chaque cycle commencé est payé en entier. Coût d'une séance d'abonnement = prix mensuel ÷ séances d'abonnement du cycle. Au-delà des séances incluses, la séance est hors forfait et payée à son prix.
