// Bilan d'une partie : le score, les nuances rencontrées, et ce qui est à revoir.

import { EXERCICES } from '../exercices/tous.js';
import { bandeau, el, icone } from '../interface.js';
import { nouvellePartie } from './partie.js';

const mention = (justes, total) => {
  if (justes === total) return 'Sans faute. Quel œil !';
  if (justes >= 0.8 * total) return 'Une bien belle palette.';
  if (justes >= 0.5 * total) return 'Ça prend des couleurs.';
  return 'Tout n\'est pas noir. On y retourne ?';
};

export function bilan(contexte) {
  const { resultats, options } = contexte.partie;
  const lignes = resultats.map((r) => ({ juste: r.juste, ...EXERCICES[r.question.exercice].resumer(r, contexte) }));
  const justes = lignes.filter((l) => l.juste).length;
  const erreurs = lignes.filter((l) => !l.juste);

  return {
    titre: 'Bilan',
    onglet: 'jeu',
    contenu: el('div', { class: 'page bilan' },
      el('p', { class: 'note' }, el('strong', {}, String(justes)), ` sur ${resultats.length}`),
      el('h1', {}, mention(justes, resultats.length)),
      el('ul', { class: 'palette' }, ...lignes.map(({ juste, couleurs, nom, note, adresse }) =>
        el('li', {}, el('a', { href: `#${adresse}` },
          bandeau(couleurs),
          el('span', { class: 'palette-nom' }, icone(juste ? 'coche' : 'croix'), el('span', { class: 'hors-champ' }, juste ? 'Juste :' : 'Faux :'), el('span', {}, nom, note && el('small', {}, note))))))),
      erreurs.length > 0 && el('h2', {}, 'À revoir'),
      erreurs.length > 0 && el('ul', { class: 'a-revoir' }, ...erreurs.map(({ nom, erreur }) =>
        el('li', {}, el('a', { href: `#${erreur.adresse}` },
          bandeau(erreur.couleurs),
          el('span', {}, el('strong', {}, erreur.nom ?? nom), el('small', {}, erreur.detail)),
          icone('suite'))))),
      el('div', { class: 'actions' },
        el('button', { type: 'button', class: 'bouton', onclick: () => nouvellePartie(contexte, options) }, 'Rejouer'),
        el('a', { class: 'bouton discret', href: '#/jeu' }, 'Changer de partie')))
  };
}
