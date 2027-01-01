# Sources et licences

## Réutiliser Nuancier

| Quoi | Licence | Ce qu'elle demande |
|---|---|---|
| Le code, les dessins, les icônes et la documentation | [MIT](LICENSE) | Garder la mention « Copyright (c) 2026 makkura9 » et le texte de la licence |
| Le catalogue, `donnees/nuances.json` : noms, valeurs, repères et anecdotes | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.fr) ([texte complet](LICENSE-CATALOGUE)) | Citer « Nuancier, par makkura9 », l'adresse du dépôt et les sources ci-dessous, dire ce qui a été changé, partager aux mêmes conditions |
| Le relevé des sources, `outils/candidats.json`, repris dans `outils/planche.html` | Chaque valeur garde les conditions de sa source | Voir le tableau ci-dessous. Les valeurs « photos », de l'EPFL, excluent l'usage commercial |

Le catalogue a sa propre licence parce qu'une partie de ses valeurs vient du Wiktionnaire, qui demande un partage aux mêmes conditions.

## Les sources

Il n'existe pas de correspondance officielle entre les noms de couleurs français et les codes hexadécimaux. Le catalogue est une convention raisonnée, établie en comparant les sources ci-dessous. Toutes les valeurs relevées sont dans `outils/candidats.json`, avec leur adresse.

| Source | Ce qui en vient | Licence |
|---|---|---|
| [Wiktionnaire](https://fr.wiktionary.org/wiki/Th%C3%A9saurus:couleur/fran%C3%A7ais), par le paquet npm [`recueil-de-couleur`](https://github.com/meodai/noms-de-couleur) 0.13.0 | Noms et valeurs | CC BY-SA 4.0 (Wiktionnaire), MIT (paquet, texte plus bas) |
| [The Many Languages, Many Colors Project](https://github.com/uwdata/color-naming-in-different-languages), université de Washington. À citer : Y. Kim, K. Thayer, G. Silva Gorsky et J. Heer, *Color Names Across Languages*, EuroVis 2019 | Valeurs médianes, calculées ici à partir des réponses en français | CC BY 4.0 |
| [Enquête xkcd sur les couleurs](https://xkcd.com/color/rgb/), Randall Munroe | Valeurs des noms anglais équivalents | CC0 |
| [Liste de Marcel Délèze](https://www.deleze.name/marcel/photo/noms-couleurs/454-couleurs.php) | Valeurs des fils à broder DMC | Non précisée ; valeurs données « à titre indicatif » |
| [RAL](https://www.ral-farben.de/en/all-ral-colours), noms français relevés sur [couleursral.fr](https://www.couleursral.fr/ral-classic) | Valeurs affichées par le site officiel, citées pour comparaison | RAL est une marque de RAL gGmbH |
| [Norme CSS Color 4](https://www.w3.org/TR/css-color-4/#named-colors), W3C | Couleurs nommées du web | Licence du W3C |
| Wikipédia en français, articles cités dans `outils/candidats.json` | Relevés de Chevreul (1861) convertis pour l'écran, quelques nuanciers | CC BY-SA 4.0 |
| [Dictionnaire de Maerz et Paul](https://people.csail.mit.edu/jaffer/Color/M.htm) (1930), version d'Aubrey Jaffer | Quelques valeurs | Copie autorisée avec mention, Voluntocracy 2003 |
| [Thésaurus de couleurs de l'EPFL](https://www.epfl.ch/labs/ivrl/research/image-mining/multi-lingual-color-thesaurus/). À citer : A. Lindner, B. Z. Li, N. Bonnier et S. Süsstrunk, *A large-scale multi-lingual color thesaurus*, 2012 | Valeurs « photos » de `outils/candidats.json` et de la planche. Aucune n'est utilisée dans l'appli | CC BY-NC-SA 3.0 |
| [Données de test CIEDE2000](https://hajim.rochester.edu/ece/sites/gsharma/ciede2000/), G. Sharma, W. Wu et E. N. Dalal, 2005 | 34 paires de référence, dans `tests/couleur.test.js` | Non précisée |

Le sens des noms a été vérifié dans le dictionnaire du [CNRTL](https://www.cnrtl.fr/), et leur fréquence d'emploi dans [Google Ngram Viewer](https://books.google.com/ngrams/). Les phrases et les dessins de l'appli sont originaux.

Chaque anecdote vient d'une page précise, dont l'adresse est dans `donnees/nuances.json` et sur la fiche de la nuance : le plus souvent le Trésor de la langue française ou le Dictionnaire de l'Académie française, parfois un musée ou une encyclopédie. Seuls les faits en sont repris ; les textes sont originaux.

## Paquet `recueil-de-couleur`

MIT License

Copyright (c) 2022 David Aerne

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
