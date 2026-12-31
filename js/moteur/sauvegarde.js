// La progression du joueur : sa forme, sa lecture prudente, son export et son import.
//
// Ce qui est lu peut être absent, abîmé ou modifié à la main : chaque valeur est contrôlée, et ce qui n'a pas de sens
// est ignoré sans perdre le reste. Si la forme change un jour, augmenter FORMAT et convertir l'ancienne dans « reparer ».

import { CONFUSIONS, REVISION } from '../reglages.js';
import { EXERCICES } from './questions.js';
import { SORTIE } from './revision.js';

export const FORMAT = 1;

export const progressionVide = () => ({
  format: FORMAT,
  points: 0,
  nuances: {}, //    par identifiant : { boite, vue, depuis, acquise }, les trois derniers étant des numéros de jour
  confusions: {}, // par paire « a|b », dans l'ordre alphabétique : { fois, reste, jour }
  reussites: {}, //  par exercice : nombre de bonnes réponses
  joues: [], //      les jours où une partie a été menée à son terme
  seance: null //    le jour de la dernière séance terminée
});

const estObjet = (x) => typeof x === 'object' && x !== null && !Array.isArray(x);
const entier = (x, min, max) => Number.isSafeInteger(x) && x >= min && x <= max;

/**
 * Rend une progression saine à partir de n'importe quoi. Un jour à venir (horloge déréglée) est ramené à aujourd'hui.
 * « opposables » dit si l'appli peut opposer deux nuances : une correction du catalogue peut les avoir trop rapprochées.
 */
export function reparer(brut, nuances, jour, opposables = () => true) {
  const saine = progressionVide();
  if (!estObjet(brut)) return saine;
  const connue = new Set(nuances.map((n) => n.id));
  const estUnJour = (x) => entier(x, 0, Infinity);
  const borner = (x) => Math.min(x, jour);

  if (entier(brut.points, 0, Infinity)) saine.points = brut.points;

  for (const [id, etat] of Object.entries(estObjet(brut.nuances) ? brut.nuances : {})) {
    if (!connue.has(id) || !estObjet(etat) || !entier(etat.boite, 1, SORTIE) || !estUnJour(etat.vue)) continue;
    const vue = borner(etat.vue);
    const acquise = estUnJour(etat.acquise) ? borner(etat.acquise) : etat.boite >= REVISION.acquise ? vue : null;
    saine.nuances[id] = { boite: etat.boite, vue, depuis: estUnJour(etat.depuis) ? Math.min(etat.depuis, vue) : vue, acquise };
  }

  for (const [cle, confusion] of Object.entries(estObjet(brut.confusions) ? brut.confusions : {})) {
    const [a, b, ...trop] = cle.split('|');
    if (!connue.has(a) || !connue.has(b) || a >= b || trop.length > 0 || !estObjet(confusion) || !opposables(a, b)) continue;
    const { fois, reste, jour: quand } = confusion;
    if (entier(fois, 1, Infinity) && entier(reste, 0, CONFUSIONS.aRegler) && estUnJour(quand)) saine.confusions[cle] = { fois, reste, jour: borner(quand) };
  }

  for (const e of EXERCICES) if (estObjet(brut.reussites) && entier(brut.reussites[e], 0, Infinity)) saine.reussites[e] = brut.reussites[e];
  if (Array.isArray(brut.joues)) saine.joues = [...new Set(brut.joues.filter((j) => estUnJour(j) && j <= jour))].sort((a, b) => a - b);
  if (estUnJour(brut.seance) && brut.seance <= jour) saine.seance = brut.seance;
  return saine;
}

// --- Exporter et importer -------------------------------------------------------------------------------------------------

export const nomDuFichier = (date) => `nuancier-${[date.getFullYear(), date.getMonth() + 1, date.getDate()].map((x) => String(x).padStart(2, '0')).join('-')}.json`;

export const exporter = (progression, date) => `${JSON.stringify({ appli: 'nuancier', exporteLe: date.toISOString(), progression }, null, 1)}\n`;

/** Relit un fichier exporté. En cas de problème, l'erreur dit pourquoi au joueur. */
export function importer(texte, nuances, jour, opposables) {
  let lu;
  try {
    lu = JSON.parse(texte);
  } catch {
    throw new Error('Ce fichier n\'est pas lisible.');
  }
  if (!estObjet(lu) || lu.appli !== 'nuancier' || !estObjet(lu.progression)) throw new Error('Ce fichier ne vient pas de Nuancier.');
  if (!entier(lu.progression.format, 1, FORMAT)) throw new Error('Ce fichier vient d\'une version plus récente de Nuancier. Mettez l\'appli à jour, puis réessayez.');
  const date = new Date(lu.exporteLe);
  return { progression: reparer(lu.progression, nuances, jour, opposables), exporteLe: Number.isNaN(date.getTime()) ? null : date };
}
