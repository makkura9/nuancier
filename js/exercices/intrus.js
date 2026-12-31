// L'intrus : quatre nuances, dont une seule n'est pas de la même famille.

import { couleursAToucher, el, figure } from '../interface.js';
import { expliquerIntrus } from '../moteur/explication.js';
import { resumerUnChoix } from './correction.js';

const poser = (question, partie, { parId }, repondre) =>
  el('div', { class: 'question' },
    el('h1', {}, el('small', {}, 'Trois nuances sont de la même famille.'), 'Où est l\'intrus ?'),
    couleursAToucher(question.choix.map((id) => parId.get(id)), repondre));

/** L'intrus au-dessus, les trois autres dessous, sans espace entre eux : la famille se voit d'un coup d'œil. */
function corriger(question, { juste, comparee }, { parId }) {
  const intrus = parId.get(question.cible);
  const autres = question.choix.filter((id) => id !== intrus.id).map((id) => parId.get(id));
  return {
    couleurs: el('div', { class: 'intrus-et-famille' },
      figure(intrus, 'l\'intrus', 'a-part'),
      ...autres.map((n) => figure(n, !juste && n.id === comparee ? 'votre réponse' : ''))),
    explication: expliquerIntrus(intrus, autres, parId.get(comparee)),
    repere: intrus.repere
  };
}

function resumer(resultat, contexte) {
  const resume = resumerUnChoix(resultat, contexte);
  resume.erreur.detail = `était l'intrus, pas ${contexte.parId.get(resultat.comparee).nom}`;
  return resume;
}

export const intrus = { nom: 'L\'intrus', poser, corriger, resumer };
