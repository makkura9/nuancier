// Point de départ : charge le catalogue et les dessins, puis affiche l'écran qui correspond à l'adresse.

import { aPropos } from './ecrans/a-propos.js';
import { accueil } from './ecrans/accueil.js';
import { comparaison } from './ecrans/comparaison.js';
import { confusions } from './ecrans/confusions.js';
import { conseil } from './ecrans/conseil.js';
import { fiche } from './ecrans/fiche.js';
import { jeuLibre } from './ecrans/jeu-libre.js';
import { mesReglages } from './ecrans/mes-reglages.js';
import { nuancier } from './ecrans/nuancier.js';
import { garderLesParties, partie, retrouver, seance } from './ecrans/partie.js';
import { progres } from './ecrans/progres.js';
import { surveillerLInstallation } from './installation.js';
import { el, icone } from './interface.js';
import { aChangeAilleurs, garder, lire } from './memoire.js';
import { surveillerLaVersion } from './mise-a-jour.js';
import { hexVersOklch } from './moteur/couleur.js';
import { creerGenerateur } from './moteur/questions.js';
import { numeroDuJour } from './moteur/revision.js';
import { reparer } from './moteur/sauvegarde.js';
import { lireLesScenes } from './moteur/scenes.js';
import { CATALOGUE, FOND } from './reglages.js';

const ECRANS = [
  [/^\/$/, accueil],
  [/^\/conseil$/, conseil],
  [/^\/jeu$/, jeuLibre],
  [/^\/partie$/, partie],
  [/^\/seance$/, seance],
  [/^\/progres$/, progres],
  [/^\/confusions$/, confusions],
  [/^\/reglages$/, mesReglages],
  [/^\/nuancier$/, nuancier],
  [/^\/famille\/([a-z-]+)$/, nuancier],
  [/^\/nuancier\/([a-z0-9-]+)$/, fiche],
  [/^\/comparer\/([a-z0-9-]+)(?:\/([a-z0-9-]+))?$/, comparaison],
  [/^\/a-propos$/, aPropos]
];

const ONGLETS = [
  ['/', 'Accueil', 'accueil'],
  ['/jeu', 'Jeu libre', 'jeu'],
  ['/nuancier', 'Nuancier', 'nuancier'],
  ['/progres', 'Progrès', 'progres']
];

// Couleur de la barre du navigateur, accordée au fond de l'écran : toujours un gris neutre.
const FONDS = { clair: '#f2f2f2', gris: FOND };

const zone = document.getElementById('ecran');
const barre = document.getElementById('onglets');
const couleurDuNavigateur = document.querySelector('meta[name="theme-color"]');

let contexte;
let adresseAffichee = null;
let jourAffiche = null;
let placeDansLeNuancier = 0;

const adresseDemandee = () => location.hash.slice(1) || '/';

function trouverEcran(adresse) {
  for (const [forme, fabriquer] of ECRANS) {
    const trouve = adresse.match(forme);
    if (trouve) return () => fabriquer(contexte, ...trouve.slice(1));
  }
  return null;
}

/**
 * Un écran rend { titre, contenu, ambiance, onglet }, ou { redirection } s'il n'a rien à montrer.
 * « gris » : l'écran sert à juger une couleur. Sans onglet, la barre du bas disparaît.
 */
function afficher() {
  const adresse = adresseDemandee();
  const premiereVisite = adresse === '/' && !lire('conseil-vu', false);
  const ecran = (premiereVisite ? () => conseil(contexte) : trouverEcran(adresse))?.() ?? { redirection: '/' };
  if (ecran.redirection) {
    remplacer(ecran.redirection);
    return;
  }
  const { titre = '', contenu, ambiance = 'clair', onglet = null, place = null } = ecran;
  if (adresseAffichee === '/nuancier') placeDansLeNuancier = window.scrollY;
  adresseAffichee = adresse;
  jourAffiche = contexte.aujourdhui();

  document.title = titre ? `${titre} · Nuancier` : 'Nuancier';
  document.body.dataset.ambiance = ambiance;
  couleurDuNavigateur.content = FONDS[ambiance];
  barre.hidden = onglet === null;
  document.body.toggleAttribute('data-onglets', onglet !== null);
  for (const lien of barre.children) {
    if (lien.dataset.onglet === onglet) lien.setAttribute('aria-current', 'page');
    else lien.removeAttribute('aria-current');
  }
  zone.replaceChildren(contenu);
  window.scrollTo(0, adresse === '/nuancier' ? placeDansLeNuancier : 0);
  place?.scrollIntoView();
  zone.focus({ preventScroll: true });
}

/** Change d'écran sans ajouter d'étape à l'historique. */
function remplacer(adresse) {
  history.replaceState(history.state, '', `#${adresse}`);
  afficher();
}

/** Un fichier de l'appli, ou une erreur : sans lui, elle ne peut pas démarrer. */
async function charger(chemin) {
  const reponse = await fetch(chemin);
  if (!reponse.ok) throw new Error(`${chemin} : réponse ${reponse.status}`);
  return reponse;
}

async function chargerLesDonnees() {
  const [nuances, scenes] = await Promise.all(['donnees/nuances.json', 'donnees/scenes.json'].map(async (f) => (await charger(f)).json()));
  const dessins = lireLesScenes(scenes, nuances);
  await Promise.all([...dessins.values()].map(async (s) => (s.dessin = await (await charger(`images/scenes/${s.id}.svg`)).text())));
  return { nuances, scenes: dessins };
}

function preparer({ nuances, scenes }) {
  const clarte = new Map(nuances.map((n) => [n.id, hexVersOklch(n.hex).l]));
  const contexte = {
    nuances,
    scenes,
    parId: new Map(nuances.map((n) => [n.id, n])),
    // Chaque famille, de la nuance la plus claire à la plus sombre
    familles: new Map(CATALOGUE.familles.map((f) => [f, nuances.filter((n) => n.famille === f).sort((a, b) => clarte.get(b.id) - clarte.get(a.id))])),
    generateur: creerGenerateur(nuances, Math.random, scenes),
    aujourdhui: () => numeroDuJour(),
    progression: null,
    partie: null, // la partie libre et la séance du jour, chacune gardée tant qu'elle n'est pas finie
    seance: null,
    recherche: '',
    sauver: () => garder('progression', contexte.progression),
    remplacerLaProgression(nouvelle) {
      contexte.progression = nouvelle;
      contexte.sauver();
      garder('seance', (contexte.seance = null));
    },
    aller: (adresse) => (adresse === adresseDemandee() ? afficher() : (location.hash = adresse)),
    remplacer,
    redessiner: afficher
  };
  relire(contexte);
  return contexte;
}

/** Relit ce que le navigateur a gardé, et n'en retient que ce qui a un sens. */
function relire(contexte) {
  contexte.progression = reparer(lire('progression'), contexte.nuances, contexte.aujourdhui(), contexte.generateur.peutOpposer);
  contexte.partie = retrouver(contexte, 'partie');
  contexte.seance = retrouver(contexte, 'seance');
}

async function demarrer() {
  try {
    contexte = preparer(await chargerLesDonnees());
  } catch (erreur) {
    console.error(erreur);
    zone.replaceChildren(
      el('div', { class: 'message' },
        el('h1', {}, 'Le catalogue ne répond pas'),
        el('p', {}, 'Vérifiez votre connexion, puis réessayez.'),
        el('button', { type: 'button', class: 'bouton', onclick: () => location.reload() }, 'Réessayer'))
    );
    return;
  }
  barre.replaceChildren(...ONGLETS.map(([adresse, nom, dessin]) => el('a', { href: `#${adresse}`, 'data-onglet': dessin }, icone(dessin), nom)));
  history.scrollRestoration = 'manual';
  window.addEventListener('hashchange', () => {
    // Repère qu'on est arrivé ici depuis un autre écran : le bouton Retour peut alors y revenir.
    if (!history.state?.interne) history.replaceState({ interne: true }, '');
    afficher();
  });
  // L'appli peut être ouverte deux fois, ou rester ouverte jusqu'au lendemain.
  const seRemettreAJour = () => {
    if (jourAffiche === contexte.aujourdhui() && !aChangeAilleurs(['progression', 'partie', 'seance'])) return;
    relire(contexte);
    afficher();
  };
  window.addEventListener('storage', seRemettreAJour);
  document.addEventListener('visibilitychange', () => (document.visibilityState === 'visible' ? seRemettreAJour() : garderLesParties(contexte)));
  afficher();
  surveillerLaVersion();
}

surveillerLInstallation(); // sans attendre le catalogue : le navigateur peut annoncer l'installation avant
demarrer();
