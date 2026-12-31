// Réglages : tout débloquer, et garder une copie de sa progression.

import { barreDuHaut, boutonRetour, compter, el, icone } from '../interface.js';
import { garder, lire, memoireRefusee } from '../memoire.js';
import { exporter, importer, nomDuFichier } from '../moteur/sauvegarde.js';

const enClair = (date) => date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
const decrire = ({ nuances, points }) => `${compter(Object.keys(nuances).length, 'nuance découverte', 'nuances découvertes')} et ${compter(points, 'point')}`;

/**
 * Sur téléphone, le menu de partage permet de choisir où ranger le fichier. Ailleurs, un téléchargement ordinaire.
 * Rend false si le joueur a refermé le menu de partage.
 */
async function donner(fichier) {
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [fichier] })) {
    try {
      await navigator.share({ files: [fichier] });
      return true;
    } catch (erreur) {
      if (erreur.name === 'AbortError') return false;
      // Chrome sur Android dit pouvoir partager ce fichier, puis refuse : on le télécharge.
    }
  }
  const adresse = URL.createObjectURL(fichier);
  el('a', { href: adresse, download: fichier.name }).click();
  setTimeout(() => URL.revokeObjectURL(adresse), 60_000);
  return true;
}

export function mesReglages(contexte) {
  const message = el('div', { class: 'annonce', role: 'status' });
  const dire = (...contenu) => message.replaceChildren(...contenu.filter(Boolean));

  const sortir = async () => {
    const maintenant = new Date();
    const fichier = new File([exporter(contexte.progression, maintenant)], nomDuFichier(maintenant), { type: 'application/json' });
    const donne = await donner(fichier);
    dire(donne && el('p', {}, `Votre copie s'appelle ${fichier.name}. Elle sert à retrouver votre progression, ici ou sur un autre appareil.`));
  };

  const entrer = async (e) => {
    const [fichier] = e.target.files;
    e.target.value = ''; // pour pouvoir choisir deux fois le même
    if (!fichier) return;
    try {
      const { progression, exporteLe } = importer(await fichier.text(), contexte.nuances, contexte.aujourdhui(), contexte.generateur.peutOpposer);
      const remplacer = () => {
        contexte.remplacerLaProgression(progression);
        dire(el('p', {}, `Progression importée : ${decrire(progression)}.`));
      };
      dire(
        el('p', {}, `Ce fichier${exporteLe ? ` du ${enClair(exporteLe)}` : ''} contient ${decrire(progression)}. Il remplacera votre progression actuelle : ${decrire(contexte.progression)}.`),
        el('button', { type: 'button', class: 'bouton', onclick: remplacer }, 'Remplacer'),
        el('button', { type: 'button', class: 'bouton discret', onclick: () => dire() }, 'Annuler'));
    } catch (erreur) {
      dire(el('p', {}, erreur.message));
    }
  };

  return {
    titre: 'Réglages',
    contenu: el('div', { class: 'page mes-reglages' },
      barreDuHaut(boutonRetour(contexte, '/')),
      el('h1', {}, 'Réglages'),
      el('label', { class: 'bascule' },
        el('span', {}, el('strong', {}, 'Tout débloquer'), el('small', {}, 'Le jeu libre propose les six paliers. La séance du jour garde son rythme.')),
        el('input', { type: 'checkbox', role: 'switch', checked: lire('tout-debloquer', false) === true, onchange: (e) => garder('tout-debloquer', e.target.checked) })),
      el('div', { class: 'lignes' },
        el('a', { href: '#/conseil' }, icone('info'), el('span', {}, 'Conseils d\'affichage', el('small', {}, 'pour des couleurs justes')), icone('suite'))),

      el('h2', {}, 'Ma progression'),
      el('p', {}, memoireRefusee()
        ? 'Attention : ce navigateur refuse de la garder. Exportez-la avant de fermer la page, ou autorisez les données des sites dans ses réglages.'
        : 'Elle ne vit que dans ce navigateur, qui peut l\'effacer après une longue absence. Gardez-en une copie de temps en temps.'),
      el('div', { class: 'actions' },
        el('button', { type: 'button', class: 'bouton', onclick: sortir }, 'Exporter'),
        el('label', { class: 'bouton discret' }, 'Importer', el('input', { type: 'file', class: 'hors-champ', accept: '.json,application/json', onchange: entrer }))),
      message)
  };
}
