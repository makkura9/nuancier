# Cahier des charges : « Nuancier », appli web pour apprendre à distinguer les nuances de couleurs

## 1. Votre rôle et la façon de travailler

Vous réalisez une appli web complète et vous la mettez en ligne sur GitHub Pages (compte `makkura9`).
Créez vous-même tous les fichiers, exécutez vous-même les commandes, et guidez-moi pas à pas quand une action de ma part est indispensable.

Règles de travail :

1. Avancez **par phases** (section 10). À la fin de chaque phase, arrêtez-vous et attendez ma validation.
2. Chaque fin de phase contient : l'avancement (« Phase n/8 faite »), ce qui fonctionne, et une vérification que je peux faire en moins de 2 minutes.
3. **Rigueur absolue.** Si une information (code couleur, origine d'un nom) n'est pas vérifiée, dites-le. N'inventez jamais une valeur, une source ou une anecdote.
4. En cas d'erreur, indiquez la cause, puis la correction.
5. Demandez mon accord avant de créer le dépôt public, avant la première mise en ligne et avant toute suppression.
6. Une seule question à la fois, et seulement si la réponse change la suite.

## 2. Le but

Je veux savoir nommer et reconnaître les nuances : ne plus confondre vert forêt, vert canard et vert olive.

- **Mes difficultés** : mettre un nom sur une couleur, imaginer une couleur à partir de son nom, la reconnaître en situation (un objet, un vêtement, un paysage). Voir que deux couleurs diffèrent ne me pose pas de problème.
- **Utilisateur** : moi seul. Pas de compte, pas de serveur, pas de statistiques de visite.
- **Appareil** : le téléphone surtout, tenu verticalement, à une main. L'appli doit rester utilisable sur ordinateur.
- **Ton** : didactique et amusant, textes courts, en français, au vouvoiement.

## 3. Le catalogue : environ 120 nuances, en 6 paliers de 20

### 3.1 Ce qu'il faut savoir avant de commencer

Il n'existe pas de correspondance officielle entre les noms de couleurs français et les codes hexadécimaux. La page « Liste de noms de couleur » de Wikipédia avertit elle-même que ses codes sont des choix de contributeurs et non des références. Le catalogue est donc une **convention raisonnée**, et l'appli doit le dire dans sa page « À propos ».

### 3.2 Source de départ

Paquet npm `recueil-de-couleur` (licence MIT, dépôt `meodai/noms-de-couleur`), version 0.13.0 examinée : 2473 noms français avec code hexadécimal et lien vers la source.

- Gardez **uniquement** les entrées dont le lien mène à `fr.wiktionary.org` (405) ou à `deleze.name` (336).
- Écartez les noms commerciaux de peinture (`peinturesmf.com`, `duluxvalentine.com`, etc.).
- Utilisez le paquet comme source de données seulement. L'appli finale n'en dépend pas. Conservez la mention de licence MIT.

### 3.3 Pièges déjà repérés dans cette source

| Problème | Détail |
|---|---|
| Sens héraldique | « Sable » vaut `#090909` (noir du blason), pas la couleur du sable |
| Valeurs contradictoires | « Indigo » `#791cf8` contre « Bleu Indigo » `#253b73` |
| Valeurs surprenantes | « Moutarde » `#c8d001` et « Safran » `#f3d617` : à contrôler |
| Quasi-doublons | Olive / Vert Olive (écart 0,4) ; Bordeaux / Grenat (2,8) ; Écru / Ivoire (3,1) ; Vert Olive / Vert Kaki (3,5) |
| Nom absent | **« Vert forêt » n'y figure pas**, alors que je le veux dans le catalogue |

(Écarts calculés en CIEDE2000, voir section 4.)

### 3.4 Méthode

1. Choisissez environ 120 noms **réellement employés** en français, répartis en familles : rouges, roses, oranges, jaunes, verts, bleus, violets, bruns, beiges et blancs, gris et noirs.
2. Pour chaque nom, cherchez une **deuxième source** indépendante. Donnez un statut :
   - `confirmé` : les deux sources diffèrent de moins de 10 (CIEDE2000) ;
   - `à arbitrer` : elles diffèrent davantage, ou la valeur contredit le sens courant du nom ;
   - `source unique` : aucune deuxième source trouvée.
3. Produisez une **planche de contrôle** (`outils/planche.html`) : chaque nuance en grand, avec son nom, ses valeurs concurrentes côte à côte, ses sources et son statut. Je tranche moi-même les cas « à arbitrer ».
4. Paliers : le premier contient des couleurs courantes et bien séparées ; les suivants se resserrent. Vert olive, vert canard et vert forêt arrivent au plus tard au palier 2.

### 3.5 Format de chaque nuance (`donnees/nuances.json`)

`id`, `nom`, `hex`, `famille`, `palier`, `statut`, `sources` (liste d'URL), `voisines` (liste d'`id`), `repere` (une phrase pour s'en souvenir, fondée sur un objet concret), `anecdote` (texte et URL de la source, ou `null`).

## 4. Le moteur de couleur

- Conversions sRGB → CIELAB (blanc D65) et sRGB → OKLCH, écart **CIEDE2000**, le tout écrit sans dépendance dans un module testé.
- Valeurs de contrôle pour les tests :
  - CIEDE2000 entre Lab (50 ; 2,6772 ; −79,7751) et (50 ; 0 ; −82,7485) = 2,0425 ;
  - CIEDE2000 entre Lab (50 ; 2,5 ; 0) et (73 ; 25 ; −18) = 27,1492 ;
  - `#228B22` → Lab (50,59 ; −49,59 ; 45,02), à 0,1 près.
- Seuils de départ, regroupés dans un seul fichier de réglages :

| Écart entre deux nuances | Usage |
|---|---|
| moins de 5 | « voisines » : jamais opposées dans une question |
| 5 à 10 | niveau difficile |
| 10 à 20 | niveau moyen |
| plus de 20 | niveau facile |

## 5. Les exercices

Après **chaque** réponse, juste ou fausse, l'appli montre les couleurs côte à côte et explique ce qui les distingue. Cette explication est **calculée** à partir des valeurs OKLCH (plus claire ou plus sombre, plus vive ou plus grise, tire vers le bleu ou vers le jaune), puis complétée par le `repere`. C'est le cœur pédagogique de l'appli.

1. **Quiz**, dans les deux sens : un nom et 4 couleurs ; une couleur et 4 noms.
2. **Duel** : deux nuances proches et un seul nom. Laquelle est le vert canard ?
3. **Recréer la couleur** : un nom seul, trois curseurs (teinte, saturation, luminosité) qui partent d'un gris. La cible n'apparaît qu'après validation, à côté de mon essai. Score = max(0, 100 − 4 × écart CIEDE2000). Variante d'initiation avec la cible visible.
4. **Trier** : remettre 5 nuances dans l'ordre, de la plus claire à la plus sombre ou d'une teinte à l'autre. L'ordre attendu doit être sans ambiguïté (écart minimal imposé entre deux voisines).
5. **L'intrus** : 4 nuances, dont une d'une autre famille. Un seul intrus défendable.
6. **Scènes dessinées** : au moins 5 illustrations SVG originales (par exemple forêt, salon, garde-robe, marché, bord de lac).
   - Deux types de question : « Touchez l'objet vert sapin » et « De quelle couleur est le fauteuil ? ».
   - Chaque zone est recolorée par l'appli avec une nuance du catalogue plausible pour l'objet, afin que la même scène serve souvent.
   - Les zones interrogées sont en aplat exact : ni dégradé, ni transparence, ni filtre, ni ombre par-dessus.
   - Dessins de votre création, sans personnage ni marque existants.

**Mode terrain**, au dernier palier : la couleur affichée s'écarte légèrement de la référence (3 au maximum), tout en restant nettement plus proche du bon nom que de tout autre. But : apprendre qu'un nom désigne une zone et non un point exact.

**Pas de chronomètre ni de compte à rebours.**

## 6. La progression

- **Séance du jour** : environ 5 minutes, 12 questions, choisies par l'appli : d'abord les nuances à revoir, puis mes confusions, puis 3 nouvelles nuances au maximum.
- **Répétition espacée** à 5 boîtes : 1, 2, 4, 8 et 16 jours. Une erreur ramène la nuance en boîte 1.
- **Journal des confusions** : l'appli retient quelles nuances je confonds et les oppose plus souvent en duel. Un écran « Mes confusions » les affiche.
- **Jeu libre** : choix de l'exercice, de la famille et de la difficulté, sur les paliers débloqués. Un réglage permet de tout débloquer.
- **Présentation avant interrogation** : une nouvelle nuance est toujours montrée d'abord avec son nom, son repère et sa voisine la plus proche.

## 7. Le jeu

- Points, niveaux avec des titres amusants, badges (par famille, par exercice, par palier).
- Série de jours consécutifs, avec un joker par semaine pour qu'un oubli n'efface pas tout.
- Palier suivant débloqué quand 80 % des nuances du palier ont atteint la boîte 3.
- **Anecdotes** sur l'origine des noms, révélées quand une nuance est acquise. Une anecdote sans source fiable n'est pas publiée : le champ reste à `null` et l'appli n'affiche rien. Rédigez-les avec vos propres mots.
- Écran **Nuancier** : toutes les nuances, classées par famille, avec recherche, fiche détaillée et comparaison libre de deux nuances.

## 8. Affichage : les couleurs doivent rester justes

- Fond de tous les exercices en **gris neutre** (R = V = B). Une couleur vive autour d'une nuance fausse sa perception : l'interface reste sobre pendant les exercices, la fantaisie va dans les écrans d'accueil, de niveau et de badges.
- Nuances en grands aplats, sans dégradé, ombre, contour coloré ni transparence.
- « Juste » et « faux » sont signalés par une icône et un mot, jamais par un voile vert ou rouge sur la nuance.
- Empêchez le mode sombre automatique du navigateur de modifier les couleurs.
- Au premier lancement, un conseil court : désactiver le filtre de lumière bleue (Night Shift, True Tone ou équivalent) et régler une luminosité moyenne. Précisez que le rendu varie d'un écran à l'autre.
- Zones tactiles d'au moins 44 px, texte lisible, animations réduites si le système le demande.

## 9. Technique

- HTML, CSS et JavaScript simples, sans framework, sans étape de compilation, sans ressource externe (ni CDN ni police distante).
- Chemins relatifs : l'appli est servie dans un sous-dossier, `https://makkura9.github.io/nuancier/`.
- **Installable** sur l'écran d'accueil et **utilisable hors ligne** (manifeste et service worker). Prévoyez une vraie stratégie de mise à jour : une nouvelle version ne doit pas rester bloquée derrière l'ancien cache.
- Progression dans `localStorage`, avec un numéro de version du format et une lecture qui résiste à des données absentes ou abîmées.
- **Exporter et importer** la progression dans un fichier. Safari peut effacer les données d'un site resté sans visite ; l'installation sur l'écran d'accueil et l'export limitent ce risque.
- Dépôt **public** `nuancier` (nécessaire pour GitHub Pages avec un compte gratuit). Ajoutez `noindex`. Aucune donnée personnelle dans le dépôt.
- Tests automatiques avec `node --test`, sans dépendance :
  - moteur de couleur, avec les valeurs de la section 4 ;
  - validité du catalogue (identifiants et noms uniques, codes valides, sources présentes, voisines réciproques) ;
  - 10 000 questions générées par type d'exercice : une seule bonne réponse, pas de nuances voisines opposées, seuils respectés ;
  - répétition espacée, avec des dates simulées, changement d'heure compris.

## 10. Les phases

| Phase | Contenu | Ce que je valide |
|---|---|---|
| 0 | Vérifier les outils (git, GitHub, Node). Enregistrer ce document dans `docs/cahier-des-charges.md` et créer un `CLAUDE.md` court qui reprend les règles. Signaler toute incohérence. Proposer l'arborescence et la liste des écrans. **Aucun code d'appli.** | Le plan |
| 1 | Catalogue et planche de contrôle | Les couleurs, une par une si nécessaire |
| 2 | Moteur de couleur, générateur de questions, tests | Le résultat des tests |
| 3 | Structure de l'appli, écran Nuancier, Quiz, Duel. Première mise en ligne | L'essai sur mon téléphone |
| 4 | Recréer, Trier, L'intrus | Les trois exercices |
| 5 | Séance du jour, répétition espacée, confusions, niveaux, badges, séries | Une séance complète |
| 6 | Scènes dessinées et mode terrain | Les dessins |
| 7 | Anecdotes sourcées | Les textes et leurs sources |
| 8 | Installation, hors ligne, export et import, contrôle final, `README.md` | L'usage en mode avion |

À chaque phase à partir de la phase 3 : tests relancés, affichage contrôlé en 390 × 844 px, mise en ligne, puis vérification que la version en ligne est bien la nouvelle.

## 11. Pour commencer

Faites **uniquement la phase 0**, puis attendez ma validation.
