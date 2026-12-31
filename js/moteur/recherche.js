// Recherche d'une nuance par son nom, ses autres noms ou sa famille, sans se soucier des accents.

export const simplifier = (texte) =>
  texte
    .toLowerCase()
    .replaceAll('œ', 'oe')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/** Chaque mot demandé doit commencer un mot du texte : « ver can » trouve « Vert canard ». */
const correspond = (demandes, texte) => {
  const mots = simplifier(texte).split(' ');
  return demandes.every((d) => mots.some((m) => m.startsWith(d)));
};

/** D'abord les nuances trouvées par leur nom, puis par un autre nom, puis par leur famille. */
export function chercher(nuances, demande) {
  const demandes = simplifier(demande).split(' ').filter(Boolean);
  if (demandes.length === 0) return [];
  const rang = (n) => {
    if (correspond(demandes, n.nom)) return 0;
    if (n.autresNoms.some((a) => correspond(demandes, a))) return 1;
    return correspond(demandes, n.famille) ? 2 : 3;
  };
  return nuances
    .map((n) => ({ n, r: rang(n) }))
    .filter(({ r }) => r < 3)
    .sort((a, b) => a.r - b.r)
    .map(({ n }) => n);
}
