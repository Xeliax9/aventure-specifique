// =====================================================================
//  DRAW HELPERS
// =====================================================================
function fmt(ms){
  if(ms == null) return '--:--.--';
  const cs = Math.floor(ms / 10) % 100, s = Math.floor(ms / 1000), m = Math.floor(s / 60);
  return m + ':' + String(s % 60).padStart(2,'0') + '.' + String(cs).padStart(2,'0');
}
// « 0 point », « 1 pièce », « 2 pièces » : en français, 0 et 1 restent au singulier
const nb = (n, mot) => n + ' ' + mot + (Math.abs(n) >= 2 ? 's' : '');
function rr(x, y, w, h, r){
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function star(x, y, r, rot){
  ctx.beginPath();
  for(let i = 0; i < 8; i++){
    const a = rot + i * Math.PI / 4, rad = i % 2 ? r * 0.38 : r;
    ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
  }
  ctx.closePath(); ctx.fill();
}
function txt(text, x, y, size, color, weight=600, align='center', fam=FU){
  ctx.font = `${weight} ${size}px ${fam}`;
  ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = color; ctx.fillText(text, x, y);
}
function outlined(text, x, y, size, fill, stroke=HERO.deep, lw=5, fam=FD, weight=400, align='center'){
  ctx.font = `${weight} ${size}px ${fam}`;
  ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round'; ctx.lineWidth = lw; ctx.strokeStyle = stroke;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill; ctx.fillText(text, x, y);
}
// digits drawn on a fixed grid so the timer never jitters
function monoText(str, xRight, y, adv){
  ctx.textAlign = 'center';
  let x = xRight - str.length * adv;
  for(const ch of str){ ctx.fillText(ch, x + adv / 2, y); x += ch === ':' || ch === '.' ? adv : adv; }
}
function smoothStroke(pts){
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for(let i = 1; i < pts.length - 1; i++){
    const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
    ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
  }
  const l = pts[pts.length - 1];
  ctx.lineTo(l[0], l[1]);
  ctx.stroke();
}
function heartIcon(x, y, s, fill, outline){
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.3);
  ctx.bezierCurveTo(x, y, x - s * 0.5, y - s * 0.02, x - s * 0.5, y + s * 0.3);
  ctx.bezierCurveTo(x - s * 0.5, y + s * 0.58, x - s * 0.12, y + s * 0.74, x, y + s * 0.95);
  ctx.bezierCurveTo(x + s * 0.12, y + s * 0.74, x + s * 0.5, y + s * 0.58, x + s * 0.5, y + s * 0.3);
  ctx.bezierCurveTo(x + s * 0.5, y - s * 0.02, x, y, x, y + s * 0.3);
  ctx.closePath();
  ctx.fillStyle = fill; ctx.fill();
  if(outline){ ctx.strokeStyle = outline; ctx.lineWidth = 1.2; ctx.stroke(); }
}
// v0.10.01 : la gemme est une vraie pierre taillée en volume : une table, une couronne et un pavillon à huit pans, vus d'un
// peu haut ; chaque facette prend la lumière selon son angle. a = sa rotation (le même dessin revient tous les huitièmes de tour)
const GEM_TONS = [[10, 58, 116], [22, 116, 184], [58, 178, 232], [140, 230, 255], [246, 254, 255]];
function gemTon(k){
  k = clamp(k, 0, 1) * (GEM_TONS.length - 1); const i = Math.min(GEM_TONS.length - 2, Math.floor(k)), f = k - i, A = GEM_TONS[i], B = GEM_TONS[i + 1];
  return `rgb(${A.map((v, q) => Math.round(v + (B[q] - v) * f)).join()})`;
}
function gemTaillee(x, y, s, a, trait = 0.13){
  const ti = 0.36, ct = Math.cos(ti), st = Math.sin(ti), pt = (r, h, k) => {
    const t = a + k * TAU / 8, X = Math.cos(t) * r, Z = Math.sin(t) * r;
    return [X, h * ct + Z * st, Z * ct - h * st];
  };
  const T = k => pt(0.52, -0.6, k), G = k => pt(0.94, -0.2, k + 0.5), M = k => pt(0.5, 0.36, k), C = pt(0, 0.98, 0), F = [];
  const face = (v, k) => {   // k : éclat propre à cette rangée de facettes
    const [A, B, D] = v, ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], wx = D[0] - A[0], wy = D[1] - A[1], wz = D[2] - A[2];
    let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const mx = v.reduce((q, p) => q + p[0], 0), my = v.reduce((q, p) => q + p[1], 0), mz = v.reduce((q, p) => q + p[2], 0);
    if(nx * mx + ny * my + nz * mz < 0){ nx = -nx; ny = -ny; nz = -nz; }   // vers l'extérieur
    if(nz <= 0.01) return;
    const lum = Math.max(0, nx * -0.5 + ny * -0.68 + nz * 0.54), dos = Math.max(0, nx * 0.62 + ny * 0.5 + nz * 0.2);   // la lumière qui a traversé ressort en bas à droite
    F.push([v, gemTon(k + lum * 0.72 + dos * dos * 0.55 + Math.pow(lum, 9) * 0.5)]);
  };
  for(let k = 0; k < 8; k++){
    face([G(k - 1), G(k), M(k)], 0.2); face([G(k), M(k + 1), C, M(k)], 0.06);
    face([T(k), T(k + 1), G(k)], 0.24); face([G(k - 1), G(k), T(k)], 0.1);
  }
  face([0, 1, 2, 3, 4, 5, 6, 7].map(T), 0.3);
  const trace = v => { ctx.beginPath(); v.forEach((q, i) => i ? ctx.lineTo(x + q[0] * s, y + q[1] * s) : ctx.moveTo(x + q[0] * s, y + q[1] * s)); ctx.closePath(); };
  ctx.save(); ctx.lineJoin = 'round';
  ctx.strokeStyle = '#0a2f5c'; ctx.lineWidth = s * trait * 2; for(const f of F){ trace(f[0]); ctx.stroke(); }
  ctx.lineWidth = Math.max(0.25, s * 0.035);
  for(const f of F){ trace(f[0]); ctx.fillStyle = f[1]; ctx.fill(); ctx.strokeStyle = 'rgba(232,250,255,0.42)'; ctx.stroke(); }
  // le reflet de la table, net, du côté de la lumière
  const t = [T(3), T(4), T(5), T(6)]; ctx.fillStyle = 'rgba(255,255,255,0.75)'; trace(t); ctx.fill();
  ctx.restore();
}
function gemIcon(x, y, s){ gemTaillee(x, y, s * 1.06, 0.2, s < 7 ? 0.17 : 0.13); }
function coinIcon(x, y, r, spin=1){
  const w = Math.max(1, r * Math.abs(spin));
  ctx.fillStyle = '#b07a00'; ctx.beginPath(); ctx.ellipse(x + 0.7, y + 0.4, w, r, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#ffcc33'; ctx.beginPath(); ctx.ellipse(x, y, w, r, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = '#ffe680'; ctx.beginPath(); ctx.ellipse(x, y, w * 0.58, r * 0.62, 0, 0, TAU); ctx.fill();
}

// v0.10 : le bandeau violet « XeliaX » qui entoure chaque pièce (demande de l'utilisateur). C'est un anneau de ruban : la
// pièce tourne dedans, la moitié arrière passe derrière elle, la moitié avant porte le nom et reste toujours lisible.
// Dessiné une fois par échelle dans deux petits canvas (arrière, avant), puis seulement posé.
const BAND = {rx:10.4, ry:1.5, h:5, pad:2, fill:'#6a3aa8', dark:'#45227a', edge:'#2a1250', shine:'#a678e0', ink:'#fff1cf'};
const BAND_SPR = new Map();
function coinBandPaint(g, front, nom = true){   // nom = false : petite icône, le ruban sans les lettres mais avec son reflet
  const {rx, ry, h} = BAND;
  g.beginPath();
  g.ellipse(0, -h / 2, rx, ry, 0, Math.PI, 0, front);
  g.lineTo(rx, h / 2);
  g.ellipse(0, h / 2, rx, ry, 0, 0, Math.PI, !front);
  g.closePath();
  g.lineJoin = 'round'; g.lineWidth = 1.1; g.strokeStyle = BAND.edge;
  g.fillStyle = front ? BAND.fill : BAND.dark; g.fill();
  if(front){
    g.save(); g.clip();
    g.fillStyle = BAND.dark;   // le ruban tourne : les deux bouts sont dans l'ombre
    const pli = nom ? 1.5 : 2.4;
    g.fillRect(-rx, -h, pli, h * 2.4); g.fillRect(rx - pli, -h, pli, h * 2.4);
    g.restore();
  }
  g.stroke();
  if(!front) return;
  if(!nom){ g.strokeStyle = BAND.shine; g.lineWidth = 1; g.beginPath(); g.ellipse(0, -h / 2 + 1.7, rx, ry, 0, Math.PI * 0.74, Math.PI * 0.26, true); g.stroke(); return; }   // le reflet du ruban
  // les lettres suivent la courbe du ruban, un peu plus serrées vers les bords
  g.fillStyle = BAND.ink; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = `800 5.6px ${FU}`;
  const word = 'XeliaX', wd = [...word].map(c => g.measureText(c).width), tot = wd.reduce((a, b) => a + b, 0);
  let at = -tot / 2;
  [...word].forEach((c, i) => {
    const a = (at + wd[i] / 2) / tot * 2.0; at += wd[i];
    g.save(); g.translate(Math.sin(a) * rx, Math.cos(a) * ry + 1.9); g.scale(0.62 + 0.38 * Math.cos(a), 1); g.fillText(c, 0, 0); g.restore();
  });
}
toilesGardees(() => BAND_SPR.clear());
function coinBand(x, y, front, size=1){
  const k = Math.max(0.5, Math.round(Math.abs(ctx.getTransform().a) * size * 8) / 8), key = k * 2 + (front ? 1e4 : 0);
  let c = BAND_SPR.get(key);
  const w = BAND.rx + BAND.pad, h = BAND.h / 2 + BAND.ry + BAND.pad;
  if(!c){
    if(BAND_SPR.size > 40) BAND_SPR.clear();
    c = document.createElement('canvas'); c.width = Math.ceil(w * 2 * k); c.height = Math.ceil(h * 2 * k);
    const g = toileCtx(c); g.setTransform(c.width / (w * 2), 0, 0, c.height / (h * 2), c.width / 2, c.height / 2);
    coinBandPaint(g, front); BAND_SPR.set(key, c);
  }
  ctx.drawImage(c, x - w * size, y - h * size, w * 2 * size, h * 2 * size);
}

// La pièce des textes (prix, tirelire, « +1 ») : la même que dans les niveaux, prise dans son bandeau. Une seule image par
// taille réelle, posée au pixel près ; le nom n'est écrit que si ses lettres font au moins 11,5 pixels, sinon ruban nu.
const PIECE_IC = new Map(), PIECE_IC_K = 0.05, PIECE_IC_NOM = 11.5;   // K : taille de la pièce en part de la taille du texte
toilesGardees(() => PIECE_IC.clear());
function coinTxtIcon(x, y, size){
  const m = ctx.getTransform(), a = Math.hypot(m.a, m.b), k = Math.max(0.5, Math.round(a * size * PIECE_IC_K * 32) / 32), key = k + (INTRO.fontsOk ? 'p' : '');
  if(a * size < 1) return;   // « +1 » qui vient de naître
  let c = PIECE_IC.get(key);
  if(!c){
    if(PIECE_IC.size > 40) PIECE_IC.clear();
    c = document.createElement('canvas'); c.width = Math.ceil(24 * k); c.height = Math.ceil(20 * k);
    const g = toileCtx(c), nom = 5.6 * k >= PIECE_IC_NOM, keep = ctx;
    g.setTransform(k, 0, 0, k, c.width / 2, c.height / 2);
    coinBandPaint(g, false, nom);
    ctx = g; try{ coinIcon(0, 0, 8.4); } finally { ctx = keep; }
    g.translate(0, 0.4); coinBandPaint(g, true, nom);
    PIECE_IC.set(key, c);
  }
  if(m.b === 0 && m.c === 0 && m.a > 0 && m.d > 0){
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(c, Math.round(m.a * x + m.e - c.width / 2), Math.round(m.d * y + m.f - c.height / 2));
    ctx.setTransform(m);
  } else ctx.drawImage(c, x - c.width / a / 2, y - c.height / a / 2, c.width / a, c.height / a);   // étiquette penchée
}

// ---------------------------------------------------------------- v64 : texte + icônes dessinées (plus d'emojis)
// Les emojis changent de dessin selon l'ordinateur : on écrit des jetons dans le texte et on dessine les icônes du jeu.
// Jetons : {i:coin} pièce, {i:gem} gemme, {i:lock} cadenas, {i:star} étoile dorée, {i:star0} étoile vide,
// {i:spark} petite étincelle de la couleur du texte.
const IC_SPLIT = /\{i:(\w+)\}/;
const IC_W = {coin:1.12, gem:0.86, lock:0.74, star:0.98, star0:0.98, spark:0.8};   // largeur de chaque icône, en part de la taille du texte
const icParts = text => String(text).split(IC_SPLIT);   // rangs pairs = texte, impairs = nom d'icône
const icPlain = text => icParts(text).filter((p, i) => !(i % 2)).join('').trim();   // le texte seul (pour les tests et l'accessibilité)
function drawIc(name, cx, cy, size, color){
  if(name === 'coin') coinTxtIcon(cx, cy, size);
  else if(name === 'gem') gemIcon(cx, cy - size * 0.05, size * 0.42, POWER_COLORS.gem);
  else if(name === 'lock') padlock(cx, cy + size * 0.02, size * 0.031, color);
  else if(name === 'star' || name === 'star0'){
    const r = size * 0.5, rot = -Math.PI / 2;
    if(name === 'star'){ ctx.fillStyle = '#b4841f'; star(cx, cy + 1, r, rot); ctx.fillStyle = '#ffd54a'; star(cx, cy, r, rot); }
    else { ctx.fillStyle = 'rgba(255,255,255,0.3)'; star(cx, cy, r, rot); }
  }
  else if(name === 'spark'){ ctx.fillStyle = color; star(cx, cy, size * 0.36, -Math.PI / 2); }
}
// largeur totale d'un texte à jetons (police réglée comme txt)
function txtIcW(text, size, weight=600, fam=FU){
  ctx.font = `${weight} ${size}px ${fam}`;
  let w = 0;
  icParts(text).forEach((p, i) => { w += i % 2 ? size * (IC_W[p] || 1) : ctx.measureText(p).width; });
  return w;
}
// comme txt (et outlined si stroke est donné), mais avec les icônes à leur place ; renvoie la largeur
function txtIc(text, x, y, size, color, weight=600, align='center', fam=FU, stroke=null, lw=3){
  const parts = icParts(text);
  if(parts.length === 1){
    if(stroke) outlined(text, x, y, size, color, stroke, lw, fam, weight, align); else txt(text, x, y, size, color, weight, align, fam);
    return ctx.measureText(text).width;
  }
  const w = txtIcW(text, size, weight, fam);
  let cx = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  parts.forEach((p, i) => {
    if(i % 2){ const iw = size * (IC_W[p] || 1); ctx.save(); drawIc(p, cx + iw / 2, y - size * 0.34, size, color); ctx.restore(); cx += iw; return; }
    if(!p) return;
    if(stroke) outlined(p, cx, y, size, color, stroke, lw, fam, weight, 'left'); else txt(p, cx, y, size, color, weight, 'left', fam);
    cx += ctx.measureText(p).width;
  });
  return w;
}

// =====================================================================
//  DRAW: HERO
// =====================================================================
const HB = { a:14.2, b:7.7, cy:-19.3 };   // body half-width, half-height, centre above the feet
let heroFill = HERO.body;

// v0.10.01 (perf) : le contour est calculé une fois par dessin (Path2D), pour le remplissage, la découpe, la lumière et le trait
function bodyPath(cx, cy, a, b, wob, t, N = 30){   // N : côtés du contour (plus dans le coin de XELIAX, où on le voit de près)
  const P = new Path2D();
  for(let i = 0; i <= N; i++){
    const th = (i / N) * TAU;
    const c = Math.cos(th), s = Math.sin(th);
    const px = Math.sign(c) * Math.pow(Math.abs(c), 0.78);
    const py = Math.sign(s) * Math.pow(Math.abs(s), 0.78);
    const j = 1 + wob * 0.11 * Math.cos(2 * th) + 0.018 * Math.sin(3 * th + t * 0.07);
    const X = cx + px * a * j;
    const Y = cy + py * b * (2 - j) * (s > 0 ? 0.96 : 1) - (s < 0 && c < -0.2 ? 0.6 * -s : 0);
    if(i === 0) P.moveTo(X, Y); else P.lineTo(X, Y);
  }
  P.closePath();
  return P;
}
// couleurs dont les reflets sont déjà dessinés à la main (Or, Cristal, Émeraude, Galaxie) : on n'y touche pas
const PAT_REFLETS = new Set(['or', 'cristal', 'gemme', 'cosmos']);

function limb(ax, ay, L, len, kind, thick, side=1){
  const n = 8, pts = [[ax, ay]];
  let x = ax, y = ay;
  for(let i = 1; i <= n; i++){
    const t = i / n;
    const ang = L.a + L.c * t + Math.sin(L.ph - t * 3.2) * L.amp * t;
    if(kind === 'arm'){ x += side * Math.cos(ang) * len / n; y += Math.sin(ang) * len / n; }
    else { x += Math.sin(ang) * len / n; y += Math.cos(ang) * len / n; }
    pts.push([x, y]);
  }
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = HERO.deep; ctx.lineWidth = thick + 1.8; smoothStroke(pts);
  ctx.strokeStyle = heroFill; ctx.lineWidth = thick; smoothStroke(pts);
  const p1 = pts[n - 1], p2 = pts[n];
  return {x:p2[0], y:p2[1], ang:Math.atan2(p2[1] - p1[1], p2[0] - p1[0])};
}

function drawMouth(a, by){
  const f = a.curFace;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = HERO.line; ctx.lineWidth = 1.15;
  if(f === 'open'){
    const mouthPath = () => {
      ctx.beginPath();
      ctx.moveTo(-10.2, by - 1.6);
      ctx.bezierCurveTo(-7, by + 8.4, 7, by + 8.8, 10.6, by - 0.6);
      ctx.quadraticCurveTo(0, by + 1.8, -10.2, by - 1.6);
      ctx.closePath();
    };
    enForme(0, by + 3, 12.5, () => { mouthPath(); ctx.fillStyle = HERO.mouth; ctx.fill(); }, () => { ctx.fillStyle = HERO.tongue; ctx.beginPath(); ctx.ellipse(1, by + 6.4, 4.4, 2.6, 0, 0, TAU); ctx.fill(); });
    // v54 : retracer la bouche avant le contour (sinon on cernait la langue : un rond « oh » qui dépassait sous le sourire)
    mouthPath(); ctx.stroke();
  } else if(f === 'o'){
    ctx.beginPath(); ctx.ellipse(1.5, by + 2.6, 2.4, 3, 0, 0, TAU);
    ctx.fillStyle = HERO.mouth; ctx.fill(); ctx.stroke();
  } else if(f === 'ko'){
    ctx.beginPath(); ctx.moveTo(-8, by + 2.6);
    for(let i = 1; i <= 8; i++) ctx.lineTo(-8 + i * 2, by + 2.6 + (i % 2 ? -1.1 : 1.1));
    ctx.stroke();
    ctx.fillStyle = HERO.tongue; ctx.beginPath(); ctx.ellipse(3.5, by + 5.2, 2.2, 2.8, 0.3, 0, TAU); ctx.fill(); ctx.stroke();
  } else if(f === 'hurt'){
    ctx.beginPath(); ctx.moveTo(-7, by + 2.4);
    for(let i = 1; i <= 6; i++) ctx.lineTo(-7 + i * 2.4, by + 2.4 + (i % 2 ? -1.4 : 1.4));
    ctx.stroke();
  } else if(f === 'sad'){
    ctx.beginPath(); ctx.moveTo(-7.5, by + 4.6); ctx.bezierCurveTo(-4, by + 0.6, 4, by + 0.6, 7.8, by + 4.8); ctx.stroke();
  } else {
    // the wide grin from the drawing, with its little cheek dimples
    ctx.beginPath(); ctx.moveTo(-11.2, by - 2.0); ctx.bezierCurveTo(-8, by + 7.4, 7.6, by + 7.8, 11.4, by - 0.6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-12.6, by - 3.6); ctx.quadraticCurveTo(-11.0, by - 2.4, -11.4, by - 0.4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(12.7, by - 2.4); ctx.quadraticCurveTo(11.2, by - 1.0, 11.8, by + 1.0); ctx.stroke();
  }
}

function drawEyes(a, by){
  const E = [{x:-3.6, y:by - 5.0, rx:4.2, ry:5.9}, {x:4.0, y:by - 5.6, rx:4.1, ry:6.3}];
  for(let i = 0; i < 2; i++){
    const e = E[i], p = a.eyes[i];
    let open = 1;
    const bp = a.blinkP - i * 0.15;
    if(a.blinkP > 0 && bp > 0 && bp < 1) open = 1 - Math.sin(Math.PI * bp) * 0.92;
    if(a.lid > 0.01) open = Math.min(open, 1 - a.lid * 0.93);
    if(a.curFace === 'hurt'){
      // v0.10 : les yeux serrés de douleur, « > < » (avant : deux fentes noires)
      ctx.beginPath(); ctx.ellipse(e.x, e.y + 0.4, e.rx, e.ry * 0.78, 0, 0, TAU); ctx.fillStyle = HERO.eye; ctx.fill();
      ctx.strokeStyle = HERO.line; ctx.lineWidth = 1; ctx.stroke();
      const d = i ? -1 : 1;
      ctx.beginPath(); ctx.moveTo(e.x - d * 1.9, e.y - 2.2); ctx.lineTo(e.x + d * 1.7, e.y + 0.4); ctx.lineTo(e.x - d * 1.9, e.y + 3);
      ctx.lineWidth = 1.6; ctx.lineCap = ctx.lineJoin = 'round'; ctx.stroke();
      continue;
    }
    if(a.wink && i === 1){
      // a wink: one happy closed eye
      ctx.beginPath(); ctx.ellipse(e.x, e.y, e.rx, e.ry, 0, 0, TAU); ctx.fillStyle = heroFill; ctx.fill();
      ctx.beginPath(); ctx.arc(e.x, e.y + e.ry * 0.25, e.rx * 0.75, 1.15 * Math.PI, 1.85 * Math.PI);
      ctx.strokeStyle = HERO.line; ctx.lineWidth = 1.3; ctx.lineCap = 'round'; ctx.stroke();
      continue;
    }
    if(a.lid > 0.72){
      ctx.beginPath(); ctx.ellipse(e.x, e.y, e.rx, e.ry, 0, 0, TAU);
      ctx.fillStyle = heroFill; ctx.fill(); ctx.strokeStyle = HERO.line; ctx.lineWidth = 1; ctx.stroke();
      ctx.beginPath(); ctx.arc(e.x, e.y - e.ry * 0.05, e.rx * 0.72, 0.18 * Math.PI, 0.82 * Math.PI);
      ctx.lineWidth = 1.15; ctx.lineCap = 'round'; ctx.stroke();
      continue;
    }
    if(a.curFace === 'ko'){
      // dizzy spirals instead of pupils
      ctx.save(); ctx.translate(e.x, e.y);
      ctx.beginPath(); ctx.ellipse(0, 0, e.rx, e.ry, 0, 0, TAU); ctx.fillStyle = HERO.eye; ctx.fill();
      ctx.strokeStyle = HERO.line; ctx.lineWidth = 1; ctx.stroke();
      ctx.beginPath();
      for(let k = 0; k <= 22; k++){ const an = k * 0.6 + a.t * 0.25 * (i ? -1 : 1), rr2 = k * 0.17; ctx.lineTo(Math.cos(an) * rr2 * (e.rx / 4), Math.sin(an) * rr2 * (e.ry / 4)); }
      ctx.lineWidth = 0.9; ctx.stroke();
      ctx.restore();
      continue;
    }
    ctx.save();
    ctx.translate(e.x, e.y); ctx.scale(1, open);
    ctx.beginPath(); ctx.ellipse(0, 0, e.rx, e.ry, 0, 0, TAU);
    ctx.fillStyle = HERO.eye; ctx.fill();
    ctx.lineWidth = 1 / Math.max(open, 0.35); ctx.strokeStyle = HERO.line; ctx.stroke();
    if(open > 0.3){
      const px = p.x * (e.rx - 1.9), py = p.y * (e.ry - 2.3);
      ctx.fillStyle = HERO.line;
      ctx.beginPath(); ctx.ellipse(px, py, 1.55, 1.9, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(px - 0.5, py - 0.7, 0.45, 0, TAU); ctx.fill();
    }
    ctx.restore();
    if(a.curFace === 'sad'){
      ctx.beginPath(); ctx.ellipse(e.x, e.y - e.ry * 0.3, e.rx + 0.7, e.ry * 0.72, 0, Math.PI, TAU); ctx.closePath();
      ctx.fillStyle = heroFill; ctx.fill(); ctx.strokeStyle = HERO.line; ctx.lineWidth = 1; ctx.stroke();
    }
  }
}

function drawBlaster(tip, a){
  ctx.save();
  ctx.translate(tip.x, tip.y); ctx.rotate(tip.ang);
  if(a.shootT > 5 && !REDUCED) ctx.translate(-(a.shootT - 5) * 0.4, 0);   // v0.10 : le recul
  rr(-1.5, -2.4, 7, 4.8, 1.8); ctx.fillStyle = '#ff8a3d'; ctx.fill();
  ctx.strokeStyle = '#5a2008'; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = '#5a2008'; ctx.fillRect(4.5, -1.2, 2.2, 2.4);
  if(a.gros > 0 && !REDUCED){   // v0.10.01 : le super tir : grande flamme en étoile, qui se referme
    const u = a.gros / 12;
    ctx.fillStyle = 'rgba(255,176,60,0.9)'; star(12, 0, 6 + 11 * u, 0.4 + a.gros * 0.1); ctx.fillStyle = '#fff6cf'; star(11, 0, 3 + 6 * u, -a.gros * 0.1);
  }
  if(a.shootT > 7){
    ctx.fillStyle = 'rgba(255,240,170,0.9)';
    star(10, 0, 5 + (a.shootT - 7) * 1.1, frame * 0.3);
    ctx.fillStyle = '#ffffff'; star(9, 0, 2.6 + (a.shootT - 7) * 0.7, -frame * 0.3);   // le cœur blanc de l'éclair
  }
  ctx.restore();
}

// Fantôme : dessiné opaque dans une toile gardée, puis posé transparent d'un seul bloc (sinon chaque morceau est transparent à
// part : on voit ses jambes, ses bras et ses contours à travers son corps). Le coin de XELIAX (11) fait la même chose (o.pres)
const FANTOME_A = 0.8, HERO_BLOC = {c:null, g:null};
toilesGardees(() => { HERO_BLOC.c = HERO_BLOC.g = null; });
const heroFondu = a => a.exit ? 1 - clamp((a.exit - 0.55) / 0.45, 0, 1) : 1;
function drawHeroBloc(a, x, y, sc, o){
  const m = ctx.getTransform(), S = HERO_BLOC, tourne = a.spin > 0 || o.rot || Math.abs(a.roll || 0) > 0.2, L = tourne ? 52 : 44, T = tourne ? 70 : 58, B = tourne ? 34 : 9;
  // le rectangle qu'il occupe à l'écran, dans l'orientation du moment (tête en bas, penché…)
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for(const [dx, dy] of [[-L, -T], [L, -T], [-L, B], [L, B]]){
    const px = x + dx * sc, py = y + dy * sc, X = m.a * px + m.c * py + m.e, Y = m.b * px + m.d * py + m.f;
    x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y);
  }
  x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0)); x1 = Math.min(ctx.canvas.width, Math.ceil(x1)); y1 = Math.min(ctx.canvas.height, Math.ceil(y1));
  const w = x1 - x0, h = y1 - y0;
  if(w < 1 || h < 1) return;
  if(!S.c){ S.c = document.createElement('canvas'); S.c.width = S.c.height = 160; S.g = toileCtx(S.c); }
  if(S.c.width < w || S.c.height < h){ const W2 = Math.max(S.c.width, w), H2 = Math.max(S.c.height, h); S.c.width = W2; S.c.height = H2; }   // ne fait que grandir
  const keep = ctx; ctx = S.g;
  try{
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, w, h);
    ctx.setTransform(m.a, m.b, m.c, m.d, m.e - x0, m.f - y0);
    drawHero(a, x, y, sc, {...o, bloc:true, pres:sc > 2.5});
  } finally { ctx = keep; }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = FANTOME_A * (o.alpha === undefined ? 1 : o.alpha) * heroFondu(a);
  ctx.drawImage(S.c, 0, 0, w, h, x0, y0, w, h); ctx.restore();
}
function drawHero(a, x, y, sc=1, o={}){
  if(!o.bloc && !o.pres && !o.tint && !o.flash && (o.skin || HERO.skin || {}).ghost){ drawHeroBloc(a, x, y, sc, o); return; }
  ctx.save();
  if(o.phone) PHONE_BASE = ctx.getTransform();
  ctx.translate(x, y);
  ctx.scale(sc, sc);
  // v0.10 : il entre dans la porte et s'éloigne dans la lumière (avant : il rétrécissait en tournant, jusqu'à un point)
  const gone = a.exit || 0;
  ctx.globalAlpha = o.bloc ? 1 : (o.alpha === undefined ? 1 : o.alpha) * heroFondu(a);
  const ap = a.appear < 1 ? Math.max(0.01, easeOutBack(a.appear)) : 1;
  const ex = 1 - 0.45 * easeInOutCubic(gone);
  if(gone) ctx.translate(0, -7 * gone - (REDUCED ? 0 : Math.abs(Math.sin(gone * 9)) * 3));
  const s = Math.max(0.01, ap * ex), jet = a.appear < 1 && !REDUCED ? Math.sin(Math.PI * a.appear) * 0.32 : 0;   // v0.10.01 : il jaillit, étiré, en réapparaissant
  if(a.dx || a.dy) ctx.translate(a.dx || 0, a.dy || 0);   // v0.10.01 : recul, petits bonds (heroVie, 07b) : dessin seulement
  ctx.scale(s * (1 - jet * 0.7), s * (1 + jet));
  ctx.scale((a.sx || 1) * (a.kx || 1), (a.sy || 1) * (a.ky || 1));
  ctx.rotate(a.lean);
  const by = HB.cy - a.bob + a.breath * 0.35;
  if(a.roll && !o.rot){ const pv = by * (a.piv || 0); ctx.translate(0, pv); ctx.rotate(a.roll); ctx.translate(0, -pv); }   // autour des pattes au sol, du ventre en l'air
  if(a.spin > 0){
    ctx.translate(0, by);
    ctx.rotate(easeInOutCubic(a.spin) * TAU * (a.fx >= 0 ? 1 : -1));
    ctx.translate(0, -by);
  }
  if(o.rot){
    // lying on the floor (KO): rest the turned body on the ground
    if(o.rest) ctx.translate(0, -by - Math.hypot(HB.a * Math.sin(o.rot), HB.b * Math.cos(o.rot)) * 0.92);
    ctx.translate(0, by); ctx.rotate(o.rot); ctx.translate(0, -by);
  }
  const fx = Math.abs(a.fx) < 0.6 ? 0.6 * (a.fx >= 0 ? 1 : -1) : a.fx;   // v0.10 : 0,6 au moins (à 0,2, il devenait une feuille de papier en se retournant)
  ctx.scale(fx, 1);
  // o.skin : dessiner XELIAX dans une autre couleur (aperçu de la boutique), sans changer la sienne
  const sk = o.skin || HERO.skin || {}, keep = o.skin ? [HERO.body, HERO.deep, HERO.light] : null;
  if(o.skin){ HERO.body = sk.body; HERO.deep = sk.deep; HERO.light = sk.light; }
  const plain = !o.tint && !o.flash;
  // o.tint = silhouette (tout d'une couleur, sans motif ni couleurs d'accessoire) ; o.recolor = seul le corps change
  // de couleur (piment, malade), le motif et l'accessoire de la couleur gardent les leurs
  heroFill = o.flash ? '#ffffff' : (o.tint || o.recolor || HERO.body);
  if(plain && sk.legend) drawLegendBack(sk.pat, by);   // Émeraude, Galaxie : halo (et planète quand elle passe derrière)

  limb(-6, by + 6.2, a.legs[0], 13, 'leg', 3.1);
  limb(6.2, by + 6.2, a.legs[1], 13, 'leg', 3.1);
  limb(-12.2, by + 1.4, a.arms[0], 10, 'arm', 3, -1);
  const tip = limb(12.2, by - 0.8, a.arms[1], 12.5, 'arm', 3, 1);

  const P = bodyPath(0, by, HB.a, HB.b, a.wob, a.t, o.pres || sc > 2.5 ? 84 : 30);   // de près (accueil, coin) : contour lisse, sans facettes
  enForme(0, by, Math.max(HB.a, HB.b) * 1.35 + 3, () => { ctx.fillStyle = heroFill; ctx.fill(P); }, () => {
  if(plain && sk.pat) drawSkinPattern(sk.pat, by, a.t);
  ctx.fillStyle = 'rgba(16,0,60,0.28)';
  ctx.beginPath(); ctx.ellipse(1.5, by + 7.5, HB.a + 2, 5, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  // v0.10.01 : le reflet passe du côté de la lumière ; volume doux et liseré clair sur le bord éclairé (08b), même la tête en bas
  const lum = plain && !PAT_REFLETS.has(sk.pat) ? lumLocal(ctx.getTransform(), lumObj()) : null, lx = lum ? lum.x : 0, ly = lum ? lum.y : 0;
  ctx.beginPath(); ctx.ellipse(lx > 0.15 ? 7.5 : -7.5, by - 3.4, 4, 1.7, lx > 0.15 ? 0.35 : -0.35, 0, TAU); ctx.fill();
  if(lum){
    formShade(0, by, HB.a, HB.b, sk.pat ? 0.55 : 0.85, true);
    const ga = ctx.globalAlpha; ctx.globalAlpha = ga * 0.5; ctx.translate(-lx * 1.7, -ly * 1.7);
    ctx.strokeStyle = lumObj().col; ctx.lineWidth = 1.5; ctx.stroke(P); ctx.translate(lx * 1.7, ly * 1.7); ctx.globalAlpha = ga;
  }
  }, P);
  ctx.strokeStyle = HERO.deep; ctx.lineWidth = 1.7; ctx.stroke(P);

  drawMouth(a, by);
  drawEyes(a, by);
  if(!o.flash && sk.acc) drawSkinAcc(sk.acc, by, a.t, o.tint, a.wob, o.pres);
  if(o.bandage){
    // a little plaster after the backflip
    ctx.save(); ctx.translate(7.5, by - 6.8); ctx.rotate(0.55);
    rr(-6, -2.1, 12, 4.2, 1.4); ctx.fillStyle = '#fbe7cf'; ctx.fill(); ctx.strokeStyle = '#b89a80'; ctx.lineWidth = 0.7; ctx.stroke();
    ctx.fillStyle = 'rgba(184,154,128,0.55)'; for(const dx of [-3.6, 3.6]) for(const dy of [-0.8, 0.8]){ ctx.beginPath(); ctx.arc(dx, dy, 0.35, 0, TAU); ctx.fill(); }
    ctx.fillStyle = '#ffffff'; ctx.fillRect(-1.6, -1.6, 3.2, 3.2);
    ctx.restore();
  }
  if(o.armed && !o.ficelle) drawBlaster(tip, a);
  if(o.phone) drawHandset(tip);
  if(o.ficelle){ const fp = finEatPos(o.eat || 0, tip, by); drawFicelle(fp.x, fp.y, 26, fp.rot, false, 5.5, o.ficelle === true ? false : o.ficelle); }   // o.eat : il l'approche de sa bouche (fin de la saison 1)
  ctx.restore();
  if(keep){ HERO.body = keep[0]; HERO.deep = keep[1]; HERO.light = keep[2]; }
  heroFill = HERO.body;
}

// v54 : les couleurs à acheter ont un motif sur le corps (dessiné dans le corps)...
function drawSkinPattern(pat, by, t){
  ctx.save();
  if(pat === 'pois'){
    ctx.fillStyle = 'rgba(255,250,190,0.6)';
    for(const [x, y, r] of [[-10, -2, 1.7], [-6, 4, 1.4], [9, 3, 1.6], [11, -3, 1.3], [-1, 6, 1.5], [5, 6.5, 1.2], [-12, 4, 1.2]]){ ctx.beginPath(); ctx.arc(x, by + y, r, 0, TAU); ctx.fill(); }
  } else if(pat === 'fleurs'){
    for(const [x, y] of [[-10, 2], [10, 3], [1, 6.5]]){
      ctx.fillStyle = 'rgba(250,240,255,0.75)';
      for(let k = 0; k < 5; k++){ const an = k / 5 * TAU; ctx.beginPath(); ctx.arc(x + Math.cos(an) * 1.5, by + y + Math.sin(an) * 1.5, 1.05, 0, TAU); ctx.fill(); }
      ctx.fillStyle = '#ffd54a'; ctx.beginPath(); ctx.arc(x, by + y, 0.8, 0, TAU); ctx.fill();
    }
  } else if(pat === 'rayures'){
    ctx.strokeStyle = 'rgba(255,240,235,0.6)'; ctx.lineWidth = 1.7;
    for(const y of [0.5, 4.2, 7.9]){ ctx.beginPath(); ctx.moveTo(-16, by + y); ctx.quadraticCurveTo(0, by + y + 1.2, 16, by + y); ctx.stroke(); }
  } else if(pat === 'brume'){
    ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 1.3; ctx.lineCap = 'round';
    for(const [y, ph] of [[3, 0], [6.5, 2]]){
      ctx.beginPath();
      for(let x = -15; x <= 15; x += 1.5){ const yy = by + y + Math.sin(x * 0.45 + t * 0.08 + ph) * 1.1; if(x === -15) ctx.moveTo(x, yy); else ctx.lineTo(x, yy); }
      ctx.stroke();
    }
  } else if(pat === 'ninja'){
    // le bandeau rouge, au niveau des yeux (on le voit de chaque côté)
    ctx.fillStyle = '#d0202e'; ctx.fillRect(-16, by - 6.2, 32, 3.6);
    ctx.fillStyle = 'rgba(255,140,140,0.5)'; ctx.fillRect(-16, by - 6.2, 32, 0.9);
    ctx.fillStyle = 'rgba(70,0,10,0.55)'; ctx.fillRect(-16, by - 3.3, 32, 0.7);
  } else if(pat === 'fissures'){
    const glow = 0.55 + 0.35 * Math.sin(t * 0.09);
    ctx.lineJoin = "round"; ctx.lineCap = "round";
    // un trait large et pâle (la lueur) puis un trait fin et vif
    for(const [lw, al] of [[3.6, 0.28 * glow], [1.6, 0.35 + glow * 0.65]]){
      ctx.strokeStyle = `rgba(255,150,60,${al})`; ctx.lineWidth = lw;
      for(const line of [[[-14, -1], [-10, 1], [-8, -2], [-5, 2]], [[4, 5], [7, 1.5], [10, 3.5], [14, 0]], [[-5, 8], [-2, 5], [1, 8]]]){
        ctx.beginPath(); line.forEach(([x, y], k) => k ? ctx.lineTo(x, by + y) : ctx.moveTo(x, by + y)); ctx.stroke();
      }
    }
  } else if(pat === 'or') shineGold(by);
  else if(pat === 'cristal') shineCrystal(by);
  else if(pat === 'gemme') shineEmerald(by);
  else if(pat === 'cosmos') shineGalaxy(by);
  ctx.restore();
}

// v54 : Or et Cristal scintillent. Horloge = frame + ALPHA (60 pas par seconde, lissée entre deux pas) :
// même vitesse à 60 et à 240 Hz. Rien que des formes simples avec globalAlpha ; les deux dégradés sont gardés en cache.
const shineT = () => REDUCED ? 0 : frame + ALPHA;
let shineCache = null;
function shineGrads(){
  if(shineCache) return shineCache;
  const band = ctx.createLinearGradient(-5, 0, 5, 0);
  band.addColorStop(0, 'rgba(255,246,190,0)'); band.addColorStop(0.5, 'rgba(255,252,225,0.95)'); band.addColorStop(1, 'rgba(255,246,190,0)');
  const prism = ctx.createLinearGradient(-6, 0, 6, 0);
  ['#ff6a9a', '#ffb84a', '#fff27a', '#7affa8', '#6ad8ff', '#b48aff'].forEach((c, i) => prism.addColorStop(i / 5, c));
  return shineCache = {band, prism};
}
// une étincelle à quatre branches
function glint(x, y, r){
  const q = r * 0.2;
  ctx.beginPath(); ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x + q, y - q, x + r, y); ctx.quadraticCurveTo(x + q, y + q, x, y + r);
  ctx.quadraticCurveTo(x - q, y + q, x - r, y); ctx.quadraticCurveTo(x - q, y - q, x, y - r); ctx.fill();
}
// 0 la plupart du temps, puis une bosse douce (0 → 1 → 0) pendant la part « on » de chaque période
function twinkle(T, period, on, off = 0){ const u = ((T + off) % period) / period; return u < on ? Math.sin(Math.PI * u / on) : 0; }
// Or (dans le corps) : une bande de lumière passe en biais toutes les 2,5 s, et des paillettes s'allument
function shineGold(by){
  const T = shineT(), ga = ctx.globalAlpha;
  // un reflet de métal poli, fixe, qui respire un peu
  ctx.fillStyle = '#ffe9a0'; ctx.globalAlpha = ga * (0.3 + 0.1 * Math.sin(T * 0.05));
  ctx.beginPath(); ctx.ellipse(-3, by - 3.6, 9, 2.4, -0.12, 0, TAU); ctx.fill();
  const u = (T % 150) / 42;
  if(u < 1 && !REDUCED){
    ctx.save(); ctx.translate(-26 + u * 52, by); ctx.transform(1, 0, -0.5, 1, 0, 0); ctx.scale(1.3, 1);
    ctx.fillStyle = shineGrads().band; ctx.globalAlpha = ga; ctx.fillRect(-5, -12, 10, 24);
    ctx.translate(-8, 0); ctx.scale(0.35, 1); ctx.globalAlpha = ga * 0.6; ctx.fillRect(-5, -12, 10, 24);
    ctx.restore();
  }
  ctx.fillStyle = '#fffbe0';
  for(const [x, y, p, o] of [[-10, 2, 97, 0], [9, 4.5, 113, 40], [-2, 6, 131, 80], [5, -1, 89, 25]]){
    const s = twinkle(T, p, 0.32, o);
    if(s > 0.02){ ctx.globalAlpha = ga * s; glint(x, by + y, 2.8 * s); }
  }
  ctx.globalAlpha = ga;
}
// Cristal (dans le corps) : des facettes qui brillent tour à tour, un éclat blanc aux sommets, un reflet d'arc-en-ciel
const CRYSTAL_V = [[-14, -1], [-7, -7.5], [-5, 3], [-11, 8], [2, 9], [6, 1], [14, -3], [14, 5], [8, 9]];
const CRYSTAL_F = [[0, 1, 2], [0, 2, 3], [2, 3, 4], [2, 5, 4], [5, 6, 7], [5, 7, 8], [5, 8, 4]];
const CRYSTAL_GLINT = [1, 5, 3, 6, 2, 8];
function shineCrystal(by){
  const T = shineT(), ga = ctx.globalAlpha, V = CRYSTAL_V;
  ctx.save(); ctx.translate(0, by);
  CRYSTAL_F.forEach((f, i) => {
    const c = Math.cos(T * 0.03 - i * 0.9), lit = c > 0 ? c * c * c * c * c * c : 0;
    ctx.globalAlpha = ga * (0.08 + 0.5 * lit);
    ctx.fillStyle = i % 2 ? '#9fe6ff' : '#effcff';
    ctx.beginPath(); ctx.moveTo(V[f[0]][0], V[f[0]][1]); ctx.lineTo(V[f[1]][0], V[f[1]][1]); ctx.lineTo(V[f[2]][0], V[f[2]][1]); ctx.closePath(); ctx.fill();
  });
  // les arêtes, fines et claires
  ctx.globalAlpha = ga * 0.4; ctx.strokeStyle = '#e4fbff'; ctx.lineWidth = 0.6; ctx.lineJoin = 'round';
  ctx.beginPath();
  for(const f of CRYSTAL_F){ ctx.moveTo(V[f[0]][0], V[f[0]][1]); ctx.lineTo(V[f[1]][0], V[f[1]][1]); ctx.lineTo(V[f[2]][0], V[f[2]][1]); ctx.closePath(); }
  ctx.stroke();
  // reflet prismatique : une fine bande arc-en-ciel qui glisse de temps en temps
  const u = (T % 200) / 70;
  if(u < 1 && !REDUCED){
    ctx.save(); ctx.translate(-22 + u * 44, 0); ctx.transform(1, 0, -0.6, 1, 0, 0); ctx.scale(0.55, 1);
    ctx.globalAlpha = ga * 0.38 * Math.sin(Math.PI * u); ctx.fillStyle = shineGrads().prism; ctx.fillRect(-6, -12, 12, 24);
    ctx.restore();
  }
  // un éclat blanc saute d'un sommet à l'autre
  const k = Math.floor(T / 26) % CRYSTAL_GLINT.length, s = Math.sin(Math.PI * (T % 26) / 26), [gx, gy] = V[CRYSTAL_GLINT[k]];
  ctx.globalAlpha = ga * s; ctx.fillStyle = '#ffffff'; glint(gx, gy, 3 * s);
  ctx.restore();
}
// ... et autour du corps (pas dans la silhouette) : quelques étincelles qui apparaissent çà et là puis s'éteignent
const SHINE_PRISM = ['#ff9ad0', '#fff08a', '#8af0ff'];
function shineAround(kind, by){
  if(REDUCED) return;
  const T = shineT(), ga = ctx.globalAlpha, gold = kind === 'or';
  const n = gold ? 3 : 2;
  for(let i = 0; i < n; i++){
    const P = (gold ? 74 : 58) + i * 17, o = i * 31, s = twinkle(T, P, 0.45, o);
    if(s < 0.02) continue;
    const c = Math.floor((T + o) / P) * 7 + i * 101, an = hash(c) * TAU, d = 3 + hash(c + 1) * 5;
    const x = Math.cos(an) * (HB.a + d), y = by - 2 + Math.sin(an) * (HB.b + d + 2);
    ctx.globalAlpha = ga * s;
    if(gold){ ctx.fillStyle = '#ffd84a'; glint(x, y, 3.4 * s); ctx.fillStyle = '#ffffff'; glint(x, y, 1.6 * s); }
    else { ctx.fillStyle = '#e6faff'; glint(x, y, 2.8 * s); }
  }
  // Cristal : de temps en temps, un minuscule éclat coloré (rose, jaune ou bleu)
  if(!gold){
    const P = 90, s = twinkle(T, P, 0.3, 45);
    if(s > 0.02){
      const c = Math.floor((T + 45) / P), an = hash(c * 13 + 5) * TAU;
      ctx.globalAlpha = ga * s * 0.9; ctx.fillStyle = SHINE_PRISM[c % 3];
      glint(Math.cos(an) * (HB.a + 4), by - 2 + Math.sin(an) * (HB.b + 6), 2.2 * s);
    }
  }
  ctx.globalAlpha = ga;
}
// un point du bord du corps (même calcul que bodyPath), pour y poser un accessoire
function bodyEdge(th, by, wob, t){
  const c = Math.cos(th), s = Math.sin(th);
  const j = 1 + wob * 0.11 * Math.cos(2 * th) + 0.018 * Math.sin(3 * th + t * 0.07);
  return [Math.sign(c) * Math.pow(Math.abs(c), 0.78) * HB.a * j,
    by + Math.sign(s) * Math.pow(Math.abs(s), 0.78) * HB.b * (2 - j) * (s > 0 ? 0.96 : 1) - (s < 0 && c < -0.2 ? 0.6 * -s : 0)];
}
// les flammes de Lave : deux de chaque côté, en miroir (centrées sur XELIAX quel que soit son sens), posées sur le bord
const LAVA_FLAMES = [[0.78 - Math.PI, 1, 0, -0.12], [-0.78, 1, 1.7, 0.12], [0.37 - Math.PI, 0.8, 3.1, -0.38], [-0.37, 0.8, 4.4, 0.38]];
// ... et un accessoire (en ombre si XELIAX est dessiné en silhouette)
function drawSkinAcc(acc, by, t, tint, wob = 0, pres = false){   // pres : plan rapproché (coin de XELIAX)
  if(acc === 'or' || acc === 'cristal'){ if(!tint) shineAround(acc, by); return; }
  if(acc === 'gemme' || acc === 'cosmos'){ drawLegendAcc(acc, by, t, tint, wob); return; }
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const col = c => tint || c;
  if(acc === 'noeud'){
    // le nœud du bandeau, à l'arrière, et ses deux pans qui flottent au vent
    const kx = -14.2, ky = by - 4.4;
    for(const [len, ph, dy] of [[11, 0, -1], [9, 1.3, 1.6]]){
      ctx.strokeStyle = col('#b0141f'); ctx.lineWidth = 2.1;
      ctx.beginPath(); ctx.moveTo(kx, ky);
      ctx.quadraticCurveTo(kx - len * 0.5, ky + dy + Math.sin(t * 0.18 + ph) * 2.2, kx - len, ky + dy * 2 + 2 + Math.sin(t * 0.18 + ph + 1.2) * 2.6);
      ctx.stroke();
    }
    ctx.fillStyle = col('#d0202e'); ctx.beginPath(); ctx.ellipse(kx, ky, 2.2, 1.9, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = col('#5a0610'); ctx.lineWidth = 0.7; ctx.stroke();
  } else if(acc === 'feuille'){
    ctx.strokeStyle = col('#5a3a1a'); ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(-9, by - 6.5); ctx.quadraticCurveTo(-10, by - 9.5, -11.5, by - 11); ctx.stroke();
    ctx.save(); ctx.translate(-14.5, by - 12); ctx.rotate(-0.5 + Math.sin(t * 0.05) * 0.12);
    ctx.fillStyle = col('#4cbf3a'); ctx.beginPath(); ctx.ellipse(0, 0, 4.6, 2.1, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = col('#1f5a14'); ctx.lineWidth = 0.8; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-3.6, 0); ctx.lineTo(3.6, 0); ctx.stroke();
    ctx.restore();
  } else if(acc === 'beret'){
    ctx.save(); ctx.translate(-6.5, by - 10.8); ctx.rotate(-0.28);
    ctx.fillStyle = col('#4a2a8a'); ctx.beginPath(); ctx.ellipse(0, 0, 8.6, 3.3, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = col('#1e0f40'); ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = col('#6c46c0'); ctx.beginPath(); ctx.ellipse(-2, -1.1, 4.5, 1.2, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = col('#1e0f40'); ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(0.5, -3.2); ctx.lineTo(1.2, -5.4); ctx.stroke();
    ctx.restore();
  } else if(acc === 'etoile'){
    ctx.save(); ctx.translate(-11.5, by - 7.5); ctx.rotate(-0.3 + Math.sin(t * 0.04) * 0.08);
    ctx.beginPath();
    for(let k = 0; k < 10; k++){ const an = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 2 : 4.8; ctx.lineTo(Math.cos(an) * r, Math.sin(an) * r); }
    ctx.closePath(); ctx.fillStyle = col('#ff9a4a'); ctx.fill(); ctx.strokeStyle = col('#8a3a10'); ctx.lineWidth = 0.9; ctx.stroke();
    if(!tint){ ctx.fillStyle = 'rgba(255,240,200,0.9)'; for(let k = 0; k < 5; k++){ const an = -Math.PI / 2 + k * TAU / 5; ctx.beginPath(); ctx.arc(Math.cos(an) * 2.6, Math.sin(an) * 2.6, 0.5, 0, TAU); ctx.fill(); } }
    ctx.restore();
  } else if(acc === 'follet'){
    if(pres){ ctx.translate(-15.5, by - 9); ctx.scale(0.5, 0.5); ctx.translate(15, 15 - by); }   // de près : petit, juste à côté de sa tête
    const fx = -15 + Math.sin(t * 0.04) * 2, fy = by - 15 + Math.sin(t * 0.07) * 2;
    if(pres){ const ga = ctx.globalAlpha; ctx.globalAlpha = ga * 0.6; ctx.drawImage(glowSprite('170,230,255', true), fx - 8, fy - 8, 16, 16); ctx.globalAlpha = ga; }
    else if(!tint){ const g = ctx.createRadialGradient(fx, fy, 0, fx, fy, 8); g.addColorStop(0, 'rgba(170,230,255,0.6)'); g.addColorStop(1, 'rgba(170,230,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(fx, fy, 8, 0, TAU); ctx.fill(); }
    const fl = Math.sin(t * 0.3) * 0.6;
    ctx.fillStyle = col('#bfeaff'); ctx.beginPath(); ctx.moveTo(fx, fy - 5 - fl); ctx.quadraticCurveTo(fx + 3.4, fy, fx, fy + 3); ctx.quadraticCurveTo(fx - 3.4, fy, fx, fy - 5 - fl); ctx.fill();
    if(!tint){ ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(fx, fy + 0.6, 1.3, 0, TAU); ctx.fill(); }
  } else if(acc === 'flammes'){
    for(const [th, s, ph, tilt] of LAVA_FLAMES){
      const [x, y] = bodyEdge(th, by, wob, t);
      const h = (5.4 + Math.sin(t * 0.35 + ph) * 1.1) * s;
      ctx.save(); ctx.translate(x, y + 1.3); ctx.rotate(tilt + Math.sin(t * 0.2 + ph) * 0.06);
      // base arrondie, enfoncée dans le corps : la flamme sort du bord au lieu d'être posée à côté
      ctx.fillStyle = col('#ff6a2a'); ctx.beginPath(); ctx.moveTo(-2.3 * s, 0); ctx.quadraticCurveTo(-2.1 * s, -h * 0.6, 0, -h); ctx.quadraticCurveTo(2.1 * s, -h * 0.6, 2.3 * s, 0); ctx.quadraticCurveTo(0, 1.6 * s, -2.3 * s, 0); ctx.closePath(); ctx.fill();
      if(!tint){ ctx.fillStyle = '#ffd54a'; ctx.beginPath(); ctx.moveTo(-1.1 * s, 0); ctx.quadraticCurveTo(0, -h * 0.6, 1.1 * s, 0); ctx.quadraticCurveTo(0, 0.9 * s, -1.1 * s, 0); ctx.closePath(); ctx.fill(); }
      if(!tint && lavaGlowRec){ const m = ctx.getTransform(), py = -h * 0.4; lavaGlow.push(m.c * py + m.e, m.d * py + m.f, Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)), ctx.globalAlpha); }
      ctx.restore();
    }
  }
  ctx.restore();
}

// =====================================================================
//  v54 : Émeraude et Galaxie, les deux couleurs LÉGENDAIRES (sk.legend)
//  Même horloge que l'Or et le Cristal (shineT : 60 pas par seconde, lissée → même vitesse à 60 et à 240 Hz).
//  Tout ce qui est dégradé ou plein de détails (facettes, nébuleuse, poussière d'étoiles, halos) est dessiné UNE
//  seule fois dans de petites images hors écran (legendTex), puis simplement recopié (drawImage) à chaque image.
// =====================================================================
const LEGEND_K = 12;   // 12 pixels d'image par pixel du jeu : net même en très gros dans la boutique
const legendCache = {};
toilesGardees(() => { for(const k in legendCache) delete legendCache[k]; });
function legendTex(id, w, h, draw){
  let c = legendCache[id];
  if(c) return c;
  c = document.createElement('canvas'); c.width = Math.ceil(w * LEGEND_K); c.height = Math.ceil(h * LEGEND_K);
  const g = toileCtx(c); g.scale(LEGEND_K, LEGEND_K); draw(g, w, h);
  return legendCache[id] = c;
}
const rgbaOf = (hex, a) => { const [r, g, b] = hexRGB(hex); return `rgba(${r},${g},${b},${a})`; };
// un halo rond et doux (8 × 8), à étirer où l'on veut
function legendHalo(col){
  return legendTex('halo' + col, 8, 8, g => {
    const gr = g.createRadialGradient(4, 4, 0, 4, 4, 4);
    gr.addColorStop(0, rgbaOf(col, 1)); gr.addColorStop(0.4, rgbaOf(col, 0.4)); gr.addColorStop(1, rgbaOf(col, 0));
    g.fillStyle = gr; g.fillRect(0, 0, 8, 8);
  });
}
// une bande de lumière (reflet) et une queue d'étoile filante
const legendBand = () => legendTex('band', 10, 24, g => {
  const gr = g.createLinearGradient(0, 0, 10, 0);
  gr.addColorStop(0, 'rgba(220,255,235,0)'); gr.addColorStop(0.5, 'rgba(240,255,245,0.95)'); gr.addColorStop(1, 'rgba(220,255,235,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 10, 24);
});
const legendStreak = () => legendTex('streak', 12, 2, g => {
  const gr = g.createLinearGradient(0, 0, 12, 0);
  gr.addColorStop(0, 'rgba(255,200,250,0)'); gr.addColorStop(0.7, 'rgba(255,230,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,1)');
  g.fillStyle = gr; g.beginPath(); g.moveTo(0, 1); g.lineTo(12, 0.25); g.lineTo(12, 1.75); g.closePath(); g.fill();
});

// --- Émeraude : une taille « émeraude » (octogones emboîtés), éclairée d'en haut à gauche
function emeraldFacets(){
  return legendTex('emeraude', 36, 22, g => {
    g.translate(18, 11);
    const oct = s => { const rx = 15.5 * s, ry = 9 * s, cx = rx * 0.32, cy = ry * 0.42;
      return [[-rx + cx, -ry], [rx - cx, -ry], [rx, -ry + cy], [rx, ry - cy], [rx - cx, ry], [-rx + cx, ry], [-rx, ry - cy], [-rx, -ry + cy]]; };
    const R = [oct(1.15), oct(0.8), oct(0.56), oct(0.33)];
    const poly = P => { g.beginPath(); P.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); };
    for(let r = 0; r < 3; r++) for(let i = 0; i < 8; i++){
      const A = R[r], B = R[r + 1], j = (i + 1) % 8;
      const mx = (A[i][0] + A[j][0]) / 2, my = (A[i][1] + A[j][1]) * 0.85, L = Math.hypot(mx, my) || 1;
      const lit = clamp(0.5 + 0.5 * (-0.55 * mx - 0.85 * my) / L, 0, 1);   // facette tournée vers la lumière = claire
      g.fillStyle = mixHex('#013a1c', '#6dffb0', clamp(lit * 0.82 + [0, 0.1, 0.04][r], 0, 1));
      poly([A[i], A[j], B[j], B[i]]); g.fill();
    }
    // la table (le plat du milieu) : un vert profond qui s'éclaire en haut
    const tg = g.createLinearGradient(-5, -3, 5, 3);
    tg.addColorStop(0, '#46f095'); tg.addColorStop(0.5, '#0fa452'); tg.addColorStop(1, '#055a2c');
    g.fillStyle = tg; poly(R[3]); g.fill();
    // les arêtes, fines et claires
    g.strokeStyle = 'rgba(205,255,228,0.5)'; g.lineWidth = 0.32; g.lineJoin = 'round';
    for(const P of R){ poly(P); g.stroke(); }
    g.beginPath(); for(let i = 0; i < 8; i++){ g.moveTo(R[0][i][0], R[0][i][1]); g.lineTo(R[3][i][0], R[3][i][1]); } g.stroke();
  });
}
const EMERALD_GLINT = [[-8.6, -5.9, 101, 0], [11.4, -2.4, 83, 30], [-4.3, 3.2, 127, 64], [6.4, 5.2, 109, 15], [0.5, -2.8, 139, 90]];
function shineEmerald(by){
  const T = shineT(), ga = ctx.globalAlpha;
  ctx.drawImage(emeraldFacets(), -18, by - 11, 36, 22);
  // le cœur de la pierre respire : une lueur claire au milieu
  ctx.globalAlpha = ga * (0.3 + 0.3 * Math.sin(T * 0.05));
  ctx.drawImage(legendHalo('#c8ffdc'), -9, by - 5, 18, 11);
  // un reflet glisse en biais sur les facettes (toutes les 3 s)
  const u = (T % 180) / 48;
  if(u < 1 && !REDUCED){
    ctx.save(); ctx.translate(-24 + u * 48, by); ctx.transform(1, 0, -0.6, 1, 0, 0);
    ctx.globalAlpha = ga * 0.75 * Math.sin(Math.PI * u); ctx.drawImage(legendBand(), -4, -12, 8, 24);
    ctx.restore();
  }
  // des éclats blancs s'allument aux coins des facettes
  ctx.fillStyle = '#f0fff6';
  for(const [x, y, p, o] of EMERALD_GLINT){
    const s = twinkle(T, p, 0.3, o);
    if(s > 0.02){ ctx.globalAlpha = ga * s; glint(x, by + y, 3 * s); }
  }
  ctx.globalAlpha = ga;
}

// --- Galaxie : une nébuleuse qui se répète tous les 40 px (pour dériver sans couture) + de la poussière d'étoiles
function galaxyNebula(){
  return legendTex('galaxie', 40, 22, g => {
    g.fillStyle = '#140a40'; g.fillRect(0, 0, 40, 22);
    g.globalCompositeOperation = 'lighter';
    for(const [x, y, r, col, a] of [[6, 8, 10, '#7a3cff', 0.95], [17, 14, 8, '#ff3fbf', 0.85], [27, 7, 9, '#3f7bff', 0.9], [34, 15, 8, '#c04cff', 0.8],
      [12, 4, 5, '#56e0ff', 0.6], [22, 18, 6, '#ff8ad8', 0.55], [2, 17, 6, '#4a5dff', 0.65], [31, 2, 5, '#ff6ae0', 0.5], [20, 10, 3, '#ffd0f4', 0.45]]){
      for(const dx of [-40, 0, 40]){
        const gr = g.createRadialGradient(x + dx, y, 0, x + dx, y, r);
        gr.addColorStop(0, rgbaOf(col, a)); gr.addColorStop(0.5, rgbaOf(col, a * 0.35)); gr.addColorStop(1, rgbaOf(col, 0));
        g.fillStyle = gr; g.fillRect(x + dx - r, y - r, r * 2, r * 2);
      }
    }
    g.globalCompositeOperation = 'source-over';
    let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for(let i = 0; i < 80; i++){
      const x = rnd() * 40, y = rnd() * 22, r = 0.1 + rnd() * rnd() * 0.42;
      g.fillStyle = `rgba(255,${230 + (rnd() * 25 | 0)},255,${(0.3 + rnd() * 0.65).toFixed(2)})`;
      for(const dx of [-40, 0, 40]){ g.beginPath(); g.arc(x + dx, y, r, 0, TAU); g.fill(); }
    }
  });
}
const GALAXY_STARS = [[-10, -1, 80, 0, 1.9], [8, 3, 95, 2, 2.2], [-3, 5.5, 70, 4, 1.5], [12, -2, 110, 1, 1.6], [3, -3.5, 88, 3, 1.4], [-7, 6, 101, 5, 1.3]];
function shineGalaxy(by){
  const T = shineT(), ga = ctx.globalAlpha, neb = galaxyNebula();
  const off = (T * 0.025) % 40;   // la nébuleuse dérive lentement (1,5 px par seconde)
  ctx.drawImage(neb, -20 - off, by - 11, 40, 22); ctx.drawImage(neb, 20 - off, by - 11, 40, 22);
  // des étoiles qui scintillent (fixes : la nébuleuse passe derrière)
  ctx.fillStyle = '#ffffff';
  for(const [x, y, p, o, r] of GALAXY_STARS){
    const s = 0.3 + 0.7 * Math.max(0, Math.sin(T * TAU / p + o));
    ctx.globalAlpha = ga * s; glint(x, by + y, r * (0.55 + 0.45 * s));
  }
  // de temps en temps (toutes les 4 s), une étoile filante traverse le corps
  const u = (T % 240) / 34;
  if(u < 1 && !REDUCED){
    const c = Math.floor(T / 240), y0 = -5 + hash(c * 3 + 1) * 6, sl = 0.12 + hash(c * 3 + 2) * 0.2;
    ctx.save(); ctx.translate(-17 + u * 36, by + y0 + u * 36 * sl); ctx.rotate(Math.atan(sl));
    ctx.globalAlpha = ga * Math.sin(Math.PI * u); ctx.drawImage(legendStreak(), -12, -1, 12, 2); glint(0, 0, 1.6);
    ctx.restore();
  }
  ctx.globalAlpha = ga;
}
// la petite planète à anneau qui tourne autour de XELIAX (front = la moitié devant lui)
function galaxyPlanet(by, T, front, tint){
  const an = T * 0.032, s = Math.sin(an);   // un tour en un peu plus de 3 s
  if(!tint && (s > 0) !== front) return;
  const ga = ctx.globalAlpha;
  ctx.save(); ctx.translate(0, by - 1); ctx.rotate(-0.2);
  if(!tint){
    ctx.globalAlpha = ga * 0.32; ctx.strokeStyle = '#e8d2ff'; ctx.lineWidth = 0.5;   // le chemin de l'orbite, à peine visible
    ctx.beginPath(); ctx.ellipse(0, 0, 21, 5.5, 0, front ? 0 : Math.PI, front ? Math.PI : TAU); ctx.stroke();
  }
  const k = 0.82 + 0.18 * s;   // devant = un peu plus grosse
  ctx.translate(Math.cos(an) * 21, s * 5.5); ctx.scale(k, k);
  if(!tint){ ctx.globalAlpha = ga * 0.7; ctx.drawImage(legendHalo('#ffb8f0'), -5.5, -5.5, 11, 11); }
  ctx.globalAlpha = ga; ctx.rotate(0.2);
  ctx.lineWidth = 0.75; ctx.strokeStyle = tint || '#ffd9f6';
  ctx.beginPath(); ctx.ellipse(0, 0, 4.2, 1.3, -0.35, Math.PI, TAU); ctx.stroke();       // l'anneau, derrière
  ctx.fillStyle = tint || '#6fc8ff'; ctx.beginPath(); ctx.arc(0, 0, 2.2, 0, TAU); ctx.fill();
  if(!tint){ ctx.fillStyle = '#3b55d8'; ctx.beginPath(); ctx.arc(0.6, 0.5, 1.7, -0.3, Math.PI * 0.9); ctx.fill();
    ctx.fillStyle = '#e8f8ff'; ctx.beginPath(); ctx.arc(-0.8, -0.8, 0.55, 0, TAU); ctx.fill(); }
  ctx.beginPath(); ctx.ellipse(0, 0, 4.2, 1.3, -0.35, 0, Math.PI); ctx.stroke();           // l'anneau, devant
  ctx.restore();
}
// derrière le corps : un halo qui pulse (et la planète quand elle passe derrière)
function drawLegendBack(pat, by){
  const T = shineT(), ga = ctx.globalAlpha;
  if(pat === 'gemme'){
    ctx.globalAlpha = ga * (0.42 + 0.14 * Math.sin(T * 0.05)); ctx.drawImage(legendHalo('#3dff8e'), -30, by - 24, 60, 44);
  } else {
    ctx.globalAlpha = ga * (0.45 + 0.1 * Math.sin(T * 0.04)); ctx.drawImage(legendHalo('#9a5cff'), -30, by - 24, 60, 44);
    ctx.globalAlpha = ga; galaxyPlanet(by, T, false);
  }
  ctx.globalAlpha = ga;
}
// trois cristaux d'émeraude qui poussent à l'arrière de la tête : [angle sur le bord, hauteur, demi-largeur]
const EMERALD_SHARDS = [[0.12 - Math.PI, 4.4, 1.5], [0.42 - Math.PI, 7.2, 1.9], [0.72 - Math.PI, 5, 1.5]];
function drawLegendAcc(acc, by, t, tint, wob){
  const T = shineT(), ga = ctx.globalAlpha;
  ctx.save(); ctx.lineJoin = 'round';
  if(acc === 'gemme'){
    for(const [th, h, w] of EMERALD_SHARDS){
      const [x, y] = bodyEdge(th, by, wob, t);
      ctx.save(); ctx.translate(x, y + 1.8); ctx.rotate((th + Math.PI / 2) * 0.7);
      ctx.beginPath(); ctx.moveTo(-w, 0.4); ctx.lineTo(-w, -h * 0.62); ctx.lineTo(0, -h); ctx.lineTo(w, -h * 0.62); ctx.lineTo(w, 0.4); ctx.closePath();
      ctx.fillStyle = tint || '#0c9a4c'; ctx.fill();
      if(!tint){
        ctx.fillStyle = '#5effa8'; ctx.beginPath(); ctx.moveTo(-w, 0.4); ctx.lineTo(-w, -h * 0.62); ctx.lineTo(0, -h); ctx.lineTo(0, 0.4); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#d8ffe9'; ctx.lineWidth = 0.4; ctx.beginPath(); ctx.moveTo(-w * 0.5, -0.2); ctx.lineTo(-w * 0.5, -h * 0.6); ctx.stroke();
      }
      ctx.beginPath(); ctx.moveTo(-w, 0.4); ctx.lineTo(-w, -h * 0.62); ctx.lineTo(0, -h); ctx.lineTo(w, -h * 0.62); ctx.lineTo(w, 0.4);
      ctx.strokeStyle = tint || '#01331a'; ctx.lineWidth = 0.8; ctx.stroke();
      ctx.restore();
    }
    if(!tint && !REDUCED){
      // de petits éclats verts s'échappent doucement de la pierre et montent en s'éteignant
      for(let i = 0; i < 4; i++){
        const P = 96, o = i * 24, u = ((T + o) % P) / P, c = Math.floor((T + o) / P) * 4 + i;
        const s = Math.sin(Math.PI * u), x = -13 + hash(c) * 18 + Math.sin(u * 5 + i) * 1.6, y = by - 5 - u * 15;
        ctx.globalAlpha = ga * s; ctx.fillStyle = i % 2 ? '#c4ffdc' : '#4dff98'; glint(x, y, 1 + 1.3 * s);
      }
      // et une étincelle s'allume de temps en temps au bout du grand cristal
      const s = twinkle(T, 130, 0.3, 20);
      if(s > 0.02){ const [x, y] = bodyEdge(EMERALD_SHARDS[1][0], by, wob, t); ctx.globalAlpha = ga * s; ctx.fillStyle = '#ffffff'; glint(x - 3.6, y - 5.4, 3.2 * s); }
    }
  } else {
    galaxyPlanet(by, T, true, tint);
    if(!tint && !REDUCED){
      // deux petites étoiles roses et bleues s'allument autour de lui
      for(let i = 0; i < 2; i++){
        const P = 70 + i * 23, s = twinkle(T, P, 0.5, i * 35);
        if(s < 0.02) continue;
        const c = Math.floor((T + i * 35) / P) * 5 + i * 77, an = hash(c) * TAU, d = 4 + hash(c + 1) * 5;
        ctx.globalAlpha = ga * s; ctx.fillStyle = i ? '#9fd8ff' : '#ffb3f0';
        glint(Math.cos(an) * (HB.a + d), by - 2 + Math.sin(an) * (HB.b + d + 2), 2.4 * s);
      }
    }
  }
  ctx.globalAlpha = ga;
  ctx.restore();
}
// boutique (drawLook) : derrière l'aperçu d'une couleur légendaire, une seule couronne de rayons, en aplat, qui tourne
// lentement ; au-dessus, l'étiquette « Couleur rare » (rectangle jaune, ombre dure, comme les étiquettes « Record »).
// Passe 2 : plus de halo, plus de deuxième couche de rayons, plus de reflet ni d'étincelle sur l'étiquette.
const legendRays = () => legendTex('rays', 250, 250, g => {
  g.fillStyle = PAL.mie; g.beginPath();
  for(let i = 0; i < 14; i++){ const a = i / 14 * TAU, b = a + TAU / 14 * 0.42; g.moveTo(125, 125); g.lineTo(125 + Math.cos(a) * 125, 125 + Math.sin(a) * 125); g.lineTo(125 + Math.cos(b) * 125, 125 + Math.sin(b) * 125); g.closePath(); }
  g.fill();
});
function legendShowcase(px, py){ legendRaysAt(px, py); legendTag(px, 84); }
// v0.10 : les rayons et l'étiquette séparés (la cabine d'essayage pose ses rideaux entre les deux, l'étiquette pend à sa tringle)
function legendRaysAt(px, py){
  const T = shineT(), cy = py - 70;
  ctx.save();
  ctx.translate(px, cy); if(!REDUCED) ctx.rotate(T * 0.003);
  ctx.globalAlpha *= 0.25; ctx.drawImage(legendRays(), -110, -110, 220, 220);
  ctx.restore();
}
function legendTag(px, ly){
  const lx = px - 53, lw = 106, lh = 22;
  hardShadow(lx, ly, lw, lh, 4, 3, PAL.croute);
  rr(lx, ly, lw, lh, 4); ctx.fillStyle = PAL.jaune; ctx.fill();
  txtIc('{i:spark} Couleur rare', px, ly + 15.5, 12.5, PAL.encre, 700);   // v64 : libellé sobre, étoiles dessinées
}
// dans la grille des couleurs : un anneau doré, et l'éclat fixe du jeu au coin (passe 2 : plus d'étincelle qui tourne)
function legendSwatch(sx, sy, j){
  ctx.save();
  ctx.strokeStyle = PAL.jaune; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(sx, sy, 18.4, 0, TAU); ctx.stroke();
  newSparkle(sx + 15, sy - 15, 0.6);
  ctx.restore();
}

// v54 : dans les salles sombres, une petite lueur douce autour des flammes de Lave, dessinée PAR-DESSUS l'obscurité.
// drawPlayer note où sont les flammes (en pixels de l'écran) ; à appeler juste après drawLighting.
const lavaGlow = [];
let lavaGlowRec = false;
function drawSkinGlowOver(){
  if(!lavaGlow.length) return;
  const th = theme();
  if(th.dark && state !== 'title'){
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'lighter';
    const fl = 0.85 + 0.15 * Math.sin(frame * 0.21);
    for(let i = 0; i < lavaGlow.length; i += 4){
      const x = lavaGlow[i], y = lavaGlow[i + 1], r = 7 * lavaGlow[i + 2];
      ctx.globalAlpha = 0.32 * fl * lavaGlow[i + 3];
      ctx.drawImage(glowSprite('255,120,42', true), x - r, y - r, r * 2, r * 2);
    }
    ctx.restore();
  }
  lavaGlow.length = 0;
}

// le combiné rouge au bout de son tentacule : le même dessin que sur le plateau du coin (11b), les coupelles vers sa tête.
// PHONE_FIL = le bas du combiné, d'où part le fil, dans le repère de celui qui a appelé drawHero (vrai aussi dans une toile à part)
let PHONE_BASE = null, PHONE_FIL = null;
function drawHandset(tip){
  ctx.save(); ctx.translate(tip.x + 1.4, tip.y + 0.5); ctx.rotate(-1.15); ctx.scale(0.76, -0.76); ctx.translate(0, 4.6);
  const p = new DOMPoint(-15.4, -1.4).matrixTransform(PHONE_BASE.inverse().multiply(ctx.getTransform()));
  PHONE_FIL = {x:p.x, y:p.y};
  obAliment('combine');
  ctx.restore();
}

function drawPlayer(){
  drawDustBack();   // la poussière du sol, derrière lui (07b_animations.js)
  if(player.dead || state === 'title') return;
  const x = ix(player) + player.w/2, y = iy(player) + player.h;
  if(player.onGround && exitT === 0) drawGroundShadow(x, y); else drawAirShadow(x);
  drawHeroTrail(x, iy(player) + player.h / 2 + 2);
  drawDashTrail();   // 07b_animations.js
  ctx.save();
  const gv = anim.gv === undefined ? 1 : anim.gv;
  if(gv < 0.999){
    // tête en bas : XELIAX fait une culbute autour de son milieu quand la gravité change (avant : il s'aplatissait comme une
    // feuille). Demi-tour complet + miroir = exactement l'image renversée ; le miroir bascule au milieu, quand il est de côté.
    const mid = iy(player) + player.h / 2;
    ctx.translate(x, mid);
    if(REDUCED) ctx.scale(1, gv < 0 ? -1 : 1);
    else { ctx.rotate((1 - gv) / 2 * Math.PI * player.facing); ctx.scale(Math.sign(gv || 1) * Math.max(0.6, Math.abs(gv)), 1); }
    ctx.translate(-x, -mid);
  }
  lavaGlow.length = 0; lavaGlowRec = true;   // les flammes de Lave notent où elles sont (pour drawSkinGlowOver)
  drawPlayerBody(x, y);
  lavaGlowRec = false;
  ctx.restore();
}
// v62 : ombre de contact en l'air — posée sur la surface sous XELIAX (au plafond tête en bas), elle rétrécit et
// s'estompe avec la hauteur : on voit où il va retomber. Jamais sur des piques, de la lave ou le sol brûlant.
const SHADOW_MAX = 200;
function drawAirShadow(x){
  if(player.onGround || exitT > 0 || player.held || finaleT > 0) return;   // au sol : l'ombre de drawPlayerBody
  const G = gdir, top = iy(player), bot = top + player.h;
  let best = null, sy = G > 0 ? 1e9 : -1e9;
  for(const p of platforms){
    if(p.gone) continue;
    const px = ix(p);
    if(x < px + 2 || x > px + p.w - 2) continue;
    const py = iy(p);
    if(G > 0){ if(py >= bot - 1 && py < sy){ sy = py; best = p; } }
    else { const pb = py + p.h; if(pb <= top + 1 && pb > sy){ sy = pb; best = p; } }
  }
  if(!best) return;
  const d = G > 0 ? sy - bot : top - sy;
  if(d > SHADOW_MAX) return;
  // la surface est couverte de piques ou de lave : pas d'ombre (on ne doit jamais croire qu'on peut s'y poser)
  for(const s of spikes){
    if(s.side || s.pending || x < s.x - 4 || x > s.x + s.w + 4) continue;
    if(G > 0 ? s.y >= bot - 10 && s.y <= sy + 4 : s.y >= sy - 4 && s.y <= top + 10) return;
  }
  if(room.lava && G > 0 && lavaY <= sy + 2) return;
  const hf = room.hotFloor;
  if(hf && boss && boss.alive && sy >= hf.y - 1 && x > hf.x0 && x < hf.x1) return;
  const k = 1 - d / SHADOW_MAX, bx = ix(best);
  // v0.10.01 : ombre douce, à la couleur du monde, poussée à l'opposé de la lumière (08e_lumiere.js) ; plus il est haut,
  // plus elle est petite et pâle ; à peine étirée (elle montre où il va retomber) ; coupée au bord de la plateforme (pas d'ombre qui déborde dans le vide)
  ombrePortee(x, sy, 13 * (0.45 + 0.55 * k), 0.62 * (0.35 + 0.65 * k) * Math.min(1, (SHADOW_MAX - d) / 40), 0.3, bx, bx + best.w, G);
}
// au sol : la même ombre, sous ses pieds, coupée au bord de ce qui le porte
function drawGroundShadow(x, y){
  const G = gdir, foot = G > 0 ? y : iy(player);
  let x0 = 1e9, x1 = -1e9;
  for(const p of platforms){
    if(p.gone) continue;
    const px = ix(p), py = iy(p);
    if(Math.abs((G > 0 ? py : py + p.h) - foot) < 3 && px < x + 14 && px + p.w > x - 14){ x0 = Math.min(x0, px); x1 = Math.max(x1, px + p.w); }
  }
  if(x1 > x0) ombrePortee(x, foot, 14, 0.62, 1, x0, x1, G);
}
// v54 : Émeraude et Galaxie laissent une fine traînée derrière XELIAX quand il bouge
const heroTrail = [];
let heroTrailF = -1;
function drawHeroTrail(x, y){
  const sk = HERO.skin;
  if(!sk || !sk.trail || REDUCED){ heroTrail.length = 0; return; }
  if(frame !== heroTrailF){
    if(heroTrailF >= 0 && frame - heroTrailF > 2) heroTrail.length = 0;   // salle changée, pause… : on repart à zéro
    heroTrailF = frame;
    const l = heroTrail[heroTrail.length - 1];
    if(l && Math.hypot(l.x - x, l.y - y) > 80) heroTrail.length = 0;       // téléportation : pas de long trait
    heroTrail.push({x, y});
    if(heroTrail.length > 14) heroTrail.shift();
    // légendaires : quand XELIAX court, il sème quelques éclats d'émeraude ou de petites étoiles (une fois par pas, avec parcimonie)
    const m = heroTrail[heroTrail.length - 2];
    if(sk.legend && m && Math.abs(x - m.x) + Math.abs(y - m.y) > 1.5 && frame % (sk.stars ? 5 : 8) === 0 && particles.length < 300){
      const gal = !!sk.stars, c = gal ? ['#ffffff', '#ffb3f0', '#9fd8ff'][frame % 3] : (frame & 8 ? '#c4ffdc' : '#4dff98');
      particles.push({x:x + (Math.random() - 0.5) * 12, y:y + (Math.random() - 0.5) * 8, vx:(Math.random() - 0.5) * 0.4, vy:gal ? (Math.random() - 0.5) * 0.3 : -0.5 - Math.random() * 0.4,
        life:gal ? 44 : 34, max:gal ? 44 : 34, color:c, grav:gal ? 0 : -0.004, size:gal ? 2.2 : 2.6, type:'star', rot:Math.random() * TAU, vr:0.08, drag:0.96});
    }
  }
  const n = heroTrail.length;
  if(n < 3) return;
  const h0 = heroTrail[0], hn = heroTrail[n - 1];
  if(Math.hypot(hn.x - h0.x, hn.y - h0.y) < 6) return;                    // immobile : pas de traînée
  ctx.save();
  ctx.lineCap = 'round';
  // une seule couleur, la transparence avec globalAlpha (pas de nouvelle chaîne rgba à chaque segment)
  const ga = ctx.globalAlpha;
  ctx.strokeStyle = sk.trailRGB || (sk.trailRGB = `rgb(${sk.trail})`);
  for(let i = 1; i < n; i++){
    const k = i / n, a = heroTrail[i - 1], b = heroTrail[i];
    ctx.globalAlpha = ga * 0.8 * k; ctx.lineWidth = 1 + k * 2.4;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  if(sk.stars){
    ctx.fillStyle = '#fff0ff';
    for(let i = 1; i < n - 2; i += 3){
      const p = heroTrail[i], tw = 0.5 + 0.5 * Math.sin(frame * 0.3 + i);
      ctx.globalAlpha = ga * (0.35 + 0.5 * tw * i / n);
      star(p.x + Math.sin(i * 2.1) * 4, p.y + Math.cos(i * 1.7) * 4, 1.6 + tw * 1.4, frame * 0.05 + i);
    }
  }
  ctx.restore();
}
function drawPlayerBody(x, y){
  let alpha = 1;   // v0.10 : éclairs blancs pendant le tiers de seconde du choc seulement, puis clignotement doux (avant : blanc et bleu en alternance sur 40 images)
  if(player.invuln > 0 && player.hurtT <= 22 && finaleT === 0) alpha = 0.55 + 0.45 * Math.abs(Math.cos(player.invuln * 0.22));
  const flash = player.hurtT > 22 && Math.floor(player.hurtT / 3) % 2 === 0;
  const knocked = idle.phase === 'ko' || idle.phase === 'up';
  drawHero(anim, x, y + 0.5, 1, {alpha, flash, armed:canShoot && !knocked && !(finaleT > 0 && steal), ficelle:finaleT > 0 && !(steal && steal.got) ? (key && key.gold ? key.gold : true) : false, eat:finaleT > 0 && steal ? steal.eat || 0 : 0,
    rot:idle.rot, rest:idle.phase === 'ko' && player.onGround, bandage:idle.bandage > 0 || idle.phase === 'up'});
}

