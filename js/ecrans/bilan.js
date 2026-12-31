// Bilan d'une partie : le score, ce qu'elle a rapporté, les nuances rencontrées, et ce qui est à revoir.

import { EXERCICES } from '../exercices/tous.js';
import { bandeau, compter, el, icone } from '../interface.js';
import { enumerer } from '../moteur/explication.js';
import { serieDeJours } from '../moteur/jeu.js';
import { confusionsActives } from '../moteur/revision.js';
import { dessinDuBadge, nomDuBadge } from './badges.js';
import { nouveauxDuels, nouvellePartie } from './partie.js';

const mention = (justes, total) => {
  if (justes === total) return 'Sans faute. Quel œil !';
  if (justes >= 0.8 * total) return 'Une bien belle palette.';
  if (justes >= 0.5 * total) return 'Ça prend des couleurs.';
  return 'Tout n\'est pas noir. On y retourne ?';
};

/** Ce que la partie a rapporté, en plus des points : un niveau, un palier, des badges, des nuances acquises. */
function recompenses(contexte, { niveau, palier, badges, acquises }) {
  const ligne = (dessin, titre, detail) => el('li', {}, dessin, el('span', {}, el('strong', {}, titre), el('small', {}, detail)));
  const nuances = acquises.map((id) => contexte.parId.get(id));
  return [
    niveau && ligne(el('span', { class: 'rang' }, String(niveau.rang)), `Niveau ${niveau.rang}`, niveau.titre),
    palier && ligne(dessinDuBadge(contexte, { genre: 'palier', nom: palier }), `Le palier ${palier} est ouvert`, 'Vingt nuances de plus à découvrir'),
    ...badges.map((b) => ligne(dessinDuBadge(contexte, b), 'Badge gagné', nomDuBadge(b))),
    nuances.length > 0 && ligne(bandeau(nuances.map((n) => n.hex)), compter(nuances.length, 'nuance acquise', 'nuances acquises'), enumerer(nuances.map((n) => n.nom)))
  ].filter(Boolean);
}

export function bilan(contexte, { genre, resultats, options, paires, gains }) {
  const lignes = resultats.map((r) => ({ juste: r.juste, ...EXERCICES[r.question.exercice].resumer(r, contexte) }));
  const justes = lignes.filter((l) => l.juste).length;
  const erreurs = lignes.filter((l) => !l.juste);
  const gagnees = recompenses(contexte, gains);
  const { jours } = serieDeJours(contexte.progression.joues, contexte.aujourdhui());
  const bouton = (texte, action) => el('button', { type: 'button', class: 'bouton', onclick: action }, texte);
  const lien = (texte, adresse, classe = 'bouton discret') => el('a', { class: classe, href: `#${adresse}` }, texte);

  const actions = {
    seance: () => [lien('Terminer', '/', 'bouton'), lien('Continuer en jeu libre', '/jeu')],
    duels: () => [confusionsActives(contexte.progression).length > 0 && bouton('Encore des duels', () => nouveauxDuels(contexte)), lien('Mes confusions', '/confusions')],
    libre: () => [bouton('Rejouer', () => nouvellePartie(contexte, options)), lien('Changer de partie', '/jeu')]
  };

  return {
    titre: 'Bilan',
    onglet: genre === 'seance' ? 'accueil' : paires ? 'progres' : 'jeu',
    contenu: el('div', { class: 'page bilan' },
      el('p', { class: 'note' }, el('strong', {}, String(justes)), ` sur ${resultats.length}`),
      el('h1', {}, mention(justes, resultats.length)),
      el('p', { class: 'chapeau' }, `+ ${compter(gains.points, 'point')}, ${jours > 1 ? `${jours} jours de suite` : 'premier jour de votre série'}.`),
      gagnees.length > 0 && el('ul', { class: 'recompenses' }, ...gagnees),
      el('ul', { class: 'palette' }, ...lignes.map(({ juste, couleurs, nom, note, adresse }) =>
        el('li', {}, el('a', { href: `#${adresse}` },
          bandeau(couleurs),
          el('span', { class: 'palette-nom' }, icone(juste ? 'coche' : 'croix'), el('span', { class: 'hors-champ' }, juste ? 'Juste :' : 'Faux :'), el('span', {}, nom, note && el('small', {}, note))))))),
      erreurs.length > 0 && el('h2', {}, 'À revoir'),
      erreurs.length > 0 && el('ul', { class: 'lignes a-revoir' }, ...erreurs.map(({ nom, erreur }) =>
        el('li', {}, el('a', { href: `#${erreur.adresse}` },
          bandeau(erreur.couleurs),
          el('span', {}, el('strong', {}, erreur.nom ?? nom), el('small', {}, erreur.detail)),
          icone('suite'))))),
      el('div', { class: 'actions' }, ...actions[genre === 'seance' ? 'seance' : paires ? 'duels' : 'libre']()))
  };
}
