/* Padel Coach — contenu (exercices, programmes, diagnostics, glossaire)
   Ce fichier ne contient que des données : on peut l'enrichir sans toucher au code. */
(function (root) {
'use strict';

const SKILLS = {
  cd:  { nom: 'Coup droit', court: 'CD', base: true },
  rv:  { nom: 'Revers', court: 'RV', base: true },
  vol: { nom: 'Volée', court: 'Vol', base: true },
  srv: { nom: 'Service / retour', court: 'Serv', base: true },
  lob: { nom: 'Lob', court: 'Lob', base: true },
  vit: { nom: 'Sortie de vitre', court: 'Vitre', base: true },
  ban: { nom: 'Bandeja', court: 'Band', base: false },
  vib: { nom: 'Víbora', court: 'Víb', base: false },
  sma: { nom: 'Smash', court: 'Smash', base: false },
  dep: { nom: 'Déplacements', court: 'Dépl', base: true },
  pos: { nom: 'Placement / tactique', court: 'Tact', base: true },
  reg: { nom: 'Régularité', court: 'Rég', base: true }
};

const ENVS = {
  mur:        { nom: 'Mur', icone: '🧱', participants: 1 },
  domicile:   { nom: 'À la maison (sans mur)', icone: '🏠', participants: 1 },
  terrain:    { nom: 'Terrain, seul', icone: '🎾', participants: 1 },
  partenaire: { nom: 'Terrain, à deux', icone: '👥', participants: 2 },
  quatre:     { nom: 'Terrain, à quatre', icone: '👥👥', participants: 4 }
};

/* Ce que chaque environnement permet d'utiliser (un terrain a des vitres = un mur). */
const ENV_COMPAT = {
  mur: ['mur', 'domicile'],
  domicile: ['domicile'],
  terrain: ['terrain', 'mur', 'domicile'],
  partenaire: ['partenaire', 'terrain', 'mur', 'domicile'],
  quatre: ['quatre', 'partenaire', 'domicile']
};

const MATERIEL = {
  balles: 'Plusieurs balles (6 ou plus)',
  cible: 'Scotch ou cônes pour les cibles',
  elastique: 'Élastique de renforcement'
};

const NOTE_MUR = "Le mur renvoie la balle plus vite et plus droit qu'un adversaire : c'est un travail de geste et de précision, pas une situation de match.";
const NOTE_AUTOLANCER = "Une balle que tu te lances toi-même est plus facile qu'un lob adverse : réussir ici ne veut pas dire réussir en match.";

/* type : echauffement | technique | application | physique | test | retour_calme
   mesure : taux (réussites / tentatives) | serie (meilleure série) | chrono (secondes) | temps (durée seule)
   haut : true = frappes au-dessus de la tête (chargent épaule et coude) */
const EXERCISES = [
  // ───────── MUR ─────────
  { id: 'M01', nom: 'Échauffement balle au mur', comp: ['cd', 'rv'], type: 'echauffement', niveau: [1, 10], duree: 3,
    env: ['mur'], part: 1, mat: [], haut: false, intensite: 1, mesure: 'temps',
    objectif: 'Monter en température le bras et les jambes, trouver le rythme.',
    etapes: ['Place-toi à 4 m du mur.', 'Échange doucement en coup droit avec un rebond au sol.', 'Après 1 min, passe au revers, puis alterne.', 'Garde des petits pas entre chaque frappe.'],
    erreurs: ['Frapper fort dès le début.', 'Rester planté les pieds à plat.'],
    corrections: ['Vitesse 4/10 maximum.', 'Rebondis sur l\'avant des pieds entre les frappes.'],
    securite: 'Commence lentement : les tendons du coude chauffent moins vite que les muscles.',
    critere: null, progression: 'Ajoute des volées douces la dernière minute.', simplifiee: 'Attrape la balle à la main une fois sur deux.',
    note: NOTE_MUR, schema: { t: 'mur', d: 4, cibles: [], traj: 'rebond' } },

  { id: 'M02', nom: 'Volées réflexes en coup droit', comp: ['vol'], type: 'technique', niveau: [1, 7], duree: 3,
    env: ['mur'], part: 1, mat: [], haut: false, intensite: 2, mesure: 'serie',
    objectif: 'Un geste de volée court et un poignet ferme.',
    etapes: ['Place-toi à 2-3 m du mur.', 'Frappe la balle en volée, sans rebond, côté coup droit uniquement.', 'Raquette devant toi, tête de raquette au-dessus du poignet.', 'Compte ta meilleure série sans faute.'],
    erreurs: ['Geste trop ample, comme un coup de fond.', 'Poignet qui casse à l\'impact.', 'Frapper la balle à côté du corps.'],
    corrections: ['Pense « bloquer » plutôt que « frapper ».', 'Serre légèrement le manche au moment de l\'impact.', 'Va chercher la balle devant toi avec un petit pas.'],
    securite: 'Garde une prise souple entre les frappes pour ne pas crisper l\'avant-bras.',
    critere: { mesure: 'serie', seuil: 20, texte: '20 volées de suite sans faute' },
    progression: 'Recule à 4 m ou accélère la balle.', simplifiee: 'Autorise un rebond une fois sur deux.',
    note: NOTE_MUR, schema: { t: 'mur', d: 2.5, cibles: [1.2], traj: 'volee' } },

  { id: 'M03', nom: 'Volées alternées coup droit / revers', comp: ['vol'], type: 'technique', niveau: [2, 9], duree: 4,
    env: ['mur'], part: 1, mat: [], haut: false, intensite: 2, mesure: 'serie',
    objectif: 'Changer de côté vite, avec la même prise continentale.',
    etapes: ['Place-toi à 2-3 m du mur.', 'Alterne une volée en coup droit, une en revers, sans rebond.', 'Ramène la raquette devant la poitrine entre chaque volée.', 'Compte ta meilleure série.'],
    erreurs: ['Changer de prise entre coup droit et revers.', 'Raquette qui retombe le long du corps.'],
    corrections: ['Garde la prise continentale (prise « marteau ») des deux côtés.', 'Position d\'attente : raquette haute, au centre.'],
    securite: 'Si l\'avant-bras brûle, fais une pause de 30 s.',
    critere: { mesure: 'serie', seuil: 20, texte: '20 volées alternées de suite' },
    progression: 'Rapproche-toi à 2 m : tout va plus vite.', simplifiee: 'Fais deux volées du même côté avant de changer.',
    note: NOTE_MUR, schema: { t: 'mur', d: 2.5, cibles: [1.2], traj: 'volee' } },

  { id: 'M04', nom: 'Volées basses sur cible', comp: ['vol', 'pos'], type: 'application', niveau: [3, 10], duree: 4,
    env: ['mur'], part: 1, mat: ['cible'], haut: false, intensite: 2, mesure: 'taux',
    objectif: 'Envoyer la volée dans les pieds : c\'est la volée qui finit les points.',
    etapes: ['Colle un scotch sur le mur à environ 50 cm du sol.', 'Place-toi à 2-3 m.', 'Envoie la balle au mur, puis reprends-la en volée, sans rebond, en visant le scotch.', 'La balle revient basse : plie les jambes pour la reprendre.', 'Compte les touches de cible sur 20 volées.'],
    erreurs: ['Baisser la raquette au lieu de plier les jambes.', 'Volée qui part vers le haut.'],
    corrections: ['Descends avec les genoux, garde la tête de raquette haute.', 'Tamis légèrement ouvert, geste de haut en bas.'],
    securite: 'Dos droit quand tu plies : ce sont les cuisses qui travaillent.',
    critere: { mesure: 'taux', tentatives: 20, seuil: 0.5, texte: '10 touches de cible sur 20' },
    progression: 'Enchaîne plusieurs volées basses sans volée haute entre elles.', simplifiee: 'Alterne une volée haute pour te replacer et une volée basse sur la cible, ou laisse un rebond.',
    note: NOTE_MUR, schema: { t: 'mur', d: 2.5, cibles: [0.5], traj: 'volee' } },

  { id: 'M05', nom: 'Échange en coup droit avec rebond', comp: ['reg', 'cd'], type: 'technique', niveau: [1, 8], duree: 4,
    env: ['mur'], part: 1, mat: [], haut: false, intensite: 2, mesure: 'serie',
    objectif: 'Tenir l\'échange sans faute directe, à vitesse moyenne.',
    etapes: ['Place-toi à 4-5 m du mur.', 'Coup droit après un rebond au sol, vitesse moyenne.', 'Vise toujours la même hauteur sur le mur (environ 1 m).', 'Compte ta meilleure série.'],
    erreurs: ['Accélérer dès que ça va bien.', 'Frapper en retard, balle derrière toi.'],
    corrections: ['Garde la même vitesse toute la série : la régularité d\'abord.', 'Prépare la raquette dès que la balle quitte le mur.'],
    securite: 'Pause dès que le geste se dégrade avec la fatigue.',
    critere: { mesure: 'serie', seuil: 30, texte: '30 coups droits de suite' },
    progression: 'Vise une cible de 50 cm de large.', simplifiee: 'Rapproche-toi à 3 m et frappe plus doucement.',
    note: NOTE_MUR, schema: { t: 'mur', d: 4.5, cibles: [1], traj: 'rebond' } },

  { id: 'M06', nom: 'Échange en revers avec rebond', comp: ['reg', 'rv'], type: 'technique', niveau: [1, 8], duree: 4,
    env: ['mur'], part: 1, mat: [], haut: false, intensite: 2, mesure: 'serie',
    objectif: 'Un revers fiable qui ne craque pas dans l\'échange.',
    etapes: ['Place-toi à 4-5 m du mur.', 'Revers après un rebond, vitesse moyenne.', 'Épaule tournée vers le mur avant de frapper.', 'Compte ta meilleure série.'],
    erreurs: ['Frapper de face, sans tourner les épaules.', 'Coude qui mène le geste.'],
    corrections: ['Tourne les épaules pendant que la balle vient vers toi.', 'Frappe devant le pied avant, bras qui s\'allonge vers la cible.'],
    securite: 'Le coude qui mène est la première cause de douleur au coude : corrige-le tôt.',
    critere: { mesure: 'serie', seuil: 25, texte: '25 revers de suite' },
    progression: 'Vise une cible de 50 cm de large.', simplifiee: 'Rapproche-toi à 3 m et frappe plus doucement.',
    note: NOTE_MUR, schema: { t: 'mur', d: 4.5, cibles: [1], traj: 'rebond' } },

  { id: 'M07', nom: 'Alternance coup droit / revers', comp: ['reg', 'cd', 'rv', 'dep'], type: 'application', niveau: [2, 10], duree: 4,
    env: ['mur'], part: 1, mat: [], haut: false, intensite: 2, mesure: 'serie',
    objectif: 'Régularité avec déplacement entre les deux côtés.',
    etapes: ['Place-toi à 4-5 m du mur.', 'Frappe en diagonale pour que la balle revienne de l\'autre côté.', 'Alterne coup droit et revers, avec des pas chassés.', 'Compte ta meilleure série.'],
    erreurs: ['Courir de face au lieu de pas chassés.', 'Frapper en déséquilibre.'],
    corrections: ['Pas chassés, épaules déjà tournées.', 'Arrête-toi (appui stable) avant de frapper.'],
    securite: 'Surface non glissante uniquement.',
    critere: { mesure: 'serie', seuil: 20, texte: '20 frappes alternées de suite' },
    progression: 'Ajoute une volée toutes les 5 frappes.', simplifiee: 'Deux frappes du même côté avant de changer.',
    note: NOTE_MUR, schema: { t: 'mur', d: 4.5, cibles: [1], traj: 'rebond' } },

  { id: 'M08', nom: 'Coup droit sur cible', comp: ['cd'], type: 'application', niveau: [2, 10], duree: 4,
    env: ['mur'], part: 1, mat: ['cible'], haut: false, intensite: 2, mesure: 'taux',
    objectif: 'Diriger le coup droit, pas seulement le remettre.',
    etapes: ['Colle un carré de scotch de 50 cm de côté à 1 m de haut.', 'Place-toi à 4-5 m.', 'Coup droit après rebond, vise le carré.', 'Compte les touches sur 20 frappes.'],
    erreurs: ['Viser en regardant la cible au moment de frapper.', 'Frapper trop fort pour « assurer ».'],
    corrections: ['Regarde la balle jusqu\'à l\'impact.', 'Vitesse moyenne : la précision vient d\'abord.'],
    securite: 'Aucune particulière.',
    critere: { mesure: 'taux', tentatives: 20, seuil: 0.6, texte: '12 touches sur 20' },
    progression: 'Réduis le carré à 30 cm.', simplifiee: 'Agrandis le carré ou rapproche-toi.',
    note: NOTE_MUR, schema: { t: 'mur', d: 4.5, cibles: [1], traj: 'rebond' } },

  { id: 'M09', nom: 'Revers sur cible', comp: ['rv'], type: 'application', niveau: [2, 10], duree: 4,
    env: ['mur'], part: 1, mat: ['cible'], haut: false, intensite: 2, mesure: 'taux',
    objectif: 'Diriger le revers avec un geste stable.',
    etapes: ['Carré de scotch de 50 cm à 1 m de haut.', 'Place-toi à 4-5 m.', 'Revers après rebond, vise le carré.', 'Compte les touches sur 20 frappes.'],
    erreurs: ['Ouvrir les épaules trop tôt.', 'Geste qui s\'arrête à l\'impact.'],
    corrections: ['Garde les épaules de profil jusqu\'à l\'impact.', 'Accompagne vers la cible.'],
    securite: 'Aucune particulière.',
    critere: { mesure: 'taux', tentatives: 20, seuil: 0.55, texte: '11 touches sur 20' },
    progression: 'Réduis le carré à 30 cm.', simplifiee: 'Agrandis le carré ou rapproche-toi.',
    note: NOTE_MUR, schema: { t: 'mur', d: 4.5, cibles: [1], traj: 'rebond' } },

  { id: 'M10', nom: 'Bandeja auto-lancée sur cible', comp: ['ban'], type: 'technique', niveau: [3, 10], duree: 4,
    env: ['mur'], part: 1, mat: ['cible'], haut: true, intensite: 2, mesure: 'taux',
    objectif: 'Geste de bandeja coupé, impact haut et devant.',
    etapes: ['Colle un scotch à 1,5 m de haut. Place-toi à 4-5 m.', 'Lance la balle haut, devant toi, au-dessus de l\'épaule de la raquette.', 'Mets-toi de profil en pas chassés, pointe la balle avec la main libre.', 'Frappe de haut en bas, tamis un peu ouvert, pour couper la balle.', 'Récupère la balle et recommence : un coup à la fois.'],
    erreurs: ['Frapper à plat et fort.', 'Laisser descendre la balle (impact trop bas).', 'Rester de face.'],
    corrections: ['Cherche l\'effet coupé, pas la vitesse.', 'Frappe au point le plus haut que tu peux atteindre, bras presque tendu.', 'Épaule libre vers le mur, main libre pointée vers la balle.'],
    securite: 'Frappes hautes : 20 maximum par série, stop si l\'épaule tire.',
    critere: { mesure: 'taux', tentatives: 20, seuil: 0.5, texte: '10 touches sur 20' },
    progression: 'Lance la balle plus loin derrière toi pour devoir reculer.', simplifiee: 'Lance plus bas et plus devant, rapproche-toi à 3 m.',
    note: NOTE_AUTOLANCER, schema: { t: 'mur', d: 4.5, cibles: [1.5], traj: 'haut' } },

  { id: 'M11', nom: 'Víbora auto-lancée sur cible', comp: ['vib'], type: 'technique', niveau: [4, 10], duree: 4,
    env: ['mur'], part: 1, mat: ['cible'], haut: true, intensite: 2, mesure: 'taux',
    objectif: 'Frapper le côté de la balle pour un effet latéral coupé.',
    etapes: ['Scotch à 1,5 m. Place-toi à 4-5 m.', 'Lance haut, de profil, main libre pointée.', 'Frappe le côté extérieur de la balle (pour un droitier, l\'extérieur droit), plus vite que la bandeja.', 'Fin du geste vers le côté opposé du corps.', 'Un coup à la fois, récupère la balle.'],
    erreurs: ['Frapper derrière la balle (ça devient une bandeja ou un smash).', 'Impact trop bas, la balle part dans le filet.'],
    corrections: ['Imagine que tu « brosses » le côté de la balle.', 'Impact haut et devant l\'épaule.'],
    securite: 'Geste rapide : échauffe-toi bien l\'épaule avant, 20 frappes maximum.',
    critere: { mesure: 'taux', tentatives: 20, seuil: 0.45, texte: '9 touches sur 20' },
    progression: 'Vise une cible plus basse (1 m) pour une víbora plus agressive.', simplifiee: 'Fais d\'abord le geste lentement, comme une bandeja avec un peu d\'effet.',
    note: NOTE_AUTOLANCER, schema: { t: 'mur', d: 4.5, cibles: [1.5], traj: 'haut' } },

  { id: 'M12', nom: 'Attrape au point haut (préparation smash)', comp: ['sma', 'ban'], type: 'technique', niveau: [1, 10], duree: 3,
    env: ['mur', 'domicile'], part: 1, mat: [], haut: false, intensite: 1, mesure: 'taux',
    objectif: 'Trouver le bon point d\'impact : haut et devant. Corrige les smashs dans le filet.',
    etapes: ['Lance la balle haut devant toi.', 'Mets-toi de profil en pas chassés, main libre pointée vers la balle.', 'Attrape la balle avec la main de la raquette au point le plus haut, devant toi.', 'Compte les attrapes réussies au bon endroit sur 20.'],
    erreurs: ['Attraper la balle au-dessus ou derrière la tête.', 'Rester de face.'],
    corrections: ['La balle doit être devant ton front, bras tendu.', 'Pieds de profil, épaule libre vers l\'avant.'],
    securite: 'Aucune particulière : pas de frappe.',
    critere: { mesure: 'taux', tentatives: 20, seuil: 0.8, texte: '16 attrapes bien placées sur 20' },
    progression: 'Lance plus haut ou plus en arrière pour devoir te déplacer.', simplifiee: 'Lance moins haut.',
    note: null, schema: { t: 'mur', d: 3, cibles: [], traj: 'haut' } },

  { id: 'M13', nom: 'Smash contrôlé au mur', comp: ['sma'], type: 'application', niveau: [3, 10], duree: 3,
    env: ['mur'], part: 1, mat: [], haut: true, intensite: 3, mesure: 'taux',
    objectif: 'Frapper vers le bas avec le bon point d\'impact, sans chercher à tout casser.',
    etapes: ['Place-toi à 3 m du mur.', 'Lance haut devant toi.', 'Smash vers le sol à 1 m du mur : la balle rebondit puis tape le mur.', 'Rattrape ou laisse rebondir, puis recommence.', 'Réussite = rebond au sol avant le mur, sous contrôle.'],
    erreurs: ['Laisser descendre la balle.', 'Frapper à 100 %.'],
    corrections: ['Impact au point le plus haut, devant.', 'Puissance 6/10 : on travaille la trajectoire.'],
    securite: 'Frappes hautes et rapides : 15 maximum, stop si douleur au coude ou à l\'épaule.',
    critere: { mesure: 'taux', tentatives: 15, seuil: 0.6, texte: '9 smashs contrôlés sur 15' },
    progression: 'Ajoute de l\'effet lifté.', simplifiee: 'Fais d\'abord l\'exercice M12 (attrape au point haut).',
    note: NOTE_AUTOLANCER, schema: { t: 'mur', d: 3, cibles: [], traj: 'smash' } },

  { id: 'M14', nom: 'Balle lente basse (chiquita)', comp: ['cd', 'rv', 'pos'], type: 'application', niveau: [3, 10], duree: 3,
    env: ['mur'], part: 1, mat: ['cible'], haut: false, intensite: 1, mesure: 'taux',
    objectif: 'Le toucher : une balle lente qui reste basse, pour faire baisser les adversaires au filet.',
    etapes: ['Scotch horizontal à 30-50 cm du sol.', 'Place-toi à 4 m.', 'Frappe doucement après rebond, en coupé ou à plat, pour toucher le mur juste au-dessus du scotch.', 'La balle doit toucher le mur entre 30 et 70 cm.'],
    erreurs: ['Frapper trop fort.', 'Balle qui monte.'],
    corrections: ['Geste court et lent, accompagne la balle.', 'Tamis légèrement fermé ou coupé selon ton style.'],
    securite: 'Aucune particulière.',
    critere: { mesure: 'taux', tentatives: 20, seuil: 0.5, texte: '10 balles dans la zone sur 20' },
    progression: 'Alterne coup droit et revers.', simplifiee: 'Zone plus haute (jusqu\'à 1 m).',
    note: NOTE_MUR, schema: { t: 'mur', d: 4, cibles: [0.5], traj: 'rebond' } },

  { id: 'M15', nom: 'Transition fond → volée', comp: ['pos', 'vol', 'dep'], type: 'application', niveau: [3, 10], duree: 4,
    env: ['mur'], part: 1, mat: [], haut: false, intensite: 3, mesure: 'serie',
    objectif: 'Monter au filet après un coup de fond, sans être pris entre deux.',
    etapes: ['Démarre à 5 m du mur.', 'Coup droit ou revers après rebond.', 'Avance de 2 pas et prends la balle suivante en volée.', 'Recule à 5 m en pas chassés et recommence.', 'Compte les enchaînements réussis.'],
    erreurs: ['S\'arrêter en plein milieu (zone « no man\'s land »).', 'Avancer pendant la frappe adverse.'],
    corrections: ['Fais un split-step au moment où la balle touche le mur.', 'Avance pendant que la balle voyage, arrête-toi avant de frapper.'],
    securite: 'Surface non glissante.',
    critere: { mesure: 'serie', seuil: 8, texte: '8 enchaînements de suite' },
    progression: 'Enchaîne 2 volées avant de reculer.', simplifiee: 'Fais une pause entre chaque enchaînement.',
    note: NOTE_MUR, schema: { t: 'mur', d: 5, cibles: [1], traj: 'rebond' } },

  { id: 'M16', nom: 'Lob sur cible haute', comp: ['lob'], type: 'technique', niveau: [2, 10], duree: 3,
    env: ['mur'], part: 1, mat: ['cible'], haut: false, intensite: 1, mesure: 'taux',
    objectif: 'Un geste de lob qui monte, avec la raquette qui passe sous la balle.',
    etapes: ['Il faut un mur haut d\'au moins 4 m. Scotch à 3 m.', 'Place-toi à 5 m.', 'Après rebond, frappe vers le haut, de bas en haut, tamis ouvert.', 'Compte les touches au-dessus du scotch sur 20.'],
    erreurs: ['Geste sec avec le poignet.', 'Pas assez de jambes.'],
    corrections: ['Pousse avec les jambes, bras qui accompagne vers le ciel.', 'Fin du geste raquette haute.'],
    securite: 'Attention aux fenêtres et aux voisins.',
    critere: { mesure: 'taux', tentatives: 20, seuil: 0.6, texte: '12 lobs au-dessus de la cible sur 20' },
    progression: 'Alterne coup droit et revers.', simplifiee: 'Cible à 2,5 m.',
    note: 'Au mur, on ne voit pas la profondeur du lob : à compléter par l\'exercice T06 sur terrain.', schema: { t: 'mur', d: 5, cibles: [3], traj: 'lob' } },

  // ───────── DOMICILE ─────────
  { id: 'D01', nom: 'Échauffement articulaire et dynamique', comp: ['dep'], type: 'echauffement', niveau: [1, 10], duree: 4,
    env: ['domicile'], part: 1, mat: [], haut: false, intensite: 1, mesure: 'temps',
    objectif: 'Préparer chevilles, genoux, hanches, épaules et poignets.',
    etapes: ['Rotations de chevilles, genoux et hanches : 30 s chacun.', 'Moulinets de bras avant et arrière : 30 s.', 'Rotations de poignets, raquette en main : 30 s.', 'Petits sauts sur place puis pas chassés : 1 min.'],
    erreurs: ['Le faire trop vite, sans amplitude.'],
    corrections: ['Mouvements amples et contrôlés.'],
    securite: 'Aucune douleur ne doit apparaître : si c\'est le cas, arrête.',
    critere: null, progression: '—', simplifiee: 'Réduis la partie sauts.',
    note: null, schema: null },

  { id: 'D02', nom: 'Split-step en rythme', comp: ['dep'], type: 'physique', niveau: [1, 10], duree: 3,
    env: ['domicile'], part: 1, mat: [], haut: false, intensite: 2, mesure: 'temps',
    objectif: 'Faire du split-step un réflexe à chaque frappe adverse.',
    etapes: ['Position d\'attente, raquette devant.', 'Toutes les 2 s, petit saut et réception sur l\'avant des pieds, pieds écartés.', 'Après la réception, un pas d\'élan à gauche, à droite, en avant ou en arrière.', 'Reviens au centre et recommence.'],
    erreurs: ['Sauter trop haut.', 'Atterrir sur les talons.'],
    corrections: ['Quelques centimètres suffisent.', 'Réception sur l\'avant des pieds, genoux souples.'],
    securite: 'Sur sol amortissant si possible.',
    critere: null, progression: 'Demande à quelqu\'un d\'annoncer la direction au moment du saut.', simplifiee: 'Sans le pas d\'élan.',
    note: null, schema: { t: 'pas', p: [[5, 5], [2, 5], [8, 5], [5, 2], [5, 8]], f: [[0, 1], [0, 2], [0, 3], [0, 4]] } },

  { id: 'D03', nom: 'Pas chassés et replacement', comp: ['dep', 'pos'], type: 'physique', niveau: [1, 10], duree: 3,
    env: ['domicile', 'terrain'], part: 1, mat: ['cible'], haut: false, intensite: 2, mesure: 'temps',
    objectif: 'Se déplacer de côté et revenir au centre sans croiser les pieds.',
    etapes: ['Pose 3 repères alignés à 2 m d\'écart.', 'Du centre, pas chassés jusqu\'au repère de droite, fais un geste de coup droit à vide.', 'Reviens au centre en pas chassés, puis va à gauche pour un revers à vide.', 'Enchaîne pendant 30 s, puis 30 s de repos.'],
    erreurs: ['Croiser les pieds.', 'Se redresser pendant le déplacement.'],
    corrections: ['Les pieds se rapprochent sans se toucher.', 'Reste en appuis fléchis.'],
    securite: 'Sol non glissant.',
    critere: null, progression: 'Ajoute un repère en avant et un en arrière.', simplifiee: 'Repères à 1 m.',
    note: null, schema: { t: 'pas', p: [[5, 5], [8, 5], [2, 5]], f: [[0, 1], [0, 2]] } },

  { id: 'D04', nom: 'Smash à vide avec retour au filet', comp: ['sma', 'dep', 'pos'], type: 'physique', niveau: [2, 10], duree: 3,
    env: ['domicile', 'terrain'], part: 1, mat: [], haut: false, intensite: 3, mesure: 'temps',
    objectif: 'Le réflexe de remonter au filet juste après un smash.',
    etapes: ['Départ en position de volée.', 'Split-step, recule de 3 pas en pas chassés, de profil.', 'Mime le smash, main libre pointée.', 'Remonte vite vers l\'avant et fais un split-step en position de volée.', '10 répétitions, puis repos.'],
    erreurs: ['Reculer de face en courant.', 'Rester sur place après le smash.'],
    corrections: ['Pas chassés, épaule libre vers l\'avant.', 'Dès la fin du geste, premier pas vers l\'avant.'],
    securite: 'Ne recule jamais en courant de dos : risque de chute.',
    critere: null, progression: 'Chronomètre 10 répétitions.', simplifiee: 'Recule de 2 pas seulement.',
    note: null, schema: { t: 'pas', p: [[5, 3], [5, 7], [5, 3]], f: [[0, 1], [1, 2]] } },

  { id: 'D05', nom: 'Bandeja et víbora à vide', comp: ['ban', 'vib'], type: 'technique', niveau: [2, 10], duree: 3,
    env: ['domicile', 'mur', 'terrain'], part: 1, mat: [], haut: false, intensite: 1, mesure: 'temps',
    objectif: 'Graver le geste sans la contrainte de la balle.',
    etapes: ['Devant un miroir ou en te filmant de profil.', '10 bandejas lentes : de profil, main libre pointée, raquette de haut en bas, tamis ouvert.', '10 víboras lentes : même préparation, raquette qui passe sur le côté.', 'Termine par 5 de chaque à vitesse réelle.'],
    erreurs: ['Préparation trop tardive.', 'Main libre qui reste le long du corps.'],
    corrections: ['Raquette levée dès que tu te mets de profil.', 'La main libre pointe, puis se replie au moment de frapper.'],
    securite: 'Aucune particulière.',
    critere: null, progression: 'Ajoute le déplacement de recul avant chaque geste.', simplifiee: 'Uniquement la bandeja.',
    note: null, schema: null },

  { id: 'D06', nom: 'Jonglage raquette alterné', comp: ['reg', 'vol'], type: 'technique', niveau: [1, 6], duree: 2,
    env: ['domicile', 'mur', 'terrain'], part: 1, mat: [], haut: false, intensite: 1, mesure: 'serie',
    objectif: 'Toucher de balle et contrôle de la face de raquette.',
    etapes: ['Jongle en alternant une face et l\'autre (coup droit / revers).', 'Balle à hauteur de visage.', 'Compte ta meilleure série.'],
    erreurs: ['Jongler trop haut.', 'Bras raide.'],
    corrections: ['Petits contacts, bras souple.', 'Utilise les jambes pour t\'ajuster.'],
    securite: 'Aucune particulière.',
    critere: { mesure: 'serie', seuil: 50, texte: '50 jongles alternés' },
    progression: 'Avec le cadre de la raquette une fois sur 5.', simplifiee: 'Toujours la même face.',
    note: null, schema: null },

  { id: 'D07', nom: 'Fentes latérales explosives', comp: ['dep'], type: 'physique', niveau: [3, 10], duree: 3,
    env: ['domicile', 'terrain'], part: 1, mat: [], haut: false, intensite: 3, mesure: 'temps',
    objectif: 'Explosivité des premiers pas latéraux.',
    etapes: ['Fente latérale à droite, pousse fort pour revenir au centre.', 'Même chose à gauche.', '30 s d\'effort, 30 s de repos, 3 fois.'],
    erreurs: ['Genou qui rentre vers l\'intérieur.', 'Dos rond.'],
    corrections: ['Genou dans l\'axe du pied.', 'Poitrine ouverte, regard devant.'],
    securite: 'Évite si douleur au genou.',
    critere: null, progression: 'Ajoute un petit saut à la remontée.', simplifiee: 'Amplitude réduite, sans explosivité.',
    note: null, schema: null },

  { id: 'D08', nom: 'Renforcement de l\'épaule à l\'élastique', comp: ['sma', 'ban'], type: 'physique', niveau: [1, 10], duree: 4,
    env: ['domicile', 'mur', 'terrain'], part: 1, mat: ['elastique'], haut: false, intensite: 1, mesure: 'temps',
    objectif: 'Prévenir les douleurs d\'épaule liées aux frappes hautes.',
    etapes: ['Élastique attaché à hauteur de taille.', 'Rotations externes, coude collé au corps : 2 × 15.', 'Rotations internes : 2 × 15.', 'Tirage vers la poitrine, coudes hauts : 2 × 15.'],
    erreurs: ['Élastique trop dur.', 'Mouvement rapide.'],
    corrections: ['Résistance légère, 15 répétitions faciles.', 'Lent à l\'aller, encore plus lent au retour.'],
    securite: 'Ne doit jamais faire mal. En cas de douleur persistante, consulte un professionnel de santé.',
    critere: null, progression: 'Élastique un peu plus résistant.', simplifiee: 'Une seule série de chaque.',
    note: null, schema: null },

  { id: 'D09', nom: 'Retour au calme et étirements', comp: ['dep'], type: 'retour_calme', niveau: [1, 10], duree: 3,
    env: ['domicile'], part: 1, mat: [], haut: false, intensite: 1, mesure: 'temps',
    objectif: 'Faire redescendre le cœur et relâcher avant-bras, épaules et jambes.',
    etapes: ['1 min de marche lente.', 'Étirement de l\'avant-bras (paume vers soi puis vers l\'extérieur) : 30 s chaque.', 'Épaule : bras tendu ramené contre la poitrine, 30 s chaque.', 'Mollets et cuisses : 30 s chaque.'],
    erreurs: ['Tirer fort sur l\'étirement.'],
    corrections: ['Tension légère, respiration lente.'],
    securite: 'Pas d\'étirement douloureux.',
    critere: null, progression: '—', simplifiee: '—',
    note: null, schema: null },

  // ───────── TERRAIN SEUL ─────────
  { id: 'T01', nom: 'Service sur cibles', comp: ['srv'], type: 'technique', niveau: [1, 10], duree: 5,
    env: ['terrain'], part: 1, mat: ['balles', 'cible'], haut: false, intensite: 1, mesure: 'taux',
    objectif: 'Un service régulier et placé (vitre latérale ou T).',
    etapes: ['Pose un cône près de la vitre latérale et un au T (centre) dans le carré de service adverse.', 'Sers 10 balles vers la vitre latérale, 10 vers le T.', 'Rappel : rebond avant la frappe, impact sous la hauteur de la taille.', 'Compte les balles dans un rayon d\'un mètre autour du cône.'],
    erreurs: ['Frapper au-dessus de la taille (faute).', 'Servir fort sans placement.'],
    corrections: ['Laisse la balle descendre sous la taille.', 'Vitesse moyenne, travaille la direction et le lifté.'],
    securite: 'Aucune particulière.',
    critere: { mesure: 'taux', tentatives: 20, seuil: 0.6, texte: '12 services près des cônes sur 20' },
    progression: 'Ajoute du coupé pour que la balle reste basse après la vitre.', simplifiee: 'Vise seulement le bon carré.',
    note: null, schema: { t: 'terrain', j: [[3, 20.3, 'Toi']], f: [[3, 20, 8.5, 5, 'b'], [3, 20, 5, 3.5, 'b']], z: [[7.5, 3.5, 2.5, 2.5, 'Vitre'], [4, 3.2, 2, 1.8, 'T']] } },

  { id: 'T02', nom: 'Sortie de vitre auto-lancée', comp: ['vit'], type: 'technique', niveau: [2, 10], duree: 5,
    env: ['terrain'], part: 1, mat: ['balles'], haut: false, intensite: 2, mesure: 'taux',
    objectif: 'Lire le rebond sur la vitre du fond et frapper au bon moment.',
    etapes: ['Place-toi à 2 m de la vitre du fond.', 'Lance la balle contre la vitre pour qu\'elle rebondisse au sol puis sur la vitre.', 'Accompagne la balle en reculant puis en avançant avec elle.', 'Frappe quand elle redescend devant toi, vers le fond adverse en hauteur.', 'Compte les balles qui passent le filet et tombent dans le terrain.'],
    erreurs: ['Se coller à la vitre.', 'Frapper trop tôt, quand la balle monte encore.'],
    corrections: ['Laisse de l\'espace : recule avec la balle, puis avance.', 'Attends qu\'elle redescende à hauteur de hanche.'],
    securite: 'Ne te retourne pas brusquement face à la vitre.',
    critere: { mesure: 'taux', tentatives: 20, seuil: 0.6, texte: '12 balles en jeu sur 20' },
    progression: 'Lance plus fort pour une balle qui sort plus loin de la vitre.', simplifiee: 'Lance doucement et frappe en lob simple.',
    note: NOTE_AUTOLANCER, schema: { t: 'terrain', j: [[5, 18, 'Toi']], f: [[5, 18, 5, 19.9, 'b'], [5, 19.9, 5, 17.5, 'b'], [5, 17.5, 5, 3, 'b']], z: [] } },

  { id: 'T03', nom: 'Sortie de vitre en lob', comp: ['vit', 'lob'], type: 'application', niveau: [3, 10], duree: 5,
    env: ['terrain'], part: 1, mat: ['balles', 'cible'], haut: false, intensite: 2, mesure: 'taux',
    objectif: 'Défendre avec un lob profond après la vitre pour reprendre le filet.',
    etapes: ['Même départ que T02.', 'Après la vitre, joue un lob qui tombe dans les 3 derniers mètres adverses.', 'Pose deux cônes pour marquer la zone.', 'Compte les lobs dans la zone sur 20.'],
    erreurs: ['Lob court.', 'Frappe en déséquilibre arrière.'],
    corrections: ['Pousse avec les jambes, accompagne vers le haut.', 'Avance avec la balle au moment de frapper.'],
    securite: 'Aucune particulière.',
    critere: { mesure: 'taux', tentatives: 20, seuil: 0.5, texte: '10 lobs profonds sur 20' },
    progression: 'Alterne lob croisé et lob long de ligne.', simplifiee: 'Zone des 5 derniers mètres.',
    note: NOTE_AUTOLANCER, schema: { t: 'terrain', j: [[5, 18, 'Toi']], f: [[5, 18, 5, 19.9, 'b'], [5, 19.9, 5, 17.5, 'b'], [5, 17.5, 5, 1.5, 'b']], z: [[0, 0, 10, 3, 'Zone']] } },

  { id: 'T04', nom: 'Double vitre', comp: ['vit'], type: 'application', niveau: [5, 10], duree: 4,
    env: ['terrain'], part: 1, mat: ['balles'], haut: false, intensite: 2, mesure: 'taux',
    objectif: 'Gérer la balle qui touche la vitre du fond puis la latérale (ou l\'inverse).',
    etapes: ['Place-toi dans un coin, à 2 m des vitres.', 'Lance la balle dans le coin pour qu\'elle touche les deux vitres.', 'Ouvre-toi vers le centre et suis la balle.', 'Remets-la en jeu, en lob de préférence.'],
    erreurs: ['Rester coincé dans l\'angle.', 'Anticiper la mauvaise trajectoire.'],
    corrections: ['Écarte-toi du coin dès le lancer.', 'Regarde le deuxième rebond avant de te placer.'],
    securite: 'Attention aux contacts avec les vitres et les montants.',
    critere: { mesure: 'taux', tentatives: 15, seuil: 0.5, texte: '8 balles remises en jeu sur 15' },
    progression: 'Lance plus fort.', simplifiee: 'Commence par une seule vitre (T02).',
    note: NOTE_AUTOLANCER, schema: { t: 'terrain', j: [[7.5, 17.5, 'Toi']], f: [[7.5, 17.5, 9.9, 19.9, 'b'], [9.9, 19.9, 8.5, 18, 'b'], [8.5, 18, 4, 3, 'b']], z: [] } },

  { id: 'T05', nom: 'Smash par 3 auto-lancé', comp: ['sma'], type: 'application', niveau: [4, 10], duree: 4,
    env: ['terrain'], part: 1, mat: ['balles', 'cible'], haut: true, intensite: 3, mesure: 'taux',
    objectif: 'Finir le point : sortir la balle par la vitre latérale plutôt que smasher au centre.',
    etapes: ['Place-toi entre le filet et la ligne de service, côté droit pour un droitier.', 'Lance haut, de profil, main libre pointée.', 'Smash en diagonale, avec du lifté ou du coupé, pour faire rebondir la balle près de la ligne de service adverse puis contre la vitre latérale.', 'Réussite = la balle touche la vitre latérale après le rebond (sortie ou pas).', 'Reviens en position de volée après chaque smash.'],
    erreurs: ['Smash à plat au centre : la vitre du fond renvoie la balle.', 'Impact trop bas : filet.'],
    corrections: ['Vise la zone près de la ligne de service, côté vitre latérale.', 'Frappe au point haut, devant toi.'],
    securite: 'Frappes hautes et rapides : 15 maximum. Pas au lendemain d\'un match si le bras est fatigué.',
    critere: { mesure: 'taux', tentatives: 15, seuil: 0.4, texte: '6 touches de vitre latérale sur 15' },
    progression: 'Lance plus en arrière pour smasher en reculant.', simplifiee: 'Lance plus près du filet, réduis la vitesse.',
    note: NOTE_AUTOLANCER, schema: { t: 'terrain', j: [[6.5, 13, 'Toi']], f: [[6.5, 13, 8.5, 4, 'b'], [8.5, 4, 10, 2.5, 'b']], z: [[7, 2.5, 3, 2.5, 'Rebond']] } },

  { id: 'T06', nom: 'Lob en profondeur auto-lancé', comp: ['lob'], type: 'application', niveau: [2, 10], duree: 4,
    env: ['terrain'], part: 1, mat: ['balles', 'cible'], haut: false, intensite: 1, mesure: 'taux',
    objectif: 'Un lob qui oblige l\'adversaire à reculer.',
    etapes: ['Place-toi au fond, à 2 m de ta vitre.', 'Lâche la balle, laisse-la rebondir, joue un lob.', 'Zone cible : les 3 derniers mètres adverses (cônes).', 'Compte les lobs dans la zone sur 20.'],
    erreurs: ['Lob trop court (smash adverse facile).', 'Lob trop long (faute directe).'],
    corrections: ['Trajectoire haute, sommet au-dessus du filet adverse.', 'Dose avec les jambes plutôt que le bras.'],
    securite: 'Aucune particulière.',
    critere: { mesure: 'taux', tentatives: 20, seuil: 0.55, texte: '11 lobs dans la zone sur 20' },
    progression: 'Alterne coup droit et revers.', simplifiee: 'Zone des 5 derniers mètres.',
    note: NOTE_AUTOLANCER, schema: { t: 'terrain', j: [[5, 18, 'Toi']], f: [[5, 18, 5, 1.5, 'b']], z: [[0, 0, 10, 3, 'Zone']] } },

  { id: 'T07', nom: 'Bandeja vers la vitre latérale', comp: ['ban'], type: 'application', niveau: [4, 10], duree: 4,
    env: ['terrain'], part: 1, mat: ['balles'], haut: true, intensite: 2, mesure: 'taux',
    objectif: 'Une bandeja qui garde le filet et finit près de la vitre adverse.',
    etapes: ['Place-toi à la ligne de service.', 'Lance haut et un peu en arrière, recule en pas chassés.', 'Bandeja croisée, coupée, vers le coin adverse : la balle doit toucher la vitre latérale ou la grille.', 'Remonte au filet après chaque frappe.'],
    erreurs: ['Bandeja trop forte qui revient de la vitre du fond.', 'Rester à la ligne de service après la frappe.'],
    corrections: ['Vitesse moyenne, effet coupé.', 'Premier pas vers le filet juste après l\'impact.'],
    securite: 'Frappes hautes : 20 maximum.',
    critere: { mesure: 'taux', tentatives: 20, seuil: 0.5, texte: '10 bandejas dans le coin sur 20' },
    progression: 'Alterne bandeja croisée et bandeja au centre.', simplifiee: 'Sans recul : lance devant toi.',
    note: NOTE_AUTOLANCER, schema: { t: 'terrain', j: [[6, 16.5, 'Toi']], f: [[6, 16.5, 9, 2, 'b'], [6, 16.5, 5, 12, 'd']], z: [[7.5, 0, 2.5, 4, 'Coin']] } },

  // ───────── À DEUX ─────────
  { id: 'P01', nom: 'Volée contre volée au filet', comp: ['vol', 'reg'], type: 'application', niveau: [2, 10], duree: 5,
    env: ['partenaire'], part: 2, mat: [], haut: false, intensite: 2, mesure: 'serie',
    objectif: 'Volées contrôlées et réflexes face à un vrai adversaire.',
    etapes: ['Face à face, chacun à 2-3 m du filet.', 'Volées sans rebond, vitesse moyenne, en coopération.', 'Après 2 min, l\'un des deux vise les pieds de l\'autre.', 'Comptez la meilleure série commune.'],
    erreurs: ['Accélérer trop vite.', 'Raquette basse en attente.'],
    corrections: ['Coopération d\'abord.', 'Raquette haute, devant la poitrine.'],
    securite: 'Visez le corps du partenaire seulement à vitesse modérée.',
    critere: { mesure: 'serie', seuil: 30, texte: '30 volées de suite à deux' },
    progression: 'Points disputés après 10 volées en coopération.', simplifiee: 'Un rebond autorisé.',
    note: null, schema: { t: 'terrain', j: [[5, 12.5, 'Toi'], [5, 7.5, 'Partenaire']], f: [[5, 12.5, 5, 7.5, 'b']], z: [] } },

  { id: 'P02', nom: 'Lob du partenaire et bandeja', comp: ['ban', 'lob', 'pos'], type: 'application', niveau: [3, 10], duree: 6,
    env: ['partenaire'], part: 2, mat: ['balles'], haut: true, intensite: 2, mesure: 'taux',
    objectif: 'Bandeja sur un vrai lob, puis retour au filet.',
    etapes: ['Toi au filet, ton partenaire au fond.', 'Il joue des lobs moyens.', 'Tu recules en pas chassés et joues une bandeja vers le coin.', 'Tu remontes au filet, il rejoue un lob.', 'Comptez les bandejas qui gardent le filet sur 20 (balle en jeu, pas facile pour lui).'],
    erreurs: ['Reculer de face.', 'Bandeja trop forte.'],
    corrections: ['Pas chassés, de profil dès le départ du lob.', 'Effet coupé, vitesse moyenne.'],
    securite: 'Frappes hautes : 20 maximum.',
    critere: { mesure: 'taux', tentatives: 20, seuil: 0.6, texte: '12 bandejas qui gardent le filet sur 20' },
    progression: 'Le partenaire joue ensuite le point.', simplifiee: 'Lobs plus courts.',
    note: null, schema: { t: 'terrain', j: [[5, 12.5, 'Toi'], [5, 2, 'Partenaire']], f: [[5, 2, 5, 15.5, 'b'], [5, 12.5, 5, 15.5, 'd'], [5, 15.5, 8.5, 2.5, 'b']], z: [] } },

  { id: 'P03', nom: 'Lob court : finir le point', comp: ['sma', 'pos'], type: 'application', niveau: [4, 10], duree: 6,
    env: ['partenaire'], part: 2, mat: ['balles'], haut: true, intensite: 3, mesure: 'taux',
    objectif: 'Choisir et exécuter le coup qui finit : par 3, ou smash dans les pieds.',
    etapes: ['Toi au filet, partenaire au fond.', 'Il envoie des lobs courts (vers ta ligne de service).', 'Tu finis le point : smash par 3 ou balle dans les pieds, jamais à plat au centre.', 'Il essaie de défendre la balle.', 'Réussite = il ne peut pas remettre la balle proprement.'],
    erreurs: ['Smash à plat au centre.', 'Rester au fond après le smash.'],
    corrections: ['Vise la vitre latérale ou les pieds.', 'Retour au filet immédiatement.'],
    securite: 'Frappes hautes et rapides : 15 maximum. Le partenaire se protège derrière le filet entre les lancers.',
    critere: { mesure: 'taux', tentatives: 15, seuil: 0.5, texte: '8 points finis sur 15' },
    progression: 'Le partenaire mélange lobs courts et longs : tu choisis bandeja ou smash.', simplifiee: 'Lancers à la main, plus faciles.',
    note: null, schema: { t: 'terrain', j: [[6, 12.5, 'Toi'], [5, 2, 'Partenaire']], f: [[5, 2, 6, 14, 'b'], [6, 14, 9, 4, 'b']], z: [[7, 2.5, 3, 2.5, 'Par 3']] } },

  { id: 'P04', nom: 'Défense : balles contre la vitre', comp: ['vit', 'dep'], type: 'application', niveau: [3, 10], duree: 6,
    env: ['partenaire'], part: 2, mat: ['balles'], haut: false, intensite: 2, mesure: 'taux',
    objectif: 'Sorties de vitre sur des balles variées.',
    etapes: ['Toi au fond, partenaire au filet adverse.', 'Il joue des balles fortes qui touchent ta vitre du fond, parfois la latérale.', 'Tu sors la balle en lob ou dans ses pieds.', 'Compte les défenses réussies sur 20.'],
    erreurs: ['Se coller à la vitre.', 'Frapper fort en défense.'],
    corrections: ['Garde 2 m entre toi et la vitre.', 'Lob ou balle lente basse : défends, n\'attaque pas.'],
    securite: 'Le partenaire ne vise pas le corps.',
    critere: { mesure: 'taux', tentatives: 20, seuil: 0.6, texte: '12 défenses réussies sur 20' },
    progression: 'Ajoute des doubles vitres.', simplifiee: 'Balles plus lentes, une seule vitre.',
    note: null, schema: { t: 'terrain', j: [[5, 18, 'Toi'], [5, 7.5, 'Partenaire']], f: [[5, 7.5, 5, 19.9, 'b'], [5, 19.9, 5, 17.5, 'b'], [5, 17.5, 5, 2, 'b']], z: [] } },

  { id: 'P05', nom: 'Fond contre filet : jeu dans les pieds', comp: ['pos', 'cd', 'rv'], type: 'application', niveau: [3, 10], duree: 6,
    env: ['partenaire'], part: 2, mat: [], haut: false, intensite: 2, mesure: 'taux',
    objectif: 'Depuis le fond, faire baisser l\'adversaire au filet avec des balles basses.',
    etapes: ['Toi au fond, partenaire au filet.', 'Il volée vers toi, tu réponds par des chiquitas ou des balles basses dans ses pieds.', 'Comptez les balles qui l\'obligent à jouer sous la bande du filet.'],
    erreurs: ['Balle trop haute : volée gagnante pour lui.', 'Vouloir passer en force.'],
    corrections: ['Balle lente qui passe juste au-dessus du filet.', 'Patience : attends la bonne balle pour le lob.'],
    securite: 'Aucune particulière.',
    critere: { mesure: 'taux', tentatives: 20, seuil: 0.5, texte: '10 balles basses réussies sur 20' },
    progression: 'Disputez le point.', simplifiee: 'Le partenaire volée doucement.',
    note: null, schema: { t: 'terrain', j: [[5, 18, 'Toi'], [5, 7.5, 'Partenaire']], f: [[5, 18, 5, 7.8, 'b']], z: [[2, 6.5, 6, 2, 'Pieds']] } },

  { id: 'P06', nom: 'Retour de service ciblé', comp: ['srv'], type: 'application', niveau: [2, 10], duree: 5,
    env: ['partenaire'], part: 2, mat: ['balles'], haut: false, intensite: 2, mesure: 'taux',
    objectif: 'Retourner bas ou en lob, jamais une balle facile au serveur qui monte.',
    etapes: ['Ton partenaire sert puis monte au filet.', 'Tu retournes dans ses pieds ou en lob au-dessus de lui.', 'Comptez les retours qui ne lui donnent pas une volée facile.'],
    erreurs: ['Retour à mi-hauteur.', 'Frapper fort sans placement.'],
    corrections: ['Bas et lent, ou haut et profond.', 'Raccourcis le geste sur les services rapides.'],
    securite: 'Aucune particulière.',
    critere: { mesure: 'taux', tentatives: 20, seuil: 0.6, texte: '12 bons retours sur 20' },
    progression: 'Le serveur varie vitre et T.', simplifiee: 'Service lent, sans montée au filet.',
    note: null, schema: { t: 'terrain', j: [[3, 17, 'Toi'], [7, -0.3, 'Serveur']], f: [[7, 0, 3, 17, 'b'], [3, 17, 6, 7.5, 'b']], z: [] } },

  { id: 'P07', nom: 'Víbora sur lob du partenaire', comp: ['vib', 'pos'], type: 'application', niveau: [5, 10], duree: 6,
    env: ['partenaire'], part: 2, mat: ['balles'], haut: true, intensite: 3, mesure: 'taux',
    objectif: 'Víbora qui reste basse après la vitre et met la pression.',
    etapes: ['Toi au filet, partenaire au fond.', 'Il lobe côté coup droit.', 'Tu joues une víbora croisée vers la vitre latérale.', 'Il tente de défendre ; tu remontes au filet.', 'Comptez les víboras qui l\'empêchent d\'attaquer.'],
    erreurs: ['Víbora dans le filet (impact trop bas).', 'Trop d\'effet, pas assez d\'avancée.'],
    corrections: ['Impact haut et devant.', 'La balle doit avancer : vise la vitre latérale.'],
    securite: 'Frappes hautes rapides : 15 maximum.',
    critere: { mesure: 'taux', tentatives: 15, seuil: 0.5, texte: '8 víboras efficaces sur 15' },
    progression: 'Lobs plus profonds.', simplifiee: 'Lobs courts et lents.',
    note: null, schema: { t: 'terrain', j: [[6.5, 12.5, 'Toi'], [5, 2, 'Partenaire']], f: [[5, 2, 7, 15, 'b'], [7, 15, 9.8, 4, 'b']], z: [] } },

  // ───────── À QUATRE ─────────
  { id: 'Q01', nom: 'Points à thème : filet contre fond', comp: ['pos', 'vol', 'vit'], type: 'application', niveau: [2, 10], duree: 10,
    env: ['quatre'], part: 4, mat: [], haut: true, intensite: 3, mesure: 'taux',
    objectif: 'Tenir le filet en équipe, ou le reprendre en défense.',
    etapes: ['Une équipe démarre au filet, l\'autre au fond.', 'Le point commence par une balle donnée au fond.', 'L\'équipe du fond marque double si elle reprend le filet.', 'Changez de rôle tous les 10 points.', 'Note les points gagnés par ton équipe au filet.'],
    erreurs: ['Partenaires qui ne bougent pas ensemble.', 'Laisser un trou au centre.'],
    corrections: ['Bougez comme reliés par une corde.', 'Le centre se prend en coup droit (règle à fixer entre vous).'],
    securite: 'Communiquez sur les balles au centre.',
    critere: { mesure: 'taux', tentatives: 10, seuil: 0.6, texte: '6 points sur 10 au filet' },
    progression: 'Comptez les points normalement.', simplifiee: 'Balles données plus lentes.',
    note: null, schema: { t: 'terrain', j: [[3, 12.5, 'Toi'], [7, 12.5, 'Part.'], [3, 18, 'Adv.'], [7, 18, 'Adv.']], f: [], z: [] } },

  { id: 'Q02', nom: 'Points sans smash à plat', comp: ['sma', 'ban', 'pos'], type: 'application', niveau: [3, 10], duree: 10,
    env: ['quatre'], part: 4, mat: [], haut: true, intensite: 3, mesure: 'taux',
    objectif: 'Apprendre à finir autrement qu\'en force.',
    etapes: ['Matchs normaux, mais un smash à plat au centre fait perdre le point.', 'Seuls comptent : bandeja, víbora, smash par 3, volées.', 'Note combien de points tu as fini toi-même.'],
    erreurs: ['Revenir au smash à plat par réflexe.'],
    corrections: ['Sur lob profond, bandeja. Sur lob court, par 3 ou dans les pieds.'],
    securite: 'Frappes hautes : écoute ton épaule.',
    critere: { mesure: 'taux', tentatives: 10, seuil: 0.5, texte: '5 fins de point réussies sur 10 occasions' },
    progression: 'Le smash par 4 compte double.', simplifiee: 'Autorise un smash à plat par jeu.',
    note: null, schema: null },

  { id: 'Q03', nom: 'Matchs « zéro faute »', comp: ['reg'], type: 'application', niveau: [1, 10], duree: 15,
    env: ['quatre'], part: 4, mat: [], haut: true, intensite: 3, mesure: 'taux',
    objectif: 'Prendre conscience des fautes directes et les réduire.',
    etapes: ['Jouez un set normal.', 'Toi, tu comptes tes fautes directes.', 'Objectif : moins de fautes que le set précédent.', 'Note dans « tentatives » le nombre de points joués, dans « réussites » les points sans faute de ta part.'],
    erreurs: ['Jouer trop prudemment au point de ne plus attaquer.'],
    corrections: ['Attaque les balles faciles, défends les difficiles.'],
    securite: 'Aucune particulière.',
    critere: { mesure: 'taux', tentatives: 30, seuil: 0.85, texte: 'Moins de 15 % de points perdus sur faute directe' },
    progression: 'Compte aussi tes « fautes forcées » à part.', simplifiee: 'Joue un seul jeu de décompte.',
    note: null, schema: null },

  // ───────── TESTS STANDARDISÉS ─────────
  { id: 'X01', nom: 'Test volées sur cible', comp: ['vol'], type: 'test', niveau: [1, 10], duree: 3,
    env: ['mur'], part: 1, mat: ['cible'], haut: false, intensite: 2, mesure: 'taux',
    objectif: 'Mesurer la précision de volée, toujours dans les mêmes conditions.',
    etapes: ['Carré de 50 cm à 1 m de haut, toi à 2,5 m du mur.', '20 volées sans rebond, alternées coup droit / revers.', 'Une volée compte si elle touche le carré.', 'Note aussi ta fatigue : on compare des tests faits frais.'],
    erreurs: ['Changer la distance d\'un test à l\'autre.'], corrections: ['Marque ta position au sol.'],
    securite: 'Échauffe-toi avant.', critere: { mesure: 'taux', tentatives: 20, seuil: 0.75, texte: '15/20' },
    progression: '—', simplifiee: '—', note: NOTE_MUR, schema: { t: 'mur', d: 2.5, cibles: [1], traj: 'volee' } },

  { id: 'X02', nom: 'Test régularité au mur', comp: ['reg'], type: 'test', niveau: [1, 10], duree: 4,
    env: ['mur'], part: 1, mat: [], haut: false, intensite: 2, mesure: 'serie',
    objectif: 'Mesurer combien de frappes tu tiens sans faute.',
    etapes: ['Toi à 4,5 m du mur.', 'Alterne coup droit et revers après rebond, vitesse moyenne.', '3 essais, garde la meilleure série.'],
    erreurs: ['Accélérer en fin de série.'], corrections: ['Vitesse constante.'],
    securite: 'Échauffe-toi avant.', critere: { mesure: 'serie', seuil: 40, texte: '40 frappes de suite' },
    progression: '—', simplifiee: '—', note: NOTE_MUR, schema: { t: 'mur', d: 4.5, cibles: [1], traj: 'rebond' } },

  { id: 'X03', nom: 'Test coup droit sur cible', comp: ['cd'], type: 'test', niveau: [1, 10], duree: 3,
    env: ['mur'], part: 1, mat: ['cible'], haut: false, intensite: 2, mesure: 'taux',
    objectif: 'Mesurer la précision du coup droit.',
    etapes: ['Carré de 50 cm à 1 m de haut, toi à 4,5 m.', '20 coups droits après rebond.', 'Compte les touches de carré.'],
    erreurs: ['Changer la distance.'], corrections: ['Marque ta position au sol.'],
    securite: 'Échauffe-toi avant.', critere: { mesure: 'taux', tentatives: 20, seuil: 0.7, texte: '14/20' },
    progression: '—', simplifiee: '—', note: NOTE_MUR, schema: { t: 'mur', d: 4.5, cibles: [1], traj: 'rebond' } },

  { id: 'X04', nom: 'Test revers sur cible', comp: ['rv'], type: 'test', niveau: [1, 10], duree: 3,
    env: ['mur'], part: 1, mat: ['cible'], haut: false, intensite: 2, mesure: 'taux',
    objectif: 'Mesurer la précision du revers.',
    etapes: ['Carré de 50 cm à 1 m de haut, toi à 4,5 m.', '20 revers après rebond.', 'Compte les touches de carré.'],
    erreurs: ['Changer la distance.'], corrections: ['Marque ta position au sol.'],
    securite: 'Échauffe-toi avant.', critere: { mesure: 'taux', tentatives: 20, seuil: 0.65, texte: '13/20' },
    progression: '—', simplifiee: '—', note: NOTE_MUR, schema: { t: 'mur', d: 4.5, cibles: [1], traj: 'rebond' } },

  { id: 'X05', nom: 'Test bandeja', comp: ['ban'], type: 'test', niveau: [2, 10], duree: 3,
    env: ['mur'], part: 1, mat: ['cible'], haut: true, intensite: 2, mesure: 'taux',
    objectif: 'Mesurer la précision de bandeja.',
    etapes: ['Scotch à 1,5 m, toi à 4,5 m.', '20 bandejas auto-lancées, même hauteur de lancer.', 'Compte les touches.'],
    erreurs: ['Lancer plus facile qu\'au test précédent.'], corrections: ['Lance toujours à la même hauteur.'],
    securite: 'Échauffe l\'épaule avant.', critere: { mesure: 'taux', tentatives: 20, seuil: 0.65, texte: '13/20' },
    progression: '—', simplifiee: '—', note: NOTE_AUTOLANCER, schema: { t: 'mur', d: 4.5, cibles: [1.5], traj: 'haut' } },

  { id: 'X06', nom: 'Test víbora', comp: ['vib'], type: 'test', niveau: [3, 10], duree: 3,
    env: ['mur'], part: 1, mat: ['cible'], haut: true, intensite: 2, mesure: 'taux',
    objectif: 'Mesurer la précision de víbora.',
    etapes: ['Scotch à 1,5 m, toi à 4,5 m.', '20 víboras auto-lancées.', 'Compte les touches.'],
    erreurs: ['Lancer plus facile qu\'au test précédent.'], corrections: ['Lance toujours à la même hauteur.'],
    securite: 'Échauffe l\'épaule avant.', critere: { mesure: 'taux', tentatives: 20, seuil: 0.6, texte: '12/20' },
    progression: '—', simplifiee: '—', note: NOTE_AUTOLANCER, schema: { t: 'mur', d: 4.5, cibles: [1.5], traj: 'haut' } },

  { id: 'X07', nom: 'Test smash par 3', comp: ['sma'], type: 'test', niveau: [3, 10], duree: 4,
    env: ['terrain'], part: 1, mat: ['balles'], haut: true, intensite: 3, mesure: 'taux',
    objectif: 'Mesurer ta capacité à finir le point en smash.',
    etapes: ['Toi entre filet et ligne de service.', '15 smashs auto-lancés vers la vitre latérale adverse.', 'Réussite = la balle touche la vitre latérale après le rebond.'],
    erreurs: ['Changer la position de départ.'], corrections: ['Marque ta position au sol.'],
    securite: 'Échauffe l\'épaule avant. 15 frappes maximum.', critere: { mesure: 'taux', tentatives: 15, seuil: 0.55, texte: '8/15' },
    progression: '—', simplifiee: '—', note: NOTE_AUTOLANCER, schema: { t: 'terrain', j: [[6.5, 13, 'Toi']], f: [[6.5, 13, 8.5, 4, 'b'], [8.5, 4, 10, 2.5, 'b']], z: [[7, 2.5, 3, 2.5, 'Rebond']] } },

  { id: 'X08', nom: 'Test sortie de vitre', comp: ['vit'], type: 'test', niveau: [1, 10], duree: 4,
    env: ['terrain'], part: 1, mat: ['balles'], haut: false, intensite: 2, mesure: 'taux',
    objectif: 'Mesurer ta défense après la vitre du fond.',
    etapes: ['Toi à 2 m de ta vitre du fond.', '20 balles lancées contre la vitre, même force.', 'Réussite = balle en jeu au-delà de la ligne de service adverse.'],
    erreurs: ['Lancer plus doucement qu\'au test précédent.'], corrections: ['Même force de lancer à chaque fois.'],
    securite: 'Aucune particulière.', critere: { mesure: 'taux', tentatives: 20, seuil: 0.7, texte: '14/20' },
    progression: '—', simplifiee: '—', note: NOTE_AUTOLANCER, schema: { t: 'terrain', j: [[5, 18, 'Toi']], f: [[5, 18, 5, 19.9, 'b'], [5, 19.9, 5, 17.5, 'b'], [5, 17.5, 5, 2.5, 'b']], z: [[0, 0, 10, 3.05, 'Zone']] } },

  { id: 'X09', nom: 'Test lob en profondeur', comp: ['lob'], type: 'test', niveau: [1, 10], duree: 4,
    env: ['terrain'], part: 1, mat: ['balles', 'cible'], haut: false, intensite: 1, mesure: 'taux',
    objectif: 'Mesurer la précision de tes lobs.',
    etapes: ['Toi à 2 m de ta vitre du fond.', '20 lobs après rebond, alterne coup droit et revers.', 'Réussite = rebond dans les 3 derniers mètres adverses.'],
    erreurs: ['Changer la position.'], corrections: ['Marque ta position au sol.'],
    securite: 'Aucune particulière.', critere: { mesure: 'taux', tentatives: 20, seuil: 0.6, texte: '12/20' },
    progression: '—', simplifiee: '—', note: NOTE_AUTOLANCER, schema: { t: 'terrain', j: [[5, 18, 'Toi']], f: [[5, 18, 5, 1.5, 'b']], z: [[0, 0, 10, 3, 'Zone']] } },

  { id: 'X10', nom: 'Test service', comp: ['srv'], type: 'test', niveau: [1, 10], duree: 4,
    env: ['terrain'], part: 1, mat: ['balles', 'cible'], haut: false, intensite: 1, mesure: 'taux',
    objectif: 'Mesurer la précision du service.',
    etapes: ['Cône près de la vitre latérale du carré adverse.', '20 services vers le cône.', 'Réussite = rebond à moins d\'1 m du cône.'],
    erreurs: ['Déplacer le cône.'], corrections: ['Marque l\'emplacement du cône.'],
    securite: 'Aucune particulière.', critere: { mesure: 'taux', tentatives: 20, seuil: 0.6, texte: '12/20' },
    progression: '—', simplifiee: '—', note: null, schema: { t: 'terrain', j: [[3, 20.3, 'Toi']], f: [[3, 20, 8.5, 5, 'b']], z: [[7.5, 3.5, 2.5, 2.5, 'Cône']] } },

  { id: 'X11', nom: 'Test étoile (déplacements)', comp: ['dep'], type: 'test', niveau: [1, 10], duree: 3,
    env: ['domicile', 'terrain'], part: 1, mat: ['cible'], haut: false, intensite: 3, mesure: 'chrono',
    objectif: 'Mesurer la vitesse de déplacement multidirectionnel.',
    etapes: ['Un repère au centre, 4 repères à 2 m (avant, arrière, gauche, droite).', 'Du centre, touche chaque repère avec la raquette et reviens au centre à chaque fois.', 'Fais 2 tours complets. Note ton meilleur temps sur 2 essais.'],
    erreurs: ['Croiser les pieds.', 'Changer l\'écart des repères.'], corrections: ['Pas chassés latéraux.', 'Mesure les 2 m à chaque fois.'],
    securite: 'Sol non glissant, échauffé.', critere: null,
    progression: '—', simplifiee: '—', note: null, schema: { t: 'pas', p: [[5, 5], [5, 1.5], [5, 8.5], [1.5, 5], [8.5, 5]], f: [[0, 1], [0, 2], [0, 3], [0, 4]] } }
];

/* Programmes de 4 semaines. crit : exercice de validation + seuil. */
const PROGRAMS = [
  { id: 'PR-BAN', nom: 'Bandeja en 4 semaines', comp: 'ban', niveau: [2, 10],
    objectif: 'Une bandeja qui te permet de garder le filet.',
    semaines: [
      { titre: 'Placement, préparation, point d\'impact', exos: ['D05', 'M12', 'M10'], crit: { exo: 'M12', seuil: 0.8 } },
      { titre: 'Trajectoire et régularité', exos: ['D05', 'M10', 'X05'], crit: { exo: 'M10', seuil: 0.5 } },
      { titre: 'Effet et déplacements', exos: ['D04', 'M10', 'T07'], alt: { T07: 'M10' }, crit: { exo: 'M10', seuil: 0.6 } },
      { titre: 'Situations de jeu et évaluation', exos: ['T07', 'P02', 'X05'], alt: { T07: 'M10', P02: 'M10' }, crit: { exo: 'X05', seuil: 0.65 } }
    ] },
  { id: 'PR-VIB', nom: 'Víbora en 4 semaines', comp: 'vib', niveau: [4, 10],
    objectif: 'Une víbora qui met la pression sans finir dans le filet.',
    semaines: [
      { titre: 'Placement, préparation, point d\'impact', exos: ['D05', 'M12', 'M11'], crit: { exo: 'M12', seuil: 0.8 } },
      { titre: 'Trajectoire et régularité', exos: ['D05', 'M11', 'X06'], crit: { exo: 'M11', seuil: 0.45 } },
      { titre: 'Effet et déplacements', exos: ['D04', 'M11', 'M10'], crit: { exo: 'M11', seuil: 0.55 } },
      { titre: 'Situations de jeu et évaluation', exos: ['P07', 'M11', 'X06'], alt: { P07: 'M11' }, crit: { exo: 'X06', seuil: 0.6 } }
    ] },
  { id: 'PR-SMA', nom: 'Finir les points (smash)', comp: 'sma', niveau: [3, 10],
    objectif: 'Arrêter de smasher au centre et sortir la balle par 3.',
    semaines: [
      { titre: 'Point d\'impact (fini les smashs dans le filet)', exos: ['M12', 'D04', 'D08'], crit: { exo: 'M12', seuil: 0.8 } },
      { titre: 'Smash contrôlé', exos: ['M12', 'M13', 'D04'], crit: { exo: 'M13', seuil: 0.6 } },
      { titre: 'Smash par 3', exos: ['M13', 'T05', 'D04'], alt: { T05: 'M13' }, crit: { exo: 'T05', seuil: 0.4, altExo: 'M13', altSeuil: 0.7 } },
      { titre: 'Choisir le bon coup et évaluer', exos: ['T05', 'P03', 'X07'], alt: { T05: 'M13', P03: 'M13', X07: 'M13' }, crit: { exo: 'X07', seuil: 0.55, altExo: 'M13', altSeuil: 0.75 } }
    ] },
  { id: 'PR-VOL', nom: 'Jeu au filet', comp: 'vol', niveau: [1, 10],
    objectif: 'Des volées sûres, puis des volées qui finissent.',
    semaines: [
      { titre: 'Geste court et poignet ferme', exos: ['M02', 'M03', 'D06'], crit: { exo: 'M03', seuil: 15 } },
      { titre: 'Volées basses et placement', exos: ['M03', 'M04'], crit: { exo: 'M04', seuil: 0.5 } },
      { titre: 'Transitions vers le filet', exos: ['M15', 'M04', 'D02'], crit: { exo: 'M15', seuil: 8 } },
      { titre: 'Situations et évaluation', exos: ['P01', 'M04', 'X01'], alt: { P01: 'M03' }, crit: { exo: 'X01', seuil: 0.7 } }
    ] },
  { id: 'PR-REG', nom: 'Moins de fautes directes', comp: 'reg', niveau: [1, 10],
    objectif: 'Tenir l\'échange et ne plus offrir de points.',
    semaines: [
      { titre: 'Échanges longs à vitesse moyenne', exos: ['M05', 'M06'], crit: { exo: 'M06', seuil: 20 } },
      { titre: 'Alternance et déplacements', exos: ['M07', 'M05', 'M06'], crit: { exo: 'M07', seuil: 20 } },
      { titre: 'Précision', exos: ['M08', 'M09', 'M14'], crit: { exo: 'M09', seuil: 0.55 } },
      { titre: 'Évaluation', exos: ['X02', 'X03', 'X04'], crit: { exo: 'X02', seuil: 40 } }
    ] },
  { id: 'PR-VIT', nom: 'Défense et sorties de vitre', comp: 'vit', niveau: [1, 10],
    objectif: 'Ne plus paniquer quand la balle touche la vitre.',
    semaines: [
      { titre: 'Lire le rebond', exos: ['D03', 'T02'], crit: { exo: 'T02', seuil: 0.5 } },
      { titre: 'Défendre en lob', exos: ['T02', 'T03'], crit: { exo: 'T03', seuil: 0.5 } },
      { titre: 'Vitres combinées', exos: ['T03', 'T04', 'D07'], crit: { exo: 'T04', seuil: 0.5 } },
      { titre: 'Situations et évaluation', exos: ['P04', 'X08'], alt: { P04: 'T03' }, crit: { exo: 'X08', seuil: 0.7 } }
    ] }
];

/* Causes de points perdus (journal de match) → compétences concernées */
const CAUSES = [
  { id: 'fond', nom: 'Fautes directes en fond de court', comp: ['reg', 'cd', 'rv'] },
  { id: 'volee', nom: 'Volées ratées', comp: ['vol'] },
  { id: 'smash_filet', nom: 'Smash dans le filet', comp: ['sma'], diag: 'smash_filet' },
  { id: 'smash_revient', nom: 'Smash renvoyé par la vitre', comp: ['sma'], diag: 'smash_revient' },
  { id: 'bandeja', nom: 'Bandeja ou víbora contrée', comp: ['ban', 'vib'], diag: 'bandeja' },
  { id: 'vitre', nom: 'Sortie de vitre ratée', comp: ['vit'], diag: 'vitre' },
  { id: 'lob', nom: 'Lobs trop courts', comp: ['lob'], diag: 'lob_court' },
  { id: 'retour', nom: 'Retour de service raté', comp: ['srv'] },
  { id: 'service', nom: 'Doubles fautes', comp: ['srv'] },
  { id: 'place', nom: 'Mal placé ou en retard', comp: ['dep', 'pos'], diag: 'statique' },
  { id: 'finir', nom: 'Points faciles pas conclus', comp: ['sma', 'vol'], diag: 'finir' }
];

/* Diagnostic correctif : questions → hypothèses → correction, exercices, critère */
const DIAGNOSTICS = [
  { id: 'smash_filet', titre: 'Mes smashs finissent dans le filet', mots: ['smash', 'filet'], comp: 'sma',
    questions: [
      { q: 'Où frappes-tu la balle par rapport à ta tête ?', o: [
        { t: 'Au-dessus ou derrière la tête', h: ['impact_bas'] }, { t: 'Devant moi, bras tendu', h: ['trop_fort'] }, { t: 'Je ne sais pas', h: ['impact_bas', 'placement'] }] },
      { q: 'Comment te déplaces-tu sous le lob ?', o: [
        { t: 'Je recule de face ou je reste sur place', h: ['placement'] }, { t: 'En pas chassés, de profil', h: ['trop_fort'] }] },
      { q: 'Ça arrive surtout…', o: [
        { t: 'Quand je frappe très fort', h: ['trop_fort'] }, { t: 'Sur les lobs profonds', h: ['placement', 'mauvais_choix'] }, { t: 'Tout le temps', h: ['impact_bas'] }] }
    ],
    hyp: {
      impact_bas: { titre: 'Point d\'impact trop bas', explication: 'Tu laisses la balle descendre : la raquette arrive de haut en bas trop tard et envoie la balle vers le filet.', correction: 'Frappe au point le plus haut, devant toi, bras presque tendu. Pointe la balle avec la main libre.', exos: ['M12', 'M13'], critere: { exo: 'M12', seuil: 0.8, texte: '16 attrapes bien placées sur 20' } },
      placement: { titre: 'Mauvais placement sous la balle', explication: 'Si tu n\'es pas sous la balle à temps, tu frappes en déséquilibre ou trop en arrière.', correction: 'Recule en pas chassés, de profil, dès le départ du lob. Arrive avant la balle.', exos: ['D04', 'M12'], critere: { exo: 'M12', seuil: 0.8, texte: '16 attrapes bien placées sur 20' } },
      trop_fort: { titre: 'Trop de puissance, pas assez de contrôle', explication: 'À pleine puissance, le moindre écart d\'impact se paie au filet.', correction: 'Smash à 6/10 avec de l\'effet : la trajectoire compte plus que la vitesse.', exos: ['M13', 'T05'], critere: { exo: 'M13', seuil: 0.6, texte: '9 smashs contrôlés sur 15' } },
      mauvais_choix: { titre: 'Smash sur une balle à bandeja', explication: 'Un lob profond ne se smashe pas : tu frappes trop loin, trop bas.', correction: 'Lob profond = bandeja ou víbora pour garder le filet. Smash seulement sur lob court.', exos: ['M10', 'D05'], critere: { exo: 'M10', seuil: 0.5, texte: '10 bandejas sur 20' } }
    } },
  { id: 'smash_revient', titre: 'Mon smash revient de la vitre et on me contre', mots: ['smash', 'revient', 'vitre', 'contre', 'renvoie'], comp: 'sma',
    questions: [
      { q: 'Où vises-tu en général ?', o: [
        { t: 'Au centre, le plus fort possible', h: ['plat_centre'] }, { t: 'Vers les côtés', h: ['pas_effet'] }] },
      { q: 'Après ton smash, où es-tu ?', o: [
        { t: 'Je reste où j\'ai frappé', h: ['pas_retour'] }, { t: 'Je remonte au filet', h: ['plat_centre'] }] },
      { q: 'Sur quels lobs smashes-tu ?', o: [
        { t: 'Sur presque tous', h: ['mauvais_choix'] }, { t: 'Surtout les courts', h: ['pas_effet'] }] }
    ],
    hyp: {
      plat_centre: { titre: 'Smash à plat au centre', explication: 'Un smash fort et à plat rebondit sur la vitre du fond et revient haut au milieu : l\'adversaire n\'a qu\'à le cueillir.', correction: 'Vise la vitre latérale (par 3) ou les pieds, avec de l\'effet.', exos: ['T05', 'M13'], critere: { exo: 'T05', seuil: 0.4, texte: '6 touches de vitre latérale sur 15' } },
      pas_effet: { titre: 'Pas assez d\'effet', explication: 'Sans effet, la balle ne sort pas du terrain après la vitre.', correction: 'Ajoute du lifté ou du coupé, et vise le rebond près de la ligne de service.', exos: ['M13', 'T05'], critere: { exo: 'M13', seuil: 0.6, texte: '9 smashs contrôlés sur 15' } },
      pas_retour: { titre: 'Pas de retour au filet', explication: 'Si la balle revient, tu n\'es plus en position et l\'adversaire prend le filet.', correction: 'Juste après l\'impact, premier pas vers le filet puis split-step.', exos: ['D04'], critere: null },
      mauvais_choix: { titre: 'Smash sur des lobs à bandeja', explication: 'Smasher un lob profond n\'a presque aucune chance de finir le point.', correction: 'Lob profond = bandeja. Garde le smash pour les lobs courts.', exos: ['M10', 'T07'], critere: { exo: 'M10', seuil: 0.5, texte: '10 bandejas sur 20' } }
    } },
  { id: 'bandeja', titre: 'Ma bandeja ou ma víbora finit dans le filet ou se fait contrer', mots: ['bandeja', 'vibora', 'víbora', 'contr'], comp: 'ban',
    questions: [
      { q: 'Le plus souvent, la balle…', o: [
        { t: 'Finit dans le filet', h: ['impact_bas'] }, { t: 'Passe mais sans danger', h: ['pas_coupe'] }, { t: 'Revient de la vitre du fond', h: ['trop_fort'] }] },
      { q: 'Au moment de frapper, tu es…', o: [
        { t: 'Plutôt de face', h: ['placement'] }, { t: 'De profil, main libre pointée', h: ['pas_coupe'] }] }
    ],
    hyp: {
      impact_bas: { titre: 'Impact trop bas', explication: 'La balle est frappée sous la tête : elle part vers le bas.', correction: 'Impact haut, devant l\'épaule.', exos: ['M12', 'M10'], critere: { exo: 'M12', seuil: 0.8, texte: '16/20' } },
      pas_coupe: { titre: 'Pas assez de coupé ou de direction', explication: 'Sans effet ni direction, la balle arrive facile à l\'adversaire.', correction: 'Tamis ouvert, geste de haut en bas, vise le coin et la vitre latérale.', exos: ['M10', 'T07'], critere: { exo: 'M10', seuil: 0.5, texte: '10/20' } },
      trop_fort: { titre: 'Trop de vitesse', explication: 'Une bandeja trop forte rebondit sur la vitre du fond et revient.', correction: 'Vitesse moyenne : la bandeja sert à garder le filet.', exos: ['M10', 'D05'], critere: { exo: 'M10', seuil: 0.5, texte: '10/20' } },
      placement: { titre: 'Pas de profil', explication: 'De face, le bras fait tout le travail et le geste devient imprécis.', correction: 'Mets-toi de profil en pas chassés dès le départ du lob.', exos: ['D05', 'D04'], critere: null }
    } },
  { id: 'volee', titre: 'Je rate mes volées', mots: ['volée', 'volee', 'volées'], comp: 'vol',
    questions: [
      { q: 'Tes volées ratées partent…', o: [
        { t: 'Dans le filet', h: ['raquette_basse'] }, { t: 'Dehors ou trop long', h: ['geste_ample'] }, { t: 'Sans danger, l\'adversaire contre', h: ['pas_place'] }] },
      { q: 'Ton geste de volée ressemble à…', o: [
        { t: 'Un coup droit raccourci', h: ['geste_ample'] }, { t: 'Un petit bloc', h: ['pas_place', 'raquette_basse'] }] }
    ],
    hyp: {
      raquette_basse: { titre: 'Raquette trop basse', explication: 'Tête de raquette sous le poignet : la volée part vers le bas.', correction: 'Raquette haute en attente, plie les jambes sur les balles basses.', exos: ['M04', 'M03'], critere: { exo: 'M04', seuil: 0.5, texte: '10/20' } },
      geste_ample: { titre: 'Geste trop ample', explication: 'Une volée se joue en bloc. Un grand geste rend le contrôle difficile.', correction: 'Geste court, poignet ferme, frappe devant toi.', exos: ['M02', 'M03'], critere: { exo: 'M03', seuil: 20, texte: '20 volées alternées de suite' } },
      pas_place: { titre: 'Volées sans intention', explication: 'Une volée au centre, à mi-hauteur, se contre facilement.', correction: 'Vise les pieds ou les angles.', exos: ['M04', 'P01'], critere: { exo: 'M04', seuil: 0.5, texte: '10/20' } }
    } },
  { id: 'fond', titre: 'Je fais trop de fautes directes en fond de court', mots: ['faute', 'fautes', 'régularité', 'regularite'], comp: 'reg',
    questions: [
      { q: 'Tes fautes arrivent surtout…', o: [
        { t: 'Quand j\'essaie d\'accélérer', h: ['vitesse'] }, { t: 'Quand je suis en retard', h: ['retard'] }, { t: 'Plutôt en revers', h: ['revers'] }] },
      { q: 'Elles partent…', o: [
        { t: 'Dans le filet', h: ['retard'] }, { t: 'Dehors', h: ['vitesse'] }] }
    ],
    hyp: {
      vitesse: { titre: 'Mauvais choix de vitesse', explication: 'Au padel, le fond de court sert à construire : accélérer depuis le fond donne surtout des fautes.', correction: 'Vitesse moyenne, balles basses, attends la balle facile.', exos: ['M05', 'M07'], critere: { exo: 'M07', seuil: 20, texte: '20 frappes alternées de suite' } },
      retard: { titre: 'Préparation tardive', explication: 'Frappe en retard = balle derrière toi = filet ou sortie.', correction: 'Split-step à chaque frappe adverse, raquette préparée tôt.', exos: ['D02', 'M07'], critere: { exo: 'M07', seuil: 20, texte: '20 frappes alternées de suite' } },
      revers: { titre: 'Revers fragile', explication: 'Le revers concentre souvent les fautes.', correction: 'Épaules tournées tôt, frappe devant le pied avant.', exos: ['M06', 'M09'], critere: { exo: 'M06', seuil: 25, texte: '25 revers de suite' } }
    } },
  { id: 'vitre', titre: 'Je panique sur les balles qui touchent la vitre', mots: ['vitre', 'panique', 'mur du fond'], comp: 'vit',
    questions: [
      { q: 'Ce qui te gêne le plus…', o: [
        { t: 'Je suis trop près de la vitre', h: ['trop_pres'] }, { t: 'Je ne sais pas où la balle va ressortir', h: ['lecture'] }, { t: 'Je la remets mais l\'adversaire attaque', h: ['choix'] }] }
    ],
    hyp: {
      trop_pres: { titre: 'Trop près de la vitre', explication: 'Collé à la vitre, tu n\'as plus de place pour frapper.', correction: 'Garde 2 m : recule avec la balle, puis avance avec elle.', exos: ['T02', 'D03'], critere: { exo: 'T02', seuil: 0.6, texte: '12/20' } },
      lecture: { titre: 'Lecture du rebond', explication: 'L\'angle de sortie se lit avec l\'expérience : il faut beaucoup de répétitions.', correction: 'Lance-toi des balles à différentes forces et observe la sortie avant de frapper.', exos: ['T02', 'T04'], critere: { exo: 'T02', seuil: 0.6, texte: '12/20' } },
      choix: { titre: 'Défense trop courte', explication: 'Une sortie de vitre à mi-hauteur donne une volée facile.', correction: 'Défends en lob profond ou en balle basse lente.', exos: ['T03', 'P04'], critere: { exo: 'T03', seuil: 0.5, texte: '10/20' } }
    } },
  { id: 'statique', titre: 'Je suis statique ou souvent en retard', mots: ['statique', 'retard', 'lent', 'placé', 'place'], comp: 'dep',
    questions: [
      { q: 'Pendant la frappe adverse, tu…', o: [
        { t: 'Attends sur les talons', h: ['split'] }, { t: 'Bouges mais mal', h: ['replacement'] }] },
      { q: 'Avec ton partenaire…', o: [
        { t: 'On laisse des trous au centre', h: ['binome'] }, { t: 'On bouge ensemble', h: ['split'] }] }
    ],
    hyp: {
      split: { titre: 'Pas de split-step', explication: 'Sans petit saut au moment de la frappe adverse, le premier pas est lent.', correction: 'Split-step à chaque frappe adverse.', exos: ['D02', 'D07'], critere: null },
      replacement: { titre: 'Replacement absent', explication: 'Après ta frappe, tu restes où tu es.', correction: 'Revenir au centre de ta zone après chaque coup, en pas chassés.', exos: ['D03', 'M07'], critere: { exo: 'M07', seuil: 20, texte: '20 frappes alternées' } },
      binome: { titre: 'Déplacement en binôme', explication: 'Au padel, les deux joueurs bougent ensemble : avancer et reculer à deux.', correction: 'Bougez « reliés par une corde », fixez qui prend le centre.', exos: ['Q01'], critere: null }
    } },
  { id: 'lob_court', titre: 'Mes lobs sont trop courts', mots: ['lob', 'court'], comp: 'lob',
    questions: [
      { q: 'Ton lob part…', o: [
        { t: 'Trop bas, l\'adversaire smashe', h: ['geste'] }, { t: 'Haut mais court', h: ['jambes'] }] }
    ],
    hyp: {
      geste: { titre: 'Geste qui ne monte pas', explication: 'Sans passer sous la balle, le lob reste bas.', correction: 'Raquette sous la balle, tamis ouvert, fin du geste vers le ciel.', exos: ['M16', 'T06'], critere: { exo: 'T06', seuil: 0.55, texte: '11/20' } },
      jambes: { titre: 'Pas assez de jambes', explication: 'La profondeur vient de la poussée des jambes, pas du bras.', correction: 'Pousse vers le haut avec les jambes en frappant.', exos: ['T06', 'T03'], critere: { exo: 'T06', seuil: 0.55, texte: '11/20' } }
    } },
  { id: 'finir', titre: 'Je n\'arrive pas à finir les points', mots: ['finir', 'conclure', 'tuer', 'gagner le point'], comp: 'sma',
    questions: [
      { q: 'Quand tu rates une balle facile, c\'est…', o: [
        { t: 'Un smash dans le filet', h: ['smash_filet'] }, { t: 'Un smash qui revient de la vitre', h: ['smash_revient'] }, { t: 'Une volée sans danger', h: ['volee'] }] }
    ],
    hyp: {
      smash_filet: { titre: 'Smash dans le filet', explication: 'Problème de point d\'impact le plus souvent.', correction: 'Lance le diagnostic « Mes smashs finissent dans le filet ».', exos: ['M12', 'M13'], critere: { exo: 'M12', seuil: 0.8, texte: '16/20' } },
      smash_revient: { titre: 'Smash à plat au centre', explication: 'La vitre te rend la balle.', correction: 'Smash par 3 ou dans les pieds.', exos: ['T05', 'D04'], critere: { exo: 'T05', seuil: 0.4, texte: '6/15' } },
      volee: { titre: 'Volées sans intention', explication: 'Une volée forte à mi-hauteur se contre ; une volée basse et angulée finit.', correction: 'Vise les pieds et les angles.', exos: ['M04', 'P01'], critere: { exo: 'M04', seuil: 0.5, texte: '10/20' } }
    } }
];

/* Questionnaire comportemental : chaque option donne un score indicatif sur 10.
   gate : question préalable « tu joues ce coup ? » ; jamais → score 1, détail sauté. */
const QUESTIONNAIRE = [
  { comp: 'cd', q: 'En échange de fond de court, ton coup droit…', o: [
    ['Fait souvent la faute après 3-4 échanges', 3], ['Tient l\'échange mais sans faire mal', 5], ['Tient et varie (lob, chiquita, accélération)', 7], ['Construit le point, même sous pression', 9]],
    suivi: { seuil: 5, q: 'Quand il rate, c\'est plutôt…', o: [['Dans le filet', 'fond'], ['Dehors', 'fond'], ['En retard', 'statique']] } },
  { comp: 'rv', q: 'Et ton revers…', o: [
    ['Fait souvent la faute après 3-4 échanges', 3], ['Tient l\'échange mais sans faire mal', 5], ['Tient et varie', 7], ['Construit le point, même sous pression', 9]],
    suivi: { seuil: 5, q: 'Quand il rate, c\'est plutôt…', o: [['Dans le filet', 'fond'], ['Dehors', 'fond'], ['En retard', 'statique']] } },
  { comp: 'vol', q: 'Tes volées…', o: [
    ['Partent souvent dans le filet ou dehors', 3], ['Passent mais sans danger', 5], ['Sont placées (pieds, angles)', 7], ['Concluent les balles faciles et tiennent les difficiles', 9]],
    suivi: { seuil: 5, q: 'Quand elles ratent, c\'est plutôt…', o: [['Dans le filet', 'volee'], ['Trop long', 'volee'], ['Contrées par l\'adversaire', 'volee']] } },
  { comp: 'srv', q: 'Au service et au retour…', o: [
    ['Je fais des doubles fautes ou je rate des retours faciles', 3], ['Je mets la balle en jeu, sans plus', 5], ['Je place mon service et mes retours', 7], ['Je mets la pression dès le service ou le retour', 9]] },
  { comp: 'lob', q: 'Tes lobs…', o: [
    ['Sont souvent courts ou dehors', 3], ['Passent, mais l\'adversaire smashe souvent', 5], ['Me permettent de reprendre le filet', 7], ['Marchent même sous pression, en coupé ou lifté', 9]],
    suivi: { seuil: 5, q: 'Ils ratent plutôt…', o: [['Trop bas', 'lob_court'], ['Trop courts', 'lob_court']] } },
  { comp: 'vit', q: 'Quand la balle touche la vitre du fond…', o: [
    ['Je panique, je rate souvent', 2], ['Je la remets en jeu, en hauteur', 4], ['Je la remets proprement, en lob ou dans les pieds', 6], ['Je gère aussi les doubles vitres', 8]],
    suivi: { seuil: 4, q: 'Le plus gênant…', o: [['Je suis trop près de la vitre', 'vitre'], ['Je ne lis pas la sortie', 'vitre']] } },
  { comp: 'ban', gate: 'Tu joues la bandeja en match ?', q: 'Ta bandeja…', o: [
    ['Finit souvent dans le filet', 3], ['Passe mais sans effet, on me contre', 5], ['Me permet de garder le filet', 7], ['Est placée (grille, vitre) même sous pression', 9]],
    suivi: { seuil: 5, q: 'Quand elle rate…', o: [['Filet', 'bandeja'], ['Contrée', 'bandeja'], ['Revient de la vitre', 'bandeja']] } },
  { comp: 'vib', gate: 'Tu joues la víbora en match ?', minAnc: 1, q: 'Ta víbora…', o: [
    ['Finit souvent dans le filet', 3], ['Passe mais sans danger', 5], ['Met la pression', 7], ['Est un coup gagnant régulier', 9]] },
  { comp: 'sma', gate: 'Tu smashes en match ?', q: 'Ton smash…', o: [
    ['Finit souvent dans le filet ou dehors', 2], ['Part fort mais revient de la vitre', 4], ['Sort parfois par 3', 6], ['Sort régulièrement par 3 ou par 4', 8]],
    suivi: { seuil: 4, q: 'Le plus souvent…', o: [['Dans le filet', 'smash_filet'], ['Revient de la vitre et on me contre', 'smash_revient']] } },
  { comp: 'dep', q: 'Tes déplacements…', o: [
    ['Je suis souvent en retard ou statique', 3], ['J\'arrive à temps mais mal placé', 5], ['Je suis bien placé la plupart du temps', 7], ['Explosif, split-step à chaque frappe adverse', 9]] },
  { comp: 'pos', q: 'Ton placement et ta tactique…', o: [
    ['Je ne sais pas trop où me placer', 3], ['Je monte au filet mais je recule mal', 5], ['Je bouge en binôme avec mon partenaire', 7], ['Je lis le jeu et j\'anticipe', 9]] },
  { comp: 'reg', q: 'Les fautes directes…', o: [
    ['Me coûtent la majorité de mes points perdus', 3], ['Arrivent surtout quand ça s\'accélère', 5], ['Sont rares, sauf sous grosse pression', 7], ['Je suis très régulier', 9]] }
];

const OBJECTIFS = [
  { id: 'reg', nom: 'Moins de fautes directes', comp: ['reg', 'cd', 'rv'] },
  { id: 'finir', nom: 'Finir mes points', comp: ['sma', 'vol', 'ban'] },
  { id: 'filet', nom: 'Mieux jouer au filet', comp: ['vol', 'ban', 'pos'] },
  { id: 'defense', nom: 'Mieux défendre', comp: ['vit', 'lob', 'dep'] },
  { id: 'aerien', nom: 'Coups aériens (bandeja, víbora, smash)', comp: ['ban', 'vib', 'sma'] },
  { id: 'complet', nom: 'Devenir complet', comp: [] },
  { id: 'tournoi', nom: 'Préparer un tournoi', comp: ['reg', 'srv'] }
];

const GLOSSAIRE = [
  ['Bandeja', 'Coup haut joué sur un lob, coupé, de vitesse moyenne. Il sert à garder le filet, pas à finir le point.'],
  ['Víbora', 'Bandeja plus agressive : la raquette frappe le côté de la balle, ce qui donne un effet latéral et une balle qui reste basse après la vitre.'],
  ['Smash par 3', 'Smash qui rebondit puis sort du terrain par la vitre latérale ou la grille (la balle « sort par 3 »).'],
  ['Smash par 4', 'Smash lifté, puissant, qui rebondit si haut qu\'il passe par-dessus la vitre du fond.'],
  ['Smash à plat', 'Smash puissant sans effet. Au centre, la vitre du fond le renvoie souvent : coup risqué.'],
  ['Chiquita', 'Balle lente et basse jouée depuis le fond vers les pieds des joueurs au filet.'],
  ['Bajada', 'Attaque d\'une balle qui ressort haut de la vitre du fond, frappée vers le bas.'],
  ['Sortie de vitre', 'Coup joué après que la balle a rebondi au sol puis sur une vitre.'],
  ['Double vitre', 'Balle qui touche deux vitres (fond et latérale) avant d\'être jouée.'],
  ['Contre-vitre', 'Frappe volontaire contre sa propre vitre pour renvoyer la balle chez l\'adversaire (coup de secours).'],
  ['Split-step', 'Petit saut au moment où l\'adversaire frappe, pour partir plus vite dans n\'importe quelle direction.'],
  ['Prise continentale', 'Prise « marteau » utilisée pour la volée, la bandeja et le smash.'],
  ['Lob', 'Balle haute qui passe au-dessus des joueurs au filet pour les faire reculer.'],
  ['Volée bloc', 'Volée courte, sans élan, qui renvoie la vitesse de la balle.'],
  ['Faute directe', 'Point perdu sur une erreur sans pression adverse réelle.']
];

const FILMER = [
  'Filme de profil, perpendiculaire à ta direction de frappe : c\'est l\'angle qui montre le point d\'impact.',
  'Téléphone à hauteur de hanche, à 3-4 m, en mode paysage, ton corps entier et la balle dans le cadre.',
  '20-30 secondes par exercice, une vidéo par exercice.',
  'De jour si possible : le soir, la balle devient floue.',
  'Pour les coups hauts, ajoute une prise de face pour vérifier que tu es bien de profil.',
  'Compare tes vidéos à quelques semaines d\'écart, dans les mêmes conditions.'
];

const DATA = { SKILLS, ENVS, ENV_COMPAT, MATERIEL, EXERCISES, PROGRAMS, CAUSES, DIAGNOSTICS, QUESTIONNAIRE, OBJECTIFS, GLOSSAIRE, FILMER };
if (typeof module !== 'undefined' && module.exports) module.exports = DATA;
else root.PADEL_DATA = DATA;
})(this);
