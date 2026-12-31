// Conversions de couleurs et écart entre deux couleurs. Aucune dépendance.
//
// - sRGB vers CIELAB, blanc D65
// - sRGB vers OKLCH (Björn Ottosson, 2020)
// - teinte, saturation et luminosité (les trois curseurs du joueur) vers sRGB, et retour
// - écart CIEDE2000 (formule de Sharma, Wu et Dalal, 2005)

const BLANC_D65 = [0.95047, 1, 1.08883];
const HEX = /^#[0-9a-f]{6}$/i;

// En dessous de ce chroma OKLCH, une couleur est un gris : sa teinte n'a pas de sens.
const CHROMA_NUL = 1e-4;

const enRadians = (degres) => (degres * Math.PI) / 180;
const enDegres = (radians) => ((radians * 180) / Math.PI + 360) % 360;

/** '#228B22' donne [34, 139, 34]. */
export function hexVersRvb(hex) {
  if (typeof hex !== 'string' || !HEX.test(hex)) throw new Error(`Code couleur invalide : ${hex}`);
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
}

/** L'inverse. Les valeurs sont arrondies, et ramenées entre 0 et 255. */
export const rvbVersHex = (rvb) => `#${rvb.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('')}`;

/** Composantes de lumière réelle, de 0 à 1 (sans la correction gamma de l'écran). */
function hexVersLineaire(hex) {
  return hexVersRvb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
}

/** Donne [L, a, b] : clarté de 0 à 100, axe vert-rouge, axe bleu-jaune. */
export function hexVersLab(hex) {
  const [r, v, b] = hexVersLineaire(hex);
  const xyz = [
    0.4124564 * r + 0.3575761 * v + 0.1804375 * b,
    0.2126729 * r + 0.7151522 * v + 0.072175 * b,
    0.0193339 * r + 0.119192 * v + 0.9503041 * b
  ];
  const [fx, fy, fz] = xyz.map((valeur, i) => {
    const t = valeur / BLANC_D65[i];
    return t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116;
  });
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

/**
 * Donne { l, c, h } : clarté de 0 à 1, chroma (0 = gris), teinte en degrés.
 * La teinte vaut null pour un gris.
 */
export function hexVersOklch(hex) {
  const [r, v, b] = hexVersLineaire(hex);
  const p = Math.cbrt(0.4122214708 * r + 0.5363325363 * v + 0.0514459929 * b);
  const q = Math.cbrt(0.2119034982 * r + 0.6806995451 * v + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * v + 0.6299787005 * b);
  const l = 0.2104542553 * p + 0.793617785 * q - 0.0040720468 * s;
  const axeA = 1.9779984951 * p - 2.428592205 * q + 0.4505937099 * s;
  const axeB = 0.0259040371 * p + 0.7827717662 * q - 0.808675766 * s;
  const c = Math.hypot(axeA, axeB);
  return { l, c, h: c < CHROMA_NUL ? null : enDegres(Math.atan2(axeB, axeA)) };
}

/** Trois curseurs vers un code : teinte de 0 à 360, saturation et luminosité de 0 à 100. */
export function tslVersHex({ teinte, saturation, luminosite }) {
  const s = saturation / 100;
  const l = luminosite / 100;
  const amplitude = s * Math.min(l, 1 - l);
  const composante = (n) => {
    const k = (n + teinte / 30) % 12;
    return 255 * (l - amplitude * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
  };
  return rvbVersHex([0, 8, 4].map(composante));
}

/** L'inverse : la position des trois curseurs pour un code. La teinte d'un gris vaut 0. */
export function hexVersTsl(hex) {
  const [r, v, b] = hexVersRvb(hex).map((x) => x / 255);
  const max = Math.max(r, v, b);
  const min = Math.min(r, v, b);
  const d = max - min;
  const l = (max + min) / 2;
  let teinte = 0;
  if (d > 0) {
    if (max === r) teinte = ((v - b) / d + 6) % 6;
    else if (max === v) teinte = (b - r) / d + 2;
    else teinte = (r - v) / d + 4;
  }
  return {
    teinte: teinte * 60,
    saturation: d === 0 ? 0 : (100 * d) / (1 - Math.abs(2 * l - 1)),
    luminosite: 100 * l
  };
}

/** Écart CIEDE2000 entre deux couleurs données en [L, a, b]. 0 : identiques. */
export function ecartLab([l1, a1, b1], [l2, a2, b2]) {
  const chromaMoyen = (Math.hypot(a1, b1) + Math.hypot(a2, b2)) / 2;
  const g = 0.5 * (1 - Math.sqrt(chromaMoyen ** 7 / (chromaMoyen ** 7 + 25 ** 7)));
  const a1p = (1 + g) * a1;
  const a2p = (1 + g) * a2;
  const c1 = Math.hypot(a1p, b1);
  const c2 = Math.hypot(a2p, b2);
  const h1 = c1 === 0 ? 0 : enDegres(Math.atan2(b1, a1p));
  const h2 = c2 === 0 ? 0 : enDegres(Math.atan2(b2, a2p));
  const unGris = c1 * c2 === 0;

  // Différences de clarté, de chroma et de teinte
  let dh = 0;
  if (!unGris) {
    dh = h2 - h1;
    if (dh > 180) dh -= 360;
    else if (dh < -180) dh += 360;
  }
  const dL = l2 - l1;
  const dC = c2 - c1;
  const dH = 2 * Math.sqrt(c1 * c2) * Math.sin(enRadians(dh / 2));

  // Moyennes
  const l = (l1 + l2) / 2;
  const c = (c1 + c2) / 2;
  let h = h1 + h2;
  if (!unGris) {
    if (Math.abs(h1 - h2) <= 180) h /= 2;
    else h = h < 360 ? (h + 360) / 2 : (h - 360) / 2;
  }

  // Pondérations
  const t =
    1 -
    0.17 * Math.cos(enRadians(h - 30)) +
    0.24 * Math.cos(enRadians(2 * h)) +
    0.32 * Math.cos(enRadians(3 * h + 6)) -
    0.2 * Math.cos(enRadians(4 * h - 63));
  const poidsL = 1 + (0.015 * (l - 50) ** 2) / Math.sqrt(20 + (l - 50) ** 2);
  const poidsC = 1 + 0.045 * c;
  const poidsH = 1 + 0.015 * c * t;
  const rotation =
    -2 *
    Math.sqrt(c ** 7 / (c ** 7 + 25 ** 7)) *
    Math.sin(enRadians(60 * Math.exp(-(((h - 275) / 25) ** 2))));

  const x = dL / poidsL;
  const y = dC / poidsC;
  const z = dH / poidsH;
  return Math.sqrt(x * x + y * y + z * z + rotation * y * z);
}

/** Écart CIEDE2000 entre deux codes hexadécimaux. */
export function ecart(hex1, hex2) {
  return ecartLab(hexVersLab(hex1), hexVersLab(hex2));
}
