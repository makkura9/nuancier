// Garde l'appli dans l'appareil : elle s'ouvre sans réseau, et toujours dans une seule version.
//
// Le navigateur relit ce fichier à chaque visite. S'il a changé, la nouvelle version se prépare à part, sans toucher à celle
// qui sert. Une fois complète, elle prend la place dès que l'appli a été fermée, ou tout de suite si le joueur touche
// « Mettre à jour » (js/mise-a-jour.js).

// Ces deux constantes sont écrites par outils/version.js : le numéro, et l'empreinte de chaque fichier.
const VERSION = '0.8.0';
const FICHIERS = {
  'index.html': 'sha256-kl7baLj6AfWLepYMbI+jo4HHMvXnWVSH34iQGBTAzyY=',
  'manifest.webmanifest': 'sha256-M+BGET/STGAVbPeoBvBSz1W0kIFhaV0V64VfazlnOrE=',
  'css/style.css': 'sha256-2KQTRVSKzVgz+n9+imvE3g34KzupQ25FQZXM/ibZhKQ=',
  'donnees/nuances.json': 'sha256-KAcUMj/h7OKnZhrqEm+suhwg19lZKj81k0o3U53meKc=',
  'donnees/scenes.json': 'sha256-fmVVFTxgdBIeWEL1dFccYR1oDWLdzi2dPsun64uFuJg=',
  'images/icones/icone-180.png': 'sha256-nws3M26aWXLr0o/JQTkgRqWtc+sxflmTLtaMB54nZ94=',
  'images/icones/icone-192.png': 'sha256-tLoVSFcblm0+Nw95jei8J0SlXPFCeeaq1abvQAEeUKI=',
  'images/icones/icone-512.png': 'sha256-34/y70FwwpOmP25kn6aeJbGQwN9UogqauvK3lCPY7Dk=',
  'images/icones/icone-masquable-512.png': 'sha256-FLbeX+kM1wNXNBHT/nmk/WsPG+wRIEXXTrGjdt2t1UA=',
  'images/icones/icone.svg': 'sha256-SYb5tN1DIldohBlaYCQ+jusnyHcudE06yfZlFa+ukPU=',
  'images/scenes/bord-de-lac.svg': 'sha256-atyvi0dqElJrmYuyWQiF5B5OIbrHXx27w5YFtPsAfS8=',
  'images/scenes/foret.svg': 'sha256-3wUtJrWI76SuxETHLFyDvxyosjiUEWFFClsgYhd194Y=',
  'images/scenes/garde-robe.svg': 'sha256-taI/Aujf4vFwCGLZHXPuWMR3ySWcaINM6wFSq5YYlOM=',
  'images/scenes/marche.svg': 'sha256-96fNWcbhJZAFNnerC68gcRsK27wUpHi/LEg5t77idPk=',
  'images/scenes/salon.svg': 'sha256-8XrolghQRTNARxQlBSSLHKXy/vfwEIkre6nAH9/xT6c=',
  'js/app.js': 'sha256-lgA3pOXNDp0RhP8zt7S3vs1o/aFq7gzuf85SuLHir7M=',
  'js/ecrans/a-propos.js': 'sha256-04y9QJW9Pww0nRpuPsrkEmQDhyo/2VEgKboewTS2w+g=',
  'js/ecrans/accueil.js': 'sha256-K1rKq+VgWw+PVr7wHbp5HpMSSS3h3RAPNvdFKn5CZAo=',
  'js/ecrans/badges.js': 'sha256-/W7Vj23exU5fUJ78haZT6SGkU7K6iIidSl04SlSVdP0=',
  'js/ecrans/bilan.js': 'sha256-Aez9pSSjLwOQhkycyFt/5tBP9D3qUcmwZnNHcaj/Ou0=',
  'js/ecrans/comparaison.js': 'sha256-omLq9/pm+3eO2Qe5Rd7ScnmCFaYZ7cYZvTFHyISBFvY=',
  'js/ecrans/confusions.js': 'sha256-lf9/ADwcI988iNqGGn3toKXdUnuQ5a0eSwLiZ5qXajM=',
  'js/ecrans/conseil.js': 'sha256-I0tSZeha0dK9EQdYJLfk5d4DFolyxJ6ejJPrvW6qNkA=',
  'js/ecrans/fiche.js': 'sha256-V+TudsazsHpU95D7UHaKXk+hnb3SnV2qn9C5Fh3usOk=',
  'js/ecrans/jeu-libre.js': 'sha256-gC+R1kcPlflHLjh3AVPzc7Nmp2WxaiTVekihR7zrPvg=',
  'js/ecrans/mes-reglages.js': 'sha256-3gnLEupQyMpvDGbjvWpPeEEJeq5l4MvHQ4fYcSF3iak=',
  'js/ecrans/nuancier.js': 'sha256-pG2pMfPTy9Zk97MHq0IStmuOKkn3SSpjx4SAb2JzW+Y=',
  'js/ecrans/partie.js': 'sha256-JRuAUzJK66dlwQi+Rr9SmErPrg4O9fhWL2681patYDg=',
  'js/ecrans/presentation.js': 'sha256-v69YiMOO72PJqBg4t/bugQIrMR5W602tBdHsXjZiEps=',
  'js/ecrans/progres.js': 'sha256-FUWocfZvLj8IVfm9gNqEyLD9hCiDhUsXBnGW5Uu5Pp0=',
  'js/exercices/correction.js': 'sha256-KQ/iG+4WSDFJPg8dEmp7/ibgEcvCGbYhGNbdhfiPHxI=',
  'js/exercices/duel.js': 'sha256-+3P4jMFEZqIRCsmoBdRFCPidQ0cjx7s8BjaX0fPccc4=',
  'js/exercices/intrus.js': 'sha256-H4UVQxkFczgut281MnD3rUG700ig4CyQyj536omJ74g=',
  'js/exercices/quiz.js': 'sha256-4QXdG+30ZU3Gv2NFu4WVSjI68r//2TWxHqiE8Pto4l0=',
  'js/exercices/recreer.js': 'sha256-pLVgEy6ULGgXT2hcZX2ycx20ywe7lr5+EGeJcmUkcmA=',
  'js/exercices/scene.js': 'sha256-SemjD+12gha5Fb1zLXGd4zWH6PVR0KwQvTLha1q5Q1E=',
  'js/exercices/tous.js': 'sha256-lvNSvtJRbItPQ/g+lP/g3IYnm9+VolNZcVdDrsIwjac=',
  'js/exercices/trier.js': 'sha256-i8G3/19yMj3q3lU9enjnHVmU+WEjsM6Jzmi4IZrUszE=',
  'js/installation.js': 'sha256-zmgwWp6Pi2FoCXlPo0oiCO6j/nA2w2Gp+tPYCo1vfvw=',
  'js/interface.js': 'sha256-DrYt8vKcJ2qIVyqkC+enqxuaGy3aPnR3L4MtXORF9Fk=',
  'js/memoire.js': 'sha256-gn1jz3WWr917XslO9qPqtJhNex7ZT/gBR7v/BY4/SyE=',
  'js/mise-a-jour.js': 'sha256-0hVaa8DDo9PKH3XPVl1zOMNt8aAmv3wf0iXUZEgz/HM=',
  'js/moteur/couleur.js': 'sha256-PIihIHzhwizQ/sFn4QfflquN/shX4WpbFwmommlzdkQ=',
  'js/moteur/explication.js': 'sha256-3WLFw42IItOYFDxtAg+kcUjs+/PzP+8fy266fr1HJvs=',
  'js/moteur/jeu.js': 'sha256-4bG2Ba/pD3PUZJlD5hysYwmF/FfzW9SKyxwnATKgUX8=',
  'js/moteur/questions.js': 'sha256-yeBLDyZFNl3cprAsPXoBCmSx23oF5yYGoYYd86lTSdI=',
  'js/moteur/recherche.js': 'sha256-3fXxuTLdquNHBAQCT9Y5tbJV9qtDsvUlR8NObDVME+k=',
  'js/moteur/revision.js': 'sha256-Ox9wn9GJqjrXAh4RbPNbEUJjNGEwxN3ueqaMv+1e/+E=',
  'js/moteur/sauvegarde.js': 'sha256-cSnExTWBe/96fZodLYcAANRRy8SygZR3b8HRBzSmmgE=',
  'js/moteur/scenes.js': 'sha256-lbbzunERrUUs1klZHU1UHOWLoQKvwiHnVOgFwyqdXzY=',
  'js/moteur/seance.js': 'sha256-wHgoQpTgcVQoXTZa36Epn+uAwuhjacNGJgEKKo+Fa2Q=',
  'js/reglages.js': 'sha256-h5B5gsh3PlvvnFsRKQQ9ydXbRPf7sBc21ud49fHE450=',
  'js/sources.js': 'sha256-L7DcygZWxIY5de8R6Mcxd2if/yX28MXGcspQFd/GDBk=',
  'js/version.js': 'sha256-fjvcoZkZ9OurGOa+R6nfnh7CXxbe+sSQvXj8iFbr/BE='
};

// Tous les sites de makkura9.github.io partagent la même réserve de fichiers : ne toucher qu'à ce qui porte ce préfixe.
const PREFIXE = 'nuancier-';
const RESERVE = PREFIXE + VERSION;

const { scope: RACINE } = self.registration;
const enEntier = (fichier) => new URL(fichier, RACINE).href;

// Tout ou rien : s'il manque un fichier, ou si l'un d'eux n'a pas l'empreinte attendue (coupé, ou d'une autre version),
// rien n'est gardé. Le navigateur recommencera à la prochaine visite.
async function preparer() {
  const reserve = await caches.open(RESERVE);
  await reserve.addAll(Object.entries(FICHIERS).map(([fichier, integrity]) => new Request(enEntier(fichier), { cache: 'no-cache', integrity })));
}

async function jeterLesAnciennes() {
  const noms = await caches.keys();
  await Promise.all(noms.filter((nom) => nom.startsWith(PREFIXE) && nom !== RESERVE).map((nom) => caches.delete(nom)));
}

/** Le fichier de l'appli que vise cette adresse, ou null. La page elle-même s'ouvre quoi qu'il y ait après « ? » ou « # ». */
function fichierVise({ method, url }) {
  if (method !== 'GET' || !url.startsWith(RACINE)) return null;
  const chemin = url.slice(RACINE.length);
  const fichier = /^(index\.html)?([?#]|$)/.test(chemin) ? 'index.html' : chemin;
  return Object.hasOwn(FICHIERS, fichier) ? fichier : null;
}

let reparation = null;

/** Rend le fichier gardé. S'il n'y est plus (un autre site a pu vider la réserve), le réseau dépanne et on la remplit à nouveau. */
async function servir(fichier, e) {
  const reserve = await caches.open(RESERVE);
  const garde = await reserve.match(enEntier(fichier));
  if (garde) return garde;
  reparation ??= preparer().catch(() => {}); // une seule fois, même si tous les fichiers manquent
  e.waitUntil(reparation);
  return fetch(e.request);
}

self.addEventListener('install', (e) => e.waitUntil(preparer()));
self.addEventListener('activate', (e) => e.waitUntil(jeterLesAnciennes()));
self.addEventListener('message', (e) => e.data === 'remplacer' && self.skipWaiting());
self.addEventListener('fetch', (e) => {
  const fichier = fichierVise(e.request);
  if (fichier) e.respondWith(servir(fichier, e));
});
