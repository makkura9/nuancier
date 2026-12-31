// Tous les seuils et réglages de l'appli, à un seul endroit.

// Écart entre deux nuances (CIEDE2000) et usage dans les questions.
export const ECARTS = {
  voisines: 5, //   moins de 5 : « voisines », jamais opposées dans une question
  difficile: 10, // de 5 à 10 : niveau difficile
  moyen: 20 //      de 10 à 20 : niveau moyen ; au-delà : niveau facile
};

export const NIVEAUX = ['facile', 'moyen', 'difficile'];

// Accord entre les sources d'une même nuance.
export const SOURCES = {
  accord: 10, //          en dessous, deux sources se confirment
  desaccordFranc: 20, //  au-delà, une source contredit franchement la valeur retenue
  accordDifficile: 5 //   accord exigé pour entrer au niveau difficile, sauf valeur arbitrée
};

export const CATALOGUE = {
  paliers: 6,
  nuancesParPalier: 20,
  familles: [
    'rouges',
    'roses',
    'oranges',
    'jaunes',
    'verts',
    'bleus',
    'violets',
    'bruns',
    'beiges et blancs',
    'gris et noirs'
  ]
};

// La nuance qui représente chaque famille dans les menus.
export const EMBLEMES = {
  rouges: 'rouge-cerise',
  roses: 'rose-bonbon',
  oranges: 'mandarine',
  jaunes: 'bouton-d-or',
  verts: 'vert-gazon',
  bleus: 'azur',
  violets: 'mauve',
  bruns: 'chocolat',
  'beiges et blancs': 'vanille',
  'gris et noirs': 'gris-souris'
};

// Le gris neutre de tous les écrans où l'on juge une couleur. Aucune nuance ne s'y confond.
export const FOND = '#b4b4b4';

export const PARTIE = {
  questions: 10,
  tirages: 20 // pour trier et l'intrus : on tire jusqu'à 20 questions, et on garde la plus neuve
};

// En dessous de ce nombre de questions différentes, l'appli grise le choix.
export const VARIETE_MINIMALE = 4;

export const QUIZ = { choix: 4 };

// Quelles mauvaises réponses tirer ? Celles qui trompent : chaque critère multiplie les chances de sortir.
export const PIEGES = {
  auNiveau: 3, //        exactement au niveau demandé
  parente: 3, //         de la même famille que la bonne réponse
  parenteImposee: 8, //  de même, quand le joueur a choisi de travailler cette famille
  proximite: 3 //        deux fois plus proche : 2³ = 8 fois plus de chances
};

export const RECREER = {
  penalite: 4, //      points perdus par unité d'écart : score = 100 − 4 × écart
  reussite: 60, //     score à partir duquel la nuance compte comme réussie (écart de 10)
  ecartDepart: 25, //  le gris de départ est au moins à cette distance : valider sans rien toucher rapporte 0
  ecartFond: 10, //    et il se détache du gris de l'écran
  ecartTeinte: 60, //  la teinte de départ, invisible sur un gris, est à 60° au moins de la bonne
  ecartSosie: 10, //   un essai plus proche d'une autre nuance lui « ressemble » en dessous de cet écart
  // Où écrire ces mots le long du curseur de teinte, en degrés : là où se trouvent les familles du catalogue
  teintes: { rouge: 0, jaune: 55, vert: 115, bleu: 210, violet: 280, rose: 330 }
};

// Trier : différence minimale entre deux nuances qui se suivent dans l'ordre attendu.
export const TRIER = {
  nuances: 5,
  clarte: { facile: 0.12, moyen: 0.08, difficile: 0.05 }, // clarté OKLCH, de 0 à 1
  teinte: { facile: 30, moyen: 20 }, //                     teinte OKLCH, en degrés ; plus serré, l'ordre se discute
  clarteMixte: { facile: 0.15 }, // entre familles, une couleur vive paraît plus claire qu'elle n'est : écart plus grand
  chromaTeinte: 0.09, //   en dessous, la teinte se voit mal
  arcTeinte: 180, //       au-delà d'un demi-tour, l'autre chemin serait plus court
  familles: ['rouges', 'roses', 'oranges', 'jaunes', 'verts', 'bleus', 'violets'] // pour le tri par teinte
};

export const INTRUS = {
  memeFamille: 3,
  marge: 1.5, //        l'intrus est au moins 1,5 fois plus isolé que chacune des trois autres
  ecartFamille: 10 //   et il ne ressemble à aucune nuance de leur famille, même absente de la question
};

// Explications : différences en unités OKLCH. Celles de vivacité et de teinte comptent double, l'œil y est plus sensible.
export const EXPLICATION = {
  poidsVivacite: 2,
  poidsTeinte: 2,
  poidsReflet: 4, //     un reflet coloré face à un gris neutre est ce qu'on remarque d'abord
  minimum: 0.02, //      en dessous, on n'en parle pas
  minimumTeinte: 0.03,
  part: 0.25, //         ni si elle pèse moins du quart de la différence principale
  un_peu: 0.06, //       en dessous : « un peu plus... »
  nettement: 0.17, //    au-delà : « nettement plus... »
  rotationMaximale: 60, // au-delà, on ne dit plus « tire vers le jaune », mais « c'est un vert, l'autre un rose »
  presqueGris: 0.04, //  chroma en dessous duquel une couleur est un gris ou un blanc à peine teinté
  encoreVive: 0.1, //    chroma au-dessus duquel une couleur moins vive n'est pas « grise » pour autant
  essaiParfait: 2 //     écart en dessous duquel un essai est « presque identique »
};
