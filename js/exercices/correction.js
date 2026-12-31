// Après chaque réponse, juste ou fausse : les couleurs côte à côte, et ce qui les distingue.

import { compter, el, faceAFace, icone } from '../interface.js';
import { expliquer } from '../moteur/explication.js';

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

/** Quiz et duel : la bonne réponse à côté de celle du joueur ou, s'il a trouvé, de la plus trompeuse. */
export function corrigerUnChoix(question, { juste, comparee }, { parId }) {
  const [bonne, autre] = [parId.get(question.cible), parId.get(comparee)];
  const restantes = question.choix.filter((id) => id !== bonne.id && id !== autre.id).map((id) => parId.get(id));
  const legende = !juste ? 'votre réponse' : restantes.length > 0 ? 'la plus trompeuse' : 'l\'autre nuance';
  return {
    couleurs: faceAFace(bonne, autre, ['la bonne réponse', legende]),
    explication: expliquer(bonne, autre),
    repere: bonne.repere,
    suite: restantes.length > 0 && el('p', { class: 'restantes' }, 'Il y avait aussi ',
      ...restantes.flatMap((n, i) => [i > 0 ? ' et ' : '', el('span', { class: 'restante' }, el('span', { class: 'pastille', fond: n.hex }), n.nom)]), '.')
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
