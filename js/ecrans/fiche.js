// Fiche d'une nuance : son aplat, son repère, ses plus proches, et d'où vient sa valeur.

import { barreDuHaut, boutonRetour, el, icone, nombre } from '../interface.js';
import { ecart } from '../moteur/couleur.js';
import { nomDeFamille } from '../moteur/explication.js';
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
      el('p', { class: 'aide' }, [`Un ${nomDeFamille(nuance)}`, `palier ${nuance.palier}`, nuance.autresNoms.length ? `aussi : ${nuance.autresNoms.join(', ')}` : ''].filter(Boolean).join(' · ')),
      el('p', { class: 'repere' }, icone('repere'), el('span', {}, nuance.repere)),

      el('h2', {}, 'À ne pas confondre avec'),
      el('ul', { class: 'proches' },
        ...plusProches(contexte.nuances, nuance).slice(0, PROCHES).map((p) =>
          el('li', {}, el('a', { href: `#/comparer/${nuance.id}/${p.nuance.id}` },
            el('span', { class: 'duo' }, el('span', { class: 'aplat', fond: nuance.hex }), el('span', { class: 'aplat', fond: p.nuance.hex })),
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
