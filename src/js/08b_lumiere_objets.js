// =====================================================================
//  LA LUMIÈRE SUR LES BLOCS, LES OBJETS ET LES PERSONNAGES (v0.10.01)
//  Tout part de LUMIERE (01c) : côté éclairé, côté à l'ombre, couleur renvoyée par le sol. Tout est gardé en image :
//  à chaque image du jeu, on ne fait que poser (pas de dégradé créé, pas de flou).
// =====================================================================
// dans les menus et les cinématiques (pas de salle à l'écran) : une lumière neutre, d'en haut à gauche
const LUM_NEUTRE = {x:-0.5, y:-0.85, col:'#ffffff', ombre:'#12082e', force:0.55, rebond:'#a99bdc'};
const LUM_ETATS = new Set(['play', 'opening', 'pause', 'over', 'chapter', 'win']);
const lumObj = () => room && chapter && LUM_ETATS.has(state) ? lumiere() : LUM_NEUTRE;

// direction de la lumière dans le repère où l'on dessine (tête en bas, retourné, penché, en salto : elle vient du bon côté)
const LUM_V = {x:0, y:-1};
function lumLocal(m, L){
  const s = m.a * m.d - m.b * m.c < 0 ? -1 : 1, x = (m.d * L.x - m.c * L.y) * s, y = (m.a * L.y - m.b * L.x) * s, n = Math.hypot(x, y) || 1;
  LUM_V.x = x / n; LUM_V.y = y / n;
  return LUM_V;
}

// ombrage doux d'une forme ronde : une image par monde, lumière venant de la droite, tournée au moment de la poser.
// plein : sans découpe ronde ni liseré (à poser sous la découpe d'une forme quelconque)
const FORME_SPR = new Map();
toilesGardees(() => FORME_SPR.clear());
function formeSprite(L, plein){
  const key = L.col + L.ombre + (plein ? 'p' : '');
  let c = FORME_SPR.get(key);
  if(c) return c;
  const R = 96;
  c = document.createElement('canvas'); c.width = c.height = R * 2;
  const g = toileCtx(c); g.translate(R, R); g.scale(R, R);
  if(!plein){ g.beginPath(); g.arc(0, 0, 0.98, 0, TAU); g.clip(); }
  const o = g.createRadialGradient(0.42, 0, 0.3, 0.42, 0, 1.5), a = L.force < 0.6 ? 0.34 : 0.36 + 0.16 * L.force;
  o.addColorStop(0, rgba(L.ombre, 0)); o.addColorStop(0.45, rgba(L.ombre, a * 0.3)); o.addColorStop(1, rgba(L.ombre, a));
  g.fillStyle = o; g.fillRect(-1, -1, 2, 2);
  const e = g.createRadialGradient(0.72, 0, 0, 0.72, 0, 0.85), b = 0.22 + 0.16 * L.force;
  e.addColorStop(0, rgba(L.col, b)); e.addColorStop(1, rgba(L.col, 0));
  g.fillStyle = e; g.fillRect(-1, -1, 2, 2);
  if(!plein){   // liseré : croissant clair du côté de la lumière, lueur du sol de l'autre
    g.fillStyle = rgba(L.col, 0.4 + 0.25 * L.force); g.save(); g.beginPath(); g.arc(0, 0, 0.92, 0, TAU); g.clip();
    g.beginPath(); g.rect(-1, -1, 2, 2); g.arc(-0.12, 0, 0.95, 0, TAU, true); g.fill(); g.restore();
    g.strokeStyle = rgba(L.rebond, 0.3); g.lineWidth = 0.08; g.lineCap = 'round'; g.beginPath(); g.arc(0, 0, 0.86, Math.PI * 0.72, Math.PI * 1.28); g.stroke();
  }
  FORME_SPR.set(key, c);
  return c;
}
function formShade(cx, cy, rx, ry, a = 1, plein = false){
  const L = lumObj(), m = ctx.getTransform(), v = lumLocal(m, L), ga = ctx.globalAlpha;
  ctx.globalAlpha = ga * a;
  ctx.translate(cx, cy); ctx.scale(rx, ry); ctx.rotate(Math.atan2(v.y * ry, v.x * rx));
  ctx.drawImage(formeSprite(L, plein), -1, -1, 2, 2);
  ctx.setTransform(m); ctx.globalAlpha = ga;
}
// ombre de contact : une tache douce sous l'objet, un peu poussée à l'opposé de la lumière
function ombreSol(cx, y, rx, a = 0.5, ry = 3){
  const L = lumObj();
  softGlow(cx - (L.y < 0 ? L.x * rx * 0.22 : 0), y, rx, ry, L.ombre, a);
}

// objet gardé en image à la résolution de l'écran. box = [x0, y0, largeur, hauteur] autour de (x, y) ; paint dessine
// autour de (0, 0) et reçoit la lumière. fixe : calé sur les pixels de l'écran (objets qui ne bougent pas : bien nets)
const OBJ_SPR = new Map();   // finesse × monde → (clé → image) : une seule petite clé cherchée par objet et par image
let OBJ_N = 0, OBJ_L = null, OBJ_K = 0, OBJ_LOT = null;
// GROS PLAN (camZoom : la mort du Seigneur Pourpre) : la taille change à chaque image. Chaque pièce y était refaite à tous les crans, on
// montait à 288 grandes images (Firefox en garde 200 sur la carte graphique) et la fuite tombait à 80-100 img/s. Pendant le gros plan,
// un seul cran par doublement ; après, ces images-là sont rendues tout de suite (zoomRendu).
const ZOOM_LOTS = new Set();
const zoomVif = () => camZoom.z > 1.001;
function zoomRendu(){
  for(const id of ZOOM_LOTS){ const lot = OBJ_SPR.get(id); if(!lot) continue; for(const c of lot.values()){ OBJ_N--; for(const q of [c, ...(c.suite || [])]) q.width = q.height = 1; } OBJ_SPR.delete(id); }
  ZOOM_LOTS.clear(); OBJ_LOT = null; OBJ_N = Math.max(0, OBJ_N);
}
toilesGardees(() => { OBJ_SPR.clear(); ZOOM_LOTS.clear(); OBJ_LOT = null; OBJ_N = 0; });
// Aucune image posée dans le jeu ne dépasse IMG_MAX pixels de côté : au-delà de 5280, Firefox quitte la carte graphique et
// redessine tout l'écran au processeur (Grand Sommet : un mur de 2300 unités de haut, 50 img/s au lieu de 400). Au-delà : des morceaux
const IMG_MAX = 4096;
function objSpr(key, x, y, box, paint, fixe = false){
  const zv = zoomVif(), m = fixe || !PL_M || zv ? ctx.getTransform() : null, L = lumObj();   // gros plan : jamais à l'échelle exacte (elle change à chaque image)
  const k = PL_M && !zv ? PL_M.a : Math.pow(2, Math.ceil(Math.log2(Math.max(0.25, Math.hypot(m.a, m.b))) * (zv ? 1 : 4) - 0.01) / (zv ? 1 : 4));
  if(L !== OBJ_L || k !== OBJ_K || !OBJ_LOT){
    const id = L.col + L.ombre + k; OBJ_L = L; OBJ_K = k;
    OBJ_LOT = OBJ_SPR.get(id); if(!OBJ_LOT){ OBJ_SPR.set(id, OBJ_LOT = new Map()); if(zv) ZOOM_LOTS.add(id); }
  }
  let c = OBJ_LOT.get(key);
  if(!c){
    if(++OBJ_N > 320){ OBJ_N = 1; OBJ_SPR.clear(); OBJ_SPR.set(L.col + L.ombre + k, OBJ_LOT = new Map()); }
    const lot = OBJ_LOT;   // paint peut lui-même poser un autre objet gardé
    const cw = Math.max(1, Math.ceil(box[2] * k)), ch = Math.max(1, Math.ceil(box[3] * k)), keep = ctx, kp = PL_PASS, T = [];
    for(let Y = 0; Y < ch; Y += IMG_MAX) for(let X = 0; X < cw; X += IMG_MAX){
      c = document.createElement('canvas'); c.width = Math.min(IMG_MAX, cw - X); c.height = Math.min(IMG_MAX, ch - Y); c.X = X; c.Y = Y;
      ctx = toileCtx(c); ctx.setTransform(k, 0, 0, k, -box[0] * k - X, -box[1] * k - Y); ctx.lineJoin = 'round';
      try{ paint(L); } finally { ctx = keep; PL_PASS = kp; }
      T.push(c);
    }
    c = T[0]; if(T.length > 1) c.suite = T.slice(1);
    lot.set(key, c);
  }
  if(fixe && m.b === 0 && m.c === 0 && m.a === k && m.d === k){
    ctx.setTransform(1, 0, 0, 1, Math.round(m.a * (x + box[0]) + m.e), Math.round(m.d * (y + box[1]) + m.f));
    ctx.drawImage(c, 0, 0); if(c.suite) for(const s of c.suite) ctx.drawImage(s, s.X, s.Y);
    ctx.setTransform(m);
  } else { ctx.drawImage(c, x + box[0], y + box[1], c.width / k, c.height / k); if(c.suite) for(const s of c.suite) ctx.drawImage(s, x + box[0] + s.X / k, y + box[1] + s.Y / k, s.width / k, s.height / k); }
}
// dégradés, pendant une cuisson seulement (objSpr, platBake)
const gradV = (y0, y1, ...st) => { const g = ctx.createLinearGradient(0, y0, 0, y1); st.forEach((c, i) => g.addColorStop(i / (st.length - 1), c)); return g; };
const gradH2 = (x0, x1, ...st) => { const g = ctx.createLinearGradient(x0, 0, x1, 0); st.forEach((c, i) => g.addColorStop(i / (st.length - 1), c)); return g; };
// dégradé gardé d'une image à l'autre (create ne sert qu'une fois par clé)
const GRAD_GARDE = new Map();
function gradGarde(key, create){ let g = GRAD_GARDE.get(key); if(!g){ if(GRAD_GARDE.size > 200) GRAD_GARDE.clear(); GRAD_GARDE.set(key, g = create()); } return g; }

// volume d'une boîte aux coins ronds (pendant une cuisson) : face éclairée, face à l'ombre, dessous, rebond du sol
function boiteVolume(x, y, w, h, r, L, a = 1){
  ctx.save(); rr(x, y, w, h, r); ctx.clip();
  const e = Math.min(w * 0.5, 22), haut = L.y < 0;
  ctx.fillStyle = haut ? gradV(y, y + h, rgba(L.col, 0.16 * a), rgba(L.ombre, 0), rgba(L.ombre, 0.34 * a)) : gradV(y, y + h, rgba(L.ombre, 0.3 * a), rgba(L.ombre, 0.04 * a), rgba(L.col, 0.22 * a));
  ctx.fillRect(x, y, w, h);
  coteLumiere(x, y, w, h, e, L, a, 0);
  if(haut){ ctx.fillStyle = rgba(L.rebond, 0.3 * a); ctx.fillRect(x, y + h - 2, w, 1.3); }
  ctx.restore();
}
// les deux côtés d'un bloc, selon la lumière ; jn : côtés soudés à un autre bloc (1 gauche, 2 droite), laissés tels quels
function coteLumiere(x, y, w, h, e, L, a, jn){
  for(const s of [-1, 1]){
    if(jn & (s < 0 ? 1 : 2)) continue;
    const lit = clamp(L.x * s * 2, -1, 1), x0 = s < 0 ? x : x + w, x1 = x0 - s * e;
    if(lit >= 0){
      const k = (lit > 0 ? 0.5 + 0.5 * lit : 0.4) * (0.35 + 0.65 * L.force) * a;
      ctx.fillStyle = gradH2(x0, x1, rgba(L.col, 0.34 * k), rgba(L.col, 0.08 * k), rgba(L.col, 0)); ctx.fillRect(Math.min(x0, x1), y, e, h);
      ctx.fillStyle = rgba(L.col, 0.55 * k); ctx.fillRect(s < 0 ? x + 0.8 : x + w - 2.1, y, 1.3, h);
    } else {
      ctx.globalCompositeOperation = 'multiply';   // l'ombre teinte la matière au lieu de la griser
      ctx.fillStyle = gradH2(x0, x1, rgba(L.ombre, 0.5 * a * -lit), rgba(L.ombre, 0.2 * a * -lit), rgba(L.ombre, 0)); ctx.fillRect(Math.min(x0, x1), y, e, h);
      ctx.globalCompositeOperation = 'source-over';
    }
  }
}
// une pierre taillée (pendant une cuisson) : arêtes claires du côté de la lumière, sombres de l'autre
function pierre(x, y, w, h, L, q, a = 1, flip = 1){
  const up = L.y * flip < 0;
  ctx.fillStyle = q < 0.5 ? rgba(L.col, 0.16 * (0.5 - q) * 2 * a) : rgba(L.ombre, 0.24 * (q - 0.5) * 2 * a); ctx.fillRect(x, y, w, h);
  ctx.fillStyle = rgba(L.col, 0.22 * a); ctx.fillRect(x, up ? y : y + h - 1.2, w, 1.2);
  if(Math.abs(L.x) > 0.1) ctx.fillRect(L.x > 0 ? x + w - 1.1 : x, y, 1.1, h);
  ctx.fillStyle = rgba(L.ombre, 0.26 * a); ctx.fillRect(x, up ? y + h - 1.4 : y, w, 1.4);
  if(Math.abs(L.x) > 0.1) ctx.fillRect(L.x > 0 ? x : x + w - 1.1, y, 1.1, h);
}

// peint dedans() seulement à l'intérieur de forme() (qui se remplit elle-même) ; (cx, cy, R) : un cercle qui contient tout.
// Remplace « clip » avec une forme arrondie dans le canvas du jeu, à chaque image : Firefox fabrique alors un masque au processeur
// et l'envoie à la carte graphique (jusqu'à 2 ms par découpe). Ici : une petite toile, « source-atop », puis une copie.
// Ailleurs que dans le canvas du jeu (image gardée, peinte une fois) : une découpe ordinaire. Un clip RECTANGULAIRE ne coûte rien.
const FORME = {c:null, g:null, n:0, pris:false};
toilesGardees(() => { FORME.c = FORME.g = null; FORME.n = 0; });
function enForme(cx, cy, R, forme, dedans, P){   // P : la forme en Path2D (sinon, le dernier tracé de forme())
  if(ctx.canvas !== canvas || FORME.pris){ forme(); ctx.save(); if(P) ctx.clip(P); else ctx.clip(); try{ dedans(); } finally { ctx.restore(); } return; }
  const m = ctx.getTransform(), k = Math.max(Math.hypot(m.a, m.b), Math.hypot(m.c, m.d)), F = FORME;
  const n = Math.min(2048, Math.ceil(2 * R * k) + 4), X = Math.round(m.a * cx + m.c * cy + m.e - n / 2), Y = Math.round(m.b * cx + m.d * cy + m.f - n / 2);
  if(X > canvas.width || Y > canvas.height || X + n < 0 || Y + n < 0) return;
  if(!F.c){ F.c = document.createElement('canvas'); F.g = toileCtx(F.c); }
  if(F.n < n){ F.n = Math.ceil(n / 64) * 64; F.c.width = F.c.height = F.n; }
  const g = F.g, prev = ctx;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, n, n);
  g.setTransform(m.a, m.b, m.c, m.d, m.e - X, m.f - Y); g.lineCap = ctx.lineCap; g.lineJoin = ctx.lineJoin; g.lineWidth = ctx.lineWidth;
  ctx = g; F.pris = true;
  try{ forme(); g.globalCompositeOperation = 'source-atop'; dedans(); } finally { ctx = prev; F.pris = false; g.restore(); }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(F.c, 0, 0, n, n, X, Y, n, n); ctx.restore();
}

// la lave : une bande de croûte sombre et de coulées claires (512 px, se répète), posée sous la surface et qui dérive
let LAVE_BANDE = null;
toilesGardees(() => { LAVE_BANDE = null; });
const LAVE_W = 512, LAVE_H = 40, LAVE_K = 3;
function laveBande(){
  if(LAVE_BANDE) return LAVE_BANDE;
  const c = document.createElement('canvas'); c.width = LAVE_W * LAVE_K; c.height = LAVE_H * LAVE_K;
  const g = toileCtx(c); g.scale(LAVE_K, LAVE_K); g.lineCap = g.lineJoin = 'round';
  const tour = f => { for(const d of [-LAVE_W, 0, LAVE_W]){ g.save(); g.translate(d, 0); f(); g.restore(); } };
  // coulées claires, entre les plaques
  for(let i = 0; i < 22; i++){
    const x = hash(i * 7 + 1) * LAVE_W, y = 4 + hash(i * 11 + 2) * 24, l = 26 + hash(i * 13 + 3) * 40, d = (hash(i * 17) - 0.5) * 7;
    tour(() => { g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + l * 0.3, y + d, x + l * 0.7, y - d, x + l, y + d * 0.5);
      g.strokeStyle = 'rgba(255,196,84,0.28)'; g.lineWidth = 4.2; g.stroke(); g.strokeStyle = 'rgba(255,240,170,0.6)'; g.lineWidth = 1.3; g.stroke(); });
  }
  // plaques de croûte : bord du dessous incandescent, dessus mat, une fêlure
  for(let i = 0; i < 17; i++){
    const x = (i + hash(i * 5 + 9) * 0.6) * LAVE_W / 17, y = 3 + (i % 3) * 8 + hash(i * 3 + 4) * 4, rw = 9 + hash(i * 23 + 5) * 13, rh = 2.2 + hash(i * 29) * 1.8;
    const plaque = (k, dy) => { g.beginPath(); for(let j = 0; j < 9; j++){ const a = j * TAU / 9, q = 0.78 + hash(i * 31 + j) * 0.36; g.lineTo(x + Math.cos(a) * rw * q * k, y + dy + Math.sin(a) * rh * q * k); } g.closePath(); };
    tour(() => {
      plaque(1.12, 0.8); g.fillStyle = 'rgba(255,214,110,0.7)'; g.fill();
      plaque(1, 0); g.fillStyle = 'rgba(84,16,12,0.88)'; g.fill();
      plaque(0.7, -0.7); g.fillStyle = 'rgba(132,40,24,0.55)'; g.fill();
      g.beginPath(); g.moveTo(x - rw * 0.5, y); g.lineTo(x - rw * 0.1, y - 0.8); g.lineTo(x + rw * 0.4, y + 0.7); g.strokeStyle = 'rgba(255,160,60,0.75)'; g.lineWidth = 0.8; g.stroke();
    });
  }
  // la profondeur efface tout peu à peu
  g.globalCompositeOperation = 'destination-in'; const f = g.createLinearGradient(0, 0, 0, LAVE_H);
  f.addColorStop(0, 'rgba(0,0,0,1)'); f.addColorStop(0.45, 'rgba(0,0,0,0.75)'); f.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = f; g.fillRect(0, 0, LAVE_W, LAVE_H);
  return LAVE_BANDE = c;
}
// pose la bande de x0 à x1, sa ligne du haut à y (sous la vague : jamais au-dessus de la surface)
function laveCroute(x0, x1, y, v = 0.14){
  if(LITE) return;   // effets légers : la lave simple d'avant
  const c = laveBande(), off = REDUCED ? 0 : frame * v;
  for(let x = x0; x < x1 - 0.01;){
    const u = (((x + off) % LAVE_W) + LAVE_W) % LAVE_W, w = Math.min(LAVE_W - u, x1 - x);
    if(w > 0.02) ctx.drawImage(c, u * LAVE_K, 0, w * LAVE_K, LAVE_H * LAVE_K, x, y, w, LAVE_H);
    x += Math.max(w, 0.02);
  }
}
