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
    sky:['#12303c', '#22606a', '#2f7a7c'], dark:true, darkness:'rgba(3,10,18,0.42)',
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
    sky:['#22101f', '#64202e', '#c04c30'], dark:true, darkness:'rgba(22,2,8,0.34)',
    far:'#3c1020', mid:'#2a0a14', near:'#19060c',
    top:'#ff9a4a', topDark:'#c2462a', body:['#5b4654', '#33262f'], line:'#12080d', crack:'#ff7a2a',
    mover:['#ffd9b8', '#c9603e'], jet:'#ffb347', doorFrame:'#5d4853', turret:['#73606c', '#45353f'],
  },
  night: {
    sky:['#070b28', '#1f1b5c', '#5a3a86'], dark:true, darkness:'rgba(4,3,18,0.28)',
    far:'#262060', mid:'#18143f',
    top:'#ffd970', topDark:'#c9a043', body:['#3d3878', '#221e4e'], line:'#0b0920',
    mover:['#fff6d8', '#e0b65a'], jet:'#ffe9a8', doorFrame:'#7a72b8', turret:['#a49be0', '#6a62a8'],
  },
};
THEMES.ascent = { ...THEMES.fortress, sky:['#240810', '#5a1616', '#a23a1a'] };
// season 2
THEMES.sky = {
  sky:['#7f74f6', '#e8aeff', '#ffe6ee'], dark:false,
  far:'#efd2ff', mid:'#dcb6f6', cloud:'#ffffff', cloudShade:'#f4d8ff',
  top:'#fff6ff', topDark:'#e0b0ee', body:['#c8b4f0', '#8f78c8'], line:'#3a2870',
  mover:['#ffffff', '#ffa8e6'], jet:'#ffffff', doorFrame:'#b4a2e0', turret:['#c8baf0', '#8e7ec8'], slick:'#a8bde6',
  bat:['#e86ab8', '#ff9ad6', '#ffe0f4'],
};
THEMES.canyon = {
  sky:['#f98a60', '#ffcb94', '#fff0d2'], dark:false,
  far:'#eea070', mid:'#d27848', near:'#9a4a2a', cloud:'#fff3e0', cloudShade:'#ffd8b0',
  top:'#f8cf86', topDark:'#c07a3c', body:['#d88250', '#9e4c2c'], line:'#4a1e10',
  mover:['#fff2dc', '#ff9a4a'], jet:'#ffe6b8', doorFrame:'#b98466', turret:['#cfa48a', '#8f6a56'], slick:'#cbbcae',
  bat:['#7a3c20', '#a8603a', '#f0c090'],
};
THEMES.ice = {
  sky:['#0b1c4a', '#2c609f', '#8fd4e2'], dark:false,
  far:'#e0f2ff', mid:'#a8d0f0', near:'#78a6d2',
  top:'#f6fcff', topDark:'#b0d4ec', body:['#b2d0ec', '#6f94c4'], line:'#1c3456',
  mover:['#ffffff', '#a8dcff'], jet:'#e6f8ff', doorFrame:'#94b2d2', turret:['#bfd2e6', '#7c94b6'], slick:'#d0e6f8',
  bat:['#3a6aa8', '#5a8ad0', '#d0ecff'],
};
THEMES.nest = {
  sky:['#1f1446', '#743468', '#f29560'], dark:true, darkness:'rgba(10,4,26,0.3)',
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
const freshSave = () => ({ unlocked:1, gems:CHAPTERS.map(() => false), bestRun:null, bestCh:CHAPTERS.map(() => null), recipe:[false,false,false,false], unlocked2:1, bestRun2:null, seen:{}, bank:0, owned:{}, allCoins:{}, resume:{}, salle1:false, orDue:false, orVu:false });
let save = freshSave();
try{ const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if(s) save = Object.assign(save, s); }catch(e){}
// v63 : remise à zéro complète, une seule fois, à la sortie du jeu complet (version 1.0.0 ou plus : VERSION commence
// par « v1. », « v2. »…). Tant que le jeu est en 0.9.x (démo), rien ne change. On efface toute la progression
// (chapitres, records, gemmes, pièces, couleurs achetées, reprises, cinématiques vues…) ; on ne garde que le confort
// (volume, son, musique, touches, tremblements, animations réduites, chrono affiché). `save.resetV1` évite de recommencer.
const isV1 = v => /^v?([1-9]\d*)\./.test(v || '');
if(isV1(VERSION) && !save.resetV1){
  const old = save.settings || {}, keep = {};
  for(const k of ['vol', 'volMus', 'sound', 'music', 'voix', 'voixV', 'shake', 'reduced', 'timer', 'keys', 'padKeys', 'autoJump', 'fps', 'cap60', 'quality', 'qAuto']) if(k in old) keep[k] = old[k];
  save = freshSave();
  save.settings = keep;
  save.resetV1 = true;
  try{ localStorage.setItem(SAVE_KEY, JSON.stringify(save)); }catch(e){}
}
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
// v64 : le bonus « Les Étoiles » a une 3e salle (« La Partition des Étoiles », la nouvelle finale). Les records d'avant
// (2 salles : temps, temps intermédiaires, fantôme, médaille) ne se comparent plus : on les oublie une fois.
// La ficelle dorée déjà gagnée et ses couleurs (Or, Cristal) restent.
if(!save.etoiles3){
  const b = CHAPTERS.findIndex(c => c.bonus && c.name === 'Les Étoiles');
  if(b >= 0){ if(save.speed && typeof save.speed === 'object') delete save.speed[b]; save.bestCh[b] = null; }
  save.etoiles3 = true;
}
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
  if(s1On() && (c.bonus || c.season === 2)) return false;   // sortie de la saison 1 : la suite est fermée, quelle que soit la sauvegarde
  if(SET.creator) return true;
  if(c.bonus) return !!save.s2Done;
  return c.season === 2 ? c.num <= save.unlocked2 : i < save.unlocked;
};
const bonusVisible = () => CHAPTERS.some((c, i) => c.bonus && isUnlocked(i));
const isNewApp = i => isUnlocked(i) && !save.seen[i] && save.bestCh[i] == null && !(i === S2_FIRST && save.s2Seen);
// v63 (perf) : SAVE_DIRTY = une pièce (tirelire) a été gagnée depuis la dernière sauvegarde ; SAVE_T = heure de la dernière
let SAVE_DIRTY = false, SAVE_T = 0, SAVE_ROOM = null;
function persist(){ SAVE_DIRTY = false; SAVE_T = performance.now(); try{ localStorage.setItem(SAVE_KEY, JSON.stringify(DEMO ? demoSaveView() : save)); }catch(e){} }
// v63 (perf) : appelé par la boucle quand SAVE_DIRTY : on écrit au plus une fois par seconde en jeu (avant : toute la
// sauvegarde, fantômes du speedrun compris, à chaque pièce), et tout de suite en quittant le jeu (pause, menus,
// résultats), en changeant de salle, ou quand l'onglet est caché ou fermé (rien n'est perdu)
function persistTick(){
  const r = typeof room === 'undefined' ? null : room;
  if(state !== 'play' || r !== SAVE_ROOM || performance.now() - SAVE_T >= 1000){ SAVE_ROOM = r; persist(); }
}
const persistNow = () => { if(SAVE_DIRTY) persist(); };
window.addEventListener('pagehide', persistNow);
window.addEventListener('beforeunload', persistNow);
document.addEventListener('visibilitychange', () => { if(document.hidden) persistNow(); });
// démo et jeu complet ouverts en local partagent la même sauvegarde : la connexion admin de la démo est rangée à part
// (settings.demoAdmin), sinon le mode créateur du jeu complet ouvrait toute la démo (saison 2, la pie…) sans mot de passe
function demoSaveView(){
  let full = false;
  try{ const old = JSON.parse(localStorage.getItem(SAVE_KEY)); full = !!(old && old.settings && old.settings.creator); }catch(e){}
  return Object.assign({}, save, {settings:Object.assign({}, save.settings, {creator:full, demoAdmin:!!save.settings.creator})});
}

// =====================================================================
//  AUDIO : le moteur de son (bruitages et musique) est dans 01b_son.js ;
//  ces trois variables restent ici car applySettings (plus bas) les règle dès le chargement
// =====================================================================
let ac = null, muted = false, VOL = 1, VOLM = 1;   // VOL : sons et voix ; VOLM : musique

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
  {id:'emeraude', name:'Émeraude', body:'#0b8a44', deep:'#01331a', light:'#7dffb8', gems:3, trail:'92,255,154', pat:'gemme', acc:'gemme', legend:true, desc:'Une émeraude sur pattes, qui scintille.'},
  {id:'galaxie', name:'Galaxie', body:'#1d0c52', deep:'#05021a', light:'#ff7af0', gems:7, trail:'255,122,240', stars:true, pat:'cosmos', acc:'cosmos', legend:true, desc:'Tout un ciel étoilé, avec sa petite planète.'},
];
// the shop: every coin picked up goes into XELIAX's piggy bank, to spend on colours
if(!(save.bank >= 0)) save.bank = 0;
if(!save.owned || typeof save.owned !== 'object') save.owned = {};
const gemCount = () => (save.gems || []).filter(Boolean).length;
function addBank(n){ save.bank = (save.bank || 0) + n; SAVE_DIRTY = true; }   // v63 (perf) : écrit par persistTick (boucle)
// v0.10.01 : deux volumes. Avant, « vol » réglait tout : la musique le reprend ; les sons partent plus bas qu'elle (6 contre 8),
// sauf chez qui avait choisi son volume lui-même
if(save.settings && save.settings.vol != null && save.settings.volMus == null){ save.settings.volMus = save.settings.vol; if(save.settings.vol === 8) save.settings.vol = 6; }
save.settings = Object.assign({vol:6, volMus:8, sound:true, voix:true, shake:true, reduced:false, timer:true, skin:'indigo', creator:false, creatorFound:false}, save.settings || {});
// la voix de XELIAX : allumée pour tous. Le premier réglage par défaut (« non ») était resté dans les sauvegardes : rallumée une fois,
// ensuite le choix du joueur est gardé
if(!save.settings.voixV){ save.settings.voix = true; save.settings.voixV = 1; }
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
// v63 : les boutons de la manette au choix (page Commandes) : action -> numéro du bouton (disposition « standard »
// de la Gamepad API : 0 A/Croix, 1 B/Rond, 2 X/Carré, 3 Y/Triangle, 4 LB, 5 RB, 6 LT, 7 RT, 8 Back/Share, 9 Start/Options).
// Le stick et la croix servent toujours à bouger ; dans les menus, A valide et B revient toujours (13e_manette.js).
const PAD_DEF = {jump:0, shoot:2, dash:1, talk:3, pause:9};
function padKeysFix(o){
  const r = Object.assign({}, PAD_DEF);
  if(o && typeof o === 'object') for(const a in PAD_DEF){ const v = o[a]; if(Number.isInteger(v) && v >= 0 && v <= 9) r[a] = v; }
  const v = Object.values(r);
  return new Set(v).size === v.length ? r : Object.assign({}, PAD_DEF);   // deux actions sur le même bouton : on repart des boutons de départ
}
SET.padKeys = padKeysFix(SET.padKeys);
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
const skinOpen = s => SET.creator || (s.price || s.gems ? !!(save.owned || {})[s.id] : !s.lock || bonusSkinsWon() || s.id === 'or' && save.bestCh[STORY_END] != null);   // v0.10.01 : l'Or = la récompense de la saison 1 (13j)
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
  VOL = Math.pow(clamp(SET.vol, 0, 10) / 8, 1.5); VOLM = Math.pow(clamp(SET.volMus, 0, 10) / 8, 1.5);
  const s = skinOf();
  HERO.body = s.body; HERO.deep = s.deep; HERO.light = s.light; HERO.skin = s;
}
function setSetting(k, v){ SET[k] = v; applySettings(); persist(); }
function setMuted(v){ setSetting('sound', !v); }
applySettings();

