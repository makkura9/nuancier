// La liste des exercices, dans l'ordre du menu. Chacun fournit :
// - nom ;
// - poser(question, partie, contexte, repondre) : l'écran de la question ; « partie.brouillon » garde la réponse en cours ;
// - corriger(question, correction, contexte) : ce que la correction montre et explique ;
// - resumer(resultat, contexte) : sa ligne dans le bilan.

import { duel } from './duel.js';
import { intrus } from './intrus.js';
import { quiz } from './quiz.js';
import { recreer } from './recreer.js';
import { scene } from './scene.js';
import { trier } from './trier.js';

export const EXERCICES = { quiz, duel, scene, recreer, trier, intrus };
