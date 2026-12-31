// Les badges se dessinent avec les nuances elles-mêmes : chacune prend sa couleur quand elle est acquise.

import { EXERCICES } from '../exercices/tous.js';
import { majuscule, svg, trace } from '../interface.js';
import { estAcquise } from '../moteur/jeu.js';

const VIDE = '#d0d0d0';
const NOIR = '#161616';
const BLANC = '#ffffff';
const CENTRE = 50;

const tourner = (angle, y = CENTRE) => `rotate(${angle} ${CENTRE} ${y})`;

/** Une famille : une fleur, un pétale par nuance. Complète, elle porte une coche en son cœur. */
function fleur(couleurs, gagne) {
  const largeur = Math.min(13, 107 / couleurs.length);
  return [
    ...couleurs.map((c, i) => svg('ellipse', { cx: CENTRE, cy: 20, rx: largeur, ry: 18, fill: c ?? VIDE, transform: tourner((i * 360) / couleurs.length) })),
    svg('circle', { cx: CENTRE, cy: CENTRE, r: 14, fill: gagne ? NOIR : BLANC }),
    gagne && trace('coche', { transform: 'translate(39 39) scale(0.92)', stroke: BLANC, 'stroke-width': 3 })
  ];
}

/** Un palier : un éventail ouvert, une case par nuance, quatre cases par lame. */
function eventail(couleurs, gagne) {
  const parLame = 4;
  const lames = couleurs.length / parLame;
  const [pied, ouverture, dedans, case_] = [80, 112, 18, 10.5];
  const point = (rang, rayon) => {
    const angle = ((rang / lames - 0.5) * ouverture * Math.PI) / 180;
    return `${(CENTRE + rayon * Math.sin(angle)).toFixed(2)},${(pied - rayon * Math.cos(angle)).toFixed(2)}`;
  };
  const manche = [`${CENTRE},${pied}`, ...Array.from({ length: lames + 1 }, (_, i) => point(i, dedans))];
  return [
    svg('polygon', { points: manche.join(' '), fill: BLANC, stroke: BLANC, 'stroke-width': 1.5, 'stroke-linejoin': 'round' }),
    ...couleurs.map((c, i) => {
      const lame = Math.floor(i / parLame);
      const rayon = dedans + case_ * (parLame - 1 - (i % parLame));
      const coins = [point(lame, rayon), point(lame, rayon + case_), point(lame + 1, rayon + case_), point(lame + 1, rayon)];
      return svg('polygon', { points: coins.join(' '), fill: c ?? VIDE, stroke: BLANC, 'stroke-width': 1.5, 'stroke-linejoin': 'round' });
    }),
    svg('circle', { cx: CENTRE, cy: pied, r: gagne ? 11 : 4, fill: NOIR }),
    gagne && trace('coche', { transform: `translate(41 ${pied - 9}) scale(0.75)`, stroke: BLANC, 'stroke-width': 3 })
  ];
}

/** Un exercice : son signe, dans une couronne qui se remplit. */
function couronne(dessin, part, gagne) {
  const crans = 10;
  return [
    ...Array.from({ length: crans }, (_, i) => svg('rect', { x: 43, y: 3, width: 14, height: 9, rx: 3, fill: i < Math.floor(part * crans) ? NOIR : VIDE, transform: tourner((i * 360) / crans) })),
    svg('circle', { cx: CENTRE, cy: CENTRE, r: 31, fill: gagne ? NOIR : BLANC }),
    trace(dessin, { transform: 'translate(30 30) scale(1.667)', stroke: gagne ? BLANC : NOIR, 'stroke-width': 1.8 })
  ];
}

export function dessinDuBadge({ nuances, progression }, { genre, nom, fait, total, gagne }) {
  const couleurs = (liste) => liste.map((n) => (estAcquise(progression, n) ? n.hex : null));
  const dessins = {
    palier: () => eventail(couleurs(nuances.filter((n) => n.palier === nom)), gagne),
    famille: () => fleur(couleurs(nuances.filter((n) => n.famille === nom)), gagne),
    exercice: () => couronne(nom === 'duel' ? 'comparer' : nom, fait / total, gagne)
  };
  return svg('svg', { viewBox: '0 0 100 100', class: 'badge', 'aria-hidden': 'true' }, ...dessins[genre]());
}

export const nomDuBadge = ({ genre, nom }) => ({ palier: () => `Palier ${nom}`, famille: () => majuscule(nom), exercice: () => EXERCICES[nom].nom })[genre]();
