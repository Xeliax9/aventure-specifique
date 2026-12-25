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
const S2D = {world:null, spr:new Map(), g:1, m:null, cv:null, cg:null, room:null, t:-1, cx:0, cy:0, by:0, age:0, cv2:null, cg2:null, demi:null, fait:false, n:0, neuf:0, jeu:null, salle:null};
toilesGardees(() => { S2D.cv = S2D.cg = S2D.cv2 = S2D.cg2 = S2D.demi = S2D.room = null; });

// ---- outils
// Le fond est composé dans une petite toile (2 pixels par unité au plus, la finesse des bandes : rien à gagner au-delà),
// puis posé d'un seul coup : sur un grand écran, chaque plan coûte ainsi 2 à 4 fois moins de pixels. Même image et même
// caméra (écran à plus de 60 Hz, XELIAX arrêté) : la toile est reposée telle quelle.
const S2_PAD = 8;                           // marge : les secousses de l'écran ne montrent pas de bord
function s2Background(deco, cx, cy, by){
  smallBack(S2_K, cx, cy, by, t => {
    skyFill(theme().sky, theme().sky);   // v0.10.01 (petits PC) : le même dégradé, en bande d'un pixel étirée (13e) : 1 à 4 ms de moins sans carte graphique
    S2_BG[deco](cx, cy, by, t);
  });
}
// Firefox juge chaque toile à partir de sa 10e peinture : si trop d'entre elles ont surtout chargé des images neuves, il la garde au
// processeur pour toujours. En entrant dans une salle, le décor vient d'être peint : tout est neuf, le fond y passait (50 à 80 ms
// par image, relu depuis la carte graphique). La toile du fond est donc changée toutes les 8 peintures au début de chaque salle
// (6 fois), jamais jugée ; après, les images du décor sont déjà sur la carte.
const FOND_VIE = 8, FOND_NEUF = 6;
function fondToile(c, g, w, h){   // la toile à peindre maintenant : la même, ou une neuve
  if(S2D.jeu !== DECOR.M || S2D.salle !== room){ S2D.jeu = DECOR.M; S2D.salle = room; S2D.neuf = FOND_NEUF; S2D.n = 0; }
  if(c && S2D.neuf > 0 && ++S2D.n > FOND_VIE){ S2D.n = 1; S2D.neuf--; c.width = c.height = 0; c = null; }
  if(!c){ c = document.createElement('canvas'); g = toileCtx(c, {alpha:false}); }
  if(c.width !== w || c.height !== h){ c.width = w; c.height = h; }
  return [c, g];
}
// paint(t) dessine tout le fond ; kMax = pixels par unité au plus (aussi utilisé par la saison 1 : 08c)
function smallBack(kMax, cx, cy, by, paint){
  // v0.10.01 (petits PC) : effets légers (LITE) : recomposée une image sur deux au plus (la précédente est reposée telle
  // quelle entre-temps) ; caméra immobile : une sur quatre (les nuages n'avancent que d'une fraction de pixel par image).
  // La toile a alors EXACTEMENT la finesse du canvas et se pose pixel pour pixel (une simple copie : 0,07 ms) ; avant, elle
  // était deux fois plus petite et l'agrandir avec lissage coûtait 1,1 ms par image, plus que tout ce qu'elle épargnait
  const m = ctx.getTransform(), sc = Math.hypot(m.a, m.b) || 1, S = decorSert(sc), lite = S.lite, k = S.k;   // S : les images de ce monde à cette finesse (08f)
  const net = k === sc && m.b === 0 && m.c === 0, pad = net ? Math.ceil(S2_PAD * k) : S2_PAD * k, w = Math.ceil(W * k + 2 * pad), h = Math.ceil(H * k + 2 * pad);
  if(!S2D.cv){ S2D.cv = document.createElement('canvas'); S2D.cg = toileCtx(S2D.cv, {alpha:false}); }
  const t = REDUCED ? 0 : frame;
  if(S2D.cv.width !== w || S2D.cv.height !== h){ S2D.cv.width = w; S2D.cv.height = h; S2D.room = null; }
  const compose = (g, t, x0, x1) => {   // peint le fond dans la toile de g, entre les pixels x0 et x1 (ou en entier)
    const prev = ctx; ctx = g;
    try{
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
      if(x1){ ctx.beginPath(); ctx.rect(x0, 0, x1 - x0, h); ctx.clip(); }
      ctx.setTransform(k, 0, 0, k, pad, pad); S2D.m = ctx.getTransform();
      ctx.globalAlpha = 1; ctx.imageSmoothingEnabled = !lite; paint(t);
    } finally { ctx.restore(); ctx = prev; }
  };
  const moved = S2D.cx !== cx || S2D.cy !== cy || S2D.by !== by;
  S2D.fait = false;
  if(DECOR.N && DECOR.N.lite && S2D.room === room){ S2D.demi = null; }   // effets légers en préparation (08f) : le dernier fond, tel quel
  else if(lite && S2D.room === room){
    // effets légers : la moitié gauche dans une image, la moitié droite dans la suivante, dans une seconde toile qui prend
    // alors la place de la première : le travail est égal d'une image à l'autre (avant : tout, puis rien, puis tout…)
    const D = S2D.demi, x = w >> 1;
    if(D){ S2D.demi = null; S2D.fait = true; paint = D.paint; const f0 = frame; frame = D.f; try{ compose(S2D.cg2, D.t, x, w); } finally { frame = f0; } [S2D.cv, S2D.cv2] = [S2D.cv2, S2D.cv]; [S2D.cg, S2D.cg2] = [S2D.cg2, S2D.cg]; S2D.t = D.t; S2D.cx = D.cx; S2D.cy = D.cy; S2D.by = D.by; S2D.age = 0; }
    else if(++S2D.age >= (moved ? 1 : 3) && (moved || S2D.t !== t)){
      [S2D.cv2, S2D.cg2] = fondToile(S2D.cv2, S2D.cg2, w, h);
      S2D.demi = {paint, t, f:frame, cx, cy, by}; S2D.fait = true; compose(S2D.cg2, t, 0, x);
    }
  } else if(S2D.room !== room || S2D.t !== t || moved){
    S2D.demi = null; [S2D.cv, S2D.cg] = fondToile(S2D.cv, S2D.cg, w, h); compose(S2D.cg, t);
    S2D.room = room; S2D.t = t; S2D.cx = cx; S2D.cy = cy; S2D.by = by; S2D.age = 0;
  }
  if(net){ ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(S2D.cv, Math.round(m.e) - pad, Math.round(m.f) - pad); ctx.setTransform(m); }
  else ctx.drawImage(S2D.cv, -pad / k, -pad / k, w / k, h / k);
}
// une image gardée : w × h unités, peinte par paint(g) à k pixels par unité
function s2Sprite(key, w, h, paint, k = S2_K){
  // v0.10.01 (petits PC) : effets légers : l'image est faite à la finesse de la petite toile du fond. Réduire une bande
  // de 1920 pixels à chaque image coûtait plus d'une milliseconde par plan sans carte graphique.
  if(DECOR.M.lite && S2D.m && S2D.m.a < k) k = Math.round(S2D.m.a * 100) / 100;
  let c = S2D.spr.get(key);
  if(!c){ c = decorToile(w * k, h * k); c.uw = w; c.uh = h; c.k = k; S2D.spr.set(key, c); }
  if(c.fait < c.tr) decorCuit(c, g => { g.setTransform(k, 0, 0, k, 0, 0); paint(g); });   // par tranches (08f)
  return c;
}
// pose une bande qui se répète : off = décalage de parallaxe, y = haut de la bande. Le raccord tombe pile sur un pixel
// de l'écran (pas de trait clair entre les deux morceaux).
// cut0, cut1 : ne peint que ces hauteurs (le reste est caché par un plan plus proche : autant de pixels en moins)
function s2Strip(c, off, y, a = 1, cut0 = -S2_PAD, cut1 = H + S2_PAD){
  if(y >= H + 8 || y + c.uh <= -8 || a <= 0.003) return;
  const m = S2D.m, k = m.a, p = (((off - 8) % S2_W) + S2_W) % S2_W, cut = Math.min(W + 8, S2_W - p - 8);
  const X0 = Math.round(m.e - 8 * k), Xc = Math.round(m.e + cut * k), X1 = Math.round(m.e + (W + 8) * k);
  const v0 = Math.max(0, cut0 - y), v1 = Math.min(c.uh, cut1 - y), s0 = v0 * c.k, sh = (v1 - v0) * c.k, Y0 = m.f + (y + v0) * k, Y1 = m.f + (y + v1) * k;
  if(v1 - v0 < 1) return;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = a;
  const near = DECOR.M.lite;   // v0.10.01 (petits PC) : effets légers : copie sans lissage (l'image est déjà à la bonne finesse : s2Sprite)
  if(near) ctx.imageSmoothingEnabled = false;
  if(Xc > X0) ctx.drawImage(c, p * c.k, s0, (cut + 8) * c.k, sh, X0, Y0, Xc - X0, Y1 - Y0);
  if(X1 > Xc) ctx.drawImage(c, 0, s0, (W + 8 - cut) * c.k, sh, Xc, Y0, X1 - Xc, Y1 - Y0);
  if(near) ctx.imageSmoothingEnabled = true;
  ctx.globalAlpha = 1; ctx.setTransform(m);
}
// un élément peint dans une bande : répété à gauche et à droite pour que la bande se raccorde (x, r : son centre et sa
// demi-largeur au plus, pour ne pas peindre les copies hors de la bande)
function s2Wrap(g, fn, x = 0, r = 1e4){ for(const d of [-S2_W, 0, S2_W]){ if(x + d + r < 0 || x + d - r > S2_W) continue; g.save(); g.translate(d, 0); fn(); g.restore(); } }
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
// ---- lumière (v0.10.01) : la source de chaque monde est dans LUMIERE (01c) ; tout est peint dans les images gardées
// colore seulement ce qui est déjà peint dans la bande (dégradé de haut en bas)
function s2Atop(g, y0, y1, stops, w = S2_W){ g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = s2Grad(g, y0, y1, stops); g.fillRect(-w, Math.min(y0, y1) - 900, w * 3, Math.abs(y1 - y0) + 1800); g.restore(); }
// liseré à l'intérieur d'une forme : la part que la même forme décalée de (dx, dy) ne couvre pas
function s2Rim(g, path, dx, dy, col){
  const q = new Path2D(); q.rect(-4000, -4000, 9000, 9000); q.addPath(path, new DOMMatrix([1, 0, 0, 1, dx, dy]));
  g.save(); g.clip(path, 'evenodd'); g.fillStyle = col; g.fill(q, 'evenodd'); g.restore();
}
// des bosses rondes (nuages, feuillages) : la crête, du côté de la lumière (C.lx, C.ly), est nette et claire ; l'autre bord
// se fond dans la masse
function s2Balls(g, all, C, light = C.light, mid = C.mid, base = C.base, body = true){
  if(body){ g.fillStyle = base; g.beginPath(); for(const [x, y, r] of all) s2Dot(g, x, y, r); g.fill(); }
  for(const [x, y, r] of all){
    const q = g.createLinearGradient(x + C.lx * r, y + C.ly * r, x - C.lx * r * 0.7, y - C.ly * r * 0.7);
    q.addColorStop(0, light); q.addColorStop(0.42, mid); q.addColorStop(1, rgba(base, 0));
    g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  }
}
// un banc de nuages : trois rangs de bosses, de plus en plus fondus dans la masse (C.base), de la ligne y0 jusqu'en bas
function s2Bank(g, y0, bottom, amp, r0, r1, seed, C){
  for(let row = 0; row < 3; row++){
    const L = [], all = [], sd = seed + row * 37, k = row * 0.36, yr = y0 + row * r1 * 0.72;
    for(let x = 0, i = 0; x < S2_W - 8; i++){ const r = (r0 + hash(i * 13 + sd) * (r1 - r0)) * (1 + row * 0.14); L.push([x, yr + s2Wave(x, sd) * amp + hash(i * 7 + sd) * 8, r]); x += r * 0.86; }
    for(const d of [-S2_W, 0, S2_W]) for(const [x, y, r] of L) if(x + d > -80 && x + d < S2_W + 80) all.push([x + d, y, r]);
    const base = mixHex(C.deep || C.base, C.base, row / 2);
    g.fillStyle = base; g.beginPath(); for(const [x, y, r] of all) g.rect(x - r * 0.9, y, r * 1.8, bottom - y); g.fill();
    s2Balls(g, all, C, mixHex(C.light, C.base, k), mixHex(C.mid, C.base, k), base);
  }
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
// soleil à gauche : dessus clairs et chauds, dessous violets ; les îles lointaines tirent vers la couleur du ciel
const S2_ISLE_NEAR = {rock:'#dcb9ee', rock2:'#a582d8', deep:'#7f60bd', rim:'rgba(255,240,226,0.75)', grass:'#e3c4f4', light:'#fff6f0', leaf:'#cf8fdc', leaf2:'#ffdcec', leafD:'#a56cc8', house:'#fff0ee', houseD:'#cba6e2', roof:'#e88fc0', roofD:'#b768b4', win:'#8f62c0'};
const S2_ISLE_FAR = {rock:'#e6c2f8', rock2:'#d0a8f0', deep:'#bd96ea', rim:'rgba(255,240,240,0.5)', grass:'#ecd2fc', light:'#fbeafc', leaf:'#ddb4f2', leaf2:'#f4d6f8', leafD:'#c99eea', house:'#f6e2fb', houseD:'#dcbdf2', roof:'#e8b4e6', roofD:'#d09ce0', win:'#c096e4'};
function s2PaintIsland(g, v, P, flip){
  // île de 150 × 130, l'herbe à y = 52
  if(v === 2){   // une cascade qui s'évapore avant d'arriver en bas
    g.fillStyle = s2Grad(g, 52, 126, [[0, 'rgba(255,255,255,0.8)'], [1, 'rgba(255,255,255,0)']]);
    g.beginPath(); g.moveTo(112, 52); g.quadraticCurveTo(124, 52, 124, 64); g.lineTo(127, 126); g.lineTo(115, 126); g.lineTo(116, 66); g.quadraticCurveTo(116, 58, 108, 57); g.closePath(); g.fill();
  }
  const R = new Path2D(); R.moveTo(18, 53);
  R.bezierCurveTo(24, 70, 36, 70, 42, 82); R.bezierCurveTo(48, 92, 50, 88, 56, 98); R.bezierCurveTo(62, 112, 68, 120, 74, 121);
  R.bezierCurveTo(80, 118, 80, 102, 88, 94); R.bezierCurveTo(96, 88, 98, 78, 108, 74); R.bezierCurveTo(118, 70, 126, 64, 132, 53); R.closePath();
  const q = g.createLinearGradient(24, 0, 122, 0); q.addColorStop(0, P.rock); q.addColorStop(0.42, P.rock2); q.addColorStop(1, P.deep);
  g.fillStyle = q; g.fill(R);
  g.save(); g.clip(R);
  // des pans de roche : une face au soleil, une face à l'ombre
  for(const [x, w, y] of [[30, 13, 60], [50, 14, 64], [70, 12, 60], [88, 14, 63], [108, 13, 60]]){
    g.globalAlpha = 0.5; g.fillStyle = P.rock; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w * 0.5, y - 4); g.lineTo(x + w * 0.42 + (75 - x) * 0.16, 104); g.lineTo(x + (75 - x) * 0.3, 92); g.closePath(); g.fill();
    g.fillStyle = P.deep; g.beginPath(); g.moveTo(x + w * 0.5, y - 4); g.lineTo(x + w, y + 3); g.lineTo(x + w * 0.8 + (75 - x) * 0.3, 96); g.lineTo(x + w * 0.42 + (75 - x) * 0.16, 104); g.closePath(); g.fill();
  }
  g.globalAlpha = 1;
  g.fillStyle = s2Grad(g, 54, 70, [[0, rgba(P.deep, 0.75)], [1, rgba(P.deep, 0)]]); g.fillRect(0, 50, 150, 22);   // l'ombre de l'herbe
  g.restore(); s2Rim(g, R, 1.6, 0.6, P.rim);
  // herbe : dessus bombé, bord qui déborde en festons
  const G = new Path2D(); G.moveTo(14, 54); G.quadraticCurveTo(34, 43, 75, 42); G.quadraticCurveTo(116, 43, 136, 54);
  for(let i = 0; i < 9; i++){ const x = 136 - i * 13.6; G.quadraticCurveTo(x - 6.8, 62 + hash(i + v * 9) * 7, x - 13.6, 55); }
  G.closePath(); g.fillStyle = s2Grad(g, 43, 64, [[0, P.light], [0.42, P.grass], [1, P.rock2]]); g.fill(G); s2Rim(g, G, 1, 1.4, P.rim);
  const shadow = (x, y, w) => { g.fillStyle = rgba(P.deep, 0.42); g.beginPath(); g.ellipse(x + w * 0.62, y, w, 2, 0.05, 0, TAU); g.fill(); };   // ombre portée, vers la droite
  const tree = (x, y, s) => {
    shadow(x, y + 0.6, 11 * s);
    g.fillStyle = P.deep; g.fillRect(x - 1.5 * s, y - 14 * s, 3 * s, 15 * s);
    s2Balls(g, [[x + 2.5 * s, y - 24 * s, 7 * s], [x - 4 * s, y - 21 * s, 6.5 * s], [x + 7 * s, y - 16 * s, 6.5 * s], [x + 1 * s, y - 16 * s, 6.5 * s], [x - 7 * s, y - 14 * s, 5.5 * s]], {lx:-0.6, ly:-0.8}, P.leaf2, P.leaf, P.leafD);
  };
  const wall = (x0, x1) => { const h = g.createLinearGradient(x0, 0, x1, 0); h.addColorStop(0, P.house); h.addColorStop(0.5, P.house); h.addColorStop(1, P.houseD); return h; };
  const roof = (x0, x1) => { const h = g.createLinearGradient(x0, 0, x1, 0); h.addColorStop(0, mixHex(P.roof, P.light, 0.4)); h.addColorStop(0.4, P.roof); h.addColorStop(1, P.roofD); return h; };
  if(v === 0){   // la petite boulangerie, sa cheminée
    shadow(84, 46, 20);
    g.fillStyle = wall(62, 88); g.fillRect(62, 28, 26, 17); g.fillStyle = wall(80, 85); g.fillRect(80, 14, 5, 12);
    g.fillStyle = rgba(P.houseD, 0.8); g.fillRect(62, 29, 26, 3);
    g.fillStyle = roof(57, 93); g.beginPath(); g.moveTo(57, 30); g.quadraticCurveTo(60, 17, 75, 15); g.quadraticCurveTo(90, 17, 93, 30); g.closePath(); g.fill();
    g.fillStyle = P.win; g.fillRect(67, 34, 5, 6); g.beginPath(); g.arc(80, 37, 3.4, Math.PI, 0); g.lineTo(83.4, 45); g.lineTo(76.6, 45); g.fill();
    tree(40, 49, 0.9); tree(108, 49, 0.7);
  } else if(v === 1){   // le moulin (ses ailes tournent : s2Isles)
    shadow(82, 46, 16);
    g.fillStyle = wall(65, 84); g.beginPath(); g.moveTo(64, 45); g.lineTo(67, 14); g.lineTo(81, 14); g.lineTo(84, 45); g.closePath(); g.fill();
    g.fillStyle = roof(65, 83); g.beginPath(); g.arc(74, 14, 8.5, Math.PI, 0); g.closePath(); g.fill();
    g.fillStyle = P.win; g.fillRect(71.5, 32, 5, 13);
    tree(104, 49, 0.85); tree(36, 51, 0.65);
  } else { tree(72, 45, 0.75); tree(50, 47, 1.15); tree(92, 48, 0.95); }
  // île retournée : c'est la pointe de roche qui regarde le ciel, l'herbe est dans l'ombre
  if(flip) s2Atop(g, 20, 118, [[0, 'rgba(122,84,190,0.42)'], [0.45, 'rgba(122,84,190,0.2)'], [0.7, 'rgba(255,240,226,0.08)'], [1, 'rgba(255,240,226,0.5)']], 150);
  else s2Atop(g, 60, 122, [[0, 'rgba(122,84,190,0)'], [1, 'rgba(255,190,232,0.38)']], 150);   // rebond rose des nuages, par-dessous
}
const s2Isle = (P, id, v, flip) => s2Sprite(`isle${id}${v}${flip ? 'r' : ''}`, 150, 130, g => s2PaintIsland(g, v, P, flip), id === 'n' ? 3 : S2_K);
function s2Isles(cx, by, t, f, step, base, sc, P, id, seed){
  const off = cx * f, first = Math.floor(off / step) - 1;
  for(let k = first; k * step - off < W + 20; k++){
    const flip = hash(k * 5 + seed) < 0.5, s = sc * (0.85 + hash(k * 3 + seed) * 0.3), v = ((k + seed) % 3 + 3) % 3;
    const x = k * step - off + hash(k * 7 + seed) * step * 0.4;
    const y = base + (flip ? -62 : 20) + hash(k * 11 + seed) * 60 + by * f * 1.4 + Math.sin(t * 0.012 + k) * 4;
    if(x > W || x + 150 * s < 0) continue;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, flip ? -s : s);
    ctx.drawImage(s2Isle(P, id, v, flip), 0, -65, 150, 130);
    if(v === 1){   // les ailes du moulin
      ctx.translate(74, -49); ctx.rotate(t * 0.008 + k); ctx.strokeStyle = P.light; ctx.lineWidth = 3.2; ctx.lineCap = 'butt';
      ctx.beginPath(); for(let i = 0; i < 4; i++){ const a = i * TAU / 4, c1 = Math.cos(a), s1 = Math.sin(a); ctx.moveTo(c1 * 3, s1 * 3); ctx.lineTo(c1 * 17, s1 * 17); } ctx.stroke();
    }
    ctx.restore();
  }
}
// trois petits nuages ronds, au ventre fondu
const S2_PUFFS = [[[30, 38, 14], [96, 36, 14], [74, 24, 17], [50, 28, 20]], [[26, 40, 11], [66, 36, 13], [44, 32, 16]], [[24, 40, 12], [106, 40, 10], [86, 30, 16], [64, 22, 18], [42, 30, 17]]];
const S2_SKY_L = {lx:-0.62, ly:-0.7};
function s2Puff(i){
  return s2Sprite('puff' + i, 130, 60, g => {
    s2Balls(g, S2_PUFFS[i], S2_SKY_L, '#fffaf2', '#fbe6fb', '#dcbcf4');
    s2Atop(g, 26, 50, [[0, 'rgba(196,150,236,0)'], [1, 'rgba(186,140,232,0.75)']], 130);
    s2Fade(g, 34, 52, 130); g.clearRect(0, 52, 130, 8);
  }, 3);
}
// un astre et son halo, en une image de 2R × 2R
function s2Sun(key, R, r, disc, edge, rgb, a){
  return s2Sprite(key, R * 2, R * 2, g => {
    let q = g.createRadialGradient(R, R, r * 0.8, R, R, R);
    for(const [t, k] of [[0, 1], [0.12, 0.62], [0.3, 0.32], [0.6, 0.1], [1, 0]]) q.addColorStop(t, `rgba(${rgb},${a * k})`);
    g.fillStyle = q; g.fillRect(0, 0, R * 2, R * 2);
    q = g.createRadialGradient(R - r * 0.2, R - r * 0.2, r * 0.2, R, R, r); q.addColorStop(0, disc); q.addColorStop(0.7, disc); q.addColorStop(1, edge);
    g.fillStyle = q; g.beginPath(); g.arc(R, R, r, 0, TAU); g.fill();
  }, 1.5);
}
// des rais de lumière en éventail depuis (x, y) : [angle, demi-ouverture, force]
function s2Fan(g, x, y, len, r0, rgb, L){
  for(const [an, op, a] of L) for(let i = 0; i < 5; i++){   // cinq pinceaux de plus en plus étroits : bords doux
    const o = op * (1 - i * 0.18), q = g.createRadialGradient(x, y, r0, x, y, len);
    q.addColorStop(0, `rgba(${rgb},0)`); q.addColorStop(0.15, `rgba(${rgb},${a / 5})`); q.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = q; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(an - o) * len, y + Math.sin(an - o) * len); g.lineTo(x + Math.cos(an + o) * len, y + Math.sin(an + o) * len); g.closePath(); g.fill();
  }
}
function s2Sky(cx, cy, by, t){
  const sx = 150 - cx * 0.02, sy = 84 + by * 0.2;
  // le soleil, son halo et ses rayons très doux entre les nuages : une seule image
  const c = s2Sprite('soleil', 460, 330, g => {
    g.drawImage(s2Sun('halo', 150, 26, '#fffdf2', '#ffeccb', '255,238,212', 0.85), 0, 0, 300, 300);
    s2Fan(g, 150, 150, 330, 26, '255,244,220', [[0.1, 0.07, 0.2], [0.42, 0.11, 0.32], [0.78, 0.07, 0.26], [1.08, 0.1, 0.3]]);
    s2Fade(g, 230, 330, 460);
  }, 1.5);
  ctx.drawImage(c, sx - 150, sy - 150, 460, 330);
  // le plafond de nuages, la tête en bas, et son jumeau tout au fond de l'horizon
  s2Strip(s2Sprite('roofFar', S2_W, 150, g => { g.translate(0, 150); g.scale(1, -1); s2Bank(g, 72, 150, 14, 16, 34, 5, {lx:-0.4, ly:-0.85, light:'#9482f2', mid:'#ad9bff', base:'#bba8ff'}); s2Fade(g, 84, 150); }), cx * 0.04 + t * 0.03, -34 + by * 0.05);
  s2Strip(s2Sprite('seaFar', S2_W, 190, g => { s2Bank(g, 56, 190, 16, 16, 36, 2, {...S2_SKY_L, light:'#ffe9f6', mid:'#f9d0fb', deep:'#e6b2f7', base:'#f0c0fa'}); s2Fade(g, 70, 180); g.clearRect(0, 180, S2_W, 10); }), cx * 0.05 + t * 0.02, 178 + by * 0.12, 1, undefined, 332 + by * 0.3);
  s2Isles(cx, by, t, 0.09, 250, 150, 0.62, S2_ISLE_FAR, 'f', 3);
  for(let i = 0; i < 6; i++){
    const f = 0.06 + hash(i * 17 + 9) * 0.12, span = W + 300, s = 0.6 + hash(i * 19 + 1) * 0.6;
    const x = ((((hash(i * 7 + 4) * 0.6 + i) * span / 6 - cx * f + t * (0.05 + f * 0.25)) % span) + span) % span - 150;
    ctx.globalAlpha = 0.6 + 0.3 * hash(i * 5); ctx.drawImage(s2Puff(i % 3), x, 26 + hash(i * 13 + 2) * 210 + by * 0.25, 130 * s, 60 * s);
  }
  ctx.globalAlpha = 1;
  s2Isles(cx, by, t, 0.2, 390, 205, 1.05, S2_ISLE_NEAR, 'n', 8);
  s2Birds(cx, by, t, 5, 110, 'rgba(116,74,168,0.6)', S2D.g < 0);
  // la mer de nuages proche, et les franges qui pendent du plafond
  s2Strip(s2Sprite('roof', S2_W, 110, g => { g.translate(0, 110); g.scale(1, -1); s2Bank(g, 60, 110, 12, 14, 28, 9, {lx:-0.4, ly:-0.85, light:'#a08cf4', mid:'#c2aeff', base:'#d3c2ff'}); s2Fade(g, 74, 110); }), cx * 0.1 - t * 0.04, -42 + by * 0.08);
  s2Strip(s2Sprite('sea', S2_W, 170, g => s2Bank(g, 50, 170, 12, 16, 34, 7, {...S2_SKY_L, light:'#fffaf4', mid:'#fde0f6', deep:'#dfaeee', base:'#efc2f4'})), cx * 0.14 - t * 0.03, 258 + by * 0.3);
}

// =====================================================================
//  MONDE 2 — LES GORGES : buttes et arche dans la poussière chaude, parois roses, soleil à gauche
// =====================================================================
// la roche au soleil : lit = face éclairée, mid, dark = face à l'ombre (tournée à droite), hi = arête, lo = creux
const S2_ROCK_FAR = {lit:'#fbc79a', mid:'#f3b08a', dark:'#e39a84', hi:'rgba(255,240,208,0.36)', lo:'rgba(206,122,108,0.2)'};
const S2_ROCK_MID = {lit:'#f6b184', mid:'#e59272', dark:'#cc7f72', hi:'rgba(255,232,190,0.42)', lo:'rgba(164,80,82,0.26)'};
const S2_ROCK_WALL = {lit:'#eeac88', mid:'#d58d78', dark:'#b0706f', hi:'rgba(255,228,188,0.4)', lo:'rgba(134,62,76,0.3)'};
// des strates en relief : larges bandes douces, puis des corniches qui s'amincissent aux deux bouts (arête au soleil,
// creux à l'ombre juste dessous) ; Y = [[y, épaisseur], …]
function s2Strata(g, x0, x1, Y, seed, C){
  const w = x1 - x0;
  Y.forEach(([y, h], i) => {
    const s = i * 31 + seed, a = (hash(s) - 0.5) * 8;
    if(i % 2){ g.globalAlpha = 0.32; g.fillStyle = C.lo; g.beginPath(); g.moveTo(x0, y); g.quadraticCurveTo(x0 + w / 2, y + a, x1, y); g.lineTo(x1, y + h); g.quadraticCurveTo(x0 + w / 2, y + h + a, x0, y + h); g.closePath(); g.fill(); g.globalAlpha = 1; }
    const n = 1 + Math.round(w / 110);
    for(let j = 0; j < n; j++){
      const u = x0 + (j + hash(s + j * 7) * 0.7 - 0.15) * w / n, l = w / n * (0.45 + hash(s + j * 11) * 0.5), v = y + a * 0.5 + hash(s + j * 5) * 3, e = 2.5 + hash(s + j * 13) * 4, m = u + l * (0.25 + hash(s + j * 17) * 0.4);
      g.fillStyle = C.lo; g.beginPath(); g.moveTo(u, v); g.lineTo(u + l, v + 1); g.quadraticCurveTo(m + l * 0.2, v + e * 0.8, m, v + e + 1); g.quadraticCurveTo(u + l * 0.12, v + e * 0.7, u, v); g.fill();
      g.fillStyle = C.hi; g.beginPath(); g.moveTo(u, v); g.quadraticCurveTo(m, v - 1.8, u + l, v + 1); g.quadraticCurveTo(m, v + 0.4, u, v); g.fill();
    }
  });
}
const s2Layers = (y0, y1, seed, a, b) => { const Y = []; for(let y = y0, i = 0; y < y1; i++){ const h = a + hash(i * 7 + seed) * b; Y.push([y, h]); y += h + 4 + hash(i * 3 + seed) * 6; } return Y; };
// une butte : sommet plat, épaules en gradins, pied qui s'élargit ; face au soleil à gauche, face à l'ombre à droite
function s2Butte(g, x, w, top, bottom, seed, C){
  const side = d => {
    const p = []; let off = 0;
    for(let i = 0; i <= 7; i++){ const y = top + (bottom - top) * Math.pow(i / 7, 1.2); p.push([x + d * (w / 2 + off), y]); off += (hash(i * 3 + seed + d) < 0.5 ? 1.5 : 6) * (1 + i * 0.35); p.push([x + d * (w / 2 + off), y + 5]); }
    return p;
  };
  const L = side(-1), R = side(1), B = new Path2D(), H1 = bottom - top;
  B.moveTo(L[0][0] + 5, top - 3); for(const p of L) B.lineTo(p[0], p[1]); B.lineTo(R[R.length - 1][0], bottom); for(let i = R.length - 1; i >= 0; i--) B.lineTo(R[i][0], R[i][1]); B.lineTo(R[0][0] - 5, top - 3); B.closePath();
  g.save(); g.clip(B);
  const q = g.createLinearGradient(x - w * 0.6, 0, x + w * 0.5, 0); q.addColorStop(0, C.lit); q.addColorStop(1, C.mid); g.fillStyle = q; g.fillRect(x - w * 3, top - 8, w * 6, H1 + 10);
  // des contreforts : chaque pli a son côté clair et son côté sombre
  const n = Math.max(2, Math.round(w / 26));
  for(let i = 0; i < n; i++){
    const u = x - w / 2 + (i + 0.35 + hash(i * 9 + seed) * 0.4) * w / n, y = top + 8 + hash(i * 5 + seed) * H1 * 0.2, d = (u - x) / w * 40;
    g.globalAlpha = 0.5; g.fillStyle = C.dark; g.beginPath(); g.moveTo(u, y); g.lineTo(u + 5 + w * 0.05, y + H1 * 0.2); g.lineTo(u + d + 9 + w * 0.09, bottom); g.lineTo(u + d, bottom); g.lineTo(u + d * 0.4 - 2, y + H1 * 0.45); g.closePath(); g.fill();
  }
  g.globalAlpha = 1;
  // la grande face à l'ombre
  g.fillStyle = C.dark; g.beginPath(); g.moveTo(x + w * 0.2, top - 6);
  for(let i = 0; i <= 8; i++) g.lineTo(x + w * (0.2 + (hash(i * 5 + seed) - 0.5) * 0.18) + i * w * 0.02, top + H1 * i / 8);
  g.lineTo(x + w * 3, bottom); g.lineTo(x + w * 3, top - 6); g.closePath(); g.fill();
  s2Strata(g, x - w * 0.5 - 60, x + w * 0.5 + 60, s2Layers(top + 7, bottom, seed, 9, 16), seed, C);
  g.restore();
  s2Rim(g, B, 1.6, 1.4, C.hi);
}
function s2PaintFarCanyon(g){
  [[60, 120, 70], [190, 46, 40], [330, 170, 92], [480, 60, 58], [590, 34, 88], [710, 150, 48], [850, 90, 84]]
    .forEach(([x, w, top], i) => s2Wrap(g, () => s2Butte(g, x, w, top, 260, i * 31 + 4, S2_ROCK_FAR), x, w * 0.5 + 100));
  s2Atop(g, 60, 230, [[0, 'rgba(255,214,160,0)'], [1, 'rgba(255,226,180,0.8)']]);   // la poussière monte du fond
  s2Fade(g, 140, 260);
}
function s2PaintMidCanyon(g){
  const C = S2_ROCK_MID;
  // les buttes d'abord : l'arche porte son ombre sur sa voisine
  [[520, 70, 120], [615, 120, 78], [830, 44, 64], [905, 70, 134]].forEach(([x, w, top], i) => s2Wrap(g, () => s2Butte(g, x, w, top, 330, i * 17 + 9, C), x, w * 0.5 + 100));
  s2Wrap(g, () => {   // une grande arche de pierre
    const A = new Path2D(); A.moveTo(90, 330); A.bezierCurveTo(98, 250, 84, 190, 110, 138); A.bezierCurveTo(130, 92, 200, 74, 262, 84); A.bezierCurveTo(330, 92, 352, 150, 350, 210); A.bezierCurveTo(350, 260, 362, 300, 374, 330); A.closePath();
    A.moveTo(296, 330); A.bezierCurveTo(300, 250, 304, 190, 276, 152); A.bezierCurveTo(250, 122, 196, 122, 172, 156); A.bezierCurveTo(150, 196, 160, 260, 152, 330); A.closePath();
    // l'épaisseur de la voûte, à l'ombre : la même ouverture vue de biais
    g.save(); g.beginPath(); g.moveTo(296, 330); g.bezierCurveTo(300, 250, 304, 190, 276, 152); g.bezierCurveTo(250, 122, 196, 122, 172, 156); g.bezierCurveTo(150, 196, 160, 260, 152, 330); g.closePath(); g.clip();
    const I = new Path2D(); I.rect(100, 60, 240, 280); I.moveTo(320, 330); I.lineTo(320, 200); I.bezierCurveTo(296, 150, 216, 130, 190, 172); I.bezierCurveTo(168, 208, 178, 268, 170, 330); I.closePath();
    g.fillStyle = '#a95f62'; g.fill(I, 'evenodd'); g.restore();
    g.save(); g.clip(A, 'evenodd');
    const q = g.createLinearGradient(84, 0, 366, 0); q.addColorStop(0, C.lit); q.addColorStop(0.5, C.mid); q.addColorStop(1, '#d07f6c'); g.fillStyle = q; g.fillRect(70, 60, 320, 280);
    g.fillStyle = C.dark; g.beginPath(); g.moveTo(312, 60);   // pied droit : tourné à l'ombre
    for(let i = 0; i <= 8; i++) g.lineTo(326 + (hash(i * 5 + 3) - 0.5) * 12 + i * 1.5, 90 + i * 30);
    g.lineTo(400, 330); g.lineTo(400, 60); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(134, 170); for(let i = 0; i <= 5; i++) g.lineTo(134 + (hash(i * 9 + 2) - 0.5) * 9, 170 + i * 32); g.lineTo(180, 330); g.lineTo(180, 150); g.closePath(); g.globalAlpha = 0.6; g.fill(); g.globalAlpha = 1;
    // l'ombre que la voûte jette en biais sur le pied droit
    g.fillStyle = 'rgba(150,72,82,0.5)'; g.beginPath(); g.moveTo(270, 140); g.lineTo(330, 214); g.lineTo(330, 268); g.lineTo(290, 222); g.closePath(); g.fill();
    s2Strata(g, 78, 384, s2Layers(94, 330, 5, 10, 16), 5, C);
    g.restore(); s2Rim(g, A, 2, 1.8, C.hi);
  }, 230, 160);
  s2Wrap(g, () => {   // un village troglodyte : quelques fenêtres allumées dans la grande butte, et son échelle
    for(const [x, y] of [[586, 118], [600, 116], [618, 119], [592, 146], [610, 148], [628, 145]]){
      g.fillStyle = 'rgba(128,50,62,0.7)'; g.beginPath(); g.arc(x, y, 3.6, Math.PI, 0); g.lineTo(x + 3.6, y + 5); g.lineTo(x - 3.6, y + 5); g.closePath(); g.fill();
      if(hash(x) < 0.6){ g.fillStyle = 'rgba(255,232,160,0.9)'; g.beginPath(); g.arc(x, y, 2, Math.PI, 0); g.lineTo(x + 2, y + 4); g.lineTo(x - 2, y + 4); g.closePath(); g.fill(); }
    }
    g.strokeStyle = 'rgba(128,50,62,0.5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(603, 124); g.lineTo(601, 150); g.moveTo(607, 124); g.lineTo(605, 150);
    for(let y = 127; y < 150; y += 4){ g.moveTo(602.6, y); g.lineTo(606.4, y); }
    g.stroke();
  });
  s2Atop(g, 130, 320, [[0, 'rgba(255,206,150,0)'], [1, 'rgba(255,220,170,0.75)']]);
  s2Fade(g, 210, 330);
}
// les parois proches : bande qui se répète aussi en hauteur (on grimpe longtemps dans ce monde)
const S2_WALL_H = 720;                      // (un écran de plus dans la bande : elle se pose en un morceau)
function s2PaintWalls(g){
  const n = 24, st = S2_WALL_H / n, tot = S2_WALL_H + H + 24, C = S2_ROCK_WALL;
  for(const [x, w, seed] of [[70, 150, 2], [430, 96, 7], [745, 176, 5]]){
    const Y = s2Layers(4, S2_WALL_H - 38, seed, 12, 24);   // aucun banc ne traverse la couture
    s2Wrap(g, () => {
      // le contour déborde en haut et en bas de la bande : pas de liseré à la couture
      const edge = (d, i) => x + d * (w / 2 + (hash(((i + n) % n) * 11 + seed + d * 40) - 0.5) * 17 + Math.sin(i / n * TAU * 2 + seed + d) * 10);
      const E = new Path2D(), F = new Path2D(), i1 = Math.ceil(tot / st) + 1; E.moveTo(edge(-1, -1), -st); F.moveTo(edge(-1, -1), -st);
      for(let i = -1; i <= i1; i++) for(const q of [E, F]){ q.lineTo(edge(-1, i), i * st); q.lineTo(edge(-1, i) - 2, i * st + st * 0.72); }
      for(let i = i1; i >= -1; i--){ E.lineTo(edge(1, i) + 2, i * st + st * 0.72); E.lineTo(edge(1, i), i * st); }
      E.closePath();
      g.save(); g.clip(E);
      const q = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0); q.addColorStop(0, C.lit); q.addColorStop(0.55, C.mid); q.addColorStop(1, mixHex(C.mid, C.dark, 0.5));
      g.fillStyle = q; g.fillRect(x - w, 0, w * 2, tot);
      for(let p = 0; p < tot; p += S2_WALL_H) for(let i = 0; i < 9; i++){   // grands pans verticaux cassés
        const u = x + (hash(i * 7 + seed) - 0.55) * w * 0.8, y = p + i * 80 + hash(i * 3 + seed) * 20, h = 44 + hash(i * 5 + seed) * 34, a = 8 + hash(i * 11 + seed) * 14;
        g.globalAlpha = 0.42; g.fillStyle = C.dark; g.beginPath(); g.moveTo(u, y); g.lineTo(u + a, y + h * 0.18); g.lineTo(u + a * 0.8, y + h); g.lineTo(u - 2, y + h * 0.86); g.closePath(); g.fill();
        g.globalAlpha = 0.3; g.fillStyle = C.lit; g.beginPath(); g.moveTo(u, y); g.lineTo(u - 2, y + h * 0.86); g.lineTo(u - a * 0.7, y + h * 0.7); g.lineTo(u - a * 0.6, y + h * 0.1); g.closePath(); g.fill();
      }
      g.globalAlpha = 1; g.fillStyle = C.dark; g.beginPath(); g.moveTo(x + w, -st);   // la face à l'ombre
      for(let i = -1; i <= i1; i++){ const u = x + w * (0.24 + (hash(((i + n) % n) * 13 + seed) - 0.5) * 0.16); g.lineTo(u, i * st); g.lineTo(u + 3, i * st + st * 0.7); }
      g.lineTo(x + w, i1 * st); g.closePath(); g.fill();
      for(let p = 0; p < tot; p += S2_WALL_H) s2Strata(g, x - w * 0.5 - 24, x + w * 0.5 + 24, Y.map(([y, h]) => [y + p, h]), seed, C);
      g.strokeStyle = C.hi; g.lineWidth = 4.8; g.stroke(F); g.restore();   // l'arête au soleil
    }, x, w * 0.5 + 30);
  }
}
function s2PaintRays(g){
  // rais de lumière rasante, du haut à gauche vers le bas à droite
  for(const [x, w, a] of [[40, 46, 0.5], [130, 20, 0.35], [420, 70, 0.45], [660, 30, 0.5], [730, 14, 0.3]]) s2Wrap(g, () => {
    g.transform(1, 0, 0.62, 1, x, 0);
    const q = g.createLinearGradient(0, 0, w, 0);
    q.addColorStop(0, 'rgba(255,240,196,0)'); q.addColorStop(0.35, `rgba(255,240,196,${a})`); q.addColorStop(0.65, `rgba(255,240,196,${a})`); q.addColorStop(1, 'rgba(255,240,196,0)');
    g.fillStyle = q; g.fillRect(0, 0, w, 420);
  });
  s2Fade(g, 100, 390); g.clearRect(0, 390, S2_W, 10);
}
function s2Canyon(cx, cy, by, t){
  const sx = 218 - cx * 0.02, sy = 104 + by * 0.12;
  ctx.drawImage(s2Sun('sun', 230, 32, '#fffbe6', '#ffeeb8', '255,238,190', 0.95), sx - 230, sy - 230, 460, 460);
  s2Strip(s2Sprite('far', S2_W, 260, s2PaintFarCanyon), cx * 0.05, 120 + by * 0.2);
  s2Strip(s2Sprite('mid', S2_W, 330, s2PaintMidCanyon), cx * 0.12, 60 + by * 0.34);
  const wall = s2Sprite('walls', S2_W, S2_WALL_H + H + 24, s2PaintWalls), wy = -((((cy * 0.3) % S2_WALL_H) + S2_WALL_H) % S2_WALL_H) - S2_PAD;
  s2Strip(wall, cx * 0.26, wy);
  s2Strip(s2Sprite('rays', S2_W, 400, s2PaintRays), cx * 0.08, -10, 0.46 + 0.12 * Math.sin(t * 0.009));
  s2Birds(cx, by, t, 3, 92, 'rgba(120,44,44,0.6)', false);
}

// =====================================================================
//  MONDE 3 — LE GLACIER : rideaux d'aurore, vraies montagnes, vallée de brume et sapins ronds sous la neige
// =====================================================================
// le fond tire vers le bleu canard et l'indigo : les blocs de glace, gris-bleu clair, se détachent
function s2PaintAurora(g, seed, c0, c1, c2){
  // un rideau de rayons verticaux : la frange du bas est vive, le haut se perd dans la nuit
  const q = s2Grad(g, -100, 14, [[0, `rgba(${c2},0)`], [0.4, `rgba(${c2},0.5)`], [0.74, `rgba(${c1},0.85)`], [0.9, `rgba(${c0},1)`], [1, `rgba(${c0},0)`]]);
  for(let x = 0; x < S2_W; x += 1.5){
    const n = s2Wave(x, seed, 2, 5, 9), r = s2Wave(x, seed + 3, 31, 47, 83), big = s2Wave(x, seed + 1, 3, 4, 7);
    g.save(); g.translate(x, 128 + n * 22); g.scale(1, 0.75 + 0.35 * big + r * 0.14);
    g.globalAlpha = clamp(0.42 + big * 0.5, 0.04, 1) * (0.62 + r * 0.38); g.fillStyle = q; g.fillRect(0, -100, 1.6, 114); g.restore();
  }
}
// une chaîne : chaque sommet a un pan éclairé et un pan à l'ombre, des arêtes secondaires, la neige qui descend en langues
function s2Range(g, n, h0, h1, base, seed, C){
  const P = [], N = 6;
  for(let i = 0; i < n; i++) P.push({x:(i + hash(i * 9 + seed) * 0.7) * S2_W / n, h:h0 + hash(i * 5 + seed) * (h1 - h0), i});
  P.sort((a, b) => b.h - a.h);
  for(const p of P) s2Wrap(g, () => {
    const w = p.h * (0.95 + hash(p.i * 3 + seed) * 0.35), y0 = base - p.h, s = p.i * 50 + seed, M = new Path2D();
    const slope = d => { const a = []; for(let i = 1; i <= N; i++) a.push([p.x + d * w * Math.pow(i / N, 0.94) + (hash(s + i * 7 + d) - 0.5) * 12, y0 + p.h * Math.pow(i / N, 1.12) + (hash(s + i * 3 + d) - 0.5) * 8]); return a; };
    const L = slope(-1), R = slope(1), rx = i => p.x + 2 + (hash(s + i * 13) - 0.42) * 9 * i, ry = i => y0 + p.h * i / N;   // l'arête, du sommet au pied
    M.moveTo(p.x - 3, y0 + 1); M.lineTo(p.x + 2, y0); for(const q of R) M.lineTo(q[0], q[1]);
    M.lineTo(R[N - 1][0], base + 60); M.lineTo(L[N - 1][0], base + 60); for(let i = N - 1; i >= 0; i--) M.lineTo(L[i][0], L[i][1]); M.closePath();
    g.save(); g.clip(M);
    g.fillStyle = s2Grad(g, y0 + p.h * 0.3, base, [[0, C.rock], [1, C.haze]]); g.fillRect(p.x - w - 40, y0 - 10, w * 2 + 80, p.h + 80);
    // neige : couvre le haut, bord bas cassé en pans larges et inégaux
    g.fillStyle = s2Grad(g, y0, y0 + p.h * 0.7, [[0, C.snow], [1, C.snow2]]); g.beginPath(); g.moveTo(p.x - w, y0 - 5); g.lineTo(p.x - w, y0 + p.h * 0.62);
    for(let i = 0, x = p.x - w; x < p.x + w; i++){
      const a = w * (0.12 + hash(s + i * 19) * 0.18), k = 1 - Math.abs(x - p.x) / w * 0.35;   // la limite des neiges suit un peu la pente
      g.lineTo(x + a * 0.3, y0 + p.h * (0.58 + hash(s + i * 7) * 0.2) * k); g.lineTo(x + a * 0.55, y0 + p.h * (0.52 + hash(s + i * 11) * 0.12) * k); g.lineTo(x + a, y0 + p.h * (0.36 + hash(s + i * 23) * 0.12) * k); x += a;
    }
    g.lineTo(p.x + w, y0 - 5); g.closePath(); g.fill();
    // pan éclairé : des arêtes qui descendent vers la gauche, chacune avec son ombre à droite
    g.fillStyle = C.fold;
    for(let i = 1; i < N; i++){ const l = w * (0.16 + hash(s + i * 29) * 0.24), d = p.h * (0.2 + hash(s + i * 31) * 0.16); g.beginPath(); g.moveTo(rx(i), ry(i)); g.lineTo(rx(i) - l, ry(i) + d); g.lineTo(rx(i) - l * 0.62, ry(i) + d * 1.18); g.lineTo(rx(i + 1), ry(i + 1)); g.closePath(); g.fill(); }
    // pan à l'ombre, de l'arête jusqu'à droite, puis ses plis un peu plus clairs
    g.fillStyle = C.shade; g.beginPath(); g.moveTo(p.x + 2, y0 - 2); for(let i = 1; i <= N; i++) g.lineTo(rx(i), ry(i));
    g.lineTo(rx(N), base + 60); g.lineTo(p.x + w + 40, base + 60); g.lineTo(p.x + w + 40, y0 - 2); g.closePath(); g.fill();
    g.fillStyle = C.glint;
    for(let i = 1; i < N; i++){ const l = w * (0.14 + hash(s + i * 37) * 0.22), d = p.h * (0.2 + hash(s + i * 41) * 0.14); g.beginPath(); g.moveTo(rx(i) + 4, ry(i) + 2); g.lineTo(rx(i) + l, ry(i) + d); g.lineTo(rx(i) + l * 0.5, ry(i) + d * 1.25); g.closePath(); g.fill(); }
    g.restore(); s2Rim(g, M, 1.4, 1.2, C.rim);
  }, p.x, p.h * 1.3 + 60);
}
// des blocs de glace translucides au loin : pans inclinés, le cœur s'éclaire (rien de plat ni de pointu)
function s2Berg(g, x, y, s, seed){
  const T = [[-34, 6], [-30, -22], [-17, -37], [-4, -33], [6, -45], [21, -38], [29, -16], [36, 6]].map(([a, b], i) => [x + (a + (hash(i * 7 + seed) - 0.5) * 6) * s, y + (b + (hash(i * 11 + seed) - 0.5) * 6) * s]);
  const B = new Path2D(); T.forEach((p, i) => i ? B.lineTo(p[0], p[1]) : B.moveTo(p[0], p[1])); B.closePath();
  const q = g.createLinearGradient(x - 30 * s, y - 40 * s, x + 30 * s, y); q.addColorStop(0, 'rgba(190,255,240,0.72)'); q.addColorStop(0.5, 'rgba(92,196,214,0.62)'); q.addColorStop(1, 'rgba(52,116,190,0.7)');
  g.save(); g.clip(B); g.fillStyle = q; g.fillRect(x - 60 * s, y - 60 * s, 120 * s, 80 * s);
  const f = (a, col) => { g.fillStyle = col; g.beginPath(); a.forEach(([u, v], i) => i ? g.lineTo(x + u * s, y + v * s) : g.moveTo(x + u * s, y + v * s)); g.closePath(); g.fill(); };
  f([[-17, -40], [-4, -34], [-8, 8], [-24, 8]], 'rgba(226,255,248,0.3)'); f([[6, -48], [40, -40], [40, 8], [14, 8]], 'rgba(30,70,150,0.3)'); f([[-4, -34], [6, -48], [14, 8], [-8, 8]], 'rgba(150,240,236,0.22)');
  g.restore(); s2Rim(g, B, 1.2, 1.2, 'rgba(236,255,250,0.7)');
}
// un sapin rond chargé de neige (des boules : rien de pointu)
function s2Pine(g, x, y, s){
  g.fillStyle = 'rgba(28,66,128,0.28)'; g.beginPath(); g.ellipse(x + 9 * s, y - 1, 13 * s, 2.6 * s, 0.1, 0, TAU); g.fill();
  for(let i = 0; i < 3; i++){
    const yy = y - 6 * s - i * 6.5 * s, r = (10.5 - i * 2.7) * s, q = g.createLinearGradient(x - r, 0, x + r, 0);
    q.addColorStop(0, '#4f8fb4'); q.addColorStop(0.5, '#33689c'); q.addColorStop(1, '#264c86');
    g.fillStyle = q; g.beginPath(); g.ellipse(x, yy, r, r * 0.72, 0, 0, TAU); g.fill();
    g.fillStyle = 'rgba(206,246,244,0.85)'; g.beginPath(); g.ellipse(x - r * 0.14, yy - r * 0.32, r * 0.74, r * 0.34, -0.1, 0, TAU); g.fill();
  }
}
function s2PaintSnowfield(g){
  const yAt = (x, s, a, b) => b + s2Wave(x, s, 2, 5, 9) * a;
  const hill = (s, a, b, stops) => {
    const h = d => { g.beginPath(); g.moveTo(-2, 210); for(let x = -2; x <= S2_W + 8; x += 6) g.lineTo(x, yAt(x, s, a, b) + d); g.lineTo(S2_W + 8, 210); g.closePath(); };
    g.save(); h(0); g.clip(); g.fillStyle = s2Grad(g, b - a, b + 70, stops); g.fillRect(-4, 0, S2_W + 8, 210);
    // la neige proche de la crête prend la lueur de l'aurore : cinq voiles de plus en plus bas, sans ligne nette
    for(let i = 0; i < 5; i++){ g.save(); const q = new Path2D(); q.rect(-4, 0, S2_W + 12, 210); q.moveTo(-4, 230); for(let x = -4; x <= S2_W + 8; x += 6) q.lineTo(x, yAt(x, s, a, b) + 1.2 + i * i * 1.1); q.lineTo(S2_W + 8, 230); q.closePath(); g.fillStyle = 'rgba(206,255,244,0.15)'; g.fill(q, 'evenodd'); g.restore(); }
    // de grands creux doux à l'ombre, du côté droit des bosses
    for(let i = 0; i < 9; i++){ const x = (i + hash(i * 7 + s)) * S2_W / 9; if(yAt(x + 20, s, a, b) < yAt(x - 20, s, a, b)) continue; s2Wrap(g, () => { g.translate(x + 20, yAt(x, s, a, b) + 34); g.scale(1, 0.34); const q = g.createRadialGradient(0, 0, 0, 0, 0, 90); q.addColorStop(0, 'rgba(34,78,152,0.42)'); q.addColorStop(1, 'rgba(34,78,152,0)'); g.fillStyle = q; g.fillRect(-90, -90, 180, 180); }, x + 20, 95); }
    g.restore();
  };
  for(const [x, s, e] of [[150, 0.9, 3], [205, 0.6, 8], [470, 1, 5], [850, 0.75, 9]]) s2Wrap(g, () => s2Berg(g, x, yAt(x, 1, 16, 70) + 8, s, e), x, 60);
  for(let i = 0; i < 34; i++){ const x = hash(i * 7 + 3) * S2_W; if(s2Wave(x, 4, 3, 5, 8) > -0.1) s2Wrap(g, () => s2Pine(g, x, yAt(x, 1, 16, 70) + 5, 0.7 + hash(i * 3) * 0.5), x, 40); }
  hill(1, 16, 70, [[0, '#86c4de'], [0.6, '#5b96cc'], [1, '#4a80c0']]);
  const x = 640, y = yAt(640, 1, 16, 70) + 4;   // un igloo, sa porte éclairée
  g.fillStyle = 'rgba(28,66,128,0.3)'; g.beginPath(); g.ellipse(x + 12, y, 22, 3, 0.06, 0, TAU); g.fill();
  const q = g.createRadialGradient(x - 8, y - 12, 1, x - 3, y - 4, 22); q.addColorStop(0, '#e6fffa'); q.addColorStop(0.5, '#a6d8ea'); q.addColorStop(1, '#5286c2');
  g.fillStyle = q; g.beginPath(); g.arc(x, y, 17, Math.PI, 0); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(60,110,176,0.5)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x - 15.6, y - 6); g.quadraticCurveTo(x, y - 8, x + 15.6, y - 6); g.moveTo(x - 12, y - 12); g.quadraticCurveTo(x, y - 14, x + 12, y - 12); g.stroke();
  g.fillStyle = '#8fc2de'; g.beginPath(); g.arc(x - 12, y, 8, Math.PI, 0); g.closePath(); g.fill();
  g.fillStyle = '#ffdf9a'; g.beginPath(); g.arc(x - 12, y, 5, Math.PI, 0); g.closePath(); g.fill();
  g.fillStyle = s2Grad(g, y, y + 9, [[0, 'rgba(255,214,140,0.55)'], [1, 'rgba(255,214,140,0)']]); g.beginPath(); g.moveTo(x - 17, y); g.lineTo(x - 7, y); g.lineTo(x - 9, y + 9); g.lineTo(x - 27, y + 9); g.closePath(); g.fill();
  hill(6, 14, 112, [[0, '#6fb0d4'], [0.6, '#4a82c0'], [1, '#3c6cb0']]);
}
function s2Ice(cx, cy, by, t){
  s2Strip(s2Sprite('stars', S2_W, 190, g => {
    for(let i = 0; i < 90; i++){ const y = hash(i * 7 + 5) * 185; g.fillStyle = `rgba(255,255,255,${(0.35 + 0.5 * hash(i * 11)) * (1 - y / 210)})`; g.beginPath(); g.arc(hash(i * 13 + 2) * S2_W, y, 0.5 + hash(i * 3) * 0.7, 0, TAU); g.fill(); }
  }), cx * 0.02, by * 0.04);
  // deux rideaux qui glissent l'un devant l'autre : l'aurore ondule sans rien recalculer
  const ay = -30 + by * 0.07;
  s2Strip(s2Sprite('aur1', S2_W, 170, g => s2PaintAurora(g, 2, '150,255,206', '90,240,196', '120,120,255'), 1.5), cx * 0.025 + t * 0.16, ay, 0.84 + 0.16 * Math.sin(t * 0.011));
  s2Strip(s2Sprite('aur2', S2_W, 170, g => s2PaintAurora(g, 5, '176,236,255', '110,190,255', '190,110,255'), 1.5), cx * 0.03 - t * 0.11, ay + 26, 0.66 + 0.2 * Math.sin(t * 0.008 + 2));
  s2Strip(s2Sprite('rangeFar', S2_W, 260, g => {
    s2Range(g, 7, 90, 165, 200, 3, {rock:'#5a92c8', haze:'#7cbcdc', snow:'#a8e4e6', snow2:'#86bfe0', fold:'rgba(74,126,192,0.35)', shade:'rgba(62,104,178,0.62)', glint:'rgba(130,186,224,0.28)', rim:'rgba(206,255,244,0.45)'});
    s2Atop(g, 70, 210, [[0, 'rgba(120,196,224,0)'], [1, 'rgba(132,204,226,0.85)']]); s2Fade(g, 110, 230); g.clearRect(0, 230, S2_W, 30);
  }), cx * 0.05, 104 + by * 0.1, 1, undefined, 322 + by * 0.34);
  s2Strip(s2Sprite('range', S2_W, 250, g => {
    s2Range(g, 5, 80, 165, 200, 12, {rock:'#4a7cb8', haze:'#66a4d0', snow:'#d2fff2', snow2:'#8accE4', fold:'rgba(50,96,170,0.42)', shade:'rgba(38,72,148,0.72)', glint:'rgba(124,184,228,0.34)', rim:'rgba(230,255,248,0.75)'});
    s2Atop(g, 90, 220, [[0, 'rgba(110,184,216,0)'], [1, 'rgba(116,190,218,0.7)']]); s2Fade(g, 140, 240); g.clearRect(0, 240, S2_W, 10);
  }), cx * 0.11, 138 + by * 0.18, 1, undefined, 322 + by * 0.34);
  s2Strip(s2Sprite('field', S2_W, 200, s2PaintSnowfield), cx * 0.22, 232 + by * 0.34);
}

// =====================================================================
//  MONDE 4 — LE NID DE LA PIE : forêt géante dans l'orage du soir, trésors volés pendus à des fils
// =====================================================================
// une branche qui s'amincit : contour rempli entre deux courbes (jamais une barre horizontale) ; rim = lumière d'en bas
function s2Bough(g, x0, y0, x1, y1, w, bend, rim){
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2 + bend, B = new Path2D();
  B.moveTo(x0, y0 - w); B.quadraticCurveTo(mx, my - w * 0.5, x1, y1); B.quadraticCurveTo(mx, my + w * 0.6, x0, y0 + w * 1.3); B.closePath(); g.fill(B);
  if(rim) s2Rim(g, B, 0, -1.8, rim);
}
// un paquet de feuilles, éclairé par-dessous : le soleil se couche
function s2Foliage(g, x, y, r, seed, light, mid, shade){
  const B = [];
  for(let i = 0; i < 20; i++){ const a = hash(i * 7 + seed) * TAU, d = Math.sqrt(hash(i * 3 + seed)) * r; B.push([x + Math.cos(a) * d * 1.5, y + Math.sin(a) * d * 0.7, r * (0.24 + hash(i * 5 + seed) * 0.24)]); }
  B.sort((a, b) => b[1] - a[1]);   // le haut passe devant : chaque boule montre son ventre éclairé
  s2Balls(g, B, {lx:0, ly:0.8}, light, mid, shade);
}
// un tronc en contre-jour : corps en dégradé, un liseré chaud des deux côtés qui grandit vers le bas
function s2Trunk(g, x, w, y0, y1, bot, C){
  const T = new Path2D(), h = y1 - y0; T.moveTo(x - w * 0.44, y0); T.bezierCurveTo(x - w * 0.32, y0 + h * 0.48, x - w * 0.46, y0 + h * 0.76, x - w * bot, y1); T.lineTo(x + w * bot, y1); T.bezierCurveTo(x + w * 0.46, y0 + h * 0.76, x + w * 0.32, y0 + h * 0.48, x + w * 0.44, y0); T.closePath();
  const q = g.createLinearGradient(x - w * 0.6, 0, x + w * 0.6, 0); q.addColorStop(0, C.edge); q.addColorStop(0.32, C.body); q.addColorStop(0.68, C.body); q.addColorStop(1, C.edge);
  g.fillStyle = q; g.fill(T);
  const warm = a => s2Grad(g, y0 + h * 0.35, y0 + h * 0.8, [[0, `rgba(${C.warm},0)`], [1, `rgba(${C.warm},${a})`]]);
  g.save(); g.clip(T); g.lineJoin = 'round';   // un trait à cheval sur le bord, dont on ne garde que l'intérieur
  if(w > 24){ g.strokeStyle = warm(C.a * 0.45); g.lineWidth = w * 0.14; g.stroke(T); }
  g.strokeStyle = warm(C.a); g.lineWidth = 4; g.stroke(T); g.restore();
  return T;
}
function s2PaintForest(g){
  g.translate(0, 70);   // 70 unités de tronc en plus : en haut des grandes salles, les cimes restent cachées par l'orage
  // tout au fond : des troncs minces, déjà presque de la couleur du soir
  for(let i = 0; i < 13; i++){ const x = (i + hash(i * 17 + 3) * 0.7) * S2_W / 13, w = 11 + hash(i * 5 + 2) * 12; s2Wrap(g, () => s2Trunk(g, x, w, -70, 340, 0.8, {body:'#8a4a80', edge:'#94527f', warm:'255,170,120', a:0.4}), x, 40); }
  s2Atop(g, 60, 280, [[0, 'rgba(150,76,122,0)'], [1, 'rgba(226,126,102,0.85)']]);   // brume du couchant entre les deux rangs
  for(let i = 0; i < 8; i++){
    const x = (i + hash(i * 13 + 7) * 0.6) * S2_W / 8, w = 26 + hash(i * 3 + 1) * 26, d = i % 2 ? -1 : 1, yb = 96 + hash(i * 9) * 40;
    s2Wrap(g, () => {
      s2Trunk(g, x, w, -70, 340, 1.1, {body:'#653472', edge:'#743e7a', warm:'255,160,112', a:0.7});
      g.fillStyle = '#683674'; s2Bough(g, x, 150 + hash(i * 5) * 60, x + d * 74, yb, 5, 14, 'rgba(255,160,120,0.35)');
      s2Foliage(g, x + d * 72, yb - 4, 24, i * 40, '#c26a80', '#83447c', '#64336f');
    }, x, 150);
  }
  s2Atop(g, 130, 330, [[0, 'rgba(180,84,110,0)'], [1, 'rgba(232,132,100,0.75)']]);
  s2Fade(g, 200, 340); s2Fade(g, -20, -70);
}
function s2PaintTrunks(g){
  g.translate(0, 160);
  const c = '#3b2056', rim = 'rgba(255,150,110,0.4)', leaf = ['#a24e74', '#532c66', '#351c50'];
  [[130, 74, 1], [470, 56, -1], [770, 88, 1]].forEach(([x, w, d], i) => s2Wrap(g, () => {
    g.fillStyle = c;
    s2Bough(g, x, 250, x + d * 170, 150, 13, 26, rim); s2Bough(g, x + d * 84, 206, x + d * 120, 120, 5, 8, rim); s2Bough(g, x, 190, x - d * 120, 96, 10, 22, rim);
    const T = s2Trunk(g, x, w, -160, 400, 1.15, {body:c, edge:'#4a2a64', warm:'255,150,104', a:0.85});
    g.save(); g.clip(T); g.lineCap = 'round';   // l'écorce : un sillon sombre, sa lèvre éclairée
    for(let k = 0; k < 17; k++){
      const bx = x + (hash(k * 7 + i) - 0.5) * w * 0.66, yy = -120 + hash(k * 5 + i * 9) * 420, l = 34 + hash(k) * 40;
      for(const [o, col, lw] of [[0, 'rgba(22,10,38,0.26)', 2], [2, `rgba(214,112,122,${clamp((yy + 60) / 900, 0.02, 0.24)})`, 0.9]]){ g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(bx + o, yy); g.quadraticCurveTo(bx + 4 + o, yy + l * 0.5, bx - 1 + o, yy + l); g.stroke(); }
    }
    g.restore();
    s2Foliage(g, x + d * 168, 142, 32, i * 60 + 5, ...leaf); s2Foliage(g, x - d * 116, 88, 28, i * 60 + 30, ...leaf);
    if(i !== 1){   // un creux dans le tronc (deux yeux y clignent : s2Nest)
      g.fillStyle = '#1e0e30'; g.beginPath(); g.ellipse(x - 2, 150 + i * 20, 10, 14, 0, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(104,58,116,0.7)'; g.lineWidth = 2.4; g.stroke();
      g.strokeStyle = 'rgba(255,150,120,0.5)'; g.lineWidth = 1.4; g.beginPath(); g.ellipse(x - 2, 150 + i * 20, 10, 14, 0, 0.35, Math.PI - 0.35); g.stroke();
    }
    // un nid d'où dépassent les trésors
    const nx = x + d * 106, ny = 190;
    g.fillStyle = 'rgba(199,154,92,0.55)'; g.beginPath(); s2Dot(g, nx - 9, ny - 6, 3.5); s2Dot(g, nx + 2, ny - 8, 4.5); s2Dot(g, nx + 11, ny - 6, 3); g.fill();
    const N = new Path2D(); N.moveTo(nx - 22, ny - 6); N.quadraticCurveTo(nx, ny, nx + 22, ny - 6); N.quadraticCurveTo(nx + 16, ny + 13, nx, ny + 13); N.quadraticCurveTo(nx - 16, ny + 13, nx - 22, ny - 6); N.closePath();
    g.fillStyle = s2Grad(g, ny - 6, ny + 13, [[0, '#43264f'], [1, '#7c4460']]); g.fill(N); s2Rim(g, N, 0, -1.6, 'rgba(255,164,116,0.6)');
    g.strokeStyle = 'rgba(176,108,120,0.5)'; g.lineWidth = 1; g.beginPath(); for(let k = 0; k < 7; k++){ const a = nx - 18 + k * 5.4; g.moveTo(a, ny - 2 + hash(k) * 4); g.lineTo(a + 9, ny + 4 + hash(k * 3) * 6); } g.stroke();
  }, x, 260));
  s2Atop(g, 230, 420, [[0, 'rgba(170,74,100,0)'], [1, 'rgba(214,104,92,0.7)']]);
  s2Fade(g, 280, 400); s2Fade(g, -120, -160);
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
const s2Storm = (seed, C, k) => g => { g.translate(0, 140); g.scale(1, -1); s2Bank(g, 66, 140, 14, 15, 36, seed, {lx:0.1, ly:-0.8, ...C}); s2Atop(g, 60, 130, [[0, `rgba(${k},0)`], [1, `rgba(${k},0.6)`]]); };
function s2Nest(cx, cy, by, t){
  softGlow(330 - cx * 0.02, 330 + by * 0.12, 420, 200, '255,172,104', 0.6);   // le soleil se couche sous l'orage
  s2Strip(s2Sprite('forest', S2_W, 410, s2PaintForest), cx * 0.05, -40 + by * 0.1, 1, 22 + by * 0.07);
  // l'orage : deux plafonds de nuages, éclairés par-dessous
  s2Strip(s2Sprite('storm1', S2_W, 140, s2Storm(4, {light:'#b8627c', mid:'#6c3a70', base:'#40225a'}, '30,16,56')), cx * 0.06 + t * 0.12, -26 + by * 0.07);
  // un éclair lointain, rare (toutes les 15 s) : le nuage s'allume doucement, puis un trait fin
  const lt = frame % 900;
  if(lt < 22 && !REDUCED){
    const sd = Math.floor(frame / 900), lx = 80 + hash(sd * 7) * (W - 160);
    softGlow(lx, 46 + by * 0.07, 130, 50, '214,190,255', 0.5 * (1 - lt / 22));
    if(lt < 14){
      ctx.strokeStyle = `rgba(255,246,226,${0.6 * (1 - lt / 14)})`; ctx.lineWidth = 1.3; ctx.lineJoin = 'round';
      ctx.beginPath(); let yy = 40 + by * 0.07, xx = lx; ctx.moveTo(xx, yy);
      for(let i = 0; i < 7; i++){ yy += 13; xx += (hash(sd * 31 + i) - 0.5) * 22; ctx.lineTo(xx, yy); if(i === 3){ ctx.lineTo(xx + 10, yy + 10); ctx.lineTo(xx + 8, yy + 19); ctx.moveTo(xx, yy); } }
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
  s2Strip(s2Sprite('storm2', S2_W, 140, s2Storm(11, {light:'#7a3e66', mid:'#432350', base:'#27133d'}, '20,9,34')), cx * 0.12 + t * 0.22, -58 + by * 0.09);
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
