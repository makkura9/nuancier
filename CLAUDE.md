# Nuancier

Appli web pour apprendre à nommer et à reconnaître les nuances de couleurs. Un seul utilisateur, surtout sur téléphone.

- En ligne : https://makkura9.github.io/nuancier/ (dépôt public `makkura9/nuancier`).
- Référence : `docs/cahier-des-charges.md`. S'il contredit ce fichier, c'est lui qui l'emporte.
- Plan validé le 31 décembre 2026 : `docs/plan.md`. Ses points 1 à 22 s'appliquent ; les sections 8 et suivantes disent ce que chaque phase a changé ou fixé.

**Avancement : phases 0 à 4 validées. Phases 5 à 8 faites et en ligne (version 0.8.2), à valider : le soir du 31 décembre, l'utilisateur a demandé de les enchaîner sans attendre.** (À mettre à jour à chaque validation.)

## Façon de travailler

1. Une phase à la fois (section 10 du cahier des charges). À la fin de chacune, s'arrêter et attendre la validation.
2. Fin de phase : « Phase n/8 faite », ce qui fonctionne, une vérification faisable en moins de 2 minutes.
3. Ne jamais inventer une valeur, une source ou une anecdote. Dire ce qui n'est pas vérifié.
4. En cas d'erreur : la cause, puis la correction.
5. Demander l'accord avant de créer le dépôt public, avant la première mise en ligne et avant toute suppression.
6. Une seule question à la fois, et seulement si la réponse change la suite.
7. Créer les fichiers et lancer les commandes soi-même. Guider pas à pas quand une action de l'utilisateur est indispensable.
8. À partir de la phase 3, à chaque phase : tests, affichage contrôlé en 390 × 844 px, mise en ligne, puis vérification que la version en ligne est bien la nouvelle.

## Technique

- HTML, CSS et JavaScript simples : ni framework, ni compilation, ni dépendance, ni ressource externe.
- Chemins relatifs : l'appli est servie dans le sous-dossier `/nuancier/`.
- Aucune donnée personnelle dans le dépôt, qui est public. Page en `noindex`.
- Tests : `node --test`. Essai sur ce PC : `node outils/serveur.js`, puis `http://localhost:8080/nuancier/`. Ce serveur ne donne pas `sw.js`, pour que les modifications se voient. Mode avion : `node outils/serveur.js avion`, avec un autre port dans la variable `PORT`.
- Mise en ligne :
  1. `node outils/version.js <numéro>`, qui inscrit le numéro, la liste des fichiers et leurs empreintes dans `sw.js`. À relancer après la moindre modification : une empreinte fausse empêche l'appli de s'enregistrer (un test le vérifie). Nouveau numéro à chaque mise en ligne.
  2. Tests, enregistrement, puis `git push` : GitHub Pages publie la racine de `main`.
  3. `node outils/en-ligne.js`, qui attend la nouvelle version et compare chaque fichier.
- `js/app.js` associe chaque adresse (`#/jeu`) à un écran, c'est-à-dire une fonction qui rend `{ titre, contenu, ambiance, onglet }`. Un exercice de plus : un fichier dans `js/exercices/`, son nom dans `js/exercices/tous.js`, qui dit ce qu'il doit fournir, et dans `MELANGE` (`js/ecrans/partie.js`).
- Une scène de plus : un dessin dans `images/scenes/` et ses objets dans `donnees/scenes.json`. `tests/scenes.test.js` dit les règles : décor en gris neutres, une zone à colorier par objet, un nom d'objet qui ne donne pas la réponse.
- Une anecdote à changer : `anecdote` (`texte`, 160 caractères au plus, et `source`) dans `donnees/nuances.json`, après avoir lu la page citée. Un site de plus se nomme dans `js/sources.js`. Sans source fiable : `null`. `outils/anecdotes.html` les montre toutes ; l'utilisateur y marque celles qui ne vont pas et colle la liste « ANECDOTES À REVOIR ».
- Mode terrain : la question porte alors `terrain`, les couleurs à montrer à la place des références. Pour afficher une nuance dans une question, toujours passer par `couleurMontree` (`js/exercices/correction.js`).
- Les autres sites du compte partagent le même stockage : toujours passer par `js/memoire.js`, qui ajoute le préfixe `nuancier.`, et ne jamais tout effacer. Même règle pour les fichiers gardés par `sw.js`, avec le préfixe `nuancier-`.
- `sw.js` sert les fichiers de l'appli tels qu'ils étaient à son installation. Une page de `outils/` qui veut la dernière version d'un fichier ajoute « ?… » à son adresse, comme `anecdotes.html`.
- `js/moteur/` ne connaît ni écran ni navigateur. `questions.js` fabrique et corrige les questions (de simples objets, avec des identifiants de nuances), `explication.js` écrit les phrases, `couleur.js` calcule. Les tests recontrôlent 10 000 questions par exercice.
- La progression est un simple objet (`sauvegarde.js` en donne la forme), que `revision.js`, `jeu.js` et `seance.js` lisent et modifient. Changer sa forme : augmenter `FORMAT` et convertir l'ancienne dans `reparer`, car l'utilisateur a une vraie progression à ne pas perdre.
- Les jours sont des numéros du calendrier (`numeroDuJour`), jamais des heures : c'est ce qui résiste au changement d'heure.
- `tests/page-factice.js` fait tourner l'appli entière sans navigateur : `partie.test.js` y joue le jeu libre, `progression.test.js` des jours de séances, `hors-ligne.test.js` le mode avion et les mises à jour. À compléter quand un écran change. L'affichage et les gestes au doigt, eux, s'essaient dans un vrai navigateur.
- Là où le doigt déplace quelque chose : `touch-action: none` dans la feuille de style et `sansElan` (`js/interface.js`) sur `touchstart`, sinon l'appui suivant peut se perdre.
- Après un changement dans les règles des questions, regarder aussi des exemples : une question peut respecter toutes les règles et n'avoir aucun intérêt.
- Après toute modification du catalogue : `node outils/construire.js`, qui recalcule statuts, sources et voisines, et refait la planche.
- Licences, choisies le 1er janvier 2027 : MIT pour le code (`LICENSE`), CC BY-SA 4.0 pour `donnees/nuances.json` (`LICENSE-CATALOGUE`), détail dans `LICENCES.md`. Une source de plus : vérifier que ses conditions le permettent, puis l'y ajouter. Jamais de valeur de l'EPFL (« photos ») dans le catalogue : elles excluent l'usage commercial.
- Git : auteur anonyme et accès à GitHub (par `gh`) réglés dans ce dossier seulement. Ne pas les changer.

## Intégrer les choix faits sur la planche

Les couleurs peuvent encore être corrigées. L'utilisateur colle alors des lignes `id hex source` ou `id retirer`. Pour chaque choix : `hex` et le statut `arbitré` dans `donnees/nuances.json`, `retenue` dans `outils/candidats.json`. Si la source est `libre`, y ajouter d'abord une valeur `choix`. Relire le repère, qui décrit l'ancienne couleur, puis relancer l'outil et les tests.

## Interface

- Textes courts, en français, au vouvoiement.
- Téléphone tenu verticalement, à une main. Zones tactiles d'au moins 44 px.
- Ni chronomètre ni compte à rebours.

## Couleurs

- Fond gris neutre (R = V = B) pendant les exercices. Nuances en aplats : ni dégradé, ni ombre, ni transparence, ni contour coloré.
- « Juste » et « faux » : une icône et un mot, jamais un voile de couleur sur la nuance.
- Après chaque réponse, juste ou fausse : les couleurs côte à côte et une explication calculée.
- Écarts en CIEDE2000, seuils dans un seul fichier de réglages. Deux nuances à moins de 5 ne sont jamais opposées.
