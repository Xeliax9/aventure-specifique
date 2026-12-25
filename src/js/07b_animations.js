// =====================================================================
//  ANIMATIONS ET EFFETS de XELIAX et des ennemis ordinaires (v0.10)
//  Rien que du dessin : ni physique, ni boîte de collision, ni durée de jeu. `player` et les ennemis sont lus, jamais
//  déplacés ; tout passe par `anim` (pose de XELIAX) et par les particules (plafonnées par PART_MAX).
// =====================================================================

// ---------------------------------------------------------------- la poussière, aux couleurs du sol
// c : les deux teintes du nuage, b : les petits débris (brins d'herbe, éclats, paille…) des gros appuis
// v0.10.01 : k : la forme de ces débris (07c_effets.js, fxBits), s : l'ampleur du nuage (le sable vole, la pierre à peine)
const SOLS = {
  hills:{c:['#e6d2a6', '#cfae78'], b:['#5fbf46', '#3f9f3a', '#8a6238'], k:['blade', 'blade', 'chip'], s:1},
  cave:{c:['#a9c3cb', '#7f9fab'], b:['#63e6c4', '#706e9b'], k:['chip', 'sand'], s:0.9},
  tower:{c:['#f3d9c4', '#d9b49c'], b:['#c48a6a', '#8f5f52'], k:['chip', 'sand'], s:1},
  fortress:{c:['#a8959f', '#83707d'], b:['#ff9a3c', '#6d5a67', '#8a7683'], k:['chip', 'dot', 'chip'], s:0.9},
  ascent:{c:['#b8968a', '#8f7068'], b:['#ff8a3c', '#5f4d5a', '#ffb347'], k:['dot', 'chip', 'dot'], s:0.9},
  night:{c:['#c9c3ee', '#9c94cf'], b:['#8f86d8', '#ffffff'], k:['chip', 'star'], s:0.9},
  sky:{c:['#ffffff', '#dcebff'], b:['#ffffff', '#cfe2ff'], k:['flake'], s:1.2},
  canyon:{c:['#f2c79a', '#dfa572'], b:['#c9744a', '#e8b27c', '#d99a68'], k:['sand', 'sand', 'chip'], s:1.35},
  ice:{c:['#ffffff', '#d8efff'], b:['#ffffff', '#c4e8ff'], k:['flake', 'flake', 'shard'], s:1.15},
  nest:{c:['#e2cc9c', '#c4a56c'], b:['#e3c069', '#b98f3e', '#8f6a34'], k:['straw', 'straw', 'chip'], s:0.95},
};
const solOf = () => SOLS[decoOf()] || SOLS.hills;
// un petit nuage rond, dessiné DERRIÈRE XELIAX (drawDustBack) : il ne cache jamais ses pattes
function solPuff(x, y, vx, vy, size, life){
  fxAdd('sol', x, y, vx, vy, life, solOf().c[Math.random() < 0.6 ? 0 : 1], size, 0, 0, 0, 0.9);
}
function solBits(x, y, n, g){
  const b = solOf().b;
  for(let i = 0; i < n; i++) particles.push({x:x + (Math.random() - 0.5) * 16, y:y - g * 2, vx:(Math.random() - 0.5) * 2.6, vy:-g * (1.2 + Math.random() * 1.6),
    life:24 + Math.random() * 8, max:32, color:b[i % b.length], grav:0.16 * g, size:1.6 + Math.random() * 1.3, type:'crumb', rot:Math.random() * TAU, vr:(Math.random() - 0.5) * 0.5});
}
// tout ce qui passe derrière XELIAX : poussière, fumée, morceaux de blocs (fxPass, 07c_effets.js)
function drawDustBack(){ fxPass(true); }
const heroFeet = () => gdir > 0 ? player.y + player.h : player.y;
// l'atterrissage : deux gerbes rasantes qui s'écartent, d'autant plus larges que la chute était haute
function heroLand(impact){
  const x = player.x + player.w / 2, y = heroFeet(), n = impact > 9 ? 4 : impact > 6 ? 3 : 2;
  for(const s of [-1, 1]) for(let i = 0; i < n; i++)
    solPuff(x + s * (6 + i * 3 * Math.random()), y - gdir * (1 + Math.random() * 2), s * (0.5 + i * 0.6 + Math.random() * 0.5) * (0.7 + impact / 20), -gdir * (0.1 + Math.random() * 0.7) * (i ? 1 : 1.6), [3.4, 2.4, 1.7, 1.3][i] * (0.8 + Math.random() * 0.4) + impact * 0.06, 15 + i * 3 + Math.random() * 5);   // le plus gros près des pattes, les petits partent loin
  if(impact > 9.8 && !REDUCED){ if(Math.abs(player.vx) < 1) anim.lid = 0.85; airRing(x, y, solOf().c[0], 5, 14 + impact * 1.6, 14); }   // v0.10.01 : grosse chute : il ferme les yeux, l'air s'écarte à ses pattes
  if(impact > 8) solBits(x, y, 4, gdir);
  anim.choc = clamp((impact - 4) / 7.5, 0, 1); anim.chocT = anim.chocM = Math.round(8 + 18 * anim.choc);   // la réception dure selon la hauteur (dessin seulement : il peut repartir tout de suite)
  if(impact > 5) for(const s of [-1, 1]) fxBits(x + s * 8, y, impact > 9 ? 4 : 2, gdir, s * 0.9);   // v0.10.01 : la matière du sol jaillit
}
// la course : un petit nuage à chaque foulée ; dérapage quand il change de sens
let heroStepN = 0;
function heroRun(dir){
  if(!player.onGround) return;
  const v = player.vx, s = Math.sign(v), x = player.x + player.w / 2, y = heroFeet(), n = Math.floor(anim.legPhase / Math.PI);
  if(dir && dir === -s && Math.abs(v) > 1.4){
    if(frame % 2 === 0) solPuff(x + s * 9, y - gdir * 1.5, s * (0.8 + Math.random()), -gdir * Math.random() * 0.6, 2.4 + Math.random() * 1.2, 18);
  } else if(n !== heroStepN && Math.abs(v) > 1) solPuff(x - s * 7, y - gdir * 1.5, -v * 0.16, -gdir * (0.15 + Math.random() * 0.35), 1.7 + Math.random() * 1.1, 17);
  if(n !== heroStepN && Math.abs(v) > 2) fxBits(x - s * 6, y, 1, gdir, -v * 0.18, 0.7);   // v0.10.01 : une foulée = un brin, un grain, un flocon…
  heroStepN = n;
}

// ---------------------------------------------------------------- la pose de XELIAX
// Étirement et écrasement à ressort : `player.sx / sy` donnent le choc (saut, atterrissage, rebond…), le ressort le
// rend avec un petit dépassement ; pendant un dash, une chute ou une charge, il tient une forme.
function heroSquash(a, p){
  if(REDUCED || a.qx === undefined){ a.qx = a.sx = p.sx; a.qy = a.sy = p.sy; a.qvx = a.qvy = 0; a.psx = p.sx; a.psy = p.sy; return; }
  if(Math.abs(p.sx - a.psx) > 0.09 || Math.abs(p.sy - a.psy) > 0.09){ a.qx = p.sx; a.qy = p.sy; a.qvx = a.qvy = 0; }
  a.psx = p.sx; a.psy = p.sy;
  // v0.10.01 : le départ d'un dash le fait jaillir (étincelles et souffle derrière lui), sa fin le tasse en avant ; un tir le secoue
  const dash = p.dashT > 0;
  if(dash && !a.dash0){
    const cx = p.x + p.w / 2, cy = p.y + p.h / 2, d = p.dashDir || 1, v = p.dashDY || 0;
    fxSparks(cx - d * 8, cy - v * 8, 6, POWER_COLORS.dash, 3.4, -d * 0.8, -v * 0.8);
    if(p.onGround) for(let i = 0; i < 3 && fxPlace(); i++) fxAdd('sol', cx - d * (6 + i * 4), heroFeet() - gdir * 2, -d * (1.4 + i * 0.7 + fxR() * 0.5), -gdir * (0.2 + fxR() * 0.5), 18 + i * 3, solOf().c[i & 1], 3 - i * 0.5, 0, 0, 0, 0.9);
  } else if(!dash && a.dash0){ a.qvx -= 0.09; a.qvy += 0.09; }
  a.dash0 = dash;
  let tx = 1, ty = 1;
  if(p.dashT > 0){ tx = 1.22; ty = 0.84; }
  else if(p.sliding){ tx = 0.93; ty = 1.06; }
  else if(!p.onGround){ const f = clamp((p.vy * gdir - 3) * 0.018, 0, 0.12); ty += f; tx -= f * 0.7; }
  else if(canShoot && p.charge > 10){ const k = Math.min(1, p.charge / CHARGE_FULL); tx += 0.07 * k; ty -= 0.09 * k; }
  a.qvx = (a.qvx + (tx - a.qx) * 0.22) * 0.74; a.qvy = (a.qvy + (ty - a.qy) * 0.22) * 0.74;   // v0.10.01 : un rebond de plus, plus vif
  a.qx += a.qvx; a.qy += a.qvy; a.sx = a.qx; a.sy = a.qy;
}
// ce que regarde XELIAX à l'arrêt : le boss, sinon l'ennemi le plus proche (cherché 6 fois par seconde)
let heroEye = null;
function heroWatch(){
  if(frame % 10 === 0){
    heroEye = boss && boss.alive ? boss : null;
    if(!heroEye){
      let best = 150 * 150;
      for(const l of [enemies, bats, turrets]) for(const e of l){
        if(!e.alive) continue;
        const dx = e.x - player.x, dy = e.y - player.y, d = dx * dx + dy * dy;
        if(d < best){ best = d; heroEye = e; }
      }
    }
  }
  if(!heroEye || !heroEye.alive) return null;
  const dx = heroEye.x + heroEye.w / 2 - player.x - player.w / 2, dy = (heroEye.y + heroEye.h / 2 - player.y - player.h / 2) * gdir, d = Math.hypot(dx, dy) || 1;
  return {x:dx / d * 0.85 * player.facing, y:dy / d * 0.7};
}
// une attente entre 4 s et 30 s : toutes les 3 à 4 s, un petit geste (il s'étire, sautille, se retourne, éternue, danse, tape du pied, bâille, fait signe)
const FIDGET_FROM = 240, FIDGET_EVERY = 210, FIDGETS = [['stretch', 70], ['saute', 66], ['back', 80], ['atchoum', 64], ['danse', 126], ['tap', 100], ['yawn', 75], ['wave', 80]];
function heroFidget(){
  if(REDUCED || idle.phase !== '' || idle.t < FIDGET_FROM) return '';
  const u = (idle.t - FIDGET_FROM) % FIDGET_EVERY, f = FIDGETS[Math.floor((idle.t - FIDGET_FROM) / FIDGET_EVERY) % FIDGETS.length];
  anim.gesteT = u;
  return u < f[1] ? f[0] : '';
}
function heroPose(s){
  const fid = heroFidget(), g = anim.geste = fid, u = anim.gesteT || 0;
  s.jeu = true;
  s.charge = canShoot && player.charge > 10 ? Math.min(1, player.charge / CHARGE_FULL) : 0;
  s.dashA = player.dashT > 0 && player.dashDY ? player.dashDir * player.dashDY * gdir : 0;
  if(anim.joyT > 0){ anim.joyT--; s.joy = true; }
  if(fid === 'stretch') s.stretch = true;
  else if(fid === 'tap') s.tap = true;
  else if(fid === 'back'){ s.facing = -s.facing; s.look = {x:0.9, y:-0.1}; }   // v0.10.01 : il se retourne vraiment
  else if(fid === 'wave') s.wave = true;
  else if(fid === 'atchoum'){ if(u === 36) setFace(anim, 'hurt', 9); s.look = {x:0.2, y:-0.7}; }
  else if(fid === 'danse' || fid === 'saute'){ if(anim.faceT <= 0) setFace(anim, 'open', 4); }
  else if(fid === 'yawn'){ if(anim.faceT <= 0) setFace(anim, 'o', 12); }
  else if(s.onGround && Math.abs(s.vx) < 0.2 && !s.hurt && !s.think && !s.ko){ const l = heroWatch(); if(l) s.look = l; else if(anim.arriveT > 0) s.look = {x:anim.arriveT > 26 ? -0.95 : 0.95, y:-0.1}; }   // à peine revenu, il regarde autour de lui
  if(s.wall) s.look = {x:0.15, y:0.8};   // accroché au mur, il regarde en bas
  const bord = heroBord(s);
  if(bord){ s.look = {x:0.55 * bord * s.facing, y:0.85}; if(anim.faceT <= 0) setFace(anim, 'o', 4); }
  heroHumeur(s);   // peur, joie, fatigue (07d)
  const vif = REDUCED ? 0 : anim.chocT > anim.chocM * 0.45 && anim.choc > 0.75 && Math.abs(s.vx) < 1 ? 0.9 : s.dash ? 0.38 : s.charge ? 0.3 * s.charge : 0;   // yeux serrés à l'impact, plissés en dash et quand il charge
  const lid = vif || (fid === 'yawn' ? 0.6 : fid === 'stretch' ? 0.5 : g === 'atchoum' && u > 12 && u < 36 ? 0.7 : 0);
  if(lid || anim.lid > 0.005) anim.lid = (anim.lid || 0) + (lid - (anim.lid || 0)) * (vif ? 0.4 : 0.14); else anim.lid = 0;
  return s;
}

// au bord du vide, à l'arrêt : de quel côté il penche (-1, 1), 0 s'il est bien posé (regardé toutes les 8 images)
function heroBord(s){
  const p = player.standingOn;
  if(REDUCED || cine || !s.onGround || Math.abs(s.vx) > 0.2 || s.hurt || s.ko || s.charge || s.shooting || !p || p.gone) return anim.bord = 0;
  if(frame % 8 === 0 || !anim.bord){
    const cx = player.x + player.w / 2, d = cx < p.x + 1 ? -1 : cx > p.x + p.w - 1 ? 1 : 0, y = heroFeet() + 4 * gdir, x = cx + d * 5;
    anim.bord = d && ![platforms, solids].some(l => l.some(w => !w.gone && x > w.x && x < w.x + w.w && y > w.y && y < w.y + w.h)) ? d : 0;
  }
  return anim.bord;
}
// v0.10.01 : ce qui fait vivre XELIAX entre deux poses. Tout est du dessin : a.dx, a.dy (décalage), a.roll (bascule, autour des
// pattes au sol et du ventre en l'air), a.kx, a.ky (étirement), lus par drawHero. Rien n'attend la fin d'un geste : une touche
// appuyée agit à la même image qu'avant. s.jeu : le XELIAX qu'on joue (les autres respirent et courent, rien de plus)
function vers(a, A0, A1, L0, L1, q = 2.4){
  const l = [a.arms[0], a.arms[1], a.legs[0], a.legs[1]];
  [A0, A1, L0, L1].forEach((p, i) => { if(p) blendLimb(l[i], {a:p[0], c:p[1], amp:p[2] || 0.08, spd:0, q}); });
}
const baisse = (a, k) => a[k] > 0 ? a[k]-- : 0;
function heroVie(a, s){
  if(REDUCED || s.ko){ a.dx = a.dy = a.roll = 0; a.kx = a.ky = 1; a.gros = a.chocT = a.arriveT = 0; return; }
  const sol = !!s.onGround, vx = s.vx || 0, vy = s.vy || 0, f = s.facing || 1, m = Math.sign(vx), k = Math.min(1, Math.abs(vx) / RUN), t = a.t, court = sol && Math.abs(vx) > 0.4;
  let roll = 0, dx = 0, dy = 0, ky = 1, vite = 0.3;
  if(court){ roll = m * 0.045 * k + Math.sin(a.legPhase) * 0.045 * k; ky = 1 + (Math.abs(Math.sin(a.legPhase)) - 0.5) * 0.07 * k; }   // il roule des épaules et rebondit à chaque foulée
  else if(sol && s.sleep) ky = 1 + Math.sin(t * 0.04) * 0.035;
  else if(sol){ roll = Math.sin(t * 0.031) * 0.022; ky = 1 + a.breath * 0.018; }                                                        // il respire et se dandine d'une patte sur l'autre
  if(s.jeu){
    const p = player, cx = p.x + p.w / 2, cy = p.y + p.h / 2;
    // ---- ce qui vient d'arriver
    if(!sol && a.sol0 && vy < -4) a.sautT = 9;
    if(a.mur0 && !s.wall && !sol && p.wallLock > 0) a.murT = 15;
    if(a.dash1 && !s.dash) a.finDash = 12;
    if(a.spin1 > 0 && !a.spin) a.ouvre = 12;
    if(s.hurt && !a.mal0) for(let i = 0; i < 4 && fxPlace(); i++){ const an = -Math.PI / 2 + (i - 1.5) * 0.7; fxAdd('star', cx, cy - 8 * gdir, Math.cos(an) * 2, Math.sin(an) * 2.2 * gdir, 28, i & 1 ? '#ffffff' : '#ffe066', 4, 0.07 * gdir, an, 0.18, 0.96); }
    if(a.shootT > (a.tir0 || 0)){
      a.recul = a.ch0 >= 1 ? 1 : 0.42; a.reculT = 12; if(a.ch0 >= 1) a.gros = 12;
      if(a.ch0 >= 1){   // le super tir souffle : fumée au canon, poussière sous les pattes
        for(let i = 0; i < 3 && fxPlace(); i++) fxAdd('puff', cx + (s.up ? 0 : f * 22), cy + (s.up ? -22 * gdir : 0), (s.up ? fxS() * 0.5 : f * (0.5 + i * 0.5)), (s.up ? -gdir * (0.5 + i * 0.4) : -0.2 - fxR() * 0.4), 22 + i * 3, i ? '#ffe9b8' : '#ffffff', 5 - i, -0.01, 0, 0, 0.9);
        if(sol) for(let i = 0; i < 2 && fxPlace(); i++) fxAdd('sol', cx - f * (6 + i * 5), heroFeet() - 2 * gdir, -f * (1.2 + i * 0.8), -gdir * 0.3, 18, solOf().c[i], 3.2 - i, 0, 0, 0, 0.9);
      }
    }
    if(a.appear < 1) a.arriveT = 52; else baisse(a, 'arriveT');
    a.tir0 = a.shootT; a.ch0 = s.charge || 0; a.dash1 = s.dash; a.mur0 = s.wall; a.spin1 = a.spin; a.mal0 = s.hurt; a.sol0 = sol;
    // ---- la pose qui en découle (une seule à la fois ; le tir garde son bras)
    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0), retourne = Math.abs((a.gv === undefined ? 1 : a.gv) - gdir) > 0.2;
    let P = null;
    if(!sol && !s.wall) roll = clamp(vx * 0.014 + m * k * vy * 0.013, -0.2, 0.2);   // le nez en l'air en montant, vers le sol en tombant
    if(s.wall){ dy = Math.sin(t * 0.9) * 0.4; roll = Math.sin(t * 0.2) * 0.025; }
    else if(s.dash || s.hurt){ if(s.hurt){ roll = Math.sin(p.hurtT * 0.62) * 0.16; vite = 0.5; } else roll = 0; }
    else if(retourne) P = [[-0.9 + Math.sin(t * 0.7) * 0.5, 0.3, 0.4], [-0.7 - Math.sin(t * 0.7) * 0.5, 0.3, 0.4], [-0.95, 0.6], [0.95, -0.6]];         // la gravité change : il bat des quatre pattes
    else if(a.spin > 0){ P = [[0.7, 2.3], [0.7, 2.3], [-0.2, 2.7], [0.2, -2.7]]; roll = 0; ky = 0.93; if(t % 3 === 0 && fxPlace()){ const an = a.spin * TAU * f; fxAdd('star', cx + Math.cos(an) * 17, cy + Math.sin(an) * 17, 0, 0, 16, POWER_COLORS.doubleJump, 3, 0, an, 0.1, 1); } }   // double saut : en boule
    else if(a.murT > 0){ P = [[-0.1, 0.3], [-0.75, 0.1], [-1.2, 0.1], [-0.8, 0.5]]; roll = f * 0.24 * a.murT / 15; ky = 1.06; }                          // il se détend loin du mur, les pattes en arrière
    else if(a.ouvre > 0 && !sol) P = [[-0.35, -0.2], [-0.35, -0.2], [-0.8, 0.2], [0.8, -0.2]];                                                                // la culbute finie, il s'ouvre en étoile
    else if(a.finDash > 0){ const u = a.finDash / 12; roll = -f * 0.24 * u; ky = 1 + 0.07 * u; P = sol ? [[-0.7, 0.4], [-0.3, -0.3], [0.45, 0.2], [0.95, 0.2]] : [[-0.8, 0.5], [-0.5, -0.3], [0.3, 0.7], [0.65, 0.5]]; }   // sortie de dash : les pattes devant, il freine
    else if(a.sautT > 0) P = a.sautT > 5 ? [[1.1, 0.2], [1.1, 0.2], [-0.12, 0.1], [0.12, -0.1]] : [[-1.3, 0.2], [-1.35, 0.2], [-0.3, 0.2], [0.05, 0.1]];      // décollage : pattes tendues, puis les bras tirent vers le haut
    else if(sol && !cine && Math.abs(vx) > 0.9 && dir !== m){ const d = m * f; roll = -m * 0.17 * Math.max(0.5, k); P = [[-0.5 + Math.sin(t * 0.5) * 0.35, 0.3], [-0.4 - Math.sin(t * 0.5) * 0.35, 0.3], [0.5 * d, 0.2 * d], [0.95 * d, 0.1 * d]]; }   // freinage, demi-tour : planté sur ses pattes
    else if(a.chocT > 0 && sol && !court){
      const c = a.choc, u = a.chocT / a.chocM;
      if(u > 0.45) P = [[0.6 + 0.6 * c, -0.3], [0.5 + 0.6 * c, -0.2], [-0.7 - 0.4 * c, 1.2], [0.7 + 0.4 * c, -1.2]]; else if(c > 0.75) roll = Math.sin(a.chocT * 1.15) * 0.13;   // tassé, les mains au sol ; après une grosse chute, il se secoue
      if(u > 0.45) ky = 1 - 0.16 * c;
    }
    else if(a.bord){ const w = Math.sin(t * 0.42); P = [[-0.35 + w * 0.95, 0.2], [-0.35 - w * 0.95, 0.2], null, null]; roll = a.bord * (0.11 + Math.sin(t * 0.21) * 0.09); }   // au bord du vide : il mouline des bras
    else if(a.geste){
      const u = a.gesteT, b = Math.abs(Math.sin(u * 0.142));
      if(a.geste === 'saute'){ dy = -9 * b; ky = 0.92 + 0.14 * b; P = [[-0.3 - b, 0.3], [-0.3 - b, 0.3], [-0.2 - 0.3 * b, 0.3 + b], [0.2 + 0.3 * b, -0.3 - b]]; }
      else if(a.geste === 'danse'){ const w = Math.sin(u * 0.2), e = Math.abs(w); roll = w * 0.2; dy = -2.5 * e; ky = 1.04 - 0.1 * (1 - e); P = [[w > 0 ? -1.3 : 0.6, 0.3], [w > 0 ? 0.6 : -1.3, 0.3], [-0.2 - Math.max(0, -w) * 0.7, 0.4], [0.2 + Math.max(0, w) * 0.7, -0.4]]; }
      else if(a.geste === 'atchoum'){
        if(u < 36){ const q = u / 36; roll = -f * 0.16 * q; ky = 1 + 0.1 * q; }
        else { const q = Math.max(0, 1 - (u - 36) / 16); roll = f * 0.34 * q; ky = 1 - 0.2 * q; vite = 0.6; P = [[-0.5, 0.2], [-0.4, 0.2], null, null]; if(u === 37) for(let i = 0; i < 3 && fxPlace(); i++) fxAdd('puff', cx + f * 14, cy - 4 * gdir, f * (1.4 + i * 0.6), fxS() * 0.4, 18, '#ffffff', 2.6, 0, 0, 0, 0.88); }
      }
    }
    if(P){ if(s.shooting || s.charge) P[1] = null; vers(a, P[0], P[1], P[2], P[3], 2.4); }
    if(a.appear < 1) vers(a, [-1.1, 0.2], [-1.1, 0.2], [-0.7, 0.2], [0.7, -0.2], 3);
    if(s.charge){ const c = s.charge; dx += Math.sin(t * 2.1) * 0.55 * c; if(sol && !court){ vers(a, null, null, [-0.55 * c - 0.15, 0.4], [0.5 * c + 0.12, -0.4], 1.6); if(!s.up) roll -= f * 0.07 * c; } if(c >= 1) ky += Math.sin(t * 0.5) * 0.035; }   // il s'arc-boute, prêt à lâcher le super tir
    if(a.reculT > 0){ const u = a.reculT / 12, r = a.recul * u * u; if(s.up){ dy += 5 * r; ky -= 0.14 * r; } else { dx -= f * 6 * r; roll -= f * 0.26 * r; } vite = 0.55; }   // recul : petit pour un tir, tout le corps pour un super tir
    for(const c of ['sautT', 'murT', 'finDash', 'ouvre', 'chocT', 'reculT', 'gros']) baisse(a, c);
  } else if(a.hero && s.cheer && sol){   // victoire : il bondit de joie
    const b = Math.abs(Math.sin(t * 0.12)), w = Math.sin(t * 0.12);
    dy = -9 * b; ky = 0.9 + 0.16 * b; roll = w * 0.12; vers(a, null, null, [-0.2 - 0.5 * b, 0.4 + b], [0.2 + 0.5 * b, -0.4 - b], 1.6);
  }
  a.roll = (a.roll || 0) + (roll - (a.roll || 0)) * vite; a.dx = dx; a.dy = (a.dy || 0) + (dy - (a.dy || 0)) * 0.6;
  a.ky = (a.ky || 1) + (ky - (a.ky || 1)) * 0.4; a.kx = 1 - (a.ky - 1) * 0.7;
  a.piv = (a.piv || 0) + ((sol ? 0 : 1) - (a.piv || 0)) * 0.3;
}

// ---------------------------------------------------------------- la traînée du dash
// Un ruban effilé (large contre XELIAX, en pointe derrière) et deux traits de vitesse, au lieu d'une file de ronds.
// e : 1 pendant le dash (bout large contre XELIAX), 0 une fois fini ( la traînée détachée est pointue des deux côtés)
// v0.10.01 : image cuite (fxSpr 'dash') : la traînée s'efface vers la queue au lieu de s'arrêter net
function dashBlade(L, r, y, e, col){ const o = fxSpr('dash', col, e ? 0 : 1); ctx.drawImage(o.c, o.sx, o.sy, o.sw, o.sh, -L, y - r, L, r * 2); }
function drawDashTrail(){
  const G = player.ghosts, n = G.length;
  if(!n) return;
  const last = G[n - 1];
  let i = n - 1;
  while(i > 0 && G[i - 1].a === last.a && Math.abs(G[i].x - G[i - 1].x) + Math.abs(G[i].y - G[i - 1].y) < 40) i--;
  const first = G[i], cx = player.w / 2, oy = last.g < 0 ? 19 : player.h - 19;
  const x0 = first.x + cx, y0 = first.y + oy, dashing = player.dashT > 0;
  const x1 = (dashing ? ix(player) : last.x) + cx, y1 = (dashing ? iy(player) : last.y) + oy;
  const L = Math.hypot(x1 - x0, y1 - y0);
  if(L < 6) return;
  const ux = (x1 - x0) / L, uy = (y1 - y0) / L, k = last.t / 16;   // k : 1 pendant le dash, puis s'éteint
  ctx.save(); ctx.transform(ux, uy, -uy, ux, x1 - ux * 10, y1 - uy * 10);   // le bout large est à l'origine (caché par le corps), la pointe en -L
  const r = 8.5 * (0.35 + 0.65 * k), on = dashing ? 1 : 0;
  ctx.globalAlpha = 0.72 * k; dashBlade(L, r, 0, on, POWER_COLORS.dash); dashBlade(L * 0.6, 1.4 * k, -9.5, on, POWER_COLORS.dash); dashBlade(L * 0.75, 1.4 * k, 9, on, POWER_COLORS.dash);
  ctx.globalAlpha = 0.8 * k; dashBlade(L * 0.7, 4 * k, 0, on, '#ffffff');
  ctx.restore();
}

// ---------------------------------------------------------------- impacts, ramassages
// un tir qui s'écrase : un éclat net au point de contact, des étincelles qui repartent en arrière
function shotHit(s, back = true, wall = null){
  const v = s.vx || s.vy, d = Math.sign(v) || 1, x = s.vx && wall ? (d > 0 ? Math.min(s.x + s.w, wall.x) : Math.max(s.x, wall.x + wall.w)) : s.vx ? (d > 0 ? s.x + s.w : s.x) : s.x + s.w / 2, y = s.vx ? s.y + s.h / 2 : (d > 0 ? s.y + s.h : s.y);
  const big = !!s.big, col = big ? '#ffd54a' : '#9a7dff';
  particles.push({x, y, vx:0, vy:0, life:9, max:9, color:'#ffffff', grav:0, size:big ? 15 : 9, type:'star', rot:Math.random() * TAU, vr:0.1, drag:1});
  ring(x, y, col, 3, big ? 26 : 14, 12);
  if(back) for(let i = 0; i < (big ? 9 : 5); i++){
    const a = (Math.random() - 0.5) * 2, f = 1.4 + Math.random() * (big ? 3 : 2), b = -d * Math.cos(a) * f, t = Math.sin(a) * f;
    fxAdd('star', x, y, s.vx ? b : t, s.vx ? t : b, 16, i & 1 ? col : '#ffffff', 2.6, 0.06, a, 0.2, 0.93);
  }
  // v0.10.01 : le mur s'effrite (sa matière), la vitre s'écaille ; un super tir jette un éclair et des étincelles
  const ux = s.vx ? -d : 0, uy = s.vx ? 0 : -d;
  if(wall && wall.glass) for(let i = 0; i < fxN(4) && fxPlace(); i++) fxAdd('shard', x, y, ux * (0.6 + fxR() * 1.4) + fxS() * 0.5, uy - fxR() * 1.4, 26, '#cfefff', 2.6 + fxR() * 2.4, 0.2, fxR() * TAU, fxS() * 0.3);
  else if(wall && !wall.gate) for(let i = 0, S = solOf(); i < fxN(big ? 7 : 4) && fxPlace(); i++)
    if(i % 4 === 0) fxAdd('puff', x + ux * 3, y + uy * 3, ux * 0.5 + fxS() * 0.2, uy * 0.5 - 0.15, 20, S.c[1], big ? 5 : 3.4, 0, 0, 0, 0.9);
    else fxAdd('chip', x, y, ux * (0.6 + fxR() * 1.6) + fxS() * 0.4, uy - 0.3 - fxR() * 1.5, 24 + fxR() * 8, S.c[i & 1], 1.8 + fxR() * 1.8, 0.2 * gdir, fxR() * TAU, fxS() * 0.3);
  if(big){ fxFlash(x, y, 34, '255,226,150'); fxSparks(x, y, 7, '#ffd54a', 3.4, ux * 0.6, uy * 0.6); }
}
// une pièce : un petit éclat rond et quatre étincelles en croix
function coinFx(x, y){
  ring(x, y, '#ffe066', 4, 15, 12);
  fxAdd('star', x, y, 0, 0, 10, '#fff3b0', 9, 0, 0, 0.05, 1);
  for(let i = 0; i < 4; i++){
    const a = Math.PI / 4 + i * Math.PI / 2, u = Math.cos(a), v = Math.sin(a);
    fxAdd('spark', x + u * 5, y + v * 5, u * 2.1, v * 2.1, 15, '#ffe066', 2.2, 0, 0, 0, 0.88);
  }
}
// pouvoir, gemme, cœur ou clé : l'objet monte au-dessus de la tête de XELIAX, qui lève les bras
const TROPHY_T = 46;
function trophy(kind, obj){
  anim.joyT = 34;
  particles.push({type:'trophy', kind, obj:{...obj}, x:player.x + player.w / 2, y:player.y, vx:0, vy:0, grav:0, life:TROPHY_T, max:TROPHY_T, color:'#ffffff', size:1});
}
function drawTrophy(p){
  const t = p.max - p.life, up = REDUCED ? 1 : easeOutCubic(clamp(t / 16, 0, 1)), s = Math.min(REDUCED ? 1 : 0.5 + 0.7 * easeOutBack(clamp(t / 14, 0, 1)), p.life / 8);
  if(s <= 0.02 || player.dead) return;
  const x = ix(player) + player.w / 2, y = gdir > 0 ? iy(player) - 4 - 22 * up : iy(player) + player.h + 4 + 22 * up, o = p.obj;
  ctx.save(); ctx.globalAlpha = 1; ctx.translate(x, y); ctx.scale(s, s);
  if(p.kind === 'key'){ o.x = -9; o.y = -9; drawKey(o); } else { o.x = -10; o.y = -10; drawPowerUp(o); }
  ctx.restore();
}

// ---------------------------------------------------------------- les ennemis battus ne disparaissent plus d'un coup
// flat : écrasé (galette qui rebondit, puis s'efface) ; sinon il s'envole en tournant, les yeux en croix, et retombe
function corpseFx(e, flat){
  const bat = e.ax !== undefined, d = Math.sign(e.x + e.w / 2 - player.x - player.w / 2) || 1, c = {...e, ko:true, px:undefined, py:undefined};
  // v0.10.01 : écrasé, l'air et la poussière filent de chaque côté
  if(flat && !bat) for(const s of [-1, 1]) for(let i = 0; i < fxN(2); i++) fxAdd('sol', e.x + e.w / 2 + s * e.w * 0.4, e.ceil ? e.y + 2 : e.y + e.h - 2, s * (1.6 + i + fxR() * 0.6), (e.ceil ? 1 : -1) * (0.1 + fxR() * 0.4), 18 + i * 3, solOf().c[i & 1], 3.4 - i, 0, 0, 0, 0.88);
  if(!REDUCED) for(let i = 0; i < 3 && fxPlace(); i++){ const a = -Math.PI / 2 + (i - 1) * 0.8; fxAdd('star', e.x + e.w / 2, e.y + e.h / 2, Math.cos(a) * 1.5 + d * 0.5, Math.sin(a) * 2, 30, '#ffe066', 4, 0.06, a, 0.16, 0.96); }   // des étoiles lui sortent de la tête
  if(flat && !bat) particles.push({type:'corpse', e:c, flat:true, x:e.x + e.w / 2, y:e.ceil ? e.y : e.y + e.h, vx:0, vy:0, grav:0, life:26, max:26, color:'', size:1, rot:0});
  else particles.push({type:'corpse', e:c, bat, x:e.x + e.w / 2, y:e.y + e.h / 2, vx:flat ? d * 0.5 : d * 2.2, vy:flat ? 1.5 : -3.4, grav:0.32, life:44, max:44, color:'', size:1, rot:0, vr:REDUCED ? 0 : d * (flat ? 0.12 : 0.2), drag:0.99});
}
function drawCorpse(p, x, y){
  const e = p.e, t = p.max - p.life;
  ctx.save(); ctx.translate(x, y);
  e.x = -e.w / 2;
  if(p.flat){
    const k = REDUCED ? 0 : Math.exp(-t * 0.22) * Math.cos(t * 0.75);       // la galette rebondit en s'amortissant
    ctx.globalAlpha = Math.min(1, p.life / 7);
    if(e.ceil) ctx.scale(1, -1);
    ctx.scale(1.4 + 0.22 * k, 0.4 - 0.2 * k); e.y = -e.h; drawEnemyBody(e);
  } else {
    ctx.globalAlpha = Math.min(1, p.life / 10); ctx.rotate(p.rot);
    e.y = -e.h / 2; if(p.bat) drawBat(e); else { if(e.ceil) ctx.scale(1, -1); drawEnemyBody(e); }
  }
  ctx.restore();
}
// deux yeux en croix
function koEyes(x, y, gap, r, col){
  ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.lineCap = 'round'; ctx.beginPath();
  for(const s of [-1, 1]){ const ex = x + s * gap; ctx.moveTo(ex - r, y - r); ctx.lineTo(ex + r, y + r); ctx.moveTo(ex + r, y - r); ctx.lineTo(ex - r, y + r); }
  ctx.stroke();
}
// une tourelle détruite : ses plaques de métal volent, un nuage de fumée
function turretFx(t){
  const x = t.x + 12, y = t.y + 13, th = theme().turret;
  particles.push({x, y, vx:0, vy:0, life:11, max:11, color:'#ffffff', grav:0, size:20, type:'star', rot:0.4, vr:0.08, drag:1});
  ring(x, y, '#ffb27a', 8, 36, 16);
  for(let i = 0; i < 9; i++){
    const a = -Math.PI * (0.1 + 0.8 * i / 8), f = 2.2 + Math.random() * 2.4;
    particles.push({x:x + Math.cos(a) * 6, y:y + Math.sin(a) * 5, vx:Math.cos(a) * f, vy:Math.sin(a) * f, life:42, max:42, color:i % 3 === 2 ? '#2b2d45' : th[i % 3 ? 1 : 0], grav:0.24, size:3.5 + Math.random() * 4, type:'crumb', rot:a, vr:(Math.random() - 0.5) * 0.6, drag:0.99});
  }
  burst(x, y, 7, '#ffffff', 1.8, 30, -0.02, 5, 'puff');
  fxBoom(x, y, 1);
}
// le cadenas d'une porte qui s'ouvre tombe, quelques maillons sautent
function doorUnlockFx(d){
  const x = d.x + d.w / 2, y = d.ceil ? d.y + d.h - 22 : d.y + 22;
  particles.push({type:'cadenas', floor:d.y + d.h - 6, x, y, vx:0.7, vy:-2.2, grav:0.26, life:44, max:44, color:'#ffcc33', size:1, rot:0, vr:0.13, drag:0.99});
  for(let i = 0; i < 6; i++) particles.push({x:x + (i - 2.5) * 4, y:y + (i & 1 ? 4 : -3), vx:(i - 2.5) * 0.6, vy:-1.2 - Math.random(), life:30, max:30, color:'#b4b8d0', grav:0.2, size:2.6, type:'crumb', rot:i, vr:0.3});
  sparkle(x, y, 6, '#ffe066');
}
function doorLock(lx, ly){
  ctx.strokeStyle = '#8a6a00'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.arc(lx, ly - 2, 4.2, Math.PI, 0); ctx.stroke();
  rr(lx - 6.5, ly - 2, 13, 10, 2.5); ctx.fillStyle = '#ffcc33'; ctx.fill(); ctx.strokeStyle = '#6a4600'; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.fillStyle = '#6a4600'; ctx.beginPath(); ctx.arc(lx, ly + 2, 1.4, 0, TAU); ctx.fill(); ctx.fillRect(lx - 0.6, ly + 2, 1.2, 3.5);
}
// les particules dessinées ici (appelé par drawParticles) ; 'sol' est déjà passée, derrière XELIAX
function drawAnimParticle(p, x, y, a){
  if(p.type === 'corpse') drawCorpse(p, x, y);
  else if(p.type === 'trophy') drawTrophy(p);
  else {
    if(p.y > p.floor && p.vy > 0){ p.y = p.floor; p.vy *= -0.4; p.vx *= 0.5; p.vr *= 0.4; }   // il rebondit au pied de la porte
    ctx.save(); ctx.globalAlpha = Math.min(1, a * 3); ctx.translate(x, Math.min(y, p.floor)); ctx.rotate(p.rot); doorLock(0, -2); ctx.restore();
  }
}
