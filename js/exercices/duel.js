// Duel : deux nuances proches et un seul nom.

import { couleursAToucher, el } from '../interface.js';
import { corrigerUnChoix, couleurMontree, resumerUnChoix } from './correction.js';

const poser = (question, partie, { parId }, repondre) =>
  el('div', { class: 'question' },
    el('h1', {}, el('small', {}, 'Laquelle des deux est'), `${parId.get(question.cible).nom} ?`),
    couleursAToucher(question.choix.map((id) => ({ id, hex: couleurMontree(question, parId.get(id)) })), repondre));

export const duel = { nom: 'Duel', poser, corriger: corrigerUnChoix, resumer: resumerUnChoix };
