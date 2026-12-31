// Fiche d'une nuance : son aplat, son repère, ses plus proches, et d'où vient sa valeur.

import { bandeau, barreDuHaut, boutonRetour, el, icone, nombre } from '../interface.js';
import { ecart } from '../moteur/couleur.js';
import { nomDeFamille } from '../moteur/explication.js';
import { estAcquise } from '../moteur/jeu.js';
import { attente } from '../moteur/revision.js';
import { nomDeLaSource } from '../sources.js';

const PROCHES = 3;

export const plusProches = (nuances, nuance) =>
  nuances
    .filter((n) => n.id !== nuance.id)
    .map((n) => ({ nuance: n, ecart: ecart(n.hex, nuance.hex) }))
    .sort((a, b) => a.ecart - b.ecart);

const STATUTS = {
  confirmé: 'Plusieurs sources indépendantes s\'accordent sur cette valeur.',
  arbitré: 'Les sources se contredisent : vous avez tranché.',
  'source unique': 'Une seule source donne cette valeur.'
};

/** Où en est le joueur avec cette nuance ? */
function apprentissage({ progression, aujourdhui }, nuance) {
  const etat = progression.nuances[nuance.id];
  if (!etat) return 'Pas encore découverte en séance';
  const jours = attente(etat, aujourdhui());
  const quand = jours === null ? 'révisions terminées' : jours === 0 ? 'à revoir aujourd\'hui' : jours === 1 ? 'à revoir demain' : `à revoir dans ${jours} jours`;
  return `${estAcquise(progression, nuance) ? 'Acquise' : 'En cours'}, ${quand}`;
}

export function fiche(contexte, id) {
  const nuance = contexte.parId.get(id);
  if (!nuance) return { redirection: '/nuancier' };
  const soeurs = contexte.familles.get(nuance.famille);
  const rang = soeurs.indexOf(nuance);
  const voisin = (n, dessin, sens) =>
    n ? el('a', { class: `passer ${sens}`, href: `#/nuancier/${n.id}` }, icone(dessin), el('span', {}, n.nom)) : el('span');

  return {
    titre: nuance.nom,
    ambiance: 'gris',
    onglet: 'nuancier',
    contenu: el('article', { class: 'page fiche' },
      barreDuHaut(boutonRetour(contexte, '/nuancier')),
      el('div', { class: 'aplat grand-aplat', fond: nuance.hex }),
      el('h1', {}, nuance.nom),
      el('p', { class: 'aide' },
        el('span', {}, [`Un ${nomDeFamille(nuance)}`, `palier ${nuance.palier}`, nuance.autresNoms.length ? `aussi : ${nuance.autresNoms.join(', ')}` : ''].filter(Boolean).join(' · ')),
        el('span', {}, apprentissage(contexte, nuance))),
      el('p', { class: 'repere' }, icone('repere'), el('span', {}, nuance.repere)),

      el('h2', {}, 'À ne pas confondre avec'),
      el('ul', { class: 'proches' },
        ...plusProches(contexte.nuances, nuance).slice(0, PROCHES).map((p) =>
          el('li', {}, el('a', { href: `#/comparer/${nuance.id}/${p.nuance.id}` },
            bandeau([nuance.hex, p.nuance.hex]),
            el('strong', {}, p.nuance.nom),
            el('small', {}, `écart ${nombre(p.ecart)}`))))),
      el('a', { class: 'bouton discret', href: `#/comparer/${nuance.id}` }, icone('comparer'), 'Comparer avec une autre'),

      el('h2', {}, 'D\'où vient cette couleur ?'),
      el('p', { class: 'code' }, nuance.hex),
      el('p', {}, STATUTS[nuance.statut] ?? ''),
      el('ul', { class: 'liens' }, ...nuance.sources.map((url) => el('li', {}, el('a', { href: url, target: '_blank', rel: 'noopener' }, nomDeLaSource(url))))),

      el('nav', { class: 'passages', 'aria-label': `Autres ${nuance.famille}` }, voisin(soeurs[rang - 1], 'retour', 'avant'), voisin(soeurs[rang + 1], 'suite', 'apres')))
  };
}
