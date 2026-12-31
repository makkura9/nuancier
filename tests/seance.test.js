// La séance du jour : ce qu'elle contient, dans quel ordre, et des parcours entiers à dates simulées.

import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { enregistrer, estAcquise, paliersOuverts, terminer } from '../js/moteur/jeu.js';
import { creerGenerateur } from '../js/moteur/questions.js';
import { attente, noterConfusion, presenter, SORTIE } from '../js/moteur/revision.js';
import { progressionVide, reparer } from '../js/moteur/sauvegarde.js';
import { lireLesScenes } from '../js/moteur/scenes.js';
import { composer, compterLesEtapes, questionSuivante } from '../js/moteur/seance.js';
import { CATALOGUE, REVISION, SEANCE, TERRAIN } from '../js/reglages.js';

const nuances = JSON.parse(await readFile(new URL('../donnees/nuances.json', import.meta.url), 'utf8'));
const parId = new Map(nuances.map((n) => [n.id, n]));
const scenes = lireLesScenes(JSON.parse(await readFile(new URL('../donnees/scenes.json', import.meta.url), 'utf8')), nuances);
const DEBUT = 20_000;

function hasardDe(graine) {
  return () => (graine = (graine * 48271) % 2147483647) / 2147483647;
}

/** Une progression où ces nuances sont connues, vues il y a tant de jours. */
function progressionAvec(entrees, jour) {
  const progression = progressionVide();
  for (const [id, boite, ilYA] of entrees) progression.nuances[id] = { boite, vue: jour - ilYA, depuis: jour - ilYA - 40, acquise: boite >= REVISION.acquise ? jour - ilYA : null };
  return progression;
}

const composerAvec = (progression, { jour = DEBUT, graine = 1, paliers = paliersOuverts(progression, nuances) } = {}) => composer({ progression, nuances, paliers, jour }, hasardDe(graine));
const genres = (etapes) => etapes.map((e) => e.genre);

test('première séance : les trois verts du cahier des charges, présentés puis rappelés', () => {
  const etapes = composerAvec(progressionVide());
  assert.equal(etapes.length, SEANCE.questions);
  assert.deepEqual(etapes.filter((e) => e.genre === 'nouvelle').map((e) => e.id), ['vert-olive', 'vert-canard', 'vert-foret']);
  assert.deepEqual(compterLesEtapes(etapes), { aRevoir: 0, confusions: 0, nouvelles: 3 });
  for (const id of SEANCE.premieres) assert.equal(parId.get(id).palier, 1);
});

test('priorités : les nuances à revoir, puis les confusions, puis trois nouvelles au plus', () => {
  const palier1 = nuances.filter((n) => n.palier === 1).map((n) => n.id);
  // Douze nuances à revoir : il ne reste de place pour rien d'autre.
  const chargee = progressionAvec(palier1.slice(0, 15).map((id) => [id, 1, 2]), DEBUT);
  noterConfusion(chargee, palier1[14], palier1[13], DEBUT - 1);
  assert.deepEqual(new Set(genres(composerAvec(chargee))), new Set(['revoir']));
  assert.equal(composerAvec(chargee).length, SEANCE.questions);
  // Sept à revoir, deux confusions : trois places, donc une seule nouvelle nuance, qui en prend deux.
  const moyenne = progressionAvec([...palier1.slice(0, 7).map((id) => [id, 1, 2]), ...palier1.slice(7, 12).map((id) => [id, 2, 1])], DEBUT);
  noterConfusion(moyenne, palier1[7], palier1[8], DEBUT - 1);
  noterConfusion(moyenne, palier1[9], palier1[10], DEBUT - 1);
  assert.deepEqual(compterLesEtapes(composerAvec(moyenne)), { aRevoir: 7, confusions: 2, nouvelles: 1 });
  // Une confusion dont une nuance est à revoir n'ajoute pas d'étape, et on n'interroge jamais sur une nuance inconnue.
  const melee = progressionAvec([[palier1[0], 1, 2], [palier1[1], 3, 1]], DEBUT);
  noterConfusion(melee, palier1[0], palier1[1], DEBUT - 1);
  noterConfusion(melee, palier1[5], palier1[6], DEBUT - 1);
  assert.equal(compterLesEtapes(composerAvec(melee)).confusions, 0);
  noterConfusion(melee, palier1[1], palier1[6], DEBUT - 1);
  assert.deepEqual(composerAvec(melee).filter((e) => e.genre === 'confusion'), [{ genre: 'confusion', id: palier1[1], adversaire: palier1[6] }]);
});

test('trois nouvelles nuances par jour, même si l\'on recommence une séance', () => {
  const progression = progressionVide();
  presenter(progression, 'vert-olive', DEBUT);
  presenter(progression, 'vert-canard', DEBUT);
  assert.equal(compterLesEtapes(composerAvec(progression)).nouvelles, 1);
  presenter(progression, 'vert-foret', DEBUT);
  assert.deepEqual(composerAvec(progression), [], 'plus rien à faire aujourd\'hui');
  assert.equal(compterLesEtapes(composerAvec(progression, { jour: DEBUT + 1 })).nouvelles, 3);
});

test('rien à revoir, rien de nouveau : pas de séance', () => {
  const finie = progressionAvec(nuances.map((n) => [n.id, SORTIE, 1]), DEBUT);
  assert.deepEqual(composerAvec(finie), []);
});

/** Joue une séance entière en contrôlant chaque question. Rend ses résultats. */
function jouer({ progression, generateur, jour, hasard, reussite }) {
  const paliers = paliersOuverts(progression, nuances);
  const etapes = composer({ progression, nuances, paliers, jour }, hasard);
  if (etapes.length === 0) return null;
  assert.equal(etapes.length, SEANCE.questions);
  const seance = { etapes, resultats: [] };
  const aFaire = new Set(etapes.filter((e) => e.id).map((e) => e.id));
  const recreerCaches = () => seance.resultats.filter((r) => r.question.exercice === 'recreer' && !r.question.cibleVisible).length;
  let decouvertes = 0;
  while (seance.resultats.length < SEANCE.questions) {
    const { question, aPresenter } = questionSuivante(seance, { progression, generateur, paliers }, hasard);
    const etape = etapes[seance.resultats.length];
    const contexte = JSON.stringify({ jour, etape, question });
    if (aPresenter) {
      assert.equal(aPresenter, question.cible, contexte);
      assert.ok(!progression.nuances[aPresenter], `déjà présentée : ${contexte}`);
      assert.ok(parId.get(aPresenter).palier <= paliers, contexte);
      presenter(progression, aPresenter, jour);
      decouvertes += 1;
    }
    const nomme = ['quiz', 'duel', 'scene', 'recreer'].includes(question.exercice);
    // Présentation avant interrogation, et rien qui sorte des paliers ouverts
    if (nomme) assert.ok(progression.nuances[question.cible], `jamais présentée : ${contexte}`);
    for (const id of question.choix ?? question.ordre ?? []) assert.ok(parId.get(id).palier <= paliers, contexte);
    if (etape.id) assert.equal(question.cible, etape.id, contexte);
    // Le mode terrain attend le dernier palier, et une nuance déjà bien connue.
    const enTerrain = paliers === CATALOGUE.paliers && nomme && progression.nuances[question.cible].boite >= TERRAIN.boite;
    if (question.terrain) assert.ok(enTerrain && TERRAIN.exercices.includes(question.exercice), contexte);
    // La même nuance ne revient pas coup sur coup.
    const derniers = seance.resultats.slice(-2).map((r) => r.question).filter((q) => q.exercice !== 'intrus').map((q) => q.cible);
    if (nomme) assert.ok(!derniers.includes(question.cible), contexte);
    const juste = hasard() < reussite;
    const autre = question.choix?.find((id) => id !== question.cible) ?? null;
    const resultat = { question, juste, score: juste ? 80 : 20, comparee: question.exercice === 'recreer' ? null : autre };
    const avant = structuredClone(progression.nuances[question.cible]);
    enregistrer(progression, resultat, { jour, seance: true, opposables: () => true });
    if (nomme && etape.genre === 'revoir') assert.equal(progression.nuances[question.cible].boite, juste ? avant.boite + 1 : 1, contexte);
    else if (nomme) assert.deepEqual(progression.nuances[question.cible], avant, `la boîte a bougé hors révision : ${contexte}`);
    seance.resultats.push(resultat);
    aFaire.delete(question.cible);
  }
  assert.deepEqual([...aFaire], [], 'chaque nuance prévue est interrogée');
  assert.ok(decouvertes <= SEANCE.nouvelles);
  assert.ok(recreerCaches() <= SEANCE.recreer);
  terminer(progression, { jour, seance: true });
  return seance.resultats;
}

/** Suit un joueur pendant des mois. « assiduite » : la part des jours où il joue. */
function suivre({ graine, reussite, assiduite = 1, jours = 420 }) {
  const hasard = hasardDe(graine);
  const generateur = creerGenerateur(nuances, hasard, scenes);
  let progression = progressionVide();
  let toutesVues = null;
  let seances = 0;
  const faits = { terrain: 0 };
  for (let jour = DEBUT; jour < DEBUT + jours; jour++) {
    if (hasard() >= assiduite) continue;
    const resultats = jouer({ progression, generateur, jour, hasard, reussite });
    if (resultats) seances += 1;
    for (const { question } of resultats ?? []) {
      faits[question.exercice] = (faits[question.exercice] ?? 0) + 1;
      if (question.terrain) faits.terrain += 1;
    }
    // Fermer puis rouvrir l'appli ne change rien.
    const relue = reparer(JSON.parse(JSON.stringify(progression)), nuances, jour);
    assert.deepEqual(relue, progression);
    progression = relue;
    if (toutesVues === null && Object.keys(progression.nuances).length === nuances.length) toutesVues = jour - DEBUT + 1;
  }
  return { progression, toutesVues, seances, faits };
}

test('un an de séances : chaque question est permise, et tout le catalogue est découvert puis acquis', () => {
  for (const [graine, reussite, assiduite] of [[11, 0.8, 1], [12, 0.8, 1], [13, 0.95, 1], [14, 0.9, 0.7]]) {
    const { progression, toutesVues, faits } = suivre({ graine, reussite, assiduite });
    assert.ok(toutesVues !== null, `nuances découvertes : ${Object.keys(progression.nuances).length}`);
    assert.ok(nuances.every((n) => estAcquise(progression, n)));
    assert.equal(paliersOuverts(progression, nuances), CATALOGUE.paliers);
    // Tous les exercices servent, et le mode terrain finit par venir.
    assert.deepEqual(Object.keys(faits).sort(), ['duel', 'intrus', 'quiz', 'recreer', 'scene', 'terrain', 'trier']);
    for (const [quoi, n] of Object.entries(faits)) assert.ok(n >= 50, `${quoi} : ${n} fois. ${JSON.stringify(faits)}`);
  }
});

test('le palier 2 s\'ouvre au plus tôt le dixième jour', () => {
  const hasard = hasardDe(21);
  const generateur = creerGenerateur(nuances, hasard, scenes);
  const progression = progressionVide();
  let ouverture = null;
  for (let j = 1; j <= 15; j++) {
    if (ouverture === null && paliersOuverts(progression, nuances) === 2) ouverture = j;
    jouer({ progression, generateur, jour: DEBUT + j, hasard, reussite: 1 });
  }
  assert.equal(ouverture, 10);
});

test('une erreur revient dans la même séance, un peu plus tard et dans l\'autre sens', () => {
  const generateur = creerGenerateur(nuances, hasardDe(31), scenes);
  const progression = progressionVide();
  const etapes = composerAvec(progression);
  const seance = { etapes, resultats: [] };
  for (let i = 0; i < SEANCE.questions; i++) {
    const { question, aPresenter } = questionSuivante(seance, { progression, generateur, paliers: 1 }, hasardDe(32 + i));
    if (aPresenter) presenter(progression, aPresenter, DEBUT);
    // Seul le rappel de vert canard est manqué.
    const juste = !(etapes[i].genre === 'rappel' && etapes[i].id === 'vert-canard');
    seance.resultats.push({ question, juste });
  }
  const passages = seance.resultats.filter((r) => r.question.cible === 'vert-canard' && r.question.exercice !== 'intrus');
  assert.deepEqual(passages.map((r) => r.juste), [true, false, true]);
  assert.deepEqual(passages.map((r) => r.question.sens), ['nom', 'couleur', 'nom']);
});

test('une nuance confondue est révisée en duel contre sa rivale', () => {
  const generateur = creerGenerateur(nuances, hasardDe(41), scenes);
  const progression = progressionAvec([['vert-canard', 2, 3]], DEBUT);
  noterConfusion(progression, 'vert-canard', 'bleu-petrole', DEBUT - 3);
  const etapes = composerAvec(progression);
  assert.deepEqual(etapes[0], { genre: 'revoir', id: 'vert-canard' });
  const { question } = questionSuivante({ etapes, resultats: [] }, { progression, generateur, paliers: 1 });
  assert.deepEqual([question.exercice, question.cible, [...question.choix].sort()], ['duel', 'vert-canard', ['bleu-petrole', 'vert-canard']]);
});

test('attente avant la prochaine révision, telle que l\'annonce une fiche', () => {
  const progression = progressionAvec([['azur', 3, 1], ['jade', 1, 5], ['rubis', SORTIE, 2]], DEBUT);
  assert.deepEqual(['azur', 'jade', 'rubis', 'kaki'].map((id) => attente(progression.nuances[id], DEBUT)), [3, 0, null, null]);
});
