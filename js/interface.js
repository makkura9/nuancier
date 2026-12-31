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
  comparer: 'M4 5h7v14H4zM13 5h7v14h-7z',
  croix: 'M6 6l12 12M18 6 6 18',
  coche: 'M4.5 12.5 10 18 19.5 7',
  info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5.5M12 7.5v.01',
  jeu: 'M4 8h10v12H4zM8.5 8V4H20v12h-6',
  loupe: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20.5 20.5 16 16',
  nuancier: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  repere: 'M7 4h10v16l-5-4-5 4z',
  retour: 'M15 5l-7 7 7 7',
  suite: 'M9 5l7 7-7 7'
};

export const icone = (nom) => svg('svg', { viewBox: '0 0 24 24', class: 'icone', 'aria-hidden': 'true' }, svg('path', { d: ICONES[nom] }));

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

/** « beiges et blancs » devient « beiges-et-blancs » dans une adresse. */
export const enAdresse = (famille) => famille.replaceAll(' ', '-');
export const majuscule = (texte) => texte[0].toUpperCase() + texte.slice(1);
