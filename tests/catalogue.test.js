import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { ecart } from '../js/moteur/couleur.js';
import { CATALOGUE, ECARTS, SOURCES } from '../js/reglages.js';
import { nomDeLaSource } from '../js/sources.js';
import { comparerSources, completer, statutDe } from '../outils/construire.js';

const lire = async (chemin) => JSON.parse(await readFile(new URL(chemin, import.meta.url), 'utf8'));
const nuances = await lire('../donnees/nuances.json');
const candidats = await lire('../outils/candidats.json');

const sansAccent = (texte) => texte.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const doublons = (liste) => liste.filter((x, i) => liste.indexOf(x) !== i);
/** Une adresse sûre, que l'appli sait nommer autrement que par son site. */
function verifierLaSource(url, id) {
  assert.match(url, /^https:\/\/\S+$/, id);
  assert.notEqual(nomDeLaSource(url), new URL(url).hostname, `${id} : donnez un nom à ${url} dans js/sources.js`);
}
const numerosDePalier = Array.from({ length: CATALOGUE.paliers }, (_, i) => i + 1);

test('120 nuances, en 6 paliers de 20', () => {
  assert.equal(nuances.length, CATALOGUE.paliers * CATALOGUE.nuancesParPalier);
  for (const p of numerosDePalier) {
    assert.equal(nuances.filter((n) => n.palier === p).length, CATALOGUE.nuancesParPalier, `palier ${p}`);
  }
});

test('chaque nuance a tous ses champs, et aucun autre', () => {
  const champs = ['id', 'nom', 'autresNoms', 'hex', 'famille', 'palier', 'statut', 'ecartSources', 'sources', 'voisines', 'repere', 'anecdote'];
  for (const n of nuances) assert.deepEqual(Object.keys(n), champs, n.id);
});

test('identifiants et noms uniques, autres noms compris', () => {
  assert.deepEqual(doublons(nuances.map((n) => n.id)), []);
  assert.deepEqual(doublons(nuances.flatMap((n) => [n.nom, ...n.autresNoms]).map(sansAccent)), []);
  for (const n of nuances) assert.match(n.id, /^[a-z0-9]+(-[a-z0-9]+)*$/);
});

test('codes couleur valides', () => {
  for (const n of nuances) assert.match(n.hex, /^#[0-9a-f]{6}$/, n.id);
});

test('familles connues, aucune vide', () => {
  for (const n of nuances) assert.ok(CATALOGUE.familles.includes(n.famille), `${n.id} : ${n.famille}`);
  for (const f of CATALOGUE.familles) assert.ok(nuances.some((n) => n.famille === f), f);
});

test('sources présentes, deux au moins pour une valeur confirmée', () => {
  for (const n of nuances) {
    assert.ok(n.sources.length >= (n.statut === 'confirmé' ? 2 : 1), n.id);
    assert.deepEqual(doublons(n.sources), [], n.id);
    for (const url of n.sources) verifierLaSource(url, n.id);
    if (n.statut === 'confirmé') assert.ok(n.ecartSources < SOURCES.accord, n.id);
  }
});

test('le fil DMC n\'est jamais la seule source', () => {
  for (const [id, fiche] of Object.entries(candidats.nuances)) {
    assert.ok(fiche.valeurs.some((v) => v.source !== 'dmc'), id);
  }
});

test('les photos de l\'EPFL ne fixent, ne confirment et ne contredisent rien', () => {
  for (const [id, fiche] of Object.entries(candidats.nuances)) {
    assert.notEqual(fiche.retenue, 'photos', id);
    assert.ok(comparerSources('#808080', fiche).every((s) => s.source !== 'photos'), id);
  }
});

test('un code repris tel quel du web par le Wiktionnaire ne compte qu\'une fois', () => {
  const fiche = {
    retenue: 'anglophones',
    valeurs: [
      { source: 'anglophones', hex: '#c20078' },
      { source: 'wiktionnaire', hex: '#ff00ff' },
      { source: 'web', hex: '#ff00ff' }
    ]
  };
  assert.deepEqual(comparerSources('#c20078', fiche).map((s) => s.source), ['wiktionnaire']);
});

test('chaque cas à arbitrer explique la proposition', () => {
  for (const n of nuances) {
    if (n.statut === 'à arbitrer') assert.ok(candidats.nuances[n.id].raison?.trim(), n.id);
  }
});

test('voisines réciproques, et ce sont exactement les paires à moins de 5', () => {
  for (const a of nuances) {
    for (const b of nuances) {
      if (a.id === b.id) continue;
      const proches = ecart(a.hex, b.hex) < ECARTS.voisines;
      assert.equal(a.voisines.includes(b.id), proches, `${a.id} / ${b.id}`);
      assert.equal(b.voisines.includes(a.id), proches, `${b.id} / ${a.id}`);
    }
  }
});

test('les champs calculés sont à jour (sinon : node outils/construire.js)', () => {
  assert.deepEqual(completer(nuances, candidats), nuances);
});

test('un repère par nuance : une phrase courte, qui part d\'un objet', () => {
  for (const n of nuances) {
    assert.match(n.repere, /^\p{Lu}[^.]+ : [^.]+\.$/u, n.id);
    assert.ok(n.repere.length <= 110, `${n.id} : ${n.repere.length} caractères`);
  }
  assert.deepEqual(doublons(nuances.map((n) => n.repere)), []);
});

test('une anecdote est vide, ou courte, bien ponctuée et accompagnée de sa source', () => {
  const racontees = nuances.filter((n) => n.anecdote !== null);
  for (const { id, anecdote } of racontees) {
    assert.deepEqual(Object.keys(anecdote), ['texte', 'source'], id);
    const { texte, source } = anecdote;
    assert.match(texte, /^[\p{Lu}«\d].+[.!?]( »)?$/u, id);
    assert.ok(texte.length <= 160, `${id} : ${texte.length} caractères`);
    // Les espaces insécables s'ajoutent à l'affichage.
    assert.doesNotMatch(texte, /\s\s|[\u00a0\u202f]|\.\.|["’]/, id);
    assert.match(texte, /^[^«»]*(« [^«» ]([^«»]*[^«» ])? »[^«»]*)*$/, `${id} : guillemets`);
    verifierLaSource(source, id);
  }
  assert.deepEqual(doublons(racontees.map((n) => n.anecdote.texte)), []);
});

test('vert olive, vert canard et vert forêt arrivent au plus tard au palier 2', () => {
  for (const id of ['vert-olive', 'vert-canard', 'vert-foret']) {
    assert.ok(nuances.find((n) => n.id === id)?.palier <= 2, id);
  }
});

test('le palier 1 est bien séparé, et les suivants se resserrent', () => {
  // Pour chaque nuance : écart à la plus proche parmi celles déjà débloquées. On compare les médianes.
  const medianes = numerosDePalier.map((p) => {
    const debloquees = nuances.filter((n) => n.palier <= p);
    const ecarts = debloquees
      .filter((n) => n.palier === p)
      .map((n) => Math.min(...debloquees.filter((m) => m.id !== n.id).map((m) => ecart(n.hex, m.hex))))
      .sort((a, b) => a - b);
    if (p === 1) assert.ok(ecarts[0] > ECARTS.difficile, `palier 1 : deux nuances à ${ecarts[0].toFixed(1)}`);
    return (ecarts[9] + ecarts[10]) / 2;
  });
  for (let i = 1; i < medianes.length; i++) {
    assert.ok(medianes[i] < medianes[i - 1], `palier ${i + 1} : ${medianes.map((m) => m.toFixed(1)).join(' ; ')}`);
  }
});

test('règle des statuts', () => {
  const a = (...ecarts) => ecarts.map((e) => ({ ecart: e }));
  assert.equal(statutDe(a(), {}), 'source unique');
  assert.equal(statutDe(a(9.9), {}), 'confirmé');
  assert.equal(statutDe(a(10), {}), 'à arbitrer');
  assert.equal(statutDe(a(4, 25), {}), 'confirmé');
  assert.equal(statutDe(a(4, 25, 30), {}), 'à arbitrer');
  assert.equal(statutDe(a(4), { sensDiscutable: true }), 'à arbitrer');
});

test('plus aucun cas à arbitrer', () => {
  assert.deepEqual(nuances.filter((n) => n.statut === 'à arbitrer').map((n) => n.nom), []);
});
