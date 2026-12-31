import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { chercher, simplifier } from '../js/moteur/recherche.js';

const nuances = JSON.parse(await readFile(new URL('../donnees/nuances.json', import.meta.url), 'utf8'));
const trouver = (demande) => chercher(nuances, demande).map((n) => n.id);

test('accents, majuscules, tirets et apostrophes ne comptent pas', () => {
  assert.equal(simplifier('  Coquille d\'ŒUF '), 'coquille d oeuf');
  assert.equal(simplifier('Vert-de-gris'), 'vert de gris');
  assert.deepEqual(trouver('oeuf'), ['coquille-d-oeuf']);
  assert.deepEqual(trouver('ŒUF'), ['coquille-d-oeuf']);
  assert.deepEqual(trouver('emeraude'), ['emeraude']);
});

test('chaque nuance se trouve par son nom et par ses autres noms', () => {
  for (const n of nuances) {
    for (const nom of [n.nom, ...n.autresNoms]) assert.ok(trouver(nom).includes(n.id), `${nom} : ${trouver(nom)}`);
  }
});

test('le début des mots suffit, dans n\'importe quel ordre', () => {
  assert.deepEqual(trouver('ver can'), ['vert-canard']);
  assert.deepEqual(trouver('canard ve'), ['vert-canard']);
  // Mais pas leur milieu : « ose » ne mène pas à tous les roses.
  assert.deepEqual(trouver('ose'), []);
});

test('un nom de famille donne toute la famille, les nuances qui portent ce nom en premier', () => {
  const resultats = chercher(nuances, 'vert');
  const verts = nuances.filter((n) => n.famille === 'verts');
  for (const n of verts) assert.ok(resultats.includes(n), n.id);
  const porteLeNom = resultats.map((n) => simplifier(n.nom).split(' ').includes('vert'));
  assert.equal(porteLeNom.lastIndexOf(true) + 1, porteLeNom.filter(Boolean).length);
});

test('une recherche vide ou sans réponse ne donne rien', () => {
  for (const demande of ['', '   ', '!?', 'zzz', 'vert zzz']) assert.deepEqual(trouver(demande), [], `« ${demande} »`);
});
