// Accueil : un éventail de nuancier, où en est le joueur, et la séance du jour.

import { compter, el, enAdresse, icone, svg } from '../interface.js';
import { badges, niveauDuJoueur, paliersOuverts, serieDeJours } from '../moteur/jeu.js';
import { compterLesEtapes } from '../moteur/seance.js';
import { REVISION } from '../reglages.js';
import { decrireOptions, optionsGardees } from './jeu-libre.js';
import { nouvellePartie, nouvelleSeance, programme, reprise, seanceEnPause } from './partie.js';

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

/** Niveau, série et palier en cours, en trois chiffres. Avant la première partie, une promesse. */
function situation({ progression, nuances }, jour) {
  if (progression.joues.length === 0) return el('p', { class: 'chapeau' }, 'Vert olive, vert canard ou vert forêt ? Bientôt, vous ne les confondrez plus.');
  const { rang, titre } = niveauDuJoueur(progression.points);
  const { jours } = serieDeJours(progression.joues, jour);
  const palier = badges(progression, nuances).find((b) => b.genre === 'palier' && b.nom === paliersOuverts(progression, nuances));
  const chiffre = (fort, petit) => el('span', {}, el('strong', {}, fort), el('small', {}, petit));
  return el('a', { class: 'situation', href: '#/progres' },
    chiffre(titre, `niveau ${rang}`),
    chiffre(compter(jours, 'jour'), 'de suite'),
    chiffre(`${palier.fait} sur ${palier.total}`, `palier ${palier.nom}`));
}

const decrireLeProgramme = ({ aRevoir, confusions, nouvelles }) =>
  [aRevoir && `${aRevoir} à revoir`, confusions && compter(confusions, 'confusion'), nouvelles && compter(nouvelles, 'nouvelle nuance', 'nouvelles nuances')].filter(Boolean).join(', ');

/** Quand aura lieu la prochaine séance, et que contiendra-t-elle ? */
function annoncerLaProchaine(contexte, jour) {
  for (let dans = 1; dans <= REVISION.delais.at(-1); dans++) {
    const etapes = programme(contexte, jour + dans);
    if (etapes.length > 0) return dans === 1 ? `Demain : ${decrireLeProgramme(compterLesEtapes(etapes))}.` : `Prochaine séance dans ${dans} jours.`;
  }
  return 'Vous avez fait le tour des 120 nuances.';
}

export function accueil(contexte) {
  const jour = contexte.aujourdhui();
  const enPause = seanceEnPause(contexte);
  const faite = contexte.progression.seance === jour;
  const etapes = enPause || faite ? [] : programme(contexte, jour);
  const grand = (texte, detail, action) => el('button', { type: 'button', class: 'bouton grand', onclick: action }, texte, el('small', {}, detail));

  /** Un jour sans séance, rien n'oblige à jouer, mais la série s'arrêterait sans prévenir. */
  const rappeler = () => {
    const { jours, aJoue } = serieDeJours(contexte.progression.joues, jour);
    return jours > 0 && !aJoue ? ' Une partie suffit pour garder votre série.' : '';
  };

  const actions = () => {
    if (enPause) return [grand('Reprendre la séance', enPause, () => contexte.aller('/seance'))];
    if (etapes.length > 0) return [grand('Séance du jour', decrireLeProgramme(compterLesEtapes(etapes)), () => nouvelleSeance(contexte))];
    const options = optionsGardees(contexte);
    return [
      el('p', { class: 'seance-faite' }, faite && icone('coche'), el('span', {}, el('strong', {}, faite ? 'Séance du jour terminée.' : 'Rien à revoir aujourd\'hui.'), ` ${annoncerLaProchaine(contexte, jour)}${rappeler()}`)),
      grand('Jouer', decrireOptions(options), () => nouvellePartie(contexte, options))
    ];
  };

  return {
    onglet: 'accueil',
    contenu: el('div', { class: 'page accueil' },
      el('div', { class: 'coin' },
        el('a', { class: 'bouton-rond', href: '#/reglages', 'aria-label': 'Réglages' }, icone('reglages')),
        el('a', { class: 'bouton-rond', href: '#/a-propos', 'aria-label': 'À propos' }, icone('info'))),
      eventail(contexte.familles),
      el('h1', {}, 'Nuancier'),
      situation(contexte, jour),
      ...actions(),
      reprise(contexte) ?? el('a', { class: 'bouton discret', href: '#/jeu' }, 'Jeu libre'))
  };
}
