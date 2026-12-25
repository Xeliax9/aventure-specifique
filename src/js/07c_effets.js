// =====================================================================
//  LES EFFETS EN MATIÈRE (v0.10.01) : poussière, éclats, étincelles, fumée, vrais morceaux de blocs
//  Rien que du dessin : ni physique de jeu, ni durée, ni arrêt sur image.
//  - le hasard décoratif ajouté ici a son propre tirage (fxR) : Math.random garde le même ordre qu'avant, et les
//    parties rejouées à graine (robots, tests) ne changent pas ;
//  - les particules sont réutilisées (fxAdd / FX_FREE) et plafonnées (PART_MAX en tout, fxPlace pour le décoratif) ;
//  - chaque forme est une petite image cuite une fois (fxSpr), ombrée d'après LUMIERE et posée par un seul drawImage ;
//  - fumée, poussière et morceaux passent DERRIÈRE XELIAX (drawDustBack) ; éclats et étincelles devant.
// =====================================================================
let FX_S = 0x2f6e2b1;
function fxR(){ FX_S ^= FX_S << 13; FX_S ^= FX_S >>> 17; FX_S ^= FX_S << 5; return (FX_S >>> 0) / 4294967296; }
const fxS = () => fxR() * 2 - 1;                 // de -1 à 1
const FX_FREE = [];
const fxPlace = () => particles.length < (LITE ? 140 : 380);          // au-delà, on n'ajoute plus rien de décoratif
const fxN = n => LITE || REDUCED ? Math.ceil(n / 2) : n;
// une particule (réutilisée si possible) ; fl : sol sur lequel elle rebondit ; fr : morceau d'image (type 'bit')
function fxAdd(type, x, y, vx, vy, life, color, size, grav = 0, rot = 0, vr = 0, drag = 0.97){
  const p = FX_FREE.pop() || {pool:true};
  p.type = type; p.x = p.px = x; p.y = p.py = y; p.vx = vx; p.vy = vy; p.life = p.max = life; p.color = color; p.size = size;
  p.grav = grav; p.rot = rot; p.vr = vr; p.drag = drag; p.r0 = p.r1 = 0; p.fl = 1e9; p.sp = null; p.fr = null;
  particles.push(p);
  return p;
}
function fxFree(p){ if(p.pool && FX_FREE.length < 700){ p.sp = p.fr = null; FX_FREE.push(p); } }
// le premier appui sous un point (pour que les morceaux se posent) ; tête en bas : aucun
function fxFloor(x, y){
  let f = 1e9;
  if(gdir > 0) for(const p of platforms) if(!p.gone && p.y >= y && p.y < f && x > p.x && x < p.x + p.w) f = p.y;
  return f;
}

// ---------------------------------------------------------------- les images
// Toutes dans une seule planche (l'atlas) : la carte graphique dessine les particules d'affilée sans changer d'image.
// Planche pleine : on en commence une autre (les particules en vie gardent l'ancienne jusqu'à leur fin).
const FX_AT = {c:null, g:null, x:0, y:0, h:0}, FX_ATN = 1024;
function fxSlot(w, h){
  const A = FX_AT;
  if(A.c && A.x + w > FX_ATN){ A.x = 0; A.y += A.h; A.h = 0; }
  if(!A.c || A.y + h > FX_ATN){
    A.c = document.createElement('canvas'); A.c.width = A.c.height = FX_ATN; A.g = toileCtx(A.c);
    A.x = A.y = A.h = 0; FX_SPR.clear(); FX_CUTS.clear();
  }
  const o = {c:A.c, sx:A.x + 1, sy:A.y + 1, sw:w - 2, sh:h - 2, w:0, h:0, ox:0, oy:0};   // 1 px vide tout autour : rien ne bave d'une case à l'autre
  A.x += w; A.h = Math.max(A.h, h);
  return o;
}
const FX_SPR = new Map(), FX_CUTS = new Map(), FX_HOT = new Set(['#ff8a3c', '#ffb347', '#ff5a2a', '#ffe08a', '#ff6a3c', '#ff9a3c']);
toilesGardees(() => { FX_AT.c = FX_AT.g = null; FX_SPR.clear(); FX_CUTS.clear(); particles = particles.filter(p => !p.fr); for(const p of particles) p.sp = null; });   // les éclats en vol étaient découpés dans la planche perdue
const fxHex = c => typeof c === 'string' && c.length === 7 && c[0] === '#' ? c : '#ffffff';
function fxMix(a, b, t){ const A = hexRGB(a), B = hexRGB(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); }
const FX_PAINT = {
  // un nuage en volume : des boules floues au bord, éclairées du côté de la lumière du monde
  puff(g, n, c, v, L){
    const lit = fxMix(fxMix(c, L.col, 0.4), '#ffffff', 0.25), dark = fxMix(c, L.ombre, 0.42), m = Math.hypot(L.x, L.y) || 1, lx = L.x / m, ly = L.y / m;
    const ball = (x, y, r, col, a0) => { const gr = g.createRadialGradient(x, y, 0, x, y, r), k = hexRGB(col).join(','); gr.addColorStop(0, `rgba(${k},${a0})`); gr.addColorStop(0.72, `rgba(${k},${a0 * 0.92})`); gr.addColorStop(1, `rgba(${k},0)`); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); };
    const lobes = [[0, 0, 0.3]];
    for(let i = 0; i < 5; i++){ const a = i * TAU / 5 + v * 0.9 + hash(i * 5 + v * 17) * 0.7, q = 0.15 + hash(i * 7 + v * 31) * 0.12, d = 0.13 + hash(i * 3 + v * 11) * 0.1; lobes.push([Math.cos(a) * d, Math.sin(a) * d * 0.9, q]); }
    for(const [x, y, r] of lobes) ball((0.5 + x) * n, (0.5 + y) * n, r * n, dark, 1);
    g.globalCompositeOperation = 'source-atop';
    for(const [x, y, r] of lobes) ball((0.5 + x + lx * r * 0.34) * n, (0.5 + y + ly * r * 0.34) * n, r * n * 0.86, c, 0.95);
    for(const [x, y, r] of lobes) if(x * lx + y * ly > -0.06) ball((0.5 + x + lx * r * 0.5) * n, (0.5 + y + ly * r * 0.5) * n, r * n * 0.52, lit, 0.8);
  },
  ember(g, n, c){
    const gr = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2), k = hexRGB(c).join(',');
    gr.addColorStop(0, '#fffbe0'); gr.addColorStop(0.2, '#ffe08a'); gr.addColorStop(0.42, `rgba(${k},0.95)`); gr.addColorStop(0.52, `rgba(${k},0.3)`); gr.addColorStop(1, `rgba(${k},0)`);
    g.fillStyle = gr; g.fillRect(0, 0, n, n);
  },
  // goutte : bord plus sombre, corps, reflet
  goo(g, n, c, v, L){
    g.fillStyle = fxMix(c, L.ombre, 0.2); g.beginPath(); g.arc(n / 2, n / 2, n * 0.47, 0, TAU); g.fill();
    g.fillStyle = c; g.beginPath(); g.arc(n * 0.5, n * 0.47, n * 0.38, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.45)'; g.beginPath(); g.ellipse(n * 0.38, n * 0.33, n * 0.1, n * 0.07, -0.6, 0, TAU); g.fill();
  },
  ball(g, n, c, v, L){
    const gr = g.createRadialGradient(n * 0.42, n * 0.38, 0, n / 2, n / 2, n * 0.48);
    gr.addColorStop(0, fxMix(c, '#ffffff', 0.55)); gr.addColorStop(0.55, c); gr.addColorStop(1, fxMix(c, L.ombre, 0.2));
    g.fillStyle = gr; g.beginPath(); g.arc(n / 2, n / 2, n * 0.48, 0, TAU); g.fill();
  },
  star(g, n, c){
    const s = (r, col) => { g.fillStyle = col; g.beginPath(); for(let i = 0; i < 8; i++){ const a = i * Math.PI / 4, q = (i % 2 ? r * 0.36 : r) * n; g.lineTo(n / 2 + Math.cos(a) * q, n / 2 + Math.sin(a) * q); } g.closePath(); g.fill(); };
    s(0.5, c); s(0.27, fxMix(c, '#ffffff', 0.75));
  },
  // éclat de pierre, de bois : trois facettes
  chip(g, n, c, v, L){
    const P = [[[0.1, 0.35], [0.45, 0.06], [0.92, 0.3], [0.8, 0.82], [0.3, 0.94]], [[0.06, 0.55], [0.3, 0.14], [0.78, 0.1], [0.94, 0.62], [0.5, 0.9]], [[0.14, 0.12], [0.85, 0.22], [0.9, 0.7], [0.55, 0.95], [0.08, 0.66]]][v % 3];
    const poly = (q, col) => { g.fillStyle = col; g.beginPath(); for(const [x, y] of q) g.lineTo(x * n, y * n); g.closePath(); g.fill(); };
    poly(P, c); poly([P[2], P[3], P[4], [0.5, 0.52]], fxMix(c, L.ombre, 0.45)); poly([P[0], P[1], P[2], [0.5, 0.52]], fxMix(fxMix(c, '#ffffff', 0.3), L.col, 0.25));
  },
  // bout de verre ou de glace : transparent, une arête blanche
  shard(g, n, c, v){
    const P = [[[0.5, 0.02], [0.82, 0.9], [0.2, 0.74]], [[0.12, 0.2], [0.9, 0.4], [0.42, 0.96]], [[0.3, 0.04], [0.76, 0.3], [0.6, 0.96], [0.18, 0.6]]][v % 3];
    const gr = g.createLinearGradient(0, 0, n, n); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.35, fxMix(c, '#9fd8f5', 0.4)); gr.addColorStop(1, '#5fa6d8');
    g.globalAlpha = 0.88; g.fillStyle = gr; g.beginPath(); for(const [x, y] of P) g.lineTo(x * n, y * n); g.closePath(); g.fill();
    g.globalAlpha = 1; g.strokeStyle = '#ffffff'; g.lineWidth = n * 0.07; g.lineCap = 'round'; g.beginPath(); g.moveTo(P[0][0] * n, P[0][1] * n); g.lineTo(P[1][0] * n, P[1][1] * n); g.stroke();
    g.strokeStyle = 'rgba(47,106,154,0.8)'; g.beginPath(); g.moveTo(P[1][0] * n, P[1][1] * n); g.lineTo(P[2][0] * n, P[2][1] * n); g.stroke();
  },
  blade(g, n, c, v, L){   // brin d'herbe
    g.fillStyle = c; g.beginPath(); g.moveTo(0, n * 0.62); g.quadraticCurveTo(n * 0.5, n * 0.18, n, n * 0.5); g.quadraticCurveTo(n * 0.5, n * 0.5, 0, n * 0.62); g.fill();
    g.strokeStyle = fxMix(c, L.col, 0.5); g.lineWidth = n * 0.04; g.beginPath(); g.moveTo(n * 0.1, n * 0.52); g.quadraticCurveTo(n * 0.5, n * 0.25, n * 0.95, n * 0.48); g.stroke();
  },
  straw(g, n, c, v, L){   // paille, copeau
    g.fillStyle = fxMix(c, L.ombre, 0.4); g.fillRect(0, n * 0.42, n, n * 0.17); g.fillStyle = fxMix(c, '#ffffff', 0.2); g.fillRect(0, n * 0.42, n, n * 0.09);
  },
  flake(g, n, c){
    const gr = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2), k = hexRGB(c).join(','); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.55, `rgba(${k},0.95)`); gr.addColorStop(1, `rgba(${k},0)`);
    g.fillStyle = gr; g.fillRect(0, 0, n, n);
  },
  spark(g, n, c){         // étincelle : la tête à droite, la queue qui s'efface
    const gr = g.createLinearGradient(0, 0, n, 0), k = hexRGB(c).join(','); gr.addColorStop(0, `rgba(${k},0)`); gr.addColorStop(0.7, `rgba(${k},0.95)`); gr.addColorStop(1, '#fffbe6');
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, n / 2); g.quadraticCurveTo(n * 0.8, n * 0.1, n * 0.97, n * 0.38); g.arc(n * 0.88, n / 2, n * 0.12, -0.9, 0.9); g.quadraticCurveTo(n * 0.8, n * 0.9, 0, n / 2); g.fill();
  },
  // le ruban du dash : pointu derrière, il s'éclaircit vers la queue ; v = 1 : pointu des deux côtés (dash fini)
  dash(g, n, c, v){
    const gr = g.createLinearGradient(0, 0, n, 0), k = hexRGB(c).join(','); gr.addColorStop(0, `rgba(${k},0)`); gr.addColorStop(0.45, `rgba(${k},0.45)`); gr.addColorStop(v ? 0.75 : 1, `rgba(${k},1)`); if(v) gr.addColorStop(1, `rgba(${k},0.2)`);
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, n / 2);
    if(v){ g.quadraticCurveTo(n * 0.65, -n * 0.4, n, n / 2); g.quadraticCurveTo(n * 0.65, n * 1.4, 0, n / 2); }
    else { g.quadraticCurveTo(n * 0.65, 0, n, 0); g.lineTo(n, n); g.quadraticCurveTo(n * 0.65, n, 0, n / 2); }
    g.fill();
  },
};
function fxSpr(kind, col, v = 0){
  const deco = decoOf(), key = kind + v + col + deco;
  let o = FX_SPR.get(key);
  if(o) return o;
  const n = kind === 'puff' ? 80 : kind === 'dash' ? 128 : kind === 'ember' ? 48 : 32;
  o = fxSlot(n + 2, n + 2);
  const g = FX_AT.g;
  g.save(); g.setTransform(1, 0, 0, 1, o.sx, o.sy); g.beginPath(); g.rect(0, 0, n, n); g.clip();
  FX_PAINT[kind](g, n, fxHex(col), v, lumiere(deco));
  g.restore();
  FX_SPR.set(key, o);
  return o;
}

// ---------------------------------------------------------------- les vrais morceaux d'un bloc
// Le bloc est peint une fois tel qu'il est dans le jeu, puis découpé en éclats irréguliers dans une planche gardée.
function fxCut(key, w, h, paint){
  let C = FX_CUTS.get(key);
  if(C) return C;
  const K = 3, nx = clamp(Math.round(w / 15), 1, 7), ny = clamp(Math.round(h / 16), nx > 1 ? 2 : 3, 7), cw = w / nx, ch = h / ny, m = 3;
  const src = document.createElement('canvas'), keep = ctx; src.width = Math.ceil(w * K); src.height = Math.ceil(h * K);
  try { ctx = toileCtx(src); ctx.scale(K, K); paint(); } finally { ctx = keep; }
  const sw = Math.ceil((cw + 2 * m) * K), sh = Math.ceil((ch + 2 * m) * K);
  C = [];
  const jx = (i, j) => i <= 0 || i >= nx ? i * cw : i * cw + (hash(i * 13 + j * 57) - 0.5) * cw * 0.5, jy = (i, j) => j <= 0 || j >= ny ? j * ch : j * ch + (hash(i * 31 + j * 17) - 0.5) * ch * 0.55;
  for(let j = 0; j < ny; j++) for(let i = 0; i < nx; i++){
    const o = fxSlot(sw + 2, sh + 2), g = FX_AT.g;
    g.save(); g.setTransform(K, 0, 0, K, o.sx - (i * cw - m) * K, o.sy - (j * ch - m) * K);
    g.beginPath(); for(const [a, b] of [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]]) g.lineTo(clamp(jx(a, b), i * cw - m + 0.5, (i + 1) * cw + m - 0.5), clamp(jy(a, b), j * ch - m + 0.5, (j + 1) * ch + m - 0.5));
    g.closePath(); g.save(); g.clip(); g.drawImage(src, 0, 0, w, h); g.restore();
    g.strokeStyle = 'rgba(40,20,20,0.55)'; g.lineWidth = 0.9; g.lineJoin = 'round'; g.stroke(); g.restore();
    o.w = cw + 2 * m; o.h = ch + 2 * m; o.ox = (i + 0.5) * cw; o.oy = (j + 0.5) * ch; C.push(o);
  }
  FX_CUTS.set(key, C);
  return C;
}
// p : plateforme fragile ou porte en bois qui vient de casser ; dir : sens du choc (0 : elle s'effondre sur place)
function fxBreak(p, dir = 0){
  const gate = !!p.gate, q = {...p, x:0, y:0, cT:0, flash:0, hp:1, maxHp:1, lock:false, gone:false}, C = fxCut((gate ? 'g' : 'c') + p.w + 'x' + p.h + (gate ? '' : p.seed | 0), p.w, p.h, () => {
    if(!gate){ drawCrumble(q, 0, 0, p.w, p.h); return; }
    drawGate(q, 0, 0, p.w, p.h);
    if(p.h > 96) ctx.drawImage(ctx.canvas, 0, (p.h / 2 - 12 - 34) * 3, p.w * 3, 72, 0, p.h / 2 - 12, p.w, 24);   // la mire « tire ici » : couverte par le bois d'une rangée plus haut (34 px)
  });
  const step = LITE || REDUCED ? 2 : 1, g = gdir, still = REDUCED ? 0 : 1;
  for(let i = 0; i < C.length; i += step){
    if(!fxPlace()) break;
    const f = C[i], x = p.x + f.ox, y = p.y + f.oy, u = f.ox / p.w - 0.5;
    const b = fxAdd('bit', x, y, u * 2.4 + dir * (1.4 + fxR() * 1.8) + fxS() * 0.5, -g * (gate ? 1.2 + fxR() * 2.2 : 0.3 + fxR() * 1.3), 40 + fxR() * 14, '', 1, 0.26 * g, 0, (u * 0.16 + fxS() * 0.1) * still, 0.985);
    b.fr = f; b.fl = fxFloor(x, p.y + p.h + 1) - Math.min(f.w, f.h) * 0.3;
  }
  // la poussière que le bloc lâche en cédant
  for(let i = 0; i < (gate ? fxN(5) : 2) && fxPlace(); i++) fxAdd('puff', p.x + fxR() * p.w, p.y + fxR() * p.h, fxS() * 0.8, -g * fxR() * 0.4, 26 + fxR() * 10, gate ? '#d8b48c' : '#e6cda4', 5 + fxR() * 3, 0.004 * g, 0, 0, 0.92);
}
// vitre ou mur de glace : une pluie d'éclats transparents, poussés dans le sens du dash
function fxGlass(w, dir = 0){
  for(let i = 0, n = fxN(clamp(Math.round(w.h / 8), 10, 22)); i < n && fxPlace(); i++){
    const x = w.x + fxR() * w.w, y = w.y + (i + fxR()) / n * w.h;
    const s = fxAdd('shard', x, y, dir * (1 + fxR() * 3) + fxS() * 1.2, -0.6 - fxR() * 2.2, 40 + fxR() * 12, '#cfefff', 6 + fxR() * 7, 0.25, fxR() * TAU, REDUCED ? 0 : fxS() * 0.24, 0.985);
    s.fl = fxFloor(x, y) - 2;
  }
  fxFlash(w.x + w.w / 2, w.y + w.h / 2, 40, '200,240,255');
}

// ---------------------------------------------------------------- éclairs, étincelles, explosions
function fxFlash(x, y, r, rgb = '255,214,140', life = 6){
  if(LITE || REDUCED || !fxPlace()) return;
  fxAdd('flash', x, y, 0, 0, life, rgb, r);
}
// dx, dy : direction moyenne (0, 0 : partout)
function fxSparks(x, y, n, col, v, dx = 0, dy = 0){
  for(let i = 0; i < fxN(n) && fxPlace(); i++){
    const a = fxR() * TAU, s = v * (0.45 + fxR() * 0.75);
    fxAdd('spark', x, y, Math.cos(a) * s * (dx || dy ? 0.6 : 1) + dx * s, Math.sin(a) * s * (dx || dy ? 0.6 : 1) + dy * s - 0.5, 16 + fxR() * 10, col, 2.1 + fxR() * 0.9, 0.17, 0, 0, 0.965);
  }
}
// éclair bref, boules de fumée d'abord éclairées par le feu puis qui se dissipent, étincelles qui retombent
function fxBoom(x, y, k = 1){
  fxFlash(x, y, 44 * k);
  const col = fxMix('#a79aa3', lumiere().ombre, 0.3);
  for(let i = 0, n = fxN(Math.round(5 + k * 2)); i < n && fxPlace(); i++){
    const a = i * TAU / n + fxR(), s = (0.7 + fxR() * 0.9) * Math.sqrt(k);
    fxAdd('smoke', x + Math.cos(a) * 4 * k, y + (Math.sin(a) * 3 - 4) * k, Math.cos(a) * s, Math.sin(a) * s * 0.6 - 1.15, 22 + fxR() * 10 + k * 5, col, (6.5 + fxR() * 3.5) * k, -0.012, 0, 0, 0.92);
  }
  fxSparks(x, y, Math.round(7 * k), '#ffc65a', 3 * Math.sqrt(k), 0, -0.4);
}

// ---------------------------------------------------------------- les débris du sol
// à la matière du monde : brins d'herbe, cailloux, sable, neige, paille, braises (SOLS[…].k, 07b_animations.js)
function fxBits(x, y, n, g = gdir, kx = 0, up = 1){
  const S = solOf();
  for(let i = 0; i < fxN(n) && fxPlace(); i++){
    const k = S.k[i % S.k.length], light = k === 'flake' || k === 'straw' || k === 'blade';
    fxAdd(k, x + fxS() * 7, y - g * 1.5, fxS() * 1.3 + kx, -g * (0.7 + fxR() * 1.3) * up, 18 + fxR() * 10, S.b[(i + (fxR() * 2 | 0)) % S.b.length], (k === 'blade' || k === 'straw' ? 4.2 : k === 'sand' ? 1.3 : 2) + fxR() * 1.4,
      (light ? 0.09 : 0.15) * g, fxR() * TAU, REDUCED ? 0 : fxS() * 0.22, light ? 0.93 : 0.97);
  }
}
// l'anneau d'air du double saut : aplati sous les pattes
function airRing(x, y, color, r0, r1, life){ const p = fxAdd('air', x, y, 0, 0, life, color, 2.5); p.r0 = r0; p.r1 = r1; }

// la vie du lieu, sans rien ajouter au hasard du jeu : gouttes de lave qui sautent, buée de XELIAX au Glacier
function fxAlive(){
  if(REDUCED || LITE || !room || state !== 'play' || !fxPlace()) return;
  if(frame % 11 === 0){
    let n = 0, sx = 0, sy = 0;
    const see = (x, w, y) => { const a = Math.max(x + 6, camX), b = Math.min(x + w - 6, camX + W); if(b > a && y > camY && y < camY + H + 4 && fxR() * ++n < 1){ sx = lerp(a, b, fxR()); sy = y; } };
    for(const s of spikes) if(s.lava) see(s.x, s.w, s.y);
    if(room.lava && lavaY < 1e8) see(0, room.w, lavaY);
    if(room.hotFloor && room.hotFloor.lava && boss && boss.alive) see(room.hotFloor.x0, room.hotFloor.x1 - room.hotFloor.x0, room.hotFloor.y);
    if(n){
      const v = 1.1 + fxR() * 0.9;                                    // 5 à 16 px de haut : elle reste collée à la surface
      fxAdd('lava', sx, sy, fxS() * 0.5, -v, Math.round(2 * v / 0.12), '#ff7a2a', 1.7 + fxR(), 0.12, 0, 0, 0.99);
      if(fxR() < 0.5) fxAdd('dot', sx, sy, fxS() * 0.3, -0.5 - fxR() * 0.5, 34, '#ffb347', 1.4, -0.004);
    }
  }
  if(frame % 120 < 7 && frame % 3 === 0 && decoOf() === 'ice' && !player.dead && player.onGround && !cine){
    const f = player.facing || 1;
    fxAdd('breath', player.x + player.w / 2 + f * 15, player.y + player.h / 2 - 3 * gdir, f * (0.6 + fxR() * 0.3) + player.vx * 0.5, -0.14, 40, '#ffffff', 3.4 + fxR(), -0.002, 0, 0, 0.95);
  }
}

// ---------------------------------------------------------------- le dessin (deux passes : derrière puis devant XELIAX)
const FX_BACK = {sol:1, puff:1, smoke:1, breath:1, bit:1, shard:1, crumb:1, blade:1, straw:1, flake:1, sand:1, chip:1, lava:1};
let FX_M = null, FX_T = false;   // la transformation du monde ; FX_T : une autre est en place
// image carrée centrée en x, y, tournée, de sx × sy px : une seule transformation, sans save / restore
function fxBlit(o, x, y, rot, sx, sy){
  const m = FX_M, u = Math.cos(rot), v = Math.sin(rot);
  ctx.setTransform((m.a * u + m.c * v) * sx, (m.b * u + m.d * v) * sx, (m.c * u - m.a * v) * sy, (m.d * u - m.b * v) * sy, m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f);
  ctx.drawImage(o.c, o.sx, o.sy, o.sw, o.sh, -0.5, -0.5, 1, 1); FX_T = true;
}
function fxPut(o, x, y, s){
  if(FX_T){ ctx.setTransform(FX_M); FX_T = false; }
  ctx.drawImage(o.c, o.sx, o.sy, o.sw, o.sh, x - s / 2, y - s / 2, s, s);
}
function fxPass(back){
  FX_M = null; FX_T = false;

  const base = ctx.globalAlpha;
  for(let i = 0; i < particles.length; i++){
    const p = particles[i], t = p.type;
    if(!!FX_BACK[t] !== back) continue;
    const x = ix(p), y = iy(p);
    if(x < viewX - 120 || x > viewX + W + 120 || y < viewY - 120 || y > viewY + H + 120) continue;
    if(!FX_M) FX_M = ctx.getTransform();
    const a = Math.max(0, p.life / p.max), u = 1 - a;
    switch(t){
      case 'sol': case 'puff': case 'breath': {
        // gonfle vite, puis s'éclaircit en s'étalant
        const s = p.size * (t === 'sol' ? 1.15 * solOf().s : 1.2) * (u < 0.2 ? 0.7 + u * 2.2 : 1.14 + u * 0.55) * 2.3;
        ctx.globalAlpha = Math.min(t === 'breath' ? 0.65 : t === 'sol' ? 0.85 : 0.72, a * 1.35) * (a < 0.5 ? 0.4 + a * 1.2 : 1);
        fxPut(p.sp || (p.sp = fxSpr('puff', p.color, i % 3)), x, y, s); break;
      }
      case 'smoke': {
        const s = p.size * (0.75 + 0.75 * Math.sqrt(u)) * 2.3;
        ctx.globalAlpha = Math.min(0.72, a * 1.1); fxPut(p.sp || (p.sp = fxSpr('puff', p.color, i % 3)), x, y, s);
        if(a > 0.62){ ctx.globalAlpha = (a - 0.62) * 2.4; fxPut(fxSpr('puff', '#ffb35e', 0), x, y, s); }   // encore éclairée par le feu
        break;
      }
      case 'bit': {
        const f = p.fr, m = FX_M, k = Math.cos(p.rot), v = Math.sin(p.rot);
        ctx.globalAlpha = Math.min(1, a * 3.5);
        ctx.setTransform(m.a * k + m.c * v, m.b * k + m.d * v, m.c * k - m.a * v, m.d * k - m.b * v, m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f);
        ctx.drawImage(f.c, f.sx, f.sy, f.sw, f.sh, -f.w / 2, -f.h / 2, f.w, f.h); FX_T = true; break;
      }
      case 'shard': case 'blade': case 'straw': case 'flake': case 'sand': case 'chip': case 'crumb': {
        const s = p.size * (t === 'crumb' || t === 'chip' ? 1.3 : t === 'sand' ? 1.2 : 1);
        ctx.globalAlpha = Math.min(1, a * 2.4);
        fxBlit(p.sp || (p.sp = fxSpr(t === 'crumb' ? 'chip' : t === 'sand' ? 'ball' : t, p.color, i % 3)), x, y, p.rot || 0, s, s); break;
      }
      case 'goo': case 'lava': {
        // une goutte s'allonge dans le sens où elle file
        const v = Math.min(5, Math.abs(p.vx) + Math.abs(p.vy)), k = 1 + v * 0.05, s = p.size * 2.15 * Math.min(1, a * 3);
        ctx.globalAlpha = 1;
        fxBlit(p.sp || (p.sp = t === 'lava' ? fxSpr('ember', p.color) : fxSpr('goo', p.color)), x, y, v > 0.4 ? Math.atan2(p.vy, p.vx) : 0, s * k * (t === 'lava' ? 1.7 : 1), s / k * (t === 'lava' ? 1.7 : 1)); break;
      }
      case 'star': {
        const s = p.size * (0.4 + 0.6 * a) * 2;
        ctx.globalAlpha = Math.min(1, a * 1.5);
        fxBlit(p.sp || (p.sp = fxSpr('star', p.color)), x, y, p.rot || 0, s, s); break;
      }
      case 'spark': {
        const v = Math.hypot(p.vx, p.vy);
        ctx.globalAlpha = Math.min(1, a * 2);
        fxBlit(p.sp || (p.sp = fxSpr('spark', p.color)), x, y, Math.atan2(p.vy, p.vx), p.size + v * 3, p.size); break;
      }
      case 'flash': {
        const r = p.size * (0.7 + 0.3 * u);
        if(FX_T){ ctx.setTransform(FX_M); FX_T = false; }
        ctx.globalAlpha = 0.75 * a * a; ctx.globalCompositeOperation = 'lighter';
        ctx.drawImage(glowSprite(p.color), x - r, y - r, r * 2, r * 2); ctx.globalCompositeOperation = 'source-over'; break;
      }
      case 'ring': case 'air': {
        if(FX_T){ ctx.setTransform(FX_M); FX_T = false; }
        const r = lerp(p.r1, p.r0, a * a);            // part vite, puis ralentit
        ctx.globalAlpha = a; ctx.strokeStyle = p.color; ctx.lineWidth = 2.8 * a + 0.4;
        ctx.beginPath(); if(t === 'air') ctx.ellipse(x, y, r, r * 0.3, 0, 0, TAU); else ctx.arc(x, y, r, 0, TAU); ctx.stroke(); break;
      }
      case 'corpse': case 'trophy': case 'cadenas': case 'eye': case 'confetti': case 'feather': case 'crown': case 'soul': case 'splat':
        if(FX_T){ ctx.setTransform(FX_M); FX_T = false; }
        ctx.globalAlpha = base; drawOddParticle(p, x, y, a); break;   // 09_dessin_boss.js
      default: {
        // braises (couleurs de feu) ou petites billes
        const hot = FX_HOT.has(p.color), s = p.size * (0.35 + 0.65 * a) * (hot ? 4 : 2.1);
        ctx.globalAlpha = Math.min(1, a * 1.3);
        fxPut(p.sp || (p.sp = fxSpr(hot ? 'ember' : 'ball', p.color)), x, y, s);
      }
    }
  }
  if(FX_T) ctx.setTransform(FX_M);
  ctx.globalAlpha = base;
}
