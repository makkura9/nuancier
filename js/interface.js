// Petits outils d'affichage, communs à tous les écrans.

import { EMBLEMES } from './reglages.js';

const SVG = 'http://www.w3.org/2000/svg';

/** Espaces insécables du français : un guillemet, un « ? » ou un « : » ne se retrouve jamais seul en début de ligne. */
export const insecables = (texte) => texte.replace(/« /g, '«\u202f').replace(/ ([»;!?])/g, '\u202f$1').replace(/ :/g, '\u00a0:');

/**
 * Fabrique un élément. Les textes sont ajoutés tels quels, jamais lus comme du HTML.
 * « fond » donne la couleur d'un aplat, « onclick » et ses semblables posent un écouteur.
 */
export const el = (balise, attributs, ...enfants) => garnir(document.createElement(balise), attributs, enfants);
export const svg = (balise, attributs, ...enfants) => garnir(document.createElementNS(SVG, balise), attributs, enfants);

function garnir(e, attributs, enfants) {
  for (const [cle, valeur] of Object.entries(attributs ?? {})) {
    if (valeur === null || valeur === undefined || valeur === false) continue;
    if (cle === 'fond') e.style.backgroundColor = valeur;
    else if (cle.startsWith('on')) e.addEventListener(cle.slice(2), valeur);
    else e.setAttribute(cle, valeur === true ? '' : valeur);
  }
  const utiles = enfants.flat().filter((x) => x !== null && x !== undefined && x !== false && x !== '');
  e.append(...utiles.map((x) => (typeof x === 'string' ? insecables(x) : x)));
  return e;
}

// Dessins de 24 × 24, au trait.
const ICONES = {
  accueil: 'M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z',
  ailleurs: 'M8 16 17 7M9.5 7H17v7.5',
  cadenas: 'M6 11h12v9H6zM8.5 11V7.5a3.5 3.5 0 0 1 7 0V11',
  comparer: 'M4 5h7v14H4zM13 5h7v14h-7z',
  croix: 'M6 6l12 12M18 6 6 18',
  coche: 'M4.5 12.5 10 18 19.5 7',
  info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5.5M12 7.5v.01',
  intrus: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM17 20a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  jeu: 'M4 8h10v12H4zM8.5 8V4H20v12h-6',
  loupe: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20.5 20.5 16 16',
  nuancier: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  progres: 'M5 20v-6M12 20V4M19 20V9',
  quiz: 'M8.5 9a3.5 3.5 0 1 1 5.2 3.1c-1.2.7-1.7 1.3-1.7 2.9M12 19v.01',
  recreer: 'M6 4v16M12 4v16M18 4v16M4 9h4M10 15h4M16 7h4',
  scene: 'M4 5h16v14H4zM4 16l5-5 4 4 2.5-2.5L20 17M15.5 9v.01',
  reglages: 'M4 7h8M18 7h2M15 4.5v5M4 17h2M12 17h8M9 14.5v5',
  repere: 'M7 4h10v16l-5-4-5 4z',
  retour: 'M15 5l-7 7 7 7',
  suite: 'M9 5l7 7-7 7',
  trier: 'M4 6h16M4 12h11M4 18h6'
};

export const icone = (nom) => svg('svg', { viewBox: '0 0 24 24', class: 'icone', 'aria-hidden': 'true' }, svg('path', { d: ICONES[nom] }));

/** Le tracé d'une icône, à placer dans un autre dessin. */
export const trace = (nom, attributs) => svg('path', { d: ICONES[nom], fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...attributs });

/** Barre du haut : un bouton à gauche, un titre ou un avancement, et parfois une action à droite. */
export const barreDuHaut = (gauche, milieu = '', droite = '') => el('header', { class: 'barre-haut' }, gauche, el('div', { class: 'barre-milieu' }, milieu), droite);

/** Revient d'où l'on vient. Si la visite a commencé ici, mène à l'écran indiqué. */
export function boutonRetour({ remplacer }, repli) {
  const retour = () => (history.state?.interne ? history.back() : remplacer(repli));
  return el('button', { type: 'button', class: 'bouton-rond', 'aria-label': 'Retour', onclick: retour }, icone('retour'));
}

/**
 * À poser sur « touchstart » là où le doigt déplace quelque chose. Sinon, un geste vif passe pour un défilement lancé
 * avec élan : le navigateur prend l'appui suivant pour « arrête le défilement », et le bouton touché ne répond pas.
 */
export const sansElan = (e) => e.preventDefault();

/** Une nuance en petite carte : son aplat, puis son nom. */
export const carte = (nuance, adresse) =>
  el('a', { class: 'carte', href: `#${adresse}` }, el('span', { class: 'aplat', fond: nuance.hex }), el('span', { class: 'carte-nom' }, nuance.nom));

/** De grands aplats à toucher pour répondre. */
export const couleursAToucher = (nuances, repondre) =>
  el('div', { class: 'couleurs' }, ...nuances.map((n, i) => el('button', { type: 'button', class: 'couleur', fond: n.hex, 'aria-label': `Couleur ${i + 1} sur ${nuances.length}`, onclick: () => repondre(n.id) })));

/** Un aplat, son nom et une légende. */
export const figure = (nuance, legende = '', classe = null) =>
  el('figure', { class: classe }, el('div', { class: 'aplat', fond: nuance.hex }), el('figcaption', {}, el('strong', {}, nuance.nom), legende && el('span', {}, legende)));

/** Deux aplats qui se touchent : le plus simple pour voir ce qui les distingue. */
export const faceAFace = (a, b, legendes) => el('div', { class: 'face-a-face' }, figure(a, legendes[0]), figure(b, legendes[1]));

/** Des couleurs qui se touchent, dans un petit rectangle. */
export const bandeau = (couleurs) => el('span', { class: 'bandeau' }, ...couleurs.map((c) => el('span', { class: 'aplat', fond: c })));

/** La pastille d'une famille dans les menus. */
export const pastilleDeFamille = ({ parId }, famille) => el('span', { class: 'pastille', fond: parId.get(EMBLEMES[famille]).hex });

export const nombre = (x) => x.toLocaleString('fr-FR', { maximumFractionDigits: 1 });

/** « 1 nuance », « 3 nuances ». Seul le premier mot du groupe s'accorde, sauf si l'on donne le pluriel. */
export const compter = (n, mot, pluriel = `${mot}s`) => `${nombre(n)} ${n > 1 ? pluriel : mot}`;

/** « 4 janvier 2027 », mais « 1er janvier 2027 ». */
export const jourEnClair = (date) => date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }).replace(/^1 /, '1er ');

/** « beiges et blancs » devient « beiges-et-blancs » dans une adresse. */
export const enAdresse = (famille) => famille.replaceAll(' ', '-');
export const majuscule = (texte) => texte[0].toUpperCase() + texte.slice(1);
