// L'appli sans réseau, et le passage à une nouvelle version.
//
// D'ordinaire, sw.js garde l'appli dans l'appareil et prépare la suivante à part : on propose d'en changer quand elle est
// complète. Là où il ne peut pas servir (navigation privée, par exemple), on compare version.json à la version qui tourne.
// Dans les deux cas, une nouvelle version ne reste jamais bloquée derrière d'anciens fichiers.

import { el } from './interface.js';
import { VERSION } from './version.js';

let dire;
/** L'appli est-elle entière dans l'appareil ? Promesse tenue dès qu'on le sait : false si ce navigateur ne le permet pas. */
export const sansReseau = new Promise((suite) => (dire = suite));

/** Annonce une nouvelle version, une seule fois. « installer » doit finir par recharger la page. */
function proposer(installer) {
  if (document.querySelector('.nouvelle-version')) return;
  const accepter = (e) => {
    e.target.disabled = true;
    e.target.textContent = 'Un instant…';
    installer();
  };
  document.body.append(el('div', { class: 'nouvelle-version', role: 'status' }, el('span', {}, 'Une nouvelle version est prête.'), el('button', { type: 'button', onclick: accepter }, 'Mettre à jour')));
}

const recharger = () => location.reload();

/** Avec sw.js. Rend de quoi chercher une nouvelle version. */
async function garderLAppli() {
  const { serviceWorker } = navigator;
  if (serviceWorker.controller) dire(true); // cette page vient déjà de la réserve
  const inscription = await serviceWorker.register('sw.js');
  serviceWorker.ready.then(() => dire(true));

  const remplacer = () => {
    const nouvelle = inscription.waiting;
    if (!nouvelle) return recharger(); // elle a déjà pris la place
    nouvelle.addEventListener('statechange', () => nouvelle.state === 'activated' && recharger());
    nouvelle.postMessage('remplacer');
  };
  const suivre = (arrivante) =>
    arrivante?.addEventListener('statechange', () => {
      // La toute première installation ne remplace rien : pas d'annonce.
      if (arrivante.state === 'installed' && inscription.active) proposer(remplacer);
    });
  if (inscription.waiting) proposer(remplacer);
  suivre(inscription.installing);
  inscription.addEventListener('updatefound', () => suivre(inscription.installing));
  // La mise à jour a été acceptée ici, ou dans un autre onglet.
  serviceWorker.addEventListener('controllerchange', recharger);
  return () => inscription.update();
}

/** Sans sw.js. Le navigateur garde chaque fichier une dizaine de minutes : on les redemande tous avant de recharger. */
async function comparerLesVersions() {
  const reponse = await fetch('version.json', { cache: 'no-store' });
  if (!reponse.ok) throw new Error(`Réponse ${reponse.status}`);
  const { version, fichiers } = await reponse.json();
  if (version !== VERSION) proposer(() => Promise.allSettled(fichiers.map((f) => fetch(f, { cache: 'reload' }))).then(recharger));
}

export async function surveillerLaVersion() {
  let verifier;
  try {
    verifier = await garderLAppli();
  } catch {
    dire(false);
    verifier = comparerLesVersions;
    verifier().catch(() => {});
  }
  document.addEventListener('visibilitychange', () => {
    // Sans réseau, la recherche échoue : on garde la version présente.
    if (document.visibilityState === 'visible') verifier().catch(() => {});
  });
}
