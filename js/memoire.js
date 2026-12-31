// Petites préférences gardées dans le navigateur.
// Tous les sites de makkura9.github.io partagent le même stockage : d'où le préfixe.

const PREFIXE = 'nuancier.';

// Si le navigateur refuse de garder quoi que ce soit, on se souvient au moins jusqu'à la fermeture de la page.
const secours = new Map();

/** Rend la valeur gardée, ou celle par défaut si elle est absente ou abîmée. */
export function lire(cle, defaut = null) {
  try {
    return JSON.parse(localStorage.getItem(PREFIXE + cle)) ?? secours.get(cle) ?? defaut;
  } catch {
    return secours.get(cle) ?? defaut;
  }
}

/** Garde une valeur. Si le navigateur refuse, l'appli continue sans elle. */
export function garder(cle, valeur) {
  secours.set(cle, valeur);
  try {
    localStorage.setItem(PREFIXE + cle, JSON.stringify(valeur));
  } catch {
    // Stockage bloqué ou plein
  }
}
