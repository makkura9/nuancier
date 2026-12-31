import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { ecart, hexVersOklch } from '../js/moteur/couleur.js';
import { boutsDuTri, consigneDuTri, decrireEssai, expliquer, expliquerIntrus, expliquerTri, nomDeFamille } from '../js/moteur/explication.js';
import { creerGenerateur } from '../js/moteur/questions.js';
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

/** Le mot se trouve au-delà de a quand on vient de b, et pas entre les deux : « vert menthe tire vers le bleu », pas « vers le vert ». */
function estAuDela(mot, a, b) {
  const sens = (a.h - b.h + 360) % 360 < 180 ? 1 : -1;
  const dejaDepasse = 15; // en degrés : un mot dépassé de peu décrit encore la couleur
  return TEINTES[mot].some((t) => ((t - a.h) * sens + dejaDepasse + 360) % 360 < 180);
}

/** Hasard reproductible : les mêmes questions à chaque lancement. */
function hasardDe(graine) {
  return () => (graine = (graine * 48271) % 2147483647) / 2147483647;
}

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
    assert.ok(estAuDela(mot, a, b), phrase);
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

test('un gris bleuté tire vers le bleu, même face à un orange', () => {
  assert.match(expliquer(parId.anthracite, parId.mandarine), /tire davantage vers le bleu\.$/);
});

test('les trois verts : ce qui les distingue', () => {
  const [olive, canard, foret] = [parId['vert-olive'], parId['vert-canard'], parId['vert-foret']];
  assert.match(expliquer(canard, olive), /vers le bleu.*plus sombre/);
  assert.match(expliquer(olive, canard), /vers le jaune.*plus claire/);
  assert.match(expliquer(canard, foret), /vers le bleu/);
  assert.match(expliquer(olive, foret), /vers le jaune/);
});

test('la consigne d\'un tri : dans quel sens, et par où', () => {
  const clarte = { critere: 'clarte', sens: { de: 'sombre', vers: 'claire' } };
  assert.equal(consigneDuTri(clarte), 'de la plus sombre à la plus claire');
  assert.deepEqual(boutsDuTri(clarte), ['la plus sombre', 'la plus claire']);
  const teinte = (de, par, vers) => ({ critere: 'teinte', sens: { de, par, vers } });
  assert.equal(consigneDuTri(teinte('violets', 'roses', 'jaunes')), 'du violet au jaune, en\u00a0passant par le rose');
  assert.equal(consigneDuTri(teinte('oranges', 'jaunes', 'verts')), 'de l\'orange au vert, en\u00a0passant par le jaune');
  assert.equal(consigneDuTri(teinte('verts', 'jaunes', 'oranges')), 'du vert à l\'orange, en\u00a0passant par le jaune');
  assert.equal(consigneDuTri(teinte('rouges', 'oranges', 'jaunes')), 'du rouge au jaune, en\u00a0passant par l\'orange');
  assert.equal(consigneDuTri(teinte('bleus', null, 'violets')), 'du bleu au violet');
  assert.deepEqual(boutsDuTri(teinte('oranges', 'jaunes', 'verts')), ['l\'orange', 'le vert']);
});

test('tri corrigé : la phrase dit vrai, quelle que soit la réponse', () => {
  const generateur = creerGenerateur(nuances, hasardDe(11));
  const vues = { claire: 0, sombre: 0, teinte: 0, familles: 0 };
  for (let i = 0; i < 6000; i++) {
    const question = generateur.trier({ paliers: 1 + (i % 6), niveau: i % 2 ? 'facile' : 'moyen' });
    const reponse = i % 3 === 0 ? question.ordre : question.presentation;
    const { juste, comparees } = generateur.corriger(question, reponse);
    const [avant, apres] = comparees.map((id) => parId[id]);
    const phrase = expliquerTri(question, avant, apres, juste);
    assert.ok(phrase.startsWith(juste ? `Le plus difficile était de placer ${avant.nom} avant ${apres.nom} : ` : `${avant.nom} vient avant ${apres.nom} : `), phrase);
    assert.match(phrase, /[^ ]\.$/, phrase);
    assert.doesNotMatch(phrase, /undefined|null|NaN| {2}/, phrase);
    const [, sens] = phrase.match(/une nuance (?:un peu |nettement )?plus (claire|sombre)\.$/) ?? [];
    const [, repere] = phrase.match(/une nuance qui tire davantage vers (l['e] ?[a-z]+)\.$/) ?? [];
    const [, famA, famB] = phrase.match(/c'est un (\p{L}+), l'autre un (\p{L}+)\.$/u) ?? [];
    if (sens) {
      assert.equal(question.critere, 'clarte', phrase);
      assert.equal(sens === 'claire', avant.l > apres.l, phrase);
      // La consigne et l'explication vont dans le même sens
      assert.equal(sens, question.sens.de, phrase);
      vues[sens] += 1;
    } else if (repere) {
      assert.equal(question.critere, 'teinte', phrase);
      assert.ok(TEINTES[repere].some((t) => distance(avant.h, t) < distance(apres.h, t)), phrase);
      assert.ok(estAuDela(repere, avant, apres), phrase);
      vues.teinte += 1;
    } else {
      assert.deepEqual([famA, famB], [nomDeFamille(avant), nomDeFamille(apres)], phrase);
      assert.notEqual(famA, famB, phrase);
      vues.familles += 1;
    }
  }
  assert.ok(Object.values(vues).every((n) => n > 100), JSON.stringify(vues));
});

test('l\'intrus : la phrase nomme sa famille, puis celle des trois autres', () => {
  const phrase = (id, ...autres) => expliquerIntrus(parId[id], autres.map((x) => parId[x]), parId[autres[0]]);
  assert.equal(phrase('bordeaux', 'vert-pomme', 'vert-olive', 'vert-foret'), 'Bordeaux est un rouge, les trois autres sont des verts.');
  // Une famille double : on compte ce que l'on voit.
  assert.equal(phrase('fuchsia', 'gris-perle', 'gris-souris', 'noir-d-ebene').split('.')[0], 'Fuchsia est un rose, les trois autres sont des gris et un noir');
  const generateur = creerGenerateur(nuances, hasardDe(12));
  for (let i = 0; i < 6000; i++) {
    const q = generateur.intrus({ paliers: 1 + (i % 6), niveau: 'facile' });
    const [seul, autres] = [parId[q.cible], q.choix.filter((id) => id !== q.cible).map((id) => parId[id])];
    const texte = expliquerIntrus(seul, autres, autres[i % 3]);
    const [debut, sienne, groupes] = texte.match(/^.+? est un (\p{L}+), les trois autres sont (.+?)\./u);
    assert.ok(texte.startsWith(`${seul.nom} est un `), texte);
    assert.equal(sienne, nomDeFamille(seul), texte);
    // « des gris et un noir » : le compte y est, et l'intrus n'en fait pas partie
    const comptes = new Map();
    for (const a of autres) comptes.set(nomDeFamille(a), (comptes.get(nomDeFamille(a)) ?? 0) + 1);
    const attendus = [...comptes].map(([f, n]) => (n === 1 ? `un ${f}` : `des ${f === 'gris' ? f : `${f}s`}`));
    assert.deepEqual(groupes.split(/ et |, /).sort(), attendus.sort(), texte);
    assert.ok(!comptes.has(sienne), texte);
    // Ce qui suit est une explication ordinaire, déjà contrôlée plus haut
    const suite = texte.slice(debut.length).trim();
    assert.ok(suite === '' || suite === expliquer(seul, autres[i % 3]), texte);
  }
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
  const hasard = hasardDe(7);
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
