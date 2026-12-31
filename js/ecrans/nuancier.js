// Nuancier : toutes les nuances, classées par famille, avec une recherche.

import { carte, el, enAdresse, icone, majuscule, pastilleDeFamille } from '../interface.js';
import { chercher } from '../moteur/recherche.js';

const grille = (nuances, adresseDe) => el('div', { class: 'grille' }, ...nuances.map((n) => carte(n, adresseDe(n))));

/**
 * La liste complète avec sa recherche. « adresseDe » dit où mène chaque nuance :
 * vers sa fiche, ou vers une comparaison quand on en choisit une deuxième.
 */
export function listeDesNuances(contexte, { adresseDe, sauf = null }) {
  const garde = (n) => n.id !== sauf;
  const sections = new Map(
    [...contexte.familles].map(([famille, nuances]) => [
      enAdresse(famille),
      el('section', { class: 'famille', id: `famille-${enAdresse(famille)}` }, el('h2', {}, majuscule(famille)), grille(nuances.filter(garde), adresseDe))
    ])
  );
  const parFamille = el('div', {}, ...sections.values());
  const resultats = el('div', { hidden: true });

  const sauts = el('nav', { class: 'sauts', 'aria-label': 'Familles' },
    ...[...contexte.familles.keys()].map((famille) =>
      el('button', { type: 'button', class: 'saut', onclick: () => sections.get(enAdresse(famille)).scrollIntoView({ behavior: 'smooth' }) },
        pastilleDeFamille(contexte, famille), majuscule(famille))));

  function actualiser() {
    const demande = champ.value;
    contexte.recherche = demande;
    const actif = demande.trim() !== '';
    parFamille.hidden = actif;
    sauts.hidden = actif;
    resultats.hidden = !actif;
    if (!actif) return;
    const trouvees = chercher(contexte.nuances, demande).filter(garde);
    resultats.replaceChildren(
      el('p', { class: 'aide', role: 'status' }, trouvees.length ? `${trouvees.length} nuance${trouvees.length > 1 ? 's' : ''}` : 'Aucune nuance ne porte ce nom. Essayez « kaki » ou « terre ».'),
      grille(trouvees, adresseDe));
  }

  const champ = el('input', { type: 'search', placeholder: 'Chercher une nuance', 'aria-label': 'Chercher une nuance', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'search', value: contexte.recherche, oninput: actualiser });
  // Sur téléphone, « Rechercher » referme le clavier pour laisser voir les résultats.
  const formulaire = el('form', { class: 'recherche', role: 'search', onsubmit: (e) => { e.preventDefault(); champ.blur(); } }, icone('loupe'), champ);
  actualiser();
  return { liste: [el('div', { class: 'outils' }, formulaire, sauts), parFamille, resultats], sections };
}

export function nuancier(contexte, famille = null) {
  if (famille) contexte.recherche = '';
  const { liste, sections } = listeDesNuances(contexte, { adresseDe: (n) => `/nuancier/${n.id}` });
  if (famille && !sections.has(famille)) return { redirection: '/nuancier' };
  return {
    titre: 'Toutes les nuances',
    ambiance: 'gris',
    onglet: 'nuancier',
    place: famille ? sections.get(famille) : null,
    contenu: el('div', { class: 'page large' }, el('h1', {}, 'Nuancier'), ...liste)
  };
}
