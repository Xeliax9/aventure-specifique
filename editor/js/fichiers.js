// Fichiers : ouvrir une salle (liste de levels/, fichier JSON, glisser-déposer), enregistrer dans levels/ (File System
// Access : Chrome, Edge), exporter (téléchargement), brouillon automatique (localStorage, clé propre à l'éditeur).
// Les salles de levels/ arrivent de deux façons : embarquées dans dist/editeur_moteur.html par le build (marche partout,
// même en file://, mais figées au dernier build) ou lues dans le dossier du projet choisi avec « Dossier… » (à jour).
'use strict';
(function(){
const $ = id => document.getElementById(id), el = ED.el;
const DRAFT = 'aventure_editeur_brouillon';   // jamais la clé du jeu (platformer_save_v2)
const eolOf = t => /\r\n/.test(t) ? '\r\n' : '\n';

// ---------------------------------------------------------------- ouvrir un document
ED.openDoc = (doc, file, srcText, opts = {}) => {
  if(!doc || typeof doc !== 'object' || !doc.room || typeof doc.room !== 'object'){ ED.toast('Ce fichier n\'est pas une salle (il faut un champ « room »).', true); return false; }
  if(doc.version !== 1){ ED.toast('Version de format inconnue : ' + doc.version + ' (l\'éditeur lit la version 1).', true); return false; }
  ED.doc = doc; ED.file = file;
  ED.srcText = srcText || ED.format(doc);
  ED.eol = srcText ? eolOf(srcText) : ED.eol;
  ED.savedText = opts.savedText !== undefined ? opts.savedText : ED.srcText;
  ED.orig = opts.orig || ED.clone(doc);
  ED.sel = []; ED.undo = []; ED.redo = []; ED.routeMsg = null;
  ED.changed('open');
  if(!opts.keepCam) setTimeout(() => ED.vue.fit(), 0);
  return true;
};
ED.openRoom = (chapter, name) => {
  const c = ED.levels && ED.levels.chapters[chapter];
  const d = c && c.rooms[name];
  if(!d){ ED.toast('Salle introuvable : ' + chapter + '/' + name, true); return false; }
  const txt = ED.levelsText && ED.levelsText[chapter + '/' + name];
  return ED.openDoc(ED.clone(d), {chapter, name}, txt || null);
};
ED.isDirty = () => ED.doc && ED.texte() !== ED.savedText;
const askDiscard = () => !ED.isDirty() || confirm('La salle en cours a des changements non enregistrés (le brouillon automatique sera remplacé). Continuer ?');

// ---------------------------------------------------------------- liste des salles
$('bSalles').addEventListener('click', e => ED.openPop(e.currentTarget, p => {
  if(!ED.levels){ p.append(el('p', {class:'aide'}, 'Aucune salle : le moteur n\'est pas chargé, ou choisis le dossier du projet (« Dossier… »).')); return; }
  p.append(el('h3', {}, 'Salles de levels/ ' + (ED.levelsFrom === 'dossier' ? '(dossier du projet)' : '(embarquées au dernier build)')));
  for(const {id} of ED.levels.index.chapters){
    const c = ED.levels.chapters[id]; if(!c) continue;
    const h = c.chapter.chapter;
    p.append(el('div', {class:'chap'}, h.name + ' ', el('small', {}, id)));
    h.rooms.forEach((f, k) => {
      const d = c.rooms[f];
      const cur = ED.file && ED.file.chapter === id && ED.file.name === f;
      p.append(el('button', {class:'ligne' + (cur ? ' courante' : ''), 'data-salle':id + '/' + f, onclick:() => { if(!askDiscard()) return; ED.closePop(); ED.openRoom(id, f); }}, (k + 1) + '. ' + (d ? d.room.name : f)));
    });
  }
}));

// ---------------------------------------------------------------- nouvelle salle
ED.newRoomDialog = anchor => ED.openPop(anchor, p => {
  p.append(el('h3', {}, 'Nouvelle salle'));
  const sel = el('select', {});
  for(const id of ED.chapterIds()) sel.append(el('option', {value:id}, id + ' · ' + ED.chapterHead(id).name));
  if(ED.file) sel.value = ED.file.chapter;
  const nm = el('input', {type:'text', value:'Nouvelle salle'});
  p.append(el('div', {class:'champ'}, el('label', {}, 'Chapitre'), sel), el('div', {class:'champ'}, el('label', {}, 'Nom'), nm));
  p.append(el('p', {class:'aide'}, 'Le fichier sera levels/<chapitre>/NN-nom.json, ajouté à la fin du chapitre à l\'enregistrement.'));
  p.append(el('button', {style:'margin-top:6px', onclick:() => {
    if(!askDiscard()) return;
    const ch = sel.value || 'nouveau', head = ED.chapterHead(ch);
    const n = head ? head.rooms.length + 1 : 1;
    const name = String(n).padStart(2, '0') + '-' + ED.slug(nm.value);
    ED.closePop();
    const doc = ED.newDoc(ch, nm.value.trim() || 'Nouvelle salle', name, n);
    ED.openDoc(doc, {chapter:ch, name}, null, {savedText:'', orig:{room:{}}});
  }}, 'Créer'));
  if(!ED.chapterIds().length){ sel.replaceWith(el('input', {type:'text', value:'s2-1'})); }
});
$('bNouveau').addEventListener('click', e => ED.newRoomDialog(e.currentTarget));

// ---------------------------------------------------------------- ouvrir un fichier JSON / glisser-déposer
async function openFile(f){
  try{
    const t = await f.text(), doc = JSON.parse(t);
    if(!askDiscard()) return;
    const name = f.name.replace(/\.json$/i, '');
    if(ED.openDoc(doc, doc.chapter ? {chapter:doc.chapter, name} : null, t)) ED.toast('Ouvert : ' + f.name);
  }catch(e){ ED.toast('Lecture impossible : ' + e.message, true); }
}
$('bOuvrir').addEventListener('click', () => $('fichier').click());
$('fichier').addEventListener('change', e => { const f = e.target.files[0]; if(f) openFile(f); e.target.value = ''; });
let dragN = 0;
window.addEventListener('dragenter', e => { if(e.dataTransfer && [...e.dataTransfer.types].includes('Files')){ dragN++; document.body.classList.add('glisse'); e.preventDefault(); } });
window.addEventListener('dragleave', () => { if(--dragN <= 0){ dragN = 0; document.body.classList.remove('glisse'); } });
window.addEventListener('dragover', e => e.preventDefault());
window.addEventListener('drop', e => { e.preventDefault(); dragN = 0; document.body.classList.remove('glisse'); const f = e.dataTransfer.files[0]; if(f) openFile(f); });

// ---------------------------------------------------------------- dossier du projet (File System Access)
// la poignée est gardée dans IndexedDB : au prochain lancement, un clic suffit pour redonner la permission
const idb = (mode, fn) => new Promise((ok, ko) => {
  const rq = indexedDB.open('aventure_editeur', 1);
  rq.onupgradeneeded = () => rq.result.createObjectStore('h');
  rq.onerror = () => ko(rq.error);
  rq.onsuccess = () => { const tx = rq.result.transaction('h', mode), st = tx.objectStore('h'); const r = fn(st); tx.oncomplete = () => ok(r && r.result); tx.onerror = () => ko(tx.error); };
});
async function levelsDir(root){
  try{ return await root.getDirectoryHandle('levels'); }catch(e){}
  try{ await root.getFileHandle('index.json'); return root; }catch(e){}
  return null;
}
async function readText(dir, name){ const f = await (await dir.getFileHandle(name)).getFile(); return f.text(); }
async function loadDir(dir){
  const text = {}, index = JSON.parse(await readText(dir, 'index.json')), chapters = {};
  for(const {id} of index.chapters){
    try{
      const cd = await dir.getDirectoryHandle(id), ct = await readText(cd, 'chapitre.json'), chapter = JSON.parse(ct), rooms = {};
      text[id + '/chapitre'] = ct;
      for(const f of chapter.chapter.rooms){ try{ const t = await readText(cd, f + '.json'); rooms[f] = JSON.parse(t); text[id + '/' + f] = t; }catch(e){} }
      chapters[id] = {chapter, rooms};
    }catch(e){}
  }
  ED.levels = {index, chapters}; ED.levelsText = text; ED.levelsFrom = 'dossier'; ED.dir = dir;
  ED.eol = eolOf(text[index.chapters[0].id + '/chapitre'] || '\r\n');
  $('bDossier').classList.add('actif'); $('bDossier').title = 'Dossier du projet choisi : les salles sont lues et écrites directement dans levels/';
}
async function permit(h){
  const o = {mode:'readwrite'};
  if(await h.queryPermission(o) === 'granted') return true;
  return (await h.requestPermission(o)) === 'granted';
}
ED.pickDir = async () => {
  if(!window.showDirectoryPicker){ ED.toast('Ce navigateur ne sait pas écrire dans un dossier : utilise Chrome ou Edge (sinon « Exporter » télécharge le fichier).', true); return false; }
  try{
    let root = null;
    try{ root = await idb('readonly', st => st.get('root')); }catch(e){}
    if(root && !(await permit(root).catch(() => false))) root = null;
    if(!root || ED.dir) root = await window.showDirectoryPicker({id:'aventure-projet', mode:'readwrite'});
    const dir = await levelsDir(root);
    if(!dir){ ED.toast('Ce dossier ne contient ni levels/ ni index.json : choisis le dossier du projet ou son dossier levels/.', true); return false; }
    await loadDir(dir);
    try{ await idb('readwrite', st => st.put(root, 'root')); }catch(e){}
    ED.toast('Dossier lu : ' + Object.keys(ED.levels.chapters).length + ' chapitres. Ctrl+S écrit dans levels/.');
    return true;
  }catch(e){ if(e.name !== 'AbortError') ED.toast('Dossier : ' + e.message, true); return false; }
};
$('bDossier').addEventListener('click', () => ED.pickDir());

// ---------------------------------------------------------------- enregistrer / exporter
function download(name, text){
  const a = el('a', {href:URL.createObjectURL(new Blob([text], {type:'application/json'})), download:name});
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
// avant d'écrire : le validateur ; une erreur ne bloque pas (on peut enregistrer un brouillon), mais on la signale
function checkBefore(){
  const errs = ED.valider().filter(a => a.lvl === 'error');
  if(errs.length) ED.toast('Attention : ' + errs.length + ' erreur' + (errs.length > 1 ? 's' : '') + ' dans la salle (voir le validateur). Enregistré quand même.', true);
  return errs.length;
}
ED.exporter = () => {
  checkBefore();
  const name = (ED.file ? ED.file.name : ED.slug(room().name)) + '.json';
  download(name, ED.texte());
  ED.savedText = ED.texte(); ED.changed('saved');
  return name;
};
ED.save = async () => {
  if(!ED.doc) return;
  if(!ED.dir || !ED.file){ const n = ED.exporter(); ED.toast('Téléchargé : ' + n + (ED.dir ? '' : ' : double-clic sur importer_salles.bat pour le mettre dans le jeu')); return; }
  try{
    if(!(await permit(ED.dir))) throw new Error('permission refusée');
    checkBefore();
    const {chapter, name} = ED.file;
    const cd = await ED.dir.getDirectoryHandle(chapter);
    const text = ED.texte();
    const fh = await cd.getFileHandle(name + '.json', {create:true});
    const w = await fh.createWritable(); await w.write(text); await w.close();
    // une nouvelle salle s'ajoute à la fin de son chapitre (l'ordre des salles fait partie des sauvegardes)
    const c = ED.levels.chapters[chapter];
    if(c && !c.chapter.chapter.rooms.includes(name)){
      c.chapter.chapter.rooms.push(name);
      const ct = ED.format(c.chapter, eolOf(ED.levelsText[chapter + '/chapitre'] || ED.eol));
      const w2 = await (await cd.getFileHandle('chapitre.json')).createWritable(); await w2.write(ct); await w2.close();
      ED.levelsText[chapter + '/chapitre'] = ct;
    }
    if(c){ c.rooms[name] = ED.clone(ED.doc); ED.levelsText[chapter + '/' + name] = text; }
    ED.savedText = text; ED.changed('saved');
    ED.toast('Enregistré : levels/' + chapter + '/' + name + '.json. Pour le jeu : node outils/build.js');
  }catch(e){ ED.toast('Écriture impossible (' + e.message + ') : fichier téléchargé à la place.', true); ED.exporter(); }
};
$('bEnregistrer').addEventListener('click', () => ED.save());
$('bExporter').addEventListener('click', () => { const n = ED.exporter(); ED.toast('Téléchargé : ' + n + ' : double-clic sur importer_salles.bat pour le mettre dans le jeu'); });

// ---------------------------------------------------------------- brouillon automatique
let draftT = 0;
ED.saveDraft = () => {
  clearTimeout(draftT);
  draftT = setTimeout(() => {
    try{ localStorage.setItem(DRAFT, JSON.stringify({doc:ED.doc, file:ED.file, srcText:ED.srcText, savedText:ED.savedText, orig:ED.orig, time:Date.now(), cam:ED.cam})); }catch(e){}
  }, 800);
};
ED.loadDraft = () => {
  try{
    const d = JSON.parse(localStorage.getItem(DRAFT));
    if(!d || !d.doc) return false;
    if(!ED.openDoc(d.doc, d.file, d.srcText, {savedText:d.savedText, orig:d.orig, keepCam:!!d.cam})) return false;
    if(d.cam) Object.assign(ED.cam, d.cam), ED.vue.camChanged();
    if(ED.isDirty()) ED.toast('Brouillon repris (modifié le ' + new Date(d.time).toLocaleString('fr-FR') + ').');
    return true;
  }catch(e){ return false; }
};
})();
