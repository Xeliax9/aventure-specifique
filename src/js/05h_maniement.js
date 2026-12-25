// =====================================================================
//  v0.10 : LE MANIEMENT (petites tolérances, toujours en faveur du joueur)
//  Aucune grandeur de base ne change ici (hauteur de saut, vitesse, longueur du dash : 00_bases.js). Déjà là avant :
//  saut possible 5 images après le bord (COYOTE), saut retenu 7 images (BUFFER), mur quitté depuis 5 images (WALL_COY),
//  dash retenu 6 images (DASH_BUF), saut court ou long. Ajouté ici :
//    - gauche et droite gardées ensemble : la dernière appuyée gagne (avant : il s'arrêtait) ;
//    - saut appuyé juste avant le sol : un vrai saut à l'atterrissage, sans gâcher le double saut (landSoon) ;
//    - angles : pieds, tête ou dash qui accrochent un bloc de 5 px au plus passent à côté (cornerSide, cornerHead) ;
//    - dash : la direction donnée juste après la touche compte encore (aimDash) ; collé à un mur, il part du mur (dashSide) ;
//    - tir demandé pendant la recharge : il part dès que l'arme est prête (SHOT_BUF).
//  Copie pour la vérification des salles : outils/verif/route2.js. Test : outils/tests/tests_maniement.js.
// =====================================================================
const LAND_SOON = 4;          // images : le sol est « tout près » s'il est touché d'ici là
const CORNER = 5;             // px : angle qu'on laisse passer
const DASH_AIM = 3;           // images : après le départ du dash, on peut encore corriger sa direction
const SHOT_BUF = 10;          // images : tir retenu pendant la recharge (16 images)
const CAM_BACK = 32;          // images avant la réapparition : la caméra repart vers le drapeau
const CAM_FALL = 46;          // px : avance de la caméra dans une longue chute

// -1 / 0 / 1 ; gauche et droite ensemble : la dernière appuyée
function inputDir(){
  const l = !!input.left, r = !!input.right;
  if(l && !player.hadL) player.lastDir = -1;
  if(r && !player.hadR) player.lastDir = 1;
  player.hadL = l; player.hadR = r;
  return l && r ? player.lastDir : (r ? 1 : 0) - (l ? 1 : 0);
}

// la partie d'un pique (ou de la lave) qui tue
function spikeBox(s){
  return s.side ? {x:s.side === 'left' ? s.x - 8 : s.x, y:s.y + 3, w:8, h:s.h - 6}
       : s.lava ? {x:s.x + 3, y:s.y + 2, w:s.w - 6, h:60}   // la surface dessinée est à y + 1 (drawLavaPool) : on ne meurt qu'en y entrant
       : s.down ? {x:s.x + 3, y:s.y, w:s.w - 6, h:8}
       : {x:s.x + 3, y:s.y - 8, w:s.w - 6, h:8};
}
// XELIAX tiendrait-il là, sans mur ni pique ? (m : marge de côté pour les piques, pour ne pas le poser au ras d'une rangée)
function heroFits(x, y, m = 0){
  if(x < 0 || x + player.w > room.w) return false;
  const b = {x, y, w:player.w, h:player.h}, d = {x:x - m, y, w:player.w + 2 * m, h:player.h};
  return !solids.some(w => !w.gone && overlap(b, w)) && !spikes.some(s => !s.pending && overlap(d, spikeBox(s)));
}

// double saut : toujours sa hauteur entière (même touche à peine appuyée) ; appuyé tôt, en montant, il ne perd rien
function doubleJump(){
  player.vy = (DJ_V + Math.min(0, player.vy * gdir) * 0.3) * gdir; player.usedDJ = true; player.noCut = true; player.dashT = 0; player.djWait = 0;
  player.sx = 0.8; player.sy = 1.2;
  anim.spin = 0.001;
  const fy = gdir > 0 ? player.y + player.h : player.y;
  airRing(player.x + player.w/2, fy, POWER_COLORS.doubleJump, 4, 24, 16);   // v0.10.01 : anneau d'air aplati (07c_effets.js)
  burst(player.x + player.w/2, fy, 8, POWER_COLORS.doubleJump, 2, 22, 0.05, 2.5, 'star');
  SFX.flip(); voixDit('saut');
}

// il tombe et touche un sol sûr d'ici LAND_SOON images ? (sinon, ou s'il y a un danger à l'arrivée : double saut tout de suite)
function landSoon(){
  const G = gdir;
  let v = player.vy * G, x = player.x, feet = G > 0 ? player.y + player.h : -player.y;
  if(v <= 0 || player.dashT > 0 || player.sliding) return false;
  for(let i = 0; i < LAND_SOON; i++){
    v = Math.min(v + GRAVITY, MAX_FALL); x += player.vx;
    const was = feet; feet += v;
    for(const list of [platforms, solids]) for(const p of list){
      if(p.gone || !(x + player.w > p.x + 2 && x < p.x + p.w - 2)) continue;
      const top = G > 0 ? p.y : -(p.y + p.h);
      if(was > top + 1 || feet < top) continue;
      if(p.crumble && p.cT > 30) return false;                                   // elle va lâcher
      if(room.hotFloor && boss && boss.alive && p.y >= room.hotFloor.y - 1) return false;   // le sol brûle
      const y = G > 0 ? p.y - player.h : p.y + p.h, near = {x:x - 14, y:y - 14, w:player.w + 28, h:player.h + 28};
      if(spikes.some(s => !s.pending && overlap(near, spikeBox(s)))) return false;
      if(room.lava && y + player.h > lavaY - 20) return false;
      return !(enemies.some(e => e.alive && overlap(near, e)) || bats.some(e => e.alive && overlap(near, e)) || turrets.some(e => e.alive && overlap(near, e))
        || bullets.some(e => !e.dead && overlap(near, e)) || (boss && boss.alive && overlap(near, boss)) || fires.some(f => overlap(near, {x:f.x, y:FLOOR - 12, w:f.w, h:12})));
    }
  }
  return false;
}

// le plus haut où ses pieds sont passés depuis qu'il a quitté le sol (G = sens de la gravité)
function trackFeet(G){
  const f = G > 0 ? player.y + player.h : -player.y;
  player.feetTop = player.onGround ? f : Math.min(player.feetTop, f);
}
// de côté : les pieds à 5 px au plus sous le dessus du bloc (en tombant ou en dash), il monte dessus au lieu de s'y cogner,
// mais seulement si ses pieds sont passés plus haut pendant ce saut : ça rattrape un saut trop court, jamais un saut trop bas
// (sinon un double saut gagnerait 5 px et des marches prévues trop hautes s'ouvriraient) ;
// en dash tout droit, pareil pour la tête qui accroche le bas d'un bloc
function cornerSide(w){
  const G = gdir, up = w.y - player.h, under = w.y + w.h;
  if(player.vy * G < 0) return false;
  const feet = G > 0 ? player.y - up : under - player.y, head = G > 0 ? under - player.y : player.y - up;
  let y = null;
  if(feet > 0 && feet <= CORNER && player.feetTop <= (G > 0 ? w.y : -under)) y = G > 0 ? up : under;
  else if(player.dashT > 0 && !player.dashDY && head > 0 && head <= CORNER) y = G > 0 ? under : up;
  if(y === null || !heroFits(player.x, y, 30)) return false;
  player.y = y; player.vy = 0;
  return true;
}
// la tête qui accroche un angle de 5 px au plus : il glisse à côté et continue de monter
// (pas quand il court vers le bloc : il veut passer dessous)
function cornerHead(w, prevTop, prevBottom){
  if(!(gdir > 0 ? player.vy < 0 && prevTop >= w.y + w.h - 0.5 : player.vy > 0 && prevBottom <= w.y + 0.5)) return false;
  const l = player.x + player.w - w.x, r = w.x + w.w - player.x;
  const x = l <= CORNER && player.vx <= 0.5 ? w.x - player.w : r <= CORNER && player.vx >= -0.5 ? w.x + w.w : null;
  if(x === null || !heroFits(x, player.y)) return false;
  player.x = x;
  return true;
}

// collé à un mur et poussant dessus, un dash dans le mur ne servirait à rien : il part de l'autre côté
function dashSide(d){
  if(!(hasWall && player.sliding && d === player.wallSide)) return d;
  player.vx = 0;   // (il poussait encore vers le mur : le dash s'y arrêterait tout de suite)
  return -d;
}
// dash à peine parti et direction changée : touche du dash une ou deux images avant la flèche
function aimDash(dir){
  if(DASH_T - player.dashT >= DASH_AIM) return;
  const ud = dashUpDown();
  // seulement s'il est parti sans flèche tenue : une direction choisie n'est jamais retournée (recul juste après un dash)
  if(dir && !player.dashAim && dir === -player.dashDir){ player.dashDir = player.dashAim = dir; player.facing = dir; player.dashT = DASH_T; }
  if(ud && !player.dashDY && ud !== player.dashAimUD && !input.jumpPressed && !(player.onGround && ud === gdir)){
    player.dashDY = ud; player.dashReady = false; player.sx = 0.85; player.sy = 1.2;
  }
}
