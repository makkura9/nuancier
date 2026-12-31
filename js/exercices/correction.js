// Après chaque réponse, juste ou fausse : les deux couleurs côte à côte, et ce qui les distingue.

import { el, faceAFace, icone } from '../interface.js';
import { expliquer } from '../moteur/explication.js';

export function montrerCorrection(question, { juste, comparee }, { parId }, { continuer, derniere }) {
  const [bonne, autre] = [parId.get(question.cible), parId.get(comparee)];
  const restantes = question.choix.filter((id) => id !== bonne.id && id !== autre.id).map((id) => parId.get(id));
  return el('div', { class: 'correction' },
    // « Juste » et « Faux » : un signe et un mot, jamais un voile de couleur.
    el('h1', { class: 'verdict' }, icone(juste ? 'coche' : 'croix'), juste ? 'Juste' : 'Faux'),
    faceAFace(bonne, autre, ['la bonne réponse', !juste ? 'votre réponse' : question.choix.length > 2 ? 'la plus trompeuse' : 'l\'autre nuance']),
    el('p', { class: 'explication' }, expliquer(bonne, autre)),
    el('p', { class: 'repere' }, icone('repere'), el('span', {}, bonne.repere)),
    restantes.length > 0 && el('p', { class: 'restantes' }, 'Il y avait aussi ', ...restantes.flatMap((n, i) => [i > 0 ? ' et ' : '', el('span', { class: 'restante' }, el('span', { class: 'pastille', fond: n.hex }), n.nom)]), '.'),
    el('div', { class: 'pied' }, el('button', { type: 'button', class: 'bouton', onclick: continuer }, derniere ? 'Voir le bilan' : 'Continuer')));
}
