// Des parties entières, de la première question au bilan, sans navigateur : une page réduite au strict nécessaire suffit.

import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { decrireOptions, optionsGardees } from '../js/ecrans/jeu-libre.js';
import { nouvellePartie, partie, reprise } from '../js/ecrans/partie.js';
import { EXERCICES } from '../js/exercices/tous.js';
import { garder } from '../js/memoire.js';
import { creerGenerateur, EXERCICES as MOTEUR } from '../js/moteur/questions.js';
import { CATALOGUE, NIVEAUX, PARTIE } from '../js/reglages.js';

const nuances = JSON.parse(await readFile(new URL('../donnees/nuances.json', import.meta.url), 'utf8'));
const parId = new Map(nuances.map((n) => [n.id, n]));

// --- Une page factice -------------------------------------------------------------------------------------------

class Element {
  constructor(balise) {
    Object.assign(this, { balise, attributs: {}, enfants: [], ecouteurs: {}, dataset: {}, style: { setProperty() {} }, classList: { toggle() {} } });
  }
  get value() { return this.attributs.value; }
  setAttribute(cle, valeur) { this.attributs[cle] = String(valeur); }
  toggleAttribute(cle, mis) { mis ? (this.attributs[cle] = '') : delete this.attributs[cle]; }
  addEventListener(type, f) { this.ecouteurs[type] = f; }
  append(...enfants) { this.enfants.push(...enfants); }
}
globalThis.document = { createElement: (balise) => new Element(balise), createElementNS: (_, balise) => new Element(balise) };

const stockage = new Map();
Object.defineProperty(globalThis, 'localStorage', { value: { getItem: (cle) => stockage.get(cle) ?? null, setItem: (cle, valeur) => stockage.set(cle, valeur) } });

const tous = (e) => (e instanceof Element ? [e, ...e.enfants.flatMap(tous)] : []);
const texte = (e) => (e instanceof Element ? e.enfants.map(texte).join(' ') : e).replace(/\s+/g, ' ').trim();
const deClasse = (e, classe) => tous(e).filter((x) => x.attributs.class?.split(' ').includes(classe));
const cliquer = (e) => e.ecouteurs.click({ detail: 0 });
const boutonDit = (e, mots) => tous(e).find((x) => x.balise === 'button' && mots.test(texte(x)));

/** Hasard reproductible : les mêmes parties à chaque lancement. */
function hasardDe(graine) {
  return () => (graine = (graine * 48271) % 2147483647) / 2147483647;
}

const nouveauContexte = (graine) => ({ nuances, parId, generateur: creerGenerateur(nuances, hasardDe(graine)), partie: null, aller() {}, redessiner() {} });
const PAR_DEFAUT = { exercice: 'melange', niveau: 'facile', cibleVisible: false, famille: null, paliers: 1 };

// --- Jouer ------------------------------------------------------------------------------------------------------

/** Répond sur l'écran affiché, comme le ferait un joueur. Rend l'identifiant touché, ou null après « Valider ». */
function repondre(ecran, question) {
  const valider = boutonDit(ecran, /^Valider$/);
  if (valider) {
    cliquer(valider);
    return null;
  }
  const boutons = [...deClasse(ecran, 'couleur'), ...deClasse(ecran, 'nom')];
  assert.equal(boutons.length, question.choix.length);
  cliquer(boutons[1]);
  return question.choix[1];
}

function controlerLaQuestion(ecran, question) {
  const contexte = JSON.stringify(question);
  const affiche = texte(ecran);
  assert.doesNotMatch(affiche, /undefined|null|NaN/, contexte);
  const visibles = tous(ecran).map((x) => x.style.backgroundColor).filter(Boolean);
  const cible = parId.get(question.cible);
  switch (question.exercice) {
    case 'quiz':
    case 'duel':
      if (question.sens === 'couleur') assert.deepEqual(visibles, [cible.hex], contexte);
      else assert.ok(affiche.includes(cible.nom), contexte);
      break;
    case 'recreer':
      // La cible n'apparaît pas avant la réponse, sauf dans la variante d'initiation.
      assert.ok(affiche.includes(cible.nom), contexte);
      assert.equal(visibles.includes(cible.hex), question.cibleVisible, contexte);
      break;
    default:
      // Trier et L'intrus se jouent à l'œil : aucun nom de nuance avant la réponse.
      for (const id of question.ordre ?? question.choix) assert.ok(!affiche.includes(parId.get(id).nom), `${id} : ${contexte}`);
  }
  // Aucune couleur n'est décrite aux lecteurs d'écran d'une façon qui donnerait la réponse.
  for (const { attributs } of tous(ecran)) {
    for (const id of question.choix ?? question.ordre ?? []) assert.ok(!attributs['aria-label']?.includes(parId.get(id).nom), contexte);
  }
}

function controlerLaCorrection(ecran, resultat) {
  const { question, juste, reponse, score } = resultat;
  const contexte = JSON.stringify(resultat);
  const affiche = texte(ecran);
  assert.doesNotMatch(affiche, /undefined|null|NaN/, contexte);
  const [verdict] = deClasse(ecran, 'verdict');
  assert.match(texte(verdict), question.exercice === 'recreer' ? (juste ? /^Réussi/ : /^Manqué/) : juste ? /^Juste$/ : /^Faux$/, contexte);
  if (question.exercice === 'recreer') assert.ok(texte(verdict).includes(`${score} sur 100`), contexte);
  // Les couleurs côte à côte, une explication et un repère : après chaque réponse, juste ou fausse
  const visibles = new Set(tous(ecran).map((x) => x.style.backgroundColor).filter(Boolean));
  const attendues = question.exercice === 'recreer' ? [parId.get(question.cible).hex, reponse] : (question.ordre ?? question.choix).map((id) => parId.get(id).hex);
  assert.deepEqual([...visibles].sort(), [...new Set(attendues)].sort(), contexte);
  // Chaque légende sous la bonne couleur
  const legendee = (mots) => {
    const f = tous(ecran).find((x) => x.balise === 'figure' && texte(x).endsWith(mots));
    return f && tous(f).find((x) => x.style.backgroundColor).style.backgroundColor;
  };
  if (question.choix) {
    const reponseAttendue = juste ? undefined : parId.get(reponse).hex;
    assert.equal(legendee('votre réponse'), reponseAttendue, contexte);
    assert.equal(legendee(question.exercice === 'intrus' ? 'l\'intrus' : 'la bonne réponse'), parId.get(question.cible).hex, contexte);
  } else if (question.exercice === 'recreer') {
    assert.equal(legendee('le modèle'), parId.get(question.cible).hex, contexte);
  } else {
    // Ligne par ligne : l'ordre du joueur, puis le bon. Si tout est juste, un seul des deux.
    const lignes = question.ordre.flatMap((id, i) => (juste ? [id] : [reponse[i], id])).map((id) => parId.get(id).hex);
    assert.deepEqual(deClasse(deClasse(ecran, 'tri-corrige')[0], 'aplat').map((x) => x.style.backgroundColor), lignes, contexte);
    assert.equal(/votre ordre le bon ordre/.test(affiche), !juste, contexte);
  }
  assert.match(texte(deClasse(ecran, 'explication')[0]), /^\p{Lu}.+\.$/u, contexte);
  const repere = texte(deClasse(ecran, 'repere')[0]);
  assert.ok((question.ordre ?? [question.cible]).some((id) => repere.includes(texte(parId.get(id).repere.replace(/« /g, '«\u202f')).slice(0, 12))), `${repere} : ${contexte}`);
}

/** Joue une partie entière et rend ses résultats. */
function jouer(contexte, options) {
  nouvellePartie(contexte, options);
  const p = contexte.partie;
  while (p.question) {
    const { question } = p;
    const numero = p.resultats.length + 1;
    const ecran = partie(contexte);
    assert.equal(ecran.ambiance, 'gris');
    assert.ok(texte(ecran.contenu).startsWith(`${numero} sur ${PARTIE.questions}`), texte(ecran.contenu));
    controlerLaQuestion(ecran.contenu, question);
    const touchee = repondre(ecran.contenu, question);
    assert.equal(p.resultats.length, numero);
    const resultat = p.resultats.at(-1);
    if (touchee) assert.equal(resultat.juste, touchee === question.cible);
    const correction = partie(contexte).contenu;
    controlerLaCorrection(correction, resultat);
    cliquer(boutonDit(correction, numero < PARTIE.questions ? /^Continuer$/ : /^Voir le bilan$/));
  }
  return p.resultats;
}

function controlerLeBilan(contexte, resultats) {
  const { titre, contenu } = partie(contexte);
  assert.equal(titre, 'Bilan');
  const affiche = texte(contenu);
  assert.doesNotMatch(affiche, /undefined|null|NaN/);
  const justes = resultats.filter((r) => r.juste).length;
  assert.ok(affiche.startsWith(`${justes} sur ${PARTIE.questions}`), affiche);
  const [palette] = deClasse(contenu, 'palette');
  assert.equal(palette.enfants.length, PARTIE.questions);
  assert.equal(deClasse(contenu, 'a-revoir')[0]?.enfants.length ?? 0, PARTIE.questions - justes);
  // Chaque lien mène à une nuance qui existe
  for (const lien of tous(contenu).filter((x) => x.balise === 'a' && x.attributs.href !== '#/jeu')) {
    const [, , ...ids] = lien.attributs.href.split('/');
    assert.match(lien.attributs.href, /^#\/(nuancier\/[^/]+|comparer\/[^/]+\/[^/]+)$/);
    for (const id of ids) assert.ok(parId.has(id), lien.attributs.href);
  }
}

// --- Les tests --------------------------------------------------------------------------------------------------

test('chaque exercice du moteur a son écran', () => {
  assert.deepEqual(Object.keys(EXERCICES).sort(), [...MOTEUR].sort());
  for (const [cle, e] of Object.entries(EXERCICES)) {
    assert.equal(typeof e.nom, 'string', cle);
    for (const f of ['poser', 'corriger', 'resumer']) assert.equal(typeof e[f], 'function', `${cle} : ${f}`);
  }
});

test('des parties entières, dans tous les réglages : questions, corrections et bilan', () => {
  let parties = 0;
  const verdicts = { true: 0, false: 0 };
  for (const [i, exercice] of ['melange', ...Object.keys(EXERCICES)].entries()) {
    const contexte = nouveauContexte(100 + i);
    for (const niveau of NIVEAUX) for (const paliers of [1, 3, 6]) for (const famille of [null, 'verts', 'gris et noirs']) for (const cibleVisible of exercice === 'recreer' ? [false, true] : [false]) {
      // Les réglages passent par les mêmes contrôles que ceux du joueur
      garder('jeu-libre', { exercice, niveau, paliers, famille, cibleVisible });
      const options = optionsGardees(contexte);
      if (options.niveau !== niveau || options.famille !== famille) continue;
      const resultats = jouer(contexte, options);
      assert.equal(resultats.length, PARTIE.questions);
      for (const r of resultats) {
        verdicts[r.juste] += 1;
        const [sujet] = r.question.ordre ?? r.question.choix?.filter((id) => id !== r.question.cible) ?? [r.question.cible];
        if (famille && ['trier', 'intrus'].includes(r.question.exercice)) assert.equal(parId.get(sujet).famille, famille);
        else if (famille) assert.equal(parId.get(r.question.cible).famille, famille);
      }
      controlerLeBilan(contexte, resultats);
      if (niveau === 'facile' && !famille) {
        const sujets = resultats.map(({ question: q }) => q.exercice + [...(q.ordre ?? (q.exercice === 'intrus' ? q.choix : [q.cible]))].sort());
        assert.equal(new Set(sujets).size, PARTIE.questions, 'une question est revenue');
      }
      parties += 1;
    }
  }
  assert.ok(parties >= 80, `${parties} parties`);
  assert.ok(verdicts.true > 100 && verdicts.false > 100, JSON.stringify(verdicts));
});

test('un mélange fait tourner les cinq exercices, et laisse de côté ceux qui manquent de questions', () => {
  const contexte = nouveauContexte(200);
  const faits = jouer(contexte, PAR_DEFAUT).map((r) => r.question.exercice);
  assert.deepEqual([...new Set(faits)].sort(), Object.keys(EXERCICES).sort());
  assert.deepEqual(faits.slice(0, 5), faits.slice(5));
  // Aucun intrus n'est incontestable au niveau difficile
  const difficiles = jouer(contexte, { ...PAR_DEFAUT, niveau: 'difficile', paliers: CATALOGUE.paliers }).map((r) => r.question.exercice);
  assert.deepEqual([...new Set(difficiles)].sort(), ['duel', 'quiz', 'recreer', 'trier']);
});

test('le modèle visible ne vaut que pour une partie de « Recréer »', () => {
  const contexte = nouveauContexte(300);
  assert.ok(jouer(contexte, { ...PAR_DEFAUT, exercice: 'recreer', cibleVisible: true }).every((r) => r.question.cibleVisible));
  for (const r of jouer(contexte, { ...PAR_DEFAUT, cibleVisible: true })) assert.notEqual(r.question.cibleVisible, true);
});

test('sortir puis revenir : la même question, avec la réponse en cours', () => {
  for (const exercice of ['trier', 'recreer']) {
    const contexte = nouveauContexte(400);
    nouvellePartie(contexte, { ...PAR_DEFAUT, exercice });
    const { question } = contexte.partie;
    const premier = partie(contexte).contenu;
    if (exercice === 'trier') {
      deClasse(premier, 'bande')[0].ecouteurs.keydown({ key: 'ArrowDown', preventDefault() {} });
    } else {
      const [curseur] = tous(premier).filter((x) => x.balise === 'input');
      curseur.setAttribute('value', 60);
      Object.defineProperty(curseur, 'value', { value: '60' });
      curseur.ecouteurs.input();
    }
    assert.match(texte(reprise(contexte)), /^Reprendre à la question 1$/);
    const second = partie(contexte).contenu;
    assert.equal(contexte.partie.question, question);
    cliquer(boutonDit(second, /^Valider$/));
    const [{ reponse }] = contexte.partie.resultats;
    if (exercice === 'trier') {
      const [a, b, ...reste] = question.presentation;
      assert.deepEqual(reponse, [b, a, ...reste]);
    } else {
      assert.doesNotMatch(reponse, /^#(..)\1\1$/, 'la couleur réglée avant de sortir est perdue');
    }
  }
});

test('trier : un geste compte une fois, et une seule, au doigt, à la souris ou au clavier', () => {
  let heure = 0;
  let empeches = 0;
  const e = (plus) => ({ button: 0, pointerId: 1, clientY: 0, timeStamp: (heure += 10), preventDefault: () => (empeches += 1), ...plus });
  const HAUTEUR = 80;
  const GESTES = {
    doigt: (bande, chemin = 0) => {
      bande.ecouteurs.pointerdown(e());
      bande.ecouteurs.touchstart(e());
      if (chemin) for (const part of [0.5, 1]) bande.ecouteurs.pointermove(e({ clientY: part * chemin }));
      bande.ecouteurs.pointerup(e());
      bande.ecouteurs.lostpointercapture(e());
      // Défilement empêché : le navigateur n'ajoute pas de clic
    },
    // La souris, elle, termine chaque geste par un clic, même un glissement
    souris: (bande, chemin = 0) => {
      bande.ecouteurs.pointerdown(e());
      if (chemin) bande.ecouteurs.pointermove(e({ clientY: chemin }));
      bande.ecouteurs.pointerup(e());
      bande.ecouteurs.lostpointercapture(e());
      bande.ecouteurs.click(e({ detail: 1 }));
    },
    clavier: (bande) => bande.ecouteurs.click(e({ detail: 0 }))
  };
  for (const [nom, geste] of Object.entries(GESTES)) {
    const contexte = nouveauContexte(600);
    nouvellePartie(contexte, { ...PAR_DEFAUT, exercice: 'trier' });
    const { presentation } = contexte.partie.question;
    const ecran = partie(contexte).contenu;
    const bandes = deClasse(ecran, 'bande');
    for (const bande of bandes) {
      Object.defineProperties(bande, { offsetHeight: { value: HAUTEUR }, offsetTop: { get: () => bande.dataset.rang * HAUTEUR } });
      bande.setPointerCapture = () => {};
    }
    const [a, b, c, d, f] = presentation;
    const ordre = () => contexte.partie.brouillon;
    geste(bandes[0]);
    assert.deepEqual(ordre(), presentation, `${nom} : un seul appui ne déplace rien`);
    heure += 1000;
    geste(bandes[3]);
    assert.deepEqual(ordre(), [d, b, c, a, f], `${nom} : le second échange les deux`);
    heure += 1000;
    geste(bandes[1]);
    geste(bandes[1]);
    geste(bandes[2]);
    assert.deepEqual(ordre(), [d, b, c, a, f], `${nom} : toucher deux fois la même bande la repose`);
    geste(bandes[2]);
    if (nom !== 'clavier') {
      geste(bandes[4], -4 * HAUTEUR);
      assert.deepEqual(ordre(), [f, d, b, c, a], `${nom} : glisser la dernière bande tout en haut`);
      heure += 1000;
      geste(bandes[4]);
      geste(bandes[0]);
      assert.deepEqual(ordre(), [a, d, b, c, f], `${nom} : après un glissement, les appuis comptent encore`);
    }
  }
  assert.ok(empeches > 0);
});

test('là où le doigt déplace quelque chose, le navigateur ne doit pas croire à un défilement', () => {
  // Sans cela, l'appui qui suit un geste vif ne fait qu'arrêter ce défilement : « Valider » semble ne pas répondre.
  for (const [exercice, classe, nombre] of [['trier', 'bande', 5], ['recreer', 'curseur', 3]]) {
    const contexte = nouveauContexte(700);
    nouvellePartie(contexte, { ...PAR_DEFAUT, exercice });
    const zones = deClasse(partie(contexte).contenu, classe);
    assert.equal(zones.length, nombre);
    for (const zone of zones) {
      let empeche = false;
      zone.ecouteurs.touchstart({ preventDefault: () => (empeche = true) });
      assert.ok(empeche, classe);
    }
  }
});

test('un choix gardé par une version précédente, ou abîmé, reste jouable', () => {
  const contexte = nouveauContexte(500);
  for (const abime of [{ exercice: 'duel', niveau: 'moyen', famille: null, paliers: 2 }, { exercice: 'scene' }, { paliers: 99, famille: 'turquoises' }, 'n\'importe quoi', null, []]) {
    garder('jeu-libre', abime);
    const options = optionsGardees(contexte);
    assert.deepEqual(Object.keys(options).sort(), Object.keys(PAR_DEFAUT).sort());
    assert.doesNotMatch(decrireOptions(options), /undefined|null/);
    assert.equal(jouer(contexte, options).length, PARTIE.questions);
  }
  garder('jeu-libre', { exercice: 'duel', niveau: 'moyen', famille: null, paliers: 2 });
  assert.deepEqual(optionsGardees(contexte), { exercice: 'duel', niveau: 'moyen', cibleVisible: false, famille: null, paliers: 2 });
  // D'autres sites partagent ce stockage : tout ce que garde l'appli porte son préfixe.
  assert.deepEqual([...stockage.keys()], ['nuancier.jeu-libre']);
});
