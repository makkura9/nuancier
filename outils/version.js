// Prépare une mise en ligne : inscrit le numéro de version, la liste des fichiers de l'appli et leurs empreintes.
// Lancement : node outils/version.js 0.3.0

import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile } from 'node:fs/promises';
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
  return ['index.html', 'manifest.webmanifest', ...listes.flat().sort()];
}

/** sw.js tel qu'il doit être pour cette version : son numéro, et l'empreinte de chaque fichier. */
export async function completerLeGardien(code, version) {
  const empreinte = async (f) => `sha256-${createHash('sha256').update(await readFile(new URL(f, RACINE))).digest('base64')}`;
  const lignes = await Promise.all((await fichiersDeLAppli()).map(async (f) => `  '${f}': '${await empreinte(f)}'`));
  return code
    .replace(/^const VERSION = .*$/m, `const VERSION = '${version}';`)
    .replace(/^const FICHIERS = \{[^}]*\};$/m, () => `const FICHIERS = {\n${lignes.join(',\n')}\n};`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const version = process.argv[2];
  if (!/^\d+\.\d+\.\d+$/.test(version ?? '')) throw new Error('Indiquez un numéro de version, par exemple 0.3.0');
  const maintenant = new Date();
  const date = [maintenant.getFullYear(), maintenant.getMonth() + 1, maintenant.getDate()].map((x) => String(x).padStart(2, '0')).join('-');
  await writeFile(new URL('js/version.js', RACINE), `// Écrit par outils/version.js. Ne pas modifier à la main.\nexport const VERSION = '${version}';\nexport const DATE = '${date}';\n`);
  const fichiers = await fichiersDeLAppli();
  await writeFile(new URL('version.json', RACINE), `${JSON.stringify({ version, date, fichiers }, null, 2)}\n`);
  // En dernier : les empreintes portent sur les fichiers définitifs, js/version.js compris.
  const gardien = new URL('sw.js', RACINE);
  await writeFile(gardien, await completerLeGardien(await readFile(gardien, 'utf8'), version));
  console.log(`Version ${version}, ${fichiers.length} fichiers.`);
}
