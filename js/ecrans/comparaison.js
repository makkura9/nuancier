// Comparaison libre : deux nuances côte à côte, et ce qui les distingue.

import { barreDuHaut, boutonRetour, carte, el, faceAFace, icone, nombre } from '../interface.js';
import { ecart } from '../moteur/couleur.js';
import { expliquer } from '../moteur/explication.js';
import { niveauDeLEcart } from '../moteur/questions.js';
import { plusProches } from './fiche.js';
import { listeDesNuances } from './nuancier.js';

const VERDICTS = { facile: 'Bien distinctes', moyen: 'Proches', difficile: 'Très proches' };

function choisirLaSeconde(contexte, premiere) {
  const adresseDe = (n) => `/comparer/${premiere.id}/${n.id}`;
  const { liste } = listeDesNuances(contexte, { adresseDe, sauf: premiere.id });
  return {
    titre: `Comparer ${premiere.nom}`,
    ambiance: 'gris',
    onglet: 'nuancier',
    contenu: el('div', { class: 'page large' },
      barreDuHaut(boutonRetour(contexte, `/nuancier/${premiere.id}`)),
      el('h1', { class: 'avec-aplat' }, el('span', { class: 'aplat', fond: premiere.hex }), `Comparer ${premiere.nom} avec…`),
      el('h2', {}, 'Ses plus proches'),
      el('div', { class: 'grille' }, ...plusProches(contexte.nuances, premiere).slice(0, 6).map((p) => carte(p.nuance, adresseDe(p.nuance)))),
      ...liste)
  };
}

export function comparaison(contexte, idA, idB) {
  const [a, b] = [contexte.parId.get(idA), contexte.parId.get(idB)];
  if (!a) return { redirection: '/nuancier' };
  if (!b || a === b) return idB ? { redirection: `/comparer/${idA}` } : choisirLaSeconde(contexte, a);
  const e = ecart(a.hex, b.hex);
  const niveau = niveauDeLEcart(e);
  return {
    titre: `${a.nom} et ${b.nom}`,
    ambiance: 'gris',
    onglet: 'nuancier',
    contenu: el('div', { class: 'page comparaison' },
      barreDuHaut(boutonRetour(contexte, `/nuancier/${idA}`)),
      el('h1', { class: 'hors-champ' }, `${a.nom} et ${b.nom}`),
      faceAFace(a, b, [a, b].map((n) => el('a', { href: `#/nuancier/${n.id}` }, 'Voir sa fiche'))),
      el('p', { class: 'explication' }, expliquer(a, b)),
      el('p', { class: 'aide' }, niveau ? `${VERDICTS[niveau]} (écart ${nombre(e)}).` : `Presque identiques (écart ${nombre(e)}) : l'appli ne les oppose jamais dans une question.`),
      el('div', { class: 'actions' },
        el('a', { class: 'bouton discret', href: `#/comparer/${idA}` }, icone('comparer'), `Comparer ${a.nom} avec une autre`)))
  };
}
