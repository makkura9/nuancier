// Trier : cinq bandes à remettre dans l'ordre, en les faisant glisser ou en les échangeant deux par deux.

import { el, sansElan } from '../interface.js';
import { boutsDuTri, consigneDuTri, expliquerTri } from '../moteur/explication.js';

const TREMBLEMENT = 6; // en pixels : en dessous, le doigt a touché la bande sans vouloir la déplacer
const MEME_GESTE = 500; // en ms : un clic qui suit un geste de si près en fait partie, il ne compte pas deux fois

function poser(question, partie, { parId }, repondre) {
  const ordre = (partie.brouillon ??= [...question.presentation]);
  const bandes = new Map(question.presentation.map((id) => [id, el('button', { type: 'button', class: 'aplat bande', fond: parId.get(id).hex })]));
  let choisie = null; // touchée une fois, elle attend celle avec qui changer de place
  let geste = null; //   la bande sous le doigt, et d'où elle part
  let finDuGeste = -Infinity;

  const placer = () => ordre.forEach((id, rang) => {
    const bande = bandes.get(id);
    bande.dataset.rang = rang;
    bande.style.setProperty('--rang', rang);
    const enMain = geste?.glisse === true && geste.id === id;
    bande.classList.toggle('prise', id === choisie || enMain);
    bande.classList.toggle('en-main', enMain);
    bande.setAttribute('aria-pressed', String(id === choisie));
    bande.setAttribute('aria-label', `Bande ${rang + 1} sur ${ordre.length}`);
  });
  const deplacer = (id, vers) => {
    ordre.splice(ordre.indexOf(id), 1);
    ordre.splice(vers, 0, id);
  };

  const saisir = (id) => (e) => {
    if (e.button !== 0 || geste) return;
    const bande = bandes.get(id);
    bande.setPointerCapture(e.pointerId);
    geste = { id, pointeur: e.pointerId, y: e.clientY, haut: bande.offsetTop, glisse: false };
  };
  const glisser = (id) => (e) => {
    if (geste?.pointeur !== e.pointerId) return;
    const chemin = e.clientY - geste.y;
    geste.glisse ||= Math.abs(chemin) >= TREMBLEMENT;
    if (!geste.glisse) return;
    choisie = null;
    const bande = bandes.get(id);
    const haut = Math.min(Math.max(geste.haut + chemin, 0), bande.offsetHeight * (ordre.length - 1));
    bande.style.top = `${haut}px`;
    deplacer(id, Math.round(haut / bande.offsetHeight));
    placer();
  };
  const lever = (id) => (e) => {
    if (geste?.pointeur === e.pointerId && !geste.glisse) toucher(id);
  };
  const lacher = (id) => (e) => {
    if (geste?.id !== id) return;
    bandes.get(id).style.top = '';
    geste = null;
    finDuGeste = e.timeStamp;
    placer();
  };
  /** Le clavier et les lecteurs d'écran cliquent sans faire de geste. */
  const cliquer = (id) => (e) => {
    if (e.timeStamp - finDuGeste > MEME_GESTE) toucher(id);
  };
  /** Un premier appui choisit une bande, le second échange les deux. */
  const toucher = (id) => {
    if (choisie !== null && choisie !== id) {
      const [i, j] = [ordre.indexOf(choisie), ordre.indexOf(id)];
      [ordre[i], ordre[j]] = [ordre[j], ordre[i]];
    }
    choisie = choisie === null ? id : null;
    placer();
  };
  const auClavier = (id) => (e) => {
    const pas = { ArrowUp: -1, ArrowDown: 1 }[e.key];
    if (!pas) return;
    e.preventDefault();
    choisie = null;
    deplacer(id, Math.min(Math.max(ordre.indexOf(id) + pas, 0), ordre.length - 1));
    placer();
  };
  for (const [id, bande] of bandes) {
    bande.addEventListener('touchstart', sansElan);
    bande.addEventListener('pointerdown', saisir(id));
    bande.addEventListener('pointermove', glisser(id));
    bande.addEventListener('pointerup', lever(id));
    bande.addEventListener('lostpointercapture', lacher(id));
    bande.addEventListener('click', cliquer(id));
    bande.addEventListener('keydown', auClavier(id));
  }
  placer();

  const [debut, fin] = boutsDuTri(question);
  return el('div', { class: 'question trier' },
    el('h1', {}, el('small', {}, 'Rangez ces nuances'), consigneDuTri(question)),
    el('div', { class: 'rangement' }, el('span', {}, debut), el('div', { class: 'bandes' }, ...bandes.values()), el('span', {}, fin)),
    el('p', { class: 'aide' }, 'Glissez une bande, ou touchez-en deux.'),
    el('div', { class: 'pied' }, el('button', { type: 'button', class: 'bouton', onclick: () => repondre([...ordre]) }, 'Valider')));
}

/** Les deux ordres côte à côte : une nuance bien placée fait une seule bande, une nuance mal placée se voit tout de suite. */
function corriger(question, { juste, reponse, comparees }, { parId }) {
  const [avant, apres] = comparees.map((id) => parId.get(id));
  const aplat = (id) => el('span', { class: 'aplat', fond: parId.get(id).hex });
  return {
    couleurs: el('div', { class: `tri-corrige ${juste ? 'juste' : ''}` },
      !juste && el('span', {}, 'votre ordre'), !juste && el('span', {}, 'le bon ordre'), !juste && el('span', {}),
      ...question.ordre.flatMap((id, i) => [!juste && aplat(reponse[i]), aplat(id), el('strong', {}, parId.get(id).nom)])),
    explication: expliquerTri(question, avant, apres, juste),
    repere: `${avant.nom}. ${avant.repere}`
  };
}

function resumer({ question, comparees }, { parId }) {
  const [avant, apres] = comparees.map((id) => parId.get(id));
  const adresse = `/comparer/${avant.id}/${apres.id}`;
  return {
    couleurs: question.ordre.map((id) => parId.get(id).hex),
    nom: question.critere === 'clarte' ? 'Tri par clarté' : 'Tri par teinte',
    adresse,
    erreur: { couleurs: [avant.hex, apres.hex], nom: avant.nom, detail: `à ranger avant ${apres.nom}`, adresse }
  };
}

export const trier = { nom: 'Trier', poser, corriger, resumer };
