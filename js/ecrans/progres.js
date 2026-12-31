// Progrès : le niveau, la série de jours et les badges.

import { compter, el, icone, nombre } from '../interface.js';
import { badges, estAcquise, niveauDuJoueur, paliersOuverts, resteAAcquerir, semaineEnCours, serieDeJours } from '../moteur/jeu.js';
import { confusionsActives } from '../moteur/revision.js';
import { dessinDuBadge, nomDuBadge } from './badges.js';

const JOURS = [['L', 'lundi'], ['M', 'mardi'], ['M', 'mercredi'], ['J', 'jeudi'], ['V', 'vendredi'], ['S', 'samedi'], ['D', 'dimanche']];

function niveau(points) {
  const { rang, titre, depuis, jusqua, titreSuivant } = niveauDuJoueur(points);
  return [
    el('h1', {}, el('small', {}, `Niveau ${rang}`), titre),
    jusqua && el('div', { class: 'jauge-niveau', 'aria-hidden': 'true' }, el('i', { style: `width: ${(100 * (points - depuis)) / (jusqua - depuis)}%` })),
    el('p', {}, jusqua ? `${compter(points, 'point')}. Encore ${nombre(jusqua - points)} pour devenir « ${titreSuivant} ».` : `${compter(points, 'point')}. Vous voilà tout en haut.`)
  ];
}

function serie(joues, jour) {
  const { jours, record, joker } = serieDeJours(joues, jour);
  const etat = ({ joue, aujourdhui, aVenir }) => (joue ? 'joué' : aujourdhui ? 'aujourd\'hui, pas encore joué' : aVenir ? 'à venir' : 'manqué');
  return el('section', { class: 'serie' },
    el('h2', {}, jours > 0 ? `${compter(jours, 'jour')} de suite` : 'Pas de série en cours'),
    el('ol', { class: 'semaine' }, ...semaineEnCours(joues, jour).map((j, i) =>
      el('li', { class: [j.joue && 'joue', j.aujourdhui && 'aujourdhui'].filter(Boolean).join(' '), 'aria-label': `${JOURS[i][1]} : ${etat(j)}` }, JOURS[i][0]))),
    el('p', { class: 'aide' }, joker ? 'Joker disponible : il couvre un jour manqué par semaine.' : 'Joker utilisé : le prochain arrive lundi.', record > jours && ` Record : ${compter(record, 'jour')}.`));
}

export function progres(contexte) {
  const { progression, nuances } = contexte;
  const ouverts = paliersOuverts(progression, nuances);
  const reste = resteAAcquerir(progression, nuances, ouverts);
  const acquises = nuances.filter((n) => estAcquise(progression, n)).length;
  const confusions = confusionsActives(progression).length;
  const tous = badges(progression, nuances);
  const section = (genre) =>
    el('ul', { class: 'badges' }, ...tous.filter((b) => b.genre === genre).map((b) => {
      const ferme = genre === 'palier' && b.nom > ouverts;
      return el('li', { class: ferme ? 'ferme' : null },
        dessinDuBadge(contexte, b),
        el('strong', {}, nomDuBadge(b)),
        el('small', {}, ferme ? 'fermé' : b.gagne ? 'badge gagné' : `${b.fait} sur ${b.total}`));
    }));

  return {
    titre: 'Progrès',
    onglet: 'progres',
    contenu: el('div', { class: 'page progres' },
      ...niveau(progression.points),
      serie(progression.joues, contexte.aujourdhui()),
      el('div', { class: 'lignes' },
        el('a', { href: '#/confusions' }, icone('comparer'), el('span', {}, 'Mes confusions', el('small', {}, confusions ? compter(confusions, 'paire à travailler', 'paires à travailler') : 'aucune en ce moment')), icone('suite')),
        el('a', { href: '#/reglages' }, icone('reglages'), el('span', {}, 'Réglages', el('small', {}, 'exporter, importer, tout débloquer')), icone('suite'))),

      el('h2', {}, 'Paliers'),
      el('p', { class: 'aide' }, `${compter(acquises, 'nuance acquise', 'nuances acquises')} sur ${nuances.length}.`, reste > 0 && ouverts < 6 && ` Encore ${reste} au palier ${ouverts} pour ouvrir le suivant.`),
      section('palier'),
      el('h2', {}, 'Familles'),
      section('famille'),
      el('h2', {}, 'Exercices'),
      section('exercice'),
      el('p', { class: 'aide' }, 'Une nuance est acquise quand vous l\'avez reconnue lors de deux révisions de suite. Une fleur ou un éventail complet donne un badge, comme 50 bonnes réponses dans un exercice.'))
  };
}
