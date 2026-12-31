// Après chaque réponse, juste ou fausse : les couleurs côte à côte, et ce qui les distingue.

import { bandeau, compter, el, faceAFace, icone, nombre } from '../interface.js';
import { ecart } from '../moteur/couleur.js';
import { expliquer } from '../moteur/explication.js';

/** La couleur sous laquelle une question montre une nuance : la référence, sauf en mode terrain. */
export const couleurMontree = ({ terrain }, { id, hex }) => terrain?.[id] ?? hex;

/**
 * Le cadre commun à toutes les corrections. « Juste » et « Faux » : un signe et un mot, jamais un voile de couleur.
 * « note », facultative : [84, 100] s'écrit « 84 sur 100 ».
 */
export const montrerCorrection = ({ juste, mot = juste ? 'Juste' : 'Faux', note = null, points = 0, couleurs, explication, repere, suite = null }, { continuer, derniere }) =>
  el('div', { class: 'correction' },
    el('h1', { class: 'verdict' }, icone(juste ? 'coche' : 'croix'), mot,
      note ? el('span', { class: 'note-obtenue' }, el('strong', {}, String(note[0])), ` sur ${note[1]}`)
        : points > 0 && el('span', { class: 'note-obtenue' }, `+ ${compter(points, 'point')}`)),
    couleurs,
    el('p', { class: 'explication' }, explication),
    el('p', { class: 'repere' }, icone('repere'), el('span', {}, repere)),
    suite,
    el('div', { class: 'pied' }, el('button', { type: 'button', class: 'bouton', onclick: continuer }, derniere ? 'Voir le bilan' : 'Continuer')));

/** Mode terrain : la couleur montrée à côté de sa référence, et ce que cela apprend. */
function surLeTerrain(question, bonne) {
  const montree = couleurMontree(question, bonne);
  return el('p', { class: 'terrain' },
    bandeau([montree, bonne.hex]),
    el('span', {}, `La couleur montrée, à gauche, est à ${nombre(ecart(montree, bonne.hex))} de sa référence : un nom couvre une zone, pas un point.`));
}

/**
 * Quiz, duel et scène : la bonne réponse à côté de celle du joueur ou, s'il a trouvé, de la plus trompeuse.
 * « porteur », dans une scène, donne le nom de l'objet qui portait une nuance.
 */
export function corrigerUnChoix(question, { juste, comparee }, { parId }, porteur = () => null) {
  const [bonne, autre] = [parId.get(question.cible), parId.get(comparee)];
  const restantes = question.choix.filter((id) => id !== bonne.id && id !== autre.id).map((id) => parId.get(id));
  const legende = !juste ? 'votre réponse' : restantes.length > 0 ? 'la plus trompeuse' : 'l\'autre nuance';
  const avecObjet = (texte, { id }) => (porteur(id) ? `${texte} : ${porteur(id)}` : texte);
  const separateur = (i) => (i === 0 ? '' : i === restantes.length - 1 ? ' et ' : ', ');
  return {
    couleurs: faceAFace(bonne, autre, [avecObjet('la bonne réponse', bonne), avecObjet(legende, autre)]),
    explication: expliquer(bonne, autre),
    repere: bonne.repere,
    suite: [
      question.terrain && surLeTerrain(question, bonne),
      restantes.length > 0 && el('p', { class: 'restantes' }, 'Il y avait aussi ',
        ...restantes.flatMap((n, i) => [separateur(i), el('span', { class: 'restante' }, el('span', { class: 'pastille', fond: n.hex }), n.nom)]), '.')
    ]
  };
}

/** Pour le bilan : une nuance demandée et, en cas d'erreur, celle qui a été choisie à sa place. */
export function resumerUnChoix({ question, comparee }, { parId }) {
  const [bonne, autre] = [parId.get(question.cible), parId.get(comparee)];
  return {
    couleurs: [bonne.hex],
    nom: bonne.nom,
    adresse: `/nuancier/${bonne.id}`,
    erreur: { couleurs: [bonne.hex, autre.hex], detail: `votre réponse : ${autre.nom}`, adresse: `/comparer/${bonne.id}/${autre.id}` }
  };
}
