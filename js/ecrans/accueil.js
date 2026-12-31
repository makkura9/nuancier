// Accueil : un éventail de nuancier, et de quoi jouer tout de suite.

import { el, enAdresse, icone, svg } from '../interface.js';
import { decrireOptions, optionsGardees } from './jeu-libre.js';
import { nouvellePartie, reprise } from './partie.js';

// Une lame par famille. Les teintes se suivent, et la dernière lame, la seule entièrement visible, est celle des verts.
const LAMES = ['gris et noirs', 'beiges et blancs', 'bruns', 'jaunes', 'oranges', 'rouges', 'roses', 'violets', 'bleus', 'verts'];
const TEINTES_PAR_LAME = 6;
const AXE = { x: 220, y: 296 };

function eventail(familles) {
  const lame = (famille, i) => {
    const nuances = familles.get(famille);
    const teintes = Array.from({ length: TEINTES_PAR_LAME }, (_, k) => nuances[Math.round((k * (nuances.length - 1)) / (TEINTES_PAR_LAME - 1))]);
    const angle = -45 + (90 * i) / (LAMES.length - 1);
    return svg('a', { href: `#/famille/${enAdresse(famille)}`, 'aria-label': `Les ${famille}`, class: 'lame', style: `--angle: ${angle}deg` },
      svg('rect', { x: AXE.x - 40, y: 18, width: 80, height: 286, rx: 9, fill: '#ffffff' }),
      ...teintes.map((n, k) => svg('rect', { x: AXE.x - 36, y: 22 + k * 34, width: 72, height: 33, fill: n.hex })));
  };
  return svg('svg', { viewBox: '0 0 440 312', class: 'eventail', role: 'group', 'aria-label': 'Les dix familles de couleurs' },
    ...LAMES.map(lame),
    svg('circle', { cx: AXE.x, cy: AXE.y, r: 8, fill: '#3a3a3a' }));
}

export function accueil(contexte) {
  const options = optionsGardees(contexte);
  return {
    onglet: 'accueil',
    contenu: el('div', { class: 'page accueil' },
      el('a', { class: 'bouton-rond a-droite', href: '#/a-propos', 'aria-label': 'À propos' }, icone('info')),
      eventail(contexte.familles),
      el('h1', {}, 'Nuancier'),
      el('p', { class: 'chapeau' }, 'Vert olive, vert canard ou vert forêt ? Bientôt, vous ne les confondrez plus.'),
      reprise(contexte),
      el('button', { type: 'button', class: 'bouton grand', onclick: () => nouvellePartie(contexte, options) }, 'Jouer', el('small', {}, decrireOptions(options))),
      el('a', { class: 'bouton discret', href: '#/jeu' }, 'Choisir ma partie'))
  };
}
