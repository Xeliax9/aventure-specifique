// =====================================================================
//  EFFECTS
// =====================================================================
function burst(x, y, n, color, spd=3, life=30, grav=0.15, size=3, type='dot'){
  for(let i = 0; i < n; i++){
    const a = Math.random() * TAU, s = Math.random() * spd;
    // les cinq tirages d'abord, toujours : effets légers ou non, le hasard de la partie avance pareil
    const sz = size*(0.6 + Math.random()*0.8), rot = Math.random()*TAU, vr = (Math.random() - .5)*0.3;
    if(LITE && i & 1) continue;
    fxAdd(type, x, y, Math.cos(a)*s, Math.sin(a)*s - spd*0.3, life, color, sz, grav, rot, vr);
  }
}
// v62 : g = sens de la gravité (-1 : la poussière part du plafond vers le bas), kx = petite poussée sur le côté
// v0.10 : de la couleur du sol, et derrière XELIAX (solPuff, 07b_animations.js)
function dust(x, y, n=6, g=1, kx=0){
  if(n >= 4) fxBits(x, y, Math.min(6, n >> 1), g, kx);   // v0.10.01 : quelques débris du sol (07c_effets.js)
  for(let i = 0; i < n; i++) solPuff(x + (Math.random() - .5)*14, y - g, (Math.random() - .5)*2 + kx, -g*Math.random()*0.9, 2 + Math.random()*1.9, 18 + Math.random()*8);
}
function sparkle(x, y, n, color){
  for(let i = 0; i < n; i++){
    const a = Math.random() * TAU, s = 0.8 + Math.random()*2.6;
    fxAdd('star', x, y, Math.cos(a)*s, Math.sin(a)*s, 26 + Math.random()*14, color, 2.5 + Math.random()*2.5, 0.02, Math.random()*TAU, 0.15, 0.93).max = 40;
  }
}
function ring(x, y, color, r0, r1, life){ const p = fxAdd('ring', x, y, 0, 0, life, color, 2.5); p.r0 = r0; p.r1 = r1; }
// pas = 2 : une miette sur deux seulement (les tirages au hasard, eux, sont toujours tous faits)
function crumbs(x, y, n, color, pas = LITE ? 2 : 1){
  for(let i = 0; i < n; i++){
    const dx = (Math.random() - .5)*10, vx = (Math.random() - .5)*1.2, vy = Math.random()*0.5, sz = 1.6 + Math.random()*1.6, rot = Math.random()*TAU, vr = (Math.random() - .5)*0.4;
    if(i % pas === 0) fxAdd('crumb', x + dx, y, vx, vy, 30, color, sz, 0.18, rot, vr);
  }
}
function confetti(x, y, n){
  const cols = ['#ffd54a', '#2ee6ff', '#ff6fa5', '#8cff7a', '#ff8a3d', '#b48cff'];
  for(let i = 0; i < n; i++){
    const a = -Math.PI/2 + (Math.random() - .5)*1.6, s = 3 + Math.random()*4;
    particles.push({x, y, vx:Math.cos(a)*s, vy:Math.sin(a)*s, life:80 + Math.random()*40, max:120, color:cols[i % cols.length], grav:0.12, size:3, type:'confetti', rot:Math.random()*TAU, vr:(Math.random() - .5)*0.5, drag:0.97});
  }
}
function popup(x, y, text, color='#ffffff'){
  for(const p of popups) if(p.t < 6 && Math.abs(p.x - x) < 16 && Math.abs(p.y - y) < 11) y = p.y - 13;   // v0.10 : deux textes au même endroit (« +1 » et « +25 ») s'empilent au lieu de se couvrir
  popups.push({x, y, text, color, t:0});
}
function flyCoin(wx, wy){ flyers.push({sx:wx - viewX, sy:wy - viewY, t:0, done:false}); }

function heroPop(){
  const cx = player.x + player.w/2, cy = player.y + player.h/2;
  for(let i = 0; i < 18; i++){
    const a = Math.random() * TAU, s = 1.5 + Math.random()*3.5;
    particles.push({type:'goo', x:cx, y:cy, vx:Math.cos(a)*s, vy:Math.sin(a)*s - 2, life:50 + Math.random()*20, max:70, color:i % 3 ? HERO.body : HERO.light, grav:0.18, size:2 + Math.random()*2.5, drag:0.98});
  }
  for(const s of [-1, 1]) particles.push({type:'eye', x:cx + s*3, y:cy - 6, vx:s*(1.5 + Math.random()), vy:-5 - Math.random()*2, life:90, max:90, grav:0.25, size:4.2, rot:0, vr:s*0.2, drag:0.99, color:'#ffffff'});
  ring(cx, cy, HERO.light, 4, 34, 22);
  particles.push({x:cx, y:cy, vx:0, vy:0, life:10, max:10, color:'#ffffff', grav:0, size:24, type:'star', rot:0.3, vr:0.06, drag:1});   // v0.10 : l'éclat du choc
  // v0.10.01 : l'éclair du choc, des étincelles à sa couleur, l'arme qui saute en tournoyant, un dernier souffle
  if(!REDUCED){
    fxFlash(cx, cy, 58, '255,240,214'); fxSparks(cx, cy, 9, HERO.light, 4.4); airRing(cx, cy, '#ffffff', 6, 46, 18);
    if(canShoot && fxPlace()) fxAdd('crumb', cx, cy, player.facing * 2.4, -4.6 * gdir, 70, '#ff8a3d', 6.5, 0.22 * gdir, 0, 0.34 * player.facing, 0.99);
    for(let i = 0; i < 4 && fxPlace(); i++) fxAdd('puff', cx + fxS() * 8, cy + fxS() * 6, fxS() * 1.2, -0.5 - fxR() * 0.6, 30 + i * 3, HERO.light, 5 - i * 0.6, -0.01, 0, 0, 0.93);
  }
  SFX.splat();
}

function showToast(text, t=90){ toast = {text, t, max:t}; }
function addShake(v){ if(!SET.shake) return; shake = Math.max(shake, REDUCED ? v * 0.3 : v); }
function overlap(a, b){ return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }

// =====================================================================
//  CAMERA (eases ahead of the run, follows platform height, not every hop)
// =====================================================================
let fallY = 0;   // v0.10 : avance de la caméra vers là où il tombe
function camTargets(){
  // v0.10 : après une mort, la caméra retourne au drapeau pendant l'attente : XELIAX réapparaît déjà dans la vue
  const back = player.dead && respawnT < CAM_BACK;
  const tx = (back ? checkpoint.x : player.x) + player.w/2 - W/2 + lookX;
  let ty = (back ? checkpoint.y : camFocusY) - H * camOff + fallY;
  if(barrierOn()) ty = room.h - H;   // camera stays on the arena until the boss is beaten
  // v61 : XELIAX dépasse le haut de la salle (passages cachés des gemmes) : la caméra monte avec lui pour qu'on voie où il va.
  // Depuis le bas de la salle on ne voit toujours rien : la cachette reste secrète tant qu'on n'y est pas monté.
  let lo = 0;
  if(player.y < 0 && !player.dead && !barrierOn()){ lo = player.y * 2.2; ty = Math.min(ty, lo); }
  return [clamp(tx, 0, room.w - W), clamp(ty, lo, room.h - H)];
}
let camOff = 0.56;
function snapCamera(){
  camFocusY = player.y; lookX = 0; fallY = 0; camOff = gdir > 0 ? 0.56 : 0.4;
  [camX, camY] = camTargets();
  prevCamX = camX; prevCamY = camY;
}
function updateCamera(){
  lookX += (clamp(player.vx * 18, -60, 60) - lookX) * 0.05;
  camOff += ((gdir > 0 ? 0.56 : 0.4) - camOff) * 0.06;
  // v0.10 : longue chute sous le dernier appui : la vue descend aussi vite que lui et un peu devant, pour voir où il va
  // atterrir (un saut ordinaire ne la fait pas bouger)
  const deep = !player.onGround && !player.dead && (player.y - camFocusY) * gdir > 0 ? clamp((player.vy * gdir - 5) / 7, 0, 1) : 0;
  fallY += ((REDUCED ? 0 : deep * CAM_FALL * gdir) - fallY) * 0.08;
  if(tube) camFocusY = player.y - (tube.vol ? 0 : 50);   // colonne de ressorts : la vue monte avec lui, un peu devant
  else if(player.onGround || player.dead) camFocusY = player.y;
  else if(gdir > 0){
    if(player.y > camFocusY) camFocusY = player.y;
    else if(player.y < camFocusY - 110) camFocusY = player.y + 110;
  } else {
    if(player.y < camFocusY) camFocusY = player.y;
    else if(player.y > camFocusY + 110) camFocusY = player.y - 110;
  }
  const [tx, ty] = camTargets();
  camX += (tx - camX) * (player.dead ? 0.13 : 0.09);
  camY += (ty - camY) * (player.dead ? 0.13 : tube ? 0.17 : 0.1 + 0.1 * deep);
}

function doorLocked(){
  return (room.needsKey && !hasKey) || (room.needsBoss && boss && boss.alive) || bossRewardLeft();
}
// the power a boss drops when beaten (the gecko drops the dash): the door waits until XELIAX takes it
function bossRewardLeft(){ return !!(room.bossReward && powerUps.some(p => p.id === 'boss-reward' && !p.got)); }
function dropBossReward(b){
  const cx = clamp(b.x + b.w / 2, 80, W - 80);
  powerUps.push({x:cx - 10, y:FLOOR - 60, type:room.bossReward, id:'boss-reward', w:20, h:20, got:false});
  ring(cx, FLOOR - 50, '#ffffff', 10, 70, 30); sparkle(cx, FLOOR - 50, 18, '#ffe066');
}

// =====================================================================
//  DAMAGE
// =====================================================================
function hurt(fromX){
  if(player.invuln > 0 || player.dead || cine) return;
  if(srOneHit()){ srDeath(); return; }          // speedrun (bonus): one hit and you're out
  if(idle.phase) idleReset();
  lives--;
  SFX.hurt();
  addShake(8);
  hud.flash = 1;
  burst(player.x + player.w/2, player.y + player.h/2, 14, HERO.light, 4, 30);
  if(lives <= 0){ die(); return; }
  voixDit('touche');
  player.invuln = 90; player.hurtT = 40;
  player.vy = -6 * gdir;   // v0.10 : tête en bas, le choc le décolle aussi de son appui (avant : il le plaquait au plafond)
  player.vx = (player.x + player.w/2 < fromX ? -1 : 1) * 4.5;
  anim.wobV += 0.6;
  showToast('Aïe !', 40);
}

// spikes, pits, lava pools: lose a life and respawn at the last checkpoint
// v0.10.01 : la fuite finale (demande de l'utilisateur) : une mort par les piques ou une coulée faisait réapparaître
// tout en bas du puits, sous la lave. On reprend au dernier appui sûr, et la lave recule assez pour laisser repartir
const enFuite = () => !!(room && room.lava && boss && boss.mode === 'ascent' && !boss.alive);
const FUITE_RECUL = 240;   // px entre ses pieds et la lave quand il réapparaît
function fuiteAppui(){
  const p = player.standingOn;
  if(!enFuite() || launch || player.dead || !player.onGround || gdir < 0 || !p || !platforms.includes(p)) return;
  if(p.move || p.crumble || p.bridge || p.fall || p.gone) return;
  if(player.x < p.x || player.x + player.w > p.x + p.w || player.x < 0 || player.x + player.w > room.w) return;
  const near = {x:player.x - 24, y:player.y - 20, w:player.w + 48, h:player.h + 24};
  if(spikes.some(s => !s.pending && overlap(near, spikeBox(s))) || (room.pours || []).some(o => overlap(near, o))) return;
  if(enemies.some(e => e.alive && overlap(near, e))) return;
  checkpoint = {x:player.x, y:p.y - player.h, g:1};
}
function killPlayer(){
  if(player.dead) return;
  if(srOneHit()){ idleReset(); srDeath(); return; }
  idleReset();
  lives--;
  addShake(7);
  hud.flash = 1;
  heroPop();
  if(lives <= 0){ die(); return; }
  voixDit('mort');
  player.dead = true;
  respawnT = 45;
}

function die(){
  if(!player.dead) heroPop();
  player.dead = true;
  if(room.boss && currentPhase() !== 'escape'){ if(!save.bossMort) save.bossMort = {}; save.bossMort[room.boss.mode] = true; persist(); }   // sa fiche s'affichera (maybeBossDemo)
  setState('over');
  SFX.over(); voixDit('mort');
}

function bossDamage(){
  const b = boss;
  if(b.dying) return;              // already beaten: the death scene is playing
  b.hp--; b.hitT = 12;
  b.inv = (b.mode === 'arena' || b.mode === 'ascent') ? 60 : b.mode === 'slime' ? 120 : 50;   // the final boss can only be hit once per second ; v51 : Roi Gluant protégé 2 s
  addShake(6);
  SFX.bossHit(); voixCoup();
  burst(b.x + b.w/2, b.y + b.h/2, 14, '#ffffff', 3, 24, 0.1, 3, 'star');
  bossImpact(b);   // v0.10.01 : petit arrêt, éclat, grimace (09b_spectacle_boss.js)
  popup(b.x + b.w/2, b.y - 6, 'Touché !', '#ffd54a');
  if(b.hp <= 0) bossDefeated();
  else if(b.hp === b.enrage) showToast(b.name + ' enrage !', 90);
  // v61 : le Gecko Géant : un cœur apparaît tous les 2 points de vie qu'on lui enlève (sur une plateforme libre)
  if(b.mode === 'gecko'){
    b.hits = (b.hits || 0) + 1;
    if(b.hits % 2 === 0 && !b.dying){
      const spots = [[310, 120], [175, 206], [445, 206]];
      const s = spots.find(([x, y]) => !powerUps.some(p => p.type === 'life' && !p.got && p.x === x && p.y === y)) || spots[0];
      powerUps.push({x:s[0], y:s[1], type:'life', id:'gecko-heart-' + b.hits, w:20, h:20, got:false});
      sparkle(s[0] + 10, s[1] + 10, 16, POWER_COLORS.life); ring(s[0] + 10, s[1] + 10, POWER_COLORS.life, 5, 40, 22);
      showToast('Un cœur est apparu.', 110);
    }
  }
  // halfway through the first fight against the Seigneur Pourpre, a heart appears on the high ledge
  if(b.mode === 'arena' && b.hp === 4 && !b.heart){
    b.heart = true;
    powerUps.push({x:300, y:158, type:'life', id:'arena-heart', w:20, h:20, got:false});
    sparkle(310, 168, 16, POWER_COLORS.life); ring(310, 168, POWER_COLORS.life, 5, 40, 22);
    showToast('Un cœur est apparu en haut.', 120);
  }
}

function bossDefeated(){
  const b = boss;
  addShake(14);
  bullets = [];
  burst(b.x + b.w/2, b.y + b.h/2, 30, '#ffd54a', 5, 50, 0.1, 3, 'star');
  ring(b.x + b.w/2, b.y + b.h/2, '#ffffff', 10, 90, 30);
  if(b.phase === 1 && room.boss.hp2){ enterPhase2(true); return; }
  if(b.phase === 2 && room.boss.hp3){ enterPhase3(true); return; }
  score += 300;
  if(b.mode === 'arena'){
    b.fleeing = true;
    phaseT = 120;
    SFX.bossFlee();
    showToast("Il s'enfuit vers le haut ! Poursuis-le", 130);
    return;
  }
  // the last hit: a little death scene before the door opens (the magpie spins, drops the ficelle and flies off)
  b.dying = 1; b.inv = 0; b.hitT = 0; b.vy = 0;
  hitStop = REDUCED ? 0 : 16;
  fires = [];
  player.invuln = Math.max(player.invuln, b.mode === 'ascent' ? ASCENT_OUTRO + 120 : 150);
  if(b.mode === 'magpie' && gdir < 0) setGravity(1);   // the nest settles: XELIAX falls back onto the hay
  magpieGiveBack(b);
  if(b.mode === 'gecko' && b.state !== 'stun') b.state = 'drop';
  SFX.bossFlee();
}

const BOSS_DIE = 100;
const DIE_FX = {slime:['#b45be3', 'goo'], swoop:['#8da2ff', 'crumb'], gecko:['#5fd36a', 'goo'], yeti:['#e8f6ff', 'crumb'], ascent:['#ff6b6b', 'goo']};
// v55 : la fin du Seigneur Pourpre (L'Ascension). Gros plan sur lui, il crie « Nonnnn, tu vas le payerrr ! »,
// lève les bras : la lave commence à monter pendant que la caméra recule ; puis il disparaît, la lave propulse
// XELIAX sur sa corniche (startEscape → startLaunch) et la fuite commence. XELIAX ne bouge pas pendant ce temps.
// Mort pendant la fuite : on reprend à son cri (restartPhase, phase 'escape') : la scène rejoue, puis la fuite (v61).
const ASCENT_OUTRO = 200, OUTRO_ZOOM = 1.8;
const ASCENT_LAVA = 112;   // image de la scène où il lève les bras : la lave se met à monter (et la musique de fuite démarre, v63)
const ASCENT_SHOUT = 'Nonnnn, tu vas le payerrr !';
const camZoom = {z:1, fx:0, fy:0};
const bossOutro = () => !!(boss && boss.dying && boss.mode === 'ascent');
function updateAscentOutro(b, k){
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
  b.hitT = k < 36 && Math.floor(k / 4) % 2 ? 2 : 0;
  const zin = easeInOutCubic(clamp(k / 34, 0, 1)), zout = easeInOutCubic(clamp((k - 128) / 44, 0, 1));
  camZoom.z = REDUCED ? 1 : 1 + (OUTRO_ZOOM - 1) * zin * (1 - zout);
  camZoom.fx = cx; camZoom.fy = cy - 14;
  b.x += Math.sin(k * 0.9) * (k > 30 && k < 120 ? 0.6 : 0);   // il tremble de rage
  if(k === 34){ b.shout = 1; SFX.bossFlee(); addShake(5); }
  if(b.shout) b.shout++;
  if(k > 34 && k < ASCENT_LAVA && k % 9 === 0) tone(140 + (k % 18) * 6, 0.12, 'sawtooth', 0.03, 90);   // il gronde
  if(k === ASCENT_LAVA){ voixDit('lave'); b.shout = 0; SFX.thud(); addShake(12); ring(cx, cy, '#ff8a3c', 8, 110, 32); burst(cx, cy, 26, '#ff6a3c', 5, 45); }
  // les bras levés : la lave du sol se met à monter (assez peu pour ne toucher personne sur les corniches)
  if(k >= ASCENT_LAVA && room.hotFloor){
    const base = room.hotFloor.y + 4;
    if(k === ASCENT_LAVA) lavaY = Math.min(lavaY, base);
    lavaY = Math.max(base - 30, lavaY - 0.4);
    if(k % 3 === 0) particles.push({x:Math.random() * W, y:lavaY - 2, vx:(Math.random() - 0.5) * 0.6, vy:-1.2 - Math.random() * 1.5, life:34, max:34, color:Math.random() < 0.5 ? '#ffb347' : '#ff5a2a', grav:0.02, size:3, type:'dot'});
    if(k % 20 === 0) tone(70, 0.3, 'sawtooth', 0.035, 50);
  }
  if(k % 6 === 0) burst(b.x + Math.random() * b.w, b.y + Math.random() * b.h, 3, Math.random() < 0.5 ? '#ff6b6b' : '#ffd54a', 1.6, 18, 0, 2.6, 'star');
  if(k >= ASCENT_OUTRO){ camZoom.z = 1; zoomRendu(); finishBoss(b); }
}
// la caméra du monde, avec le gros plan (z > 1 : on zoome vers fx, fy et on le ramène au centre de l'écran)
function worldCam(cx, cy){
  const z = camZoom.z;
  if(z <= 1.001){ ctx.translate(-cx, -cy); return; }
  const a = clamp((z - 1) / (OUTRO_ZOOM - 1), 0, 1);
  ctx.translate(lerp(camZoom.fx - cx, W / 2, a), lerp(camZoom.fy - cy, H / 2, a)); ctx.scale(z, z); ctx.translate(-camZoom.fx, -camZoom.fy);
}
// un point du monde → l'écran (pour la lumière autour de XELIAX pendant le gros plan)
function camPoint(wx, wy, cx, cy){
  const z = camZoom.z;
  if(z <= 1.001) return [wx - cx, wy - cy];
  const a = clamp((z - 1) / (OUTRO_ZOOM - 1), 0, 1);
  return [lerp(camZoom.fx - cx, W / 2, a) + (wx - camZoom.fx) * z, lerp(camZoom.fy - cy, H / 2, a) + (wy - camZoom.fy) * z];
}
// sa bulle (dans le monde, donc agrandie par le gros plan)
function drawBossShout(){
  const b = boss;
  if(!b || !b.shout || b.mode !== 'ascent') return;
  const pop = easeOutBack(clamp(b.shout / 12, 0, 1)), cx = b.x + b.w / 2, y = b.y - 12;
  const shown = ASCENT_SHOUT.slice(0, Math.min(ASCENT_SHOUT.length, Math.floor(b.shout * 0.6) + 1));
  ctx.save();
  ctx.font = `700 12px ${FU}`;
  const tw = ctx.measureText(ASCENT_SHOUT).width + 22, th = 26;
  ctx.translate(cx, y); ctx.scale(pop, pop); ctx.translate(-cx, -y);
  bdBox(cx - tw / 2, y - th - 8, tw, th, cx, y, {ink:'#5a0d24', lw:1.8, tailW:8});   // v64 : bulle de BD, coins 6, ombre dure
  const shk = b.shout > 30 ? 0 : Math.sin(b.shout * 1.3);
  txt(shown, cx - tw / 2 + 11 + shk, y - th / 2 - 4, 12, '#b0102e', 700, 'left');
  ctx.restore();
}

function updateBossDeath(b){
  const k = ++b.dying, cx = b.x + b.w / 2, cy = b.y + b.h / 2;
  if(b.mode === 'ascent'){ updateAscentOutro(b, k); return; }
  b.hitT = k < 24 && Math.floor(k / 4) % 2 ? 2 : 0;          // flashes white (v0.10.01 : au début seulement, on voit sa chute)
  dieTick(b, k);   // v0.10.01 : chaque boss a sa chute (09b)
  if(b.mode === 'magpie'){
    // dizzy, she spins in place, lets go of the ficelle, then flutters away for good
    b.state = 'hover';
    if(k === 40){ b.lost = true; dropFicelle(b); }
    if(k > 40){ if(!b.fx) b.fx = cx < W / 2 ? -1 : 1; b.face = b.fx; b.x += b.fx * (1.4 + (k - 40) * 0.05); b.y -= 1 + (k - 40) * 0.05; }
    if(k % 4 === 0) particles.push({x:cx + (Math.random() - 0.5) * 30, y:cy + (Math.random() - 0.5) * 20, vx:(Math.random() - 0.5) * 2, vy:-0.4 - Math.random(), life:70, max:70,
      color:Math.random() < 0.5 ? '#1a1430' : '#ffffff', grav:0.04, size:3.5, type:'confetti', rot:Math.random() * TAU, vr:0.2, drag:0.97});
    if(k % 10 === 0 && k < 60) tone(760 - k * 4, 0.07, 'triangle', 0.03);
    if(b.y + b.h < -30 || b.x > W + 30 || b.x + b.w < -30 || k > 240){ b.alive = false; b.dying = 0; }
    return;
  }
  // grounded bosses drop to the floor first
  if((b.mode === 'slime' || b.mode === 'gecko' || b.mode === 'yeti') && b.y + b.h < FLOOR){
    b.vy = (b.vy || 0) + 0.5; b.y = Math.min(FLOOR - b.h, b.y + b.vy);
    if(b.y + b.h >= FLOOR){ b.vy = 0; addShake(5); SFX.thud(); dust(cx, FLOOR, 10); if(b.mode === 'gecko') b.state = 'stun'; if(b.mode === 'slime') b.onGround = true; }
  }
  if(k % 5 === 0){
    burst(b.x + Math.random() * b.w, b.y + Math.random() * b.h, 5, Math.random() < 0.5 ? '#ffffff' : '#ffd54a', 2, 18, 0, 2.6, 'star');
    if(k < BOSS_DIE - 20) tone(560 - k * 3.5, 0.05, 'square', 0.025);
  }
  if(k === BOSS_DIE - 20) tone(300, 0.35, 'sine', 0.05, 1200);
  if(k >= BOSS_DIE) finishBoss(b);
}
function finishBoss(b){
  const cx = b.x + b.w / 2 - (b.mode === 'yeti' ? (b.face || 1) * 34 : 0), cy = b.y + b.h / 2, fx = DIE_FX[b.mode] || ['#ff6b6b', 'goo'];
  b.alive = false; b.dying = 0;
  burst(cx, cy, 46, fx[0], 6, 60, 0.15, 4, fx[1]);
  fxBoom(cx, cy, 1.9);   // v0.10.01 : 07c_effets.js
  burst(cx, cy, 20, '#ffffff', 3, 40, -0.02, 6, 'puff');
  ring(cx, cy, '#ffffff', 12, 100, 30);
  if(b.mode === 'slime') particles.push({x:cx, y:cy, vx:1.6, vy:-7.5, life:110, max:110, color:'#ffcc33', grav:0.2, size:14, type:'crown', rot:0, vr:0.13, drag:1});
  confetti(cx, cy, 40);
  particles.push({x:cx, y:cy, vx:0, vy:-0.7, grav:-0.004, drag:1, life:120, max:120, color:fx[0], size:11, type:'soul', rot:0});
  addShake(12); SFX.stomp();
  glueBossBeaten();   // Roi Gluant vaincu : le double saut va se décoller
  if(b.mode === 'ascent') startEscape(true);
  else {
    SFX.key();
    if(room.bossReward){ dropBossReward(b); showToast(b.name + (b.fem ? ' est vaincue' : ' est vaincu') + ' ! ' + (b.fem ? 'Elle' : 'Il') + ' a laissé tomber un pouvoir : prends-le.', 190); }
    else showToast(b.name + (b.fem ? ' est vaincue' : ' est vaincu') + ' ! La porte est ouverte.', 150);
    spikes = spikes.filter(s => !(room.phase2Spikes || []).some(z => z.x === s.x && z.y === s.y));
  }
}

// slime / swoop bosses come back stronger for a second phase
function enterPhase2(announce){
  const b = boss;
  b.phase = 2;
  b.hp = b.maxHp = room.boss.hp2;
  b.inv = 90; b.hitT = 0;
  if(b.mode === 'slime'){ b.onGround = true; b.y = FLOOR - b.h; b.vx = b.vy = 0; b.hopT = 70; b.hops = 0; b.burstNext = false; b.burst = 0; b.warnT = 0; b.inBurst = false; }
  // the phase-2 spikes are only announced here: they come out during the cinematic, never under XELIAX
  if(b.mode === 'swoop'){
    b.state = 'rise';
    for(const s of (room.phase2Spikes || [])) spikes.push({...s, appear:0, pending:true});
  }
  // phase 2 : les plateformes p2crumble (Gardien, Gecko) deviennent fragiles et reviennent 10 s après s'être cassées
  for(const p of platforms) if(p.p2crumble){ p.crumble = true; p.back = 600; p.cT = 0; }
  if(S2_BOSS.has(b.mode)){
    for(const s of (room.phase2Spikes || [])) spikes.push({...s, appear:0, pending:true});
    if(b.mode === 'gecko'){ b.state = b.state === 'stun' ? 'climb' : 'crawl'; b.stT = 120; b.leaps = 0; b.runT = 480; b.shots = 0; }
    if(b.mode === 'yeti') yetiGround(b, 140, 70);
    if(b.mode === 'magpie'){ b.state = 'rise'; }
  }
  if(announce){
    score += 150;
    burst(b.x + b.w/2, b.y + b.h/2, 50, '#ff6b6b', 6, 55);
  }
  startCine('phase2');
}

// phase 3 (the magpie only, hp3): furious, she chains her dives straight at XELIAX
function enterPhase3(announce){
  const b = boss;
  b.phase = 3;
  b.hp = b.maxHp = room.boss.hp3;
  b.inv = 90; b.hitT = 0; b.state = 'rise'; b.chain = 0; b.nestT = 0;
  if(gdir < 0) setGravity(1);
  if(announce){ score += 200; burst(b.x + b.w/2, b.y + b.h/2, 60, '#ff3d3d', 7, 60); }
  // v63 : la pie est hors d'elle : XELIAX reçoit 3 cœurs en plus pour la dernière phase (pas en speedrun, un coup = mort)
  if(!srOneHit()){ lives += 3; hud.lastLives = lives; sparkle(player.x + player.w / 2, player.y, 12, '#ff6b8a'); showToast('+3 cœurs pour la dernière phase.', 150); }
  startCine('phase3');
}

// final boss beaten at the bottom of the shaft: barrier drops, lava rises, key waits at the top
function startEscape(announce){
  key = {x:room.keySpot.x - 17, y:room.keySpot.y - 8, w:34, h:16, got:false, kind:room.finale ? 'ficelle' : 'key'};
  lavaDelay = room.lava.delay; lavaT = 0;
  if(room.launchTo) startLaunch();
  if(announce){
    sparkle(room.keySpot.x, room.keySpot.y, 14, '#ffe066');
    SFX.bossFlee();
    showToast(room.finale ? 'Vaincu ! La ficelle aux olives est au sommet : grimpe.' : 'Vaincu ! Fuis vers le haut, la clé est au sommet', 170);
  }
}

// XELIAX grabs the ficelle aux olives: a short celebration, then the ending
function startFinale(){
  finaleT = 1;
  if(isSpeedrun()) timerRunning = false;   // speedrun : le chrono s'arrête à l'instant où XELIAX attrape la ficelle
  key.got = true;
  player.invuln = 9999; player.hurtT = 0;
  for(const e of [...enemies, ...bats]) if(e.alive){ e.alive = false; burst(e.x + e.w / 2, e.y + e.h / 2, 8, '#ffffff', 1.6, 26, -0.01, 4, 'puff'); }
  score += 1000;
  bullets = [];
  lavaDelay = 1e9;
  const cx = key.x + key.w / 2, cy = key.y + key.h / 2;
  sparkle(cx, cy, 24, '#ffe066'); ring(cx, cy, '#ffe066', 6, 60, 30); confetti(cx, cy, 40);
  setFace(anim, 'open', 200);
  SFX.key(); voixDit('ficelle');
  if(chIndex === STORY_END && !key.gold && !room.ending2) steal = {x:0, y:0, w:48, h:40, state:'hover', phase:1, face:-1, hitT:0, inv:0, lost:true, got:false, on:false};
  const late = chapter.bonus && chapter.parTime && elapsed - chStartTime > chapter.parTime;
  if(late) showToast(`Trop lent. Il fallait moins de ${fmt(chapter.parTime)} : réessaie.`, 200);
  else showToast(key.gold ?'La ficelle dorée ! Défi final réussi.' : 'XELIAX a retrouvé la ficelle aux olives !', 170);
}

function barrierOn(){ return !!(room && room.barrierY && boss && boss.alive); }

function currentPhase(){
  if(!boss) return 1;
  if(boss.mode === 'ascent') return boss.alive && !boss.dying ? 1 : 'escape';   // v55 : sa fin (gros plan, lave) compte déjà comme la fuite
  return boss.phase;
}

// v55 : game over dans une salle de boss : on recommence TOUT le combat, à la phase 1, avec tous ses cœurs
// (boss remis à neuf : PV, phase, plateformes fragiles, pics, sol brûlant… ; la présentation du boss puis
// le remplissage des cœurs rejouent). Le Seigneur Pourpre : mort dans L'Ascension (sa phase 2) = retour à
// sa phase 1 (la salle d'avant) ; mort pendant la fuite (il est déjà vaincu) = on reprend seulement la fuite.
// count = false : depuis la pause (ça ne compte pas comme un « continue »).
function restartPhase(count){
  if(count !== false) continues++;
  const ph = currentPhase();
  lives = startLives(); hud.lastLives = lives;
  let ri = rIndex;
  if(ph !== 'escape' && boss && boss.mode === 'ascent'){
    const a = chapter.rooms.findIndex(r => r.boss && r.boss.mode === 'arena');
    if(a >= 0) ri = a;
  }
  magpieGiveBack(boss);               // v61 : un pouvoir volé par la pie est rendu avant de recommencer
  loadRoom(chIndex, ri);              // the boss entrance plays again (it can be skipped by now)
  // v61 : mort pendant la fuite : on reprend à son cri (« Nonnnn, tu vas le payerrr !! »), puis la lave monte et la fuite repart
  if(ph === 'escape'){
    cine = null; heartFill = null; fires = []; bullets = [];
    const b = boss;
    b.x = room.boss.x; b.y = room.boss.y; b.px = b.x; b.py = b.y;
    b.hp = 0; b.inv = 0; b.hitT = 0; b.vy = 0; b.dying = 1;
  }
  bannerT = 0;
  player.invuln = ph === 'escape' ? ASCENT_OUTRO + 120 : 60;
  anim.appear = 0;
  setState('play');
  showToast(ph === 'escape' ? 'On reprend la fuite.' : 'On recommence le combat.', 100);
  if(ph !== 'escape') maybeBossDemo(false);
}


// =====================================================================
//  IDLE: leave XELIAX alone for 30 s and he starts wondering about things;
//  at 1 min he tries a backflip, lands on his head and needs 3 presses
//  of the jump key to get back up.
// =====================================================================
const IDLE_THINK = 1800, IDLE_FLIP = 3600;   // v51 : parle au bout de 30 s, salto au bout de 1 min (avant : 10 s et 20 s)
const IDLE_Q = [
  'Pourquoi les olives n\'ont pas de jambes ?',
  'Et si la ficelle était au fromage ?',
  'Est-ce que les boss mangent du pain ?',
  'Je suis un haricot ou un bonbon ?',
  'Qui a inventé les pics, franchement ?',
  'Mes yeux regardent chacun ailleurs…',
  'Une baguette, c\'est une ficelle qui a grandi ?',
  'Il y a quelqu\'un derrière l\'écran ?',
  'J\'ai mis le four à préchauffer, moi ?',
  'Pourquoi je ne bouge plus, déjà ?',
];
const idle = {t:0, phase:'', q:0, qT:0, presses:0, rot:0, land:0, koT:0, upT:0, bandage:0, groundY:0};

function idleReset(){
  idle.t = 0; idle.phase = ''; idle.rot = 0; idle.presses = 0; idle.koT = 0; idle.upT = 0;
}
function idleBlocked(){
  const sp = player.standingOn;
  return state !== 'play' || player.dead || !!cine || finaleT > 0 || exitT > 0 || fadeDir !== 0 ||
         (boss && boss.alive) || !player.onGround || gdir < 0 || player.dashT > 0 || (sp && (sp.move || sp.crumble));
}
function updateIdle(){
  if(idle.bandage > 0) idle.bandage--;
  if(idle.phase === '' || idle.phase === 'think'){
    const pressing = input.left || input.right || input.jumpHeld || input.jumpPressed || input.shootPressed;
    if(pressing || idleBlocked()){ idle.t = 0; idle.phase = ''; return; }
    idle.t++;
    if(idle.t >= IDLE_THINK && idle.phase === ''){
      idle.phase = 'think'; idle.q = Math.floor(Math.random() * IDLE_Q.length); idle.qT = 0;
      tone(520, 0.12, 'triangle', 0.03, 760);
    }
    if(idle.phase === 'think'){
      idle.qT++;
      if(idle.qT >= 200 && idle.t < IDLE_FLIP - 130){
        idle.q = (idle.q + 1 + Math.floor(Math.random() * (IDLE_Q.length - 1))) % IDLE_Q.length; idle.qT = 0;
        tone(520, 0.12, 'triangle', 0.03, 760);
      }
      if(idle.t === IDLE_FLIP - 130) idle.qT = 0;
      if(idle.t >= IDLE_FLIP) startBackflip();
    }
    return;
  }
  if(idle.phase === 'flip'){
    idle.land++;
    idle.rot = -player.facing * Math.PI * easeInOutCubic(Math.min(1, idle.land / 32));
    if(player.onGround && idle.land > 6) neckCrack();
    return;
  }
  if(idle.phase === 'ko'){
    idle.koT++;
    // on his back, legs in the air, rocking a little
    idle.rot = -player.facing * (Math.PI + Math.sin(idle.koT * 0.06) * 0.07 * Math.min(1, idle.koT / 40));
    if(idle.koT > 60 && idle.koT % 70 === 0) anim.wobV += 0.35;      // little twitches
    return;
  }
  if(idle.phase === 'up'){
    idle.upT++;
    idle.rot *= 0.8;
    if(idle.upT > 8 && player.onGround){ idle.phase = ''; idle.t = 0; idle.rot = 0; }
  }
}
function startBackflip(){
  idle.phase = 'flip'; idle.rot = 0; idle.land = 0; idle.groundY = player.y + player.h;
  player.vy = -9.6; player.onGround = false; player.standingOn = null; player.noCut = true;
  player.vx = -player.facing * 0.7;
  setFace(anim, 'open', 40);
  SFX.flip();
}
function neckCrack(){
  idle.phase = 'ko'; idle.koT = 0; idle.presses = 0;
  idle.rot = -player.facing * Math.PI;
  player.vx = 0;
  const hx = player.x + player.w / 2, hy = player.y + player.h;
  addShake(9);
  burst(hx, hy - 4, 12, '#ffffff', 2.6, 24, 0.1, 3, 'star');
  dust(hx, hy, 10);
  popup(hx, player.y - 16, 'CRAC !', '#ffffff');
  SFX.crack();
}
// each press of the jump key (or a tap) helps him back up
function idleWake(){
  if(idle.phase !== 'ko' || idle.koT < 30) return;
  idle.presses++;
  anim.wobV += 0.9;
  tone(300 + idle.presses * 170, 0.1, 'triangle', 0.05, 520 + idle.presses * 200);
  const hx = player.x + player.w / 2;
  if(idle.presses < 3){ popup(hx, player.y - 12, `${idle.presses} sur 3`, '#ffe58a'); return; }
  popup(hx, player.y - 12, 'Debout !', '#9dffb0');
  idle.phase = 'up'; idle.upT = 0; idle.groundY = player.y + player.h;
  player.vy = -6.5; player.onGround = false; player.standingOn = null; player.noCut = true;
  anim.faceT = 0; setFace(anim, 'open', 45);
  idle.bandage = 900;
  sparkle(hx, player.y + 4, 10, '#ffffff');
  SFX.power();
}

// thought bubble with a question (world space, above XELIAX)
function drawIdleBubble(){
  if(state !== 'play') return;
  if(idle.phase === 'think'){
    const text = idle.t >= IDLE_FLIP - 130 ? 'Bon… et si je faisais un salto ?' : IDLE_Q[idle.q];
    const pop = easeOutBack(clamp(idle.qT / 14, 0, 1));
    const px = ix(player) + player.w / 2, top = iy(player) - 4;
    ctx.font = `600 11px ${FU}`;
    const lines = wrapLines(text, 150);
    const tw = Math.max(...lines.map(l => ctx.measureText(l).width)) + 24, th = lines.length * 14 + 14;
    const bx = clamp(px + 6, viewX + 6, viewX + W - 6 - tw);
    const by = Math.max(viewY + 44, top - 30 - th);
    ctx.save();
    ctx.globalAlpha = clamp(idle.qT / 8, 0, 1) * 0.97;
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#1d1442'; ctx.lineWidth = 1.3;
    for(const [dx, dy, r] of [[2, -4, 2.2], [6, -12, 3.2], [11, -22, 4.2]]){ ctx.beginPath(); ctx.arc(px + dx, top + dy, r, 0, TAU); ctx.fill(); ctx.stroke(); }
    ctx.translate(bx + tw / 2, by + th / 2); ctx.scale(pop, pop); ctx.translate(-(bx + tw / 2), -(by + th / 2));
    // a puffy cloud: rounded box with bumps
    ctx.beginPath();
    rr(bx, by, tw, th, 12);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1d1442';
    lines.forEach((ln, i) => txt(ln, bx + tw / 2, by + 18 + i * 14, 11, '#1d1442', 600));
    const q = Math.sin(frame * 0.12);
    outlined('?', bx + tw - 4, by - 2 + q * 2, 15, '#ffd54a', '#1d1442', 3, FD, 400, 'center');
    ctx.restore();
  } else if(idle.phase === 'ko'){
    // stars spinning over the poor head, and how to get him up
    const px = ix(player) + player.w / 2, py = iy(player) + player.h;
    for(let i = 0; i < 3; i++){
      const a = frame * 0.12 + i * TAU / 3;
      ctx.fillStyle = i % 2 ? '#ffffff' : '#ffe066'; star(px + Math.cos(a) * 15, py - 36 + Math.sin(a) * 4.5, 3.6, frame * 0.1);
    }
    if(idle.koT > 30){
      const a = clamp((idle.koT - 30) / 12, 0, 1);
      const keyLabel = capKey('Espace');
      ctx.save(); ctx.globalAlpha = a;
      ctx.font = `700 11px ${FU}`;
      const kw = capW(keyLabel);
      ctx.font = `600 11px ${FU}`;
      const label = 'XELIAX est sonné : 3 fois';
      const lw = ctx.measureText(label).width, tw = lw + kw + 16 + 50;
      const bx = clamp(px - tw / 2, viewX + 6, viewX + W - 6 - tw), by = Math.max(viewY + 44, py - 70);
      cartouche(bx, by, tw, 26, {d:3});   // cartouche plein, coins 6, ombre dure (sans barre d'accent verticale : jugée « IA » par l'utilisateur)
      txt(label, bx + 10, by + 17, 11, '#ffffff', 600, 'left');
      keycap(keyLabel, bx + 14 + lw, by + 17);
      for(let i = 0; i < 3; i++){
        ctx.fillStyle = i < idle.presses ? '#ffe58a' : 'rgba(255,255,255,0.25)';
        ctx.beginPath(); ctx.arc(bx + tw - 38 + i * 12, by + 13, 3.6, 0, TAU); ctx.fill();
      }
      ctx.restore();
    }
  }
}

// =====================================================================
//  BOSS CINEMATICS: 5 s before a fight starts, 4 s when a boss turns furious.
//  XELIAX can't be hurt meanwhile, the boss doesn't attack, the timer pauses.
// =====================================================================
const BOSS_EPITHET = {
  slime:'Roi des Grottes. Ne pas toucher : ça colle',
  gecko:'Il colle à toutes les parois',
  yeti:'Rien ne l\'arrête… sauf un mur',
  magpie:'Tout ce qui brille est à elle. Même ta ficelle',
  swoop:'Personne ne passe les remparts. Personne',
  arena:'C\'est lui qui a volé la ficelle aux olives',
  ascent:'Toujours pas décidé à rendre la ficelle',
};
let cine = null, fightPop = 0;
const seenCine = new Set();

// v55 : « Prêt ? » — juste après la présentation d'un boss (et après chaque game over, qui la rejoue), une courte
// pause (~1,6 s) : le boss et XELIAX attendent, les cœurs du HUD se remplissent un par un (petit « pop » et une
// note qui monte), puis « Combat ! ». À l'entrée de la salle les cœurs s'affichent vides (heartFill = 0) et
// XELIAX repart avec tous ses cœurs (au moins START_LIVES ; un cœur bonus en plus est gardé). Pas en speedrun.
let heartFill = null;                 // null : le HUD montre les vrais cœurs ; un nombre : seulement ceux-là (pendant une cinématique)
const READY_DUR = 96, READY_START = 12;
function readyStep(){ return Math.max(5, Math.min(10, Math.floor(56 / Math.max(1, Math.min(8, lives))))); }
function startReady(){
  lives = Math.max(lives, startLives()); hud.lastLives = lives;
  heartFill = 0; voixDit('combat');
  cine = {kind:'ready', t:0, dur:Math.max(READY_DUR, READY_START + Math.min(8, lives) * readyStep() + 34), skippable:false, skip:false, walkTo:null, bandY:238};
  bullets = []; shots = [];
  fightPop = 0;
}
function updateReady(c){
  const n = Math.min(8, lives), step = readyStep();
  const i = (c.t - READY_START) / step;
  if(i >= 0 && i < n && Number.isInteger(i)){
    heartFill = i + 1;
    hud.gainIdx = i; hud.gainT = 1;
    SFX.heart(i);
    if(i === n - 1) heartFill = lives;   // plus de 8 cœurs : le compteur « x N » arrive d'un coup avec le dernier
  }
}

function startCine(kind){
  const id = `${chIndex}-${rIndex}-${kind}`;
  const b = boss;
  cine = {kind, t:0, dur:kind === 'intro' ? 300 : kind === 'dj' ? 290 : 240, skippable:seenCine.has(id), skip:false, walkTo:null,
          bandY:kind === 'intro' && b && (b.mode === 'slime' || b.mode === 'yeti') ? 150 : 238};
  seenCine.add(id);
  bullets = []; shots = [];
  fightPop = 0;
  if(kind === 'dj'){ steal = {x:0, y:0, w:48, h:40, state:'hover', phase:1, face:-1, hitT:0, inv:0, lost:true, got:false, on:false, t:0}; djOrb = {x:0, y:0, on:true, fall:false, vy:0}; return; }
  if(!b) return;
  player.facing = b.x + b.w / 2 > player.x + player.w / 2 ? 1 : -1;
  if(kind === 'intro'){
    bannerT = 0;
    if(b.mode === 'slime'){ b.y = -150; b.vy = 0; b.onGround = false; b.squash = 0; }
    else if(b.mode === 'swoop'){ b.cx0 = W + 70; b.cy0 = -70; b.tx = b.x; b.x = b.cx0; b.y = b.cy0; b.state = 'hover'; }
    else if(b.mode === 'arena'){ b.appear = 0; }
    else if(b.mode === 'ascent'){ b.y = room.h + 80; }
    else if(b.mode === 'gecko'){ b.side = -1; b.x = geckoWallX(b, -1); b.y = -90; b.state = 'climb'; }
    else if(b.mode === 'yeti'){ b.y = -140; b.vy = 0; b.state = 'walk'; b.face = -1; }
    else if(b.mode === 'magpie'){ b.cx0 = W + 70; b.cy0 = -60; b.tx = b.x; b.x = b.cx0; b.y = b.cy0; b.state = 'hover'; }
  }
  b.px = b.x; b.py = b.y;
}

function updateCine(){
  const c = cine, b = boss;
  c.t++;
  if(c.skippable && !c.skip && c.t > 20 && input.jumpPressed){ c.skip = true; c.dur = Math.min(c.dur, c.t + 18); }
  input.jumpPressed = false;
  if(c.kind === 'dj') updateDJScene(c);
  if(c.kind === 'glue') updateGlue(c);   // Roi Gluant : il englue le double saut
  if(c.kind === 'gift') updateGift(c);   // salle `giftAll` : les quatre orbes des pouvoirs
  if(c.kind === 'ready') updateReady(c);   // le boss ne bouge pas : rien d'autre à faire
  else if(b && b.alive && c.kind === 'intro'){
    if(b.mode === 'slime'){
      if(!b.onGround){
        if(c.t > 40){
          b.vy += 0.5; b.y += b.vy;
          if(b.y + b.h >= FLOOR){
            b.y = FLOOR - b.h; b.onGround = true; b.vy = 0; b.squash = 0.45;
            addShake(12); dust(b.x + b.w / 2, FLOOR, 20); ring(b.x + b.w / 2, FLOOR - 4, '#ffffff', 6, 80, 26); SFX.thud();
          }
        }
      } else {
        if(c.t === CROWN_IN && !c.skip){ SFX.ting(); b.squash = 0.2; sparkle(b.x + b.w / 2, b.y - 8, 8, '#ffe066'); }   // v0.10.01 : sa couronne arrive après lui
        if(c.t === 150){ SFX.bossFlee(); addShake(6); }
        b.squash = c.t > 150 && c.t < 210 ? Math.sin((c.t - 150) * 0.5) * 0.2 * (1 - (c.t - 150) / 60) : b.squash + (0 - b.squash) * 0.12;
      }
    } else if(b.mode === 'swoop'){
      const k = easeInOutCubic(clamp((c.t - 20) / 130, 0, 1));
      b.x = lerp(b.cx0, b.tx, k) - Math.sin(k * Math.PI) * 120;
      b.y = lerp(b.cy0, 55, k) + Math.sin(k * Math.PI) * 90;
      if(c.t === 170){ SFX.warn(); addShake(5); burst(b.x + b.w / 2, b.y + b.h / 2, 14, '#cdd9ff', 3, 40, 0.05, 4, 'puff'); }
      b.cineGlow = c.t > 170 && c.t < 215;
    } else if(b.mode === 'arena'){
      b.appear = clamp((c.t - 30) / 70, 0, 1);
      if(c.t === 30) ring(b.x + b.w / 2, b.y + b.h / 2, '#ff5c9a', 70, 4, 30);
      if(c.t === 150){ SFX.bossFlee(); addShake(6); ring(b.x + b.w / 2, b.y + b.h / 2, '#ff5c9a', 8, 90, 30); }
    } else if(b.mode === 'gecko'){
      // it crawls down the left wall, then hisses
      b.t++;
      b.y = lerp(-90, 150, easeOutCubic(clamp((c.t - 20) / 120, 0, 1)));
      if(c.t === 150){ SFX.bossFlee(); addShake(6); b.fireT = 5; }
      if(c.t > 150 && c.t < 200 && c.t % 10 === 0) burst(b.x + b.w, b.y + b.h / 2, 3, '#9dff5a', 2, 20, 0.1, 3, 'goo');
    } else if(b.mode === 'yeti'){
      b.t++;
      if(b.y < FLOOR - b.h && c.t > 40){
        b.vy += 0.55; b.y += b.vy;
        if(b.y >= FLOOR - b.h){ b.y = FLOOR - b.h; b.vy = 0; addShake(14); dust(b.x + b.w / 2, FLOOR, 22); ring(b.x + b.w / 2, FLOOR - 4, '#ffffff', 6, 90, 26); SFX.thud(); }
      }
      if(c.t === 160){ b.state = 'roar'; SFX.bossFlee(); addShake(8); }
      if(c.t === 230) b.state = 'walk';
    } else if(b.mode === 'magpie'){
      b.t++;
      const k = easeInOutCubic(clamp((c.t - 20) / 130, 0, 1));
      b.x = lerp(b.cx0, b.tx, k) - Math.sin(k * Math.PI) * 140;
      b.y = lerp(b.cy0, 150, k) + Math.sin(k * Math.PI) * 70;
      b.face = -1;
      if(c.t === 165){ SFX.warn(); addShake(5); sparkle(b.x + b.w + 10, b.y + b.h / 2 - 4, 12, '#ffe066'); }
    } else if(b.mode === 'ascent'){
      const k = easeOutCubic(clamp((c.t - 30) / 110, 0, 1));
      b.y = lerp(room.h + 80, room.barrierY ? room.barrierY + 110 : 880, k);
      b.x += (W / 2 - b.w / 2 - b.x) * 0.05;
      if(c.t % 4 === 0 && k < 1) burst(b.x + b.w / 2, b.y + b.h, 3, '#ff8a3c', 1.5, 22, 0.05, 3);
      if(c.t === 150){ SFX.bossFlee(); addShake(8); ring(b.x + b.w / 2, b.y + b.h / 2, '#ff5c9a', 8, 90, 30); }
    }
  } else if(b && b.alive && c.kind !== 'glue'){   // glue : le Roi Gluant crache sa gelée (updateGlue)
    // turning furious: the boss shudders and flashes, then the arena changes
    b.hitT = c.t < 120 && (c.t < 24 || c.kind !== 'phase2') && c.t % 16 < 8 ? 2 : 0;
    if(c.kind === 'phase2') rageTick(b, c.t);   // v0.10.01 (09b)
    if(b.mode === 'swoop'){ b.x += (b.tx - b.x) * 0.04; b.y += (55 - b.y) * 0.06; b.state = 'hover'; }
    if(b.mode === 'slime') b.squash = c.t < 120 ? Math.sin(c.t * 0.4) * 0.12 : b.squash * 0.85;
    if(c.t === 2){ addShake(8); SFX.bossFlee(); }
    if(c.t === 120){ addShake(10); ring(b.x + b.w / 2, b.y + b.h / 2, '#ff6b6b', 8, 100, 30); burst(b.x + b.w / 2, b.y + b.h / 2, 30, '#ff6b6b', 5, 45); }
    if(c.t === 150 && spikes.some(s => s.pending)) SFX.crumble();
    for(const s of spikes) if(s.pending && c.t >= 150) s.appear = clamp((c.t - 150) / 60, 0, 1);
  }
  // phase 2: XELIAX walks off the strip where the spikes are about to come out
  if(c.kind === 'phase2' && c.walkTo === null){
    const zone = (room.phase2Spikes || [])[0];
    if(zone && player.onGround && player.y + player.h >= FLOOR - 2){
      const pc = player.x + player.w / 2;
      if(pc > zone.x - 16 && pc < zone.x + zone.w + 16) c.walkTo = pc - zone.x < zone.x + zone.w - pc ? zone.x - 26 : zone.x + zone.w + 26;
    }
  }
  if(c.t >= c.dur && player.onGround && c.walkTo === null) finishCine();
}

function finishCine(){
  const b = boss, k = cine ? cine.kind : null;
  cine = null;
  if(k === 'ready') heartFill = null;
  if(k === 'gift'){ giftEnd(); return; }   // pas de « Combat ! » après le cadeau des pouvoirs
  if(b && b.alive && k !== 'ready'){
    b.appear = 1; b.cineGlow = false; b.hitT = 0;
    if(k === 'intro'){
      if(b.mode === 'slime'){ b.y = FLOOR - b.h; b.onGround = true; b.vx = 0; b.vy = 0; b.squash = 0; b.hopT = 50; }
      else if(b.mode === 'swoop'){ b.x = b.tx; b.y = 55; b.state = 'hover'; b.stT = 200; b.fireT = 70; }
      else if(b.mode === 'arena'){ b.fireT = 80; }
      else if(b.mode === 'ascent'){ b.y = room.barrierY ? room.barrierY + 110 : 880; b.fireT = 100; }
      else if(b.mode === 'gecko'){ b.y = 150; b.x = geckoWallX(b, -1); b.side = -1; b.state = 'crawl'; b.stT = 130; b.fireT = 50; }
      else if(b.mode === 'yeti') yetiGround(b, 150, 70);
      else if(b.mode === 'magpie'){ b.x = b.tx; b.y = 150; b.state = 'hover'; b.stT = 80; b.fireT = 60; }
    } else {
      b.inv = 30;
      if(b.mode === 'slime'){ b.squash = 0; b.hopT = 40; }
      if(b.mode === 'swoop'){ b.state = 'hover'; b.stT = 140; b.fireT = 50; }
      if(b.mode === 'magpie'){ b.state = 'rise'; }
    }
  }
  for(const s of spikes) if(s.pending) s.pending = false;
  if(k === 'dj'){ steal = null; djOrb = null; hasDJ = false; bannerT = 240; showToast('Sans double saut… Gaston saura peut-être quoi faire.', 170); return; }
  // v55 : après la présentation, « Prêt ? » et les cœurs qui se remplissent, puis seulement « Combat ! »
  if(k === 'intro' && glueAfterIntro()) return;   // Roi Gluant : d'abord le double saut englué, puis « Prêt ? »
  if(k === 'glue') glueEnd();
  if((k === 'intro' || k === 'glue') && b && b.alive && !b.dying && !srOneHit()){ startReady(); return; }
  fightPop = 60;
  SFX.power();
  if((k === 'intro' || k === 'ready') && room.shootUp) showToast('Pendant ce combat, tes tirs partent vers le haut.', 170);
}

// season 2, start of the gorges: the double jump floats above XELIAX like a glowing bubble; the magpie dives,
// snatches it, flies over the gorge and lets it fall to the very bottom (Gaston finds it there, in La Faille)
let djOrb = null;
function updateDJScene(c){
  const t = c.t, S = steal, O = djOrb;
  if(!S || !O) return;
  const hx = player.x + player.w / 2, hy = player.y - 26 + Math.sin(t * 0.08) * 3;
  S.px = S.x; S.py = S.y;
  if(!S.got){ O.x = hx; O.y = hy; }
  if(t === 25){ popup(hx, hy - 22, 'Ton double saut', '#7df9ff'); sparkle(hx, hy, 10, '#7df9ff'); }
  if(t === 70){ S.on = true; S.x0 = camX + W + 70; S.y0 = camY - 60; SFX.warn(); setFace(anim, 'o', 60); }
  if(S.on && !S.got){
    const q = clamp((t - 70) / 40, 0, 1), e = q * q, cx = hx + 150, cy = hy - 120;
    S.x = (1 - e) * (1 - e) * S.x0 + 2 * (1 - e) * e * cx + e * e * hx - S.w / 2;
    S.y = (1 - e) * (1 - e) * S.y0 + 2 * (1 - e) * e * cy + e * e * hy - S.h / 2;
    S.state = q > 0.55 ? 'dive' : 'hover'; S.vx = -3; S.vy = 3; S.face = -1;
    if(t === 110){
      S.got = true; S.x1 = S.x; S.y1 = S.y;
      hasDJ = false;   // v54 : volé dès maintenant (sinon l'icône du HUD le montrait encore quand la cinématique s'efface)
      SFX.crack(); addShake(6); setFace(anim, 'hurt', 120);
      player.vy = -4; player.onGround = false; player.standingOn = null; player.sx = 0.75; player.sy = 1.3;
      burst(hx, hy, 14, '#7df9ff', 2.4, 30, 0.04, 3, 'star');
      showToast('La pie ! Elle t\'a volé ton double saut !', 110);
    }
  } else if(S.got && !O.fall){
    // off to the right, over the gorge, with the bubble in her beak
    const k = t - 110;
    S.x = S.x1 + k * 4.2; S.y = S.y1 - k * 0.6 - Math.sin(k * 0.2) * 6; S.face = 1; S.state = 'hover';
    O.x = S.x + S.w / 2 + 18; O.y = S.y + S.h / 2 + 6;
    if(k % 14 === 0) tone(1200 - k * 5, 0.06, 'square', 0.025, 900 - k * 4);
    if(k === 55){ O.fall = true; O.vy = -2; popup(O.x, O.y - 16, 'Oups !', '#ffe58a'); tone(700, 0.3, 'sine', 0.04, 160); }
  } else if(O.fall){
    // she lets go: the bubble tumbles down into the gorge, she flies off
    const k = t - 165;
    S.x += 4.5; S.y -= 1.5;
    O.vy = Math.min(O.vy + 0.25, 7); O.y += O.vy; O.x += 2.2;
    if(frame % 2 === 0) particles.push({x:O.x, y:O.y, vx:0, vy:-0.4, life:24, max:24, color:'#7df9ff', grav:0, size:2.6, type:'dot'});
    if(k === 40){ showToast('Elle l\'a fait tomber… tout au fond des gorges !', 150); setFace(anim, 'hurt', 100); }
    if(S.x > camX + W + 80) S.on = false;
  }
}
function drawDJOrb(){
  const O = djOrb;
  if(!O || !O.on) return;
  const r = 10 + Math.sin(frame * 0.15) * 1.2;
  softGlow(O.x, O.y, 26, 26, '125,249,255', 0.45);
  ctx.beginPath(); ctx.arc(O.x, O.y, r, 0, TAU); ctx.fillStyle = 'rgba(125,249,255,0.35)'; ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.strokeStyle = '#0e6f86'; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for(const dy of [-2, 4]){ ctx.beginPath(); ctx.moveTo(O.x - 5, O.y + dy); ctx.lineTo(O.x, O.y + dy - 5); ctx.lineTo(O.x + 5, O.y + dy); ctx.stroke(); }
}

// how far the letterbox bars are in (0 to 1)
function cineBars(){
  if(!cine || cine.kind === 'ready' || cine.kind === 'glue' || cine.kind === 'gift') return 0;   // « Prêt ? », double saut englué, cadeau des pouvoirs : pas de bandes noires
  return easeOutCubic(clamp(Math.min(cine.t / 18, (cine.dur - cine.t) / 18), 0, 1));
}

