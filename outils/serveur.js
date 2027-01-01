// Petit serveur pour essayer l'appli sur ce PC. Lancement : node outils/serveur.js
//
// Un navigateur refuse de lire le catalogue quand on ouvre index.html d'un double-clic : il faut une adresse http.
// L'appli est servie dans /nuancier/, comme sur GitHub Pages, et seulement pour ce PC.
//
// D'ordinaire, sw.js n'est pas servi : le navigateur garderait l'appli, et vos modifications ne se verraient pas.
// Pour essayer le mode avion : PORT=8090 node outils/serveur.js avion. Un autre port, donc une autre mémoire.

import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = normalize(fileURLToPath(new URL('..', import.meta.url)));
const DOSSIER = '/nuancier/';
const PORT = Number(process.env.PORT) || 8080;
const MODE_AVION = process.argv.includes('avion');
const TYPES = {
  '.css': 'text/css',
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.md': 'text/plain',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json'
};

const serveur = createServer(async (requete, reponse) => {
  const { pathname } = new URL(requete.url, 'http://localhost');
  if (pathname === '/' || `${pathname}/` === DOSSIER) {
    reponse.writeHead(302, { Location: DOSSIER }).end();
    return;
  }
  try {
    if (!pathname.startsWith(DOSSIER)) throw new Error('hors du dossier');
    const chemin = decodeURIComponent(pathname.slice(DOSSIER.length)) || 'index.html';
    const fichier = join(RACINE, chemin);
    if (chemin === 'sw.js' && !MODE_AVION) throw new Error('réservé au mode avion');
    // Rien en dehors du projet, ni les dossiers cachés comme .git
    if (!fichier.startsWith(RACINE) || chemin.split(/[\\/]/).some((x) => x.startsWith('.'))) throw new Error('interdit');
    const contenu = await readFile(fichier);
    const type = TYPES[extname(fichier).toLowerCase()] ?? 'application/octet-stream';
    reponse.writeHead(200, { 'Content-Type': `${type}; charset=utf-8`, 'Cache-Control': 'no-store' }).end(contenu);
  } catch {
    reponse.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Introuvable');
  }
});

serveur.listen(PORT, 'localhost', () => console.log(`Nuancier : http://localhost:${PORT}${DOSSIER}  (dossier ${RACINE.split(sep).at(-2)})`));
