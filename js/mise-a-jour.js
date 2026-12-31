// Une nouvelle version ne doit pas rester bloquée derrière d'anciens fichiers.
//
// Le navigateur garde les fichiers une dizaine de minutes, chacun de son côté : juste après une mise en ligne,
// il pourrait mélanger l'ancienne et la nouvelle version. On lit donc version.json sans passer par cette réserve.
// S'il annonce autre chose que la version qui tourne, on propose de tout recharger d'un coup.

import { el } from './interface.js';
import { VERSION } from './version.js';

async function versionEnLigne() {
  const reponse = await fetch('version.json', { cache: 'no-store' });
  if (!reponse.ok) throw new Error(`Réponse ${reponse.status}`);
  return reponse.json();
}

function proposer({ version, fichiers }) {
  if (document.querySelector('.nouvelle-version')) return;
  const installer = async (e) => {
    e.target.disabled = true;
    e.target.textContent = 'Un instant…';
    await Promise.allSettled(fichiers.map((f) => fetch(f, { cache: 'reload' })));
    location.reload();
  };
  document.body.append(el('div', { class: 'nouvelle-version', role: 'status' }, `Une nouvelle version est prête (${version}).`, el('button', { type: 'button', onclick: installer }, 'Mettre à jour')));
}

export function surveillerLaVersion() {
  const verifier = async () => {
    try {
      const enLigne = await versionEnLigne();
      if (enLigne.version !== VERSION) proposer(enLigne);
    } catch {
      // Hors ligne : on garde la version présente.
    }
  };
  verifier();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') verifier();
  });
}
