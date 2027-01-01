# Plan du projet Nuancier

Écrit en phase 0. **Validé en entier le 31 décembre 2026.** Les huit phases sont faites et validées depuis le 1er janvier 2027.

Les points réglés sont numérotés de 1 à 22, chacun avec la solution retenue (→). Les sections 8 et suivantes disent ce que chaque phase a changé ou fixé.

## 1. Les outils

| Outil | État sur ce PC | Nécessaire à partir de |
|---|---|---|
| git | Installé (2.50.1). Auteur anonyme, réglé pour ce dossier en phase 1 | phase 1 |
| Node.js | Installé en phase 1 : 26.15.1 LTS | phase 1 |
| Compte GitHub | `makkura9`. Dépôt public `nuancier` créé en phase 3 | phase 3 |
| GitHub CLI (`gh`) | Installé en phase 3 : 2.108.0 | phase 3 |

Ce PC est relié à GitHub depuis la phase 3, par un code que vous avez validé.

## 2. Ce que j'ai contrôlé

- Les chiffres du cahier des charges sont exacts : 2473 noms, 405 et 336 entrées à garder, valeurs des pièges, quatre écarts entre quasi-doublons, trois valeurs de contrôle, absence de « vert forêt ».
- 120 nuances distantes d'au moins 5 : faisable (au moins 196 noms dans le Wiktionnaire seul).
- 20 nuances courantes toutes distantes d'au moins 20, pour un palier 1 entièrement facile : difficile. Sur 40 noms très courants, je n'en trouve que 17 à la fois. Le palier 1 aura donc sans doute quelques paires entre 10 et 20.

## 3. Les points à régler

### Les sources

**1. La liste de deleze.name est la gamme de fils à broder DMC.** 450 de [ses 454 valeurs](https://www.deleze.name/marcel/photo/noms-couleurs/454-couleurs.php) sont identiques à celles d'une [table des fils DMC](https://github.com/seanockert/rgb-to-dmc) publiée par un tiers. C'est donc un nuancier commercial, comme les peintures que vous écartez. La page ne cite pas son origine et présente ses valeurs comme indicatives.

→ Je la garde comme témoin, jamais comme seule source, et j'écarte ses noms de fantaisie (« Bleu Navajo », « Eau bleutée »).

**2. Wikipédia et le Wiktionnaire ne sont pas indépendants.** 135 de leurs 140 noms communs ont exactement la même valeur, et le [Wiktionnaire](https://fr.wiktionary.org/wiki/Th%C3%A9saurus:couleur/fran%C3%A7ais) demande à ses contributeurs de rester cohérents avec [Wikipédia](https://fr.wikipedia.org/wiki/Liste_de_noms_de_couleur).

→ Wikipédia ne compte pas comme deuxième source.

**3. Il existe une source indépendante : le [thésaurus de couleurs de l'EPFL](https://www.epfl.ch/labs/ivrl/research/image-mining/multi-lingual-color-thesaurus/).** Il contient 560 noms français, estimés à partir d'images trouvées sur Google Images. Ses valeurs sont bien plus ternes que celles du Wiktionnaire, mais elles aident à départager : pour « Moutarde », il est à 6,7 de la liste DMC et à 25,5 du Wiktionnaire.

→ Je m'en sers pour départager, pas pour fixer une valeur. Licence CC BY-NC-SA 3.0, à citer dans « À propos ». Autre piste à étudier en phase 1 : les noms RAL en français (« vert olive », « vert sapin »).

**4. Vous aurez beaucoup de cas à trancher.** 184 noms figurent dans au moins deux de ces trois listes. Pour 64 seulement, soit un tiers, deux valeurs sont à moins de 10 l'une de l'autre.

→ La planche propose déjà une valeur et sa raison : vous ne corrigez que celles qui ne vous conviennent pas. Un bouton copie vos choix, que vous me collez ensuite.

**5. Vos trois verts posent tous problème.**

| Nom | Valeurs trouvées | Difficulté |
|---|---|---|
| Vert olive | `#718e24` Wiktionnaire, `#94ab4f` DMC, `#909e61` EPFL | 10,2 entre les deux premières, juste au-dessus de votre seuil |
| Vert canard | `#559392` DMC, rien d'autre | L'[Office québécois de la langue française](https://vitrinelinguistique.oqlf.gouv.qc.ca/fiche-gdt/fiche/17016876/vert-canard) le décrit comme un vert bleuté foncé ; cette valeur est de clarté moyenne |
| Vert forêt | `#1c3f29` EPFL, `#228b22` [couleur web `forestgreen`](https://www.w3.org/TR/css-color-4/) | 28 d'écart : très sombre d'un côté, vert franc de l'autre |

→ Je les mets en tête de la planche, et je les place au palier 1 si les valeurs retenues sont assez éloignées, car le palier 2 ne s'ouvre pas avant le 10e jour.

### Les contradictions

**6. « Confirmé » est plus large que le niveau difficile.** Deux sources sont dites d'accord à moins de 10, alors que le niveau difficile oppose des nuances distantes de 5 à 10. L'appli pourrait vous compter faux pour une différence plus fine que le désaccord entre ses sources.

→ Au niveau difficile, seulement des nuances dont les sources concordent à moins de 5, ou dont vous avez fixé la valeur.

**7. La phase 1 a besoin du calcul d'écart, prévu en phase 2.** Les statuts, les voisines et les paliers en dépendent.

→ J'écris le module de couleur et ses tests au début de la phase 1. Le générateur de questions reste en phase 2.

**8. Le fond gris neutre et les scènes s'opposent.** Un canapé rouge à côté du vert à reconnaître fausse la perception, et un feuillage de décor peut devenir une deuxième bonne réponse.

→ Décor en gris neutres. Seuls les objets sur lesquels porte la question sont en couleur.

**9. Le palier 1 convient mal à deux exercices.** Avec des couleurs bien séparées, il offre très peu de duels serrés, et rarement trois nuances d'une même famille pour L'intrus.

→ L'appli grise les choix qui manquent de questions. Ils s'ouvrent avec les paliers suivants.

**10. L'export arrive après la progression.** La progression commence en phase 5, l'export et l'installation en phase 8. Or, sur iPhone, une appli installée [ne partage pas son stockage avec Safari](https://bugs.webkit.org/show_bug.cgi?id=181849) : le jour de l'installation, votre progression semblerait perdue.

→ J'avance l'export et l'import à la phase 5.

**11. « Voisine » a trois sens** : écart inférieur à 5 (sections 3 et 4), nuance suivante dans un tri (section 5), nuance la plus proche (section 6).

→ Trois termes distincts : « voisine », « suivante », « la plus proche ».

### Les règles qui manquent

**12. Que devient une nuance réussie en boîte 5 ?** Si elle revient tous les 16 jours, les révisions finissent par occuper les 12 questions. J'ai simulé 60 parcours de 400 jours avec 80 % de bonnes réponses : 5 seulement voient les 120 nuances.

→ Une nuance réussie en boîte 5 quitte la séance du jour et reste en jeu libre. Avec cette règle, les 60 parcours vont au bout, vers le 96e jour.

**13. La première séance a 12 questions pour 3 nuances.** C'est l'effet du maximum de 3 nouvelles nuances. La deuxième en a 6.

→ Les nuances du jour reviennent dans plusieurs exercices, et seule la première réponse du jour change la boîte. Les mauvaises propositions peuvent être des nuances pas encore présentées.

**14. Le nom peut donner la réponse.** Si un seul des quatre aplats est vert, « vert olive » se devine sans rien savoir.

→ Chaque quiz contient au moins une mauvaise réponse de la même famille, dès que les paliers ouverts le permettent.

**15. Qu'est-ce qu'une réussite ?** Recréer donne un score ; Trier et L'intrus ne demandent aucun nom.

→ Recréer est réussi à partir de 60 points (écart de 10). Trier et L'intrus rapportent des points sans toucher aux boîtes. En jeu libre, les boîtes ne bougent pas : on y gagne des points, et les erreurs alimentent les confusions.

**16. « Acquise » n'est pas défini**, alors que les anecdotes en dépendent.

→ Boîte 3 atteinte au moins une fois. C'est aussi ce qui compte pour ouvrir le palier suivant.

**17. Recréer part d'un gris.** Sans saturation, le curseur de teinte ne change rien à l'écran. Et pour une nuance grise, le départ est déjà presque la réponse.

→ Saturation en premier curseur, avec un mot d'aide. Gris de départ toujours éloigné de la cible.

**18. « Nettement plus proche » (mode terrain) n'est pas chiffré.**

→ Au moins deux fois plus proche du bon nom que de tout autre.

**19. Le format du catalogue est incomplet.** Aucun statut ne correspond à un cas que vous avez tranché, et des voisines écrites à la main seraient fausses dès qu'on change le seuil.

→ Un statut de plus, `arbitré`. `voisines` est calculé par un outil. Deux champs de plus : `ecartSources` (pour le point 6) et `autresNoms` (chercher « Olive » mène à « Vert olive »).

### La publication

**20. Vos sites partagent le même stockage.** Pour le navigateur, Nuancier et vos cinq sites déjà publiés sous `makkura9.github.io` forment un seul espace. D'après leur code, aucun ne l'efface en entier.

→ Les données de Nuancier portent toutes le préfixe `nuancier.`, et l'appli ne supprime que son propre cache.

**21. Des données personnelles pourraient être publiées.** Git inscrit une adresse e-mail dans chaque version enregistrée, et la section 1 du cahier des charges contient une phrase qui vous présente.

→ J'utilise l'adresse anonyme fournie par GitHub (`275635957+makkura9@users.noreply.github.com`). Avant le premier enregistrement git, je retire cette phrase de la copie dans `docs/`. `prompt-nuancier.md` reste intact et hors du dépôt.

**22. Deux protections ont des limites.** `noindex` cache l'appli aux moteurs de recherche, mais pas le dépôt sur github.com. Le blocage du mode sombre automatique est [documenté pour Chrome](https://developer.chrome.com/blog/auto-dark-theme) ; je ne l'ai pas vérifié pour les autres navigateurs.

→ Contrôle sur votre téléphone en phase 3.

## 4. L'arborescence

```text
nuancier/
├── index.html               l'appli, en une seule page                    phase 3
├── manifest.webmanifest     installation sur l'écran d'accueil            phase 8
├── sw.js                    hors ligne et mises à jour                    phase 8
├── version.json             numéro de version et liste des fichiers       phase 3
├── css/style.css                                                          phase 3
├── js/
│   ├── app.js               démarrage, passage d'un écran à l'autre       phase 3
│   ├── reglages.js          tous les seuils, à un seul endroit            phase 1
│   ├── interface.js         boutons, aplats, icônes, communs aux écrans   phase 3
│   ├── memoire.js           ce que garde le navigateur                    phase 3
│   ├── installation.js      installer l'appli sur l'écran d'accueil       phase 8
│   ├── mise-a-jour.js       propose la nouvelle version                   phase 3
│   ├── sources.js           noms des sources affichés dans les fiches     phase 3
│   ├── version.js           la version qui tourne                         phase 3
│   ├── moteur/              calculs, testés sans navigateur
│   │   ├── couleur.js       conversions et CIEDE2000                      phase 1
│   │   ├── explication.js   « plus sombre, tire vers le bleu »            phase 2
│   │   ├── questions.js     générateur de questions                       phase 2
│   │   ├── recherche.js     recherche dans le Nuancier                    phase 3
│   │   ├── scenes.js        les nuances que chaque objet peut porter      phase 6
│   │   ├── revision.js      boîtes et confusions                          phase 5
│   │   ├── seance.js        composition de la séance du jour              phase 5
│   │   ├── jeu.js           points, niveaux, badges, paliers, série       phase 5
│   │   └── sauvegarde.js    lecture prudente, export, import              phase 5
│   ├── ecrans/              un fichier par écran                          phase 3
│   └── exercices/           un fichier par exercice, liste dans tous.js   phases 3 et 4
├── donnees/
│   ├── nuances.json         le catalogue                                  phase 1
│   └── scenes.json          objets et nuances plausibles                  phase 6
├── images/
│   ├── scenes/              dessins SVG                                   phase 6
│   └── icones/              icônes de l'appli                             phases 3 et 8
├── outils/                  sert à fabriquer, pas à jouer
│   ├── candidats.json       valeurs relevées dans chaque source           phase 1
│   ├── construire.js        calcule les voisines, fabrique la planche     phase 1
│   ├── planche-modele.html  mise en page de la planche                    phase 1
│   ├── planche.html         planche de contrôle, s'ouvre au double-clic   phase 1
│   ├── anecdotes.html       relecture des anecdotes, en ligne             phase 7
│   ├── en-ligne.js          compare l'appli en ligne à celle du PC        phase 3
│   ├── serveur.js           essai de l'appli sur ce PC                    phase 3
│   └── version.js           à lancer avant chaque mise en ligne           phase 3
├── tests/                   un fichier par sujet                          phase 1
├── docs/
│   ├── cahier-des-charges.md                                              fait
│   ├── ecrans.png           l'image du README                             phase 8
│   └── plan.md              ce document                                   fait
├── CLAUDE.md                règles de travail                             fait
├── README.md                présentation du projet                        phase 8
├── LICENSE                  licence du code : MIT                         phase 8
├── LICENSE-CATALOGUE        licence du catalogue : CC BY-SA 4.0           phase 8
├── LICENCES.md              qui peut réutiliser quoi, sources citées      phases 1 et 8
├── package.json             aucune dépendance ; sert à lancer les tests   phase 1
├── .gitignore, .gitattributes                                             phase 1
├── .nojekyll                GitHub publie les fichiers tels quels         phase 3
└── prompt-nuancier.md       votre original, hors du dépôt
```

L'appli est à la racine, car GitHub Pages publie [soit la racine, soit `docs/`](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site), et `docs/` contient la documentation. `outils/`, `tests/` et `docs/` seront donc visibles en ligne, comme tout le dépôt public.

## 5. Les écrans

Une barre en bas de l'écran, sous le pouce : **Accueil, Jeu libre, Nuancier, Progrès**. Elle disparaît pendant un exercice. Réglages et À propos s'ouvrent depuis l'accueil.

| Écran | Contenu | Phase |
|---|---|---|
| Premier lancement | Conseil d'affichage : filtre de lumière bleue, mode d'écran, luminosité, différences entre écrans | 3, complété en 8 |
| Accueil | Bouton « Séance du jour », série, niveau, palier en cours | 3, complété en 5 |
| Présentation d'une nuance | Aplat, nom, repère, nuance la plus proche | 5 |
| Exercice | Une question à la fois. Six formes : Quiz, Duel, Recréer, Trier, L'intrus, Scène | 3, 4 et 6 |
| Correction | Couleurs côte à côte, explication calculée, repère | 3 |
| Bilan de séance | Points, nuances acquises, badge ou anecdote gagnés, palier ouvert | 5 |
| Jeu libre | Choix de l'exercice, de la famille et de la difficulté | 3, complété à chaque phase |
| Nuancier | Toutes les nuances par famille, recherche | 3 |
| Fiche d'une nuance | Aplat, nom, repère, statut, sources, anecdote | 3, anecdotes en 7 |
| Comparaison | Deux nuances au choix et ce qui les distingue | 3 |
| Progrès | Niveau et titre, badges, paliers, série et joker | 5 |
| Mes confusions | Nuances confondues, avec un bouton pour les opposer en duel | 5 |
| Réglages | Tout débloquer, exporter, importer, revoir le conseil d'affichage, installer l'appli, état du mode avion | 5, complété en 8 |
| À propos | Le catalogue est une convention, sources et licences, version de l'appli | 3 |

Le Nuancier montre les 120 nuances dès le début : les paliers ne limitent que les exercices. Les écrans où l'on juge une couleur sont en gris neutre ; la fantaisie va dans Accueil, Bilan et Progrès.

## 6. Ce qui change dans les phases

| Phase | Changement proposé |
|---|---|
| 1 | Ajout du module de couleur et de ses tests (point 7). Historique git sur ce PC seulement |
| 2 | Générateur de questions et tests, sauf les scènes, qui attendent leurs dessins en phase 6 |
| 5 | Ajout de l'export et de l'import (point 10) |
| 8 | Sans l'export et l'import, déjà faits. Choix d'une licence pour le dépôt : une partie des valeurs vient du Wiktionnaire (CC BY-SA 4.0), qui demande un partage aux mêmes conditions |

Rien n'est publié avant la phase 3, et pas sans votre accord.

## 7. Limites de mes vérifications

- Les simulations du point 12 supposent la même chance de réussite à chaque question. Elles montrent un ordre de grandeur, pas une prévision.
- La table DMC du point 1 vient d'un projet public, pas de DMC.
- La séparation du stockage sur iPhone (point 10) s'appuie sur une réponse d'un développeur de WebKit datant de 2022. Pas confirmé sur un iPhone.
- Pour les couleurs RAL, je n'avais pas trouvé de table officielle. C'était inexact : le site de RAL affiche une valeur par teinte.

## 8. Ce que la phase 1 a changé

**De meilleures sources.** Une [étude de l'université de Washington](https://github.com/uwdata/color-naming-in-different-languages) contient 6803 réponses de francophones qui ont nommé des couleurs à l'écran ; j'en utilise 6151. S'y ajoutent l'[enquête xkcd](https://xkcd.com/color/rgb/) pour les noms anglais équivalents, RAL, et des relevés du chimiste Chevreul (1861). Il restait 32 cas à arbitrer sur 120, au lieu des deux tiers annoncés au point 4. Vous avez retenu les 32 valeurs proposées, le 31 décembre 2026.

**L'EPFL ne compte plus** (points 3 et 4). Ses valeurs viennent d'images trouvées en ligne et sont parfois hors sujet : « taupe » y est vert. Elles restent affichées sur la planche, mais ne confirment ni ne contredisent rien.

**Vert canard a trouvé ses sources** (point 5). Chevreul l'a relevé sur le canard lui-même, et un dictionnaire américain de 1930 s'accorde avec lui. D'après Wikipédia, chez le colvert, le vert canard est sur la tête et le bleu canard sur l'aile.

**Règle du statut « confirmé ».** Une source indépendante au moins est à moins de 10 de la valeur retenue, et les contradictions franches (20 ou plus) ne sont pas plus nombreuses que les accords.

**Choix des noms.** J'ai comparé leur fréquence dans les livres français depuis 2010. J'ai écarté :
- les noms de famille (rouge, vert, beige) : « vert » serait aussi une bonne réponse face à un vert olive ;
- les métaux (or, argent, bronze), dont l'éclat compte plus que la teinte. Le cuivre reste, comme brun orangé ;
- les noms rares, ou trop proches d'un nom gardé (grenat, coquelicot, jaune canari).

**Paliers.** Le palier 1 réunit des noms connus, tous distants d'au moins 15. L'écart à la nuance la plus proche diminue ensuite de palier en palier. Trois paires seulement sont voisines (moins de 5) : framboise et pourpre, carmin et rouge sang, blanc cassé et ivoire.

**À surveiller en phase 2.** CIEDE2000 sous-estime certaines différences dans les bleus : azur `#1e7fcb` et l'un des bleus acier, `#4682b4`, n'y sont qu'à 3,3, alors qu'on les distingue bien. Une nuance retenue peut donc paraître plus éloignée que son écart ne le dit.

Avec la règle du point 6, le niveau difficile dispose de 70 nuances et de 42 paires, dont 2 dès le palier 3 et 8 de plus au palier 4.

## 9. Ce que la phase 2 a fixé

**Le niveau d'une question** est donné par la plus proche des mauvaises réponses. Les autres sont tirées parmi les plus trompeuses : proches, et de préférence de la même famille.

**Nombre de questions différentes**, en facile / moyen / difficile, selon le dernier palier ouvert. Quiz : nuances à trouver. Duel : face-à-face. Trier et l'intrus : ensembles de couleurs.

| Exercice | Palier 1 | Palier 2 | Palier 3 | Palier 6 |
|---|---|---|---|---|
| Quiz | 20 / 14 / 0 | 40 / 39 / 0 | 60 / 60 / 4 | 120 / 120 / 48 |
| Duel | 126 / 22 / 0 | 298 / 118 / 0 | 653 / 298 / 4 | 2 128 / 1 384 / 84 |
| Trier (recompté en phase 4) | 44 / 112 / 0 | 1 177 / 1 819 / 0 | 4 657 / 15 104 / 2 | 104 014 / 376 408 / 525 |
| L'intrus | 30 / 0 / 0 | 1 234 / 0 / 0 | 7 218 / 15 / 0 | 182 169 / 686 / 0 |

« Recréer la couleur » n'a pas de niveau : toutes les nuances ouvertes conviennent. L'appli grise un choix qui offre moins de 4 questions (point 9).

**Duel.** Au niveau facile, les deux nuances sont de la même famille dès que c'est possible : opposer un jaune à un gris n'apprend rien.

**Trier.** Par clarté, dans une même famille, ou entre familles avec un écart plus grand, car une couleur vive paraît plus claire qu'elle n'est. Par teinte, seulement d'une famille à une autre (« du rouge au vert, en passant par le jaune ») et jamais au niveau difficile : plus serré, l'ordre se discuterait. Dans les deux cas, deux mesures indépendantes doivent donner le même ordre.

**L'intrus.** Il est au moins 1,5 fois plus isolé que chacune des trois autres, et ne ressemble à aucune nuance de leur famille, même absente de la question. Aucun intrus n'est incontestable au niveau difficile : ce niveau n'existe pas pour cet exercice.

**Explications.** Elles citent au plus trois différences, de la plus forte à la plus faible. Au-delà d'un sixième de tour sur le cercle des teintes, elles nomment les familles : « Vert pomme est un vert, Fuchsia est un rose. »

**Bleus** (section 8). Aucune règle n'est faussée, mais quelques questions sur les bleus vifs sont annoncées plus difficiles qu'elles ne le paraissent.

**Fiabilité des tests.** J'ai introduit 13 erreurs volontaires dans des copies du projet : les tests les ont toutes détectées.

## 10. Ce que la phase 3 a fixé

Phase validée le 31 décembre 2026.

**Accueil.** « Jouer » lance tout de suite 10 questions, avec les derniers réglages choisis en jeu libre. La séance du jour prendra cette place en phase 5, et l'onglet Progrès arrivera avec son contenu.

**Paliers.** Rien n'est verrouillé tant que la progression n'existe pas : le jeu libre propose les six paliers.

**Une partie** ne redemande pas une nuance tant qu'il en reste d'autres. Un geste « retour » ne la perd pas : l'accueil propose de la reprendre. Fermer la page l'efface.

**Fond des exercices.** Le gris `#b4b4b4`. La nuance la plus proche, gris souris, en est à 6,4 : aucune ne s'y confond. Hors des nuances, toute l'appli est en gris neutres, et un test le vérifie.

**Mises à jour.** GitHub demande aux navigateurs de garder chaque fichier dix minutes. L'appli compare donc son numéro à celui de `version.json`, qu'elle relit à chaque ouverture sans passer par cette réserve. S'il a changé, elle propose de tout recharger d'un coup, pour ne pas mélanger anciens et nouveaux fichiers.

**Si le navigateur refuse le stockage**, l'appli marche quand même, sans rien retenir d'une visite à l'autre.

**Ce qui a été contrôlé.** 50 questions jouées automatiquement, avec vérification de chaque couleur, de chaque verdict et du score. Écrans de 390 × 844, 390 × 664, 320 × 568 et 1280 × 800 px, texte agrandi à 200 %, clavier, catalogue absent, nouvelle version disponible. 22 erreurs volontaires de plus, toutes détectées par les nouveaux tests.

**Ce qui ne l'a pas été.** Je n'ai essayé que le moteur de Chrome, ni Safari ni l'iPhone. Le mode sombre automatique (point 22) reste à vérifier sur votre téléphone.

## 11. Ce que la phase 4 a fixé

Phase validée le 31 décembre 2026. Vous m'avez alors demandé d'enchaîner les phases 5 à 8 dans la nuit.

**Recréer.** La saturation est le premier curseur. Tant que la couleur est grise, une phrase rappelle que la teinte ne se voit pas ; ensuite, des mots (rouge, jaune, vert…) jalonnent le curseur de teinte. Le gris de départ se détache aussi du fond de l'écran : près d'un départ sur six s'y confondait. Si l'essai imite une autre nuance des paliers ouverts, la correction la nomme. « Modèle visible » est un réglage du jeu libre ; il prend la place de la difficulté, et ne vaut pas dans un mélange.

**Trier.** Cinq bandes qui se touchent. On en fait glisser une, ou on en touche deux pour les échanger. La bande prise dépasse des autres, sans ombre ni contour, qui changeraient sa couleur à l'œil. La correction met les deux ordres côte à côte et explique deux nuances : deux que vous avez inversées ou, si tout est juste, les deux plus difficiles à départager. Par teinte, l'ordre fait au plus un demi-tour du cercle : au-delà, l'autre chemin serait le plus court.

**L'intrus.** La correction le montre au-dessus des trois autres, nomme sa famille, puis la leur.

**Mélange.** Quiz, Trier, Duel, Recréer, L'intrus, en boucle. Un exercice qui manque de questions est laissé de côté ; il en faut au moins deux.

**Pas de question répétée.** Au palier 1, plus de neuf parties sur dix de Trier ou de L'intrus reposaient une même question. L'appli en tire désormais jusqu'à 20 et garde la plus neuve : plus aucune répétition sur 150 parties simulées par réglage. Seuls le quiz et le duel difficiles au palier 3 se répètent, car il n'y existe que quatre questions.

**Reprendre une partie** rend aussi la réponse en cours : curseurs réglés, bandes déjà rangées.

**Une erreur de la phase 2, corrigée.** Huit comparaisons entre Anthracite et un orange ou un brun disaient que ce gris « tire vers le violet ». Il est bleuté. Le calcul cherchait la prochaine teinte du cercle et, faute d'en trouver une devant, prenait la plus lointaine.

**Un appui perdu, corrigé dans la version 0.4.1.** Après un geste vif sur un curseur ou une bande, le premier appui sur « Valider » pouvait rester sans effet : Chrome croyait à un défilement lancé avec élan, et l'appui suivant ne faisait que l'arrêter. L'appli lui signale maintenant que ces gestes ne sont pas des défilements.

**Ce qui a été contrôlé.** Plus de 200 questions jouées automatiquement dans le navigateur. Gestes au doigt simulés dans Chrome et Firefox : glisser, toucher, sortir du cadre, deux doigts à la fois. Clavier, écrans de 390 × 844, 390 × 664, 320 × 568 et 1280 × 800 px, texte agrandi à 200 %, processeur ralenti six fois. Mise à jour de la version précédente essayée sur le vrai site. 47 erreurs volontaires : trois avaient échappé aux tests, qui ont été complétés et les détectent maintenant toutes.

**Ce qui ne l'a pas été.** Safari et l'iPhone, et le confort des curseurs et des bandes sous un vrai doigt.

## 12. Ce que la phase 5 a fixé

**Une nuance ne change de boîte que le jour où elle est à revoir.** Le point 13 disait « la première réponse du jour ». Mais une séance interroge aussi des nuances qui ne sont pas encore à revoir, pour arriver à 12 questions : une erreur sur l'une d'elles la renvoyait en boîte 1, et les parcours simulés n'arrivaient plus au bout. Ces questions en plus sont désormais de l'entraînement.

**Le rythme**, recalculé avec la vraie séance et 80 % de bonnes réponses, à une séance par jour : les paliers s'ouvrent vers les jours 12, 29, 50, 73 et 99, et les 120 nuances sont découvertes vers le 120e jour. Le point 12 annonçait le 96e, avec un calcul plus simple. À 95 % de réussite, c'est vers le 78e jour.

**La séance.** D'abord les nuances à revoir, puis trois duels de confusion au plus, puis trois nouvelles nuances au plus. S'il reste de la place, elle reprend ce qui vient d'être manqué, puis alterne Trier, L'intrus et des nuances en cours. La toute première présente vert olive, vert canard et vert forêt. Plus la boîte est haute, plus la question est difficile. Une même nuance ne revient pas avant la troisième question suivante, ni plus de trois fois.

**Présentation.** « La plus proche » est cherchée dans les paliers ouverts : c'est elle que les questions vont lui opposer.

**Confusions.** Une erreur inscrit la paire ; deux bonnes réponses où les deux étaient proposées la règlent. En jeu libre, un duel sur trois environ reprend une confusion, si elle entre dans les réglages. Trier et L'intrus n'en créent pas, car ils ne demandent aucun nom.

**Points.** 10, 15 ou 20 selon la difficulté ; jusqu'à 20 pour Recréer, la moitié avec le modèle visible ; 20 pour une séance terminée et 20 par nuance acquise. Douze niveaux, de « Petit bleu » à « Arc-en-ciel à deux pattes » (17 000 points, près de quatre mois à une séance par jour).

**Badges.** Un par palier et un par famille, quand toutes leurs nuances sont acquises ; un par exercice, après 50 bonnes réponses.

**Série.** Une partie terminée compte pour la journée, séance ou jeu libre. Le joker couvre un jour manqué par semaine, du lundi au dimanche.

**Reprendre.** Partie et séance survivent à la fermeture de la page, avec la réponse en cours. Une séance laissée en plan est oubliée le lendemain, mais ce qui a été appris reste. Commencée avant minuit et finie après, elle compte pour la veille.

**Jeu libre.** Seuls les paliers ouverts sont jouables, comme le demande la section 6 du cahier des charges. « Tout débloquer », dans les réglages, ouvre les six ; la séance garde son rythme.

**Export et import.** L'export donne un fichier `nuancier-AAAA-MM-JJ.json`, par le menu de partage du téléphone ou en téléchargement. L'import contrôle chaque valeur, compare les deux progressions et attend votre accord avant de remplacer.

**Ce qui a été contrôlé.** Tests : un an de séances simulées, changements d'heure, données abîmées de 14 façons sur chaque écran, appli ouverte deux fois, stockage refusé. Dans Chrome, 13 jours de séances à dates simulées, chaque couleur et chaque verdict vérifiés ; une séance entière dans Firefox ; export et import de vrais fichiers. Écrans de 390 × 844, 320 × 568 et 844 × 390 px, texte agrandi à 200 %. 45 erreurs volontaires : quatre avaient échappé aux tests, qui ont été complétés et les détectent maintenant toutes.

**Ce qui ne l'a pas été.** Safari et l'iPhone, en particulier le menu de partage à l'export et le choix du fichier à l'import.

## 13. Ce que la phase 6 a fixé

**Cinq scènes, 41 objets** : la forêt, le salon, la garde-robe, le marché et le bord du lac. Le décor est en gris neutres. Seuls les objets de la question sont en couleur : cinq quand il faut toucher le bon, un seul quand il faut nommer sa couleur.

**Des couleurs plausibles.** Chaque objet a sa palette, dans `donnees/scenes.json` : une robe peut être de presque toutes les couleurs, une tomate non. Quand il faut nommer une couleur, les quatre noms proposés conviennent à l'objet : aucun ne s'élimine tout seul. Ces palettes sont une appréciation, pas une donnée sourcée.

**Sans les gris ni les noirs.** Cette famille se confondrait avec le décor. Elle reste travaillée par les autres exercices. Chacune des 112 autres nuances peut être demandée dans deux scènes au moins.

**Le doigt.** Un objet menu est entouré d'une zone invisible, qui rattrape un appui posé à côté. Elle passe sous le dessin : elle ne répond jamais à la place d'un autre objet.

**Mode terrain.** En plus du point 18, chaque nom va au moins deux fois mieux à sa couleur qu'aux autres couleurs de la question. La correction remet la couleur montrée à côté de sa référence, avec leur écart. Il concerne Quiz, Duel et Scènes : en jeu libre, quand les six paliers sont en jeu ; en séance, quand ils sont tous ouverts, pour les nuances arrivées à la quatrième boîte.

**Mélange.** Quiz, Trier, Scènes, Recréer, Duel, L'intrus, en boucle. Le rythme des paliers, recalculé, n'a pas changé.

**Ce qui a été contrôlé.** 10 000 questions de scènes et 10 000 de mode terrain. Dans Chrome, 420 questions jouées automatiquement en 390 × 844, 320 × 568 et 844 × 390 px, dont 180 avec le texte agrandi à 200 % ; appuis au doigt simulés, clavier. Une séance et trois parties dans Firefox. 53 erreurs volontaires : six avaient échappé aux tests, qui ont été complétés et les détectent maintenant toutes.

**Ce qui ne l'a pas été.** Safari et l'iPhone, et le confort des petits objets sous un vrai doigt.

## 14. Ce que la phase 7 a fixé

**Une anecdote par nuance, chacune avec sa page.** 92 viennent du Trésor de la langue française, 14 du Dictionnaire de l'Académie française, et 14 d'ailleurs : musées, encyclopédies, un roman, un poème d'Ovide. Trois de ces pages ne sont pas en français.

**Comment elles ont été vérifiées.** Pour chaque texte, les mots de la source qui l'établissent ont été notés, puis recherchés dans la page relue en ligne le 1er janvier 2027 : 120 sur 120. Quand la source doute, le texte garde le doute (« sans doute », « peut-être »).

**L'origine du nom, le plus souvent.** Quelques-unes racontent plutôt la chose ou la couleur (corail, pourpre, vert bouteille, vert militaire, bleu acier, bleu nuit, bleu de Prusse, mauve), ou une expression (vieux rose, safran, gris ardoise, blé), parce que c'est plus parlant.

**Quand elles se montrent.** Au moment où la nuance est acquise : dans le bilan, puis sur sa fiche, avec sa source. Avant, la fiche dit seulement qu'une anecdote attend. Une nuance sans anecdote (`null`) ne promet rien et n'affiche rien.

**Les relire toutes.** `outils/anecdotes.html`, à ouvrir en ligne : les 120 textes, leurs sources, et un bouton « À revoir ».

**Ce qui a été contrôlé.** Les 120 fiches et un bilan à cinq nuances acquises, en 390 × 844, 320 × 568 et 844 × 390 px, et avec le texte agrandi à 200 % : sur une fiche, des noms longs dépassaient de l'écran, c'est corrigé. La fiche et la page de relecture dans Firefox. 21 erreurs volontaires : une avait échappé aux tests, qui ont été complétés.

**Ce qui ne l'a pas été.** Chaque anecdote repose sur une seule source. Les dates sont celles des premiers emplois relevés par le dictionnaire : des recherches plus récentes ont pu remonter plus loin.

## 15. Ce que la phase 8 a fixé

**Sans réseau.** À la première visite, l'appli entière (54 fichiers, environ 350 Ko) est gardée dans l'appareil. Réglages dit quand elle est prête pour le mode avion.

**Jamais deux versions mélangées.** `sw.js` contient l'empreinte de chaque fichier. S'il en manque un, ou s'il vient d'une autre version, rien n'est gardé et le navigateur recommence plus tard.

**Mettre à jour.** La nouvelle version se prépare à part. Une fois complète, elle est annoncée, jamais pendant une partie. Sans réponse, elle prend la place après la fermeture de l'appli. Si le navigateur refuse de garder l'appli, `version.json` sert encore à repérer la nouvelle version, comme depuis la phase 3.

**Les autres sites du compte** (point 20). Ils partagent cette réserve de fichiers. Nuancier n'y jette que ce qui porte son préfixe, et si un autre site la vidait, il la remplirait à nouveau à la visite suivante.

**Installer.** Réglages affiche un bouton quand le navigateur le permet, sinon la marche à suivre. Sur Android, l'appli installée depuis Chrome [partage la mémoire de Chrome](https://web.dev/articles/webapks) : rien à exporter. Sur iPhone, l'appli installée a sa propre mémoire (point 10) : il faut exporter avant, puis importer. D'après [WebKit](https://webkit.org/tracking-prevention/), l'effacement des données après sept jours sans visite ne vise pas les applis de l'écran d'accueil.

**Série.** Certains jours, il n'y a rien à revoir. L'accueil rappelle maintenant qu'une partie suffit pour la garder : sans cela, on pouvait la perdre sans le savoir.

**À propos.** Chaque source est une ligne entière à toucher. C'étaient les derniers liens de moins de 44 px.

**Conseils d'affichage.** Ils ne nommaient que des réglages d'iPhone. Ils donnent maintenant aussi ceux de Samsung, d'après ses pages d'aide en français : [ce qui peut changer les couleurs](https://www.samsung.com/ca_fr/support/mobile-devices/fixing-galaxy-device-unusual-screen-colors/) et [le mode d'écran](https://www.samsung.com/ca_fr/support/mobile-devices/adjust-colour-settings-on-your-samsung-galaxy/). Ces pages sont canadiennes : un nom peut différer en Europe.

**Icônes.** Les images PNG sont tirées de `images/icones/icone.svg` avec Chrome.

### Contrôle final

| Section | Demande | Ce qui le montre |
|---|---|---|
| 3 | 120 nuances, six paliers de 20, vos trois verts au plus tard au palier 2 | `catalogue.test.js`. Ils sont au palier 1. 84 valeurs confirmées, 32 arbitrées par vous, 4 à source unique |
| 4 | Le calcul des écarts | Vos trois valeurs de contrôle et 34 paires publiées, dans `couleur.test.js` |
| 5 | Six exercices, une seule bonne réponse, une explication à chaque fois | 10 000 questions par type d'exercice ; 300 jouées dans Chrome à quatre tailles d'écran |
| 5 | Mode terrain | 10 000 questions ; écart de 3 au plus, et deux fois plus proche du bon nom que des autres |
| 5 | Ni chronomètre ni compte à rebours | Aucune minuterie dans l'appli, sauf pour libérer la mémoire après un export |
| 6 et 7 | Séance, révisions, confusions, points, badges, série, anecdotes | Quatre parcours entiers dans Chrome, à dates simulées : 596 séances, de la première nuance à la dernière |
| 8 | Fond gris neutre et couleurs exactes | 48 écrans d'exercice comparés pixel par pixel : chaque nuance a exactement la valeur du catalogue, et tout le reste est gris. 7 autres écrans montrent les mêmes valeurs |
| 8 | Ni mode sombre automatique, ni animation imposée | Les mêmes mesures, mode sombre forcé et animations réduites |
| 8 | 44 px et texte lisible | Chaque écran mesuré en 390 × 844, 320 × 568 et 844 × 390 px, puis avec un texte doublé. Contraste de 4,5 au moins, 3 pour les gros titres |
| 9 | Rien d'extérieur, chemins relatifs, `noindex` | `appli.test.js` |
| 9 | Aucune donnée personnelle | Recherche dans tout l'historique git : un seul auteur, anonyme |
| 9 | Installable, hors ligne, mise à jour | Chrome juge l'appli installable. Serveur coupé : une séance entière dans Chrome et dans Firefox. Nouvelle version acceptée, ignorée, abîmée puis réparée, dans deux onglets |
| 9 | Données absentes ou abîmées, export et import | `sauvegarde.test.js`, `progression.test.js`, et de vrais fichiers en phase 5 |
| 9 | Changement d'heure | `revision.test.js` |

**Erreurs volontaires.** 61 dans le code de cette phase : deux avaient échappé aux tests, qui ont été complétés et les détectent maintenant toutes.

**Ce qui n'a pas été contrôlé.** Safari et l'iPhone, l'installation sur un vrai téléphone, et les mots exacts des menus, qui changent d'un appareil à l'autre.

**Licences.** Votre choix du 1er janvier 2027 : MIT pour le code, les dessins et la documentation, CC BY-SA 4.0 pour le catalogue. Le relevé des sources (`outils/candidats.json`) reste à part, car il contient des valeurs de l'EPFL, interdites d'usage commercial. Aucune n'est dans le catalogue, et un test le vérifie. « À propos » mène à [LICENCES.md](../LICENCES.md).
