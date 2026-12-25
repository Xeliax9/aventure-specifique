// =====================================================================
//  OUVERTURE DE LA SAISON 1 (demande du 25 décembre 2026 : plus belle, et qui devient le jeu sans aucune coupure)
//  Tout se passe dans le VRAI décor de la salle 1-1, un peu à gauche de son entrée, avec le vrai XELIAX (`player`, `anim`) :
//   0    l'aube sur les Plaines : il dort près de sa ficelle aux olives, posée sur son coussin
//   vol  l'ombre du Seigneur Pourpre prend la ficelle et file vers la droite
//   rev  il s'étire, sourit, va vers le coussin… vide
//   cri  gros plan : « MA FICELLE AUX OLIVES ?! », puis la larme, puis il se décide
//   go   il part en courant, la caméra recule, le jour se lève, le titre passe dans le ciel, il saute un trou
//   fin  il freine à l'endroit exact où commence la salle : la caméra est déjà celle du jeu, on joue
//  Rien n'est échangé au dernier moment : à la dernière image, il n'y a plus que la salle elle-même. Le HUD et le carton du
//  chapitre arrivent ensuite, en douceur (opHud, bannerT). La cinématique se passe après l'avoir vue une fois : la salle
//  apparaît alors en fondu, et on joue tout de suite.
// =====================================================================
const OP = {t:0, skippable:false, done:true, go:0, hudT:1e9, snap:null, snapT:0, etat:'', cam:null, vole:false};
// les moments, en images (60 par seconde)
const OP_T = {vol:92, prend:128, file:150, rev:176, debout:212, marche:226, vide:264, cri:312, triste:374, decide:424, go:452};
const OP_LEN = 700;                        // jamais plus long que ça (il arrive vers 640)
const OP_X = 30, OP_Y = 312;               // le départ de la salle 1-1, les pattes au sol
const OP_LIT = -716, OP_COUSSIN = -622;    // où il dort, où est le coussin (le sol est à y = 340)
const OP_SOL = [{x:-1120, w:790}, {x:-246, w:246}];   // le sol avant l'entrée de la salle, avec un trou à sauter
const OP_V = 4.3, OP_GLISSE = 0.82;        // sa course, son freinage
const opArret = () => OP_GLISSE / (1 - OP_GLISSE);    // distance de freinage pour une vitesse de 1

function startOpening(){
  if(chIndex !== 0 || rIndex !== 0) startChapter(0, false);
  setState('opening');
  const E = OP;
  E.t = 0; E.done = false; E.go = 0; E.hudT = 0; E.snap = null; E.vole = false; E.saut = false; E.frein = false;
  E.skippable = !!save.openingSeen;
  save.openingSeen = true; persist();
  timerRunning = false; bannerT = 0; particles = []; popups = [];
  // le sol continue à gauche de la salle : hors d'atteinte (XELIAX ne sort pas de la salle), rangé en dernier (les ennemis
  // comptent les plateformes), il disparaît avec la salle
  if(!platforms.some(p => p.ouv)) for(const s of OP_SOL) platforms.push({x:s.x, y:340, w:s.w, h:20, dx:0, dy:0, cT:0, gone:false, rT:0, appear:1, ox:s.x, oy:340, fT:0, fvy:0, loose:false, seed:77 + s.w, move:null, ouv:true});
  Object.assign(anim, makeCharAnim(), {hero:true});
  opPose(OP_LIT, true);
  anim.lid = 1; anim.dy = 12;
  opCamera(0);
}
// XELIAX posé au sol, sans élan
function opPose(x, sol){
  Object.assign(player, {x, y:OP_Y, vx:0, vy:0, facing:1, onGround:sol, standingOn:null, sx:1, sy:1, coyote:6, buffer:0, invuln:0, hurtT:0, dead:false});
  player.px = x; player.py = OP_Y;
}
// la main au joueur : rien ne bouge à l'écran, c'est déjà la salle
function endOpening(){
  if(OP.done) return;
  OP.done = true; OP.hudT = 0; OP.go = 0;
  opPose(OP_X, true);
  camZoom.z = 1; zoomRendu(); snapCamera();
  bakedFree('ouvertureGros');
  for(const k of ['opSol', 'opRayons', 'opCoussin', 'opFicelle', 'opTitreFicelle']) if(legendCache[k]){ legendCache[k].width = 1; delete legendCache[k]; }   // ne serviront plus
  setState('play');
  bannerT = 240 + 26;   // le carton du chapitre après les cœurs et les pièces
}
// passée : l'image du moment s'efface sur la salle, déjà en jeu
function skipOpening(){
  const c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height;
  toileCtx(c).drawImage(canvas, 0, 0);
  while(platforms[platforms.length - 1].ouv) platforms.pop();
  Object.assign(anim, makeCharAnim(), {hero:true});
  particles = []; popups = [];
  endOpening();
  for(let i = 0; i < 40; i++) opHero(0);   // sa pose de repos
  OP.snap = c; OP.snapT = 0;
}
// après l'ouverture (render, 14) : le HUD qui arrive, l'image passée qui s'efface
const OP_FONDU = 18;
function opHudFade(){
  if(OP.hudT >= 1e9) return 0;
  if(state === 'opening') return 1;
  if(state !== 'play' || stateT > 40){ OP.hudT = 1e9; return 0; }
  return 1 - easeInOutCubic(clamp((stateT - 8) / 28, 0, 1));
}
function drawOpFondu(){
  if(!OP.snap) return;
  const a = 1 - (stateT - 1 + ALPHA) / OP_FONDU;
  if(a <= 0 || state !== 'play' || OP.snap.width !== canvas.width){ OP.snap.width = OP.snap.height = 0; OP.snap = null; return; }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = easeInOutCubic(clamp(a, 0, 1)); ctx.drawImage(OP.snap, 0, 0); ctx.restore();
}

// la pose du jeu, avec une touche imaginaire (dir) à la place de celles du joueur
function opHero(dir, face){
  const l = input.left, r = input.right;
  input.left = dir < 0; input.right = dir > 0;
  if(face) setFace(anim, face, 4);
  stepHero();
  input.left = l; input.right = r;
}
const opK = (a, b) => clamp((OP.t - a) / (b - a), 0, 1);
function opGoutte(dx, dy, vx, vy, r = 1.5){ if(fxPlace()) fxAdd('dot', player.x + 11 + dx, player.y + player.h + dy, vx, vy, 46, '#9fdcff', r, 0.05, 0, 0, 0.995); }

function updateOpening(){
  const E = OP, a = anim, p = player;
  if(E.done) return;
  const t = ++E.t, T = OP_T;
  if(E.skippable && t > 30 && input.jumpPressed){ SFX.menu(); skipOpening(); return; }
  if(t >= OP_LEN){ endOpening(); return; }
  animNpcs();
  p.sx += (1 - p.sx) * 0.2; p.sy += (1 - p.sy) * 0.2;
  const hx = p.x + 11;
  if(t < T.rev){                                         // ---- il dort, on lui prend sa ficelle
    const ronfle = t % 60, vent = t > T.vol + 20 && t < T.rev;
    stepCharAnim(a, {vx:0, vy:0, onGround:true, facing:1, sleep:true});
    vers(a, [1.25, 0.2], [1.2, -0.2], [-1.5, -0.1], [1.5, 0.1], 9);   // étalé sur l'herbe
    if(ronfle === 20 && t < T.vol) setFace(a, 'o', 20);
    if(t === T.prend + 4 || t === T.file + 4) a.wobV += 0.22;             // le souffle le fait trembler, il dort toujours
    a.lid = 1; a.dy = 12;
    if(t === 2) endTune([392, 494, 587, 494, 659, 587], 0.3, 'sine', 0.035);
    if(ronfle === 22 && t < T.vol) tone(120, 0.42, 'triangle', 0.028, 88);
    if(ronfle === 44 && t < T.vol) tone(210, 0.3, 'sine', 0.018, 300);
    if(t === T.vol) SFX.finTension(0, 1);
    if(t === T.prend - 6) SFX.ting();
    if(t === T.file){ SFX.bossFlee(); addShake(2); E.vole = true; }
    if(t > T.prend - 8 && t < T.file && t % 3 === 0 && fxPlace()) fxAdd('star', OP_COUSSIN + fxS() * 18, 324 - fxR() * 6, fxS() * 0.4, -0.9 - fxR(), 30, t % 2 ? '#b98cff' : '#ff5c9a', 2.6, 0, fxR() * TAU, 0.12, 0.98);
    if(t > T.file && t < T.file + 16 && fxPlace()){ const o = opOmbre(t); fxAdd('star', o.x + fxS() * 8, o.y + fxS() * 8, 0.3, 0.2, 34, t % 2 ? '#b98cff' : '#ff5c9a', 3, 0.02, fxR() * TAU, 0.12, 0.98); }
  } else if(t < T.marche){                               // ---- il s'étire et se lève
    const k = opK(T.rev, T.debout), leve = easeInOutCubic(clamp((t - T.rev - 14) / 14, 0, 1));
    if(t === T.rev + 6){ setFace(a, 'open', 34); tone(300, 0.4, 'sine', 0.04, 520); }
    stepCharAnim(a, {vx:0, vy:0, onGround:true, facing:1, stretch:t > T.rev + 10 && t < T.debout, look:{x:0.2, y:-0.4}});
    if(leve < 1) vers(a, null, null, [-1.45 * (1 - leve), 0.1], [1.45 * (1 - leve), -0.1], 1.6);
    if(t === T.rev + 16){ p.sx = 0.84; p.sy = 1.2; }
    if(t === T.rev + 30){ p.sx = 1.12; p.sy = 0.9; SFX.land(); }
    a.dy = 12 * (1 - leve) - (REDUCED ? 0 : 7 * Math.sin(Math.PI * leve)); a.lid = k < 0.6 ? 1 - 0.5 * k : Math.max(0, a.lid - 0.12);
    a.sx = p.sx; a.sy = p.sy;
  } else if(t < T.vide){                                 // ---- tout content, il va chercher sa ficelle
    p.vx += ((t < T.vide - 12 ? 1.5 : 0) - p.vx) * 0.3; if(t >= T.vide - 4) p.vx = 0;
    p.x += p.vx;
    if(t === T.marche) SFX.ting();
    stepCharAnim(a, {vx:p.vx, vy:0, onGround:true, facing:1, look:{x:0.9, y:0.35}});
    a.lid = 0; heroRun(1);
  } else if(t < T.cri){                                  // ---- le coussin vide
    const k = t - T.vide;
    if(k === 0){ p.sx = 0.86; p.sy = 1.16; a.wobV += 0.3; tone(520, 0.12, 'triangle', 0.05); tone(392, 0.2, 'triangle', 0.05, null, 0.12); }
    setFace(a, 'o', 6);
    if(k === 8 || k === 15) a.blinkP = 0.001;
    const derriere = k > 22 && k < 36;
    stepCharAnim(a, {vx:0, vy:0, onGround:true, facing:derriere ? -1 : 1, look:derriere ? {x:0.9, y:0.1} : {x:0.75, y:0.8}});
    a.sx = p.sx; a.sy = p.sy;
  } else if(t < T.triste){                               // ---- le cri
    const k = t - T.cri, u = k / (T.triste - T.cri);
    if(k === 0){ addShake(9); SFX.finChoc(); }
    setFace(a, 'o', 6);
    stepCharAnim(a, {vx:0, vy:0, onGround:true, facing:1, hurt:k > 6, look:{x:0.05, y:-0.05}});
    a.curFace = 'o';
    const q = REDUCED ? 0 : Math.sin(k * 0.9) * 0.035 * (1 - u); a.sx = 1.04 + q; a.sy = 1.04 - q; a.lid = 0; a.blinkP = 0;   // les yeux grands ouverts
    if(k > 6 && k % 5 === 0) for(const c of [-1, 1]) opGoutte(c * 9, -28, c * (0.8 + fxR() * 0.7), -0.5 - fxR() * 0.5);
  } else if(t < T.decide){                               // ---- la larme
    const k = t - T.triste;
    if(k === 2) SFX.finTriste();
    setFace(a, 'sad', 6);
    stepCharAnim(a, {vx:0, vy:0, onGround:true, facing:1, sad:true}); a.sx = a.sy = 1;
    if(k === 8 || k === 26) opGoutte(k === 8 ? -5 : 7, -22, 0, 0.1, 1.9);
  } else if(t < T.go){                                   // ---- il se décide
    const k = t - T.decide, prend = clamp((k - 12) / 8, 0, 1);
    if(k === 0){ a.wobV += 0.3; tone(392, 0.09, 'triangle', 0.05); tone(587, 0.16, 'triangle', 0.05, null, 0.09); }
    if(k === 14) SFX.power();
    if(k < 12) setFace(a, 'smile', 6); else setFace(a, 'open', 6);
    a.lid = k < 14 ? 0.3 : Math.max(0, a.lid - 0.06);
    // il tricote sur place, penché en arrière, puis il est lâché
    stepCharAnim(a, {vx:k < 12 ? 0 : 6 * prend, vy:0, onGround:true, facing:1, look:{x:0.95, y:0}});
    if(k >= 12){ a.lean += (-0.2 - a.lean) * 0.4; if(k % 3 === 0) solPuff(hx - 8, 339, -1.4 - fxR(), -0.4 - fxR() * 0.5, 2.6 + fxR(), 20); }
  } else {                                               // ---- la course, jusqu'à la salle
    const k = t - T.go;
    if(k === 0){ p.sx = 1.3; p.sy = 0.78; dust(hx - 6, 340, 8, 1, -1.4); SFX.flip(); }
    if(k === 8) SFX.win();
    const reste = OP_X - p.x;
    if(!E.frein && p.onGround && reste <= p.vx * opArret()) E.frein = true;
    if(E.frein){                                         // le dérapage s'arrête pile au départ de la salle
      p.vx *= OP_GLISSE; if(p.vx < 0.06) p.vx = 0;
      p.x = OP_X - p.vx * opArret();
      heroRun(-1); if(t % 3 === 0 && p.vx > 0.8) solPuff(p.x + 20, 339, 0.8, -0.4, 2.6, 20);
      if(p.vx === 0){ p.x = OP_X; if(++E.go > 5){ opHero(0); endOpening(); return; } }
      opHero(0);
    } else {
      p.vx += (OP_V - p.vx) * 0.3; p.x += p.vx;
      if(!E.saut && p.x + 11 > OP_SOL[0].x + OP_SOL[0].w - 26){ E.saut = true; p.vy = -8.4; p.onGround = false; p.sx = 0.76; p.sy = 1.3; SFX.jump(); dust(p.x + 11, 340, 6); }
      if(!p.onGround){
        p.vy += GRAVITY; p.y += p.vy;
        if(p.y >= OP_Y && p.vy > 0){ const v = p.vy; p.y = OP_Y; p.vy = 0; p.onGround = true; p.sx = 1.25; p.sy = 0.8; heroLand(v); SFX.land(); }
      }
      heroRun(1); opHero(1, k < 100 ? 'open' : null);
    }
    if(p.x > -330) updateWalkers();
  }
}

// ---------------------------------------------------------------- la caméra
// [image, grossissement, milieu de la vue] : le bas de la vue reste toujours le bas de la salle
const OP_VUES = [[0, 2.3, -660], [92, 2.55, -668], [122, 2.0, -640], [172, 2.0, -640], [206, 2.65, -668], [264, 2.75, -646], [308, 3.0, -650]];
function opVue(T){
  const hx = ix(player) + 11, M = OP_T;
  if(T >= M.go){                                         // la course : elle recule, le devance, et devient celle du jeu
    const z = REDUCED ? 1 : lerp(2.2, 1, easeInOutCubic(clamp((T - M.go) / 84, 0, 1))), av = 279 * easeInOutCubic(clamp((T - M.go) / 150, 0, 1));
    return [z, Math.min(320, hx + av)];
  }
  if(T >= M.cri){
    if(REDUCED) return [T < M.decide ? 5 : 2.2, hx + 2];
    const k = easeOutCubic(clamp((T - M.cri) / 11, 0, 1)), r = easeInOutCubic(clamp((T - M.decide + 4) / 34, 0, 1));
    return [lerp(lerp(3, 5.7, k) - 0.7 * clamp((T - M.cri - 11) / 90, 0, 1), 2.2, r), hx + 2 * k * (1 - r)];
  }
  let i = 0; while(i < OP_VUES.length - 1 && T >= OP_VUES[i + 1][0]) i++;
  const A = OP_VUES[i], B = OP_VUES[Math.min(i + 1, OP_VUES.length - 1)];
  if(REDUCED) return [A[1], A[2]];
  const k = B === A ? 0 : easeInOutCubic(clamp((T - A[0]) / (B[0] - A[0]), 0, 1));
  return [lerp(A[1], B[1], k), lerp(A[2], B[2], k)];
}
// règle camX et le gros plan du jeu (camZoom, worldCam : 03) pour voir la vue voulue ; rend la caméra
function opCamera(T){
  let [z, m] = opVue(T);
  if(z < 1.002) z = 1;
  const L = m - W / 2 / z, haut = H - H / z, cx = m - W / 2, a = clamp((z - 1) / (OUTRO_ZOOM - 1), 0, 1);
  const avant = camZoom.z;
  camZoom.z = z;
  if(z > 1){ camZoom.fx = (z * L + a * W / 2 - (1 - a) * cx) / (z - 1 + a); camZoom.fy = (z * haut + a * H / 2) / (z - 1 + a); }
  else if(avant > 1) zoomRendu();
  prevCamX = camX = cx; prevCamY = camY = 0;
  // le fond : à gauche de la salle, il ralentit en douceur (ses images vont jusqu'à un écran avant l'entrée, pas plus loin)
  return {z, cx, fond:cx < 0 ? -W * (1 - Math.exp(cx / W)) : cx, X:x => (x - L) * z, Y:y => (y - haut) * z};
}

// ---------------------------------------------------------------- le dessin
// v0.10.01 (lumière) : une rangée de collines éclairée d'un côté. sens = 1 : soleil à droite, -1 : à gauche ; le versant qui le
// regarde s'éclaire, l'autre passe à l'ombre, la brume monte du creux, un liseré court sur la crête ; arbres = couleur ou
// null. Une bande gardée en image (drawBand, 08), comme avant : seul le défilement a lieu à chaque image
function opColline(key, off, base, amp, f1, f2, col, o, f = 0){
  const fn = x => hillY(x, 0, amp, f1, f2), lo = -amp * 1.45 - (o.arbres ? 34 : 4), hi = 96;
  drawBand('op|' + key + col, f, off, base, lo, hi, (g, x0, x1) => {
    const crete = () => { g.beginPath(); for(let x = Math.floor(x0 / 4) * 4; x <= x1 + 4; x += 4) g.lineTo(x, fn(x)); };
    if(o.arbres) for(let k = Math.floor(x0 / 90) - 1; k * 90 < x1 + 60; k++){   // mêmes arbres, mêmes places que hillsLayer
      if(hash(k * 31) < 0.45) continue;
      const x = k * 90 + hash(k * 7) * 40, s = 0.8 + hash(k * 3) * 0.6;
      g.save(); g.translate(x, fn(x) + 2); g.scale(o.sens, 1); s1Arbre(g, 0, 0, s, 0.22 + hash(k * 13) * 0.75, o.arbres); g.restore();
    }
    if(o.nuit){ g.globalCompositeOperation = 'source-atop'; g.fillStyle = rgba(o.omb, o.nuit); g.fillRect(x0, lo, x1 - x0, hi - lo); g.globalCompositeOperation = 'source-over'; }   // les arbres dans la pénombre
    crete(); g.lineTo(x1 + 4, hi); g.lineTo(x0 - 4, hi); g.closePath(); g.fillStyle = col; g.fill();
    g.save(); g.clip();
    s1Pente(g, fn, x0, x1, lo, hi, o.lum, o.omb, o.force * o.sens);
    g.fillStyle = s1Grad(g, 4, hi, rgba(o.bas, 0), rgba(o.bas, 1)); g.fillRect(x0, lo, x1 - x0, hi - lo);
    crete(); g.strokeStyle = o.lum; if(!LITE){ g.globalAlpha = 0.12; g.lineWidth = 9; g.stroke(); } g.globalAlpha = 0.75; g.lineWidth = 1.8; g.stroke();
    g.restore();
  }, o.bas);
}
function opFree(){ for(const k of [...BANDS.keys()]) if(k.startsWith('op|')) BANDS.delete(k); }   // rend la mémoire
// le coussin rouge (avec la ficelle tant qu'elle n'est pas volée)
function opBed(x, y, s, full, glow = true){   // glow = false : la ficelle sans halo (écran titre)
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(16,0,40,0.28)'; ctx.beginPath(); ctx.ellipse(0, 3, 30, 5, 0, 0, TAU); ctx.fill();
  rr(-27, -11, 54, 13, 6); ctx.fillStyle = '#c23646'; ctx.fill();
  rr(-25, -10.4, 50, 7, 4); ctx.fillStyle = '#e25a5c'; ctx.fill(); ctx.fillStyle = 'rgba(255,214,190,0.6)'; ctx.fillRect(-20, -10, 40, 1.1);   // le dessus bombé prend la lumière
  rr(-27, -11, 54, 13, 6); ctx.strokeStyle = '#6a1422'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = '#ffd54a'; for(const dx of [-27, 27]){ ctx.beginPath(); ctx.arc(dx, -4, 2.6, 0, TAU); ctx.fill(); }
  if(full) drawFicelle(0, -15, 40, -0.05, glow, 6.5);
  else { ctx.fillStyle = 'rgba(106,20,34,0.55)'; ctx.beginPath(); ctx.ellipse(0, -8, 19, 2.6, 0, 0, TAU); ctx.fill(); }
  ctx.restore();
}
// l'ombre du Seigneur Pourpre (on ne voit que sa forme et son œil) ; face : le côté où il regarde
function opShadow(x, y, face, carry, oy = 0.5, tour = 0){
  ctx.save(); ctx.translate(x, y);
  softGlow(0, 0, 62, 62, '150,60,220', 0.5);
  ctx.save(); ctx.rotate(tour + (REDUCED ? 0 : frame * 0.03));
  ctx.drawImage(legendPeint('ombrePourpre', 72, 72, () => {
    ctx.fillStyle = '#1a0a33'; ctx.beginPath();
    for(let i = 0; i < 10; i++){ const a = i * TAU / 10; ctx.moveTo(Math.cos(a) * 32, Math.sin(a) * 32); ctx.lineTo(Math.cos(a + 0.22) * 18, Math.sin(a + 0.22) * 18); ctx.lineTo(Math.cos(a - 0.22) * 18, Math.sin(a - 0.22) * 18); ctx.closePath(); }
    ctx.fill(); ctx.beginPath(); ctx.arc(0, 0, 21, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(170,96,220,0.75)'; ctx.lineWidth = 1.4; ctx.stroke();
  }, 8), -36, -36, 72, 72);
  ctx.restore();
  ctx.drawImage(legendPeint('oeilOmbre', 32, 32, () => {
    ctx.beginPath(); ctx.arc(0, 0, 13.5, 0, TAU); ctx.fillStyle = '#4a1c52'; ctx.fill();
    ctx.fillStyle = '#1a0a33'; ctx.beginPath(); ctx.ellipse(0, -11, 15, 6.5, 0, 0, TAU); ctx.fill();   // la paupière, lourde
  }, 8), -16, -16, 32, 32);
  ctx.drawImage(legendPeint('irisOmbre', 18, 18, () => {
    ctx.beginPath(); ctx.arc(0, 0, 7, 0, TAU); ctx.fillStyle = '#ff3d6e'; ctx.fill(); ctx.strokeStyle = '#8c0f3c'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = '#14030a'; ctx.beginPath(); ctx.ellipse(0, 0, 3, 4.8, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(-2.4, -2.6, 1.5, 0, TAU); ctx.fill();
  }, 8), face * 4.5 - 9, oy * 5 - 9, 18, 18);
  if(carry) opFicelle(0, 32, 0.12 * face);
  ctx.restore();
}
function opFicelle(x, y, rot){ ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.drawImage(legendPeint('opFicelle', 44, 12, () => drawFicelle(0, 0, 40, 0, false, 6.5), 12), -22, -6, 44, 12); ctx.restore(); }
// où est l'ombre à l'image T : elle descend, se penche sur le coussin, puis file vers la droite
function opOmbre(T){
  const M = OP_T, a = easeOutCubic(clamp((T - M.vol) / 34, 0, 1)), b = easeInCubic(clamp((T - M.file) / 22, 0, 1)), flotte = REDUCED ? 0 : Math.sin(T * 0.12) * 2.5;
  return {x:lerp(-470, OP_COUSSIN, a) + b * 330 - 14 * Math.sin(Math.PI * clamp((T - M.file) / 11, 0, 1)), y:lerp(150, 262, a) - b * 120 + flotte, a, b};
}

function opFree(){ for(const k of [...BANDS.keys()]) if(k.startsWith('op|')) BANDS.delete(k); }   // rend la mémoire (écran titre)
// le sol en gros plan : la terre en image (sinon retracée en entier à chaque image du zoom), l'herbe par-dessus, vivante
const OP_VU = {x:-850, w:360, y:320, h:42};
function opSol(p, x, y, w, h, th){
  const z = camZoom.z, V = OP_VU, L = viewX + W / 2 - W / 2 / z;
  if(z <= 1.002 || PL_PASS !== 0 || L < V.x || L + W / z > V.x + V.w) return false;
  ctx.drawImage(legendPeint('opSol', V.w, V.h, () => { ctx.translate(-V.x - V.w / 2, -V.y - V.h / 2); PL_PASS = 1; try{ drawSolid(p, x, y, w, h, th); } finally { PL_PASS = 0; } }, 11.3), V.x, V.y, V.w, V.h);
  PL_PASS = 4; drawSolid(p, x, y, w, h, th); PL_PASS = 0;
  return true;
}
// un texte qui surgit, puis s'efface à l'image t1
function opCaption(text, y, t0, t1, size=24, col='#ffffff'){
  const T = OP.t - 1 + ALPHA, t = T - t0; if(t < 0 || T > t1) return;
  const s = REDUCED ? 1 : easeOutBack(clamp(t / 16, 0, 1));
  ctx.save(); ctx.globalAlpha = clamp((t1 - T) / 12, 0, 1) * clamp(t / 6, 0, 1); ctx.translate(W / 2, y); ctx.scale(s, s);
  outlined(text, 0, 0, size, col, '#1d1442', 6, FD, 400, 'center');
  ctx.restore();
}
// l'aube : un ciel posé sur celui de la salle, qui s'efface quand le jour se lève
const OP_CIEL = [[0, 'rgba(34,38,112,0.95)'], [0.3, 'rgba(140,70,146,0.9)'], [0.56, 'rgba(255,138,120,0.84)'], [0.7, 'rgba(255,186,120,0.72)'], [0.82, 'rgba(150,84,150,0.62)'], [1, 'rgba(58,44,118,0.6)']];
const opAube = T => T < OP_T.rev ? 1 : T < OP_T.go ? lerp(1, 0.62, clamp((T - OP_T.rev) / 90, 0, 1)) : 0.62 * (1 - easeInOutCubic(clamp((T - OP_T.go) / 116, 0, 1)));
function drawOpening(){
  const E = OP, M = OP_T, T = E.t - 1 + ALPHA;
  ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
  const cam = opCamera(T), aube = opAube(T);
  viewX = cam.cx; viewY = 0;
  let sx = 0, sy = 0;
  if(shake > 0){ sx = shake * (Math.sin(frame * 1.7) * 0.6 + Math.sin(frame * 3.3) * 0.4); sy = shake * (Math.cos(frame * 2.1) * 0.6 + Math.sin(frame * 4.1) * 0.4); }
  ctx.save(); ctx.translate(sx, sy);
  // ---- le fond : celui de la salle, sous l'aube
  const cri = clamp((T - M.cri) / 5, 0, 1) * (1 - clamp((T - M.triste + 4) / 22, 0, 1));
  if(cri < 1) drawBackground(cam.fond, 0);
  if(aube > 0.004 && cri < 1){
    ctx.save(); ctx.globalAlpha = aube; skyFill('opAube', OP_CIEL, 'aube', false); ctx.restore();
    softGlow(150, 236, 250, 150, '255,206,140', 0.75 * aube);
    ctx.fillStyle = '#fff6dc'; const s = ctx.globalAlpha; ctx.globalAlpha = 0.75 * clamp((aube - 0.55) / 0.45, 0, 1);
    ctx.beginPath(); for(let i = 0; i < 26; i++){ const r = 0.6 + hash(i * 5) * 0.8; ctx.rect(hash(i * 13) * W, 28 + hash(i * 7) * 110, r, r); } ctx.fill(); ctx.globalAlpha = s;
  }
  if(E.t < 2) opChauffe(cam);   // encore sous le noir : les grandes images des scènes suivantes, prêtes d'avance
  // ---- le cri : les rayons remplacent le ciel
  if(cri > 0) opRayons(cri, T - M.cri, cam, sx, sy);
  // ---- le monde : le coussin, puis la salle et XELIAX
  ctx.save(); worldCam(cam.cx, 0);
  if(onView(OP_COUSSIN - 30, 300, 60, 40, 20)) opCoussin(T);
  drawWorld();
  if(T > M.vol && T < M.file + 24){ const o = opOmbre(T); opShadow(o.x, o.y, T < M.prend ? 0 : T < M.file ? -0.9 : 1, T >= M.prend + 12, T < M.file ? 0.8 : 0, o.b * 3); }
  ctx.restore();
  drawAmbient(cam.fond, 0);
  drawLighting(cam.X(ix(player) + 11), cam.Y(iy(player) + 14));
  drawSkinGlowOver();
  const voile = 0.17 * aube + 0.24 * Math.sin(Math.PI * clamp((T - M.vol) / (M.rev - M.vol), 0, 1));   // la pénombre, plus forte quand l'ombre passe
  if(voile > 0.004){ ctx.fillStyle = `rgba(38,14,84,${voile.toFixed(3)})`; ctx.fillRect(-20, -20, W + 40, H + 40); }
  ctx.restore();
  // ---- ce qui s'écrit
  if(T < M.vol + 10) for(let i = 0; i < 3; i++){
    const q = ((T * 0.0125 + i / 3) % 1), a = Math.sin(q * Math.PI) * clamp((M.vol + 10 - T) / 14, 0, 1);
    if(a > 0.01){ ctx.save(); ctx.globalAlpha = a; txt('z', cam.X(player.x + 26) + q * 26, cam.Y(314) - q * 54, 11 + q * 12, '#ffffff', 700); ctx.restore(); }
  }
  opCaption('Un matin, dans les Plaines…', 66, 20, M.vol + 6, 24, '#ffe58a');
  if(T > M.vide + 5 && T < M.cri) bubbleAt('Hein ?', cam.X(player.x + 24), cam.Y(302) - 6);
  opCaption('MA FICELLE AUX OLIVES ?!', 62, M.cri + 6, M.triste + 6, 30, '#ffe58a');
  opTitre(T);
  endBars(clamp(T / 20, 0, 1) * clamp((cam.z - 1) / 1.1, 0, 1));   // elles s'ouvrent avec la vue : jamais devant le sol
}
function opCoussin(T){
  const M = OP_T, vol = clamp((T - M.prend) / 12, 0, 1), y = 340;
  ctx.save(); ctx.translate(OP_COUSSIN, y);
  ctx.drawImage(legendPeint('opCoussin', 64, 26, () => opBed(0, 4, 1, false), 12), -32, -17, 64, 26);
  ctx.restore();
  if(T >= M.prend + 12) return;
  const o = opOmbre(T);
  softGlow(OP_COUSSIN, y - 16, 34, 26, '255,226,150', 0.4 * (1 - vol));
  opFicelle(lerp(OP_COUSSIN, o.x, vol), lerp(y - 15, o.y + 32, easeInOutCubic(vol)) - (T > M.prend - 14 && !REDUCED ? Math.abs(Math.sin(T * 0.9)) * 1.2 : 0), -0.05 + 0.2 * Math.sin(vol * 6));
}
function opRayons(a, k, cam, sx, sy){
  const X = cam.X(player.x + 13), Y = cam.Y(321);
  ctx.save(); ctx.globalAlpha = a;
  ctx.translate(-sx, -sy);   // le fond ne tremble pas : jamais de bord vide
  opaqueBack('ouvertureGros', 12, 0, 0, () => {
    const g = ctx.createRadialGradient(W / 2, 170, 20, W / 2, 170, 420);
    g.addColorStop(0, '#ffb3a0'); g.addColorStop(0.45, '#c2457a'); g.addColorStop(1, '#2a0f5c');
    ctx.fillStyle = g; ctx.fillRect(0, -12, W, H + 24);
  });
  ctx.translate(X + sx, Y + sy); if(!REDUCED) ctx.rotate(k * 0.012);
  ctx.drawImage(legendPeint('opRayons', 1160, 1160, () => {   // en image : un tracé plein écran qui tourne coûtait le quart des images par seconde
    for(let i = 0; i < 18; i++){ const q = i * TAU / 18; ctx.fillStyle = i & 1 ? 'rgba(20,4,50,0.2)' : 'rgba(255,255,255,0.1)'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(q - 0.08) * 580, Math.sin(q - 0.08) * 580); ctx.lineTo(Math.cos(q + 0.08) * 580, Math.sin(q + 0.08) * 580); ctx.fill(); }
  }, 1.6), -580, -580, 1160, 1160);
  ctx.restore();
}
function opChauffe(cam){
  opRayons(0.01, 0, cam, 0, 0);
  ctx.save(); ctx.globalAlpha = 0.01; opTitreFicelle(); opShadow(W / 2, H / 2, 1, true); ctx.restore();
}
function opTitreFicelle(){ ctx.drawImage(legendPeint('opTitreFicelle', 246, 16, () => drawFicelle(0, 0, 236, 0, false, 9), 8), -123, -8, 246, 16); }
// le titre du jeu, dans le ciel, pendant qu'il court
function opTitre(T){
  const k = T - OP_T.go - 22, a = clamp(k / 16, 0, 1) * (1 - easeInOutCubic(clamp((k - 112) / 26, 0, 1)));
  if(a <= 0) return;
  const e = easeOutCubic(clamp(k / 18, 0, 1));
  ctx.save(); ctx.globalAlpha = a;
  outlined('L\'aventure', W / 2, 88 + (1 - e) * 10, 26, PAL.creme, '#1d1442', 6);
  ctx.font = `400 56px ${FD}`;
  let x = W / 2 - ctx.measureText('spécifique').width / 2;
  [...'spécifique'].forEach((ch, i) => {   // les lettres tombent une à une, comme à l'accueil
    const w = (ctx.font = `400 56px ${FD}`, ctx.measureText(ch).width), q = clamp((k - 4 - i * 1.6) / 11, 0, 1);
    if(q > 0){ ctx.globalAlpha = a * q; outlined(ch, x + w / 2, 142 - (REDUCED ? 0 : (1 - easeOutBack(q)) * 26), 56, '#ffffff', '#1d1442', 8); }
    x += w;
  });
  const f = easeOutCubic(clamp((k - 24) / 18, 0, 1));
  if(f > 0){ ctx.globalAlpha = a * f; ctx.translate(W / 2, 164); ctx.rotate(-0.015); ctx.scale(0.4 + 0.6 * f, 1); opTitreFicelle(); }
  ctx.restore();
}
