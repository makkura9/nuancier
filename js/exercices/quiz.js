// Quiz : un nom et 4 couleurs, ou une couleur et 4 noms.

import { couleursAToucher, el } from '../interface.js';
import { corrigerUnChoix, couleurMontree, resumerUnChoix } from './correction.js';

function poser(question, partie, { parId }, repondre) {
  const cible = parId.get(question.cible);
  const choix = question.choix.map((id) => ({ ...parId.get(id), hex: couleurMontree(question, parId.get(id)) }));
  if (question.sens === 'nom') {
    return el('div', { class: 'question' }, el('h1', {}, el('small', {}, 'Laquelle est'), `${cible.nom} ?`), couleursAToucher(choix, repondre));
  }
  return el('div', { class: 'question avec-noms' },
    el('h1', {}, el('small', {}, 'Comment s\'appelle'), 'cette nuance ?'),
    el('div', { class: 'aplat sujet', fond: couleurMontree(question, cible) }),
    el('div', { class: 'noms' }, ...choix.map((n) => el('button', { type: 'button', class: 'bouton nom', onclick: () => repondre(n.id) }, n.nom))));
}

export const quiz = { nom: 'Quiz', poser, corriger: corrigerUnChoix, resumer: resumerUnChoix };
