// Boîtes, dates et confusions. Les dates sont simulées, changements d'heure compris.

import assert from 'node:assert/strict';
import test from 'node:test';
import { aRevoir, attente, confusionsActives, distinguer, listeDesConfusions, noter, noterConfusion, numeroDuJour, presenter, SORTIE } from '../js/moteur/revision.js';
import { progressionVide } from '../js/moteur/sauvegarde.js';
import { CONFUSIONS, REVISION } from '../js/reglages.js';

const DEBUT = 20_000;

/** Le numéro du jour, vu d'un fuseau horaire donné. */
function dansLeFuseau(fuseau, faire) {
  const ancien = process.env.TZ;
  process.env.TZ = fuseau;
  try {
    return faire();
  } finally {
    if (ancien === undefined) delete process.env.TZ;
    else process.env.TZ = ancien;
  }
}

test('un jour est un jour du calendrier, à toute heure et dans tout fuseau', () => {
  for (const fuseau of ['Europe/Zurich', 'America/Los_Angeles', 'Pacific/Kiritimati', 'Asia/Kolkata']) {
    dansLeFuseau(fuseau, () => {
      const matin = numeroDuJour(new Date(2027, 0, 15, 0, 1));
      assert.ok(Number.isInteger(matin));
      assert.equal(numeroDuJour(new Date(2027, 0, 15, 23, 59)), matin, fuseau);
      assert.equal(numeroDuJour(new Date(2027, 0, 16, 0, 0)), matin + 1, fuseau);
      assert.equal(new Date(matin * 86_400_000).toISOString().slice(0, 10), '2027-01-15', fuseau);
    });
  }
});

test('changement d\'heure : la journée de 23 heures et celle de 25 heures comptent pour une', () => {
  dansLeFuseau('Europe/Zurich', () => {
    // Le fuseau est bien pris en compte, sinon ce test ne prouverait rien.
    const duree = (mois, jour) => (new Date(2027, mois, jour + 1) - new Date(2027, mois, jour)) / 3_600_000;
    assert.equal(duree(2, 28), 23);
    assert.equal(duree(9, 31), 25);
    for (const [mois, jour] of [[2, 28], [9, 31]]) {
      const veille = numeroDuJour(new Date(2027, mois, jour - 1, 12));
      for (const heure of [0, 1, 2, 3, 12, 23]) assert.equal(numeroDuJour(new Date(2027, mois, jour, heure, 30)), veille + 1, `${jour}/${mois + 1} à ${heure} h 30`);
      assert.equal(numeroDuJour(new Date(2027, mois, jour + 1, 0, 5)), veille + 2);
      // Vue tard la veille, une nuance de la première boîte est à revoir dès le lendemain matin, pas avant.
      const progression = progressionVide();
      presenter(progression, 'azur', numeroDuJour(new Date(2027, mois, jour - 1, 23, 50)));
      assert.deepEqual(aRevoir(progression, numeroDuJour(new Date(2027, mois, jour - 1, 23, 59))), []);
      assert.deepEqual(aRevoir(progression, numeroDuJour(new Date(2027, mois, jour, 0, 10))), ['azur']);
    }
  });
});

test('les cinq boîtes : 1, 2, 4, 8 et 16 jours, puis la nuance sort des révisions', () => {
  assert.deepEqual(REVISION.delais, [1, 2, 4, 8, 16]);
  const progression = progressionVide();
  presenter(progression, 'azur', DEBUT);
  const etat = progression.nuances.azur;
  let jour = DEBUT;
  for (const [i, delai] of REVISION.delais.entries()) {
    assert.equal(etat.boite, i + 1);
    assert.equal(attente(etat, jour), delai);
    assert.deepEqual(aRevoir(progression, jour + delai - 1), [], `trop tôt, boîte ${i + 1}`);
    jour += delai;
    assert.deepEqual(aRevoir(progression, jour), ['azur']);
    noter(progression, 'azur', true, jour);
  }
  assert.equal(etat.boite, SORTIE);
  assert.equal(attente(etat, jour + 1000), null);
  assert.deepEqual(aRevoir(progression, jour + 1000), []);
  assert.equal(etat.acquise, DEBUT + 1 + 2, 'acquise en entrant dans la troisième boîte');
  assert.equal(etat.depuis, DEBUT);
});

test('une erreur ramène en boîte 1, sans faire perdre une nuance acquise', () => {
  const progression = progressionVide();
  presenter(progression, 'azur', DEBUT);
  noter(progression, 'azur', true, DEBUT + 1);
  noter(progression, 'azur', true, DEBUT + 3);
  assert.deepEqual(progression.nuances.azur, { boite: 3, vue: DEBUT + 3, depuis: DEBUT, acquise: DEBUT + 3 });
  noter(progression, 'azur', false, DEBUT + 7);
  assert.deepEqual(progression.nuances.azur, { boite: 1, vue: DEBUT + 7, depuis: DEBUT, acquise: DEBUT + 3 });
  // De retour en boîte 3 plus tard : la date où elle a été acquise ne change pas.
  noter(progression, 'azur', true, DEBUT + 8);
  noter(progression, 'azur', true, DEBUT + 10);
  assert.equal(progression.nuances.azur.acquise, DEBUT + 3);
});

test('seule la première réponse du jour compte, et rien ne bouge le jour de la découverte ni en avance', () => {
  const progression = progressionVide();
  const copie = () => ({ ...progression.nuances.azur });
  noter(progression, 'azur', true, DEBUT);
  assert.deepEqual(progression.nuances, {}, 'une nuance jamais présentée n\'entre pas dans les boîtes');
  presenter(progression, 'azur', DEBUT);
  const auDepart = copie();
  for (const juste of [true, false]) noter(progression, 'azur', juste, DEBUT);
  presenter(progression, 'azur', DEBUT + 1);
  assert.deepEqual(copie(), auDepart);
  noter(progression, 'azur', true, DEBUT + 1);
  const apresLaPremiere = copie();
  assert.equal(apresLaPremiere.boite, 2);
  for (const juste of [false, true]) noter(progression, 'azur', juste, DEBUT + 1); // le même jour
  for (const juste of [false, true]) noter(progression, 'azur', juste, DEBUT + 2); // un jour trop tôt
  assert.deepEqual(copie(), apresLaPremiere);
});

test('les plus en retard passent d\'abord, par rapport au délai de leur boîte', () => {
  const progression = progressionVide();
  const jour = DEBUT + 100;
  progression.nuances = {
    grande: { boite: 5, vue: jour - 20, depuis: DEBUT, acquise: DEBUT }, //  16 jours : 1,25 fois le délai
    petite: { boite: 1, vue: jour - 3, depuis: DEBUT, acquise: null }, //    1 jour : 3 fois
    moyenne: { boite: 3, vue: jour - 8, depuis: DEBUT, acquise: DEBUT }, //  4 jours : 2 fois
    enAvance: { boite: 2, vue: jour - 1, depuis: DEBUT, acquise: null },
    sortie: { boite: SORTIE, vue: DEBUT, depuis: DEBUT, acquise: DEBUT }
  };
  assert.deepEqual(aRevoir(progression, jour), ['petite', 'moyenne', 'grande']);
});

test('confusions : comptées dans les deux sens, puis réglées par de bonnes réponses', () => {
  const progression = progressionVide();
  noterConfusion(progression, 'vert-canard', 'bleu-petrole', DEBUT);
  noterConfusion(progression, 'bleu-petrole', 'vert-canard', DEBUT + 1);
  noterConfusion(progression, 'azur', 'bleu-acier', DEBUT + 2);
  assert.deepEqual(progression.confusions['bleu-petrole|vert-canard'], { fois: 2, reste: CONFUSIONS.aRegler, jour: DEBUT + 1 });
  assert.deepEqual(confusionsActives(progression).map((c) => c.ids), [['bleu-petrole', 'vert-canard'], ['azur', 'bleu-acier']]);
  for (let i = 0; i < CONFUSIONS.aRegler; i++) distinguer(progression, 'vert-canard', ['azur', 'bleu-petrole']);
  assert.deepEqual(confusionsActives(progression).map((c) => c.ids), [['azur', 'bleu-acier']]);
  distinguer(progression, 'vert-canard', ['bleu-petrole']);
  assert.equal(progression.confusions['bleu-petrole|vert-canard'].reste, 0, 'jamais négatif');
  assert.equal(listeDesConfusions(progression).length, 2, 'une confusion réglée reste au journal');
  // Une rechute la rouvre
  noterConfusion(progression, 'vert-canard', 'bleu-petrole', DEBUT + 9);
  assert.deepEqual(confusionsActives(progression)[0], { ids: ['bleu-petrole', 'vert-canard'], fois: 3, reste: CONFUSIONS.aRegler, jour: DEBUT + 9 });
});
