// Premier lancement : trois conseils pour que les couleurs soient justes.

import { el } from '../interface.js';
import { garder } from '../memoire.js';

const CONSEILS = [
  ['Coupez le filtre de lumière bleue', 'Night Shift, True Tone ou équivalent : ils teintent tout l\'écran.'],
  ['Réglez une luminosité moyenne', 'Trop faible ou trop forte, elle écrase les nuances.'],
  ['Acceptez une petite marge', 'D\'un écran à l\'autre, une même couleur change un peu.']
];

export function conseil(contexte) {
  const terminer = () => {
    garder('conseil-vu', true);
    contexte.aller('/');
  };
  return {
    titre: 'Avant de commencer',
    contenu: el('div', { class: 'page conseil' },
      el('h1', {}, 'Avant de commencer'),
      el('p', { class: 'chapeau' }, 'Trois réglages pour des couleurs justes.'),
      el('ol', { class: 'conseils' }, ...CONSEILS.map(([titre, texte]) => el('li', {}, el('strong', {}, titre), el('span', {}, texte)))),
      el('button', { type: 'button', class: 'bouton', onclick: terminer }, 'C\'est fait'))
  };
}
