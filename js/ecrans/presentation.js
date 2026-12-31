// Présentation d'une nouvelle nuance, toujours avant la première question : son nom, son repère, et la plus proche.

import { bandeau, el, icone } from '../interface.js';
import { expliquer } from '../moteur/explication.js';
import { plusProches } from './fiche.js';

export function presentation({ nuances, parId }, id, paliers, continuer) {
  const nuance = parId.get(id);
  // Parmi les paliers ouverts : c'est elle que les questions vont lui opposer.
  const [{ nuance: proche }] = plusProches(nuances.filter((n) => n.palier <= paliers), nuance);
  return el('div', { class: 'presentation' },
    el('h1', {}, el('small', {}, 'Nouvelle nuance'), nuance.nom),
    el('div', { class: 'aplat sujet', fond: nuance.hex }),
    el('p', { class: 'repere' }, icone('repere'), el('span', {}, nuance.repere)),
    el('div', { class: 'la-plus-proche' },
      bandeau([nuance.hex, proche.hex]),
      el('p', {}, el('small', {}, `La plus proche : ${proche.nom}`), expliquer(nuance, proche))),
    el('div', { class: 'pied' }, el('button', { type: 'button', class: 'bouton', onclick: continuer }, 'Continuer')));
}
