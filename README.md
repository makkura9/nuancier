# Nuancier

Vert forêt, vert canard ou vert olive ? Nuancier est une appli web pour apprendre à nommer et à reconnaître les nuances de couleurs.

**[Ouvrir l'appli](https://makkura9.github.io/nuancier/)**, de préférence sur un téléphone.

![Quatre écrans de l'appli : l'accueil, un quiz, sa correction et une scène à toucher](docs/ecrans.png)

## Ce qu'elle propose

- **120 nuances**, en six paliers de plus en plus serrés.
- **Une séance par jour**, 12 questions : les nuances à revoir, les confusions à démêler, puis trois nouvelles au plus. Plus une nuance est sue, plus elle revient tard.
- **Six exercices** : Quiz, Duel, Recréer, Trier, L'intrus et Scènes. En jeu libre, on choisit l'exercice, la famille et la difficulté.
- **Une explication après chaque réponse** : les couleurs côte à côte, et ce qui les distingue, calculé à partir de leurs valeurs.
- **Ni compte, ni serveur, ni statistiques de visite, ni chronomètre.** La progression reste dans le navigateur ; elle s'exporte et s'importe.
- **Installable, et utilisable sans réseau** : voir Réglages, « Écran d'accueil et mode avion ».

## Ce que valent ces couleurs

Aucun organisme ne fixe la couleur exacte du « vert canard ». Le catalogue est une convention raisonnée, établie en comparant plusieurs sources. Chaque nuance indique les siennes et son statut : confirmé, arbitré ou source unique. Chaque anecdote donne aussi sa source.

Les sources et leurs licences sont dans [LICENCES.md](LICENCES.md).

## L'essayer sur un ordinateur

Il faut [Node.js](https://nodejs.org/) (écrit et testé avec la version 26). Il n'y a rien d'autre à installer, ni à compiler.

```sh
node outils/serveur.js   # puis http://localhost:8080/nuancier/
node --test              # les essais automatiques
```

## Comment c'est rangé

| Dossier | Contenu |
|---|---|
| `js/moteur/` | Les calculs : écarts de couleur, questions, révisions, points |
| `js/exercices/`, `js/ecrans/` | Un fichier par exercice, un fichier par écran |
| `donnees/` | Le catalogue des nuances et les objets des scènes |
| `images/` | Les scènes et les icônes |
| `outils/` | Ce qui sert à fabriquer et à publier l'appli |
| `tests/` | Les essais automatiques |
| `docs/` | Le [cahier des charges](docs/cahier-des-charges.md) et le [plan](docs/plan.md), phase par phase |

HTML, CSS et JavaScript simples : aucune dépendance, aucune étape de compilation, aucune ressource externe.

## Licences

- **Le code, les dessins et la documentation** : [licence MIT](LICENSE).
- **Le catalogue**, `donnees/nuances.json` : [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.fr), car une partie de ses valeurs vient du Wiktionnaire, qui demande un partage aux mêmes conditions.

[LICENCES.md](LICENCES.md) dit ce que chacune demande, et cite toutes les sources.
