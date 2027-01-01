// Une page réduite au strict nécessaire : de quoi faire tourner l'appli entière sans navigateur.
// Elle ne dessine rien et ne connaît pas les gestes : l'affichage et le doigt s'essaient dans un vrai navigateur.

import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { hexVersTsl } from '../js/moteur/couleur.js';
import { lireLesScenes } from '../js/moteur/scenes.js';

const lire = (chemin) => readFile(new URL(`../${chemin}`, import.meta.url), 'utf8');
export const nuances = JSON.parse(await lire('donnees/nuances.json'));
export const parId = new Map(nuances.map((n) => [n.id, n]));
export const scenes = lireLesScenes(JSON.parse(await lire('donnees/scenes.json')), nuances);
for (const s of scenes.values()) s.dessin = await lire(`images/scenes/${s.id}.svg`);

export class Element {
  constructor(balise) {
    Object.assign(this, { balise, attributs: {}, enfants: [], ecouteurs: {}, dataset: {}, style: { setProperty() {} }, classList: { toggle() {} } });
  }
  get value() { return this.attributs.value; }
  set value(valeur) { this.attributs.value = String(valeur); }
  get children() { return this.enfants; }
  setAttribute(cle, valeur) {
    this.attributs[cle] = String(valeur);
    if (cle.startsWith('data-')) this.dataset[cle.slice(5)] = String(valeur);
  }
  removeAttribute(cle) { delete this.attributs[cle]; }
  toggleAttribute(cle, mis) { mis ? (this.attributs[cle] = '') : delete this.attributs[cle]; }
  addEventListener(type, f) { this.ecouteurs[type] = f; }
  append(...enfants) { for (const e of enfants) this.enfants.push(adopter(e, this)); }
  prepend(enfant) { this.enfants.unshift(adopter(enfant, this)); }
  replaceChildren(...enfants) { this.enfants = enfants; }
  focus() {}
  scrollIntoView() {}
  click() { this.ecouteurs.click?.({ detail: 0, target: this }); }
  /** « .zone » ou « [data-objet="tente"] » : rien de plus. */
  querySelectorAll(choix) {
    const [, classe, cle, valeur] = choix.match(/^(?:\.([\w-]+)|\[([\w-]+)="([^"]+)"\])$/);
    return tous(this).filter((e) => e !== this && (classe ? e.attributs.class?.split(' ').includes(classe) : e.attributs[cle] === valeur));
  }
  querySelector(choix) { return this.querySelectorAll(choix)[0] ?? null; }
}

/** Comme dans un vrai document, un élément n'a qu'un parent : le placer ailleurs l'enlève d'où il était. */
function adopter(enfant, parent) {
  if (!(enfant instanceof Element)) return enfant;
  if (enfant.parentNode) enfant.parentNode.enfants = enfant.parentNode.enfants.filter((e) => e !== enfant);
  enfant.parentNode = parent;
  return enfant;
}

/** Lit un dessin SVG : des balises bien fermées et des attributs entre guillemets, comme dans images/scenes/. */
class LecteurDeDessin {
  parseFromString(source) {
    const racine = new Element('document');
    const ouverts = [racine];
    for (const [, fin, balise, attributs, vide] of source.replace(/<!--.*?-->/gs, '').matchAll(/<(\/?)([a-z]+)([^>]*?)(\/?)>/g)) {
      if (fin) {
        assert.equal(ouverts.pop().balise, balise, 'balise mal fermée');
        continue;
      }
      const e = new Element(balise);
      for (const [, cle, valeur] of attributs.matchAll(/([\w:-]+)="([^"]*)"/g)) e.setAttribute(cle, valeur);
      ouverts.at(-1).append(e);
      if (!vide) ouverts.push(e);
    }
    assert.deepEqual(ouverts, [racine], 'balise jamais fermée');
    return { documentElement: racine.enfants[0] };
  }
}

// --- Le navigateur --------------------------------------------------------------------------------------------------

export const stockage = new Map();
const poser = (nom, value) => Object.defineProperty(globalThis, nom, { value, configurable: true, writable: true });
poser('localStorage', { getItem: (cle) => stockage.get(cle) ?? null, setItem: (cle, valeur) => stockage.set(cle, String(valeur)) });

/** Une page neuve, comme après un rechargement. Seul le stockage traverse. */
export function nouvellePage(adresse = '#/') {
  const ecouteurs = {};
  const ecouter = (type, f) => (ecouteurs[type] ??= []).push(f);
  const zones = { ecran: new Element('main'), onglets: new Element('nav') };
  const page = { ...zones, prevenir: (type, details) => ecouteurs[type]?.forEach((f) => f({ type, ...details })) };
  let ici = adresse;
  poser('document', {
    title: '',
    visibilityState: 'visible',
    body: new Element('body'),
    createElement: (balise) => new Element(balise),
    createElementNS: (_, balise) => new Element(balise),
    getElementById: (id) => zones[id],
    querySelector: (choix) => (choix.startsWith('meta') ? { content: '' } : document.body.querySelector(choix)),
    addEventListener: ecouter
  });
  poser('window', { scrollY: 0, scrollTo() {}, addEventListener: ecouter });
  poser('location', {
    get hash() { return ici; },
    set hash(valeur) {
      ici = `#${valeur.replace(/^#/, '')}`;
      page.prevenir('hashchange');
    },
    reload() {}
  });
  poser('history', { state: null, replaceState(etat, _, adresse) { this.state = etat; if (adresse) ici = adresse; } });
  poser('matchMedia', () => ({ matches: false }));
  poser('DOMParser', LecteurDeDessin);
  // Les fichiers de l'appli répondent, version.json non : comme hors ligne
  poser('fetch', async (chemin) => {
    if (chemin.startsWith('version.json')) return { ok: false, status: 404 };
    const contenu = await lire(chemin);
    return { ok: true, text: async () => contenu, json: async () => JSON.parse(contenu) };
  });
  return page;
}

let lancements = 0;
/** Lance la vraie appli dans une page neuve. */
export async function lancerLAppli(adresse) {
  const page = nouvellePage(adresse);
  await import(`../js/app.js?lancement=${++lancements}`);
  const attente = performance.now();
  while (page.ecran.enfants.length === 0) {
    assert.ok(performance.now() - attente < 10_000, 'l\'appli n\'a pas démarré');
    await new Promise((suite) => setImmediate(suite));
  }
  return page;
}

nouvellePage();

// --- Lire l'écran et y toucher ----------------------------------------------------------------------------------------

export const tous = (e) => (e instanceof Element ? [e, ...e.enfants.flatMap(tous)] : []);
export const texte = (e) => (e instanceof Element ? e.enfants.map(texte).join(' ') : String(e)).replace(/\s+/g, ' ').trim();
export const deClasse = (e, classe) => tous(e).filter((x) => x.attributs.class?.split(' ').includes(classe));
export const cliquer = (e) => e.ecouteurs.click({ detail: 0, target: e });
export const boutonDit = (e, mots) => tous(e).find((x) => x.balise === 'button' && mots.test(texte(x)));
export const lienDit = (e, mots) => tous(e).find((x) => x.balise === 'a' && mots.test(texte(x) + (x.attributs['aria-label'] ?? '')));

/** Hasard reproductible : les mêmes parties à chaque lancement. */
export function hasardDe(graine) {
  return () => (graine = (graine * 48271) % 2147483647) / 2147483647;
}

/** Répond sur l'écran affiché, juste ou faux selon le souhait. */
export function repondreSelon(ecran, question, juste) {
  if (question.exercice === 'recreer') {
    if (juste) {
      for (const [cle, valeur] of Object.entries(hexVersTsl(parId.get(question.cible).hex))) {
        const curseur = tous(deClasse(ecran, cle)[0]).find((x) => x.balise === 'input');
        curseur.value = Math.round(valeur);
        curseur.ecouteurs.input();
      }
    }
    cliquer(boutonDit(ecran, /^Valider$/));
  } else if (question.exercice === 'trier') {
    if (juste) {
      const bandes = deClasse(ecran, 'bande');
      for (const [i, id] of question.ordre.entries()) {
        const bande = bandes.find((b) => b.style.backgroundColor === parId.get(id).hex);
        while (Number(bande.dataset.rang) > i) bande.ecouteurs.keydown({ key: 'ArrowUp', preventDefault() {} });
      }
    }
    cliquer(boutonDit(ecran, /^Valider$/));
  } else {
    const id = question.choix.find((x) => (x === question.cible) === juste);
    if (question.exercice === 'scene' && question.sens === 'nom') {
      const [objet] = Object.entries(question.objets).find(([, nuance]) => nuance === id);
      cliquer(ecran.querySelector(`[data-objet="${objet}"]`));
      return;
    }
    const { nom } = parId.get(id);
    const hex = question.terrain?.[id] ?? parId.get(id).hex;
    cliquer(tous(ecran).find((x) => x.balise === 'button' && (texte(x) === texte(nom) || x.style.backgroundColor === hex)));
  }
}
