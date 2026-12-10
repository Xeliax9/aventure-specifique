// =====================================================================
//  LE CADEAU : TOUS LES POUVOIRS (salle `giftAll:true`, ex. « Le Grand Sommet » du bonus Les Étoiles)
//  À la première entrée dans la salle (depuis la salle d'avant), une courte cinématique (~2,5 s, passable
//  dès la deuxième fois) : quatre orbes apparaissent en arc au-dessus de XELIAX, chacune avec son nom
//  (Double saut, Super tir, Escalade, Dash), puis foncent une par une dans XELIAX (éclat, son, petit rebond) ;
//  enfin « Tous tes pouvoirs ! ».
//  Le chrono s'arrête pendant la cinématique, puis tant que le joueur ne bouge pas (il reprend au premier
//  mouvement : voir update, 05_mise_a_jour.js) ; la lave attend aussi (giftHold, dans updateWorld).
//  Mort : retour au drapeau, les pouvoirs restent (ce sont des variables globales, rien à refaire).
//  R (srRestart) : le défi repart de la salle 1, avec seulement les pouvoirs du chapitre (`grants`).
//  Pause > « Recommencer la salle » : les pouvoirs sont rendus d'un coup, sans cinématique, le chrono tourne.
// =====================================================================
const GIFT_POWERS = [
  {type:'doubleJump', name:'Double saut', dx:-108, dy:-46},
  {type:'shoot',      name:'Super tir',   dx:-38,  dy:-80},
  {type:'wall',       name:'Escalade',    dx:38,   dy:-80},
  {type:'dash',       name:'Dash',        dx:108,  dy:-46},
];
const GIFT_DUR = 150, GIFT_IN = 6, GIFT_STAGGER = 7, GIFT_POP = 14;   // apparition des orbes, une par une
const GIFT_FLY0 = 46, GIFT_GAP = 15, GIFT_FLIGHT = 12;                // départ de la 1re orbe, écart, durée du vol
const GIFT_TEXT = GIFT_FLY0 + 3 * GIFT_GAP + GIFT_FLIGHT + 2;         // « Tous tes pouvoirs ! »
const GIFT_DUR_REDUCED = 100, GIFT_GRANT_REDUCED = 40;                // « Animations réduites » : tout d'un coup, sans vol
const gift = {
  ax:0, ay:0,            // centre de XELIAX au début de la cinématique (monde) : l'arc des orbes s'y accroche
  got:[false, false, false, false],   // orbes déjà absorbées
  waiting:false,         // cinématique finie, le chrono attend le premier mouvement (rappel affiché)
};

function giftSetPower(type){
  if(type === 'doubleJump') hasDJ = true;
  else if(type === 'shoot') canShoot = true;
  else if(type === 'wall') hasWall = true;
  else if(type === 'dash') hasDash = true;
}
function giftAllPowers(){ for(const p of GIFT_POWERS) giftSetPower(p.type); }

// appelé à la fin de loadRoom
function giftRoom(){
  gift.waiting = false; gift.got = [false, false, false, false];
  // v64 : salle `allPowers` (« La Partition des Étoiles », après le Grand Sommet) : tous les pouvoirs, sans cinématique
  // (déjà rendus dans la salle d'avant ; utile quand on y entre directement : test admin, éditeur)
  if(room && room.allPowers) giftAllPowers();
  if(!room || !room.giftAll) return;
  if(state !== 'play'){ giftAllPowers(); return; }   // pause > recommencer la salle : sans cinématique, le chrono continue
  // le temps intermédiaire de la salle d'avant est déjà pris (srSplit, au début de loadRoom) : le chrono s'arrête ici
  timerRunning = false;
  bannerT = 0;          // le nom de la salle viendra après la cinématique
  gift.ax = clamp(player.x + player.w / 2, 150, (room.width || W) - 150); gift.ay = player.y + player.h / 2;   // l'arc et les noms restent dans l'écran (départ près d'un bord)
  startCine('gift');
  cine.dur = REDUCED ? GIFT_DUR_REDUCED : GIFT_DUR;
  cine.bandY = 124;   // v64 : sous le chrono et ses temps intermédiaires
}

// les orbes : temps d'apparition et d'impact de l'orbe i
function giftFlyAt(i){ return GIFT_FLY0 + i * GIFT_GAP; }
function giftHitAt(i){ return REDUCED ? GIFT_GRANT_REDUCED : giftFlyAt(i) + GIFT_FLIGHT; }

// une orbe arrive dans XELIAX
function giftAbsorb(i, quiet){
  if(gift.got[i]) return;
  gift.got[i] = true;
  const p = GIFT_POWERS[i], col = POWER_COLORS[p.type];
  giftSetPower(p.type);
  const hx = player.x + player.w / 2, hy = player.y + player.h / 2;
  if(quiet) return;
  burst(hx, hy, REDUCED ? 6 : 14, col, 2.6, 30, 0.04, 3, 'star');
  ring(hx, hy, col, 6, 44, 24);
  sparkle(hx, hy - 6, 6, '#ffffff');
  tone(587 * Math.pow(1.19, i), 0.14, 'triangle', 0.05, 880 * Math.pow(1.19, i));
  addShake(2);
  setFace(anim, 'o', 18);
  // petit rebond de joie (dans le sens de la gravité)
  player.sx = 0.8; player.sy = 1.25;
  if(player.onGround && !REDUCED){ player.vy = -2.4 * gdir; player.onGround = false; }
}

// pendant la cinématique (updateCine)
function updateGift(c){
  const t = c.t;
  if(REDUCED){
    if(t === GIFT_GRANT_REDUCED){ for(let i = 0; i < 4; i++) giftAbsorb(i, i > 0); SFX.power(); }
  } else {
    for(let i = 0; i < 4; i++){
      if(t === GIFT_IN + i * GIFT_STAGGER) tone(440 * Math.pow(1.12, i), 0.08, 'sine', 0.03, 660 * Math.pow(1.12, i));   // l'orbe apparaît
      const f = t - giftFlyAt(i);
      if(f >= 0 && f < GIFT_FLIGHT && f % 2 === 0){   // une traînée d'étincelles derrière l'orbe qui fonce
        const [x, y] = giftOrbPos(i, t);
        particles.push({x, y, vx:0, vy:0, life:14, max:14, color:POWER_COLORS[GIFT_POWERS[i].type], grav:0, size:2.4, type:'dot'});
      }
      if(t === giftHitAt(i)) giftAbsorb(i, false);
    }
    if(t === GIFT_TEXT){
      SFX.power();
      const hx = player.x + player.w / 2, hy = player.y + player.h / 2;
      ring(hx, hy, '#ffffff', 8, 70, 30);
      burst(hx, hy, 16, '#ffd54a', 3, 40, 0.03, 3, 'star');
      setFace(anim, 'smile', 80);
    }
  }
}

// fin de la cinématique (finishCine) : tout est rendu, même si on l'a passée
function giftEnd(){
  for(let i = 0; i < 4; i++) giftAbsorb(i, true);
  gift.waiting = true;
  bannerT = 150;
}

// la lave et le chrono attendent le premier mouvement
function giftHold(){ return !!(room && room.giftAll && !timerRunning && !finaleT); }
// le joueur a bougé : le chrono reprend (appelé par update)
function giftGo(){ gift.waiting = false; }

// position (monde) de l'orbe i à l'instant t
function giftOrbPos(i, t){
  const p = GIFT_POWERS[i];
  const x0 = gift.ax + p.dx, y0 = gift.ay + p.dy + Math.sin(frame * 0.08 + i) * 2.5;
  const f = t - giftFlyAt(i);
  if(REDUCED || f <= 0) return [x0, y0];
  const k = clamp(f / GIFT_FLIGHT, 0, 1), e = k * k;   // elle accélère en fonçant
  const x1 = player.x + player.w / 2, y1 = player.y + player.h / 2;
  return [lerp(x0, x1, e), lerp(y0, y1, e) - Math.sin(k * Math.PI) * 16];
}

// la cinématique (drawCine) : pas de bandes noires, le chrono reste visible
function drawGift(c){
  const t = c.t, ox = viewX, oy = viewY;
  for(let i = 0; i < 4; i++){
    if(gift.got[i]) continue;
    const p = GIFT_POWERS[i], col = POWER_COLORS[p.type];
    let s, a;
    if(REDUCED){ s = 1.3; a = clamp(t / 12, 0, 1); }
    else {
      const k = clamp((t - GIFT_IN - i * GIFT_STAGGER) / GIFT_POP, 0, 1);
      if(k <= 0) continue;
      const f = t - giftFlyAt(i);
      s = 1.3 * easeOutBack(k) * (f > 0 ? 1 - clamp(f / GIFT_FLIGHT, 0, 1) * 0.5 : 1);
      a = 1;
    }
    const [wx, wy] = giftOrbPos(i, t), x = wx - ox, y = wy - oy;
    ctx.save(); ctx.globalAlpha = a;
    // l'icône du pouvoir (la même que dans les niveaux), un peu plus grande ; v64 : plus de halo en dégradé autour
    ctx.translate(x, y); ctx.scale(s, s);
    drawPowerUp({type:p.type, x:-10, y:-10});
    ctx.restore();
    // le nom, au-dessus de l'orbe (il s'efface quand elle part)
    const la = a * clamp((t - GIFT_IN - i * GIFT_STAGGER - 6) / 10, 0, 1) * (1 - clamp((t - giftFlyAt(i)) / 6, 0, 1));
    if(la > 0){
      ctx.save(); ctx.globalAlpha = la;
      ctx.font = `700 12px ${FU}`; cartTab(p.name, x - (ctx.measureText(p.name).width + 18) / 2, y - 42, col);   // v0.10 : un onglet à la couleur du pouvoir
      ctx.restore();
    }
  }
  // le texte
  const from = REDUCED ? GIFT_GRANT_REDUCED : GIFT_TEXT;
  const a = clamp((t - from + 4) / 14, 0, 1) * clamp((c.dur - t) / 16, 0, 1);
  if(a > 0){
    const cy = c.bandY, rise = REDUCED ? 1 : easeOutCubic(clamp((t - from + 4) / 20, 0, 1));
    ctx.save(); ctx.globalAlpha = a;
    // v64 : cartouche plein (plus de bande en dégradé) ; le titre jaune est le seul accent
    titleCard({cx:W / 2, cy, title:'Tous tes pouvoirs !', size:28, col:CART.sel, rise:(1 - rise) * 6,
      sub:'Double saut, super tir, escalade et dash : le chrono reprend quand tu bouges', subCol:CART.soft});
    ctx.restore();
  }
  if(c.skippable && !c.skip && t > 20) drawSkipHint(H - 6);   // consigne commune (12_fin_saison2.js)
}

// après la cinématique, tant que le chrono attend : un petit rappel fixe (drawCine, sans cinématique)
// v64 : un cartouche plein au lieu d'un texte contouré qui pulsait
function drawGiftHint(){
  if(!gift.waiting || state !== 'play' || !giftHold() || player.dead) return;
  const text = 'Le chrono reprend quand tu bouges';
  ctx.font = `700 13px ${FU}`;
  const w = ctx.measureText(text).width + 34;
  ctx.save();
  cartouche(W / 2 - w / 2, 136, w, 26, {d:3});   // sous le titre de salle (y 78-124), qui s'affiche en même temps
  txt(text, W / 2 + 3, 153.5, 13, CART.cream, 700);
  ctx.restore();
}
