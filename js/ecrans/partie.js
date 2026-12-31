// Une partie : dix questions, chacune suivie de sa correction, puis un bilan.

import { montrerCorrection } from '../exercices/correction.js';
import { EXERCICES } from '../exercices/tous.js';
import { barreDuHaut, el, icone } from '../interface.js';
import { PARTIE, VARIETE_MINIMALE } from '../reglages.js';
import { bilan } from './bilan.js';

// Le mélange alterne exercices rapides et exercices plus longs.
const MELANGE = ['quiz', 'trier', 'duel', 'recreer', 'intrus'];

const memoire = new Map();
/** Cet exercice a-t-il assez de questions différentes avec ces options ? */
export function assezDeQuestions({ generateur }, exercice, { niveau, famille, paliers }) {
  const cle = [exercice, niveau, famille, paliers].join('|');
  if (!memoire.has(cle)) memoire.set(cle, generateur.combien(exercice, { niveau, famille, paliers, assez: VARIETE_MINIMALE }) >= VARIETE_MINIMALE);
  return memoire.get(cle);
}

/** Les exercices d'une partie. Un mélange laisse de côté ceux qui manquent de questions. */
export const exercicesDe = (contexte, { exercice, ...options }) =>
  (exercice === 'melange' ? MELANGE : [exercice]).filter((e) => assezDeQuestions(contexte, e, options));

export function nouvellePartie(contexte, options) {
  contexte.partie = { options, exercices: exercicesDe(contexte, options), resultats: [], question: null, brouillon: null, correction: null };
  poserLaSuivante(contexte);
  contexte.aller('/partie');
}

function poserLaSuivante({ partie, generateur }) {
  const { options, exercices, resultats } = partie;
  const exercice = exercices[resultats.length % exercices.length];
  // Le modèle visible est une initiation : il ne vaut que pour une partie entière de « Recréer ».
  const cibleVisible = options.exercice === 'recreer' && options.cibleVisible;
  partie.question = generateur[exercice]({ ...options, cibleVisible, posees: resultats.map((r) => r.question) });
  partie.brouillon = null; // la réponse en cours, gardée si le joueur sort puis revient
  partie.correction = null;
}

const numeroDeQuestion = ({ resultats, correction }) => resultats.length + (correction ? 0 : 1);

/** Un geste « retour » fait sortir de la partie sans l'arrêter : de quoi y revenir. */
export const reprise = ({ partie }) =>
  partie?.question ? el('a', { class: 'bouton discret', href: '#/partie' }, `Reprendre à la question ${numeroDeQuestion(partie)}`) : null;

const avancement = (numero) =>
  el('div', { class: 'avancement' },
    el('span', {}, `${numero} sur ${PARTIE.questions}`),
    el('span', { class: 'jauge', 'aria-hidden': 'true' }, ...Array.from({ length: PARTIE.questions }, (_, i) => el('i', { class: i < numero ? 'fait' : '' }))));

export function partie(contexte) {
  const { partie: p, generateur } = contexte;
  if (!p) return { redirection: '/jeu' };
  if (!p.question) return bilan(contexte);

  const exercice = EXERCICES[p.question.exercice];
  const repondre = (reponse) => {
    p.correction = { question: p.question, reponse, ...generateur.corriger(p.question, reponse) };
    p.resultats.push(p.correction);
    contexte.redessiner();
  };
  const continuer = () => {
    if (p.resultats.length < PARTIE.questions) poserLaSuivante(contexte);
    else p.question = null;
    contexte.redessiner();
  };
  const quitter = () => {
    contexte.partie = null;
    contexte.aller('/');
  };

  const numero = numeroDeQuestion(p);
  return {
    titre: `Question ${numero}`,
    ambiance: 'gris',
    contenu: el('div', { class: 'partie' },
      barreDuHaut(el('button', { type: 'button', class: 'bouton-rond', 'aria-label': 'Quitter la partie', onclick: quitter }, icone('croix')), avancement(numero)),
      p.correction
        ? montrerCorrection({ juste: p.correction.juste, ...exercice.corriger(p.question, p.correction, contexte) }, { continuer, derniere: numero === PARTIE.questions })
        : exercice.poser(p.question, contexte, repondre))
  };
}
