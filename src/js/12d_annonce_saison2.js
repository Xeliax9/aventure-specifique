// =====================================================================
//  v0.10 : ANNONCE DE LA SAISON 2 (« SAISON 2 — BIENTÔT »)
//  Après la fin de la saison 1 (la pie vole la ficelle, carton « À suivre… », Espace), avant l'écran des résultats.
//  Toute la scène est pilotée par ANN.t (images à 60/s, mises à jour par la boucle à pas fixe : une baisse d'images
//  par seconde ne désynchronise rien, il n'y a aucun setTimeout).
//   Acte 1   0-210  fondu au noir qui s'ouvre, braises, « SAISON 1 — TERMINÉE », les 4 médaillons s'allument tour à tour
//   Acte 2 210-420  la caméra monte : la saison 1 descend, l'horizon s'ouvre, la constellation de la pie s'éveille,
//                   un balayage de lumière, la pie passe devant, les mondes de la saison 2 sortent de l'ombre
//   Acte 3 420-600  « L'aventure continue… », « SAISON 2 » (onde de choc), « BIENTÔT » (cartouche, ficelle qui se déroule)
//   Acte 4   600-   tableau vivant (braises, respiration de la date, parallaxe à la souris) ; boutons
//                   « Rejouer l'animation » et « Continuer » (◀ ▶, Espace / Entrée, clic)
//  Passer : Espace, Entrée, Échap ou clic, seulement après 2 s (pas de passage par erreur) ; va au tableau final.
//  Animations réduites (réglage ou prefers-reduced-motion) : le tableau final tout de suite, immobile.
//  Pour la voir sans finir la saison 1 : ajouter ?ending=1 à l'adresse du jeu, ou taper annonceS2() dans la console
//  (F12). Elle ne touche pas à la sauvegarde ; « Menu » ramène à l'accueil. Jamais dans la démo.
// =====================================================================
const ANN_A2 = 210, ANN_A3 = 420, ANN_END = 600, ANN_SKIP = 120;
const ANN = {t:0, test:false, sel:1, flow:0, px:0, py:0, mx:W / 2, my:H / 2, btns:[], hero:null, done:false};

function startAnnonce(test = false){
  setState('annonce');
  Object.assign(ANN, {t:REDUCED ? ANN_END : 0, test, sel:1, flow:0, px:0, py:0, btns:[], hero:makeCharAnim(), done:false});
  input.jumpPressed = false;
}
// fin : l'écran des résultats de la saison 1 (ou l'accueil, si on la regarde pour essayer)
function endAnnonce(){
  if(ANN.done) return;
  ANN.done = true; SFX.menu();
  transition(() => { for(const k of ['annonceVignette', 'annonceS1', 'annonceS2']) bakedFree(k); if(ANN.test || !clearInfo) toMenu(); else setState('win'); });
}
function replayAnnonce(){ SFX.menu(); ANN.t = 0; ANN.flow = 0; ANN.sel = 1; if(REDUCED) ANN.t = ANN_END; }
function skipAnnonce(){
  if(ANN.t < ANN_SKIP || ANN.t >= ANN_END) return;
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

// ---- la musique et les bruitages, calés sur les images (tone respecte déjà le son coupé et le volume)
function annonceSound(t){
  if(t === 1){ tone(98, 3, 'sine', 0.045); tone(147, 3, 'triangle', 0.02, null, 0.2); }
  if(t === 44) endTune([523, 659, 784], 0.13, 'triangle', 0.04);
  for(let i = 0; i < 4; i++) if(t === 96 + i * 20){ tone([523, 659, 784, 1047][i], 0.45, 'triangle', 0.05); tone([1047, 1319, 1568, 2093][i], 0.2, 'sine', 0.015); }
  if(t === ANN_A2){ tone(110, 3.4, 'triangle', 0.035, 440); tone(220, 3.4, 'sine', 0.018, 880, 0.1); }
  if(t === 300) tone(1200, 0.7, 'sine', 0.02, 2600);
  for(let i = 0; i < PIE_STARS.length; i++) if(t === 262 + i * 9) tone(1400 + i * 70, 0.09, 'sine', 0.018);
  if(t === 432) tone(392, 0.6, 'sine', 0.04);
  if(t === 482){ tone(65, 1, 'sine', 0.1, 38); tone(131, 0.55, 'triangle', 0.05); tone(262, 0.4, 'triangle', 0.03, null, 0.04); addShake(5); }
  if(t === 522) endTune([784, 988, 1175, 1568], 0.09, 'triangle', 0.045);
}

function updateAnnonce(){
  const A = ANN;
  if(A.done) return;
  if(REDUCED && A.t < ANN_END) A.t = ANN_END;
  if(input.jumpPressed){ input.jumpPressed = false; annonceKey(' '); if(A.done) return; }   // Espace venu d'ailleurs (manette, pressJump)
  const t = ++A.t;
  annonceSound(t);
  // les braises : leur vitesse monte pendant l'acte 2 (le ciel « aspire »), puis retombe à un souffle
  const spd = REDUCED ? 0 : t < ANN_A2 ? 0.5 : t < ANN_A3 ? 0.5 + 2.2 * Math.sin(clamp((t - ANN_A2) / (ANN_A3 - ANN_A2), 0, 1) * Math.PI) : t < ANN_END ? 0.8 : 0.4;
  A.flow += spd;
  // parallaxe : suit doucement la souris (tableau final seulement)
  const live = t >= ANN_END && !REDUCED;
  A.px += ((live ? (A.mx - W / 2) / (W / 2) : 0) - A.px) * 0.06;
  A.py += ((live ? (A.my - H / 2) / (H / 2) : 0) - A.py) * 0.06;
  // XELIAX regarde le ciel (la constellation, puis le titre)
  const look = t < ANN_A2 ? {x:0.3, y:-0.2} : {x:0.5, y:-0.9};
  stepCharAnim(A.hero, {vx:0, vy:0, onGround:true, facing:1, cheer:t > 486 && t < 560, look});
}

// ---------------------------------------------------------------- le décor
const ann = (t, a, n) => clamp((t - a) / n, 0, 1);
// la montée de la caméra (acte 2) : 0 → 1
const annPan = t => easeInOutCubic(ann(t, ANN_A2 + 10, 170));
// la constellation de la pie (points en coordonnées d'écran, centrés vers le haut)
const PIE_STARS = [[-62, 6], [-38, 0], [-14, -8], [6, -20], [22, -16], [30, -6], [20, 4], [4, 10], [-10, 26], [-20, 4], [-6, -32], [16, -40]];
const PIE_LINES = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 2], [7, 8], [2, 9], [3, 10], [10, 11], [11, 4]];
const ANN_CON = {x:W / 2 + 150, y:96, k:1.5};

function annSky(p, t){
  // du crépuscule chaud de la saison 1 (lueur de lave à l'horizon) à la nuit bleue de la saison 2
  const mix = (a, b) => { const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16), c = s => Math.round(((A >> s) & 255) * (1 - p) + ((B >> s) & 255) * p); return `rgb(${c(16)},${c(8)},${c(0)})`; };
  skyFill('annonce', [[0, mix('#0a0618', '#050a1e')], [0.5, mix('#1c0f36', '#0f1c48')], [0.8, mix('#4a1a3a', '#1f3566')], [1, mix('#22101a', '#0b1430')]], p);   // v0.10.01 (fluidité) : 13e
  // étoiles fixes (elles s'allument davantage quand la caméra monte)
  const ga = ctx.globalAlpha;
  for(let i = 0; i < 90; i++){
    const sx = hash(i * 13 + 7) * W, sy = hash(i * 31 + 2) * 260 + 40 * p - 30;
    const tw = REDUCED ? 0.8 : 0.55 + 0.45 * Math.sin(frame * 0.05 + i * 1.3);
    ctx.globalAlpha = ga * tw * (0.35 + 0.5 * p) * (1 - sy / 300);
    ctx.fillStyle = i % 5 ? '#e8e6ff' : '#ffe6b0';
    const r = 0.5 + hash(i * 3 + 1) * 1;
    ctx.fillRect(sx - r / 2, sy - r / 2, r, r);
  }
  ctx.globalAlpha = ga;
}

// la saison 1 à l'horizon : les Plaines, la Grotte, la Tour, la Forteresse (silhouettes, liseré de leur couleur)
function annSeason1(dy, a){
  if(a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(0, dy);
  const col = i => (CHAPTERS[i] && CHAPTERS[i].color) || '#ffffff';
  // lueur chaude de la lave, derrière la forteresse
  softGlow(520, 268, 180, 60, '255,110,40', 0.45);
  bakedBack('annonceS1', 0, 156, W, 226, 14, 0, 0, () => annMondes1(col));
  ctx.restore();
}
// v0.10.01 (lumière) : une silhouette à contre-jour : elle prend un peu de la couleur de son monde vers le haut, se fond dans
// la nuit vers le bas, et sa lumière déborde vers l'intérieur depuis le contour
function annForme(path, fill, rim, y0, y1){
  path(); const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, mixHex(fill, rim, 0.3)); g.addColorStop(0.55, mixHex(fill, rim, 0.08)); g.addColorStop(1, mixHex(fill, '#05030c', 0.5)); ctx.fillStyle = g; ctx.fill();
  ctx.save(); path(); ctx.clip(); ctx.strokeStyle = rim; ctx.globalAlpha *= 0.07; for(const w of [20, 14, 9, 5]){ ctx.lineWidth = w; ctx.stroke(); } ctx.restore();
  path(); ctx.save(); ctx.globalAlpha *= 0.85; ctx.strokeStyle = rim; ctx.lineWidth = 1.2; ctx.stroke(); ctx.restore();
}
function annMondes1(col){   // rien n'y bouge : une seule image (13e)
  ctx.save();
  const fillRim = (path, fill, rim) => annForme(path, fill, rim, 170, 306);
  // la Tour (au fond, au milieu)
  fillRim(() => { ctx.beginPath(); ctx.moveTo(352, 300); ctx.lineTo(356, 170); for(let i = 0; i < 5; i++){ ctx.lineTo(356 + i * 8, 164); ctx.lineTo(360 + i * 8, 164); ctx.lineTo(360 + i * 8, 170); ctx.lineTo(364 + i * 8, 170); } ctx.lineTo(396, 300); ctx.closePath(); }, '#1a1030', col(2));
  ctx.fillStyle = 'rgba(255,214,120,0.7)'; ctx.fillRect(372, 200, 4, 7); ctx.fillRect(368, 236, 4, 7);
  // la Forteresse (à droite), créneaux et porte rougeoyante
  fillRim(() => { ctx.beginPath(); ctx.moveTo(450, 300); ctx.lineTo(450, 214); for(let x = 450; x < 610; x += 16){ ctx.lineTo(x, 206); ctx.lineTo(x + 8, 206); ctx.lineTo(x + 8, 214); ctx.lineTo(x + 16, 214); } ctx.lineTo(610, 186); ctx.lineTo(630, 186); ctx.lineTo(630, 300); ctx.closePath(); }, '#1d0c18', col(3));
  ctx.fillStyle = 'rgba(255,120,50,0.8)'; ctx.beginPath(); ctx.moveTo(522, 300); ctx.lineTo(522, 262); ctx.arc(532, 262, 10, Math.PI, 0); ctx.lineTo(542, 300); ctx.fill();
  // la Grotte (à gauche du milieu) : une arche et ses cristaux
  fillRim(() => { ctx.beginPath(); ctx.moveTo(196, 300); ctx.quadraticCurveTo(206, 214, 262, 206); ctx.quadraticCurveTo(318, 214, 326, 300); ctx.lineTo(296, 300); ctx.quadraticCurveTo(262, 248, 226, 300); ctx.closePath(); }, '#121a2e', col(1));
  for(const [x, h] of [[236, 22], [246, 32], [258, 18], [284, 26]]){ ctx.fillStyle = col(1); ctx.globalAlpha *= 0.85; ctx.beginPath(); ctx.moveTo(x - 4, 300); ctx.lineTo(x, 300 - h); ctx.lineTo(x + 4, 300); ctx.fill(); ctx.globalAlpha /= 0.85; }
  // les Plaines (premier plan, à gauche) : collines rondes
  fillRim(() => { ctx.beginPath(); ctx.moveTo(-10, 330); ctx.quadraticCurveTo(60, 236, 150, 276); ctx.quadraticCurveTo(230, 300, 300, 296); ctx.quadraticCurveTo(470, 290, 650, 300); ctx.lineTo(650, 380); ctx.lineTo(-10, 380); ctx.closePath(); }, '#10221c', col(0));
  ctx.restore();
}

// la saison 2 qui sort de l'ombre : île tête en bas, gorges, pics de glace, le Grand Arbre et le nid
function annSeason2(dy, a, t){
  if(a <= 0) return;
  const col = i => ['#ff8ae6', '#ffa34a', '#7df9ff', '#c9a6ff'][i];   // ciel rose, gorges, glacier, nid
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(0, dy);
  bakedBack('annonceS2', 0, 136, W, 226, 14, 0, 0, () => annMondes2(col));   // v0.10.01 : gorges, glacier et Grand Arbre en une image
  // monde 1 : une île qui flotte tête en bas, son orbe rose
  const bob = REDUCED ? 0 : Math.sin(frame * 0.03) * 3;
  ctx.save(); ctx.translate(0, bob);
  cachedSkin('annonceIle', '', 58, 134, 96, 66, 2, () => {
    annForme(() => { ctx.beginPath(); ctx.moveTo(62, 150); ctx.lineTo(150, 150); ctx.lineTo(132, 170); ctx.lineTo(112, 196); ctx.lineTo(96, 174); ctx.lineTo(76, 166); ctx.closePath(); }, '#1a1236', col(0), 146, 196);
    ctx.fillStyle = 'rgba(255,138,230,0.12)'; ctx.beginPath(); ctx.moveTo(74, 151); ctx.lineTo(104, 151); ctx.lineTo(96, 173); ctx.lineTo(80, 165); ctx.fill();
    annForme(() => { ctx.beginPath(); ctx.moveTo(62, 150); for(let x = 62; x <= 150; x += 11) ctx.lineTo(x + 5, 143 - (x % 22 ? 4 : 0)); ctx.lineTo(150, 150); ctx.closePath(); }, '#2a1c4c', col(0), 138, 156);
  }, true);
  ctx.restore();
  softGlow(106, 128 + bob, 14, 14, '255,120,230', 0.7);
  ctx.fillStyle = '#ff8ae6'; ctx.beginPath(); ctx.arc(106, 128 + bob, 4, 0, TAU); ctx.fill(); ctx.fillStyle = '#ffd9f6'; ctx.beginPath(); ctx.arc(105, 126.8 + bob, 1.5, 0, TAU); ctx.fill();
  // un éclat doré dans le nid : la ficelle volée est là-haut
  softGlow(578, 174, 10, 8, '255,214,120', 0.6 * (REDUCED ? 0.7 : 0.5 + 0.5 * Math.sin(frame * 0.08)));
  ctx.restore();
}
function annMondes2(col){
  const f = (fill, c, y0, ...p) => annForme(() => { ctx.beginPath(); for(let i = 0; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]); ctx.closePath(); }, fill, c, y0, 350);
  // monde 2 : les gorges, deux hautes falaises (une face à l'ombre)
  f('#1c1426', col(1), 222, 150, 360, 160, 230, 178, 222, 186, 250, 196, 360);
  f('#1c1426', col(1), 236, 222, 360, 230, 244, 246, 236, 258, 262, 262, 360);
  ctx.fillStyle = 'rgba(8,4,16,0.34)'; for(const p of [[178, 224, 185, 250, 195, 360, 176, 360], [246, 238, 257, 262, 261, 360, 243, 360]]){ ctx.beginPath(); for(let i = 0; i < 8; i += 2) ctx.lineTo(p[i], p[i + 1]); ctx.fill(); }
  ctx.fillStyle = 'rgba(255,163,74,0.10)'; for(const [x, y, w] of [[159, 262, 24], [157, 288, 32], [230, 276, 26], [229, 304, 28]]) ctx.fillRect(x, y, w, 2);
  // monde 3 : les pics du glacier
  f('#16223a', col(2), 214, 270, 360, 318, 236, 336, 262, 360, 214, 404, 300, 420, 360);
  ctx.fillStyle = 'rgba(6,8,24,0.34)'; ctx.beginPath(); ctx.moveTo(318, 238); ctx.lineTo(334, 262); ctx.lineTo(344, 300); ctx.lineTo(330, 360); ctx.lineTo(312, 300); ctx.fill(); ctx.beginPath(); ctx.moveTo(360, 216); ctx.lineTo(402, 300); ctx.lineTo(418, 360); ctx.lineTo(374, 360); ctx.lineTo(368, 270); ctx.fill();
  ctx.fillStyle = 'rgba(220,240,255,0.6)'; ctx.beginPath(); ctx.moveTo(360, 214); ctx.lineTo(352, 232); ctx.lineTo(362, 228); ctx.lineTo(370, 234); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(220,240,255,0.35)'; ctx.beginPath(); ctx.moveTo(318, 236); ctx.lineTo(311, 253); ctx.lineTo(319, 249); ctx.lineTo(326, 249); ctx.closePath(); ctx.fill();
  // monde 4 : le Grand Arbre, le nid tout en haut (à droite, hors du titre)
  ctx.save(); ctx.translate(84, 30);
  annForme(() => { ctx.beginPath(); ctx.moveTo(470, 360); ctx.quadraticCurveTo(486, 300, 484, 230); ctx.lineTo(500, 230); ctx.quadraticCurveTo(500, 300, 520, 360); ctx.closePath(); }, '#1a1222', col(3), 230, 340);
  for(const [cx, cy, r] of [[492, 206, 46], [452, 226, 30], [536, 222, 32], [494, 176, 30]]){   // chaque boule de feuillage : le dos au clair de lune
    const g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.55, r * 0.1, cx, cy, r); g.addColorStop(0, '#3c3466'); g.addColorStop(0.55, '#231e40'); g.addColorStop(1, '#15112a');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fill();
  }
  ctx.strokeStyle = col(3); ctx.lineWidth = 1.3; ctx.beginPath(); ctx.arc(494, 176, 30, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
  ctx.fillStyle = '#24140c'; ctx.beginPath(); ctx.ellipse(494, 149.5, 16.5, 6.4, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#5a3a20'; ctx.beginPath(); ctx.ellipse(494, 148, 16, 6, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#a87a48'; ctx.lineWidth = 1; for(let i = 0; i < 5; i++){ ctx.beginPath(); ctx.moveTo(480 + i * 7, 144); ctx.lineTo(486 + i * 6, 152); ctx.stroke(); }
  ctx.restore();
}

// les braises / poussières lumineuses, sur trois plans (le plus proche plus gros, plus flou, plus rapide)
function annEmbers(p, flow){
  const ga = ctx.globalAlpha;
  const L = [{n:26, k:0.45, r:0.8, a:0.5, px:4}, {n:18, k:1, r:1.3, a:0.75, px:9}, {n:8, k:1.8, r:3.2, a:0.28, px:18}];
  L.forEach((l, j) => {
    for(let i = 0; i < l.n; i++){
      const s = i * 7 + j * 101;
      const x = hash(s) * (W + 40) - 20 + Math.sin(flow * 0.02 * l.k + i) * 8 - ANN.px * l.px;
      const y = ((hash(s + 3) * (H + 40) - flow * l.k) % (H + 40) + H + 40) % (H + 40) - 20 - ANN.py * l.px;
      const warm = hash(s + 9) > p;                       // braises orange (saison 1) puis étincelles bleues (saison 2)
      ctx.globalAlpha = ga * l.a * (0.6 + 0.4 * Math.sin(frame * 0.07 + i));
      ctx.fillStyle = warm ? (i % 3 ? '#ffb347' : '#ff7a3a') : (i % 3 ? '#bfe4ff' : '#e6d6ff');
      if(j === 2){ ctx.beginPath(); ctx.arc(x, y, l.r, 0, TAU); ctx.fill(); }
      else ctx.fillRect(x - l.r / 2, y - l.r / 2, l.r, l.r);
    }
  });
  ctx.globalAlpha = ga;
}

// la constellation de la pie : les étoiles s'allument une à une, puis les traits se tracent
function annConstellation(t, a){
  if(a <= 0) return;
  const {x:cx, y:cy, k} = ANN_CON, P = PIE_STARS.map(([x, y]) => [cx + x * k - ANN.px * 6, cy + y * k - ANN.py * 6]);
  ctx.save(); ctx.globalAlpha *= a;
  const lk = ann(t, 262 + PIE_STARS.length * 9, 50);
  ctx.strokeStyle = 'rgba(200,220,255,0.55)'; ctx.lineWidth = 1; ctx.setLineDash([3, 3]);
  PIE_LINES.forEach(([i, j], n) => {
    const q = clamp(lk * PIE_LINES.length - n, 0, 1);
    if(q <= 0) return;
    ctx.beginPath(); ctx.moveTo(P[i][0], P[i][1]); ctx.lineTo(lerp(P[i][0], P[j][0], q), lerp(P[i][1], P[j][1], q)); ctx.stroke();
  });
  ctx.setLineDash([]);
  P.forEach(([x, y], i) => {
    const q = ann(t, 262 + i * 9, 14);
    if(q <= 0) return;
    const tw = REDUCED ? 1 : 0.75 + 0.25 * Math.sin(frame * 0.09 + i * 2);
    softGlow(x, y, 9 * q, 9 * q, '190,215,255', 0.55 * tw);
    ctx.fillStyle = i === 0 ? '#ffe6a8' : '#ffffff';
    const r = (i === 0 ? 2.2 : 1.5) * easeOutBack(q);
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  });
  ctx.restore();
}

// la ficelle aux olives qui se déroule sous la date (le « trait » de la saison 2)
function annFicelle(x0, x1, y, q){
  if(q <= 0) return;
  const xe = lerp(x0, x1, easeOutCubic(q)), wv = x => y + Math.sin((x - x0) * 0.09) * 2.2;
  ctx.save(); ctx.lineCap = 'round';
  const path = () => { ctx.beginPath(); ctx.moveTo(x0, wv(x0)); for(let x = x0 + 4; x < xe; x += 4) ctx.lineTo(x, wv(x)); ctx.lineTo(xe, wv(xe)); };
  path(); ctx.strokeStyle = PAL.encre; ctx.lineWidth = 4.5; ctx.stroke();
  path(); ctx.strokeStyle = PAL.mie; ctx.lineWidth = 2.6; ctx.stroke();
  // les olives enfilées, posées au fur et à mesure
  for(let x = x0 + 22; x < xe - 6; x += 44){
    ctx.fillStyle = PAL.encre; ctx.beginPath(); ctx.ellipse(x, wv(x), 5.2, 4.2, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = PAL.olive; ctx.beginPath(); ctx.ellipse(x, wv(x), 4, 3, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = PAL.oliveClair; ctx.fillRect(x - 2, wv(x) - 2, 1.6, 1.2);
  }
  ctx.restore();
}

// un titre en aplat doré, contour encre, ombre dure (le style des titres du jeu, sans halo), lettre par lettre
function annTitle(word, cx, by, size, t0, t, gap = 3, fam = FD){
  ctx.save();
  ctx.font = `400 ${size}px ${fam}`; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
  if('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  const total = ctx.measureText(word).width;
  let x = cx - total / 2;
  const sh = Math.max(2, size / 16), ga0 = ctx.globalAlpha;
  for(let i = 0; i < word.length; i++){
    const w = ctx.measureText(word.slice(0, i + 1)).width - ctx.measureText(word.slice(0, i)).width;
    const k = REDUCED ? 1 : ann(t, t0 + i * gap, 16);
    if(k > 0 && word[i] !== ' '){
      const dy = REDUCED ? 0 : (1 - easeOutBack(k)) * size * 0.35;
      ctx.globalAlpha = ga0 * Math.min(1, k * 1.4);
      ctx.lineWidth = Math.max(4, size / 8);
      ctx.strokeStyle = '#0b0620'; ctx.strokeText(word[i], x + sh, by + dy + sh); ctx.fillStyle = '#0b0620'; ctx.fillText(word[i], x + sh, by + dy + sh);
      ctx.strokeStyle = '#1d1442'; ctx.strokeText(word[i], x, by + dy);
      ctx.fillStyle = PAL.mie; ctx.fillText(word[i], x, by + dy);
    }
    x += w;
  }
  ctx.restore();
}

// les 4 médaillons des chapitres de la saison 1, qui s'allument tour à tour
function annMedals(t, a){
  if(a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a;
  for(let i = 0; i < 4; i++){
    const x = W / 2 + (i - 1.5) * 92, y = 176, q = REDUCED ? 1 : ann(t, 92 + i * 20, 18);
    const c = (CHAPTERS[i] && CHAPTERS[i].color) || '#ffffff', s = 1 + (REDUCED ? 0 : (easeOutBack(q) - q) * 0.6);
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = PAL.ombre; ctx.beginPath(); ctx.arc(2, 3, 19, 0, TAU); ctx.fill();          // ombre dure
    ctx.fillStyle = q > 0 ? c : '#3a3350'; ctx.beginPath(); ctx.arc(0, 0, 19, 0, TAU); ctx.fill();
    ctx.globalAlpha *= q; ctx.fillStyle = c; ctx.beginPath(); ctx.arc(0, 0, 19, 0, TAU); ctx.fill(); ctx.globalAlpha /= q || 1;
    // frappés comme une pièce : croissant d'ombre en bas, éclat en haut
    ctx.fillStyle = 'rgba(20,8,50,0.24)'; ctx.beginPath(); ctx.arc(0, 0, 19, 0.25, Math.PI - 0.25); ctx.quadraticCurveTo(0, 17, 18.4, 4.7); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(0, 0, 17, Math.PI * 1.15, Math.PI * 1.8); ctx.stroke();
    ctx.strokeStyle = '#1d1442'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, 0, 19, 0, TAU); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(0, 0, 14.5, 0, TAU); ctx.stroke();
    txt(String(i + 1), 0, 7.5, 21, q > 0.5 ? '#1d1442' : '#7a7090', 400, 'center', FD);
    ctx.restore();
    // le nom du chapitre, et une coche une fois allumé
    ctx.save(); ctx.globalAlpha *= q;
    txt((CHAPTERS[i] && CHAPTERS[i].name) || '', x, y + 36, 11, PAL.creme, 600);
    ctx.restore();
  }
  ctx.restore();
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

function drawAnnonce(){
  ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
  const A = ANN, t = A.t, p = annPan(t);
  const sx = shake && !REDUCED ? (Math.random() - 0.5) * shake : 0, sy = shake && !REDUCED ? (Math.random() - 0.5) * shake : 0;
  ctx.save(); ctx.translate(sx, sy);
  // ---- le ciel, la constellation, le balayage de lumière
  ctx.save(); ctx.translate(-A.px * 3, -A.py * 3);
  annSky(p, t);
  ctx.restore();
  // l'horizon qui s'ouvre : une fente de lumière qui s'élargit
  const op = ann(t, 228, 60), oc = 1 - ann(t, 330, 70);
  if(op > 0 && oc > 0 && !REDUCED){
    const hy = 250 - p * 70;
    softGlow(W / 2, hy, 40 + 300 * easeOutCubic(op), 6 + 30 * op, '190,215,255', 0.8 * oc);
    ctx.fillStyle = `rgba(235,244,255,${0.9 * oc})`; ctx.fillRect(W / 2 - 260 * easeOutCubic(op), hy - 0.8, 520 * easeOutCubic(op), 1.6);
  }
  annConstellation(t, ann(t, 250, 20) * (t >= ANN_A3 ? 0.5 + 0.5 * (1 - ann(t, ANN_A3, 40)) : 1));
  // le balayage de lumière (light sweep) : une bande claire en biais qui traverse le ciel
  const sw = ann(t, 296, 70);
  if(sw > 0 && sw < 1 && !REDUCED){
    const bx = lerp(-160, W + 160, easeInOutCubic(sw));
    ctx.save(); ctx.globalAlpha = Math.sin(sw * Math.PI) * 0.22;
    const g = ctx.createLinearGradient(bx - 70, 0, bx + 70, 0);
    g.addColorStop(0, 'rgba(210,230,255,0)'); g.addColorStop(0.5, 'rgba(230,240,255,1)'); g.addColorStop(1, 'rgba(210,230,255,0)');
    ctx.fillStyle = g; ctx.transform(1, 0, -0.35, 1, 0, 0); ctx.fillRect(bx - 70 + 60, 0, 140, H);
    ctx.restore();
  }
  // la pie traverse le ciel, devant la constellation (acte 2)
  const pq = ann(t, 318, 110);
  if(pq > 0 && pq < 1 && !REDUCED){
    const x = lerp(W + 40, -60, pq), y = 150 - Math.sin(pq * Math.PI) * 60;
    drawPie(x, y, -1, 0.55, {wing:'flap', flap:t * 0.3});
  }
  // ---- les mondes : la saison 1 descend, la saison 2 monte (deux plans de parallaxe)
  ctx.save(); ctx.translate(-A.px * 10, -A.py * 6);
  annSeason1(p * 230, 1 - ann(t, ANN_A2 + 120, 60));
  annSeason2((1 - p) * 220, ann(t, ANN_A2 + 40, 80) * (1 - 0.3 * ann(t, 450, 40)), t);   // un peu en retrait derrière le titre
  ctx.restore();
  // ---- XELIAX sur son rocher, au premier plan, regarde le ciel (dès la montée)
  const hq = ann(t, ANN_A2 + 100, 60);
  ctx.save(); ctx.translate(-A.px * 16, -A.py * 8);
  const ry = 360 - 46 * easeOutCubic(hq);
  ctx.beginPath(); ctx.moveTo(-20, H + 10); ctx.lineTo(-20, ry + 8); ctx.quadraticCurveTo(40, ry - 6, 120, ry + 4); ctx.quadraticCurveTo(150, ry + 10, 160, H + 10); ctx.closePath();
  ctx.fillStyle = '#0d0a1e'; ctx.fill(); ctx.strokeStyle = 'rgba(160,190,255,0.12)'; ctx.lineWidth = 7; ctx.stroke(); ctx.strokeStyle = 'rgba(176,202,255,0.6)'; ctx.lineWidth = 1.2; ctx.stroke();
  if(hq > 0 && A.hero){ ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.beginPath(); ctx.ellipse(74, ry + 0.5, 15, 3, 0, 0, TAU); ctx.fill(); drawHero(A.hero, 74, ry + 0.5, 1.3, {}); }
  ctx.restore();
  // ---- les braises, par-dessus le décor
  annEmbers(p, A.flow);
  // ---- acte 1 : « SAISON 1 — TERMINÉE » et les médaillons, qui partent vers le haut avec la caméra
  const a1 = t < ANN_A2 ? 1 : 1 - ann(t, ANN_A2, 50);
  if(a1 > 0 && t < ANN_A3){
    ctx.save(); ctx.globalAlpha = a1; ctx.translate(0, -p * 120);
    txt('Fin de la première aventure', W / 2, 92, 13, PAL.texte2, 600);
    annTitle('SAISON 1 — TERMINÉE', W / 2, 136, 32, 36, t, 2);
    annMedals(t, 1);
    ctx.restore();
  }
  // ---- acte 3 : la révélation
  if(t >= ANN_A3){
    const a2 = ann(t, 430, 26);
    ctx.save(); ctx.globalAlpha = a2;
    txt('L\'aventure continue…', W / 2, 92 + (REDUCED ? 0 : (1 - easeOutCubic(a2)) * 8), 16, PAL.creme, 600);
    ctx.restore();
    // l'onde de choc : un anneau d'étoiles qui s'ouvre depuis le titre
    const wq = ann(t, 482, 46);
    if(wq > 0 && wq < 1 && !REDUCED){
      ctx.save(); ctx.globalAlpha = (1 - wq) * 0.8;
      ctx.strokeStyle = '#dfe8ff'; ctx.lineWidth = 2 * (1 - wq) + 0.5;
      ctx.beginPath(); ctx.ellipse(W / 2, 140, 40 + 260 * easeOutCubic(wq), 14 + 90 * easeOutCubic(wq), 0, 0, TAU); ctx.stroke();
      for(let i = 0; i < 20; i++){
        const ang = i / 20 * TAU, r = 30 + 240 * easeOutCubic(wq);
        ctx.fillStyle = i % 2 ? '#ffe6a8' : '#ffffff';
        ctx.fillRect(W / 2 + Math.cos(ang) * r - 1, 140 + Math.sin(ang) * r * 0.36 - 1, 2, 2);
      }
      ctx.restore();
    }
    annTitle('SAISON 2', W / 2, 162, 66, 460, t, 3);
    // le « BIENTÔT » (pas de date promise) : cartouche crème, texte encre (le plus lisible possible), qui respire doucement à la fin
    const dq = ann(t, 516, 22);
    if(dq > 0){
      const br = t >= ANN_END && !REDUCED ? 1 + Math.sin((t - ANN_END) * 0.05) * 0.018 : 1;
      const s = (REDUCED ? 1 : 0.6 + 0.4 * easeOutBack(dq)) * br;
      ctx.save(); ctx.globalAlpha = Math.min(1, dq * 1.5); ctx.translate(W / 2, 205); ctx.scale(s, s);
      cartouche(-98, -23, 196, 46, {fill:PAL.creme, shadow:PAL.ombre, d:4, edge:'#1d1442', lw:2.5});
      ctx.save(); if('letterSpacing' in ctx) ctx.letterSpacing = '2px';
      txt('BIENTÔT', 1, 11, 26, '#1d1442', 400, 'center', FD);
      if('letterSpacing' in ctx) ctx.letterSpacing = '0px';
      ctx.restore();
      ctx.restore();
      annFicelle(W / 2 - 106, W / 2 + 106, 242, REDUCED ? 1 : ann(t, 536, 50));
    }
  }
  ctx.restore();
  // ---- vignette, fondu d'entrée, bandes de cinéma, boutons
  // v0.10.01 (fluidité) : la vignette est cuite une fois à 0,65, puis posée plus ou moins forte (0,65 au début, 0,35 ensuite)
  ctx.save(); ctx.globalAlpha = (0.35 + 0.3 * (1 - ann(t, 0, 90))) / 0.65;
  bakedBack('annonceVignette', 0, 0, W, H, 0, 0, 0, () => {
    const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, W * 0.62);
    vg.addColorStop(0, 'rgba(3,2,10,0)'); vg.addColorStop(1, 'rgba(3,2,10,0.65)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  });
  ctx.restore();
  const fin = 1 - ann(t, 4, 40);
  if(fin > 0){ ctx.fillStyle = `rgba(5,3,12,${fin})`; ctx.fillRect(0, 0, W, H); }
  const bars = t < ANN_END ? 22 : 22 * (1 - ann(t, ANN_END, 24));
  if(bars > 0.5){ ctx.fillStyle = '#000000'; ctx.fillRect(0, 0, W, bars); ctx.fillRect(0, H - bars, W, bars); }
  if(t >= ANN_SKIP && t < ANN_END) drawSkipHint(H - 6);
  if(t >= ANN_END) annButtons(t);
}
