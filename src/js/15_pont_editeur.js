// ==== Pont de l'éditeur de niveaux (editor/editor.html) ====
// Ce fichier n'est assemblé QUE par `node outils/build.js --editeur` (dist/editeur_moteur.html) : jamais dans le jeu
// (aventure.html, demo.html). L'éditeur charge ce moteur dans une iframe et lui parle par postMessage (seul canal qui
// marche entre deux pages file://). Deux sortes d'iframes, choisies par l'adresse :
//   ?pont=vue   la vue de l'éditeur : la salle dessinée par le VRAI moteur (drawBackground, drawWorld), à la caméra et
//               au zoom de l'éditeur, 60 images/s, sans physique (rien ne bouge sauf les animations) ;
//   ?pont=test  « ▶ Tester le niveau » : le vrai jeu sur la salle envoyée (sans export), détruit à la fin du test.
// Messages reçus : {pont:'describe'} {pont:'room', doc, chapter} {pont:'cam', x, y, z} {pont:'test', doc, chapter, from, powers}
// Messages envoyés (clé « moteur », pour ne jamais les confondre avec une demande) : {moteur:'ready'} {moteur:'describe', …}
// {moteur:'exit', reason} {moteur:'error', message}
// SAUVEGARDE : le build --editeur remplace la clé platformer_save_v2 par aventure_editeur_v1, et persist() ne fait rien
// ici : un test ne touche JAMAIS la vraie sauvegarde du joueur.
const PONT_SCHEMA = /*@SCHEMA*/null;    // levels/schema_v1.json (mis par le build)
const PONT_ROUTE2 = /*@ROUTE2*/null;    // texte de outils/verif/route2.js (faisabilité dans un Worker de l'éditeur)
const PONT = {
  mode: (() => { try{ return new URLSearchParams(location.search).get('pont') || 'vue'; }catch(e){ return 'vue'; } })(),
  cam:{x:0, y:0, z:1}, vis:{x:0, y:0, w:W, h:H}, canvas:null, g:null, ci:0, ri:0, test:null, ok:false, err:null,
};
const pontSend = m => { try{ window.parent.postMessage(m, '*'); }catch(e){} };

// Ouvert tout seul (double-clic sur dist/editeur_moteur.html au lieu de editor/editor.html) : il n'y a personne pour
// lui envoyer une salle, la page resterait toute bleue. On dit où cliquer.
if(window.parent === window){
  try{
    const href = new URL('../editor/editor.html', location.href).href;
    const show = () => {
      const d = document.createElement('div');
      d.style.cssText = 'position:fixed!important;inset:0;display:flex!important;align-items:center;justify-content:center;background:#14102a;color:#f3ead6;font:600 18px system-ui,sans-serif;z-index:99;text-align:center;padding:24px';
      d.innerHTML = '<div style="max-width:560px;line-height:1.5">Ce fichier est le moteur de l’éditeur : il ne s’ouvre pas tout seul.<br>Ouvre <a style="color:#e9b04f" href="' + href + '">editor/editor.html</a> (dans le dossier <b>editor</b> du projet).</div>';
      document.body.appendChild(d);
    };
    if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', show); else show();
  }catch(e){}
}

// ---- la vraie sauvegarde est intouchable (deuxième verrou, après la clé changée par le build)
persist = function(){};
save.bossMort = {slime:1, swoop:1, arena:1, ascent:1, gecko:1, yeti:1, magpie:1}; save.demoSeen = {...save.bossMort};   // l'éditeur montre toujours les panneaux des salles de boss, jamais la fiche
try{
  const setItem = Storage.prototype.setItem, removeItem = Storage.prototype.removeItem;
  Storage.prototype.setItem = function(k, v){ if(k === 'platformer_save_v2') return; return setItem.call(this, k, v); };
  Storage.prototype.removeItem = function(k){ if(k === 'platformer_save_v2') return; return removeItem.call(this, k); };
}catch(e){}

// ---- installer une salle venue de l'éditeur à la place de CHAPTERS[ci].rooms[ri]
function pontChapterIndex(id){
  const i = LEVEL_DATA.index.chapters.findIndex(c => c.id === id);
  return i >= 0 ? i : 0;
}
// vue : tolérante (une salle en cours d'édition peut être cassée : le validateur de l'éditeur le dit) ; test : stricte
function pontRoom(doc, strict){
  if(strict) return LevelLoader.fromJSON(doc);
  const r = LevelLoader.clean(doc.room || {});
  if(typeof r.name !== 'string') r.name = '';
  if(!r.start || !isFinite(r.start.x) || !isFinite(r.start.y)) r.start = {x:40, y:300};
  if(!Array.isArray(r.platforms)) r.platforms = [];
  r.platforms = r.platforms.filter(p => p && isFinite(p.x) && isFinite(p.y) && isFinite(p.w));
  if(!('door' in r)) r.door = null;
  r.enemies = (r.enemies || []).filter(e => Number.isInteger(e.on) && r.platforms[e.on]);
  for(const k of ['walls', 'flips', 'springs', 'spikes', 'turrets', 'bats', 'signs', 'powerUps', 'checkpoints', 'npcs', 'coins', 'plates', 'targets', 'pours'])
    if(k in r && !Array.isArray(r[k])) delete r[k];
  // v64 : mécanismes (05g_mecanismes.js) gardés, sans les éléments à moitié écrits (le validateur de l'éditeur le dit)
  const pt = o => o && isFinite(o.x) && isFinite(o.y);
  if(r.plates) r.plates = r.plates.filter(pt);
  if(r.targets) r.targets = r.targets.filter(pt);
  if(r.pours) r.pours = r.pours.filter(o => pt(o) && isFinite(o.h));
  if(r.npcs) r.npcs = r.npcs.filter(n => NPCS[n.who]);
  if(r.boss && !r.boss.mode) delete r.boss;
  return r;
}
function pontInstall(room, chapterId, roomId){
  const ci = pontChapterIndex(chapterId);
  const files = (LEVEL_DATA.chapters[chapterId] || {}).chapter;
  const list = files && files.chapter ? files.chapter.rooms : [];
  let ri = list.indexOf(roomId);
  if(ri < 0 || ri >= CHAPTERS[ci].rooms.length) ri = CHAPTERS[ci].rooms.length;   // nouvelle salle : à la fin du chapitre
  CHAPTERS[ci].rooms[ri] = room;
  PONT.ci = ci; PONT.ri = ri;
  return [ci, ri];
}
// effets de bord de loadRoom qu'on ne veut ni dans la vue, ni au début d'un test lancé depuis l'éditeur
function pontQuiet(){ cine = null; bannerT = 0; toast.t = 0; bossDemo = null; camZoom.z = 1; }

// ===================================================================== VUE
function pontVueSetup(){
  const st = document.createElement('style');
  st.textContent = 'html,body{margin:0;background:#14102a;overflow:hidden}body>*{display:none!important}#pontVue{display:block!important;position:fixed;inset:0;width:100vw;height:100vh}';
  document.head.appendChild(st);
  PONT.canvas = document.createElement('canvas'); PONT.canvas.id = 'pontVue';
  document.body.appendChild(PONT.canvas);
  PONT.g = PONT.canvas.getContext('2d');
}
function pontVueLoad(doc, chapterId, roomId){
  try{
    const r = pontRoom(doc, false);
    const [ci, ri] = pontInstall(r, chapterId, roomId);
    hasDJ = canShoot = hasWall = hasDash = false; chGem = false; collected = new Set();
    setState('pontvue');
    loadRoom(ci, ri);
    pontQuiet();
    pontPlaceWalkers();
    if(room.finale && room.keySpot && !key) key = {x:room.keySpot.x - 17, y:room.keySpot.y - 8, w:34, h:16, got:false, kind:'ficelle', gold:room.gold || false};   // la ficelle de la salle finale, même quand un boss la garde (elle ne sort qu après lui dans le jeu)
    PONT.ok = true; PONT.err = null;
  }catch(e){ PONT.ok = false; PONT.err = String(e && e.message || e); pontSend({moteur:'error', message:PONT.err}); }
}
// les ennemis sont placés par updateWalkers pendant le jeu : dans la vue, on les pose au début de leur course
function pontPlaceWalkers(){
  for(const e of enemies){ const p = platforms[e.on]; if(!p) continue; e.off = e.from; e.x = p.x + e.off; e.y = e.ceil ? p.y + p.h : p.y - e.h; e.px = e.x; e.py = e.y; }
  for(const b of bats){ b.x = b.x0; b.y = b.y0; b.px = b.x; b.py = b.y; }
}
function pontVueRender(){
  const c = PONT.canvas, dpr = window.devicePixelRatio || 1;
  const vw = Math.max(1, window.innerWidth), vh = Math.max(1, window.innerHeight);
  const bw = Math.round(vw * dpr), bh = Math.round(vh * dpr);
  if(c.width !== bw || c.height !== bh){ c.width = bw; c.height = bh; }
  const prev = ctx; ctx = PONT.g;
  try{
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
    ctx.fillStyle = '#14102a'; ctx.fillRect(0, 0, bw, bh);
    if(!PONT.ok || !room) return;
    ALPHA = 1;
    const z = PONT.cam.z, s = z * dpr;
    PONT.vis = {x:PONT.cam.x, y:PONT.cam.y, w:vw / z, h:vh / z};
    // le vrai décor de fond (dessiné pour un écran 640 × 360) étiré pour couvrir la vue, à la caméra du jeu la plus proche
    const k = Math.max(bw / W, bh / H);
    viewX = clamp(PONT.cam.x + PONT.vis.w / 2 - W / 2, 0, Math.max(0, room.w - W));
    viewY = clamp(PONT.cam.y + PONT.vis.h / 2 - H / 2, 0, Math.max(0, room.h - H));
    ctx.save(); ctx.setTransform(k, 0, 0, k, (bw - W * k) / 2, (bh - H * k) / 2); drawBackground(viewX, viewY); ctx.restore();
    ctx.setTransform(s, 0, 0, s, -PONT.cam.x * s, -PONT.cam.y * s);
    drawWorld();
  }catch(e){
    if(!PONT.err){ PONT.err = String(e && e.message || e); pontSend({moteur:'error', message:'dessin : ' + PONT.err}); }
  }finally{ ctx = prev; }
}
// dans la vue, « à l'écran » = dans la vue de l'éditeur (dézoomée) et pas dans l'écran 640 × 360 du jeu
const pontOnView = onView;
onView = function(x, y, w, h, m){
  if(PONT.mode !== 'vue') return pontOnView(x, y, w, h, m);
  const v = PONT.vis;
  return x + w > v.x - m && x < v.x + v.w + m && y + h > v.y - m && y < v.y + v.h + m;
};

// ===================================================================== TEST
// une partie sur la salle reçue, avec les pouvoirs choisis ; la porte, la fin du chapitre ou Échap rendent la main
function pontTestStart(t){
  PONT.test = t;
  const r = pontRoom(t.doc, true);
  const [ci, ri] = pontInstall(r, t.chapter, t.roomId);
  t.ci = ci; t.ri = ri;
  const p = t.powers || {};
  score = 0; elapsed = 0; timerRunning = false; continues = 0;
  lives = startLives(); hud.lastLives = lives;
  hasDJ = !!p.dj; canShoot = !!p.shoot; hasWall = !!p.wall; hasDash = !!p.dash;
  chapter = CHAPTERS[ci]; chStartTime = 0; chCoins = 0; chGem = false; collected = new Set();
  chCoinsTotal = (r.coins || []).length;
  if(CHAPTERS[ci].bonus) srReset();
  fade = 0; fadeDir = 0; pendingAction = null;
  setState('play');
  PONT.loading = true; loadRoom(ci, ri); PONT.loading = false;
  bossDemo = null; toast.t = 0;
  if(t.from){ checkpoint = {x:t.from.x, y:t.from.y, g:t.from.g || 1}; resetPlayer(); snapCamera(); }
  anim.appear = 0;
  canvas.focus({preventScroll:true});
}
function pontExit(reason){
  if(!PONT.test || PONT.test.done) return;
  PONT.test.done = true;
  pontSend({moteur:'exit', reason, deaths:continues});
}
// la porte mène à la salle suivante, la fin du chapitre aux résultats : ici, retour à l'éditeur
const pontLoadRoom = loadRoom;
loadRoom = function(ci, ri){
  if(PONT.mode === 'test' && PONT.test && !PONT.loading && (ci !== PONT.test.ci || ri !== PONT.test.ri)){ pontExit('porte'); return; }
  return pontLoadRoom(ci, ri);
};
const pontChapterClear = chapterClear;
chapterClear = function(){ if(PONT.mode === 'test' && PONT.test){ pontExit('fin'); return; } return pontChapterClear(); };
const pontSetState = setState;
setState = function(s){
  if(PONT.mode === 'test' && PONT.test){
    if(s === 'over'){ setTimeout(() => { if(!PONT.test.done) pontTestStart(PONT.test); }, 0); return pontSetState('play'); }   // perdu : on recommence le test
    if(s === 'chapter' || s === 'win' || s === 'ending' || s === 'annonce'){ pontExit('fin'); return; }
  }
  return pontSetState(s);
};
// Échap = retour à l'éditeur ; R = recommencer ; F5 ne recharge pas l'iframe (= recommencer)
window.addEventListener('keydown', e => {
  if(PONT.mode !== 'test' || !PONT.test) return;
  if(e.key === 'Escape'){ e.preventDefault(); e.stopImmediatePropagation(); pontExit('echap'); return; }
  if(e.key === 'F5' || ((e.key === 'r' || e.key === 'R') && !e.ctrlKey && !e.metaKey && (state === 'play' || state === 'pause'))){
    e.preventDefault(); e.stopImmediatePropagation(); if(!e.repeat) pontTestStart(PONT.test);
  }
}, true);

// ===================================================================== CATALOGUE (lu dans le moteur)
// tailles réelles des éléments : on charge une salle sonde et on regarde ce que loadRoom en a fait
function pontSizes(){
  const probe = {name:'sonde', start:{x:40, y:300}, platforms:[{x:0, y:340, w:640, h:20}, {x:100, y:200, w:60, fall:true}],
    enemies:[{on:0, from:0, to:200, speed:1}], bats:[{x:300, y:100, ax:10, ay:10, speed:0.04}], turrets:[{x:500, y:100, dir:'left', rate:60}],
    springs:[{x:200, y:340}], flips:[{x:400, y:200}], powerUps:[{x:300, y:300, type:'life'}], door:{x:600, y:300}};
  const keep = {state, stateT};
  pontInstall(probe, LEVEL_DATA.index.chapters[0].id, '\u0000sonde');
  pontSetState('pontvue');
  pontLoadRoom(PONT.ci, PONT.ri);
  const sz = o => ({w:o.w, h:o.h});
  const out = {player:sz(player), enemy:sz(enemies[0]), bat:sz(bats[0]), turret:sz(turrets[0]), spring:sz(springs[0]), orb:sz(flips[0]),
    powerUp:sz(powerUps[0]), door:sz(door), fallH:platforms[1].h};
  // hauteur par défaut d'une plateforme sans h : une deuxième sonde, plateforme sans h et sans fall
  CHAPTERS[PONT.ci].rooms[PONT.ri] = {...probe, platforms:[{x:0, y:340, w:640}], enemies:[]};
  pontLoadRoom(PONT.ci, PONT.ri); out.platformH = platforms[0].h;
  CHAPTERS[PONT.ci].rooms.length = PONT.ri;
  state = keep.state; stateT = keep.stateT;
  return out;
}
function pontDescribe(){
  const bossModes = new Set();
  CHAPTERS.forEach(c => c.rooms.forEach(r => { if(r.boss) bossModes.add(r.boss.mode); }));
  S2_BOSS.forEach(m => bossModes.add(m));
  return {
    moteur:'describe', version:VERSION, W, H, FLOOR,
    phys:{GRAVITY, MAX_FALL, JUMP_V, DJ_V, SPRING_V, RUN, WALL_SLIDE, WJ_VX, WJ_VY, DASH_V, DASH_T, STEP},
    themes:Object.fromEntries(Object.entries(THEMES).map(([k, t]) => [k, {sky:t.sky, dark:!!t.dark, top:t.top, body:t.body}])),
    npcs:Object.fromEntries(Object.entries(NPCS).map(([k, n]) => [k, {name:n.name, gives:n.gives || null, lines:(n.lines || []).length}])),
    bossModes:[...bossModes], s2Boss:[...S2_BOSS],
    powerTypes:Object.keys(POWER_COLORS).filter(k => k !== 'gravity'), powerColors:POWER_COLORS,
    pal:PAL, sizes:pontSizes(),
    chapters:CHAPTERS.map((c, i) => ({id:LEVEL_DATA.index.chapters[i].id, name:c.name, season:c.season || 1, num:c.num || null, deco:c.deco || null, grants:c.grants || {}, bonus:!!c.bonus})),
    levels:LEVEL_DATA, schema:PONT_SCHEMA, route2:PONT_ROUTE2,
  };
}

// ===================================================================== BRANCHEMENTS
const pontStep = step;
step = function(){
  if(PONT.mode === 'vue'){ frame++; stateT++; for(const e of enemies) e.t += 0.15; return; }   // rien ne bouge, sauf les animations
  return pontStep();
};
const pontRender = render;
render = function(a){
  if(PONT.mode === 'vue') return pontVueRender();
  if(!PONT.test){ ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#14102a'; ctx.fillRect(0, 0, canvas.width, canvas.height); return; }   // test pas encore reçu
  return pontRender(a);
};

window.addEventListener('message', ev => {
  const m = ev.data;
  if(!m || typeof m !== 'object' || !m.pont) return;
  try{
    if(m.pont === 'describe') pontSend(pontDescribe());
    else if(m.pont === 'room' && PONT.mode === 'vue') pontVueLoad(m.doc, m.chapter, m.roomId);
    else if(m.pont === 'cam'){ PONT.cam = {x:+m.x || 0, y:+m.y || 0, z:clamp(+m.z || 1, 0.05, 16)}; }
    else if(m.pont === 'test' && PONT.mode === 'test') pontTestStart({doc:m.doc, chapter:m.chapter, roomId:m.roomId, from:m.from || null, powers:m.powers || {}});
  }catch(e){ pontSend({moteur:'error', message:String(e && e.message || e)}); }
});

if(PONT.mode === 'vue'){ pontVueSetup(); setState('pontvue'); room = null; }
else { setState('pontattente'); }
window.addEventListener('error', e => pontSend({moteur:'error', message:String(e.message)}));
pontSend({moteur:'ready', mode:PONT.mode});
