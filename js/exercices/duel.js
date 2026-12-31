// Duel : deux nuances proches et un seul nom.

import { couleursAToucher, el } from '../interface.js';

export function poserDuel(question, { parId }, repondre) {
  return el('div', { class: 'question' },
    el('h1', {}, el('small', {}, 'Laquelle des deux est'), `${parId.get(question.cible).nom} ?`),
    couleursAToucher(question.choix.map((id) => parId.get(id)), repondre));
}
