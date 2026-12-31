// Jeu libre : le joueur choisit l'exercice, la famille, la difficulté et les paliers.

import { EXERCICES } from '../exercices/tous.js';
import { el, insecables, majuscule, pastilleDeFamille } from '../interface.js';
import { garder, lire } from '../memoire.js';
import { CATALOGUE, NIVEAUX, PARTIE } from '../reglages.js';
import { exercicesDe, nouvellePartie, reprise } from './partie.js';

const CHOIX = { melange: 'Mélange', ...Object.fromEntries(Object.entries(EXERCICES).map(([cle, { nom }]) => [cle, nom])) };
const DIFFICULTES = { facile: 'Facile', moyen: 'Moyen', difficile: 'Difficile' };
const PAR_DEFAUT = { exercice: 'melange', niveau: 'facile', cibleVisible: false, famille: null, paliers: 1 };

/** Ce choix offre-t-il assez de questions ? Un mélange réunit au moins deux exercices. */
const possible = (contexte, options) => exercicesDe(contexte, options).length >= (options.exercice === 'melange' ? 2 : 1);

/** Rend un choix jouable : on renonce d'abord à la famille, puis à la difficulté. */
function ajuster(contexte, options) {
  const essais = [options, { ...options, famille: null }, { ...options, famille: null, niveau: 'moyen' }, { ...options, famille: null, niveau: 'facile' }];
  return essais.find((o) => possible(contexte, o)) ?? PAR_DEFAUT;
}

/** Le dernier choix du joueur. Il est contrôlé : ce qui est gardé dans le navigateur peut être abîmé. */
export function optionsGardees(contexte) {
  const brut = lire('jeu-libre', {});
  const options = {
    exercice: Object.hasOwn(CHOIX, brut?.exercice) ? brut.exercice : PAR_DEFAUT.exercice,
    niveau: NIVEAUX.includes(brut?.niveau) ? brut.niveau : PAR_DEFAUT.niveau,
    cibleVisible: brut?.cibleVisible === true,
    famille: CATALOGUE.familles.includes(brut?.famille) ? brut.famille : null,
    paliers: Number.isInteger(brut?.paliers) && brut.paliers >= 1 && brut.paliers <= CATALOGUE.paliers ? brut.paliers : PAR_DEFAUT.paliers
  };
  return ajuster(contexte, options);
}

const nomDesPaliers = (n) => (n === 1 ? 'palier 1' : `paliers 1 à ${n}`);

export const decrireOptions = ({ exercice, niveau, cibleVisible, famille, paliers }) =>
  [
    `${PARTIE.questions} questions`,
    exercice === 'melange' ? null : CHOIX[exercice].toLowerCase(),
    famille,
    exercice === 'recreer' ? (cibleVisible ? 'modèle visible' : null) : `niveau ${niveau}`,
    nomDesPaliers(paliers)
  ].filter(Boolean).join(', ');

export function jeuLibre(contexte) {
  let choix = optionsGardees(contexte);
  const groupes = [];

  /** Un groupe de boutons dont un seul est actif. Les valeurs impossibles avec le reste du choix sont grisées. */
  function groupe(cle, titre, valeurs, { classe = '', utile = () => true } = {}) {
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
    const cadre = el('fieldset', { class: `groupe ${classe}` }, el('legend', {}, titre), el('div', { class: 'options' }, ...boutons.map((b) => b.etiquette)));
    groupes.push(() => {
      cadre.hidden = !utile();
      for (const { valeur, entree } of boutons) {
        entree.checked = choix[cle] === valeur;
        // Changer de palier reste toujours permis : c'est ce qui débloque le reste.
        entree.disabled = cle !== 'paliers' && !entree.checked && !possible(contexte, { ...choix, [cle]: valeur });
      }
    });
    return cadre;
  }

  const compte = el('p', { class: 'aide', role: 'status' });
  const mettreAJour = () => {
    for (const actualiser of groupes) actualiser();
    const manque = contenu.querySelector('.groupe:not([hidden]) input:disabled') ? ' Les choix grisés manquent de questions' : '';
    const conseil = choix.paliers < CATALOGUE.paliers ? ' : montez d\'un palier.' : '.';
    compte.replaceChildren(insecables(`${choix.paliers * CATALOGUE.nuancesParPalier} nuances en jeu.${manque && manque + conseil}`));
  };

  const contenu = el('div', { class: 'page jeu-libre' },
    el('h1', {}, 'Jeu libre'),
    reprise(contexte),
    groupe('exercice', 'Exercice', Object.entries(CHOIX), { classe: 'exercices' }),
    groupe('paliers', 'Jusqu\'au palier', Array.from({ length: CATALOGUE.paliers }, (_, i) => [i + 1, String(i + 1)])),
    compte,
    // « Recréer » n'a pas de niveau : c'est de voir ou non le modèle qui change tout.
    groupe('niveau', 'Difficulté', Object.entries(DIFFICULTES), { utile: () => choix.exercice !== 'recreer' }),
    groupe('cibleVisible', 'Modèle', [[false, 'Caché'], [true, 'Visible']], { utile: () => choix.exercice === 'recreer' }),
    groupe('famille', 'Famille', [[null, 'Toutes'], ...CATALOGUE.familles.map((f) => [f, majuscule(f), pastilleDeFamille(contexte, f)])], { classe: 'familles' }),
    el('div', { class: 'pied' }, el('button', { type: 'button', class: 'bouton', onclick: () => nouvellePartie(contexte, choix) }, 'Commencer')));
  mettreAJour();
  return { titre: 'Jeu libre', onglet: 'jeu', contenu };
}
