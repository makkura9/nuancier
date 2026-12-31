// Fabrique les questions des exercices et corrige les réponses.
//
// Aucun affichage ici : une question est un petit objet, où les nuances sont désignées par leur identifiant.
// Chaque fonction rend une question, ou null si les nuances ouvertes ne le permettent pas.

import { CATALOGUE, ECARTS, FOND, INTRUS, NIVEAUX, PARTIE, PIEGES, QUIZ, RECREER, SCENE, SOURCES, TERRAIN, TRIER } from '../reglages.js';
import { ecartLab, hexVersLab, hexVersOklch, hexVersRvb, hexVersTsl, rvbVersHex, tslVersHex } from './couleur.js';

export const EXERCICES = ['quiz', 'duel', 'scene', 'recreer', 'trier', 'intrus'];

// Écart minimal entre la bonne réponse et les autres, à chaque niveau.
const PLANCHER = { facile: ECARTS.moyen, moyen: ECARTS.difficile, difficile: ECARTS.voisines };

/** Le niveau que donne un écart entre deux nuances. null : elles sont voisines, on ne les oppose jamais. */
export function niveauDeLEcart(e) {
  if (e < ECARTS.voisines) return null;
  if (e < ECARTS.difficile) return 'difficile';
  return e < ECARTS.moyen ? 'moyen' : 'facile';
}

/** Une valeur trop discutée n'entre pas au niveau difficile, sauf si l'utilisateur l'a arbitrée. */
export const admiseAuDifficile = ({ statut, ecartSources }) =>
  statut === 'arbitré' || (ecartSources !== null && ecartSources < SOURCES.accordDifficile);

/** Score de « Recréer la couleur », de 0 à 100. */
export const scoreDeLEcart = (e) => Math.max(0, Math.round(100 - RECREER.penalite * e));

/** Les nuances dont une question montre la couleur. Des autres réponses, elle ne donne que le nom. */
const montrees = ({ exercice, sens, cible, choix }) => (exercice === 'duel' || sens === 'nom' ? choix : [cible]);

/** Les nuances qu'une question a fait travailler. */
const sujetsDe = ({ exercice, cible, choix, ordre }) => ordre ?? (exercice === 'intrus' ? choix : [cible]);

const GRIS_DE_DEPART = Array.from({ length: 81 }, (_, i) => {
  const luminosite = 10 + i;
  return { luminosite, lab: hexVersLab(tslVersHex({ teinte: 0, saturation: 0, luminosite })) };
}).filter(({ lab }) => ecartLab(lab, hexVersLab(FOND)) >= RECREER.ecartFond);

/** Plus une nuance est proche de la bonne réponse, plus elle trompe. */
const attrait = (e) => (ECARTS.moyen / e) ** PIEGES.proximite;

/** Teinte CIELAB, en degrés. Elle sert de contre-mesure à la teinte OKLCH. */
const teinteLab = ([, a, b]) => ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
const avance = (de, vers) => (vers - de + 360) % 360;

/**
 * Compte les suites de nuances où chacune peut suivre la précédente.
 * La liste est rangée : une nuance ne peut suivre que celles d'avant. « debuts » : combien de places peuvent ouvrir la suite.
 */
function compterSuites({ liste, debuts = liste.length, peutFinir = () => true }, peutSuivre) {
  // nombre[k][i] : combien de suites de k nuances commencent par liste[i]
  const nombre = [[], liste.map((f) => (peutFinir(f) ? 1 : 0))];
  for (let k = 2; k <= TRIER.nuances; k++) {
    nombre[k] = liste.map((a, i) => {
      let n = 0;
      for (let j = i + 1; j < liste.length; j++) if (nombre[k - 1][j] > 0 && peutSuivre(a, liste[j])) n += nombre[k - 1][j];
      return n;
    });
  }
  const parDebut = nombre[TRIER.nuances].slice(0, debuts);
  return { liste, nombre, parDebut, peutSuivre, total: parDebut.reduce((s, n) => s + n, 0) };
}

const sommeDes = (paquets) => paquets.reduce((s, p) => s + p.total, 0);

/** « scenes » : ce que rend lireLesScenes. Sans elles, aucune question de scène. */
export function creerGenerateur(nuances, hasard = Math.random, scenes = new Map()) {
  const fiches = nuances.map((n, rang) => {
    const lab = hexVersLab(n.hex);
    return { ...n, rang, lab, teinteLab: teinteLab(lab), oklch: hexVersOklch(n.hex) };
  });
  const parId = new Map(fiches.map((f) => [f.id, f]));
  const ecarts = fiches.map((a) => fiches.map((b) => ecartLab(a.lab, b.lab)));
  const distance = (a, b) => ecarts[a.rang][b.rang];
  const opposables = (a, b) => distance(a, b) >= ECARTS.voisines;

  // --- Hasard -------------------------------------------------------------------------------------------------

  const tirer = (liste) => liste[Math.floor(hasard() * liste.length)];

  function melanger(liste) {
    const copie = [...liste];
    for (let i = copie.length - 1; i > 0; i--) {
      const j = Math.floor(hasard() * (i + 1));
      [copie[i], copie[j]] = [copie[j], copie[i]];
    }
    return copie;
  }

  /** Tire un rang, avec des chances proportionnelles aux poids. */
  function tirerRang(poids) {
    let reste = hasard() * poids.reduce((s, p) => s + p, 0);
    const i = poids.findIndex((p) => (reste -= p) < 0);
    return i >= 0 ? i : poids.findLastIndex((p) => p > 0);
  }
  const tirerSelonPoids = (liste, poids) => liste[tirerRang(liste.map(poids))];

  /** Mélange où les éléments de poids fort ont plus de chances de passer devant. */
  const melangerSelonPoids = (liste, poids) =>
    liste
      .map((x) => ({ x, cle: hasard() ** (1 / poids(x)) }))
      .sort((a, b) => b.cle - a.cle)
      .map(({ x }) => x);

  // --- Nuances disponibles ------------------------------------------------------------------------------------

  /** « posees » : les questions déjà posées dans cette partie, pour ne pas les refaire. */
  function verifier({ paliers = CATALOGUE.paliers, niveau = 'facile', famille = null, cible = null, posees = [], terrain = false } = {}) {
    if (!Number.isInteger(paliers) || paliers < 1 || paliers > CATALOGUE.paliers) throw new Error(`Nombre de paliers invalide : ${paliers}`);
    if (!NIVEAUX.includes(niveau)) throw new Error(`Niveau inconnu : ${niveau}`);
    if (famille !== null && !CATALOGUE.familles.includes(famille)) throw new Error(`Famille inconnue : ${famille}`);
    if (cible !== null && !parId.has(cible)) throw new Error(`Nuance inconnue : ${cible}`);
    return { paliers, niveau, famille, cible, posees, terrain };
  }

  const ouvertes = (paliers, niveau) =>
    fiches.filter((f) => f.palier <= paliers && (niveau !== 'difficile' || admiseAuDifficile(f)));

  /** Combien de fois chaque nuance a-t-elle déjà travaillé ? */
  function compterLesVues(posees) {
    const vues = new Map();
    for (const id of posees.flatMap(sujetsDe)) vues.set(id, (vues.get(id) ?? 0) + 1);
    return (id) => vues.get(id) ?? 0;
  }

  /** Les nuances à faire trouver : les moins vues d'abord, et au hasard entre elles. */
  function ciblesPossibles(groupe, { famille, cible, posees }) {
    const vues = compterLesVues(posees);
    const cibles = groupe.filter((f) => (cible === null || f.id === cible) && (famille === null || f.famille === famille));
    return melanger(cibles).sort((a, b) => vues(a.id) - vues(b.id));
  }

  /** Tire plusieurs questions et garde la plus neuve : jamais posée si possible, et avec les nuances les moins vues. */
  function laPlusNeuve(tirerUne, posees) {
    const vues = compterLesVues(posees);
    const cle = (q) => [...sujetsDe(q)].sort().join();
    const dejaPosees = new Set(posees.map(cle));
    let meilleure = null;
    let usure = Infinity;
    for (let i = 0; i < PARTIE.tirages && usure > 0; i++) {
      const q = tirerUne();
      if (q === null) return null;
      const u = sujetsDe(q).reduce((s, id) => s + vues(id), 0) + (dejaPosees.has(cle(q)) ? 1000 : 0);
      if (u < usure) [meilleure, usure] = [q, u];
    }
    return meilleure;
  }

  // --- Mode terrain -------------------------------------------------------------------------------------------

  /**
   * Une couleur voisine de la référence, qui reste nettement plus proche d'elle que de toute autre nuance du catalogue.
   * « autres » : les autres couleurs montrées. Le nom de chacune doit lui aller nettement mieux qu'à celle-ci, et l'inverse.
   */
  function variante(f, autres) {
    const rvb = hexVersRvb(f.hex);
    const alentour = fiches.filter((g) => g !== f && distance(f, g) < (TERRAIN.marge + 2) * TERRAIN.ecart);
    let choisie = { f, hex: f.hex, lab: f.lab, e: 0 };
    for (let i = 0; i < TERRAIN.tirages; i++) {
      const portee = 1 + 27 * hasard() ** 2;
      const hex = rvbVersHex(rvb.map((v) => v + (2 * hasard() - 1) * portee));
      const lab = hexVersLab(hex);
      const e = ecartLab(lab, f.lab);
      if (e <= choisie.e || e > TERRAIN.ecart || alentour.some((g) => ecartLab(lab, g.lab) < TERRAIN.marge * e)) continue;
      const seDistingue = (x) =>
        ecartLab(lab, x.lab) >= ECARTS.voisines && ecartLab(x.lab, f.lab) >= TERRAIN.marge * e && ecartLab(lab, x.f.lab) >= TERRAIN.marge * x.e;
      if (autres.every(seDistingue)) choisie = { f, hex, lab, e };
    }
    return choisie;
  }

  /** En mode terrain, ajoute à la question les couleurs à montrer à la place des références. */
  function habiller(question, { terrain }) {
    if (!terrain) return question;
    const vues = montrees(question).map((id) => parId.get(id)).map((f) => ({ f, hex: f.hex, lab: f.lab, e: 0 }));
    // Une à une, chacune face aux couleurs déjà choisies et aux références encore en place : la référence reste un recours.
    for (const i of vues.keys()) vues[i] = variante(vues[i].f, vues.filter((_, k) => k !== i));
    return { ...question, terrain: Object.fromEntries(vues.map(({ f, hex }) => [f.id, hex])) };
  }

  // --- Quiz ---------------------------------------------------------------------------------------------------

  /**
   * La première combinaison de n nuances, dans l'ordre de la liste, toutes opposables. Chaque exigence y est remplie par
   * une nuance au moins. « possible » dit si un début de combinaison peut servir.
   */
  function combiner(liste, n, exigences, possible, prises = []) {
    const manquantes = exigences.filter((exigence) => !prises.some(exigence));
    if (prises.length === n) return manquantes.length === 0 ? prises : null;
    const admises = liste.filter((f) => prises.every((p) => opposables(p, f)) && possible([...prises, f]));
    for (const [i, f] of admises.entries()) {
      // Plus rien ne peut remplir une exigence : inutile d'essayer les milliers de combinaisons restantes.
      if (manquantes.some((exigence) => !admises.some((x, k) => k >= i && exigence(x)))) return null;
      const trouvee = combiner(admises.slice(i + 1), n, exigences, possible, [...prises, f]);
      if (trouvee) return trouvee;
    }
    return null;
  }

  /**
   * Les mauvaises réponses pour cette cible, ou null. Le niveau est donné par la plus proche.
   * « ranger » met les candidates dans l'ordre d'essai : au hasard pour jouer, tel quel pour compter.
   */
  function mauvaisesReponses(cible, groupe, { niveau, famille }, { n = QUIZ.choix - 1, ranger = melangerSelonPoids, possible = () => true } = {}) {
    const auNiveau = (f) => niveauDeLEcart(distance(cible, f)) === niveau;
    const parente = (f) => f.famille === cible.famille;
    const candidates = groupe.filter((f) => f !== cible && distance(cible, f) >= PLANCHER[niveau]);
    if (!candidates.some(auNiveau)) return null;
    const poids = (f) =>
      (auNiveau(f) ? PIEGES.auNiveau : 1) *
      (parente(f) ? (famille ? PIEGES.parenteImposee : PIEGES.parente) : 1) *
      attrait(distance(cible, f));
    const liste = ranger(candidates, poids);
    // Une réponse au moins est de la même famille, sinon « vert olive » se devinerait à son seul nom.
    return (
      (candidates.some(parente) && combiner(liste, n, [auNiveau, parente], possible)) ||
      combiner(liste, n, [auNiveau], possible)
    );
  }

  /** Un nom et 4 couleurs (sens 'nom'), ou une couleur et 4 noms (sens 'couleur'). */
  function quiz({ sens = null, ...options } = {}) {
    const demande = verifier(options);
    const { paliers, niveau } = demande;
    const groupe = ouvertes(paliers, niveau);
    for (const c of ciblesPossibles(groupe, demande)) {
      const autres = mauvaisesReponses(c, groupe, demande);
      if (autres) {
        const choix = melanger([c, ...autres]).map((f) => f.id);
        return habiller({ exercice: 'quiz', niveau, sens: sens ?? tirer(['nom', 'couleur']), cible: c.id, choix }, demande);
      }
    }
    return null;
  }

  // --- Duel ---------------------------------------------------------------------------------------------------

  /** Les adversaires possibles d'une nuance, à ce niveau. */
  function rivalesDe(c, groupe, niveau) {
    const rivales = groupe.filter((f) => f !== c && niveauDeLEcart(distance(c, f)) === niveau);
    // Au niveau facile, un jaune contre un gris n'apprendrait rien : on reste dans la famille si possible.
    const parentes = rivales.filter((f) => f.famille === c.famille);
    return niveau === 'facile' && parentes.length > 0 ? parentes : rivales;
  }

  /** Deux nuances et un seul nom. On peut imposer l'adversaire, par exemple une nuance souvent confondue. */
  function duel({ adversaire = null, ...options } = {}) {
    const demande = verifier(options);
    const { paliers, niveau, cible } = demande;
    if (adversaire !== null) {
      const [c, a] = [parId.get(cible), parId.get(adversaire)];
      if (!c || !a) throw new Error('Un duel imposé demande une cible et un adversaire connus');
      const niveauReel = niveauDeLEcart(distance(c, a));
      const admis = niveauReel !== 'difficile' || (admiseAuDifficile(c) && admiseAuDifficile(a));
      return niveauReel && admis ? habiller({ exercice: 'duel', niveau: niveauReel, cible, choix: melanger([cible, adversaire]) }, demande) : null;
    }
    const groupe = ouvertes(paliers, niveau);
    for (const c of ciblesPossibles(groupe, demande)) {
      const rivales = rivalesDe(c, groupe, niveau);
      if (rivales.length === 0) continue;
      const rivale = tirerSelonPoids(rivales, (f) => (f.famille === c.famille ? PIEGES.parente : 1) * attrait(distance(c, f)));
      return habiller({ exercice: 'duel', niveau, cible: c.id, choix: melanger([c.id, rivale.id]) }, demande);
    }
    return null;
  }

  /** L'appli peut-elle un jour opposer ces deux nuances dans une question ? */
  const peutOpposer = (idA, idB) => duel({ cible: idA, adversaire: idB }) !== null;

  // --- Scènes dessinées ---------------------------------------------------------------------------------------

  /** Donne à chaque nuance un objet qui peut la porter, chacune le sien. Rend { objet: nuance }, ou null. */
  function repartir([f, ...suivantes], objets) {
    if (!f) return {};
    for (const o of objets) {
      const reste = o.nuances.has(f.id) && repartir(suivantes, objets.filter((x) => x !== o));
      if (reste) return { [o.id]: f.id, ...reste };
    }
    return null;
  }

  /** Colorie un dessin pour faire trouver cette nuance. Rend les objets en couleur et les réponses, ou null. */
  function colorier({ objets }, sens, c, groupe, demande, { ordre = melanger, ranger } = {}) {
    if (sens === 'nom') {
      const possible = (prises) => repartir([c, ...prises], objets) !== null;
      const portables = groupe.filter((f) => objets.some((o) => o.nuances.has(f.id)));
      const autres = possible([]) && mauvaisesReponses(c, portables, demande, { n: SCENE.objets - 1, ranger, possible });
      return autres ? { objets: repartir([c, ...autres], ordre(objets)), choix: ordre([c, ...autres]).map((f) => f.id) } : null;
    }
    // Les quatre noms conviennent à l'objet : « rose bonbon » pour un sapin s'éliminerait tout seul.
    for (const o of ordre(objets.filter((x) => x.nuances.has(c.id)))) {
      const autres = mauvaisesReponses(c, groupe.filter((f) => o.nuances.has(f.id)), demande, { ranger });
      if (autres) return { objets: { [o.id]: c.id }, choix: ordre([c, ...autres]).map((f) => f.id) };
    }
    return null;
  }

  /** « Touchez l'objet vert sapin » (sens 'nom'), ou « De quelle couleur est le fauteuil ? » (sens 'couleur'). */
  function scene({ sens = null, ...options } = {}) {
    const demande = verifier(options);
    const groupe = ouvertes(demande.paliers, demande.niveau);
    const vues = (d) => demande.posees.filter((q) => q.scene === d.id).length;
    for (const c of ciblesPossibles(groupe, demande)) {
      // Les dessins les moins vus d'abord
      for (const d of melanger([...scenes.values()]).sort((a, b) => vues(a) - vues(b))) {
        for (const s of sens ? [sens] : melanger(['nom', 'couleur'])) {
          const coloriage = colorier(d, s, c, groupe, demande);
          if (coloriage) return habiller({ exercice: 'scene', niveau: demande.niveau, scene: d.id, sens: s, cible: c.id, ...coloriage }, demande);
        }
      }
    }
    return null;
  }

  // --- Recréer la couleur -------------------------------------------------------------------------------------

  /** Un nom, trois curseurs qui partent d'un gris. La variante d'initiation montre la cible. */
  function recreer({ cibleVisible = false, ...options } = {}) {
    const demande = verifier(options);
    const [c] = ciblesPossibles(ouvertes(demande.paliers), demande);
    if (!c) return null;
    const { luminosite } = tirer(GRIS_DE_DEPART.filter((g) => ecartLab(g.lab, c.lab) >= RECREER.ecartDepart));
    // Sur un gris, la teinte ne se voit pas. On la place loin de la bonne, pour ne pas aider sans le dire.
    const detour = RECREER.ecartTeinte + hasard() * (360 - 2 * RECREER.ecartTeinte);
    const teinte = Math.round(hexVersTsl(c.hex).teinte + detour) % 360;
    return { exercice: 'recreer', paliers: demande.paliers, cible: c.id, cibleVisible, depart: { teinte, saturation: 0, luminosite } };
  }

  // --- Trier --------------------------------------------------------------------------------------------------

  const memoire = new Map();
  function memoriser(cle, calculer) {
    if (!memoire.has(cle)) memoire.set(cle, calculer());
    return memoire.get(cle);
  }

  // Peut-on placer b juste après a ? Dans les deux cas, deux mesures indépendantes doivent être d'accord.
  const suitEnClarte = (seuil) => (a, b) =>
    a.oklch.l - b.oklch.l >= seuil && a.lab[0] - b.lab[0] >= 60 * seuil && opposables(a, b);

  const suitEnTeinte = (seuil) => (a, b) => {
    if (avance(a.oklch.h, b.oklch.h) < seuil) return false;
    const contreMesure = avance(a.teinteLab, b.teinteLab);
    return contreMesure >= seuil / 2 && contreMesure < 180 && opposables(a, b);
  };

  /** De la plus claire à la plus sombre. */
  const listesDeClarte = (groupe) => [{ liste: [...groupe].sort((a, b) => b.oklch.l - a.oklch.l) }];

  /** Le long du cercle des teintes, en partant de chaque nuance, pour finir dans une autre famille : « du rouge au vert ». */
  const listesDeTeinte = (groupe) => {
    const colorees = groupe.filter((f) => TRIER.familles.includes(f.famille) && f.oklch.c >= TRIER.chromaTeinte);
    return colorees.map((depart) => {
      const position = (f) => avance(depart.oklch.h, f.oklch.h);
      const suivantes = colorees.filter((f) => position(f) > 0 && position(f) <= TRIER.arcTeinte);
      const liste = [depart, ...suivantes.sort((a, b) => position(a) - position(b))];
      return { liste, debuts: 1, peutFinir: (f) => f.famille !== depart.famille };
    });
  };

  /** Un ensemble de nuances où puiser des suites de ce niveau, ou null s'il n'y en a pas. */
  function gisement(critere, famille, groupe, niveau, seuils) {
    if (!seuils[niveau]) return null;
    const [lister, suit] = critere === 'clarte' ? [listesDeClarte, suitEnClarte] : [listesDeTeinte, suitEnTeinte];
    const compter = (peutSuivre) => lister(groupe).map((l) => compterSuites(l, peutSuivre));
    const paquets = compter(suit(seuils[niveau]));
    const plusFacile = NIVEAUX[NIVEAUX.indexOf(niveau) - 1];
    const tropFacile = plusFacile ? suit(seuils[plusFacile]) : null;
    const nombre = sommeDes(paquets) - (tropFacile ? sommeDes(compter(tropFacile)) : 0);
    return nombre > 0 ? { critere, famille, paquets, tropFacile, nombre } : null;
  }

  /**
   * Les ensembles où puiser, pour chaque critère, sous forme de fonctions : fouiller tout le catalogue prend du temps
   * sur un téléphone, on ne le fait que pour ceux dont on a besoin.
   */
  function gisementsDeTri(paliers, niveau, famille) {
    const fouiller = (critere, f, seuils) => () =>
      memoriser(['trier', paliers, niveau, critere, f].join('|'), () =>
        gisement(critere, f, ouvertes(paliers, niveau).filter((x) => f === null || x.famille === f), niveau, seuils));
    const parFamille = (famille ? [famille] : CATALOGUE.familles).map((f) => fouiller('clarte', f, TRIER.clarte));
    return famille
      ? { clarte: parFamille, teinte: [] }
      : { clarte: [...parFamille, fouiller('clarte', null, TRIER.clarteMixte)], teinte: [fouiller('teinte', null, TRIER.teinte)] };
  }

  /** Le premier résultat qui n'est pas null. */
  function premier(fonctions) {
    for (const f of fonctions) {
      const resultat = f();
      if (resultat !== null) return resultat;
    }
    return null;
  }

  /** Tire une suite au hasard, toutes ayant la même chance. */
  function tirerSuite(paquets) {
    const { liste, nombre, parDebut, peutSuivre } = tirerSelonPoids(paquets, (p) => p.total);
    const suite = [tirerRang(parDebut)];
    for (let k = TRIER.nuances - 1; k >= 1; k--) {
      const i = suite.at(-1);
      suite.push(tirerRang(liste.map((b, j) => (j > i && peutSuivre(liste[i], b) ? nombre[k][j] : 0))));
    }
    return suite.map((i) => liste[i]);
  }

  /** Remettre 5 nuances dans l'ordre, par clarté ou par teinte. */
  function trier({ critere = null, ...options } = {}) {
    const { paliers, niveau, famille, posees } = verifier(options);
    return laPlusNeuve(() => unTri(paliers, niveau, famille, critere), posees);
  }

  function unTri(paliers, niveau, famille, critere) {
    const gisements = gisementsDeTri(paliers, niveau, famille);
    // D'abord le critère, puis l'ensemble : sinon la clarté, qui en a jusqu'à 11, écraserait la teinte.
    const criteres = critere ? [critere] : melanger(['clarte', 'teinte']);
    const g = premier(criteres.map((c) => () => premier(melanger(gisements[c]))));
    if (g === null) return null;
    const criterePris = g.critere;
    let suite;
    do suite = tirerSuite(g.paquets);
    while (g.tropFacile && suite.every((f, i) => i === 0 || g.tropFacile(suite[i - 1], f)));

    const inverse = hasard() < 0.5;
    if (inverse) suite.reverse();
    const ordre = suite.map((f) => f.id);
    const dejaRange = (l) => l.every((id, i) => id === ordre[i]) || l.every((id, i) => id === ordre.at(-1 - i));
    let presentation;
    do presentation = melanger(ordre);
    while (dejaRange(presentation));
    // De quoi écrire la consigne : « de la plus claire à la plus sombre », ou « du rouge au vert, en passant par le jaune ».
    const [de, vers] = criterePris === 'clarte' ? (inverse ? ['sombre', 'claire'] : ['claire', 'sombre']) : [suite[0].famille, suite.at(-1).famille];
    // L'étape est une famille traversée, différente des deux bouts. Il n'y en a pas entre deux familles qui se touchent.
    const etape = [suite[2], suite[1], suite[3]].find((f) => f.famille !== de && f.famille !== vers);
    const sens = criterePris === 'clarte' ? { de, vers } : { de, par: etape?.famille ?? null, vers };
    return { exercice: 'trier', niveau, critere: criterePris, famille: g.famille, sens, presentation, ordre };
  }

  // --- L'intrus -----------------------------------------------------------------------------------------------

  // Une nuance ressemble à une famille dès qu'elle est proche de l'un de ses membres : la turquoise d'un vert, par exemple.
  const ressemblances = fiches.map((f) => new Set(fiches.filter((g) => distance(f, g) < INTRUS.ecartFamille).map((g) => g.famille)));
  const ressembleA = (f, famille) => ressemblances[f.rang].has(famille);

  /** Distance entre une nuance et la plus proche des autres. */
  const isolement = (f, autres) => Math.min(...autres.map((x) => distance(f, x)));

  /** Les trios d'une famille, un par un, avec les intrus qui se détachent nettement de chacun. */
  function* chercherLesTrios(paliers, niveau, famille) {
    const groupe = ouvertes(paliers, niveau);
    const membres = groupe.filter((f) => f.famille === famille);
    const etrangeres = groupe.filter((f) => f.famille !== famille && !ressembleA(f, famille));
    for (let i = 0; i < membres.length; i++) {
      for (let j = i + 1; j < membres.length; j++) {
        for (let k = j + 1; k < membres.length; k++) {
          const trio = [membres[i], membres[j], membres[k]];
          const isolements = trio.map((t) => isolement(t, trio.filter((x) => x !== t)));
          if (Math.min(...isolements) < ECARTS.voisines) continue;
          const exige = INTRUS.marge * Math.max(...isolements);
          const intrus = etrangeres
            .map((f) => ({ f, plusProche: isolement(f, trio) }))
            .filter(({ f, plusProche }) => plusProche >= exige && niveauDeLEcart(plusProche) === niveau && !trio.some((t) => ressembleA(t, f.famille)));
          if (intrus.length > 0) yield { trio, intrus };
        }
      }
    }
  }

  /** Quatre couleurs, dont une d'une autre famille. */
  function intrus(options = {}) {
    const { paliers, niveau, famille, posees } = verifier(options);
    return laPlusNeuve(() => unIntrus(paliers, niveau, famille), posees);
  }

  function unIntrus(paliers, niveau, famille) {
    for (const f of famille ? [famille] : melanger(CATALOGUE.familles)) {
      const trios = memoriser(['intrus', paliers, niveau, f].join('|'), () => [...chercherLesTrios(paliers, niveau, f)]);
      if (trios.length === 0) continue;
      const { trio, intrus: candidates } = tirer(trios);
      const seul = tirerSelonPoids(candidates, (x) => attrait(x.plusProche)).f;
      return { exercice: 'intrus', niveau, famille: f, cible: seul.id, choix: melanger([seul, ...trio]).map((x) => x.id) };
    }
    return null;
  }

  // --- Correction ---------------------------------------------------------------------------------------------

  /**
   * Corrige une réponse. Quiz, duel, scène et intrus : l'identifiant d'une nuance. Trier : les identifiants dans l'ordre proposé.
   * Recréer : un code couleur. « comparee » est la nuance à montrer à côté de la bonne ; pour Recréer, celle que
   * l'essai imite sans le vouloir, ou null.
   * « comparees », pour un tri : deux nuances à expliquer, dans le bon ordre. Celles que le joueur a inversées,
   * ou bien, s'il a tout juste, les deux plus difficiles à départager.
   */
  function corriger(question, reponse) {
    if (question.exercice === 'recreer') {
      const essai = hexVersLab(reponse);
      const ecartDe = (f) => ecartLab(essai, f.lab);
      const enJeu = fiches.filter((f) => f.palier <= question.paliers);
      const sosie = enJeu.reduce((a, b) => (ecartDe(b) < ecartDe(a) ? b : a));
      const imite = sosie.id !== question.cible && ecartDe(sosie) < RECREER.ecartSosie;
      const score = scoreDeLEcart(ecartDe(parId.get(question.cible)));
      return { juste: score >= RECREER.reussite, score, comparee: imite ? sosie.id : null };
    }
    if (question.exercice === 'trier') {
      const { ordre, critere } = question;
      const bienPlacees = ordre.filter((id, i) => reponse[i] === id).length;
      const i = reponse.findIndex((id, k) => k > 0 && ordre.indexOf(id) < ordre.indexOf(reponse[k - 1]));
      if (i > 0) return { juste: false, bienPlacees, comparees: [reponse[i], reponse[i - 1]] };
      const marche = ([a, b]) => (critere === 'clarte' ? Math.abs(a.oklch.l - b.oklch.l) : Math.min(avance(a.oklch.h, b.oklch.h), avance(b.oklch.h, a.oklch.h)));
      const marches = ordre.slice(1).map((id, k) => [parId.get(ordre[k]), parId.get(id)]);
      const laPlusPetite = marches.reduce((x, y) => (marche(y) < marche(x) ? y : x));
      return { juste: true, bienPlacees, comparees: laPlusPetite.map((f) => f.id) };
    }
    const cible = parId.get(question.cible);
    const autres = question.choix.filter((id) => id !== question.cible).map((id) => parId.get(id));
    const plusTrompeuse = autres.reduce((a, b) => (distance(cible, b) < distance(cible, a) ? b : a));
    const juste = reponse === question.cible;
    return { juste, comparee: juste ? plusTrompeuse.id : reponse };
  }

  // --- Comptage -----------------------------------------------------------------------------------------------

  /**
   * Combien de questions différentes ce choix offre-t-il ? Quiz, scènes et recréer : le nombre de nuances à trouver.
   * Duel : le nombre de face-à-face. Trier et intrus : le nombre d'ensembles.
   * « assez » : on s'arrête de compter dès ce nombre atteint.
   */
  function combien(exercice, { critere = null, assez = Infinity, ...options } = {}) {
    const demande = verifier(options);
    const { paliers, niveau, famille } = demande;
    const groupe = ouvertes(paliers, exercice === 'recreer' ? undefined : niveau);
    const cibles = groupe.filter((f) => famille === null || f.famille === famille);
    const telQuel = (liste) => liste;
    const compter = {
      quiz: () => cibles.filter((c) => mauvaisesReponses(c, groupe, demande, { ranger: telQuel })).length,
      scene: () => {
        const possible = (c) => [...scenes.values()].some((d) => ['couleur', 'nom'].some((s) => colorier(d, s, c, groupe, demande, { ordre: telQuel, ranger: telQuel })));
        return cibles.reduce((n, c) => (n < assez && possible(c) ? n + 1 : n), 0);
      },
      duel: () => cibles.reduce((n, c) => n + rivalesDe(c, groupe, niveau).length, 0),
      recreer: () => cibles.length,
      trier: () => {
        const gisements = gisementsDeTri(paliers, niveau, famille);
        let n = 0;
        for (const fouiller of critere ? gisements[critere] : [...gisements.clarte, ...gisements.teinte]) {
          if (n < assez) n += fouiller()?.nombre ?? 0;
        }
        return n;
      },
      intrus: () => {
        let n = 0;
        for (const f of famille ? [famille] : CATALOGUE.familles) {
          if (n >= assez) break;
          for (const { intrus: candidates } of chercherLesTrios(paliers, niveau, f)) {
            n += candidates.length;
            if (n >= assez) break;
          }
        }
        return n;
      }
    };
    return compter[exercice]();
  }

  return { quiz, duel, scene, recreer, trier, intrus, corriger, combien, peutOpposer };
}
