// Jeu libre : le joueur choisit l'exercice, la famille, la difficulté et les paliers.

import { el, insecables, majuscule, pastilleDeFamille } from '../interface.js';
import { garder, lire } from '../memoire.js';
import { CATALOGUE, NIVEAUX, PARTIE, VARIETE_MINIMALE } from '../reglages.js';
import { nouvellePartie, reprise } from './partie.js';

export const EXERCICES = { melange: 'Les deux', quiz: 'Quiz', duel: 'Duel' };
const DIFFICULTES = { facile: 'Facile', moyen: 'Moyen', difficile: 'Difficile' };
const PAR_DEFAUT = { exercice: 'melange', niveau: 'facile', famille: null, paliers: 1 };

const memoire = new Map();
/** Ce choix offre-t-il assez de questions différentes ? */
function possible({ generateur }, { exercice, ...options }) {
  const cle = JSON.stringify([exercice, options.niveau, options.famille, options.paliers]);
  if (!memoire.has(cle)) {
    const exercices = exercice === 'melange' ? ['quiz', 'duel'] : [exercice];
    memoire.set(cle, exercices.every((e) => generateur.combien(e, options) >= VARIETE_MINIMALE));
  }
  return memoire.get(cle);
}

/** Rend un choix jouable : on renonce d'abord à la famille, puis à la difficulté. */
function ajuster(contexte, options) {
  const essais = [options, { ...options, famille: null }, { ...options, famille: null, niveau: 'moyen' }, { ...options, famille: null, niveau: 'facile' }];
  return essais.find((o) => possible(contexte, o)) ?? PAR_DEFAUT;
}

/** Le dernier choix du joueur. Il est contrôlé : ce qui est gardé dans le navigateur peut être abîmé. */
export function optionsGardees(contexte) {
  const brut = lire('jeu-libre', {});
  const options = {
    exercice: Object.hasOwn(EXERCICES, brut?.exercice) ? brut.exercice : PAR_DEFAUT.exercice,
    niveau: NIVEAUX.includes(brut?.niveau) ? brut.niveau : PAR_DEFAUT.niveau,
    famille: CATALOGUE.familles.includes(brut?.famille) ? brut.famille : null,
    paliers: Number.isInteger(brut?.paliers) && brut.paliers >= 1 && brut.paliers <= CATALOGUE.paliers ? brut.paliers : PAR_DEFAUT.paliers
  };
  return ajuster(contexte, options);
}

const nomDesPaliers = (n) => (n === 1 ? 'palier 1' : `paliers 1 à ${n}`);

export const decrireOptions = ({ exercice, niveau, famille, paliers }) =>
  [`${PARTIE.questions} questions`, exercice === 'melange' ? null : EXERCICES[exercice].toLowerCase(), famille, `niveau ${niveau}`, nomDesPaliers(paliers)].filter(Boolean).join(', ');

export function jeuLibre(contexte) {
  let choix = optionsGardees(contexte);
  const groupes = [];

  /** Un groupe de boutons dont un seul est actif. Les valeurs impossibles avec le reste du choix sont grisées. */
  function groupe(cle, titre, valeurs, classe = '') {
    const boutons = valeurs.map(([valeur, texte, avant]) => {
      const entree = el('input', {
        type: 'radio', name: cle, value: String(valeur),
        onchange: () => {
          choix = ajuster(contexte, { ...choix, [cle]: valeur });
          garder('jeu-libre', choix);
          mettreAJour();
        }
      });
      return { valeur, entree, etiquette: el('label', { class: 'option' }, entree, el('span', {}, avant, texte)) };
    });
    groupes.push(() => {
      for (const { valeur, entree } of boutons) {
        entree.checked = choix[cle] === valeur;
        // Changer de palier reste toujours permis : c'est ce qui débloque le reste.
        entree.disabled = cle !== 'paliers' && !entree.checked && !possible(contexte, { ...choix, [cle]: valeur });
      }
    });
    return el('fieldset', { class: `groupe ${classe}` }, el('legend', {}, titre), el('div', { class: 'options' }, ...boutons.map((b) => b.etiquette)));
  }

  const compte = el('p', { class: 'aide', role: 'status' });
  const mettreAJour = () => {
    for (const actualiser of groupes) actualiser();
    const manque = contenu.querySelector('input:disabled') ? ' Les choix grisés manquent de questions' : '';
    const conseil = choix.paliers < CATALOGUE.paliers ? ' : montez d\'un palier.' : '.';
    compte.replaceChildren(insecables(`${choix.paliers * CATALOGUE.nuancesParPalier} nuances en jeu.${manque && manque + conseil}`));
  };

  const contenu = el('div', { class: 'page jeu-libre' },
    el('h1', {}, 'Jeu libre'),
    reprise(contexte),
    groupe('exercice', 'Exercice', Object.entries(EXERCICES)),
    groupe('paliers', 'Jusqu\'au palier', Array.from({ length: CATALOGUE.paliers }, (_, i) => [i + 1, String(i + 1)])),
    compte,
    groupe('niveau', 'Difficulté', Object.entries(DIFFICULTES)),
    groupe('famille', 'Famille', [[null, 'Toutes'], ...CATALOGUE.familles.map((f) => [f, majuscule(f), pastilleDeFamille(contexte, f)])], 'familles'),
    el('div', { class: 'pied' }, el('button', { type: 'button', class: 'bouton', onclick: () => nouvellePartie(contexte, choix) }, 'Commencer')));
  mettreAJour();
  return { titre: 'Jeu libre', onglet: 'jeu', contenu };
}
