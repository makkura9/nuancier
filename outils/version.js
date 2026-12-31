// Prépare une mise en ligne : inscrit le numéro de version et la liste des fichiers de l'appli.
// Lancement : node outils/version.js 0.3.0

import { readdir, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const RACINE = new URL('../', import.meta.url);
const DOSSIERS = ['css', 'donnees', 'images', 'js'];

/** Tout ce que le navigateur charge, index.html compris. */
export async function fichiersDeLAppli() {
  const listes = await Promise.all(
    DOSSIERS.map(async (dossier) => {
      const contenu = await readdir(new URL(`${dossier}/`, RACINE), { recursive: true, withFileTypes: true });
      const base = decodeURIComponent(new URL(`${dossier}/`, RACINE).pathname);
      return contenu
        .filter((f) => f.isFile())
        .map((f) => `${dossier}/${decodeURIComponent(pathToFileURL(`${f.parentPath}/${f.name}`).pathname).slice(base.length)}`);
    })
  );
  return ['index.html', ...listes.flat().sort()];
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const version = process.argv[2];
  if (!/^\d+\.\d+\.\d+$/.test(version ?? '')) throw new Error('Indiquez un numéro de version, par exemple 0.3.0');
  const maintenant = new Date();
  const date = [maintenant.getFullYear(), maintenant.getMonth() + 1, maintenant.getDate()].map((x) => String(x).padStart(2, '0')).join('-');
  await writeFile(new URL('js/version.js', RACINE), `// Écrit par outils/version.js. Ne pas modifier à la main.\nexport const VERSION = '${version}';\nexport const DATE = '${date}';\n`);
  const fichiers = await fichiersDeLAppli();
  await writeFile(new URL('version.json', RACINE), `${JSON.stringify({ version, date, fichiers }, null, 2)}\n`);
  console.log(`Version ${version}, ${fichiers.length} fichiers.`);
}
