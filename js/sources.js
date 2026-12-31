// Les sources du catalogue, telles que l'appli les nomme. La première adresse reconnue l'emporte.

const SOURCES = [
  ['fr.wiktionary.org', 'Wiktionnaire'],
  ['github.com/uwdata', 'Étude de l\'université de Washington, réponses de francophones'],
  ['xkcd.com', 'Enquête xkcd, réponses d\'anglophones'],
  ['deleze.name', 'Fils à broder DMC, liste de Marcel Délèze'],
  ['ral-farben.de', 'Nuancier RAL'],
  ['w3.org', 'Couleurs nommées du web (W3C)'],
  ['fr.wikipedia.org', 'Relevé cité par Wikipédia'],
  ['people.csail.mit.edu', 'Dictionnaire de couleurs de Maerz et Paul, 1930'],
  // Pour les anecdotes
  ['cnrtl.fr/definition/academie9', 'Dictionnaire de l\'Académie française'],
  ['dictionnaire-academie.fr', 'Dictionnaire de l\'Académie française'],
  ['cnrtl.fr', 'Trésor de la langue française'],
  ['dictionnaire.lerobert.com', 'Dictionnaire Le Robert'],
  ['treccani.it', 'Dictionnaire Treccani, en italien'],
  ['universalis.fr', 'Encyclopædia Universalis'],
  ['fr.wikisource.org/wiki/Les_M', 'Ovide, Les Métamorphoses'],
  ['fr.wikisource.org/wiki/Notre-Dame_de_Paris', 'Victor Hugo, Notre-Dame de Paris'],
  ['museedelagrandeguerre.com', 'Musée de la Grande Guerre, à Meaux'],
  ['nationalmuseum.ch', 'Musée national suisse'],
  ['metmuseum.org', 'Metropolitan Museum de New York, en anglais'],
  ['museeyslmarrakech.com', 'Musée Yves Saint Laurent, à Marrakech'],
  ['inha.fr', 'Institut national d\'histoire de l\'art'],
  ['sciencehistory.org', 'Science History Institute, en anglais'],
  ['mediachimie.org', 'Mediachimie'],
  ['horopedia.org', 'Horopedia, encyclopédie de l\'horlogerie'],
  ['chartreuse.fr', 'La maison Chartreuse']
];

export const nomDeLaSource = (url) => SOURCES.find(([adresse]) => url.includes(adresse))?.[1] ?? new URL(url).hostname;
