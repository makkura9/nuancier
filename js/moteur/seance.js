// La séance du jour : quelles nuances interroger, dans quel ordre, et par quel exercice.
//
// Priorités : les nuances à revoir, puis les confusions, puis les nouvelles. S'il reste de la place, des étapes « libres »
// se décident en cours de route : elles reprennent d'abord ce qui vient d'être manqué.

import { CATALOGUE, NIVEAUX, REVISION, SEANCE, TERRAIN } from '../reglages.js';
import { aRevoir, confusionsActives, SORTIE } from './revision.js';

const melanger = (liste, hasard) => liste.map((x) => ({ x, cle: hasard() })).sort((a, b) => a.cle - b.cle).map(({ x }) => x);

/** Les prochaines nuances à découvrir : palier par palier, et de familles différentes le même jour. */
function aDecouvrir({ progression, nuances, paliers }, combien, hasard) {
  const inconnues = melanger(nuances.filter((n) => n.palier <= paliers && !progression.nuances[n.id]), hasard).sort((a, b) => a.palier - b.palier);
  if (inconnues.length === nuances.filter((n) => n.palier <= paliers).length) return SEANCE.premieres.slice(0, combien);
  const prises = [];
  while (prises.length < combien && prises.length < inconnues.length) {
    const restantes = inconnues.filter((n) => !prises.includes(n));
    prises.push(restantes.find((n) => prises.every((p) => p.famille !== n.famille)) ?? restantes[0]);
  }
  return prises.map((n) => n.id);
}

/**
 * Le programme du jour : une étape par question, ou aucune s'il n'y a rien à faire.
 * Une nouvelle nuance a droit à deux étapes : juste après sa présentation, puis un peu plus tard.
 */
export function composer({ progression, nuances, paliers, jour }, hasard = Math.random) {
  const dues = melanger(aRevoir(progression, jour).slice(0, SEANCE.questions), hasard);
  let places = SEANCE.questions - dues.length;

  // Une confusion dont une nuance est à revoir sera travaillée avec elle. On n'interroge que sur une nuance déjà présentée.
  const duels = [];
  for (const { ids } of confusionsActives(progression)) {
    const [cible] = melanger(ids.filter((id) => progression.nuances[id]), hasard);
    if (!cible || duels.length >= Math.min(SEANCE.confusions, places) || ids.some((id) => dues.includes(id)) || duels.some((d) => d.id === cible)) continue;
    duels.push({ genre: 'confusion', id: cible, adversaire: ids.find((id) => id !== cible) });
  }
  places -= duels.length;

  const dejaDecouvertes = Object.values(progression.nuances).filter((etat) => etat.depuis === jour).length;
  const nouvelles = aDecouvrir({ progression, nuances, paliers }, Math.min(Math.max(0, SEANCE.nouvelles - dejaDecouvertes), Math.floor(places / 2)), hasard);

  const anciennes = [...dues.map((id) => ({ genre: 'revoir', id })), ...duels];
  if (anciennes.length + nouvelles.length === 0) return [];
  const rappels = [];
  const etapes = [];
  while (etapes.length < SEANCE.questions) {
    const i = etapes.length;
    if (rappels[0]?.des <= i) {
      etapes.push({ genre: 'rappel', id: rappels.shift().id });
    } else if (nouvelles.length > 0 && (i % 2 === 1 || anciennes.length === 0)) {
      const id = nouvelles.shift();
      etapes.push({ genre: 'nouvelle', id });
      rappels.push({ id, des: i + SEANCE.repos });
    } else {
      etapes.push(anciennes.shift() ?? { genre: 'libre' });
    }
  }
  return etapes;
}

/** Combien de nuances à revoir, de confusions et de nouvelles dans ce programme ? */
export const compterLesEtapes = (etapes) => {
  const combien = (genre) => etapes.filter((e) => e.genre === genre).length;
  return { aRevoir: combien('revoir'), confusions: combien('confusion'), nouvelles: combien('nouvelle') };
};

/** Que faire d'une étape libre ? Rend une étape précise : une nuance à reprendre, ou un jeu de tri ou d'intrus. */
function preciser({ etapes, resultats }, progression, hasard) {
  const passages = new Map(); // par nuance : combien de fois, quand pour la dernière fois, et avec quel succès
  for (const [i, { question, juste }] of resultats.entries()) {
    if (question.cible && question.exercice !== 'intrus') passages.set(question.cible, { fois: (passages.get(question.cible)?.fois ?? 0) + 1, dernier: i, juste });
  }
  const peutRevenir = (id) => {
    const p = passages.get(id);
    return p && p.fois < SEANCE.parNuance && resultats.length - p.dernier >= SEANCE.repos;
  };
  const manquee = [...passages.keys()].find((id) => !passages.get(id).juste && peutRevenir(id));
  if (manquee) return { genre: 'reprise', id: manquee };

  const estUnJeu = ({ question }) => ['trier', 'intrus'].includes(question.exercice);
  const jeux = resultats.filter(estUnJeu).length;
  if (jeux < SEANCE.jeux && !(resultats.length > 0 && estUnJeu(resultats.at(-1)))) return { genre: 'jeu' };

  const nouvelle = etapes.find((e) => e.genre === 'nouvelle' && peutRevenir(e.id));
  if (nouvelle) return { genre: 'approfondir', id: nouvelle.id };

  const enCours = Object.entries(progression.nuances).filter(([id, etat]) => etat.boite < SORTIE && !passages.has(id));
  const [entretien] = melanger(enCours, hasard).sort(([, a], [, b]) => a.boite - b.boite || a.vue - b.vue);
  return entretien ? { genre: 'entretien', id: entretien[0] } : { genre: 'jeu' };
}

/** La prochaine question de la séance. « aPresenter » : la nuance à montrer d'abord, ou null. */
export function questionSuivante(seance, { progression, generateur, paliers }, hasard = Math.random) {
  const { etapes, resultats } = seance;
  const prevue = etapes[resultats.length];
  const etape = prevue.genre === 'libre' ? preciser(seance, progression, hasard) : prevue;
  const { genre, id } = etape;
  const posees = resultats.map((r) => r.question);
  const combienDe = (exercice) => posees.filter((q) => q.exercice === exercice).length;

  /** Le niveau demandé ou, si aucune question n'existe à ce niveau, un plus facile. */
  const auPlus = (exercice, niveau, options = {}) => {
    for (let i = NIVEAUX.indexOf(niveau); i >= 0; i--) {
      const question = generateur[exercice]({ paliers, niveau: NIVEAUX[i], posees, ...options });
      if (question) return question;
    }
    return null;
  };
  const quizFacile = (sens = null) => auPlus('quiz', 'facile', { cible: id, sens });

  const parGenre = {
    nouvelle: () => quizFacile('nom'),
    rappel: () => quizFacile('couleur'),
    // Dans l'autre sens que la fois où elle a été manquée
    reprise: () => quizFacile(posees.findLast((q) => q.cible === id).sens === 'nom' ? 'couleur' : 'nom'),
    // Troisième rencontre avec une nouvelle nuance : la régler soi-même, modèle sous les yeux, ou la départager d'une autre
    approfondir: () => (combienDe('recreer') <= combienDe('duel') ? generateur.recreer({ cible: id, paliers, cibleVisible: true }) : auPlus('duel', 'facile', { cible: id })),
    confusion: () => generateur.duel({ cible: id, adversaire: etape.adversaire }),
    jeu: () => {
      const intrusDAbord = combienDe('intrus') - combienDe('trier') + (hasard() - 0.5) < 0;
      return (intrusDAbord ? auPlus('intrus', 'facile') : null) ?? auPlus('trier', paliers > 1 ? 'moyen' : 'facile');
    },
    revoir: () => selonLaBoite(true),
    entretien: () => selonLaBoite(false)
  };

  function selonLaBoite(due) {
    // Une nuance confondue avec une autre leur vaut un duel.
    const rivale = due && confusionsActives(progression).find((c) => c.ids.includes(id))?.ids.find((x) => x !== id);
    const duel = rivale && generateur.duel({ cible: id, adversaire: rivale });
    if (duel) return duel;
    const { boite } = progression.nuances[id];
    // Une fois tous les paliers ouverts, les nuances bien connues se retrouvent en mode terrain.
    const terrain = paliers === CATALOGUE.paliers && boite >= TERRAIN.boite;
    const recreerPermis = posees.filter((q) => q.exercice === 'recreer' && !q.cibleVisible).length < SEANCE.recreer;
    const epreuves = melanger(REVISION.epreuves[boite - 1].filter(([e]) => e !== 'recreer' || recreerPermis), hasard);
    // Pas deux fois de suite le même exercice, si on peut l'éviter
    epreuves.sort(([a], [b]) => (a === posees.at(-1)?.exercice) - (b === posees.at(-1)?.exercice));
    for (const [exercice, niveau] of epreuves) {
      const question = exercice === 'recreer' ? generateur.recreer({ cible: id, paliers }) : auPlus(exercice, niveau, { cible: id, terrain });
      if (question) return question;
    }
    return null;
  }

  const question = parGenre[genre]() ?? quizFacile() ?? auPlus('trier', 'facile');
  return { question, aPresenter: genre === 'nouvelle' ? id : null };
}
