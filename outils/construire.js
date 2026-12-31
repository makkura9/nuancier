// Complète le catalogue et fabrique la planche de contrôle.
// Lancement : node outils/construire.js
//
// Dans donnees/nuances.json, on écrit à la main : nom, autresNoms, hex, famille, palier, repere,
// anecdote, et le statut « arbitré » quand une valeur a été tranchée.
// Cet outil calcule le reste : statut, ecartSources, sources et voisines.

import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { ecart } from '../js/moteur/couleur.js';
import { ECARTS, SOURCES } from '../js/reglages.js';

const CATALOGUE = new URL('../donnees/nuances.json', import.meta.url);
const CANDIDATS = new URL('./candidats.json', import.meta.url);
const MODELE = new URL('./planche-modele.html', import.meta.url);
const PLANCHE = new URL('./planche.html', import.meta.url);

// Les trois verts que l'utilisateur veut distinguer : toujours en tête de la planche.
const EN_TETE = ['vert-olive', 'vert-canard', 'vert-foret'];
const ORDRE_STATUTS = ['à arbitrer', 'source unique', 'confirmé', 'arbitré'];

const arrondi = (x) => Math.round(x * 10) / 10;

/**
 * Les autres sources d'une nuance et leur écart à la valeur retenue, de la plus proche à la plus éloignée.
 * Les photos de l'EPFL sont affichées sur la planche, mais ne comptent pas : elles se trompent trop souvent.
 */
export function comparerSources(hex, { valeurs, retenue }) {
  const wiktionnaire = valeurs.find((v) => v.source === 'wiktionnaire');
  return valeurs
    .filter((v) => v.source !== retenue && v.source !== 'photos')
    // Même code au Wiktionnaire et sur le web : l'un a repris l'autre, ils ne comptent qu'une fois.
    .filter((v) => !(v.source === 'web' && wiktionnaire?.hex === v.hex))
    .map((v) => ({ source: v.source, url: v.url, ecart: ecart(hex, v.hex) }))
    .sort((a, b) => a.ecart - b.ecart);
}

/**
 * confirmé : une source indépendante au moins est d'accord, et les contradictions franches
 * ne sont pas plus nombreuses que les accords. Sinon : à arbitrer.
 */
export function statutDe(autres, { sensDiscutable = false }) {
  if (autres.length === 0) return 'source unique';
  const accords = autres.filter((a) => a.ecart < SOURCES.accord).length;
  const contradictions = autres.filter((a) => a.ecart >= SOURCES.desaccordFranc).length;
  return accords >= 1 && contradictions <= accords && !sensDiscutable ? 'confirmé' : 'à arbitrer';
}

/** Remplit les champs calculés de toutes les nuances. */
export function completer(nuances, candidats) {
  return nuances.map((nuance) => {
    const fiche = candidats.nuances[nuance.id];
    const retenue = fiche?.valeurs.find((v) => v.source === fiche.retenue);
    if (!retenue) throw new Error(`${nuance.id} : aucune source retenue dans candidats.json`);
    if (retenue.hex !== nuance.hex) {
      throw new Error(`${nuance.id} : ${nuance.hex} au catalogue, ${retenue.hex} dans candidats.json`);
    }
    const autres = comparerSources(nuance.hex, fiche);
    const appuis = autres.filter((a) => a.ecart < SOURCES.accord);
    return {
      ...nuance,
      statut: nuance.statut === 'arbitré' ? 'arbitré' : statutDe(autres, fiche),
      ecartSources: autres.length > 0 ? arrondi(autres[0].ecart) : null,
      sources: [...new Set([retenue.url, ...appuis.map((a) => a.url)])],
      voisines: nuances
        .filter((n) => n.id !== nuance.id && ecart(n.hex, nuance.hex) < ECARTS.voisines)
        .map((n) => n.id)
    };
  });
}

/** Rassemble ce que la planche affiche, dans l'ordre où elle l'affiche. */
export function donneesPlanche(nuances, candidats) {
  const rang = (n) => (EN_TETE.includes(n.id) ? EN_TETE.indexOf(n.id) - 10 : ORDRE_STATUTS.indexOf(n.statut));
  const fiches = nuances
    .map((nuance) => {
      const { valeurs, retenue, raison = '' } = candidats.nuances[nuance.id];
      const proche = nuances
        .filter((n) => n.id !== nuance.id)
        .map((n) => ({ nom: n.nom, hex: n.hex, ecart: ecart(n.hex, nuance.hex) }))
        .reduce((a, b) => (b.ecart < a.ecart ? b : a));
      return {
        id: nuance.id,
        nom: nuance.nom,
        autresNoms: nuance.autresNoms,
        hex: nuance.hex,
        famille: nuance.famille,
        palier: nuance.palier,
        statut: nuance.statut,
        repere: nuance.repere,
        enTete: EN_TETE.includes(nuance.id),
        raison,
        retenue,
        proche: { ...proche, ecart: arrondi(proche.ecart) },
        valeurs: valeurs
          .map((v) => ({ ...v, ecart: arrondi(ecart(v.hex, nuance.hex)) }))
          .sort((a, b) => (b.source === retenue) - (a.source === retenue) || a.ecart - b.ecart)
      };
    })
    .sort((a, b) => rang(a) - rang(b) || a.palier - b.palier);
  return { sources: candidats.sources, fiches };
}

async function construire() {
  const lire = async (url) => JSON.parse(await readFile(url, 'utf8'));
  const [brut, candidats, modele] = await Promise.all([lire(CATALOGUE), lire(CANDIDATS), readFile(MODELE, 'utf8')]);
  const nuances = completer(brut, candidats);
  // « < » est codé pour qu'aucun texte ne puisse fermer la balise <script> qui contient les données.
  const donnees = JSON.stringify(donneesPlanche(nuances, candidats)).replaceAll('<', '\\u003c');
  await Promise.all([
    writeFile(CATALOGUE, `${JSON.stringify(nuances, null, 2)}\n`),
    writeFile(PLANCHE, modele.replace('__DONNEES__', () => donnees))
  ]);

  const compte = Object.fromEntries(ORDRE_STATUTS.map((s) => [s, nuances.filter((n) => n.statut === s).length]));
  console.log(`${nuances.length} nuances.`, compte);
  console.log('Voisines :', nuances.flatMap((n) => n.voisines.filter((v) => n.id < v).map((v) => `${n.id} / ${v}`)).join(', ') || 'aucune');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await construire();
