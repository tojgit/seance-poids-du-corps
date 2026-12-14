// Pilates — exercices du tapis, rythmes de respiration et rappels du souffle (chargé après exercices.js)
// Sources : les 34 exercices du tapis de Joseph Pilates (« Return to Life Through Contrology »),
// les exercices de base enseignés aujourd'hui aux débutants, et les principes de respiration du Pilates :
// respiration latérale (inspire par le nez en ouvrant les côtes sur les côtés et dans le dos,
// expire par la bouche en refermant les côtes et en rentrant le nombril), inspiration pour préparer
// et allonger la colonne, expiration pendant l'effort pour activer le centre, sans jamais bloquer le souffle.

// Nouveaux exercices. « souffle » : le rythme de respiration de l'exercice, affiché et annoncé.
Object.assign(EX,{
  respLaterale:{name:"Respiration latérale",desc:"Assis en tailleur ou allongé genoux pliés, mains posées sur les côtes. Inspire par le nez en ouvrant les côtes sur les côtés et dans le dos, sans gonfler le ventre. Expire longuement par la bouche en refermant les côtes et en rentrant doucement le nombril vers la colonne.",cues:["Les mains sentent les côtes s'écarter, puis se resserrer","Épaules basses et relâchées","Expiration plus longue que l'inspiration"],easy:"Une main sur le ventre, une sur les côtes, sans chercher l'amplitude",hard:"Garde le nombril rentré même pendant l'inspiration",souffle:"Inspire par le nez, les côtes s'ouvrent sur les côtés. Expire par la bouche, le nombril rentre."},
  basculeBassin:{name:"Bascule du bassin",desc:"Allongé sur le dos, genoux pliés, pieds à plat. Bascule doucement le bassin pour plaquer le bas du dos au sol, puis reviens en position neutre, avec un petit espace sous les lombaires. Le mouvement est petit et part des abdominaux profonds.",cues:["Seul le bassin bouge, le haut du corps reste posé","Mouvement petit et précis","Repère la position neutre pour la suite"],easy:"Amplitude encore plus petite",hard:"Garde le bas du dos plaqué 3 respirations",souffle:"Expire pour plaquer le bas du dos, inspire pour revenir au neutre."},
  enroulementBassin:{name:"Enroulement du bassin",desc:"Allongé sur le dos, genoux pliés, pieds à plat largeur de hanches. Bascule le bassin puis décolle la colonne vertèbre par vertèbre jusqu'à la ligne genoux, hanches, épaules. Redescends en déroulant le dos du haut vers le bas.",cues:["Déroule une vertèbre à la fois","Poids sur les pieds, pas sur la nuque","Le bassin arrive en dernier au sol"],easy:"Monte seulement le bas du dos",hard:"En haut, tends une jambe vers le plafond (pont sur les épaules)",souffle:"Inspire pour préparer. Expire pour enrouler et monter, inspire en haut, expire pour dérouler."},
  chestLift:{name:"Enroulement du buste",desc:"Allongé sur le dos, genoux pliés, mains derrière la tête. Enroule la tête, la nuque et le haut du dos jusqu'à décoller la pointe des omoplates, regard vers les cuisses, puis redescends lentement.",cues:["La tête repose dans les mains, la nuque ne tire pas","Côtes qui descendent vers le bassin","Bas du dos stable au sol"],easy:"Bras tendus le long du corps",hard:"Ajoute une rotation du buste vers chaque genou",souffle:"Inspire pour préparer, expire en enroulant le buste, inspire en haut, expire pour redescendre."},
  toeTaps:{name:"Toe taps (pointes de pied)",desc:"Allongé sur le dos, jambes en table (genoux au-dessus des hanches, tibias parallèles au sol). Descends une jambe pour toucher le sol du bout du pied, remonte, puis l'autre.",cues:["Le bas du dos ne se creuse pas","Le genou garde le même angle","Bassin parfaitement stable"],easy:"Un pied posé au sol pendant que l'autre bouge",hard:"Descends les deux jambes ensemble",souffle:"Inspire en haut, expire en descendant la jambe, inspire pour la remonter."},
  cercleJambe:{sides:true,name:"Cercles de jambe",desc:"Allongé sur le dos, une jambe tendue vers le plafond, l'autre tendue au sol ou pliée. Dessine des cercles de taille moyenne avec la jambe levée, 5 dans un sens puis 5 dans l'autre, sans bouger le bassin. Change de jambe à mi-temps.",cues:["Bassin immobile, comme posé dans du ciment","Cercles contrôlés, pas trop grands","Jambe longue, pied allongé"],easy:"Jambe d'appui pliée, petits cercles",hard:"Cercles plus grands, jambe d'appui tendue",souffle:"Inspire sur la moitié du cercle, expire pour le finir."},
  rouleBalle:{name:"Rouler comme une balle",desc:"Assis, genoux contre la poitrine, mains sur les tibias, pieds décollés, dos arrondi en boule. Roule en arrière jusqu'aux omoplates, puis reviens en équilibre sans poser les pieds.",cues:["Garde la même forme de boule tout le long","Ne roule pas sur la nuque","Reviens en équilibre, pieds décollés"],easy:"Petit balancement, sans rouler jusqu'aux omoplates",hard:"Talons plus près des fesses, boule plus serrée",souffle:"Inspire pour rouler en arrière, expire pour revenir en équilibre."},
  etirementJambe:{name:"Étirement d'une jambe",desc:"Allongé, tête et épaules décollées. Ramène un genou vers la poitrine, mains sur le tibia, l'autre jambe tendue en diagonale. Change de jambe en alternant de façon fluide.",cues:["Le haut du dos reste décollé","Bas du dos collé au sol","Jambe tendue à la hauteur qui garde le dos stable"],easy:"Tête posée, jambe tendue plus haute",hard:"Jambe tendue plus basse, rythme régulier",souffle:"Inspire sur deux changements de jambe, expire sur les deux suivants."},
  etirementDouble:{name:"Étirement des deux jambes",desc:"Allongé, tête et épaules décollées, genoux vers la poitrine, mains sur les tibias. Tends en même temps bras et jambes en diagonale, fais un cercle avec les bras, puis ramène les genoux et les mains.",cues:["Le centre reste immobile","Tends loin, sans creuser le dos","Le regard reste sur le ventre"],easy:"Jambes tendues vers le plafond",hard:"Jambes tendues plus bas",souffle:"Inspire en t'étirant, expire en ramenant les genoux."},
  ciseaux:{name:"Ciseaux",desc:"Allongé, tête et épaules décollées, les deux jambes tendues vers le plafond. Attrape une jambe vers toi pendant que l'autre descend, puis inverse, comme des ciseaux.",cues:["Jambes tendues, pieds allongés","Bassin stable","Épaules loin des oreilles"],easy:"Genoux légèrement pliés, tête posée",hard:"Descends la jambe basse plus près du sol",souffle:"Inspire sur un changement, expire sur le suivant. Deux temps, deux temps."},
  crissCross:{name:"Criss-cross",desc:"Allongé, mains derrière la tête, épaules décollées, jambes en table. Tends une jambe en tournant le buste pour amener l'épaule opposée vers le genou plié, puis change de côté.",cues:["C'est le buste qui tourne, pas les coudes","Les coudes restent ouverts","Bassin immobile"],easy:"Pieds posés au sol, seule la rotation du buste",hard:"Tiens 2 s à chaque rotation",souffle:"Expire en tournant, inspire en passant par le centre."},
  spineStretch:{name:"Étirement de la colonne",desc:"Assis, jambes tendues un peu plus larges que les hanches, pieds fléchis, bras tendus devant à hauteur d'épaules. Grandis-toi, puis enroule le dos vers l'avant, vertèbre par vertèbre. Redresse-toi en déroulant jusqu'à être bien droit.",cues:["Le bassin reste vertical, c'est le dos qui s'enroule","Pense à passer au-dessus d'un ballon","Grandis-toi à chaque retour"],easy:"Genoux pliés, ou assis sur un coussin",hard:"Pousse plus loin, en gardant les fesses ancrées",souffle:"Inspire pour te grandir, expire en t'enroulant vers l'avant, inspire pour te redresser."},
  scie:{name:"La scie",desc:"Assis, jambes écartées et tendues, bras ouverts sur les côtés. Tourne le buste vers une jambe, puis penche-toi pour amener la main opposée vers le petit orteil, comme une scie. Redresse-toi, reviens au centre et change de côté.",cues:["Les deux fesses restent au sol","Tourne d'abord, penche ensuite","Le bras arrière s'étire vers l'arrière"],easy:"Genoux légèrement pliés",hard:"Trois petites poussées vers l'avant en fin de mouvement",souffle:"Inspire pour tourner, expire en te penchant, inspire pour te redresser."},
  spineTwist:{name:"Torsion assise",desc:"Assis, jambes tendues et serrées, pieds fléchis, bras ouverts en croix. Grandis-toi, puis tourne le buste d'un côté en deux petits temps, reviens au centre et tourne de l'autre côté.",cues:["Le bassin ne bouge pas","Grandis-toi avant chaque rotation","Les bras suivent les épaules"],easy:"Assis en tailleur, ou sur un coussin",hard:"Plus lent, en tenant 2 s en rotation",souffle:"Inspire pour te grandir, expire en tournant, inspire pour revenir au centre."},
  cygnePrep:{name:"Le cygne",desc:"Allongé sur le ventre, mains au sol près des épaules, coudes serrés. Allonge la colonne et décolle la tête, puis la poitrine, en poussant légèrement dans les mains, sans écraser le bas du dos. Redescends en allongeant.",cues:["Le pubis reste au sol","Les épaules glissent vers les hanches","Nuque dans le prolongement du dos"],easy:"Décolle seulement la tête et le haut de la poitrine",hard:"Monte plus haut, bras presque tendus",souffle:"Inspire en t'allongeant et en montant, expire pour redescendre."},
  battementJambe:{name:"Battement d'une jambe",desc:"Allongé sur le ventre, appui sur les avant-bras, poitrine soulevée, jambes tendues. Plie un genou pour amener le talon vers la fesse en deux petits battements, puis alterne les jambes.",cues:["Le ventre est rentré, le bas du dos protégé","Coudes sous les épaules","Hanches posées au sol"],easy:"Front posé sur les mains",hard:"Jambe qui remonte à peine du sol entre deux battements",souffle:"Inspire sur une jambe, expire sur l'autre."},
  teaser:{name:"Teaser",desc:"Allongé, jambes tendues en diagonale, bras au-dessus de la tête. Enroule le buste en même temps que tu montes les jambes pour former un V en équilibre sur les fesses, bras tendus vers les pieds. Redescends en déroulant.",cues:["Équilibre sur les ischions, pas en arrière","Poitrine ouverte en haut","Monte et descends sans élan"],easy:"Une jambe au sol genou plié, l'autre tendue",hard:"Monte et descends les jambes en restant en V",souffle:"Inspire pour préparer, expire en montant en V, inspire en haut, expire pour redescendre."},
  sirene:{sides:true,name:"La sirène",desc:"Assis jambes pliées sur le côté, une main posée au sol. Lève l'autre bras et penche-toi vers la main au sol pour étirer tout le flanc. Reviens et penche-toi de l'autre côté. Change de côté à mi-temps.",cues:["Les deux fesses restent ancrées","Grandis-toi avant de t'incliner","Respire dans le flanc étiré"],easy:"Assis en tailleur",hard:"Ajoute une rotation du buste vers le sol",souffle:"Inspire en levant le bras, expire en t'inclinant, inspire pour revenir."},
  coquillage:{sides:true,name:"Le coquillage",desc:"Allongé sur le côté, tête sur le bras, genoux pliés, talons alignés avec les fesses. Garde les pieds serrés et ouvre le genou du dessus comme un coquillage, puis referme lentement. Change de côté à mi-temps.",cues:["Le bassin ne bascule pas en arrière","Pieds collés","Mouvement lent, ouverture moyenne"],easy:"Ouverture plus petite",hard:"Décolle les pieds du sol pendant l'ouverture",souffle:"Expire en ouvrant le genou, inspire en refermant."},
  sideKick:{sides:true,name:"Battement latéral",desc:"Allongé sur le côté, jambes légèrement en avant du corps, tête sur la main. Lève un peu la jambe du dessus, envoie-la vers l'avant en deux petits battements, puis vers l'arrière en allongeant. Change de côté à mi-temps.",cues:["Hanches empilées, le buste ne roule pas","Ventre rentré","La jambe reste à hauteur de hanche"],easy:"Petits mouvements, sans battements",hard:"Avant-bras au sol, buste plus haut",souffle:"Inspire en envoyant la jambe devant, expire en l'allongeant derrière."},
  legPullFront:{name:"Planche jambe levée",desc:"En planche sur les mains, bras tendus, corps aligné. Lève une jambe tendue de quelques centimètres sans bouger le bassin, repose-la, puis l'autre.",cues:["Corps aligné de la tête aux talons","Épaules au-dessus des poignets","Le bassin ne penche pas"],easy:"Planche sur les genoux, sans lever de jambe",hard:"Tiens 2 s la jambe levée",souffle:"Inspire en planche, expire en levant la jambe, inspire pour la reposer."}
});

// Rythme de respiration des exercices déjà présents, utilisés dans la séance de Pilates
const SOUFFLES={
  cent:"Inspire sur cinq battements de bras, expire sur cinq battements.",
  roule:"Inspire pour lever les bras, expire en t'enroulant vers l'avant, inspire puis expire pour redescendre.",
  natation:"Inspire sur cinq battements, expire sur cinq battements.",
  jambeLat:"Expire en levant la jambe, inspire en la redescendant.",
  pont:"Expire en montant le bassin, inspire pour redescendre.",
  pontUneJambe:"Expire en montant le bassin, inspire pour redescendre.",
  deadBug:"Expire en allongeant bras et jambe, inspire pour revenir.",
  hollow:"Respire calmement dans les côtes, sans relâcher le ventre.",
  planteLat:"Respire dans les côtes, sans bloquer, le ventre reste rentré.",
  planche:"Respire dans les côtes, sans bloquer, le ventre reste rentré.",
  superman:"Expire en décollant, inspire en redescendant.",
  cobra:"Inspire en t'allongeant et en montant, expire pour redescendre.",
  birdDog:"Expire en allongeant bras et jambe, inspire pour revenir.",
  torsion:"Expire en laissant tomber les genoux, inspire pour revenir.",
  chatVache:"Inspire en creusant le dos, expire en l'arrondissant.",
  aiguille:"Inspire en ouvrant le bras, expire en le passant dessous.",
  stDos:"Respire lentement dans le dos, relâche à chaque expiration.",
  stFessier:"Relâche un peu plus à chaque expiration.",
  pigeon:"Relâche un peu plus à chaque expiration.",
  respiration:"Inspire sur quatre temps, expire sur six temps.",
  bras:"Respire de façon régulière, sans bloquer.",
  hanches:"Respire de façon régulière, sans bloquer."
};
Object.keys(SOUFFLES).forEach(k=>{if(EX[k]&&!EX[k].souffle)EX[k].souffle=SOUFFLES[k];});
// Le Cent : on garde les bras qui pompent, avec la respiration classique 5 + 5
if(EX.cent)EX.cent.cues=["Inspire sur cinq battements, expire sur cinq","Menton légèrement rentré, dos bas collé au sol","Bras qui pompent, épaules basses"];

// Zones travaillées (statistiques)
const PILATES_ZONES={respLaterale:"Mobilité & étirements",basculeBassin:"Abdos",enroulementBassin:"Fessiers",chestLift:"Abdos",toeTaps:"Abdos",cercleJambe:"Abdos",rouleBalle:"Abdos",etirementJambe:"Abdos",etirementDouble:"Abdos",ciseaux:"Abdos",crissCross:"Abdos",spineStretch:"Mobilité & étirements",scie:"Mobilité & étirements",spineTwist:"Abdos",cygnePrep:"Dos",battementJambe:"Dos",teaser:"Abdos",sirene:"Mobilité & étirements",coquillage:"Fessiers",sideKick:"Fessiers",legPullFront:"Abdos"};

// Rappels du souffle pendant les positions de Pilates : courts, et jamais en même temps qu'une autre annonce
const RAPPELS_SOUFFLE=[
  "N'oublie pas de respirer.",
  "Inspire par le nez, les côtes s'ouvrent sur les côtés.",
  "Expire par la bouche pendant l'effort.",
  "Le nombril rentre vers la colonne à chaque expiration.",
  "Ne bloque pas ta respiration.",
  "Grandis-toi à l'inspiration, gaine-toi à l'expiration.",
  "Épaules basses, souffle long.",
  "Garde le rythme de ton souffle, lent et régulier."
];
const RAPPEL_TOUTES_S=22;
