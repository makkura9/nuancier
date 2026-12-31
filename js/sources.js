// Les sources du catalogue, telles que l'appli les nomme.

const SOURCES = [
  ['fr.wiktionary.org', 'Wiktionnaire'],
  ['github.com/uwdata', 'Étude de l\'université de Washington, réponses de francophones'],
  ['xkcd.com', 'Enquête xkcd, réponses d\'anglophones'],
  ['deleze.name', 'Fils à broder DMC, liste de Marcel Délèze'],
  ['ral-farben.de', 'Nuancier RAL'],
  ['w3.org', 'Couleurs nommées du web (W3C)'],
  ['fr.wikipedia.org', 'Relevé cité par Wikipédia'],
  ['people.csail.mit.edu', 'Dictionnaire de couleurs de Maerz et Paul, 1930']
];

export const nomDeLaSource = (url) => SOURCES.find(([adresse]) => url.includes(adresse))?.[1] ?? new URL(url).hostname;
