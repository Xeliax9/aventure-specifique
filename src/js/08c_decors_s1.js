// =====================================================================
//  DÉCORS DE LA SAISON 1 ET DU BONUS LES ÉTOILES (v0.10.01)
// =====================================================================
// Un monde par chapitre : les Plaines (champs, moulins, mer de nuages en altitude), les Grottes (colonnes, fils de vers
// luisants, cascade), la Tour (la grande Tour au loin, la ville, le soir qui tombe de salle en salle), la Forteresse
// (volcan, château, rempart aux bannières ; cachots ; puits de la fuite), les Étoiles (voie lactée, îles habitées).
// Règles : 1) rien ne ressemble à une plateforme ni à un piège (pas de bord net et clair, pas de pointe près du sol) ;
// 2) le fond reste moins contrasté que la salle ; 3) presque tout est cuit en bandes (s1Band) ou en images
// (s1Put) : par image, quelques drawImage et une poignée de petits tracés. REDUCED : s1T() = 0, rien ne bouge.
const s1T = () => REDUCED ? 0 : frame;
const s1Mod = (v, n) => ((v % n) + n) % n;

// bande en parallaxe : toute la largeur du monde en tuiles de S1_TUILE pixels, peintes par tranches (decorCuit, 08f) quand elles
// arrivent, puis posées au pixel près. key : nom de la bande ; f : sa parallaxe ; top / bot : hauteur autour de base ;
// paint(g, x0, x1) la dessine (x = coordonnée de la couche, y = 0 à la base ; ctx est aussi la toile : rr, star… y marchent) ;
// chaque bande est une image à part (« source-atop » ne peint que sur ce qui y est déjà) ; under : couleur du dessous, ou rien.
// Le dessin ne dépend que de key et de S1_VAR (l'heure du jour de la salle) : une bande sert dans toutes les salles du monde
let S1_BANDES = new Map(), S1_VAR = '';
const S1_TUILE = 2048;
function s1Band(key, f, cx, base, top, bot, paint, under){
  if(base + top > H + 4) return;   // descendue sous l'écran (salle haute)
  const k = S1_K, off = cx * f, need0 = off - 12, need1 = off + W + 12, tw = S1_TUILE / k; key = S1_VAR + key;
  let b = S1_BANDES.get(key);
  if(!b || need0 < b.wx0 || need1 > b.wx1){
    if(DECOR.ch !== chapter){ DECOR.ch = chapter; DECOR.rw = Math.max(...chapter.rooms.map(r => r.width || W)); }
    const wx0 = Math.floor(Math.min(need0, -W * f - 12)), wx1 = Math.ceil(Math.max(need1, (Math.max(DECOR.rw, room.w) + W) * f + W + 12));
    b = {wx0, wx1, tiles:new Array(Math.max(1, Math.ceil((wx1 - wx0) / tw))).fill(null), hDev:Math.ceil((bot - top) * k), va:S1_VAR};
    S1_BANDES.set(key, b);
  }
  const cuire = i => {
    const x = b.wx0 + i * tw, c = b.tiles[i] || (b.tiles[i] = decorToile(Math.min(tw, b.wx1 - x) * k, b.hDev));
    return c.fait === c.tr || decorCuit(c, (g, p0, p1) => { g.setTransform(k, 0, 0, k, -x * k, -top * k); paint(g, x + p0 / k - 12, x + p1 / k + 12); });
  };
  const m = S1_M, x0 = Math.round(m.e + (b.wx0 - off) * k), right = m.e + W * k + 4, prep = DECOR.prep;
  if(!prep){ ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); }
  const y0 = Math.round(m.f + (base + top) * k);
  let near = -1;
  for(let i = 0; i < b.tiles.length; i++){
    const x = x0 + i * S1_TUILE, c = b.tiles[i];
    if(x > right || x + S1_TUILE < m.e - 4){   // voisine : préparée avant d'arriver à l'écran
      if((!c || c.fait < c.tr) && x <= right + S1_TUILE && x + 2 * S1_TUILE >= m.e - 4){ if(prep) cuire(i); else if(near < 0) near = i; }
      continue;
    }
    cuire(i);
    if(!prep) ctx.drawImage(b.tiles[i], x, y0);
  }
  if(prep) return;
  if(near >= 0){ DECOR.prep = {n:1, t1:Infinity, reste:false}; try{ cuire(near); } finally { DECOR.prep = null; } }
  const yb = y0 + b.hDev, bottom = Math.ceil(m.f + (H + 40) * k);
  if(under && bottom > yb){ ctx.fillStyle = under; ctx.fillRect(Math.floor(m.e - 20 * k), yb, Math.ceil((W + 40) * k), bottom - yb); }
  ctx.restore();
}
// image gardée à la résolution de l'écran, posée au pixel près ; box = [x0, y0, w, h] autour du point (x, y)
let S1_SPR = new Map();
let S1_M = null, S1_K = 0;
function s1Put(key, x, y, box, paint, a = 1){
  if(!DECOR.prep && (x + box[0] > W + 30 || x + box[0] + box[2] < -30 || y + box[1] > H + 30 || y + box[1] + box[3] < -30 || a <= 0)) return;
  let c = S1_SPR.get(key);
  if(!c) S1_SPR.set(key, c = decorToile(box[2] * S1_K, box[3] * S1_K));
  if(c.fait < c.tr) decorCuit(c, g => { g.setTransform(S1_K, 0, 0, S1_K, -box[0] * S1_K, -box[1] * S1_K); paint(g); });
  if(DECOR.prep) return;   // préparation : rien à poser
  const ga = ctx.globalAlpha; ctx.globalAlpha = ga * a;
  // dans le repère du jeu, mais calé sur les pixels de l'écran : image nette
  const dx = Math.round(S1_M.e + (x + box[0]) * S1_K), dy = Math.round(S1_M.f + (y + box[1]) * S1_K);
  ctx.drawImage(c, (dx - S1_M.e) / S1_K, (dy - S1_M.f) / S1_K, c.width / S1_K, c.height / S1_K);
  ctx.globalAlpha = ga;
}
// dégradé vertical de y0 à y1 (couleurs à intervalles égaux) ; seulement pendant une cuisson, jamais à chaque image
const s1Grad = (g, y0, y1, ...st) => { const r = g.createLinearGradient(0, y0, 0, y1); st.forEach((c, i) => r.addColorStop(i / (st.length - 1), c)); return r; };
// voile dégradé posé seulement sur ce qui est déjà peint dans la bande
function s1Voile(g, x0, x1, top, bot, y0, y1, c0, c1){
  g.globalCompositeOperation = 'source-atop'; g.fillStyle = s1Grad(g, y0, y1, c0, c1); g.fillRect(x0, top, x1 - x0, bot - top); g.globalCompositeOperation = 'source-over';
}
function mixHex(a, b, t){ const A = hexRGB(a), B = hexRGB(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); }

// lueur posée pendant une cuisson (image du dégradé, étirée) ; rgb = 'r,g,b'
function s1Halo(g, x, y, rx, ry, rgb, a){ const k = g.globalAlpha; g.globalAlpha = k * a; g.drawImage(glowSprite(rgb, true), x - rx, y - ry, rx * 2, ry * 2); g.globalAlpha = k; }
// éclaire un relief selon sa pente : ce qui descend vers la droite regarde le soleil (lit), l'autre versant est à l'ombre
function s1Pente(g, fn, x0, x1, top, bot, lit, ombre, force){
  const pas = 14, a = Math.floor(x0 / pas) * pas, n = Math.ceil((x1 - a) / pas), r = g.createLinearGradient(a, 0, a + n * pas, 0);
  for(let i = 0; i <= n; i++){ const x = a + i * pas, p = clamp((fn(x + 7) - fn(x - 7)) / 14 * force, -1, 1); r.addColorStop(i / n, p > 0 ? rgba(lit, p) : rgba(ombre, -p)); }
  g.fillStyle = r; g.fillRect(a, top, n * pas, bot - top);
}
// dégradé horizontal (un volume rond ou un mur éclairé de côté) ; seulement pendant une cuisson
const s1GradX = (g, x0, x1, ...st) => { const r = g.createLinearGradient(x0, 0, x1, 0); st.forEach((c, i) => r.addColorStop(i / (st.length - 1), c)); return r; };

// le ciel change un peu d'une salle à l'autre (le matin finit, le soir tombe) ; null = le ciel du thème
const S1_SKY = {
  hills:[null, null, ['#4fb0f6', '#a4dcfd', '#eef7f4'], ['#4f9fe6', '#bcdcea', '#ffe6b4']],
  tower:[null, ['#5341a3', '#e87f90', '#ffc890'], ['#4a3a99', '#d9708c', '#ffb585'], ['#3a2f86', '#b95f8e', '#f79d7f'], ['#2f2873', '#97528c', '#e88a7c']],
};
const S1_DECO = new Set(['hills', 'cave', 'tower', 'fortress', 'ascent', 'night']);
const S1_BACK_K = 2.4;   // pixels par unité du fond, au plus (le lointain reste à peine plus doux que la salle ; moins de pixels à remplir)
const s1Ciel = deco => S1_SKY[deco] && chIndex === (deco === 'hills' ? 0 : 2) ? S1_SKY[deco][rIndex] || null : null;   // le ciel propre à la salle
function drawDecorS1(deco, cx, cy, by, th){
  S1_M = ctx.getTransform();
  const k = Math.hypot(S1_M.a, S1_M.b) || 1;
  S1_K = k;
  S1_VAR = deco === 'hills' ? (chIndex === 0 && rIndex === 3 ? 'soir|' : '') : deco === 'tower' && chIndex === 2 ? rIndex + '|' : '';
  if(!DECOR.prep && DECOR.va !== S1_VAR){ DECOR.va = S1_VAR; for(const [q, b] of S1_BANDES) if(b.va !== S1_VAR) S1_BANDES.delete(q); }   // l'heure de la salle quittée
  if(S1_SPR.size > 90) S1_SPR.clear();
  const sky = s1Ciel(deco);   // (peint par drawBackground, 08)
  if(deco === 'hills') s1Plaines(cx, by, th);
  else if(deco === 'cave') s1Grottes(cx, by, th);
  else if(deco === 'tower') s1Tour(cx, by, th, sky || th.sky);
  else if(deco === 'night') s1Etoiles(cx, cy, by, th);
  else if(deco === 'ascent') s1Fuite(cx, cy, th);
  else s1Forteresse(cx, by, th);
  if(deco === 'fortress' || deco === 'ascent') s1Lueur(cy);
}

// ---- nuages : quatre formes au ventre plat, éclairées par le haut ----
const S1_NUAGES = [
  [[-34, -6, 11], [-18, -15, 16], [4, -22, 21], [26, -13, 15], [41, -6, 10]],
  [[-26, -6, 10], [-10, -12, 14], [10, -9, 12], [24, -5, 8]],
  [[-52, -6, 10], [-36, -13, 15], [-14, -20, 19], [8, -14, 15], [26, -19, 17], [46, -9, 12], [60, -5, 8]],
  [[-18, -5, 8], [-4, -9, 11], [12, -5, 8]],
].map(bl => ({bl, x0:Math.min(...bl.map(b => b[0] - b[2])), x1:Math.max(...bl.map(b => b[0] + b[2])), top:Math.min(...bl.map(b => b[1] - b[2]))}));
function s1Nuage(n, x, y, s, light, dark, a){
  const {bl, x0, x1, top} = S1_NUAGES[n];
  s1Put(`nuage|${n}|${s}|${light}|${dark}`, x, y, [(x0 - 2) * s, (top - 2) * s, (x1 - x0 + 4) * s, (6 - top) * s], g => {
    g.scale(s, s); g.fillStyle = light;
    g.beginPath(); for(const [bx, b, r] of bl){ g.moveTo(bx + r, b); g.arc(bx, b, r, 0, TAU); } g.fill();
    g.clearRect(x0 - 4, 1, x1 - x0 + 8, 40);   // ventre plat
    rr(x0 + 3, -10, x1 - x0 - 6, 12, 6); g.fill();
    g.globalCompositeOperation = 'source-atop';
    const omb = mixHex(dark, '#7f9fd0', 0.22);
    g.fillStyle = s1Grad(g, top * 0.75, 3, rgba(omb, 0.1), omb); g.fillRect(x0 - 2, top - 2, x1 - x0 + 4, 8 - top);
    for(const [bx, b, r] of bl){   // chaque boule : ombre en bas à gauche, sommet éclairé côté soleil
      const q = g.createRadialGradient(bx + r * 0.38, b - r * 0.46, r * 0.1, bx + r * 0.1, b - r * 0.1, r * 1.02);
      q.addColorStop(0, light); q.addColorStop(0.5, rgba(light, 0.85)); q.addColorStop(1, rgba(light, 0)); g.fillStyle = q; g.beginPath(); g.arc(bx, b, r, 0, TAU); g.fill();
    }
    g.fillStyle = s1Grad(g, -9, 2, rgba(omb, 0), rgba(omb, 0.85)); g.fillRect(x0 - 2, -9, x1 - x0 + 4, 12);
  }, a);
}
// une mer de nuages : moutonnement continu, clair en haut, qui se fond dans le bas
// rim (facultatif) : liseré de l'astre sur le dessus droit de chaque boule
// v0.10.01 : de vrais cumulus : des tas bombés de hauteurs différentes, chacun d'une seule masse éclairée par le haut (avant : une
// rangée de boules presque toutes à la même hauteur, l'air écrasées)
const S1_TAS = [   // [x, y, rayon] : le tas fait environ 2 de demi-largeur ; y = 0 au pied
  [[-1.75, -0.15, 0.62], [-1.0, -0.62, 0.82], [0.05, -1.25, 1.0], [1.0, -0.72, 0.84], [1.8, -0.18, 0.6], [0, 0, 1.1]],
  [[-1.8, -0.1, 0.6], [-1.15, -0.5, 0.74], [-0.35, -0.95, 0.86], [0.62, -1.5, 0.78], [1.15, -0.75, 0.86], [1.85, -0.1, 0.66], [0.2, 0, 1.1]],
  [[-1.85, -0.05, 0.62], [-0.95, -0.45, 0.8], [0.1, -0.62, 0.9], [1.05, -0.4, 0.76], [1.8, 0, 0.6]],
  [[-1.7, -0.2, 0.7], [-0.85, -1.15, 0.84], [-0.1, -1.85, 0.74], [0.55, -1.1, 0.92], [1.35, -0.45, 0.76], [2, 0, 0.55], [-0.2, 0, 1.2]],
];
function s1Mer(key, f, cx, base, light, dark, seed, r0, rim){
  const haut = -r0 * 3.6;
  s1Band('mer|' + key, f, cx, base, haut, 60, (g, x0, x1) => {
    const pas = r0 * 2.5, omb = mixHex(light, dark, 0.7);
    for(let m = 0; m < 3; m++){   // trois rangs, du plus loin (haut) au plus près (bas)
      const by = m * r0 * 0.85, lu = m ? mixHex(light, omb, m * 0.2) : light;
      for(let q = 0; q < 2; q++) for(let i = Math.floor(x0 / pas) - 2; i * pas < x1 + pas * 2; i++){
        if((i & 1) !== q) continue;
        const h = n => hash(i * 13 + n * 7 + seed + m * 41), X = i * pas + (h(1) - 0.5) * pas * 0.5 + (m & 1 ? pas * 0.5 : 0);
        const e = r0 * (0.72 + h(2) * 0.42) * (m ? 0.95 : 1.05), sens = h(3) < 0.5 ? -1 : 1, bl = S1_TAS[Math.floor(h(4) * 3.99)];
        const top = Math.min(...bl.map(b => b[1] - b[2])) * e;
        g.beginPath(); for(const [a, b, r] of bl){ const u = X + a * e * sens, v = by + b * e; g.moveTo(u + r * e, v); g.arc(u, v, r * e, 0, TAU); }
        g.fillStyle = s1Grad(g, by + top, by + e * 0.9, mixHex(lu, omb, 0.18), omb); g.fill();   // la masse
        for(const [a, b, r] of bl){   // chaque bosse prend un peu de lumière par le haut, sans bord
          const u = X + a * e * sens, v = by + b * e, R = r * e, k = clamp(1.05 + (b * e) / (top * 1.1) * 0.5 - 0.5, 0.35, 1);
          const c = g.createRadialGradient(u + R * 0.28, v - R * 0.5, R * 0.05, u + R * 0.1, v - R * 0.12, R);
          c.addColorStop(0, rgba(rim || lu, k)); c.addColorStop(0.5, rgba(lu, k * 0.6)); c.addColorStop(1, rgba(lu, 0)); g.fillStyle = c; g.beginPath(); g.arc(u, v, R, 0, TAU); g.fill();
        }
      }
    }
    g.fillStyle = s1Grad(g, r0 * 1.5, r0 * 2.2, rgba(omb, 0), omb); g.fillRect(x0, r0 * 1.5, x1 - x0, 64);
    s1Voile(g, x0, x1, haut, 62, -r0 * 0.2, 48, rgba(dark, 0), dark);
  }, dark);
}
// vol d'oiseaux très loin : petits « v » qui battent des ailes
function s1Oiseaux(n, cx, y0, col, seed, v){
  const t = s1T(), lead = s1Mod(hash(seed) * 900 + t * v - cx * 0.1, W + 260) - 120;
  ctx.strokeStyle = col; ctx.lineWidth = 1.2; ctx.lineCap = 'round'; ctx.beginPath();
  for(let i = 0; i < n; i++){
    const side = i % 2 ? 1 : -1, r = Math.ceil(i / 2);
    const x = lead - r * 13 - hash(i + seed) * 5, y = y0 + side * r * 6 + Math.sin(t * 0.02 + i) * 2, f = Math.sin(t * 0.17 + i * 1.3) * 2.6;
    ctx.moveTo(x - 5, y - f); ctx.quadraticCurveTo(x - 2.5, y - 1.6, x, y); ctx.quadraticCurveTo(x + 2.5, y - 1.6, x + 5, y - f);
  }
  ctx.stroke();
}

// =====================================================================
//  1. LES PLAINES
// =====================================================================
const S1_FAR = x => Math.sin(x * 0.011) * 22 + Math.sin(x * 0.027 + 1.3) * 10;
const S1_MID = x => Math.sin(x * 0.015) * 16 + Math.sin(x * 0.037 + 1.3) * 7;
const s1Moulin = k => k * 560 + 300 + hash(k * 41) * 170;   // x des moulins, sur les collines du fond (f = 0.18)
function s1Crete(g, fn, x0, x1, bot){
  g.beginPath(); g.moveTo(x0, bot); for(let x = Math.floor(x0 / 4) * 4; x <= x1 + 4; x += 4) g.lineTo(x, fn(x)); g.lineTo(x1 + 4, bot); g.closePath();
}
// le soleil est à droite : feuillage clair à droite, ombre bleutée à gauche, et l'ombre de l'arbre couchée dans l'herbe à gauche
function s1Arbre(g, x, y, s, q, col){
  const omb = mixHex(col, '#24507a', 0.36), clair = mixHex(col, '#fff08a', 0.36), vif = mixHex(col, '#fff6b8', 0.58);
  g.fillStyle = 'rgba(28,84,82,0.26)'; g.beginPath(); g.ellipse(x - 10 * s, y + 0.5 * s, 14 * s, 2.6 * s, 0.06, 0, TAU); g.fill();
  g.fillStyle = '#5e5a4c'; g.fillRect(x - 1.4 * s, y - 9 * s, 2.8 * s, 10 * s); g.fillStyle = '#a58a62'; g.fillRect(x + 0.4 * s, y - 9 * s, s, 10 * s);
  if(q < 0.22){          // peuplier
    g.fillStyle = omb; g.beginPath(); g.ellipse(x, y - 19 * s, 4.8 * s, 14 * s, 0, 0, TAU); g.fill();
    g.fillStyle = col; g.beginPath(); g.ellipse(x + 1 * s, y - 19.6 * s, 3.7 * s, 12.8 * s, 0, 0, TAU); g.fill();
    g.fillStyle = clair; g.beginPath(); g.ellipse(x + 2.2 * s, y - 21 * s, 2 * s, 10 * s, 0, 0, TAU); g.fill();
  } else if(q < 0.4){    // sapin aux étages arrondis
    for(let i = 0; i < 3; i++){
      const w = (9 - i * 2.2) * s, yy = y - (5 + i * 7) * s;
      g.fillStyle = omb; g.beginPath(); g.moveTo(x - w, yy); g.quadraticCurveTo(x - w * 0.3, yy - 4 * s, x, yy - 11 * s); g.quadraticCurveTo(x + w * 0.3, yy - 4 * s, x + w, yy); g.quadraticCurveTo(x, yy + 3 * s, x - w, yy); g.fill();
      g.fillStyle = i === 2 ? clair : mixHex(col, '#fff08a', 0.14 + i * 0.08); g.beginPath(); g.moveTo(x, yy - 11 * s); g.quadraticCurveTo(x + w * 0.3, yy - 4 * s, x + w, yy); g.quadraticCurveTo(x + w * 0.5, yy + 1.4 * s, x + w * 0.05, yy + 1.4 * s); g.quadraticCurveTo(x + w * 0.16, yy - 5 * s, x, yy - 11 * s); g.fill();
    }
  } else {               // buisson, ou grand arbre rond fait de trois boules
    const bl = q < 0.6 ? [[-6, -3, 5], [7, -3, 5], [0, -6, 6.5]] : [[-7, -12, 6.8], [7, -12, 6.8], [0, -18, 9.2]];
    const ball = (dx, dy, k, c) => { g.fillStyle = c; g.beginPath(); for(const [a, b, r] of bl){ g.moveTo(x + (a + dx * r + r * k) * s, y + (b + dy * r) * s); g.arc(x + (a + dx * r) * s, y + (b + dy * r) * s, r * s * k, 0, TAU); } g.fill(); };
    ball(0, 0, 1, omb); ball(0.14, -0.12, 0.84, col); ball(0.32, -0.32, 0.52, clair); ball(0.42, -0.44, 0.24, vif);
  }
}
// mur de face éclairé, pignon de gauche à l'ombre, toit clair côté soleil, ombre portée à gauche
function s1Maison(g, x, y, s, wall, roof){
  g.fillStyle = 'rgba(40,96,88,0.24)'; g.beginPath(); g.ellipse(x - 9 * s, y + 2.4 * s, 13 * s, 2.6 * s, 0, 0, TAU); g.fill();
  g.fillStyle = wall; g.fillRect(x - 8 * s, y - 9 * s, 16 * s, 12 * s);
  g.fillStyle = 'rgba(84,96,150,0.36)'; g.fillRect(x - 8 * s, y - 9 * s, 5 * s, 12 * s); g.fillRect(x - 3 * s, y - 9 * s, 11 * s, 1.5 * s);
  g.fillStyle = roof; g.beginPath(); g.moveTo(x - 10 * s, y - 8.5 * s); g.lineTo(x - 5 * s, y - 16 * s); g.lineTo(x + 5 * s, y - 16 * s); g.lineTo(x + 10 * s, y - 8.5 * s); g.closePath(); g.fill();
  g.fillStyle = 'rgba(70,60,120,0.34)'; g.beginPath(); g.moveTo(x - 10 * s, y - 8.5 * s); g.lineTo(x - 5 * s, y - 16 * s); g.lineTo(x - 2.6 * s, y - 8.5 * s); g.fill();
  g.fillStyle = 'rgba(255,226,160,0.4)'; g.beginPath(); g.moveTo(x + 5 * s, y - 16 * s); g.lineTo(x + 10 * s, y - 8.5 * s); g.lineTo(x + 4 * s, y - 8.5 * s); g.lineTo(x + 1 * s, y - 16 * s); g.fill();
  g.fillStyle = roof; g.fillRect(x + 2.5 * s, y - 20 * s, 2.5 * s, 5 * s);
  g.fillStyle = shade(roof, -0.3); g.fillRect(x - 1 * s, y - 5.5 * s, 2.4 * s, 3 * s); g.fillRect(x + 3.6 * s, y - 5.5 * s, 2.4 * s, 3 * s);
}
// une chaîne de montagnes : versants de droite au soleil, versants de gauche bleutés, ravines, neige à deux tons ; le pied se perd dans la brume
function s1Monts(key, f, cx, base, hmax, step, lit, dark, seed, neige, loin){
  s1Band(key, f, cx, base, -hmax - 14, 40, (g, x0, x1) => {
    if(loin){   // une chaîne encore plus lointaine, presque de la couleur du ciel
      g.fillStyle = s1Grad(g, -hmax, 0, mixHex(lit, '#bfe6fb', 0.62), '#d9f1fc'); g.beginPath(); g.moveTo(x0, 42);
      for(let x = Math.floor(x0 / 22) * 22; x <= x1 + 22; x += 22) g.lineTo(x, -hmax * (0.5 + 0.24 * Math.sin(x * 0.013 + 2) + 0.16 * Math.sin(x * 0.031)) - hash(x + 7) * 9);
      g.lineTo(x1 + 22, 42); g.fill();
    }
    const i0 = Math.floor(x0 / step) - 2;
    for(let n = 0; n < 2; n++) for(let i = i0; i * step < x1 + step * 2; i++){
      if((i & 1) !== n) continue;
      const q = j => hash(i * 37 + j * 5 + seed), x = i * step + hash(i * 23 + seed) * step * 0.4, y = -hmax * (0.5 + hash(i * 29 + seed) * 0.5), w = step * 0.95, P = (u, v) => [x + u * w, y * v];
      const poly = (c, ...pts) => { g.fillStyle = c; g.beginPath(); pts.forEach(([u, v], j) => { const p = P(u, v); j ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }); g.fill(); };
      const bas = 42 / y, som = [0, 1], ar = [[-0.05, 0.8], [0.05, 0.62], [-0.05, 0.4], [0.07, 0.2], [0.02, bas]];   // l'arête qui sépare ombre et lumière
      const dr = [[0.09, 0.86], [0.17, 0.75], [0.25, 0.68], [0.36, 0.5], [0.5, 0.45], [0.7, 0.24], [1, bas]], ga = [[-1, bas], [-0.66, 0.26], [-0.44, 0.47], [-0.3, 0.52], [-0.18, 0.76], [-0.1, 0.83]];
      poly(lit, som, ...dr, ...ar.slice().reverse()); poly(dark, som, ...ar, ...ga);
      const mi = mixHex(lit, dark, 0.62), cl = mixHex(dark, lit, 0.42);
      poly(mi, [0.17, 0.75], [0.15 + q(1) * 0.05, 0.5], [0.24, 0.3], [0.2, 0.1], [0.1, 0.22], [0.11, 0.45]); poly(mi, [0.5, 0.45], [0.43, 0.26], [0.52, 0.04], [0.36, 0.12], [0.36, 0.3]);
      poly(cl, [-0.18, 0.76], [-0.13, 0.55], [-0.2, 0.34], [-0.14, 0.12], [-0.3, 0.2], [-0.27, 0.45]); poly(cl, [-0.44, 0.47], [-0.4, 0.28], [-0.5, 0.08], [-0.6, 0.18]);
      if(neige && y < -hmax * 0.6){
        poly('#fffdf4', som, [0.09, 0.86], [0.17, 0.75], [0.21, 0.71], [0.16, 0.68], [0.12, 0.73], [0.08, 0.62], [0.04, 0.68], [0.02, 0.68], [-0.05, 0.8]);
        poly('#c6dcf4', som, [-0.05, 0.8], [0.02, 0.69], [-0.04, 0.66], [-0.08, 0.74], [-0.13, 0.67], [-0.2, 0.71], [-0.18, 0.76], [-0.1, 0.83]);
      }
    }
    s1Voile(g, x0, x1, -hmax, 42, -hmax * 0.72, 14, 'rgba(226,245,255,0)', 'rgba(226,245,255,0.96)');
  }, '#e2f5ff');
}
function s1Plaines(cx, by, th){
  const t = s1T(), sx = 520 - cx * 0.02, sy = 66 + by * 0.25, soir = chIndex === 0 && rIndex === 3;   // 1-4 : fin d'après-midi
  s1Put('astre' + soir, sx, sy, [-190, -150, 380, 300], g => {   // le soleil et sa lumière qui se répand dans le ciel
    s1Halo(g, 0, 0, 190, 150, soir ? '255,226,160' : '236,250,255', 0.62); s1Halo(g, 0, 0, 84, 84, soir ? '255,214,120' : '255,250,214', 0.8); s1Halo(g, 0, 0, 40, 40, '255,244,170', 1);
    g.fillStyle = soir ? '#ffe890' : '#fff3a6'; g.beginPath(); g.arc(0, 0, 22, 0, TAU); g.fill();
  });
  s1Band('cirrus', 0.03, cx, 0, 8, 150, (g, x0, x1) => {   // voiles de nuages très hauts
    g.lineCap = 'round';
    for(let i = Math.floor(x0 / 150) - 2; i * 150 < x1 + 200; i++){
      const x = i * 150 + hash(i * 9) * 80, y = 26 + hash(i * 5 + 2) * 90;
      for(let j = 0; j < 4; j++){ g.strokeStyle = `rgba(255,255,255,${0.1 + hash(i + j * 3) * 0.14})`; g.lineWidth = 1.5 + hash(i * 3 + j) * 2.5; g.beginPath(); g.moveTo(x + j * 9, y + j * 4); g.quadraticCurveTo(x + 60, y - 8 + j * 4, x + 110 + j * 12, y + j * 3 - 12); g.stroke(); }
    }
  });
  // nuages : petits et bas au fond, gros et hauts devant ; répartis pour ne plus s'empiler
  const N = 7, span = W + 260, sh = soir ? '#f3dcc8' : th.cloudShade;
  for(let i = 0; i < N; i++){
    const near = i % 2, f = near ? 0.13 : 0.06;
    const x = s1Mod((i + 0.15 + hash(i * 7 + rIndex * 5) * 0.6) * span / N - cx * f + t * (near ? 0.09 : 0.045), span) - 130;
    const y = near ? 58 + hash(i * 13 + rIndex) * 56 + by * 0.22 : 118 + hash(i * 11 + rIndex) * 44 + by * 0.3;
    s1Nuage(near ? (i % 4 === 1 ? 0 : 2) : (i % 4 ? 1 : 3), x, y, near ? 0.92 : 0.7, '#ffffff', sh, near ? 1 : 0.75);
  }
  if(by > 20) s1Ballon(cx, by, t);
  s1Oiseaux(5, cx, 92 + by * 0.25, 'rgba(70,104,140,0.55)', 3 + rIndex * 7, 0.35);
  s1Monts('monts1', 0.05, cx, 212 + by * 0.9, 108, 190, soir ? '#dcdfe0' : '#cfe6f0', '#93bfe0', 3, true, true);
  s1Monts('monts2', 0.09, cx, 224 + by * 0.95, 60, 130, soir ? '#cfdcb8' : '#b9e0c6', '#7fb9cc', 11, false, false);
  // la brume au pied des monts ; en altitude, elle devient une mer de nuages
  s1Mer('plaines', 0.11, cx, 240 + by * 0.36, '#ffffff', soir ? '#e6e2e0' : '#cfe8fa', 5, 17);
  // collines du fond : champs, haies, villages, moulins
  s1Band('champs', 0.18, cx, 238 + by, -70, 70, (g, x0, x1) => {
    s1Crete(g, S1_FAR, x0, x1, 72); g.fillStyle = th.far; g.fill();
    g.globalCompositeOperation = 'source-atop';
    const tons = ['#d3eda4', '#a2d98f', '#eadf9a', '#aee09c'];
    for(let i = Math.floor(x0 / 46) - 2; i * 46 < x1 + 60; i++) for(let j = 0; j < 3; j++){
      const q = hash(i * 13 + j * 31 + 5); if(q > 0.7) continue;
      const x = i * 46 + j * 17, y = S1_FAR(x + 20) + 5 + j * 17, w = 42, h = 12 + j * 2, sl = S1_FAR(x + w) - S1_FAR(x);
      g.fillStyle = tons[Math.floor(q * 6) % 4]; g.beginPath(); g.moveTo(x + 5, y); g.lineTo(x + w, y + sl * 0.8); g.lineTo(x + w - 6, y + h + sl * 0.8); g.lineTo(x - 4, y + h); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(70,140,90,0.34)'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(x + 5, y); g.lineTo(x - 4, y + h); g.lineTo(x + w - 6, y + h + sl * 0.8); g.stroke();   // la haie, à l'ombre
      if(q < 0.36){ g.strokeStyle = 'rgba(96,150,70,0.3)'; g.lineWidth = 0.9; g.beginPath(); for(let k = 1; k < 6; k++){ g.moveTo(x + 5 + k * 6, y + sl * 0.14 * k); g.lineTo(x - 4 + k * 6, y + h + sl * 0.14 * k); } g.stroke(); }
    }
    s1Pente(g, S1_FAR, x0, x1, -40, 72, '#fff3a0', '#2f6f8a', 0.95);
    for(let i = Math.floor(x0 / 210) - 2; i * 210 < x1 + 210; i++){ const x = i * 210 + hash(i * 3 + 1) * 90; s1Halo(g, x, S1_FAR(x) + 14 + hash(i * 5) * 14, 92, 15, '38,96,130', 0.42); }   // ombres de nuages sur les champs
    for(let k = Math.floor((x0 - 900) / 560); s1Moulin(k) < x1 + 260; k++){   // une rivière qui descend vers nous et reflète le ciel
      const rx = s1Moulin(k) + 150, c = u => rx + Math.sin(u * 6 + k) * (8 + 26 * u) - u * 30, yy = u => S1_FAR(rx) + 5 + u * 62, L = u => 1 + u * u * 15;
      const ruban = (e, col) => { g.fillStyle = col; g.beginPath(); for(let i = 0; i <= 20; i++) g.lineTo(c(i / 20) - L(i / 20) - e, yy(i / 20)); for(let i = 20; i >= 0; i--) g.lineTo(c(i / 20) + L(i / 20) + e, yy(i / 20)); g.fill(); };
      ruban(1.2, 'rgba(70,140,110,0.5)'); ruban(0, s1Grad(g, yy(0), yy(1), '#f4fdff', '#a5dcf6', '#7cc3ea'));
      g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 0.9; g.beginPath(); for(let i = 3; i < 16; i++){ const u = i / 17, x = c(u) + (hash(i + k) - 0.4) * L(u); g.moveTo(x - 1 - u * 4, yy(u)); g.lineTo(x + 1 + u * 4, yy(u)); } g.stroke();
    }
    g.globalCompositeOperation = 'source-over';
    for(let i = Math.floor(x0 / 30) - 1; i * 30 < x1 + 30; i++){   // haies et bosquets pâles
      const q = hash(i * 17 + 8); if(q > 0.45) continue;
      const x = i * 30 + q * 20, y = S1_FAR(x) + 1; for(const [c, d, m] of [['#74b795', 0, 1], [q < 0.2 ? '#9ad68c' : '#a9dd93', 0.8, 0.78]]){ g.fillStyle = c; g.beginPath(); for(const [a, r] of [[-5, 3.4], [0, 4.8], [6, 3.6]]){ g.moveTo(x + a + d + r * m, y - 2 - d); g.arc(x + a + d, y - 2 - d, r * m, 0, TAU); } g.fill(); }
    }
    for(let k = Math.floor((x0 - 600) / 560); s1Moulin(k) < x1 + 160; k++){   // le moulin (ses ailes tournent à part), le hameau, le clocher
      const mx = s1Moulin(k), my = S1_FAR(mx) + 3;
      g.fillStyle = 'rgba(40,96,88,0.24)'; g.beginPath(); g.ellipse(mx - 9, my, 13, 2.4, 0, 0, TAU); g.fill();
      g.fillStyle = '#fff6df'; g.beginPath(); g.moveTo(mx - 5, my); g.lineTo(mx - 3.2, my - 21); g.lineTo(mx + 3.2, my - 21); g.lineTo(mx + 5, my); g.fill();
      g.fillStyle = '#bfbccb'; g.beginPath(); g.moveTo(mx - 5, my); g.lineTo(mx - 3.2, my - 21); g.lineTo(mx - 1, my - 21); g.lineTo(mx - 1, my); g.fill();
      g.fillStyle = '#c98d74'; g.beginPath(); g.moveTo(mx - 4.4, my - 20.5); g.quadraticCurveTo(mx, my - 29, mx + 4.4, my - 20.5); g.fill();
      for(let j = 0; j < 4; j++){ const hx = mx - 92 + j * 17 + hash(k * 5 + j) * 5; s1Maison(g, hx, S1_FAR(hx) + 5 + (j % 2) * 4, 0.62 + hash(k + j * 3) * 0.2, '#fff3da', j % 2 ? '#d19a80' : '#c48a7c'); }
      const ex = mx - 74, ey = S1_FAR(ex) + 2;
      g.fillStyle = '#fff3da'; g.fillRect(ex - 3, ey - 21, 6, 22); g.fillStyle = '#b9b9cc'; g.fillRect(ex - 3, ey - 21, 2.4, 22); g.fillStyle = '#7189ad'; g.beginPath(); g.moveTo(ex - 4, ey - 21); g.lineTo(ex, ey - 33); g.lineTo(ex + 4, ey - 21); g.fill(); g.fillStyle = '#a9c0d6'; g.beginPath(); g.moveTo(ex, ey - 33); g.lineTo(ex + 4, ey - 21); g.lineTo(ex + 0.4, ey - 21); g.fill();
    }
    s1Voile(g, x0, x1, -40, 72, 0, 60, soir ? 'rgba(255,214,140,0.16)' : 'rgba(225,246,220,0)', soir ? 'rgba(255,236,190,0.7)' : 'rgba(225,246,220,0.72)');
  }, '#d7f0cb');
  if(238 + by < H + 40){   // les ailes des moulins
    ctx.strokeStyle = '#a8876f'; ctx.lineWidth = 0.9; ctx.lineCap = 'butt';
    for(let k = Math.floor((cx * 0.18 - 700) / 560); s1Moulin(k) - cx * 0.18 < W + 30; k++){
      const x = s1Moulin(k) - cx * 0.18, y = 238 + by + S1_FAR(s1Moulin(k)) - 19; if(x < -30) continue;
      ctx.fillStyle = 'rgba(255,252,240,0.92)';
      ctx.beginPath(); const a0 = t * 0.012 + k;
      for(let q = 0; q < 4; q++){ const c = Math.cos(a0 + q * TAU / 4), s = Math.sin(a0 + q * TAU / 4); ctx.moveTo(x + c * 3, y + s * 3); ctx.lineTo(x + c * 16, y + s * 16); ctx.lineTo(x + c * 16 - s * 4, y + s * 16 + c * 4); ctx.lineTo(x + c * 4 - s * 3.4, y + s * 4 + c * 3.4); ctx.closePath(); }
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#a8876f'; ctx.beginPath(); ctx.arc(x, y, 1.6, 0, TAU); ctx.fill();
    }
  }
  // la colline devant : arbres variés, barrières ; plus claire vers le bas pour que les trous restent profonds
  const arbre = mixHex(th.tree, th.mid, 0.26);
  s1Band('bocage', 0.38, cx, 282 + by, -64, 90, (g, x0, x1) => {
    s1Crete(g, S1_MID, x0, x1, 92); g.fillStyle = s1Grad(g, -24, 84, shade(th.mid, 0.02), mixHex(th.mid, '#6cbf78', 0.4), '#a9dc98'); g.fill();
    g.globalCompositeOperation = 'source-atop';
    s1Pente(g, S1_MID, x0, x1, -30, 92, '#fff08a', '#1f6a78', 0.7);
    for(let i = Math.floor(x0 / 260) - 2; i * 260 < x1 + 200; i++){ const x = i * 260 + hash(i * 3) * 110; s1Halo(g, x, S1_MID(x) + 26 + hash(i * 7) * 22, 120, 20, '24,92,104', 0.36); s1Halo(g, x + 140, S1_MID(x + 140) + 16, 90, 16, '255,250,170', 0.42); }   // l'ombre d'un nuage passe, puis le soleil revient
    g.strokeStyle = 'rgba(255,255,205,0.5)'; g.lineWidth = 2.4; g.beginPath(); for(let x = Math.floor(x0 / 4) * 4; x <= x1; x += 4) g.lineTo(x, S1_MID(x) + 1); g.stroke();
    g.lineWidth = 1; g.lineCap = 'round';   // touffes : le brin de gauche à l'ombre, celui de droite au soleil
    for(const [c, d] of [['rgba(38,116,74,0.42)', -2], ['rgba(236,250,150,0.6)', 2]]){ g.strokeStyle = c; g.beginPath(); for(let i = Math.floor(x0 / 13); i * 13 < x1; i++){ const q = hash(i * 5 + 1), x = i * 13 + q * 9, y = S1_MID(x) + 8 + hash(i * 9) * 50; g.moveTo(x + d, y - 3.4); g.lineTo(x, y); } g.stroke(); }
    for(let i = Math.floor(x0 / 9); i * 9 < x1; i++){   // fleurs des champs, par taches
      if(hash(Math.floor(i / 11) * 13 + 5) < 0.5 || hash(i * 7) < 0.3) continue;
      const x = i * 9 + hash(i) * 6; g.fillStyle = ['#fffbe8', '#ffe27a', '#ffb9c8'][Math.floor(hash(Math.floor(i / 11)) * 3)]; g.beginPath(); g.arc(x, S1_MID(x) + 12 + hash(i * 3) * 34, 0.8 + hash(i * 5) * 0.5, 0, TAU); g.fill();
    }
    g.globalCompositeOperation = 'source-over';
    for(let k = Math.floor(x0 / 58) - 1; k * 58 < x1 + 60; k++){
      const q = hash(k * 31 + 4); if(q < 0.42) continue;
      const x = k * 58 + hash(k * 7) * 30; s1Arbre(g, x, S1_MID(x) + 3, 0.72 + hash(k * 3) * 0.5, hash(k * 11 + 2), arbre);
    }
    for(let k = Math.floor(x0 / 420) - 1; k * 420 < x1 + 90; k++){   // une barrière de bois, loin derrière
      const bx = k * 420 + 190 + hash(k * 19) * 90; g.strokeStyle = 'rgba(150,112,74,0.7)'; g.lineWidth = 1.3; g.beginPath();
      for(let j = 0; j < 7; j++){ const x = bx + j * 9, y = S1_MID(x) + 2; g.moveTo(x, y); g.lineTo(x, y - 7); if(j){ const px = x - 9, py = S1_MID(px) + 2; g.moveTo(px, py - 5.4); g.lineTo(x, y - 5.4); g.moveTo(px, py - 2.8); g.lineTo(x, y - 2.8); } }
      g.stroke();
    }
    if(soir) s1Voile(g, x0, x1, -64, 92, -30, 70, 'rgba(255,190,90,0.2)', 'rgba(255,190,90,0.06)');
  }, '#a9dc98');
}
// une montgolfière très loin, pour qui grimpe assez haut (1-3)
function s1Ballon(cx, by, t){
  const x = 150 - cx * 0.05 + Math.sin(t * 0.003) * 26, descend = clamp((by - 20) / 130, 0, 1);
  // elle entre par le haut du ciel à mesure qu'on grimpe (avant : elle apparaissait d'un coup au milieu)
  const y = 60 + by * 0.5 - 140 * (1 - easeOutCubic(descend)) + Math.sin(t * 0.011) * 5;
  s1Put('ballon', x, y, [-22, -30, 44, 66], g => {
    g.globalAlpha = 0.85;
    g.fillStyle = '#f7b7a6'; g.beginPath(); g.moveTo(-7, 18); g.quadraticCurveTo(-20, 6, -20, -8); g.arc(0, -8, 20, Math.PI, 0); g.quadraticCurveTo(20, 6, 7, 18); g.closePath(); g.fill();
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = '#fff0dc'; g.beginPath(); g.ellipse(0, -8, 12.5, 30, 0, 0, TAU); g.fill();
    g.fillStyle = '#f7b7a6'; g.beginPath(); g.ellipse(0, -8, 5, 30, 0, 0, TAU); g.fill();
    g.fillStyle = 'rgba(120,130,190,0.18)'; g.beginPath(); g.ellipse(-14, 2, 14, 26, 0, 0, TAU); g.fill();
    g.globalCompositeOperation = 'source-over';
    g.strokeStyle = '#a68a78'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-6, 18); g.lineTo(-4, 26); g.moveTo(6, 18); g.lineTo(4, 26); g.stroke();
    g.fillStyle = '#b88a62'; rr(-5, 26, 10, 7, 2); g.fill();
  });
}

// l'herbe se couche au passage de XELIAX, puis se redresse (renvoie le décalage de la pointe d'un brin, en px)
const S1_PAS = {x:0, y:0, v:0, room:null, f:-1};
function herbePenche(bx, y){
  if(REDUCED || PL_M === null) return 0;   // seulement pendant drawWorld
  const px = player.x + player.w / 2;
  if(S1_PAS.f !== frame){
    if(S1_PAS.room !== room){ S1_PAS.room = room; S1_PAS.x = px; S1_PAS.v = 0; }
    S1_PAS.f = frame;
    S1_PAS.v += (clamp(px - S1_PAS.x, -26, 26) * 0.3 - S1_PAS.v) * 0.25;   // la traînée : l'herbe met un moment à se relever
    S1_PAS.x += (px - S1_PAS.x) * 0.12; S1_PAS.y = player.y + player.h;
  }
  const dy = y - S1_PAS.y; if(dy < -6 || dy > 16) return 0;
  const d = Math.abs(bx - px), w = Math.abs(bx - (px + S1_PAS.x) / 2), sp = 16 + Math.abs(px - S1_PAS.x) / 2;
  let o = d < 20 ? (bx < px ? -1 : 1) * 4.5 * (1 - d / 20) * Math.min(1, d / 5) : 0;
  if(w < sp) o += S1_PAS.v * (1 - w / sp);
  return clamp(o, -6, 6);
}

// =====================================================================
//  2. LES GROTTES
// =====================================================================
// rangée de colonnes naturelles, larges en haut et en bas : bords éclairés par la grande salle derrière, plis en creux et en bosse ;
// des champignons et des géodes luisants éclairent la roche autour d'eux (seulement la roche : la lueur est coupée au bord de la colonne)
function s1Colonnes(key, f, cx, yb, col, light, seed, th){
  s1Band(key, f, cx, yb, -52, H + 4, (g, x0, x1) => {
    const clair = mixHex(col, light, 0.5), omb = mixHex(col, '#061620', 0.5);
    for(let k = Math.floor(x0 / 150) - 2; k * 150 < x1 + 150; k++){
      const j0 = k + seed; if(hash(j0 * 13 + 2) < 0.4) continue;
      const x = k * 150 + hash(j0 * 7) * 60, w = 26 + hash(j0 * 5) * 34, n = 0.42 + hash(k * 3 + seed) * 0.3, m = H * (0.42 + hash(k * 17 + seed) * 0.16);
      // le bord de la roche : évasé en haut et en bas, bosselé (u = -1 à gauche, 1 à droite)
      const bord = (u, y) => { const v = (y - m) / (y < m ? m + 52 : H - m + 4), i = Math.round((y + 60) / 22); return x + u * w * (n + 1.05 * Math.abs(v) ** 2.4) + (hash(i * 7 + k * 13 + (u > 0 ? 3 : 0)) - 0.5) * 9 * Math.abs(u) + Math.sin(y * 0.021 + k) * 5; };
      const trait = (u, y0, y1, suite) => {   // une ligne souple le long de la roche, de y0 à y1
        const d = y1 > y0 ? 22 : -22, n = Math.ceil((y1 - y0) / d); let px = bord(u, y0), py = y0; if(suite) g.lineTo(px, py); else g.moveTo(px, py);
        for(let i = 1; i <= n; i++){ const Y = y0 + i * d, X = bord(u, Y); g.quadraticCurveTo(px, py, (px + X) / 2, (py + Y) / 2); px = X; py = Y; } g.lineTo(px, py);
      };
      g.beginPath(); trait(-1, -60, H + 26); trait(1, H + 26, -60, true); g.closePath();
      g.fillStyle = s1GradX(g, x - w * 1.1, x + w * 1.1, omb, col, clair, col, omb, omb); g.fill();
      g.save(); g.clip();
      const lum0 = hexRGB(light).join(',');
      for(let j = 0; j < 20; j++){   // bosses de la roche : un dessus éclairé, un creux d'ombre dessous (des taches douces, aucun bord net)
        const u = -0.85 + hash(k * 7 + j * 3) * 1.6, y = -30 + j * 20 + hash(k + j * 11) * 14, a = bord(u, y), L = w * (0.24 + hash(k * 3 + j * 5) * 0.26), h = 9 + hash(j * 9 + k) * 9;
        s1Halo(g, a, y + h * 0.9, L * 1.1, h * 1.5, '4,16,24', 0.34); s1Halo(g, a, y, L, h * 1.2, lum0, 0.2 + hash(j * 13 + k) * 0.16);
      }
      g.globalAlpha = 1; g.lineCap = 'round';
      g.fillStyle = s1Grad(g, 30, H, rgba(omb, 0.75), rgba(omb, 0), rgba(omb, 0), rgba(omb, 0.5)); g.fillRect(x - w * 2.4, -52, w * 4.8, H + 60);
      for(const [u, y0, y1] of [[-0.42, -40, m + 30], [0.3, m - 90, H]]){ g.strokeStyle = rgba(omb, 0.7); g.lineWidth = 3; g.beginPath(); trait(u, y0, y1); g.stroke(); }   // deux failles
      g.strokeStyle = rgba(light, 0.42); g.lineWidth = 2.6;   // contre-jour : les bords prennent la lumière de la grande salle
      for(const u of [-1, 1]){ g.beginPath(); trait(u, -60, H + 4); g.stroke(); }
      const champi = hash(k * 23 + seed) < 0.62, geode = !champi && hash(k * 29 + seed) < 0.75, lum = [];
      if(champi) for(let j = 0; j < 3; j++){ const e = hash(k + j) < 0.5 ? -1 : 1; const yy = m - 30 + j * 24 + hash(k * 9 + j) * 14; lum.push([bord(e, yy) - e, yy, e, 5.6 - j * 0.7, th.crystal[k % 2 ? 0 : 2]]); }
      if(geode) lum.push([x + (hash(k * 5) - 0.5) * w * n * 0.7, m - 8 + hash(k * 31) * 40, 0, 8, th.crystal[(k & 1) + 1]]);
      for(const [a, b, , r, c] of lum) s1Halo(g, a, b, r * 9, r * 8, c, 0.34);
      g.restore(); g.globalAlpha = 1;
      for(const [xx, yy, e, r, c] of lum){
        s1Halo(g, xx, yy, 14, 14, c, 0.28);
        if(!e){   // géode : un creux ovale tapissé de cristaux
          g.fillStyle = omb; g.beginPath(); g.ellipse(xx, yy, r * 0.95, r * 1.35, 0.15, 0, TAU); g.fill();
          for(let j = 0; j < 9; j++){ const a = j * 2.4, d = 0.18 + 0.075 * j; g.globalAlpha = 0.45 + hash(j + k) * 0.35; g.fillStyle = j % 3 ? c : '#ffffff'; g.beginPath(); g.ellipse(xx + Math.cos(a) * r * d, yy + Math.sin(a) * r * 1.3 * d, 1.5, 2.2, a, 0, TAU); g.fill(); }
        } else {  // champignon en console : dessous clair, chapeau, reflet
          g.globalAlpha = 0.8; g.fillStyle = mixHex(c, '#0c2630', 0.45); g.beginPath(); g.ellipse(xx + e * 2, yy, r * 1.4, r * 0.4, 0, 0, Math.PI); g.fill();
          g.fillStyle = mixHex(c, '#1f5a66', 0.3); g.beginPath(); g.ellipse(xx + e * 2, yy, r * 1.4, r * 0.85, 0, Math.PI, 0); g.fill();
          g.fillStyle = 'rgba(240,255,255,0.7)'; g.beginPath(); g.ellipse(xx + e * 1.4, yy - r * 0.45, r * 0.6, r * 0.18, -0.15, 0, TAU); g.fill();
        }
        g.globalAlpha = 1;
      }
    }
  });
}
// rochers arrondis du plafond (sgn 1) ou du sol (sgn -1) ; jamais pointus, pour ne pas passer pour des pièges (v64)
function s1Rocs(key, f, cx, base, col, light, step, maxH, sgn, seed){
  const reach = 17 + maxH * 1.1;
  s1Band(key, f, cx, base, sgn > 0 ? -3 : -reach, sgn > 0 ? reach : 3, (g, x0, x1) => {
    const clair = mixHex(col, light, 0.34), i0 = Math.floor(x0 / step) - 2;
    for(let n = 0; n < 2; n++) for(let k = i0; k * step < x1 + step; k++){
      if((k & 1) !== n) continue;
      const x = k * step, h = 15 + hash(k * 13 + seed) * maxH, w = step * (0.75 + hash(k * 7 + seed) * 0.5);
      g.beginPath(); g.moveTo(x, -3 * sgn); g.quadraticCurveTo(x + w * 0.18, h * 0.72 * sgn, x + w * 0.34, h * 0.9 * sgn); g.quadraticCurveTo(x + w / 2, h * 1.1 * sgn, x + w * 0.66, h * 0.9 * sgn); g.quadraticCurveTo(x + w * 0.82, h * 0.72 * sgn, x + w, -3 * sgn); g.closePath();
      g.fillStyle = s1GradX(g, x, x + w, col, clair, col, mixHex(col, '#030c12', 0.4)); g.fill();
      g.save(); g.clip(); g.fillStyle = s1Grad(g, 0, h * sgn, 'rgba(3,12,18,0.6)', 'rgba(3,12,18,0.1)', rgba(light, sgn > 0 ? 0.13 : 0.2)); g.fillRect(x, sgn > 0 ? -3 : -h * 1.1, w, h * 1.1 + 3);
      g.strokeStyle = rgba(light, 0.16); g.lineWidth = 1.6; for(const u of [0.36, 0.58]){ g.beginPath(); g.moveTo(x + w * (u - 0.06), 0); g.quadraticCurveTo(x + w * u, h * 0.5 * sgn, x + w * (u + 0.03), h * 0.82 * sgn); g.stroke(); }
      g.restore();
    }
  });
}
// tout au fond : une salle immense où le jour tombe par une faille ; piliers lointains couleur de brume, lac qui reflète la lumière
function s1Salle(cx, by){
  s1Band('salle', 0.035, cx, by * 0.12, -52, H + 4, (g, x0, x1) => {
    const P = 430, loop = fn => { for(let k = Math.floor(x0 / P) - 2; k * P < x1 + P; k++) fn(k * P + 425, k); };
    g.fillStyle = s1Grad(g, -52, H, 'rgba(10,38,50,0.5)', 'rgba(44,118,130,0.5)', 'rgba(70,156,158,0.5)', 'rgba(20,74,84,0.6)'); g.fillRect(x0, -52, x1 - x0, H + 56);
    loop(x => { s1Halo(g, x, 40, 200, 200, '196,255,238', 0.75); s1Halo(g, x + 40, 268, 210, 80, '170,250,230', 0.7); });
    for(let i = Math.floor(x0 / 74) - 1; i * 74 < x1 + 80; i++){   // piliers très lointains
      const x = i * 74 + hash(i * 3 + 1) * 40, w = 8 + hash(i * 5) * 14, c = mixHex('#3f8f94', '#2c6f78', hash(i * 7)); g.fillStyle = s1GradX(g, x - w, x + w, c, mixHex(c, '#a8fff0', 0.3), c, c);
      g.globalAlpha = 0.6; g.beginPath(); g.moveTo(x - w * 2.2, -52); g.quadraticCurveTo(x - w * 0.6, 60, x - w * 0.5, 160); g.quadraticCurveTo(x - w * 0.6, 240, x - w * 1.5, 284); g.lineTo(x + w * 1.5, 284); g.quadraticCurveTo(x + w * 0.6, 240, x + w * 0.5, 160); g.quadraticCurveTo(x + w * 0.6, 60, x + w * 2.2, -52); g.fill(); g.globalAlpha = 1;
    }
    loop(x => {   // la colonne de jour, en trois pans
      for(const [d, l0, l1, a] of [[-34, 8, 20, 0.5], [-8, 16, 34, 0.62], [30, 6, 16, 0.44]]){
        g.fillStyle = s1Grad(g, -40, 292, `rgba(214,255,244,${a})`, `rgba(190,255,240,${a * 0.7})`, 'rgba(170,250,232,0.04)'); g.beginPath(); g.moveTo(x + d - l0, -52); g.lineTo(x + d + l0, -52); g.lineTo(x + d * 1.7 + 50 + l1, 292); g.lineTo(x + d * 1.7 + 50 - l1, 292); g.fill();
      }
    });
    g.fillStyle = s1Grad(g, 262, H, 'rgba(120,214,206,0)', 'rgba(92,190,188,0.55)', 'rgba(26,92,102,0.75)', 'rgba(12,52,64,0.85)'); g.fillRect(x0, 262, x1 - x0, H - 258);   // le lac, dont le bord se perd dans la brume
    loop(x => { s1Halo(g, x + 50, 296, 130, 22, '226,255,248', 0.95); });
    g.strokeStyle = 'rgba(214,255,246,0.4)'; g.lineWidth = 1; g.beginPath();
    for(let i = Math.floor(x0 / 12); i * 12 < x1; i++){ const u = hash(i * 7 + 2), y = 286 + u * 64, l = 2 + u * 9; if(hash(i * 3) < 0.4) continue; g.moveTo(i * 12 - l, y); g.lineTo(i * 12 + l, y); }
    g.stroke();
  });
}
let S1_FOG = null;
function s1Grottes(cx, by, th){
  const t = s1T(), ga = ctx.globalAlpha;
  s1Salle(cx, by);
  s1Colonnes('colonnes1', 0.07, cx, by * 0.12, '#2a6671', '#a8fff0', 0, th);
  // une cascade souterraine, très loin
  const cs = 1150, off = cx * 0.11;
  for(let k = Math.floor((off - 460) / cs); k * cs + 420 - off < W + 40; k++){
    const x = k * cs + 420 - off; if(x < -40) continue;
    for(let y = s1Mod(t * 1.6, 120) - 120; y < H; y += 120) s1Put('cascade', x, y, [-17, 0, 34, 120], g => {   // un pan d'eau qui se répète
      g.fillStyle = 'rgba(150,232,230,0.5)'; g.fillRect(-17, 0, 34, 120);
      for(let i = 0; i < 26; i++){ const a = -15 + hash(i * 3) * 30, b = hash(i * 7) * 120, L = 26 + hash(i * 5) * 50; g.fillStyle = `rgba(222,255,252,${0.25 + hash(i) * 0.4})`; for(const d of [0, -120]){ rr(a, b + d, 1 + hash(i * 11) * 1.4, L, 0.8); g.fill(); } }
      const m = g.createLinearGradient(-17, 0, 17, 0); m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(0.35, '#000'); m.addColorStop(0.65, '#000'); m.addColorStop(1, 'rgba(0,0,0,0)');
      g.globalCompositeOperation = 'destination-in'; g.fillStyle = m; g.fillRect(-17, 0, 34, 120);
    }, 0.34);
  }
  s1Colonnes('colonnes2', 0.14, cx, by * 0.2, '#1a4753', '#7fd8d2', 5, th);
  // rais de lumière aux bords doux, qui respirent
  for(let i = 0; i < 3; i++) s1Put('rai', s1Mod(hash(i * 5 + 2) * 900 - cx * 0.15, 900) - 130, 0, [0, 0, 200, H], g => {
    g.transform(1, 0, 0.31, 1, 0, 0);
    const r = g.createLinearGradient(0, 0, 80, 0); r.addColorStop(0, 'rgba(150,250,235,0)'); r.addColorStop(0.35, 'rgba(180,255,240,0.24)'); r.addColorStop(0.6, 'rgba(170,255,238,0.15)'); r.addColorStop(1, 'rgba(150,250,235,0)');
    g.fillStyle = r; g.fillRect(0, 0, 80, H);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-in'; g.fillStyle = s1Grad(g, 0, g.canvas.height, '#000', 'rgba(0,0,0,0.7)', 'rgba(0,0,0,0)'); g.fillRect(0, 0, g.canvas.width, g.canvas.height);
  }, 0.75 + 0.25 * Math.sin(t * 0.012 + i * 2));
  // plafond et sol de rochers arrondis (v64 : jamais pointus, pour ne pas passer pour des pièges)
  s1Rocs('plafond1', 0.2, cx, 0, '#173f4b', '#7fd8d2', 46, 70, 1, 3);
  s1Rocs('rocs', 0.2, cx, H + by + 22, '#123541', '#7fd8d2', 54, 26, -1, 5);
  if(!S1_FOG) S1_FOG = s1Grad(ctx, H * 0.45, H, 'rgba(8,24,32,0)', 'rgba(8,24,32,0.3)');
  ctx.fillStyle = S1_FOG; ctx.fillRect(0, H * 0.45, W, H * 0.55);
  // fils de vers luisants qui pendent du plafond
  s1Band('lucioles', 0.3, cx, 0, 0, 150, (g, x0, x1) => {
    for(let i = Math.floor(x0 / 15) - 1; i * 15 < x1 + 15; i++){
      const grp = hash(Math.floor(i / 9) * 7 + 3); if(grp < 0.45 || hash(i * 5) < 0.25) continue;
      const x = i * 15 + hash(i * 3) * 9, L = 48 + hash(i * 11) * 84, c = grp < 0.8 ? '150,245,232' : '190,180,255';
      g.strokeStyle = `rgba(${c},0.15)`; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, L); g.stroke();
      for(let y = 34 + hash(i) * 8; y < L; y += 9){ g.fillStyle = `rgba(${c},${0.2 + 0.4 * y / L})`; g.beginPath(); g.arc(x, y, 0.7 + 0.5 * y / L, 0, TAU); g.fill(); }
      g.globalAlpha = 0.35; g.drawImage(glowSprite(c, true), x - 6, L - 8, 12, 12); g.globalAlpha = 1;
    }
  });
  s1Rocs('plafond2', 0.45, cx, 0, th.mid, '#5fb9b4', 64, 46, 1, 9);
  // des gouttes tombent du plafond de temps en temps, et font un rond
  if(!REDUCED) for(let i = 0; i < 3; i++){
    const per = 210 + i * 67, n = Math.floor((t + i * 90) / per), u = (t + i * 90) % per, x = s1Mod(hash(n * 7 + i) * W - cx * 0.2, W), yb = 290 + hash(n + i * 5) * 30, y = 40 + u * u * 0.06;
    ctx.strokeStyle = 'rgba(190,250,245,0.5)'; ctx.lineWidth = 1.2;
    if(y < yb){ ctx.beginPath(); ctx.moveTo(x, y - 5); ctx.lineTo(x, y); ctx.stroke(); }
    else { const r = u - Math.sqrt((yb - 40) / 0.06); if(r < 26){ ctx.globalAlpha = ga * (1 - r / 26) * 0.6; ctx.beginPath(); ctx.ellipse(x, yb, 2 + r * 0.5, 0.8 + r * 0.14, 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = ga; } }
  }
}

// =====================================================================
//  3. LA TOUR
// =====================================================================
// une tour de la ville : forme et toit tirés au sort, mais toujours les mêmes pour un numéro k
function s1TourInfo(k, step, scale, seed){
  return {x:k * step + hash(k * 7 + seed) * step * 0.3, w:(22 + hash(k * 3 + seed) * 24) * scale, h:(58 + hash(k * 11 + seed) * 112) * scale, toit:Math.floor(hash(k * 5 + seed) * 4), q:hash(k * 19 + seed)};
}
// win : fenêtres allumées ; la brume (couleur du ciel bas) noie le pied des tours de h0 à 40
function s1Ville(key, f, cx, base, scale, seed, col, win, h0, brume, ba){
  const step = 112 * scale;
  s1Band(key, f, cx, base, -200 * scale - 34, 70, (g, x0, x1) => {
    const or = '#ffdca0', chaud = mixHex(col, '#ffc98a', 0.5), omb = mixHex(col, '#4a2a66', 0.55), lit = mixHex(col, '#ffd49a', 0.6), dark = mixHex(col, '#4a2a66', 0.24), roof = mixHex(col, '#5a2a5e', 0.42);
    for(let i = Math.floor(x0 / (26 * scale)) - 1; i * 26 * scale < x1 + 40; i++){   // les toits de la ville, au pied des tours
      const q = hash(i * 3 + seed), x = i * 26 * scale, w = 28 * scale, h = (16 + q * 26) * scale;
      g.fillStyle = q < 0.5 ? col : dark; g.fillRect(x, -h, w, h + 72); g.fillStyle = roof; g.beginPath(); g.moveTo(x - 2, -h); g.lineTo(x + w * 0.5, -h - 11 * scale); g.lineTo(x + w + 2, -h); g.fill(); g.fillStyle = rgba(or, 0.34); g.beginPath(); g.moveTo(x + w * 0.5, -h - 11 * scale); g.lineTo(x + w + 2, -h); g.lineTo(x + w * 0.66, -h); g.fill();
      if(win && q > 0.45){ g.fillStyle = 'rgba(255,222,150,0.8)'; g.fillRect(x + w * 0.4, -h + 6 * scale, 3 * scale, 4 * scale); }
    }
    for(let k = Math.floor(x0 / step) - 2; k * step < x1 + step; k++){
      const T = s1TourInfo(k, step, scale, seed), {x, w, h} = T;
      // volume rond, à contre-jour : ombre violette à gauche, le soleil accroche le bord droit
      g.fillStyle = s1GradX(g, x, x + w, omb, dark, col, col, chaud); g.fillRect(x, -h, w, h + 72);
      g.fillStyle = or; g.globalAlpha = 0.75; g.fillRect(x + w - 1.6 * scale, -h, 1.6 * scale, h + 72); g.globalAlpha = 1;
      g.fillStyle = rgba(omb, 0.4); for(let i = 0; i < 9; i++){ const q = hash(k * 7 + i * 3 + seed); g.fillRect(x + q * w * 0.66, -h + (12 + i * 15) * scale, (4 + q * 5) * scale, 1.5 * scale); }   // pierres qui ressortent
      g.fillStyle = s1Grad(g, -h, -h + 14 * scale, rgba(omb, 0.6), rgba(omb, 0)); g.fillRect(x, -h, w, 14 * scale);   // ombre du toit sur le mur
      if(T.toit === 0){          // créneaux sur une corniche
        g.fillStyle = col; g.fillRect(x - 3 * scale, -h - 4 * scale, w + 6 * scale, 7 * scale); g.fillStyle = dark; g.fillRect(x - 3 * scale, -h + 3 * scale, w + 6 * scale, 1.6 * scale);
        g.fillStyle = col; for(let i = 0; i < 4; i++) g.fillRect(x - 3 * scale + i * (w * 0.8 + 6 * scale) / 3, -h - 10 * scale, w * 0.2, 7 * scale);
      } else if(T.toit === 1){   // toit pointu
        g.fillStyle = roof; g.beginPath(); g.moveTo(x - 4 * scale, -h); g.quadraticCurveTo(x + w * 0.36, -h - 12 * scale, x + w / 2, -h - 32 * scale); g.quadraticCurveTo(x + w * 0.64, -h - 12 * scale, x + w + 4 * scale, -h); g.fill();
        g.fillStyle = lit; g.beginPath(); g.moveTo(x + w / 2, -h - 32 * scale); g.quadraticCurveTo(x + w * 0.64, -h - 12 * scale, x + w + 4 * scale, -h); g.lineTo(x + w * 0.74, -h); g.quadraticCurveTo(x + w * 0.58, -h - 12 * scale, x + w / 2, -h - 32 * scale); g.fill();
      } else if(T.toit === 2){   // coupole
        g.fillStyle = s1GradX(g, x, x + w, omb, roof, roof, lit); g.beginPath(); g.ellipse(x + w / 2, -h, w * 0.5, w * 0.42, 0, Math.PI, 0); g.fill(); g.fillStyle = roof; g.fillRect(x + w / 2 - 0.9 * scale, -h - w * 0.42 - 9 * scale, 1.8 * scale, 10 * scale);
      } else {                   // clocher ajouré
        g.fillStyle = col; g.fillRect(x + w * 0.16, -h - 15 * scale, w * 0.68, 16 * scale); g.fillStyle = roof; g.beginPath(); g.moveTo(x, -h - 14 * scale); g.lineTo(x + w / 2, -h - 27 * scale); g.lineTo(x + w, -h - 14 * scale); g.fill();
        g.fillStyle = win ? 'rgba(255,226,160,0.85)' : lit; g.beginPath(); g.arc(x + w / 2, -h - 8 * scale, w * 0.14, Math.PI, 0); g.rect(x + w / 2 - w * 0.14, -h - 8 * scale, w * 0.28, 7 * scale); g.fill();
      }
      if(win) for(let i = 0; i < 5; i++) for(let j = 0; j < 2; j++){
        const q = hash(k * 13 + i * 5 + j + seed), wy = -h + (14 + i * 20) * scale; if(q > 0.4 || wy > -18) continue;
        g.fillStyle = q < 0.3 ? 'rgba(255,220,145,0.9)' : roof; rr(x + w * (0.4 + j * 0.28), wy, 3.4 * scale, 6.5 * scale, 1.7 * scale); g.fill();
      }
    }
    s1Voile(g, x0, x1, h0, 72, h0, 40, rgba(brume, 0), rgba(brume, ba));
  }, mixHex(col, brume, ba));
}
function s1Tour(cx, by, th, sky){
  const t = s1T(), ga = ctx.globalAlpha, nuit = chIndex === 2 ? rIndex / 4 : 0, tard = nuit > 0.5;   // 0 = le soleil est haut, 1 = presque la nuit
  if(nuit > 0.2) s1Band('etoiles' + rIndex, 0.015, cx, 0, 0, 170, (g, x0, x1) => {   // premières étoiles
    for(let i = Math.floor(x0 / 14); i * 14 < x1; i++){ const y = hash(i * 7 + 1) ** 1.6 * 165, a = (1 - y / 170) * nuit * (0.35 + hash(i) * 0.65); g.fillStyle = `rgba(255,244,222,${a})`; g.beginPath(); g.arc(i * 14 + hash(i * 3) * 12, y, 0.5 + hash(i * 5) * 0.8, 0, TAU); g.fill(); }
  });
  // le soleil couchant, rayé par la brume (les rayures sont creusées dans le disque : elles ne dépassent plus)
  const sx = 430 - cx * 0.03, sy = 206 + nuit * 26 + by * 0.4;
  s1Put('soleil' + tard, sx, sy, [-230, -165, 460, 330], g => {
    const c = tard ? '255,196,140' : '255,226,166'; s1Halo(g, 0, 0, 230, 165, c, 0.6); s1Halo(g, 0, 6, 230, 60, c, 0.5); s1Halo(g, 0, 0, 92, 92, '255,236,190', 0.7);
    g.fillStyle = s1Grad(g, -40, 40, '#fffbe0', tard ? '#ffc98c' : '#ffe3a0'); g.beginPath(); g.arc(0, 0, 40, 0, TAU); g.fill();
    g.globalCompositeOperation = 'source-atop'; for(let i = 0; i < 3; i++) s1Halo(g, -14 + i * 16, 12 + i * 10, 44, 3.4, tard ? '232,140,140' : '244,166,140', 0.6);   // la brume le raye doucement
  });
  // longs nuages du soir : dessus violet, ventre doré par le soleil bas
  const span = W + 320, cl = th.cloud, cd = tard ? '#a8709e' : '#d98fb0';
  for(let i = 0; i < 6; i++){
    const f = 0.05 + hash(i * 23) * 0.07, s = 0.75 + hash(i * 31) * 0.6;
    const x = s1Mod((i + hash(i * 3 + rIndex)) * span / 6 - cx * f + t * 0.045, span) - 160, y = 46 + s1Mod(i * 37 + rIndex * 11, 118) + by * 0.24;
    s1Put(`strate|${i}|${cd}`, x, y, [-90 * s, -20 * s, 180 * s, 34 * s], g => {
      g.scale(s, s);
      for(let j = 0; j < 17; j++){   // un banc effilé de petites boules, plus épais au milieu
        const u = j / 8 - 1, r = 3 + (1 - u * u) * (6 + hash(i * 9 + j) * 6), a = u * 74, b = 3 - r * 0.55 + Math.sin(j * 1.7 + i) * 1.4;
        g.fillStyle = s1Grad(g, b - r, b + r * 0.62, mixHex(cd, '#6a4a9a', 0.28), cd, cl); g.beginPath(); g.ellipse(a, b, r * 1.75, r * 0.62, 0, 0, TAU); g.fill();
      }
    }, 0.86);
  }
  // LA Tour : la même dans toutes les salles, immense, perdue dans la brume ; elle monte au-dessus des nuages
  s1Put('grande' + rIndex, 236 - cx * 0.035, H + by * 0.8, [-58, -690, 116, 700], g => {
    const c = tard ? '#a4618f' : '#c97a9c', hi = mixHex(c, '#ffd49a', 0.62), lo = mixHex(c, '#4a2a66', 0.32), om = mixHex(c, '#4a2a66', 0.58), or = '#ffe2ac';
    const corps = (x, y, w, h) => {
      g.fillStyle = s1GradX(g, x, x + w, om, lo, c, c, hi); g.fillRect(x, y, w, h);
      for(let r = 0; r * 13 < h; r++) for(let j = 0; j < 5; j++){ const q = hash(r * 7 + j * 13 + w); if(q > 0.34) continue; g.fillStyle = q < 0.14 ? rgba(hi, 0.3) : rgba(om, 0.3); g.fillRect(x + (j + q) * w / 5, y + r * 13, w * 0.15, 5); }   // pierres
      g.fillStyle = s1Grad(g, y, y + 46, rgba(om, 0.75), rgba(om, 0)); g.fillRect(x, y, w, 46);      // ombre de la corniche
      g.fillStyle = or; g.fillRect(x + w - 1.8, y, 1.8, h);
    };
    const corniche = (y, w) => { g.fillStyle = s1GradX(g, -w, w, om, lo, c, hi); g.beginPath(); g.moveTo(-w, y); g.lineTo(w, y); g.lineTo(w - 7, y + 11); g.lineTo(-w + 7, y + 11); g.fill(); for(let i = 0; i < 7; i++) g.fillRect(-w + i * (2 * w - 6) / 6, y - 6, 6, 7); g.fillStyle = om; g.fillRect(-w, y + 2, 2 * w - 3, 1.6); g.fillStyle = or; g.fillRect(w - 1.6, y - 6, 1.6, 9); };
    corps(-34, -330, 68, 340); corps(-27, -500, 54, 172); corps(-20, -610, 40, 112);
    corniche(-336, 44); corniche(-506, 35); corniche(-616, 27);
    g.fillStyle = s1GradX(g, -22, 22, om, lo, lo, hi); g.beginPath(); g.moveTo(-22, -620); g.quadraticCurveTo(-6, -650, 0, -686); g.quadraticCurveTo(6, -650, 22, -620); g.fill();
    for(let i = 0; i < 24; i++){ const y = -600 + i * 25, n = y < -500 ? 1 : y < -340 ? 2 : 3; for(let j = 0; j < n; j++){ if(hash(i * 5 + j) < 0.4) continue; g.fillStyle = hash(i * 3 + j) < 0.55 ? 'rgba(255,224,160,0.75)' : lo; rr((j - (n - 1) / 2) * 17 - 2, y, 4, 8, 2); g.fill(); } }
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = s1Grad(g, -420, 0, rgba(sky[1], 0.12), rgba(sky[1], 0.4), rgba(sky[2], 0.94)); g.fillRect(-58, -690, 116, 700);
  }, 0.9);
  // mer de nuages roses : cachée par la ville en bas, elle remplit le vide quand on monte
  s1Mer('tour' + tard, 0.1, cx, 262 + by * 0.28, tard ? '#e7a8ac' : '#ffd6c4', tard ? '#b9728f' : '#ef9f9e', 9, 19, tard ? '#ffd2b0' : '#fff0d0');
  const loin = tard ? '#b9749a' : th.far, pres = tard ? '#84508a' : th.mid;
  s1Ville('ville1' + rIndex, 0.15, cx, H - 64 + by, 0.55, 3, loin, false, -70, sky[2], 0.8);
  s1Put('eclat' + tard, sx - 20, sy + 26, [-150, -70, 300, 140], g => s1Halo(g, 0, 0, 150, 70, tard ? '255,184,130' : '255,226,160', 0.55));   // la lumière déborde sur la ville lointaine
  s1Ville('ville2' + rIndex, 0.3, cx, H - 22 + by, 0.8, 7, pres, true, -110, sky[2], 0.62);
  // drapeaux au vent sur les toits pointus
  const step = 112 * 0.8, o = cx * 0.3;
  if(H - 200 + by < H) for(let k = Math.floor(o / step) - 2; k * step - o < W + 20; k++){
    const T = s1TourInfo(k, step, 0.8, 7); if(T.toit !== 1) continue;
    const x = T.x + T.w / 2 - o, y = H - 22 + by - T.h - 25.6; if(y > H + 12 || x < -24) continue;
    ctx.strokeStyle = pres; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x, y + 3); ctx.lineTo(x, y - 12); ctx.stroke();
    const a = Math.sin(t * 0.07 + k) * 1.8, b = Math.sin(t * 0.07 + k - 1.4) * 2.4;
    ctx.fillStyle = k % 2 ? '#c9567a' : '#e9a24f'; ctx.beginPath(); ctx.moveTo(x, y - 12); ctx.quadraticCurveTo(x + 6, y - 13 + a, x + 14, y - 9 + b); ctx.quadraticCurveTo(x + 6, y - 6 + a, x, y - 5); ctx.fill();
  }
  s1Oiseaux(4, cx, 84 + by * 0.2, 'rgba(112,74,131,0.7)', 21 + rIndex * 3, 0.32);
  s1Oiseaux(3, cx, 128 + by * 0.2, 'rgba(112,74,131,0.5)', 40 + rIndex * 5, 0.24);
}

// =====================================================================
//  4. LA FORTERESSE
// =====================================================================
function s1Forteresse(cx, by, th){
  if(chIndex === 3 && rIndex === 1){ s1Cachots(cx, by); return; }
  const t = s1T(), ga = ctx.globalAlpha;
  // un grand volcan par horizon, avec son panache et ses coulées ; crêtes noires à son pied
  const vs = 620, off = cx * 0.06, base = 268 + by;
  s1Band('volcans', 0.06, cx, base, -300, 60, (g, x0, x1) => {
    for(let i = Math.floor(x0 / 86) - 2; i * 86 < x1 + 180; i++){   // plafond de fumée : le feu en éclaire le dessous
      const x = i * 86 + hash(i * 5) * 50, y = -262 + hash(i * 7) * 74, r = 56 + hash(i * 3) * 46;
      s1Halo(g, x, y, r * 1.7, r * 0.5, '34,12,26', 0.62); s1Halo(g, x + 8, y + r * 0.26, r * 1.35, r * 0.2, '226,84,48', 0.34);
    }
    for(let k = Math.floor(x0 / vs) - 2; k * vs < x1 + vs; k++){
      const x = k * vs + 400, h = 168 + hash(k * 7) * 24;
      s1Halo(g, x, -h, 250, 170, '255,112,48', 0.42);
      for(let i = 0; i < 11; i++){   // le panache : volutes sombres, ventre rouge près du cratère
        const u = i / 10, px = x + 4 + u * u * 74 + (hash(i * 3 + k) - 0.5) * 20, py = -h - 8 - u * 112, r = 15 + u * 36;
        g.globalAlpha = 0.85 - u * 0.4; const q = g.createRadialGradient(px + r * 0.2, py - r * 0.2, r * 0.1, px, py, r), c = mixHex('#a53a2c', '#3a1626', Math.min(1, u * 1.5));
        q.addColorStop(0, c); q.addColorStop(0.7, rgba(mixHex(c, '#1a0812', 0.35), 0.8)); q.addColorStop(1, rgba('#1a0812', 0)); g.fillStyle = q; g.beginPath(); g.arc(px, py, r, 0, TAU); g.fill();
      }
      g.globalAlpha = 1;
    }
    for(let i = Math.floor(x0 / 90) - 2; i * 90 < x1 + 120; i++){   // crêtes au loin, dans la brume rouge
      const x = i * 90 + hash(i * 3) * 40, h = 34 + hash(i * 7) * 40; g.fillStyle = s1Grad(g, -h, 30, '#5a1d2a', '#8a3030'); g.beginPath(); g.moveTo(x - 80, 62); g.quadraticCurveTo(x - 26, -h * 0.5, x, -h); g.quadraticCurveTo(x + 22, -h * 0.6, x + 80, 62); g.fill();
    }
    for(let k = Math.floor(x0 / vs) - 2; k * vs < x1 + vs; k++){
      const x = k * vs + 400, h = 168 + hash(k * 7) * 24;
      g.fillStyle = s1Grad(g, -h, 40, '#8a3228', '#6a2430', '#8a3030'); g.beginPath(); g.moveTo(x - 190, 62); g.bezierCurveTo(x - 110, 10, x - 52, -h * 0.6, x - 27, -h); g.quadraticCurveTo(x - 12, -h + 9, x, -h + 5); g.quadraticCurveTo(x + 12, -h + 8, x + 25, -h - 4); g.bezierCurveTo(x + 56, -h * 0.6, x + 120, 10, x + 200, 62); g.fill();
      g.save(); g.clip();
      for(let i = 0; i < 12; i++){   // ravines : la pente gardée dans l'ombre, l'arête chauffée par les coulées
        const u = -1 + i / 5.5 + hash(i + k) * 0.1, a = x + u * 24, b = x + u * 185; g.strokeStyle = 'rgba(44,8,24,0.42)'; g.lineWidth = 5; g.beginPath(); g.moveTo(a, -h); g.quadraticCurveTo(x + u * 62, -h * 0.4, b, 62); g.stroke();
        g.strokeStyle = 'rgba(255,140,80,0.16)'; g.lineWidth = 2; g.beginPath(); g.moveTo(a + 4, -h); g.quadraticCurveTo(x + u * 62 + 5, -h * 0.4, b + 7, 62); g.stroke();
      }
      g.fillStyle = 'rgba(40,6,24,0.36)'; g.beginPath(); g.moveTo(x + 8, -h - 6); g.bezierCurveTo(x + 26, -h * 0.5, x + 40, -20, x + 84, 62); g.lineTo(x + 210, 62); g.lineTo(x + 30, -h - 8); g.fill();
      s1Halo(g, x, -h + 24, 64, 80, '255,130,60', 0.5);
      g.lineCap = 'round'; g.lineJoin = 'round';
      for(const [dx, sl, L, w] of [[-8, -24, 0.62, 3.6], [7, 16, 0.42, 2.8], [0, -2, 0.26, 2.6]]) for(const [c, m] of [['rgba(255,96,40,0.2)', 5], ['rgba(255,96,40,0.4)', 2.2], ['rgba(255,150,66,0.85)', 1], ['rgba(255,226,150,0.8)', 0.4]]){
        g.strokeStyle = c; g.lineWidth = w * m; g.beginPath(); g.moveTo(x + dx, -h + 6); g.bezierCurveTo(x + dx + sl * 0.1, -h * (1 - L * 0.4), x + dx + sl * 1.2, -h * (1 - L * 0.5), x + dx + sl, -h * (1 - L)); g.stroke(); }
      g.restore();
    }
    s1Voile(g, x0, x1, -80, 62, -90, 44, 'rgba(168,58,42,0)', 'rgba(178,66,44,0.92)');
  });
  for(let k = Math.floor(off / vs) - 1; k * vs + 400 - off < W + 180; k++){
    const x = k * vs + 400 - off, y = base - 168 - hash(k * 7) * 24; if(x < -180) continue;
    for(let i = 0; i < 3; i++){
      const u = (t * 0.0016 + i / 3 + hash(k)) % 1, r = 14 + u * 34;
      ctx.globalAlpha = ga * 0.36 * Math.sin(u * Math.PI); ctx.drawImage(glowSprite('52,18,28'), x - r * 1.5 + u * 64, y - 6 - u * 112 - r, r * 3, r * 2);
    }
    ctx.globalAlpha = ga; softGlow(x, y, 74, 54, '255,128,52', 0.36 + 0.1 * Math.sin(t * 0.03 + k));
  }
  // le château du Seigneur : tours serrées, fenêtres braise
  s1Band('chateau', 0.16, cx, 244 + by, -160, 30, (g, x0, x1) => {
    const c = '#421426', lit = '#ff9a5a', omb = '#260a18';
    for(let i = Math.floor(x0 / 38) - 2; i * 38 < x1 + 60; i++){
      const grp = hash(Math.floor(i / 7) * 11 + 2), q = hash(i * 13 + 4), pic = 1 - Math.abs(s1Mod(i, 7) - 3) / 4; if(grp < 0.25 && pic < 0.9) continue;
      const x = i * 38 + q * 8, w = 17 + q * 13, h = 26 + pic * 74 * (0.6 + grp * 0.5) + q * 14;
      g.fillStyle = s1GradX(g, x, x + w, omb, c, c, '#6e2630'); g.fillRect(x, -h, w, h + 32); g.fillStyle = rgba(lit, 0.42); g.fillRect(x + w - 1.3, -h, 1.3, h);
      g.fillStyle = s1Grad(g, -h, -h + 12, rgba(omb, 0.7), rgba(omb, 0)); g.fillRect(x, -h, w, 12);
      g.fillStyle = c; if(q < 0.6){ g.beginPath(); g.moveTo(x - 4, -h); g.quadraticCurveTo(x + w * 0.4, -h - 9, x + w / 2, -h - 30 - q * 14); g.quadraticCurveTo(x + w * 0.6, -h - 9, x + w + 4, -h); g.fill(); g.fillStyle = rgba(lit, 0.26); g.beginPath(); g.moveTo(x + w / 2, -h - 30 - q * 14); g.quadraticCurveTo(x + w * 0.6, -h - 9, x + w + 4, -h); g.lineTo(x + w * 0.72, -h); g.quadraticCurveTo(x + w * 0.56, -h - 9, x + w / 2, -h - 30 - q * 14); g.fill(); }
      else { g.fillRect(x - 2.5, -h - 4, w + 5, 5); for(let j = 0; j < 3; j++) g.fillRect(x - 2.5 + j * (w + 0.5) / 2.4, -h - 9, w * 0.26, 6); }
      for(let j = 0; j < 3; j++){ const wy = -h + 10 + j * 17; if(hash(i * 5 + j) < 0.45 && wy < -14){ s1Halo(g, x + w * 0.4 + 1.5, wy + 3, 10, 11, '255,130,60', 0.5); g.fillStyle = 'rgba(255,186,104,0.95)'; rr(x + w * 0.4, wy, 3, 6.5, 1.5); g.fill(); } }
    }
    g.fillStyle = c; g.fillRect(x0, -20, x1 - x0, 52);
    s1Voile(g, x0, x1, -160, 32, -110, 8, 'rgba(150,50,42,0.10)', 'rgba(162,58,44,0.66)');
  });
  // le rempart, juste derrière la salle : contreforts, meurtrières, bannières du Seigneur
  s1Rempart(cx, by, th);
  const o = cx * 0.35, P = 210;
  for(let k = Math.floor(o / P) - 1; k * P - o < W + 40; k++){ const x = k * P + 11 - o, y = 262 + by; if(x > -40 && y < H + 30) s1Flamme(x, y, k, t); }
}
// torche : lueur en image, flamme en deux gouttes
function s1Flamme(x, y, k, t){
  const v = Math.sin(t * 0.21 + k * 2.3) * 0.5 + Math.sin(t * 0.13 + k) * 0.5;
  softGlow(x, y - 4, 44, 44, '255,150,70', 0.36 + 0.07 * v);
  for(let i = 0; i < 2; i++){
    const s = i ? 0.5 : 1; ctx.fillStyle = i ? 'rgba(255,214,128,0.95)' : 'rgba(255,122,44,0.9)'; ctx.beginPath();
    ctx.moveTo(x - 3.4 * s, y); ctx.quadraticCurveTo(x - 4 * s, y - 5 * s, x + v * 1.6 * s, y - (11 + v) * s); ctx.quadraticCurveTo(x + 4 * s, y - 5 * s, x + 3.4 * s, y); ctx.quadraticCurveTo(x, y + 2.4 * s, x - 3.4 * s, y); ctx.fill();
  }
}
// lampes : [x, y, rayon] ; les briques proches d'une torche prennent sa lumière, et leur bord tourné vers elle brille
function s1Briques(g, x0, x1, y0, y1, bw, bh, seed, lampes = []){
  for(let r = Math.floor(y0 / bh); r * bh < y1; r++) for(let j = Math.floor(x0 / bw) - 1; j * bw < x1; j++){
    const q = hash(r * 37 + j * 11 + seed), x = j * bw + (r & 1) * bw / 2, y = r * bh; g.fillStyle = q < 0.5 ? `rgba(255,150,110,${0.18 * (0.5 - q)})` : `rgba(16,2,14,${0.4 * (q - 0.5)})`; g.fillRect(x + 1, y + 1, bw - 1, bh - 1);
    let lx = 0, ly = 0, a = 0;
    for(const [u, v, R] of lampes){ const dx = u - x - bw / 2, dy = v - y - bh / 2, d = Math.hypot(dx, dy * 1.1); if(d < R && 1 - d / R > a){ a = 1 - d / R; lx = dx; ly = dy; } }
    if(a > 0){
      g.fillStyle = `rgba(255,${132 + a * 50 | 0},${62 + a * 40 | 0},${(0.1 + a * 0.38) * a * (0.72 + q * 0.5)})`; g.fillRect(x + 1, y + 1, bw - 1, bh - 1);
      g.fillStyle = `rgba(255,206,140,${a * 0.42})`; g.fillRect(x + 1.5, ly < 0 ? y + 1 : y + bh - 1.6, bw - 2, 1.1); g.fillRect(lx < 0 ? x + 1 : x + bw - 1.2, y + 1.5, 1.1, bh - 2);
    } else { g.fillStyle = 'rgba(255,170,130,0.05)'; g.fillRect(x + 1.5, y + 1, bw - 2, 1); }
  }
  g.strokeStyle = 'rgba(14,2,10,0.34)'; g.lineWidth = 1.1; g.beginPath();
  for(let r = Math.floor(y0 / bh); r * bh < y1; r++){ g.moveTo(x0, r * bh + 0.5); g.lineTo(x1, r * bh + 0.5); for(let j = Math.floor(x0 / bw) - 1; j * bw < x1; j++){ const x = j * bw + (r & 1) * bw / 2 + 0.5; g.moveTo(x, r * bh); g.lineTo(x, r * bh + bh); } }
  g.stroke();
}
// lumière d'une torche sur un rectangle de mur (coupée à ses bords)
function s1HaloMur(g, x, y, w, h, u, v, R){ g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); s1Halo(g, u, v, R, R, '255,140,70', 0.42); g.restore(); }
// bannière : l'œil du Seigneur Pourpre sur un drap violet sombre
function s1Banniere(g, x, y, w, h){
  g.fillStyle = '#12050a'; g.fillRect(x - 3, y - 2.5, w + 6, 2.5);
  g.fillStyle = s1Grad(g, y, y + h, '#5a2048', '#3a1230'); g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w, y + h); g.lineTo(x + w / 2, y + h - 9); g.lineTo(x, y + h); g.closePath(); g.fill();
  g.fillStyle = 'rgba(0,0,0,0.16)'; g.fillRect(x + w * 0.2, y, w * 0.14, h - 5); g.fillRect(x + w * 0.66, y, w * 0.14, h - 5);
  g.strokeStyle = 'rgba(214,150,90,0.45)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + 2, y + 1); g.lineTo(x + 2, y + h - 4); g.moveTo(x + w - 2, y + 1); g.lineTo(x + w - 2, y + h - 4); g.stroke();
  const ex = x + w / 2, ey = y + h * 0.42; g.fillStyle = 'rgba(224,178,140,0.6)'; g.beginPath(); g.moveTo(ex - 7, ey); g.quadraticCurveTo(ex, ey - 7, ex + 7, ey); g.quadraticCurveTo(ex, ey + 7, ex - 7, ey); g.fill(); g.fillStyle = '#471638'; g.beginPath(); g.arc(ex, ey, 2.5, 0, TAU); g.fill();
}
function s1Rempart(cx, by, th){
  s1Band('rempart', 0.35, cx, 236 + by, -16, 126, (g, x0, x1) => {
    const P = 210;
    g.fillStyle = th.mid; g.fillRect(x0, 0, x1 - x0, 128);
    for(let k = Math.floor(x0 / 34) - 1; k * 34 < x1 + 34; k++){ g.fillStyle = th.mid; g.fillRect(k * 34, -13, 21, 14); g.fillStyle = 'rgba(255,140,80,0.16)'; g.fillRect(k * 34, -13, 21, 1.4); }
    const lampes = []; for(let k = Math.floor(x0 / P) - 1; k * P < x1 + P; k++) lampes.push([k * P + 11, 22, 96]);
    s1Briques(g, x0, x1, 0, 126, 28, 14, 3, lampes);
    for(const [u] of lampes) for(let j = -2; j < 3; j++){ const c = Math.round(u / 34 + j) * 34, a = 0.5 - Math.abs(j) * 0.17; g.fillStyle = `rgba(255,160,88,${a})`; g.fillRect(c, -13, 21, 1.6); g.fillStyle = `rgba(255,120,60,${a * 0.4})`; g.fillRect(c, -12, 21, 12); }   // créneaux au-dessus des torches
    g.fillStyle = 'rgba(0,0,0,0.24)'; g.fillRect(x0, 4, x1 - x0, 4);
    for(let k = Math.floor(x0 / P) - 1; k * P < x1 + P; k++){
      const x = k * P, fente = (dx, w, h, c) => { g.fillStyle = c; rr(x + dx, 24, w, h, w / 2); g.fill(); };
      g.fillStyle = s1GradX(g, x, x + 22, '#4a1a24', '#5c222a', '#3a121e'); g.fillRect(x, -2, 22, 130); s1HaloMur(g, x, -2, 22, 130, x + 11, 22, 74); g.fillStyle = 'rgba(255,170,110,0.3)'; g.fillRect(x, -2, 1.4, 130); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x + 22, -2, 5, 130);   // contrefort
      g.fillStyle = '#3d131e'; g.fillRect(x - 3, -6, 28, 6);
      g.fillStyle = '#12050a'; g.fillRect(x + 7.5, 26, 7, 5); g.fillRect(x + 9.6, 31, 2.8, 9);         // porte-torche
      if(hash(k * 7 + 1) < 0.62) s1Banniere(g, x + 102, 16, 26, 58);
      else for(const dx of [84, 132]){ fente(dx, 6, 22, '#12050a'); fente(dx + 1.7, 2.6, 20, 'rgba(255,150,80,0.5)'); }
      for(const dx of [52, 172]) fente(dx, 5, 18, '#12050a');
    }
    g.fillStyle = s1Grad(g, 60, 126, 'rgba(255,96,40,0)', 'rgba(255,96,40,0.10)'); g.fillRect(x0, 60, x1 - x0, 68);
  }, '#3b1118');
}
// 4-2 : l'intérieur : des voûtes, des cellules fermées par des grilles, des lucarnes, des chaînes
function s1Cachots(cx, by){
  const t = s1T(), P = 190;
  s1Band('cachots', 0.3, cx, by, -4, H + 4, (g, x0, x1) => {
    const lampes = []; for(let k = Math.floor(x0 / P) - 2; k * P < x1 + 2 * P; k++) lampes.push([k * P + 0.5, 206, 112]);
    g.fillStyle = '#34101d'; g.fillRect(x0, -4, x1 - x0, H + 8); s1Briques(g, x0, x1, 0, H, 30, 15, 9, lampes);
    for(let k = Math.floor(x0 / P) - 1; k * P < x1 + P; k++){
      const x = k * P + 30, w = 130, wx = x + w / 2;
      const arc = e => { g.beginPath(); g.moveTo(x - e, H + 4); g.lineTo(x - e, 178); g.bezierCurveTo(x - e, 130 - e, x + w * 0.3, 112 - e, wx, 108 - e); g.bezierCurveTo(x + w * 0.7, 112 - e, x + w + e, 130 - e, x + w + e, 178); g.lineTo(x + w + e, H + 4); g.closePath(); };
      arc(9); g.fillStyle = '#3a121c'; g.fill(); g.save(); g.clip(); s1Halo(g, x - 29, 206, 84, 100, '255,150,74', 0.62); s1Halo(g, x + w + 31, 206, 84, 100, '255,150,74', 0.62); g.restore(); g.strokeStyle = 'rgba(255,170,110,0.26)'; g.lineWidth = 1.4; g.stroke();
      arc(0); g.fillStyle = s1Grad(g, 108, H, '#16060d', '#210912', '#35101a'); g.fill();
      g.save(); g.clip();
      if(hash(k * 13 + 3) < 0.55){   // une lucarne sur le ciel rouge, et la lumière qui en tombe
        s1Halo(g, wx, 164, 62, 62, '255,110,60', 0.4); g.fillStyle = '#b5402a'; rr(wx - 14, 146, 28, 34, 13); g.fill(); g.fillStyle = 'rgba(255,196,110,0.6)'; rr(wx - 14, 162, 28, 18, 6); g.fill();
        g.fillStyle = '#12050a'; for(let i = 0; i < 3; i++) g.fillRect(wx - 9 + i * 8, 144, 2.2, 38); g.fillRect(wx - 16, 162, 32, 2);
        g.fillStyle = s1Grad(g, 180, 320, 'rgba(255,140,80,0.32)', 'rgba(255,120,70,0)'); g.beginPath(); g.moveTo(wx - 13, 180); g.lineTo(wx + 13, 180); g.lineTo(wx + 52, 330); g.lineTo(wx - 22, 330); g.fill();
      } else {                       // une cellule : la grille, et l'obscurité
        g.strokeStyle = 'rgba(96,66,78,0.5)'; g.lineWidth = 2.6; g.beginPath(); for(let i = 1; i < 9; i++){ g.moveTo(x + i * w / 9, 100); g.lineTo(x + i * w / 9, H); } g.stroke();
        g.lineWidth = 3.4; g.beginPath(); for(const yy of [176, 262]){ g.moveTo(x, yy); g.lineTo(x + w, yy); } g.stroke();
      }
      g.restore();
      g.fillStyle = '#12050a'; g.fillRect(x - 33, 214, 7, 5); g.fillRect(x - 31, 219, 3, 9);
    }
    g.fillStyle = s1Grad(g, 220, H, 'rgba(255,96,40,0)', 'rgba(255,96,40,0.12)'); g.fillRect(x0, 220, x1 - x0, H - 216);
  }, '#3a1016');
  const o = cx * 0.3;
  for(let k = Math.floor(o / P) - 1; k * P - o < W + 40; k++){
    const x = k * P - o + 0.5; if(x < -150) continue;
    s1Flamme(x, 212 + by, k, t);
    if(hash(k * 17 + 5) < 0.5) s1Chaine(x + 62, 112 + by, 5 + Math.floor(hash(k) * 4), Math.sin(t * 0.014 + k) * 0.07);
  }
}
// chaîne pendue qui se balance à peine (couleur du mur : ce n'est pas un objet du jeu)
function s1Chaine(x, y, n, rot){
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.strokeStyle = '#5a3440'; ctx.lineWidth = 1.5; ctx.beginPath();
  for(let i = 0; i < n; i++){ if(i % 2){ ctx.moveTo(0, i * 7); ctx.lineTo(0, i * 7 + 8); } else { ctx.moveTo(2.4, i * 7 + 4); ctx.ellipse(0, i * 7 + 4, 2.4, 4.6, 0, 0, TAU); } }
  ctx.stroke(); ctx.restore();
}
// 4-4 : la fuite dans le puits de lave : piliers, hautes fenêtres, chaînes ; le mur défile vers le bas quand on monte
function s1Fuite(cx, cy, th){
  const t = s1T(), P = 270;
  for(let y = s1Mod(-cy * 0.4, P) - P; y < H; y += P) s1Put('puits', 0, y, [0, 0, W, P], g => {
    const VX = [[109, 20], [320, 34], [532, 20]], verres = [['#ffb347', '#ff7a2a', '#e0452c', '#ffd27a'], ['#c0508a', '#ff8a3a', '#ffc45e', '#8a4ab0'], ['#ff7a2a', '#ffd27a', '#c23a3a', '#ff9a4a']];
    g.globalAlpha = 0.68; g.fillStyle = '#3e1016'; g.fillRect(0, 0, W, P); g.globalAlpha = 0.9;
    s1Briques(g, 0, W, 0, P, 32, 15, 21, VX.map(([x, w]) => [x, 124, w * 3 + 56])); g.globalAlpha = 1;
    VX.forEach(([wx, w], n) => {   // vitraux en ogive devant la fournaise : ils teintent le mur autour d'eux
      const og = e => { g.beginPath(); g.moveTo(wx - w - e, 196 + e); g.lineTo(wx - w - e, 96); g.quadraticCurveTo(wx - w - e, 52 - e, wx, 30 - e * 1.4); g.quadraticCurveTo(wx + w + e, 52 - e, wx + w + e, 96); g.lineTo(wx + w + e, 196 + e); g.closePath(); };
      s1Halo(g, wx, 126, w * 2 + 34, 116, '255,112,50', 0.42);
      og(8); g.fillStyle = s1Grad(g, 30, 206, '#3a1016', '#5a1c1a', '#a5441f'); g.fill(); g.strokeStyle = 'rgba(255,170,100,0.34)'; g.lineWidth = 1.2; g.stroke();
      og(0); g.fillStyle = '#7a2418'; g.fill(); g.save(); g.clip();
      const c = verres[n], pas = w / 2;
      for(let r = 0; r * 17 < 176; r++) for(let j = 0; j < 4; j++){ const q = hash(r * 5 + (j < 2 ? j : 3 - j) * 7 + n * 3); g.globalAlpha = 0.24 + 0.34 * r / 10; g.fillStyle = c[Math.floor(q * 4)]; g.fillRect(wx - w + j * pas, 28 + r * 17, pas, 17); }
      g.globalAlpha = 1; g.strokeStyle = '#2a0a0e'; g.lineWidth = 1.2; g.beginPath(); for(let r = 1; r * 17 < 176; r++){ g.moveTo(wx - w, 28 + r * 17); g.lineTo(wx, 28 + r * 17 - 5); g.lineTo(wx + w, 28 + r * 17); } for(const j of [1, 3]){ g.moveTo(wx - w + j * pas, 28); g.lineTo(wx - w + j * pas, 200); } g.stroke();
      s1Halo(g, wx, 190, w * 1.8, 90, '255,206,120', 0.6);   // la fournaise, plus vive en bas
      g.fillStyle = '#2a0a0e'; g.fillRect(wx - 1.5, 20, 3, 190); g.fillRect(wx - w, 92, 2 * w, 3); g.fillRect(wx - w, 146, 2 * w, 3); g.restore();
      g.fillStyle = 'rgba(255,190,116,0.5)'; g.fillRect(wx - w - 8, 203, 2 * w + 16, 1.4);
    });
    for(const px of [30, 160, 452, 584]){   // piliers ronds : chaque côté tourné vers un vitrail prend sa lumière
      g.fillStyle = s1GradX(g, px, px + 28, '#7a2c22', '#4a1820', '#260b14', '#1c0810', '#3e141c', '#6e2820'); g.fillRect(px, 0, 28, P);
      g.fillStyle = 'rgba(14,2,8,0.4)'; for(let yy = 0; yy < P; yy += 45) g.fillRect(px, yy, 28, 1.8); g.fillStyle = 'rgba(255,150,90,0.24)'; for(let yy = 0; yy < P; yy += 45) g.fillRect(px, yy - 1.2, 28, 1.2);   // le dessous des pierres, éclairé par la lave
      g.fillStyle = s1GradX(g, px - 5, px + 33, '#6a2420', '#3a121a', '#3a121a', '#6a2420'); g.fillRect(px - 5, 224, 38, 8); g.fillRect(px - 3, 232, 34, 6); g.fillStyle = 'rgba(255,164,92,0.6)'; g.fillRect(px - 5, 231, 38, 1.2); g.fillRect(px - 3, 237, 34, 1.2);   // bague du pilier
      g.fillStyle = s1Grad(g, 200, 224, 'rgba(14,2,8,0)', 'rgba(14,2,8,0.5)'); g.fillRect(px, 200, 28, 24);
    }
  });
  for(const [x, n, k] of [[214, 9, 1], [420, 7, 4], [556, 8, 2]]) s1Chaine(x, s1Mod(-cy * 0.4 + k * 170, P * 2) - 90, n, Math.sin(t * 0.016 + k) * 0.06);
}
let S1_LUEUR = null;
function s1Lueur(cy){   // la lave éclaire le bas de l'écran
  const lvl = room.lava ? clamp(lavaY - cy, 0, H) : H;
  if(!S1_LUEUR) S1_LUEUR = s1Grad(ctx, -180, 0, 'rgba(255,106,42,0)', 'rgba(255,120,48,0.38)');
  ctx.save(); ctx.translate(0, lvl); ctx.fillStyle = S1_LUEUR; ctx.fillRect(0, -180, W, 180); ctx.restore();
}

// =====================================================================
//  BONUS. LES ÉTOILES
// =====================================================================
function s1Etoiles(cx, cy, by, th){
  const t = s1T(), ga = ctx.globalAlpha;
  const der = S1_SPR.get('ile|4|1.2');
  if(!der || der.fait < der.tr){   // les dix îles sont peintes à l'entrée (écran noir) : pas de saccade quand l'une d'elles apparaît
    ctx.globalAlpha = 0; for(let n = 0; n < 5; n++){ s1Ile(n, 320, 180, 0.72, '#373078', '#9a92e0'); s1Ile(n, 320, 180, 1.2, '#221c5a', '#8d86d8'); } ctx.globalAlpha = ga;
  }
  const haut = clamp(by / 900, 0, 1);   // haut : on grimpe, la voie lactée devient plus nette
  s1Put('lactee', -cx * 0.008, -20 + by * 0.03, [0, 0, 760, 420], g => {
    const yv = u => 330 - u * 270 + Math.sin(u * 9) * 14, coeur = u => Math.exp(-(((u - 0.42) / 0.26) ** 2));   // coeur : le bulbe, plus large et plus chaud
    for(let i = 0; i < 90; i++){ const u = i / 89, c = coeur(u), r = 30 + hash(i * 3) * 40 + c * 26; s1Halo(g, u * 780 - 10, yv(u) + (hash(i * 7) - 0.5) * 34, r * 1.7, r, ['120,120,235', '178,120,226', '236,150,206', '255,206,170'][Math.min(3, Math.floor(hash(i * 5) * 2.2 + c * 1.9))], 0.09 + c * 0.1); }
    for(let i = 0; i < 34; i++){ const u = i / 33, d = Math.sin(u * 13) * 9 - 2; s1Halo(g, u * 780, yv(u) + d, 52 + hash(i) * 26, 7 + hash(i * 3) * 8, '14,10,50', 0.24); if(hash(i * 11) < 0.45) s1Halo(g, u * 780, yv(u) + d + (hash(i) < 0.5 ? -22 : 22), 36, 9, '14,10,50', 0.2); }   // bandes de poussière sombre
    for(const [x, y, r, c] of [[210, 268, 24, '255,120,180'], [420, 150, 18, '110,190,255'], [600, 118, 20, '200,130,255'], [330, 214, 12, '255,170,130']]){ s1Halo(g, x, y, r * 1.5, r, c, 0.4); s1Halo(g, x + 3, y - 1, r * 0.5, r * 0.36, '255,240,240', 0.5); }   // nébuleuses
    for(let i = 0; i < 1100; i++){ const u = hash(i * 3 + 1), d = (hash(i * 5 + 2) + hash(i * 7 + 3) - 1) * (62 + coeur(u) * 26); g.globalAlpha = 0.2 + hash(i * 11) * 0.6; g.fillStyle = ['#fff4de', '#cfd8ff', '#ffffff', '#ffd9c0'][i % 4]; g.beginPath(); g.arc(u * 780, yv(u) + d, 0.28 + hash(i * 13) ** 3 * 0.95, 0, TAU); g.fill(); }
  }, 0.78 + 0.22 * haut);
  // aurores : deux rideaux cuits, plissés, qui glissent l'un sur l'autre
  const AW = 1280;
  for(let k = 0; k < 2; k++){
    const o = s1Mod(t * (k ? 0.11 : -0.07) + cx * 0.02 + k * 400, AW), y = 40 + k * 34 + by * 0.1, a = 0.75 + 0.25 * Math.sin(t * 0.008 + k * 2);
    for(let x = -o; x < W; x += AW) s1Put('aurore' + k, x, y, [0, 0, AW, 130], g => {
      const c = k ? '176,136,255' : '112,240,205'; g.fillStyle = s1Grad(g, 0, 1, `rgba(${c},0)`, `rgba(${c},0.05)`, `rgba(${c},0.2)`, `rgba(${c},0)`);
      for(let i = 0; i < AW / 4; i++){
        const u = i * 4 / AW * TAU, h = 78 + Math.sin(u * 3 + 2) * 16;
        g.save(); g.globalAlpha = 0.62 + 0.2 * Math.sin(u * 23) + 0.18 * Math.sin(u * 41 + 2); g.translate(i * 4, 20 + Math.sin(u * 2 + k) * 14 + Math.sin(u * 5 + 1) * 6); g.scale(1, h); g.fillRect(0, 0, 4, 1); g.restore();
      }
    }, a);
  }
  // étoiles qui scintillent (les petites sont déjà dans la voie lactée)
  ctx.fillStyle = 'rgb(255,246,220)';
  for(let i = 0; i < 56; i++){
    const z = 0.015 + hash(i * 7 + 1) * 0.05, x = s1Mod(hash(i * 13 + 5) * (W + 40) - cx * z, W + 40) - 20, y = s1Mod(hash(i * 17 + 3) * (H + 40) - cy * z, H + 40) - 20;
    const r = 0.5 + hash(i * 3 + 9) * 1.2; ctx.globalAlpha = ga * (0.3 + 0.7 * hash(i * 29)) * (0.55 + 0.45 * Math.sin(t * (0.02 + hash(i * 5) * 0.05) + i * 1.7));
    if(r > 1.45) star(x, y, r * 2.6, 0); else { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
  }
  ctx.globalAlpha = ga;
  const st = t % 420;
  if(st < 46 && !REDUCED){   // étoile filante
    const k = st / 46, sx = 560 - k * 360 + hash(Math.floor(t / 420)) * 60, sy = 30 + k * 90;
    ctx.strokeStyle = 'rgb(255,248,226)'; ctx.lineCap = 'round';
    for(let i = 0; i < 4; i++){ ctx.globalAlpha = ga * (1 - k) * (0.85 - i * 0.2); ctx.lineWidth = 2 - i * 0.4; ctx.beginPath(); ctx.moveTo(sx + i * 15, sy - i * 3.75); ctx.lineTo(sx + (i + 1) * 15, sy - (i + 1) * 3.75); ctx.stroke(); }
    ctx.globalAlpha = ga;
  }
  // la lune
  const mx = 500 - cx * 0.015, my = 84 + by * 0.1;
  s1Put('lune', mx, my, [-130, -130, 260, 260], g => {
    s1Halo(g, 0, 0, 130, 130, '176,190,255', 0.34); s1Halo(g, 0, 0, 62, 62, '255,240,206', 0.5);
    g.beginPath(); g.arc(0, 0, 27, 0, TAU); g.save(); g.clip();
    const q = g.createRadialGradient(8, -9, 4, 0, 0, 29); q.addColorStop(0, '#fffdf0'); q.addColorStop(0.65, '#fff0cc'); q.addColorStop(1, '#d9c6b4'); g.fillStyle = q; g.fillRect(-28, -28, 56, 56);
    for(const [dx, dy, r] of [[-9, -6, 6], [7, 8, 4.6], [10, -10, 3], [-4, 13, 2.6], [-17, 6, 3], [1, -18, 2.4]]){ g.fillStyle = 'rgba(206,186,150,0.5)'; g.beginPath(); g.arc(dx, dy, r, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,250,232,0.7)'; g.beginPath(); g.arc(dx + r * 0.2, dy + r * 0.24, r * 0.78, 0, TAU); g.fill(); }
    s1Halo(g, -30, 26, 40, 40, '96,80,160', 0.6); g.restore();   // le bord dans l'ombre
  });
  // mer de nuages au clair de lune (deux plans), et les îles habitées qui flottent au-dessus
  s1Mer('nuit1', 0.05, cx, 304 + by * 0.3, '#6358ae', '#372c7a', 3, 20, '#b9b6f2');
  s1Put('reflet', mx - 10, 290 + by * 0.3, [-170, -34, 340, 90], g => { s1Halo(g, 0, 0, 170, 34, '214,216,255', 0.42); s1Halo(g, 0, 8, 80, 22, '255,244,220', 0.4); });   // la lune se pose sur les nuages
  s1Iles(0.09, 270, 196, 0.42, 0.72, '#373078', '#9a92e0', 2.5, cx, by, t);
  s1Mer('nuit2', 0.16, cx, 342 + by * 0.5, '#383080', '#211b56', 13, 24, '#7069bc');
  s1Iles(0.22, 430, 288, 0.7, 1.2, '#221c5a', '#8d86d8', 3.5, cx, by, t);
}
// un plan d'îles ; dans les salles très hautes (Le Grand Sommet), d'autres rangées flottent plus haut
function s1Iles(f, step, yb, fy, s, col, rim, bob, cx, by, t){
  const VP = 330, rows = room.h > 1200 ? Math.ceil(by * fy / VP) + 1 : 1;
  for(let r = 0; r < rows; r++){
    const yy = yb - r * VP + by * fy; if(yy > H + 90 || yy < -90) continue;
    for(let k = Math.floor(cx * f / step) - 1; k * step - cx * f < W + 120; k++){
      const id = k * 7 + r * 31;
      s1Ile(s1Mod(k * 2 + r * 3 + (s > 1 ? 1 : 0), 5), k * step - cx * f + hash(id + 3) * step * 0.4, yy + hash(id + 1) * 50 + Math.sin(t * 0.012 + id) * bob, s, col, rim);
    }
  }
}
// cinq îles : le hameau, le phare, le grand arbre, le moulin, les ruines. Sombres, liseré de lune, une lumière chaude
function s1Ile(n, x, y, s, col, rim){
  s1Put(`ile|${n}|${s}`, x, y, [-62 * s, -62 * s, 124 * s, 122 * s], g => {
    g.scale(s, s);
    const dk = mixHex(col, rim, 0.2), pale = mixHex(col, rim, 0.5), lampe = (a, b, w = 3.4, h = 4.4) => { s1Halo(g, a, b, 17, 17, '255,190,100', 0.62); g.fillStyle = '#ffdf96'; g.fillRect(a - w / 2, b - h / 2, w, h); g.fillStyle = '#fff6d8'; g.fillRect(a - w / 2, b, w, h / 2); sols.push(a); }, sols = [];
    const pin = (a, h) => { g.fillStyle = dk; for(let i = 0; i < 3; i++){ g.beginPath(); g.moveTo(a, -8 - h); g.lineTo(a + 3 + i * 1.6, -8 - h + (i + 1) * h / 3); g.lineTo(a - 3 - i * 1.6, -8 - h + (i + 1) * h / 3); g.fill(); } g.fillStyle = pale; for(let i = 0; i < 3; i++){ g.beginPath(); g.moveTo(a, -8 - h); g.lineTo(a + 3 + i * 1.6, -8 - h + (i + 1) * h / 3); g.lineTo(a + 0.6, -8 - h + (i + 1) * h / 3); g.fill(); } };
    const hutte = (a, w, h) => { g.fillStyle = dk; g.fillRect(a - w / 2, -8 - h, w, h + 2); g.beginPath(); g.moveTo(a - w / 2 - 3, -8 - h); g.lineTo(a, -17 - h); g.lineTo(a + w / 2 + 3, -8 - h); g.fill(); g.fillStyle = pale; g.fillRect(a + w / 2 - 1.6, -8 - h, 1.6, h); g.beginPath(); g.moveTo(a, -17 - h); g.lineTo(a + w / 2 + 3, -8 - h); g.lineTo(a + 1, -8 - h); g.fill(); g.strokeStyle = rim; g.lineWidth = 0.9; g.beginPath(); g.moveTo(a, -17 - h); g.lineTo(a + w / 2 + 3, -8 - h); g.stroke(); };
    if(n === 0){ hutte(-12, 14, 10); hutte(9, 12, 13); hutte(25, 9, 8); pin(-33, 18); pin(-26, 13); lampe(-12, -13); lampe(9, -15); lampe(25, -12, 2.6, 3.4); }
    else if(n === 1){ g.fillStyle = dk; g.beginPath(); g.moveTo(-3, -8); g.lineTo(-1, -42); g.lineTo(9, -42); g.lineTo(12, -8); g.fill(); g.fillRect(-3, -44, 14, 3); g.beginPath(); g.moveTo(-2, -51); g.lineTo(4, -59); g.lineTo(10, -51); g.fill(); hutte(-19, 15, 8); pin(28, 15); lampe(4, -47.5, 8, 5); lampe(-19, -12); }
    else if(n === 2){
      g.fillStyle = dk; g.beginPath(); g.moveTo(-4, -7); g.quadraticCurveTo(0, -20, -2, -30); g.lineTo(5, -30); g.quadraticCurveTo(4, -18, 9, -7); g.fill();
      for(const [a, b, r] of [[-13, -34, 11], [2, -42, 14], [17, -33, 11], [3, -31, 11]]){ const q = g.createRadialGradient(a + r * 0.45, b - r * 0.55, 1, a, b, r); q.addColorStop(0, pale); q.addColorStop(1, dk); g.fillStyle = q; g.beginPath(); g.arc(a, b, r, 0, TAU); g.fill(); }
      g.strokeStyle = rim; g.lineWidth = 1; g.beginPath(); g.arc(2, -42, 13.4, -1.5, -0.1); g.moveTo(26, -38); g.arc(17, -33, 10.4, -0.5, 0.5); g.stroke();
      for(const [a, b] of [[-14, -20], [-6, -24], [16, -19]]){ g.strokeStyle = rim; g.lineWidth = 0.6; g.beginPath(); g.moveTo(a, b - 6); g.lineTo(a, b); g.stroke(); lampe(a, b, 2.6, 3.4); }   // lanternes aux branches
    }
    else if(n === 3){ g.fillStyle = dk; g.beginPath(); g.moveTo(-7, -8); g.lineTo(-4, -33); g.lineTo(6, -33); g.lineTo(9, -8); g.fill(); g.beginPath(); g.moveTo(-6, -33); g.quadraticCurveTo(1, -43, 8, -33); g.fill(); g.strokeStyle = rim; g.lineWidth = 1.6; g.beginPath(); for(let i = 0; i < 4; i++){ const a = 0.5 + i * TAU / 4; g.moveTo(1, -33); g.lineTo(1 + Math.cos(a) * 19, -33 + Math.sin(a) * 19); } g.stroke(); pin(27, 16); pin(-28, 14); lampe(1, -17); }
    else { g.fillStyle = dk; for(const [a, h] of [[-22, 26], [-8, 18], [8, 28], [22, 28]]) g.fillRect(a - 2.5, -8 - h, 5, h + 2); g.fillRect(4, -40, 22, 5); g.strokeStyle = rim; g.lineWidth = 0.9; g.beginPath(); g.moveTo(4, -40); g.lineTo(26, -40); g.moveTo(25, -35); g.lineTo(25, -9); g.stroke(); pin(36, 10); lampe(15, -11, 3, 3); }
    // la roche : herbe pâle sous la lune, flanc droit éclairé, flanc gauche dans l'ombre, lueur des fenêtres sur l'herbe
    const roche = () => { g.beginPath(); g.moveTo(-48, -2); g.quadraticCurveTo(-32, -9, 0, -10); g.quadraticCurveTo(34, -9, 48, -2); g.quadraticCurveTo(38, 10, 25, 17); g.quadraticCurveTo(20, 34, 8, 52); g.quadraticCurveTo(2, 34, -8, 34); g.quadraticCurveTo(-16, 22, -26, 20); g.quadraticCurveTo(-40, 10, -48, -2); };
    roche(); g.fillStyle = s1GradX(g, -44, 46, shade(col, -0.28), col, mixHex(col, rim, 0.34)); g.fill();
    g.save(); g.clip(); g.fillStyle = s1Grad(g, 0, 50, rgba(col, 0), 'rgba(10,8,40,0.55)'); g.fillRect(-60, 0, 120, 60);
    for(let i = 0; i < 9; i++){ const a = -36 + i * 9, b = 5 + hash(i * 3 + n) * 9; g.strokeStyle = 'rgba(8,6,36,0.34)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(a, 0); g.lineTo(a * 0.7 + 1, b + 14); g.stroke(); g.strokeStyle = rgba(rim, 0.2); g.lineWidth = 0.9; g.beginPath(); g.moveTo(a + 1.6, 2); g.lineTo(a * 0.7 + 2.4, b + 12); g.stroke(); }   // failles
    g.fillStyle = mixHex(col, rim, 0.42); g.beginPath(); g.moveTo(-50, -12); g.lineTo(50, -12); g.lineTo(50, -1); for(let i = 10; i >= 0; i--) g.quadraticCurveTo(-45 + i * 9, 1.5 + hash(i * 5 + n) * 4, -50 + i * 9, -1.6); g.fill();   // l'herbe qui retombe
    for(const a of sols) s1Halo(g, a, -6, 15, 6, '255,190,100', 0.6);
    g.restore();
    g.strokeStyle = mixHex(rim, '#ffffff', 0.3); g.lineWidth = 1.2; g.lineCap = 'round'; g.beginPath(); g.moveTo(-20, -9); g.quadraticCurveTo(-10, -9.6, 0, -9.6); g.quadraticCurveTo(34, -8.6, 47, -2.2); g.quadraticCurveTo(40, 7, 33, 12); g.stroke();
  });
}

// =====================================================================
//  BORDURES DES PLATEFORMES (passe fixe, gardée en image avec la plateforme)
// =====================================================================
// appelée à la fin de platCap (08) : finitions propres au chapitre, toujours DANS le bloc, sous le rebord
function s1Bordure(p, x, y, w, th, deco){
  const h = p.h;
  if(h <= 12) return;
  if(deco === 'tower'){            // corniche : une rangée de petits modillons sous la pierre claire
    ctx.fillStyle = shade(th.top, -0.22); for(let xx = x + 5; xx < x + w - 7; xx += 9) ctx.fillRect(xx, y + 4.6, 4.4, 2.8);
    ctx.fillStyle = 'rgba(62,42,58,0.28)'; for(let xx = x + 5; xx < x + w - 7; xx += 9) ctx.fillRect(xx, y + 7.4, 4.4, 1.2);
    s1Angles(p, x, y, w, h, 12, 'rgba(255,246,228,0.26)', rgba(th.line, 0.3));
  } else if(deco === 'fortress' || deco === 'ascent'){   // bande de fer rivetée sous le rebord
    ctx.fillStyle = 'rgba(18,8,13,0.5)'; ctx.fillRect(x + 1.5, y + 4.6, w - 3, 3.6);
    ctx.fillStyle = 'rgba(214,170,150,0.55)'; for(let xx = x + 8; xx < x + w - 5; xx += 15){ ctx.beginPath(); ctx.arc(xx, y + 6.4, 1, 0, TAU); ctx.fill(); }
    s1Angles(p, x, y, w, h, 16, 'rgba(255,190,160,0.10)', 'rgba(0,0,0,0.3)');
  } else if(deco === 'night'){     // feston doré, comme une broderie
    ctx.strokeStyle = 'rgba(255,217,112,0.5)'; ctx.lineWidth = 1; ctx.beginPath(); for(let xx = x + 5; xx + 10 < x + w - 4; xx += 10){ ctx.moveTo(xx, y + 4.5); ctx.quadraticCurveTo(xx + 5, y + 9.5, xx + 10, y + 4.5); } ctx.stroke();
  }
}
// pierres d'angle, une longue une courte, des deux côtés des murs seuls (pas sur les blocs soudés : leurs joints se recouvrent)
function s1Angles(p, x, y, w, h, bh, light, line){
  if(!p.solid || p._grid || p._jn || h <= 60 || w <= 44) return;
  const L = lumiere(), ga = ctx.globalAlpha;   // v0.10.01 : les pierres d'angle du côté à l'ombre restent plus sombres
  ctx.lineWidth = 1; ctx.strokeStyle = line; ctx.fillStyle = light;
  for(let yy = y + 5, r = 0; yy + bh < y + h - 2; yy += bh, r++){
    const l = r % 2 ? 9 : 15;
    ctx.globalAlpha = ga * (L.x > 0.1 ? 0.35 : 1); ctx.fillRect(x + 1.5, yy + 1, l, bh - 1.5);
    ctx.globalAlpha = ga * (L.x < -0.1 ? 0.35 : 1); ctx.fillRect(x + w - 1.5 - l, yy + 1, l, bh - 1.5);
    ctx.globalAlpha = ga; ctx.strokeRect(x + 0.5, yy + 0.5, l + 1, bh); ctx.strokeRect(x + w - 1.5 - l, yy + 0.5, l + 1, bh);
  }
}
