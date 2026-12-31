// Points, niveaux, paliers, badges et série de jours.

import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { badges, enregistrer, estAcquise, gains, niveauDuJoueur, paliersOuverts, pointsDe, resteAAcquerir, semaineEnCours, serieDeJours, terminer } from '../js/moteur/jeu.js';
import { EXERCICES } from '../js/moteur/questions.js';
import { confusionsActives, numeroDuJour, presenter } from '../js/moteur/revision.js';
import { progressionVide } from '../js/moteur/sauvegarde.js';
import { BADGES, CATALOGUE, NIVEAUX_DU_JOUEUR, POINTS } from '../js/reglages.js';

const nuances = JSON.parse(await readFile(new URL('../donnees/nuances.json', import.meta.url), 'utf8'));
const duPalier = (p) => nuances.filter((n) => n.palier === p);
const LUNDI = numeroDuJour(new Date(2027, 0, 4, 12)); // un lundi
const acquerir = (progression, liste) => liste.forEach((n) => (progression.nuances[n.id] = { boite: 3, vue: LUNDI, depuis: LUNDI, acquise: LUNDI }));

test('un palier s\'ouvre quand 80 % du précédent est acquis, pas avant', () => {
  const progression = progressionVide();
  assert.equal(paliersOuverts(progression, nuances), 1);
  acquerir(progression, duPalier(1).slice(0, 15));
  assert.deepEqual([paliersOuverts(progression, nuances), resteAAcquerir(progression, nuances, 1)], [1, 1]);
  // Une nuance en boîte 2 ne suffit pas.
  progression.nuances[duPalier(1)[15].id] = { boite: 2, vue: LUNDI, depuis: LUNDI, acquise: null };
  assert.equal(paliersOuverts(progression, nuances), 1);
  acquerir(progression, duPalier(1).slice(15, 16));
  assert.deepEqual([paliersOuverts(progression, nuances), resteAAcquerir(progression, nuances, 1)], [2, 0]);
  // Une nuance acquise puis manquée compte toujours : un palier ouvert ne se referme pas.
  progression.nuances[duPalier(1)[0].id].boite = 1;
  assert.equal(paliersOuverts(progression, nuances), 2);
  // Le palier 3 acquis avant le 2 n'ouvre rien.
  acquerir(progression, duPalier(3));
  assert.equal(paliersOuverts(progression, nuances), 2);
  acquerir(progression, nuances);
  assert.equal(paliersOuverts(progression, nuances), CATALOGUE.paliers);
});

test('points : selon le niveau, le score et l\'aide reçue', () => {
  const quiz = (niveau, juste) => pointsDe({ question: { exercice: 'quiz', niveau }, juste });
  assert.deepEqual([quiz('facile', true), quiz('moyen', true), quiz('difficile', true), quiz('difficile', false)], [10, 15, 20, 0]);
  const recreer = (score, cibleVisible = false) => pointsDe({ question: { exercice: 'recreer', cibleVisible }, juste: score >= 60, score });
  assert.deepEqual([recreer(100), recreer(60), recreer(31), recreer(0), recreer(100, true)], [20, 12, 6, 0, 10]);
});

test('niveaux : des seuils croissants, un titre chacun', () => {
  const seuils = NIVEAUX_DU_JOUEUR.map(([s]) => s);
  assert.equal(seuils[0], 0);
  assert.deepEqual(seuils, [...new Set(seuils)].sort((a, b) => a - b));
  assert.equal(new Set(NIVEAUX_DU_JOUEUR.map(([, t]) => t)).size, seuils.length);
  assert.deepEqual(niveauDuJoueur(0), { rang: 1, titre: 'Petit bleu', depuis: 0, jusqua: seuils[1], titreSuivant: 'Rouge de confusion' });
  for (const [i, s] of seuils.entries()) {
    assert.equal(niveauDuJoueur(s).rang, i + 1);
    if (i > 0) assert.equal(niveauDuJoueur(s - 1).rang, i);
  }
  const sommet = niveauDuJoueur(10 ** 9);
  assert.deepEqual([sommet.rang, sommet.jusqua, sommet.titreSuivant], [seuils.length, null, null]);
});

test('badges : un par palier, par famille et par exercice', () => {
  const progression = progressionVide();
  const gagnes = () => badges(progression, nuances).filter((b) => b.gagne).map((b) => b.nom);
  assert.equal(badges(progression, nuances).length, CATALOGUE.paliers + CATALOGUE.familles.length + EXERCICES.length);
  assert.deepEqual(gagnes(), []);
  const oranges = nuances.filter((n) => n.famille === 'oranges');
  acquerir(progression, oranges.slice(1));
  progression.reussites.duel = BADGES.reussites - 1;
  assert.deepEqual(gagnes(), []);
  acquerir(progression, oranges.slice(0, 1));
  progression.reussites.duel += 1;
  assert.deepEqual(gagnes(), ['oranges', 'duel']);
  progression.reussites.duel += 100;
  const duel = badges(progression, nuances).find((b) => b.nom === 'duel');
  assert.deepEqual([duel.fait, duel.total], [BADGES.reussites, BADGES.reussites]);
  acquerir(progression, nuances);
  assert.equal(gagnes().length, CATALOGUE.paliers + CATALOGUE.familles.length + 1);
});

test('série : un joker par semaine couvre un jour manqué', () => {
  const serie = (joues, jour) => { const { jours, record, joker } = serieDeJours(joues.map((j) => LUNDI + j), LUNDI + jour); return [jours, record, joker]; };
  // Les jours sont comptés depuis un lundi : 6 est un dimanche, 7 le lundi suivant.
  assert.deepEqual(serie([], 0), [0, 0, true]);
  assert.deepEqual(serie([0], 0), [1, 1, true]);
  assert.deepEqual(serie([0, 1, 2], 2), [3, 3, true]);
  assert.deepEqual(serie([0, 1, 2], 3), [3, 3, true], 'pas encore joué aujourd\'hui : la série tient, sans joker');
  assert.deepEqual(serie([0, 1, 2], 4), [3, 3, false], 'jeudi manqué : le joker de la semaine le couvre');
  assert.deepEqual(serie([0, 1, 2], 5), [0, 3, true], 'jeudi et vendredi manqués : un joker ne suffit pas');
  assert.deepEqual(serie([0, 1, 2, 4], 4), [4, 4, false], 'reprise le vendredi : quatre jours joués d\'affilée, avec un joker');
  assert.deepEqual(serie([0, 2, 4], 4), [1, 2, false], 'deux jours manqués la même semaine');
  assert.deepEqual(serie([0, 2, 3, 4, 5, 6, 7, 9], 9), [8, 8, false], 'un par semaine, deux semaines de suite');
  assert.deepEqual(serie([3, 4, 5, 8], 8), [4, 4, false], 'dimanche et lundi manqués : chacun le joker de sa semaine');
  assert.deepEqual(serie([3, 4, 5, 9], 9), [1, 3, true], 'dimanche, lundi et mardi : trop long');
  assert.deepEqual(serie([0, 1, 2, 3, 20], 20), [1, 4, true], 'le record reste');
  assert.equal(serieDeJours([LUNDI], LUNDI).aJoue, true);
  assert.equal(serieDeJours([LUNDI], LUNDI + 1).aJoue, false);
});

test('la semaine affichée va du lundi au dimanche', () => {
  const jours = semaineEnCours([LUNDI - 1, LUNDI, LUNDI + 2], LUNDI + 3);
  assert.deepEqual(jours.map((j) => j.joue), [true, false, true, false, false, false, false]);
  assert.deepEqual(jours.map((j) => j.aujourdhui), [false, false, false, true, false, false, false]);
  assert.deepEqual(jours.map((j) => j.aVenir), [false, false, false, false, true, true, true]);
  // Du lundi au dimanche, la même semaine
  for (let j = 0; j < 7; j++) assert.equal(semaineEnCours([], LUNDI + j).findIndex((x) => x.aujourdhui), j);
});

test('enregistrer : en séance les boîtes bougent, en jeu libre seulement les points et les confusions', () => {
  const quiz = { exercice: 'quiz', niveau: 'facile', cible: 'azur', choix: ['azur', 'rubis', 'camel', 'jade'] };
  const jour = LUNDI + 1;
  for (const seance of [true, false]) {
    const progression = progressionVide();
    presenter(progression, 'azur', LUNDI);
    const noter = (plus) => enregistrer(progression, { question: quiz, comparee: 'jade', ...plus }, { jour, seance, opposables: () => true });
    assert.equal(noter({ juste: false, comparee: 'rubis' }), 0);
    assert.deepEqual(confusionsActives(progression).map((c) => c.ids), [['azur', 'rubis']]);
    assert.deepEqual(progression.reussites, {});
    assert.equal(noter({ juste: true }), POINTS.juste.facile);
    assert.equal(confusionsActives(progression)[0].reste, 1, 'rubis était parmi les choix : la confusion s\'efface à moitié');
    assert.deepEqual([progression.points, progression.reussites], [10, { quiz: 1 }]);
    assert.deepEqual(progression.nuances.azur, { boite: 1, vue: seance ? jour : LUNDI, depuis: LUNDI, acquise: null });
  }
});

test('enregistrer : les cas où une erreur n\'est pas une confusion', () => {
  const progression = progressionVide();
  const noter = (question, plus, opposables = true) => enregistrer(progression, { question, juste: false, ...plus }, { jour: LUNDI, seance: true, opposables: () => opposables });
  noter({ exercice: 'intrus', niveau: 'facile', cible: 'azur', choix: ['azur', 'rubis', 'carmin', 'pourpre'] }, { comparee: 'rubis' });
  noter({ exercice: 'trier', niveau: 'facile', ordre: ['azur', 'rubis'] }, { comparees: ['azur', 'rubis'] });
  noter({ exercice: 'recreer', cible: 'azur' }, { comparee: null, score: 10 });
  noter({ exercice: 'recreer', cible: 'framboise' }, { comparee: 'pourpre', score: 10 }, false); // voisines : jamais opposées
  noter({ exercice: 'recreer', cible: 'azur', cibleVisible: true }, { comparee: 'jade', score: 10 });
  assert.deepEqual(progression.confusions, {});
  noter({ exercice: 'recreer', cible: 'azur' }, { comparee: 'bleu-acier', score: 10 });
  assert.deepEqual(Object.keys(progression.confusions), ['azur|bleu-acier']);
  // Avec le modèle sous les yeux, une réussite ne prouve rien : ni boîte, ni badge
  presenter(progression, 'azur', LUNDI - 1);
  noter({ exercice: 'recreer', cible: 'azur', cibleVisible: true }, { juste: true, comparee: null, score: 100 });
  assert.equal(progression.nuances.azur.boite, 1);
  assert.deepEqual(progression.reussites, {});
});

test('ce qu\'une partie a rapporté : points, niveau, palier, badges et nuances acquises', () => {
  const avant = progressionVide();
  acquerir(avant, duPalier(1).slice(0, 15));
  avant.points = 140;
  const derniere = duPalier(1)[15];
  avant.nuances[derniere.id] = { boite: 2, vue: LUNDI, depuis: LUNDI, acquise: null };
  const apres = structuredClone(avant);
  const jour = LUNDI + 2;
  const points = enregistrer(apres, { question: { exercice: 'quiz', niveau: 'moyen', cible: derniere.id, choix: [derniere.id] }, juste: true }, { jour, seance: true, opposables: () => true });
  assert.equal(points, POINTS.juste.moyen + POINTS.acquise);
  assert.ok(estAcquise(apres, derniere));
  assert.equal(terminer(apres, { jour, seance: true }), POINTS.seance);
  assert.equal(terminer(apres, { jour, seance: false }), 0);
  assert.deepEqual([apres.joues, apres.seance, apres.points], [[jour], jour, 140 + points + POINTS.seance]);
  const g = gains(avant, apres, nuances);
  assert.deepEqual([g.niveau.titre, g.palier, g.badges, g.acquises], ['Rouge de confusion', 2, [], [derniere.id]]);
  assert.deepEqual(gains(apres, apres, nuances), { niveau: null, palier: null, badges: [], acquises: [] });
});
