import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { ecart, ecartLab, hexVersLab, hexVersOklch, hexVersRvb, hexVersTsl, tslVersHex } from '../js/moteur/couleur.js';

const proche = (obtenu, attendu, tolerance, message) =>
  assert.ok(Math.abs(obtenu - attendu) <= tolerance, `${message} : ${obtenu} au lieu de ${attendu}`);

// Les 34 paires de référence de Sharma, Wu et Dalal : L, a, b ; L, a, b ; écart attendu.
// Source : https://hajim.rochester.edu/ece/sites/gsharma/ciede2000/dataNprograms/ciede2000testdata.txt
const PAIRES = [
  [50, 2.6772, -79.7751, 50, 0, -82.7485, 2.0425],
  [50, 3.1571, -77.2803, 50, 0, -82.7485, 2.8615],
  [50, 2.8361, -74.02, 50, 0, -82.7485, 3.4412],
  [50, -1.3802, -84.2814, 50, 0, -82.7485, 1],
  [50, -1.1848, -84.8006, 50, 0, -82.7485, 1],
  [50, -0.9009, -85.5211, 50, 0, -82.7485, 1],
  [50, 0, 0, 50, -1, 2, 2.3669],
  [50, -1, 2, 50, 0, 0, 2.3669],
  [50, 2.49, -0.001, 50, -2.49, 0.0009, 7.1792],
  [50, 2.49, -0.001, 50, -2.49, 0.001, 7.1792],
  [50, 2.49, -0.001, 50, -2.49, 0.0011, 7.2195],
  [50, 2.49, -0.001, 50, -2.49, 0.0012, 7.2195],
  [50, -0.001, 2.49, 50, 0.0009, -2.49, 4.8045],
  [50, -0.001, 2.49, 50, 0.001, -2.49, 4.8045],
  [50, -0.001, 2.49, 50, 0.0011, -2.49, 4.7461],
  [50, 2.5, 0, 50, 0, -2.5, 4.3065],
  [50, 2.5, 0, 73, 25, -18, 27.1492],
  [50, 2.5, 0, 61, -5, 29, 22.8977],
  [50, 2.5, 0, 56, -27, -3, 31.903],
  [50, 2.5, 0, 58, 24, 15, 19.4535],
  [50, 2.5, 0, 50, 3.1736, 0.5854, 1],
  [50, 2.5, 0, 50, 3.2972, 0, 1],
  [50, 2.5, 0, 50, 1.8634, 0.5757, 1],
  [50, 2.5, 0, 50, 3.2592, 0.335, 1],
  [60.2574, -34.0099, 36.2677, 60.4626, -34.1751, 39.4387, 1.2644],
  [63.0109, -31.0961, -5.8663, 62.8187, -29.7946, -4.0864, 1.263],
  [61.2901, 3.7196, -5.3901, 61.4292, 2.248, -4.962, 1.8731],
  [35.0831, -44.1164, 3.7933, 35.0232, -40.0716, 1.5901, 1.8645],
  [22.7233, 20.0904, -46.694, 23.0331, 14.973, -42.5619, 2.0373],
  [36.4612, 47.858, 18.3852, 36.2715, 50.5065, 21.2231, 1.4146],
  [90.8027, -2.0831, 1.441, 91.1528, -1.6435, 0.0447, 1.4441],
  [90.9257, -0.5406, -0.9208, 88.6381, -0.8985, -0.7239, 1.5381],
  [6.7747, -0.2908, -2.4247, 5.8714, -0.0985, -2.2286, 0.6377],
  [2.0776, 0.0795, -1.135, 0.9033, -0.0636, -0.5514, 0.9082]
];

test('CIEDE2000 : valeurs de contrôle du cahier des charges', () => {
  proche(ecartLab([50, 2.6772, -79.7751], [50, 0, -82.7485]), 2.0425, 0.00005, 'première paire');
  proche(ecartLab([50, 2.5, 0], [73, 25, -18]), 27.1492, 0.00005, 'deuxième paire');
});

test('CIEDE2000 : les 34 paires de référence, dans les deux sens', () => {
  assert.equal(PAIRES.length, 34);
  for (const [l1, a1, b1, l2, a2, b2, attendu] of PAIRES) {
    proche(ecartLab([l1, a1, b1], [l2, a2, b2]), attendu, 0.00005, `${l1} ${a1} ${b1}`);
    proche(ecartLab([l2, a2, b2], [l1, a1, b1]), attendu, 0.00005, `${l2} ${a2} ${b2} (inversé)`);
  }
});

test('CIELAB : #228B22, à 0,1 près', () => {
  const [l, a, b] = hexVersLab('#228B22');
  proche(l, 50.59, 0.1, 'L');
  proche(a, -49.59, 0.1, 'a');
  proche(b, 45.02, 0.1, 'b');
});

test('CIELAB : le blanc et le noir sont exactement neutres', () => {
  for (const [hex, clarte] of [['#ffffff', 100], ['#000000', 0]]) {
    const [l, a, b] = hexVersLab(hex);
    proche(l, clarte, 0.01, `L de ${hex}`);
    proche(a, 0, 0.01, `a de ${hex}`);
    proche(b, 0, 0.01, `b de ${hex}`);
  }
});

// Valeurs données par la norme CSS Color 4 du W3C : https://www.w3.org/TR/css-color-4/
test('OKLCH : bleu et jaune purs, valeurs du W3C', () => {
  for (const [hex, l, c, h] of [['#0000ff', 0.452, 0.313, 264.1], ['#ffff00', 0.968, 0.211, 109.8]]) {
    const obtenu = hexVersOklch(hex);
    proche(obtenu.l, l, 0.0006, `clarté de ${hex}`);
    proche(obtenu.c, c, 0.0006, `chroma de ${hex}`);
    proche(obtenu.h, h, 0.06, `teinte de ${hex}`);
  }
});

test('OKLCH : un gris n\'a pas de teinte', () => {
  for (const hex of ['#000000', '#808080', '#cfcfcf', '#ffffff']) assert.equal(hexVersOklch(hex).h, null, hex);
});

test('écart entre deux codes : nul pour une même couleur, identique dans les deux sens', () => {
  assert.equal(ecart('#718e24', '#718E24'), 0);
  proche(ecart('#718e24', '#30625e'), ecart('#30625e', '#718e24'), 1e-9, 'symétrie');
});

test('un code couleur mal écrit est refusé', () => {
  assert.deepEqual(hexVersRvb('#228B22'), [34, 139, 34]);
  for (const faux of ['228B22', '#228B2', '#228B2G', '#fff', '', null, undefined]) {
    assert.throws(() => hexVersRvb(faux), /Code couleur invalide/);
  }
});

test('curseurs : couleurs repères, et aller-retour exact', () => {
  const REPERES = [['#ff0000', 0, 100, 50], ['#00ff00', 120, 100, 50], ['#0000ff', 240, 100, 50], ['#ffffff', 0, 0, 100], ['#000000', 0, 0, 0]];
  for (const [hex, teinte, saturation, luminosite] of REPERES) {
    assert.deepEqual(hexVersTsl(hex), { teinte, saturation, luminosite }, hex);
    assert.equal(tslVersHex({ teinte, saturation, luminosite }), hex);
  }
  for (let i = 0; i < 4096; i++) {
    const hex = `#${((i * 4099) % 0x1000000).toString(16).padStart(6, '0')}`;
    assert.equal(tslVersHex(hexVersTsl(hex)), hex);
  }
});

test('curseurs : avec des pas de 1, chaque nuance du catalogue peut valoir au moins 95 points', async () => {
  const nuances = JSON.parse(await readFile(new URL('../donnees/nuances.json', import.meta.url), 'utf8'));
  for (const { id, hex } of nuances) {
    const { teinte, saturation, luminosite } = hexVersTsl(hex);
    const auPlusPres = tslVersHex({ teinte: Math.round(teinte), saturation: Math.round(saturation), luminosite: Math.round(luminosite) });
    assert.ok(100 - 4 * ecart(hex, auPlusPres) >= 95, `${id} : écart ${ecart(hex, auPlusPres).toFixed(2)}`);
  }
});
