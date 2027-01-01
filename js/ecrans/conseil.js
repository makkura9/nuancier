// Premier lancement : quatre conseils pour que les couleurs soient justes.
// Les réglages portent le nom que leur donnent les pages d'aide de Samsung et d'Apple (docs/plan.md, section 15).

import { el } from '../interface.js';
import { garder } from '../memoire.js';

const CONSEILS = [
  ['Coupez le filtre de lumière bleue', 'Sur Samsung : « Protection du confort visuel » et « Ton de couleurs adaptatif ». Sur iPhone : Night Shift et True Tone. Tous teintent l\'écran.'],
  ['Préférez des couleurs naturelles', 'Sur Samsung : Paramètres, Écran, Mode d\'écran, puis « Naturel ». Le mode « Vif » renforce les couleurs.'],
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
      el('p', { class: 'chapeau' }, 'Quatre conseils pour des couleurs justes.'),
      el('ol', { class: 'conseils' }, ...CONSEILS.map(([titre, texte]) => el('li', {}, el('strong', {}, titre), el('span', {}, texte)))),
      el('button', { type: 'button', class: 'bouton', onclick: terminer }, 'C\'est fait'))
  };
}
