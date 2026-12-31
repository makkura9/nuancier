// Des parties libres entières, de la première question au bilan.

import assert from 'node:assert/strict';
import test from 'node:test';
import { decrireOptions, jeuLibre, optionsGardees } from '../js/ecrans/jeu-libre.js';
import { nouvellePartie, partie, reprise, retrouver } from '../js/ecrans/partie.js';
import { EXERCICES } from '../js/exercices/tous.js';
import { garder } from '../js/memoire.js';
import { ecart } from '../js/moteur/couleur.js';
import { creerGenerateur, EXERCICES as MOTEUR } from '../js/moteur/questions.js';
import { progressionVide } from '../js/moteur/sauvegarde.js';
import { CATALOGUE, NIVEAUX, PARTIE, TERRAIN } from '../js/reglages.js';
import { boutonDit, cliquer, deClasse, hasardDe, nuances, parId, scenes, stockage, texte, tous } from './page-factice.js';

const nouveauContexte = (graine) => ({
  nuances, parId, scenes, generateur: creerGenerateur(nuances, hasardDe(graine), scenes), progression: progressionVide(), partie: null, seance: null,
  aujourdhui: () => 20_000, sauver() {}, aller() {}, redessiner() {}
});
const PAR_DEFAUT = { exercice: 'melange', niveau: 'facile', cibleVisible: false, terrain: false, famille: null, paliers: 1 };

/** Les objets touchables d'une scène, et la couleur de chaque zone coloriée. */
const objetsTouchables = (ecran) => tous(ecran).filter((x) => x.attributs.role === 'button');
const coloriages = (ecran) => tous(ecran).filter((x) => x.attributs.class === 'zone' && !/^#(..)\1\1$/.test(x.attributs.fill)).map((x) => x.attributs.fill);
/** La couleur sous laquelle une question montre une nuance. */
const montree = (question, id) => question.terrain?.[id] ?? parId.get(id).hex;

// --- Jouer ------------------------------------------------------------------------------------------------------

/** Répond sur l'écran affiché, comme le ferait un joueur. Rend l'identifiant touché, ou null après « Valider ». */
function repondre(ecran, question) {
  const valider = boutonDit(ecran, /^Valider$/);
  if (valider) {
    cliquer(valider);
    return null;
  }
  if (question.exercice === 'scene' && question.sens === 'nom') {
    assert.equal(objetsTouchables(ecran).length, question.choix.length);
    const [objet, nuance] = Object.entries(question.objets)[1];
    cliquer(ecran.querySelector(`[data-objet="${objet}"]`));
    return nuance;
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
      if (question.sens === 'couleur') {
        assert.deepEqual(visibles, [montree(question, cible.id)], contexte);
      } else {
        assert.ok(affiche.includes(cible.nom), contexte);
        assert.deepEqual(visibles, question.choix.map((id) => montree(question, id)), contexte);
      }
      break;
    case 'scene': {
      // En couleur : les objets de la question, et eux seuls, chacun avec sa nuance exacte
      assert.deepEqual(new Set(coloriages(ecran)), new Set(Object.values(question.objets).map((id) => montree(question, id))), contexte);
      for (const [id, nuance] of Object.entries(question.objets)) {
        const zones = ecran.querySelector(`[data-objet="${id}"]`).querySelectorAll('.zone');
        assert.ok(zones.length > 0 && zones.every((z) => z.attributs.fill === montree(question, nuance)), contexte);
      }
      const { objets } = scenes.get(question.scene);
      if (question.sens === 'nom') {
        assert.ok(affiche.includes(`Touchez l'objet ${cible.nom}`), affiche);
        assert.deepEqual(objetsTouchables(ecran).map((x) => x.attributs['data-objet']).sort(), Object.keys(question.objets).sort(), contexte);
      } else {
        const { nom } = objets.find((o) => question.objets[o.id]);
        assert.ok(affiche.startsWith(`${affiche.split(' De quelle')[0]} De quelle couleur ${nom.startsWith('les ') ? 'sont' : 'est'} ${nom}`), affiche);
        assert.equal(objetsTouchables(ecran).length, 0, contexte);
      }
      break;
    }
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
  assert.match(texte(verdict), question.exercice === 'recreer' ? (juste ? /^Réussi/ : /^Manqué/) : juste ? /^Juste \+ (10|15|20) points$/ : /^Faux$/, contexte);
  if (question.exercice === 'recreer') assert.ok(texte(verdict).includes(`${score} sur 100`), contexte);
  // Les couleurs côte à côte, une explication et un repère : après chaque réponse, juste ou fausse
  const visibles = new Set(tous(ecran).map((x) => x.style.backgroundColor).filter(Boolean));
  const attendues = question.exercice === 'recreer' ? [parId.get(question.cible).hex, reponse] : (question.ordre ?? question.choix).map((id) => parId.get(id).hex);
  // En mode terrain, la couleur montrée revient à côté de sa référence.
  if (question.terrain) {
    attendues.push(question.terrain[question.cible]);
    const [paragraphe] = deClasse(ecran, 'terrain');
    assert.deepEqual(deClasse(paragraphe, 'aplat').map((x) => x.style.backgroundColor), [question.terrain[question.cible], parId.get(question.cible).hex], contexte);
    assert.ok(texte(paragraphe).includes(`à ${ecart(question.terrain[question.cible], parId.get(question.cible).hex).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} de sa référence`), texte(paragraphe));
  } else {
    assert.equal(deClasse(ecran, 'terrain').length, 0, contexte);
  }
  assert.deepEqual([...visibles].sort(), [...new Set(attendues)].sort(), contexte);
  // Chaque légende sous la bonne couleur
  const legendee = (mots) => {
    const f = tous(ecran).find((x) => x.balise === 'figure' && texte(x).includes(mots));
    return f && tous(f).find((x) => x.style.backgroundColor).style.backgroundColor;
  };
  if (question.choix) {
    const reponseAttendue = juste ? undefined : parId.get(reponse).hex;
    assert.equal(legendee('votre réponse'), reponseAttendue, contexte);
    assert.equal(legendee(question.exercice === 'intrus' ? 'l\'intrus' : 'la bonne réponse'), parId.get(question.cible).hex, contexte);
    if (question.exercice === 'scene') {
      // L'objet touché et le bon sont nommés, quand il fallait toucher un objet.
      const nomDe = (nuance) => scenes.get(question.scene).objets.find((o) => question.objets[o.id] === nuance)?.nom;
      const legendes = tous(ecran).filter((x) => x.balise === 'figcaption').map(texte);
      assert.equal(legendes[0].endsWith(`la bonne réponse : ${nomDe(question.cible)}`), question.sens === 'nom', legendes[0]);
      if (!juste) assert.equal(legendes[1].endsWith(`votre réponse : ${nomDe(reponse)}`), question.sens === 'nom', legendes[1]);
    }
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
    assert.ok(texte(ecran.contenu).startsWith(`${numero} sur ${PARTIE.questions}${question.terrain ? ' · terrain' : ''} `), texte(ecran.contenu));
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
  garder('tout-debloquer', true);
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

test('un mélange fait tourner les six exercices, et laisse de côté ceux qui manquent de questions', () => {
  const contexte = nouveauContexte(200);
  const faits = jouer(contexte, PAR_DEFAUT).map((r) => r.question.exercice);
  assert.deepEqual([...new Set(faits)].sort(), Object.keys(EXERCICES).sort());
  assert.equal(new Set(faits.slice(0, 6)).size, 6);
  assert.deepEqual(faits.slice(6), faits.slice(0, 4));
  // Aucun intrus n'est incontestable au niveau difficile
  const difficiles = jouer(contexte, { ...PAR_DEFAUT, niveau: 'difficile', paliers: CATALOGUE.paliers }).map((r) => r.question.exercice);
  assert.deepEqual([...new Set(difficiles)].sort(), ['duel', 'quiz', 'recreer', 'scene', 'trier']);
});

test('mode terrain : au dernier palier seulement, et pour les exercices qui font nommer une couleur', () => {
  garder('tout-debloquer', true);
  const contexte = nouveauContexte(210);
  for (const exercice of ['quiz', 'duel', 'scene', 'melange', 'recreer', 'trier']) {
    const choix = { ...PAR_DEFAUT, exercice, niveau: 'moyen', terrain: true, paliers: CATALOGUE.paliers };
    for (const { question } of jouer(contexte, choix)) assert.equal('terrain' in question, TERRAIN.exercices.includes(question.exercice), question.exercice);
    assert.equal(/mode terrain/.test(decrireOptions(choix)), ['quiz', 'duel', 'scene', 'melange'].includes(exercice), exercice);
    // Au palier 5, le choix est gardé mais ne joue pas.
    for (const { question } of jouer(contexte, { ...choix, paliers: 5 })) assert.ok(!('terrain' in question), question.exercice);
    assert.doesNotMatch(decrireOptions({ ...choix, paliers: 5 }), /terrain/);
  }
});

test('jeu libre : le mode terrain n\'est proposé que là où il existe, et ce choix est gardé', () => {
  garder('tout-debloquer', true);
  const contexte = nouveauContexte(240);
  const options = (ecran, cle) => tous(ecran).filter((x) => x.attributs.name === cle);
  const propose = (ecran) => {
    const cadre = tous(ecran).find((x) => x.balise === 'fieldset' && options(x, 'terrain').length === 2);
    const aide = deClasse(ecran, 'aide').find((x) => /^Mode terrain/.test(texte(x)));
    assert.equal(cadre.hidden, aide.hidden);
    return !cadre.hidden;
  };
  const choisir = (ecran, cle, valeur) => options(ecran, cle).find((x) => x.value === valeur).ecouteurs.change();
  for (const paliers of [1, 5, 6]) for (const exercice of ['melange', ...Object.keys(EXERCICES)]) {
    garder('jeu-libre', { ...PAR_DEFAUT, exercice, paliers });
    assert.equal(propose(jeuLibre(contexte).contenu), paliers === 6 && ['melange', ...TERRAIN.exercices].includes(exercice), `${exercice} ${paliers}`);
  }
  garder('jeu-libre', { ...PAR_DEFAUT, exercice: 'quiz', paliers: 6 });
  choisir(jeuLibre(contexte).contenu, 'terrain', 'true');
  const { contenu } = jeuLibre(contexte);
  assert.deepEqual(options(contenu, 'terrain').map((x) => x.checked), [false, true]);
  choisir(contenu, 'exercice', 'trier');
  assert.equal(propose(contenu), false);
  choisir(contenu, 'exercice', 'duel');
  assert.equal(propose(contenu), true);
  cliquer(boutonDit(contenu, /^Commencer$/));
  assert.ok(contexte.partie.question.terrain);
});

test('une scène interrompue se retrouve, sauf si elle parle d\'un dessin ou d\'un objet disparu', () => {
  const contexte = nouveauContexte(220);
  nouvellePartie(contexte, { ...PAR_DEFAUT, exercice: 'scene' });
  const gardee = JSON.parse(stockage.get('nuancier.partie'));
  assert.deepEqual(retrouver(contexte, 'partie'), gardee);
  for (const abime of [{ scene: 'plage' }, { objets: { ...gardee.question.objets, trottinette: 'azur' } }, { objets: null }]) {
    garder('partie', { ...gardee, question: { ...gardee.question, ...abime } });
    assert.equal(retrouver(contexte, 'partie'), null, JSON.stringify(abime));
  }
});

test('scène : un doigt posé juste à côté d\'un objet menu compte, sans rien prendre aux autres objets', () => {
  const contexte = nouveauContexte(225);
  let autour = 0;
  for (let i = 0; i < 40; i++) {
    do nouvellePartie(contexte, { ...PAR_DEFAUT, exercice: 'scene' });
    while (contexte.partie.question.sens !== 'nom');
    const { question } = contexte.partie;
    const [{ enfants: [{ enfants }] }] = deClasse(partie(contexte).contenu, 'dessin');
    // Les rectangles invisibles des objets en couleur, et d'eux seuls, passent sous tout le dessin.
    const rectangles = enfants.filter((x) => x.attributs.class === 'touche');
    assert.deepEqual(enfants.slice(0, rectangles.length), rectangles);
    assert.ok(rectangles.every((r) => r.ecouteurs.click));
    const menus = Object.keys(question.objets).filter((id) => scenes.get(question.scene).dessin.split(`data-objet="${id}"`)[1].split('data-objet')[0].includes('class="touche"'));
    assert.equal(rectangles.length, menus.length);
    if (rectangles.length === 0) continue;
    cliquer(rectangles[0]);
    assert.equal(contexte.partie.resultats.length, 1);
    assert.ok(question.choix.includes(contexte.partie.resultats[0].comparee));
    autour += 1;
  }
  assert.ok(autour > 20);
});

test('scène : un objet se touche aussi au clavier', () => {
  for (const [touche, compte] of [['Enter', true], [' ', true], ['Tab', false], ['a', false]]) {
    const contexte = nouveauContexte(230);
    do nouvellePartie(contexte, { ...PAR_DEFAUT, exercice: 'scene' });
    while (contexte.partie.question.sens !== 'nom');
    const [objet] = objetsTouchables(partie(contexte).contenu);
    assert.equal(objet.attributs.tabindex, '0');
    let empeche = false;
    objet.ecouteurs.keydown({ key: touche, preventDefault: () => (empeche = true) });
    assert.equal(contexte.partie.resultats.length, compte ? 1 : 0, touche);
    assert.equal(empeche, compte, touche);
  }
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
      curseur.value = 60;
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
  garder('tout-debloquer', false);
  for (const abime of [{ exercice: 'duel', niveau: 'moyen', famille: null, paliers: 2 }, { exercice: 'aquarelle' }, { exercice: 'quiz', terrain: 'oui' }, { paliers: 99, famille: 'turquoises' }, 'n\'importe quoi', null, []]) {
    garder('jeu-libre', abime);
    const options = optionsGardees(contexte);
    assert.deepEqual(Object.keys(options).sort(), Object.keys(PAR_DEFAUT).sort());
    assert.doesNotMatch(decrireOptions(options), /undefined|null/);
    assert.equal(jouer(contexte, options).length, PARTIE.questions);
  }
  // Le palier 2 reste fermé tant qu'il n'est pas ouvert en séance, ou débloqué dans les réglages.
  const choix = { exercice: 'duel', niveau: 'moyen', cibleVisible: false, terrain: false, famille: null, paliers: 2 };
  garder('jeu-libre', choix);
  assert.deepEqual(optionsGardees(contexte), { ...choix, paliers: 1 });
  garder('tout-debloquer', true);
  assert.deepEqual(optionsGardees(contexte), choix);
  // D'autres sites partagent ce stockage : tout ce que garde l'appli porte son préfixe.
  for (const cle of stockage.keys()) assert.match(cle, /^nuancier\./);
});
