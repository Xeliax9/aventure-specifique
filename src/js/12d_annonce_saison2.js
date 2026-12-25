// =====================================================================
//  L'ANNONCE DE LA SAISON 2 (refaite pour la v0.10.01)
//  Après la fin de la saison 1 (la pie vole la ficelle, carton « À suivre… », Espace), avant l'écran des résultats.
//  Tout est piloté par ANN.t (images à 60/s, boucle à pas fixe ; aucun setTimeout).
//   Le voyage  XELIAX traverse en courant les quatre vrais mondes de la saison 1. Chacun est un tableau : le montant de
//              bois qui passe entre deux mondes est le bord de son cadre.
//   La galerie la caméra recule : les quatre tableaux sont accrochés au mur, chacun reçoit sa médaille et son nom, puis
//              « SAISON 1 — TERMINÉE ». La pie passe, il lui court après.
//   La nuit    la dernière colline des Plaines, le saut devant la lune, les nuages qui montent
//   Le final   « L'aventure continue… », « SAISON 2 », « BIENTÔT », la ficelle aux olives ; tableau vivant et boutons
//  RIEN de la saison 2 n'est montré (ni décor, ni nom de monde, ni pouvoir) : demande de l'utilisateur, pas de spoil.
//  Fluidité : chaque décor est peint une fois à la taille de l'écran (annIm), puis posé au pixel près ; les mondes se
//  préparent pendant le texte du début, la nuit pendant que la galerie est immobile ; tout est rendu à la sortie.
//  Passer : Espace, Entrée, Échap ou clic, seulement après 2 s ; va au tableau final. Animations réduites : tableau final
//  tout de suite, immobile. Pour la voir : ?ending=1 dans l'adresse, ou annonceS2() dans la console. Jamais dans la démo.
// =====================================================================
// les temps forts (en images)
const ANN_V0 = 62, ANN_VU = 96, ANN_VS = 24, ANN_VT = ANN_VU + ANN_VS;           // le voyage : début, traversée d'un monde, passage au suivant
const ANN_G0 = ANN_V0 + 4 * ANN_VT - ANN_VS, ANN_G1 = ANN_G0 + 52;                // la caméra recule, puis s'arrête
const ANN_MED = i => ANN_G1 + 10 + i * 22, ANN_TI = ANN_MED(3) + 34;              // les médailles, le titre
const ANN_PIE = ANN_TI + 100, ANN_A2 = ANN_PIE + 74;                              // la pie passe ; la nuit
const ANN_SAUT = ANN_A2 + 104, ANN_A3 = ANN_SAUT + 112;                           // il saute devant la lune ; le final
const ANN_S2 = ANN_A3 + 96, ANN_B = ANN_S2 + 46, ANN_END = ANN_B + 76, ANN_SKIP = 120;
const ANN = {t:0, test:false, sel:1, px:0, py:0, mx:W / 2, my:H / 2, btns:[], hero:null, attente:0, done:false};

function startAnnonce(test = false){
  setState('annonce');
  Object.assign(ANN, {t:REDUCED ? ANN_END : 0, test, sel:1, px:0, py:0, btns:[], hero:makeCharAnim(), attente:0, done:false});
  input.jumpPressed = false;
}
// fin : l'écran des résultats de la saison 1 (ou l'accueil, si on la regarde pour essayer)
function endAnnonce(){
  if(ANN.done) return;
  ANN.done = true; SFX.menu();
  transition(() => { annLibere(''); if(ANN.test || !clearInfo) toMenu(); else setState('win'); });
}
function replayAnnonce(){ SFX.menu(); ANN.t = ANN.attente = 0; ANN.sel = 1; ANN.hero = makeCharAnim(); if(REDUCED) ANN.t = ANN_END; }
function skipAnnonce(){
  if(ANN.t + ANN.attente < ANN_SKIP || ANN.t >= ANN_END) return;
  SFX.menu(); ANN.t = ANN_END;
}
// pour les essais : ?ending=1 dans l'adresse, ou annonceS2() dans la console
const annonceParam = () => { try{ return new URLSearchParams(location.search).get('ending') === '1'; }catch(e){ return false; } };
window.annonceS2 = () => { if(DEMO) return 'pas dans la démo'; initAudio(); startAnnonce(true); return 'annonce de la saison 2'; };

function annonceKey(k){
  if(fadeDir !== 0) return;
  if(ANN.t < ANN_END){ if(k === ' ' || k === 'enter' || k === 'escape') skipAnnonce(); return; }
  if(k === 'arrowleft' || k === 'a' || k === 'q'){ if(ANN.sel !== 0) SFX.menu(); ANN.sel = 0; }
  else if(k === 'arrowright' || k === 'd'){ if(ANN.sel !== 1) SFX.menu(); ANN.sel = 1; }
  else if(k === ' ' || k === 'enter'){ if(ANN.sel === 0) replayAnnonce(); else endAnnonce(); }
  else if(k === 'escape') endAnnonce();
}
function annonceBtnAt(x, y){ return ANN.btns.findIndex(b => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h); }
function annoncePointer(x, y){
  if(fadeDir !== 0) return;
  if(ANN.t < ANN_END){ skipAnnonce(); return; }
  const i = annonceBtnAt(x, y);
  if(i === 0) replayAnnonce(); else if(i === 1) endAnnonce();
}
// la souris : parallaxe du tableau final, et survol des boutons
canvas.addEventListener('pointermove', ev => {
  if(state !== 'annonce') return;
  const [x, y] = canvasPoint(ev);
  ANN.mx = x; ANN.my = y;
  const i = annonceBtnAt(x, y);
  if(i >= 0 && i !== ANN.sel){ ANN.sel = i; SFX.menu(); }
});

// ---- les bruitages, calés sur les images (tone respecte déjà le son coupé et le volume)
function annBruit(d, v, type, f, f2, delai = 0){ if(sOn()) sn(sT(delai), d, v, type, f, f2, 0.8); }
function annCri(v = 1){ for(let i = 0; i < 3; i++){ tone(1500, 0.07, 'sawtooth', 0.02 * v, 900, i * 0.1); annBruit(0.06, 0.05 * v, 'bandpass', 2600, 1500, i * 0.1); } }
function annonceSound(t){
  if(t === 1){ tone(98, 2.2, 'sine', 0.045); tone(147, 2.2, 'triangle', 0.02, null, 0.2); }
  for(let i = 0; i < 4; i++){
    const s = ANN_V0 + i * ANN_VT;
    if(t === s) endTune([[392, 523, 659], [330, 392, 494], [440, 587, 740], [294, 349, 415]][i], 0.12, 'triangle', 0.045);   // une couleur par monde
    if(t === s) tone([131, 82, 110, 73][i], 1.9, i === 3 ? 'sawtooth' : 'triangle', i === 3 ? 0.018 : 0.035);
    if(i < 3 && t === s + ANN_VU - 2){ annBruit(0.34, 0.09, 'bandpass', 500, 2600); tone(260, 0.3, 'sine', 0.04, 700); }
    for(const [a] of ANN_SAUTS[i]) if(t === s + a) tone(330, 0.12, 'square', 0.018, 620);
    for(const [, , u] of ANN_PIECES[i]) if(t === s + u){ tone(988, 0.07, 'square', 0.022); tone(1319, 0.16, 'square', 0.022, null, 0.06); }
  }
  if(t === ANN_V0 + 3 * ANN_VT + 6) annBruit(1.5, 0.07, 'lowpass', 240, 90);
  if(t === ANN_G0){ annBruit(0.05, 0.16, 'highpass', 3000, 5000); annBruit(0.09, 0.1, 'bandpass', 1200, 700, 0.07); tone(220, 0.9, 'sine', 0.03, 110, 0.1); }   // le déclic
  for(let i = 0; i < 4; i++) if(t === ANN_MED(i)){
    tone(120, 0.22, 'sine', 0.12, 52); annBruit(0.07, 0.13, 'lowpass', 1800, 300); addShake(3);
    const n = [523, 659, 784, 1047][i]; tone(n, 0.5, 'triangle', 0.05, null, 0.03); tone(n * 2, 0.35, 'sine', 0.018, null, 0.05);
  }
  if(t === ANN_TI){ tone(70, 0.9, 'sine', 0.13, 36); annBruit(0.16, 0.14, 'lowpass', 900, 160); endTune([523, 659, 784, 1047], 0.11, 'triangle', 0.05); addShake(6); }
  if(t === ANN_PIE + 8) annCri();
  if(t === ANN_PIE + 4){ annBruit(0.6, 0.07, 'bandpass', 700, 1700); tone(196, 0.7, 'triangle', 0.03, 130); }
  if(t === ANN_PIE + 34) tone(392, 0.12, 'square', 0.02, 700);
  if(t === ANN_A2){ tone(110, 3.4, 'triangle', 0.035, 220); tone(165, 3.4, 'sine', 0.02, 330, 0.1); annBruit(2.6, 0.02, 'bandpass', 500, 900); }
  if(t === ANN_A2 + 30) annCri(0.5);
  if(t === ANN_SAUT){ tone(220, 1.5, 'triangle', 0.05, 880); annBruit(1.3, 0.05, 'bandpass', 400, 1800); endTune([440, 554, 659, 880], 0.2, 'sine', 0.03); }
  if(t === ANN_A3 - 34) annBruit(1.1, 0.08, 'lowpass', 500, 1500);
  if(t === ANN_A3 + 26) tone(392, 0.8, 'sine', 0.04);
  if(t === ANN_S2){ tone(65, 1.1, 'sine', 0.13, 34); annBruit(0.2, 0.15, 'lowpass', 900, 140); tone(131, 0.6, 'triangle', 0.05); tone(262, 0.5, 'triangle', 0.04, null, 0.04); tone(392, 0.6, 'triangle', 0.03, null, 0.08); addShake(8); }
  if(t === ANN_B){ tone(150, 0.2, 'sine', 0.09, 70); endTune([784, 988, 1175, 1568], 0.09, 'triangle', 0.045); addShake(3); }
}

// ---------------------------------------------------------------- où est XELIAX
const ann = (t, a, n) => clamp((t - a) / n, 0, 1);
// Le premier plan des mondes est dessiné en unités du jeu, ANN_Z fois plus gros. En traversant un monde, il avance de
// ANN_X0 à ANN_X1 à l'écran pendant que le sol défile de ANN_D.
const ANN_Z = 1.5, ANN_X0 = 170, ANN_X1 = 420, ANN_D = 260, ANN_MONT = 44, ANN_SOL = 190;
const annGX = u => (ANN_X0 + (ANN_X1 - ANN_X0 + ANN_D) * u / ANN_VU) / ANN_Z;     // sa place dans le monde (unités du jeu)
// les sauts : [début, fin, hauteur, sol de départ, sol d'arrivée] ; les pièces : [x, y, image où il l'attrape]
const ANN_SAUTS = [
  [[14, 42, 66, 190, 190], [60, 90, 104, 190, 190]],
  [[40, 64, 58, 190, 190]],
  [[20, 38, 34, 190, 160], [57, 77, 46, 160, 176]],
  [[33, 55, 48, 190, 190], [76, 95, 40, 190, 176]],
];
const ANN_PIECES = [[[190, 96, 21], [212, 86, 28], [234, 96, 34], [349, 84, 67], [378, 44, 75], [407, 84, 83]], [[272, 106, 46], [297, 94, 52], [322, 106, 59]], [[216, 118, 29], [350, 96, 67]], []];
function annSol(i, u){
  let y = ANN_SOL;
  for(const [a, b, h, y0, y1] of ANN_SAUTS[i]){
    if(u >= b) y = y1;
    else if(u > a){ const p = (u - a) / (b - a); return {y:lerp(y0, y1, p) - h * 4 * p * (1 - p), air:true}; }
  }
  return {y, air:false};
}
// la place de XELIAX à l'écran au temps t du voyage, et l'avancée de la caméra (en mondes)
function annVoyage(t){
  const v = clamp(t - ANN_V0, 0, ANN_G0 - ANN_V0), i = Math.min(3, Math.floor(v / ANN_VT)), u = v - i * ANN_VT;
  if(u <= ANN_VU || i === 3){ const s = annSol(i, Math.min(u, ANN_VU)); return {i, u:Math.min(u, ANN_VU), c:i, x:lerp(ANN_X0, ANN_X1, Math.min(1, u / ANN_VU)), y:s.y * ANN_Z, air:s.air}; }
  const p = (u - ANN_VU) / ANN_VS, e = easeInOutCubic(p), a = annSol(i, ANN_VU).y, b = annSol(i + 1, 0).y;
  return {i, u:ANN_VU, c:i + e, x:lerp(ANN_X1, ANN_X0, e), y:(lerp(a, b, p) - 44 * 4 * p * (1 - p)) * ANN_Z, air:true, dash:p < 0.75};
}
const ANN_COL = {x:88, sol:270};                                                  // le sommet du final
function annHeros(t){
  if(t < ANN_G0) return annVoyage(t);
  if(t < ANN_A2){                                                                 // la galerie
    const y = 322, a = ann(t, ANN_G1 - 26, 56);
    if(t >= ANN_PIE + 34){ const n = t - ANN_PIE - 34; return {x:320 + n * 4 + n * n * 0.16, y, air:false}; }
    if(t >= ANN_PIE + 14){ const p = ann(t, ANN_PIE + 14, 16); return {x:320, y:y - 22 * 4 * p * (1 - p), air:p > 0 && p < 1}; }
    if(t > ANN_TI + 6 && t < ANN_TI + 62){ const p = ((t - ANN_TI - 6) % 28) / 28; return {x:320, y:y - 20 * 4 * p * (1 - p), air:true, joie:true}; }
    return {x:lerp(-40, 320, 1 - (1 - a) * (1 - a)), y, air:false};
  }
  if(t < ANN_SAUT){                                                               // la colline
    const u = t - ANN_A2, p = ann(u, 88, 16), g = annColline(u);
    return {x:lerp(96, 420, u / 104), y:p > 0 ? g - 26 * p : g, air:p > 0};
  }
  if(t < ANN_A3 - 12){ const p = (t - ANN_SAUT) / 100; return {x:lerp(120, 460, p), y:262 - 128 * 4 * p * (1 - p) * 0.92 + 26 * p, air:true, lune:true}; }
  const p = REDUCED ? 1 : ann(t, ANN_A3 + 2, 26);                                 // il se pose sur le sommet
  return {x:ANN_COL.x - 30 * (1 - p), y:ANN_COL.sol - (1 - p) * 60 - 34 * 4 * p * (1 - p), air:p < 1};
}
const ANN_CO = [[0, 196], [118, 180], [226, 162]];                                // les paliers de la colline : [x, y] (unités du jeu)
function annColline(u){
  const gx = (lerp(96, 420, u / 104) + 190 * u / 104) / ANN_Z;
  let y = ANN_CO[0][1], k = 0;
  for(const [x, h] of ANN_CO) if(x && gx > x - 24){ const p = clamp((gx - x + 24) / 30, 0, 1); y = lerp(y, h, p); if(p < 1) k = 20 * 4 * p * (1 - p); }
  return (y - k) * ANN_Z;
}

function updateAnnonce(){
  const A = ANN;
  if(A.done) return;
  if(REDUCED && A.t < ANN_END) A.t = ANN_END;
  if(input.jumpPressed){ input.jumpPressed = false; annonceKey(' '); if(A.done) return; }   // Espace venu d'ailleurs (manette, pressJump)
  const t = ++A.t;
  annonceSound(t);
  // parallaxe : suit doucement la souris (tableau final seulement)
  const live = t >= ANN_END && !REDUCED;
  A.px += ((live ? (A.mx - W / 2) / (W / 2) : 0) - A.px) * 0.06;
  A.py += ((live ? (A.my - H / 2) / (H / 2) : 0) - A.py) * 0.06;
  // XELIAX : sa pose suit son trajet
  const a = annHeros(t - 1), b = annHeros(t), voy = t > ANN_V0 && t < ANN_G0, coupe = t === ANN_G0 || t === ANN_A2 || t === ANN_SAUT || t === ANN_A3 - 12;
  if(coupe) A.hero = makeCharAnim();
  const vx = coupe ? 0 : voy ? 3.6 : (b.x - a.x) / 1.4 + (t > ANN_A2 && t < ANN_SAUT ? 1.6 : 0), vy = coupe ? 0 : (b.y - a.y) / (voy ? ANN_Z : 1.4);
  const s = {vx, vy, onGround:!b.air, facing:1};
  if(voy){
    if(b.dash){ s.dash = true; }
    else if(b.i === 1) s.look = {x:0.6, y:-0.2};
    else if(b.i === 3){ s.look = {x:-0.9, y:0.1}; if(A.hero.faceT < 2) setFace(A.hero, 'o', 6); }
  } else if(t < ANN_A2){
    const m = clamp(Math.floor((t - ANN_MED(0)) / 22), 0, 3);
    if(t < ANN_TI) s.look = {x:-0.6 + m * 0.4, y:-0.85};
    if(b.joie || t >= ANN_TI && t < ANN_TI + 66) s.cheer = true;
    if(t >= ANN_PIE && t < ANN_PIE + 34){ s.look = {x:clamp((annPieGalerie(t).x - 320) / 160, -1, 1), y:-0.6}; setFace(A.hero, 'o', 4); }
  } else if(t < ANN_SAUT) s.look = {x:0.8, y:-0.5};
  else if(t < ANN_A3 - 12){ s.vy = 0; s.look = {x:0.9, y:-0.4}; if(A.hero.faceT < 2) setFace(A.hero, 'open', 6); }
  else { s.look = {x:0.8, y:-0.6}; if(!b.air) s.akimbo = true; }
  stepCharAnim(A.hero, s);
  if(voy && b.i === 1 && !b.dash){ const l = A.hero.arms[1]; l.a += (-0.75 - l.a) * 0.5; l.c += (0.35 - l.c) * 0.5; l.amp = 0.05; }   // la lampe levée
  if(b.lune){ const l = A.hero.arms[1], k = A.hero.arms[0]; l.a += (-0.5 - l.a) * 0.4; l.c += (0.15 - l.c) * 0.4; k.a += (0.1 - k.a) * 0.3; }   // le bras tendu vers la pie
}

// ---------------------------------------------------------------- les images gardées
// une image de w × h unités, peinte une fois par draw() ; kMax = finesse au plus (pixels par unité). Refaite si l'écran change
const ANN_IM = new Map();
toilesGardees(() => ANN_IM.clear());
function annIm(id, w, h, draw, opaque = false, kMax = 99){
  let I = ANN_IM.get(id);
  const k = Math.min(SCALE, kMax, 4090 / w, 4090 / h);
  if(I && I.k === k) return I;
  if(I) I.c.width = I.c.height = 0;
  const c = document.createElement('canvas'), keep = ctx;
  c.width = Math.ceil(w * k); c.height = Math.ceil(h * k);
  ctx = toileCtx(c, {alpha:!opaque});
  try{ ctx.setTransform(k, 0, 0, k, 0, 0); draw(); } finally { ctx = keep; }
  I = {c, k, w, h}; ANN_IM.set(id, I);
  return I;
}
function annLibere(debut){ for(const [id, I] of ANN_IM) if(id.startsWith(debut)){ I.c.width = I.c.height = 0; ANN_IM.delete(id); } }
// pose une image en (x, y), au pixel près ; [x0, x1] : seulement ce qui tombe entre ces deux bords de l'écran
function annPose(I, x, y, x0 = -1e4, x1 = 1e4){
  const m = ctx.getTransform(), S = m.a;
  if(I.k !== S){
    const a = Math.max(x, x0), b = Math.min(x + I.w, x1); if(b - a < 0.1) return;
    ctx.drawImage(I.c, (a - x) * I.k, 0, (b - a) * I.k, I.h * I.k, a, y, b - a, I.h); return;
  }
  const X = Math.round(x * S + m.e), Y = Math.round(y * S + m.f), a = Math.max(X, Math.round(x0 * S + m.e), 0), b = Math.min(X + I.c.width, Math.round(x1 * S + m.e), ctx.canvas.width);
  const c = Math.max(Y, 0), d = Math.min(Y + I.c.height, ctx.canvas.height);
  if(b <= a || d <= c) return;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(I.c, a - X, c - Y, b - a, d - c, a, c, b - a, d - c); ctx.setTransform(m);
}
// la même, agrandie z fois autour de son centre (cx, cy)
function annPoseZ(I, cx, cy, z){
  if(Math.abs(z - 1) < 0.002) annPose(I, cx - I.w / 2, cy - I.h / 2);
  else ctx.drawImage(I.c, cx - I.w * z / 2, cy - I.h * z / 2, I.w * z, I.h * z);
}
// f() dessiné comme dans la première salle du chapitre i ; tout ce qui change est rendu ensuite
function annMonde(i, f){
  const keep = [chapter, chIndex, rIndex, room, CANVAS_UI, PL_M, viewX, viewY], r = CHAPTERS[i].rooms[0];
  try{
    chapter = CHAPTERS[i]; chIndex = i; rIndex = 0; room = Object.assign({}, r, {w:r.width || W, h:r.height || H}); CANVAS_UI = true; PL_M = null; viewX = viewY = 0;
    return f();
  } finally { [chapter, chIndex, rIndex, room, CANVAS_UI, PL_M, viewX, viewY] = keep; }
}

// ---------------------------------------------------------------- les quatre mondes
const ANN_BW = 704, ANN_FW = 640 + ANN_D + 2;
// le vrai décor du chapitre (vigScene, 13i), un peu plus large que l'écran pour glisser lentement
const annFond = i => annIm('fond' + i, ANN_BW, H, () => {
  const c = vigScene(i, W, 2.4, 0);
  ctx.imageSmoothingQuality = 'high'; ctx.drawImage(c, 0, 14 * 2.4, W * 2.4, H / 1.1 * 2.4, 0, 0, ANN_BW, H); c.width = 0;
}, true);
// le premier plan : de vrais blocs du jeu
function annBloc(x, y, w, h, o){ drawPlatform(Object.assign({x, y, w, h, dx:0, dy:0, cT:0, appear:1, ox:x, oy:y, seed:(x + 11) * 7919}, o)); }
const annAvant = i => annIm('avant' + i, ANN_FW, H, () => { ctx.scale(ANN_Z, ANN_Z); annMonde(i, ANN_AVANT[i]); });
const ANN_AVANT = [
  () => {   // les Plaines
    for(const [x, s, q] of [[52, 2.4, 0.5], [306, 2, 0.1], [470, 2.6, 0.6], [545, 1.9, 0.3]]) s1Arbre(ctx, x, 191, s, q, '#4fae5a');
    annBloc(-12, 190, 640, 70);
    annBloc(120, 118, 46, 14); annBloc(424, 122, 60, 14);
    drawCheckpointBody({x:290, y:190, active:true, raise:1});
    drawSpring({x:annGX(60) - 10, y:180, w:20, h:10, base:190, t:0, anim:0});
  },
  () => {   // les Grottes
    for(const [x, w, h] of [[-10, 70, 74], [90, 36, 44], [214, 58, 60], [330, 30, 38], [402, 84, 82], [540, 70, 56]]) annBloc(x, -6, w, h, {solid:true, hang:true});
    annBloc(-12, 190, 282, 70); annBloc(320, 190, 310, 70); annBloc(262, 214, 66, 50);
    drawSpikes({x:271, y:214, w:48});
    for(const [x, y, s, c] of [[40, 191, 1, '#7ff6e6'], [168, 191, 0.6, '#ff9ae0'], [372, 191, 0.75, '#b6a2ff'], [500, 191, 1.15, '#7ff6e6'], [566, 191, 0.7, '#ff9ae0']]) crystalCluster(x, y, s, c, 1);
  },
  () => {   // la Tour : les toits et les remparts
    for(const [x, y] of [[-6, 190], [40, 190], [366, 176], [540, 176], [584, 176]]) annBloc(x, y - 13, 22, 34);
    annBloc(-12, 190, 218, 70); annBloc(236, 160, 84, 100); annBloc(358, 176, 270, 90);
    drawCheckpointBody({x:272, y:160, active:true, raise:1});
    annBloc(470, 104, 64, 14);
  },
  () => {   // la Forteresse
    drawLavaPool({x:-10, y:214, w:640});
    annBloc(-12, 190, 250, 70); annBloc(300, 190, 90, 70); annBloc(446, 176, 190, 90);
    annBloc(150, -8, 44, 60, {solid:true, hang:true}); annBloc(416, -8, 60, 74, {solid:true, hang:true});
    for(const x of [56, 340, 520]) s1Chaine(x, 0, 5, 0);
    drawSpikes({x:500, y:176, w:40});
  },
];
// l'état de XELIAX peint dans chaque tableau : l'image du voyage où on le fige
const ANN_POSE = [28, 34, 67, ANN_VU];
function annHerosVoyage(a, i, x, y, u){
  if(i === 1){ softGlow(x + 34, y - 30, 120, 96, '255,196,110', 0.42); }
  ctx.save(); if(i >= 0 && !annSol(i, u).air){ ctx.fillStyle = 'rgba(8,4,24,0.35)'; ctx.beginPath(); ctx.ellipse(x, y + 1, 21, 3.6, 0, 0, TAU); ctx.fill(); } ctx.restore();
  drawHero(a, x, y + 0.5, ANN_Z);
  if(i === 1) annLampe(a, x, y);
}
// la lampe, pendue au bout de son bras
function annLampe(a, x, y){
  const l = a.arms[1], hx = x + (12.2 + 11.6 * Math.cos(l.a + l.c * 0.4)) * ANN_Z, hy = y + (HB.cy - 0.8 + 11.6 * Math.sin(l.a + l.c * 0.4)) * ANN_Z;
  softGlow(hx, hy + 12, 34, 34, '255,214,130', 0.75);
  ctx.save(); ctx.translate(hx, hy); ctx.rotate(REDUCED ? 0 : Math.sin(frame * 0.16) * 0.16); ctx.scale(1.3, 1.3);
  ctx.strokeStyle = '#3a2616'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(0, 4, 4.4, Math.PI, 0); ctx.stroke();
  rr(-5, 4, 10, 3, 1); ctx.fillStyle = '#c98a3a'; ctx.fill(); ctx.stroke();
  rr(-4.4, 7, 8.8, 10, 2); ctx.fillStyle = '#ffdf8a'; ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff8dc'; ctx.beginPath(); ctx.ellipse(0, 12.4, 1.8, 3.2, 0, 0, TAU); ctx.fill();
  rr(-5.4, 16.6, 10.8, 3, 1); ctx.fillStyle = '#a86a1f'; ctx.fill(); ctx.stroke();
  ctx.restore();
}
// l'obscurité des Grottes : un voile percé d'un rond clair autour de la lampe (petite image, agrandie)
const annVoile = () => annIm('voile', 1280, H, () => {
  const g = ctx.createRadialGradient(640, 246, 50, 640, 246, 340);
  g.addColorStop(0, 'rgba(7,4,24,0)'); g.addColorStop(0.45, 'rgba(7,4,24,0.42)'); g.addColorStop(1, 'rgba(7,4,24,0.8)'); ctx.fillStyle = g; ctx.fillRect(0, 0, 1280, H);
}, false, 0.6);
// le mur de lave qui le poursuit dans la Forteresse
const annLave = () => annIm('lave', 270, 336, () => {
  // une vague qui déferle : la crête penche vers lui, le bord est fait de bourrelets inégaux
  const B = []; for(let y = 4, i = 0; y < 340; i++){ const q = hash(i * 9 + 4), h = 26 + q * 34; B.push([y, h, 70 + 74 * Math.sin(Math.min(1, y / 300) * 1.5) + (i % 2 ? 10 : -4) + (i === 0 ? 16 : 0), 12 + q * 16]); y += h; }
  const bord = (d, c) => { ctx.beginPath(); ctx.moveTo(-10, 346); ctx.lineTo(-10, 4 + d); ctx.lineTo(B[0][2] - 30, 4 + d); for(const [y, h, x, g] of B){ ctx.bezierCurveTo(x + g - d, y + d * 0.6, x + g + 10 - d, y + h * 0.8, x - d, y + h); } ctx.lineTo(-10, 346); ctx.closePath(); ctx.fillStyle = c; ctx.fill(); };
  const g = ctx.createLinearGradient(0, 0, 190, 40); g.addColorStop(0, '#7a1008'); g.addColorStop(0.5, '#d93a16'); g.addColorStop(1, '#ff8a26');
  bord(0, '#ffb03a'); bord(3, '#fff1a8'); bord(6.5, '#ffb84a'); bord(11, g);
  ctx.lineCap = 'round';
  for(let i = 0; i < 22; i++){   // les coulées, dans le sens de la vague
    const y = 24 + hash(i * 11 + 5) * 290, m = 60 + 74 * Math.sin(Math.min(1, y / 300) * 1.5), x = 4 + hash(i * 7 + 2) * (m - 34), l = 16 + hash(i * 5) * 34;
    ctx.strokeStyle = i % 3 ? 'rgba(96,12,6,0.42)' : 'rgba(255,206,96,0.6)'; ctx.lineWidth = i % 3 ? 3 + hash(i) * 5 : 1.6;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 12, y + l * 0.4, x + 9, y + l); ctx.stroke();
  }
});
// le montant de bois entre deux tableaux
const annMontant = () => annIm('montant', ANN_MONT + 2, H, () => {
  const l = ANN_MONT + 2, g = ctx.createLinearGradient(0, 0, l, 0);
  for(const [a, c] of [[0, '#5a3418'], [0.1, '#e9b04f'], [0.17, '#8a551f'], [0.24, '#3a2616'], [0.5, '#6b4526'], [0.76, '#2e1c10'], [0.83, '#8a551f'], [0.9, '#f6c86a'], [1, '#5a3418']]) g.addColorStop(a, c);
  ctx.fillStyle = g; ctx.fillRect(0, 0, l, H);
  ctx.strokeStyle = 'rgba(20,10,4,0.32)'; ctx.lineWidth = 0.8;
  for(let i = 0; i < 7; i++){ const x = l * 0.28 + i * l * 0.07; ctx.beginPath(); ctx.moveTo(x, 0); for(let y = 0; y <= H; y += 24) ctx.lineTo(x + Math.sin(y * 0.03 + i * 1.7) * 1.3, y); ctx.stroke(); }
}, true);
// des éclats qui sautent d'un point : n images après le choc
function annEclats(x, y, n, graine, cols, nb, v = 3){
  if(n < 0 || n > 34 || REDUCED) return;
  const ga = ctx.globalAlpha; ctx.globalAlpha = ga * (1 - n / 34);
  for(let i = 0; i < nb; i++){
    const a = (i + hash(graine + i)) / nb * TAU, q = v * (0.5 + hash(graine + i * 3)), r = 1 + hash(graine + i * 5) * 1.8;
    ctx.fillStyle = cols[i % cols.length]; ctx.fillRect(x + Math.cos(a) * q * n * (1 - n / 90) - r / 2, y + Math.sin(a) * q * n * (1 - n / 90) + n * n * 0.05 - r / 2, r, r);
  }
  ctx.globalAlpha = ga;
}
function annDrawVoyage(t){
  const P = annVoyage(t), pas = W + ANN_MONT;
  for(let i = Math.floor(P.c); i <= Math.min(3, Math.ceil(P.c)); i++){
    const x0 = Math.round((i - P.c) * pas * SCALE) / SCALE, u = i === P.i ? P.u : 0, d = ANN_D * u / ANN_VU, a = Math.max(0, x0), b = Math.min(W, x0 + W);
    if(i < 3) annPose(annMontant(), x0 + W, 0);   // (il reste visible un instant après son tableau)
    if(b <= a) continue;
    annPose(annFond(i), x0 - 64 * u / ANN_VU, 0, a, b);
    annPose(annAvant(i), x0 - d, 0, a, b);
    // ce qui vit : pièces, monstres, chauves-souris
    annMonde(i, () => {
      ctx.save(); ctx.translate(x0 - d, 0); ctx.scale(ANN_Z, ANN_Z);
      for(const [x, y, q] of ANN_PIECES[i]){ if(u < q) drawCoin({x, y, t:x}); else annEclats(x, y, u - q, x, ['#fff3b0', '#ffd54a'], 7, 1.6); }
      if(i === 0) annBestiole(212, 190, u, 28);
      if(i === 2) for(const [x, y, k] of [[262, 84, 0], [420, 70, 2]]) drawBat({x:x - u * 0.5, y:y + Math.sin(u * 0.07 + k) * 9, w:24, h:16, t:u * 0.05 + k, ax:20, speed:0.05, face:-1});
      ctx.restore();
    });
  }
  const vif = P.c === P.i;
  if(P.i === 3 && vif){   // la lave le talonne
    const l = -150 + 96 * easeOutCubic(ann(P.u, 0, 40)) + 52 * P.u / ANN_VU;
    softGlow(l + 150, 210, 190, 210, '255,110,40', 0.5); annPose(annLave(), l + Math.sin(t * 0.23) * 3, 22 + Math.sin(t * 0.17) * 4);
    for(let k = 0; k < 16; k++){ const p = (t * 0.017 + hash(k * 7)) % 1, x = l + 90 + hash(k * 13) * 260 + p * 60; ctx.fillStyle = k % 3 ? '#ffb347' : '#ff6a2a'; const r = 2.6 * (1 - p) + 0.6; ctx.fillRect(x, 330 - p * 270 + Math.sin(p * 9 + k) * 8, r, r); }
  }
  if(P.i === 1 && vif){ const a = Math.min(1, P.u / 8, (ANN_VU - P.u) / 8); ctx.save(); ctx.globalAlpha *= a; annPose(annVoile(), P.x + 20 - 640, 0, 0, W); ctx.restore(); }
  // le passage d'un tableau à l'autre : des traits de vitesse derrière lui
  if(P.dash) for(let k = 0; k < 6; k++){ ctx.fillStyle = `rgba(255,246,220,${0.5 - k * 0.06})`; ctx.fillRect(P.x - 60 - hash(k * 3 + t) * 60 - k * 8, P.y - 40 + k * 7, 44 + hash(k + t) * 40, 1.6); }
  if(t < ANN_G0 && ANN.hero) annHerosVoyage(ANN.hero, vif ? P.i : -1, P.x, P.y, P.u);
  if(vif) for(const [, b, , , y1] of ANN_SAUTS[P.i]) if(P.u >= b && P.u < b + 16){ const n = P.u - b, gx = annGX(b) * ANN_Z - ANN_D * P.u / ANN_VU; for(const s of [-1, 1]) for(let k = 0; k < 3; k++){ ctx.fillStyle = `rgba(255,248,230,${0.55 * (1 - n / 16)})`; ctx.beginPath(); ctx.arc(gx + s * (8 + n * (1.2 + k * 0.5)), y1 * ANN_Z - 2 - k * 2.4 - n * 0.3, 3.4 - k * 0.6, 0, TAU); ctx.fill(); } }
}
// une bestiole des Plaines par-dessus laquelle il saute
const ANN_BETE = {w:24, h:18, dir:-1, t:0, x:0, y:0, from:0, vf:-1, al:0};
function annBestiole(x, y, u, saute){
  const e = ANN_BETE; e.t = u * 0.13; e.x = e.pX = x - 12 - (u - saute) * 0.25; e.y = e.pY = y - 18; e.al = clamp(1 - Math.abs(u - saute) / 24, 0, 1); e.vf = u > saute + 8 ? 1 : -1; e.dir = e.vf;
  drawEnemyBody(e);
}

// ---------------------------------------------------------------- la galerie
const ANN_CW = 424, ANN_IW = 132, ANN_IH = 112, ANN_IY = 106, ANN_IX = i => 32 + i * 148;
const annCoupe = i => clamp((i === 3 ? ANN_X1 : lerp(ANN_X0, ANN_X1, ANN_POSE[i] / ANN_VU)) - ANN_CW / 2, 0, W - ANN_CW);
// chaque monde en tableau (640 × 360), XELIAX compris
const annTableau = i => annIm('tableau' + i, W, H, () => {
  const u = ANN_POSE[i], F = annFond(i), A = annAvant(i), s = annSol(i, u), d = ANN_D * u / ANN_VU, x = lerp(ANN_X0, ANN_X1, u / ANN_VU), a = makeCharAnim();
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(F.c, -64 * u / ANN_VU, 0, F.w, F.h); ctx.drawImage(A.c, -d, 0, A.w, A.h);
  annMonde(i, () => { ctx.save(); ctx.translate(-d, 0); ctx.scale(ANN_Z, ANN_Z); for(const [cx, cy, q] of ANN_PIECES[i]) if(u < q) drawCoin({x:cx, y:cy, t:0}); if(i === 0) annBestiole(212, 190, u, 28); if(i === 2) drawBat({x:246, y:88, w:24, h:16, t:1, ax:20, speed:0.05, face:-1}); ctx.restore(); });
  if(i === 3){ softGlow(150, 210, 190, 210, '255,110,40', 0.5); const L = annLave(); ctx.drawImage(L.c, -2, 22, L.w, L.h); }
  if(i === 1){ ctx.save(); const V = annVoile(); ctx.globalAlpha = 0.85; ctx.drawImage(V.c, x + 20 - 640, 0, V.w, V.h); ctx.restore(); }
  for(let k = 0; k < 40; k++) stepCharAnim(a, {vx:3.6, vy:s.air ? -2.4 : 0, onGround:!s.air, facing:1, look:{x:i === 3 ? -0.8 : 0.6, y:-0.2}});
  if(i === 1){ a.arms[1].a = -0.75; a.arms[1].c = 0.35; }
  if(i === 3) a.curFace = 'o'; else a.curFace = 'open';
  annHerosVoyage(a, i, x, s.y * ANN_Z, u);
}, true, 2.4);
// le cadre de bois doré autour d'un tableau (le trou au milieu)
const ANN_BORD = 8;
const annCadre = () => annIm('cadre', ANN_IW + ANN_BORD * 2, ANN_IH + ANN_BORD * 2, () => {
  const w = ANN_IW + ANN_BORD * 2, h = ANN_IH + ANN_BORD * 2, b = ANN_BORD;
  const cote = (pts, c0, c1, g) => { ctx.beginPath(); for(let i = 0; i < 8; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.closePath(); const G = ctx.createLinearGradient(...g); G.addColorStop(0, c0); G.addColorStop(0.5, '#8a551f'); G.addColorStop(1, c1); ctx.fillStyle = G; ctx.fill(); };
  cote([0, 0, w, 0, w - b, b, b, b], '#f6c86a', '#5a3418', [0, 0, 0, b]);
  cote([0, h, w, h, w - b, h - b, b, h - b], '#3a2010', '#c98a3a', [0, h, 0, h - b]);
  cote([0, 0, 0, h, b, h - b, b, b], '#d99a42', '#4a2a12', [0, 0, b, 0]);
  cote([w, 0, w, h, w - b, h - b, w - b, b], '#4a2a12', '#a86a1f', [w, 0, w - b, 0]);
  ctx.strokeStyle = '#1d0f06'; ctx.lineWidth = 1; ctx.strokeRect(0.5, 0.5, w - 1, h - 1); ctx.strokeRect(b, b, w - b * 2, h - b * 2);
  ctx.strokeStyle = 'rgba(255,228,160,0.6)'; ctx.lineWidth = 0.8; ctx.strokeRect(b - 1.6, b - 1.6, w - b * 2 + 3.2, h - b * 2 + 3.2);
}, false, 99);
const annMur = () => annIm('mur', W, H, () => {
  let g = ctx.createLinearGradient(0, 0, 0, 300); g.addColorStop(0, '#1d1536'); g.addColorStop(0.6, '#33265a'); g.addColorStop(1, '#251b44'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  for(let i = 0; i <= 20; i++){ const x = i * 32; ctx.fillStyle = 'rgba(12,6,28,0.32)'; ctx.fillRect(x, 0, 1, 286); ctx.fillStyle = 'rgba(190,170,255,0.05)'; ctx.fillRect(x + 1, 0, 1.2, 286); }
  for(let i = 0; i < 4; i++){ const x = ANN_IX(i) + ANN_IW / 2; softGlow(x, 150, 118, 140, '255,206,140', 0.34); }   // la lumière tombe sur chaque tableau
  ctx.fillStyle = '#4b3220'; ctx.fillRect(0, 284, W, 14); ctx.fillStyle = '#7a5030'; ctx.fillRect(0, 284, W, 2); ctx.fillStyle = '#24170d'; ctx.fillRect(0, 296, W, 3);
  g = ctx.createLinearGradient(0, 298, 0, H); g.addColorStop(0, '#2c1b10'); g.addColorStop(0.35, '#5a3a22'); g.addColorStop(1, '#3a2616'); ctx.fillStyle = g; ctx.fillRect(0, 299, W, 61);
  ctx.strokeStyle = 'rgba(20,10,4,0.55)'; ctx.lineWidth = 1; for(const y of [308, 321, 339]){ ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  for(let r = 0; r < 4; r++) for(let i = 0; i < 6; i++){ const x = i * 128 + hash(r * 7 + 1) * 100; ctx.beginPath(); ctx.moveTo(x, [299, 308, 321, 339][r]); ctx.lineTo(x, [308, 321, 339, 360][r]); ctx.stroke(); }
  softGlow(W / 2, 324, 300, 30, '255,206,140', 0.22);
}, true);
function annCadreOmbre(i){ ctx.fillStyle = 'rgba(8,4,20,0.5)'; ctx.fillRect(ANN_IX(i) - ANN_BORD + 5, ANN_IY - ANN_BORD + 6, ANN_IW + ANN_BORD * 2, ANN_IH + ANN_BORD * 2); }
const annGalerie = () => annIm('galerie', W, H, () => {
  const M = annMur(); ctx.drawImage(M.c, 0, 0, W, H); ctx.imageSmoothingQuality = 'high';
  for(let i = 0; i < 4; i++){ const T = annTableau(i), C = annCadre(); annCadreOmbre(i); ctx.drawImage(T.c, annCoupe(i) * T.k, 0, ANN_CW * T.k, H * T.k, ANN_IX(i), ANN_IY, ANN_IW, ANN_IH); ctx.drawImage(C.c, ANN_IX(i) - ANN_BORD, ANN_IY - ANN_BORD, C.w, C.h); }
}, true);
// la médaille du chapitre i : une pièce crantée, dorée au bord, de la couleur du chapitre
const annMedaille = i => annIm('medaille' + i, 52, 54, () => {
  const c = CHAPTERS[i].color; ctx.translate(26, 26);
  const cran = (r, d) => { ctx.beginPath(); for(let k = 0; k <= 48; k++){ const a = k / 48 * TAU; ctx.lineTo(Math.cos(a) * (r + (k & 1 ? d : 0)), Math.sin(a) * (r + (k & 1 ? d : 0))); } ctx.closePath(); };
  ctx.save(); ctx.translate(1.5, 3); cran(21.4, 1.8); ctx.fillStyle = 'rgba(8,4,20,0.7)'; ctx.fill(); ctx.restore();
  cran(21, 1.8); let g = ctx.createLinearGradient(-14, -20, 14, 20); g.addColorStop(0, '#fff0b8'); g.addColorStop(0.4, '#e9b04f'); g.addColorStop(1, '#8a551f'); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = PAL.encre; ctx.lineWidth = 1.5; ctx.stroke();
  g = ctx.createRadialGradient(-5, -7, 2, 0, 0, 17); g.addColorStop(0, mixHex(c, '#ffffff', 0.5)); g.addColorStop(0.55, c); g.addColorStop(1, mixHex(c, '#14082a', 0.4));
  ctx.beginPath(); ctx.arc(0, 0, 16.4, 0, TAU); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#6b3f12'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.arc(0, 0, 14, Math.PI * 1.1, Math.PI * 1.62); ctx.stroke();
  txt(String(i + 1), 0.8, 8.8, 23, 'rgba(255,255,255,0.45)', 400, 'center', FD); txt(String(i + 1), 0, 8, 23, '#1d1442', 400, 'center', FD);
});
const annPlaque = i => annIm('plaque' + i, 124, 28, () => {
  ctx.font = `700 13px ${FU}`; const n = CHAPTERS[i].name, w = ctx.measureText(n).width + 24;
  cartouche(62 - w / 2, 2, w, 21, {fill:PAL.creme, shadow:PAL.ombre, d:2.5, r:4, edge:PAL.encre, lw:1.4}); txt(n, 62, 17, 13, PAL.encre, 700);
});
// un titre gardé en image : aplat doré, contour encre, ombre dure (le style des titres du jeu)
const annMot = (id, mot, taille, w) => annIm(id, w, taille * 1.7, () => {
  const y = taille * 1.15, sh = Math.max(2, taille / 16);
  ctx.font = `400 ${taille}px ${FD}`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(4, taille / 8);
  ctx.strokeStyle = ctx.fillStyle = '#0b0620'; ctx.strokeText(mot, w / 2 + sh, y + sh); ctx.fillText(mot, w / 2 + sh, y + sh);
  ctx.strokeStyle = '#1d1442'; ctx.strokeText(mot, w / 2, y); ctx.fillStyle = PAL.mie; ctx.fillText(mot, w / 2, y);
});
const annTitre1 = () => annMot('titre1', 'SAISON 1 — TERMINÉE', 38, 500), annTitre2 = () => annMot('titre2', 'SAISON 2', 74, 420);
// un choc : il arrive en grand, s'écrase, puis reprend sa taille (n = images depuis le contact, négatif avant)
const annChoc = (n, avant, gros) => n < 0 ? 1 + gros * Math.pow(-n / avant, 1.6) : n < 12 ? 1 - 0.09 * Math.sin(n / 12 * Math.PI) * (1 - n / 16) : 1;
function annPieGalerie(t){ const p = ann(t, ANN_PIE, 56); return {p, x:lerp(-70, W + 90, p), y:150 + 100 * Math.sin(p * Math.PI) - 30 * p}; }

function annDrawGalerie(t){
  const q = ann(t, ANN_G0, ANN_G1 - ANN_G0);
  if(q < 1){   // la caméra recule depuis le dernier tableau
    const e = easeInOutCubic(q), z = Math.pow(ANN_CW / ANN_IW, 1 - e), cx0 = ANN_IX(3) + ANN_IW / 2, cy0 = ANN_IY + ANN_IH / 2;
    const k = z > 1.001 ? (z - 1) / (ANN_CW / ANN_IW - 1) : 0, cx = lerp(W / 2, cx0, k), cy = lerp(H / 2, cy0, k);
    const M = annMur(), sw = W / z, sh = H / z, sx = clamp(cx - sw / 2, 0, W - sw), sy = clamp(cy - sh / 2, 0, H - sh);
    ctx.drawImage(M.c, sx * M.k, sy * M.k, sw * M.k, sh * M.k, 0, 0, W, H);
    ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.translate(-cx, -cy);
    const C = annCadre(), ouv = 1 - easeInOutCubic(ann(q, 0.04, 0.4));
    for(let i = 0; i < 4; i++){
      const T = annTableau(i), o = i === 3 ? ouv : 0, cw = lerp(ANN_CW, W, o), c0 = lerp(annCoupe(i), 0, o), w = cw * ANN_IW / ANN_CW, x = i === 3 ? lerp(ANN_IX(3), cx0 - w / 2, o) : ANN_IX(i);
      annCadreOmbre(i);
      ctx.drawImage(T.c, c0 * T.k, 0, cw * T.k, H * T.k, x, ANN_IY, w, ANN_IH);
      const kx = w / ANN_IW; ctx.drawImage(C.c, x - ANN_BORD * kx, ANN_IY - ANN_BORD, C.w * kx, C.h);
    }
    ctx.restore();
  } else annPose(annGalerie(), 0, 0);
  // les médailles : elles tombent de tout près, frappent le bas du cadre ; le nom sort de dessous
  for(let i = 0; i < 4; i++){
    const n = t - ANN_MED(i), x = ANN_IX(i) + ANN_IW / 2, y = ANN_IY + ANN_IH + 5;
    if(n < -9) continue;
    if(n >= 2){ const p = easeOutBack(ann(n, 2, 14)); ctx.save(); ctx.globalAlpha = ann(n, 2, 5); annPose(annPlaque(i), x - 62, y + 25 - 14 * (1 - p)); ctx.restore(); }
    if(n >= 0 && n < 14){ ctx.save(); ctx.globalAlpha = 1 - n / 14; const O = annAnneau(), r = 26 + easeOutCubic(n / 14) * 34; ctx.drawImage(O.c, x - r, y - r, r * 2, r * 2); ctx.restore(); }
    ctx.save(); ctx.globalAlpha = ann(n, -9, 5); annPoseZ(annMedaille(i), x, y + 1, annChoc(n, 9, 1.9)); ctx.restore();
    annEclats(x, y, n, i * 31 + 5, ['#fff3b0', CHAPTERS[i].color, '#e9b04f'], 16);
    const g = t - ANN_TI - 20 - i * 9; if(g > 0 && g < 16){ ctx.fillStyle = `rgba(255,255,255,${Math.sin(g / 16 * Math.PI)})`; star(x - 9, y - 9, 7 * Math.sin(g / 16 * Math.PI), g * 0.06); }
  }
  // le titre
  const n = t - ANN_TI;
  if(n >= -11){
    ctx.save(); ctx.globalAlpha = ann(n, -11, 6); annPoseZ(annTitre1(), W / 2, 66, annChoc(n, 11, 1.5)); ctx.restore();
    for(const s of [-1, 1]) annEclats(W / 2 + s * 170, 70, n, 90 + s, ['#fff3b0', '#e9b04f', '#ffffff'], 18, 3.6);
  }
  // XELIAX, sur le parquet
  const P = annHeros(t);
  if(t > ANN_G1 - 26 && ANN.hero){
    const s = 1 - clamp((322 - P.y) / 60, 0, 0.6); ctx.fillStyle = `rgba(10,4,20,${0.45 * s})`; ctx.beginPath(); ctx.ellipse(P.x, 323, 19 * s, 3.4 * s, 0, 0, TAU); ctx.fill();
    drawHero(ANN.hero, P.x, P.y + 0.5, 1.4);
  }
  // la lumière baisse, la pie traverse la pièce et sème des plumes
  const nuit = ann(t, ANN_PIE - 8, 26);
  if(nuit > 0){
    ctx.fillStyle = `rgba(9,7,34,${0.5 * nuit})`; ctx.fillRect(0, 0, W, H);
    if(P.x < W + 30 && ANN.hero) drawHero(ANN.hero, P.x, P.y + 0.5, 1.4);
    const v = annPieGalerie(t);
    for(let i = 0; i < 6; i++){ const a = (i + 1.4) / 8, f = t - ANN_PIE - a * 56; if(f > 0) annPlume(lerp(-70, W + 90, a) + Math.sin(f * 0.08 + i) * 10, 150 + 100 * Math.sin(a * Math.PI) - 30 * a + f * 0.9, Math.sin(f * 0.08 + i) * 0.8, i, Math.min(1, f / 6)); }
    if(v.p > 0 && v.p < 1) drawPie(v.x, v.y, 1, 1.5, {wing:'flap', flap:t * 0.42, ang:0.35 * Math.cos(v.p * Math.PI) - 0.08, beak:t < ANN_PIE + 30 ? 1 : 0});
  }
  // l'éclair de la photo, au moment où le voyage devient un tableau
  const fl = 1 - ann(t, ANN_G0, 16); if(fl > 0){ ctx.fillStyle = `rgba(255,250,236,${0.92 * fl * fl})`; ctx.fillRect(0, 0, W, H); }
}
// un anneau de choc, gardé en image
const annAnneau = () => annIm('anneau', 128, 128, () => { ctx.strokeStyle = 'rgba(255,240,190,0.35)'; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(64, 64, 56, 0, TAU); ctx.stroke(); ctx.strokeStyle = '#fff6d8'; ctx.lineWidth = 3; ctx.stroke(); });
// une plume de la pie
function annPlume(x, y, rot, i, a = 1){
  const I = annIm('plume' + (i % 3 === 1 ? 1 : 0), 34, 34, () => { ctx.translate(17, 17); const c = i % 3 === 1; ctx.beginPath(); ctx.moveTo(-11, 0); ctx.quadraticCurveTo(-1, -6, 12, -0.8); ctx.quadraticCurveTo(0, 4.6, -11, 0); ctx.closePath(); ctx.fillStyle = c ? '#f4f2ff' : '#1d1838'; ctx.fill(); ctx.strokeStyle = c ? '#9a96b8' : '#3a86a8'; ctx.lineWidth = 1; ctx.stroke(); ctx.strokeStyle = c ? '#c8c4e0' : '#3fe0c0'; ctx.beginPath(); ctx.moveTo(-14, 1); ctx.lineTo(10, -0.8); ctx.stroke(); });
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.rotate(rot); ctx.drawImage(I.c, -17, -17, 34, 34); ctx.restore();
}

// ---------------------------------------------------------------- la nuit
function annLune(x, y, r){
  const R = r * 5; let g = ctx.createRadialGradient(x, y, r * 0.9, x, y, R);
  for(const [a, o] of [[0, 0.5], [0.06, 0.34], [0.16, 0.2], [0.34, 0.1], [0.62, 0.035], [1, 0]]) g.addColorStop(a, `rgba(216,218,255,${o})`);
  ctx.fillStyle = g; ctx.fillRect(x - R, y - R, R * 2, R * 2);
  g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r); g.addColorStop(0, '#fffaf0'); g.addColorStop(0.6, '#f4e6c4'); g.addColorStop(1, '#d6c19c');
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = g; ctx.fill(); ctx.clip();
  ctx.fillStyle = 'rgba(176,150,112,0.26)'; for(const [a, b, c, d, e] of [[-0.3, -0.24, 0.38, 0.26, 0.4], [0.24, 0.18, 0.32, 0.2, -0.3], [-0.12, 0.42, 0.24, 0.15, 0.1], [0.42, -0.36, 0.18, 0.12, 0]]){ ctx.beginPath(); ctx.ellipse(x + a * r, y + b * r, c * r, d * r, e, 0, TAU); ctx.fill(); }
  for(const [a, b, c] of [[-0.48, 0.12, 0.12], [0.12, -0.48, 0.09], [0.54, 0.3, 0.1], [-0.06, 0.06, 0.065], [0.3, 0.6, 0.07], [-0.6, -0.42, 0.06], [0.02, -0.75, 0.05], [-0.3, 0.7, 0.06]]){
    ctx.fillStyle = 'rgba(150,124,92,0.32)'; ctx.beginPath(); ctx.arc(x + a * r, y + b * r, c * r, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,252,235,0.6)'; ctx.lineWidth = r * 0.018; ctx.beginPath(); ctx.arc(x + a * r, y + b * r, c * r, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
  }
  g = ctx.createRadialGradient(x - r * 0.4, y - r * 0.45, r * 0.7, x - r * 0.2, y - r * 0.2, r * 1.5); g.addColorStop(0, 'rgba(60,40,90,0)'); g.addColorStop(1, 'rgba(60,40,90,0.42)'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
}
function annCiel(lx, ly, lr){
  const g = ctx.createLinearGradient(0, 0, 0, H); for(const [a, c] of [[0, '#070820'], [0.4, '#151a48'], [0.72, '#33366f'], [1, '#5b5a92']]) g.addColorStop(a, c); ctx.fillStyle = g; ctx.fillRect(0, 0, 720, H + 40);
  for(let i = 0; i < 130; i++){
    const x = hash(i * 13 + 3) * 680, y = hash(i * 7 + 11) * 260, r = 0.5 + hash(i * 5 + 1) * 1.1; if(Math.hypot(x - lx, y - ly) < lr * 1.5) continue;
    ctx.globalAlpha = (0.3 + 0.7 * hash(i * 3)) * (1 - y / 290); ctx.fillStyle = i % 4 ? '#e8e2ff' : '#ffe9b8'; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    if(i % 9 === 0){ ctx.fillRect(x - r * 3.4, y - 0.3, r * 6.8, 0.6); ctx.fillRect(x - 0.3, y - r * 3.4, 0.6, r * 6.8); }
  }
  ctx.globalAlpha = 1; annLune(lx, ly, lr);
}
const annNuit = () => annIm('nuit', 680, H + 20, () => annCiel(594, 96, 37), true), annNuitLune = () => annIm('lune', 680, H + 20, () => annCiel(340, 176, 132), true);
// un banc de nuages éclairé par la lune : des rangs de boules, les plus proches plus sombres dans le bas
function annBanc(id, w, h, graine, haut, bas, r, rangs = 3){
  return annIm(id, w, h, () => {
    for(let rang = 0; rang < rangs; rang++){
      const y0 = r * 1.4 + rang * r * 0.85, g = ctx.createLinearGradient(0, y0 - r, 0, y0 + r * 1.9);
      g.addColorStop(0, mixHex(haut, bas, rang * 0.48 / rangs)); g.addColorStop(0.42, mixHex(haut, bas, 0.5 + rang * 0.36 / rangs)); g.addColorStop(1, bas);
      const boules = []; for(let x = -r, i = 0; x < w + r; i++){ const q = hash(graine + rang * 37 + i * 5), R = r * (0.5 + q * 0.5); boules.push([x, y0 + (1 - q) * r * 0.35 + Math.sin(x * 0.012 + rang * 2 + graine) * r * 0.2, R]); x += R * 1.05; }
      ctx.fillStyle = g; ctx.beginPath(); for(const [x, y, R] of boules){ ctx.moveTo(x + R, y); ctx.arc(x, y, R, 0, TAU); } ctx.rect(0, y0 + r * 0.3, w, h); ctx.fill();
      // le liseré de lune sur le dessus de chaque boule
      ctx.strokeStyle = rgba(haut, 0.55 - rang * 0.36 / rangs); ctx.lineWidth = 1.2; ctx.lineCap = 'round';
      for(const [x, y, R] of boules){ ctx.beginPath(); ctx.arc(x, y, R - 0.8, -1.25, -0.45); ctx.stroke(); }
      if(rang < rangs - 1) for(const [x, y, R] of boules) s1Halo(ctx, x + R * 0.25, y - R * 0.3, R * 0.8, R * 0.6, hexRGB(haut).join(','), 0.28);
    }
  });
}
const annMer1 = () => annBanc('mer1', 730, 130, 3, '#c9cdf6', '#5a5c9c', 30), annMer2 = () => annBanc('mer2', 770, 120, 21, '#aeb2ea', '#34356f', 42);
const annRideau = () => annBanc('rideau', 660, 470, 48, '#d6d8fb', '#6a6cae', 62, 8);
// de vrais blocs des Plaines, la nuit : peints comme en plein jour, puis trempés dans le bleu, le dessus pris par la lune
function annNocturne(f, dessus){
  annMonde(0, () => { ctx.save(); ctx.scale(ANN_Z, ANN_Z); f(); ctx.restore(); });
  ctx.save(); ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = 'rgba(16,18,66,0.66)'; ctx.fillRect(-10, -10, 1400, 600); ctx.restore();
  ctx.strokeStyle = 'rgba(200,214,255,0.75)'; ctx.lineWidth = 1.3; ctx.lineCap = 'round';
  for(const [x0, x1, y] of dessus){ ctx.beginPath(); ctx.moveTo(x0 * ANN_Z + 8, y * ANN_Z + 0.4); ctx.lineTo(x1 * ANN_Z - 8, y * ANN_Z + 0.4); ctx.stroke(); }
}
const annSolNuit = () => annIm('colline', 850, H, () => annNocturne(() => {
  for(const [x, y, s, q] of [[44, 197, 2.3, 0.5], [176, 181, 1.9, 0.1], [214, 181, 2.5, 0.6], [306, 163, 2, 0.4]]) s1Arbre(ctx, x, y, s, q, '#4fae5a');
  annBloc(-12, 196, 150, 70); annBloc(118, 180, 130, 90); annBloc(226, 162, 150, 110);
  drawCheckpointBody({x:344, y:162, active:true, raise:1});
}, [[-12, 118, 196], [118, 226, 180], [226, 376, 162]]));
const annSommet = () => annIm('sommet', 260, 210, () => annNocturne(() => {
  s1Arbre(ctx, 28, 79, 2.1, 0.6, '#4fae5a');
  annBloc(-12, 78, 104, 80); annBloc(70, 104, 46, 60);
}, [[-12, 92, 78], [92, 116, 104]]));

function annDrawColline(t){
  const u = t - ANN_A2, p = u / 104;
  annPose(annNuit(), -30 * p, 0);
  annPose(annMer1(), -50 * p - 6, 214); annPose(annMer2(), -90 * p, 262);
  annPose(annSolNuit(), -190 * p, 0);
  const q = clamp((u + 10) / 104, 0, 1.1), x = lerp(250, 600, q), y = 150 - 62 * q + Math.sin(u * 0.12) * 6;
  drawPie(x, y, 1, lerp(1.15, 0.75, q), {wing:'flap', flap:t * 0.38, ang:-0.16, beak:u > 26 && u < 48 ? 1 : 0});
  for(let i = 0; i < 4; i++){ const f = u - 14 - i * 20; if(f > 0) annPlume(300 + i * 74 - f * 0.9 + Math.sin(f * 0.07 + i) * 9, 150 - i * 12 + f * 0.85, Math.sin(f * 0.07 + i) * 0.8, i, Math.min(1, f / 8)); }
  const P = annHeros(t); if(ANN.hero) drawHero(ANN.hero, P.x, P.y + 0.5, 1.4);
}
function annDrawLune(t){
  const u = t - ANN_SAUT, p = u / 100;
  annPose(annNuitLune(), -20 - 14 * Math.sin(p * 1.5), -20 * (1 - Math.min(1, p)));
  annPose(annMer1(), -30 - 40 * p, 262 + 20 * (1 - p)); annPose(annMer2(), -20 - 90 * p, 300 + 26 * (1 - p));
  const P = annHeros(Math.min(t, ANN_A3 - 13));
  for(let i = 0; i < 6; i++){ const f = u - i * 13; if(f > 0) annPlume(250 + i * 54 - f * 0.8 + Math.sin(f * 0.06 + i) * 10, 128 - i * 5 + f * 0.8, Math.sin(f * 0.06 + i * 2) * 0.9, i, Math.min(1, f / 8)); }
  drawPie(P.x + 138 + p * 30, P.y - 66 + Math.sin(u * 0.1) * 5, 1, 1.35, {wing:'flap', flap:t * 0.3, ang:-0.14, beak:u > 20 && u < 44 ? 1 : 0});
  if(ANN.hero) drawHero(ANN.hero, P.x, P.y, 2);
}
// les nuages montent et couvrent l'écran (le saut), puis retombent (le final) : 0 = en bas, 1 = tout couvert
const annCouvert = t => t < ANN_A3 ? easeInOutCubic(ann(t, ANN_A3 - 38, 34)) : 1 - easeInOutCubic(ann(t, ANN_A3 + 2, 36));

// ---------------------------------------------------------------- le final
// la ficelle aux olives, gardée en image et découverte de gauche à droite
const annFicelle = () => annIm('ficelle', 236, 20, () => {
  const onde = x => 10 + Math.sin(x * 0.09) * 2.2, trait = () => { ctx.beginPath(); for(let x = 6; x <= 230; x += 4) ctx.lineTo(x, onde(x)); ctx.stroke(); };
  ctx.lineCap = ctx.lineJoin = 'round'; ctx.strokeStyle = PAL.encre; ctx.lineWidth = 6.4; trait(); ctx.strokeStyle = '#a86a1f'; ctx.lineWidth = 4.4; trait(); ctx.strokeStyle = PAL.mie; ctx.lineWidth = 3; trait();
  ctx.strokeStyle = PAL.mieClair; ctx.lineWidth = 0.9; for(let x = 10; x < 228; x += 7){ ctx.beginPath(); ctx.moveTo(x, onde(x) + 1.2); ctx.lineTo(x + 3, onde(x) - 1.4); ctx.stroke(); }
  for(let x = 26; x < 224; x += 37){ ctx.fillStyle = PAL.encre; ctx.beginPath(); ctx.ellipse(x, onde(x), 6, 4.8, 0, 0, TAU); ctx.fill(); ctx.fillStyle = PAL.olive; ctx.beginPath(); ctx.ellipse(x, onde(x), 4.8, 3.6, 0, 0, TAU); ctx.fill(); ctx.fillStyle = PAL.oliveClair; ctx.beginPath(); ctx.ellipse(x - 1.4, onde(x) - 1.2, 1.7, 0.9, -0.3, 0, TAU); ctx.fill(); }
});
const annBientot = () => annIm('bientot', 220, 60, () => {
  cartouche(12, 6, 196, 46, {fill:PAL.creme, shadow:PAL.ombre, d:4, edge:'#1d1442', lw:2.5});
  if('letterSpacing' in ctx) ctx.letterSpacing = '2px';
  txt('BIENTÔT', 111, 40, 26, '#1d1442', 400, 'center', FD);
});
function annDrawFinal(t){
  const A = ANN, fixe = REDUCED, der = fixe ? 0 : Math.sin(t * 0.006) * 14;
  annPose(annNuit(), -20 - A.px * 5, -10 - A.py * 4);
  if(!fixe) for(let i = 0; i < 14; i++){ const x = hash(i * 41 + 3) * W, y = 14 + hash(i * 17 + 9) * 150, a = Math.max(0, Math.sin(t * 0.045 + i * 2.1)); if(a > 0.1 && Math.hypot(x - 574, y - 86) > 62){ ctx.fillStyle = `rgba(255,255,255,${a * 0.9})`; ctx.fillRect(x - 0.7, y - 0.7, 1.6, 1.6); if(i % 4 === 0){ ctx.fillRect(x - 3 * a, y - 0.2, 6.4 * a, 0.6); ctx.fillRect(x - 0.2, y - 3 * a, 0.6, 6.4 * a); } } }
  // la pie, minuscule, qui s'en va devant la lune
  const pv = fixe ? 0 : t, v = 1 - easeOutCubic(ann(t, ANN_A3 + 8, 80));
  drawPie(574 - A.px * 6 - v * 190 + Math.sin(pv * 0.017) * 6, 90 - A.py * 5 + v * 50 + Math.sin(pv * 0.031) * 5, 1, 0.62 + v * 0.3, {wing:'flap', flap:fixe ? -0.9 : t * 0.26, ang:-0.12});
  annPose(annMer1(), -30 - der - A.px * 9, 236 - A.py * 4);
  annPose(annMer2(), -50 + der * 1.5 - A.px * 15, 286 - A.py * 6);
  // XELIAX sur le sommet qui perce les nuages
  const P = annHeros(t), sx = -A.px * 20, sy = -A.py * 8;
  annPose(annSommet(), sx - 12, ANN_COL.sol - 78 * ANN_Z + sy);
  if(A.hero){ ctx.fillStyle = 'rgba(6,6,30,0.5)'; ctx.beginPath(); ctx.ellipse(P.x + sx, ANN_COL.sol + sy + 0.8, 18, 3.2, 0, 0, TAU); ctx.fill(); drawHero(A.hero, P.x + sx, P.y + sy + 0.5, 1.4); }
  if(!fixe) for(let i = 0; i < 5; i++){ const f = (t * 0.55 + i * 97) % 480; annPlume(150 + i * 112 - f * 0.22 + Math.sin(f * 0.03 + i) * 16, -20 + f * 0.85, Math.sin(f * 0.035 + i * 2) * 0.9, i, 0.75); }
}
function annDrawTitres(t){
  const a = REDUCED ? 1 : ann(t, ANN_A3 + 26, 24);
  if(a > 0){
    const m = t < ANN_S2 ? 0 : 1, I = annIm('continue', 260, 34, () => { ctx.lineJoin = 'round'; ctx.font = `600 18px ${FU}`; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(13,10,48,0.8)'; ctx.strokeText('L\'aventure continue…', 130, 23); txt('L\'aventure continue…', 130, 23, 18, PAL.creme, 600); });
    // seul au milieu d'abord ; le titre l'envoie au-dessus de lui
    const h = REDUCED ? 1 : easeOutBack(ann(t, ANN_S2 - 24, 14)); ctx.save(); ctx.globalAlpha = a; annPose(I, W / 2 - 130, lerp(132, 62, h) + (1 - easeOutCubic(a)) * 8); ctx.restore();
  }
  const n = REDUCED ? 99 : t - ANN_S2;
  if(n >= -12){
    if(n >= 0 && n < 30){ const O = annAnneau(), e = easeOutCubic(n / 30), rx = 60 + 330 * e, ry = 24 + 130 * e; ctx.save(); ctx.globalAlpha = (1 - n / 30) * 0.9; ctx.drawImage(O.c, W / 2 - rx, 142 - ry, rx * 2, ry * 2); ctx.restore(); }
    ctx.save(); ctx.globalAlpha = ann(n, -12, 6); annPoseZ(annTitre2(), W / 2, 140, annChoc(n, 12, 1.8)); ctx.restore();
    for(const s of [-1, 0, 1]) annEclats(W / 2 + s * 120, 146, n, 140 + s * 9, ['#fff3b0', '#e9b04f', '#ffffff'], 18, 4.4);
    if(n >= 0 && n < 8){ ctx.fillStyle = `rgba(255,250,236,${0.55 * (1 - n / 8)})`; ctx.fillRect(-20, -20, W + 40, H + 40); }
  }
  const b = REDUCED ? 99 : t - ANN_B;
  if(b >= -8){
    ctx.save(); ctx.globalAlpha = ann(b, -8, 5); annPoseZ(annBientot(), W / 2, 214, annChoc(b, 8, 0.9)); ctx.restore();
    const q = easeOutCubic(ann(b, 16, 46)), F = annFicelle(); if(q > 0) annPose(F, W / 2 - 118, 248, 0, W / 2 - 118 + 236 * q);
  }
}

function annButtons(t){
  const a = REDUCED ? 1 : ann(t, ANN_END + 16, 20);
  if(a <= 0){ ANN.btns = []; return; }
  const labels = ['Rejouer l\'animation', ANN.test || !clearInfo ? 'Menu' : 'Continuer'];
  ctx.font = `700 13px ${FU}`;
  const ws = labels.map(l => ctx.measureText(l).width + 40), gap = 16, total = ws[0] + ws[1] + gap;
  let x = W / 2 - total / 2;
  const y = H - 50 + (REDUCED ? 0 : (1 - easeOutCubic(a)) * 10);
  ANN.btns = [];
  ctx.save(); ctx.globalAlpha *= a;
  labels.forEach((l, i) => {
    const on = ANN.sel === i, w = ws[i], h = 28, lift = on && !REDUCED ? 1 : 0;
    rr(x + 3, y + 3, w, h, 6); ctx.fillStyle = PAL.ombre; ctx.fill();
    rr(x, y - lift, w, h, 6); ctx.fillStyle = on ? PAL.mie : PAL.prune2; ctx.fill();
    ctx.strokeStyle = on ? PAL.encre : PAL.lilas; ctx.lineWidth = 1.5; ctx.stroke();
    txt(l, x + w / 2, y - lift + 18.5, 13, on ? PAL.encre : PAL.creme, 700);
    ANN.btns.push({x, y, w, h});
    x += w + gap;
  });
  ctx.restore();
}

// ---------------------------------------------------------------- la préparation
// une peinture par image dessinée : les mondes et la galerie sous le texte du début, la nuit pendant que la galerie est immobile
const ANN_PREP1 = [annMontant, annVoile, annLave, annCadre, annMur, annAnneau, annTitre1, ...[0, 1, 2, 3].flatMap(i => [() => annFond(i), () => annAvant(i), () => annTableau(i), () => annMedaille(i), () => annPlaque(i)]), annGalerie];
const ANN_PREP2 = [annNuit, annNuitLune, annMer1, annMer2, annRideau, annSolNuit, annSommet, annTitre2, annFicelle, annBientot];
function annPrepare(){
  if(REDUCED || ANN.t >= ANN_END) return;
  const t = ANN.t, L = t < ANN_V0 ? ANN_PREP1 : t > ANN_TI + 66 && t < ANN_PIE ? ANN_PREP2 : null;
  if(!L){ if(t > ANN_G1 + 2 && t < ANN_A2) for(const d of ['avant', 'fond', 'tableau', 'mur']) annLibere(d); return; }
  const n0 = ANN_IM.size; for(let k = 0; k < L.length && ANN_IM.size === n0; k++) L[k]();
  // il reste à peindre (PC lent) : la scène, immobile à ce moment, attend quelques images de plus au lieu de saccader ensuite
  const fin = (L === ANN_PREP1 ? ANN_V0 : ANN_PIE) - 20; if(ANN_IM.size !== n0 && t > fin){ ANN.attente += t - fin; ANN.t = fin; }   // (attente : comptée dans les 2 s avant de pouvoir passer)
}

function drawAnnonce(){
  ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
  annPrepare();
  const t = ANN.t;
  if(t >= ANN_A3 && ANN_IM.has('galerie')) for(const d of ['avant', 'fond', 'tableau', 'mur', 'galerie', 'medaille', 'plaque', 'voile', 'lave', 'cadre', 'montant', 'lune', 'colline', 'titre1']) annLibere(d);
  if(t < ANN_V0 - 8){   // le texte du début, sur le noir, le temps de tout peindre
    // une fois tout peint : chaque grande image est posée une fois sous le noir, pour que la carte graphique l'ait déjà quand elle servira
    if(t >= ANN_V0 - 20){ const k = ANN.chauffe = (ANN.chauffe | 0) + 1; for(const id of [['fond', 'avant'][k & 1] + (k >> 1 & 3), ['galerie', 'lave', 'voile', 'montant'][k & 3]]) if(ANN_IM.has(id)) annPose(ANN_IM.get(id), 0, 0); }
    ctx.fillStyle = '#05030c'; ctx.fillRect(0, 0, W / 2, H); ctx.fillRect(W / 2, 0, W / 2, H);
    const a = Math.min(1, ann(t, 0, 8), 1 - ann(t, ANN_V0 - 19, 10)); if(a > 0){ ctx.save(); ctx.globalAlpha = a; txt('Fin de la première aventure', W / 2, H / 2 + 6, 20, PAL.creme, 600); ctx.restore(); }
    return;
  }
  const s = REDUCED ? 0 : shake, dx = Math.sin(t * 2.3) * s * 0.5, dy = Math.cos(t * 2.9) * s * 0.5;
  if(s > 0.05){ ctx.fillStyle = '#05030c'; ctx.fillRect(0, 0, W, H); }
  ctx.save(); ctx.translate(dx, dy);
  if(t < ANN_G0) annDrawVoyage(t);
  else if(t < ANN_A2) annDrawGalerie(t);
  else if(t < ANN_SAUT) annDrawColline(t);
  else if(t < ANN_A3) annDrawLune(t);
  else annDrawFinal(t);
  const c = REDUCED ? 0 : t > ANN_SAUT ? annCouvert(t) : 0;
  if(c > 0) annPose(annRideau(), -10, lerp(H + 10, -90, c));
  if(t >= ANN_A3) annDrawTitres(t);
  ctx.restore();
  // les fondus au noir, les bandes de cinéma, les boutons
  const n = Math.max(1 - ann(t, ANN_V0 - 8, 14), t < ANN_A2 ? ann(t, ANN_A2 - 12, 11) : 1 - ann(t, ANN_A2, 12));
  if(n > 0 && t < ANN_A2 + 12){ ctx.fillStyle = `rgba(5,3,12,${n})`; ctx.fillRect(0, 0, W, H); }
  const bars = t < ANN_END ? 22 : 22 * (1 - ann(t, ANN_END, 24));
  if(bars > 0.5 && !REDUCED){ ctx.fillStyle = '#000000'; ctx.fillRect(0, 0, W, bars); ctx.fillRect(0, H - bars, W, bars); }
  if(t + ANN.attente >= ANN_SKIP && t < ANN_END) drawSkipHint(H - 6);
  if(t >= ANN_END) annButtons(t);
}
