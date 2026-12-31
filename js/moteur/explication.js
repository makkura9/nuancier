// Dit en une ou deux phrases ce qui distingue deux couleurs, à partir de leurs valeurs OKLCH :
// plus claire ou plus sombre, plus vive ou plus grise, tire vers le bleu ou vers le jaune.

import { EXPLICATION as R } from '../reglages.js';
import { ecart, hexVersOklch } from './couleur.js';

// Teintes repères du cercle OKLCH, en degrés.
const ROUGE = 22;
const ORANGE = 52;
const JAUNE = 100;
const VERT = 145;
const BLEU = 255;
const VIOLET = 306;
const ROSE = 350;
const REPERES = [ROUGE, ORANGE, JAUNE, VERT, BLEU, VIOLET, ROSE];

// Une couleur qui vient à peine de dépasser un repère est encore décrite par lui. De combien, en degrés ?
const TOLERANCE = { [JAUNE]: 8, [VIOLET]: 3 };
const TOLERANCE_COURANTE = 6;

/** Ramène un angle entre −180 et 180. */
const tour = (angle) => ((((angle + 180) % 360) + 360) % 360) - 180;

/** « que Vert olive », mais « qu'Abricot ». */
const que = (nom) => (/^[aeiouy]/i.test(nom.normalize('NFD').replace('Œ', 'O')) ? `qu'${nom}` : `que ${nom}`);

export const enumerer = (mots) => (mots.length < 2 ? mots.join('') : `${mots.slice(0, -1).join(', ')} et ${mots.at(-1)}`);

/** Le nom d'une teinte repère dépend de la clarté : un rouge clair est un rose, un orange sombre un brun. */
function nomDuRepere(repere, clarte, sens) {
  switch (repere) {
    case ROUGE:
      if (clarte < 0.72) return 'le rouge';
      return sens < 0 ? 'le rose' : 'l\'orange';
    case ORANGE:
      return clarte < 0.45 ? 'le brun' : 'l\'orange';
    case JAUNE:
      return 'le jaune';
    case VERT:
      return 'le vert';
    case BLEU:
      return 'le bleu';
    case VIOLET:
      return 'le violet';
    default:
      if (clarte >= 0.48) return 'le rose';
      return sens < 0 ? 'le violet' : 'le rouge';
  }
}

/**
 * Vers quelle teinte penche une couleur par rapport à une autre, de teinte hAutre ?
 * On avance de l'autre vers elle (sens 1 ou −1) et on nomme le prochain repère du cercle,
 * à condition qu'elle en soit vraiment plus proche que l'autre. S'il n'y en a plus devant, le dernier dépassé.
 */
function versQuelleTeinte({ l, h }, hAutre, sens) {
  const plusProche = (repere) => Math.abs(tour(repere - h)) < Math.abs(tour(repere - hAutre));
  const chemins = REPERES.filter(plusProche).map((repere) => {
    // En reculant vers le rouge, l'orange dépassé ne dit plus rien d'utile.
    const tolerance = repere === ORANGE && sens < 0 ? 0 : (TOLERANCE[repere] ?? TOLERANCE_COURANTE);
    const distance = (((repere - h) * sens + tolerance) % 360 + 360) % 360;
    return { repere, distance: distance < 180 ? distance : 540 - distance }; // d'abord ceux de devant, puis les dépassés
  });
  const { repere } = chemins.reduce((a, b) => (b.distance < a.distance ? b : a));
  return nomDuRepere(repere, l, sens);
}

/** Deux couleurs presque grises dont une seule a un reflet coloré : on parle du reflet, pas de vivacité. */
function unSeulReflet(a, b) {
  const [faible, fort] = a.c < b.c ? [a.c, b.c] : [b.c, a.c];
  return fort < R.presqueGris && fort * R.poidsReflet >= R.minimum && faible < fort / 2;
}

/** Le reflet d'un gris ou d'un blanc à peine teinté. */
function refletDe({ l, h }) {
  const repere = REPERES.reduce((a, b) => (Math.abs(tour(b - h)) < Math.abs(tour(a - h)) ? b : a));
  return nomDuRepere(repere, l, -1);
}

/**
 * Les différences qui comptent entre a et b, de la plus forte à la plus faible.
 * Une valeur positive veut dire : a est plus claire, plus vive, ou plus loin que b sur le cercle des teintes.
 */
export function differences(a, b) {
  const rotation = a.h === null || b.h === null ? 0 : tour(a.h - b.h);
  const teinte = 2 * Math.sqrt(a.c * b.c) * Math.sin((rotation * Math.PI) / 360);
  const reflet = unSeulReflet(a, b);
  const axes = [
    { axe: 'clarte', valeur: a.l - b.l, minimum: R.minimum },
    reflet
      ? { axe: 'reflet', valeur: R.poidsReflet * (a.c - b.c), minimum: R.minimum }
      : { axe: 'vivacite', valeur: R.poidsVivacite * (a.c - b.c), minimum: R.minimum },
    { axe: 'teinte', valeur: reflet ? 0 : R.poidsTeinte * teinte, minimum: R.minimumTeinte }
  ];
  const plusForte = Math.max(...axes.map((x) => Math.abs(x.valeur)));
  return axes
    .filter((x) => Math.abs(x.valeur) >= Math.max(x.minimum, R.part * plusForte))
    .sort((x, y) => Math.abs(y.valeur) - Math.abs(x.valeur));
}

const force = (valeur) => {
  const v = Math.abs(valeur);
  if (v < R.un_peu) return 'un peu';
  return v < R.nettement ? 'simple' : 'nettement';
};
const PLUS = { 'un peu': 'un peu plus', simple: 'plus', nettement: 'nettement plus' };
const MOINS = { 'un peu': 'un peu moins', simple: 'moins', nettement: 'nettement moins' };
const DAVANTAGE = { 'un peu': 'un peu plus', simple: 'davantage', nettement: 'nettement plus' };

/** Plus vive, moins vive, plus pâle ou plus grise ? */
function motDeVivacite(a, valeur, plusSombre) {
  const f = force(valeur);
  if (valeur > 0) return `${PLUS[f]} vive`;
  if (a.c >= R.encoreVive) return `${MOINS[f]} vive`;
  // « Pâle » convient à une couleur claire et encore teintée, qu'on ne dit pas plus sombre par ailleurs.
  return `${PLUS[f]} ${a.l >= 0.75 && a.c >= R.minimum && !plusSombre ? 'pâle' : 'grise'}`;
}

/** La famille au singulier. Beiges et blancs, gris et noirs se partagent selon la clarté. */
export function nomDeFamille({ famille, hex }) {
  const { l } = hexVersOklch(hex);
  if (famille === 'beiges et blancs') return l >= 0.93 ? 'blanc' : 'beige';
  if (famille === 'gris et noirs') return l < 0.25 ? 'noir' : 'gris';
  return famille.slice(0, -1);
}

/** Explique ce qui distingue la nuance a de la nuance b. Les deux ont un nom, un code et une famille. */
export function expliquer(a, b) {
  const ca = hexVersOklch(a.hex);
  const cb = hexVersOklch(b.hex);
  const ecarts = differences(ca, cb);
  if (ecarts.length === 0) return `${a.nom} et ${b.nom} se ressemblent presque trait pour trait.`;

  const colorees = ca.c >= R.presqueGris / 2 && cb.c >= R.presqueGris / 2;
  const [famA, famB] = [nomDeFamille(a), nomDeFamille(b)];
  if (colorees && Math.abs(tour(ca.h - cb.h)) > R.rotationMaximale && famA !== famB) {
    return `${a.nom} est un ${famA}, ${b.nom} est un ${famB}.`;
  }

  const plusSombre = ecarts.some((x) => x.axe === 'clarte' && x.valeur < 0);
  const adjectifs = [];
  let penchant = '';
  for (const { axe, valeur } of ecarts) {
    if (axe === 'clarte') adjectifs.push(`${PLUS[force(valeur)]} ${valeur > 0 ? 'claire' : 'sombre'}`);
    else if (axe === 'vivacite') adjectifs.push(motDeVivacite(ca, valeur, plusSombre));
    else if (axe === 'teinte') penchant = `tire ${DAVANTAGE[force(valeur)]} vers ${versQuelleTeinte(ca, cb.h, Math.sign(valeur))}`;
    else if (valeur > 0) penchant = `tire légèrement vers ${refletDe(ca)}`;
    else adjectifs.push('plus neutre');
  }

  if (!penchant) return `${a.nom} : une nuance ${enumerer(adjectifs)} ${que(b.nom)}.`;
  if (ecarts[0].axe === 'clarte' || ecarts[0].axe === 'vivacite') {
    return `${a.nom} : une nuance ${enumerer(adjectifs)} ${que(b.nom)}. Elle ${penchant}.`;
  }
  const suite = adjectifs.length > 0 ? ` Elle est aussi ${enumerer(adjectifs)}.` : '';
  return ecarts[0].axe === 'reflet'
    ? `${a.nom} : une nuance qui ${penchant}, alors ${que(b.nom)} est neutre.${suite}`
    : `${a.nom} : une nuance qui ${penchant} ${que(b.nom)}.${suite}`;
}

/** « du rouge », mais « de l'orange ». */
const ARTICLES = { du: ['du ', 'de l\''], au: ['au ', 'à l\''], le: ['le ', 'l\''] };
function avecArticle(article, famille) {
  const mot = famille.slice(0, -1);
  return `${ARTICLES[article][/^[aeiouy]/.test(mot) ? 1 : 0]}${mot}`;
}

/** Les deux bouts d'un tri : « la plus claire » et « la plus sombre », « le rouge » et « le vert ». */
export const boutsDuTri = ({ critere, sens }) =>
  [sens.de, sens.vers].map((x) => (critere === 'clarte' ? `la plus ${x}` : avecArticle('le', x)));

/** La consigne d'un tri : « de la plus claire à la plus sombre », « du rouge au vert, en passant par le jaune ». */
export function consigneDuTri({ critere, sens }) {
  if (critere === 'clarte') return `de la plus ${sens.de} à la plus ${sens.vers}`;
  const etape = sens.par ? `, en\u00a0passant par ${avecArticle('le', sens.par)}` : '';
  return `${avecArticle('du', sens.de)} ${avecArticle('au', sens.vers)}${etape}`;
}

/** Pourquoi une nuance vient avant une autre dans un tri : celles que le joueur a inversées ou, s'il a tout juste, les plus difficiles. */
export function expliquerTri({ critere }, avant, apres, juste) {
  const [a, b] = [hexVersOklch(avant.hex), hexVersOklch(apres.hex)];
  const debut = juste ? `Le plus difficile était de placer ${avant.nom} avant ${apres.nom} :` : `${avant.nom} vient avant ${apres.nom} :`;
  if (critere === 'clarte') return `${debut} une nuance ${PLUS[force(a.l - b.l)]} ${a.l > b.l ? 'claire' : 'sombre'}.`;
  const rotation = tour(a.h - b.h);
  const [famA, famB] = [nomDeFamille(avant), nomDeFamille(apres)];
  if (Math.abs(rotation) > R.rotationMaximale && famA !== famB) return `${debut} c'est un ${famA}, l'autre un ${famB}.`;
  return `${debut} une nuance qui tire davantage vers ${versQuelleTeinte(a, b.h, Math.sign(rotation))}.`;
}

/** Pourquoi cette nuance est l'intrus : sa famille, celle des trois autres, et ce qui la distingue de l'une d'elles. */
export function expliquerIntrus(intrus, autres, comparee) {
  const familles = autres.map(nomDeFamille);
  const groupes = [...new Set(familles)].map((f) => {
    const seule = familles.filter((x) => x === f).length === 1;
    return seule ? `un ${f}` : `des ${f.endsWith('s') ? f : `${f}s`}`;
  });
  const parFamille = `${intrus.nom} est un ${nomDeFamille(intrus)}, les trois autres sont ${enumerer(groupes)}.`;
  const detail = expliquer(intrus, comparee);
  // Quand les teintes s'opposent, le détail ne ferait que répéter les familles.
  return detail.includes(' est un ') ? parFamille : `${parFamille} ${detail}`;
}

/** Dit au joueur en quoi la couleur qu'il a fabriquée s'éloigne de la nuance demandée. */
export function decrireEssai(cible, hexEssai) {
  if (ecart(cible.hex, hexEssai) < R.essaiParfait) return 'Votre couleur est presque identique.';
  const but = hexVersOklch(cible.hex);
  const essai = hexVersOklch(hexEssai);
  const trop = []; //    « trop claire »
  let manque = ''; //    « pas assez vive »
  let teinte = '';
  for (const { axe, valeur } of differences(essai, but)) {
    const f = force(valeur);
    const adverbe = { 'un peu': 'un peu trop', simple: 'trop', nettement: 'beaucoup trop' }[f];
    if (axe === 'clarte') trop.push(`${adverbe} ${valeur > 0 ? 'claire' : 'sombre'}`);
    else if (axe !== 'teinte') {
      if (valeur > 0) trop.push(`${adverbe} ${but.c < R.presqueGris / 2 ? 'colorée' : 'vive'}`);
      else if (f === 'un peu') trop.push('un peu trop grise');
      else manque = 'pas assez vive';
    } else if (Math.abs(tour(essai.h - but.h)) > R.rotationMaximale) teinte = ` Il fallait un ${nomDeFamille(cible)}.`;
    else teinte = ` Elle devrait tirer ${DAVANTAGE[f]} vers ${versQuelleTeinte(but, essai.h, -Math.sign(valeur))}.`;
  }
  if (trop.length > 0) return `Votre couleur est ${enumerer(manque ? [...trop, manque] : trop)}.${teinte}`;
  if (manque) return `Votre couleur n'est ${manque}.${teinte}`;
  return teinte ? `Clarté et vivacité sont bonnes.${teinte}` : 'Votre couleur est très proche.';
}
