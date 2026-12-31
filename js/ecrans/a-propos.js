// À propos : ce que vaut ce catalogue, d'où il vient, et quelle version tourne.

import { barreDuHaut, boutonRetour, el } from '../interface.js';
import { DATE, VERSION } from '../version.js';

const lien = (texte, url) => el('a', { href: url, target: '_blank', rel: 'noopener' }, texte);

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
      el('p', {}, 'Le rendu varie d\'un appareil à l\'autre. ', el('a', { href: '#/conseil' }, 'Revoir les trois réglages conseillés')),

      el('h2', {}, 'Sources et licences'),
      el('ul', {},
        el('li', {}, lien('Wiktionnaire', 'https://fr.wiktionary.org/wiki/Th%C3%A9saurus:couleur/fran%C3%A7ais'), ' (CC BY-SA 4.0), par le paquet ', lien('recueil-de-couleur', 'https://github.com/meodai/noms-de-couleur'), ', © 2022 David Aerne, licence MIT'),
        el('li', {}, lien('The Many Languages, Many Colors Project', 'https://github.com/uwdata/color-naming-in-different-languages'), ', université de Washington (CC BY 4.0) : médianes calculées sur les réponses en français'),
        el('li', {}, lien('Enquête xkcd sur les couleurs', 'https://xkcd.com/color/rgb/'), ' (CC0)'),
        el('li', {}, lien('Liste de Marcel Délèze', 'https://www.deleze.name/marcel/photo/noms-couleurs/454-couleurs.php'), ', fils à broder DMC'),
        el('li', {}, lien('RAL', 'https://www.ral-farben.de/en/all-ral-colours'), ', ', lien('couleurs nommées du web', 'https://www.w3.org/TR/css-color-4/#named-colors'), ', ', lien('dictionnaire de Maerz et Paul', 'https://people.csail.mit.edu/jaffer/Color/M.htm'), ' et articles de Wikipédia (CC BY-SA 4.0)'),
        el('li', {}, 'Anecdotes : ', lien('Trésor de la langue française', 'https://www.cnrtl.fr/etymologie/'), ', ', lien('Dictionnaire de l\'Académie française', 'https://www.dictionnaire-academie.fr/'), ' et quelques musées. Les textes sont originaux, et chaque fiche donne la source du sien')),

      el('h2', {}, 'Vos données'),
      el('p', {}, 'Tout reste dans ce navigateur. Pas de compte, pas de serveur, pas de statistiques de visite. ', el('a', { href: '#/reglages' }, 'Garder une copie de ma progression')),
      el('p', { class: 'aide' }, `Version ${VERSION}, ${new Date(`${DATE}T12:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}`))
  };
}
