// Une partie : dix questions, chacune suivie de sa correction, puis un bilan.

import { montrerCorrection } from '../exercices/correction.js';
import { poserDuel } from '../exercices/duel.js';
import { poserQuiz } from '../exercices/quiz.js';
import { barreDuHaut, el, icone } from '../interface.js';
import { PARTIE } from '../reglages.js';
import { bilan } from './bilan.js';

const EXERCICES = { quiz: poserQuiz, duel: poserDuel };
const MELANGE = ['quiz', 'duel'];

export function nouvellePartie(contexte, options) {
  contexte.partie = { options, resultats: [], question: null, correction: null };
  poserLaSuivante(contexte);
  contexte.aller('/partie');
}

function poserLaSuivante({ partie, generateur }) {
  const { exercice, ...options } = partie.options;
  const suivant = exercice === 'melange' ? MELANGE[partie.resultats.length % MELANGE.length] : exercice;
  partie.question = generateur[suivant]({ ...options, eviter: partie.resultats.map((r) => r.question.cible) });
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

  const repondre = (reponse) => {
    p.correction = generateur.corriger(p.question, reponse);
    p.resultats.push({ question: p.question, ...p.correction });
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
        ? montrerCorrection(p.question, p.correction, contexte, { continuer, derniere: numero === PARTIE.questions })
        : EXERCICES[p.question.exercice](p.question, contexte, repondre))
  };
}
