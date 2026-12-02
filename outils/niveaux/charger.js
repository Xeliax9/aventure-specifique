// Lecture des niveaux pour les outils Node (build, vérifications, robots).
// Même chemin que le jeu : on lit levels/ puis on fait tourner le VRAI LevelLoader (src/js/00b_niveaux.js).
//   const N = require('./outils/niveaux/charger.js');
//   N.donnees()      -> LEVEL_DATA (ce que le build embarque dans le HTML)
//   N.charger()      -> {CHAPTERS, LevelLoader, S2_FIRST, S2_END, COSMOS_OLD, seasonOf, chNum, fichiers}
//                       fichiers[ci][ri] = chemin du fichier JSON de la salle (relatif à la racine du projet)
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const LEVELS = path.join(ROOT, 'levels');
const LOADER = path.join(ROOT, 'src', 'js', '00b_niveaux.js');
const lireJSON = f => {
  try { return JSON.parse(fs.readFileSync(f, 'utf8')); }
  catch(e){ throw new Error(path.relative(ROOT, f) + ' : ' + e.message); }
};

function donnees(dir = LEVELS){
  const index = lireJSON(path.join(dir, 'index.json'));
  const chapters = {}, fichiers = [];
  for(const {id} of index.chapters){
    const chapter = lireJSON(path.join(dir, id, 'chapitre.json'));
    const rooms = {};
    for(const f of chapter.chapter.rooms) rooms[f] = lireJSON(path.join(dir, id, f + '.json'));
    chapters[id] = {chapter, rooms};
    fichiers.push(chapter.chapter.rooms.map(f => path.relative(ROOT, path.join(dir, id, f + '.json')).replace(/\\/g, '/')));
  }
  const data = {index, chapters};
  Object.defineProperty(data, 'fichiers', {value:fichiers});   // pas embarqué dans le jeu
  return data;
}
// texte du loader avec les données à la place de /*@LEVELS*/null (le build fait pareil)
function injecter(code, data){
  if(!code.includes('/*@LEVELS*/null')) throw new Error('00b_niveaux.js : marque /*@LEVELS*/null introuvable');
  // `<` échappé : aucun « </script> » possible dans le HTML
  return code.replace('/*@LEVELS*/null', () => JSON.stringify(data).replace(/</g, '\\u003c'));
}
function charger(dir = LEVELS){
  const data = donnees(dir);
  const code = injecter(fs.readFileSync(LOADER, 'utf8'), data);
  const r = new Function(code + '\nreturn {CHAPTERS, LevelLoader, S2_FIRST, S2_END, COSMOS_OLD, seasonOf, chNum};')();
  r.fichiers = data.fichiers;
  return r;
}
module.exports = {ROOT, LEVELS, donnees, injecter, charger};
