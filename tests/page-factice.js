// Une page réduite au strict nécessaire : de quoi faire tourner l'appli entière sans navigateur.
// Elle ne dessine rien et ne connaît pas les gestes : l'affichage et le doigt s'essaient dans un vrai navigateur.

import { readFile } from 'node:fs/promises';
import { hexVersTsl } from '../js/moteur/couleur.js';

export const nuances = JSON.parse(await readFile(new URL('../donnees/nuances.json', import.meta.url), 'utf8'));
export const parId = new Map(nuances.map((n) => [n.id, n]));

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
  append(...enfants) { this.enfants.push(...enfants); }
  replaceChildren(...enfants) { this.enfants = enfants; }
  focus() {}
  scrollIntoView() {}
  click() { this.ecouteurs.click?.({ detail: 0, target: this }); }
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
  const page = { ...zones, prevenir: (type) => ecouteurs[type]?.forEach((f) => f({ type })) };
  let ici = adresse;
  poser('document', {
    title: '',
    visibilityState: 'visible',
    body: new Element('body'),
    createElement: (balise) => new Element(balise),
    createElementNS: (_, balise) => new Element(balise),
    getElementById: (id) => zones[id],
    querySelector: (choix) => (choix.startsWith('meta') ? { content: '' } : null),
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
  // Le catalogue répond, version.json non : comme hors ligne
  poser('fetch', async (chemin) => (chemin === 'donnees/nuances.json' ? { ok: true, json: async () => structuredClone(nuances) } : { ok: false, status: 404 }));
  return page;
}

let lancements = 0;
/** Lance la vraie appli dans une page neuve. */
export async function lancerLAppli(adresse) {
  const page = nouvellePage(adresse);
  await import(`../js/app.js?lancement=${++lancements}`);
  while (page.ecran.enfants.length === 0) await new Promise((suite) => setImmediate(suite));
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
    const { nom, hex } = parId.get(id);
    cliquer(tous(ecran).find((x) => x.balise === 'button' && (texte(x) === texte(nom) || x.style.backgroundColor === hex)));
  }
}
