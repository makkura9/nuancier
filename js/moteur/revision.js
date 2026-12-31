// Révisions : les boîtes, ce qu'il faut revoir aujourd'hui, et le journal des confusions.
//
// Un jour est un numéro : le nombre de jours du calendrier depuis le 1er janvier 1970, à l'heure du joueur.
// Compter ainsi évite le piège du changement d'heure, où une journée dure 23 ou 25 heures.

import { CONFUSIONS, REVISION } from '../reglages.js';

export const numeroDuJour = (date = new Date()) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000;

/** Après une réussite dans la dernière boîte, la nuance sort des révisions. Elle reste en jeu libre. */
export const SORTIE = REVISION.delais.length + 1;

// --- Les boîtes ---------------------------------------------------------------------------------------------------

/** Dans combien de jours faut-il revoir cette nuance ? 0 : aujourd'hui. null : pas découverte, ou sortie des révisions. */
export function attente(etat, jour) {
  if (!etat || etat.boite === SORTIE) return null;
  return Math.max(0, etat.vue + REVISION.delais[etat.boite - 1] - jour);
}

/** Une nuance qu'on vient de montrer entre dans la première boîte. */
export function presenter(progression, id, jour) {
  progression.nuances[id] ??= { boite: 1, vue: jour, depuis: jour, acquise: null };
}

/**
 * Note une réponse de la séance du jour. Une nuance ne change de boîte que si elle est à revoir, et donc une fois par
 * jour au plus : les questions posées en plus, le même jour ou en avance, sont de l'entraînement.
 */
export function noter(progression, id, juste, jour) {
  const etat = progression.nuances[id];
  if (attente(etat, jour) !== 0) return;
  etat.boite = juste ? etat.boite + 1 : 1;
  etat.vue = jour;
  if (etat.boite >= REVISION.acquise) etat.acquise ??= jour;
}

/** Les nuances à revoir. Les plus en retard d'abord, par rapport au délai de leur boîte. */
export function aRevoir(progression, jour) {
  const retard = ([, etat]) => (jour - etat.vue) / REVISION.delais[etat.boite - 1];
  return Object.entries(progression.nuances)
    .filter(([, etat]) => attente(etat, jour) === 0)
    .sort((a, b) => retard(b) - retard(a))
    .map(([id]) => id);
}

// --- Les confusions -----------------------------------------------------------------------------------------------

const cleDe = (a, b) => [a, b].sort().join('|');

/** Deux nuances prises l'une pour l'autre. */
export function noterConfusion(progression, a, b, jour) {
  const fois = (progression.confusions[cleDe(a, b)]?.fois ?? 0) + 1;
  progression.confusions[cleDe(a, b)] = { fois, reste: CONFUSIONS.aRegler, jour };
}

/** Une bonne réponse, alors que ces autres nuances étaient proposées : autant de confusions qui s'effacent. */
export function distinguer(progression, id, autres) {
  for (const autre of autres) {
    const confusion = progression.confusions[cleDe(id, autre)];
    if (confusion?.reste > 0) confusion.reste -= 1;
  }
}

/** Toutes les confusions, les plus fréquentes d'abord. « reste » : bonnes réponses à donner avant qu'elle soit réglée. */
export const listeDesConfusions = (progression) =>
  Object.entries(progression.confusions)
    .map(([cle, confusion]) => ({ ids: cle.split('|'), ...confusion }))
    .sort((a, b) => b.fois - a.fois || b.jour - a.jour);

export const confusionsActives = (progression) => listeDesConfusions(progression).filter((c) => c.reste > 0);
