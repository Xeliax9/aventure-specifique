// =====================================================================
//  LOOK: one palette per chapter world, plus the hero's own colours
// =====================================================================
const THEMES = {
  hills: {
    sky:['#64c4ff', '#b3e6ff', '#effaff'], dark:false,
    far:'#b7e6a8', mid:'#88d07e', tree:'#3f9a4c', cloud:'#ffffff', cloudShade:'#d6ecff',
    top:'#7edc5c', topDark:'#3f9f3a', body:['#d6965a', '#a5663a'], line:'#4a2a14',
    mover:['#fff2cf', '#f2b04f'], jet:'#ffffff', doorFrame:'#b9a88f', turret:['#9aa0bf', '#6c7090'],
  },
  cave: {
    sky:['#0f2833', '#1b4651', '#245c62'], dark:true, darkness:'rgba(3,10,18,0.42)',
    far:'#12333f', mid:'#0c2630', crystal:['#7ff6e6', '#ff9ae0', '#b6a2ff'],
    top:'#63e6c4', topDark:'#2d9c86', body:['#706e9b', '#45436d'], line:'#14172c',
    mover:['#d4fbff', '#5fb9d6'], jet:'#7ff6e6', doorFrame:'#5b5983', turret:['#7d7aa8', '#4b4973'],
  },
  tower: {
    sky:['#5a46ab', '#f0858b', '#ffd08c'], dark:false,
    far:'#d896ad', mid:'#a5679a', near:'#704a83', cloud:'#ffd9cc', cloudShade:'#f2a9a8',
    top:'#fbf0dd', topDark:'#cdb89e', body:['#c4b2a0', '#937f73'], line:'#3e2a3a',
    mover:['#ffffff', '#a9c4ff'], jet:'#ffe8a8', doorFrame:'#a8968a', turret:['#a7a0b8', '#6f6880'],
  },
  fortress: {
    sky:['#1a0710', '#4a1220', '#932c22'], dark:true, darkness:'rgba(22,2,8,0.34)',
    far:'#3c1020', mid:'#2a0a14', near:'#19060c',
    top:'#ff9a4a', topDark:'#c2462a', body:['#5b4654', '#33262f'], line:'#12080d', crack:'#ff7a2a',
    mover:['#ffd9b8', '#c9603e'], jet:'#ffb347', doorFrame:'#5d4853', turret:['#73606c', '#45353f'],
  },
  night: {
    sky:['#060a24', '#1a1650', '#4a2f74'], dark:true, darkness:'rgba(4,3,18,0.28)',
    far:'#262060', mid:'#18143f',
    top:'#ffd970', topDark:'#c9a043', body:['#3d3878', '#221e4e'], line:'#0b0920',
    mover:['#fff6d8', '#e0b65a'], jet:'#ffe9a8', doorFrame:'#7a72b8', turret:['#a49be0', '#6a62a8'],
  },
};
THEMES.ascent = { ...THEMES.fortress, sky:['#260709', '#55130f', '#8a2913'] };
// season 2
THEMES.sky = {
  sky:['#8a7cff', '#f0b0ff', '#ffe4f2'], dark:false,
  far:'#efd2ff', mid:'#dcb6f6', cloud:'#ffffff', cloudShade:'#f4d8ff',
  top:'#fff6ff', topDark:'#e0b0ee', body:['#c8b4f0', '#8f78c8'], line:'#3a2870',
  mover:['#ffffff', '#ffa8e6'], jet:'#ffffff', doorFrame:'#b4a2e0', turret:['#c8baf0', '#8e7ec8'], slick:'#a8bde6',
  bat:['#e86ab8', '#ff9ad6', '#ffe0f4'],
};
THEMES.canyon = {
  sky:['#ff8f5a', '#ffc98a', '#fff0d2'], dark:false,
  far:'#eea070', mid:'#d27848', near:'#9a4a2a', cloud:'#fff3e0', cloudShade:'#ffd8b0',
  top:'#f8cf86', topDark:'#c07a3c', body:['#d88250', '#9e4c2c'], line:'#4a1e10',
  mover:['#fff2dc', '#ff9a4a'], jet:'#ffe6b8', doorFrame:'#b98466', turret:['#cfa48a', '#8f6a56'], slick:'#cbbcae',
  bat:['#7a3c20', '#a8603a', '#f0c090'],
};
THEMES.ice = {
  sky:['#102454', '#3a72b4', '#bfe6ff'], dark:false,
  far:'#e0f2ff', mid:'#a8d0f0', near:'#78a6d2',
  top:'#f6fcff', topDark:'#b0d4ec', body:['#b2d0ec', '#6f94c4'], line:'#1c3456',
  mover:['#ffffff', '#a8dcff'], jet:'#e6f8ff', doorFrame:'#94b2d2', turret:['#bfd2e6', '#7c94b6'], slick:'#d0e6f8',
  bat:['#3a6aa8', '#5a8ad0', '#d0ecff'],
};
THEMES.nest = {
  sky:['#1c1240', '#5e2c6c', '#e8845a'], dark:true, darkness:'rgba(10,4,26,0.3)',
  far:'#3e2456', mid:'#2c163e', near:'#1c0e2a',
  top:'#d6ac70', topDark:'#946a3c', body:['#86603e', '#523422'], line:'#1c0e08', crack:'#ffcf6a',
  mover:['#ffeccc', '#dca44a'], jet:'#ffdc98', doorFrame:'#94724e', turret:['#a494b4', '#706080'], slick:'#9a8cb4',
  bat:['#221a30', '#3a2e4c', '#8a7aa8'],
};
const CH_ACCENT = ['#3fbf5a', '#a879ff', '#ff9a52', '#ff5c5c', '#ffd54a', '#ff7ae0', '#ff9a3c', '#6fd0ff', '#c79bff'];
const CRITTER = ['#ff8a3d', '#ff5fa2', '#2ec4b6', '#ff4d4d', '#7fd6ff', '#ff9ad8', '#e0763a', '#5fb8ff', '#9b7bd6'];
const STORY_END = 3;     // the adventure ends with chapter 4; the bonus comes after
const HERO = { body:'#3b0cad', deep:'#1c0552', light:'#7b56ff', eye:'#ffffff', line:'#0c0222', mouth:'#14033f', tongue:'#ff6b9a' };
const POWER_COLORS = { doubleJump:'#2ee6ff', life:'#ff4d6d', shoot:'#ff8a3d', gem:'#9fe8ff', wall:'#7dff9a', dash:'#ffd23f', gravity:'#ff7ae0' };
const S2_BOSS = new Set(['gecko', 'yeti', 'magpie']);

// =====================================================================
//  SAVE
// =====================================================================
const SAVE_KEY = 'platformer_save_v2';
const freshSave = () => ({ unlocked:1, gems:CHAPTERS.map(() => false), bestRun:null, bestCh:CHAPTERS.map(() => null), recipe:[false,false,false,false], unlocked2:1, bestRun2:null, seen:{}, bank:0, owned:{} });
let save = freshSave();
try{ const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if(s) save = Object.assign(save, s); }catch(e){}
if(!Array.isArray(save.recipe) || save.recipe.length !== 4) save.recipe = [false,false,false,false];
// v62 : le Cosmos (ancien chapitre 9, le dernier de la liste) n'existe plus. Ses restes sont effacés une fois pour toutes,
// pour qu'un chapitre ajouté plus tard à la place 9 ne récupère jamais son record, sa médaille ni sa reprise.
// Les autres chapitres ne bougent pas (le Cosmos était à la fin). La ficelle de cristal déjà gagnée est gardée (voir skinOpen).
if(!save.cosmosGone){
  if(Array.isArray(save.bestCh)) save.bestCh.length = Math.min(save.bestCh.length, COSMOS_OLD);
  if(Array.isArray(save.gems)) save.gems.length = Math.min(save.gems.length, COSMOS_OLD);
  for(const k of ['seen', 'speed', 'resume', 'allCoins']) if(save[k] && typeof save[k] === 'object') delete save[k][COSMOS_OLD];
  save.cosmosGone = true;
}
while(save.bestCh.length < CHAPTERS.length) save.bestCh.push(null);
while(save.gems.length < CHAPTERS.length) save.gems.push(false);
if(!save.seen || typeof save.seen !== 'object') save.seen = {};
if(!save.allCoins || typeof save.allCoins !== 'object') save.allCoins = {};   // v54 : chapitres finis avec toutes leurs pièces (2e étoile)
if(!(save.unlocked2 >= 1)) save.unlocked2 = 1;
if(save.bestCh[3] != null) save.unlocked = Math.max(save.unlocked, 5);   // finished the adventure
// v62 : un seul bonus secret, « Les Étoiles », et seulement une fois la saison 2 finie (avant : aucune trace).
// The creator mode (a secret in the credits) opens everything without touching the real progress.
const isUnlocked = i => {
  const c = CHAPTERS[i];
  if(demoOn() && (c.bonus || c.season === 2 || i > 1)) return false;   // démo : chapitres 1 et 2 seulement
  if(SET.creator) return true;
  if(c.bonus) return !!save.s2Done;
  return c.season === 2 ? c.num <= save.unlocked2 : i < save.unlocked;
};
const bonusVisible = () => CHAPTERS.some((c, i) => c.bonus && isUnlocked(i));
const isNewApp = i => isUnlocked(i) && !save.seen[i] && save.bestCh[i] == null && !(i === S2_FIRST && save.s2Seen);
function persist(){ try{ localStorage.setItem(SAVE_KEY, JSON.stringify(DEMO ? demoSaveView() : save)); }catch(e){} }
// démo et jeu complet ouverts en local partagent la même sauvegarde : la connexion admin de la démo est rangée à part
// (settings.demoAdmin), sinon le mode créateur du jeu complet ouvrait toute la démo (saison 2, la pie…) sans mot de passe
function demoSaveView(){
  let full = false;
  try{ const old = JSON.parse(localStorage.getItem(SAVE_KEY)); full = !!(old && old.settings && old.settings.creator); }catch(e){}
  return Object.assign({}, save, {settings:Object.assign({}, save.settings, {creator:full, demoAdmin:!!save.settings.creator})});
}

// =====================================================================
//  AUDIO (tiny synth, starts after the first key press or tap)
// =====================================================================
let ac = null, muted = false, VOL = 1;
function initAudio(){
  if(ac) return;
  try{ ac = new (window.AudioContext || window.webkitAudioContext)(); }catch(e){ ac = null; }
}
function tone(f, d, type='square', v=0.05, f2=null, delay=0){
  if(muted || !ac || VOL <= 0) return;
  const t = ac.currentTime + delay;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if(f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(v * VOL, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g).connect(ac.destination);
  o.start(t); o.stop(t + d + 0.02);
}
const SFX = {
  jump(){ tone(380,.12,'triangle',.06,760); },
  flip(){ tone(520,.16,'triangle',.05,1250); },
  coin(){ tone(988,.06,'square',.03); tone(1319,.12,'square',.03,null,.06); },
  stomp(){ tone(300,.12,'square',.05,90); },
  hurt(){ tone(240,.25,'sawtooth',.05,70); },
  shoot(){ tone(900,.08,'square',.025,300); },
  bossHit(){ tone(160,.15,'square',.06,80); tone(600,.06,'triangle',.05); },
  bossShot(){ tone(200,.1,'triangle',.05,400); },
  bossFlee(){ tone(180,.7,'sawtooth',.05,900); },
  turret(){ tone(500,.06,'triangle',.02,250); },
  ting(){ tone(1800,.07,'triangle',.03,1400); },
  spring(){ tone(200,.25,'triangle',.07,900); },
  crumble(){ tone(120,.2,'sawtooth',.035,60); },
  checkpoint(){ [660,880,1100].forEach((f,i)=>tone(f,.09,'triangle',.05,null,i*.06)); },
  thud(){ tone(90,.2,'square',.06,40); },
  land(){ tone(150,.07,'triangle',.05,90); },
  warn(){ tone(700,.08,'square',.035); tone(700,.08,'square',.035,null,.12); },
  power(){ [523,659,784,1047].forEach((f,i)=>tone(f,.1,'triangle',.05,null,i*.07)); },
  key(){ [784,988,1319].forEach((f,i)=>tone(f,.12,'triangle',.06,null,i*.08)); },
  door(){ tone(440,.2,'triangle',.05,880); },
  bloop(){ tone(260,.14,'sine',.07,720); },
  splat(){ tone(180,.2,'sawtooth',.04,50); tone(90,.25,'triangle',.05,null,.05); },
  menu(){ tone(660,.05,'triangle',.04); },
  crack(){ tone(1400,.05,'square',.05,300); tone(90,.25,'square',.07,40,.03); tone(520,.12,'triangle',.04,180,.1); },
  win(){ [523,659,784,1047,784,1047].forEach((f,i)=>tone(f,.16,'triangle',.06,null,i*.12)); },
  over(){ [392,330,262,196].forEach((f,i)=>tone(f,.25,'triangle',.06,null,i*.2)); },
  walljump(){ tone(300,.09,'square',.035,620); tone(520,.06,'triangle',.03,null,.03); },
  dash(){ tone(180,.16,'sawtooth',.03,900); tone(1200,.08,'triangle',.025,500,.02); },
  dashDiag(up){ tone(up ? 230 : 150,.16,'sawtooth',.03,up ? 1300 : 520); tone(up ? 1500 : 900,.08,'triangle',.025,up ? 900 : 300,.02); },   // dash en diagonale : il monte ou il plonge
  gravity(g){ tone(g < 0 ? 420 : 840,.22,'sine',.06,g < 0 ? 1100 : 300); tone(g < 0 ? 630 : 1260,.14,'triangle',.03,g < 0 ? 1600 : 500,.04); },
  heart(i){ const f = 587 * Math.pow(1.122, i); tone(f,.1,'triangle',.05,f * 1.5); tone(f * 2,.07,'sine',.025,null,.04); },   // v55 : un cœur se remplit (la note monte à chaque cœur)
  glass(){ tone(2200,.09,'square',.03,900); tone(1400,.2,'triangle',.04,300,.03); tone(3000,.05,'sine',.03,null,.06); },
};

// =====================================================================
//  SETTINGS (kept in the save): sound, volume, timer, screen shake,
//  reduced animations, XELIAX's colour, and the secret creator mode
// =====================================================================
const SKINS = [
  {id:'indigo', name:'Indigo', body:'#3b0cad', deep:'#1c0552', light:'#7b56ff'},
  {id:'menthe', name:'Menthe', body:'#0d8a70', deep:'#04382d', light:'#3fd6ae'},
  {id:'framboise', name:'Framboise', body:'#b8145a', deep:'#4a0624', light:'#ff5c9a'},
  {id:'ocean', name:'Océan', body:'#1456b0', deep:'#07234d', light:'#4fa6ff'},
  {id:'citrouille', name:'Citrouille', body:'#d05a14', deep:'#561f04', light:'#ffa25c'},
  {id:'corail', name:'Corail', body:'#e0505a', deep:'#5a1218', light:'#ff9a8a', pat:'rayures', acc:'etoile', desc:'Une marinière et une étoile de mer'},
  {id:'or', name:'Or', body:'#c08a0a', deep:'#553a00', light:'#ffd85a', lock:'gold', pat:'or', acc:'or', desc:'Des reflets dorés et des étincelles'},
  {id:'cristal', name:'Cristal', body:'#2a9cc0', deep:'#0a4458', light:'#b4f2ff', lock:'crystal', pat:'cristal', acc:'cristal', desc:'Des facettes qui brillent, un éclat d’arc-en-ciel'},
  {id:'citron', name:'Citron', body:'#c9b40c', deep:'#4d4400', light:'#fff36a', price:150, pat:'pois', acc:'feuille', desc:'Des pois et une feuille de citron'},
  {id:'lavande', name:'Lavande', body:'#8a6ad8', deep:'#33236a', light:'#d2c2ff', price:250, pat:'fleurs', acc:'beret', desc:'Des fleurs et un béret'},
  {id:'nuit', name:'Nuit', body:'#15131c', deep:'#040307', light:'#4b4664', price:400, pat:'ninja', acc:'noeud', desc:'Un ninja, avec son bandeau rouge'},
  {id:'fantome', name:'Fantôme', body:'#b8b4cc', deep:'#47435a', light:'#ffffff', price:600, pat:'brume', acc:'follet', ghost:true, desc:'Un peu transparent, avec son feu follet'},
  {id:'lave', name:'Lave', body:'#2a1010', deep:'#0c0303', light:'#ff6a2a', price:900, pat:'fissures', acc:'flammes', desc:'Des fissures brûlantes et des flammes'},
  {id:'emeraude', name:'Émeraude', body:'#0b8a44', deep:'#01331a', light:'#7dffb8', gems:3, trail:'92,255,154', pat:'gemme', acc:'gemme', legend:true, desc:'Une pierre précieuse vivante, qui scintille !'},
  {id:'galaxie', name:'Galaxie', body:'#1d0c52', deep:'#05021a', light:'#ff7af0', gems:7, trail:'255,122,240', stars:true, pat:'cosmos', acc:'cosmos', legend:true, desc:'Tout un ciel étoilé, avec sa petite planète !'},
];
// the shop: every coin picked up goes into XELIAX's piggy bank, to spend on colours
if(!(save.bank >= 0)) save.bank = 0;
if(!save.owned || typeof save.owned !== 'object') save.owned = {};
const gemCount = () => (save.gems || []).filter(Boolean).length;
function addBank(n){ save.bank = (save.bank || 0) + n; persist(); }
save.settings = Object.assign({vol:8, sound:true, shake:true, reduced:false, timer:true, skin:'indigo', creator:false, creatorFound:false}, save.settings || {});
delete save.settings.lives;   // v54 : plus de choix du nombre de vies (les anciennes sauvegardes à 3, 7 ou 9 repartent à 5)
const SET = save.settings;
// v54 : la Nuit (gratuite avant) prend la place et le prix de Corail ; qui l'avait déjà sur lui la garde
if(!save.nuitPaid){ if(SET.skin === 'nuit') save.owned.nuit = true; save.nuitPaid = true; }
if(DEMO) SET.creator = !!SET.demoAdmin;   // démo : seul l'admin connecté dans la démo compte (voir demoSaveView)
// touches au choix (page Commandes) : chaque action a une touche lettre que le joueur peut changer.
// Les flèches, Espace, Maj et Échap marchent toujours en plus.
const KEY_DEF = {left:'a', right:'d', jump:'w', shoot:'j', dash:'k', talk:'e', pause:'p'};
SET.keys = Object.assign({}, KEY_DEF, SET.keys && typeof SET.keys === 'object' ? SET.keys : {});
const keyName = a => (SET.keys[a] || KEY_DEF[a]).toUpperCase();
// pendant une partie : la touche choisie par le joueur -> la touche d'origine que le moteur connaît ;
// la touche d'origine d'une action déplacée ne fait plus rien
function gameKey(k){
  for(const a in KEY_DEF) if(SET.keys[a] === k) return KEY_DEF[a];
  for(const a in KEY_DEF) if(KEY_DEF[a] === k) return '';
  return k;
}
// v62 : une couleur à gemmes ne s'ouvre plus toute seule : on clique dessus pour la débloquer (les gemmes ne sont pas dépensées) ;
// qui la portait déjà la garde
if(!save.gemSkinsV62){ for(const s of SKINS) if(s.gems && SET.skin === s.id && gemCount() >= s.gems) save.owned[s.id] = true; save.gemSkinsV62 = true; }
const skinOpen = s => SET.creator || (s.price || s.gems ? !!(save.owned || {})[s.id] : !s.lock || bonusSkinsWon());
// v62 : réussir « Les Étoiles » à temps (la ficelle dorée) débloque l'Or ET le Cristal ; l'ancienne ficelle de cristal
// (bonus « Le Cosmos », supprimé) compte aussi, pour que personne ne perde une couleur déjà gagnée
function bonusSkinsWon(){ return !!(save.goldFicelle || save.crystalFicelle); }
// démo : boutique fermée, donc toujours la couleur de départ (la sauvegarde du jeu complet est partagée et ne doit rien dévoiler)
const skinOf = () => demoOn() ? SKINS[0] : SKINS.find(s => s.id === SET.skin && skinOpen(s)) || SKINS[0];
const START_LIVES = 5;   // nombre de vies au départ, fixe (v54)
const startLives = () => START_LIVES;
function applySettings(){
  REDUCED = MEDIA_REDUCED || !!SET.reduced;
  muted = !SET.sound;
  VOL = Math.pow(clamp(SET.vol, 0, 10) / 8, 1.5);
  const s = skinOf();
  HERO.body = s.body; HERO.deep = s.deep; HERO.light = s.light; HERO.skin = s;
}
function setSetting(k, v){ SET[k] = v; applySettings(); persist(); }
function setMuted(v){ setSetting('sound', !v); }
applySettings();

