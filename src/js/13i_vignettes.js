// =====================================================================
//  L'IMAGE DE CHAQUE CHAPITRE (v0.10.01) : cartes de la page Chapitres, indice de la suite, révélation de la saison 2,
//  bonus. C'est le vrai décor du chapitre (drawBackground), cadré sur ce qu'il a de plus beau, avec un premier plan
//  éclairé comme son monde (LUMIERE, 01c). Peint une seule fois par chapitre puis gardé en image ; seuls le drapeau,
//  l'orbe, les braises et les étincelles bougent, par-dessus.
//  appArt(i) dessine dans un carré de 100 × 100 (une carte en montre les hauteurs 10 à 90).
// =====================================================================
// décors peints à l'avance (outils/vignettes.js, embarqués par le build) : lus au démarrage, sans rien bloquer ; tant qu'une
// image manque ou n'est pas lue, vigScene peint le décor
const VIG_FICHIERS = /*@VIGNETTES*/null, VIG_PRETES = new Map();
for(const i in VIG_FICHIERS || {}){ const im = new Image(); im.src = 'data:image/webp;base64,' + VIG_FICHIERS[i]; im.decode().then(() => VIG_PRETES.set(+i, im), () => {}); }
const VIG_ART = new Map();   // chapitre → {c : l'image, px : son côté, pw : pouvoirs dessinés}
toilesGardees(() => VIG_ART.clear());
// x : bord gauche du cadre dans le décor (640 de large)
const VIG_VUE = {hills:150, cave:170, tower:96, fortress:178, sky:20, canyon:36, ice:60, nest:104, night:236};
const VIG_W = 454, VIG_BANDE = 10.3;   // largeur montrée ; haut de la partie visible (carré de 100)

// le décor du chapitre i dans une image de w unités sur 360. Les caches du décor en cours (celui derrière les cartes)
// sont mis de côté puis rendus : peindre une carte ne fait rien repeindre d'autre. Finesse réduite (LITE le temps du
// dessin : les bandes de la saison 2 sont peintes à la taille utile, trois fois plus vite)
function vigScene(i, w, k, x0 = VIG_VUE[CHAPTERS[i].deco]){   // x0 : bord gauche du cadre
  const c = document.createElement('canvas'); c.width = Math.ceil(w * k); c.height = Math.ceil(H * k);
  const keep = {ctx, room, chapter, chIndex, rIndex, LITE, CANVAS_UI, S1_M, S1_K, BG_SPR_ROOM, s2:Object.assign({}, S2D), s1:[...S1_SPR], bands:[...BANDS], bg:[...BG_SPR]};
  const ch = CHAPTERS[i], r = ch.rooms[0];
  try{
    S1_SPR.clear(); BANDS.clear(); BG_SPR.clear(); S1_K = 0;
    Object.assign(S2D, {world:null, spr:new Map(), m:null, cv:null, cg:null, room:null, t:-1});
    chapter = ch; chIndex = i; rIndex = 0; room = Object.assign({}, r, {w:r.width || W, h:r.height || H});
    LITE = true; CANVAS_UI = false;
    ctx = toileCtx(c, {alpha:false});
    // smallBack travaille à la moitié de l'échelle reçue (LITE) : on lui donne le double, puis on repose à la bonne taille
    const big = document.createElement('canvas'); big.width = Math.ceil(W * k * 2); big.height = Math.ceil(H * k * 2);
    const out = ctx; ctx = toileCtx(big, {alpha:false}); ctx.setTransform(k * 2, 0, 0, k * 2, 0, 0);
    drawBackground(0, room.h - H);
    out.imageSmoothingQuality = 'high';
    out.drawImage(big, x0 * k * 2, 0, w * k * 2, H * k * 2, 0, 0, w * k, H * k);
    big.width = big.height = 0;
    for(const s of S2D.spr.values()) s.width = 0;
    if(S2D.cv) S2D.cv.width = 0;
  } finally {
    ({ctx, room, chapter, chIndex, rIndex, LITE, CANVAS_UI, S1_M, S1_K, BG_SPR_ROOM} = keep);
    Object.assign(S2D, keep.s2);
    for(const [m, l] of [[S1_SPR, keep.s1], [BANDS, keep.bands], [BG_SPR, keep.bg]]){ m.clear(); for(const [a, b] of l) m.set(a, b); }
  }
  return c;
}
// l'image gardée du chapitre i, avec au moins `need` pixels pour les 100 unités du carré
function vigArt(i, need){
  let A = VIG_ART.get(i);
  const px = clamp(Math.ceil(need / 40) * 40, 200, 640);
  if(A && A.px >= px && A.pw === vigPouvoirs()) return A.c;
  const sq = CHAPTERS[i].bonus, w = sq ? H : VIG_W, k = px / w;
  const sc = VIG_PRETES.get(i) || vigScene(i, w, k), c = document.createElement('canvas'); c.width = c.height = px;
  const keep = ctx, u = px / 100;
  ctx = toileCtx(c, {alpha:false});
  try{
    ctx.setTransform(u, 0, 0, u, 0, 0);
    ctx.fillStyle = lumiere(CHAPTERS[i].deco).ombre; ctx.fillRect(0, 0, 100, 100);
    ctx.imageSmoothingQuality = 'high'; ctx.drawImage(sc, 0, sq ? 0 : VIG_BANDE, 100, H * 100 / w);
    vigDevant(CHAPTERS[i].deco);
  } finally { ctx = keep; }
  if(!VIG_PRETES.has(i)) sc.width = 0;
  VIG_ART.set(i, {c, px, pw:vigPouvoirs()});
  return c;
}
const vigPouvoirs = () => (powerSeen('wall') ? 1 : 0) + (powerSeen('dash') ? 2 : 0);   // dessinés sur leur image une fois reçus
const vigManque = (i, need) => { const A = VIG_ART.get(i); return !A || A.px < clamp(Math.ceil(need / 40) * 40, 200, 640) || A.pw !== vigPouvoirs(); };
// une butte du premier plan : aplat, face éclairée en dégradé, liseré du côté de la lumière
function vigSol(pts, haut, bas, lise){
  const g = ctx.createLinearGradient(0, 66, 0, 94); g.addColorStop(0, haut); g.addColorStop(1, bas);
  const path = () => { ctx.beginPath(); ctx.moveTo(-4, 104); ctx.lineTo(-4, pts[0]); ctx.bezierCurveTo(24, pts[1], 58, pts[2], 104, pts[3]); };
  path(); ctx.lineTo(104, 104); ctx.closePath(); ctx.fillStyle = g; ctx.fill();
  ctx.beginPath(); ctx.moveTo(-4, pts[0]); ctx.bezierCurveTo(24, pts[1], 58, pts[2], 104, pts[3]); ctx.strokeStyle = lise; ctx.lineWidth = 0.9; ctx.stroke();
}
function vigOmbre(x, y, rx, col, a){ ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y, rx, rx * 0.2, 0, 0, TAU); ctx.fill(); ctx.restore(); }
// ce qui ne bouge pas, devant le décor ; à la fin, le bas du cadre plonge dans l'ombre du monde
function vigDevant(deco){
  const L = lumiere(deco);
  if(deco === 'hills'){
    vigSol([84, 74, 76, 86], '#6cc957', '#2f8a4a', '#d8f59a');
    // l'ombre du mât part à gauche : le soleil est à droite
    ctx.save(); ctx.globalAlpha = 0.32; ctx.strokeStyle = L.ombre; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(33, 79.5); ctx.lineTo(12, 86); ctx.stroke(); ctx.restore();
    ctx.lineCap = 'round'; ctx.strokeStyle = '#5a3a1a'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(33, 79); ctx.lineTo(33, 47); ctx.stroke();
    ctx.strokeStyle = '#c08a4c'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(33.8, 78); ctx.lineTo(33.8, 47); ctx.stroke();
    for(const [x, y, c] of [[12, 83, '#ffffff'], [22, 87, '#ffd54a'], [52, 84, '#ffffff'], [66, 87, '#ff9ad8'], [82, 85, '#ffffff']]){ ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, 1.5, 0, TAU); ctx.fill(); ctx.fillStyle = c === '#ffd54a' ? '#fff3b0' : '#ffd54a'; ctx.beginPath(); ctx.arc(x, y, 0.6, 0, TAU); ctx.fill(); }
  } else if(deco === 'cave'){
    vigSol([80, 87, 80, 84], '#143b44', '#071a24', '#4f9f9a');
    for(const [x, y, s, c, r] of [[24, 86, 0.95, '#7ff6e6', '127,246,230'], [44, 88, 0.55, '#ff9ae0', '255,154,224'], [84, 87, 0.7, '#b6a2ff', '182,162,255']]){ s1Halo(ctx, x, y - 2, 16 * s, 7 * s, r, 0.5); crystalCluster(x, y, s, c, 1); }
  } else if(deco === 'tower'){
    // le parapet d'où l'on regarde la ville : pierres, dessus éclairé par le soleil bas
    for(let k = 0; k < 6; k++){
      const x = k * 20 - 6;
      ctx.fillStyle = '#4b2f63'; ctx.fillRect(x, 77, 12, 9); ctx.fillStyle = '#f2b7a0'; ctx.fillRect(x, 77, 12, 1); ctx.fillRect(x + 11, 77, 1, 9);
    }
    ctx.fillStyle = '#432a5a'; ctx.fillRect(0, 85, 100, 15); ctx.fillStyle = 'rgba(242,183,160,0.55)'; ctx.fillRect(0, 85, 100, 0.8);
    ctx.fillStyle = 'rgba(30,14,48,0.5)'; for(let k = 0; k < 6; k++) ctx.fillRect(k * 18 + 5, 86, 0.7, 6);
  } else if(deco === 'canyon'){
    ctx.fillStyle = '#8f4a3c'; ctx.beginPath(); ctx.moveTo(-2, 82); ctx.lineTo(18, 80); ctx.lineTo(27, 83); ctx.lineTo(44, 85); ctx.lineTo(70, 86); ctx.lineTo(102, 82); ctx.lineTo(102, 102); ctx.lineTo(-2, 102); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#ffd3a0'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(-2, 82); ctx.lineTo(18, 80); ctx.lineTo(27, 83); ctx.lineTo(44, 85); ctx.lineTo(70, 86); ctx.lineTo(102, 82); ctx.stroke();
    if(powerSeen('wall')){ vigOmbre(82, 85, 9, L.ombre, 0.4); wallIcon(81, 72, 1.7); }   // v54 : les ventouses, une fois reçues
  } else if(deco === 'ice'){
    if(powerSeen('dash')) dashIcon(76, 70, 2, POWER_COLORS.dash);   // v54 : le dash, une fois reçu
  } else if(deco === 'nest'){
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#24122e'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(-6, 90); ctx.quadraticCurveTo(50, 82, 106, 88); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,171,122,0.55)'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(-6, 93.6); ctx.quadraticCurveTo(50, 85.6, 106, 91.6); ctx.stroke();   // le couchant éclaire par-dessous
    const g = ctx.createLinearGradient(0, 66, 0, 88); g.addColorStop(0, '#4a2c22'); g.addColorStop(1, '#a86440');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(52, 78, 27, 9.5, 0, 0, TAU); ctx.fill();
    ctx.lineWidth = 1; for(let k = 0; k < 11; k++){ ctx.strokeStyle = k % 2 ? 'rgba(36,18,46,0.6)' : 'rgba(255,190,130,0.35)'; ctx.beginPath(); ctx.moveTo(29 + k * 4.4, 73 + hash(k) * 4); ctx.lineTo(33 + k * 4.4, 86 - hash(k + 4) * 3); ctx.stroke(); }
    ctx.fillStyle = '#2a1420'; ctx.beginPath(); ctx.ellipse(52, 73.5, 21, 4.2, 0, 0, TAU); ctx.fill();
    drawFicelle(52, 69.5, 42, -0.12, false, 7);
  } else if(deco === 'night'){
    ctx.fillStyle = '#8a5a12'; star(50, 46.5, 23, -Math.PI / 2);
    ctx.fillStyle = '#ffd54a'; star(50, 44, 23, -Math.PI / 2); ctx.fillStyle = '#fff6c0'; star(49, 42.5, 8.5, -Math.PI / 2);
    drawFicelle(50, 82, 54, -0.15, false, 7.5, 'gold');
  }
  const g = ctx.createLinearGradient(0, 62, 0, 92); g.addColorStop(0, rgba(L.ombre, 0)); g.addColorStop(1, rgba(L.ombre, 0.5));
  ctx.fillStyle = g; ctx.fillRect(0, 62, 100, 38);
}
// vrai si l'image a quelque chose qui bouge (sinon la carte n'est peinte qu'une fois)
function vigAnime(i){
  if(REDUCED) return false;
  const d = CHAPTERS[i].deco;
  return d === 'hills' || d === 'fortress' || d === 'cave' || d === 'night' || d === 'nest' || (d === 'sky' && powerSeen('gravity'));
}
// remplace l'ancienne image dessinée à la main (13_interface_menus.js)
function appArt(i){
  const deco = CHAPTERS[i].deco, t = REDUCED ? 0 : frame, m = ctx.getTransform();
  ctx.drawImage(vigArt(i, Math.hypot(m.a, m.b) * 100), 0, 0, 100, 100);
  if(deco === 'hills'){
    const fw = Math.sin(t * 0.1) * 2, flag = () => { ctx.beginPath(); ctx.moveTo(34, 47); ctx.quadraticCurveTo(43, 49 + fw, 54, 48); ctx.lineTo(51.5, 54); ctx.lineTo(53, 60); ctx.quadraticCurveTo(42, 58 - fw, 34, 60); ctx.closePath(); };
    flag(); ctx.fillStyle = '#e8435f'; ctx.fill();
    ctx.fillStyle = 'rgba(43,63,115,0.28)'; ctx.beginPath(); ctx.moveTo(34, 47); ctx.quadraticCurveTo(38, 48 + fw * 0.6, 41, 48.4 + fw * 0.6); ctx.lineTo(40, 59 - fw * 0.6); ctx.lineTo(34, 60); ctx.closePath(); ctx.fill();   // le pli à l'ombre, contre le mât
  } else if(deco === 'cave'){
    for(let k = 0; k < 4; k++){ const tw = Math.max(0, Math.sin(t * 0.07 + k * 1.7)); if(tw < 0.05) continue; ctx.fillStyle = `rgba(220,255,250,${tw.toFixed(2)})`; star([20, 28, 42, 85][k], [70, 62, 78, 73][k], 1 + tw * 1.8, 0); }
  } else if(deco === 'fortress'){
    for(let k = 0; k < 8; k++){ const y = 92 - ((t * 0.35 + k * 17) % 82); ctx.fillStyle = `rgba(255,${150 + k * 10},70,${(0.75 * y / 92).toFixed(2)})`; ctx.fillRect(10 + hash(k * 5) * 80 + Math.sin(t * 0.03 + k) * 2, y, 1.4, 1.4); }
  } else if(deco === 'sky' && powerSeen('gravity')){   // v54 : l'orbe de gravité, seulement une fois la gravité découverte
    const oy = 48 + Math.sin(t * 0.06) * 2;
    ctx.fillStyle = '#5a0f4a'; ctx.beginPath(); ctx.arc(50, oy, 11.7, 0, TAU); ctx.fill();
    ctx.fillStyle = '#c43fa8'; ctx.beginPath(); ctx.arc(50, oy, 10.6, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ee86d6'; ctx.beginPath(); ctx.arc(48.6, oy - 1.4, 8.4, 0, TAU); ctx.fill();   // la lumière vient d'en haut à gauche
    ctx.fillStyle = '#ffd3f4'; ctx.beginPath(); ctx.ellipse(45.6, oy - 5, 3.4, 2, -0.6, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#5a0f4a'; ctx.lineWidth = 1.8; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for(const d of [1, -1]){ ctx.beginPath(); ctx.moveTo(46.5, oy + d * 1.3); ctx.lineTo(50, oy + d * 5.2); ctx.lineTo(53.5, oy + d * 1.3); ctx.stroke(); }
  } else if(deco === 'nest'){
    ctx.strokeStyle = 'rgba(210,205,255,0.3)'; ctx.lineWidth = 0.6; ctx.beginPath();
    for(let k = 0; k < 12; k++){ const x = (hash(k * 5) * 120 + t * 1.5) % 110 - 5, y = (hash(k * 9) * 100 + t * 3) % 100; ctx.moveTo(x, y); ctx.lineTo(x - 2, y + 7); }
    ctx.stroke();
  } else if(deco === 'night'){
    for(let k = 0; k < 6; k++){ const tw = 0.5 + 0.5 * Math.sin(t * 0.05 + k * 1.3); ctx.fillStyle = `rgba(255,246,220,${(0.7 * tw).toFixed(2)})`; ctx.beginPath(); ctx.arc(hash(k * 13 + 4) * 100, hash(k * 7 + 12) * 60, 0.9, 0, TAU); ctx.fill(); }
  }
}
