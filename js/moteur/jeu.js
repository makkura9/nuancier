// Le jeu : points, niveaux, paliers, badges et série de jours. Tout se calcule à partir de la progression.

import { BADGES, CATALOGUE, NIVEAUX_DU_JOUEUR, POINTS, REVISION } from '../reglages.js';
import { EXERCICES } from './questions.js';
import { distinguer, noter, noterConfusion } from './revision.js';

// --- Nuances acquises et paliers ------------------------------------------------------------------------------------

export const estAcquise = (progression, { id }) => (progression.nuances[id]?.acquise ?? null) !== null;

const POUR_OUVRIR = Math.ceil(REVISION.partDuPalier * CATALOGUE.nuancesParPalier);

/** Combien de nuances de ce palier manque-t-il pour ouvrir le suivant ? */
export const resteAAcquerir = (progression, nuances, palier) =>
  Math.max(0, POUR_OUVRIR - nuances.filter((n) => n.palier === palier && estAcquise(progression, n)).length);

/** Le dernier palier ouvert. */
export function paliersOuverts(progression, nuances) {
  let palier = 1;
  while (palier < CATALOGUE.paliers && resteAAcquerir(progression, nuances, palier) === 0) palier += 1;
  return palier;
}

// --- Points et niveaux ------------------------------------------------------------------------------------------------

export function pointsDe({ question, juste, score }) {
  if (question.exercice === 'recreer') return Math.round(score * POINTS.recreer * (question.cibleVisible ? POINTS.initiation : 1));
  return juste ? POINTS.juste[question.niveau] : 0;
}

/** Le niveau du joueur : son rang à partir de 1, son titre, et les points où il commence et finit. */
export function niveauDuJoueur(points) {
  const i = NIVEAUX_DU_JOUEUR.findLastIndex(([seuil]) => points >= seuil);
  const [depuis, titre] = NIVEAUX_DU_JOUEUR[i];
  const [jusqua = null, titreSuivant = null] = NIVEAUX_DU_JOUEUR[i + 1] ?? [];
  return { rang: i + 1, titre, depuis, jusqua, titreSuivant };
}

// --- Badges -------------------------------------------------------------------------------------------------------------

/** Tous les badges, gagnés ou non : un par palier, un par famille et un par exercice. */
export function badges(progression, nuances) {
  const nuancesAcquises = (genre, nom, liste) => ({ genre, nom, fait: liste.filter((n) => estAcquise(progression, n)).length, total: liste.length });
  const paliers = Array.from({ length: CATALOGUE.paliers }, (_, i) => i + 1);
  return [
    ...paliers.map((p) => nuancesAcquises('palier', p, nuances.filter((n) => n.palier === p))),
    ...CATALOGUE.familles.map((f) => nuancesAcquises('famille', f, nuances.filter((n) => n.famille === f))),
    ...EXERCICES.map((e) => ({ genre: 'exercice', nom: e, fait: Math.min(progression.reussites[e] ?? 0, BADGES.reussites), total: BADGES.reussites }))
  ].map((b) => ({ ...b, gagne: b.fait === b.total }));
}

// --- Série de jours -----------------------------------------------------------------------------------------------------

/** Le numéro de la semaine, du lundi au dimanche. Le 1er janvier 1970 était un jeudi. */
const semaine = (jour) => Math.floor((jour + 3) / 7);

/**
 * La série de jours consécutifs. Chaque semaine donne un joker, qui couvre un jour manqué de cette semaine-là.
 * « joker » : celui de cette semaine est-il encore disponible ?
 */
export function serieDeJours(joues, jour) {
  let jours = 0;
  let record = 0;
  let dernier = null;
  let jokerPris = null; // la dernière semaine dont le joker a servi
  /** Les jokers couvrent-ils tous les jours manqués entre le dernier jour joué et celui-ci ? */
  const relier = (suivant) => {
    let pris = jokerPris;
    for (let manque = dernier + 1; manque < suivant; manque++) {
      if (semaine(manque) === pris) return false;
      pris = semaine(manque);
    }
    jokerPris = pris;
    return true;
  };
  for (const j of joues) {
    jours = dernier !== null && relier(j) ? jours + 1 : 1;
    record = Math.max(record, jours);
    dernier = j;
  }
  const aJoue = dernier === jour;
  if (dernier !== null && !aJoue && !relier(jour)) jours = 0;
  return { jours, record, aJoue, joker: jokerPris !== semaine(jour) };
}

/** Les sept jours de cette semaine : joués ou non. */
export function semaineEnCours(joues, jour) {
  const lundi = semaine(jour) * 7 - 3;
  return Array.from({ length: 7 }, (_, i) => ({ joue: joues.includes(lundi + i), aujourdhui: lundi + i === jour, aVenir: lundi + i > jour }));
}

// --- Enregistrer ----------------------------------------------------------------------------------------------------------

/** Exercices où une erreur veut dire « j'ai pris une nuance pour une autre ». Trier et L'intrus ne demandent aucun nom. */
const NOMME = ['quiz', 'duel', 'scene', 'recreer'];

/**
 * Enregistre une réponse et rend les points gagnés. En jeu libre, les boîtes ne bougent pas.
 * « opposables » dit si l'appli peut opposer deux nuances : sinon, les avoir confondues n'est pas une faute à travailler.
 */
export function enregistrer(progression, resultat, { jour, seance, opposables }) {
  const { question, juste, comparee } = resultat;
  const { exercice, cible, choix } = question;
  let points = pointsDe(resultat);
  if (NOMME.includes(exercice) && !question.cibleVisible) {
    if (seance) {
      const avant = progression.nuances[cible]?.acquise ?? null;
      noter(progression, cible, juste, jour);
      if (avant === null && estAcquise(progression, { id: cible })) points += POINTS.acquise;
    }
    if (juste) distinguer(progression, cible, choix?.filter((id) => id !== cible) ?? []);
    else if (comparee && opposables(cible, comparee)) noterConfusion(progression, cible, comparee, jour);
  }
  if (juste && !question.cibleVisible) progression.reussites[exercice] = (progression.reussites[exercice] ?? 0) + 1;
  progression.points += points;
  return points;
}

/** Une partie menée à son terme compte pour la série, qu'elle soit libre ou non. Rend la prime de fin, en points. */
export function terminer(progression, { jour, seance }) {
  if (!progression.joues.includes(jour)) progression.joues = [...progression.joues, jour].sort((a, b) => a - b);
  if (!seance) return 0;
  progression.seance = jour;
  progression.points += POINTS.seance;
  return POINTS.seance;
}

/** Ce qu'une partie a rapporté, en plus des points : la progression d'avant, comparée à celle d'après. */
export function gains(avant, apres, nuances) {
  const [niveauAvant, niveau] = [avant, apres].map((p) => niveauDuJoueur(p.points));
  const [palierAvant, palier] = [avant, apres].map((p) => paliersOuverts(p, nuances));
  const dejaGagnes = new Set(badges(avant, nuances).filter((b) => b.gagne).map((b) => b.genre + b.nom));
  return {
    niveau: niveau.rang > niveauAvant.rang ? niveau : null,
    palier: palier > palierAvant ? palier : null,
    badges: badges(apres, nuances).filter((b) => b.gagne && !dejaGagnes.has(b.genre + b.nom)),
    acquises: nuances.filter((n) => estAcquise(apres, n) && !estAcquise(avant, n)).map((n) => n.id)
  };
}
