// Bilan d'une partie : le score, les nuances rencontrées, et celles à revoir.

import { el, icone } from '../interface.js';
import { nouvellePartie } from './partie.js';

const mention = (justes, total) => {
  if (justes === total) return 'Sans faute. Quel œil !';
  if (justes >= 0.8 * total) return 'Une bien belle palette.';
  if (justes >= 0.5 * total) return 'Ça prend des couleurs.';
  return 'Tout n\'est pas noir. On y retourne ?';
};

export function bilan(contexte) {
  const { resultats, options } = contexte.partie;
  const nuance = (id) => contexte.parId.get(id);
  const justes = resultats.filter((r) => r.juste).length;
  const erreurs = resultats.filter((r) => !r.juste);

  return {
    titre: 'Bilan',
    onglet: 'jeu',
    contenu: el('div', { class: 'page bilan' },
      el('p', { class: 'note' }, el('strong', {}, String(justes)), ` sur ${resultats.length}`),
      el('h1', {}, mention(justes, resultats.length)),
      el('ul', { class: 'palette' }, ...resultats.map((r) => {
        const n = nuance(r.question.cible);
        return el('li', {}, el('a', { href: `#/nuancier/${n.id}` },
          el('span', { class: 'aplat', fond: n.hex }),
          el('span', { class: 'palette-nom' }, icone(r.juste ? 'coche' : 'croix'), el('span', { class: 'hors-champ' }, r.juste ? 'Juste :' : 'Faux :'), n.nom)));
      })),
      erreurs.length > 0 && el('h2', {}, erreurs.length > 1 ? 'Vos confusions' : 'Votre confusion'),
      erreurs.length > 0 && el('ul', { class: 'confusions' }, ...erreurs.map((r) => {
        const [bonne, choisie] = [nuance(r.question.cible), nuance(r.comparee)];
        return el('li', {}, el('a', { href: `#/comparer/${bonne.id}/${choisie.id}` },
          el('span', { class: 'duo' }, el('span', { class: 'aplat', fond: bonne.hex }), el('span', { class: 'aplat', fond: choisie.hex })),
          el('span', {}, el('strong', {}, bonne.nom), el('small', {}, `votre réponse : ${choisie.nom}`)),
          icone('suite')));
      })),
      el('div', { class: 'actions' },
        el('button', { type: 'button', class: 'bouton', onclick: () => nouvellePartie(contexte, options) }, 'Rejouer'),
        el('a', { class: 'bouton discret', href: '#/jeu' }, 'Changer de partie')))
  };
}
