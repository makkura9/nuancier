// Les scènes dessinées : quels objets elles montrent, et quelles nuances chacun peut porter sans surprendre.

/** Une palette mêle des familles entières, des nuances ajoutées (« rouille ») et des nuances retirées (« -vert-menthe »). */
const composer = (palette, nuances) =>
  new Set(nuances.filter((n) => (palette.includes(n.famille) || palette.includes(n.id)) && !palette.includes(`-${n.id}`)).map((n) => n.id));

/** Lit donnees/scenes.json : chaque scène, par identifiant. Chaque objet reçoit l'ensemble des nuances qu'il peut porter. */
export function lireLesScenes({ palettes, scenes }, nuances) {
  const ensembles = new Map(Object.entries(palettes).map(([nom, palette]) => [nom, composer(palette, nuances)]));
  return new Map(scenes.map((s) => [s.id, { ...s, objets: s.objets.map((o) => ({ ...o, nuances: ensembles.get(o.palette) })) }]));
}
