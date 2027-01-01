// À propos : ce que vaut ce catalogue, d'où il vient, et quelle version tourne.

import { barreDuHaut, boutonRetour, el, icone, jourEnClair } from '../interface.js';
import { DATE, VERSION } from '../version.js';

const SOURCES = [
  ['Wiktionnaire', 'CC BY-SA 4.0', 'https://fr.wiktionary.org/wiki/Th%C3%A9saurus:couleur/fran%C3%A7ais'],
  ['recueil-de-couleur', 'le paquet qui réunit ces valeurs, © 2022 David Aerne, licence MIT', 'https://github.com/meodai/noms-de-couleur'],
  ['The Many Languages, Many Colors Project', 'université de Washington, CC BY 4.0 : médianes calculées sur les réponses en français', 'https://github.com/uwdata/color-naming-in-different-languages'],
  ['Enquête xkcd sur les couleurs', 'noms anglais équivalents, CC0', 'https://xkcd.com/color/rgb/'],
  ['Liste de Marcel Délèze', 'fils à broder DMC', 'https://www.deleze.name/marcel/photo/noms-couleurs/454-couleurs.php'],
  ['RAL', 'valeurs affichées par le site officiel', 'https://www.ral-farben.de/en/all-ral-colours'],
  ['Couleurs nommées du web', 'norme CSS Color 4 du W3C', 'https://www.w3.org/TR/css-color-4/#named-colors'],
  ['Dictionnaire de Maerz et Paul', '1930, version d\'Aubrey Jaffer', 'https://people.csail.mit.edu/jaffer/Color/M.htm'],
  ['Trésor de la langue française', 'la plupart des anecdotes', 'https://www.cnrtl.fr/etymologie/'],
  ['Dictionnaire de l\'Académie française', 'd\'autres anecdotes', 'https://www.dictionnaire-academie.fr/']
];

const REUTILISER = ['Réutiliser Nuancier', 'code sous licence MIT, catalogue sous licence CC BY-SA 4.0', 'https://github.com/makkura9/nuancier/blob/main/LICENCES.md'];

const ailleurs = ([nom, detail, url]) =>
  el('li', {}, el('a', { href: url, target: '_blank', rel: 'noopener' }, el('span', {}, nom, el('small', {}, detail)), icone('ailleurs')));

const ligne = (dessin, adresse, nom, detail) =>
  el('div', { class: 'lignes' }, el('a', { href: adresse }, icone(dessin), el('span', {}, nom, el('small', {}, detail)), icone('suite')));

export function aPropos(contexte) {
  const compte = (statut) => contexte.nuances.filter((n) => n.statut === statut).length;
  return {
    titre: 'À propos',
    contenu: el('article', { class: 'page texte' },
      barreDuHaut(boutonRetour(contexte, '/')),
      el('h1', {}, 'À propos'),
      el('h2', {}, 'Une convention, pas une vérité'),
      el('p', {}, 'Aucun organisme ne fixe la couleur exacte du « vert canard » ou du « bleu nuit ». Ce catalogue est une convention raisonnée : chaque valeur vient de sources comparées entre elles.'),
      el('p', {}, `Sur ${contexte.nuances.length} nuances, ${compte('confirmé')} sont confirmées par plusieurs sources indépendantes, ${compte('arbitré')} ont été tranchées parce que les sources se contredisaient, et ${compte('source unique')} n'ont qu'une source.`),
      el('p', {}, 'Dans la vie, un nom désigne une zone, pas un point précis. Une étiquette de magasin peut donc vous contredire sans avoir tort.'),

      el('h2', {}, 'Vos couleurs à l\'écran'),
      el('p', {}, 'Le rendu varie d\'un appareil à l\'autre.'),
      ligne('info', '#/conseil', 'Conseils d\'affichage', 'pour des couleurs justes'),

      el('h2', {}, 'Sources et licences'),
      el('ul', { class: 'lignes' }, ...SOURCES.map(ailleurs)),
      el('p', {}, 'S\'y ajoutent des articles de Wikipédia (CC BY-SA 4.0) et quelques musées. Chaque fiche cite les sources de sa couleur et de son anecdote. Les textes et les dessins sont originaux.'),
      el('ul', { class: 'lignes' }, ailleurs(REUTILISER)),

      el('h2', {}, 'Vos données'),
      el('p', {}, 'Tout reste dans cet appareil. Pas de compte, pas de serveur, pas de statistiques de visite.'),
      ligne('reglages', '#/reglages', 'Réglages', 'exporter ou importer ma progression'),
      el('p', { class: 'aide' }, `Version ${VERSION}, ${jourEnClair(new Date(`${DATE}T12:00`))}`))
  };
}
