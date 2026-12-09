// Niveaux en JSON (levels/) : les fichiers sont valides et cohérents, et le LevelLoader du jeu les accepte.
//  - chaque fichier : JSON lisible, version 1, id unique, chapitre existant (dans index.json et dans son dossier) ;
//  - index.json : ordre figé (index = place), un dossier par chapitre, chaque salle listée existe, aucun fichier oublié ;
//  - ennemis : `on` désigne une plateforme qui existe, ni mobile, ni fragile, ni planche qui tombe ;
//  - LevelLoader.fromJSON accepte l'exemple 4-2 de la proposition et refuse un JSON cassé ;
//  - un chapitre déplacé dans index.json est refusé (les sauvegardes utilisent les index).
// Pas de navigateur : on fait tourner le vrai src/js/00b_niveaux.js dans Node (outils/niveaux/charger.js).
const fs = require('fs'), path = require('path');
const N = require('../niveaux/charger.js');
const L = N.LEVELS;
let fails = 0;
const ok = (c, msg) => { console.log((c ? 'PASS ' : 'FAIL ') + msg); if(!c) fails++; };
const rel = f => path.relative(N.ROOT, f).replace(/\\/g, '/');

// ---- 1. tous les fichiers
const files = fs.readdirSync(L, {recursive:true}).map(f => path.join(L, f)).filter(f => f.endsWith('.json') && path.basename(f) !== 'schema_v1.json');
const docs = new Map(), bad = [];
for(const f of files){
  try { docs.set(f, JSON.parse(fs.readFileSync(f, 'utf8'))); } catch(e){ bad.push(rel(f) + ' : ' + e.message); }
}
ok(!bad.length, `${files.length} fichiers JSON lisibles` + (bad.length ? ' : ' + bad.join(' | ') : ''));
const index = docs.get(path.join(L, 'index.json'));
ok(index && index.version === 1 && Array.isArray(index.chapters), 'levels/index.json : version 1 et liste de chapitres');
const ids = index.chapters.map(c => c.id);
ok(new Set(ids).size === ids.length, 'index.json : identifiants de chapitres uniques (' + ids.join(', ') + ')');
ok(index.chapters.every((c, i) => c.index === i), 'index.json : ordre figé, chaque `index` = sa place dans la liste');
ok(ids.length === 9 && ids[5] === 's2-1' && ids[8] === 's2-4' && ids[4] === 'bonus-etoiles', 'index.json : saison 2 aux places 5 à 8, bonus Les Étoiles en 4');
const seen = new Map(), errs = [];
for(const [f, d] of docs){
  if(f === path.join(L, 'index.json')) continue;
  const dir = path.basename(path.dirname(f));
  if(d.version !== 1) errs.push(rel(f) + ' : version ' + d.version);
  if(typeof d.id !== 'string') errs.push(rel(f) + ' : pas d\'id');
  else if(seen.has(d.id)) errs.push(rel(f) + ' : id « ' + d.id + ' » déjà pris par ' + seen.get(d.id)); else seen.set(d.id, rel(f));
  if(path.basename(f) === 'chapitre.json'){
    if(d.id !== dir) errs.push(rel(f) + ' : id « ' + d.id + ' » ≠ dossier « ' + dir + ' »');
    if(!ids.includes(d.id)) errs.push(rel(f) + ' : chapitre absent de index.json');
    if(!d.chapter || !Array.isArray(d.chapter.rooms) || !d.chapter.rooms.length) errs.push(rel(f) + ' : `chapter.rooms` vide');
    else for(const r of d.chapter.rooms) if(!docs.has(path.join(path.dirname(f), r + '.json'))) errs.push(rel(f) + ' : salle « ' + r + ' » sans fichier');
  } else {
    if(d.chapter !== dir) errs.push(rel(f) + ' : chapitre « ' + d.chapter + ' » ≠ dossier « ' + dir + ' »');
    if(!ids.includes(d.chapter)) errs.push(rel(f) + ' : chapitre « ' + d.chapter + ' » absent de index.json');
    const ch = docs.get(path.join(path.dirname(f), 'chapitre.json'));
    if(!ch || !ch.chapter.rooms.includes(path.basename(f, '.json'))) errs.push(rel(f) + ' : salle oubliée dans chapitre.json');
    if(!d.room || typeof d.room !== 'object') errs.push(rel(f) + ' : pas de `room`');
  }
}
for(const id of ids) if(!docs.has(path.join(L, id, 'chapitre.json'))) errs.push('levels/' + id + '/chapitre.json manquant');
ok(!errs.length, 'fichiers de chapitres et de salles cohérents (version, id unique, chapitre existant)' + (errs.length ? '\n     ' + errs.join('\n     ') : ''));

// ---- 2. le vrai LevelLoader
let G = null;
try { G = N.charger(); } catch(e){ ok(false, 'LevelLoader.chapters : ' + e.message); }
ok(G && G.CHAPTERS.length === 9 && G.CHAPTERS.reduce((s, c) => s + c.rooms.length, 0) === 38, 'le LevelLoader du jeu reconstruit 9 chapitres, 38 salles (v64 : + La Partition des Étoiles)');
const hasNote = v => Array.isArray(v) ? v.some(hasNote) : v && typeof v === 'object' ? Object.keys(v).some(k => k === 'note' || k === 'notes' || hasNote(v[k])) : false;
ok(G && !hasNote(G.CHAPTERS), 'aucune `note` / `notes` ne reste dans CHAPTERS');

// ---- 3. ennemis : `on` = index d'une plateforme fixe et solide sous les pieds
const enem = [];
if(G) G.CHAPTERS.forEach((c, ci) => c.rooms.forEach((r, ri) => (r.enemies || []).forEach((e, k) => {
  const p = r.platforms[e.on], where = `${G.fichiers[ci][ri]} enemies[${k}] (on ${e.on})`;
  if(!Number.isInteger(e.on) || !p) enem.push(where + ' : aucune plateforme');
  else if(p.move) enem.push(where + ' : plateforme mobile');
  else if(p.crumble || p.p2crumble) enem.push(where + ' : plateforme fragile');
  else if(p.fall) enem.push(where + ' : planche qui tombe');
})));
ok(!enem.length, 'aucun ennemi hors des plateformes ni sur une plateforme mobile / fragile' + (enem.length ? '\n     ' + enem.join('\n     ') : ''));

// ---- 4. LevelLoader.fromJSON
const LL = G && G.LevelLoader;
const ex = JSON.parse(fs.readFileSync(path.join(__dirname, 'donnees', 'exemple_4-2.json'), 'utf8'));
let room = null;
try { room = LL.fromJSON(ex); } catch(e){ ok(false, 'fromJSON(exemple_4-2) : ' + e.message); }
ok(room && room.name === 'Le Grand Arbre' && room.platforms.length === 13 && !hasNote(room), 'fromJSON accepte exemple_4-2.json (13 plateformes, notes enlevées)');
ok(room && JSON.stringify(LL.fromJSON(JSON.stringify(ex))) === JSON.stringify(room), 'fromJSON accepte aussi le texte JSON');
const diff = [];
if(G) G.CHAPTERS.forEach((c, ci) => c.rooms.forEach((r, ri) => {
  try { if(JSON.stringify(LL.fromJSON(docs.get(path.join(N.ROOT, G.fichiers[ci][ri])))) !== JSON.stringify(r)) diff.push(G.fichiers[ci][ri]); }
  catch(e){ diff.push(G.fichiers[ci][ri] + ' : ' + e.message); }
}));
ok(!diff.length, 'fromJSON accepte les 38 salles du jeu et donne le même objet que le chargement normal' + (diff.length ? '\n     ' + diff.join('\n     ') : ''));
const refuse = (what, obj) => { let e = null; try { LL.fromJSON(obj); } catch(x){ e = x; } ok(e, 'fromJSON refuse : ' + what + (e ? ' (« ' + e.message + ' »)' : '')); };
const casse = f => { const o = JSON.parse(JSON.stringify(ex)); f(o); return o; };
refuse('un texte qui n\'est pas du JSON', '{"version":1, "room":{');
refuse('une version inconnue', casse(o => { o.version = 7; }));
refuse('une salle sans `room`', casse(o => { delete o.room; }));
refuse('une salle sans `start`', casse(o => { delete o.room.start; }));
refuse('`platforms` qui n\'est pas une liste', casse(o => { o.room.platforms = {}; }));
refuse('une plateforme sans largeur', casse(o => { delete o.room.platforms[3].w; }));
refuse('une salle sans `door`', casse(o => { delete o.room.door; }));
refuse('un ennemi `on` hors des plateformes', casse(o => { o.room.enemies[0].on = 99; }));

// ---- 5. un chapitre déplacé est refusé
const data = N.donnees();
data.index = JSON.parse(JSON.stringify(data.index));
[data.index.chapters[0], data.index.chapters[1]] = [data.index.chapters[1], data.index.chapters[0]];
let e5 = null; try { LL.chapters(data); } catch(e){ e5 = e; }
ok(e5 && /réordonner/.test(e5.message), 'deux chapitres échangés dans index.json : chargement refusé');

console.log(fails ? `ÉCHEC : ${fails}` : 'TOUT PASSE');
process.exit(fails ? 1 : 0);
