import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { ecart, hexVersLab, hexVersOklch, hexVersTsl, tslVersHex } from '../js/moteur/couleur.js';
import { creerGenerateur, EXERCICES, scoreDeLEcart } from '../js/moteur/questions.js';
import { lireLesScenes } from '../js/moteur/scenes.js';
import { CATALOGUE, ECARTS, FOND, INTRUS, NIVEAUX, PARTIE, RECREER, SCENE, SOURCES, TERRAIN, TRIER, VARIETE_MINIMALE } from '../js/reglages.js';

// Les contrôles recalculent tout à partir du catalogue, sans rien demander au générateur.
const nuances = JSON.parse(await readFile(new URL('../donnees/nuances.json', import.meta.url), 'utf8'));
const parId = new Map(nuances.map((n) => [n.id, n]));
const scenes = lireLesScenes(JSON.parse(await readFile(new URL('../donnees/scenes.json', import.meta.url), 'utf8')), nuances);
const memoire = new Map();
function distance(a, b) {
  const cle = a < b ? `${a} ${b}` : `${b} ${a}`;
  if (!memoire.has(cle)) memoire.set(cle, ecart(parId.get(a).hex, parId.get(b).hex));
  return memoire.get(cle);
}

const NOMBRE = 10_000;
const BANDES = { facile: [ECARTS.moyen, Infinity], moyen: [ECARTS.difficile, ECARTS.moyen], difficile: [ECARTS.voisines, ECARTS.difficile] };
const dansLaBande = (e, niveau) => e >= BANDES[niveau][0] && e < BANDES[niveau][1];
const admise = (n) => n.statut === 'arbitré' || (n.ecartSources !== null && n.ecartSources < SOURCES.accordDifficile);
const ouvertes = ({ paliers, niveau }) => nuances.filter((n) => n.palier <= paliers && (niveau !== 'difficile' || admise(n)));
const paires = (ids) => ids.flatMap((a, i) => ids.slice(i + 1).map((b) => [a, b]));
const membresDe = new Map(CATALOGUE.familles.map((f) => [f, nuances.filter((n) => n.famille === f).map((n) => n.id)]));
/** Une nuance ressemble à une famille si elle est proche d'une seule de ses nuances. */
const ressembleA = (id, famille) => membresDe.get(famille).some((x) => distance(x, id) < INTRUS.ecartFamille);

/** Hasard reproductible : une même graine redonne les mêmes questions. */
function hasardDe(graine) {
  let etat = graine;
  return () => {
    etat = (etat + 0x6d2b79f5) | 0;
    let t = Math.imul(etat ^ (etat >>> 15), 1 | etat);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

/** 10 000 questions d'un exercice : tous les paliers, tous les niveaux, avec ou sans famille imposée. */
function fabriquer(exercice, graine) {
  const hasard = hasardDe(graine);
  const generateur = creerGenerateur(nuances, hasard, scenes);
  const questions = [];
  while (questions.length < NOMBRE) {
    const options = {
      paliers: 1 + Math.floor(hasard() * CATALOGUE.paliers),
      niveau: NIVEAUX[Math.floor(hasard() * NIVEAUX.length)],
      famille: hasard() < 0.4 ? CATALOGUE.familles[Math.floor(hasard() * CATALOGUE.familles.length)] : null
    };
    const question = generateur[exercice](options);
    if (question) questions.push({ question, options });
  }
  return { generateur, questions };
}

/** Règles communes aux questions à choix. */
function controlerLesChoix({ question, options }, combien) {
  const contexte = JSON.stringify(question);
  assert.equal(question.niveau, options.niveau, contexte);
  assert.equal(new Set(question.choix).size, combien, contexte);
  assert.ok(question.choix.includes(question.cible), contexte);
  const permises = new Set(ouvertes(options).map((n) => n.id));
  for (const id of question.choix) assert.ok(permises.has(id), `${id} n'est pas ouverte : ${contexte}`);
  for (const [a, b] of paires(question.choix)) assert.ok(distance(a, b) >= ECARTS.voisines, `voisines opposées : ${contexte}`);
}

/** Une seule réponse est jugée bonne, et c'est la cible. */
function controlerLaReponseUnique(generateur, question) {
  const bonnes = question.choix.filter((id) => generateur.corriger(question, id).juste);
  assert.deepEqual(bonnes, [question.cible], JSON.stringify(question));
}

/** Chaque nuance peut-elle avoir son objet ? */
const montrables = (ids, objets) => ids.length === 0 || objets.some((o) => o.nuances.has(ids[0]) && montrables(ids.slice(1), objets.filter((x) => x !== o)));

/** Une scène pouvait-elle montrer une autre nuance de la même famille ? Toutes les combinaisons sont essayées. */
function parentePossible({ cible, niveau, scene }, options) {
  const { objets } = scenes.get(scene);
  const [admises, famille] = [ouvertes(options).map((n) => n.id).filter((id) => id !== cible && distance(cible, id) >= BANDES[niveau][0]), parId.get(cible).famille];
  const completer = (prises, reste) => {
    if (!montrables([cible, ...prises], objets)) return false;
    if (prises.length === SCENE.objets - 1) return prises.some((id) => dansLaBande(distance(cible, id), niveau));
    return reste.some((id, i) => prises.every((p) => distance(p, id) >= ECARTS.voisines) && completer([...prises, id], reste.slice(i + 1)));
  };
  return admises.filter((id) => parId.get(id).famille === famille).some((parente) => completer([parente], admises.filter((id) => id !== parente)));
}

const autresQue = (question) => question.choix.filter((id) => id !== question.cible);
const plusProche = (question) => Math.min(...autresQue(question).map((id) => distance(question.cible, id)));

test('quiz : 10 000 questions', () => {
  const { generateur, questions } = fabriquer('quiz', 1);
  const places = [0, 0, 0, 0];
  const sens = { nom: 0, couleur: 0 };
  for (const { question, options } of questions) {
    controlerLesChoix({ question, options }, 4);
    controlerLaReponseUnique(generateur, question);
    assert.ok(dansLaBande(plusProche(question), options.niveau), JSON.stringify(question));
    const { famille } = parId.get(question.cible);
    if (options.famille) assert.equal(famille, options.famille);
    // Une mauvaise réponse de la même famille, dès que les paliers ouverts le permettent
    if (!autresQue(question).some((id) => parId.get(id).famille === famille)) {
      const parentes = ouvertes(options).filter(
        (n) => n.id !== question.cible && n.famille === famille && distance(n.id, question.cible) >= BANDES[options.niveau][0]
      );
      assert.deepEqual(parentes.map((n) => n.id), [], `une parente était possible : ${JSON.stringify(question)}`);
    }
    places[question.choix.indexOf(question.cible)] += 1;
    sens[question.sens] += 1;
  }
  // La bonne réponse n'a pas de place favorite, et les deux sens sont aussi fréquents.
  for (const n of places) assert.ok(Math.abs(n / NOMBRE - 0.25) < 0.025, `places : ${places}`);
  assert.ok(Math.abs(sens.nom / NOMBRE - 0.5) < 0.03, JSON.stringify(sens));
});

test('duel : 10 000 questions', () => {
  const { generateur, questions } = fabriquer('duel', 2);
  let premiere = 0;
  for (const { question, options } of questions) {
    controlerLesChoix({ question, options }, 2);
    controlerLaReponseUnique(generateur, question);
    assert.ok(dansLaBande(plusProche(question), options.niveau), JSON.stringify(question));
    if (options.famille) assert.equal(parId.get(question.cible).famille, options.famille);
    // Au niveau facile, un duel entre deux familles n'arrive que si la famille n'offre aucun adversaire.
    const [cible, rivale] = [question.cible, autresQue(question)[0]].map((id) => parId.get(id));
    if (options.niveau === 'facile' && cible.famille !== rivale.famille) {
      const parentes = ouvertes(options).filter((n) => n.famille === cible.famille && dansLaBande(distance(n.id, cible.id), 'facile'));
      assert.deepEqual(parentes.map((n) => n.id), [], JSON.stringify(question));
    }
    premiere += question.choix[0] === question.cible ? 1 : 0;
  }
  assert.ok(Math.abs(premiere / NOMBRE - 0.5) < 0.03, `la bonne réponse vient en premier ${premiere} fois`);
});

test('scènes : 10 000 questions', () => {
  const { generateur, questions } = fabriquer('scene', 23);
  const sens = { nom: 0, couleur: 0 };
  const parScene = new Map([...scenes.keys()].map((id) => [id, 0]));
  const porteurs = new Map();
  let sansParente = 0;
  for (const { question, options } of questions) {
    const contexte = JSON.stringify(question);
    const [objets, portees] = [Object.keys(question.objets), Object.values(question.objets)];
    controlerLesChoix({ question, options }, question.sens === 'nom' ? SCENE.objets : 4);
    controlerLaReponseUnique(generateur, question);
    assert.ok(dansLaBande(plusProche(question), options.niveau), contexte);
    const { famille } = parId.get(question.cible);
    if (options.famille) assert.equal(famille, options.famille, contexte);
    // Chaque objet en couleur existe dans la scène, et peut porter la sienne sans surprendre.
    const objet = (id) => scenes.get(question.scene).objets.find((o) => o.id === id);
    for (const [id, nuance] of Object.entries(question.objets)) assert.ok(objet(id).nuances.has(nuance), contexte);
    if (question.sens === 'nom') {
      assert.deepEqual([...portees].sort(), [...question.choix].sort(), contexte);
      if (!autresQue(question).some((id) => parId.get(id).famille === famille)) assert.ok(!parentePossible(question, options), `une parente était possible : ${contexte}`);
    } else {
      assert.deepEqual(portees, [question.cible], contexte);
      // Les quatre noms conviennent à l'objet : aucun ne s'élimine tout seul.
      for (const id of question.choix) assert.ok(objet(objets[0]).nuances.has(id), contexte);
      const parentes = [...objet(objets[0]).nuances].filter((id) => id !== question.cible && parId.get(id).famille === famille && distance(id, question.cible) >= BANDES[options.niveau][0]);
      if (!autresQue(question).some((id) => parId.get(id).famille === famille)) {
        const permises = new Set(ouvertes(options).map((n) => n.id));
        assert.deepEqual(parentes.filter((id) => permises.has(id)), [], `une parente était possible : ${contexte}`);
      }
    }
    if (options.paliers > 2 && !autresQue(question).some((id) => parId.get(id).famille === famille)) sansParente += 1;
    sens[question.sens] += 1;
    parScene.set(question.scene, parScene.get(question.scene) + 1);
    const porteur = `${question.scene} ${objets.find((id) => question.objets[id] === question.cible)}`;
    porteurs.set(porteur, (porteurs.get(porteur) ?? 0) + 1);
  }
  assert.ok(Math.abs(sens.nom / NOMBRE - 0.5) < 0.05, JSON.stringify(sens));
  for (const n of parScene.values()) assert.ok(Math.abs(n / NOMBRE - 1 / scenes.size) < 0.05, JSON.stringify([...parScene]));
  // Chaque objet est tour à tour la bonne réponse.
  assert.equal(porteurs.size, [...scenes.values()].reduce((n, s) => n + s.objets.length, 0));
  assert.ok(Math.min(...porteurs.values()) >= 40, JSON.stringify([...porteurs]));
  assert.ok(sansParente < 0.15 * NOMBRE, `${sansParente} questions sans autre nuance de la même famille`);
});

test('une scène d\'un seul objet ne pose qu\'une des deux questions', () => {
  const [{ objets, ...reste }] = scenes.values();
  const generateur = creerGenerateur(nuances, hasardDe(29), new Map([[reste.id, { ...reste, objets: objets.filter((o) => o.id === 'tente') }]]));
  assert.ok(generateur.combien('scene') > 100);
  assert.equal(generateur.scene({ sens: 'nom' }), null);
  for (let i = 0; i < 100; i++) assert.equal(generateur.scene().sens, 'couleur');
});

test('mode terrain : 10 000 questions', () => {
  // Les limites du cahier des charges et du point 18 du plan
  assert.ok(TERRAIN.ecart <= 3 && TERRAIN.marge >= 2);
  const hasard = hasardDe(24);
  const generateur = creerGenerateur(nuances, hasard, scenes);
  let [somme, nombre, immobiles] = [0, 0, 0];
  for (let i = 0; i < NOMBRE; i++) {
    const options = { niveau: NIVEAUX[i % 3], terrain: true };
    const question = generateur[TERRAIN.exercices[Math.floor(i / 3) % TERRAIN.exercices.length]](options);
    const contexte = JSON.stringify(question);
    // Toutes les couleurs que l'on voit s'écartent, et elles seules : les autres réponses ne sont que des noms.
    const montrees = question.exercice === 'duel' || question.sens === 'nom' ? question.choix : [question.cible];
    assert.deepEqual(Object.keys(question.terrain).sort(), [...montrees].sort(), contexte);
    for (const id of montrees) {
      const e = ecart(question.terrain[id], parId.get(id).hex);
      assert.ok(e <= TERRAIN.ecart, contexte);
      // Nettement plus proche du bon nom que de tout autre. À plus de 15 de la référence, une nuance est hors de cause.
      for (const n of nuances) if (n.id !== id && distance(n.id, id) < 15) assert.ok(ecart(question.terrain[id], n.hex) >= TERRAIN.marge * e, `${n.id} : ${contexte}`);
      // Et chaque nom va nettement mieux à sa couleur qu'aux autres couleurs de la question.
      for (const autre of montrees) {
        if (autre === id) continue;
        assert.ok(ecart(question.terrain[autre], parId.get(id).hex) >= TERRAIN.marge * e, contexte);
        assert.ok(ecart(question.terrain[autre], question.terrain[id]) >= ECARTS.voisines, contexte);
      }
      somme += e;
      nombre += 1;
      immobiles += e < 0.5 ? 1 : 0;
    }
  }
  assert.ok(somme / nombre > 2.3, `écart moyen : ${(somme / nombre).toFixed(2)}`);
  assert.ok(immobiles < 0.005 * nombre, `${immobiles} couleurs sur ${nombre} n'ont pas bougé`);
});

test('hors du mode terrain, une question montre les références', () => {
  const generateur = creerGenerateur(nuances, hasardDe(25), scenes);
  for (const exercice of EXERCICES) for (const options of [{}, { terrain: false }]) assert.ok(!('terrain' in generateur[exercice](options)), exercice);
  // Un duel imposé entre deux nuances confondues peut, lui aussi, se jouer en mode terrain.
  assert.deepEqual(Object.keys(generateur.duel({ cible: 'vert-canard', adversaire: 'bleu-petrole', terrain: true }).terrain).sort(), ['bleu-petrole', 'vert-canard']);
});

test('sans dessins, pas de question de scène, et les autres exercices n\'en souffrent pas', () => {
  const generateur = creerGenerateur(nuances, hasardDe(26));
  assert.equal(generateur.scene(), null);
  assert.equal(generateur.combien('scene'), 0);
  assert.ok(generateur.quiz());
});

test('recréer la couleur : 10 000 questions', () => {
  const { generateur, questions } = fabriquer('recreer', 3);
  for (const { question, options } of questions) {
    const contexte = JSON.stringify(question);
    const cible = parId.get(question.cible);
    assert.ok(cible.palier <= options.paliers, contexte);
    // Le départ est un gris, trop loin de la cible pour rapporter un seul point
    const depart = tslVersHex(question.depart);
    assert.match(depart, /^#(..)\1\1$/, contexte);
    assert.equal(generateur.corriger(question, depart).score, 0, contexte);
    // et il se détache du gris de l'écran
    assert.ok(ecart(depart, FOND) >= RECREER.ecartFond, contexte);
    // La teinte de départ, invisible, ne trahit pas la bonne
    const { teinte, saturation } = hexVersTsl(cible.hex);
    const detour = Math.abs(teinte - question.depart.teinte) % 360;
    if (saturation > 0) assert.ok(Math.min(detour, 360 - detour) >= RECREER.ecartTeinte - 1, contexte);
    // La cible exacte vaut 100
    assert.deepEqual(generateur.corriger(question, cible.hex), { juste: true, score: 100, comparee: null });
  }
});

test('trier : 10 000 questions, un seul ordre accepté sur les 120 possibles', () => {
  const permutations = (l) => (l.length < 2 ? [l] : l.flatMap((x, i) => permutations(l.toSpliced(i, 1)).map((r) => [x, ...r])));
  const ordres = permutations([0, 1, 2, 3, 4]);
  assert.equal(ordres.length, 120);
  assert.ok(TRIER.arcTeinte <= 180, 'au-delà d\'un demi-tour, l\'ordre inverse serait le plus court');
  const { generateur, questions } = fabriquer('trier', 4);
  const compte = { clarte: 0, teinte: 0 };
  const mesures = new Map(nuances.map((n) => {
    const [l, a, b] = hexVersLab(n.hex);
    return [n.id, { ...hexVersOklch(n.hex), clarteLab: l, teinteLab: ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360 }];
  }));

  for (const { question, options } of questions) {
    const contexte = JSON.stringify(question);
    const { ordre, presentation, critere, sens } = question;
    compte[critere] += 1;
    assert.equal(ordre.length, TRIER.nuances, contexte);
    assert.deepEqual([...presentation].sort(), [...ordre].sort(), contexte);
    assert.notDeepEqual(presentation, ordre, 'présentée déjà rangée');
    for (const [a, b] of paires(ordre)) assert.ok(distance(a, b) >= ECARTS.voisines, contexte);
    for (const id of ordre) assert.ok(ouvertes(options).some((n) => n.id === id), contexte);
    if (question.famille) for (const id of ordre) assert.equal(parId.get(id).famille, question.famille, contexte);

    const acceptes = ordres.filter((o) => generateur.corriger(question, o.map((i) => presentation[i])).juste);
    assert.equal(acceptes.length, 1, contexte);

    const m = ordre.map((id) => mesures.get(id));
    const seuils = critere === 'clarte' && !question.famille ? TRIER.clarteMixte : TRIER[critere];
    let pas;
    if (critere === 'clarte') {
      // Remis de la plus claire à la plus sombre, l'ordre est le même pour les deux mesures de clarté.
      const l = sens.de === 'claire' ? m : m.toReversed();
      assert.ok(l.every((x, i) => i === 0 || x.clarteLab < l[i - 1].clarteLab), contexte);
      pas = l.slice(1).map((x, i) => l[i].l - x.l);
    } else {
      assert.notEqual(sens.de, sens.vers, contexte);
      assert.equal(sens.de, parId.get(ordre[0]).famille, contexte);
      assert.equal(sens.vers, parId.get(ordre[4]).famille, contexte);
      // Dans un sens ou dans l'autre, on tourne toujours du même côté, et d'un demi-tour au plus.
      const tours = [m, m.toReversed()].map((l) => l.slice(1).map((x, i) => (x.h - l[i].h + 360) % 360));
      pas = tours.find((t) => t.reduce((s, x) => s + x, 0) <= TRIER.arcTeinte);
      assert.ok(pas, contexte);
      // La teinte mesurée autrement (CIELAB) tourne dans le même sens, sans hésiter
      const memeSens = tours.indexOf(pas) === 0 ? m : m.toReversed();
      const pasLab = memeSens.slice(1).map((x, i) => (x.teinteLab - memeSens[i].teinteLab + 360) % 360);
      assert.ok(pasLab.every((p) => p >= seuils[options.niveau] / 2 - 1e-9 && p < 180), `${pasLab} : ${contexte}`);
    }
    assert.ok(Math.min(...pas) >= seuils[options.niveau] - 1e-9, `${Math.min(...pas)} : ${contexte}`);
  }
  assert.ok(compte.clarte > 1000 && compte.teinte > 1000, JSON.stringify(compte));
});

test('l\'intrus : 10 000 questions, un seul intrus défendable', () => {
  const { generateur, questions } = fabriquer('intrus', 5);
  for (const { question, options } of questions) {
    const contexte = JSON.stringify(question);
    controlerLesChoix({ question, options }, 4);
    controlerLaReponseUnique(generateur, question);
    assert.ok(dansLaBande(plusProche(question), options.niveau), contexte);
    // Par la famille, un seul intrus : celui dont les trois autres vont ensemble.
    const parFamille = question.choix.filter((id) => {
      const familles = new Set(question.choix.filter((x) => x !== id).map((x) => parId.get(x).famille));
      return familles.size === 1 && !familles.has(parId.get(id).famille);
    });
    assert.deepEqual(parFamille, [question.cible], contexte);
    // Par l'œil, le même : les trois autres ont chacune une proche parente dans le groupe, lui non.
    const isolement = (id, groupe) => Math.min(...groupe.filter((x) => x !== id).map((x) => distance(id, x)));
    const trio = autresQue(question);
    for (const id of trio) {
      assert.ok(isolement(question.cible, question.choix) >= INTRUS.marge * isolement(id, trio) - 1e-9, contexte);
    }
    // Il ne ressemble à aucune nuance de la famille des trois autres, même absente de la question ; et aucune des trois à la sienne.
    assert.ok(!ressembleA(question.cible, question.famille), contexte);
    for (const id of trio) assert.ok(!ressembleA(id, parId.get(question.cible).famille), `${id} : ${contexte}`);
  }
});

test('le compte des questions est exact : quiz et duel', () => {
  const generateur = creerGenerateur(nuances, hasardDe(6), scenes);
  let vides = 0;
  for (let paliers = 1; paliers <= CATALOGUE.paliers; paliers++) {
    for (const niveau of NIVEAUX) {
      const groupe = ouvertes({ paliers, niveau }).map((n) => n.id);
      for (const famille of [null, ...CATALOGUE.familles]) {
        const cibles = groupe.filter((id) => !famille || parId.get(id).famille === famille);
        const options = { paliers, niveau, famille };
        const duels = cibles.flatMap((c) => {
          const rivales = groupe.filter((x) => x !== c && dansLaBande(distance(c, x), niveau));
          // Au niveau facile, on reste dans la famille dès qu'elle offre un adversaire.
          const parentes = rivales.filter((x) => parId.get(x).famille === parId.get(c).famille);
          return niveau === 'facile' && parentes.length ? parentes : rivales;
        }).length;
        assert.equal(generateur.combien('duel', options), duels, `duel ${paliers} ${niveau} ${famille}`);
        assert.equal(generateur.duel(options) !== null, duels > 0, `duel ${paliers} ${niveau} ${famille}`);
        const quiz = cibles.filter((c) => {
          const l = groupe.filter((x) => x !== c && distance(c, x) >= BANDES[niveau][0]);
          return l.some((a) => dansLaBande(distance(c, a), niveau) && l.some((b) => b !== a && distance(a, b) >= ECARTS.voisines &&
            l.some((d) => d !== a && d !== b && distance(a, d) >= ECARTS.voisines && distance(b, d) >= ECARTS.voisines)));
        }).length;
        assert.equal(generateur.combien('quiz', options), quiz, `quiz ${paliers} ${niveau} ${famille}`);
        assert.equal(generateur.quiz(options) !== null, quiz > 0, `quiz ${paliers} ${niveau} ${famille}`);
        vides += duels ? 0 : 1;
      }
    }
  }
  assert.ok(vides > 0, 'le contrôle doit aussi rencontrer des choix sans question');
});

test('le compte des questions est exact : scènes', () => {
  const generateur = creerGenerateur(nuances, hasardDe(27), scenes);
  for (const paliers of [1, 2, 6]) for (const niveau of NIVEAUX) for (const famille of [null, ...CATALOGUE.familles]) {
    // Une à une : cette nuance se fait-elle trouver dans une scène, à ce niveau ?
    const trouvables = ouvertes({ paliers, niveau }).filter((n) => (!famille || n.famille === famille) && generateur.scene({ paliers, niveau, famille, cible: n.id }) !== null);
    assert.equal(generateur.combien('scene', { paliers, niveau, famille }), trouvables.length, `${paliers} ${niveau} ${famille}`);
  }
});

test('au fil d\'une partie, on change de scène', () => {
  const generateur = creerGenerateur(nuances, hasardDe(28), scenes);
  for (let partie = 0; partie < 50; partie++) {
    const posees = [];
    while (posees.length < 2 * scenes.size) posees.push(generateur.scene({ posees }));
    for (const id of scenes.keys()) assert.equal(posees.filter((q) => q.scene === id).length, 2, posees.map((q) => q.scene).join());
  }
});

test('le compte des questions est exact : trier', () => {
  const generateur = creerGenerateur(nuances, hasardDe(13), scenes);
  const mesures = nuances.map((n) => {
    const [l, a, b] = hexVersLab(n.hex);
    return { id: n.id, famille: n.famille, palier: n.palier, ...hexVersOklch(n.hex), clarteLab: l, teinteLab: ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360 };
  });
  const tour = (de, vers) => (vers - de + 360) % 360;
  const enClarte = (seuil) => (a, b) => a.l - b.l >= seuil && a.clarteLab - b.clarteLab >= 60 * seuil && distance(a.id, b.id) >= ECARTS.voisines;
  const enTeinte = (seuil) => (a, b) => {
    const lab = tour(a.teinteLab, b.teinteLab);
    return tour(a.h, b.h) >= seuil && tour(a.h, b.h) < 180 && lab >= seuil / 2 && lab < 180 && distance(a.id, b.id) >= ECARTS.voisines;
  };
  // Les suites de 5 nuances, écrites une à une : chacune peut suivre la précédente, et la suite entière convient.
  function* suites(liste, suit, convient, debut = []) {
    if (debut.length === TRIER.nuances) {
      if (convient(debut)) yield debut;
      return;
    }
    for (const n of liste) if (debut.length === 0 || suit(debut.at(-1), n)) yield* suites(liste, suit, convient, [...debut, n]);
  }
  /** Un ordre où chaque pas suffit aussi au niveau plus facile appartient à ce niveau-là. */
  function compter(liste, suivre, seuils, niveau, convient = () => true) {
    if (!seuils[niveau] || liste.length < TRIER.nuances) return 0;
    const plusFacile = seuils[NIVEAUX[NIVEAUX.indexOf(niveau) - 1]];
    let n = 0;
    for (const s of suites(liste, suivre(seuils[niveau]), convient)) {
      if (!plusFacile || !s.every((x, i) => i === 0 || suivre(plusFacile)(s[i - 1], x))) n += 1;
    }
    return n;
  }
  const vus = [];
  for (const [paliers, niveau] of [[1, 'facile'], [1, 'moyen'], [2, 'facile'], [2, 'moyen'], [6, 'difficile']]) {
    const ids = new Set(ouvertes({ paliers, niveau }).map((n) => n.id));
    const groupe = mesures.filter((n) => ids.has(n.id));
    const parFamille = Object.fromEntries(CATALOGUE.familles.map((f) => [f, compter(groupe.filter((n) => n.famille === f), enClarte, TRIER.clarte, niveau)]));
    const clarte = compter(groupe, enClarte, TRIER.clarteMixte, niveau) + Object.values(parFamille).reduce((s, n) => s + n, 0);
    const colorees = groupe.filter((n) => TRIER.familles.includes(n.famille) && n.c >= TRIER.chromaTeinte);
    const unDemiTourAuPlus = (s) => s.slice(1).reduce((t, x, i) => t + tour(s[i].h, x.h), 0) <= TRIER.arcTeinte && s[0].famille !== s.at(-1).famille;
    const teinte = compter(colorees, enTeinte, TRIER.teinte, niveau, unDemiTourAuPlus);
    const cas = `palier ${paliers}, ${niveau}`;
    assert.equal(generateur.combien('trier', { paliers, niveau, critere: 'clarte' }), clarte, `clarté, ${cas}`);
    assert.equal(generateur.combien('trier', { paliers, niveau, critere: 'teinte' }), teinte, `teinte, ${cas}`);
    assert.equal(generateur.combien('trier', { paliers, niveau }), clarte + teinte, cas);
    for (const [famille, n] of Object.entries(parFamille)) assert.equal(generateur.combien('trier', { paliers, niveau, famille }), n, `${famille}, ${cas}`);
    vus.push([clarte, teinte]);
  }
  assert.ok(vus.some(([c]) => c > 100) && vus.some(([, t]) => t > 100), JSON.stringify(vus));
});

test('le compte des questions est exact : l\'intrus', () => {
  const generateur = creerGenerateur(nuances, hasardDe(17), scenes);
  for (const { paliers, niveau } of [{ paliers: 1, niveau: 'facile' }, { paliers: 2, niveau: 'facile' }, { paliers: 3, niveau: 'moyen' }]) {
    // Toutes les façons d'associer trois nuances d'une famille à une étrangère, vérifiées une à une.
    const groupe = ouvertes({ paliers, niveau }).map((n) => n.id);
    let attendu = 0;
    for (const [famille, membres] of membresDe) {
      const presents = membres.filter((id) => groupe.includes(id));
      for (const [i, a] of presents.entries()) for (const [j, b] of presents.entries()) for (const c of presents.slice(j + 1)) {
        if (i >= j) continue;
        const trio = [a, b, c];
        for (const seul of groupe) {
          const sienne = parId.get(seul).famille;
          if (sienne === famille || paires([...trio, seul]).some(([x, y]) => distance(x, y) < ECARTS.voisines)) continue;
          const isolement = Math.min(...trio.map((x) => distance(x, seul)));
          const dansLeTrio = Math.max(...trio.map((x) => Math.min(...trio.filter((y) => y !== x).map((y) => distance(x, y)))));
          if (dansLaBande(isolement, niveau) && isolement >= INTRUS.marge * dansLeTrio && !ressembleA(seul, famille) && !trio.some((x) => ressembleA(x, sienne))) attendu += 1;
        }
      }
    }
    assert.ok(attendu > 0);
    assert.equal(generateur.combien('intrus', { paliers, niveau }), attendu, `palier ${paliers}, ${niveau}`);
  }
});

test('compter jusqu\'à « assez » donne la même réponse que tout compter', () => {
  const [presse, complet] = [creerGenerateur(nuances, hasardDe(18), scenes), creerGenerateur(nuances, hasardDe(18), scenes)];
  const vus = { assez: 0, insuffisant: 0 };
  for (const exercice of EXERCICES) for (const niveau of NIVEAUX) for (const famille of [null, ...CATALOGUE.familles]) for (const paliers of [1, 2, 3, 6]) {
    const options = { paliers, niveau, famille };
    const total = complet.combien(exercice, options);
    const suffit = presse.combien(exercice, { ...options, assez: VARIETE_MINIMALE }) >= VARIETE_MINIMALE;
    assert.equal(suffit, total >= VARIETE_MINIMALE, `${exercice} ${JSON.stringify(options)} : ${total}`);
    vus[suffit ? 'assez' : 'insuffisant'] += 1;
  }
  assert.ok(vus.assez > 100 && vus.insuffisant > 100, JSON.stringify(vus));
});

test('chaque exercice a assez de questions dès le palier 1, et n\'en perd jamais ensuite', () => {
  const generateur = creerGenerateur(nuances, hasardDe(14), scenes);
  for (const exercice of EXERCICES) {
    for (const niveau of NIVEAUX) {
      const comptes = Array.from({ length: CATALOGUE.paliers }, (_, i) => generateur.combien(exercice, { paliers: i + 1, niveau }));
      if (niveau === 'facile') assert.ok(comptes[0] >= VARIETE_MINIMALE, `${exercice} : ${comptes}`);
      for (let i = 1; i < comptes.length; i++) assert.ok(comptes[i] >= comptes[i - 1], `${exercice} ${niveau} : ${comptes}`);
    }
  }
});

test('dès qu\'une nuance est ouverte, on peut l\'interroger en quiz, en duel et en « recréer »', () => {
  const generateur = creerGenerateur(nuances, hasardDe(7), scenes);
  for (const { id, palier } of nuances) {
    for (let paliers = palier; paliers <= CATALOGUE.paliers; paliers++) {
      for (const exercice of ['quiz', 'duel', 'recreer']) {
        const questions = NIVEAUX.map((niveau) => generateur[exercice]({ paliers, niveau, cible: id })).filter(Boolean);
        assert.ok(questions.length > 0, `${id} en ${exercice}, palier ${paliers}`);
        for (const q of questions) assert.equal(q.cible, id);
      }
    }
  }
});

test('toutes les nuances sortent, et une même cible donne des questions variées', () => {
  const generateur = creerGenerateur(nuances, hasardDe(8), scenes);
  const sorties = new Set(Array.from({ length: 3000 }, () => generateur.quiz({ niveau: 'facile' }).cible));
  assert.equal(sorties.size, nuances.length);
  const variantes = new Set(Array.from({ length: 300 }, () => [...generateur.quiz({ paliers: 3, niveau: 'moyen', cible: 'vert-canard' }).choix].sort().join()));
  assert.ok(variantes.size >= 30, `${variantes.size} variantes pour vert canard`);
});

test('une nuance déjà demandée ne revient pas tant qu\'il en reste d\'autres', () => {
  const generateur = creerGenerateur(nuances, hasardDe(15), scenes);
  for (const exercice of ['quiz', 'duel', 'recreer']) {
    const posees = [];
    for (let i = 0; i < 20; i++) posees.push(generateur[exercice]({ paliers: 1, niveau: 'facile', posees }));
    assert.equal(new Set(posees.map((q) => q.cible)).size, 20, exercice);
    // Toutes ont été vues : on en redonne une plutôt que de s'arrêter.
    assert.ok(generateur[exercice]({ paliers: 1, niveau: 'facile', posees }));
  }
});

test('une partie ne pose jamais deux fois la même question dès qu\'il y en a assez', () => {
  const generateur = creerGenerateur(nuances, hasardDe(19), scenes);
  const nuancesDe = (q) => q.ordre ?? (q.exercice === 'intrus' ? q.choix : [q.cible]);
  let reglages = 0;
  for (const exercice of EXERCICES) for (const paliers of [1, 3, 6]) for (const niveau of NIVEAUX) {
    // Pour un quiz, un duel, une scène ou « recréer », ce sont les nuances à trouver qui doivent suffire.
    const offre = generateur.combien(['trier', 'intrus', 'scene'].includes(exercice) ? exercice : 'quiz', { paliers, niveau });
    if (offre < PARTIE.questions) continue;
    reglages += 1;
    for (let partie = 0; partie < 25; partie++) {
      const posees = [];
      while (posees.length < PARTIE.questions) posees.push(generateur[exercice]({ paliers, niveau, posees }));
      const differentes = new Set(posees.map((q) => [...nuancesDe(q)].sort().join()));
      assert.equal(differentes.size, PARTIE.questions, `${exercice} palier ${paliers} ${niveau}`);
    }
  }
  assert.ok(reglages >= 25, `${reglages} réglages`);
});

test('au fil d\'une partie, « trier » et « l\'intrus » vont chercher les nuances les moins vues', () => {
  const generateur = creerGenerateur(nuances, hasardDe(20), scenes);
  const variete = (exercice, avecMemoire) => {
    let somme = 0;
    for (let partie = 0; partie < 60; partie++) {
      const posees = [];
      while (posees.length < PARTIE.questions) posees.push(generateur[exercice]({ paliers: 6, niveau: 'facile', posees: avecMemoire ? posees : [] }));
      somme += new Set(posees.flatMap((q) => q.ordre ?? q.choix)).size;
    }
    return somme / 60;
  };
  for (const exercice of ['trier', 'intrus']) {
    const [avec, sans] = [variete(exercice, true), variete(exercice, false)];
    assert.ok(avec > sans + 2, `${exercice} : ${avec.toFixed(1)} nuances différentes par partie, contre ${sans.toFixed(1)}`);
  }
});

test('duel imposé entre deux nuances souvent confondues', () => {
  const generateur = creerGenerateur(nuances, hasardDe(9), scenes);
  const q = generateur.duel({ cible: 'vert-canard', adversaire: 'bleu-petrole' });
  assert.deepEqual([...q.choix].sort(), ['bleu-petrole', 'vert-canard']);
  assert.equal(q.niveau, 'moyen');
  // Deux voisines ne s'affrontent jamais, même sur demande.
  assert.equal(generateur.duel({ cible: 'framboise', adversaire: 'pourpre' }), null);
});

test('correction : la nuance à montrer à côté de la bonne', () => {
  const generateur = creerGenerateur(nuances, hasardDe(10), scenes);
  const quiz = { exercice: 'quiz', cible: 'vert-canard', choix: ['vert-olive', 'vert-canard', 'bleu-petrole', 'fuchsia'] };
  assert.deepEqual(generateur.corriger(quiz, 'fuchsia'), { juste: false, comparee: 'fuchsia' });
  assert.deepEqual(generateur.corriger(quiz, 'vert-canard'), { juste: true, comparee: 'bleu-petrole' });
  const tri = { exercice: 'trier', critere: 'clarte', ordre: ['ivoire', 'saumon', 'vert-olive', 'vert-foret', 'bleu-marine'] };
  // Tout est juste : on montre les deux nuances les plus difficiles à départager.
  assert.deepEqual(generateur.corriger(tri, tri.ordre), { juste: true, bienPlacees: 5, comparees: ['vert-olive', 'vert-foret'] });
  assert.deepEqual(generateur.corriger(tri, ['ivoire', 'vert-olive', 'saumon', 'vert-foret', 'bleu-marine']), {
    juste: false,
    bienPlacees: 3,
    comparees: ['saumon', 'vert-olive']
  });
});

test('correction d\'un tri : les deux nuances expliquées sont toujours données dans le bon ordre', () => {
  const hasard = hasardDe(21);
  const generateur = creerGenerateur(nuances, hasard, scenes);
  const clarte = new Map(nuances.map((n) => [n.id, hexVersOklch(n.hex)]));
  for (let i = 0; i < 2000; i++) {
    const question = generateur.trier({ paliers: 1 + (i % CATALOGUE.paliers), niveau: i % 2 ? 'facile' : 'moyen' });
    const contexte = JSON.stringify(question);
    const place = (id) => question.ordre.indexOf(id);
    // Une réponse au hasard : les deux nuances se suivent dans la réponse, à l'envers.
    const reponse = question.ordre.map((id) => ({ id, cle: hasard() })).sort((a, b) => a.cle - b.cle).map((x) => x.id);
    const { juste, bienPlacees, comparees: [avant, apres] } = generateur.corriger(question, reponse);
    assert.equal(bienPlacees, reponse.filter((id, k) => place(id) === k).length);
    assert.equal(juste, bienPlacees === TRIER.nuances, contexte);
    assert.ok(place(avant) < place(apres), contexte);
    if (!juste) assert.equal(reponse.indexOf(avant), reponse.indexOf(apres) + 1, contexte);
    // La bonne réponse : ce sont les deux voisines les plus proches selon le critère du tri.
    const marche = (a, b) => {
      const [x, y] = [clarte.get(a), clarte.get(b)];
      const tour = Math.abs(x.h - y.h);
      return question.critere === 'clarte' ? Math.abs(x.l - y.l) : Math.min(tour, 360 - tour);
    };
    const [a, b] = generateur.corriger(question, question.ordre).comparees;
    assert.equal(place(b), place(a) + 1, contexte);
    const marches = question.ordre.slice(1).map((id, k) => marche(question.ordre[k], id));
    assert.ok(marche(a, b) <= Math.min(...marches) + 1e-9, contexte);
  }
});

test('recréer : si l\'essai imite une autre nuance en jeu, la correction la nomme', () => {
  const hasard = hasardDe(22);
  const generateur = creerGenerateur(nuances, hasard, scenes);
  const corriger = (cible, hex, paliers) => generateur.corriger({ exercice: 'recreer', cible, paliers }, hex);
  assert.equal(corriger('vert-canard', parId.get('bleu-petrole').hex, 6).comparee, 'bleu-petrole');
  // Une nuance d'un palier fermé n'est pas nommée : le joueur ne la connaît pas encore.
  assert.ok(parId.get('bleu-petrole').palier > 1);
  assert.notEqual(corriger('fuchsia', parId.get('bleu-petrole').hex, 1).comparee, 'bleu-petrole');
  let nommees = 0;
  for (let i = 0; i < 6000; i++) {
    const paliers = 1 + (i % CATALOGUE.paliers);
    const enJeu = nuances.filter((n) => n.palier <= paliers);
    const cible = enJeu[Math.floor(hasard() * enJeu.length)];
    const hex = tslVersHex({ teinte: Math.floor(hasard() * 361), saturation: Math.floor(hasard() * 101), luminosite: Math.floor(hasard() * 101) });
    const { juste, score, comparee } = corriger(cible.id, hex, paliers);
    const ecarts = enJeu.map((n) => ({ id: n.id, e: ecart(n.hex, hex) })).sort((a, b) => a.e - b.e);
    const attendue = ecarts[0].id !== cible.id && ecarts[0].e < RECREER.ecartSosie ? ecarts[0].id : null;
    assert.equal(comparee, attendue, `${cible.id} ${hex}`);
    assert.equal(score, scoreDeLEcart(ecart(cible.hex, hex)));
    assert.equal(juste, score >= RECREER.reussite);
    nommees += comparee ? 1 : 0;
  }
  assert.ok(nommees > 300, `${nommees} essais ressemblaient à une autre nuance`);
});

test('recréer : les mots du curseur de teinte tombent là où sont les nuances de ces familles', () => {
  for (const [mot, degres] of Object.entries(RECREER.teintes)) {
    // Écart entre le mot et chaque nuance de la famille, de −180 à 180 : le mot doit être entre les deux extrêmes.
    const ecarts = nuances.filter((n) => n.famille === `${mot}s`).map((n) => ((hexVersTsl(n.hex).teinte - degres + 540) % 360) - 180);
    assert.ok(ecarts.length > 0, mot);
    assert.ok(Math.min(...ecarts) <= 0 && Math.max(...ecarts) >= 0, `${mot} à ${degres}° : ${ecarts.map(Math.round)}`);
  }
});

test('score de « recréer » : 100 moins 4 points par unité d\'écart, jamais négatif', () => {
  for (const [e, score] of [[0, 100], [5, 80], [10, 60], [24, 4], [25, 0], [70, 0]]) assert.equal(scoreDeLEcart(e), score);
});

test('même graine, mêmes questions', () => {
  const serie = () => {
    const generateur = creerGenerateur(nuances, hasardDe(11), scenes);
    return Array.from({ length: 200 }, (_, i) => generateur[EXERCICES[i % EXERCICES.length]]({ paliers: 4, niveau: 'facile' }));
  };
  assert.deepEqual(serie(), serie());
});

test('une demande mal écrite est refusée', () => {
  const generateur = creerGenerateur(nuances, hasardDe(12), scenes);
  assert.throws(() => generateur.quiz({ niveau: 'extrême' }), /Niveau inconnu/);
  assert.throws(() => generateur.duel({ famille: 'turquoises' }), /Famille inconnue/);
  assert.throws(() => generateur.recreer({ cible: 'vert-martien' }), /Nuance inconnue/);
  assert.throws(() => generateur.trier({ paliers: 0 }), /paliers invalide/);
});
