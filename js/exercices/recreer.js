// Recréer la couleur : un nom, et trois curseurs qui partent d'un gris.

import { el, faceAFace, sansElan } from '../interface.js';
import { tslVersHex } from '../moteur/couleur.js';
import { decrireEssai } from '../moteur/explication.js';
import { RECREER } from '../reglages.js';

// La saturation d'abord : tant qu'elle est nulle, la teinte ne se voit pas.
const CURSEURS = [
  { cle: 'saturation', nom: 'Saturation', maximum: 100, bouts: ['grise', 'vive'] },
  { cle: 'teinte', nom: 'Teinte', maximum: 360, mots: RECREER.teintes },
  { cle: 'luminosite', nom: 'Luminosité', maximum: 100, bouts: ['sombre', 'claire'] }
];

/** Un curseur suit le doigt dès qu'il touche sa zone, mots compris : pas besoin de viser le bouton rond. */
function curseur({ cle, nom, maximum, bouts, mots }, valeurs, changer) {
  const prendre = () => {
    valeurs[cle] = Number(entree.value);
    changer();
  };
  const entree = el('input', { type: 'range', min: '0', max: String(maximum), value: String(valeurs[cle]), 'aria-label': bouts ? `${nom}, de ${bouts[0]} à ${bouts[1]}` : nom, oninput: prendre });

  let pointeur = null;
  const suivre = (e) => {
    // Le bouton rond est aussi large que l'entrée est haute : son centre ne va pas jusqu'aux bords.
    const { left, width, height } = entree.getBoundingClientRect();
    entree.value = String((maximum * (e.clientX - left - height / 2)) / (width - height));
    prendre();
  };
  const zone = el('div', {
    class: `curseur ${cle}`,
    ontouchstart: sansElan,
    onpointerdown: (e) => {
      if (e.button !== 0 || pointeur !== null) return;
      pointeur = e.pointerId;
      zone.setPointerCapture(pointeur);
      suivre(e);
    },
    onpointermove: (e) => e.pointerId === pointeur && suivre(e),
    onpointerup: (e) => e.pointerType === 'mouse' && entree.focus({ preventScroll: true }), // puis les flèches du clavier
    onlostpointercapture: () => (pointeur = null)
  },
    el('div', { class: 'curseur-noms' }, el('span', {}, bouts?.[0]), el('strong', {}, nom), el('span', {}, bouts?.[1])),
    mots && el('div', { class: 'curseur-mots' },
      el('span', { class: 'conseil-teinte' }, 'Sur un gris, la teinte ne se voit pas.'),
      el('div', { class: 'mots', 'aria-hidden': 'true' }, ...Object.entries(mots).map(([mot, degres]) => el('span', { style: `--place: ${degres / maximum}` }, mot)))),
    entree);
  return zone;
}

function poser(question, { parId, partie }, repondre) {
  const cible = parId.get(question.cible);
  const valeurs = (partie.brouillon ??= { ...question.depart });
  const essai = el('div', { class: 'aplat' });
  const peindre = () => {
    essai.style.backgroundColor = tslVersHex(valeurs);
    contenu.toggleAttribute('data-gris', valeurs.saturation === 0);
  };
  const contenu = el('div', { class: 'question recreer' },
    el('h1', {}, el('small', {}, 'Recréez'), cible.nom),
    question.cibleVisible
      ? el('div', { class: 'essai a-cote' }, el('span', {}, 'le modèle'), el('span', {}, 'votre couleur'), el('div', { class: 'aplat', fond: cible.hex }), essai)
      : el('div', { class: 'essai' }, essai),
    el('div', { class: 'curseurs' }, ...CURSEURS.map((c) => curseur(c, valeurs, peindre))),
    el('div', { class: 'pied' }, el('button', { type: 'button', class: 'bouton', onclick: () => repondre(tslVersHex(valeurs)) }, 'Valider')));
  peindre();
  return contenu;
}

function corriger(question, { juste, reponse, score, comparee }, { parId }) {
  const cible = parId.get(question.cible);
  return {
    mot: juste ? 'Réussi' : 'Manqué',
    note: [score, 100],
    couleurs: faceAFace(cible, { nom: 'Votre essai', hex: reponse }, ['le modèle', comparee ? `on dirait ${parId.get(comparee).nom}` : '']),
    explication: decrireEssai(cible, reponse),
    repere: cible.repere
  };
}

function resumer({ question, reponse, score, comparee }, { parId }) {
  const cible = parId.get(question.cible);
  return {
    couleurs: [cible.hex, reponse],
    nom: cible.nom,
    note: `${score} sur 100`,
    adresse: `/nuancier/${cible.id}`,
    erreur: {
      couleurs: [cible.hex, reponse],
      detail: `votre essai : ${score} sur 100`,
      adresse: comparee ? `/comparer/${cible.id}/${comparee}` : `/nuancier/${cible.id}`
    }
  };
}

export const recreer = { nom: 'Recréer', poser, corriger, resumer };
