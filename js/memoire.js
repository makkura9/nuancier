// Ce que l'appli garde dans le navigateur : la progression, la partie en cours et quelques préférences.
// Tous les sites de makkura9.github.io partagent le même stockage : d'où le préfixe.

const PREFIXE = 'nuancier.';

// Le texte de chaque valeur, tel que cette page l'a lu ou écrit en dernier.
const connus = new Map();

// Ce que le navigateur refuse de garder (stockage bloqué ou plein). La page s'en souvient jusqu'à sa fermeture.
const refuses = new Set();

function texteGarde(cle) {
  if (refuses.has(cle)) return connus.get(cle);
  try {
    return localStorage.getItem(PREFIXE + cle);
  } catch {
    return null;
  }
}

/** Rend la valeur gardée, ou celle par défaut si elle est absente ou abîmée. */
export function lire(cle, defaut = null) {
  connus.set(cle, texteGarde(cle));
  try {
    return JSON.parse(connus.get(cle)) ?? defaut;
  } catch {
    return defaut;
  }
}

/** Garde une valeur. Si le navigateur refuse, l'appli continue, mais oubliera tout à la fermeture. */
export function garder(cle, valeur) {
  connus.set(cle, JSON.stringify(valeur));
  try {
    localStorage.setItem(PREFIXE + cle, connus.get(cle));
    refuses.delete(cle);
  } catch {
    refuses.add(cle);
  }
}

/** Le navigateur a-t-il refusé de garder quelque chose ? */
export const memoireRefusee = () => refuses.size > 0;

/** Ces valeurs ont-elles changé ailleurs, dans l'appli ouverte une seconde fois ? */
export const aChangeAilleurs = (cles) => cles.some((cle) => texteGarde(cle) !== connus.get(cle));
