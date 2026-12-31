import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { ecart, hexVersOklch } from '../js/moteur/couleur.js';
import { decrireEssai, expliquer, nomDeFamille } from '../js/moteur/explication.js';
import { ECARTS } from '../js/reglages.js';

const nuances = JSON.parse(await readFile(new URL('../donnees/nuances.json', import.meta.url), 'utf8')).map((n) => ({
  ...n,
  ...hexVersOklch(n.hex)
}));
const parId = Object.fromEntries(nuances.map((n) => [n.id, n]));

// Toutes les paires qui peuvent se rencontrer dans une question, dans les deux sens.
const paires = nuances.flatMap((a) => nuances.filter((b) => a.id !== b.id && ecart(a.hex, b.hex) >= ECARTS.voisines).map((b) => [a, b]));

// Teinte de référence de chaque mot. Un rouge clair se dit « rose », un orange sombre « brun »...
const TEINTES = {
  'le rouge': [22, 350],
  'le rose': [350, 22],
  'l\'orange': [52, 22],
  'le brun': [52],
  'le jaune': [100],
  'le vert': [145],
  'le bleu': [255],
  'le violet': [306, 350]
};
const distance = (h1, h2) => Math.min(Math.abs(h1 - h2) % 360, 360 - (Math.abs(h1 - h2) % 360));

test(`les ${paires.length} comparaisons possibles donnent une phrase bien formée`, () => {
  for (const [a, b] of paires) {
    const phrase = expliquer(a, b);
    assert.ok(phrase.startsWith(`${a.nom} `) && phrase.includes(b.nom), phrase);
    assert.match(phrase, /^\p{Lu}.*\.$/u, phrase);
    assert.doesNotMatch(phrase, /undefined|null|NaN| {2}|trait pour trait/, phrase);
    assert.ok(phrase.length <= 170, `${phrase.length} caractères : ${phrase}`);
    // « qu'Abricot », jamais « que Abricot »
    assert.doesNotMatch(phrase, /\bque [AEIOUYÀÂÉÈÊÎÔ]/, phrase);
    assert.doesNotMatch(phrase, /qu'[^AEIOUYÀÂÉÈÊÎÔ]/, phrase);
  }
});

test('« plus claire » et « plus vive » disent toujours vrai', () => {
  for (const [a, b] of paires) {
    const phrase = expliquer(a, b);
    if (/plus claire/.test(phrase)) assert.ok(a.l > b.l, phrase);
    if (/plus sombre/.test(phrase)) assert.ok(a.l < b.l, phrase);
    if (/plus vive/.test(phrase)) assert.ok(a.c > b.c, phrase);
    if (/moins vive|plus grise|plus pâle|plus neutre/.test(phrase)) assert.ok(a.c < b.c, phrase);
    if (/plus pâle/.test(phrase)) assert.doesNotMatch(phrase, /plus sombre/, phrase);
  }
});

test('« tire vers le bleu » : la nuance est vraiment plus proche du bleu que l\'autre', () => {
  let vues = 0;
  for (const [a, b] of paires) {
    const phrase = expliquer(a, b);
    const mot = phrase.match(/tire (?:un peu plus|davantage|nettement plus) vers (l['e] ?[a-z]+)/)?.[1];
    if (!mot) continue;
    vues += 1;
    assert.ok(TEINTES[mot], `mot inconnu : ${mot}`);
    assert.ok(TEINTES[mot].some((t) => distance(a.h, t) < distance(b.h, t)), phrase);
  }
  assert.ok(vues > 1000, `${vues} phrases contrôlées`);
});

test('dans l\'autre sens, l\'explication s\'inverse', () => {
  for (const [a, b] of paires) {
    const [aller, retour] = [expliquer(a, b), expliquer(b, a)];
    assert.equal(/plus claire/.test(aller), /plus sombre/.test(retour), `${aller} / ${retour}`);
    assert.equal(/plus vive/.test(aller), /moins vive|plus grise|plus pâle/.test(retour), `${aller} / ${retour}`);
  }
});

test('deux couleurs très éloignées sont distinguées par leur famille', () => {
  assert.equal(expliquer(parId['vert-pomme'], parId.fuchsia), 'Vert pomme est un vert, Fuchsia est un rose.');
  for (const [a, b] of paires) {
    const familles = expliquer(a, b).match(/est un (\p{L}+), .* est un (\p{L}+)\.$/u);
    if (familles) assert.notEqual(familles[1], familles[2], `${a.nom} / ${b.nom}`);
  }
});

test('chaque nuance a une famille au singulier', () => {
  const mots = new Set(nuances.map(nomDeFamille));
  assert.deepEqual([...mots].sort(), ['beige', 'blanc', 'bleu', 'brun', 'gris', 'jaune', 'noir', 'orange', 'rose', 'rouge', 'vert', 'violet']);
});

test('les trois verts : ce qui les distingue', () => {
  const [olive, canard, foret] = [parId['vert-olive'], parId['vert-canard'], parId['vert-foret']];
  assert.match(expliquer(canard, olive), /vers le bleu.*plus sombre/);
  assert.match(expliquer(olive, canard), /vers le jaune.*plus claire/);
  assert.match(expliquer(canard, foret), /vers le bleu/);
  assert.match(expliquer(olive, foret), /vers le jaune/);
});

test('un essai du joueur : le reproche va dans le bon sens', () => {
  const olive = parId['vert-olive'];
  assert.equal(decrireEssai(olive, olive.hex), 'Votre couleur est presque identique.');
  assert.match(decrireEssai(olive, '#b9d877'), /trop claire/);
  assert.match(decrireEssai(olive, '#3d4d13'), /trop sombre/);
  assert.equal(decrireEssai(olive, '#808080'), 'Votre couleur n\'est pas assez vive.');
  assert.match(decrireEssai(olive, '#3f8f3a'), /tirer davantage vers le jaune/);
  assert.match(decrireEssai(parId.fuchsia, '#3e8fd5'), /Il fallait un rose/);
  assert.match(decrireEssai(parId['gris-souris'], '#8fa0b4'), /trop colorée/);
});

test('un essai quelconque donne toujours une phrase correcte et juste', () => {
  let graine = 7;
  const hasard = () => (graine = (graine * 48271) % 2147483647) / 2147483647;
  for (const cible of nuances) {
    for (let i = 0; i < 60; i++) {
      const hex = `#${Array.from({ length: 3 }, () => Math.floor(hasard() * 256).toString(16).padStart(2, '0')).join('')}`;
      const phrase = decrireEssai(cible, hex);
      const essai = hexVersOklch(hex);
      assert.match(phrase, /^(Votre couleur (est|n'est)|Clarté et vivacité sont bonnes).*\.$/, phrase);
      assert.doesNotMatch(phrase, /undefined|null|NaN| {2}|[^']est pas/, `${cible.nom} ${hex} : ${phrase}`);
      if (/trop claire/.test(phrase)) assert.ok(essai.l > cible.l, phrase);
      if (/trop sombre/.test(phrase)) assert.ok(essai.l < cible.l, phrase);
      if (/trop vive|trop colorée/.test(phrase)) assert.ok(essai.c > cible.c, phrase);
      if (/pas assez vive|trop grise/.test(phrase)) assert.ok(essai.c < cible.c, phrase);
    }
  }
});
