// Éditeur de niveaux : le modèle (la salle en cours, la sélection, l'historique, la mise en forme des fichiers).
// Une salle = le fichier levels/<chapitre>/<salle>.json tel quel : {"$schema", "version":1, "id", "chapter", "room":{…}}.
// `room` contient exactement les champs que le moteur lit (voir levels/schema_v1.json) ; l'éditeur n'ajoute rien d'autre.
'use strict';
const ED = window.ED = {
  doc:null,            // le document JSON de la salle
  file:null,           // {chapter:'s2-4', name:'02-le-grand-arbre'} : où l'enregistrer dans levels/
  srcText:null,        // texte du fichier ouvert (aller-retour sans perte, fins de ligne)
  eol:'\r\n',          // fins de ligne des fichiers de levels/ (gardées à l'enregistrement)
  savedText:null,      // texte au dernier enregistrement (indicateur « modifié »)
  cat:null,            // catalogue lu dans le moteur (message describe du pont)
  levels:null,         // {index, chapters:{id:{chapter, rooms:{fichier:doc}}}} : embarqué par le build ou lu dans le dossier
  sel:[],              // sélection : [{l:'platforms', i:3}, {l:'start'}, …]
  undo:[], redo:[],
  cam:{x:-40, y:-40, z:1},
  tool:'select', tpl:null,
  grid:10, edges:true, upside:false,
  mouse:{x:0, y:0, wx:0, wy:0, in:false},
  orig:null,           // copie du document à l'ouverture (avertissements sur les identifiants de sauvegarde)
};

// ---------------------------------------------------------------- tailles (remplacées par celles du moteur : describe)
ED.S = {player:{w:22, h:28}, enemy:{w:24, h:18}, bat:{w:24, h:16}, turret:{w:24, h:24}, spring:{w:20, h:10}, orb:{w:24, h:24},
  powerUp:{w:20, h:20}, door:{w:26, h:40}, platformH:14, fallH:16};
ED.W = 640; ED.H = 360;

// listes d'éléments de la salle, dans l'ordre où le moteur les dessine (le dernier est au-dessus)
ED.LISTES = ['platforms', 'walls', 'springs', 'spikes', 'pours', 'flips', 'checkpoints', 'signs', 'npcs', 'coins', 'powerUps', 'plates', 'targets', 'turrets', 'enemies', 'bats'];
ED.UNIQUES = ['door', 'keySpot', 'boss', 'start', 'lava'];
// définition du schéma pour chaque liste (inspecteur)
ED.DEF = {platforms:'platform', walls:'wall', springs:'point', spikes:'spike', flips:'flip', checkpoints:'checkpoint', signs:'sign',
  npcs:'npc', powerUps:'powerUp', turrets:'turret', enemies:'enemy', bats:'bat', start:'point', keySpot:'point', boss:'boss',
  plates:'plate', targets:'target', pours:'pour'};
// ordre des clés d'une salle (celui de l'ancien build, repris par les fichiers convertis) : une clé nouvelle se range à sa place
ED.ORDRE = ['notes', 'name', 'label', 'width', 'height', 'sky', 'deco', 'tint', 'armed', 'shootUp', 'finale', 'gold', 'lava', 'barrierY', 'startG',
  'needsKey', 'keyAt', 'keySpot', 'start', 'platforms', 'walls', 'flips', 'springs', 'spikes', 'turrets', 'enemies', 'bats', 'signs',
  'powerUps', 'checkpoints', 'npcs', 'coins', 'plates', 'targets', 'pours', 'boss', 'phase2Spikes', 'needsBoss', 'door'];

const room = () => ED.doc.room;
const RW = () => room().width || ED.W, RH = () => room().height || ED.H;
ED.clone = v => JSON.parse(JSON.stringify(v));

// ---------------------------------------------------------------- mise en forme (même que outils/niveaux/convertir.js)
// une clé par ligne, les listes d'éléments un élément par ligne, chaque élément compact sur sa ligne
const J = v => JSON.stringify(v);
const compact = v => Array.isArray(v) ? '[' + v.map(compact).join(', ') + ']'
  : v && typeof v === 'object' ? '{' + Object.entries(v).map(([k, x]) => J(k) + ': ' + compact(x)).join(', ') + '}' : J(v);
const LISTS_FMT = new Set(['platforms', 'walls', 'flips', 'springs', 'spikes', 'phase2Spikes', 'turrets', 'enemies', 'bats', 'signs',
  'powerUps', 'checkpoints', 'npcs', 'plates', 'targets', 'pours', 'notes', 'rooms', 'chapters']);
function block(o, ind){
  const pad = ' '.repeat(ind);
  const lines = Object.entries(o).map(([k, v]) => {
    if(LISTS_FMT.has(k) && Array.isArray(v) && v.length)
      return pad + '  ' + J(k) + ': [\n' + v.map(x => pad + '    ' + compact(x)).join(',\n') + '\n' + pad + '  ]';
    if(v && typeof v === 'object' && !Array.isArray(v) && (k === 'room' || k === 'chapter')) return pad + '  ' + J(k) + ': ' + block(v, ind + 2);
    return pad + '  ' + J(k) + ': ' + compact(v);
  });
  return '{\n' + lines.join(',\n') + '\n' + pad + '}';
}
ED.format = (doc, eol = ED.eol) => (block(doc, 0) + '\n').replace(/\n/g, eol);
ED.texte = () => ED.format(ED.doc);

// ---------------------------------------------------------------- accès aux éléments
ED.get = ref => {
  const r = room();
  if(ED.UNIQUES.includes(ref.l)) return r[ref.l] || null;
  return (r[ref.l] || [])[ref.i];
};
ED.same = (a, b) => a && b && a.l === b.l && (a.i === b.i || (a.i === undefined && b.i === undefined));
ED.isSel = ref => ED.sel.some(s => ED.same(s, ref));
ED.all = () => {
  const r = room(), out = [];
  for(const l of ED.LISTES) (r[l] || []).forEach((_, i) => out.push({l, i}));
  for(const l of ED.UNIQUES) if(r[l]) out.push({l});
  return out;
};
// une clé nouvelle dans la salle : rangée à sa place dans l'ordre habituel (fichiers lisibles, diff propres)
ED.setRoomKey = (k, v) => {
  const r = room();
  if(k in r){ r[k] = v; return; }
  const keys = [...Object.keys(r), k];
  const rank = x => { const i = ED.ORDRE.indexOf(x); return i < 0 ? ED.ORDRE.length : i; };
  const kept = Object.keys(r);
  // insère k juste avant la première clé connue qui doit venir après lui (les clés inconnues gardent leur place)
  let at = kept.findIndex(x => ED.ORDRE.includes(x) && rank(x) > rank(k));
  if(at < 0) at = kept.length;
  const o = {};
  kept.slice(0, at).forEach(x => o[x] = r[x]); o[k] = v; kept.slice(at).forEach(x => o[x] = r[x]);
  ED.doc.room = o;
  void keys;
};
ED.list = l => { if(!Array.isArray(room()[l])) ED.setRoomKey(l, []); return room()[l]; };

// boîte (monde) d'un élément, pour la sélection, la gomme, les poignées
ED.box = ref => {
  const o = ED.get(ref), S = ED.S, r = room();
  if(!o) return null;
  switch(ref.l){
    case 'platforms': return {x:o.x, y:o.y, w:o.w, h:o.h || (o.fall ? S.fallH : S.platformH)};
    case 'walls': return {x:o.x, y:o.y, w:o.w, h:o.h};
    case 'spikes':
      if(o.side) return {x:o.side === 'left' ? o.x - 12 : o.x, y:o.y, w:12, h:o.h || 20};
      if(o.lava) return {x:o.x, y:o.y, w:o.w || 20, h:Math.max(14, Math.min(60, RH() - o.y))};
      return {x:o.x, y:o.down ? o.y : o.y - 12, w:o.w || 20, h:12};
    case 'springs': return {x:o.x, y:o.y - S.spring.h, w:S.spring.w, h:S.spring.h};
    case 'flips': return o.w ? {x:o.x, y:o.y, w:o.w, h:o.h || 20} : {x:o.x - S.orb.w / 2, y:o.y - S.orb.h / 2, w:S.orb.w, h:S.orb.h};
    case 'checkpoints': return {x:o.x - 2, y:o.ceil ? o.y : o.y - 38, w:22, h:38};
    case 'signs': return {x:o.x - 1, y:o.ceil ? o.y : o.y - 31, w:22, h:31};
    case 'npcs': return {x:o.x, y:o.y - 36, w:26, h:36};
    case 'coins': return {x:o[0] - 8, y:o[1] - 8, w:16, h:16};
    case 'powerUps': return {x:o.x, y:o.y, w:S.powerUp.w, h:S.powerUp.h};
    case 'turrets': return {x:o.x, y:o.y, w:S.turret.w, h:S.turret.h};
    case 'bats': return {x:o.x, y:o.y, w:S.bat.w, h:S.bat.h};
    case 'enemies': {
      const p = r.platforms[o.on];
      if(!p) return {x:0, y:0, w:S.enemy.w, h:S.enemy.h};
      const ph = p.h || (p.fall ? S.fallH : S.platformH);
      return {x:p.x + (o.from || 0), y:o.ceil ? p.y + ph : p.y - S.enemy.h, w:S.enemy.w, h:S.enemy.h};
    }
    case 'start': return {x:o.x, y:o.y, w:S.player.w, h:S.player.h};
    case 'door': return {x:o.x, y:o.y, w:S.door.w, h:S.door.h};
    case 'keySpot': return {x:o.x - 17, y:o.y - 8, w:34, h:16};
    case 'boss': return {x:o.x, y:o.y, w:o.w || 40, h:o.h || 40};
    case 'lava': return {x:0, y:o.start - 4, w:RW(), h:8};
    // v64 : mécanismes
    case 'plates': return {x:o.x, y:o.ceil ? o.y : o.y - ED.MECA.plateH, w:o.w || 40, h:ED.MECA.plateH};
    case 'targets': return {x:o.x - 12, y:o.y - 12, w:24, h:24};
    case 'pours': return {x:o.x, y:o.y - ED.MECA.becH, w:o.w || 26, h:(o.h || 0) + ED.MECA.becH};   // le bec (au-dessus de y) + la coulée
  }
  return null;
};
// redimensionnable avec les poignées (largeur/hauteur stockées dans l'élément)
ED.resizable = ref => {
  const o = ED.get(ref);
  if(!o) return null;
  if(ref.l === 'platforms' || ref.l === 'walls' || ref.l === 'boss') return 'wh';
  if(ref.l === 'flips' && o.w) return 'wh';
  if(ref.l === 'spikes') return o.side ? 'h' : 'w';
  if(ref.l === 'plates') return 'w';
  if(ref.l === 'pours') return 'wh';
  return null;
};

// nom lisible d'un élément (liste, inspecteur, validateur)
ED.nom = ref => {
  const o = ED.get(ref), C = ED.cat;
  if(!o) return '?';
  const n = ref.i !== undefined ? ' #' + ref.i : '';
  switch(ref.l){
    case 'platforms':
      if(o.pulley) return 'Contrepoids « ' + o.pulley + ' »' + n;
      if(o.bridge) return 'Pont-levis' + (o.link ? ' « ' + o.link + ' »' : '') + n;
      return (o.move ? 'Plateforme mobile' : o.fall ? (o.lift ? 'Parachute' : o.free ? 'Planche libre' : o.again ? 'Planche qui revient' : 'Planche qui tombe')
      : o.p2crumble ? 'Fragile en phase 2' : o.crumble ? 'Plateforme fragile' : o.solid ? (o.slick ? 'Bloc glissant' : 'Bloc plein') : o.ice ? 'Plateforme de glace' : 'Plateforme') + n;
    case 'walls': return o.herse ? 'Herse « ' + o.herse + ' »' + n : (o.glass ? 'Vitre' : o.lock ? 'Cadenas' : o.hp ? 'Porte en bois' : 'Mur') + n;
    case 'spikes': return (o.lava ? 'Bassin de lave' : o.side ? 'Piques de côté' : o.down ? 'Piques au plafond' : 'Piques') + n;
    case 'springs': return 'Ressort' + n;
    case 'flips': return (o.w ? (o.set === 1 ? 'Rideau (gravité normale)' : o.set === -1 ? 'Rideau (tête en bas)' : 'Rideau (inverse)') : 'Orbe rose') + n;
    case 'checkpoints': return 'Drapeau' + n;
    case 'signs': return 'Panneau' + n;
    case 'npcs': return ((C && C.npcs[o.who] && C.npcs[o.who].name) || o.who) + n;
    case 'coins': return 'Pièce' + n;
    case 'powerUps': return ({life:'Cœur', gem:'Gemme', doubleJump:'Double saut', shoot:'Tir', wall:'Saut de mur', dash:'Dash'}[o.type] || o.type) + n;
    case 'turrets': return 'Tourelle' + n;
    case 'enemies': return (o.spiky ? 'Hérisson' : 'Marcheur') + n;
    case 'bats': return 'Chauve-souris' + n;
    case 'start': return 'Départ de XELIAX';
    case 'door': return 'Porte de sortie';
    case 'keySpot': return 'Ficelle (fin)';
    case 'boss': return 'Boss : ' + (o.name || o.mode);
    case 'lava': return 'Lave montante';
    case 'plates': return 'Dalle-bouton' + (o.link ? ' « ' + o.link + ' »' : '') + (o.ceil ? ' (plafond)' : '') + n;
    case 'targets': return 'Cible' + (o.link ? ' « ' + o.link + ' »' : '') + n;
    case 'pours': return 'Mâchicoulis' + n;
  }
  return ref.l + n;
};

// ---------------------------------------------------------------- mécanismes v64 (05g_mecanismes.js)
// hauteur de la boîte d'une dalle (épaisseur dessinée 7 px + son cadre), hauteur du bec d'un mâchicoulis (au-dessus de y)
ED.MECA = {plateH:8, becH:14};
// les liens d'une salle : interrupteurs (dalles, cibles) et ce qu'ils ouvrent (herses, ponts-levis)
ED.links = () => {
  const r = room(), out = {};
  const at = k => out[k] || (out[k] = {sw:[], rc:[]});
  (r.plates || []).forEach((o, i) => { if(o.link) at(o.link).sw.push({l:'plates', i}); });
  (r.targets || []).forEach((o, i) => { if(o.link) at(o.link).sw.push({l:'targets', i}); });
  (r.walls || []).forEach((o, i) => { if(o.herse) at(o.herse).rc.push({l:'walls', i}); });
  (r.platforms || []).forEach((o, i) => { if(o.bridge && o.link) at(o.link).rc.push({l:'platforms', i}); });
  return out;
};
ED.linkOf = ref => { const o = ED.get(ref); return !o ? null : ref.l === 'walls' ? o.herse || null : (ref.l === 'platforms' && !o.bridge) ? null : o.link || null; };
// un nom de lien (ou de contrepoids) pas encore pris : a, b, c… puis a2, b2…
ED.freeName = used => {
  const L = 'abcdefghijklmnopqrstuvwxyz';
  for(let k = 1; ; k++) for(const c of L){ const n = k > 1 ? c + k : c; if(!used.has(n)) return n; }
};
ED.freeLink = () => ED.freeName(new Set(Object.keys(ED.links())));
ED.freePulley = () => ED.freeName(new Set((room().platforms || []).map(p => p.pulley).filter(Boolean)));
// le dernier lien posé (pour une dalle ou une cible seule : elle rejoint le mécanisme le plus récent)
ED.lastLink = () => { const k = Object.keys(ED.links()); return k.length ? k[k.length - 1] : 'a'; };
// couleurs des liens, comme dans le moteur (MECH_COLS, dans l'ordre d'apparition : herses, ponts, dalles, cibles)
ED.MECH_COLS = ['#ffd54a', '#7df9ff', '#ff8ae6', '#9dff5a', '#ffa34a'];
ED.linkCol = link => {
  const r = room(), seen = [];
  const add = l => { if(l && !seen.includes(l)) seen.push(l); };
  (r.walls || []).forEach(w => add(w.herse));
  (r.platforms || []).forEach(p => { if(p.bridge) add(p.link); });
  (r.plates || []).forEach(o => add(o.link)); (r.targets || []).forEach(o => add(o.link));
  const i = seen.indexOf(link);
  return ED.MECH_COLS[(i < 0 ? 0 : i) % ED.MECH_COLS.length];
};

// ---------------------------------------------------------------- historique (Ctrl+Z / Ctrl+Y)
// chaque geste enregistre l'état d'avant (texte JSON) : simple et sûr, une salle pèse quelques Ko
ED.snap = () => JSON.stringify({doc:ED.doc, sel:ED.sel});
ED.push = before => { ED.undo.push(before); if(ED.undo.length > 300) ED.undo.shift(); ED.redo = []; };
ED.mutate = (fn, label) => {
  const before = ED.snap();
  fn();
  if(ED.snap() !== before){ ED.push(before); ED.changed(label); }
};
ED.restore = s => { const o = JSON.parse(s); ED.doc = o.doc; ED.sel = o.sel.filter(r => ED.get(r)); ED.changed(); };
ED.doUndo = () => { if(!ED.undo.length) return; ED.redo.push(ED.snap()); ED.restore(ED.undo.pop()); };
ED.doRedo = () => { if(!ED.redo.length) return; ED.undo.push(ED.snap()); ED.restore(ED.redo.pop()); };
ED.changed = () => {};   // branché par main.js (vue, inspecteur, validateur, sauvegarde auto, moteur)

// ---------------------------------------------------------------- plateformes : index et liens des ennemis
// enemies[].on = index dans platforms : toute insertion / suppression / réordonnancement passe par ici
ED.remapPlatforms = map => {   // map[ancien] = nouveau ou -1 (supprimée)
  const r = room();
  if(!r.enemies) return 0;
  let lost = 0;
  r.enemies = r.enemies.filter(e => { const n = map[e.on]; if(n === undefined) return true; if(n < 0){ lost++; return false; } e.on = n; return true; });
  return lost;
};
// supprime des éléments (plusieurs listes), en renumérotant ; renvoie le nombre d'ennemis supprimés avec leur plateforme
ED.remove = refs => {
  const r = room();
  let lost = 0;
  const by = {};
  for(const ref of refs){
    if(ED.UNIQUES.includes(ref.l)){
      if(ref.l === 'start') continue;   // le départ ne se supprime pas
      if(ref.l === 'door') r.door = null; else delete r[ref.l];
      continue;
    }
    (by[ref.l] = by[ref.l] || new Set()).add(ref.i);
  }
  // les ennemis d'abord (leurs index ne dépendent de rien), puis les plateformes (qui renumérotent les ennemis)
  for(const l of Object.keys(by).sort((a, b) => (a === 'platforms') - (b === 'platforms'))){
    const gone = by[l];
    if(l === 'platforms'){
      const map = {}; let k = 0;
      r.platforms.forEach((_, i) => { map[i] = gone.has(i) ? -1 : k++; });
      r.platforms = r.platforms.filter((_, i) => !gone.has(i));
      lost += ED.remapPlatforms(map);
    } else r[l] = r[l].filter((_, i) => !gone.has(i));
  }
  ED.sel = [];
  return lost;
};
// déplace une plateforme dans la liste (ordre de dessin) : les ennemis suivent leur plateforme
ED.movePlatformIndex = (i, j) => {
  const r = room(), n = r.platforms.length;
  j = Math.max(0, Math.min(n - 1, j));
  if(i === j) return i;
  const order = r.platforms.map((_, k) => k);
  order.splice(j, 0, order.splice(i, 1)[0]);
  const map = {}; order.forEach((old, nw) => map[old] = nw);
  r.platforms = order.map(k => r.platforms[k]);
  ED.remapPlatforms(map);
  return j;
};

// la plateforme sous un point (pour poser / rattacher un ennemi) : fixe, pas fragile, pas une planche qui tombe
ED.platformAt = (x, y, ceil) => {
  const r = room();
  let best = -1, bd = 1e9;
  r.platforms.forEach((p, i) => {
    if(p.move || p.fall || p.crumble || p.p2crumble || p.bridge) return;
    const h = p.h || ED.S.platformH;
    if(x < p.x - 4 || x > p.x + p.w + 4) return;
    const d = ceil ? Math.abs(y - (p.y + h)) : Math.abs(y - p.y);
    const inside = y >= p.y - 2 && y <= p.y + h + 2;
    const dd = inside ? 0 : d;
    if(dd < 40 && dd < bd){ bd = dd; best = i; }
  });
  return best;
};

// ---------------------------------------------------------------- documents
ED.slug = s => String(s || 'salle').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/œ/g, 'oe').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'salle';
ED.newDoc = (chapter, name, fileName, n) => ({
  $schema:'../schema_v1.json', version:1, id:chapter + '-' + n, chapter,
  room:{name, start:{x:40, y:312}, platforms:[{x:0, y:340, w:640, h:20, solid:true}], door:{x:580, y:300}},
});
ED.chapterIds = () => ED.levels ? ED.levels.index.chapters.map(c => c.id) : [];
ED.chapterHead = id => ED.levels && ED.levels.chapters[id] ? ED.levels.chapters[id].chapter.chapter : null;
