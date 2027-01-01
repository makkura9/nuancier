// L'appli sur l'écran d'accueil : est-elle installée, et comment l'installer ici ?

// Chrome et ses proches annoncent qu'ils peuvent installer l'appli. On garde l'annonce pour le bouton des réglages.
let proposition = null;

export const estInstallee = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

/** « installee », « bouton », « iphone » (seul Safari connaît navigator.standalone) ou « menu ». */
export const commentInstaller = () => {
  if (estInstallee()) return 'installee';
  if (proposition) return 'bouton';
  return 'standalone' in navigator ? 'iphone' : 'menu';
};

/** Montre la fenêtre d'installation du navigateur. Rend true si le joueur accepte. */
export async function installer() {
  const { outcome } = await proposition.prompt();
  proposition = null; // elle ne sert qu'une fois
  return outcome === 'accepted';
}

export function surveillerLInstallation() {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    proposition = e;
  });
  window.addEventListener('appinstalled', () => (proposition = null));
  // Une appli installée peut demander que ses données ne soient pas effacées quand la place manque.
  if (estInstallee()) navigator.storage?.persist?.();
}
