# Nuancier

Appli web pour apprendre à nommer et à reconnaître les nuances de couleurs. Un seul utilisateur, surtout sur téléphone.

- Référence : `docs/cahier-des-charges.md`. S'il contredit ce fichier, c'est lui qui l'emporte.
- Plan validé le 31 décembre 2026 : `docs/plan.md`. Ses points 1 à 22 s'appliquent ; la section 8 dit ce que la phase 1 a changé.

**Avancement : phase 2/8 faite (questions, explications et tests), en attente de validation. Prochaine étape : la phase 3.** (À mettre à jour à chaque fin de phase.)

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
- Aucune donnée personnelle dans le dépôt, qui sera public. Page en `noindex`.
- Tests : `node --test`.
- `js/moteur/` ne connaît ni écran ni navigateur. `questions.js` fabrique et corrige les questions (de simples objets, avec des identifiants de nuances), `explication.js` écrit les phrases, `couleur.js` calcule. Les tests recontrôlent 10 000 questions par exercice.
- Après un changement dans les règles des questions, regarder aussi des exemples : une question peut respecter toutes les règles et n'avoir aucun intérêt.
- Après toute modification du catalogue : `node outils/construire.js`, qui recalcule statuts, sources et voisines, et refait la planche.
- Git : auteur anonyme, réglé dans ce dossier. Ne pas le changer. Aucun dépôt distant avant la phase 3.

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
