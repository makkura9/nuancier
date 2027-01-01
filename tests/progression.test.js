// L'appli entière, jour après jour : première visite, séances, progrès, confusions, réglages et données abîmées.

import assert from 'node:assert/strict';
import test, { mock } from 'node:test';
import { SEANCE } from '../js/reglages.js';
import { bilan } from '../js/ecrans/bilan.js';
import { fiche } from '../js/ecrans/fiche.js';
import { progressionVide } from '../js/moteur/sauvegarde.js';
import { nomDeLaSource } from '../js/sources.js';
import { VERSION } from '../js/version.js';
import { boutonDit, cliquer, deClasse, hasardDe, lancerLAppli, lienDit, nuances, parId, repondreSelon, stockage, texte, tous } from './page-factice.js';

// Un lundi, à midi
const LUNDI = new Date(2027, 0, 4, 12).getTime();
const JOUR = 86_400_000;
const numero = (jour) => Date.UTC(2027, 0, 4 + jour) / JOUR;
mock.timers.enable({ apis: ['Date', 'setTimeout'], now: LUNDI });
Math.random = hasardDe(2027); // les mêmes séances à chaque lancement
const allerAuJour = (jour) => mock.timers.setTime(LUNDI + jour * JOUR);

const gardee = (cle) => JSON.parse(stockage.get(`nuancier.${cle}`) ?? 'null');
const mettre = (cle, valeur) => stockage.set(`nuancier.${cle}`, typeof valeur === 'string' ? valeur : JSON.stringify(valeur));

function neuf({ conseilVu = true, jour = 0 } = {}) {
  stockage.clear();
  allerAuJour(jour);
  if (conseilVu) mettre('conseil-vu', true);
}

/** Touche un bouton, ou suit un lien, d'après ses mots. */
function toucher(page, mots) {
  const bouton = boutonDit(page.ecran, mots);
  if (bouton) return cliquer(bouton);
  const lien = lienDit(page.ecran, mots);
  assert.ok(lien, `${mots} introuvable : ${texte(page.ecran)}`);
  location.hash = lien.attributs.href;
}

/** Répond à une question, après la présentation s'il y en a une, et reste sur la correction. */
function repondreAUne(page, genre, juste) {
  if (gardee(genre).aPresenter) toucher(page, /^Continuer$/);
  const { question } = gardee(genre);
  repondreSelon(page.ecran, question, juste);
  const resultat = gardee(genre).resultats.at(-1);
  assert.equal(resultat.juste, juste, JSON.stringify(resultat));
  return resultat;
}

/** Joue jusqu'au bilan. « juste » décide de chaque réponse. */
function finir(page, genre, juste) {
  while (gardee(genre).question) {
    if (!gardee(genre).corrigee) repondreAUne(page, genre, juste(gardee(genre)));
    assert.doesNotMatch(texte(page.ecran), /undefined|null|NaN/);
    toucher(page, /^(Continuer|Voir le bilan)$/);
  }
  assert.match(document.title, /^Bilan/);
  return gardee(genre).resultats;
}

test('première visite : les conseils, l\'accueil, puis une séance complète', async () => {
  neuf({ conseilVu: false });
  const page = await lancerLAppli();
  const conseils = texte(page.ecran);
  assert.match(conseils, /^Avant de commencer/);
  // Le même réglage porte un autre nom sur chaque téléphone
  for (const nom of ['Protection du confort visuel', 'Ton de couleurs adaptatif', 'Naturel', 'Night Shift', 'True Tone']) assert.ok(conseils.includes(nom), nom);
  toucher(page, /C'est fait/);
  assert.match(texte(page.ecran), /Vert olive, vert canard ou vert forêt.*Séance du jour 3 nouvelles nuances/);

  toucher(page, /^Séance du jour/);
  // Présentation avant interrogation : le nom, le repère et la plus proche
  const { aPresenter, question } = gardee('seance');
  const nuance = parId.get(aPresenter);
  assert.equal(aPresenter, SEANCE.premieres[0]);
  assert.equal(question.cible, aPresenter);
  const presentation = texte(page.ecran);
  assert.ok(presentation.startsWith(`1 sur ${SEANCE.questions} Nouvelle nuance ${nuance.nom}`), presentation);
  assert.ok(presentation.includes(texte(nuance.repere)) && /La plus proche : Vert forêt/.test(presentation), presentation);
  assert.deepEqual(gardee('progression') ?? progressionVide(), progressionVide(), 'rien n\'est appris avant la présentation');
  assert.equal(page.onglets.hidden, true);
  toucher(page, /^Continuer$/);
  assert.deepEqual(gardee('progression').nuances[aPresenter], { boite: 1, vue: numero(0), depuis: numero(0), acquise: null });

  const resultats = finir(page, 'seance', ({ resultats: r }) => r.length % 3 !== 2);
  assert.equal(resultats.length, SEANCE.questions);
  const bilan = texte(page.ecran);
  const points = resultats.reduce((somme, r) => somme + r.points, 20);
  assert.ok(bilan.startsWith(`8 sur ${SEANCE.questions}`) && bilan.includes(`+ ${points} points, premier jour de votre série.`), bilan);
  assert.deepEqual([gardee('progression').points, gardee('progression').joues, gardee('progression').seance], [points, [numero(0)], numero(0)]);
  assert.deepEqual(Object.keys(gardee('progression').nuances).sort(), [...SEANCE.premieres].sort());

  toucher(page, /^Terminer$/);
  const accueil = texte(page.ecran);
  assert.match(accueil, /1 jour de suite 0 sur 20 palier 1 Séance du jour terminée\. Demain : 3 à revoir, (\d confusions?, )?\d nouvelles? nuances?\. Jouer/);
});

test('fermer la page en pleine séance, puis la rouvrir : rien n\'est perdu', async () => {
  neuf();
  let page = await lancerLAppli();
  toucher(page, /^Séance du jour/);
  for (let i = 0; i < 4; i++) {
    repondreAUne(page, 'seance', true);
    toucher(page, /^Continuer$/);
  }
  const avant = gardee('seance');
  page = await lancerLAppli('#/seance');
  assert.ok(texte(page.ecran).startsWith('5 sur 12'), texte(page.ecran));
  assert.deepEqual(gardee('seance'), avant);
  // La croix ne termine pas une séance : l'accueil propose de la reprendre
  cliquer(tous(page.ecran).find((x) => x.attributs['aria-label'] === 'Quitter la séance'));
  toucher(page, /^Reprendre la séance question 5 sur 12$/);
  assert.equal(finir(page, 'seance', () => true).length, SEANCE.questions);
  // Rechargée, la page du bilan le montre encore
  page = await lancerLAppli('#/seance');
  assert.match(texte(page.ecran), /^12 sur 12 Sans faute/);
});

test('la réponse en cours est gardée quand le téléphone passe à autre chose', async () => {
  neuf();
  let page = await lancerLAppli();
  mettre('jeu-libre', { exercice: 'recreer', niveau: 'facile', famille: null, cibleVisible: false, paliers: 1 });
  page = await lancerLAppli('#/jeu');
  toucher(page, /^Commencer$/);
  const [curseur] = tous(page.ecran).filter((x) => x.balise === 'input');
  curseur.value = 70;
  curseur.ecouteurs.input();
  document.visibilityState = 'hidden';
  page.prevenir('visibilitychange');
  page = await lancerLAppli('#/partie');
  assert.equal(tous(page.ecran).find((x) => x.balise === 'input').value, '70');
});

test('la séance d\'un autre jour est oubliée, mais ce qui a été appris reste', async () => {
  neuf();
  let page = await lancerLAppli();
  toucher(page, /^Séance du jour/);
  repondreAUne(page, 'seance', true);
  allerAuJour(1);
  // La page est restée ouverte toute la nuit
  page.prevenir('visibilitychange');
  assert.match(texte(page.ecran), /Séance du jour 1 à revoir, 3 nouvelles nuances/);
  // Ou bien elle a été rouverte sur la même adresse
  page = await lancerLAppli('#/seance');
  assert.equal(location.hash, '#/');
  assert.match(texte(page.ecran), /Séance du jour 1 à revoir, 3 nouvelles nuances/);
  // Ou bien la séance attendait à l'accueil, et la page n'a jamais été cachée
  toucher(page, /^Séance du jour/);
  cliquer(tous(page.ecran).find((x) => x.attributs['aria-label'] === 'Quitter la séance'));
  assert.match(texte(page.ecran), /Reprendre la séance question 1 sur 12/);
  allerAuJour(2);
  location.hash = '#/progres';
  location.hash = '#/';
  assert.match(texte(page.ecran), /Séance du jour 1 à revoir, 3 nouvelles nuances/);
});

test('une séance commencée avant minuit compte pour le jour où elle a commencé', async () => {
  neuf();
  const page = await lancerLAppli();
  toucher(page, /^Séance du jour/);
  repondreAUne(page, 'seance', true);
  allerAuJour(1);
  toucher(page, /^Continuer$/);
  finir(page, 'seance', () => true);
  assert.deepEqual([gardee('progression').joues, gardee('progression').seance], [[numero(0)], numero(0)]);
  toucher(page, /^Terminer$/);
  assert.match(texte(page.ecran), /Séance du jour 3 à revoir, 3 nouvelles nuances/);
});

test('l\'appli ouverte deux fois : la page qui dormait reprend ce que l\'autre a fait', async () => {
  neuf();
  const page = await lancerLAppli();
  assert.match(texte(page.ecran), /Vert olive, vert canard/);
  mettre('progression', { ...progressionVide(), points: 500, joues: [numero(0)], seance: numero(0) });
  page.prevenir('visibilitychange');
  assert.match(texte(page.ecran), /Matière grise niveau 3 1 jour de suite/);
});

test('À propos : ce que vaut le catalogue, ses sources et leurs licences, et la version', async () => {
  neuf();
  const page = await lancerLAppli('#/a-propos');
  const dit = texte(page.ecran);
  const combien = (statut) => nuances.filter((n) => n.statut === statut).length;
  assert.ok(dit.includes(`Sur 120 nuances, ${combien('confirmé')} sont confirmées`) && dit.includes(`${combien('arbitré')} ont été tranchées`) && dit.includes(`et ${combien('source unique')} n'ont qu'une source`), dit);
  for (const mention of ['CC BY-SA 4.0', '© 2022 David Aerne, licence MIT', 'CC BY 4.0', 'CC0', 'Pas de compte, pas de serveur', 'code sous licence MIT, catalogue sous licence CC BY-SA 4.0']) assert.ok(dit.includes(mention), mention);
  assert.match(dit, new RegExp(`Version ${VERSION.replaceAll('.', '\\.')}, (1er|[2-9]|[1-3]\\d) \\S+ \\d{4}$`));
  const dehors = tous(page.ecran).filter((x) => x.attributs.href?.startsWith('http'));
  assert.equal(new Set(dehors.map((x) => x.attributs.href)).size, 11);
  for (const x of dehors) assert.deepEqual([x.attributs.target, x.attributs.rel], ['_blank', 'noopener'], x.attributs.href);
});

test('un jour sans rien à revoir : l\'accueil rappelle qu\'une partie garde la série', async () => {
  neuf();
  // Tout est su, sauf une nuance qui revient dans deux jours
  const su = { boite: 6, vue: numero(-1), depuis: numero(-1), acquise: numero(-1) };
  const connues = Object.fromEntries(nuances.map((n) => [n.id, { ...su }]));
  connues['vert-olive'] = { ...su, boite: 2, vue: numero(0) };
  const preparer = (joues) => mettre('progression', { ...progressionVide(), points: 500, nuances: connues, joues });
  const rappel = /Une partie suffit pour garder votre série\./;

  preparer([numero(-2), numero(-1)]);
  const page = await lancerLAppli();
  assert.match(texte(page.ecran), /2 jours de suite.*Rien à revoir aujourd'hui\. Prochaine séance dans \d+ jours\. Une partie suffit pour garder votre série\. Jouer/);
  toucher(page, /^Jouer/);
  finir(page, 'partie', () => true);
  location.hash = '#/';
  assert.match(texte(page.ecran), /3 jours de suite.*Rien à revoir/);
  assert.doesNotMatch(texte(page.ecran), rappel, 'c\'est fait');

  preparer([numero(-20)]);
  assert.doesNotMatch(texte((await lancerLAppli()).ecran), rappel, 'aucune série à garder');
});

test('dix-huit jours de séances : le palier 2 s\'ouvre, et le bilan l\'annonce', async () => {
  neuf();
  const hasard = hasardDe(7);
  const annonces = [];
  for (let jour = 0; jour < 18; jour++) { // pas assez pour ouvrir aussi le palier 3
    allerAuJour(jour);
    const page = await lancerLAppli();
    const accueil = texte(page.ecran);
    if (!boutonDit(page.ecran, /^Séance du jour/)) {
      assert.match(accueil, /Rien à revoir aujourd'hui\. (Demain|Prochaine séance).*votre série\./);
      continue;
    }
    toucher(page, /^Séance du jour/);
    finir(page, 'seance', () => hasard() < 0.9);
    const bilan = texte(page.ecran);
    const annonce = bilan.match(/Le palier (\d) est ouvert/);
    if (annonce) annonces.push([jour + 1, annonce[1]]);
    assert.ok(bilan.includes(jour === 0 ? 'premier jour de votre série' : `${jour + 1} jours de suite`), bilan);
  }
  assert.equal(annonces.length, 1);
  assert.equal(annonces[0][1], '2');
  // 16 nuances découvertes en 6 jours, puis 3 jours pour atteindre la boîte 3
  assert.ok(annonces[0][0] >= 9, `palier 2 ouvert le jour ${annonces[0][0]}`);

  const page = await lancerLAppli('#/progres');
  const affiche = texte(page.ecran);
  assert.match(affiche, /^Niveau \d+ .+ points\. Encore .+ pour devenir « .+ »\. 18 jours de suite L M M J V S D Joker disponible/);
  assert.match(affiche, /Palier 1 (badge gagné|\d+ sur 20) Palier 2 \d+ sur 20 Palier 3 fermé/);
  const acquises = Object.values(gardee('progression').nuances).filter((n) => n.acquise !== null).length;
  assert.ok(affiche.includes(`${acquises} nuances acquises sur 120.`), affiche);
  // Chaque nuance acquise colore une case d'un palier et un pétale d'une famille, et elles seules
  const couleurs = new Set(nuances.map((n) => n.hex));
  assert.equal(tous(page.ecran).filter((x) => couleurs.has(x.attributs.fill)).length, 2 * acquises);
  // Le jeu libre suit : deux paliers, pas trois
  location.hash = '#/jeu';
  assert.deepEqual(tous(page.ecran).filter((x) => x.attributs.name === 'paliers').map((x) => x.disabled), [false, false, true, true, true, true]);
  assert.match(texte(page.ecran), /Le palier 3 s'ouvre en séance : encore \d+ nuances? à acquérir\./);
});

test('une anecdote se gagne avec sa nuance : le bilan la raconte, puis la fiche la garde', async () => {
  neuf();
  // Deux nuances à revoir aujourd'hui pour la troisième fois : une bonne réponse, et elles sont acquises.
  const enCours = ['vert-olive', 'saumon'].map((id) => parId.get(id));
  const etat = { boite: 2, vue: numero(-2), depuis: numero(-3), acquise: null };
  mettre('progression', { ...progressionVide(), points: 100, joues: [numero(-2)], nuances: Object.fromEntries(enCours.map((n) => [n.id, etat])) });
  const page = await lancerLAppli();
  const lireLaFiche = ({ id }) => ((location.hash = `#/nuancier/${id}`), texte(page.ecran));
  const promesse = /Une anecdote vous attend quand cette nuance sera acquise\./;

  for (const n of enCours) {
    assert.match(lireLaFiche(n), promesse);
    assert.ok(!texte(page.ecran).includes(texte(n.anecdote.texte)), 'rien n\'est raconté d\'avance');
    assert.ok(!tous(page.ecran).some((x) => x.attributs.href === n.anecdote.source), 'pas même par la source');
  }
  location.hash = '#/';
  toucher(page, /^Séance du jour/);
  finir(page, 'seance', () => true);
  const bilan = texte(page.ecran);
  assert.equal(bilan.match(/Nuance acquise/g).length, enCours.length, 'les nouvelles du jour attendront');
  for (const n of enCours) assert.ok(bilan.includes(texte(`Nuance acquise : ${n.nom} ${n.anecdote.texte}`)), bilan);
  toucher(page, /^Terminer$/);

  for (const n of enCours) {
    const affiche = lireLaFiche(n);
    assert.doesNotMatch(affiche, promesse);
    assert.ok(affiche.includes(texte(`L'anecdote ${n.anecdote.texte} Source : ${nomDeLaSource(n.anecdote.source)}`)), affiche);
    assert.ok(tous(page.ecran).some((x) => x.attributs.href === n.anecdote.source));
  }
});

test('une nuance sans anecdote ne promet rien et n\'affiche rien', () => {
  const nuance = { ...parId.get('vert-olive'), anecdote: null };
  const contexte = { nuances, parId: new Map([[nuance.id, nuance]]), familles: new Map([[nuance.famille, [nuance]]]), progression: progressionVide(), aujourdhui: () => numero(0) };
  for (const acquise of [null, numero(-1)]) {
    const progression = { ...progressionVide(), nuances: { [nuance.id]: { boite: 3, vue: numero(-1), depuis: numero(-4), acquise } } };
    const affiche = texte(fiche({ ...contexte, progression }, nuance.id).contenu);
    assert.ok(affiche.includes(texte(nuance.repere)) && !/anecdote|null/i.test(affiche), affiche);
  }
  const gains = { points: 20, niveau: null, palier: null, badges: [], acquises: [nuance.id] };
  const [recompense] = deClasse(bilan(contexte, { genre: 'seance', resultats: [], gains }).contenu, 'recompenses');
  assert.equal(texte(recompense), `Nuance acquise : ${nuance.nom}`);
});

test('mes confusions : une erreur s\'y inscrit, deux bonnes réponses la règlent', async () => {
  neuf();
  mettre('jeu-libre', { exercice: 'quiz', niveau: 'facile', famille: null, paliers: 1 });
  let page = await lancerLAppli('#/confusions');
  assert.match(texte(page.ecran), /Rien à démêler pour le moment/);
  location.hash = '#/jeu';
  toucher(page, /^Commencer$/);
  const erreur = repondreAUne(page, 'partie', false);
  const paire = [erreur.question.cible, erreur.reponse].sort();
  const noms = paire.map((id) => parId.get(id).nom).join(' et ');
  // Quitter une partie libre l'arrête, sans perdre ce qu'elle a appris au joueur
  cliquer(tous(page.ecran).find((x) => x.attributs['aria-label'] === 'Quitter la partie'));
  assert.equal(gardee('partie'), null);
  location.hash = '#/confusions';
  assert.ok(texte(page.ecran).includes(`${noms} 1 erreur, encore 2 bonnes réponses`), texte(page.ecran));

  toucher(page, /^Les opposer en duel$/);
  for (const cote of [0, 1]) {
    const { question } = gardee('partie');
    assert.deepEqual([question.exercice, [...question.choix].sort()], ['duel', paire]);
    assert.notEqual(question.cible, cote && gardee('partie').resultats[0].question.cible, 'on demande l\'une, puis l\'autre');
    repondreAUne(page, 'partie', true);
    toucher(page, /^(Continuer|Voir le bilan)$/);
  }
  assert.match(texte(page.ecran), /^2 sur 2 Sans faute/);
  assert.equal(boutonDit(page.ecran, /Encore des duels/), undefined);
  toucher(page, /^Mes confusions$/);
  assert.ok(texte(page.ecran).includes(`Réglées ${noms} 1 erreur, c'est du passé`), texte(page.ecran));
  assert.match(texte(page.ecran), /Rien à démêler/);
  assert.equal(boutonDit(page.ecran, /Les opposer en duel/), undefined);
  page = await lancerLAppli('#/progres');
  assert.match(texte(page.ecran), /Mes confusions aucune en ce moment/);
});

test('réglages : exporter, puis importer sur un autre appareil', async () => {
  neuf();
  let page = await lancerLAppli();
  toucher(page, /^Séance du jour/);
  finir(page, 'seance', () => true);
  const progression = gardee('progression');
  toucher(page, /^Terminer$/);
  toucher(page, /^Réglages$/);

  // Exporter : un fichier à la date du jour
  let fichier = null;
  URL.createObjectURL = (f) => ((fichier = f), 'blob:essai');
  await cliquer(boutonDit(page.ecran, /^Exporter$/));
  assert.equal(fichier.name, 'nuancier-2027-01-04.json');
  assert.match(texte(page.ecran), /Votre copie s'appelle nuancier-2027-01-04\.json/);

  // Un autre appareil, où l'on a un peu joué, et laissé une séance en plan
  neuf({ jour: 5 });
  mettre('progression', { ...progressionVide(), points: 40 });
  page = await lancerLAppli();
  toucher(page, /^Séance du jour/);
  location.hash = '#/reglages';
  const choisir = (f) => tous(page.ecran).find((x) => x.attributs.type === 'file').ecouteurs.change({ target: { files: [f], value: 'C:\\fakepath' } });
  await choisir(new File(['{"appli":"autre"}'], 'autre.json'));
  assert.match(texte(page.ecran), /Ce fichier ne vient pas de Nuancier\./);
  await choisir(fichier);
  assert.match(texte(page.ecran), new RegExp(`Ce fichier du 4 janvier 2027 contient 3 nuances découvertes et ${progression.points} points\\. Il remplacera votre progression actuelle : 0 nuance découverte et 40 points\\.`));
  assert.equal(gardee('progression').points, 40, 'rien ne change sans accord');
  toucher(page, /^Annuler$/);
  assert.equal(gardee('progression').points, 40);
  await choisir(fichier);
  toucher(page, /^Remplacer$/);
  assert.deepEqual(gardee('progression'), progression);
  location.hash = '#/';
  assert.match(texte(page.ecran), /Séance du jour 3 à revoir/);
});

test('exporter au téléphone : le menu de partage, sinon un téléchargement', async () => {
  neuf();
  const page = await lancerLAppli('#/reglages');
  globalThis.matchMedia = () => ({ matches: true });
  let telecharge = 0;
  URL.createObjectURL = () => ((telecharge += 1), 'blob:essai');
  const essayer = async (partager) => {
    Object.defineProperty(globalThis, 'navigator', { value: { canShare: () => true, share: partager }, configurable: true });
    telecharge = 0;
    await cliquer(boutonDit(page.ecran, /^Exporter$/));
    return [telecharge, /Votre copie s'appelle/.test(texte(page.ecran))];
  };
  const refuser = (name) => async () => { throw Object.assign(new Error(), { name }); };
  assert.deepEqual(await essayer(async () => {}), [0, true]);
  assert.deepEqual(await essayer(refuser('AbortError')), [0, false], 'menu refermé : rien à dire');
  assert.deepEqual(await essayer(refuser('NotAllowedError')), [1, true], 'partage refusé : on télécharge');
});

test('tout débloquer : les six paliers en jeu libre, sans rien changer à la séance', async () => {
  neuf();
  const page = await lancerLAppli('#/reglages');
  const bascule = tous(page.ecran).find((x) => x.attributs.type === 'checkbox');
  assert.equal(bascule.attributs.checked, undefined);
  bascule.ecouteurs.change({ target: { checked: true } });
  location.hash = '#/jeu';
  assert.ok(tous(page.ecran).filter((x) => x.attributs.name === 'paliers').every((x) => !x.disabled));
  assert.match(texte(page.ecran), /120 nuances en jeu/);
  assert.doesNotMatch(texte(page.ecran), /s'ouvre en séance/);
  location.hash = '#/';
  toucher(page, /^Séance du jour/);
  assert.ok(finir(page, 'seance', () => true).every((r) => [r.question.cible, ...(r.question.choix ?? r.question.ordre ?? [])].every((id) => !id || parId.get(id).palier === 1)));
});

test('des données abîmées n\'empêchent jamais l\'appli de s\'ouvrir', async () => {
  neuf();
  const page = await lancerLAppli();
  toucher(page, /^Séance du jour/);
  repondreAUne(page, 'seance', false);
  const [progression, seance] = [gardee('progression'), gardee('seance')];
  const abimees = [
    '', '{', 'null', '[]', '42', '"texte"', '{}',
    { ...seance, resultats: null }, { ...seance, resultats: [null] }, { ...seance, question: { exercice: 'constructor', choix: [] } }, { ...seance, question: null },
    { ...seance, question: { ...seance.question, cible: 'inconnue' } }, { ...seance, question: { ...seance.question, choix: 3 } }, { ...seance, format: 0 }
  ];
  const adresses = ['#/', '#/seance', '#/partie', '#/jeu', '#/progres', '#/confusions', '#/reglages', '#/nuancier', '#/nuancier/vert-canard', '#/a-propos', '#/n-importe-quoi'];
  for (const abime of abimees) {
    for (const cle of ['progression', 'seance', 'partie', 'jeu-libre', 'tout-debloquer']) {
      stockage.clear();
      mettre('conseil-vu', true);
      if (cle !== 'progression') mettre('progression', progression);
      mettre(cle, abime);
      const ouverte = await lancerLAppli();
      for (const adresse of adresses) {
        location.hash = adresse;
        assert.doesNotMatch(texte(ouverte.ecran), /undefined|null|NaN|\[object/, `${cle} : ${JSON.stringify(abime)}`);
        assert.ok(texte(ouverte.ecran).length > 20);
      }
    }
  }
});

test('un navigateur qui refuse de garder les données : l\'appli marche, et le dit', async () => {
  neuf();
  const vrai = localStorage.setItem;
  localStorage.setItem = () => { throw new Error('QuotaExceededError'); };
  try {
    const page = await lancerLAppli();
    toucher(page, /^Séance du jour/);
    // Rien n'est gardé : on lit donc l'écran
    toucher(page, /^Continuer$/);
    cliquer(tous(page.ecran).find((x) => x.balise === 'button' && x.style.backgroundColor === parId.get(SEANCE.premieres[0]).hex));
    page.prevenir('visibilitychange');
    assert.match(texte(page.ecran), /^1 sur 12 Juste/, 'revenir sur la page n\'efface rien');
    location.hash = '#/reglages';
    assert.match(texte(page.ecran), /ce navigateur refuse de la garder/);
  } finally {
    localStorage.setItem = vrai;
  }
});
