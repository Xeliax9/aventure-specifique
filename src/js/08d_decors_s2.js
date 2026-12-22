// =====================================================================
//  DÉCORS DE LA SAISON 2 (v0.10) : ciel renversé, gorges, glacier, nid de la pie
// =====================================================================
// Chaque plan lointain est peint UNE fois (à l'entrée dans le monde, écran encore noir) dans une bande de 960 unités qui
// se répète, puis posé avec un ou deux drawImage : pas de tracé, pas de dégradé créé pendant le jeu. Ce qui bouge (ciel,
// nuages, aurore) est une bande qui glisse ; la petite vie (moulin, trésors au bout d'un fil, oiseaux) tient en quelques
// traits. Règles : aucun contour sombre, contraste plus faible que les plateformes, rien de pointu comme un pique, et
// rien d'horizontal et net comme un sol, même la tête en bas. Animations réduites : tout est immobile (t = 0).
// Branchements : drawBackground / drawAmbient (08), makeAmbient / updateAmbient (06).
const S2_BG = {sky:s2Sky, canyon:s2Canyon, ice:s2Ice, nest:s2Nest};
const S2_W = 960, S2_K = 2;                 // largeur d'une bande, pixels par unité (le lointain reste un peu doux)
const S2D = {world:null, spr:new Map(), g:1, m:null, cv:null, cg:null, room:null, t:-1, cx:0, cy:0, by:0, age:0};

// ---- outils
// Le fond est composé dans une petite toile (2 pixels par unité au plus, la finesse des bandes : rien à gagner au-delà),
// puis posé d'un seul coup : sur un grand écran, chaque plan coûte ainsi 2 à 4 fois moins de pixels. Même image et même
// caméra (écran à plus de 60 Hz, XELIAX arrêté) : la toile est reposée telle quelle.
const S2_PAD = 8;                           // marge : les secousses de l'écran ne montrent pas de bord
function s2Background(deco, cx, cy, by){
  if(S2D.world !== deco){ S2D.world = deco; S2D.spr.clear(); }   // un seul monde gardé en mémoire
  smallBack(S2_K, cx, cy, by, t => {
    skyFill(theme().sky, theme().sky);   // v0.10.01 (petits PC) : le même dégradé, en bande d'un pixel étirée (13e) : 1 à 4 ms de moins sans carte graphique
    S2_BG[deco](cx, cy, by, t);
  });
}
// paint(t) dessine tout le fond ; kMax = pixels par unité au plus (aussi utilisé par la saison 1 : 08c)
function smallBack(kMax, cx, cy, by, paint){
  // v0.10.01 (petits PC) : effets légers (LITE) : recomposée une image sur deux au plus (la précédente est reposée telle
  // quelle entre-temps) ; caméra immobile : une sur quatre (les nuages n'avancent que d'une fraction de pixel par image).
  // La toile a alors EXACTEMENT la finesse du canvas et se pose pixel pour pixel (une simple copie : 0,07 ms) ; avant, elle
  // était deux fois plus petite et l'agrandir avec lissage coûtait 1,1 ms par image, plus que tout ce qu'elle épargnait
  const lite = LITE && !CANVAS_UI, m = ctx.getTransform(), sc = Math.hypot(m.a, m.b) || 1, k = Math.min(kMax, sc);
  const net = k === sc && m.b === 0 && m.c === 0, pad = net ? Math.ceil(S2_PAD * k) : S2_PAD * k, w = Math.ceil(W * k + 2 * pad), h = Math.ceil(H * k + 2 * pad);
  if(!S2D.cv){ S2D.cv = document.createElement('canvas'); S2D.cg = S2D.cv.getContext('2d', {alpha:false}); }
  const t = REDUCED ? 0 : frame;
  if(S2D.cv.width !== w || S2D.cv.height !== h){ S2D.cv.width = w; S2D.cv.height = h; S2D.room = null; }
  const moved = S2D.cx !== cx || S2D.cy !== cy || S2D.by !== by;
  const skip = lite && S2D.room === room && ++S2D.age < (moved ? 2 : 4);
  if(!skip && (S2D.room !== room || S2D.t !== t || S2D.cx !== cx || S2D.cy !== cy || S2D.by !== by)){
    const prev = ctx; ctx = S2D.cg;
    try{
      ctx.setTransform(k, 0, 0, k, pad, pad); S2D.m = ctx.getTransform();
      ctx.globalAlpha = 1; ctx.imageSmoothingEnabled = !lite; paint(t);
    } finally { ctx = prev; }
    S2D.room = room; S2D.t = t; S2D.cx = cx; S2D.cy = cy; S2D.by = by; S2D.age = 0;
  }
  if(net){ ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(S2D.cv, Math.round(m.e) - pad, Math.round(m.f) - pad); ctx.setTransform(m); }
  else ctx.drawImage(S2D.cv, -pad / k, -pad / k, w / k, h / k);
}
// une image gardée : w × h unités, peinte par paint(g) à k pixels par unité
function s2Sprite(key, w, h, paint, k = S2_K){
  // v0.10.01 (petits PC) : effets légers : l'image est faite à la finesse de la petite toile du fond. Réduire une bande
  // de 1920 pixels à chaque image coûtait plus d'une milliseconde par plan sans carte graphique.
  if(LITE && !CANVAS_UI && S2D.m && S2D.m.a < k){ k = Math.round(S2D.m.a * 100) / 100; key += '@' + k; if(S2D.spr.size > 80) S2D.spr.clear(); }
  let c = S2D.spr.get(key);
  if(c) return c;
  c = document.createElement('canvas'); c.width = Math.ceil(w * k); c.height = Math.ceil(h * k);
  const g = c.getContext('2d'); g.scale(k, k);
  paint(g);
  c.uw = w; c.uh = h; c.k = k;
  S2D.spr.set(key, c);
  return c;
}
// pose une bande qui se répète : off = décalage de parallaxe, y = haut de la bande. Le raccord tombe pile sur un pixel
// de l'écran (pas de trait clair entre les deux morceaux).
function s2Strip(c, off, y, a = 1){
  if(y >= H + 8 || y + c.uh <= -8 || a <= 0.003) return;
  const m = S2D.m, k = m.a, p = (((off - 8) % S2_W) + S2_W) % S2_W, cut = Math.min(W + 8, S2_W - p - 8);
  const X0 = Math.round(m.e - 8 * k), Xc = Math.round(m.e + cut * k), X1 = Math.round(m.e + (W + 8) * k);
  const Y0 = m.f + y * k, Y1 = m.f + (y + c.uh) * k;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = a;
  const near = LITE && !CANVAS_UI;   // v0.10.01 (petits PC) : effets légers : copie sans lissage (l'image est déjà à la bonne finesse : s2Sprite)
  if(near) ctx.imageSmoothingEnabled = false;
  if(Xc > X0) ctx.drawImage(c, p * c.k, 0, (cut + 8) * c.k, c.height, X0, Y0, Xc - X0, Y1 - Y0);
  if(X1 > Xc) ctx.drawImage(c, 0, 0, (W + 8 - cut) * c.k, c.height, Xc, Y0, X1 - Xc, Y1 - Y0);
  if(near) ctx.imageSmoothingEnabled = true;
  ctx.globalAlpha = 1; ctx.setTransform(m);
}
// un élément peint dans une bande : répété à gauche et à droite pour que la bande se raccorde
function s2Wrap(g, fn){ for(const d of [-S2_W, 0, S2_W]){ g.save(); g.translate(d, 0); fn(); g.restore(); } }
// ondulation qui se raccorde au bout de 960 unités (−1 … 1)
const s2Wave = (x, s, a = 3, b = 7, c = 13) => { const t = x / S2_W * TAU; return Math.sin(t * a + s) * 0.55 + Math.sin(t * b + s * 2.3) * 0.3 + Math.sin(t * c + s * 4.1) * 0.15; };
function s2Grad(g, y0, y1, stops){ const q = g.createLinearGradient(0, y0, 0, y1); for(const [t, c] of stops) q.addColorStop(t, c); return q; }
// efface peu à peu la bande entre y0 (intact) et y1 (transparent) : le pied des reliefs se perd dans la brume
function s2Fade(g, y0, y1, w = S2_W){
  g.save(); g.globalCompositeOperation = 'destination-out';
  g.fillStyle = s2Grad(g, y0, y1, [[0, 'rgba(0,0,0,0)'], [1, '#000']]); g.fillRect(0, Math.min(y0, y1), w, Math.abs(y1 - y0));
  g.restore();
}
function s2Dot(g, x, y, r){ g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); }
// un banc de nuages ronds (haut éclairé, bas plein), de la ligne y0 jusqu'en bas
function s2Bank(g, y0, bottom, amp, r0, r1, seed, fill, light){
  const L = [], all = [];
  for(let x = 0, i = 0; x < S2_W - 8; i++){ const r = r0 + hash(i * 13 + seed) * (r1 - r0); L.push([x, y0 + s2Wave(x, seed) * amp + hash(i * 7 + seed) * 8, r]); x += r * 0.8; }
  for(const d of [-S2_W, 0, S2_W]) for(const [x, y, r] of L) if(x + d > -80 && x + d < S2_W + 80) all.push([x + d, y, r]);
  g.fillStyle = fill; g.beginPath();
  for(const [x, y, r] of all){ s2Dot(g, x, y, r); g.rect(x - r * 0.9, y, r * 1.8, bottom - y); }
  g.fill();
  // la lumière sur le dessus de chaque bosse
  g.fillStyle = light; g.beginPath();
  for(const [x, y, r] of all) s2Dot(g, x - r * 0.16, y - r * 0.2, r * 0.66);
  g.fill();
}
// un vol d'oiseaux au loin (la tête en bas quand la gravité est inversée), en un seul tracé
function s2Birds(cx, by, t, n, y0, col, flip){
  const span = W + 500, hx = (((t * 0.35 + 330 - cx * 0.12) % span) + span) % span - 120, u = flip ? 2 : -2;
  ctx.strokeStyle = col; ctx.lineWidth = 1.3; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath();
  for(let i = 0; i < n; i++){
    const x = hx - Math.ceil(i / 2) * 15 - hash(i) * 5, y = y0 + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 7 + by * 0.2 + Math.sin(t * 0.02 + i) * 3;
    const w = (flip ? -1 : 1) * (Math.sin(t * 0.16 + i * 1.7) * 2.6 - 1);
    ctx.moveTo(x - 6, y + w); ctx.quadraticCurveTo(x - 2.5, y + u, x, y); ctx.quadraticCurveTo(x + 2.5, y + u, x + 6, y + w);
  }
  ctx.stroke();
}

// =====================================================================
//  MONDE 1 — LE CIEL RENVERSÉ : deux mers de nuages, une en bas, une au plafond, et des îles des deux côtés
// =====================================================================
const S2_ISLE_NEAR = {rock:'#c39ce4', rock2:'#b28ade', fade:'rgba(190,150,232,0.15)', face:'rgba(255,232,255,0.22)', grass:'#f3dcff', light:'#fdf2ff', leaf:'#d9a2e8', leaf2:'#eec2f2', house:'#f9e8fb', roof:'#e59fd2', win:'#b98ad8'};
const S2_ISLE_FAR = {rock:'#d6b0f0', rock2:'#cfa6ee', fade:'rgba(220,180,246,0.05)', face:'rgba(255,240,255,0.16)', grass:'#eed4fd', light:'#f6e4ff', leaf:'#dcb2f0', leaf2:'#e8c6f6', house:'#f2dcfa', roof:'#e0b0e8', win:'#cba0e6'};
function s2PaintIsland(g, v, P){
  // île de 150 × 130, l'herbe à y = 52
  if(v === 2){   // une cascade qui s'évapore avant d'arriver en bas
    g.fillStyle = s2Grad(g, 52, 126, [[0, 'rgba(255,255,255,0.8)'], [1, 'rgba(255,255,255,0)']]);
    g.beginPath(); g.moveTo(112, 52); g.quadraticCurveTo(124, 52, 124, 64); g.lineTo(127, 126); g.lineTo(115, 126); g.lineTo(116, 66); g.quadraticCurveTo(116, 58, 108, 57); g.closePath(); g.fill();
  }
  g.fillStyle = s2Grad(g, 48, 122, [[0, P.rock], [0.55, P.rock2], [1, P.fade]]); g.beginPath(); g.moveTo(18, 53);
  g.bezierCurveTo(24, 70, 36, 70, 42, 82); g.bezierCurveTo(48, 92, 50, 88, 56, 98); g.bezierCurveTo(62, 112, 68, 120, 74, 121);
  g.bezierCurveTo(80, 118, 80, 102, 88, 94); g.bezierCurveTo(96, 88, 98, 78, 108, 74); g.bezierCurveTo(118, 70, 126, 64, 132, 53); g.closePath(); g.fill();
  // deux pans éclairés
  g.fillStyle = P.face; g.beginPath(); g.moveTo(30, 58); g.lineTo(62, 58); g.lineTo(66, 84); g.lineTo(70, 108); g.lineTo(54, 88); g.lineTo(44, 74); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(88, 58); g.lineTo(110, 58); g.lineTo(98, 74); g.lineTo(86, 84); g.closePath(); g.fill();
  // herbe : dessus bombé, bord qui déborde en festons
  g.fillStyle = P.grass; g.beginPath(); g.moveTo(14, 54); g.quadraticCurveTo(34, 43, 75, 42); g.quadraticCurveTo(116, 43, 136, 54);
  for(let i = 0; i < 9; i++){ const x = 136 - i * 13.6; g.quadraticCurveTo(x - 6.8, 62 + hash(i + v * 9) * 7, x - 13.6, 55); }
  g.closePath(); g.fill();
  g.fillStyle = P.light; g.beginPath(); g.ellipse(70, 46.5, 44, 3, 0, 0, TAU); g.fill();
  const tree = (x, y, s) => {
    g.fillStyle = P.rock2; g.fillRect(x - 1.5 * s, y - 14 * s, 3 * s, 15 * s);
    g.fillStyle = P.leaf; g.beginPath(); s2Dot(g, x, y - 21 * s, 9 * s); s2Dot(g, x - 6.5 * s, y - 14 * s, 6.5 * s); s2Dot(g, x + 6.5 * s, y - 14 * s, 6.5 * s); g.fill();
    g.fillStyle = P.leaf2; g.beginPath(); s2Dot(g, x - 2.5 * s, y - 24 * s, 5 * s); s2Dot(g, x - 8 * s, y - 16 * s, 3.2 * s); g.fill();
  };
  if(v === 0){   // la petite boulangerie, sa cheminée
    g.fillStyle = P.house; g.fillRect(62, 28, 26, 17); g.fillRect(80, 16, 5, 12);
    g.fillStyle = P.roof; g.beginPath(); g.moveTo(57, 30); g.quadraticCurveTo(60, 17, 75, 15); g.quadraticCurveTo(90, 17, 93, 30); g.closePath(); g.fill();
    g.fillStyle = P.win; g.fillRect(67, 33, 5, 6); g.beginPath(); g.arc(80, 37, 3.4, Math.PI, 0); g.lineTo(83.4, 45); g.lineTo(76.6, 45); g.fill();
    tree(40, 49, 0.9); tree(108, 49, 0.7);
  } else if(v === 1){   // le moulin (ses ailes tournent : s2Isles)
    g.fillStyle = P.house; g.beginPath(); g.moveTo(64, 45); g.lineTo(67, 14); g.lineTo(81, 14); g.lineTo(84, 45); g.closePath(); g.fill();
    g.fillStyle = P.roof; g.beginPath(); g.arc(74, 14, 8.5, Math.PI, 0); g.closePath(); g.fill();
    g.fillStyle = P.win; g.fillRect(71.5, 32, 5, 13);
    tree(104, 49, 0.85); tree(36, 51, 0.65);
  } else { tree(50, 47, 1.15); tree(72, 45, 0.75); tree(92, 48, 0.95); }
}
function s2Isles(cx, by, t, f, step, base, sc, P, id, seed){
  const off = cx * f, first = Math.floor(off / step) - 1;
  for(let k = first; k * step - off < W + 20; k++){
    const flip = hash(k * 5 + seed) < 0.5, s = sc * (0.85 + hash(k * 3 + seed) * 0.3), v = ((k + seed) % 3 + 3) % 3;
    const x = k * step - off + hash(k * 7 + seed) * step * 0.4;
    const y = base + (flip ? -62 : 20) + hash(k * 11 + seed) * 60 + by * f * 1.4 + Math.sin(t * 0.012 + k) * 4;
    if(x > W || x + 150 * s < 0) continue;
    const c = s2Sprite(`isle${id}${v}`, 150, 130, g => s2PaintIsland(g, v, P), id === 'n' ? 3 : S2_K);
    ctx.save(); ctx.translate(x, y); ctx.scale(s, flip ? -s : s);
    ctx.drawImage(c, 0, -65, 150, 130);
    if(v === 1){   // les ailes du moulin
      ctx.translate(74, -49); ctx.rotate(t * 0.008 + k); ctx.strokeStyle = P.light; ctx.lineWidth = 3.2; ctx.lineCap = 'butt';
      ctx.beginPath(); for(let i = 0; i < 4; i++){ const a = i * TAU / 4, c1 = Math.cos(a), s1 = Math.sin(a); ctx.moveTo(c1 * 3, s1 * 3); ctx.lineTo(c1 * 17, s1 * 17); } ctx.stroke();
    }
    ctx.restore();
  }
}
// trois petits nuages ronds, au ventre fondu
const S2_PUFFS = [[[30, 38, 14], [50, 28, 20], [74, 24, 17], [96, 36, 14]], [[26, 40, 11], [44, 32, 16], [66, 36, 13]], [[24, 40, 12], [42, 30, 17], [64, 22, 18], [86, 30, 16], [106, 40, 10]]];
function s2Puff(i){
  return s2Sprite('puff' + i, 130, 60, g => {
    const draw = (dx, dy, q, col) => { g.fillStyle = col; g.beginPath(); for(const [x, y, r] of S2_PUFFS[i]) s2Dot(g, x + dx * r, y + dy * r, r * q); g.fill(); };
    draw(0, 0, 1, s2Grad(g, 6, 48, [[0, '#fff4ff'], [0.6, '#f6dcff'], [1, '#e6c2fa']]));
    draw(-0.08, -0.16, 0.8, s2Grad(g, 4, 34, [[0, 'rgba(255,255,255,0.9)'], [1, 'rgba(255,255,255,0)']]));
    s2Fade(g, 30, 50, 130); g.clearRect(0, 50, 130, 10);
  }, 3);
}
function s2Sky(cx, cy, by, t){
  const sx = 150 - cx * 0.02, sy = 84 + by * 0.2;
  softGlow(sx, sy, 190, 170, '255,240,214', 0.6);
  ctx.fillStyle = 'rgba(255,248,230,0.9)'; ctx.beginPath(); ctx.arc(sx, sy, 26, 0, TAU); ctx.fill();
  // le plafond de nuages, la tête en bas, et son jumeau tout au fond de l'horizon
  s2Strip(s2Sprite('roofFar', S2_W, 150, g => { g.translate(0, 150); g.scale(1, -1); s2Bank(g, 72, 150, 14, 16, 34, 5, '#a996ff', 'rgba(190,172,255,0.5)'); s2Fade(g, 70, 150); }), cx * 0.04 + t * 0.03, -34 + by * 0.05);
  s2Strip(s2Sprite('seaFar', S2_W, 190, g => { s2Bank(g, 56, 190, 16, 16, 36, 2, '#f2c0fb', 'rgba(255,224,255,0.6)'); s2Fade(g, 60, 180); g.clearRect(0, 180, S2_W, 10); }), cx * 0.05 + t * 0.02, 178 + by * 0.12);
  s2Isles(cx, by, t, 0.09, 250, 150, 0.62, S2_ISLE_FAR, 'f', 3);
  for(let i = 0; i < 6; i++){
    const f = 0.06 + hash(i * 17 + 9) * 0.12, span = W + 300, s = 0.6 + hash(i * 19 + 1) * 0.6;
    const x = ((((hash(i * 7 + 4) * 0.6 + i) * span / 6 - cx * f + t * (0.05 + f * 0.25)) % span) + span) % span - 150;
    ctx.globalAlpha = 0.5 + 0.3 * hash(i * 5); ctx.drawImage(s2Puff(i % 3), x, 26 + hash(i * 13 + 2) * 210 + by * 0.25, 130 * s, 60 * s);
  }
  ctx.globalAlpha = 1;
  s2Isles(cx, by, t, 0.2, 390, 205, 1.05, S2_ISLE_NEAR, 'n', 8);
  s2Birds(cx, by, t, 5, 110, 'rgba(116,74,168,0.6)', S2D.g < 0);
  // la mer de nuages proche, et les franges qui pendent du plafond
  s2Strip(s2Sprite('roof', S2_W, 110, g => { g.translate(0, 110); g.scale(1, -1); s2Bank(g, 60, 110, 12, 14, 28, 9, '#bda8ff', 'rgba(212,194,255,0.55)'); s2Fade(g, 56, 110); }), cx * 0.1 - t * 0.04, -42 + by * 0.08);
  s2Strip(s2Sprite('sea', S2_W, 170, g => s2Bank(g, 50, 170, 12, 16, 34, 7, s2Grad(g, 20, 150, [[0, '#fbd3f8'], [0.5, '#f7c9f4'], [1, '#f3c4f4']]), 'rgba(255,236,254,0.55)')), cx * 0.14 - t * 0.03, 258 + by * 0.3);
}

// =====================================================================
//  MONDE 2 — LES GORGES : buttes et arche dans la brume du soir, parois roses, rais de lumière
// =====================================================================
// une butte : sommet plat, épaules en gradins, pied qui s'élargit ; pan droit à l'ombre, strates horizontales
function s2Butte(g, x, w, top, bottom, seed, col, dark, line){
  const side = d => {
    const p = []; let off = 0;
    for(let i = 0; i <= 7; i++){ const y = top + (bottom - top) * Math.pow(i / 7, 1.2); p.push([x + d * (w / 2 + off), y]); off += (hash(i * 3 + seed + d) < 0.5 ? 1.5 : 6) * (1 + i * 0.35); p.push([x + d * (w / 2 + off), y + 5]); }
    return p;
  };
  const L = side(-1), R = side(1);
  const path = () => { g.beginPath(); g.moveTo(L[0][0] + 5, top - 3); for(const p of L) g.lineTo(p[0], p[1]); g.lineTo(R[R.length - 1][0], bottom); for(let i = R.length - 1; i >= 0; i--) g.lineTo(R[i][0], R[i][1]); g.lineTo(R[0][0] - 5, top - 3); g.closePath(); };
  g.fillStyle = col; path(); g.fill();
  g.save(); path(); g.clip();
  g.fillStyle = dark; g.beginPath(); g.moveTo(x + w * 0.16, top - 6);
  for(let i = 0; i <= 8; i++) g.lineTo(x + w * (0.16 + (hash(i * 5 + seed) - 0.5) * 0.2), top + (bottom - top) * i / 8);
  g.lineTo(x + w * 3, bottom); g.lineTo(x + w * 3, top - 6); g.closePath(); g.fill();
  g.strokeStyle = line;
  for(let y = top + 10, i = 0; y < bottom; i++){ g.lineWidth = 1.5 + hash(i + seed) * 4; g.beginPath(); g.moveTo(x - w * 3, y); g.lineTo(x + w * 3, y + 2); g.stroke(); y += 12 + hash(i * 7 + seed) * 16; }
  g.restore();
}
function s2PaintFarCanyon(g){
  [[60, 120, 70], [190, 46, 40], [330, 170, 92], [480, 60, 58], [590, 34, 88], [710, 150, 48], [850, 90, 84]]
    .forEach(([x, w, top], i) => s2Wrap(g, () => s2Butte(g, x, w, top, 260, i * 31 + 4, '#f2ab80', 'rgba(224,132,104,0.35)', 'rgba(255,226,184,0.22)')));
  s2Fade(g, 130, 260);
}
function s2PaintMidCanyon(g){
  s2Wrap(g, () => {   // une grande arche de pierre
    g.beginPath(); g.moveTo(90, 330); g.bezierCurveTo(98, 250, 84, 190, 110, 138); g.bezierCurveTo(130, 92, 200, 74, 262, 84); g.bezierCurveTo(330, 92, 352, 150, 350, 210); g.bezierCurveTo(350, 260, 362, 300, 374, 330); g.closePath();
    g.moveTo(296, 330); g.bezierCurveTo(300, 250, 304, 190, 276, 152); g.bezierCurveTo(250, 122, 196, 122, 172, 156); g.bezierCurveTo(150, 196, 160, 260, 152, 330); g.closePath();
    g.fillStyle = '#e28e6c'; g.fill('evenodd'); g.clip('evenodd');
    g.fillStyle = 'rgba(196,96,88,0.4)'; g.beginPath(); g.moveTo(330, 70); g.quadraticCurveTo(300, 150, 322, 330); g.lineTo(400, 330); g.lineTo(400, 70); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(132, 170); g.quadraticCurveTo(120, 250, 130, 330); g.lineTo(170, 330); g.lineTo(170, 150); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(255,214,170,0.28)';
    for(let y = 92, i = 0; y < 330; i++){ g.lineWidth = 2 + hash(i) * 4; g.beginPath(); g.moveTo(80, y + 6); g.quadraticCurveTo(220, y - 8, 380, y + 4); g.stroke(); y += 14 + hash(i * 3) * 14; }
  });
  [[520, 70, 120], [615, 120, 78], [830, 44, 64], [905, 70, 134]].forEach(([x, w, top], i) => s2Wrap(g, () => s2Butte(g, x, w, top, 330, i * 17 + 9, '#e28e6c', 'rgba(196,96,88,0.42)', 'rgba(255,214,170,0.24)')));
  s2Wrap(g, () => {   // un village troglodyte : quelques fenêtres allumées dans la grande butte, et son échelle
    for(const [x, y] of [[586, 118], [600, 116], [618, 119], [592, 146], [610, 148], [628, 145]]){
      g.fillStyle = 'rgba(140,56,60,0.6)'; g.beginPath(); g.arc(x, y, 3.6, Math.PI, 0); g.lineTo(x + 3.6, y + 5); g.lineTo(x - 3.6, y + 5); g.closePath(); g.fill();
      if(hash(x) < 0.6){ g.fillStyle = 'rgba(255,232,160,0.9)'; g.beginPath(); g.arc(x, y, 2, Math.PI, 0); g.lineTo(x + 2, y + 4); g.lineTo(x - 2, y + 4); g.closePath(); g.fill(); }
    }
    g.strokeStyle = 'rgba(140,56,60,0.45)'; g.lineWidth = 1; g.beginPath(); g.moveTo(603, 124); g.lineTo(601, 150); g.moveTo(607, 124); g.lineTo(605, 150);
    for(let y = 127; y < 150; y += 4){ g.moveTo(602.6, y); g.lineTo(606.4, y); }
    g.stroke();
  });
  s2Fade(g, 190, 330);
}
// les parois proches : bande qui se répète aussi en hauteur (on grimpe longtemps dans ce monde)
const S2_WALL_H = 720;                      // (un écran de plus dans la bande : elle se pose en un morceau)
function s2PaintWalls(g){ for(const d of [0, S2_WALL_H]){ g.save(); g.translate(0, d); s2PaintWall(g); g.restore(); } }
function s2PaintWall(g){
  for(const [x, w, seed] of [[70, 150, 2], [430, 96, 7], [745, 176, 5]]) s2Wrap(g, () => {
    const n = 24, st = S2_WALL_H / n;
    const edge = (d, i) => x + d * (w / 2 + (hash((i % n) * 11 + seed + d * 40) - 0.5) * 13 + Math.sin(i / n * TAU * 2 + seed + d) * 10);
    g.beginPath(); g.moveTo(edge(-1, 0), -1);
    for(let i = 0; i <= n; i++){ g.lineTo(edge(-1, i), i * st); g.lineTo(edge(-1, i) - 2, i * st + st * 0.72); }
    for(let i = n; i >= 0; i--){ g.lineTo(edge(1, i) + 2, i * st + st * 0.72); g.lineTo(edge(1, i), i * st); }
    g.closePath();
    const q = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
    q.addColorStop(0, '#dd9078'); q.addColorStop(0.35, '#cc7b6b'); q.addColorStop(1, '#b96a66');
    g.fillStyle = q; g.fill(); g.clip();
    for(let y = 0, i = 0; y < S2_WALL_H - 44; i++){   // strates : larges bandes douces, un peu ondulées
      const h = 8 + hash(i * 3 + seed) * 22; g.fillStyle = i % 2 ? 'rgba(255,206,166,0.16)' : 'rgba(150,66,80,0.12)';
      g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x, y + 7, x + w, y); g.lineTo(x + w, y + h); g.quadraticCurveTo(x, y + h + 7, x - w, y + h); g.closePath(); g.fill();
      y += h + 6 + hash(i * 5 + seed) * 10;
    }
  });
}
function s2PaintRays(g){
  // rais de lumière rasante, du haut à droite vers le bas à gauche
  for(const [x, w, a] of [[170, 46, 0.5], [250, 20, 0.35], [560, 70, 0.45], [820, 30, 0.5], [880, 14, 0.3]]) s2Wrap(g, () => {
    g.transform(1, 0, -0.62, 1, x, 0);
    const q = g.createLinearGradient(0, 0, w, 0);
    q.addColorStop(0, 'rgba(255,240,196,0)'); q.addColorStop(0.3, `rgba(255,240,196,${a})`); q.addColorStop(0.75, `rgba(255,240,196,${a * 0.8})`); q.addColorStop(1, 'rgba(255,240,196,0)');
    g.fillStyle = q; g.fillRect(0, 0, w, 420);
  });
  s2Fade(g, 150, 400);
}
function s2Canyon(cx, cy, by, t){
  const sx = 470 - cx * 0.02, sy = 150 + by * 0.22;
  softGlow(sx, sy, 260, 190, '255,238,196', 0.75);
  ctx.fillStyle = '#fff4d0'; ctx.beginPath(); ctx.arc(sx, sy, 34, 0, TAU); ctx.fill();
  s2Strip(s2Sprite('far', S2_W, 260, s2PaintFarCanyon), cx * 0.05, 120 + by * 0.2);
  s2Strip(s2Sprite('mid', S2_W, 330, s2PaintMidCanyon), cx * 0.12, 60 + by * 0.34);
  const wall = s2Sprite('walls', S2_W, S2_WALL_H + H + 24, s2PaintWalls), wy = -((((cy * 0.3) % S2_WALL_H) + S2_WALL_H) % S2_WALL_H) - S2_PAD;
  s2Strip(wall, cx * 0.26, wy, 0.85);
  s2Strip(s2Sprite('rays', S2_W, 400, s2PaintRays), cx * 0.08, -10, 0.5 + 0.14 * Math.sin(t * 0.009));
  s2Birds(cx, by, t, 3, 92, 'rgba(120,44,44,0.6)', false);
}

// =====================================================================
//  MONDE 3 — LE GLACIER : rideaux d'aurore, vraies montagnes, vallée de brume et sapins ronds sous la neige
// =====================================================================
function s2PaintAurora(g, seed, c0, c1, c2){
  // un rideau de rayons verticaux : la frange du bas est vive, le haut se perd dans la nuit
  const q = s2Grad(g, -100, 14, [[0, `rgba(${c2},0)`], [0.4, `rgba(${c2},0.5)`], [0.74, `rgba(${c1},0.85)`], [0.9, `rgba(${c0},1)`], [1, `rgba(${c0},0)`]]);
  for(let x = 0; x < S2_W; x += 1.5){
    const n = s2Wave(x, seed, 2, 5, 9), r = s2Wave(x, seed + 3, 31, 47, 83), big = s2Wave(x, seed + 1, 3, 4, 7);
    g.save(); g.translate(x, 128 + n * 22); g.scale(1, 0.75 + 0.35 * big + r * 0.14);
    g.globalAlpha = clamp(0.42 + big * 0.5, 0.04, 1) * (0.62 + r * 0.38); g.fillStyle = q; g.fillRect(0, -100, 1.6, 114); g.restore();
  }
}
// une chaîne : chaque sommet a un pan au soleil et un pan à l'ombre, une arête cassée, la neige qui descend en langues
function s2Range(g, n, h0, h1, base, seed, C){
  const P = [], N = 6;
  for(let i = 0; i < n; i++) P.push({x:(i + hash(i * 9 + seed) * 0.7) * S2_W / n, h:h0 + hash(i * 5 + seed) * (h1 - h0), i});
  P.sort((a, b) => b.h - a.h);
  for(const p of P) s2Wrap(g, () => {
    const w = p.h * (0.95 + hash(p.i * 3 + seed) * 0.35), y0 = base - p.h, s = p.i * 50 + seed;
    const slope = d => { const a = []; for(let i = 1; i <= N; i++) a.push([p.x + d * w * Math.pow(i / N, 0.94) + (hash(s + i * 7 + d) - 0.5) * 12, y0 + p.h * Math.pow(i / N, 1.12) + (hash(s + i * 3 + d) - 0.5) * 8]); return a; };
    const L = slope(-1), R = slope(1);
    g.beginPath(); g.moveTo(p.x - 3, y0 + 1); g.lineTo(p.x + 2, y0); for(const q of R) g.lineTo(q[0], q[1]);
    g.lineTo(R[N - 1][0], base + 60); g.lineTo(L[N - 1][0], base + 60); for(let i = N - 1; i >= 0; i--) g.lineTo(L[i][0], L[i][1]); g.closePath();
    g.fillStyle = C.lit; g.fill(); g.clip();
    // neige : couvre le haut, bord bas cassé en pans larges et inégaux
    g.fillStyle = C.snow; g.beginPath(); g.moveTo(p.x - w, y0 - 5); g.lineTo(p.x - w, y0 + p.h * 0.62);
    for(let i = 0, x = p.x - w; x < p.x + w; i++){
      const a = w * (0.2 + hash(s + i * 19) * 0.24), k = 1 - Math.abs(x - p.x) / w * 0.35;   // la limite des neiges suit un peu la pente
      g.lineTo(x + a * 0.3, y0 + p.h * (0.52 + hash(s + i * 7) * 0.16) * k); g.lineTo(x + a * 0.55, y0 + p.h * (0.5 + hash(s + i * 11) * 0.1) * k); g.lineTo(x + a, y0 + p.h * (0.38 + hash(s + i * 23) * 0.1) * k); x += a;
    }
    g.lineTo(p.x + w, y0 - 5); g.closePath(); g.fill();
    // pan à l'ombre, de l'arête jusqu'à droite
    g.fillStyle = C.shade; g.beginPath(); g.moveTo(p.x + 2, y0 - 2);
    for(let i = 1; i <= N; i++) g.lineTo(p.x + (hash(s + i * 13) - 0.42) * 11 * i, y0 + p.h * i / N);
    g.lineTo(p.x + w + 30, base + 60); g.lineTo(p.x + w + 30, y0 - 2); g.closePath(); g.fill();
  });
}
// un sapin rond chargé de neige (des boules : rien de pointu)
function s2Pine(g, x, y, s, col){
  for(let i = 0; i < 3; i++){
    const yy = y - 6 * s - i * 6.5 * s, r = (10.5 - i * 2.7) * s;
    g.fillStyle = col; g.beginPath(); g.ellipse(x, yy, r, r * 0.72, 0, 0, TAU); g.fill();
    g.fillStyle = 'rgba(240,250,255,0.85)'; g.beginPath(); g.ellipse(x - r * 0.12, yy - r * 0.34, r * 0.66, r * 0.26, 0, 0, TAU); g.fill();
  }
}
function s2PaintSnowfield(g){
  const yAt = (x, s, a, b) => b + s2Wave(x, s, 2, 5, 9) * a;
  const hill = (s, a, b, fill) => { g.fillStyle = fill; g.beginPath(); g.moveTo(0, 200); for(let x = 0; x <= S2_W; x += 6) g.lineTo(x, yAt(x, s, a, b)); g.lineTo(S2_W, 200); g.closePath(); g.fill(); };
  for(let i = 0; i < 34; i++){ const x = hash(i * 7 + 3) * S2_W; if(s2Wave(x, 4, 3, 5, 8) > -0.1) s2Wrap(g, () => s2Pine(g, x, yAt(x, 1, 16, 70) + 5, 0.7 + hash(i * 3) * 0.5, '#5f8cbc')); }
  hill(1, 16, 70, s2Grad(g, 50, 130, [[0, '#cfe6fb'], [1, '#a9cdf0']]));
  const x = 640, y = yAt(640, 1, 16, 70) + 4;   // un igloo, sa porte éclairée
  g.fillStyle = '#e6f3fe'; g.beginPath(); g.arc(x, y, 17, Math.PI, 0); g.closePath(); g.fill();
  g.fillStyle = 'rgba(120,164,212,0.35)'; g.beginPath(); g.arc(x, y, 17, -Math.PI * 0.42, 0); g.quadraticCurveTo(x + 10, y - 8, x + 4, y - 16.5); g.fill();
  g.strokeStyle = 'rgba(120,164,212,0.5)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x - 15.6, y - 6); g.quadraticCurveTo(x, y - 8, x + 15.6, y - 6); g.moveTo(x - 12, y - 12); g.quadraticCurveTo(x, y - 14, x + 12, y - 12); g.stroke();
  g.fillStyle = '#cfe4f8'; g.beginPath(); g.arc(x - 12, y, 8, Math.PI, 0); g.closePath(); g.fill();
  g.fillStyle = '#ffdf9a'; g.beginPath(); g.arc(x - 12, y, 5, Math.PI, 0); g.closePath(); g.fill();
  hill(6, 14, 112, s2Grad(g, 92, 180, [[0, '#dceefd'], [1, '#bcdcf6']]));
}
function s2Ice(cx, cy, by, t){
  s2Strip(s2Sprite('stars', S2_W, 190, g => {
    for(let i = 0; i < 90; i++){ const y = hash(i * 7 + 5) * 185; g.fillStyle = `rgba(255,255,255,${(0.35 + 0.5 * hash(i * 11)) * (1 - y / 210)})`; g.beginPath(); g.arc(hash(i * 13 + 2) * S2_W, y, 0.5 + hash(i * 3) * 0.7, 0, TAU); g.fill(); }
  }), cx * 0.02, by * 0.04);
  // deux rideaux qui glissent l'un devant l'autre : l'aurore ondule sans rien recalculer
  const ay = -30 + by * 0.07;
  s2Strip(s2Sprite('aur1', S2_W, 170, g => s2PaintAurora(g, 2, '150,255,206', '90,240,196', '120,120,255'), 1.5), cx * 0.025 + t * 0.16, ay, 0.84 + 0.16 * Math.sin(t * 0.011));
  s2Strip(s2Sprite('aur2', S2_W, 170, g => s2PaintAurora(g, 5, '176,236,255', '110,190,255', '190,110,255'), 1.5), cx * 0.03 - t * 0.11, ay + 26, 0.66 + 0.2 * Math.sin(t * 0.008 + 2));
  s2Strip(s2Sprite('rangeFar', S2_W, 260, g => { s2Range(g, 7, 90, 165, 200, 3, {lit:'#7ba8dc', snow:'#bcdaf6', shade:'rgba(66,112,182,0.38)'}); s2Fade(g, 100, 230); g.clearRect(0, 230, S2_W, 30); }), cx * 0.05, 104 + by * 0.1);
  s2Strip(s2Sprite('range', S2_W, 250, g => { s2Range(g, 5, 80, 165, 200, 12, {lit:'#8db4e0', snow:'#ecf7ff', shade:'rgba(64,108,178,0.42)'}); s2Fade(g, 120, 240); g.clearRect(0, 240, S2_W, 10); }), cx * 0.11, 138 + by * 0.18);
  s2Strip(s2Sprite('field', S2_W, 200, s2PaintSnowfield), cx * 0.22, 232 + by * 0.34);
}

// =====================================================================
//  MONDE 4 — LE NID DE LA PIE : forêt géante dans l'orage du soir, trésors volés pendus à des fils
// =====================================================================
// une branche qui s'amincit : contour rempli entre deux courbes (jamais une barre horizontale)
function s2Bough(g, x0, y0, x1, y1, w, bend){
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2 + bend;
  g.beginPath(); g.moveTo(x0, y0 - w); g.quadraticCurveTo(mx, my - w * 0.5, x1, y1); g.quadraticCurveTo(mx, my + w * 0.6, x0, y0 + w * 1.3); g.closePath(); g.fill();
}
function s2Foliage(g, x, y, r, seed, col, light){
  const B = [];
  for(let i = 0; i < 9; i++){ const a = hash(i * 7 + seed) * TAU, d = Math.sqrt(hash(i * 3 + seed)) * r; B.push([x + Math.cos(a) * d * 1.5, y + Math.sin(a) * d * 0.7, r * (0.36 + hash(i * 5 + seed) * 0.3)]); }
  g.fillStyle = col; g.beginPath(); for(const [bx, b, br] of B) s2Dot(g, bx, b, br); g.fill();
  g.fillStyle = light; g.beginPath(); for(const [bx, b, br] of B) s2Dot(g, bx + br * 0.06, b + br * 0.16, br * 0.84); g.fill();   // éclairé par-dessous : le soleil se couche
}
function s2PaintForest(g){
  g.translate(0, 70);   // 70 unités de tronc en plus : en haut des grandes salles, les cimes restent cachées par l'orage
  for(let i = 0; i < 8; i++){
    const x = (i + hash(i * 13 + 7) * 0.6) * S2_W / 8, w = 26 + hash(i * 3 + 1) * 26, d = i % 2 ? -1 : 1, yb = 96 + hash(i * 9) * 40, col = hash(i) < 0.5 ? '#6d3a74' : '#643470';
    s2Wrap(g, () => {
      g.fillStyle = col; g.beginPath(); g.moveTo(x - w * 0.42, -70); g.bezierCurveTo(x - w * 0.36, 130, x - w * 0.5, 240, x - w * 1.1, 340); g.lineTo(x + w * 1.1, 340); g.bezierCurveTo(x + w * 0.5, 240, x + w * 0.36, 130, x + w * 0.42, -70); g.closePath(); g.fill();
      s2Bough(g, x, 150 + hash(i * 5) * 60, x + d * 74, yb, 5, 14);
      s2Foliage(g, x + d * 72, yb - 4, 24, i * 40, col, 'rgba(196,96,120,0.16)');
    });
  }
  s2Fade(g, 190, 340); s2Fade(g, -20, -70);
}
function s2PaintTrunks(g){
  g.translate(0, 160);
  const c = '#45275f', lit = 'rgba(160,74,112,0.2)';
  [[130, 74, 1], [470, 56, -1], [770, 88, 1]].forEach(([x, w, d], i) => s2Wrap(g, () => {
    g.fillStyle = c;
    s2Bough(g, x, 250, x + d * 170, 150, 13, 26); s2Bough(g, x + d * 84, 206, x + d * 120, 120, 5, 8); s2Bough(g, x, 190, x - d * 120, 96, 10, 22);
    const q = g.createLinearGradient(x - w * 0.6, 0, x + w * 0.6, 0); q.addColorStop(0, '#5c3270'); q.addColorStop(0.45, c); q.addColorStop(1, '#3b2054');
    g.fillStyle = q; g.beginPath(); g.moveTo(x - w * 0.46, -160); g.bezierCurveTo(x - w * 0.3, 110, x - w * 0.46, 270, x - w * 1.15, 400); g.lineTo(x + w * 1.15, 400); g.bezierCurveTo(x + w * 0.46, 270, x + w * 0.32, 110, x + w * 0.44, -160); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(26,12,40,0.28)'; g.lineWidth = 2; g.lineCap = 'round';   // l'écorce
    for(let k = 0; k < 13; k++){ const bx = x + (hash(k * 7 + i) - 0.5) * w * 0.56, yy = -110 + hash(k * 5 + i * 9) * 390; g.beginPath(); g.moveTo(bx, yy); g.quadraticCurveTo(bx + 4, yy + 22, bx - 1, yy + 40 + hash(k) * 30); g.stroke(); }
    s2Foliage(g, x + d * 168, 142, 30, i * 60 + 5, c, lit); s2Foliage(g, x - d * 116, 88, 26, i * 60 + 30, c, lit);
    if(i !== 1){   // un creux dans le tronc (deux yeux y clignent : s2Nest)
      g.fillStyle = '#26123a'; g.beginPath(); g.ellipse(x - 2, 150 + i * 20, 10, 14, 0, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(126,72,130,0.6)'; g.lineWidth = 2.4; g.stroke();
    }
    // un nid d'où dépassent les trésors
    const nx = x + d * 106, ny = 190;
    g.fillStyle = 'rgba(199,154,92,0.55)'; g.beginPath(); s2Dot(g, nx - 9, ny - 6, 3.5); s2Dot(g, nx + 2, ny - 8, 4.5); s2Dot(g, nx + 11, ny - 6, 3); g.fill();
    g.fillStyle = '#54305c'; g.beginPath(); g.moveTo(nx - 22, ny - 6); g.quadraticCurveTo(nx, ny, nx + 22, ny - 6); g.quadraticCurveTo(nx + 16, ny + 13, nx, ny + 13); g.quadraticCurveTo(nx - 16, ny + 13, nx - 22, ny - 6); g.fill();
    g.strokeStyle = 'rgba(150,96,120,0.5)'; g.lineWidth = 1; g.beginPath(); for(let k = 0; k < 7; k++){ const a = nx - 18 + k * 5.4; g.moveTo(a, ny - 2 + hash(k) * 4); g.lineTo(a + 9, ny + 4 + hash(k * 3) * 6); } g.stroke();
  }));
  s2Fade(g, 260, 400); s2Fade(g, -120, -160);
}
// les trésors volés : silhouettes mates au bout d'un fil (jamais dorées : rien à ramasser ici)
function s2Treasure(i){
  return s2Sprite('tresor' + i, 24, 34, g => {
    g.translate(12, 2); g.fillStyle = g.strokeStyle = '#9a6f96'; g.lineWidth = 2.2; g.lineCap = 'round';
    if(i === 0){   // une cuillère
      g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 16); g.stroke(); g.beginPath(); g.ellipse(0, 22, 5, 7.5, 0, 0, TAU); g.fill();
      g.fillStyle = 'rgba(255,226,220,0.35)'; g.beginPath(); g.ellipse(-1, 21, 2, 4, 0, 0, TAU); g.fill();
    } else if(i === 1){   // une clé
      g.beginPath(); g.arc(0, 5, 4.2, 0, TAU); g.moveTo(0, 9); g.lineTo(0, 25); g.moveTo(0, 20); g.lineTo(5, 20); g.moveTo(0, 25); g.lineTo(5, 25); g.stroke();
    } else if(i === 2){   // une montre
      g.beginPath(); g.arc(0, 2, 2, 0, TAU); g.stroke(); g.beginPath(); g.arc(0, 14, 9, 0, TAU); g.fill();
      g.fillStyle = '#d9bccb'; g.beginPath(); g.arc(0, 14, 6.4, 0, TAU); g.fill(); g.strokeStyle = '#6a4470'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, 10); g.lineTo(0, 14); g.lineTo(3, 15.5); g.stroke();
    } else {   // un bouton
      g.beginPath(); g.arc(0, 10, 8.5, 0, TAU); g.fill(); g.fillStyle = '#4c2c62'; g.beginPath(); for(const [x, y] of [[-2.4, 7.6], [2.4, 7.6], [-2.4, 12.4], [2.4, 12.4]]) s2Dot(g, x, y, 1.3); g.fill();
    }
  }, 3);
}
const S2_HANG = [[250, 178, 46, 0], [298, 152, 34, 2], [52, 140, 40, 1], [352, 188, 44, 3], [560, 158, 36, 3], [880, 184, 52, 2], [935, 154, 34, 0], [690, 138, 48, 1]];   // x, y, longueur du fil, objet
const s2Storm = (seed, fill, light) => g => { g.translate(0, 140); g.scale(1, -1); s2Bank(g, 66, 140, 14, 15, 36, seed, fill, light); };
function s2Nest(cx, cy, by, t){
  softGlow(330 - cx * 0.02, 330 + by * 0.12, 420, 190, '255,156,96', 0.4);   // le soleil se couche sous l'orage
  s2Strip(s2Sprite('forest', S2_W, 410, s2PaintForest), cx * 0.05, -40 + by * 0.1);
  // l'orage : deux plafonds de nuages, éclairés par-dessous
  s2Strip(s2Sprite('storm1', S2_W, 140, s2Storm(4, '#3d2158', 'rgba(140,66,112,0.3)')), cx * 0.06 + t * 0.12, -26 + by * 0.07);
  // un éclair de temps en temps : le nuage s'allume, puis le trait
  const lt = frame % 520;
  if(lt < 22 && !REDUCED){
    const sd = Math.floor(frame / 520), lx = 80 + hash(sd * 7) * (W - 160);
    softGlow(lx, 46 + by * 0.07, 190, 70, '214,190,255', 0.75 * (1 - lt / 22));
    if(lt < 14){
      ctx.strokeStyle = `rgba(255,246,226,${0.85 * (1 - lt / 14)})`; ctx.lineWidth = 2; ctx.lineJoin = 'round';
      ctx.beginPath(); let yy = 40 + by * 0.07, xx = lx; ctx.moveTo(xx, yy);
      for(let i = 0; i < 7; i++){ yy += 20; xx += (hash(sd * 31 + i) - 0.5) * 34; ctx.lineTo(xx, yy); if(i === 3){ ctx.lineTo(xx + 16, yy + 16); ctx.lineTo(xx + 12, yy + 30); ctx.moveTo(xx, yy); } }
      ctx.stroke();
    }
  }
  const off = cx * 0.15, ty = 10 + by * 0.24;
  s2Strip(s2Sprite('trunks', S2_W, 560, s2PaintTrunks), off, ty - 160);
  // trésors pendus aux branches : ils se balancent, un éclat passe dessus parfois
  for(let i = 0; i < S2_HANG.length; i++){
    const [hx, hy, len, kind] = S2_HANG[i], x = ((hx - off + 40) % S2_W + S2_W) % S2_W - 40, y = ty + hy;
    if(x > W + 40 || y > H || y + len + 34 < 0) continue;
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 0.022 + i * 1.9) * 0.1);
    ctx.strokeStyle = 'rgba(150,110,150,0.55)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, len); ctx.stroke();
    ctx.drawImage(s2Treasure(kind), -9, len - 1, 18, 25.5);
    const tw = Math.sin(t * 0.03 + i * 2.4);
    if(tw > 0.9){ ctx.fillStyle = `rgba(255,240,226,${(tw - 0.9) * 8})`; star(3, len + 8, 3, 0); }
    ctx.restore();
  }
  // des yeux dans les creux des troncs
  for(let i = 0; i < 2; i++){
    const x = (((i ? 768 : 128) - off + 40) % S2_W + S2_W) % S2_W - 40, y = ty + (i ? 188 : 148);
    if(x > W + 20 || (t + i * 130) % 260 > 250) continue;
    ctx.fillStyle = 'rgba(255,226,160,0.8)'; ctx.beginPath(); s2Dot(ctx, x - 3.4, y, 1.7); s2Dot(ctx, x + 3.4, y, 1.7); ctx.fill();
  }
  s2Strip(s2Sprite('storm2', S2_W, 140, s2Storm(11, '#291440', 'rgba(104,50,96,0.3)')), cx * 0.12 + t * 0.22, -58 + by * 0.09);
}

// =====================================================================
//  CE QUI FLOTTE DEVANT : pollen et cailloux, poussière, neige, pluie, plumes et feuilles
// =====================================================================
// p.k : 0 = l'élément courant du monde, 1 = l'élément rare (caillou, feuille sèche, gros flocon, plume ou feuille)
const S2_AMB = {sky:[24, 7], canyon:[26, 5], ice:[58, 8], nest:[42, 7]};
function s2MakeAmbient(deco){
  const [n, r] = S2_AMB[deco];
  for(let i = 0; i < n + (REDUCED ? 0 : r); i++) ambient.push({x:Math.random() * (W + 40), y:Math.random() * (H + 40), ph:Math.random() * TAU, s:0.5 + Math.random(), z:0.3 + Math.random() * 0.7, k:i < n ? 0 : 1, v:i});
  S2D.g = gdir;
}
function s2StepAmbient(deco){
  S2D.g += (gdir - S2D.g) * 0.05;   // la gravité tourne : tout ce qui flotte ralentit, puis repart de l'autre côté
  const G = S2D.g;
  for(const p of ambient){
    p.ph += 0.03;
    if(deco === 'sky'){ p.x += Math.sin(p.ph) * 0.3 + 0.08; p.y += (p.k ? 0.5 + 0.5 * p.z : 0.3 + 0.45 * p.z) * G; }
    else if(deco === 'canyon'){ p.x -= p.k ? 1.1 + 0.6 * p.z : 0.3 + 0.4 * p.z; p.y += p.k ? 0.35 + Math.sin(p.ph * 1.4) * 0.6 : Math.sin(p.ph) * 0.2 + 0.05; }
    else if(deco === 'ice'){ p.x += Math.sin(p.ph * (p.k ? 0.6 : 1)) * 0.35 - 0.2 - 0.25 * p.z; p.y += p.k ? 0.9 + 0.5 * p.z : 0.4 + 0.5 * p.z; }
    else if(p.k){ p.x += Math.sin(p.ph) * 1.1 - 0.35; p.y += (0.42 + 0.3 * Math.cos(p.ph * 2) + 0.2 * p.z) * G; }
    else { p.x -= 1.3 + p.z; p.y += 5 + 3.5 * p.z; }
  }
}
// les éléments rares : [couleur, tracé] centrés sur 0,0 (petits tracés gardés, moins chers que des images tournées)
const S2_BITS = {
  pebble:[['#a98ad6', 'M-3 .4Q-2.4-2.6.4-2.8 3.4-2 2.8.8 1.4 3.2-1 2.6Z'], ['#d8c8f0', 'M-2-1.2Q-.6-2.6 1-1.8 0-.4-2-1.2Z']],
  dry:[['#a8584a', 'M-5 0Q-1-4.4 5 0-1 4.4-5 0Z'], ['#7a3434', 'M-5-.3L3.5-.3 3.5.3-5 .3Z']],
  leaf:[['#b0604c', 'M-5 0Q-1-4.4 5 0-1 4.4-5 0Z'], ['#6e3242', 'M-5-.3L3.5-.3 3.5.3-5 .3Z']],
  // duvet courbe, mauve : rien à voir avec les plumes que lance la pie
  feather:[['#b9a2cf', 'M-7 3C-8-3 0-6 8-2 5 3-2 5-7 3Z'], ['#6a5288', 'M2-3.6Q6-3.4 8-2 5.6 1.4 1.6 2.9 4-.6 2-3.6Z'], ['#e6daf0', 'M-8.8 4.1Q-3-1.3 6-1.7L6-1.1Q-3-.5-8.4 4.7Z']],
};
for(const q of Object.values(S2_BITS)) for(const e of q) e[1] = new Path2D(e[1]);
// chaque grain est un petit tracé à part : réunis en un seul tracé grand comme l'écran, ils coûtaient 8 ms au GPU en 2560 × 1440
function s2Ambient(deco, cx, cy){
  const m = ctx.getTransform(), k = m.a, mx = W + 40, my = H + 40;
  const X = p => ((p.x - cx * 0.15 * p.z) % mx + mx) % mx - 20, Y = p => ((p.y - cy * 0.15 * p.z) % my + my) % my - 20;
  const put = (c, x, y, s, a) => { const q = s * k, u = Math.cos(a) * q, v = Math.sin(a) * q; ctx.setTransform(u, v, -v, u, m.e + x * k, m.f + y * k); for(const e of c){ ctx.fillStyle = e[0]; ctx.fill(e[1]); } };
  const grain = (x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); };
  if(deco === 'sky'){
    ctx.globalAlpha = 0.85;
    for(const p of ambient) if(p.k) put(S2_BITS.pebble, X(p), Y(p), 0.4 + p.s * 0.35, p.ph * 0.4);
    ctx.setTransform(m);
    for(let h = 0; h < 2; h++){
      ctx.fillStyle = h ? '#ffc4ea' : '#ff9ddb';
      for(const p of ambient) if(!p.k && p.v % 2 === h){ const q = 0.55 + p.s * 0.4; ctx.beginPath(); ctx.ellipse(X(p), Y(p), 3.2 * q, 1.7 * q, p.ph, 0, TAU); ctx.fill(); }
    }
  } else if(deco === 'canyon'){
    // poussière dorée (la moitié brille pendant que l'autre s'éteint)
    for(let h = 0; h < 2; h++){
      ctx.fillStyle = h ? '#fff0c8' : '#ffdca4'; ctx.globalAlpha = 0.5 + 0.28 * Math.sin((REDUCED ? 0 : frame) * 0.04 + h * Math.PI);
      for(const p of ambient) if(!p.k && p.v % 2 === h) grain(X(p), Y(p), 0.7 + 0.7 * p.s * p.z);
    }
    ctx.globalAlpha = 0.75;
    for(const p of ambient) if(p.k) put(S2_BITS.dry, X(p), Y(p), 0.5 + p.s * 0.25, p.ph * 1.3);
  } else if(deco === 'ice'){
    for(let h = 0; h < 2; h++){   // flocons lointains, puis proches
      ctx.fillStyle = '#ffffff'; ctx.globalAlpha = h ? 0.85 : 0.6;
      for(const p of ambient) if((p.z > 0.65 ? 1 : 0) === h) grain(X(p), Y(p), p.k ? 1.9 + p.s * 0.6 : (0.8 + p.z * 1.1) * (0.5 + p.s * 0.5));
    }
  } else {
    ctx.lineWidth = 1;
    for(let h = 0; h < 2; h++){   // deux rideaux de pluie
      ctx.strokeStyle = h ? 'rgba(204,206,255,0.34)' : 'rgba(180,180,236,0.2)';
      for(const p of ambient) if(!p.k && (p.z > 0.65 ? 1 : 0) === h){ const x = X(p), y = Y(p), l = 5 + 9 * p.z; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - l * 0.28, y + l); ctx.stroke(); }
    }
    ctx.globalAlpha = 0.75;
    for(const p of ambient) if(p.k){ const pl = !boss && p.v % 2; put(pl ? S2_BITS.feather : S2_BITS.leaf, X(p), Y(p), pl ? 0.95 + p.s * 0.3 : 0.6 + p.s * 0.25, pl ? Math.sin(p.ph) * 0.55 : Math.sin(p.ph) * 0.8 + p.ph * 0.5); }
  }
  ctx.globalAlpha = 1; ctx.setTransform(m);
}
