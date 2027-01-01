// Vérifie que l'appli en ligne est bien celle de ce dossier, fichier par fichier.
// Lancement, juste après l'envoi sur GitHub : node outils/en-ligne.js
//
// GitHub met en général moins d'une minute à publier : on attend la bonne version, deux minutes au plus.

import { readFile } from 'node:fs/promises';
import { setTimeout as pause } from 'node:timers/promises';
import { VERSION } from '../js/version.js';
import { fichiersDeLAppli } from './version.js';

const ADRESSE = 'https://makkura9.github.io/nuancier/';
const ATTENTE_MAXIMALE = 120_000;

async function lireEnLigne(chemin) {
  const reponse = await fetch(ADRESSE + chemin);
  if (!reponse.ok) throw new Error(`${chemin} : réponse ${reponse.status}`);
  return Buffer.from(await reponse.arrayBuffer());
}

const ici = (chemin) => readFile(new URL(`../${chemin}`, import.meta.url));
const versionEnLigne = async () => JSON.parse(await lireEnLigne('version.json')).version;

const debut = Date.now();
let enLigne = await versionEnLigne();
while (enLigne !== VERSION && Date.now() - debut < ATTENTE_MAXIMALE) {
  await pause(5000);
  enLigne = await versionEnLigne();
}

const fichiers = [...(await fichiersDeLAppli()), 'version.json', 'sw.js'];
const comparaisons = await Promise.all(
  fichiers.map(async (f) => {
    try {
      return (await ici(f)).equals(await lireEnLigne(f)) ? null : `${f} : différent`;
    } catch (erreur) {
      return erreur.message;
    }
  })
);
const ecarts = comparaisons.filter(Boolean);

console.log(`Version ici : ${VERSION}. Version en ligne : ${enLigne}.`);
console.log(ecarts.length ? ecarts.join('\n') : `Les ${fichiers.length} fichiers en ligne sont identiques.`);
process.exitCode = ecarts.length ? 1 : 0;
