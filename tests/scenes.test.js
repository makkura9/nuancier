// Les dessins, leurs objets, et les nuances que chacun peut porter.

import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import test from 'node:test';
import { ecart } from '../js/moteur/couleur.js';
import { creerGenerateur } from '../js/moteur/questions.js';
import { lireLesScenes } from '../js/moteur/scenes.js';
import { CATALOGUE, SCENE } from '../js/reglages.js';

const RACINE = new URL('../', import.meta.url);
const lire = (chemin) => readFile(new URL(chemin, RACINE), 'utf8');
const nuances = JSON.parse(await lire('donnees/nuances.json'));
const parId = new Map(nuances.map((n) => [n.id, n]));
const donnees = JSON.parse(await lire('donnees/scenes.json'));
const scenes = lireLesScenes(donnees, nuances);
const dessins = new Map();
for (const { id } of donnees.scenes) dessins.set(id, (await lire(`images/scenes/${id}.svg`)).replace(/<!--[\s\S]*?-->/g, ''));

/** Les balises d'un dessin, avec leurs attributs. */
const balises = (dessin) => [...dessin.matchAll(/<([a-z]+)([^>]*?)\/?>/gi)].map(([, balise, attributs]) => ({ balise, ...Object.fromEntries([...attributs.matchAll(/([\w:-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]])) }));
/** Le contenu de chaque objet : un groupe « data-objet » n'en contient jamais un autre. */
const objetsDe = (dessin) => dessin.split(/<g data-objet=/).slice(1).map((s) => ({ id: s.match(/^"([^"]+)"/)[1], contenu: s }));

test('au moins cinq scènes, chacune avec son dessin et assez d\'objets', async () => {
  assert.ok(donnees.scenes.length >= 5);
  assert.deepEqual((await readdir(new URL('images/scenes/', RACINE))).sort(), donnees.scenes.map((s) => `${s.id}.svg`).sort());
  for (const s of donnees.scenes) {
    assert.match(s.nom, /^(le |la |l')\p{Ll}/u, s.id);
    assert.ok(s.objets.length > SCENE.objets, `${s.id} : il doit toujours rester un objet en gris`);
  }
});

test('dessins : des formes en gris neutre, sans dégradé, filtre, transparence ni script', () => {
  const PERMIS = new Set(['balise', 'xmlns', 'viewBox', 'd', 'x', 'y', 'width', 'height', 'rx', 'ry', 'cx', 'cy', 'r', 'fill', 'fill-rule', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'class', 'data-objet']);
  for (const [id, dessin] of dessins) {
    const elements = balises(dessin);
    assert.equal(elements[0].viewBox, '0 0 360 400', id);
    for (const e of elements) {
      assert.ok(['svg', 'g', 'path', 'rect', 'circle', 'ellipse'].includes(e.balise), `${id} : ${e.balise}`);
      for (const cle of Object.keys(e)) assert.ok(PERMIS.has(cle), `${id} : ${cle}`);
      for (const c of [e.fill, e.stroke]) assert.ok(c === undefined || c === 'none' || /^#([0-9a-f]{2})\1\1$/.test(c), `${id} : ${c}`);
      assert.ok(e.class === undefined || ['zone', 'touche'].includes(e.class), `${id} : ${e.class}`);
    }
  }
});

test('chaque objet de la liste est dans le dessin, avec une zone à colorier, et réciproquement', () => {
  for (const s of donnees.scenes) {
    const dessines = objetsDe(dessins.get(s.id));
    assert.deepEqual(dessines.map((o) => o.id).sort(), s.objets.map((o) => o.id).sort(), s.id);
    for (const o of dessines) {
      assert.match(o.contenu, /class="zone"[^>]*fill="#/, `${s.id} : ${o.id}`);
      assert.ok(o.contenu.split('class="touche"').length <= 2, `${s.id} : ${o.id}`);
    }
    // À la racine du dessin : c'est là que passent les rectangles invisibles.
    assert.equal(dessins.get(s.id).split(/\n {2}<g data-objet=/).length, s.objets.length + 1, s.id);
    assert.equal(new Set(s.objets.map((o) => o.nom)).size, s.objets.length, s.id);
    for (const o of s.objets) assert.match(o.nom, /^(le |la |les |l')\p{Ll}/u, o.nom);
  }
});

test('les palettes ne citent que des familles et des nuances qui existent, sans rien d\'inutile', () => {
  const { palettes } = donnees;
  const utilisees = new Set(donnees.scenes.flatMap((s) => s.objets.map((o) => o.palette)));
  assert.deepEqual([...utilisees].sort(), Object.keys(palettes).sort());
  for (const [nom, palette] of Object.entries(palettes)) {
    assert.equal(new Set(palette).size, palette.length, nom);
    const familles = palette.filter((x) => CATALOGUE.familles.includes(x));
    for (const x of palette.filter((y) => !familles.includes(y))) {
      const retiree = x.startsWith('-');
      const n = parId.get(retiree ? x.slice(1) : x);
      assert.ok(n, `${nom} : ${x}`);
      // On ne retire que ce qu'une famille apporte, et l'on n'ajoute que ce qu'aucune n'apporte.
      assert.equal(familles.includes(n.famille), retiree, `${nom} : ${x}`);
    }
  }
});

test('ce que lireLesScenes en fait : pour chaque objet, l\'ensemble des nuances de sa palette', () => {
  for (const s of donnees.scenes) for (const o of s.objets) {
    const palette = donnees.palettes[o.palette];
    const attendues = nuances.filter((n) => (palette.includes(n.famille) && !palette.includes(`-${n.id}`)) || palette.includes(n.id)).map((n) => n.id);
    assert.deepEqual([...scenes.get(s.id).objets.find((x) => x.id === o.id).nuances].sort(), attendues.sort(), o.nom);
    assert.ok(attendues.length >= 15, `${o.nom} : ${attendues.length} nuances`);
  }
});

test('le décor ne se confond avec aucune nuance d\'un objet', () => {
  for (const [id, dessin] of dessins) {
    const gris = new Set(balises(dessin).flatMap((e) => [e.fill, e.stroke]).filter((c) => c?.startsWith('#')));
    for (const o of scenes.get(id).objets) for (const n of o.nuances) {
      assert.notEqual(parId.get(n).famille, 'gris et noirs', `${o.nom} : ${n}`);
      for (const g of gris) assert.ok(ecart(parId.get(n).hex, g) >= 7.5, `${o.nom} : ${n} et le décor ${g}, écart ${ecart(parId.get(n).hex, g).toFixed(1)}`);
    }
  }
});

test('le nom d\'un objet ne donne jamais la réponse', () => {
  const mots = (texte) => texte.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().match(/[a-z]{3,}/g)?.map((m) => m.replace(/[sx]$/, '')) ?? [];
  const VIDES = new Set(['le', 'la', 'les']);
  for (const s of scenes.values()) for (const o of s.objets) {
    const deLObjet = mots(o.nom).filter((m) => !VIDES.has(m));
    for (const id of o.nuances) {
      const { nom, autresNoms } = parId.get(id);
      for (const m of [nom, ...autresNoms].flatMap(mots)) assert.ok(!deLObjet.includes(m), `${o.nom} : ${nom}`);
    }
  }
});

test('hors des gris, chaque nuance se fait trouver dans deux scènes au moins, dans les deux sens', () => {
  const generateurs = [...scenes].map(([id, s]) => creerGenerateur(nuances, Math.random, new Map([[id, s]])));
  const servies = generateurs.map(() => 0);
  for (const n of nuances) {
    const possible = generateurs.map((g) => ['nom', 'couleur'].map((sens) => g.scene({ cible: n.id, sens }) !== null));
    if (n.famille === 'gris et noirs') {
      assert.ok(possible.flat().every((p) => !p), n.nom);
      continue;
    }
    for (const sens of [0, 1]) assert.ok(possible.filter((p) => p[sens]).length >= 2, `${n.nom} : ${JSON.stringify(possible)}`);
    possible.forEach((p, i) => (servies[i] += p[0] && p[1] ? 1 : 0));
  }
  // « Afin que la même scène serve souvent »
  for (const s of servies) assert.ok(s >= 100, `nuances par scène : ${servies}`);
});
