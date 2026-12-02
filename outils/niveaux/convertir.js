// Migration (une seule fois) des niveaux JS vers levels/*.json — étape A de l'éditeur de niveaux.
// Lit les anciens fichiers (src/niveaux/saison1.js avec le bonus, saison2/entetes.js + salles/*.js, bonus.js)
// EXACTEMENT comme l'ancien outils/build.js les assemblait, et écrit :
//   levels/index.json                     ordre FIGÉ des chapitres (index = numéro du chapitre dans CHAPTERS)
//   levels/<chapitre>/chapitre.json       en-tête du chapitre (tout sauf les salles ; `rooms` = noms des fichiers)
//   levels/<chapitre>/<NN>-<slug>.json    une salle : {"version":1, "id", "chapter", "room":{…}} (champs du moteur)
// Les commentaires du code deviennent des champs `note` (sur l'élément concerné) ou `notes` (salle, index) :
//   - commentaire en fin de ligne -> le dernier élément fini sur cette ligne ;
//   - ligne de commentaire seule -> l'élément suivant (dans la même liste ou le même objet) ;
//   - une liste ou un nombre ne peut pas porter de note : elle remonte à l'objet parent, préfixée par le nom du champ.
// usage : node outils/niveaux/convertir.js [--src dossier_des_anciens_niveaux] [--out dossier]   (défaut : src/niveaux -> levels)
// Après coup, l'égalité stricte se vérifie avec outils/niveaux/comparer.js.
// MIGRATION FAITE (v63) : src/niveaux/ a été supprimé ensuite, levels/ est la seule source. Pour la refaire, extraire
// l'ancien dossier d'un commit d'avant (ex. `git archive a0e9e0c src/niveaux | tar -x -C ../ancien`) et passer --src ../ancien/src/niveaux
// --out un dossier neuf (sinon levels/ est ÉCRASÉ, notes ajoutées à la main comprises).
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const arg = (n, d) => process.argv.includes(n) ? path.resolve(process.argv[process.argv.indexOf(n) + 1]) : d;
const SRC = arg('--src', path.join(ROOT, 'src', 'niveaux'));
const OUT = arg('--out', path.join(ROOT, 'levels'));
const lire = f => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');

// ============================================================================================================
// 1. Les données « vraies » : évaluées comme le faisait l'ancien build
// ============================================================================================================
const s1Text = lire(path.join(SRC, 'saison1.js'));
const bonusText = lire(path.join(SRC, 'bonus.js'));
const S2DIR = path.join(SRC, 'saison2');
const headers = new Function('module', lire(path.join(S2DIR, 'entetes.js')) + '\nreturn module.exports;')({});
const salleText = tag => lire(path.join(S2DIR, 'salles', tag + '.js'));
// l'ancien build réécrivait chaque salle S2 avec ses clés dans cet ordre (roomText) : on reproduit cet ordre
const ORDER = ['name', 'label', 'width', 'height', 'sky', 'deco', 'tint', 'armed', 'shootUp', 'finale', 'gold', 'lava', 'barrierY', 'startG',
  'needsKey', 'keyAt', 'keySpot', 'start', 'platforms', 'walls', 'flips', 'springs', 'spikes', 'turrets', 'enemies', 'bats', 'signs',
  'powerUps', 'checkpoints', 'npcs', 'coins', 'boss', 'phase2Spikes', 'needsBoss', 'door'];
const reorder = r => Object.fromEntries([...ORDER.filter(k => k in r), ...Object.keys(r).filter(k => !ORDER.includes(k))].map(k => [k, r[k]]));
const s2True = headers.map(h => ({...h, rooms:h.rooms.map(t => reorder(new Function('FLOOR', 'return (' + salleText(t) + ');')(340)))}));
// saison1.js ouvre le tableau, bonus.js le ferme (la saison 2 était collée entre les deux)
const TRUE = new Function('S2', s1Text + '\n...S2,\n' + bonusText + '\nreturn {CHAPTERS, S2_FIRST, S2_END, COSMOS_OLD};')(s2True);
const CH = TRUE.CHAPTERS;
if(TRUE.S2_FIRST !== 5 || TRUE.S2_END !== 8 || CH.length !== 9) throw new Error('structure inattendue des chapitres');

// ============================================================================================================
// 2. Petit lecteur de littéraux JS qui garde la position des valeurs et des commentaires
// ============================================================================================================
function parse(text, startPos, mode){
  // mode 'value' : une seule valeur ; mode 'open-array' : suite de valeurs séparées par des virgules, sans `]` final
  let i = startPos, line = 1 + (text.slice(0, startPos).match(/\n/g) || []).length;
  const comments = [];
  const lineStart = p => text.lastIndexOf('\n', p - 1) + 1;
  function ws(){
    for(;;){
      const c = text[i];
      if(c === '\n'){ line++; i++; }
      else if(c === ' ' || c === '\t' || c === '\r') i++;
      else if(c === '/' && text[i + 1] === '/'){
        const e = text.indexOf('\n', i), end = e < 0 ? text.length : e;
        const ls = lineStart(i);
        comments.push({text:text.slice(i + 2, end).replace(/^ /, '').replace(/\s+$/, ''), pos:i, line, col:i - ls,
          own:/^\s*$/.test(text.slice(ls, i))});
        i = end;
      } else if(c === '/' && text[i + 1] === '*'){
        const e = text.indexOf('*/', i);
        const ls = lineStart(i);
        const body = text.slice(i + 2, e);
        comments.push({text:body.trim(), pos:i, line, col:i - ls, own:/^\s*$/.test(text.slice(ls, i))});
        line += (body.match(/\n/g) || []).length; i = e + 2;
      } else return;
    }
  }
  const err = m => { throw new Error(m + ' (ligne ' + line + ' : ' + JSON.stringify(text.slice(i, i + 40)) + ')'); };
  function value(parent){
    ws();
    const node = {start:i, startLine:line, parent};
    const c = text[i];
    if(c === '{'){
      node.type = 'obj'; node.props = []; i++;
      for(;;){
        ws();
        if(text[i] === '}'){ i++; break; }
        let key;
        if(text[i] === "'" || text[i] === '"') key = str();
        else { const m = /^[A-Za-z_$][\w$]*/.exec(text.slice(i)); if(!m) err('clé attendue'); key = m[0]; i += key.length; }
        ws(); if(text[i] !== ':') err('« : » attendu'); i++;
        const v = value(node); v.key = key; node.props.push(v);
        ws(); if(text[i] === ','){ i++; continue; } if(text[i] === '}'){ i++; break; } err('« , » ou « } » attendu');
      }
    } else if(c === '['){
      node.type = 'arr'; node.items = []; i++;
      for(;;){
        ws();
        if(text[i] === ']'){ i++; break; }
        const v = value(node); v.index = node.items.length; node.items.push(v);
        ws(); if(text[i] === ','){ i++; continue; } if(text[i] === ']'){ i++; break; } err('« , » ou « ] » attendu');
      }
    } else if(c === "'" || c === '"'){ node.type = 'prim'; node.value = str(); }
    else {
      const m = /^(-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?|true|false|null)/.exec(text.slice(i));
      if(!m) err('valeur inconnue');
      node.type = 'prim'; node.value = JSON.parse(m[0].replace(/^(-?)\./, '$10.').replace(/\.$/, '')); i += m[0].length;
    }
    node.end = i; node.endLine = line;
    return node;
  }
  function str(){
    const q = text[i++]; let s = '';
    while(text[i] !== q){
      if(text[i] === '\\'){
        const n = text[i + 1];
        if(n === 'n') s += '\n'; else if(n === 't') s += '\t';
        else if(n === 'u'){ s += String.fromCharCode(parseInt(text.slice(i + 2, i + 6), 16)); i += 4; }
        else s += n;
        i += 2;
      } else s += text[i++];
    }
    i++; return s;
  }
  let root;
  if(mode === 'value'){ root = value(null); }
  else {
    root = {type:'arr', items:[], start:i, startLine:line, parent:null};
    for(;;){
      ws();
      if(i >= text.length || text[i] === ']') break;
      const v = value(root); v.index = root.items.length; root.items.push(v);
      ws(); if(text[i] === ',') i++;
    }
    root.end = i; root.endLine = line;
  }
  ws();   // derniers commentaires (avant `]` ou en fin de fichier)
  return {root, comments, text};
}
const plain = n => n.type === 'obj' ? Object.fromEntries(n.props.map(p => [p.key, plain(p)])) : n.type === 'arr' ? n.items.map(plain) : n.value;
const kids = n => n.type === 'obj' ? n.props : n.type === 'arr' ? n.items : [];
function walk(n, f){ f(n); kids(n).forEach(k => walk(k, f)); }

// ---- rattachement des commentaires aux nœuds
// hôte : (nœud, préfixe). role(n) dit si un objet est une salle, un chapitre, la racine…
function attach(parsed, role){
  const {root, comments} = parsed;
  // regroupe : suite d'une note en fin de ligne (même colonne, ligne suivante) ; bloc de lignes de commentaires consécutives
  const groups = [];
  for(const c of comments){
    const g = groups[groups.length - 1];
    const prevLast = g && g.parts[g.parts.length - 1];
    if(g && c.own && prevLast.line === c.line - 1 && (g.own || c.col === g.col)){ g.parts.push(c); continue; }
    groups.push({own:c.own, col:c.col, pos:c.pos, line:c.line, parts:[c]});
  }
  const all = []; walk(root, n => all.push(n));
  const inside = (n, p) => n.start <= p && p < n.end;
  for(const g of groups){
    const text = g.own
      ? g.parts.map(p => p.text).join('\n')   // bloc : une ligne par ligne de commentaire (listes numérotées, tableaux)
      : g.parts.map(p => p.text).join(' ');
    let target = null;
    if(!g.own){
      // dernier nœud fini sur la ligne avant le commentaire (à égalité de fin : le plus extérieur)
      const done = all.filter(n => n.endLine === g.line && n.end <= g.pos && n !== root);
      if(done.length){
        const maxEnd = Math.max(...done.map(n => n.end));
        const cands = done.filter(n => n.end === maxEnd);
        target = cands.reduce((a, b) => (b.end - b.start > a.end - a.start ? b : a));
        // liste d'objets écrite sur la ligne, avec un seul élément : la note va à cet élément
        if(target.type === 'arr' && target.startLine === g.line && target.items.length === 1 && target.items[0].type === 'obj') target = target.items[0];
      } else {
        // commentaire juste après une ouverture `{` ou `[` : il parle de ce qui s'ouvre
        const open = all.filter(n => n.startLine === g.line && n.start < g.pos && n.end > g.pos && n.type !== 'prim');
        target = open.length ? open[open.length - 1] : null;
      }
    }
    if(!target){
      // ligne(s) seule(s) : le conteneur le plus profond qui entoure le commentaire, puis son premier enfant qui suit
      let box = root;
      for(;;){ const k = kids(box).find(n => n.type !== 'prim' && inside(n, g.pos)); if(!k) break; box = k; }
      const next = kids(box).find(n => n.start > g.pos);
      target = next || box;
    }
    // ligne seule juste avant un champ simple de la salle (`name:`, `width:`…) : pas de préfixe, le commentaire parle de la salle
    if(g.own && target.type === 'prim' && target.key !== undefined) target = target.parent;
    place(target, text, role);
  }
}
function place(n, text, role, prefix){
  const t = prefix ? prefix + ' : ' + text : text;
  const r = role(n);
  if(r === 'room' || r === 'index' || !n.parent){ (n.notes = n.notes || []).push(t); return; }
  if(n.type === 'obj'){
    // « // 12 dalle 3 » : le numéro de l'élément ne sert plus (l'éditeur affiche les index) ; on garde le texte
    const u = n.index === undefined ? t : t.split('\n').map(l => { const m = /^(\d+)(?:\s+(.*))?$/.exec(l); return m && +m[1] === n.index ? (m[2] || '') : l; }).filter(Boolean).join('\n');
    if(u) n.note = n.note ? n.note + '\n' + u : u;
    return;
  }
  // liste ou valeur simple : pas de note possible, on remonte à l'objet parent (préfixe = nom du champ)
  const name = n.key !== undefined ? n.key : null;
  place(n.parent, text, role, name ? (prefix ? name + '.' + prefix : name) : prefix);
}

// ---- copie des notes du nœud lu sur la donnée vraie (même structure, ordre des clés de la donnée vraie)
function merge(truth, n){
  if(Array.isArray(truth)) return truth.map((x, k) => merge(x, n.items[k]));
  if(truth && typeof truth === 'object'){
    const o = {};
    if(n.notes) o.notes = n.notes;                 // notes de salle : en tête, plus lisible
    for(const k of Object.keys(truth)) o[k] = merge(truth[k], n.props.find(p => p.key === k));
    if(n.note) o.note = n.note;
    return o;
  }
  return truth;
}
const strip = v => Array.isArray(v) ? v.map(strip) : v && typeof v === 'object'
  ? Object.fromEntries(Object.entries(v).filter(([k]) => k !== 'note' && k !== 'notes').map(([k, x]) => [k, strip(x)])) : v;
// égalité sans tenir compte de l'ordre des clés (vérifie le lecteur ci-dessus)
const canon = v => Array.isArray(v) ? v.map(canon) : v && typeof v === 'object'
  ? Object.fromEntries(Object.keys(v).sort().map(k => [k, canon(v[k])])) : v;
const sameSet = (a, b) => JSON.stringify(canon(a)) === JSON.stringify(canon(b));

// ============================================================================================================
// 3. Lecture avec commentaires
// ============================================================================================================
// saison 1 + bonus Les Étoiles : le tableau ouvert par `const CHAPTERS = [`
const p1 = parse(s1Text, s1Text.indexOf('[', s1Text.indexOf('const CHAPTERS')) + 1, 'open-array');
const p1chapters = p1.root.items;
if(p1chapters.length !== 5) throw new Error('saison1.js : 5 chapitres attendus, ' + p1chapters.length + ' lus');
const roomsOf = ch => ch.props.find(p => p.key === 'rooms');
const isRoomS1 = n => n.parent && n.parent.key === 'rooms' && n.parent.parent && n.parent.parent.parent === p1.root;
attach(p1, n => n === p1.root ? 'index' : isRoomS1(n) ? 'room' : 'other');
// bonus.js : commentaires avant le `];` -> notes de l'index
const pB = parse(bonusText, 0, 'open-array');
attach(pB, n => n === pB.root ? 'index' : 'other');
// en-têtes de la saison 2
const ph = parse(lire(path.join(S2DIR, 'entetes.js')), lire(path.join(S2DIR, 'entetes.js')).indexOf('['), 'value');
attach(ph, n => n === ph.root ? 'index' : 'other');
// commentaires du haut de entetes.js (avant module.exports)
const ph0 = {root:{notes:(/^(?:\s*\/\/.*\n)+/.exec(lire(path.join(S2DIR, 'entetes.js'))) || [''])[0].split('\n')
  .map(l => l.replace(/^\s*\/\/ ?/, '').trim()).filter(Boolean)}, comments:[]};
// salles de la saison 2
const p2 = headers.map(h => h.rooms.map(t => { const p = parse(salleText(t), 0, 'value'); attach(p, n => n === p.root ? 'room' : 'other'); return p; }));

// vérification du lecteur : mêmes valeurs que l'évaluation JS (à l'ordre des clés près)
p1chapters.forEach((n, ci) => { if(!sameSet(plain(n), CH[ci])) throw new Error('lecture différente : chapitre ' + ci); });
p2.forEach((rs, k) => rs.forEach((p, ri) => { if(!sameSet(plain(p.root), CH[5 + k].rooms[ri])) throw new Error('lecture différente : S2 ' + (k + 1) + '-' + (ri + 1)); }));
if(!sameSet(plain(ph.root), headers)) throw new Error('lecture différente : entetes.js');

// ============================================================================================================
// 4. Écriture
// ============================================================================================================
const IDS = ['s1-1', 's1-2', 's1-3', 's1-4', 'bonus-etoiles', 's2-1', 's2-2', 's2-3', 's2-4'];
const slug = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/œ/g, 'oe').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const J = v => JSON.stringify(v);
// compact : {"x": 0, "y": 340} sur une ligne
const compact = v => Array.isArray(v) ? '[' + v.map(compact).join(', ') + ']'
  : v && typeof v === 'object' ? '{' + Object.entries(v).map(([k, x]) => J(k) + ': ' + compact(x)).join(', ') + '}' : J(v);
const LISTS = new Set(['platforms', 'walls', 'flips', 'springs', 'spikes', 'phase2Spikes', 'turrets', 'enemies', 'bats', 'signs',
  'powerUps', 'checkpoints', 'npcs', 'notes', 'rooms', 'chapters']);
// objet sur plusieurs lignes : une clé par ligne, les listes d'éléments un élément par ligne
function block(o, ind){
  const pad = ' '.repeat(ind);
  const lines = Object.entries(o).map(([k, v]) => {
    if(LISTS.has(k) && Array.isArray(v) && v.length)
      return pad + '  ' + J(k) + ': [\n' + v.map(x => pad + '    ' + compact(x)).join(',\n') + '\n' + pad + '  ]';
    if(v && typeof v === 'object' && !Array.isArray(v) && (k === 'room' || k === 'chapter')) return pad + '  ' + J(k) + ': ' + block(v, ind + 2);
    return pad + '  ' + J(k) + ': ' + compact(v);
  });
  return '{\n' + lines.join(',\n') + '\n' + pad + '}';
}
const ecrire = (f, o) => { fs.mkdirSync(path.dirname(f), {recursive:true}); fs.writeFileSync(f, (block(o, 0) + '\n').replace(/\n/g, '\r\n')); };

// le schéma (levels/schema_v1.json) est gardé tel quel ; à défaut, celui de la proposition (perso/editeur/)
const schemaFile = [path.join(OUT, 'schema_v1.json'), path.join(ROOT, 'levels', 'schema_v1.json'), path.join(ROOT, 'perso', 'editeur', 'schema_v1.json')].find(f => fs.existsSync(f));
const schema = schemaFile && fs.readFileSync(schemaFile);
fs.rmSync(OUT, {recursive:true, force:true});
// notes de l'index : commentaires hors des chapitres (saison1.js, bonus.js, entetes.js)
const indexNotes = [...(p1.root.notes || []), ...(ph0.root.notes || []), ...(ph.root.notes || []), ...(pB.root.notes || [])]
  .map(t => t.split('\n').filter(l => !/^=+ .* =+$/.test(l)).join('\n'))   // « ==== SEASON 2 ==== » : séparateurs de l'ancien fichier
  .filter(t => t && !/^season 2 chapter headers/.test(t));                     // décrivait l'ancien entetes.js : n'a plus de sens
let nFiles = 0, nNotes = 0;
const countNotes = v => { if(Array.isArray(v)) v.forEach(countNotes); else if(v && typeof v === 'object') for(const [k, x] of Object.entries(v)){ if(k === 'note') nNotes++; else if(k === 'notes') nNotes += x.length; else countNotes(x); } };
const index = {
  $schema:'./schema_v1.json', version:1,
  notes:[
    'ORDRE FIGÉ : la place d\'un chapitre dans cette liste (index) est son numéro dans CHAPTERS, utilisé par les sauvegardes (save.gems[ch], bestCh, resume, pièces c<ch>-<salle>-<i>, objets p<ch>-<salle>-<i>) et par le code (STORY_END = 3, S2_FIRST = 5, S2_END = 8, COSMOS_OLD = 9). Ne jamais réordonner ; ajouter à la fin seulement (la place 9, ancien Cosmos, reste vide).',
    'Dans une salle, l\'ordre des pièces (coins) et des objets (powerUps) fait aussi partie des identifiants sauvegardés : ajouter à la fin. Les ennemis `on` = index d\'une plateforme dans `platforms`.',
    ...indexNotes],
  chapters:IDS.map((id, ci) => ({id, index:ci})),
};
ecrire(path.join(OUT, 'index.json'), index); nFiles++;
if(schema){ fs.writeFileSync(path.join(OUT, 'schema_v1.json'), schema); nFiles++; }
CH.forEach((c, ci) => {
  const id = IDS[ci];
  const hnode = ci < 5 ? p1chapters[ci] : ph.root.items[ci - 5];
  const roomFiles = c.rooms.map((r, ri) => String(ri + 1).padStart(2, '0') + '-' + slug(r.name));
  // en-tête : toutes les clés du chapitre, `rooms` gardé à sa place (le levelLoader y remet les salles)
  const head = {};
  for(const k of Object.keys(c)) head[k] = k === 'rooms' ? roomFiles : merge(c[k], hnode.props.find(p => p.key === k));
  if(hnode.note) head.note = hnode.note;
  const chapFile = {$schema:'../schema_v1.json', version:1, id, chapter:head};
  ecrire(path.join(OUT, id, 'chapitre.json'), chapFile); nFiles++; countNotes(chapFile);
  c.rooms.forEach((r, ri) => {
    const node = ci < 5 ? roomsOf(p1chapters[ci]).items[ri] : p2[ci - 5][ri].root;
    const room = merge(r, node);
    if(J(strip(room)) !== J(r)) throw new Error('écart après fusion des notes : ' + id + ' salle ' + (ri + 1));
    const doc = {$schema:'../schema_v1.json', version:1, id:id + '-' + (ri + 1), chapter:id, room};
    ecrire(path.join(OUT, id, roomFiles[ri] + '.json'), doc); nFiles++; countNotes(room);
  });
});
// aucun commentaire perdu : chaque ligne de commentaire se retrouve dans une note
const tout = [];
const collect = v => { if(Array.isArray(v)) v.forEach(collect); else if(v && typeof v === 'object') for(const [k, x] of Object.entries(v)){ if(k === 'note') tout.push(x); else if(k === 'notes') tout.push(...x); else collect(x); } };
for(const f of fs.readdirSync(OUT, {recursive:true}).filter(f => f.endsWith('.json') && !f.endsWith('schema_v1.json'))) collect(JSON.parse(fs.readFileSync(path.join(OUT, f), 'utf8')));
const joined = tout.join('\n');
const perdus = [p1, pB, ph, ...p2.flat()].flatMap(p => p.comments).filter(c => !/^=+ .* =+$/.test(c.text) && !/^\d+$/.test(c.text) && !joined.includes(c.text.replace(/^\d+\s+/, '')));
if(perdus.length) throw new Error('commentaires perdus : ' + perdus.map(c => c.text).join(' | '));
const nComments = [p1, pB, ph, ph0, ...p2.flat()].reduce((s, p) => s + p.comments.length, 0);
console.log(`ok : ${nFiles} fichiers dans ${path.relative(ROOT, OUT)} ; ${nNotes} notes de salles/chapitres + ${indexNotes.length} notes d'index`
  + ` (${nComments} lignes de commentaires lues, entetes.js compté deux fois)`);
