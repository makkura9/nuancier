// Tous les seuils et réglages de l'appli, à un seul endroit.

// Écart entre deux nuances (CIEDE2000) et usage dans les questions.
export const ECARTS = {
  voisines: 5, //   moins de 5 : « voisines », jamais opposées dans une question
  difficile: 10, // de 5 à 10 : niveau difficile
  moyen: 20 //      de 10 à 20 : niveau moyen ; au-delà : niveau facile
};

// Accord entre les sources d'une même nuance.
export const SOURCES = {
  accord: 10, //          en dessous, deux sources se confirment
  desaccordFranc: 20, //  au-delà, une source contredit franchement la valeur retenue
  accordDifficile: 5 //   accord exigé pour entrer au niveau difficile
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
