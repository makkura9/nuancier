// Ce que doivent respecter les fichiers de l'appli, avant toute mise en ligne.

import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { posix } from 'node:path';
import test from 'node:test';
import { insecables, jourEnClair } from '../js/interface.js';
import { ecart } from '../js/moteur/couleur.js';
import { CATALOGUE, ECARTS, EMBLEMES, FOND } from '../js/reglages.js';
import { DATE, VERSION } from '../js/version.js';
import { fichiersDeLAppli } from '../outils/version.js';

const RACINE = new URL('../', import.meta.url);
const lire = (chemin) => readFile(new URL(chemin, RACINE), 'utf8');

const fichiers = await fichiersDeLAppli();
const page = await lire('index.html');
const style = (await lire('css/style.css')).replace(/\/\*[\s\S]*?\*\//g, '');
const scripts = new Map(await Promise.all(fichiers.filter((f) => f.endsWith('.js')).map(async (f) => [f, await lire(f)])));
const nuances = JSON.parse(await lire('donnees/nuances.json'));

const estNeutre = (hex) => /^#([0-9a-f]{2})\1\1$/i.test(hex) || /^#([0-9a-f])\1\1$/i.test(hex);

test('version.json, js/version.js et la liste des fichiers sont d\'accord', async () => {
  const version = JSON.parse(await lire('version.json'));
  const conseil = 'relancez node outils/version.js, suivi du numéro de version';
  assert.deepEqual(version.fichiers, fichiers, conseil);
  assert.deepEqual([version.version, version.date], [VERSION, DATE], conseil);
});

test('chaque module importé existe, à la majuscule près, et fournit ce qu\'on lui demande', async () => {
  for (const [fichier, code] of scripts) {
    for (const [, cible] of code.matchAll(/^(?:import|export)\b[^'"]*?from '([^']+)'/gm)) {
      assert.match(cible, /^\.{1,2}\/.+\.js$/, `${fichier} : ${cible}`);
      assert.ok(fichiers.includes(posix.join(posix.dirname(fichier), cible)), `${fichier} : ${cible}`);
    }
    // app.js démarre l'appli, il lui faut un navigateur ; il n'importe que les autres.
    if (fichier !== 'js/app.js') await import(new URL(fichier, RACINE).href);
  }
});

test('chemins relatifs, et aucune ressource externe', () => {
  const adresses = [
    ...[...page.matchAll(/\b(?:href|src)="([^"]+)"/g)].map((m) => m[1]),
    ...[...scripts.values()].flatMap((code) => [...code.matchAll(/\bfetch\('([^']+)'|'(donnees\/[^']+)'/g)].map((m) => m[1] ?? m[2]))
  ];
  assert.ok(adresses.length >= 5);
  for (const a of adresses) assert.ok(fichiers.includes(a) || a === 'version.json', a);
  assert.doesNotMatch(page, /\/\//);
  assert.doesNotMatch(style, /url\(|@import|https?:/);
});

test('la page de relecture des anecdotes n\'utilise que des fichiers et des fonctions de l\'appli', async () => {
  const relecture = await lire('outils/anecdotes.html');
  const adresses = [...relecture.matchAll(/(?:href="|src="|from '|fetch\(')([^"']+)/g)].map((m) => m[1]);
  assert.equal(adresses.length, 5);
  for (const a of adresses) assert.ok(a.startsWith('../') && fichiers.includes(a.slice(3).split('?')[0]), a);
  for (const [, noms, module] of relecture.matchAll(/import \{ (.+) \} from '([^']+)'/g)) {
    const fourni = await import(new URL(module.slice(3), RACINE).href);
    for (const nom of noms.split(', ')) assert.equal(typeof fourni[nom], 'function', nom);
  }
  assert.match(relecture, /<meta name="robots" content="noindex">/);
  assert.match(relecture, /<meta name="color-scheme" content="only light">/);
  for (const c of relecture.match(/#[0-9a-f]{3,8}\b/gi)) assert.ok(estNeutre(c), c);
});

test('la page est cachée aux moteurs de recherche et refuse le mode sombre automatique', () => {
  assert.match(page, /<meta name="robots" content="noindex">/);
  assert.match(page, /<meta name="color-scheme" content="only light">/);
  assert.match(style, /color-scheme: only light;/);
  assert.match(page, /<html lang="fr">/);
});

test('hors des nuances, tout est gris neutre', () => {
  const sansCommentaires = [...scripts.values()].map((code) => code.replace(/\/\*[\s\S]*?\*\/|(?<=^|\s)\/\/.*$/gm, ''));
  const codes = [style, page, ...sansCommentaires].flatMap((texte) => texte.match(/#[0-9a-f]{3,8}\b/gi) ?? []);
  assert.ok(codes.length > 10);
  for (const c of codes) assert.ok(estNeutre(c), c);

  // Ni couleur écrite en toutes lettres, ni autre notation : seuls ces mots peuvent accompagner une couleur.
  const permis = new Set(['none', 'solid', 'inset', 'currentcolor', 'inherit', 'round', 'only', 'light', 'transparent']);
  for (const [, propriete, valeur] of style.matchAll(/(?:^|[;{\s])([\w-]*(?:color|background|border|outline|fill|stroke|shadow))\s*:\s*([^;{}]+);/g)) {
    const mots = valeur.replace(/var\(--[\w-]+\)|#[0-9a-f]+/gi, '').match(/[a-z][a-z-]*(?![\w.])/gi) ?? [];
    for (const m of mots) assert.ok(permis.has(m) || /^(px|rem|em)$/.test(m), `${propriete}: ${valeur}`);
  }
});

test('nuances en aplats : ni dégradé, ni filtre, ni mélange', () => {
  assert.doesNotMatch(style, /gradient\(|filter\s*:|blend-mode|mask/);
  const regles = [...style.matchAll(/([^{}]+)\{([^{}]*)\}/g)];
  for (const [, selecteur, corps] of regles) {
    if (!/\.(aplat|couleur|sujet|bande|prise)\b/.test(selecteur) || /:hover/.test(selecteur)) continue;
    // D'une bordure, on ne garde que l'arrondi des coins.
    assert.doesNotMatch(corps, /opacity|shadow|border(?!(?:-[a-z]+)*-radius|: 0;)|outline/, selecteur.trim());
  }
});

test('aucune nuance ne se confond avec le fond des exercices', async () => {
  // Le même gris dans les réglages, dans la feuille de style et dans la barre du navigateur
  assert.equal(style.match(/--gris: (#[0-9a-f]{6});/)[1], FOND);
  assert.match(await lire('js/app.js'), /gris: FOND\b/);
  for (const n of nuances) assert.ok(ecart(n.hex, FOND) >= ECARTS.voisines, `${n.nom} : ${ecart(n.hex, FOND)}`);
});

test('chaque famille a son emblème', () => {
  assert.deepEqual(Object.keys(EMBLEMES).sort(), [...CATALOGUE.familles].sort());
  for (const [famille, id] of Object.entries(EMBLEMES)) assert.equal(nuances.find((n) => n.id === id)?.famille, famille, id);
});

test('les signes doubles ne se retrouvent jamais seuls en début de ligne', () => {
  assert.equal(insecables('Essayez « kaki » : ça marche ?'), 'Essayez «\u202fkaki\u202f»\u00a0: ça marche\u202f?');
  assert.equal(insecables('Une phrase simple.'), 'Une phrase simple.');
});

test('une date en toutes lettres : « 1er janvier », mais « 21 août »', () => {
  const dire = (mois, jour) => jourEnClair(new Date(2027, mois - 1, jour));
  assert.deepEqual([dire(1, 1), dire(1, 4), dire(5, 11), dire(8, 21), dire(12, 31)], ['1er janvier 2027', '4 janvier 2027', '11 mai 2027', '21 août 2027', '31 décembre 2027']);
});

test('aucune donnée personnelle : ni adresse e-mail, ni chemin de ce PC', async () => {
  const horsDepot = /^(\.git|\.claude|node_modules|prompt-nuancier\.md)$/;
  const permises = ['275635957+makkura9@users.noreply.github.com'];
  const examiner = async (dossier) => {
    for (const f of await readdir(new URL(dossier, RACINE), { withFileTypes: true })) {
      if (horsDepot.test(f.name)) continue;
      if (f.isDirectory()) {
        await examiner(`${dossier}${f.name}/`);
        continue;
      }
      const texte = await lire(dossier + f.name);
      for (const adresse of texte.match(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi) ?? []) assert.ok(permises.includes(adresse), `${dossier}${f.name} : ${adresse}`);
      assert.doesNotMatch(texte, /[a-z]:[\\/]+users[\\/]/i, dossier + f.name);
    }
  };
  await examiner('./');
});
