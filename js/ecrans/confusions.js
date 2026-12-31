// Mes confusions : les nuances prises l'une pour l'autre, et de quoi les départager.

import { bandeau, barreDuHaut, boutonRetour, compter, el, icone } from '../interface.js';
import { listeDesConfusions } from '../moteur/revision.js';
import { nouveauxDuels } from './partie.js';

export function confusions(contexte) {
  const paires = listeDesConfusions(contexte.progression).map((c) => ({ ...c, nuances: c.ids.map((id) => contexte.parId.get(id)) }));
  const actives = paires.filter((c) => c.reste > 0);
  const reglees = paires.filter((c) => c.reste === 0);
  const liste = (lignes, detail) =>
    el('ul', { class: 'lignes' }, ...lignes.map((c) =>
      el('li', {}, el('a', { href: `#/comparer/${c.ids.join('/')}` },
        bandeau(c.nuances.map((n) => n.hex)),
        el('span', {}, el('strong', {}, c.nuances.map((n) => n.nom).join(' et ')), el('small', {}, detail(c))),
        icone('suite')))));

  return {
    titre: 'Mes confusions',
    ambiance: 'gris',
    onglet: 'progres',
    contenu: el('div', { class: 'page confusions' },
      barreDuHaut(boutonRetour(contexte, '/progres')),
      el('h1', {}, 'Mes confusions'),
      el('p', { class: 'chapeau' }, actives.length > 0
        ? 'Vous avez pris ces nuances l\'une pour l\'autre. Deux bonnes réponses, et la paire est réglée.'
        : 'Rien à démêler pour le moment. Quand vous prendrez une nuance pour une autre, la paire s\'affichera ici.'),
      liste(actives, ({ fois, reste }) => `${compter(fois, 'erreur')}, encore ${compter(reste, 'bonne réponse', 'bonnes réponses')}`),
      reglees.length > 0 && el('h2', {}, 'Réglées'),
      liste(reglees, ({ fois }) => compter(fois, 'erreur, c\'est du passé', 'erreurs, c\'est du passé')),
      actives.length > 0 && el('div', { class: 'pied' }, el('button', { type: 'button', class: 'bouton', onclick: () => nouveauxDuels(contexte) }, 'Les opposer en duel')))
  };
}
