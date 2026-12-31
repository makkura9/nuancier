// Scènes dessinées : un nom et des objets en couleur, ou un seul objet en couleur et 4 noms.

import { el, majuscule } from '../interface.js';
import { corrigerUnChoix, couleurMontree, resumerUnChoix } from './correction.js';

/** Le dessin de la question, avec ses objets en couleur. « garnir » reçoit chacun d'eux. */
function dessiner(question, { parId }, { dessin, objets }, garnir = () => {}) {
  const image = new DOMParser().parseFromString(dessin, 'image/svg+xml').documentElement;
  for (const objet of objets.filter(({ id }) => question.objets[id])) {
    const nuance = parId.get(question.objets[objet.id]);
    const groupe = image.querySelector(`[data-objet="${objet.id}"]`);
    for (const zone of groupe.querySelectorAll('.zone')) zone.setAttribute('fill', couleurMontree(question, nuance));
    garnir(groupe, objet, nuance);
  }
  return image;
}

/**
 * Fait d'un objet dessiné un bouton, au doigt comme au clavier. Le rectangle invisible qui entoure un objet menu passe
 * sous tout le dessin : il rattrape un doigt posé à côté, sans jamais répondre à la place d'un autre objet.
 */
function rendreTouchable(groupe, nom, action) {
  for (const [cle, valeur] of [['role', 'button'], ['tabindex', '0'], ['aria-label', majuscule(nom)]]) groupe.setAttribute(cle, valeur);
  const autour = groupe.querySelector('.touche');
  if (autour) groupe.parentNode.prepend(autour);
  for (const cible of [groupe, autour].filter(Boolean)) cible.addEventListener('click', action);
  groupe.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    action();
  });
}

function poser(question, partie, contexte, repondre) {
  const { parId, scenes } = contexte;
  const scene = scenes.get(question.scene);
  if (question.sens === 'nom') {
    const image = dessiner(question, contexte, scene, (groupe, { nom }, { id }) => rendreTouchable(groupe, nom, () => repondre(id)));
    image.setAttribute('aria-label', majuscule(scene.nom));
    image.setAttribute('role', 'group');
    return el('div', { class: 'question scene' }, el('h1', {}, el('small', {}, 'Touchez l\'objet'), parId.get(question.cible).nom), el('div', { class: 'dessin' }, image));
  }
  const { nom } = scene.objets.find(({ id }) => question.objets[id]);
  const image = dessiner(question, contexte, scene);
  image.setAttribute('aria-hidden', 'true');
  return el('div', { class: 'question scene avec-noms' },
    el('h1', {}, el('small', {}, `De quelle couleur ${nom.startsWith('les ') ? 'sont' : 'est'}`), `${nom} ?`),
    el('div', { class: 'dessin' }, image),
    el('div', { class: 'noms' }, ...question.choix.map((id) => el('button', { type: 'button', class: 'bouton nom', onclick: () => repondre(id) }, parId.get(id).nom))));
}

/** Quand on a touché un objet, la correction rappelle lequel portait chaque couleur. */
function corriger(question, resultat, contexte) {
  const { objets } = contexte.scenes.get(question.scene);
  const porteur = (id) => question.sens === 'nom' && objets.find((o) => question.objets[o.id] === id)?.nom;
  return corrigerUnChoix(question, resultat, contexte, porteur);
}

export const scene = { nom: 'Scènes', poser, corriger, resumer: resumerUnChoix };
