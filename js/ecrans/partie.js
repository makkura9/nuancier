// Une partie : des questions, chacune suivie de sa correction, puis un bilan.
// Deux genres : la séance du jour, composée par l'appli, et la partie libre, réglée par le joueur.

import { montrerCorrection } from '../exercices/correction.js';
import { EXERCICES } from '../exercices/tous.js';
import { barreDuHaut, el, icone } from '../interface.js';
import { garder, lire } from '../memoire.js';
import { enregistrer, gains, paliersOuverts, terminer } from '../moteur/jeu.js';
import { confusionsActives, presenter } from '../moteur/revision.js';
import { composer, questionSuivante } from '../moteur/seance.js';
import { CATALOGUE, CONFUSIONS, PARTIE, TERRAIN, VARIETE_MINIMALE } from '../reglages.js';
import { bilan } from './bilan.js';
import { presentation } from './presentation.js';

// À augmenter si la forme d'une partie change : une partie interrompue sous l'ancienne forme est alors oubliée.
const FORMAT = 1;

// Le mélange alterne exercices rapides et exercices plus longs.
const MELANGE = ['quiz', 'trier', 'scene', 'recreer', 'duel', 'intrus'];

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

/** Le mode terrain attend le dernier palier, et une question qui fasse nommer une couleur. */
export const terrainPossible = ({ exercice, paliers }) => paliers === CATALOGUE.paliers && ['melange', ...TERRAIN.exercices].includes(exercice);

// --- Commencer et reprendre -----------------------------------------------------------------------------------------

export function nouvellePartie(contexte, choix) {
  const options = { ...choix, terrain: choix.terrain && terrainPossible(choix) };
  commencer(contexte, 'partie', { total: PARTIE.questions, options, exercices: exercicesDe(contexte, options) });
}

/** Des duels entre nuances confondues. Chaque paire passe deux fois : on demande l'une, puis l'autre. */
export function nouveauxDuels(contexte) {
  const paires = confusionsActives(contexte.progression).map((c) => (Math.random() < 0.5 ? c.ids : c.ids.toReversed())).slice(0, PARTIE.questions / 2);
  commencer(contexte, 'partie', { total: 2 * paires.length, paires });
}

/** Le programme du jour. Vide s'il n'y a rien à revoir ni à découvrir. */
export const programme = ({ progression, nuances }, jour) => composer({ progression, nuances, paliers: paliersOuverts(progression, nuances), jour });

export function nouvelleSeance(contexte) {
  const etapes = programme(contexte, contexte.aujourdhui());
  if (etapes.length > 0) commencer(contexte, 'seance', { total: etapes.length, etapes, paliers: paliersOuverts(contexte.progression, contexte.nuances) });
}

/** La partie est faite de valeurs simples : on peut la garder dans le navigateur, et la retrouver si la page se ferme. */
function commencer(contexte, genre, propre) {
  contexte[genre] = { format: FORMAT, genre, jour: contexte.aujourdhui(), avant: structuredClone(contexte.progression), resultats: [], ...propre };
  poserLaSuivante(contexte, contexte[genre]);
  contexte.aller(`/${genre}`);
}

/** Retrouve une partie interrompue par la fermeture de la page. La séance d'un autre jour, elle, est oubliée. */
export function retrouver({ parId, scenes, aujourdhui }, genre) {
  const p = lire(genre);
  if (p?.format !== FORMAT || (genre === 'seance' && p.jour !== aujourdhui())) return null;
  const dessinee = (q) => q.exercice !== 'scene' || Object.keys(q.objets).every((id) => scenes.get(q.scene)?.objets.some((o) => o.id === id));
  const connue = (q) => Object.hasOwn(EXERCICES, q.exercice) && [q.cible, ...(q.choix ?? q.ordre ?? [])].every((id) => !id || parId.has(id)) && dessinee(q);
  try {
    const finie = p.resultats.length === p.total && p.gains;
    return (finie || p.question) && [p.question, ...p.resultats.map((r) => r.question)].every((q) => !q || connue(q)) ? p : null;
  } catch {
    return null; // des données abîmées : mieux vaut une nouvelle partie
  }
}

const numeroDeQuestion = ({ resultats, corrigee }) => resultats.length + (corrigee ? 0 : 1);

/** Où en est cette partie ? null si elle est finie, ou s'il n'y en a pas. */
const enCours = (p) => (p?.question ? `question ${numeroDeQuestion(p)} sur ${p.total}` : null);

/** Où en est la séance du jour ? */
export const seanceEnPause = ({ seance, aujourdhui }) => (seance?.jour === aujourdhui() ? enCours(seance) : null);

/** Garde la réponse en cours. À appeler quand la page passe à l'arrière-plan : le téléphone peut alors la fermer. */
export function garderLesParties(contexte) {
  for (const genre of ['partie', 'seance']) if (enCours(contexte[genre])) garder(genre, contexte[genre]);
}

/** Un geste « retour » fait sortir d'une partie libre sans l'arrêter : de quoi y revenir. */
export const reprise = ({ partie }) => (enCours(partie) ? el('a', { class: 'bouton discret', href: '#/partie' }, `Reprendre à la question ${numeroDeQuestion(partie)}`) : null);

// --- Poser la question suivante ----------------------------------------------------------------------------------------

function poserLaSuivante(contexte, p) {
  // « brouillon » : la réponse en cours, gardée si le joueur sort puis revient
  Object.assign(p, { question: null, aPresenter: null, brouillon: null, corrigee: false });
  if (p.resultats.length < p.total) Object.assign(p, p.genre === 'seance' ? questionSuivante(p, { ...contexte, paliers: p.paliers }) : { question: questionLibre(contexte, p) });
  garder(p.genre, p);
}

function questionLibre(contexte, { options, exercices, paires, resultats }) {
  const { generateur } = contexte;
  const numero = resultats.length;
  if (paires) {
    const paire = paires[numero % paires.length];
    const [cible, adversaire] = numero < paires.length ? paire : paire.toReversed();
    return generateur.duel({ cible, adversaire });
  }
  const exercice = exercices[numero % exercices.length];
  const posees = resultats.map((r) => r.question);
  // Le modèle visible est une initiation : il ne vaut que pour une partie entière de « Recréer ».
  const cibleVisible = options.exercice === 'recreer' && options.cibleVisible;
  return (exercice === 'duel' && duelDeConfusion(contexte, options, posees)) || generateur[exercice]({ ...options, cibleVisible, posees });
}

/** De temps en temps, un duel oppose deux nuances que le joueur a confondues, si elles entrent dans ses réglages. */
function duelDeConfusion({ progression, generateur, parId }, { niveau, famille, paliers, terrain }, posees) {
  if (Math.random() >= CONFUSIONS.part) return null;
  for (const { ids } of confusionsActives(progression)) {
    if (ids.some((id) => parId.get(id).palier > paliers)) continue;
    const cible = ids.find((id) => (famille === null || parId.get(id).famille === famille) && !posees.some((q) => q.cible === id));
    const duel = cible && generateur.duel({ cible, adversaire: ids.find((id) => id !== cible), terrain });
    if (duel?.niveau === niveau) return duel;
  }
  return null;
}

// --- Les écrans ------------------------------------------------------------------------------------------------------------

const avancement = (numero, total, { terrain }) =>
  el('div', { class: 'avancement' },
    el('span', {}, `${numero} sur ${total}${terrain ? ' · terrain' : ''}`),
    el('span', { class: 'jauge', 'aria-hidden': 'true' }, ...Array.from({ length: total }, (_, i) => el('i', { class: i < numero ? 'fait' : '' }))));

function afficher(contexte, genre) {
  const p = contexte[genre];
  const { generateur, progression, nuances } = contexte;
  const seance = genre === 'seance';
  if (!p) return { redirection: seance ? '/' : '/jeu' };
  if (!p.question) return bilan(contexte, p);

  const garderEtRedessiner = () => {
    contexte.sauver();
    garder(genre, p);
    contexte.redessiner();
  };
  const commencerLaQuestion = () => {
    presenter(progression, p.aPresenter, p.jour);
    p.aPresenter = null;
    garderEtRedessiner();
  };
  const repondre = (reponse) => {
    const resultat = { question: p.question, reponse, ...generateur.corriger(p.question, reponse) };
    // Une séance commencée avant minuit compte pour le jour où elle a commencé.
    const quand = { jour: seance ? p.jour : contexte.aujourdhui(), seance };
    resultat.points = enregistrer(progression, resultat, { ...quand, opposables: generateur.peutOpposer });
    p.resultats.push(resultat);
    p.corrigee = true;
    if (p.resultats.length === p.total) {
      const prime = terminer(progression, quand);
      p.gains = { points: p.resultats.reduce((somme, r) => somme + r.points, prime), ...gains(p.avant, progression, nuances) };
    }
    garderEtRedessiner();
  };
  const continuer = () => {
    poserLaSuivante(contexte, p);
    contexte.redessiner();
  };
  const quitter = () => {
    // La séance du jour attend qu'on la reprenne ; une partie libre s'arrête là.
    if (!seance) garder(genre, (contexte[genre] = null));
    contexte.aller('/');
  };

  const numero = numeroDeQuestion(p);
  const exercice = EXERCICES[p.question.exercice];
  const corps = () => {
    if (p.aPresenter) return presentation(contexte, p.aPresenter, p.paliers, commencerLaQuestion);
    if (!p.corrigee) return exercice.poser(p.question, p, contexte, repondre);
    const resultat = p.resultats.at(-1);
    return montrerCorrection({ juste: resultat.juste, points: resultat.points, ...exercice.corriger(p.question, resultat, contexte) }, { continuer, derniere: numero === p.total });
  };
  return {
    titre: p.aPresenter ? 'Nouvelle nuance' : `Question ${numero}`,
    ambiance: 'gris',
    contenu: el('div', { class: 'partie' },
      barreDuHaut(el('button', { type: 'button', class: 'bouton-rond', 'aria-label': seance ? 'Quitter la séance' : 'Quitter la partie', onclick: quitter }, icone('croix')), avancement(numero, p.total, p.question)),
      corps())
  };
}

export const partie = (contexte) => afficher(contexte, 'partie');
export const seance = (contexte) => afficher(contexte, 'seance');
