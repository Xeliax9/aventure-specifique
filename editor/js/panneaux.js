// Panneaux : palette (à gauche), inspecteur (à droite), console du validateur (en bas), petites fenêtres.
// La palette et les listes de l'inspecteur viennent du moteur (describe : types d'objets, personnages, décors, modes de
// boss) et du schéma levels/schema_v1.json (champs, descriptions) ; les modèles de boss et de lave sont repris des salles.
'use strict';
(function(){
const $ = id => document.getElementById(id);
const el = (tag, attrs = {}, ...kids) => {
  const e = document.createElement(tag);
  for(const [k, v] of Object.entries(attrs)){ if(k === 'class') e.className = v; else if(k.startsWith('on')) e.addEventListener(k.slice(2), v); else if(v !== undefined && v !== null && v !== false) e.setAttribute(k, v === true ? '' : v); }
  for(const k of kids.flat()) if(k !== null && k !== undefined) e.append(k.nodeType ? k : document.createTextNode(k));
  return e;
};
ED.el = el;

// ================================================================ palette
// un modèle tiré d'une vraie salle (premier élément qui correspond), sinon une valeur par défaut
function fromLevels(pick, fallback){
  if(!ED.levels) return fallback;
  for(const c of Object.values(ED.levels.chapters)) for(const d of Object.values(c.rooms)){ const v = pick(d.room); if(v){ const o = ED.clone(v); delete o.note; return o; } }
  return fallback;
}
function paletteCats(){
  const C = ED.cat, S = ED.S;
  const P = (label, o, extra = {}) => Object.assign({label, l:'platforms', o, rect:true}, extra);
  const lava = fromLevels(r => r.lava, {start:600, speed:0.6, min:200, delay:120});
  const cats = [
    ['Terrain et blocs', [
      P('Plateforme', {w:80}), P('Bloc plein', {w:80, h:40, solid:true}), P('Bloc glissant (sans accroche)', {w:40, h:120, solid:true, slick:true}),
      P('Pilier pendu', {w:24, h:160, solid:true, hang:true}), P('Glace', {w:100, ice:true}),
      P('Fragile', {w:80, crumble:true}), P('Fragile en phase 2 (boss)', {w:80, p2crumble:true}),
      P('Mobile horizontale', {w:80, move:{axis:'x', min:0, max:120, speed:1}}), P('Mobile verticale', {w:80, move:{axis:'y', min:0, max:100, speed:1}}),
      P('Planche qui tombe', {w:60, fall:true}), P('Planche qui revient', {w:60, fall:true, again:true}),
      P('Planche-parachute', {w:60, fall:true, lift:true}), P('Planche libre (suit la gravité)', {w:60, fall:true, free:true}),
      {label:'Mur', l:'walls', o:{w:30, h:120}, rect:true}, {label:'Vitre (cassée par le dash)', l:'walls', o:{w:30, h:120, glass:true}, rect:true},
      {label:'Porte en bois (tirs)', l:'walls', o:{w:24, h:80, hp:3}, rect:true}, {label:'Cadenas (super tir)', l:'walls', o:{w:24, h:80, hp:1, lock:true}, rect:true},
      {label:'Mur de glace', l:'walls', o:{w:30, h:120, ice:true}, rect:true},
      {label:'Piques au sol', l:'spikes', o:{w:60}, rect:true}, {label:'Piques au plafond', l:'spikes', o:{w:60, down:true}, rect:true},
      {label:'Piques côté gauche', l:'spikes', o:{h:60, side:'left'}, rect:true}, {label:'Piques côté droit', l:'spikes', o:{h:60, side:'right'}, rect:true},
      {label:'Ressort', l:'springs', o:{}},
    ]],
    ['Joueur et fin', [
      {label:'Départ de XELIAX', l:'start', o:{}}, {label:'Porte de sortie', l:'door', o:{}}, {label:'Porte au plafond', l:'door', o:{ceil:true}},
      {label:'Drapeau', l:'checkpoints', o:{}}, {label:'Drapeau au plafond', l:'checkpoints', o:{ceil:true}},
      {label:'Ficelle (salle finale)', l:'keySpot', o:{}}, {label:'Lave montante (fuite)', l:'lava', o:lava},
    ]],
    ['Ennemis', [
      {label:'Marcheur', l:'enemies', o:{on:0, from:0, to:120, speed:1.2}}, {label:'Marcheur sous la plateforme', l:'enemies', o:{on:0, from:0, to:120, speed:1.2, ceil:true}},
      {label:'Hérisson', l:'enemies', o:{on:0, from:0, to:120, speed:1, spiky:true}},
      {label:'Chauve-souris', l:'bats', o:{ax:80, ay:30, speed:0.04}},
      ...['left', 'right', 'down', 'aim'].map(dir => ({label:'Tourelle ' + {left:'(gauche)', right:'(droite)', down:'(bas)', aim:'(vise)'}[dir], l:'turrets', o:{dir, rate:120}})),
    ]],
    ['Boss', (C ? C.bossModes : []).map(mode => ({label:'Boss « ' + mode + ' »', l:'boss', mode,
      o:fromLevels(r => r.boss && r.boss.mode === mode && r.boss, {mode, name:'Boss', hp:5, w:48, h:40})}))],
    ['Pièges et mécaniques', [
      {label:'Orbe rose (inverse la gravité)', l:'flips', o:{}},
      {label:'Rideau qui inverse', l:'flips', o:{w:26, h:120}, rect:true}, {label:'Rideau : gravité normale', l:'flips', o:{w:26, h:120, set:1}, rect:true},
      {label:'Rideau : tête en bas', l:'flips', o:{w:26, h:120, set:-1}, rect:true},
      {label:'Bassin de lave', l:'spikes', o:{w:80, h:40, lava:true}, rect:true},
    ]],
    // v64 : les mécanismes (05g_mecanismes.js). Les modèles « paire » posent deux éléments d'un coup avec un nom nouveau ;
    // une dalle ou une cible seule rejoint le dernier lien de la salle, une herse ou un pont seul en prend un nouveau.
    ['Mécanismes', [
      {label:'Contrepoids (paire)', ic:'pulley', l:'platforms', multi:'pulley', o:{w:60, drop:90}},
      {label:'Herse + dalle', ic:'herse', l:'walls', multi:'herse', o:{w:20, h:100}},
      {label:'Pont-levis + cible', ic:'bridge', l:'platforms', multi:'bridge', o:{w:100}},
      {label:'Herse seule', ic:'herse', l:'walls', o:{w:20, h:100, herse:'?'}, rect:true, fill:o => { o.herse = ED.freeLink(); }},
      {label:'Pont-levis seul', ic:'bridge', l:'platforms', o:{w:100, bridge:'left', link:'?'}, rect:true, fill:o => { o.link = ED.freeLink(); }},
      {label:'Dalle-bouton', ic:'plate', l:'plates', o:{w:40, link:'?'}, fill:o => { o.link = ED.lastLink(); }},
      {label:'Dalle-bouton minutée (4 s)', ic:'plate', l:'plates', o:{w:40, link:'?', time:240}, fill:o => { o.link = ED.lastLink(); }},
      {label:'Dalle-bouton au plafond', ic:'plate', l:'plates', o:{w:40, link:'?', ceil:true}, fill:o => { o.link = ED.lastLink(); }},
      {label:'Cible (à tirer)', ic:'target', l:'targets', o:{link:'?'}, fill:o => { o.link = ED.lastLink(); }},
      {label:'Cible minutée (5 s)', ic:'target', l:'targets', o:{link:'?', time:300}, fill:o => { o.link = ED.lastLink(); }},
      {label:'Mâchicoulis (coulée de lave)', ic:'pour', l:'pours', o:{w:26, h:200, period:180, on:70}},
    ]],
    ['Décor et objets', [
      {label:'Panneau', l:'signs', o:{text:'Texte du panneau'}}, {label:'Panneau au plafond', l:'signs', o:{text:'Texte du panneau', ceil:true}},
      ...(C ? Object.entries(C.npcs).map(([who, n]) => ({label:n.name + ' (' + who + ')', l:'npcs', o:{who}})) : []),
      ...(C ? C.powerTypes : []).map(type => ({label:({life:'Cœur', gem:'Gemme', doubleJump:'Double saut', shoot:'Tir', wall:'Saut de mur', dash:'Dash'}[type] || type), l:'powerUps', o:{type}})),
      {label:'Pièce', l:'coins', o:{}},
    ]],
  ];
  void S;
  return cats;
}
// petite icône dessinée (pas d'emoji) : la forme et la couleur de l'élément
function icon(it){
  const c = el('canvas', {width:56, height:36}), g = c.getContext('2d'), o = it.o, C = ED.cat;
  g.scale(2, 2);
  const th = C && C.themes.hills;
  const plat = th ? th.body[0] : '#d6965a', top = th ? th.top : '#7edc5c';
  g.lineWidth = 1;
  const fill = (col, x, y, w, h) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  // v64 : mécanismes (même dessin que le moteur, en tout petit)
  const ring = (x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  switch(it.ic){
    case 'pulley':
      g.strokeStyle = '#d2a66a'; g.beginPath(); g.moveTo(7, 12); g.lineTo(7, 3); g.lineTo(21, 3); g.lineTo(21, 8); g.stroke();
      ring(7, 3, 2.4, '#4a4d6a'); ring(21, 3, 2.4, '#4a4d6a');
      fill(plat, 2, 12, 10, 3); fill(top, 2, 12, 10, 1); fill(plat, 16, 8, 10, 3); fill(top, 16, 8, 10, 1);
      return c;
    case 'herse':
      fill('#6b5a8a', 6, 0, 16, 3);
      g.strokeStyle = '#7d819e'; g.lineWidth = 1.4; g.beginPath(); for(let x = 9; x < 21; x += 4){ g.moveTo(x, 3); g.lineTo(x, 16); } g.stroke();
      fill('#3b3e58', 7, 8, 14, 1.5); fill('#3b3e58', 7, 14, 14, 2);
      if(it.multi){ fill('#a19cc0', 0, 15, 6, 2); fill('#ffd54a', 1, 15, 4, 0.8); }
      return c;
    case 'bridge':
      fill('#4a3a5e', 4, 3, 3, 14);
      g.save(); g.translate(7, 14); g.rotate(-0.35); fill('#b0743a', 0, 0, 16, 3); g.restore();
      g.strokeStyle = '#8d91ad'; g.setLineDash([1.5, 1.5]); g.beginPath(); g.moveTo(5.5, 4); g.lineTo(21, 8.5); g.stroke(); g.setLineDash([]);
      if(it.multi){ ring(25, 5, 3, '#f3e6c8'); ring(25, 5, 2, '#ffd54a'); ring(25, 5, 0.9, '#c0392b'); }
      return c;
    case 'plate':
      fill('#3b3e58', 4, o.ceil ? 2 : 13, 20, 1.5);
      fill('#a19cc0', 6, o.ceil ? 3.5 : 10, 16, 3); fill('#ffd54a', 8, o.ceil ? 5 : 10.6, 12, 0.9);
      g.save(); g.translate(14, o.ceil ? 11 : 5); g.rotate(Math.PI / 4); fill('#ffd54a', -1.6, -1.6, 3.2, 3.2); g.restore();
      if(o.time){ g.strokeStyle = '#f3ead6'; g.beginPath(); g.arc(23, 4, 2.6, -1.57, 3); g.stroke(); }
      return c;
    case 'target':
      ring(14, 9, 6.5, '#3a1f0e'); ring(14, 9, 6, '#f3e6c8'); ring(14, 9, 4.3, '#ffd54a'); ring(14, 9, 2.7, '#f3e6c8'); ring(14, 9, 1.3, '#c0392b');
      if(o.time){ g.strokeStyle = '#f3ead6'; g.beginPath(); g.arc(23, 4, 2.6, -1.57, 3); g.stroke(); }
      return c;
    case 'pour':
      fill('#5a4a6e', 8, 1, 12, 4); fill('#ffb347', 10, 4, 8, 1);
      fill('#d9441e', 11, 5, 6, 11); fill('#ffe08a', 13, 5, 2, 11); fill('#3b3e58', 4, 16, 20, 2);
      return c;
  }
  switch(it.l){
    case 'platforms':
      if(o.solid){ fill(o.slick ? '#8a93b8' : '#a5663a', o.hang ? 11 : 6, 2, o.hang ? 6 : 16, 14); if(!o.slick && !o.hang) fill(top, 6, 2, 16, 3); }
      else { fill(o.ice ? '#bfeaff' : o.crumble || o.p2crumble ? '#c99a62' : plat, 3, 8, 22, 5); fill(o.ice ? '#e9f8ff' : top, 3, 8, 22, 2); }
      if(o.crumble || o.p2crumble){ g.strokeStyle = '#2a1a06'; g.beginPath(); g.moveTo(11, 8); g.lineTo(13, 13); g.moveTo(17, 8); g.lineTo(15, 13); g.stroke(); }
      if(o.move){ g.strokeStyle = '#f6c86a'; g.beginPath(); if(o.move.axis === 'x'){ g.moveTo(2, 4); g.lineTo(26, 4); } else { g.moveTo(26, 1); g.lineTo(26, 17); } g.stroke(); }
      if(o.fall){ g.fillStyle = '#f3ead6'; g.beginPath(); g.moveTo(14, 18); g.lineTo(10, 14); g.lineTo(18, 14); g.fill(); }
      break;
    case 'walls': fill(o.glass ? '#9fe8ff' : o.hp ? '#8a5424' : o.ice ? '#d8f3ff' : '#6b5a8a', 10, 1, 8, 16); if(o.lock){ fill('#ffd54a', 11, 7, 6, 5); } break;
    case 'spikes':
      g.fillStyle = o.lava ? '#ff6a3c' : '#d9dbe8';
      if(o.lava){ g.fillRect(3, 9, 22, 8); fill('#ffd54a', 3, 9, 22, 2); break; }
      g.beginPath();
      if(o.side){ for(let k = 0; k < 4; k++){ const y = 2 + k * 4, x = o.side === 'left' ? 16 : 12; g.moveTo(x, y); g.lineTo(o.side === 'left' ? 8 : 20, y + 2); g.lineTo(x, y + 4); } }
      else for(let k = 0; k < 5; k++){ const x = 4 + k * 4; if(o.down){ g.moveTo(x, 4); g.lineTo(x + 2, 11); g.lineTo(x + 4, 4); } else { g.moveTo(x, 14); g.lineTo(x + 2, 7); g.lineTo(x + 4, 14); } }
      g.fill(); break;
    case 'springs': fill('#3a3d58', 8, 14, 12, 2); g.strokeStyle = '#ffd54a'; g.beginPath(); g.moveTo(10, 13); g.lineTo(18, 11); g.lineTo(10, 9); g.lineTo(18, 7); g.stroke(); fill('#ff7ae0', 8, 4, 12, 3); break;
    case 'start': g.fillStyle = '#3b0cad'; g.beginPath(); g.ellipse(14, 10, 8, 5, 0, 0, 7); g.fill(); fill('#fff', 10, 4, 3, 4); fill('#fff', 15, 4, 3, 4); break;
    case 'door': fill('#b9a88f', 9, o.ceil ? 1 : 3, 10, 14); fill('#3a2616', 11, o.ceil ? 1 : 5, 6, 12); break;
    case 'checkpoints': fill('#efeaff', 12, 2, 2, 14); fill('#d0566f', 14, o.ceil ? 10 : 3, 8, 5); break;
    case 'keySpot': fill('#d99a4e', 4, 8, 20, 4); break;
    case 'lava': fill('#ff6a3c', 2, 9, 24, 8); g.strokeStyle = '#ffd54a'; g.setLineDash([3, 2]); g.beginPath(); g.moveTo(2, 8); g.lineTo(26, 8); g.stroke(); break;
    case 'enemies': g.fillStyle = o.spiky ? '#8a6a4a' : '#7a5ab0'; g.beginPath(); g.ellipse(14, o.ceil ? 7 : 11, 7, 5, 0, 0, 7); g.fill(); if(o.spiky){ g.strokeStyle = '#3a2616'; g.beginPath(); for(let k = 0; k < 5; k++){ g.moveTo(9 + k * 2.5, 8); g.lineTo(9 + k * 2.5, 4); } g.stroke(); } fill(plat, 3, o.ceil ? 1 : 16, 22, 2); break;
    case 'bats': g.fillStyle = '#6b44a8'; g.beginPath(); g.moveTo(14, 9); g.lineTo(4, 5); g.lineTo(8, 12); g.lineTo(14, 11); g.lineTo(20, 12); g.lineTo(24, 5); g.fill(); break;
    case 'turrets': fill('#6c7090', 9, 5, 10, 10); g.strokeStyle = '#e8553d'; g.lineWidth = 2; g.beginPath(); g.moveTo(14, 10); const d = {left:[-8, 0], right:[8, 0], down:[0, 8]}[o.dir] || [6, -6]; g.lineTo(14 + d[0], 10 + d[1]); g.stroke(); break;
    case 'boss': g.fillStyle = '#ff7ae0'; g.beginPath(); g.ellipse(14, 10, 9, 7, 0, 0, 7); g.fill(); fill('#14102a', 10, 7, 2, 3); fill('#14102a', 16, 7, 2, 3); break;
    case 'flips':
      if(o.w){ fill(o.set === 1 ? 'rgba(125,211,252,0.7)' : o.set === -1 ? 'rgba(255,122,224,0.8)' : 'rgba(255,170,240,0.6)', 10, 1, 8, 16); }
      else { g.fillStyle = '#ff7ae0'; g.beginPath(); g.arc(14, 9, 6, 0, 7); g.fill(); }
      break;
    case 'signs': fill('#7a4f2a', 13, o.ceil ? 2 : 9, 2, 7); fill('#e0a764', 7, o.ceil ? 8 : 2, 14, 8); break;
    case 'npcs': g.fillStyle = (C && C.npcs[o.who] && '#f3dfc0') || '#f3dfc0'; g.beginPath(); g.ellipse(14, 10, 6, 7, 0, 0, 7); g.fill(); break;
    case 'powerUps': g.fillStyle = (C && C.powerColors[o.type]) || '#fff'; g.beginPath(); g.arc(14, 9, 6, 0, 7); g.fill(); break;
    case 'coins': g.fillStyle = '#ffd54a'; g.beginPath(); g.arc(14, 9, 5, 0, 7); g.fill(); g.strokeStyle = '#a86a1f'; g.stroke(); break;
  }
  return c;
}
ED.buildPalette = () => {
  const box = $('cats'); box.textContent = '';
  ED.palette = [];
  for(const [name, items] of paletteCats()){
    const list = el('div', {class:'items'});
    for(const it of items){
      ED.palette.push(it);
      const b = el('button', {class:'item', title:it.label + (it.rect ? ' — glisser pour tracer' : ' — cliquer pour poser')}, icon(it), el('span', {}, it.label));
      b.addEventListener('click', () => { ED.setTpl(it); });
      it.btn = b;
      list.append(b);
    }
    const cat = el('div', {class:'cat'}, el('h3', {onclick:() => cat.classList.toggle('ferme')}, name), list);
    box.append(cat);
  }
};
ED.setTpl = it => {
  ED.tpl = it;
  for(const p of ED.palette || []) p.btn && p.btn.classList.toggle('actif', p === it);
  ED.setTool('place');
};
$('filtre').addEventListener('input', e => {
  const q = e.target.value.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  for(const p of ED.palette || []) p.btn.style.display = !q || p.label.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').includes(q) ? '' : 'none';
});
ED.setTool = t => {
  ED.tool = t;
  document.querySelectorAll('[data-outil]').forEach(b => b.classList.toggle('actif', b.dataset.outil === t));
  const cv = $('calque'); cv.classList.remove('place', 'erase', 'pick'); if(t !== 'select') cv.classList.add(t);
  ED.vue.redraw();
};
document.querySelectorAll('[data-outil]').forEach(b => b.addEventListener('click', () => ED.setTool(b.dataset.outil)));

// ================================================================ inspecteur
const schemaDef = name => ED.cat && ED.cat.schema ? ED.cat.schema.$defs[name] : null;
const resolve = p => { if(p && p.$ref){ const d = schemaDef(p.$ref.split('/').pop()); return Object.assign({}, d, p, {$ref:undefined}); } return p || {}; };
const isNum = p => p.type === 'number' || p.type === 'integer';
// liste des valeurs permises : celles du moteur quand il les connaît
function enumOf(def, key, p){
  const C = ED.cat;
  if(C){
    if(def === 'npc' && key === 'who') return Object.keys(C.npcs);
    if(def === 'powerUp' && key === 'type') return C.powerTypes;
    if(def === 'boss' && key === 'mode') return C.bossModes;
    if(key === 'deco') return Object.keys(C.themes);
  }
  return p.enum || null;
}
// noms français des champs (le nom du moteur reste affiché en petit ; la description du schéma est dans l'infobulle)
const FR = {x:'x', y:'y', w:'largeur', h:'hauteur', solid:'Bloc plein', slick:'Glissant', ice:'Glace', hang:'Pendu (dessin)', crumble:'Fragile',
  back:'Retour (images)', p2crumble:'Fragile en phase 2', fall:'Tombe', again:'Revient', lift:'Parachute', free:'Libre', opt:'Optionnelle',
  hp:'PV', hp2:'PV phase 2', hp3:'PV phase 3', lock:'Cadenas', glass:'Vitre', set:'Force la gravité', down:'Au plafond', side:'Côté', lava:'Lave',
  dir:'Direction', rate:'Cadence (images)', from:'Début de course', to:'Fin de course', speed:'Vitesse', ceil:'Au plafond', spiky:'Hérisson',
  ax:'Amplitude x', ay:'Amplitude y', text:'Texte', type:'Type', who:'Personnage', gives:'Donne', mode:'Mode', name:'Nom', fem:'Au féminin',
  minX:'Arène min x', maxX:'Arène max x', minY:'Arène min y', maxY:'Arène max y', label:'Sous-titre', width:'Largeur', height:'Hauteur',
  deco:'Décor', sky:'Ciel', tint:'Teinte', startG:'Gravité au départ', armed:'Tir donné', shootUp:'Tirs vers le haut', finale:'Salle finale',
  gold:'Ficelle dorée', giftAll:'Tous les pouvoirs', ending2:'Fin de saison 2', noDJ:'Sans double saut', djSteal:'Vol du double saut',
  glueDJ:'Double saut englué', needsBoss:'Porte après le boss', needsKey:'Porte à clé', bossReward:'Pouvoir du boss', barrierY:'Barrière (y)',
  start:'Départ (y)', min:'Min', max:'Max', delay:'Attente (images)', surge:'Poussée', surgeT:'Durée poussée', axis:'Axe', x0:'x début', x1:'x fin'};
const labelOf = (key, label) => { const fr = FR[key]; return fr && fr !== key ? [fr + ' ', el('code', {}, label || key)] : [label || key]; };
// un champ de formulaire lié à obj[key] ; chaque changement = une entrée d'historique
function field(def, obj, key, p, getObj, label){
  p = resolve(p);
  const title = p.description || '';
  const lab = labelOf(key, label);
  const set = v => ED.mutate(() => {
    const o = getObj();
    if(v === undefined) delete o[key]; else o[key] = v;
  });
  const en = enumOf(def, key, p);
  if(p.const === true){
    const cb = el('input', {type:'checkbox'}); cb.checked = obj[key] === true;
    cb.addEventListener('change', () => set(cb.checked ? true : undefined));
    return el('div', {class:'champ coche', title}, el('label', {}, cb, ...lab));
  }
  let input;
  if(en){
    input = el('select', {});
    input.append(el('option', {value:''}, '—'));
    for(const v of en) input.append(el('option', {value:JSON.stringify(v)}, String(v) + (def === 'npc' && ED.cat && ED.cat.npcs[v] ? ' · ' + ED.cat.npcs[v].name : '')));
    input.value = key in obj ? JSON.stringify(obj[key]) : '';
    if(key in obj && input.value !== JSON.stringify(obj[key])){ input.append(el('option', {value:JSON.stringify(obj[key])}, String(obj[key]) + ' (inconnu)')); input.value = JSON.stringify(obj[key]); }
    input.addEventListener('change', () => set(input.value === '' ? undefined : JSON.parse(input.value)));
  } else if(isNum(p)){
    input = el('input', {type:'number', step:p.type === 'integer' ? 1 : 'any'});
    input.value = key in obj ? obj[key] : '';
    input.addEventListener('change', () => { const t = input.value.trim(); set(t === '' ? undefined : (p.type === 'integer' ? Math.round(+t) : +t)); });
  } else if(p.type === 'string'){
    const long = key === 'text' || key === 'note';
    input = el(long ? 'textarea' : 'input', long ? {rows:2} : {type:'text'});
    input.value = key in obj ? obj[key] : '';
    input.addEventListener('change', () => set(input.value === '' ? undefined : input.value));
  } else if(p.type === 'array'){
    input = el('input', {type:'text', placeholder:'#rrggbb, #rrggbb'});
    input.value = Array.isArray(obj[key]) ? obj[key].join(', ') : '';
    input.addEventListener('change', () => { const a = input.value.split(',').map(s => s.trim()).filter(Boolean); set(a.length ? a : undefined); });
  } else return null;
  input.title = title;
  return el('div', {class:'champ', title}, el('label', {}, ...lab), input);
}
// un sous-objet facultatif (move d'une plateforme, lave, sol brûlant) : une case pour l'ajouter ou l'enlever
function subObject(def, getParent, key, p, defaults, label){
  p = resolve(p);
  const parent = getParent(), on = !!parent[key];
  const wrap = el('div', {});
  const cb = el('input', {type:'checkbox'}); cb.checked = on;
  cb.addEventListener('change', () => ED.mutate(() => { const o = getParent(); if(cb.checked){ if(def === 'room') ED.setRoomKey(key, defaults(o)); else o[key] = defaults(o); } else delete o[key]; }));
  wrap.append(el('div', {class:'champ coche', title:p.description || ''}, el('label', {}, cb, label || key)));
  if(on) for(const [k, q] of Object.entries(p.properties || {})){ const f = field(def + '.' + key, parent[key], k, q, () => getParent()[key]); if(f) wrap.append(f); }
  return wrap;
}

ED.inspect = () => {
  const box = $('insp'); box.textContent = '';
  if(!ED.doc) return;
  const r = room();
  if(ED.sel.length > 1){
    box.append(el('h2', {}, ED.sel.length + ' éléments'), el('div', {class:'sous'}, [...new Set(ED.sel.map(s => ED.nom(s).replace(/ #\d+$/, '')))].join(', ')));
    box.append(el('div', {class:'boutons'}, el('button', {onclick:() => ED.duplicate()}, 'Dupliquer (Ctrl+D)'), el('button', {onclick:() => ED.deleteSel()}, 'Supprimer (Suppr)')));
    return;
  }
  if(ED.sel.length === 1){
    const ref = ED.sel[0], o = ED.get(ref);
    if(!o){ ED.sel = []; return ED.inspect(); }
    box.append(el('h2', {}, ED.nom(ref)));
    const sub = el('div', {class:'sous'}, ref.i !== undefined ? ref.l + '[' + ref.i + ']' : ref.l);
    box.append(sub);
    const get = () => ED.get(ED.sel[0]);
    if(ref.l === 'coins'){
      // les pièces sont des [x, y] : on écrit dans le tableau
      for(const [k, j] of [['x', 0], ['y', 1]]){
        const inp = el('input', {type:'number', step:1}); inp.value = o[j];
        inp.addEventListener('change', () => ED.mutate(() => { get()[j] = Math.round(+inp.value || 0); }));
        box.append(el('div', {class:'champ'}, el('label', {}, k + ' (centre)'), inp));
      }
      box.append(el('p', {class:'aide'}, 'Le numéro d\'une pièce fait partie de l\'identifiant sauvegardé : ajouter les nouvelles à la fin.'));
    } else if(ref.l === 'lava'){
      const d = schemaDef('room').properties.lava;
      for(const [k, q] of Object.entries(resolve(d).properties || {})){ const f = field('lava', o, k, q, get); if(f) box.append(f); }
    } else {
      const def = ED.DEF[ref.l] || (ref.l === 'door' ? 'door' : null);
      let props;
      if(ref.l === 'door'){ props = schemaDef('room').properties.door.oneOf.find(x => x.type === 'object').properties; }
      else props = (schemaDef(def) || {}).properties || {};
      // valeurs d'abord, puis les cases à cocher sur deux colonnes, puis le trajet d'une plateforme mobile
      const coches = el('div', {class:'coches'});
      let move = null;
      for(const [k, q] of Object.entries(props)){
        if(k === 'note') continue;
        if(k === 'move'){ move = subObject('platform', get, 'move', q, p => ({axis:'x', min:p.x, max:p.x + 120, speed:1}), 'Mobile (move)'); continue; }
        if(ref.l === 'enemies' && k === 'on') continue;
        const f = field(def, o, k, q, get); if(f) (f.classList.contains('coche') ? coches : box).append(f);
      }
      if(coches.childNodes.length) box.append(coches);
      if(move) box.append(move);
      if(ref.l === 'enemies'){
        const p = r.platforms[o.on];
        box.append(el('h4', {}, 'Plateforme'));
        box.append(el('div', {class:'champ'}, el('label', {}, 'on'), el('span', {}, p ? '#' + o.on + ' · ' + ED.nom({l:'platforms', i:o.on}).replace(/ #\d+$/, '') + ' ' : '#' + o.on + ' : introuvable ',
          p ? el('button', {class:'lienBtn', onclick:() => { ED.sel = [{l:'platforms', i:o.on}]; ED.selChanged(); }}, 'voir') : null)));
        box.append(el('p', {class:'aide'}, 'Glisser l\'ennemi sur une autre plateforme le rattache ; le numéro suit tout seul les ajouts et suppressions de plateformes.'));
      }
      if(ref.l === 'platforms'){
        const on = (r.enemies || []).map((e, k) => e.on === ref.i ? k : -1).filter(k => k >= 0);
        box.append(el('h4', {}, 'Liste (ordre de dessin)'));
        box.append(el('div', {class:'boutons'},
          el('button', {title:'Dessinée plus tôt (Page préc.)', onclick:() => ED.reorder(-1)}, 'Monter'),
          el('button', {title:'Dessinée plus tard (Page suiv.)', onclick:() => ED.reorder(1)}, 'Descendre')));
        if(on.length) box.append(el('p', {class:'aide'}, 'Porte ' + on.map(k => 'l\'ennemi #' + k).join(', ') + '.'));
      }
      mechHelp(ref, o, box);
      if(ref.l === 'boss') box.append(el('p', {class:'aide'}, 'Modes connus du moteur : ' + (ED.cat ? ED.cat.bossModes.join(', ') : '?') + '. Arène : minX, maxX, minY, maxY.'));
    }
    // note de conception (gardée dans le fichier, ignorée par le jeu)
    if(ref.l !== 'coins' && ref.l !== 'lava'){
      const nt = el('textarea', {rows:2, placeholder:'Note de conception (ignorée par le jeu)'}); nt.value = o.note || '';
      nt.addEventListener('change', () => ED.mutate(() => { const x = get(); if(nt.value.trim()) x.note = nt.value; else delete x.note; }));
      box.append(el('h4', {}, 'Note'), nt);
    }
    const bt = el('div', {class:'boutons'});
    if(ref.l !== 'start') bt.append(el('button', {onclick:() => ED.deleteSel()}, 'Supprimer'));
    if(!ED.UNIQUES.includes(ref.l)) bt.append(el('button', {onclick:() => ED.duplicate()}, 'Dupliquer'));
    bt.append(el('button', {onclick:() => { const b = ED.box(ref); ED.vue.centerOn(b.x + b.w / 2, b.y + b.h / 2); }}, 'Centrer'));
    box.append(bt);
    return;
  }
  // rien de sélectionné : la salle
  box.append(el('h2', {}, 'Salle'));
  box.append(el('div', {class:'sous'}, (ED.file ? 'levels/' + ED.file.chapter + '/' + ED.file.name + '.json' : 'fichier non enregistré dans levels/') + ' · id ' + (ED.doc.id || '?')));
  const get = () => room();
  const rp = (schemaDef('room') || {}).properties || {};
  const skip = new Set(['notes', 'platforms', 'walls', 'flips', 'springs', 'spikes', 'phase2Spikes', 'turrets', 'enemies', 'bats', 'signs', 'powerUps', 'checkpoints', 'npcs', 'coins', 'start', 'door', 'boss', 'keySpot', 'lava', 'keyAt', 'launchTo', 'hotFloor']);
  const main = ['name', 'label', 'width', 'height', 'deco', 'sky', 'tint'];
  for(const k of main) if(rp[k]){ const f = fieldRoom(k, rp[k], get); if(f) box.append(f); }
  const ch = ED.file && ED.chapterHead(ED.file.chapter);
  if(ch) box.append(el('p', {class:'aide'}, 'Chapitre « ' + ch.name + ' » : décor ' + (ch.deco || 'hills') + (ch.grants ? ', pouvoirs donnés : ' + (Object.keys(ch.grants).filter(k => ch.grants[k]).join(', ') || 'aucun') : '') + '.'));
  box.append(el('h4', {}, 'Règles de la salle'));
  const coches = el('div', {class:'coches'});
  for(const [k, q] of Object.entries(rp)) if(!skip.has(k) && !main.includes(k)){ const f = fieldRoom(k, q, get); if(f) (f.classList.contains('coche') ? coches : box).append(f); }
  box.append(coches);
  // lave montante : un sous-objet de la salle
  box.append(subObject('room', get, 'lava', rp.lava, () => ({start:(room().height || ED.H) + 40, speed:0.6, min:0, delay:120}), 'Lave montante (lava)'));
  box.append(el('h4', {}, 'Notes de conception'));
  const nt = el('textarea', {rows:4, placeholder:'Une note par ligne (ignorées par le jeu)'}); nt.value = (r.notes || []).join('\n');
  nt.addEventListener('change', () => ED.mutate(() => { const a = nt.value.split('\n').map(s => s.trim()).filter(Boolean); if(a.length) ED.setRoomKey('notes', a); else delete room().notes; }));
  box.append(nt);
  box.append(el('h4', {}, 'Taille de la salle'));
  box.append(el('p', {class:'aide'}, RW() + ' × ' + RH() + ' px (l’écran du jeu fait ' + ED.W + ' × ' + ED.H + '). Ajouter de la place :'));
  const pas = 200, grow = (dx0, dx1, dy0, dy1) => ED.mutate(() => {
    const r = room(), w = RW() + dx0 + dx1, h = RH() + dy0 + dy1;
    if(w < ED.W || h < ED.H){ ED.toast('Une salle ne peut pas être plus petite que l’écran (' + ED.W + ' × ' + ED.H + ').'); return; }
    if(dx0 || dy0) shiftRoom(r, dx0, dy0);
    if(w === ED.W && r.width == null) {} else ED.setRoomKey('width', w);
    if(h !== ED.H || r.height != null) ED.setRoomKey('height', h);
  }, 'taille');
  box.append(el('div', {class:'boutons'},
    el('button', {onclick:() => grow(0, pas, 0, 0)}, '+' + pas + ' à droite'),
    el('button', {onclick:() => grow(pas, 0, 0, 0)}, '+' + pas + ' à gauche')));
  box.append(el('div', {class:'boutons'},
    el('button', {onclick:() => grow(0, 0, 0, pas)}, '+' + pas + ' en bas'),
    el('button', {onclick:() => grow(0, 0, pas, 0)}, '+' + pas + ' en haut')));
  box.append(el('div', {class:'boutons'},
    el('button', {onclick:() => grow(0, -pas, 0, 0)}, '−' + pas + ' à droite'),
    el('button', {onclick:() => grow(0, 0, 0, -pas)}, '−' + pas + ' en bas')));
  box.append(el('div', {class:'boutons'}, el('button', {onclick:() => ED.vue.fit()}, 'Voir toute la salle (Origine)')));
};
// v64 : ce qu'un mécanisme ouvre ou ce qui l'ouvre (même lien), l'autre plateforme d'un contrepoids
function mechHelp(ref, o, box){
  const voir = r => el('button', {class:'lienBtn', onclick:() => { ED.sel = [r]; ED.selChanged(); const b = ED.box(r); if(b) ED.vue.centerOn(b.x + b.w / 2, b.y + b.h / 2); }}, ED.nom(r));
  const link = ED.linkOf(ref);
  if(link || ['plates', 'targets'].includes(ref.l) || (ref.l === 'walls' && o.herse !== undefined) || (ref.l === 'platforms' && o.bridge)){
    const L = (link && ED.links()[link]) || {sw:[], rc:[]};
    const sw = ['plates', 'targets'].includes(ref.l);
    const others = sw ? L.rc : L.sw;
    box.append(el('h4', {}, 'Lien' + (link ? ' « ' + link + ' »' : '')));
    if(!link) box.append(el('p', {class:'aide'}, 'Sans lien : rien ne le relie. Écris un nom (a, b…) dans « link »' + (ref.l === 'walls' ? ' / « herse »' : '') + '.'));
    else if(!others.length) box.append(el('p', {class:'aide'}, sw ? 'N\'ouvre encore rien : donne le même nom à une herse (« herse ») ou à un pont-levis (« link »).'
      : 'Aucun interrupteur : pose une dalle-bouton ou une cible avec le lien « ' + link + ' », sinon il reste fermé.'));
    else box.append(el('div', {class:'boutons'}, el('span', {class:'aide'}, sw ? 'Ouvre : ' : 'Ouvert par : '), ...others.map(voir)));
    if(sw) box.append(el('p', {class:'aide'}, 'time = images d\'ouverture (60 = 1 s) ; vide = ouvert pour toujours.' + (ref.l === 'plates' ? ' Une dalle tenue garde ouvert.' : '')));
  }
  if(ref.l === 'platforms' && o.pulley){
    const mates = (room().platforms || []).map((p, i) => p.pulley === o.pulley && i !== ref.i ? {l:'platforms', i} : null).filter(Boolean);
    box.append(el('h4', {}, 'Contrepoids « ' + o.pulley + ' »'));
    if(mates.length === 1) box.append(el('div', {class:'boutons'}, el('span', {class:'aide'}, 'L\'autre plateforme : '), voir(mates[0])));
    else box.append(el('p', {class:'aide'}, mates.length ? 'Il y a ' + (mates.length + 1) + ' plateformes « ' + o.pulley + ' » : il en faut exactement deux.' : 'Seule : il faut une deuxième plateforme avec le même nom (« pulley »).'));
    box.append(el('p', {class:'aide'}, 'drop = course en px (90 par défaut) ; top = hauteur des poulies.'));
  }
  if(ref.l === 'pours') box.append(el('p', {class:'aide'}, 'Cycle de ' + (o.period || 180) + ' images : alerte 50 images (le bec rougeoie), coulée ' + (o.on || 70) + ' images. phase décale le cycle (pour faire une vague).'));
}
// décale tout le contenu d'une salle (agrandir à gauche / en haut). Les ennemis (from/to relatifs à leur plateforme)
// ne bougent pas ; les bornes des plateformes mobiles suivent leur axe ; la lave suit la hauteur.
function shiftRoom(r, dx, dy){
  const pt = o => { if(o && typeof o === 'object'){ if(typeof o.x === 'number') o.x += dx; if(typeof o.y === 'number') o.y += dy; } };
  for(const [k, v] of Object.entries(r)){
    if(k === 'enemies' || k === 'notes') continue;
    if(k === 'coins' && Array.isArray(v)){ for(const c of v){ c[0] += dx; c[1] += dy; } continue; }
    if(k === 'lava' && v){ if(typeof v.start === 'number') v.start += dy; if(typeof v.min === 'number' && v.min) v.min += dy; continue; }
    if(Array.isArray(v)) for(const o of v){
      pt(o);
      if(o && typeof o.top === 'number') o.top += dy;   // poulies d'un contrepoids
      if(o && o.move){ const a = o.move.axis === 'y' ? dy : dx; if(typeof o.move.min === 'number') o.move.min += a; if(typeof o.move.max === 'number') o.move.max += a; }
    }
    else if(v && typeof v === 'object'){
      pt(v);
      for(const kk of ['minX', 'maxX']) if(typeof v[kk] === 'number') v[kk] += dx;
      for(const kk of ['minY', 'maxY']) if(typeof v[kk] === 'number') v[kk] += dy;
    }
  }
}
// champ de la salle : une clé nouvelle se range à sa place (ED.setRoomKey)
function fieldRoom(k, q, get){
  const f = field('room', room(), k, q, () => new Proxy(room(), {set(t, key, v){ ED.setRoomKey(key, v); return true; }, deleteProperty(t, key){ delete room()[key]; return true; }}));
  if(f && k === 'deco'){ const s = f.querySelector('select'); if(s) s.options[0].textContent = '— (celui du chapitre)'; }
  return f;
}

// ================================================================ console du validateur
ED.showAlerts = list => {
  const ol = $('alertes'); ol.textContent = '';
  const n = {error:0, warn:0, info:0};
  for(const a of list) n[a.lvl]++;
  const bv = $('bValid');
  bv.querySelector('.err').textContent = n.error; bv.querySelector('.warn').textContent = n.warn;
  bv.classList.toggle('zero', !n.error);
  bv.title = n.error + ' erreur(s), ' + n.warn + ' avertissement(s), ' + n.info + ' remarque(s) : cliquer pour voir la liste';
  $('resume').textContent = !list.length ? 'Rien à signaler.' : n.error + ' erreur' + (n.error > 1 ? 's' : '') + ', ' + n.warn + ' avertissement' + (n.warn > 1 ? 's' : '') + (n.info ? ', ' + n.info + ' remarque' + (n.info > 1 ? 's' : '') : '');
  const order = {error:0, warn:1, info:2, ok:3};
  [...list].sort((a, b) => order[a.lvl] - order[b.lvl]).forEach(a => {
    const li = el('li', {class:a.lvl, title:'Cliquer pour voir l\'élément'}, el('span', {class:'niv'}, {error:'✖', warn:'▲', info:'i', ok:'✔'}[a.lvl]), el('span', {}, a.msg), a.ref ? el('span', {class:'ou'}, a.ref.l + (a.ref.i !== undefined ? '[' + a.ref.i + ']' : '')) : null);
    li.addEventListener('click', () => ED.goAlert(a));
    ol.append(li);
  });
  if(ED.routeMsg){ const a = ED.routeMsg; const li = el('li', {class:a.lvl}, el('span', {class:'niv'}, {error:'✖', warn:'▲', info:'i', ok:'✔'}[a.lvl]), el('span', {}, a.msg)); ol.prepend(li); }
};
ED.goAlert = a => {
  if(a.ref && ED.get(a.ref)){ ED.sel = [a.ref]; ED.selChanged(); const b = ED.box(a.ref); if(b) ED.vue.centerOn(b.x + b.w / 2, b.y + b.h / 2); }
  else if(a.at) ED.vue.centerOn(a.at.x, a.at.y);
};

// ================================================================ petites fenêtres
const pop = $('pop');
ED.closePop = () => { pop.hidden = true; pop.textContent = ''; pop.owner = null; };
ED.openPop = (anchor, build) => {
  if(!pop.hidden && pop.owner === anchor){ ED.closePop(); return; }
  pop.textContent = ''; build(pop); pop.hidden = false; pop.owner = anchor;
  const r = anchor.getBoundingClientRect();
  pop.style.top = (r.bottom + 4) + 'px';
  pop.style.left = Math.max(4, Math.min(window.innerWidth - pop.offsetWidth - 4, r.left)) + 'px';
};
document.addEventListener('pointerdown', e => { if(!pop.hidden && !pop.contains(e.target) && e.target !== pop.owner && !(pop.owner && pop.owner.contains(e.target))) ED.closePop(); });

// pouvoirs qu'aurait XELIAX dans cette salle : ceux du chapitre + ceux trouvés dans les salles d'avant (comme testRoom)
ED.powersHere = withThis => {
  const out = {dj:false, shoot:false, wall:false, dash:false};
  const id = ED.file ? ED.file.chapter : ED.doc.chapter;
  const ch = ED.chapterHead(id);
  if(ch && ch.grants) for(const k of Object.keys(out)) if(ch.grants[k]) out[k] = true;
  const rooms = ch ? ch.rooms : [];
  const idx = ED.file ? rooms.indexOf(ED.file.name) : rooms.length;
  const prev = rooms.slice(0, idx < 0 ? rooms.length : idx).map(f => ED.levels.chapters[id].rooms[f] && ED.levels.chapters[id].rooms[f].room).filter(Boolean);
  if(withThis) prev.push(room());
  for(const r of prev){
    for(const n of r.npcs || []) if(n.gives === 'wall') out.wall = true;
    for(const p of r.powerUps || []){ if(p.type === 'doubleJump') out.dj = true; if(p.type === 'shoot') out.shoot = true; if(p.type === 'wall') out.wall = true; if(p.type === 'dash'){ out.dash = true; out.dj = true; } }
    if(r.armed) out.shoot = true;
  }
  return out;
};
ED.testPowers = null;   // null = ceux de ce moment du jeu (ED.powersHere)
ED.testUpside = false;
$('bPouvoirs').addEventListener('click', e => ED.openPop(e.currentTarget, p => {
  const cur = ED.testPowers || ED.powersHere(false);
  p.append(el('h3', {}, 'Pouvoirs pendant le test'));
  for(const [k, n] of [['dj', 'Double saut'], ['shoot', 'Tir'], ['wall', 'Saut de mur'], ['dash', 'Dash']]){
    const cb = el('input', {type:'checkbox', 'data-pouvoir':k}); cb.checked = !!cur[k];
    cb.addEventListener('change', () => { ED.testPowers = Object.assign({}, ED.testPowers || ED.powersHere(false), {[k]:cb.checked}); });
    p.append(el('label', {class:'ligne'}, cb, n));
  }
  const up = el('input', {type:'checkbox'}); up.checked = ED.testUpside;
  up.addEventListener('change', () => { ED.testUpside = up.checked; });
  p.append(el('h3', {style:'margin-top:10px'}, 'Depuis le curseur (Maj+F5)'), el('label', {class:'ligne'}, up, 'Partir tête en bas'));
  p.append(el('button', {style:'margin-top:8px', onclick:() => { ED.testPowers = null; ED.closePop(); ED.toast('Pouvoirs : ceux de ce moment du jeu.'); }}, 'Ceux de ce moment du jeu'));
}));
})();
