// =====================================================================
//  STATE
// =====================================================================
let state = 'title', stateT = 0;   // intro (crédits + écran titre, 13h) | title (every menu page) | play | talk | pet | pause | over | chapter | win | ending | opening
let menuSel = 0;
let chIndex = 0, rIndex = 0, chapter = null, room = null;
let platforms = [], solids = [], enemies = [], bats = [], turrets = [], springs = [], spikes = [];
let fires = [], fireTold = false;     // the owl's bombs set the floor alight for a few seconds
let hitStop = 0;                      // a short freeze on the final blow
let stompStop = 0;                    // v62 : 3 images d'arrêt quand XELIAX écrase un ennemi (les touches appuyées comptent toujours)
let djTake = 0;                       // Gaston takes the double jump away (season 2, gorges): countdown to the message
let checkpoints = [], signs = [], coins = [], powerUps = [];
let boss = null, bullets = [], shots = [], key = null, door = null, checkpoint = null;
let particles = [], popups = [], flyers = [], ambient = [];
let score = 0, lives = startLives(), hasDJ = false, canShoot = false, hasKey = false, hasWall = false, hasDash = false;
let gdir = 1, flips = [];       // gravity: 1 = normal, -1 = upside down; gravity orbs and lines
let elapsed = 0, timerRunning = false, runFromStart = false, continues = 0;
let chStartTime = 0, chCoins = 0, chCoinsTotal = 0, chGem = false, clearInfo = null;
let frame = 0, shake = 0, fade = 0, fadeDir = 0, pendingAction = null;
let bannerT = 0, toast = {text:'', t:0, max:1}, respawnT = 0;
let camX = 0, camY = 0, prevCamX = 0, prevCamY = 0, camFocusY = 0, lookX = 0, viewX = 0, viewY = 0;
let lavaY = 1e9, lavaDelay = 0, phaseT = 0, launch = null;   // launch: the lava throws XELIAX onto a ledge (final escape)
let lavaT = 0;                        // v63 : images depuis que la lave monte (pour sa poussée du départ, room.lava.surge)
let collected = new Set();
let roomEntry = null;                 // ce qu'on avait en entrant dans la salle (pause : « Recommencer la salle »)
let exitT = 0, exitKind = null, finaleT = 0;
let steal = null;                     // end of season 1: the magpie that snatches the ficelle
let ALPHA = 1, fxTick = true, lastRenderFrame = -1;
const hud = { coinBump:0, lastLives:startLives(), lostT:0, lostIdx:-1, gainT:0, gainIdx:-1, flash:0, coinX:120, coinY:20, bossShown:1, bossTrail:1 };

const player = {
  x:0, y:0, w:22, h:28, vx:0, vy:0, facing:1,
  onGround:false, standingOn:null, coyote:0, buffer:0, noCut:false,
  usedDJ:false, invuln:0, hurtT:0, sx:1, sy:1, shotCD:0, dead:false,
  wallSide:0, wallT:0, wallLock:0, sliding:false, dashT:0, dashDir:1, dashDY:0, dashReady:true, dashCD:0, ghosts:[],
  djWait:0, shotBuf:0, dashWant:0, dashWantD:0, dashAim:0, dashAimUD:0, lastDir:0, hadL:false, hadR:false, feetTop:1e9,   // v0.10 : tolérances (05h_maniement.js)
};
const input = { left:false, right:false, jumpHeld:false, jumpPressed:false, shootPressed:false, dashPressed:false, up:false, down:false };   // up / down : ▲ ▼ gardés (dash en diagonale)

const decoOf = () => room.deco || chapter.deco;
const theme = () => THEMES[decoOf()] || THEMES.hills;
function setState(s){ state = s; stateT = 0; if(s === 'pause') pauseGo(''); }

// =====================================================================
//  HERO ANIMATION
//  The hero is the player's own drawing: an indigo bean with googly eyes,
//  a wide grin and four wobbly tentacle limbs. Everything here is driven
//  by small springs so it reacts to running, jumping and landing.
// =====================================================================
function makeLimb(a, c, amp){ return {a, c, amp, ph:Math.random() * 6}; }
function makeCharAnim(){
  return {
    t:0, fx:1, lean:0, bob:0, breath:0, wob:0, wobV:0, spin:0, sx:1, sy:1,
    legPhase:0, idleT:0, look:{x:0.4, y:0, t:0},
    eyes:[{x:0.4, y:-0.35, vx:0, vy:0, k:0.075, d:0.8}, {x:0.3, y:0.35, vx:0, vy:0, k:0.05, d:0.85}],
    blinkP:0, blinkT:80,
    arms:[makeLimb(0.5, -1.7, 0.22), makeLimb(-0.2, 0.9, 0.32)],
    legs:[makeLimb(-0.12, 0.55, 0.08), makeLimb(0.1, -0.6, 0.08)],
    face:'smile', faceT:0, curFace:'smile',
    shootT:0, appear:1, exit:0, hop:0, pvx:0, pvy:0,
  };
}
const anim = Object.assign(makeCharAnim(), {hero:true}), titleHero = makeCharAnim(), uiHero = makeCharAnim();

function setFace(a, f, t){ a.face = f; a.faceT = t; }
function blendLimb(l, t){
  const q = t.q || 1;   // v0.10 : q = pose prise plus vite (tir, dash, atterrissage)
  l.a += (t.a - l.a) * Math.min(1, 0.22 * q);
  l.c += (t.c - l.c) * Math.min(1, 0.2 * q);
  l.amp += (t.amp - l.amp) * 0.15;
  l.ph += t.spd;
}

function stepCharAnim(a, s){
  a.t++;
  const facing = s.facing || 1;
  if(s.vx === undefined) s.vx = 0;
  if(s.vy === undefined) s.vy = 0;   // v0.10 : sans vitesse verticale, les pupilles devenaient NaN (démonstration des boss)
  a.fx += (facing - a.fx) * 0.32;
  const running = s.onGround && Math.abs(s.vx) > 0.4;
  // v0.10 : penché par l'élan (en avant au départ, en arrière quand il freine), dans l'axe d'un dash en diagonale, secoué par un coup
  const leanT = s.hurt ? clamp(s.vx * 0.09, -0.4, 0.4) : s.dashA ? s.dashA * 0.6 : s.dash ? clamp(s.vx * 0.04, -0.32, 0.32)
    : s.onGround ? clamp(s.vx * 0.04, -0.15, 0.15) + clamp((s.vx - a.pvx) * 0.55, -0.3, 0.3) : clamp(s.vx * 0.025, -0.1, 0.1);
  a.lean += ((REDUCED ? leanT * 0.5 : leanT) - a.lean) * (s.dash || s.hurt ? 0.45 : 0.2);
  if(running){
    const n0 = Math.floor(a.legPhase / Math.PI);
    a.legPhase += Math.abs(s.vx) * 0.17;
    if(Math.floor(a.legPhase / Math.PI) !== n0 && !REDUCED) a.wobV += 0.028 * Math.min(1, Math.abs(s.vx) / RUN);   // le corps encaisse chaque foulée
  }
  if(s.onGround && a.air && a.pvy > 5) a.landT = 9;   // pattes écartées à la réception d'une vraie chute
  a.air = !s.onGround; if(a.landT > 0) a.landT--;
  a.bob += ((running ? Math.abs(Math.sin(a.legPhase)) * 1.6 : 0) - a.bob) * 0.4;
  a.breath = Math.sin(a.t * 0.06);
  a.wobV += -a.wob * 0.22; a.wobV *= 0.84; a.wob += a.wobV;
  if(a.spin > 0){ a.spin += 1 / 22; if(a.spin >= 1) a.spin = 0; }
  if(a.shootT > 0) a.shootT--;
  if(a.faceT > 0) a.faceT--;
  if(a.appear < 1) a.appear = Math.min(1, a.appear + 1 / 20);
  if(a.hop > 0) a.hop = Math.max(0, a.hop - 0.05);

  let face = a.faceT > 0 ? a.face : 'smile';
  if(s.ko) face = 'ko';
  else if(a.faceT <= 0){
    if(s.sad) face = 'sad';
    else if(s.hurt) face = 'hurt';
    else if(s.cheer) face = 'open';
    else if(!s.onGround && s.vy < -3) face = 'open';
    else if(!s.onGround && s.vy > 7.5) face = 'o';
  }
  a.curFace = face;

  // googly eyes: pupils swing with inertia, then drift back to where the hero looks
  const still = s.onGround && Math.abs(s.vx) < 0.2 && !s.cheer;
  a.idleT = still ? a.idleT + 1 : 0;
  if(a.idleT > 150 && --a.look.t <= 0){
    a.look.t = 50 + Math.random() * 100;
    const ang = Math.random() * TAU, r = 0.35 + Math.random() * 0.55;
    a.look.x = Math.cos(ang) * r; a.look.y = Math.sin(ang) * r;
  }
  const ax = (s.vx - a.pvx) * facing, ay = s.vy - a.pvy;
  a.pvx = s.vx; a.pvy = s.vy;
  for(let i = 0; i < 2; i++){
    const e = a.eyes[i];
    let tx = 0.42, ty = 0;
    if(s.look){ tx = s.look.x; ty = s.look.y; }
    else if(a.idleT > 150){ tx = a.look.x; ty = a.look.y; }
    tx += i ? -0.12 : 0.02;
    ty += i ? 0.36 : -0.36;                    // one eye up, one eye down, as in the drawing
    ty += clamp(s.vy * 0.07, -0.45, 0.5);
    if(s.sad) ty = 0.75;
    if(s.sleep) ty = 0.55;
    if(s.think){ tx = -0.55 + Math.sin(a.t * 0.02) * 0.2; ty = -0.85; }
    if(s.shooting){ tx = s.up ? 0.05 : 0.85; ty = s.up ? -0.85 : 0.05; }
    e.vx += -ax * 0.1 + (tx - e.x) * e.k;
    e.vy += -ay * 0.06 + (ty - e.y) * e.k + 0.012;
    e.vx *= e.d; e.vy *= e.d;
    e.x += e.vx; e.y += e.vy;
    const d = Math.hypot(e.x, e.y);
    if(d > 1){
      e.x /= d; e.y /= d;
      const dot = e.vx * e.x + e.vy * e.y;
      if(dot > 0){ e.vx -= 1.5 * dot * e.x; e.vy -= 1.5 * dot * e.y; }
    }
  }
  if(a.blinkP > 0){ a.blinkP += 1 / 9; if(a.blinkP >= 1.2) a.blinkP = 0; }
  else if(--a.blinkT <= 0){ a.blinkP = 0.001; a.blinkT = 110 + Math.random() * 220; }

  // tentacle poses: angles (a), curl along the length (c), wave amplitude and speed
  const lp = a.legPhase, t = a.t;
  let A0, A1, L0, L1;
  if(s.cheer){
    A0 = {a:-1.25 + Math.sin(t * 0.3) * 0.35, c:0.6, amp:0.3, spd:0.3};
    A1 = {a:-1.3 - Math.sin(t * 0.3) * 0.35, c:0.6, amp:0.3, spd:0.3};
    L0 = {a:-0.3, c:0.9, amp:0.2, spd:0.2}; L1 = {a:0.2, c:-0.7, amp:0.2, spd:0.2};
  } else if(s.sad){
    A0 = {a:1.2, c:0.25, amp:0.1, spd:0.04}; A1 = {a:1.15, c:0.25, amp:0.1, spd:0.04};
    L0 = {a:-0.1, c:0.4, amp:0.05, spd:0.03}; L1 = {a:0.1, c:-0.4, amp:0.05, spd:0.03};
  } else if(s.onGround){
    if(running){
      const k = Math.min(1, Math.abs(s.vx) / RUN);
      A0 = {a:-0.35 + Math.sin(lp) * 0.6 * k, c:-0.5, amp:0.22, spd:0.25};
      A1 = {a:0.12 - Math.sin(lp) * 0.5 * k, c:0.5, amp:0.22, spd:0.25};
      L0 = {a:Math.sin(lp) * 1.15 * k, c:0.3 - Math.max(0, Math.cos(lp)) * 1.3 * k, amp:0.08, spd:0.2, q:1.9};   // v0.10 : vraies foulées, le genou plie vers l'arrière
      L1 = {a:-Math.sin(lp) * 1.15 * k, c:0.3 - Math.max(0, -Math.cos(lp)) * 1.3 * k, amp:0.08, spd:0.2, q:1.9};
    } else {
      A0 = {a:0.5, c:-1.7, amp:0.22, spd:0.06};
      A1 = {a:-0.2, c:0.9, amp:0.32, spd:0.07};
      L0 = {a:-0.18, c:0.5, amp:0.3, spd:0.045};    // wavy S-shaped legs, like the drawing
      L1 = {a:0.14, c:-0.55, amp:0.3, spd:0.05};
    }
  } else if(a.hero && s.vy > -2.2 && s.vy < 2.2){
    // v0.10 : au sommet du saut, il se ramasse un instant, les pattes repliées
    A0 = {a:-0.35, c:0.5, amp:0.4, spd:0.3}; A1 = {a:-0.45, c:0.5, amp:0.4, spd:0.3};
    L0 = {a:-0.75, c:1.9, amp:0.1, spd:0.2}; L1 = {a:0.55, c:-1.7, amp:0.1, spd:0.2};
  } else if(a.hero && s.vy > 6){
    // ... et en pleine chute, tout remonte : bras en l'air, pattes écartées prêtes à toucher le sol
    const fl = Math.sin(t * 0.6) * 0.22;
    A0 = {a:-1.35 + fl, c:0.3, amp:0.4, spd:0.5}; A1 = {a:-1.25 - fl, c:0.3, amp:0.4, spd:0.5};
    L0 = {a:-0.55, c:0.5, amp:0.25, spd:0.4}; L1 = {a:0.55, c:-0.5, amp:0.25, spd:0.4};
  } else if(s.vy < 0){
    A0 = {a:-1.05, c:0.7, amp:0.35, spd:0.3}; A1 = {a:-1.15, c:0.7, amp:0.35, spd:0.3};
    L0 = {a:-0.45, c:1.0, amp:0.2, spd:0.25}; L1 = {a:-0.3, c:0.9, amp:0.2, spd:0.25};
  } else {
    const fl = Math.sin(t * 0.45) * 0.35;
    A0 = {a:-0.85 + fl, c:0.4, amp:0.55, spd:0.45}; A1 = {a:-0.95 - fl, c:0.4, amp:0.55, spd:0.45};
    L0 = {a:-0.2, c:0.4, amp:0.35, spd:0.3}; L1 = {a:0.05, c:0.3, amp:0.35, spd:0.3};
  }
  if(a.landT > 0 && s.onGround && !running){ A0 = {a:0.55, c:-0.9, amp:0.1, spd:0.1, q:2}; A1 = {a:0.45, c:-0.7, amp:0.1, spd:0.1, q:2}; L0 = {a:-0.75, c:1.3, amp:0.02, spd:0.1, q:2}; L1 = {a:0.75, c:-1.3, amp:0.02, spd:0.1, q:2}; }
  if(s.hurt){ A0 = {a:-0.5, c:0, amp:0.8, spd:0.6, q:2}; A1 = {a:-0.5, c:0, amp:0.8, spd:0.6, q:2}; if(!s.onGround){ L0 = {a:-0.9, c:0.4, amp:0.4, spd:0.5, q:2}; L1 = {a:0.8, c:-0.4, amp:0.4, spd:0.5, q:2}; } }
  if(s.joy){ A0 = {a:-1.3 + Math.sin(t * 0.4) * 0.2, c:0.4, amp:0.2, spd:0.3, q:1.8}; A1 = {a:-1.3 - Math.sin(t * 0.4) * 0.2, c:0.4, amp:0.2, spd:0.3, q:1.8}; }
  if(s.tap){ A0 = {a:0.9, c:-2.4, amp:0.03, spd:0.04}; L1 = {a:0.55 - Math.max(0, Math.sin(t * 0.42)) * 0.5, c:-0.35, amp:0.02, spd:0.04, q:2.5}; }   // il tape du pied
  if(s.sleep){
    A0 = {a:1.15, c:0.3, amp:0.05, spd:0.02}; A1 = {a:1.1, c:-0.3, amp:0.05, spd:0.02};
    L0 = {a:-0.25, c:0.6, amp:0.06, spd:0.02}; L1 = {a:0.2, c:-0.6, amp:0.06, spd:0.02};
  }
  if(s.stretch){ A0 = {a:-1.5, c:0.15, amp:0.04, spd:0.05}; A1 = {a:-1.55, c:-0.15, amp:0.04, spd:0.05}; }
  if(s.think) A1 = {a:-2.05 + Math.sin(t * 0.45) * 0.12, c:1.5, amp:0.1, spd:0.35};        // scratching his head
  if(s.akimbo){ A0 = {a:0.9, c:-2.4, amp:0.03, spd:0.04}; A1 = {a:0.9, c:-2.4, amp:0.03, spd:0.04}; }
  if(s.wall){
    // stuck to the wall with both tentacles, legs bracing against it
    A0 = {a:-1.15, c:0.9, amp:0.05, spd:0.08}; A1 = {a:-0.55, c:-0.5, amp:0.05, spd:0.09};
    L0 = {a:-0.55, c:0.3, amp:0.08, spd:0.1}; L1 = {a:-0.75, c:0.2, amp:0.08, spd:0.1};
  }
  if(s.dash){
    // streamlined: tentacles swept back
    A0 = {a:-0.1, c:0.15, amp:0.16, spd:0.5, q:2.4}; A1 = {a:0.05, c:-0.15, amp:0.04, spd:0.5, q:2.4};   // v0.10 : l'arme pointée devant, le reste à la traîne
    L0 = {a:-1.25, c:-0.1, amp:0.15, spd:0.5, q:2.4}; L1 = {a:-1.05, c:-0.2, amp:0.15, spd:0.5, q:2.4};
  }
  if(s.phone) A1 = {a:-1.3, c:1.85, amp:0.03, spd:0.06};
  if(s.eat > 0) A1 = {a:-0.15 + 0.3 * s.eat, c:0.25 + 0.9 * s.eat, amp:0.03, spd:0.05};   // fin de la saison 1 : la ficelle tenue devant la bouche
  if(s.ko){
    A0 = {a:0.2, c:0.5, amp:0.25, spd:0.08}; A1 = {a:0.4, c:-0.5, amp:0.25, spd:0.09};
    L0 = {a:-0.5, c:1.2, amp:0.55, spd:0.22}; L1 = {a:0.5, c:-1.2, amp:0.55, spd:0.25};
  }
  // v0.10 : le bras est en place dès que le tir part (avant, il pointait encore le sol), puis le recul le soulève
  if(s.charge){ const tr = REDUCED ? 0 : Math.sin(t * 1.9) * 0.07 * s.charge; A1 = {a:(s.up ? -Math.PI / 2 : 0.5) + tr, c:s.up ? 0 : -0.5, amp:0.02, spd:0.1}; }   // le bras plonge puis se redresse : le canon est à la hauteur du tir
  if(s.shooting){ const kick = REDUCED ? 0 : Math.sin(Math.PI * clamp((10 - a.shootT) / 8, 0, 1)) * 0.55; A1 = s.up ? {a:-Math.PI / 2 + 0.05, c:0, amp:0.04, spd:0.1, q:4.5} : {a:0.5 - kick * 1.5, c:-0.5 + kick * 0.5, amp:0.03, spd:0.1, q:4.5}; }
  if(s.wave) A1 = {a:-1.3 + Math.sin(t * 0.28) * 0.5, c:0.5, amp:0.2, spd:0.15};
  blendLimb(a.arms[0], A0); blendLimb(a.arms[1], A1);
  blendLimb(a.legs[0], L0); blendLimb(a.legs[1], L1);
  heroVie(a, s);   // 07b_animations.js : balancement, bascule, recul, poses de passage
}

function stepHero(){
  stepCharAnim(anim, heroPose({   // heroPose, heroSquash : 07b_animations.js
    vx:player.vx, vy:player.vy * gdir, onGround:player.onGround, facing:player.facing,
    hurt:player.hurtT > 0, shooting:anim.shootT > 0, up:tirHaut(),
    think:idle.phase === 'think', ko:idle.phase === 'ko', wall:player.sliding, dash:player.dashT > 0,
  }));
  heroSquash(anim, player);
  if(lampeOn() && !(player.dashT > 0) && player.hurtT <= 0 && !idle.phase) lampePose(anim, player.vx);
  anim.gv = (anim.gv === undefined ? 1 : anim.gv) + (gdir - (anim.gv === undefined ? 1 : anim.gv)) * 0.28;
}

// =====================================================================
//  LOADING
// =====================================================================
function loadRoom(ci, ri){
  chIndex = ci; rIndex = ri;
  if(ri > 0 && CHAPTERS[ci].bonus && state === 'play' && timerRunning) srSplit();   // speedrun: a split at each new room
  chapter = CHAPTERS[ci];
  room = chapter.rooms[ri];
  roomEntry = {ci, ri, score, bank:save.bank || 0, coins:chCoins, dj:hasDJ, shoot:canShoot, wall:hasWall, dash:hasDash, gem:chGem, got:new Set(collected)};
  room.w = room.width || W;
  room.h = room.height || H;
  // season 2: in the first rooms of the gorges Gaston keeps the double jump (he gives it back in La Faille)
  let djScene = false;
  djTake = 0;   // v54 : un message « la pie t'a pris ton double saut » en attente ne suit pas XELIAX dans une autre salle
  if(room.noDJ){ if(hasDJ){ if(room.djSteal) djScene = true; else djTake = 100; } if(!djScene) hasDJ = false; }
  glueRoom();   // Roi Gluant : le double saut est englué pendant le combat (05d_gelee_gluant.js)

  platforms = room.platforms.map((p, i) => ({
    ...p, h: p.h || (p.fall ? 16 : 14), dx:0, dy:0, cT:0, gone:false, rT:0, appear:1, ox:p.x, oy:p.y, fT:0, fvy:0, loose:!!p.free,
    seed: (ci * 1000 + ri * 100 + i) * 7919,
    move: p.move ? {...p.move, dir:1} : null,
  }));
  (room.walls || []).forEach((w, k) => platforms.push({x:w.x, y:w.y, w:w.w, h:w.h, solid:true, dx:0, dy:0, cT:0, gone:false, rT:0, appear:1,
    seed:(ci * 1000 + ri * 100 + 60 + k) * 7919, move:null, gate:!!w.hp, hp:w.hp || 0, maxHp:w.hp || 0, flash:0, lock:!!w.lock, tink:0, shake:0, glass:!!w.glass, slick:!!w.slick, ice:!!w.ice}));
  // gravity orbs (a point) and gravity lines (a band); 'set' forces a direction instead of toggling
  flips = (room.flips || []).map(f => f.w ? {...f, armed:true, t:0, line:true} : {...f, cx:f.x, cy:f.y, x:f.x - 12, y:f.y - 12, w:24, h:24, armed:true, t:0, line:false});
  mechLoad();   // v64 : contrepoids, herses, ponts-levis, dalles, cibles, mâchicoulis (05g_mecanismes.js)
  solids = platforms.filter(p => p.solid);
  enemies = (room.enemies || []).map(e => ({...e, off:e.from, dir:1, w:24, h:18, x:0, y:0, alive:true, t:Math.random()*6}));
  // v0.10.01 : posés tout de suite sur leur plateforme (sous la démo d'un boss rien n'est mis à jour : ils restaient dans le coin de l'écran)
  for(const e of enemies){ const p = platforms[e.on]; if(p){ e.x = p.x + e.off; e.y = e.ceil ? p.y + p.h : p.y - e.h; } }
  bats = (room.bats || []).map(b => ({...b, x0:b.x, y0:b.y, t:Math.random()*6, w:24, h:16, alive:true, face:1}));
  turrets = (room.turrets || []).map(t => ({...t, w:24, h:24, t:Math.floor(Math.random()*t.rate), hp:t.hp || 3, maxHp:t.hp || 3, alive:true, flash:0}));
  springs = (room.springs || []).map(s => ({x:s.x, y:s.y - 10, w:20, h:10, base:s.y, t:0, anim:0}));
  springRiders(); colonnesLoad();   // v0.10.01 : un ressort suit sa plateforme (05_mise_a_jour.js)
  spikes = (room.spikes || []).map(s => ({...s}));
  spikeRiders();   // v64 : piques posées sur une plateforme mobile : elles bougent avec elle (05_mise_a_jour.js)
  fires = []; fireTold = false;
  checkpoints = (room.checkpoints || []).map(c => ({x:c.x, y:c.y, active:false, raise:0, ceil:!!c.ceil}));
  signs = (panneauxVus() ? room.signs || [] : []).map(s => ({...s, show:0}));
  npcs = (room.npcs || []).map(n => ({...n, t:Math.random() * 6, blink:0, near:0}));
  nearNpc = null; talk = null; cine = null; fightPop = 0; heartFill = null; camZoom.z = 1;
  // le tuto d'un boss (bossDemo) laissé ouvert (fenêtre quittée → pause → menu) ne suit pas XELIAX dans une autre salle :
  // avant, il figeait la partie suivante (step s'arrête tant qu'il est ouvert) et le dessin plantait hors d'une salle de boss
  bossDemo = null; stompStop = 0;
  // already-collected coins / power-ups stay collected when a room is reloaded after a game over
  coins = (room.coins || []).map(([x, y], i) => ({x, y, id:`c${ci}-${ri}-${i}`, got:collected.has(`c${ci}-${ri}-${i}`), t:Math.random()*6}));
  powerUps = (room.powerUps || [])
    .map((p, i) => ({...p, id:`p${ci}-${ri}-${i}`, w:20, h:20, got:false}))
    .filter(p => !collected.has(p.id))
    .filter(p => !(p.type === 'doubleJump' && hasDJ) && !(p.type === 'shoot' && canShoot) && !(p.type === 'gem' && chGem) && !(p.type === 'wall' && hasWall) && !(p.type === 'dash' && hasDash));
  door = room.door ? {...room.door, w:26, h:40, shake:0, glow:0} : null;
  boss = room.boss ? makeBoss(room.boss) : null;
  bullets = []; shots = []; key = null; hasKey = false;
  if(room.keyAt) key = {x:room.keyAt.x - 17, y:room.keyAt.y - 8, w:34, h:16, got:false, kind:'key'};
  if(room.finale && !room.boss) key = {x:room.keySpot.x - 17, y:room.keySpot.y - 8, w:34, h:16, got:false, kind:'ficelle', gold:room.gold || false};
  idleReset();
  if(room.armed) canShoot = true;
  lavaY = room.lava ? room.lava.start : 1e9; launch = null;
  lavaDelay = room.lava ? room.lava.delay : 0; lavaT = 0;
  phaseT = 0;
  gdir = room.startG || 1;
  checkpoint = {x:room.start.x, y:room.start.y, g:gdir};
  particles = []; popups = [];
  exitT = 0; exitKind = null; anim.exit = 0; anim.joyT = 0; finaleT = 0; steal = null; anim.lid = 0;
  djOrb = null;   // v54 : la bulle du double saut d'une cinématique interrompue (pause → menu) ne reste pas dessinée ailleurs
  hud.bossShown = hud.bossTrail = 1;
  makeAmbient();

  player.invuln = 0;   // v61 : l'invincibilité de la fin de la saison 1 (9999 images) ne suit plus XELIAX dans le chapitre suivant
  resetPlayer();
  snapCamera();
  bannerT = ri === 0 ? 240 : 150;
  if(room.shootUp && !room.boss) showToast('Pendant ce combat, tes tirs partent vers le haut.', 170);
  if(boss) startCine('intro');   // every boss makes an entrance before the fight starts
  if(boss && !srOneHit()) heartFill = 0;   // v55 : cœurs vides pendant la présentation, ils se remplissent juste après (startReady)
  if(boss && state === 'play') maybeBossDemo(false);   // déjà mort contre lui : comment le battre
  if(djScene){ bannerT = 0; startCine('dj'); }    // the magpie snatches the double jump and drops it into the gorge
  giftRoom();   // salle `giftAll` : tous les pouvoirs rendus (05f_cadeau_pouvoirs.js)
}

function makeBoss(def){
  const b = {...def, maxHp:def.hp, hitT:0, inv:0, alive:true, fleeing:false, vx:1.8, vy:1.4, phase:1};
  b.enrage = (def.mode === 'slime' || def.mode === 'swoop') ? 1 : def.mode === 'arena' ? 2 : Math.round(def.hp * 0.35);
  if(def.mode === 'arena') b.fireT = 90;
  if(def.mode === 'ascent') b.fireT = 160;
  if(def.mode === 'slime'){ b.y = FLOOR - b.h; b.onGround = true; b.hopT = 90; b.hops = 0; b.squash = 0; b.vx = 0; b.vy = 0; }
  if(def.mode === 'swoop'){ b.state = 'hover'; b.stT = 200; b.fireT = 80; b.vy = 0; }
  if(S2_BOSS.has(def.mode)){ b.enrage = 2; setupS2Boss(b); }
  return b;
}

function resetPlayer(){
  gdir = checkpoint.g || 1;
  Object.assign(player, {
    x:checkpoint.x, y:checkpoint.y, vx:0, vy:0, onGround:false, standingOn:null,
    coyote:0, buffer:0, usedDJ:false, sx:1, sy:1, dead:false, noCut:false, hurtT:0, held:false, slam:false,
    wallSide:0, wallT:0, wallLock:0, sliding:false, dashT:0, dashDY:0, dashReady:true, dashCD:0, dashBuf:0, ghosts:[],
    djWait:0, shotBuf:0, dashWant:0, dashWantD:0, feetTop:1e9,
  });
  for(const o of flips){ o.armed = !overlap(player, o); }
  for(const p of platforms) if(p.fall){ p.x = p.ox; p.y = p.oy; p.fT = 0; p.fvy = 0; p.loose = !!p.free; p.landT = 0; p.gone = false; p.appear = 0; p.px = p.x; p.py = p.y; }
  anim.gv = gdir;
  player.px = player.x; player.py = player.y;
  anim.pvx = 0; anim.pvy = 0; anim.spin = 0;
}

function startChapter(ci, advancing){
  const g = CHAPTERS[ci].grants || {};
  hasDJ = advancing ? (hasDJ || !!g.dj) : !!g.dj;
  canShoot = !!g.shoot;
  hasWall = advancing ? (hasWall || !!g.wall) : !!g.wall;
  hasDash = advancing ? (hasDash || !!g.dash) : !!g.dash;
  lives = advancing ? Math.max(lives, startLives()) : startLives();
  chStartTime = elapsed; chCoins = 0; chGem = false;
  if(CHAPTERS[ci].bonus){ srReset(); lives = 99; }
  collected = new Set();
  chCoinsTotal = CHAPTERS[ci].rooms.reduce((a, r) => a + (r.coins || []).length, 0);
  loadRoom(ci, 0);
}

function newRun(ci){
  save.seen[ci] = true; VOIX.debut = true; VOIX.etoiles = false;
  score = 0; elapsed = 0; timerRunning = false; continues = 0;
  runFromStart = ci === 0 || ci === S2_FIRST;
  save.lastSeason = seasonOf(ci);
  if(seasonOf(ci) === 2 && !save.s2Seen) save.s2Seen = true;
  persist();
  particles = [];
  hasDJ = false; hasWall = false; hasDash = false; lives = startLives(); hud.lastLives = lives;
  startChapter(ci, false);
  setState('play');
  fade = 1; fadeDir = -1;
}

function transition(fn){ if(fadeDir > 0) return; pendingAction = fn; fadeDir = 1; }

function toMenu(){
  setState('title');
  timerRunning = false;
  const c = CHAPTERS[chIndex];
  if(c && c.bonus){ menu.page = 'bonus'; menu.sel.bonus = Math.max(0, BONUS_CH.indexOf(chIndex)); menuSel = defaultChapter(); }
  else { refreshMainCh(); menu.page = 'chapters'; menuSel = c && isUnlocked(chIndex) && MAIN_CH.includes(chIndex) ? chIndex : defaultChapter(); }
  menu.from = null; menu.t = 1; menu.drag = null; menu.down = null; menu.splash = null;
  loadRoom(menuSel, 0);
  menu.scroll = appPos(appIndex(menuSel));
  if(clearInfo && clearInfo.bonusNew){ clearInfo.bonusNew = false; showToast('Le défi final t\'attend dans les Paramètres.', 220); }
  fade = 1; fadeDir = -1;
}

// v61 : quitter un chapitre en cours (pause → menu) retient la salle (save.resume[chapitre]) : rejouer ce chapitre
// y ramène, au début de la salle (salle de boss : début du combat, phase 1). Pas dans les bonus (speedrun).
// Quitter après un game over hors boss : le chapitre repart du début, comme si on avait appuyé sur « recommencer ».
function keepResume(){
  const c = CHAPTERS[chIndex], e = roomEntry;
  if(!c || c.bonus || !e || e.ci !== chIndex || e.ri !== rIndex) return;
  if(!save.resume || typeof save.resume !== 'object') save.resume = {};
  if(rIndex === 0 || (state === 'over' && !room.boss)){ delete save.resume[chIndex]; persist(); return; }
  // comme « recommencer la salle » : les pièces ramassées restent, un pouvoir pris dans cette salle est à reprendre
  const got = new Set(collected);
  (room.powerUps || []).forEach((p, i) => { const id = `p${chIndex}-${rIndex}-${i}`; if(p.type !== 'life' && !e.got.has(id)) got.delete(id); });
  save.resume[chIndex] = {ri:rIndex, score:e.score + 10 * Math.max(0, chCoins - e.coins), coins:chCoins, gem:e.gem, dj:e.dj, shoot:e.shoot, wall:e.wall, dash:e.dash,
    got:[...got], elapsed, chStart:chStartTime, cont:continues, run:runFromStart};
  persist();
}
function resumeChapter(ci){
  const d = save.resume && save.resume[ci];
  if(!d || !Number.isInteger(d.ri) || d.ri <= 0 || !CHAPTERS[ci].rooms[d.ri]) return false;
  let ri = d.ri;
  const rooms = CHAPTERS[ci].rooms;
  if(rooms[ri].boss && rooms[ri].boss.mode === 'ascent'){ const a = rooms.findIndex(r => r.boss && r.boss.mode === 'arena'); if(a >= 0) ri = a; }   // le Seigneur Pourpre : sa phase 1
  newRun(ci);
  const g = CHAPTERS[ci].grants || {};
  hasDJ = !!d.dj || !!g.dj; canShoot = !!d.shoot || !!g.shoot; hasWall = !!d.wall || !!g.wall; hasDash = !!d.dash || !!g.dash;
  score = d.score | 0; elapsed = +d.elapsed || 0; chStartTime = +d.chStart || 0; continues = d.cont | 0; runFromStart = !!d.run;
  chCoins = d.coins | 0; chGem = !!d.gem; collected = new Set(Array.isArray(d.got) ? d.got : []);
  loadRoom(ci, ri); if(rooms[ri].boss) VOIX.debut = false;   // (le combat a sa propre réplique)
  showToast(rooms[ri].boss ? 'Tu reprends au début du combat' : 'Tu reprends là où tu t\'étais arrêté', 150);
  return true;
}

// v1.0.1 : la 1re étoile se gagne au temps (`starTime` du chapitre, ms, choisi par l'utilisateur) ; sans starTime, il suffit de finir
const etoileTemps = (i, t) => t != null && !(CHAPTERS[i].starTime && t >= CHAPTERS[i].starTime);
const tempsCourt = ms => `${Math.floor(ms / 60000)}:${String(Math.round(ms / 1000) % 60).padStart(2, '0')}`;
function chapterClear(){
  if(save.resume) delete save.resume[chIndex];
  const t = elapsed - chStartTime;
  const prev = save.bestCh[chIndex];
  clearInfo = {time:t, coins:chCoins, total:chCoinsTotal, gem:chGem, newBest: prev == null || t < prev, bonus:!!chapter.bonus};
  if(clearInfo.newBest) save.bestCh[chIndex] = t;
  if(chIndex === STORY_END && !save.orVu && !bonusSkinsWon()) save.orDue = true;   // la couleur Or l'attend au menu (13j)
  if(chGem && !chapter.bonus) save.gems[chIndex] = true;
  // v54 : 2e étoile = chapitre fini avec toutes les pièces posées dans ses salles (pièces attrapées au tir comprises ;
  // on compte les pièces différentes ramassées, qui ne réapparaissent pas ; les pièces des ennemis abattus ne comptent pas)
  if(!chapter.bonus && [...collected].filter(id => id.startsWith(`c${chIndex}-`)).length >= chCoinsTotal) save.allCoins[chIndex] = true;
  if(chapter.bonus){
    timerRunning = false;
    srFinish(t);
    clearInfo.fast = !chapter.parTime || t <= chapter.parTime;
    // v62 : la ficelle dorée débloque deux couleurs d'un coup, l'Or et le Cristal (voir bonusSkinsWon)
    if(clearInfo.fast){ clearInfo.newSkins = !bonusSkinsWon(); save.goldFicelle = true; }
    score += 500;
    setState('chapter');
    SFX.win(); voixDit('fin');
    persist();
    return;
  }
  const s2 = chapter.season === 2;
  if(s2) save.unlocked2 = Math.max(save.unlocked2, Math.min(4, chapter.num + 1));
  else save.unlocked = Math.max(save.unlocked, Math.min(STORY_END + 2, chIndex + 2));
  if(chIndex === STORY_END || chIndex === S2_END){
    timerRunning = false;
    score += 500;
    clearInfo.season = s2 ? 2 : 1;
    if(runFromStart){
      const rk = s2 ? 'bestRun2' : 'bestRun';
      clearInfo.runBest = save[rk] == null || elapsed < save[rk];
      if(clearInfo.runBest) save[rk] = elapsed;
    }
    if(s2){ clearInfo.bonusNew = !save.s2Done; save.s2Done = true; }
    // v0.10 : fin de la saison 1 : l'annonce de la saison 2 (12d_annonce_saison2.js), puis l'écran des résultats
    if(!s2 && !DEMO) startAnnonce(); else setState('win');
  } else {
    score += 250;
    setState('chapter');
    startTeaser();   // v54 : un indice du chapitre suivant avant les résultats
  }
  SFX.win();
  VOIX.etoiles = !!SET.voix && troisEtoiles();   // ses trois étoiles : une autre réplique, aux résultats (voixTick, 01d)
  if(!VOIX.etoiles) voixDit('fin');
  persist();
}

