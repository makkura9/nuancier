// La progression gardée dans le navigateur ou dans un fichier : absente, abîmée, modifiée ou intacte.

import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { FORMAT, exporter, importer, nomDuFichier, progressionVide, reparer } from '../js/moteur/sauvegarde.js';

const nuances = JSON.parse(await readFile(new URL('../donnees/nuances.json', import.meta.url), 'utf8'));
const JOUR = 20_800;

const exemple = () => ({
  format: FORMAT,
  points: 340,
  nuances: {
    azur: { boite: 4, vue: JOUR - 3, depuis: JOUR - 12, acquise: JOUR - 7 },
    rubis: { boite: 1, vue: JOUR, depuis: JOUR, acquise: null },
    jade: { boite: 6, vue: JOUR - 1, depuis: JOUR - 40, acquise: JOUR - 30 }
  },
  confusions: { 'azur|bleu-acier': { fois: 2, reste: 1, jour: JOUR - 3 } },
  reussites: { quiz: 12, duel: 3 },
  joues: [JOUR - 2, JOUR - 1, JOUR],
  seance: JOUR
});

test('une progression saine traverse la réparation et l\'aller-retour par un fichier sans rien perdre', () => {
  assert.deepEqual(reparer(exemple(), nuances, JOUR), exemple());
  assert.deepEqual(reparer(progressionVide(), nuances, JOUR), progressionVide());
  const date = new Date(2026, 11, 31, 21, 5);
  const texte = exporter(exemple(), date);
  assert.deepEqual(importer(texte, nuances, JOUR), { progression: exemple(), exporteLe: date });
  assert.equal(nomDuFichier(date), 'nuancier-2026-12-31.json');
  assert.equal(nomDuFichier(new Date(2027, 0, 2)), 'nuancier-2027-01-02.json');
  assert.doesNotMatch(texte, /@|\\\\|Users/);
});

test('données absentes ou absurdes : une progression vide, jamais une erreur', () => {
  for (const brut of [null, undefined, 0, 12, 'texte', [], [1, 2], true, {}, { nuances: null, joues: 'x', confusions: [], reussites: 3 }]) {
    assert.deepEqual(reparer(brut, nuances, JOUR), progressionVide(), JSON.stringify(brut));
  }
});

test('données abîmées : seul ce qui n\'a pas de sens est écarté', () => {
  const abimee = exemple();
  abimee.points = -5;
  Object.assign(abimee.nuances, {
    'couleur-inventee': { boite: 2, vue: JOUR, depuis: JOUR, acquise: null },
    carmin: { boite: 9, vue: JOUR, depuis: JOUR, acquise: null },
    camel: { boite: 2.5, vue: JOUR, depuis: JOUR, acquise: null },
    taupe: { boite: 2, vue: 'hier', depuis: JOUR, acquise: null },
    kaki: null,
    corail: { boite: 3, vue: JOUR - 1 }, //                         date d'acquisition perdue : retrouvée
    cyan: { boite: 2, vue: JOUR + 900, depuis: JOUR + 900, acquise: null } // horloge déréglée : ramenée à aujourd'hui
  });
  Object.assign(abimee.confusions, {
    'azur|azur': { fois: 1, reste: 1, jour: JOUR },
    'rubis|azur': { fois: 1, reste: 1, jour: JOUR }, //  à l'envers : ferait double emploi
    'azur|inconnue': { fois: 1, reste: 1, jour: JOUR },
    'azur|jade': { fois: 0, reste: 1, jour: JOUR },
    'azur|rubis': { fois: 1, reste: 7, jour: JOUR }
  });
  abimee.reussites = { quiz: 12, duel: '3', trier: -1, piratage: 5 };
  abimee.joues = [JOUR, JOUR - 1, JOUR, JOUR + 3, 'lundi', JOUR - 2, null];
  abimee.seance = JOUR + 1;
  const attendue = exemple();
  attendue.points = 0;
  attendue.nuances.corail = { boite: 3, vue: JOUR - 1, depuis: JOUR - 1, acquise: JOUR - 1 };
  attendue.nuances.cyan = { boite: 2, vue: JOUR, depuis: JOUR, acquise: null };
  attendue.reussites = { quiz: 12 };
  attendue.seance = null;
  assert.deepEqual(reparer(abimee, nuances, JOUR), attendue);
  // Réparer deux fois ne change plus rien
  assert.deepEqual(reparer(reparer(abimee, nuances, JOUR), nuances, JOUR), attendue);
});

test('deux nuances devenues trop proches après une correction du catalogue ne sont plus une confusion', () => {
  const brut = { ...progressionVide(), confusions: { 'azur|rubis': { fois: 2, reste: 1, jour: 5 }, 'framboise|pourpre': { fois: 1, reste: 2, jour: 5 } } };
  assert.deepEqual(Object.keys(reparer(brut, nuances, 10).confusions), ['azur|rubis', 'framboise|pourpre']);
  assert.deepEqual(Object.keys(reparer(brut, nuances, 10, (a) => a !== 'framboise').confusions), ['azur|rubis']);
});

test('des noms piégés, comme « constructor », ne trompent pas la lecture', () => {
  const brut = JSON.parse('{"nuances":{"__proto__":{"boite":2,"vue":1},"constructor":{"boite":2,"vue":1}},"confusions":{"constructor|toString":{"fois":1,"reste":1,"jour":1}},"reussites":{"__proto__":{"quiz":3}}}');
  assert.deepEqual(reparer(brut, nuances, JOUR), progressionVide());
});

test('import : un mauvais fichier est refusé, avec la raison', () => {
  const refuse = (texte, raison) => assert.throws(() => importer(texte, nuances, JOUR), raison);
  refuse('', /pas lisible/);
  refuse('<html>', /pas lisible/);
  refuse('null', /ne vient pas de Nuancier/);
  refuse('{"appli":"autre","progression":{}}', /ne vient pas de Nuancier/);
  refuse(JSON.stringify({ appli: 'nuancier' }), /ne vient pas de Nuancier/);
  refuse(JSON.stringify({ appli: 'nuancier', progression: { format: FORMAT + 1 } }), /version plus récente/);
  refuse(JSON.stringify({ appli: 'nuancier', progression: {} }), /version plus récente/);
  assert.equal(importer(JSON.stringify({ appli: 'nuancier', progression: { format: 1, points: 7 } }), nuances, JOUR).exporteLe, null);
});
