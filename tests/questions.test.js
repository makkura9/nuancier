import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { ecart, hexVersLab, hexVersOklch, hexVersTsl, tslVersHex } from '../js/moteur/couleur.js';
import { creerGenerateur, EXERCICES, scoreDeLEcart } from '../js/moteur/questions.js';
import { CATALOGUE, ECARTS, INTRUS, NIVEAUX, RECREER, SOURCES, TRIER, VARIETE_MINIMALE } from '../js/reglages.js';

// Les contrôles recalculent tout à partir du catalogue, sans rien demander au générateur.
const nuances = JSON.parse(await readFile(new URL('../donnees/nuances.json', import.meta.url), 'utf8'));
const parId = new Map(nuances.map((n) => [n.id, n]));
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
  const generateur = creerGenerateur(nuances, hasard);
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
    // La teinte de départ, invisible, ne trahit pas la bonne
    const { teinte, saturation } = hexVersTsl(cible.hex);
    const detour = Math.abs(teinte - question.depart.teinte) % 360;
    if (saturation > 0) assert.ok(Math.min(detour, 360 - detour) >= RECREER.ecartTeinte - 1, contexte);
    // La cible exacte vaut 100
    assert.deepEqual(generateur.corriger(question, cible.hex), { juste: true, score: 100, ecart: 0 });
  }
});

test('trier : 10 000 questions, un seul ordre accepté sur les 120 possibles', () => {
  const permutations = (l) => (l.length < 2 ? [l] : l.flatMap((x, i) => permutations(l.toSpliced(i, 1)).map((r) => [x, ...r])));
  const ordres = permutations([0, 1, 2, 3, 4]);
  assert.equal(ordres.length, 120);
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
      // Dans un sens ou dans l'autre, on tourne toujours du même côté, et de moins de 200° au total.
      const tours = [m, m.toReversed()].map((l) => l.slice(1).map((x, i) => (x.h - l[i].h + 360) % 360));
      pas = tours.find((t) => t.reduce((s, x) => s + x, 0) <= TRIER.arcTeinte);
      assert.ok(pas, contexte);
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
    // Et il ne ressemble à aucune nuance de la famille des trois autres, même absente de la question.
    for (const n of nuances) {
      if (n.famille === question.famille) assert.ok(distance(n.id, question.cible) >= INTRUS.ecartFamille, `${n.id} : ${contexte}`);
    }
  }
});

test('le compte des questions est exact : quiz et duel', () => {
  const generateur = creerGenerateur(nuances, hasardDe(6));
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

test('le compte des questions est exact : trier par clarté, au palier 1', () => {
  // Toutes les combinaisons de 5 nuances parmi 20, vérifiées une à une.
  const generateur = creerGenerateur(nuances, hasardDe(13));
  const l = ouvertes({ paliers: 1, niveau: 'facile' }).map((n) => ({ id: n.id, famille: n.famille, l: hexVersOklch(n.hex).l, lab: hexVersLab(n.hex)[0] })).sort((a, b) => b.l - a.l);
  const convient = (suite, seuil) =>
    suite.every((x, i) => i === 0 || (suite[i - 1].l - x.l >= seuil && suite[i - 1].lab - x.lab >= 60 * seuil && distance(x.id, suite[i - 1].id) >= ECARTS.voisines));
  let attendu = 0;
  let combinaisons = 0;
  for (let a = 0; a < 20; a++) for (let b = a + 1; b < 20; b++) for (let c = b + 1; c < 20; c++) for (let d = c + 1; d < 20; d++) for (let e = d + 1; e < 20; e++) {
    const suite = [l[a], l[b], l[c], l[d], l[e]];
    combinaisons += 1;
    if (convient(suite, TRIER.clarteMixte.facile)) attendu += 1;
    if (new Set(suite.map((x) => x.famille)).size === 1 && convient(suite, TRIER.clarte.facile)) attendu += 1;
  }
  assert.equal(combinaisons, 15504);
  assert.equal(generateur.combien('trier', { paliers: 1, niveau: 'facile', critere: 'clarte' }), attendu);
  assert.ok(attendu > 0);
});

test('chaque exercice a assez de questions dès le palier 1, et n\'en perd jamais ensuite', () => {
  const generateur = creerGenerateur(nuances, hasardDe(14));
  for (const exercice of EXERCICES) {
    for (const niveau of NIVEAUX) {
      const comptes = Array.from({ length: CATALOGUE.paliers }, (_, i) => generateur.combien(exercice, { paliers: i + 1, niveau }));
      if (niveau === 'facile') assert.ok(comptes[0] >= VARIETE_MINIMALE, `${exercice} : ${comptes}`);
      for (let i = 1; i < comptes.length; i++) assert.ok(comptes[i] >= comptes[i - 1], `${exercice} ${niveau} : ${comptes}`);
    }
  }
});

test('dès qu\'une nuance est ouverte, on peut l\'interroger en quiz, en duel et en « recréer »', () => {
  const generateur = creerGenerateur(nuances, hasardDe(7));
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
  const generateur = creerGenerateur(nuances, hasardDe(8));
  const sorties = new Set(Array.from({ length: 3000 }, () => generateur.quiz({ niveau: 'facile' }).cible));
  assert.equal(sorties.size, nuances.length);
  const variantes = new Set(Array.from({ length: 300 }, () => [...generateur.quiz({ paliers: 3, niveau: 'moyen', cible: 'vert-canard' }).choix].sort().join()));
  assert.ok(variantes.size >= 30, `${variantes.size} variantes pour vert canard`);
});

test('une nuance déjà demandée ne revient pas tant qu\'il en reste d\'autres', () => {
  const generateur = creerGenerateur(nuances, hasardDe(15));
  for (const exercice of ['quiz', 'duel', 'recreer']) {
    const vues = [];
    for (let i = 0; i < 20; i++) vues.push(generateur[exercice]({ paliers: 1, niveau: 'facile', eviter: vues }).cible);
    assert.equal(new Set(vues).size, 20, exercice);
    // Toutes ont été vues : on en redonne une plutôt que de s'arrêter.
    assert.ok(generateur[exercice]({ paliers: 1, niveau: 'facile', eviter: vues }));
  }
});

test('duel imposé entre deux nuances souvent confondues', () => {
  const generateur = creerGenerateur(nuances, hasardDe(9));
  const q = generateur.duel({ cible: 'vert-canard', adversaire: 'bleu-petrole' });
  assert.deepEqual([...q.choix].sort(), ['bleu-petrole', 'vert-canard']);
  assert.equal(q.niveau, 'moyen');
  // Deux voisines ne s'affrontent jamais, même sur demande.
  assert.equal(generateur.duel({ cible: 'framboise', adversaire: 'pourpre' }), null);
});

test('correction : la nuance à montrer à côté de la bonne', () => {
  const generateur = creerGenerateur(nuances, hasardDe(10));
  const quiz = { exercice: 'quiz', cible: 'vert-canard', choix: ['vert-olive', 'vert-canard', 'bleu-petrole', 'fuchsia'] };
  assert.deepEqual(generateur.corriger(quiz, 'fuchsia'), { juste: false, comparee: 'fuchsia' });
  assert.deepEqual(generateur.corriger(quiz, 'vert-canard'), { juste: true, comparee: 'bleu-petrole' });
  const tri = { exercice: 'trier', ordre: ['ivoire', 'saumon', 'vert-olive', 'vert-foret', 'bleu-marine'] };
  assert.deepEqual(generateur.corriger(tri, tri.ordre), { juste: true, bienPlacees: 5, inversion: null });
  assert.deepEqual(generateur.corriger(tri, ['ivoire', 'vert-olive', 'saumon', 'vert-foret', 'bleu-marine']), {
    juste: false,
    bienPlacees: 3,
    inversion: ['saumon', 'vert-olive']
  });
});

test('score de « recréer » : 100 moins 4 points par unité d\'écart, jamais négatif', () => {
  for (const [e, score] of [[0, 100], [5, 80], [10, 60], [24, 4], [25, 0], [70, 0]]) assert.equal(scoreDeLEcart(e), score);
});

test('même graine, mêmes questions', () => {
  const serie = () => {
    const generateur = creerGenerateur(nuances, hasardDe(11));
    return Array.from({ length: 200 }, (_, i) => generateur[EXERCICES[i % EXERCICES.length]]({ paliers: 4, niveau: 'facile' }));
  };
  assert.deepEqual(serie(), serie());
});

test('une demande mal écrite est refusée', () => {
  const generateur = creerGenerateur(nuances, hasardDe(12));
  assert.throws(() => generateur.quiz({ niveau: 'extrême' }), /Niveau inconnu/);
  assert.throws(() => generateur.duel({ famille: 'turquoises' }), /Famille inconnue/);
  assert.throws(() => generateur.recreer({ cible: 'vert-martien' }), /Nuance inconnue/);
  assert.throws(() => generateur.trier({ paliers: 0 }), /paliers invalide/);
});
