// L'appli sans réseau et sur l'écran d'accueil : ce que sw.js garde, sert et jette, le passage à une nouvelle version, le manifeste.
// Un vrai navigateur reste nécessaire pour vérifier qu'il joue bien le jeu : ici, il est remplacé par de faux objets.

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { createContext, runInContext } from 'node:vm';
import { VERSION } from '../js/version.js';
import { completerLeGardien, fichiersDeLAppli } from '../outils/version.js';
import { boutonDit, cliquer, deClasse, lancerLAppli, nouvellePage, stockage, texte } from './page-factice.js';

const DEPOT = new URL('../', import.meta.url);
const SITE = 'https://exemple.test/nuancier/';
const code = await readFile(new URL('sw.js', DEPOT), 'utf8');
const fichiers = await fichiersDeLAppli();
const contenus = new Map(await Promise.all(fichiers.map(async (f) => [SITE + f, await readFile(new URL(f, DEPOT))])));
const RESERVE = `nuancier-${VERSION}`;

// --- Le gardien : sw.js ------------------------------------------------------------------------------------------------

/** Fait tourner sw.js. « reseau » : ce que rend chaque adresse. « reserves » : ce que le navigateur a déjà en mémoire. */
function gardien(reseau, reserves = new Map()) {
  const ecouteurs = {};
  const fait = { remplacements: 0, demandes: [], attendus: 0 };
  const chercher = async ({ url }) => {
    fait.demandes.push(url);
    if (!reseau.has(url)) throw new TypeError(`Introuvable : ${url}`);
    return new Response(reseau.get(url));
  };
  const ouvrir = (nom) => {
    if (!reserves.has(nom)) reserves.set(nom, new Map());
    const reserve = reserves.get(nom);
    return {
      // Comme un navigateur : tout est vérifié avant de ranger quoi que ce soit.
      async addAll(requetes) {
        const recus = await Promise.all(requetes.map(async (r) => {
          const recu = Buffer.from(await (await chercher(r)).arrayBuffer());
          if (r.integrity !== `sha256-${createHash('sha256').update(recu).digest('base64')}`) throw new TypeError(`Empreinte inattendue : ${r.url}`);
          return [r.url, recu];
        }));
        for (const [url, recu] of recus) reserve.set(url, recu);
      },
      match: async (url) => (reserve.has(url) ? new Response(reserve.get(url)) : undefined)
    };
  };
  const self = { registration: { scope: SITE }, addEventListener: (type, f) => (ecouteurs[type] = f), skipWaiting: () => fait.remplacements++ };
  const caches = { open: async (nom) => ouvrir(nom), keys: async () => [...reserves.keys()], delete: async (nom) => reserves.delete(nom) };
  runInContext(code, createContext({ self, caches, fetch: chercher, Request, URL }));

  const vivre = async (type) => {
    let travail;
    ecouteurs[type]({ waitUntil: (promesse) => (travail = promesse) });
    await travail;
  };
  return {
    reserves,
    fait,
    installer: () => vivre('install'),
    activer: () => vivre('activate'),
    message: (data) => ecouteurs.message({ data }),
    /** Le texte servi, ou null si le gardien laisse le navigateur se débrouiller. */
    async demander(url, method = 'GET') {
      let reponse = null;
      const travaux = [];
      ecouteurs.fetch({ request: { url, method }, respondWith: (r) => (reponse = r), waitUntil: (travail) => travaux.push(travail) });
      const recu = reponse && Buffer.from(await (await reponse).arrayBuffer());
      fait.attendus += travaux.length;
      await Promise.all(travaux);
      return recu;
    }
  };
}

test('sw.js connaît le numéro de version, chaque fichier de l\'appli et son empreinte', async () => {
  assert.equal(await completerLeGardien(code, VERSION), code, `relancez node outils/version.js ${VERSION}`);
  assert.ok(!fichiers.includes('sw.js') && !fichiers.includes('version.json'), 'ces deux-là se lisent toujours en ligne');
});

test('une fois installée, l\'appli s\'ouvre sans réseau', async () => {
  const reseau = new Map(contenus);
  const g = gardien(reseau);
  await g.installer();
  await g.activer();
  assert.equal(g.reserves.get(RESERVE).size, fichiers.length);
  reseau.clear();
  g.fait.demandes.length = 0;
  for (const [url, contenu] of contenus) assert.ok(contenu.equals(await g.demander(url)), url);
  const page = contenus.get(`${SITE}index.html`);
  for (const adresse of ['', 'index.html', '?depuis=icone', '#/jeu', 'index.html?x#/nuancier/vert-olive']) assert.ok(page.equals(await g.demander(SITE + adresse)), adresse);
  assert.deepEqual(g.fait.demandes, [], 'rien n\'est demandé au réseau');
});

test('un fichier manquant ou inattendu, et rien n\'est gardé : jamais deux versions mélangées', async () => {
  for (const abimer of [(r) => r.delete(`${SITE}js/app.js`), (r) => r.set(`${SITE}js/app.js`, Buffer.from('ancien contenu')), (r) => r.set(`${SITE}donnees/nuances.json`, Buffer.from(''))]) {
    const reseau = new Map(contenus);
    abimer(reseau);
    const g = gardien(reseau);
    await assert.rejects(g.installer(), TypeError);
    assert.equal(g.reserves.get(RESERVE).size, 0);
  }
});

test('le gardien ne se mêle pas du reste', async () => {
  const g = gardien(new Map(contenus));
  await g.installer();
  for (const autre of [`${SITE}version.json`, `${SITE}sw.js`, `${SITE}outils/planche.html`, `${SITE}constructor`, `${SITE}donnees/nuances.json?relecture`, 'https://exemple.test/', 'https://exemple.test/autre-site/index.html', 'https://ailleurs.test/js/app.js']) {
    assert.ok((await g.demander(autre)) === null, autre);
  }
  assert.ok((await g.demander(`${SITE}index.html`, 'POST')) === null);
});

test('si un autre site vide la réserve, le réseau dépanne et elle se remplit à nouveau, une seule fois', async () => {
  const reseau = new Map(contenus);
  const g = gardien(reseau);
  await g.installer();
  g.reserves.clear();
  g.fait.demandes.length = 0;
  const [style, catalogue] = [`${SITE}css/style.css`, `${SITE}donnees/nuances.json`];
  const recus = await Promise.all([g.demander(style), g.demander(catalogue)]);
  assert.ok(contenus.get(style).equals(recus[0]) && contenus.get(catalogue).equals(recus[1]));
  assert.equal(g.reserves.get(RESERVE).size, fichiers.length);
  assert.equal(g.fait.demandes.length, 2 + fichiers.length);
  assert.ok(g.fait.attendus > 0, 'le navigateur est prévenu : il n\'endort pas le gardien avant la fin');
  reseau.clear();
  assert.ok(contenus.get(style).equals(await g.demander(style)), 'de nouveau sans réseau');

  // Le site est déjà passé à la version suivante : on ne garde pas un mélange, la page vient du réseau
  const enRetard = gardien(new Map([...contenus, [style, Buffer.from('version suivante')]]));
  await assert.rejects(enRetard.installer(), TypeError);
  assert.equal(String(await enRetard.demander(style)), 'version suivante');
  assert.equal(enRetard.reserves.get(RESERVE).size, 0);
});

test('en prenant la place, une version ne jette que les anciennes de Nuancier', async () => {
  const g = gardien(new Map(contenus), new Map(['nuancier-0.1.0', 'autre-site', 'mon-nuancier-0.1.0', 'nuancier-0.2.0'].map((nom) => [nom, new Map()])));
  await g.installer();
  assert.equal(g.reserves.size, 5, 'tant qu\'elle attend, l\'ancienne sert encore');
  await g.activer();
  assert.deepEqual([...g.reserves.keys()].sort(), ['autre-site', 'mon-nuancier-0.1.0', RESERVE]);
});

test('elle n\'abrège l\'attente que sur demande', async () => {
  const g = gardien(new Map(contenus));
  await g.installer();
  g.message('autre chose');
  assert.equal(g.fait.remplacements, 0);
  g.message('remplacer');
  assert.equal(g.fait.remplacements, 1);
});

// --- L'annonce d'une nouvelle version : js/mise-a-jour.js ---------------------------------------------------------------

/** Un objet qui prévient ceux qui l'écoutent, comme en a le navigateur. */
class Prevenant {
  ecouteurs = {};
  addEventListener(type, f) { (this.ecouteurs[type] ??= []).push(f); }
  prevenir(type) { for (const f of this.ecouteurs[type] ?? []) f({ type }); }
}

class Version extends Prevenant {
  state = 'installing';
  recus = [];
  postMessage(mot) { this.recus.push(mot); }
  devenir(etat) { this.state = etat; this.prevenir('statechange'); }
}

const laisserFaire = () => new Promise((suite) => setImmediate(suite));
/** Ce que promet cette promesse, si c'est déjà connu. Sinon « pas encore », au lieu d'attendre sans fin. */
const dejaConnu = (promesse) => Promise.race([promesse, laisserFaire().then(() => 'pas encore')]);
const annonces = () => deClasse(document.body, 'nouvelle-version');
const surLeTelephone = (navigateur) => Object.defineProperty(globalThis, 'navigator', { value: navigateur, configurable: true });
let essais = 0;

/** Une page neuve, un module neuf, et un navigateur qui sait garder l'appli (ou refuse). */
async function surveiller(inscription, { refuse = false, controller = null } = {}) {
  const page = nouvellePage();
  const service = Object.assign(new Prevenant(), { controller, ready: new Promise((suite) => (page.prete = suite)), register: async () => { if (refuse) throw new Error('SecurityError'); return inscription; } });
  surLeTelephone({ serviceWorker: service });
  let rechargements = 0;
  location.reload = () => (rechargements += 1);
  const module = await import(`../js/mise-a-jour.js?essai=${++essais}`);
  await module.surveillerLaVersion();
  await laisserFaire();
  return { page, service, module, rechargements: () => rechargements };
}

const inscrire = (etat) => Object.assign(new Prevenant(), { installing: null, waiting: null, active: null, recherches: 0, async update() { this.recherches += 1; } }, etat);

test('première visite : l\'appli s\'enregistre sans rien annoncer', async () => {
  const premiere = new Version();
  const inscription = inscrire({ installing: premiere });
  const { page, module } = await surveiller(inscription);
  premiere.devenir('installed');
  assert.deepEqual([annonces().length, await dejaConnu(module.sansReseau)], [0, 'pas encore']);
  Object.assign(inscription, { installing: null, active: premiere });
  premiere.devenir('activated');
  page.prete(inscription);
  assert.deepEqual([annonces().length, await dejaConnu(module.sansReseau)], [0, true]);
});

test('visites suivantes : prête dès l\'ouverture, sans attendre le navigateur', async () => {
  const active = new Version();
  const { module } = await surveiller(inscrire({ active }), { controller: active });
  assert.equal(await dejaConnu(module.sansReseau), true);
});

test('nouvelle version : annoncée une fois complète, installée si le joueur accepte', async () => {
  const inscription = inscrire({ active: new Version() });
  const { page, rechargements } = await surveiller(inscription);
  assert.equal(annonces().length, 0);
  page.prevenir('visibilitychange');
  assert.equal(inscription.recherches, 1, 'on la cherche en revenant sur l\'appli');

  const nouvelle = new Version();
  inscription.installing = nouvelle;
  inscription.prevenir('updatefound');
  assert.equal(annonces().length, 0, 'pas avant d\'être complète');
  Object.assign(inscription, { installing: null, waiting: nouvelle });
  nouvelle.devenir('installed');
  assert.equal(annonces().length, 1);
  assert.deepEqual([nouvelle.recus, rechargements()], [[], 0], 'rien ne change sans accord');

  cliquer(boutonDit(annonces()[0], /^Mettre à jour$/));
  assert.deepEqual([nouvelle.recus, rechargements()], [['remplacer'], 0]);
  nouvelle.devenir('activating');
  assert.equal(rechargements(), 0);
  nouvelle.devenir('activated');
  assert.equal(rechargements(), 1);
});

test('une version plus récente encore ne s\'annonce pas deux fois, et c\'est elle qui s\'installe', async () => {
  const [depassee, recente] = [new Version(), new Version()];
  const inscription = inscrire({ active: new Version(), waiting: depassee });
  const { rechargements } = await surveiller(inscription);
  assert.equal(annonces().length, 1, 'prête depuis la dernière visite');
  inscription.installing = recente;
  inscription.prevenir('updatefound');
  Object.assign(inscription, { installing: null, waiting: recente });
  recente.devenir('installed');
  assert.equal(annonces().length, 1);
  cliquer(boutonDit(annonces()[0], /^Mettre à jour$/));
  assert.deepEqual([depassee.recus, recente.recus], [[], ['remplacer']]);
  recente.devenir('activated');
  assert.equal(rechargements(), 1);
});

test('déjà en place, ou acceptée dans un autre onglet : la page se recharge', async () => {
  const enPlace = new Version();
  const inscription = inscrire({ active: new Version(), installing: enPlace });
  const { service, rechargements } = await surveiller(inscription);
  enPlace.devenir('installed');
  Object.assign(inscription, { installing: null, active: enPlace }); // aucune page à attendre : elle a pris la place aussitôt
  cliquer(boutonDit(annonces()[0], /^Mettre à jour$/));
  assert.equal(rechargements(), 1);
  service.prevenir('controllerchange');
  assert.equal(rechargements(), 2);
});

test('sans réseau, chercher une nouvelle version échoue en silence', async () => {
  const inscription = inscrire({ active: new Version(), update: async () => { throw new TypeError('hors ligne'); } });
  const { page } = await surveiller(inscription);
  page.prevenir('visibilitychange');
  await laisserFaire();
  assert.equal(annonces().length, 0);
});

test('un navigateur qui ne peut pas garder l\'appli compare version.json, puis recharge tout', async () => {
  const demandes = [];
  let enLigne = { version: VERSION, fichiers: ['index.html', 'js/app.js'] };
  const { page, module, rechargements } = await surveiller(null, { refuse: true });
  assert.equal(await dejaConnu(module.sansReseau), false);
  assert.equal(annonces().length, 0, 'version.json ne répond pas : on garde la version présente');
  globalThis.fetch = async (chemin, options) => (demandes.push([chemin, options.cache]), { ok: true, json: async () => enLigne });
  page.prevenir('visibilitychange');
  await laisserFaire();
  assert.equal(annonces().length, 0, 'même version');
  enLigne = { ...enLigne, version: '99.0.0' };
  page.prevenir('visibilitychange');
  await laisserFaire();
  assert.equal(annonces().length, 1);
  demandes.length = 0;
  cliquer(boutonDit(annonces()[0], /^Mettre à jour$/));
  await laisserFaire();
  assert.deepEqual(demandes, [['index.html', 'reload'], ['js/app.js', 'reload']]);
  assert.equal(rechargements(), 1);
});

// --- L'écran d'accueil ---------------------------------------------------------------------------------------------------

test('les réglages disent si l\'appli peut se passer de réseau, et comment l\'installer', async () => {
  stockage.clear();
  stockage.set('nuancier.conseil-vu', 'true');
  let prete;
  const service = Object.assign(new Prevenant(), { ready: new Promise((suite) => (prete = suite)), register: async () => inscrire({ installing: new Version() }) });
  const gardees = [];
  const navigateur = { serviceWorker: service, storage: { persist: () => gardees.push(1) } };
  surLeTelephone(navigateur);
  const lireLesReglages = (page) => ((location.hash = '#/'), (location.hash = '#/reglages'), texte(page.ecran));

  let page = await lancerLAppli('#/reglages');
  assert.match(texte(page.ecran), /Nuancier s'enregistre dans cet appareil….*ouvrez le menu de votre navigateur/);
  prete();
  await laisserFaire();
  assert.match(texte(page.ecran), /Prêt pour le mode avion : tout est dans cet appareil\./);
  assert.match(texte(page.ecran), /Elle ne vit que dans ce navigateur, qui peut l'effacer/);
  assert.equal(gardees.length, 0);

  // Chrome propose l'installation : un bouton, dont on peut refuser puis accepter l'offre
  const proposer = (outcome) => {
    let retenue = false;
    page.prevenir('beforeinstallprompt', { preventDefault: () => (retenue = true), prompt: async () => ({ outcome }) });
    assert.ok(retenue, 'c\'est l\'appli qui choisit le moment');
  };
  proposer('dismissed');
  assert.match(lireLesReglages(page), /moins de risques de perdre votre progression\. Installer l'appli$/);
  await cliquer(boutonDit(page.ecran, /^Installer l'appli$/));
  assert.match(texte(page.ecran), /ouvrez le menu de votre navigateur/);
  proposer('accepted');
  lireLesReglages(page);
  await cliquer(boutonDit(page.ecran, /^Installer l'appli$/));
  assert.match(texte(page.ecran), /L'appli s'installe/);
  assert.equal(boutonDit(page.ecran, /^Installer l'appli$/), undefined);
  proposer('accepted');
  page.prevenir('appinstalled');
  assert.doesNotMatch(lireLesReglages(page), /moins de risques/);

  // Sur iPhone, l'appli installée a sa propre mémoire
  navigateur.standalone = false;
  assert.match(lireLesReglages(page), /touchez Partager, puis « Sur l'écran d'accueil »\. .*exportez d'abord votre progression/);
  // Ouverte depuis l'écran d'accueil
  navigateur.standalone = true;
  page = await lancerLAppli('#/reglages');
  assert.match(texte(page.ecran), /Elle ne vit que dans cet appareil\..*L'appli est installée\.$/);
  assert.equal(gardees.length, 1, 'on demande au navigateur de ne pas effacer les données');
});

test('le manifeste a ce qu\'il faut pour installer l\'appli', async () => {
  const manifeste = JSON.parse(await readFile(new URL('manifest.webmanifest', DEPOT), 'utf8'));
  assert.deepEqual([manifeste.name, manifeste.lang, manifeste.start_url, manifeste.scope, manifeste.display], ['Nuancier', 'fr', './', './', 'standalone']);
  for (const c of [manifeste.background_color, manifeste.theme_color]) assert.match(c, /^#([0-9a-f]{2})\1\1$/);
  const tailles = manifeste.icons.map((i) => `${i.sizes} ${i.purpose ?? 'any'}`);
  assert.deepEqual(tailles, ['192x192 any', '512x512 any', '512x512 maskable']);
  const page = await readFile(new URL('index.html', DEPOT), 'utf8');
  assert.match(page, /<link rel="manifest" href="manifest\.webmanifest">/);
  const pourIPhone = page.match(/<link rel="apple-touch-icon" href="([^"]+)">/)[1];
  // La taille annoncée est celle de l'image, écrite au début de tout fichier PNG
  for (const { src, sizes } of [...manifeste.icons, { src: pourIPhone, sizes: '180x180' }]) {
    const image = await readFile(new URL(src, DEPOT));
    assert.equal(image.toString('latin1', 1, 4), 'PNG', src);
    assert.equal(`${image.readUInt32BE(16)}x${image.readUInt32BE(20)}`, sizes, src);
  }
});
