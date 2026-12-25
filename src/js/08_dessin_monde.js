// =====================================================================
//  DRAW: BACKGROUNDS (parallax, one world per chapter)
// =====================================================================
// v54 : un dégradé de ciel par décor, créé une fois (un dégradé de canvas se réutilise d'une image à l'autre)
const SKY_GRAD = new Map();
function skyGradient(sky){
  let g = SKY_GRAD.get(sky);
  if(!g){
    g = ctx.createLinearGradient(0, 0, 0, H);
    if(Array.isArray(sky[0])) for(const [t, c] of sky) g.addColorStop(t, c);      // [[arrêt, couleur], …]
    else { g.addColorStop(0, sky[0]); g.addColorStop(0.55, sky[1]); g.addColorStop(1, sky[2]); }
    SKY_GRAD.set(sky, g);
  }
  return g;
}
function drawBackground(cx, cy){
  const deco = decoOf(), th = theme();
  const by = (room.h - H - cy) * 0.35;
  if(S2_BG[deco]){ s2Background(deco, cx, cy, by); return; }   // v0.10 : décors de la saison 2 (08d_decors_s2.js)
  if(S1_DECO.has(deco)){   // saison 1 et bonus : 08c_decors_s1.js, composé dans une petite toile (smallBack, 08d)
    smallBack(S1_BACK_K, cx, cy, by, () => {
      const ciel = s1Ciel(deco) || th.sky; skyFill('s1', ciel, ciel.join());   // un seul ciel, en bande étirée (avant : celui du thème, puis un dégradé plein écran par-dessus)
      drawDecorS1(deco, cx, cy, by, th);
    });
    return;
  }
  skyFill(th.sky, th.sky);   // v0.10.01 (fluidité) : le ciel en bande étirée (13e_animations_menus.js)
  if(deco === 'hills') bgHills(cx, by, th);
  else if(deco === 'cave') bgCave(cx, by, th);
  else if(deco === 'tower') bgTower(cx, by, th);
  else if(deco === 'night') bgNight(cx, cy, by, th);
  else if(deco === 'sky') bgSky(cx, cy, by, th);
  else if(deco === 'canyon') bgCanyon(cx, cy, by, th);
  else if(deco === 'ice') bgIce(cx, cy, by, th);
  else if(deco === 'nest') bgNest(cx, cy, by, th);
  else bgFortress(cx, cy, by, th, deco === 'ascent');
}

// ---- season 2, chapter 1: a pastel sky where some islands float upside down
function skyIsland(x, y, s, col, grass, flip){
  ctx.save(); ctx.translate(x, y); if(flip) ctx.scale(1, -1); ctx.scale(s, s);
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(-50, 0); ctx.quadraticCurveTo(-36, -8, 0, -9); ctx.quadraticCurveTo(36, -8, 50, 0);
  ctx.quadraticCurveTo(28, 16, 10, 44); ctx.quadraticCurveTo(2, 22, -12, 26); ctx.quadraticCurveTo(-30, 14, -50, 0);
  ctx.fill();
  ctx.fillStyle = grass;
  ctx.beginPath(); ctx.moveTo(-50, 0); ctx.quadraticCurveTo(-36, -8, 0, -9); ctx.quadraticCurveTo(36, -8, 50, 0); ctx.quadraticCurveTo(0, 5, -50, 0); ctx.fill();
  // a little tree and a crystal
  ctx.fillStyle = col; ctx.fillRect(-23, -22, 3, 14);
  ctx.fillStyle = grass; ctx.beginPath(); ctx.moveTo(-13.5, -25); ctx.arc(-21.5, -25, 8, 0, TAU); ctx.moveTo(-21.5, -19); ctx.arc(-27, -19, 5.5, 0, TAU); ctx.moveTo(-10.5, -19); ctx.arc(-16, -19, 5.5, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,140,224,0.85)'; ctx.beginPath(); ctx.moveTo(18, -8); ctx.lineTo(22, -22); ctx.lineTo(26, -8); ctx.closePath(); ctx.fill();
  ctx.restore();
}
// v0.10 (perf) : un élément du décor qui ne change pas de forme est gardé en image à la résolution de l'écran, puis posé au
// pixel près (comme les nuages) ; x0, y0, w, h : la boîte du dessin autour de (x, y) ; paint() le dessine en (0, 0)
const BG_SPR = new Map();
let BG_SPR_ROOM = null;
toilesGardees(() => BG_SPR.clear());
function bgSprite(key, x, y, x0, y0, w, h, paint){
  const m = ctx.getTransform(), k = m.a;
  if(m.b || m.c || m.a !== m.d || w * k > 4096 || h * k > 4096){ ctx.save(); ctx.translate(x, y); paint(); ctx.restore(); return; }
  if(BG_SPR_ROOM !== room || BG_SPR.size > 60){ BG_SPR.clear(); BG_SPR_ROOM = room; }
  let c = BG_SPR.get(key);
  if(!c || c.k !== k){
    const im = document.createElement('canvas'), keep = ctx;
    im.width = Math.ceil(w * k) + 2; im.height = Math.ceil(h * k) + 2;
    ctx = toileCtx(im); ctx.setTransform(k, 0, 0, k, 1 - x0 * k, 1 - y0 * k);
    try{ paint(); } finally { ctx = keep; }
    BG_SPR.set(key, c = {im, k});
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(c.im, Math.round(m.e + (x + x0) * k) - 1, Math.round(m.f + (y + y0) * k) - 1);
  ctx.setTransform(m);
}
function bgSky(cx, cy, by, th){
  const sx = 150 - cx * 0.02, sy = 70 + by * 0.2;
  softGlow(sx, sy, 150, 150, '255,246,220', 0.55);
  ctx.fillStyle = '#fff8e6'; ctx.beginPath(); ctx.arc(sx, sy, 28, 0, TAU); ctx.fill();
  const span = W + 260;
  for(let i = 0; i < 7; i++){
    const f = 0.06 + hash(i * 17 + 9) * 0.12;
    const x = (((hash(i * 7 + 4) * span - cx * f + frame * (0.05 + f * 0.2)) % span) + span) % span - 130;
    const y = 30 + hash(i * 13 + 2) * 230 + by * 0.25 - cy * f * 0.3;
    cloud(x, ((y % (H + 60)) + H + 60) % (H + 60) - 30, 0.55 + hash(i * 19 + 1) * 0.6, th);
  }
  // islands at two depths, some of them upside down
  const lay = (f, step, base, sc, col, grass, seed) => {
    const off = cx * f, first = Math.floor(off / step) - 1;
    for(let k = first; k < first + W / step + 3; k++){
      const flip = hash(k * 5 + seed) < 0.45;
      const x = k * step - off + hash(k * 7 + seed) * step * 0.4;
      const y = (flip ? base - 90 : base) + hash(k * 11 + seed) * 50 + by * f * 1.2 - cy * f * 0.25 + Math.sin(frame * 0.012 + k) * 4;
      const s = sc * (0.8 + hash(k * 3 + seed) * 0.4);
      if(x + 52 * s < -30 || x - 52 * s > W + 30) continue;
      bgSprite('ile|' + col + '|' + k + '|' + seed, x, y, -52 * s, (flip ? -46 : -35) * s, 104 * s, 81 * s, () => skyIsland(0, 0, s, col, grass, flip));
    }
  };
  lay(0.1, 260, 200, 0.7, th.far, '#f8e6ff', 3);
  lay(0.22, 360, 260, 1.15, th.mid, '#f2d8ff', 8);
  // a soft sea of clouds below
  const cyb = H - 30 + by;
  const cg = ctx.createLinearGradient(0, cyb - 40, 0, cyb + 50);
  cg.addColorStop(0, 'rgba(255,255,255,0)'); cg.addColorStop(1, 'rgba(255,255,255,0.65)');
  ctx.fillStyle = cg; ctx.fillRect(0, cyb - 40, W, 400);
}

// ---- season 2, chapter 2: sunset canyon walls with strata
function canyonWall(x, y0, w, col, seed, flipX){
  if(flipX ? x < -30 || x - w - 12 > W + 30 : x > W + 30 || x + w + 12 < -30) return;   // v0.10 (perf) : paroi hors de l'écran
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(x, -10);
  for(let yy = -10; yy <= H + 20; yy += 20){ const j = (hash(Math.floor((yy + y0) / 20) * 13 + seed) - 0.5) * 18; ctx.lineTo(x + (flipX ? -1 : 1) * (w + j), yy); }
  ctx.lineTo(x, H + 20); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(80,24,10,0.18)'; ctx.lineWidth = 3;
  // v0.10 (perf) : toutes les strates d'une paroi en un seul tracé (elles ne se touchent pas : même image), au lieu d'un trait chacune
  ctx.beginPath();
  for(let yy = ((-y0 * 1) % 34 + 34) % 34 - 34; yy < H + 20; yy += 34){ ctx.moveTo(x, yy); ctx.lineTo(x + (flipX ? -1 : 1) * (w - 8), yy + 4); }
  ctx.stroke();
}
function bgCanyon(cx, cy, by, th){
  const sx = 470 - cx * 0.02, sy = 150 + by * 0.3;
  softGlow(sx, sy, 180, 120, '255,236,190', 0.6);
  ctx.fillStyle = '#fff2c8'; ctx.beginPath(); ctx.arc(sx, sy, 34, 0, TAU); ctx.fill();
  // far mesas
  const off = cx * 0.08, step = 230, first = Math.floor(off / step) - 1;
  ctx.fillStyle = th.far; ctx.beginPath();
  for(let k = first; k < first + W / step + 3; k++){
    const x = k * step - off, h = 60 + hash(k * 7) * 70, w = 120 + hash(k * 3) * 90, base = H - 70 + by * 0.6;
    ctx.moveTo(x - 20, base + 300); ctx.lineTo(x, base - h); ctx.lineTo(x + w, base - h); ctx.lineTo(x + w + 24, base + 300); ctx.closePath();
  }
  ctx.fill();
  // canyon walls left and right, scrolling with the climb
  const yo = cy * 0.3;
  for(const [f, col, ww, seed] of [[0.18, th.mid, 120, 3], [0.32, th.near, 90, 7]]){
    const o2 = cx * f, st = 520, fst = Math.floor(o2 / st) - 1;
    for(let k = fst; k < fst + W / st + 3; k++){
      const x = k * st - o2;
      canyonWall(x, yo * (f / 0.18), ww * (0.8 + hash(k * 5 + seed) * 0.5), col, k * 31 + seed, false);
      canyonWall(x + st * 0.62, yo * (f / 0.18), ww * 0.6, col, k * 17 + seed, true);
    }
  }
  // birds gliding across
  for(let i = 0; i < 3; i++){
    const x = ((hash(i * 3 + 1) * W * 1.5 + frame * 0.5 * (1 + i * 0.3) - cx * 0.2) % (W + 100) + W + 100) % (W + 100) - 50;
    const y = 60 + hash(i * 11 + 4) * 80 + Math.sin(frame * 0.03 + i) * 6;
    const fl = Math.sin(frame * 0.2 + i * 2) * 3;
    ctx.strokeStyle = 'rgba(90,30,20,0.7)'; ctx.lineWidth = 1.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - 7, y - fl); ctx.quadraticCurveTo(x - 3, y - 2, x, y); ctx.quadraticCurveTo(x + 3, y - 2, x + 7, y - fl); ctx.stroke();
  }
}

// v62 : plans lointains précalculés — une bande qui se répète (largeur FAR_W), dessinée une seule fois dans un
// canvas hors écran, puis posée avec drawImage et un décalage (cx * f) : la parallaxe ne coûte que 2 drawImage par plan.
const FAR_STRIPS = new Map(), FAR_W = 960, FAR_K = 2;
toilesGardees(() => FAR_STRIPS.clear());
function farStrip(key, h, paint){
  let c = FAR_STRIPS.get(key);
  if(c) return c;
  c = document.createElement('canvas'); c.width = FAR_W * FAR_K; c.height = h * FAR_K;
  const g = toileCtx(c); g.scale(FAR_K, FAR_K);
  paint(g, h);
  FAR_STRIPS.set(key, c);
  return c;
}
function drawFarStrip(c, off, y){
  const h = c.height / FAR_K;
  for(let x = -(((off % FAR_W) + FAR_W) % FAR_W); x < W; x += FAR_W) ctx.drawImage(c, x, y, FAR_W + 1, h);
}
// une ligne de crête qui se raccorde d'un bout à l'autre de la bande (sinus à nombre entier de périodes + pointes)
function farRidge(x, seed, n, amp){
  const t = x / FAR_W * TAU, i = Math.floor(x / FAR_W * n), f = x / FAR_W * n - i;
  const j0 = hash(((i % n) + n) % n * 17 + seed), j1 = hash((((i + 1) % n) + n) % n * 17 + seed);
  return Math.sin(t * 2 + seed) * amp * 0.45 + Math.sin(t * 5 + seed * 2) * amp * 0.2 + (j0 + (j1 - j0) * f) * amp * 0.6;
}
function farIceStrip(g, h){
  // une crête de glacier très lointaine, bleu brumeux, qui se fond dans la brume de la vallée
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, 'rgba(98,142,200,0.75)'); gr.addColorStop(0.45, 'rgba(120,166,218,0.5)'); gr.addColorStop(1, 'rgba(170,214,250,0)');
  g.fillStyle = gr; g.beginPath(); g.moveTo(0, h);
  for(let x = 0; x <= FAR_W; x += 6) g.lineTo(x, 34 + farRidge(x, 4, 40, 46));
  g.lineTo(FAR_W, h); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(232,246,255,0.32)'; g.lineWidth = 1.4; g.beginPath();
  for(let x = 0; x <= FAR_W; x += 6){ const y = 35 + farRidge(x, 4, 40, 46); if(x === 0) g.moveTo(x, y); else g.lineTo(x, y); }
  g.stroke();
  // quelques falaises de glace (traits verticaux pâles)
  g.strokeStyle = 'rgba(220,240,255,0.14)'; g.lineWidth = 1;
  for(let k = 0; k < 26; k++){ const x = hash(k * 29 + 3) * FAR_W, y = 40 + farRidge(x, 4, 40, 46); g.beginPath(); g.moveTo(x, y + 4); g.lineTo(x + (hash(k) - 0.5) * 6, y + 30 + hash(k * 5) * 40); g.stroke(); }
}
function farNestStrip(g, h){
  // une forêt de troncs géants au loin, dans le soir orageux : silhouettes pâles, contraste faible
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, 'rgba(58,30,82,0.5)'); gr.addColorStop(0.6, 'rgba(70,34,88,0.38)'); gr.addColorStop(1, 'rgba(90,40,90,0.12)');
  g.fillStyle = gr;
  for(let k = 0; k < 9; k++){
    const x0 = (k + hash(k * 13 + 7) * 0.6) * FAR_W / 9, w = 22 + hash(k * 3 + 1) * 26, top = 30 + hash(k * 7 + 2) * 70;
    for(const x of [x0 - FAR_W, x0, x0 + FAR_W]){
      if(x + w + 80 < 0 || x - 80 > FAR_W) continue;
      g.beginPath(); g.moveTo(x - w * 0.5, h); g.lineTo(x - w * 0.36, top); g.lineTo(x + w * 0.36, top); g.lineTo(x + w * 0.5, h); g.closePath();
      // la cime : un gros feuillage arrondi (même tracé que le tronc : pas de zone plus sombre où ils se touchent)
      for(let i = 0; i < 5; i++){ const a = i / 4 * Math.PI, r = 22 + hash(k * 11 + i) * 18; g.moveTo(x + Math.cos(a) * 34 + r, top - Math.sin(a) * 16); g.arc(x + Math.cos(a) * 34, top - Math.sin(a) * 16, r, 0, TAU); }
      g.fill();
    }
  }
}

// ---- season 2, chapter 3: a glacier under the northern lights
// v0.10 (perf) : dégradés des aurores et des colonnes de glace, gardés ; l'éclat qui change passe par globalAlpha
const AURORA_GRAD = new Map();
function auroraGrad(col, h){
  const key = col + h;
  let g = AURORA_GRAD.get(key);
  if(!g){ g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(0.5, `rgba(${col},1)`); g.addColorStop(1, `rgba(${col},0)`); AURORA_GRAD.set(key, g); }
  return g;
}
let SPIRE_GRAD = null;
function bgIce(cx, cy, by, th){
  for(let k = 0; k < 2; k++){
    const base = 70 + k * 40 + by * 0.1, amp = 18 + k * 6, col = k ? '140,190,255' : '120,255,200';
    const yAt = x => base + Math.sin(x * 0.006 + frame * 0.005 + k * 2.4 + cx * 0.0004) * amp + Math.sin(x * 0.017 - frame * 0.007) * 7;
    ctx.beginPath(); ctx.moveTo(-10, yAt(-10) - 30);
    for(let x = -10; x <= W + 10; x += 16) ctx.lineTo(x, yAt(x) - 30);
    for(let x = W + 10; x >= -10; x -= 16) ctx.lineTo(x, yAt(x) + 30);
    ctx.closePath();
    const y0 = base - amp - 34, a0 = ctx.globalAlpha;
    ctx.translate(0, y0); ctx.fillStyle = auroraGrad(col, 2 * amp + 68); ctx.globalAlpha = a0 * (0.2 + 0.06 * Math.sin(frame * 0.012 + k)); ctx.fill();
    ctx.globalAlpha = a0; ctx.translate(0, -y0);
  }
  const ga = ctx.globalAlpha; ctx.fillStyle = '#ffffff';
  for(let i = 0; i < 40; i++){
    const x = ((hash(i * 13 + 2) * (W + 40) - cx * 0.02) % (W + 40) + W + 40) % (W + 40) - 20, y = hash(i * 7 + 5) * 150;
    ctx.globalAlpha = ga * (0.3 + 0.5 * Math.abs(Math.sin(frame * 0.03 + i))); ctx.fillRect(x, y, 1.4, 1.4);
  }
  ctx.globalAlpha = ga;
  // snowy mountains
  // les montagnes enneigées : la chaîne est une bande gardée en image (drawBand) qui descend 70 px sous sa base ;
  // si l'écran montre plus bas (rare), elle est dessinée comme avant
  const paintMount = (g, off, wx0, wx1, b, hmax, col, snow, seed) => {
    const step = 200;
    for(let k = Math.floor((wx0 + off) / step) - 2; k * step - off < wx1 + step; k++){
      const x = k * step - off + hash(k * 3 + seed) * 60, h = hmax * (0.6 + hash(k * 7 + seed) * 0.5), w = 150 + hash(k * 11 + seed) * 80;
      g.fillStyle = col; g.beginPath(); g.moveTo(x - w / 2, b + 300); g.lineTo(x, b - h); g.lineTo(x + w / 2, b + 300); g.closePath(); g.fill();
      g.fillStyle = snow; g.beginPath(); g.moveTo(x, b - h); g.lineTo(x + w * 0.16, b - h * 0.7); g.lineTo(x + w * 0.05, b - h * 0.74); g.lineTo(x - w * 0.04, b - h * 0.66); g.lineTo(x - w * 0.16, b - h * 0.72); g.closePath(); g.fill();
    }
  };
  const mount = (f, base, hmax, col, snow, seed) => {
    const off = cx * f, b = base + by * f * 2;
    if(H + 6 - b > 70){ paintMount(ctx, off, -20, W + 20, b, hmax, col, snow, seed); return; }
    drawBand(`mount|${col}|${seed}`, f, off, b, -hmax * 1.1 - 4, 70, (g, wx0, wx1) => paintMount(g, 0, wx0, wx1, 0, hmax, col, snow, seed), null);
  };
  drawFarStrip(farStrip('ice', 260, farIceStrip), cx * 0.035, 118 + by * 0.07);   // v62 : plan le plus lointain
  mount(0.08, H - 40, 160, '#8fb4dc', '#f4fbff', 2);
  mount(0.18, H + 10, 150, '#6f94c4', '#e6f4ff', 9);
  // ice spires in front
  const off = cx * 0.32, step = 140, first = Math.floor(off / step) - 1;
  for(let k = first; k < first + W / step + 3; k++){
    if(hash(k * 19) < 0.4) continue;
    const x = k * step - off + hash(k * 5) * 50, h = 70 + hash(k * 9) * 110, b = H + 20 + by * 0.7;
    if(x < -50 || x > W + 50) continue;
    // v64 : colonnes de glace au sommet coupé en biais, plus transparentes : pointues, elles passaient pour des piques
    if(!SPIRE_GRAD){ SPIRE_GRAD = ctx.createLinearGradient(-14, 0, 14, 0); SPIRE_GRAD.addColorStop(0, 'rgba(220,244,255,0.45)'); SPIRE_GRAD.addColorStop(1, 'rgba(120,170,220,0.45)'); }
    ctx.translate(x, 0); ctx.fillStyle = SPIRE_GRAD; ctx.beginPath(); ctx.moveTo(-16, b); ctx.lineTo(-8, b - h); ctx.lineTo(7, b - h * 0.92); ctx.lineTo(16, b); ctx.closePath(); ctx.fill(); ctx.translate(-x, 0);
    ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x - 8, b - h); ctx.lineTo(x - 12, b); ctx.stroke();
  }
}

// ---- season 2, chapter 4: the magpie's nest in a storm at sunset
function bgNest(cx, cy, by, th){
  // storm clouds
  for(let k = 0; k < 3; k++){
    const y = 40 + k * 46 + by * 0.1;
    ctx.fillStyle = `rgba(30,14,48,${0.35 - k * 0.06})`;
    ctx.beginPath(); ctx.moveTo(-10, y - 30);
    for(let x = -10; x <= W + 10; x += 20) ctx.lineTo(x, y + Math.sin((x + cx * (0.05 + k * 0.03) + frame * (0.3 + k * 0.2)) * 0.02) * 12);
    ctx.lineTo(W + 10, y - 60); ctx.lineTo(-10, y - 60); ctx.closePath(); ctx.fill();
  }
  // lightning now and then
  const lt = frame % 520;
  if(lt < 14 && !REDUCED){
    const seedL = Math.floor(frame / 520), lx = 80 + hash(seedL * 7) * (W - 160);
    ctx.strokeStyle = `rgba(255,246,210,${0.9 * (1 - lt / 14)})`; ctx.lineWidth = 2.2; ctx.lineJoin = 'round';
    ctx.beginPath(); let yy = 0, xx = lx; ctx.moveTo(xx, yy);
    for(let i = 0; i < 7; i++){ yy += 24; xx += (hash(seedL * 31 + i) - 0.5) * 34; ctx.lineTo(xx, yy); }
    ctx.stroke();
    ctx.fillStyle = `rgba(255,240,220,${0.14 * (1 - lt / 14)})`; ctx.fillRect(0, 0, W, H);
  }
  // giant branches
  const branch = (f, baseY, col, seed, thick) => {
    const off = cx * f, step = 420, first = Math.floor(off / step) - 1;
    // v0.10 (perf) : couleur pleine et unie : toutes les branches en un tracé, tous les rameaux en un autre, toutes les
    // feuilles en un remplissage (avant : dix tracés par branche), et rien hors de l'écran
    const seen = [];
    for(let k = first; k < first + W / step + 3; k++) if(Math.abs(k * step - off - W / 2) < W / 2 + 330) seen.push(k);
    const at = k => [k * step - off, baseY + hash(k * 7 + seed) * 120 + by * f * 1.5 - cy * f * 0.2, hash(k * 3 + seed) < 0.5 ? 1 : -1];
    ctx.strokeStyle = ctx.fillStyle = col; ctx.lineCap = 'round';
    ctx.lineWidth = thick; ctx.beginPath();
    for(const k of seen){ const [x, y, dir] = at(k); ctx.moveTo(x - dir * 260, y + 40); ctx.quadraticCurveTo(x, y - 20, x + dir * 220, y + 10); }
    ctx.stroke();
    ctx.lineWidth = thick * 0.35; ctx.beginPath();
    for(const k of seen){ const [x, y, dir] = at(k);
      for(let i = 0; i < 4; i++){ const t = 0.2 + i * 0.2, bx = x - dir * 260 + (dir * 480) * t, bb = y + 40 - 60 * t + 30 * t * t; ctx.moveTo(bx, bb); ctx.lineTo(bx + dir * 30, bb - 26 - hash(i + k) * 20); } }
    ctx.stroke();
    ctx.beginPath();
    for(const k of seen){ const [x, y, dir] = at(k);
      for(let i = 0; i < 5; i++){ const t = hash(k * 11 + i + seed), lx = x - dir * 200 + dir * 400 * t, ly = y - 30 + hash(i * 7 + k) * 40; ctx.moveTo(lx + 9 * Math.cos(t * 3), ly + 9 * Math.sin(t * 3)); ctx.ellipse(lx, ly, 9, 4, t * 3, 0, TAU); } }
    ctx.fill();
  };
  drawFarStrip(farStrip('nest', 300, farNestStrip), cx * 0.05, 70 + by * 0.08);   // v62 : forêt lointaine
  branch(0.12, 180, th.far, 3, 18);
  // the hoard: shiny things glinting in a far nest
  const nx = 470 - cx * 0.06, ny = 120 + by * 0.25;
  ctx.fillStyle = th.far;
  ctx.beginPath(); ctx.ellipse(nx, ny, 70, 20, 0, 0, Math.PI); ctx.fill();
  for(let i = 0; i < 9; i++){ const tw = Math.max(0, Math.sin(frame * 0.05 + i * 1.9)); ctx.fillStyle = `rgba(255,230,150,${0.25 + 0.6 * tw})`; star(nx - 50 + i * 12, ny + 2 + hash(i) * 6, 1.5 + tw * 2.2, frame * 0.02); }
  branch(0.26, 250, th.mid, 9, 26);
}

const CLOUD_BLOBS = [[0, 0, 14], [15, -6, 17], [33, 0, 13], [17, 4, 15], [-10, 4, 9], [44, 5, 9]];
function cloudPaint(g, x, y, s, th){
  g.fillStyle = th.cloudShade;
  g.beginPath(); for(const [bx, b2, r] of CLOUD_BLOBS){ g.moveTo(x + (bx + r) * s, y + (b2 + 3) * s); g.arc(x + bx * s, y + (b2 + 3) * s, r * s, 0, TAU); } g.fill();
  g.fillStyle = th.cloud;
  g.beginPath(); for(const [bx, b2, r] of CLOUD_BLOBS){ g.moveTo(x + (bx + r) * s, y + b2 * s); g.arc(x + bx * s, y + b2 * s, r * s, 0, TAU); } g.fill();
}
// v63 (vitesse) : chaque nuage (une taille, deux couleurs) est gardé en image à la résolution de l'écran, puis posé au
// pixel près : 12 cercles remplis par nuage et par image coûtaient cher au GPU sur un grand écran
const CLOUD_SPR = new Map();
toilesGardees(() => CLOUD_SPR.clear());
function cloud(x, y, s, th){
  const m = ctx.getTransform(), k = Math.hypot(m.a, m.b) || 1;
  if(m.b || m.c || m.a !== m.d || k * s > 12){ cloudPaint(ctx, x, y, s, th); return; }   // tourné, étiré ou énorme : dessiné tel quel
  const key = th.cloud + '|' + th.cloudShade + '|' + s.toFixed(4) + '|' + k.toFixed(4);
  // le nuage tient dans x −19 … 53, y −23 … 22 (fois s), plus 2 pixels de marge
  const X0 = -19 * s - 2 / k, Y0 = -23 * s - 2 / k;
  let c = CLOUD_SPR.get(key);
  if(!c){
    if(CLOUD_SPR.size > 80) CLOUD_SPR.clear();
    c = document.createElement('canvas');
    c.width = Math.ceil((72 * s + 4 / k) * k); c.height = Math.ceil((45 * s + 4 / k) * k);
    const g = toileCtx(c); g.setTransform(k, 0, 0, k, -X0 * k, -Y0 * k);
    cloudPaint(g, 0, 0, s, th);
    CLOUD_SPR.set(key, c);
  }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(c, Math.round(m.e + (x + X0) * k), Math.round(m.f + (y + Y0) * k));
  ctx.restore();
}

// v63 (vitesse) : bandes de décor en parallaxe gardées en image. Une colline ou une chaîne de montagnes ne fait que glisser
// avec la caméra (décalage off) et monter ou descendre (base) : on la dessine une fois, pour toute la largeur de la salle,
// dans des canvas hors écran à la résolution de l'écran, puis on la pose avec drawImage. Les grands tracés remplis
// (collines de 650 px de large jusqu'au bas de l'écran) coûtaient jusqu'à 2 ms par image au GPU, à chaque image.
// key : nom de la bande ; f : sa parallaxe (off = cx * f) ; top / bot : hauteur de la bande autour de base ;
// paint(g, wx0, wx1) dessine la bande en coordonnées « couche » (x = wx - wx0, y = 0 à la base) ; under : couleur qui
// remplit tout ce qui est sous la bande (jusqu'en bas de l'écran), ou null.
const BANDS = new Map(), BAND_TILE = 2048;
toilesGardees(() => BANDS.clear());
function bandScale(){ const m = ctx.getTransform(); return Math.hypot(m.a, m.b) || 1; }
function drawBand(key, f, off, base, top, bot, paint, under){
  const k = bandScale(), rw = room ? room.w : W;
  let b = BANDS.get(key);
  const need0 = off - 12, need1 = off + W + 12;
  if(!b || b.k !== k || b.room !== room || need0 < b.wx0 || need1 > b.wx1){
    // toute la salle d'un coup (et plus si la caméra en sort, comme pour le gros plan d'une fin de boss) ;
    // sans parallaxe connue (f = 0 : l'ouverture du jeu), deux écrans de chaque côté, refaits quand on en sort
    const wx0 = Math.floor(f ? Math.min(need0, -W * f - 12) : need0 - 2 * W), wx1 = Math.ceil(f ? Math.max(need1, (rw + W) * f + W + 12) : need1 + 2 * W);
    // v63 (perf) : les tuiles sont cuites à la demande (celles qui sont à l'écran, plus une voisine par image), et non plus
    // toute la largeur de la salle d'un coup à chaque changement de résolution (saccade de 50 à 100 ms)
    const hDev = Math.ceil((bot - top) * k), tw = BAND_TILE / k, n = Math.max(1, Math.ceil((wx1 - wx0) / tw));
    b = {k, room, wx0, wx1, tiles:new Array(n).fill(null), hDev, tw, top};
    BANDS.set(key, b);
  }
  const bakeTile = i => {
    const x = b.wx0 + i * b.tw, c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(Math.min(b.tw, b.wx1 - x) * k)); c.height = b.hDev;
    const g = toileCtx(c);
    g.setTransform(k, 0, 0, k, -x * k, -top * k);
    paint(g, x - 12, x + b.tw + 12);   // un peu plus large que la tuile : le tracé ne s'arrête jamais au bord d'une tuile
    b.tiles[i] = c;
  };
  // posée au pixel près de l'écran : tuiles bout à bout (BAND_TILE pixels chacune), sans joint ni flou
  const m = ctx.getTransform();
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const y0 = Math.round(m.f + (base + top) * k), x0 = Math.round(m.e + (b.wx0 - off) * k), right = m.e + W * k + 4;
  let near = -1;
  for(let i = 0; i < b.tiles.length; i++){
    const x = x0 + i * BAND_TILE;
    if(x > right || x + BAND_TILE < m.e - 4){
      if(!b.tiles[i] && near < 0 && x <= right + BAND_TILE && x + 2 * BAND_TILE >= m.e - 4) near = i;   // voisine pas encore cuite
      continue;
    }
    if(!b.tiles[i]) bakeTile(i);
    ctx.drawImage(b.tiles[i], x, y0);
  }
  if(near >= 0) bakeTile(near);
  const yb = y0 + b.hDev, bottom = Math.ceil(m.f + (H + 40) * k);
  if(under && bottom > yb){ ctx.fillStyle = under; ctx.fillRect(Math.floor(m.e - 20 * k), yb, Math.ceil((W + 40) * k), bottom - yb); }
  ctx.restore();
}
const hillY = (wx, base, amp, f1, f2) => base + Math.sin(wx * f1) * amp + Math.sin(wx * f2 + 1.3) * amp * 0.45;
function hillsLayer(off, base, amp, f1, f2, col, trees, th, f = 0){
  // la colline : une bande gardée en image (drawBand), le dessous rempli d'un aplat de la même couleur
  const lo = -amp * 1.45 - 3, hi = amp * 1.45 + 3;
  drawBand(`hills|${col}|${amp}|${f1}|${f2}`, f, off, base, lo, hi, (g, wx0, wx1) => {
    g.fillStyle = col; g.beginPath(); g.moveTo(wx0, hi + 2);
    for(let wx = wx0; wx <= wx1 + 4; wx += 4) g.lineTo(wx, hillY(wx, 0, amp, f1, f2));
    g.lineTo(wx1 + 4, hi + 2); g.closePath(); g.fill();
  }, col);
  if(!trees) return;
  const first = Math.floor(off / 90) - 1, trunk = shade(th.tree, -0.3), dark = shade(th.tree, -0.22), light = shade(th.tree, 0.22);
  for(let k = first; k < first + W / 90 + 3; k++){
    if(hash(k * 31) < 0.45) continue;
    const wx = k * 90 + hash(k * 7) * 40, x = wx - off;
    if(x < -50 || x > W + 50) continue;
    const y = base + Math.sin(wx * f1) * amp + Math.sin(wx * f2 + 1.3) * amp * 0.45 + 2;
    const s = 0.7 + hash(k * 3) * 0.6;
    const sway = Math.sin(frame * 0.02 + k) * 0.8 * s;
    ctx.fillStyle = trunk; ctx.fillRect(x - 1.5 * s, y - 11 * s, 3 * s, 12 * s);
    // v63 : chaque boule de feuillage est un cercle à part (sans moveTo, l'arc suivant était relié au précédent
    // par un trait, ce qui laissait un petit triangle clair en haut à droite de l'arbre) ; ombre en bas à droite,
    // reflet en haut à gauche (la lumière vient du soleil, en haut)
    const blobs = [[sway, -16, 8], [-5 * s + sway * 0.7, -11, 6], [5 * s + sway * 0.7, -11, 6]];
    const ball = (dx, dy, k) => { ctx.beginPath(); for(const [bx, by, br] of blobs){ ctx.moveTo(x + bx + dx + br * s * k, y + (by + dy) * s); ctx.arc(x + bx + dx, y + (by + dy) * s, br * s * k, 0, TAU); } ctx.fill(); };
    ctx.fillStyle = dark; ball(0.8 * s, 1, 1);
    ctx.fillStyle = th.tree; ball(-0.6 * s, -0.6, 0.94);
    ctx.fillStyle = light;
    ctx.beginPath(); ctx.arc(x + sway - 2.6 * s, y - 19 * s, 3.4 * s, 0, TAU); ctx.moveTo(x - 6 * s + sway * 0.7 + 2.2 * s, y - 13.5 * s); ctx.arc(x - 6 * s + sway * 0.7, y - 13.5 * s, 2.2 * s, 0, TAU); ctx.fill();
  }
}

function farMountains(off, base, th, f = 0){
  // v63 (vitesse) : la chaîne entière (sommets et neige) est une bande gardée en image (drawBand), comme les collines
  const col = 'rgba(150,196,214,0.55)', snow = 'rgba(255,255,255,0.6)';
  const step = 170;
  drawBand('mountains', f, off, base, -94, 10, (g, wx0, wx1) => {
    const first = Math.floor((wx0 - 120) / step) - 1, last = Math.ceil((wx1 + 120) / step) + 1;
    g.fillStyle = col; g.beginPath(); g.moveTo(wx0 - 80, 14);
    const peaks = [];
    for(let k = first; k <= last; k++){
      const x = k * step + hash(k * 23) * 50, h = 44 + hash(k * 29) * 46;
      g.lineTo(x - 70, 8); g.lineTo(x, -h); g.lineTo(x + 70, 8);
      peaks.push([x, -h]);
    }
    g.lineTo(wx1 + 200, 14); g.closePath(); g.fill();
    g.fillStyle = snow; g.beginPath();
    for(const [x, y] of peaks){ g.moveTo(x, y); g.lineTo(x - 14, y + 14); g.lineTo(x - 5, y + 11); g.lineTo(x + 2, y + 16); g.lineTo(x + 14, y + 14); g.closePath(); }
    g.fill();
  }, col);
}
function bgHills(cx, by, th){
  const sx = 520 - cx * 0.02, sy = 66 + by * 0.25;
  // le halo du soleil : l'image du dégradé (glowSprite), pas un dégradé recréé à chaque image
  const ga = ctx.globalAlpha; ctx.globalAlpha = ga * 0.95;
  ctx.drawImage(glowSprite('255,250,215', true), sx - 95, sy - 95, 190, 190);
  ctx.globalAlpha = ga;
  ctx.fillStyle = '#fff6c9'; ctx.beginPath(); ctx.arc(sx, sy, 24, 0, TAU); ctx.fill();
  const span = W + 240;
  for(let i = 0; i < 6; i++){
    const f = 0.08 + hash(i * 17 + 3) * 0.12;
    const x = (((hash(i * 7 + 1) * span - cx * f + frame * (0.06 + f * 0.25)) % span) + span) % span - 120;
    const y = 34 + hash(i * 13 + 5) * 90 + by * 0.2;
    cloud(x, y, 0.65 + hash(i * 19) * 0.55, th);
  }
  // v63 : un plan de plus, des montagnes bleutées très loin (profondeur)
  farMountains(cx * 0.08, 214 + by, th, 0.08);
  hillsLayer(cx * 0.18, 236 + by, 26, 0.011, 0.027, th.far, false, th, 0.18);
  hillsLayer(cx * 0.38, 278 + by, 18, 0.017, 0.041, th.mid, true, th, 0.38);
}

// v0.10 (perf) : les 95 étoiles rondes du fond dans une seule petite image (une case par étoile, à la résolution de
// l'écran) : 95 copies de la même image partent d'un coup au GPU, au lieu de 95 cercles remplis
let STAR_DOTS = null;
toilesGardees(() => { STAR_DOTS = null; });
function starDots(){
  const k = bandScale();
  if(STAR_DOTS && STAR_DOTS.k === k) return STAR_DOTS;
  const n = Math.ceil(3.6 * k) + 2, c = document.createElement('canvas'); c.width = n * 95; c.height = n;
  const g = toileCtx(c); g.fillStyle = 'rgb(255,246,220)';
  for(let i = 0; i < 95; i++){ g.beginPath(); g.arc((i + 0.5) * n, n / 2, (0.5 + hash(i * 3 + 9) * 1.2) * k, 0, TAU); g.fill(); }
  return STAR_DOTS = {c, k, n};
}
// bonus world: a starry night above the clouds, with floating islands, a big moon and aurora ribbons
function bgNight(cx, cy, by, th){
  // aurora ribbons, very soft
  for(let k = 0; k < 2; k++){
    const base = 82 + k * 46 + by * 0.12, amp = 16 + k * 6;
    const col = k ? '186,140,255' : '120,255,214';
    const yAt = x => base + Math.sin(x * 0.0075 + frame * 0.004 + k * 2.1 + cx * 0.0004) * amp + Math.sin(x * 0.019 - frame * 0.006 + k) * 6;
    const g = ctx.createLinearGradient(0, base - amp - 28, 0, base + amp + 28);
    g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(0.5, `rgba(${col},${0.13 + 0.04 * Math.sin(frame * 0.01 + k)})`); g.addColorStop(1, `rgba(${col},0)`);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(-10, yAt(-10) - 26);
    for(let x = -10; x <= W + 10; x += 16) ctx.lineTo(x, yAt(x) - 26);
    for(let x = W + 10; x >= -10; x -= 16) ctx.lineTo(x, yAt(x) + 26);
    ctx.closePath(); ctx.fill();
  }
  // stars at three depths, twinkling
  const ga = ctx.globalAlpha, dots = starDots();
  ctx.fillStyle = 'rgb(255,246,220)';
  for(let i = 0; i < 95; i++){
    const z = 0.015 + hash(i * 7 + 1) * 0.05;
    const x = ((hash(i * 13 + 5) * (W + 40) - cx * z) % (W + 40) + W + 40) % (W + 40) - 20;
    const y = ((hash(i * 17 + 3) * (H + 40) - cy * z) % (H + 40) + H + 40) % (H + 40) - 20;
    const tw = 0.55 + 0.45 * Math.sin(frame * (0.02 + hash(i * 5) * 0.05) + i * 1.7);
    const r = 0.5 + hash(i * 3 + 9) * 1.2;
    ctx.globalAlpha = ga * (0.3 + 0.7 * hash(i * 29)) * tw;
    ctx.drawImage(dots.c, i * dots.n, 0, dots.n, dots.n, x - dots.n / 2 / dots.k, y - dots.n / 2 / dots.k, dots.n / dots.k, dots.n / dots.k);
    if(r > 1.45 && tw > 0.82){ ctx.globalAlpha = ga * (tw - 0.82) * 3; star(x, y, r * 3.4, 0); }
  }
  ctx.globalAlpha = ga;
  // a shooting star now and then
  const st = frame % 420;
  if(st < 46 && !REDUCED){
    const k = st / 46, sx = 560 - k * 360 + hash(Math.floor(frame / 420)) * 60, sy = 30 + k * 90;
    const g = ctx.createLinearGradient(sx, sy, sx + 60, sy - 15);
    g.addColorStop(0, `rgba(255,248,226,${0.9 * (1 - k)})`); g.addColorStop(1, 'rgba(255,248,226,0)');
    ctx.strokeStyle = g; ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + 60, sy - 15); ctx.stroke();
  }
  // the moon
  const mx = 500 - cx * 0.015, my = 72 + by * 0.18;
  softGlow(mx, my, 90, 90, '255,236,190', 0.22);
  ctx.fillStyle = '#fff3d2'; ctx.beginPath(); ctx.arc(mx, my, 24, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(214,196,160,0.45)';
  for(const [dx, dy, r] of [[-8, -5, 5], [6, 7, 4], [9, -9, 2.6], [-3, 11, 2.2]]){ ctx.beginPath(); ctx.arc(mx + dx, my + dy, r, 0, TAU); ctx.fill(); }
  // far floating islands
  const island = (x, y, s, col, lamp) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(x - 46 * s, y);
    ctx.quadraticCurveTo(x - 30 * s, y - 9 * s, x, y - 10 * s);
    ctx.quadraticCurveTo(x + 32 * s, y - 9 * s, x + 46 * s, y);
    ctx.quadraticCurveTo(x + 22 * s, y + 18 * s, x + 6 * s, y + 46 * s);
    ctx.quadraticCurveTo(x - 4 * s, y + 24 * s, x - 18 * s, y + 20 * s);
    ctx.quadraticCurveTo(x - 34 * s, y + 12 * s, x - 46 * s, y);
    ctx.fill();
    // little pines and a house
    for(const px of [-30, -22, 24]){ ctx.beginPath(); ctx.moveTo(x + px * s, y - 22 * s); ctx.lineTo(x + (px + 5) * s, y - 8 * s); ctx.lineTo(x + (px - 5) * s, y - 8 * s); ctx.fill(); }
    ctx.fillRect(x - 6 * s, y - 20 * s, 14 * s, 11 * s);
    ctx.beginPath(); ctx.moveTo(x - 9 * s, y - 20 * s); ctx.lineTo(x + 1 * s, y - 28 * s); ctx.lineTo(x + 11 * s, y - 20 * s); ctx.fill();
    if(lamp){
      softGlow(x + 1 * s, y - 15 * s, 14 * s, 14 * s, '255,214,120', 0.5);
      ctx.fillStyle = '#ffd98a'; ctx.fillRect(x - 1 * s, y - 17 * s, 4 * s, 4 * s);
    }
  };
  const off = cx * 0.1, step = 300, first = Math.floor(off / step) - 1;
  for(let k = first; k < first + W / step + 3; k++){
    const x = k * step - off + hash(k * 7 + 3) * 120, y = 196 + hash(k * 11 + 1) * 60 + by * 0.45 + Math.sin(frame * 0.012 + k) * 3;
    island(x, y, 0.75 + hash(k * 3) * 0.35, th.far, hash(k * 5) < 0.6);
  }
  const off2 = cx * 0.24, step2 = 420, first2 = Math.floor(off2 / step2) - 1;
  for(let k = first2; k < first2 + W / step2 + 3; k++){
    const x = k * step2 - off2 + hash(k * 13 + 7) * 160, y = 300 + hash(k * 17 + 2) * 40 + by * 0.8 + Math.sin(frame * 0.01 + k * 2) * 4;
    island(x, y, 1.25 + hash(k * 9) * 0.4, th.mid, hash(k * 19) < 0.5);
  }
  // a sea of clouds far below
  const cyb = H - 26 + by;
  const cg = ctx.createLinearGradient(0, cyb - 30, 0, cyb + 40);
  cg.addColorStop(0, 'rgba(160,140,220,0)'); cg.addColorStop(1, 'rgba(160,140,220,0.35)');
  ctx.fillStyle = cg; ctx.fillRect(0, cyb - 30, W, 400);
}

function drawNightCard(w, h){
  for(let i = 0; i < 22; i++){
    const x = hash(i * 13 + 4) * w, y = hash(i * 7 + 2) * h * 0.8, tw = 0.5 + 0.5 * Math.sin(frame * 0.05 + i);
    ctx.fillStyle = `rgba(255,246,220,${0.4 + 0.5 * tw})`;
    ctx.beginPath(); ctx.arc(x, y, 0.6 + hash(i) * 0.9, 0, TAU); ctx.fill();
  }
  softGlow(w * 0.74, 22, 30, 30, '255,236,190', 0.3);
  ctx.fillStyle = '#fff3d2'; ctx.beginPath(); ctx.arc(w * 0.74, 22, 10, 0, TAU); ctx.fill();
  ctx.fillStyle = '#241f58';
  ctx.beginPath(); ctx.moveTo(14, h - 20); ctx.quadraticCurveTo(40, h - 30, 70, h - 22); ctx.quadraticCurveTo(54, h - 4, 44, h + 6); ctx.quadraticCurveTo(30, h - 8, 14, h - 20); ctx.fill();
  softGlow(w * 0.5, h - 40, 30, 30, '255,214,120', 0.55 + 0.15 * Math.sin(frame * 0.06));
  ctx.save(); ctx.translate(w * 0.5, h - 40 + Math.sin(frame * 0.05) * 2);
  drawFicelle(0, 0, 40, -0.25, false, 7, true);
  ctx.restore();
}

// v64 : rochers du fond de la grotte au bout ARRONDI (round) : avant, leurs pointes ressemblaient à des piques
// v63 (vitesse) : la rangée est une bande gardée en image (drawBand) ; f = sa parallaxe (off = cx * f)
function spikesRow(off, baseY, col, step, maxH, dir, seed, round, f = 0){
  const sgn = dir === 'down' ? 1 : -1, reach = 15 + maxH * 1.1 + 2;
  drawBand(`spikes|${col}|${step}|${maxH}|${dir}|${seed}|${!!round}`, f, off, baseY, sgn > 0 ? -3 : -reach, sgn > 0 ? reach : 3, (g, wx0, wx1) => {
    g.fillStyle = col;
    g.beginPath();
    for(let k = Math.floor(wx0 / step) - 2; k * step < wx1 + step; k++){
      const x = k * step, h = 15 + hash(k * 13 + seed) * maxH, w = step * (0.55 + hash(k * 7 + seed) * 0.5);
      g.moveTo(x, -2 * sgn);
      if(round){
        g.quadraticCurveTo(x + w * 0.2, h * 0.75 * sgn, x + w * 0.36, h * 0.9 * sgn);
        g.quadraticCurveTo(x + w / 2, h * 1.08 * sgn, x + w * 0.64, h * 0.9 * sgn);
        g.quadraticCurveTo(x + w * 0.8, h * 0.75 * sgn, x + w, -2 * sgn);
      } else {
        g.quadraticCurveTo(x + w * 0.35, h * 0.5 * sgn, x + w / 2, h * sgn);
        g.quadraticCurveTo(x + w * 0.65, h * 0.5 * sgn, x + w, -2 * sgn);
      }
    }
    g.fill();
  }, null);
}

function crystalCluster(x, y, s, col, alpha){
  const pulse = 0.5 + 0.5 * Math.sin(frame * 0.04 + x * 0.01);
  // v63 (vitesse) : le halo est l'image du dégradé (glowSprite), plus un dégradé recréé par cristal et par image
  const ga = ctx.globalAlpha; ctx.globalAlpha = ga * 0.38 * alpha * (0.6 + 0.4 * pulse);
  ctx.drawImage(glowSprite(col, true), x - 42 * s, y - 56 * s, 84 * s, 84 * s);
  ctx.globalAlpha = ga;
  // v0.10.01 : des cristaux pleins, taillés à facettes (avant : trois formes transparentes dont on voyait les bords se croiser).
  // Ceux de derrière d'abord ; face éclairée à gauche, arête, face à l'ombre, pointe claire
  const gris = shade(col, -0.5), clair = mixHex(col, '#ffffff', 0.55), mi = mixHex(col, gris, 0.25), fonce = mixHex(col, gris, 0.72);
  ctx.save(); ctx.globalAlpha = ga * alpha; ctx.translate(x, y); ctx.scale(s, s); ctx.lineJoin = 'round';
  for(const [dx, h, w, rot] of [[-5, 25, 4.2, -0.34], [6, 22, 4, 0.42], [-9, 14, 3.6, -0.72], [0, 34, 6, 0.03], [10, 12, 3.4, 0.75], [3.5, 15, 4, 0.2]]){
    const e = -h * 0.74, a = -w * 0.22;   // e : hauteur de l'épaule ; a : place de l'arête
    const face = (c, ...pts) => { ctx.fillStyle = c; ctx.beginPath(); pts.forEach(([u, v], k) => k ? ctx.lineTo(u, v) : ctx.moveTo(u, v)); ctx.closePath(); ctx.fill(); };
    ctx.save(); ctx.translate(dx, 0); ctx.rotate(rot);
    ctx.beginPath(); ctx.moveTo(-w * 0.72, 1); ctx.lineTo(-w, e); ctx.lineTo(a, -h); ctx.lineTo(w, e + h * 0.07); ctx.lineTo(w * 0.72, 1); ctx.closePath(); ctx.strokeStyle = gris; ctx.lineWidth = 1.5; ctx.stroke();
    face(col, [-w * 0.72, 1], [-w, e], [a, e + h * 0.12], [a, 1]);
    face(fonce, [a, 1], [a, e + h * 0.12], [w, e + h * 0.07], [w * 0.72, 1]);
    face(clair, [-w, e], [a, -h], [a, e + h * 0.12]);
    face(mi, [a, -h], [w, e + h * 0.07], [a, e + h * 0.12]);
    face(rgba('#ffffff', 0.5), [-w * 0.72, e * 0.86], [-w * 0.5, e * 0.88], [-w * 0.42, e * 0.3], [-w * 0.56, e * 0.28]);   // le reflet le long de la face
    ctx.restore();
  }
  ctx.restore();
}

function bgCave(cx, by, th){
  for(let i = 0; i < 3; i++){
    const x = ((hash(i * 5 + 2) * 900 - cx * 0.15) % 900 + 900) % 900 - 130;
    const gr = ctx.createLinearGradient(x, 0, x + 90, H);
    gr.addColorStop(0, 'rgba(127,246,230,0.10)'); gr.addColorStop(1, 'rgba(127,246,230,0)');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 50, 0); ctx.lineTo(x + 160, H); ctx.lineTo(x + 70, H); ctx.closePath(); ctx.fill();
  }
  // v64 : « des pics dans le vide » : les cônes du fond et les cristaux pâles flottaient juste au-dessus des piques
  // de la salle et passaient pour des pièges. Le sol du fond est maintenant fait de rochers bas, arrondis et sombres,
  // posés tout en bas de l'écran, et les cristaux pâles du fond sont retirés.
  spikesRow(cx * 0.2, 0, th.far, 46, 70, 'down', 3, true, 0.2);
  spikesRow(cx * 0.2, H + by + 22, shade(th.far, -0.25), 54, 26, 'up', 5, true, 0.2);
  // un voile sombre entre le fond et la salle (profondeur)
  const fog = ctx.createLinearGradient(0, H * 0.45, 0, H);
  fog.addColorStop(0, 'rgba(8,24,32,0)'); fog.addColorStop(1, 'rgba(8,24,32,0.35)');
  ctx.fillStyle = fog; ctx.fillRect(0, H * 0.45, W, H * 0.55);
  spikesRow(cx * 0.45, 0, th.mid, 64, 46, 'down', 9, true, 0.45);
}

// v0.10 (perf) : la rangée de tours est une bande gardée en image (drawBand), comme les collines
function towersLayer(off, base, col, scale, seed, windows, f){
  const bot = H + 12 - base;
  if(bot > 90){ towersPaint(off, -20, W + 20, base, col, scale, seed, windows); return; }
  drawBand(`tours|${col}|${seed}`, f, off, base, -(198 * scale + 4), 90, (g, wx0, wx1) => {
    const keep = ctx; ctx = g; try{ towersPaint(0, wx0, wx1, 0, col, scale, seed, windows); } finally { ctx = keep; }
  }, null);
}
function towersPaint(off, wx0, wx1, base, col, scale, seed, windows){
  const step = 110 * scale;
  for(let k = Math.floor((wx0 + off) / step) - 2; k * step - off < wx1 + step; k++){
    const x = k * step - off + hash(k * 7 + seed) * 30, w = (24 + hash(k * 3 + seed) * 26) * scale, h = (60 + hash(k * 11 + seed) * 110) * scale;
    ctx.fillStyle = col;
    ctx.fillRect(x, base - h, w, h + 400);
    if(hash(k * 5 + seed) < 0.5){ for(let i = 0; i < 3; i++) ctx.fillRect(x + i * w * 0.4, base - h - 6 * scale, w * 0.22, 6 * scale + 1); }
    else { ctx.beginPath(); ctx.moveTo(x - 4 * scale, base - h); ctx.lineTo(x + w / 2, base - h - 26 * scale); ctx.lineTo(x + w + 4 * scale, base - h); ctx.closePath(); ctx.fill(); }
    if(windows){
      ctx.fillStyle = '#ffd98a';
      for(let i = 0; i < 2; i++) if(hash(k * 13 + i + seed) < 0.6) rr(x + w * 0.4, base - h + 14 * scale + i * 22 * scale, 4 * scale, 7 * scale, 2 * scale), ctx.fill();
    }
  }
}

let TOWER_HALO = null;
function bgTower(cx, by, th){
  const sx = 430 - cx * 0.03, sy = 214 + by * 0.4;
  if(!TOWER_HALO){ TOWER_HALO = ctx.createRadialGradient(0, 0, 20, 0, 0, 150); TOWER_HALO.addColorStop(0, 'rgba(255,236,190,0.75)'); TOWER_HALO.addColorStop(1, 'rgba(255,236,190,0)'); }
  ctx.translate(sx, sy); ctx.fillStyle = TOWER_HALO; ctx.fillRect(-150, -150, 300, 300); ctx.translate(-sx, -sy);
  ctx.fillStyle = '#fff1c6'; ctx.beginPath(); ctx.arc(sx, sy, 46, 0, TAU); ctx.fill();
  ctx.fillStyle = th.sky[2];
  for(let i = 0; i < 4; i++) ctx.fillRect(sx - 50, sy + 10 + i * 8, 100, 2 + i * 0.8);
  const span = W + 300;
  for(let i = 0; i < 5; i++){
    const f = 0.06 + hash(i * 23) * 0.1;
    const x = (((hash(i * 3 + 8) * span - cx * f + frame * 0.05) % span) + span) % span - 150;
    const y = 40 + hash(i * 29) * 110 + by * 0.2, s = 0.7 + hash(i * 31) * 0.6;
    ctx.fillStyle = rgba(th.cloud, 0.85); rr(x, y, 130 * s, 9 * s, 4.5 * s); ctx.fill();
    rr(x + 24 * s, y - 6 * s, 60 * s, 9 * s, 4.5 * s); ctx.fill();
  }
  towersLayer(cx * 0.15, H - 64 + by, th.far, 0.55, 3, false, 0.15);
  towersLayer(cx * 0.3, H - 22 + by, th.mid, 0.8, 7, true, 0.3);
  for(let i = 0; i < 3; i++){
    const x = ((hash(i * 3) * W * 1.5 + frame * 0.35 * (1 + i * 0.2) - cx * 0.25) % (W + 100) + W + 100) % (W + 100) - 50;
    const y = 72 + hash(i * 11) * 60 + Math.sin(frame * 0.03 + i) * 6;
    const f = Math.sin(frame * 0.25 + i * 2) * 3;
    ctx.strokeStyle = rgba(th.near, 0.85); ctx.lineWidth = 1.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - 6, y - f); ctx.quadraticCurveTo(x - 3, y - 2, x, y); ctx.quadraticCurveTo(x + 3, y - 2, x + 6, y - f); ctx.stroke();
  }
}

function bgFortress(cx, cy, by, th, ascent){
  if(!ascent){
    const off = cx * 0.12, step = 300, first = Math.floor(off / step) - 1;
    for(let k = first; k < first + W / step + 3; k++){
      const x = k * step - off + hash(k * 3) * 80, base = H - 40 + by, h = 120 + hash(k * 7) * 70, w = 180 + hash(k * 11) * 80;
      ctx.fillStyle = th.far;
      ctx.beginPath(); ctx.moveTo(x - w / 2, base + 400); ctx.lineTo(x - w / 2, base); ctx.lineTo(x - 18, base - h); ctx.lineTo(x + 18, base - h); ctx.lineTo(x + w / 2, base); ctx.lineTo(x + w / 2, base + 400); ctx.closePath(); ctx.fill();
      const pulse = 0.6 + 0.4 * Math.sin(frame * 0.05 + k);
      // smoke drifts up behind the soft glow of the crater
      for(let i = 0; i < 4; i++){
        const tt = ((frame * 0.004 + i * 0.25 + hash(k)) % 1);
        ctx.fillStyle = `rgba(60,30,40,${0.22 * Math.sin(tt * Math.PI)})`;
        ctx.beginPath(); ctx.arc(x + Math.sin(tt * 6 + k) * 10 + tt * 30, base - h - 10 - tt * 90, 8 + tt * 18, 0, TAU); ctx.fill();
      }
      softGlow(x, base - h, 48, 48, '255,140,60', 0.5 * pulse);
      ctx.strokeStyle = `rgba(255,120,40,${0.5 * pulse})`; ctx.lineWidth = 2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x - 6, base - h + 2); ctx.quadraticCurveTo(x - 14, base - h + 40, x - 24, base - h + 80); ctx.stroke();
    }
    const off2 = cx * 0.35, step2 = 34, first2 = Math.floor(off2 / step2) - 1;
    // v0.10 (perf) : le rempart (mur, pierres, ombre, créneaux) est une bande gardée en image : il ne fait que glisser.
    // Avant, des dizaines de rectangles et un quadrillage de 200 traits à chaque image. Seules les fenêtres scintillent.
    drawBand('rempart|' + th.mid, 0.35, off2, 238 + by, -15, 134, (g, wx0, wx1) => {
      g.fillStyle = th.mid; g.fillRect(wx0, -2, wx1 - wx0, 140);
      g.strokeStyle = 'rgba(0,0,0,0.28)'; g.lineWidth = 1; g.beginPath();
      for(let r = 0, yy = 12; yy < 150; r++, yy += 14){
        g.moveTo(wx0, yy + 0.5); g.lineTo(wx1, yy + 0.5);
        for(let x = Math.floor(wx0 / 28) * 28 - (r % 2) * 14; x < wx1; x += 28){ g.moveTo(x + 0.5, yy - 14); g.lineTo(x + 0.5, yy); }
      }
      g.stroke();
      const sh = g.createLinearGradient(0, 0, 0, 30);
      sh.addColorStop(0, 'rgba(0,0,0,0.3)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = sh; g.fillRect(wx0, 0, wx1 - wx0, 30);
      for(let k = Math.floor(wx0 / step2) - 1; k * step2 < wx1; k++){
        g.fillStyle = th.mid; g.fillRect(k * step2, -14, 20, 14);
        g.fillStyle = 'rgba(255,140,80,0.12)'; g.fillRect(k * step2, -14, 20, 1.5);
      }
    }, th.mid);
    for(let k = first2; k < first2 + W / step2 + 3; k++)
      if(hash(k * 17) < 0.25){ ctx.fillStyle = `rgba(255,170,80,${0.6 + 0.3 * Math.sin(frame * 0.08 + k)})`; rr(k * step2 - off2 + 6, 254 + by, 7, 11, 3); ctx.fill(); }
  } else {
    const off = ((-cy * 0.4) % 30 + 30) % 30;
    for(const px of [30, 160, 452, 584]){
      const g = ctx.createLinearGradient(px, 0, px + 28, 0);
      g.addColorStop(0, th.near); g.addColorStop(0.5, th.mid); g.addColorStop(1, th.near);
      ctx.fillStyle = g; ctx.fillRect(px, 0, 28, H);
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      for(let y = off - 30; y < H; y += 30) ctx.fillRect(px, y, 28, 3);
    }
  }
  const lvl = room.lava ? clamp(lavaY - cy, 0, H) : H;
  const gl = ctx.createLinearGradient(0, lvl - 180, 0, lvl);
  gl.addColorStop(0, 'rgba(255,106,42,0)'); gl.addColorStop(1, 'rgba(255,106,42,0.3)');
  ctx.fillStyle = gl; ctx.fillRect(0, lvl - 180, W, 180);
}

// un point brillant et son petit halo (grotte, nuit), gardés en une image : un drawImage au lieu de deux tracés chacun
const LUEURS = new Map();
toilesGardees(() => LUEURS.clear());
function lueurVolante(x, y, s, a, halo, coeur){
  if(a <= 0.01) return;
  let c = LUEURS.get(halo);
  if(!c){
    c = document.createElement('canvas'); c.width = c.height = 40;
    const g = toileCtx(c), gr = g.createRadialGradient(20, 20, 0, 20, 20, 20);
    gr.addColorStop(0, `rgba(${coeur},1)`); gr.addColorStop(0.2, `rgba(${coeur},1)`); gr.addColorStop(0.28, `rgba(${halo},0.4)`); gr.addColorStop(1, `rgba(${halo},0)`);
    g.fillStyle = gr; g.fillRect(0, 0, 40, 40);
    LUEURS.set(halo, c);
  }
  const r = 5 * s;
  ctx.globalAlpha = Math.min(1, a); ctx.drawImage(c, x - r, y - r, r * 2, r * 2); ctx.globalAlpha = 1;
}
const AMB_LITE = [];
function drawAmbient(cx, cy){
  if(LITE && !CANVAS_UI && ambient !== AMB_LITE){   // effets légers : une poussière, une goutte ou une feuille sur deux
    const tout = ambient; AMB_LITE.length = 0; for(let i = 0; i < tout.length; i += 2) AMB_LITE.push(tout[i]);
    ambient = AMB_LITE; try{ drawAmbient(cx, cy); } finally { ambient = tout; }
    return;
  }
  const deco = decoOf();
  if(S2_BG[deco]){ s2Ambient(deco, cx, cy); return; }   // v0.10 : 08d_decors_s2.js
  for(const p of ambient){
    const x = ((p.x - cx * 0.15 * p.z) % W + W) % W, y = ((p.y - cy * 0.15 * p.z) % H + H) % H;
    if(deco === 'hills'){
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(p.ph) * 1.2);
      ctx.fillStyle = 'rgba(146,214,104,0.85)';
      ctx.beginPath(); ctx.ellipse(0, 0, 2.6 * p.s, 1.3 * p.s, 0, 0, TAU); ctx.fill();
      ctx.restore();
    } else if(deco === 'cave'){
      lueurVolante(x, y, p.s, 0.4 + 0.4 * Math.sin(p.ph * 2), '160,255,240', '200,255,248');
    } else if(deco === 'night'){
      lueurVolante(x, y, p.s, 0.45 + 0.45 * Math.sin(p.ph * 1.7), '255,214,120', '255,236,170');
    } else if(deco === 'fortress' || deco === 'ascent'){
      ctx.fillStyle = `rgba(255,${150 + (p.s * 60 | 0)},70,${0.5 + 0.4 * Math.sin(p.ph * 3)})`;
      ctx.fillRect(x, y, 1.6 * p.s, 1.6 * p.s);
    } else if(deco === 'sky'){
      ctx.save(); ctx.translate(x, y); ctx.rotate(p.ph);
      ctx.fillStyle = 'rgba(255,160,220,0.8)'; ctx.beginPath(); ctx.ellipse(0, 0, 2.6 * p.s, 1.4 * p.s, 0, 0, TAU); ctx.fill();
      ctx.restore();
    } else if(deco === 'canyon'){
      ctx.fillStyle = `rgba(255,220,170,${0.35 + 0.3 * Math.sin(p.ph * 2)})`; ctx.beginPath(); ctx.arc(x, y, 1.3 * p.s, 0, TAU); ctx.fill();
    } else if(deco === 'ice'){
      ctx.fillStyle = `rgba(255,255,255,${0.55 + 0.35 * p.z})`; ctx.beginPath(); ctx.arc(x, y, (0.9 + p.z * 1.2) * p.s, 0, TAU); ctx.fill();
    } else if(deco === 'nest'){
      ctx.strokeStyle = `rgba(190,200,255,${0.18 + 0.2 * p.z})`; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 9 * p.z + 4); ctx.stroke();
    }
  }
}

const VIG_SPR = new Map();
toilesGardees(() => VIG_SPR.clear());
function vignetteSprite(r0, r1, col){
  const key = r0 + '|' + r1 + '|' + col;
  let c = VIG_SPR.get(key);
  if(c) return c;
  const n = 512, m = n / 2, k = m / r1;
  c = document.createElement('canvas'); c.width = c.height = n;
  const g = toileCtx(c), gr = g.createRadialGradient(m, m, r0 * k, m, m, m);
  gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, col);
  g.fillStyle = gr; g.fillRect(0, 0, n, n);
  VIG_SPR.set(key, c);
  return c;
}
// drawLighting (l'éclairage) : 08e_lumiere.js

// =====================================================================
//  DRAW: LEVEL PIECES
// =====================================================================
function drawRail(p){
  const th = theme();
  ctx.fillStyle = th.dark ? 'rgba(255,255,255,0.18)' : rgba(th.line, 0.22);
  if(p.move.axis === 'x'){
    const y = p.y + p.h / 2;
    for(let x = p.move.min + p.w / 2; x <= p.move.max + p.w / 2; x += 9){ ctx.beginPath(); ctx.arc(x, y, 1.3, 0, TAU); ctx.fill(); }
  } else {
    const x = p.x + p.w / 2;
    for(let y = p.move.min + p.h / 2; y <= p.move.max + p.h / 2; y += 9){ ctx.beginPath(); ctx.arc(x, y, 1.3, 0, TAU); ctx.fill(); }
  }
}

// v63 : les décorations posées sur une plateforme (herbe, cristaux, lierre) laissent la place aux objets du niveau :
// piques, lave, pièces, panneaux, drapeaux, porte, ressorts, pouvoirs, ennemis au départ, personnages, murs posés dessus.
// Zones interdites en x (monde), calculées une fois par plateforme (et refaites si des piques apparaissent).
function decoSpans(p, under){
  const k = room && (spikes.length + '|' + (room.boss ? (boss && boss.phase) : 0) + '|' + (under ? 1 : 0));
  const memo = under ? '_decoU' : '_decoT';
  if(p[memo] && p[memo].room === room && p[memo].k === k) return p[memo].list;
  // la face décorée : le dessus (le dessous pour un pilier qui pend, ou pour le lierre)
  const down = !!(p.solid && p.hang) !== !!under, face = down ? p.y + p.h : p.y;
  const y0 = down ? face - 3 : face - 46, y1 = down ? face + 46 : face + 3;
  const list = [], pad = 5;
  const add = (ax, ay, aw, ah) => { if(ax + aw > p.x - 12 && ax < p.x + p.w + 12 && ay + ah > y0 && ay < y1) list.push([ax - pad, ax + aw + pad]); };
  for(const s of spikes){
    if(s.side) add(s.side === 'left' ? s.x - 12 : s.x, s.y, 12, s.h);
    else if(s.lava) add(s.x, s.y - 4, s.w, (s.h || 20) + 4);
    else add(s.x, s.down ? s.y - 9 : s.y - 12, s.w, 21);
  }
  for(const c of coins) add(c.x - 8, c.y - 10, 16, 20);
  for(const sg of signs) add(sg.x - 2, sg.ceil ? sg.y : sg.y - 32, 24, 32);
  for(const c of checkpoints) add(c.x - 6, c.ceil ? c.y : c.y - 40, 30, 40);
  if(door) add(door.x - 6, door.y - 6, (door.w || 26) + 12, (door.h || 40) + 6);
  for(const s of springs) add(s.x - 3, s.base - 16, s.w + 6, 16);
  for(const q of powerUps) add(q.x - 6, q.y - 6, 32, 32);
  for(const n of npcs) add(n.x - 18, n.y - 40, 36, 40);
  for(const t of turrets) add(t.x - 2, t.y - 2, (t.w || 24) + 4, (t.h || 24) + 4);
  for(const e of enemies){ const q = platforms[e.on]; if(q === p) add(p.x + (e.from || 0), down ? face : face - 18, 24, 18); }
  if(key) add(key.x, key.y - 8, key.w, key.h + 16);
  // un mur ou une autre plateforme posée sur cette face
  for(const q of platforms) if(q !== p && !q.move && !q.fall) add(q.x, q.y, q.w, q.h);
  p[memo] = {room, k, list};
  return list;
}
// x0..x1 en coordonnées de dessin (x = position dessinée de la plateforme)
function decoFree(p, x, x0, x1, under){
  const d = p.x - x;
  for(const [a, b] of decoSpans(p, under)) if(x1 + d > a && x0 + d < b) return false;
  return true;
}

// v0.10 (perf) : les emplacements retenus (hasard + place libre, voir decoFree) sont calculés une fois, pas à chaque image.
// La liste de decoSpans est refaite quand la salle change : sert de témoin. ok(i) → vrai si l'emplacement i est décoré.
function decoPick(p, memo, under, n, ok){
  const spans = decoSpans(p, under), m = p[memo];
  if(m && m.spans === spans && m.n === n) return m.list;
  const list = []; for(let i = 0; i < n; i++) if(ok(i)) list.push(i);
  p[memo] = {spans, n, list};
  return list;
}
// effets légers : l'herbe d'une plateforme en huit images (une par moment du balancement), posées au pixel près ; elle ne se
// couche plus au passage de XELIAX. Sans carte graphique, tracer 50 touffes coûtait plus cher que tout le reste du bloc
const HERBE_T = 126 / 8;
toilesGardees(() => { for(const p of platforms) p._herbe = null; });
function herbeLegere(p, x, y, w, th){
  const m = ctx.getTransform(), S = m.a;
  if(m.b || m.c || m.a !== m.d || Math.abs(S - SCALE) > 1e-6 || w * S > 4000) return false;
  let c = p._herbe;
  if(!c || c.S !== S || c.w !== w) c = p._herbe = {S, w, im:[]};
  const j = REDUCED ? 0 : Math.floor(frame / HERBE_T) % 8;
  let im = c.im[j];
  if(!im){
    im = c.im[j] = document.createElement('canvas'); im.width = Math.ceil((w + 8) * S); im.height = Math.ceil(16 * S);
    const prev = ctx; ctx = toileCtx(im); ctx.setTransform(S, 0, 0, S, (4 - x) * S, (14 - y) * S);
    try{ grassTufts(p, x, y, w, th, j * HERBE_T); } finally { ctx = prev; }
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(im, Math.round(m.e + (x - 4) * S), Math.round(m.f + (y - 14) * S)); ctx.setTransform(m);
  return true;
}
// t : seulement pour herbeLegere, le moment du balancement à peindre (toute la plateforme)
function grassTufts(p, x, y, w, th, t){
  const cuit = t !== undefined;
  if(!cuit && LITE && !CANVAS_UI && herbeLegere(p, x, y, w, th)) return;
  ctx.strokeStyle = th.topDark; ctx.lineWidth = 1.2; ctx.lineCap = 'round';
  const list = decoPick(p, '_tufts', false, w / 10, i => {
    const r = hash(p.seed + i * 7), bx = x + 5 + i * 10 + r * 4;
    return r <= 0.55 && bx - 4 >= x + 2 && bx + 5 <= x + w - 2 && decoFree(p, x, bx - 4, bx + 4);   // never past the edge of the ledge
  });
  const sway = i => Math.sin((cuit ? t : frame) * 0.05 + (p.x + i * 10) * 0.05) * 1.2, vis = bx => cuit || bx > viewX - 25 && bx < viewX + W + 25;
  // v0.10 (perf) : toutes les touffes à l'écran en un seul tracé
  ctx.beginPath();
  for(const i of list){
    const bx = x + 5 + i * 10 + hash(p.seed + i * 7) * 4, sw = sway(i) + (cuit ? 0 : herbePenche(bx, y));   // couchée au passage de XELIAX (08c)
    if(!vis(bx)) continue;
    ctx.moveTo(bx - 2, y - 1); ctx.quadraticCurveTo(bx - 2.5, y - 4, bx - 3.5 + sw, y - 6);
    ctx.moveTo(bx, y - 1); ctx.quadraticCurveTo(bx, y - 5, bx + sw, y - 8);
    ctx.moveTo(bx + 2, y - 1); ctx.quadraticCurveTo(bx + 2.5, y - 4, bx + 3.5 + sw, y - 6);
  }
  ctx.stroke();
  for(const i of list){
    const r = hash(p.seed + i * 7), bx = x + 5 + i * 10 + r * 4;
    if(r >= 0.1 || !vis(bx)) continue;
    const sw = sway(i) + (cuit ? 0 : herbePenche(bx, y));
    ctx.fillStyle = r < 0.05 ? '#ffffff' : '#ff9ad0';
    ctx.beginPath(); ctx.arc(bx + sw, y - 9, 2, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffd54a'; ctx.beginPath(); ctx.arc(bx + sw, y - 9, 0.8, 0, TAU); ctx.fill();
  }
}
function crystalsOn(p, x, y, w, th){
  const list = decoPick(p, '_crist', false, w / 22, i => {
    const r = hash(p.seed + i * 13), bx = x + 8 + i * 22 + r * 8;
    return r <= 0.3 && bx - 4 >= x + 3 && bx + 7 <= x + w - 3 && decoFree(p, x, bx - 4, bx + 7);   // keep every crystal on its ledge
  });
  for(const i of list){
    const bx = x + 8 + i * 22 + hash(p.seed + i * 13) * 8, col = th.crystal[Math.floor(hash(p.seed + i) * 3)];
    if(bx < viewX - 30 || bx > viewX + W + 30) continue;
    const glow = 0.6 + 0.4 * Math.sin(frame * 0.06 + i + p.seed);
    // v54 : halo en image (dégradé linéaire de 1 à 0), même rendu que le dégradé radial recréé à chaque image
    const ga = ctx.globalAlpha; ctx.globalAlpha = ga * 0.32 * glow;
    ctx.drawImage(glowSprite(col, true), bx - 10, y - 15, 22, 22);
    ctx.globalAlpha = ga;
    ctx.fillStyle = col; ctx.strokeStyle = th.line; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(bx - 3, y); ctx.lineTo(bx - 1, y - 8); ctx.lineTo(bx + 1.5, y - 9); ctx.lineTo(bx + 3, y); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(bx + 2, y); ctx.lineTo(bx + 5, y - 5); ctx.lineTo(bx + 6, y); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
}
function ivy(p, x, y, w, h, th){
  ctx.strokeStyle = '#4f8f4a'; ctx.lineWidth = 1.1; ctx.lineCap = 'round';
  const list = decoPick(p, '_lierre', true, w / 26, i => {
    const r = hash(p.seed + i * 17), bx = x + 8 + i * 26 + r * 10;
    return r <= 0.4 && bx <= x + w - 6 && decoFree(p, x, bx - 5, bx + 6, true);
  });
  // v0.10 (perf) : toutes les tiges en un tracé, toutes les feuilles en un remplissage, à l'écran seulement
  const at = i => { const r = hash(p.seed + i * 17), bx = x + 8 + i * 26 + r * 10; return bx > viewX - 25 && bx < viewX + W + 25 ? [bx, 6 + r * 14, Math.sin(frame * 0.04 + i + p.seed) * 1.5] : null; };
  ctx.beginPath();
  for(const i of list){ const q = at(i); if(!q) continue; const [bx, len, sw] = q; ctx.moveTo(bx, y + h - 1); ctx.quadraticCurveTo(bx + sw, y + h + len * 0.5, bx + sw * 1.5, y + h + len); }
  ctx.stroke();
  ctx.fillStyle = '#6fb85f'; ctx.beginPath();
  for(const i of list){
    const q = at(i); if(!q) continue;
    const [bx, len, sw] = q;
    for(let k = 1; k <= 3; k++){
      const t = k / 3, lx = bx + sw * 1.5 * t + (k % 2 ? 2 : -2), ly = y + h + len * t, a = k % 2 ? 0.5 : -0.5;
      ctx.moveTo(lx + 2 * Math.cos(a), ly + 2 * Math.sin(a)); ctx.ellipse(lx, ly, 2, 1.2, a, 0, TAU);
    }
  }
  ctx.fill();
}

// v54 : une plateforme fixe se dessine en passes ; les passes fixes (1 et 3) sont gardées dans un canvas hors écran
// (PLAT_SPR), les passes animées (2 : motif scintillant sous le contour, 4 : herbe, cristaux, lierre) sont redessinées.
// PL_PASS = 0 : tout, dans l'ordre d'origine.
let PL_PASS = 0, PL_M = null;
const SOLID_MID = d => d === 'night' || !['hills', 'tower', 'cave', 'sky', 'canyon', 'ice', 'nest'].includes(d);
const WALL_MID = d => d === 'night' || d === 'fortress' || d === 'ascent';
function plPass(mid, stat){ return PL_PASS === 0 || (stat ? (mid ? PL_PASS === stat : PL_PASS === 1) : (mid && PL_PASS === 2)); }
// v63 : volume des plateformes (passe fixe, gardée en image) : ombre sous le rebord, bas plus sombre, bords éclairés
// v0.10.01 : la lumière est celle du monde (LUMIERE, 01c) : le côté du soleil s'éclaire, l'autre passe à l'ombre ; éclairé par
// dessous (volcan, lave), c'est le bas qui rougeoie. hang = pilier retourné (le dessin est à l'envers). Côté soudé (jn) : rien.
function platVolume(x, y, w, h, r, deco, jn = 0, gy = y, gh = h, mur = false, hang = false){
  const L = lumiere(deco), haut = (hang ? -L.y : L.y) < 0;
  ctx.save();
  rr(x, y, w, h, r); ctx.clip();
  const k = (mur ? 0.24 : 0.4) * (0.7 + 0.4 * L.force), z = Math.min(0.6, 10 / Math.max(10, gh));
  const g = ctx.createLinearGradient(0, gy, 0, gy + gh);
  if(haut){
    g.addColorStop(0, rgba(L.ombre, 0)); g.addColorStop(z, rgba(L.ombre, 0)); g.addColorStop(1, rgba(L.ombre, k));
  } else { g.addColorStop(0, rgba(L.ombre, k)); g.addColorStop(0.75, rgba(L.ombre, k * 0.15)); g.addColorStop(1, rgba(L.ombre, 0)); }
  ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = g; ctx.fillRect(x, y, w, h); ctx.globalCompositeOperation = 'source-over';
  coteLumiere(x, y, w, h, Math.min(w * 0.5, mur ? 30 : 16), L, mur ? 0.9 : 1, jn);
  // le bas du bloc (ou du groupe soudé) : la lave ou le couchant l'éclairent franchement, le sol y renvoie sa couleur
  const b = gy + gh, lh = Math.min(gh * 0.7, 60);
  if(!haut || hang){
    const y0 = hang ? gy + lh : b - lh, y1 = hang ? gy : b, lg = ctx.createLinearGradient(0, y0, 0, y1), a = L.y > 0 ? 0.42 * L.force + 0.06 : 0.08;
    lg.addColorStop(0, rgba(L.col, 0)); lg.addColorStop(1, rgba(L.col, a)); ctx.fillStyle = lg; ctx.fillRect(x, Math.min(y0, y1), w, lh);
  } else {
    const lg = ctx.createLinearGradient(0, b - 7, 0, b); lg.addColorStop(0, rgba(L.rebond, 0)); lg.addColorStop(1, rgba(L.rebond, 0.3));
    ctx.fillStyle = lg; ctx.fillRect(x, b - 7, w, 7);
  }
  // ombre portée du rebord sur la face
  const u = ctx.createLinearGradient(0, y + 3, 0, y + 10);
  u.addColorStop(0, rgba(L.ombre, 0.42)); u.addColorStop(1, rgba(L.ombre, 0));
  ctx.fillStyle = u; ctx.fillRect(x, y + 3, w, 7);
  ctx.restore();
}
// le rebord du dessus : un dégradé, un reflet, et selon le monde des gouttes d'herbe, de mousse ou de neige qui débordent
function platCap(p, x, y, w, th, deco){
  const g = ctx.createLinearGradient(0, y - 2, 0, y + 4);
  g.addColorStop(0, shade(th.top, 0.12)); g.addColorStop(1, shade(th.top, -0.12));
  rr(x - 1, y - 2, w + 2, 6, 3); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = th.line; ctx.lineWidth = 1.3; ctx.stroke();
  // v0.10.01 : reflet à la couleur de la lumière, dessous du rebord plus sombre, et la matière du monde (brins, mousse, neige, fer)
  const L = lumiere(deco);
  ctx.fillStyle = rgba(L.ombre, 0.2); ctx.fillRect(x + 1, y + 2.2, w - 2, 1.2);
  if(deco === 'hills' || deco === 'cave'){
    ctx.fillStyle = rgba(th.topDark, 0.42);
    for(let i = 0; i < w / 5; i++){ const q = hash(p.seed + i * 3 + 90), tx = x + 3 + i * 5 + q * 3; if(tx < x + w - 4) ctx.fillRect(tx, y + 0.6 + q * 1.2, 1 + q * 1.6, 1.4); }
  } else if(deco === 'ice' || deco === 'sky'){
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    for(let i = 0; i < w / 17; i++){ const q = hash(p.seed + i * 3 + 90), tx = x + 6 + i * 17 + q * 9; if(tx < x + w - 5){ ctx.beginPath(); ctx.arc(tx, y + 1.2, 0.8 + q * 0.5, 0, TAU); ctx.fill(); } }
  }
  ctx.fillStyle = rgba(L.y < 0 ? L.col : '#ffffff', 0.55); ctx.fillRect(x + 3, y - 1, w - 6, 1.2);
  if(deco === 'nest'){
    // v63 : quelques brindilles qui dépassent des deux bouts du nid
    ctx.strokeStyle = shade(th.top, -0.25); ctx.lineWidth = 1.3; ctx.lineCap = 'round';
    ctx.beginPath();
    for(const [ex, d] of [[x, -1], [x + w, 1]]) for(let k = 0; k < 3; k++){
      if(!decoFree(p, x, d < 0 ? ex - 12 : ex + 1, d < 0 ? ex - 1 : ex + 12)) break;   // pas dans un mur ou une planche voisine
      const q = hash(p.seed + k * 7 + (d > 0 ? 3 : 0));
      ctx.moveTo(ex - d * 6, y + 1 + k * 3); ctx.lineTo(ex + d * (4 + q * 7), y - 1 + k * 3 + (q - 0.5) * 6);
    }
    ctx.stroke();
  }
  if(deco === 'hills' || deco === 'cave' || deco === 'canyon' || deco === 'ice' || deco === 'sky'){
    // petites coulures sous le rebord (herbe, mousse, sable, neige)
    ctx.fillStyle = deco === 'hills' ? th.topDark : shade(th.top, -0.08);
    ctx.strokeStyle = rgba(th.line, 0.55); ctx.lineWidth = 0.9;
    for(let i = 0; i < w / 12; i++){
      const q = hash(p.seed + i * 19 + 5); if(q > 0.45) continue;
      const cx = x + 8 + i * 12 + q * 6; if(cx > x + w - 8) continue;
      const L = 2 + q * 7, rw = 2.2 + q * 1.5;
      ctx.beginPath(); ctx.moveTo(cx - rw - 1, y + 3.4); ctx.lineTo(cx - rw, y + 3 + L - rw); ctx.arc(cx, y + 3 + L - rw, rw, Math.PI, 0, true); ctx.lineTo(cx + rw + 1, y + 3.4);
      ctx.fill(); ctx.stroke();   // sans closePath : pas de trait en haut, la coulure sort du rebord
    }
  }
  s1Bordure(p, x, y, w, th, deco);   // finitions par chapitre (08c_decors_s1.js)
}
function drawSolid(p, x, y, w, h, th){
  const deco = decoOf();
  const r = SEAM_NOLINE ? 0 : Math.min(7, h / 2);
  const mid = SOLID_MID(deco);
  if(plPass(mid, 1)){
    const gy = gradY(p, y), g = ctx.createLinearGradient(0, gy, 0, gy + gradH(p, h));
    g.addColorStop(0, th.body[0]); g.addColorStop(1, th.body[1]);
    rr(x, y, w, h, r); ctx.fillStyle = g; ctx.fill();
    if(mid && h > 10){   // v0.10.01 : grandes dalles taillées (forteresse, étoiles), sous le motif qui brille
      const L = lumiere(deco), d = x - p.x, rows = Math.max(1, Math.round((h - 5) / 17)), rh = (h - 5) / rows;
      ctx.save(); rr(x, y, w, h, r); ctx.clip();
      for(let j = 0; j < rows; j++) for(let c = Math.floor(p.x / 38) - 1; c * 38 < p.x + w; c++){
        const o = (j & 1) * 19, q = hash(c * 13 + j * 7 + 5); pierre(c * 38 + o + d, y + 5 + j * rh, 37, rh - 1, L, q, 0.85);
        ctx.fillStyle = rgba(th.line, 0.5); ctx.fillRect(c * 38 + o + d + 37, y + 5 + j * rh, 1, rh); if(j) ctx.fillRect(c * 38 + o + d, y + 4 + j * rh, 38, 1);
      }
      if(deco !== 'night'){   // la lueur des fissures, posée dans la pierre
        ctx.strokeStyle = rgba(th.crack, 0.12); ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); fissures(p, x, y, w, h); ctx.stroke();
        ctx.strokeStyle = rgba(th.line, 0.5); ctx.lineWidth = 1.7; ctx.stroke();
      }
      ctx.restore();
    }
  }
  if(plPass(mid, 0) || (!mid && PL_PASS === 1)) drawSolidPattern(p, x, y, w, h, th, deco, r);
  if(plPass(mid, 3)){
    platVolume(x, y, w, h, r, deco, p._jn | 0, gradY(p, y), gradH(p, h), false, false);
    if(!SEAM_NOLINE){
    rr(x, y, w, h, r); ctx.strokeStyle = th.line; ctx.lineWidth = 1.6; ctx.stroke();
    platCap(p, x, y, w, th, deco);
    if(deco === 'sky') cloudFringe(p, x, y, w, h);
    else if(deco === 'ice') icicles(p, x, y, w, h);
    }
  }
  if(!SEAM_NOLINE && (PL_PASS === 0 || PL_PASS === 4)){
    if(deco === 'hills') grassTufts(p, x, y, w, th);
    else if(deco === 'cave') crystalsOn(p, x, y, w, th);
    else if(deco === 'tower') ivy(p, x, y, w, h, th);
  }
}
// v0.10.01 : fissures brûlantes de la forteresse : de vrais zigzags (avant, on y lisait des flèches « > »)
function fissures(p, x, y, w, h, cull){
  for(let i = 0; i < w / 30; i++){
    const cx = x + 10 + i * 30 + hash(p.seed + i * 5) * 10; if(cull && (cx < viewX - 25 || cx > viewX + W + 25)) continue;
    const s = hash(p.seed + i * 5 + 2) < 0.5 ? -1 : 1, e = h * (0.6 + 0.35 * hash(p.seed + i * 9));
    ctx.moveTo(cx, y + 5); ctx.lineTo(cx + 1.6 * s, y + e * 0.36); ctx.lineTo(cx - 1.2 * s, y + e * 0.62); ctx.lineTo(cx + 1.2 * s, y + e);
    if(i & 1){ ctx.moveTo(cx + 1.6 * s, y + e * 0.36); ctx.lineTo(cx + 3.8 * s, y + e * 0.6); }
  }
}
// v63 : fissures de la pierre de la grotte (trait sombre + lèvre claire), et quelques éclats clairs
function caveCracks(p, x, y, w, h, th){
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for(let i = 0; i < w / 70; i++){
    const q = hash(p.seed + i * 23 + 1), q2 = hash(p.seed + i * 29 + 7); if(q > 0.7) continue;
    const cx = x + 18 + i * 70 + q * 30; if(cx > x + w - 14) continue;
    const top = y + 6, len = Math.min(h - 8, 10 + q2 * 26);
    if(len < 6) continue;
    const pts = [[cx, top], [cx + 3 - q * 6, top + len * 0.4], [cx + 1 + q2 * 4, top + len * 0.7], [cx - 2, top + len]];
    ctx.strokeStyle = 'rgba(255,255,255,0.14)'; ctx.lineWidth = 1;
    ctx.beginPath(); pts.forEach(([a, b], k) => k ? ctx.lineTo(a + 1, b) : ctx.moveTo(a + 1, b)); ctx.stroke();
    ctx.strokeStyle = rgba(th.line, 0.55); ctx.lineWidth = 1.1;
    ctx.beginPath(); pts.forEach(([a, b], k) => k ? ctx.lineTo(a, b) : ctx.moveTo(a, b)); ctx.lineTo(pts[1][0] + 5, pts[1][1] + 4); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(200,230,255,0.16)';
  if(PL_PASS > 0) for(let i = 0; i < w * h / 260; i++){ const q = hash(p.seed + i * 3 + 11), q2 = hash(p.seed + i * 7 + 13); ctx.fillRect(x + 3 + q * (w - 6), y + 6 + q2 * Math.max(1, h - 9), 1.4, 1.4); }
}
function drawSolidPattern(p, x, y, w, h, th, deco, r){
  // v0.10 (perf) : fissures de la forteresse : un seul tracé, et une découpe (chère pour le GPU) seulement si l'une dépasse du bloc
  if(PL_PASS === 2 && deco !== 'night'){
    const n = Math.ceil(w / 30); let out = h < 8;
    ctx.save(); ctx.beginPath();
    for(let i = 0; i < n; i++){ const cxx = x + 10 + i * 30 + hash(p.seed + i * 5) * 10; if(cxx + 5 > x + w) out = true; }
    if(out){ ctx.rect(x, y, w, h); ctx.clip(); ctx.beginPath(); }   // un rectangle : une découpe arrondie coûte cher à Firefox (enForme, 08b)
    fissures(p, x, y, w, h, true);
    ctx.strokeStyle = rgba(th.crack, 0.45 + 0.35 * Math.sin(frame * 0.05 + p.seed)); ctx.lineWidth = 1.1; ctx.stroke();
    ctx.restore(); return;
  }
  const L = lumiere(deco), lx = L.x > 0.1 ? 1 : L.x < -0.1 ? -1 : 0;
  ctx.save();
  rr(x, y, w, h, r); ctx.clip();
  if(deco === 'hills'){
    // v63 : terre en couches, cailloux éclairés par en haut, petites racines
    // v0.10.01 : la terre noire sous l'herbe, puis des couches qui ondulent (sur la grille du monde : elles se suivent d'un bloc à l'autre)
    const d = x - p.x, onde = (X, k) => Math.sin(X * 0.045 + k * 2.1) * 1.5 + Math.sin(X * 0.11 + k) * 0.8;
    const couche = (y0, ep, k) => { ctx.beginPath(); for(let X = p.x - 6; X <= p.x + w + 6; X += 6) ctx.lineTo(X + d, y0 + onde(X, k)); for(let X = p.x + w + 6; X >= p.x - 6; X -= 6) ctx.lineTo(X + d, y0 + ep + onde(X, k + 0.5)); ctx.closePath(); ctx.fill(); };
    ctx.fillStyle = 'rgba(84,42,18,0.4)'; couche(y - 2, 10, 0);
    for(let yy = y + 15, k = 1; yy < y + h; yy += 13, k++){ ctx.fillStyle = k % 2 ? 'rgba(255,226,176,0.16)' : 'rgba(96,48,22,0.2)'; couche(yy, 3.4 + (k % 3), k); }
    ctx.fillStyle = rgba(th.line, 0.18);
    for(let i = 0; i < w / 14; i++){ const q = hash(p.seed + i); ctx.beginPath(); ctx.ellipse(x + 6 + i * 14 + q * 6, y + 7 + q * (h - 9), 1.6 + q, 1.1, 0, 0, TAU); ctx.fill(); }
    for(let i = 0; i < w / 34; i++){
      const q = hash(p.seed + i * 9 + 4), q2 = hash(p.seed + i * 5 + 8); if(h < 14) break;
      const sx = x + 10 + i * 34 + q * 14, sy = y + 8 + q2 * (h - 12), rx = 2.6 + q * 2, ry = 1.8 + q2;
      ctx.fillStyle = '#b8a48c'; ctx.beginPath(); ctx.ellipse(sx, sy, rx, ry, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = rgba(th.line, 0.5); ctx.lineWidth = 0.8; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.beginPath(); ctx.ellipse(sx + lx * rx * 0.35, sy - ry * 0.35, rx * 0.4, ry * 0.3, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = rgba(L.ombre, 0.28); ctx.beginPath(); ctx.ellipse(sx - lx * rx * 0.3, sy + ry * 0.4, rx * 0.6, ry * 0.45, 0, 0, TAU); ctx.fill();
    }
    ctx.strokeStyle = rgba(th.line, 0.28); ctx.lineWidth = 0.9; ctx.lineCap = 'round';
    for(let i = 0; i < w / 60; i++){
      const q = hash(p.seed + i * 13 + 2); if(q > 0.6) continue;
      const rx0 = x + 20 + i * 60 + q * 20; if(rx0 > x + w - 10) continue;
      ctx.beginPath(); ctx.moveTo(rx0, y + 4); ctx.quadraticCurveTo(rx0 + 3, y + 8, rx0 + 1, y + 9 + q * 6); ctx.moveTo(rx0 + 1.5, y + 7); ctx.lineTo(rx0 + 5, y + 9); ctx.stroke();
    }
  } else if(deco === 'tower'){
    // v63 : pierres de taille de teintes un peu différentes
    const rows = Math.max(1, Math.round((h - 4) / 7));
    for(let rw = 0; rw < rows; rw++){
      const yy = y + 4 + rw * 7;
      for(let xx = x + (rw % 2 ? 6 : 14) - 16, j = 0; xx < x + w; xx += 16, j++){
        const q = hash(p.seed + rw * 31 + j * 7);
        pierre(xx + 1, yy + 1, 15, 6, L, q);
      }
    }
    ctx.strokeStyle = rgba(th.line, 0.22); ctx.lineWidth = 1;
    for(let rw = 0; rw < rows; rw++){
      const yy = y + 4 + rw * 7;
      ctx.beginPath(); ctx.moveTo(x, yy + 0.5); ctx.lineTo(x + w, yy + 0.5); ctx.stroke();
      for(let xx = x + (rw % 2 ? 6 : 14); xx < x + w; xx += 16){ ctx.beginPath(); ctx.moveTo(xx + 0.5, yy); ctx.lineTo(xx + 0.5, yy + 7); ctx.stroke(); }
    }
  } else if(deco === 'cave'){
    // v0.10.01 : roche à facettes : une face éclairée, une face à l'ombre
    for(let i = -1; i < w / 18; i++){
      const q = hash(p.seed + i * 3), fx = x + i * 18 + q * 8, top = y + 5 + q * Math.min(9, h * 0.35), mx = fx + 7 + q * 4;
      ctx.fillStyle = rgba(L.col, 0.13); ctx.beginPath(); ctx.moveTo(fx - 3, y + h); ctx.lineTo(mx, top); ctx.lineTo(mx + 2, y + h); ctx.fill();
      ctx.fillStyle = rgba(L.ombre, 0.24); ctx.beginPath(); ctx.moveTo(mx + 2, y + h); ctx.lineTo(mx, top); ctx.lineTo(fx + 19, y + h); ctx.fill();
    }
    caveCracks(p, x, y, w, h, th);
  } else if(deco === 'sky'){
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    for(let i = 0; i < w / 22; i++){ const q = hash(p.seed + i * 5); ctx.beginPath(); ctx.arc(x + 8 + i * 22 + q * 8, y + h * 0.55, 3 + q * 2, 0, TAU); ctx.fill(); }
  } else if(deco === 'canyon'){
    // v63 : strates de grès de deux teintes
    strates(p, x, y, w, h, 9);
  } else if(deco === 'ice'){
    // v63 : reflets en biais dans la glace
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    for(let i = 0; i < w / 46; i++){ const q = hash(p.seed + i * 17 + 3); if(q > 0.6) continue; const bx = x + 10 + i * 46 + q * 20;
      ctx.beginPath(); ctx.moveTo(bx, y + h); ctx.lineTo(bx + h * 0.6, y); ctx.lineTo(bx + h * 0.6 + 5 + q * 5, y); ctx.lineTo(bx + 5 + q * 5, y + h); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    for(let i = 0; i < w / 20; i++){ const q = hash(p.seed + i * 3); ctx.fillRect(x + 4 + i * 20 + q * 6, y + 4 + q * (h - 8), 6, 1.4); }
  } else if(deco === 'nest'){
    // v0.10.01 : un vrai tressage de branches : chacune a son ombre, son bois et son reflet
    ctx.lineCap = 'round';
    for(let i = -Math.ceil(h / 8); i < w / 8 + 1; i++){
      const q = hash(p.seed + i * 7 + 31), s = i % 3 ? 1 : -1, xx = x + i * 8 + q * 5, dx = h * (0.7 + q * 0.5) * s, x0 = s > 0 ? xx : xx + h;
      const trait = (oy, lw, c) => { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(x0, y + h + 2 + oy); ctx.quadraticCurveTo(x0 + dx * 0.5, y + h * 0.45 + oy + q * 3, x0 + dx, y + 1 + oy); ctx.stroke(); };
      trait(0.9, 3.8, 'rgba(24,11,6,0.55)'); trait(0, 2.6, q < 0.35 ? '#a57a4c' : q < 0.7 ? '#86603a' : '#6d4a2c'); trait(0.7, 0.8, rgba(L.col, 0.42));
    }
  } else if(deco === 'night'){
    // little golden stars set in the stone
    const ga = ctx.globalAlpha; ctx.fillStyle = 'rgb(255,224,140)';
    for(let i = 0; i < w / 16; i++){
      const q = hash(p.seed + i * 7), tw = 0.35 + 0.65 * Math.abs(Math.sin(frame * 0.04 + q * 9));
      ctx.globalAlpha = ga * 0.55 * tw;
      star(x + 6 + i * 16 + q * 6, y + 6 + q * Math.max(1, h - 10), 1.6 + q * 1.4, q * 3);
    }
    ctx.globalAlpha = ga;
  } else {
    const glow = 0.45 + 0.35 * Math.sin(frame * 0.05 + p.seed);
    ctx.strokeStyle = rgba(th.crack, glow); ctx.lineWidth = 1.1;
    ctx.beginPath(); fissures(p, x, y, w, h); ctx.stroke();
  }
  ctx.restore();
}
// v0.10.01 : strates du grès, sur la grille du monde (elles se suivent d'un bloc à l'autre) : bandes qui ondulent, arête claire
// au-dessus, creux sombre dessous
function strates(p, x, y, w, h, pas){
  const dx = x - p.x, dy = y - p.y, onde = (X, k) => Math.sin(X * 0.021 + k * 1.7) * pas * 0.18 + Math.sin(X * 0.057 + k * 2.9) * pas * 0.09;
  const T = ['rgba(255,220,160,0.24)', 'rgba(122,38,18,0.22)', 'rgba(255,196,120,0.12)', 'rgba(94,26,18,0.13)', 'rgba(255,236,196,0.2)'];
  const bord = (Y, k, rev) => { if(rev) for(let X = p.x + w + 8; X >= p.x - 8; X -= 8) ctx.lineTo(X + dx, Y + dy + onde(X, k)); else for(let X = p.x - 8; X <= p.x + w + 8; X += 8) ctx.lineTo(X + dx, Y + dy + onde(X, k)); };
  for(let k = Math.floor(p.y / pas) - 1; k * pas < p.y + h + pas; k++){
    const Y = k * pas + hash(k * 5) * pas * 0.4, Y1 = (k + 1) * pas + hash(k * 5 + 5) * pas * 0.4;
    ctx.beginPath(); bord(Y, k); bord(Y1, k + 1, true); ctx.closePath(); ctx.fillStyle = T[((k % 5) + 5) % 5]; ctx.fill();
    if(hash(k * 7) > 0.35){
      ctx.beginPath(); bord(Y, k); ctx.strokeStyle = 'rgba(86,26,14,0.32)'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.beginPath(); bord(Y + 1.3, k); ctx.strokeStyle = 'rgba(255,226,170,0.3)'; ctx.lineWidth = 1; ctx.stroke();
    }
  }
}
// puffs of cloud under the sky ledges (their underside is a floor when gravity flips)
function cloudFringe(p, x, y, w, h){
  const L = lumiere('sky');
  // v0.10.01 : le dessous des nuages dans l'ombre mauve, le côté du soleil bien blanc
  for(const c of ['#cbb2ea', '#ffffff']){
    ctx.fillStyle = c;
    for(let i = 0; i < w / 14; i++){ const q = hash(p.seed + i * 7); if(x + 7 + i * 14 > x + w - 4) continue; if(!decoFree(p, x, x + 7 + i * 14 - 7, x + 7 + i * 14 + 7, true)) continue;
      const R = 4 + q * 3, b = c === '#ffffff'; ctx.beginPath(); if(b) ctx.ellipse(x + 7 + i * 14 + L.x * 1.2, y + h + 0.6, R - 0.9, R * 0.62, 0, 0, Math.PI); else ctx.arc(x + 7 + i * 14, y + h + 1, R, 0, Math.PI); ctx.fill(); }
  }
}
function icicles(p, x, y, w, h){
  ctx.fillStyle = 'rgba(214,240,255,0.95)'; ctx.strokeStyle = 'rgba(70,120,170,0.6)'; ctx.lineWidth = 0.8;
  for(let i = 0; i < w / 16; i++){
    const q = hash(p.seed + i * 11); if(q > 0.6) continue;
    const ix0 = x + 6 + i * 16 + q * 6; if(ix0 > x + w - 6) continue;
    if(!decoFree(p, x, ix0 - 4, ix0 + 4, true)) continue;   // v63 : pas de stalactite entre des piques (on les confondrait)
    const L = 4 + q * 10;
    ctx.beginPath(); ctx.moveTo(ix0 - 2.5, y + h - 1); ctx.lineTo(ix0, y + h + L); ctx.lineTo(ix0 + 2.5, y + h - 1); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(96,150,206,0.5)'; ctx.beginPath(); ctx.moveTo(ix0 + 0.3, y + h - 1); ctx.lineTo(ix0, y + h + L - 1.5); ctx.lineTo(ix0 + 2, y + h - 1); ctx.fill();   // face à l'ombre
    ctx.fillStyle = 'rgba(214,240,255,0.95)';
  }
}

function drawMover(p, x, y, w, h, th){
  const t = frame * 0.2 + p.seed;
  ctx.fillStyle = rgba(th.jet, 0.35 + 0.15 * Math.sin(t));
  ctx.beginPath(); ctx.ellipse(x + w / 2, y + h + 3, w * 0.32, 3 + Math.sin(t) * 0.8, 0, 0, TAU); ctx.fill();
  // v0.10.01 : la coque est gardée en image (08b) : émail bombé, deux embouts de métal, dessous à l'ombre
  objSpr('mobile' + w + 'x' + h, x, y, [-2, -2, w + 4, h + 4], L => {
    rr(0, 0, w, h, h / 2); ctx.fillStyle = gradV(0, h, th.mover[0], th.mover[0], th.mover[1], shade(th.mover[1], -0.12)); ctx.fill();
    ctx.save(); ctx.clip();
    for(const s of [0, 1]){ const ex = s ? w - 11 : 0; ctx.fillStyle = gradV(0, h, '#f4f6ff', '#b9bfd8', '#7f86a8'); ctx.fillRect(ex, 0, 11, h); ctx.fillStyle = rgba(th.line, 0.55); ctx.fillRect(s ? ex : 10, 0, 1, h); }
    ctx.restore();
    boiteVolume(0, 0, w, h, h / 2, L, 0.32);
    ctx.fillStyle = 'rgba(255,255,255,0.75)'; rr(h * 0.4, 2, w - h * 0.8, 1.8, 0.9); ctx.fill();
    rr(w / 2 - 14, h / 2 - 2.4, 28, 6.8, 3.4); ctx.fillStyle = rgba(th.line, 0.28); ctx.fill();   // le logement des trois voyants
    rr(0, 0, w, h, h / 2); ctx.strokeStyle = th.line; ctx.lineWidth = 1.6; ctx.stroke();
  });
  const dir = p.move.dir;
  for(let i = 0; i < 3; i++){
    const lit = ((Math.floor(frame / 8) + (dir > 0 ? -i : i)) % 3 + 3) % 3 === 0;
    ctx.fillStyle = lit ? '#ffffff' : rgba(th.line, 0.35);
    ctx.beginPath(); ctx.arc(x + w / 2 + (i - 1) * 8, y + h / 2 + 1, 1.6, 0, TAU); ctx.fill();
  }
}
function drawCrumble(p, x, y, w, h){
  // v0.10.01 : la dalle est gardée en image (08b) : grès sec, éclats de deux teintes, lèvre claire le long de la fissure
  objSpr('fragile' + w + 'x' + h + '|' + p.seed, x, y, [-2, -2, w + 4, h + 4], L => {
    rr(0, 0, w, h, 5); ctx.fillStyle = gradV(0, h, '#f0cf9c', '#d9ab70', '#a8733f'); ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = 'rgba(104,60,28,0.16)'; ctx.beginPath(); ctx.moveTo(0, h * 0.45); ctx.lineTo(w * 0.22, h * 0.3); ctx.lineTo(w * 0.38, h * 0.7); ctx.lineTo(w * 0.42, h); ctx.lineTo(0, h); ctx.fill();
    ctx.beginPath(); ctx.moveTo(w * 0.68, 0); ctx.lineTo(w * 0.72, h * 0.65); ctx.lineTo(w, h * 0.4); ctx.lineTo(w, 0); ctx.fill();
    for(let i = 0; i < w / 5; i++){ const q = hash(p.seed + i * 11), q2 = hash(p.seed + i * 13); ctx.fillStyle = i % 3 ? 'rgba(94,58,28,0.35)' : 'rgba(255,238,206,0.6)'; ctx.beginPath(); ctx.arc(4 + q * (w - 8), 3 + q2 * (h - 6), 0.6 + q2 * 0.6, 0, TAU); ctx.fill(); }
    ctx.restore();
    boiteVolume(0, 0, w, h, 5, L);
    ctx.fillStyle = rgba(L.y < 0 ? L.col : '#ffffff', 0.5); ctx.fillRect(4, 1.2, w - 8, 1.3);
    ctx.strokeStyle = 'rgba(255,240,208,0.6)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(3, h * 0.45 + 1.3); ctx.lineTo(w * 0.22, h * 0.3 + 1.3); ctx.lineTo(w * 0.38, h * 0.7 + 1.3); ctx.lineTo(w * 0.55, h * 0.35 + 1.3); ctx.lineTo(w * 0.72, h * 0.65 + 1.3); ctx.lineTo(w - 3, h * 0.4 + 1.3); ctx.stroke();
    rr(0, 0, w, h, 5); ctx.strokeStyle = '#5e3a1c'; ctx.lineWidth = 1.6; ctx.stroke();
  });
  const k = p.cT > 0 ? Math.min(1, p.cT / 40) : 0;
  ctx.strokeStyle = '#5e3a1c'; ctx.lineWidth = 1.2 + k * 1.2;
  // v63 : les deux fêlures dessinaient « > < » (on y voyait des flèches) : une vraie fissure en zigzag sur toute la largeur,
  // avec une branche, et des miettes qui tombent dessous en continu : on lit « fragile, ça va céder »
  ctx.beginPath();
  ctx.moveTo(x + 3, y + h * 0.45); ctx.lineTo(x + w * 0.22, y + h * 0.3); ctx.lineTo(x + w * 0.38, y + h * 0.7);
  ctx.lineTo(x + w * 0.55, y + h * 0.35); ctx.lineTo(x + w * 0.72, y + h * 0.65); ctx.lineTo(x + w - 3, y + h * 0.4);
  ctx.moveTo(x + w * 0.38, y + h * 0.7); ctx.lineTo(x + w * 0.42, y + h);
  ctx.moveTo(x + w * 0.72, y + h * 0.65); ctx.lineTo(x + w * 0.68, y);
  ctx.stroke();
  // les miettes : deux petits cailloux qui se détachent et tombent, chacun à son rythme
  ctx.fillStyle = '#b8844f';
  for(let i = 0; i < 2; i++){
    const per = 70 + i * 23, t = (frame + p.seed * (i + 1)) % per, k = t / per;
    if(k > 0.55) continue;
    const fx = x + w * (i ? 0.66 : 0.3), fy = y + h + 1 + k * k * 40;
    ctx.globalAlpha = 1 - k / 0.55; ctx.fillRect(fx, fy, 2.4, 2.4);
  }
  ctx.globalAlpha = 1;
  if(k > 0){ ctx.fillStyle = `rgba(255,240,200,${0.25 * k})`; rr(x, y, w, h, 5); ctx.fill(); }
}

function drawPlank(p, x, y, w, h){
  // lift plank: a striped parachute on the side it drifts away from (above it, or below it upside down)
  if(p.lift){
    const up = -gdir, cx = x + w / 2, sway = Math.sin(frame * 0.06 + p.ox * 0.01) * (p.loose ? 3 : 1);
    const ky = (up < 0 ? y : y + h) + up * 50, r = Math.min(34, w * 0.42);
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1;
    ctx.beginPath();
    for(const ex of [x + 5, x + w - 5]){ ctx.moveTo(ex, up < 0 ? y : y + h); ctx.lineTo(cx + sway + (ex < cx ? -r : r), ky); }
    ctx.stroke();
    // v0.10.01 : toile en fuseaux bombés, gardée en image (retournée quand la gravité l'est : la lumière reste du bon côté)
    objSpr('toile' + r.toFixed(1) + up, cx + sway, ky, [-r - 2, up < 0 ? -r - 2 : -2, 2 * r + 4, r + 4], L => {
      const dome = () => { ctx.beginPath(); if(up < 0) ctx.arc(0, 0, r, Math.PI, TAU); else ctx.arc(0, 0, r, 0, Math.PI); ctx.closePath(); };
      dome(); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.save(); ctx.clip();
      for(let k = 0; k < 5; k++){   // fuseaux : ils se resserrent vers le sommet
        const a = -1 + k * 0.4, b = a + 0.4;
        ctx.beginPath(); ctx.moveTo(0, up * r); ctx.quadraticCurveTo(a * r * 1.05, up * r * 0.75, a * r, 0); ctx.lineTo(b * r, 0); ctx.quadraticCurveTo(b * r * 1.05, up * r * 0.75, 0, up * r);
        if(k % 2 === 0){ ctx.fillStyle = POWER_COLORS.gravity; ctx.fill(); }
        ctx.strokeStyle = 'rgba(107,61,122,0.35)'; ctx.lineWidth = 0.8; ctx.stroke();
      }
      formShade(0, 0, r, r, 0.9, true);
      ctx.restore(); dome(); ctx.strokeStyle = '#6b3d7a'; ctx.lineWidth = 1.4; ctx.stroke();
    });
  }
  // v0.10.01 : le bois est gardé en image (08b) : une teinte par planche, veines, clous, arête éclairée
  objSpr('planche' + w + 'x' + h, x, y, [-2, -2, w + 4, h + 4], L => {
    rr(0, 0, w, h, 4); ctx.fillStyle = gradV(0, h, '#d3965c', '#b97b45', '#85502c'); ctx.fill();
    ctx.save(); ctx.clip();
    for(let xx = 0, i = 0; xx < w; xx += 26, i++){
      const q = hash(i * 7 + (w | 0)); ctx.fillStyle = q < 0.5 ? `rgba(255,220,170,${0.18 * q})` : `rgba(60,28,10,${0.3 * (q - 0.5)})`; ctx.fillRect(xx, 0, 26, h);
      ctx.strokeStyle = 'rgba(74,42,20,0.4)'; ctx.lineWidth = 0.8;
      for(const v of [0.36, 0.62, 0.84]){ ctx.beginPath(); ctx.moveTo(xx + 2, h * v); ctx.quadraticCurveTo(xx + 13, h * v + (hash(i * 5 + v * 9) - 0.5) * 3, xx + 24, h * v); ctx.stroke(); }
      if(i && xx < w - 10){ ctx.fillStyle = 'rgba(62,32,14,0.7)'; ctx.fillRect(xx - 0.5, 0, 1, h); ctx.fillStyle = 'rgba(255,228,186,0.3)'; ctx.fillRect(xx + 0.6, 1, 0.8, h); }
    }
    ctx.restore();
    boiteVolume(0, 0, w, h, 4, L);
    ctx.fillStyle = 'rgba(255,234,198,0.55)'; ctx.fillRect(4, 1.4, w - 8, 1.4);
    rr(0, 0, w, h, 4); ctx.strokeStyle = '#4a2a14'; ctx.lineWidth = 1.6; ctx.stroke();
  });
  // a pink gravity bolt at each end
  const glow = p.loose ? 0.6 + 0.4 * Math.sin(frame * 0.2) : 0.35;
  for(const bx of [x + 8, x + w - 8]){
    ctx.fillStyle = rgba(POWER_COLORS.gravity, glow); ctx.beginPath(); ctx.arc(bx, y + h / 2, 3.4, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#4a2a14'; ctx.lineWidth = 1; ctx.stroke();
  }
  // loose: little chevrons show which way it is falling
  if(p.loose && w >= 50){
    const d = gdir, cx = x + w / 2, cy = y + h / 2;
    ctx.strokeStyle = rgba(POWER_COLORS.gravity, 0.85); ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for(const o of [-3, 2]){ ctx.beginPath(); ctx.moveTo(cx - 5, cy + (o - 2) * d); ctx.lineTo(cx, cy + (o + 1) * d); ctx.lineTo(cx + 5, cy + (o - 2) * d); ctx.stroke(); }
  }
}

// thick stone blocks: walls and ceilings you cannot pass through
// rangées et colonnes des pierres d'un mur : [indice, position]. Mur seul : à partir de son coin (comme avant).
// v64 : mur soudé à un autre (p._grid, voir platJoins) : sur une grille commune du monde, pour que les pierres des deux
// blocs se continuent à la jointure (x, y = position dessinée, à un demi-pixel près de p.x, p.y)
function wallRows(p, y, h, bh){
  const out = [];
  if(!p._grid || p.hang){ for(let r = 0, yy = y + 5; yy < y + h; r++, yy += bh) out.push([r, yy]); return out; }
  const d = y - p.y;
  for(let r = Math.floor((p.y - 5) / bh); r * bh + 5 < p.y + h; r++){ const Y = r * bh + 5; if(Y >= p.y - bh) out.push([r, Y + d]); }
  return out;
}
function wallCols(p, x, w, bw, off, r){
  const out = [];
  if(!p._grid || p.hang){ for(let xx = x - bw + ((off + (r % 2) * bw / 2) % bw), j = 0; xx < x + w; xx += bw, j++) out.push([j, xx]); return out; }
  const d = x - p.x, o = (r & 1) * bw / 2;
  for(let c = Math.floor((p.x - o) / bw); c * bw + o < p.x + w; c++) out.push([c, c * bw + o + d]);
  return out;
}
function drawWall(p, x, y, w, h, th){
  const deco = decoOf();
  const mid = WALL_MID(deco), stat1 = plPass(mid, 1), dyn2 = plPass(mid, 0), stat3 = plPass(mid, 3), WR = SEAM_NOLINE ? 0 : 6;
  if(stat1){
    const gy = gradY(p, y), g = ctx.createLinearGradient(0, gy, 0, gy + Math.min(gradH(p, h), 220));
    // v63 : la glace reste claire (avant, les murs du Glacier tiraient sur le gris)
    if(deco === 'ice'){ g.addColorStop(0, shade(th.body[0], 0.04)); g.addColorStop(1, shade(th.body[1], -0.1)); }
    else if(deco === 'canyon'){ g.addColorStop(0, shade(th.body[0], 0.08)); g.addColorStop(1, shade(th.body[1], -0.1)); }   // v0.10.01 : plein soleil
    else if(deco === 'nest'){ g.addColorStop(0, shade(th.body[0], 0.06)); g.addColorStop(1, shade(th.body[1], -0.08)); }
    else { g.addColorStop(0, shade(th.body[0], -0.08)); g.addColorStop(1, shade(th.body[1], -0.3)); }
    rr(x, y, w, h, WR); ctx.fillStyle = g; ctx.fill();
  }
  // v0.10 (perf) : passe animée seule (PL_PASS 2) : pas de découpe, sauf si une fissure dépasse en bas
  if(stat1 || dyn2 || stat3){
  ctx.save();
  if(PL_PASS !== 2 || (deco !== 'night' && (w < 14 || 10 + (Math.ceil(h / 60) - 1) * 60 + 25 > h))){ if(PL_PASS === 2){ ctx.beginPath(); ctx.rect(x, y, w, h); } else rr(x, y, w, h, WR); ctx.clip(); }
  // staggered masonry
  const bh = deco === 'tower' ? 12 : 16, bw = deco === 'tower' ? 22 : 30, off = hash(p.seed) * bw;
  const L = lumiere(deco), lx = L.x > 0.1 ? 1 : L.x < -0.1 ? -1 : 0, vs = p.hang ? -1 : 1;
  ctx.strokeStyle = rgba(th.line, deco === 'night' ? 0.45 : 0.34); ctx.lineWidth = 1;
  if(stat1){
  // v63 : chaque pierre a sa teinte (seulement quand le mur est gardé en image : PL_PASS > 0)
  if(PL_PASS > 0 && !['sky', 'canyon', 'ice', 'nest'].includes(deco)) for(const [r, yy] of wallRows(p, y, h, bh)){
    for(const [j, xx] of wallCols(p, x, w, bw, off, r)){
      const q = p._grid ? hash(7 + r * 37 + j * 11) : hash(p.seed + r * 37 + j * 11);
      pierre(xx + 1, yy + 1, bw - 1, bh - 1, L, q, 0.8, vs);   // v0.10.01 : arêtes éclairées du bon côté (08b)
    }
  }
  if(!['sky', 'canyon', 'ice', 'nest'].includes(deco)) for(const [r, yy] of wallRows(p, y, h, bh)){
    ctx.beginPath(); ctx.moveTo(x, yy + 0.5); ctx.lineTo(x + w, yy + 0.5); ctx.stroke();
    for(const [, xx] of wallCols(p, x, w, bw, off, r)){ ctx.beginPath(); ctx.moveTo(xx + 0.5, yy); ctx.lineTo(xx + 0.5, yy + bh); ctx.stroke(); }
  }
  if(deco === 'canyon'){
    strates(p, x, y, w, h, 19);
    // v63 : petits trous creusés par le vent (bord du bas éclairé)
    if(PL_PASS > 0) for(let i = 0; i < (w * h) / 3800; i++){
      const q = hash(p.seed + i * 7 + 3), q2 = hash(p.seed + i * 11 + 5), hx = x + 8 + q * (w - 16), hy = y + 12 + q2 * Math.max(1, h - 24), r = 1.6 + q2 * 2.6;
      ctx.fillStyle = 'rgba(80,24,8,0.32)'; ctx.beginPath(); ctx.ellipse(hx, hy, r * 1.4, r, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,220,170,0.28)'; ctx.beginPath(); ctx.ellipse(hx, hy + r * 0.8, r * 1.3, r * 0.4, 0, 0, Math.PI); ctx.fill();
    }
  } else if(deco === 'ice'){
    // v0.10.01 : glace translucide : le cœur est plus clair, des plans coupés se croisent dans la masse, quelques bulles d'air
    if(!(p._jn | 0) && w < 400){ ctx.fillStyle = gradH2(x, x + w, 'rgba(255,255,255,0)', 'rgba(236,250,255,0.24)', 'rgba(255,255,255,0)'); ctx.fillRect(x, y, w, h); }
    for(let i = 0; i < (w * h) / 5200; i++){
      const q = hash(p.seed + i * 19 + 7), q2 = hash(p.seed + i * 23 + 9), fx = x + q * w, fy = y + q2 * h, s = 16 + q * 26;
      ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.13)' : rgba(L.ombre, 0.055);
      ctx.beginPath(); ctx.moveTo(fx - s * 1.5, fy + s * 0.4); ctx.lineTo(fx + s * 0.2, fy - s * 0.8); ctx.lineTo(fx + s * 0.9, fy + s * 0.1); ctx.lineTo(fx - s * 0.1, fy + s * 0.9); ctx.closePath(); ctx.fill();
      if(i % 3 === 0){ ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(fx, fy, 1.4 + q2 * 1.4, 0, TAU); ctx.stroke(); }
    }
    // v63 : la glace : de grands reflets en biais et de courtes fêlures (plus de longs traits d'un bord à l'autre)
    ctx.fillStyle = 'rgba(255,255,255,0.1)';
    for(let i = 0; i < (w + h) / 70; i++){ const q = hash(p.seed + i * 13 + 2); if(q > 0.55) continue; const bx = x - h * 0.5 + i * 70 + q * 30;
      ctx.beginPath(); ctx.moveTo(bx, y + h); ctx.lineTo(bx + h * 0.5, y); ctx.lineTo(bx + h * 0.5 + 8 + q * 14, y); ctx.lineTo(bx + 8 + q * 14, y + h); ctx.closePath(); ctx.fill(); }
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for(let i = 0; i < (w * h) / 16000; i++){
      const q = hash(p.seed + i * 5), q2 = hash(p.seed + i * 7 + 3), cx = x + 8 + q * (w - 30), cy = y + 14 + q2 * Math.max(1, h - 28), L = 14 + q * 20;
      const a = [[cx, cy], [cx + L * 0.3, cy + 3 + q2 * 3], [cx + L * 0.65, cy + 1 - q * 3], [cx + L, cy + 4]];
      ctx.strokeStyle = rgba(th.line, 0.16); ctx.lineWidth = 1;
      ctx.beginPath(); a.forEach(([u, v], k) => k ? ctx.lineTo(u, v + 1.1) : ctx.moveTo(u, v + 1.1)); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.32)';
      ctx.beginPath(); a.forEach(([u, v], k) => k ? ctx.lineTo(u, v) : ctx.moveTo(u, v)); ctx.stroke();
    }
  } else if(deco === 'sky'){
    // v0.10.01 : pierre de nuage : de gros bouillons nacrés, un croissant clair du côté du soleil
    for(let i = 0; i < (w * h) / 1500; i++){
      const q = hash(p.seed + i * 13 + 4), q2 = hash(p.seed + i * 17 + 6), bx = x + q * w, by = y + 14 + q2 * h, R = 10 + q * 13;
      const g = ctx.createRadialGradient(bx + L.x * R * 0.5, by + L.y * R * 0.5, 1, bx, by, R * 1.5); g.addColorStop(0, 'rgba(255,240,255,0.26)'); g.addColorStop(1, 'rgba(255,240,255,0)');
      ctx.fillStyle = g; ctx.fillRect(bx - R * 1.5, by - R * 1.5, R * 3, R * 3);
    }
    // v63 : plus de triangles roses plantés dans la pierre ; des veines claires et de petites étincelles
    ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    for(let i = 0; i < h / 60; i++){ const q = hash(p.seed + i * 7), cy = y + 20 + i * 60; if(q > 0.6) continue;
      ctx.beginPath(); ctx.moveTo(x + 4, cy); ctx.quadraticCurveTo(x + w * 0.5, cy + 8 - q * 16, x + w - 4, cy + 6 * q); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,230,250,0.5)';
    if(PL_PASS > 0) for(let i = 0; i < (w * h) / 2400; i++){ const q = hash(p.seed + i * 3 + 1), q2 = hash(p.seed + i * 5 + 2); star(x + 6 + q * (w - 12), y + 10 + q2 * Math.max(1, h - 20), 1.4 + q * 1.2, q * 3); }
  } else if(deco === 'nest'){
    // v0.10.01 : écorce : sillons sombres et arêtes claires qui serpentent, quelques nœuds
    ctx.lineCap = 'round';
    for(let i = 0; i < w / 8; i++){
      const q = hash(p.seed + i), xx = x + 3 + i * 8 + q * 4;
      for(let yy = y - 10 + q * 30, j = 0; yy < y + h; j++){
        const l = 34 + hash(p.seed + i * 7 + j * 3) * 60, b = (hash(p.seed + i * 5 + j) - 0.5) * 6;
        ctx.strokeStyle = 'rgba(26,11,8,0.32)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(xx, yy); ctx.quadraticCurveTo(xx + b, yy + l / 2, xx + b * 0.3, yy + l); ctx.stroke();
        ctx.strokeStyle = rgba(L.col, 0.2); ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(xx + 2, yy + 2); ctx.quadraticCurveTo(xx + 2 + b, yy + l / 2, xx + 2 + b * 0.3, yy + l - 3); ctx.stroke();
        yy += l + 8;
      }
    }
    if(w > 26) for(let i = 0; i < h / 130; i++){
      const q = hash(p.seed + i * 41 + 3), nx = x + 12 + q * (w - 24), ny = y + 34 + i * 130 + q * 40; if(ny > y + h - 12) break;
      ctx.fillStyle = '#4a2d1c'; ctx.beginPath(); ctx.ellipse(nx, ny, 5.5, 8, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(24,10,6,0.7)'; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.strokeStyle = rgba(L.col, 0.32); ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(nx, ny, 3, 4.8, 0, 0, TAU); ctx.stroke();
    }
  }
  // v63 : plus de petits cristaux roses dessinés dans la pierre des murs de la grotte (ils semblaient flotter) ;
  // à la place, des fissures et des éclats
  if(deco === 'cave'){ if(PL_PASS > 0) caveCracks(p, x, y, w, h, th); }
  else if(deco === 'hills'){
    ctx.fillStyle = rgba(th.line, 0.16);
    for(let i = 0; i < (w * h) / 700; i++){ const q = hash(p.seed + i * 5), q2 = hash(p.seed + i * 9 + 1); ctx.beginPath(); ctx.ellipse(x + 4 + q * (w - 8), y + 10 + q2 * (h - 14), 2 + q, 1.3, 0, 0, TAU); ctx.fill(); }
  }
  }
  if(dyn2){
  if(deco === 'fortress' || deco === 'ascent'){
    const glow = 0.4 + 0.3 * Math.sin(frame * 0.05 + p.seed);
    ctx.strokeStyle = rgba(th.crack, glow); ctx.lineWidth = 1.3; ctx.beginPath();
    for(let i = 0; i < h / 60; i++){ const q = hash(p.seed + i * 13), cx = x + 6 + q * (w - 12), cy = y + 10 + i * 60, s = q < 0.5 ? 1 : -1; ctx.moveTo(cx, cy); ctx.lineTo(cx + 3 * s, cy + 7); ctx.lineTo(cx - 1.5 * s, cy + 13); ctx.lineTo(cx + 2 * s, cy + 24); }
    ctx.stroke();
  } else if(deco === 'night'){
    const ga = ctx.globalAlpha, cull = PL_PASS === 2 && !p.hang; ctx.fillStyle = 'rgb(255,224,140)';
    for(let i = 0; i < (w * h) / 900; i++){ const q = hash(p.seed + i * 7), q2 = hash(p.seed + i * 11 + 3), sx = x + 4 + q * (w - 8), sy = y + 8 + q2 * (h - 12);
      if(cull && !onView(sx, sy, 0, 0, 16)) continue;
      ctx.globalAlpha = ga * (0.25 + 0.35 * Math.abs(Math.sin(frame * 0.03 + q * 9))); star(sx, sy, 1.3 + q * 1.2, q * 3); }
    ctx.globalAlpha = ga;
  }
  }
  if(stat3){
  // v64 : pas de lumière / d'ombre sur un côté soudé à un autre bloc (p._jn, voir platJoins) : la jointure ne se voit plus
  platVolume(x, y, w, h, WR, deco, p._jn | 0, gradY(p, y), gradH(p, h), true, !!p.hang);
  }
  ctx.restore();
  }
  if(stat3 && !SEAM_NOLINE){
    rr(x, y, w, h, 6); ctx.strokeStyle = th.line; ctx.lineWidth = 1.7; ctx.stroke();
    platCap(p, x, y, w, th, deco);
    if(deco === 'sky') cloudFringe(p, x, y, w, h);
    else if(deco === 'ice') icicles(p, x, y, w, h);
  }
  if(!SEAM_NOLINE && (PL_PASS === 0 || PL_PASS === 4)){
    if(deco === 'hills') grassTufts(p, x, y, w, th);
    else if(deco === 'cave') crystalsOn(p, x, y, w, th);
  }
}

// wooden gate: planks with iron bands, cracks as it takes hits
function drawGate(p, x, y, w, h){
  // v0.10.01 : gardée en image (08b) : une teinte par planche, veines, ferrures bombées avec leur ombre
  objSpr('grille' + w + 'x' + h, x, y, [-2, -2, w + 4, h + 4], L => {
    rr(0, 0, w, h, 3); ctx.fillStyle = '#a0662f'; ctx.fill(); ctx.save(); ctx.clip();
    for(let xx = -1, i = 0; xx < w; xx += 9, i++){
      const q = hash(i * 7 + 2); ctx.fillStyle = q < 0.5 ? `rgba(255,214,150,${0.3 * (0.5 - q) + 0.04})` : `rgba(60,26,8,${0.34 * (q - 0.5)})`; ctx.fillRect(xx, 0, 9, h);
      ctx.fillStyle = 'rgba(52,26,11,0.75)'; ctx.fillRect(xx + 8.4, 0, 1.1, h); ctx.fillStyle = 'rgba(255,224,176,0.28)'; ctx.fillRect(L.x > 0.1 ? xx + 7.3 : xx + 9.5, 0, 0.9, h);
      ctx.strokeStyle = 'rgba(62,30,12,0.32)'; ctx.lineWidth = 0.7; for(let yy = 6 + q * 20; yy < h; yy += 30){ ctx.beginPath(); ctx.moveTo(xx + 3 + q * 3, yy); ctx.quadraticCurveTo(xx + 2 + q * 4, yy + 8, xx + 4 + q * 2, yy + 17); ctx.stroke(); }
    }
    ctx.restore(); boiteVolume(0, 0, w, h, 3, L);
    for(let yy = 14; yy < h - 6; yy += 34){
      ctx.fillStyle = rgba(L.ombre, 0.45); ctx.fillRect(0, yy + 5, w, 2);
      ctx.fillStyle = gradV(yy, yy + 5, '#8f94b4', '#565a7a', '#33364f'); ctx.fillRect(0, yy, w, 5);
      for(let xx = 4; xx < w - 2; xx += 9){ ctx.fillStyle = '#2b2d45'; ctx.beginPath(); ctx.arc(xx + 0.3, yy + 2.9, 1.5, 0, TAU); ctx.fill(); ctx.fillStyle = '#c3c8e0'; ctx.beginPath(); ctx.arc(xx, yy + 2.4, 1.1, 0, TAU); ctx.fill(); }
    }
    rr(0, 0, w, h, 3); ctx.strokeStyle = '#3a1f0e'; ctx.lineWidth = 1.6; ctx.stroke();
  }, true);
  if(p.flash > 0){ ctx.fillStyle = 'rgba(255,226,184,0.8)'; rr(x, y, w, h, 3); ctx.fill(); }
  ctx.save();
  const dmg = 1 - p.hp / Math.max(1, p.maxHp);
  if(dmg > 0){
    rr(x, y, w, h, 3); ctx.clip();
    ctx.strokeStyle = '#2a1408'; ctx.lineWidth = 1.4 + dmg;
    ctx.beginPath(); ctx.moveTo(x + w * 0.3, y + h * 0.2); ctx.lineTo(x + w * 0.55, y + h * 0.42); ctx.lineTo(x + w * 0.35, y + h * 0.6);
    if(dmg > 0.5){ ctx.moveTo(x + w * 0.7, y + h * 0.5); ctx.lineTo(x + w * 0.45, y + h * 0.72); ctx.lineTo(x + w * 0.62, y + h * 0.9); }
    ctx.stroke();
  }
  ctx.restore();
  // v63 : la porte au cadenas : chaînes et cadenas à la place de la cible (05e_cadenas.js)
  if(p.lock){ drawLock(p, x, y, w, h); return; }
  // a target mark so it reads as "shoot me"
  const pulse = 0.5 + 0.5 * Math.sin(frame * 0.12);
  ctx.strokeStyle = `rgba(255,214,90,${0.45 + 0.4 * pulse})`; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, 6 + pulse, 0, TAU); ctx.moveTo(x + w / 2 - 10, y + h / 2); ctx.lineTo(x + w / 2 + 10, y + h / 2); ctx.moveTo(x + w / 2, y + h / 2 - 10); ctx.lineTo(x + w / 2, y + h / 2 + 10); ctx.stroke();
}

// tremblement d'une plateforme fragile / d'une planche qui va lâcher (le ressort posé dessus tremble pareil)
function platJitter(p){
  if(p.crumble && p.cT > 0) return (hash(frame * 7 + (p.x | 0)) - 0.5) * (1 + p.cT / 14);
  if(p.fall && !p.loose && p.fT > 0) return (hash(frame * 7 + (p.x | 0)) - 0.5) * (1.5 + p.fT / 8);
  return 0;
}
let PLATEAU_ID = 0;
function drawPlatform(p){
  if(p.gone) return;
  const th = theme();
  let x = ix(p);
  const y = iy(p), w = p.w, h = p.h;
  if(p.ouv && opSol(p, x, y, w, h, th)) return;   // l'ouverture du chapitre 1 (12b)
  x += platJitter(p);
  if(p.appear >= 1 && !p.pulley && !p.gate && !p.glass && !p.slick && !p.move && !p.crumble && !p.fall && platCached(p, x, y, w, h, th)) return;
  ctx.save();
  if(p.appear < 1){
    const s = Math.max(0.01, easeOutBack(p.appear));
    ctx.translate(x + w / 2, y + h / 2); ctx.scale(s, s); ctx.translate(-(x + w / 2), -(y + h / 2));
  }
  if(p.gate) drawGate(p, x, y, w, h);
  else if(p.glass) drawGlass(p, x, y, w, h);
  else if(p.slick) drawSlick(p, x, y, w, h, th);
  else if(p.solid){
    // a pillar hanging from above is drawn upside down: its cap is on its free (lower) end
    if(p.hang){ ctx.save(); ctx.translate(0, y + h / 2); ctx.scale(1, -1); ctx.translate(0, -(y + h / 2)); drawWall(p, x, y, w, h, th); ctx.restore(); }
    else drawWall(p, x, y, w, h, th);
    if(p.ice) iceTop(x, y, w);
  }
  else if(p.move) drawMover(p, x, y, w, h, th);
  else if(p.crumble) drawCrumble(p, x, y, w, h);
  else if(p.fall) drawPlank(p, x, y, w, h);
  else {
    // v0.10.01 (perf) : plateau de contrepoids : gardé en image lui aussi (avant : tout redessiné à chaque image)
    if(p.pulley && PL_M && p.appear >= 1 && !SOLID_MID(decoOf())){
      objSpr('plateau' + (p._pid || (p._pid = ++PLATEAU_ID)) + '|' + w + 'x' + h + decoOf(), x, y, [-PL_PAD, -PL_PAD, w + 2 * PL_PAD, h + 2 * PL_PAD], () => { ctx.translate(-x, -y); PL_PASS = 1; drawSolid(p, x, y, w, h, th); });
      PL_PASS = 4; drawSolid(p, x, y, w, h, th); PL_PASS = 0;
    } else drawSolid(p, x, y, w, h, th);
    if(p.ice) iceTop(x, y, w);
  }
  ctx.restore();
}

// v64 : deux blocs fixes qui se chevauchent ou se touchent se fondent en une seule masse de décor. Le bord de l'un,
// quand il passe dans le corps de l'autre, est recouvert par une fine bande de ce corps (le même dessin, redessiné
// sous un découpage). Collés côte à côte : chaque côté de la jointure reçoit son propre corps, pris un peu plus loin
// à l'intérieur (décalé), pour effacer les deux contours. Le dessus (herbe, mousse, neige) n'est jamais recouvert.
const SEAM_IN = 4, SEAM_SHIFT = 12;
function platStill(p){
  return !p.gone && !(p.appear < 1) && !p.pulley && !p.mech && !p.gate && !p.glass && !p.slick && !p.move && !p.crumble && !p.fall && !p.lift && !p.free && !p.loose;
}
const capT = p => p.hang ? 2 : 5, capB = p => p.hang ? 5 : 1;
// redessine P (décalé de dx, dy) seulement dans le rectangle [x0, x1] × [y0, y1]
function seamPatch(P, dx, dy, x0, y0, x1, y1){
  if(x1 - x0 < 0.5 || y1 - y0 < 0.5 || !onView(x0, y0, x1 - x0, y1 - y0, 8)) return;
  const keep = PL_M;
  ctx.save();
  ctx.beginPath(); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.clip();
  if(dx || dy) ctx.translate(dx, dy);
  PL_M = ctx.getTransform();   // la plateforme en cache se pose d'après PL_M (voir platCached)
  try{ drawPlatform(P); } finally { PL_M = keep; ctx.restore(); }
}
// v64 : SEAM_NOLINE = dessiner un bloc sans contour, coins carrés, sans rebord (son « corps » seul) : sert à prolonger
// le corps d'un bloc jusqu'à son bord, par-dessus son propre contour, à une jointure. Gardé dans son propre cache (_sprN).
let SEAM_NOLINE = false;
function seamBody(P, x0, y0, x1, y1){
  if(x1 - x0 < 0.5 || y1 - y0 < 0.5 || !onView(x0, y0, x1 - x0, y1 - y0, 8)) return;
  const keep = P._spr;
  P._spr = P._sprN; SEAM_NOLINE = true;
  try{ seamPatch(P, 0, 0, x0, y0, x1, y1); }
  finally { SEAM_NOLINE = false; P._sprN = P._spr; P._spr = keep; }
}
function seamLine(x0, x1, y){
  ctx.strokeStyle = theme().line; ctx.lineWidth = 1.7;
  ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
}
// A et B : deux blocs fixes ; traite les bords de B qui passent dans A, et B collé à droite de A
// chevauchement : W (le bloc dont le dessus est le plus haut) garde toute sa forme (L est découpé autour, voir
// platJoins / drawPlatformCut) ; L recouvre seulement les bords de W qui passent dans son corps.
function seamOverlap(W, L){
  const wL = W.x, wR = W.x + W.w, wT = W.y, wB = W.y + W.h, lL = L.x, lR = L.x + L.w, lT = L.y, lB = L.y + L.h;
  if(!(lL < wR - SEAM_IN && lR > wL + SEAM_IN && lT < wB - SEAM_IN && lB > wT + SEAM_IN)) return;
  const ly0 = lT + capT(L), ly1 = lB - capB(L), lx0 = lL + 2, lx1 = lR - 2;
  // v0.10.01 : bas de W à 2 à 4 px au-dessus du bas de L : traité aussi (avant, seulement à plus de 4 px : le bas arrondi
  // de W restait dessiné juste au-dessus du bas de L, « bloc dédoublé » de 3-3)
  const inLX = e => e > lL + SEAM_IN && e < lR - SEAM_IN, inLY = e => e > ly0 && e < lB - 2;
  // de part et d'autre du bord de W : le corps de L dehors, le corps de W (sans contour, coins carrés) dedans ;
  // le contour et le coin rond de W disparaissent là où L le touche
  const bot = Math.abs(wB - lB) <= 2;
  const vy0 = ly0, vy1 = Math.min(ly1, wB + 5), wy0 = Math.max(ly0, wT + capT(W)), wy1 = Math.min(ly1, wB);
  if(inLX(wL)){
    seamPatch(L, 0, 0, wL - 5, vy0, wL + 1, vy1);
    seamBody(W, wL - 0.5, wy0, wL + 8, wy1);
    if(bot && !L.hang && !W.hang) seamLine(wL - 5, wL + 8, wB);
  }
  if(inLX(wR)){
    seamPatch(L, 0, 0, wR - 1, vy0, wR + 5, vy1);
    seamBody(W, wR - 8, wy0, wR + 0.5, wy1);
    if(bot && !L.hang && !W.hang) seamLine(wR - 8, wR + 5, wB);
  }
  if(inLY(wB)){
    // un côté de W aligné sur celui de L (à 2 px près) : la bande va jusqu'au bord de L, puis le contour de L est
    // redessiné sur toute la hauteur du coin rond de W (sinon une encoche reste au coin)
    const sl = Math.abs(wL - lL) <= 2, sr = Math.abs(wR - lR) <= 2;
    const x0 = sl ? lL - 1 : Math.max(lx0, wL - 5), x1 = sr ? lR + 1 : Math.min(lx1, wR + 5);
    seamPatch(L, 0, 0, x0, wB - 1, x1, wB + 5);
    seamBody(W, Math.max(x0, wL - 0.5), wB - 8, Math.min(x1, wR + 0.5), wB - 0.5);
    const cy0 = Math.max(wB - 9, ly0);
    if(sl) seamPatch(L, 0, 0, lL - 3, cy0, Math.max(wL, lL) + 3, wB + 5);
    if(sr) seamPatch(L, 0, 0, Math.min(wR, lR) - 3, cy0, lR + 3, wB + 5);
  }
}
// collés côte à côte : B juste à droite de A ; chaque côté reçoit son propre corps pris SEAM_SHIFT plus loin
function seamSide(A, B){
  const aR = A.x + A.w, aT = A.y, aB = A.y + A.h, bL = B.x, bT = B.y, bB = B.y + B.h;
  if(Math.abs(bL - aR) > 2 || A.w <= 2 * SEAM_SHIFT || B.w <= 2 * SEAM_SHIFT) return;
  const y0 = Math.max(aT + capT(A), bT + capT(B)), y1 = Math.min(aB - capB(A), bB - capB(B)), m = (aR + bL) / 2;
  if(y1 - y0 <= 4) return;
  seamPatch(A, SEAM_SHIFT, 0, aR - 7, y0, m, y1);
  seamPatch(B, -SEAM_SHIFT, 0, m, y0, bL + 7, y1);
  if(!A.hang && !B.hang){
    if(aB <= bB) seamLine(aR - 7, m, aB);
    if(bB <= aB) seamLine(m, bL + 7, bB);
  }
  // (posés l'un sur l'autre : laissé tel quel, le rebord du dessous reste visible ; les dégradés verticaux des deux
  //  corps ne se raccordent pas, surtout dans la glace)
}
// v0.10.01 : le bloc qui garde sa forme quand deux blocs se chevauchent : celui dont le dessus est le plus haut ;
// dessus à la même hauteur (à 2 px près) : celui qui descend le plus bas, puis le plus large (avant : le dernier de la
// liste, et un petit bloc posé dans un grand avec le même dessus y était dessiné en entier, son bas arrondi en plein
// milieu du grand : le « bloc dédoublé »). Un bloc entièrement dans un autre n'est donc plus dessiné du tout.
function seamTop(A, B){
  if(Math.abs(A.y - B.y) > 2) return A.y < B.y ? A : B;
  const a = A.y + A.h, b = B.y + B.h;
  if(Math.abs(a - b) > 2) return a > b ? A : B;
  return A.w > B.w ? A : B;
}
// côtés soudés (p._jn : 1 = gauche, 2 = droite), calculés quand les blocs changent (nouvelle salle, éditeur)
const platFixed = p => !p.pulley && !p.mech && !p.bridge && !p.herse && !p.gate && !p.glass && !p.slick && !p.move && !p.crumble && !p.fall && !p.lift && !p.free;
let JOIN_SIG = 0;
function platJoins(){
  // signature des seuls blocs fixes : une plateforme qui bouge ne relance pas le calcul à chaque image
  // (v0.10 : un nombre au lieu d'une longue chaîne de texte fabriquée à chaque image)
  let sig = platforms.length;
  for(const p of platforms) if(platFixed(p)){ sig = Math.imul(sig, 31) + (p.x | 0) | 0; sig = Math.imul(sig, 31) + (p.y | 0) | 0; sig = Math.imul(sig, 31) + (p.w * 4 | 0) | 0; sig = Math.imul(sig, 31) + (p.h * 4 | 0) | 0; }
  if(sig === JOIN_SIG && platforms._jnDone) return;
  JOIN_SIG = sig; platforms._jnDone = true;
  const S = platforms.filter(platFixed);
  for(const p of platforms){ p._jn = 0; p._grid = false; p._cut = null; p._grp = p; }
  const root = p => { while(p._grp !== p) p = p._grp = p._grp._grp; return p; }, join = (a, b) => { a = root(a); b = root(b); if(a !== b) a._grp = b; };
  for(let i = 0; i < S.length; i++) for(let j = i + 1; j < S.length; j++){
    const A = S[i], B = S[j];
    if(B.x > A.x + A.w + 2 || B.x + B.w < A.x - 2 || B.y > A.y + A.h + 2 || B.y + B.h < A.y - 2) continue;
    for(const [P, Q] of [[A, B], [B, A]]){
      const pR = P.x + P.w, qR = Q.x + Q.w;
      // collés côte à côte (Q à droite de P), sur plus de 4 px de haut
      if(Math.abs(Q.x - pR) <= 2 && Math.min(P.y + P.h, Q.y + Q.h) - Math.max(P.y, Q.y) > 4){ P._jn |= 2; Q._jn |= 1; P._grid = Q._grid = true; join(P, Q); }
    }
    const W = seamTop(A, B), L = W === A ? B : A, wR = W.x + W.w, lR = L.x + L.w;
    if(!(L.x < wR - SEAM_IN && lR > W.x + SEAM_IN && L.y < W.y + W.h - SEAM_IN && L.y + L.h > W.y + SEAM_IN)) continue;
    if(W.x > L.x + SEAM_IN && W.x < lR - SEAM_IN){ W._jn |= 1; if(lR <= wR + 2) L._jn |= 2; }
    if(wR > L.x + SEAM_IN && wR < lR - SEAM_IN){ W._jn |= 2; if(L.x >= W.x - 2) L._jn |= 1; }
    W._grid = L._grid = true; join(W, L);
    // L n'est pas dessiné dans W (W garde sa forme et son contour) ; un bout de L qui finit dans W est coupé net à son bord
    // (même dessus ou même bas, à 2 px près : la coupe déborde un peu, pour que le rebord de L ne dépasse pas de W)
    const lB = L.y + L.h, wB = W.y + W.h;
    (L._cut || (L._cut = [])).push([L.x >= W.x - 2 ? W.x - 3 : W.x, Math.abs(L.y - W.y) <= 2 ? W.y - 4 : W.y, lR <= wR + 2 ? wR + 3 : wR, Math.abs(lB - wB) <= 2 ? wB + 4 : wB]);
  }
  // un groupe de blocs soudés partage un seul dégradé du haut vers le bas (_gy, _gh : haut et hauteur du groupe)
  const box = new Map();
  for(const p of S) if(p._grid){ const r = root(p), b = box.get(r) || {y0:Infinity, y1:-Infinity}; b.y0 = Math.min(b.y0, p.y); b.y1 = Math.max(b.y1, p.y + p.h); box.set(r, b); }
  for(const p of S) if(p._grid){ const b = box.get(root(p)); p._gy = b.y0; p._gh = b.y1 - b.y0; }
  for(const p of platforms) p._grp = null;
}
// dégradé vertical d'un bloc : le sien, ou celui de son groupe de blocs soudés (y = position dessinée)
const gradY = (p, y) => p._grid && !p.hang ? p._gy + (y - p.y) : y, gradH = (p, h) => p._grid && !p.hang ? p._gh : h;
function drawPlatformCut(p){
  if(!p._cut){ drawPlatform(p); return; }
  // v0.10.01 (Firefox) : ce qui reste autour des trous est dessiné en bandes rectangulaires (une découpe rectangulaire est gratuite).
  // Avant : un clip « evenodd » de tout l'écran, un masque de 3 millions de pixels refait au processeur à chaque image.
  const m = ctx.getTransform(), px = v => (Math.round(v * m.a + m.e) - m.e) / m.a, py = v => (Math.round(v * m.d + m.f) - m.f) / m.d;   // au pixel près : pas de raccord visible
  const X0 = Math.max(viewX - 24, ix(p) - 110), X1 = Math.min(viewX + W + 24, ix(p) + p.w + 110), Y0 = Math.max(viewY - 24, iy(p) - 110), Y1 = Math.min(viewY + H + 24, iy(p) + p.h + 110);
  const ys = [Y0, Y1]; for(const c of p._cut) for(const y of [c[1], c[3]]) if(y > Y0 && y < Y1) ys.push(y);
  ys.sort((a, b) => a - b);
  for(let i = 1; i < ys.length; i++){
    const y0 = ys[i - 1], y1 = ys[i]; if(y1 - y0 < 0.01) continue;
    const trous = p._cut.filter(c => c[1] < y1 && c[3] > y0).sort((a, b) => a[0] - b[0]);
    let x = X0;
    for(const c of [...trous, [X1, 0, X1]]){
      const x1 = Math.min(X1, c[0]), l = px(x1) - px(x), h = py(y1) - py(y0);
      if(l > 0 && h > 0){ ctx.save(); ctx.beginPath(); ctx.rect(px(x), py(y0), l, h); ctx.clip(); drawPlatform(p); ctx.restore(); }
      x = Math.max(x, c[2]);
    }
  }
}
function drawPlatSeams(){
  const S = [];
  for(const p of platforms) if(platStill(p) && onView(p.x, p.y, p.w, p.h, 20)) S.push(p);
  if(S.length < 2) return;
  for(let i = 0; i < S.length; i++) for(let j = i + 1; j < S.length; j++){
    const A = S[i], B = S[j];
    if(B.x > A.x + A.w + 2 || B.x + B.w < A.x - 2 || B.y > A.y + A.h + 2 || B.y + B.h < A.y - 2) continue;
    if(seamTop(A, B) === A) seamOverlap(A, B); else seamOverlap(B, A);
    seamSide(A, B); seamSide(B, A);
  }
}

// v54 : plateformes fixes (sol, murs, corniches) gardées en image, à la résolution de l'écran ;
// l'image est posée au pixel près, les détails animés sont redessinés par-dessus dans le bon ordre.
const PL_PAD = 18, PL_MAXPX = 4.2e6;
// tuiles des grandes plateformes : 1024 pixels de côté ; au plus PL_TILE_MAX pixels de tuiles en mémoire (≈ 200 Mo)
// v63 (perf) : le compte PL_TILE_PX est exact (il baisse quand des tuiles sont jetées : autre résolution, salle quittée) ;
// au plafond, on libère les tuiles vues il y a le plus longtemps au lieu de refuser les nouvelles. Avant, après 2 ou 3
// changements de qualité automatique dans une grande salle, le compteur dépassait le plafond et la fin de la salle était
// redessinée en entier à chaque image (le « lag vers 80 % du niveau »).
const PL_TILE = 1024, PL_TILE_MAX = 5e7;
let PL_TILE_ROOM = null, PL_TILE_PX = 0;
const PL_BIG = new Set();   // les caches en tuiles qui ont des tuiles cuites
// v63 (perf) : budget de cuisson en millisecondes par image (avant : 3 cuissons, quelle que soit leur taille) ; au moins
// une cuisson par image pour toujours avancer. PL_WARM : images « d'entrée de salle » où le budget est plus large
// (la salle apparaît dans le fondu, on précuit ce qui est autour du départ).
const PL_BAKE_MS = 2, PL_WARM_MS = 8;
let PL_BAKE_T0 = 0, PL_BAKE_N = 0, PL_TICK = 0, PL_WARM = 0, PL_ROOM = null, PL_LISTE = null;
function plBudgetLeft(){ return performance.now() - PL_BAKE_T0 < (PL_WARM > 0 ? PL_WARM_MS : PL_BAKE_MS); }
function plCanBake(){ return PL_BAKE_N === 0 || plBudgetLeft(); }
// début de drawWorld : nouvelle image (budget remis), nouvelle salle (on jette les tuiles et les bandes de l'ancienne)
function plFrame(){
  PL_BAKE_T0 = performance.now(); PL_BAKE_N = 0; PL_TICK++;
  if(PL_WARM > 0) PL_WARM--;
  if(platforms !== PL_LISTE){ PL_LISTE = platforms; plRend(); }   // autre salle, ou la même recommencée
  if(room !== PL_ROOM){
    PL_ROOM = room; PL_WARM = 30;
    plTileReset();
    for(const [k, b] of BANDS) if(b.room !== room) BANDS.delete(k);   // bandes de décor des salles quittées
  }
}
// une salle quittée (ou recommencée : chaque mort refait les plateformes) rend ses images tout de suite, sans attendre le ramasse-miettes : Firefox n'accepte que 200 canvas sur la carte
// graphique, et après quelques salles les nouveaux seraient dessinés au processeur, puis envoyés à la carte
const PL_CUITS = new Set();   // les plateformes qui ont des images
const tuileVide = t => { t.a.width = 0; if(t.b) t.b.width = 0; };
function plRend(tout){   // tout : même celles de la salle en cours (images perdues)
  const vide = c => { if(!c) return; for(const k of ['a', 'b', 'tot']) if(c[k]) c[k].width = 0; plTileDrop(c); vide(c.prev); };
  const ici = new Set(tout ? [] : platforms);
  for(const p of PL_CUITS) if(!ici.has(p)){ vide(p._spr); vide(p._sprN); p._spr = p._sprN = null; PL_CUITS.delete(p); }
}
toilesGardees(() => { plRend(true); plTileReset(); });
function plTileReset(){
  for(const c of PL_BIG){ for(const t of c.tiles.values()) tuileVide(t); c.tiles.clear(); }
  PL_BIG.clear(); PL_TILE_PX = 0; PL_TILE_ROOM = room;
}
// jette toutes les tuiles d'un cache (devenu inutile) et les retire du compte
function plTileDrop(c){
  if(!c || !c.big) return;
  for(const t of c.tiles.values()){ PL_TILE_PX -= t.px; tuileVide(t); }
  c.tiles.clear(); PL_BIG.delete(c);
}
// fait de la place pour need pixels : les tuiles qui n'ont pas servi depuis le plus longtemps partent d'abord
// (jamais celles de l'image en cours)
function plTileEvict(need){
  const all = [];
  for(const c of PL_BIG) for(const [id, t] of c.tiles) if(t.used !== PL_TICK) all.push([t.used, c, id, t]);
  all.sort((a, b) => a[0] - b[0]);
  for(const [, c, id, t] of all){
    if(PL_TILE_PX + need <= PL_TILE_MAX) break;
    c.tiles.delete(id); PL_TILE_PX -= t.px; tuileVide(t);
    if(!c.tiles.size) PL_BIG.delete(c);
  }
}
// tile : [tx, ty] = une tuile de PL_TILE pixels d'une grande plateforme (voir platCached), sinon toute la plateforme
function platBake(p, x, y, w, h, th, pass, S, deco, tile){
  let cw = Math.ceil((w + PL_PAD * 2) * S), ch = Math.ceil((h + PL_PAD * 2) * S), ox = 0, oy = 0;
  if(tile){ ox = tile[0] * PL_TILE; oy = tile[1] * PL_TILE; cw = Math.min(PL_TILE, cw - ox); ch = Math.min(PL_TILE, ch - oy); }
  else if(cw > IMG_MAX || ch > IMG_MAX || cw * ch > PL_MAXPX) return null;
  PL_CUITS.add(p);
  const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
  const g = toileCtx(cv), keep = ctx, kp = PL_PASS;
  ctx = g; PL_PASS = pass;
  try{
    g.setTransform(S, 0, 0, S, (PL_PAD - x) * S - ox, (PL_PAD - y) * S - oy);
    if(p.solid){
      if(p.hang){ g.translate(0, y + h / 2); g.scale(1, -1); g.translate(0, -(y + h / 2)); }
      drawWall(p, x, y, w, h, th);
    } else drawSolid(p, x, y, w, h, th);
  } finally { ctx = keep; PL_PASS = kp; }
  return cv;
}
// pose une image cuite (ou ses tuiles) ; r = agrandissement quand l'image vient d'une autre résolution (en attendant
// la nouvelle cuisson : un peu floue pendant quelques images, mais pas de plateforme redessinée en entier)
function plBlit(c, k, tiles, dx, dy, r){
  if(r === 1){
    if(tiles) for(const t of tiles) ctx.drawImage(t[k], dx + t.x, dy + t.y);
    else ctx.drawImage(c[k], dx, dy);
  } else if(tiles){
    for(const t of tiles){ const im = t[k]; ctx.drawImage(im, dx + t.x * r, dy + t.y * r, im.width * r, im.height * r); }
  } else { const im = c[k]; ctx.drawImage(im, dx, dy, im.width * r, im.height * r); }
}
// tuiles d'un cache en tuiles qui couvrent le rectangle (en pixels de son image) [x0, x1] × [y0, y1] ; null s'il en manque
// une (bake : de quoi la cuire, si le budget de l'image le permet)
function plTilesIn(c, cw, ch, x0, x1, y0, y1, bake){
  const t0 = Math.max(0, Math.floor(x0 / PL_TILE)), t1 = Math.min(Math.ceil(cw / PL_TILE) - 1, Math.floor(x1 / PL_TILE));
  const u0 = Math.max(0, Math.floor(y0 / PL_TILE)), u1 = Math.min(Math.ceil(ch / PL_TILE) - 1, Math.floor(y1 / PL_TILE));
  const vis = [];
  let miss = false;
  for(let ty = u0; ty <= u1; ty++) for(let tx = t0; tx <= t1; tx++){
    const id = tx + ty * 1000;
    let t = c.tiles.get(id);
    if(!t && bake && plCanBake()){
      PL_BAKE_N++;
      const P = bake;
      const a = platBake(P.p, P.x, P.y, P.w, P.h, P.th, 1, c.S, P.deco, [tx, ty]), b = c.mid ? platBake(P.p, P.x, P.y, P.w, P.h, P.th, 3, c.S, P.deco, [tx, ty]) : null;
      t = {a, b, x:tx * PL_TILE, y:ty * PL_TILE, px:a.width * a.height * (b ? 2 : 1), used:PL_TICK};
      if(PL_TILE_PX + t.px > PL_TILE_MAX) plTileEvict(t.px);
      c.tiles.set(id, t); PL_BIG.add(c); PL_TILE_PX += t.px;
    }
    if(!t){ miss = true; continue; }
    t.used = PL_TICK;
    vis.push(t);
  }
  return miss ? null : vis;
}
// warm : précuisson seulement (rien n'est dessiné) ; la plateforme peut être hors de l'écran
function platCached(p, x, y, w, h, th, warm){
  const m = PL_M;
  if(!m || m.b !== 0 || m.c !== 0 || m.a !== m.d || Math.abs(m.a - SCALE) > 1e-6) return false;
  if(!warm && (ctx.globalAlpha !== 1 || ctx.globalCompositeOperation !== 'source-over')) return false;
  const deco = decoOf(), S = m.a;
  const gk = deco + '|' + w + '|' + h + '|' + (deco === 'canyon' ? y : '') + '|' + (p._jn | 0) + (p._grid ? 'g' + (p.y - p._gy) + ',' + p._gh : '') + (SEAM_NOLINE ? 'n' : '');
  const key = S + '|' + gk;
  let c = p._spr;
  const mid = p.solid ? WALL_MID(deco) : SOLID_MID(deco);
  // v63 (vitesse) : une très grande plateforme (sol de 1000 × 500, mur de 1280 de haut…) ne tenait pas dans une seule
  // image à 2560 px de large : elle était redessinée en entier à chaque image (des milliers de petits motifs). Elle est
  // maintenant gardée en tuiles de PL_TILE pixels, cuites seulement quand elles passent à l'écran.
  const cw = Math.ceil((w + PL_PAD * 2) * S), ch = Math.ceil((h + PL_PAD * 2) * S);
  // v0.10.01 (perf) : un bloc long et mince (plus de 8192 px : sol de 3-3, tronc de l'arbre du Nid) passe aussi en tuiles ;
  // avant, trop long pour une image mais pas assez gros pour les tuiles, il était redessiné en entier à chaque image
  const big = cw * ch > PL_MAXPX || cw > IMG_MAX || ch > IMG_MAX;
  if(room !== PL_TILE_ROOM) plTileReset();
  if(!c || c.key !== key){
    if(c && c.fail === key) return false;
    // v63 (perf) : la résolution a changé (qualité automatique) : l'ancienne image est gardée (prev) et posée à la
    // nouvelle taille tant que la nouvelle n'est pas cuite ; les cuissons s'étalent sur plusieurs images
    const prev = c && !c.fail && c.gk === gk ? ((c.big ? c.tiles.size : c.a) ? c : c.prev) : null;
    if(c && c !== prev){ plTileDrop(c); if(c.prev && c.prev !== prev) plTileDrop(c.prev); }
    if(prev && prev.prev){ plTileDrop(prev.prev); prev.prev = null; }
    c = p._spr = big ? {key, gk, S, big:true, mid, tiles:new Map(), prev} : {key, gk, S, a:null, b:null, mid, prev};
  }
  // position au pixel près de l'écran (au plus un demi-pixel d'écart)
  const dx = Math.round(m.a * (x - PL_PAD) + m.e), dy = Math.round(m.d * (y - PL_PAD) + m.f);
  const sx = (dx - m.e) / m.a + PL_PAD, sy = (dy - m.f) / m.d + PL_PAD;
  const vw = ctx.canvas.width, vh = ctx.canvas.height;
  let src = c, vis = null, r = 1;
  if(c.big){
    // les tuiles visibles (cuites au besoin, dans le budget de l'image) ; précuisson : une demi-tuile autour de l'écran
    const mg = warm ? PL_TILE / 2 : 0;
    vis = plTilesIn(c, cw, ch, -dx - mg, vw - dx + mg, -dy - mg, vh - dy + mg, {p, x, y, w, h, th, deco});
    if(warm) return true;
    if(!vis) src = null;
  } else if(!c.a){
    if(plCanBake()){
      PL_BAKE_N++;
      const a = platBake(p, x, y, w, h, th, 1, S, deco), b = a && mid ? platBake(p, x, y, w, h, th, 3, S, deco) : null;
      if(!a || (mid && !b)){ plTileDrop(c.prev); p._spr = {fail:key}; return false; }
      c.a = a; c.b = b;
    } else src = null;
    if(warm) return true;
  } else if(warm) return true;
  if(src && c.prev){ plTileDrop(c.prev); c.prev = null; }   // la nouvelle image est prête : l'ancienne ne sert plus
  if(!src){
    // pas encore cuite : l'ancienne résolution, agrandie ou réduite, si elle couvre ce qui est à l'écran
    const q = c.prev;
    if(!q) return false;
    r = S / q.S;
    if(q.big){
      const qw = Math.ceil((w + PL_PAD * 2) * q.S), qh = Math.ceil((h + PL_PAD * 2) * q.S);
      vis = plTilesIn(q, qw, qh, -dx / r, (vw - dx) / r, -dy / r, (vh - dy) / r, null);
      if(!vis) return false;
    } else { if(!q.a) return false; vis = null; }
    src = q;
  }
  const flip = p.solid && p.hang;
  const dyn = pass => {
    PL_PASS = pass;
    if(flip){ ctx.save(); ctx.translate(0, sy + h / 2); ctx.scale(1, -1); ctx.translate(0, -(sy + h / 2)); }
    if(p.solid) drawWall(p, sx, sy, w, h, th); else drawSolid(p, sx, sy, w, h, th);
    if(flip) ctx.restore();
    PL_PASS = 0;
  };
  // le bloc complet : son image, ce qui vit dedans, l'image du dessus, ce qui vit dessus ; (X, Y) = son coin dans le canvas
  const tout = (m, X, Y) => {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0); plBlit(src, 'a', vis, X, Y, r); ctx.setTransform(m);
    if(src.mid){
      dyn(2);
      ctx.setTransform(1, 0, 0, 1, 0, 0); plBlit(src, 'b', vis, X, Y, r); ctx.setTransform(m);
    }
    dyn(4);
    if(p.ice) iceTop(sx, sy, w);
    ctx.restore();
  };
  if(LITE && !CANVAS_UI && (deco === 'fortress' || deco === 'ascent') && src === c && !c.big && cw * ch < BLOC_PX) blocLeger(p, c, dx, dy, m, tout);
  else tout(m, dx, dy);
  return true;
}
// v0.10.01 (petits PC) : effets légers, Forteresse et Ascension : un bloc et ses fissures qui rougeoient tiennent
// en une seule image, refaite une image sur huit (pas tous les blocs en même temps ; aussitôt si la vue a glissé de plus de
// 20 unités : ce qui est hors de l'écran n'y est pas peint), puis posée d'un coup. Au-delà de BLOC_PX pixels : comme avant
const BLOC_AGE = 8, BLOC_PX = 700000;
function blocLeger(p, c, dx, dy, m, tout){
  const t = Math.floor((frame + (p.seed | 0) % BLOC_AGE) / BLOC_AGE);
  if(!c.tot || c.totT !== t || Math.abs(c.totX - viewX) > 20 || Math.abs(c.totY - viewY) > 20){
    if(!c.tot){ c.tot = document.createElement('canvas'); c.tot.width = c.a.width; c.tot.height = c.a.height; c.totG = toileCtx(c.tot); }
    else { c.totG.setTransform(1, 0, 0, 1, 0, 0); c.totG.clearRect(0, 0, c.tot.width, c.tot.height); }
    const g = ctx; ctx = c.totG;
    try{ tout(new DOMMatrix([m.a, 0, 0, m.d, m.e - dx, m.f - dy]), 0, 0); } finally { ctx = g; }
    c.totT = t; c.totX = viewX; c.totY = viewY;
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(c.tot, dx, dy); ctx.setTransform(m);
}
// v63 (perf) : précuisson, à la fin de drawWorld, avec ce qui reste du budget de l'image : les plateformes fixes à moins
// d'un écran de la caméra (et, en entrant dans une salle, celles autour du départ) sont cuites avant d'arriver à l'écran
function platWarm(){
  if(!PL_M || !plBudgetLeft()) return;
  const th = theme();
  for(const p of platforms){
    if(p.gone || p.appear < 1 || p.gate || p.glass || p.slick || p.move || p.crumble || p.fall) continue;
    const x = ix(p), y = iy(p);
    if(!onView(x, y, p.w, p.h, W)) continue;
    const c = p._spr;
    if(c && c.S === PL_M.a && !c.big && c.a) continue;   // déjà cuite (test rapide, sans fabriquer la clé)
    platCached(p, x, y, p.w, p.h, th, true);
    if(!plBudgetLeft()) return;
  }
}

// slippery ice on top of a ledge
function iceTop(x, y, w){
  rr(x - 1, y - 3, w + 2, 7, 3); ctx.fillStyle = '#dff6ff'; ctx.fill();
  ctx.strokeStyle = '#5a8fb8'; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  const xa = viewX - 30, xb = viewX + W + 30;   // v0.10 (perf) : à l'écran seulement, les petites stalactites en un tracé
  for(let i = Math.max(0, Math.floor((xa - x) / 26) - 1); i < w / 26; i++){ const sx = x + 6 + i * 26 + ((frame * 0.4 + i * 9) % 18); if(sx > xb) break; if(sx < x + w - 8) ctx.fillRect(sx, y - 1.5, 6, 1.3); }
  ctx.beginPath();
  for(let i = Math.max(0, Math.floor((xa - x) / 40) - 1); i < w / 40; i++){ const ix0 = x + 14 + i * 40; if(ix0 > xb) break; ctx.moveTo(ix0 - 3, y + 4); ctx.lineTo(ix0, y + 9 + (i % 2) * 3); ctx.lineTo(ix0 + 3, y + 4); ctx.closePath(); }
  ctx.fillStyle = 'rgba(214,240,255,0.85)'; ctx.fill();
}

// an ice wall: translucent, cracked, it shatters when you dash into it
function drawGlass(p, x, y, w, h){
  // v0.10.01 : gardé en image (08b) : épaisseur de la glace, larges reflets, fêlures à lèvre claire
  objSpr('verre' + w + 'x' + h + '|' + p.seed, x, y, [-2, -2, w + 4, h + 4], L => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, 'rgba(214,244,255,0.9)'); g.addColorStop(0.5, 'rgba(140,206,240,0.8)'); g.addColorStop(1, 'rgba(96,160,214,0.88)');
    rr(0, 0, w, h, 4); ctx.fillStyle = g; ctx.fill(); ctx.save(); ctx.clip();
    for(let yy = -w; yy < h; yy += 46){ ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.moveTo(0, yy + w); ctx.lineTo(w, yy); ctx.lineTo(w, yy + 7); ctx.lineTo(0, yy + w + 7); ctx.fill(); ctx.fillRect(0, 0, 0, 0); ctx.beginPath(); ctx.moveTo(0, yy + w + 10); ctx.lineTo(w, yy + 10); ctx.lineTo(w, yy + 12); ctx.lineTo(0, yy + w + 12); ctx.fill(); }
    for(const [d, c] of [[1, 'rgba(255,255,255,0.7)'], [0, 'rgba(47,106,154,0.65)']]){ ctx.strokeStyle = c; ctx.lineWidth = 1;
      for(let i = 0; i < h / 40; i++){ const q = hash(p.seed + i * 7), cy = 12 + i * 40 + d; ctx.beginPath(); ctx.moveTo(w * q + d, cy); ctx.lineTo(w * 0.5 + d, cy + 9); ctx.lineTo(w * (1 - q) + d, cy + 20); ctx.stroke(); } }
    ctx.restore();
    rr(2.2, 2.2, w - 4.4, h - 4.4, 2.6); ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 1.2; ctx.stroke();
    boiteVolume(0, 0, w, h, 4, L, 0.8);
    rr(0, 0, w, h, 4); ctx.strokeStyle = '#2f6a9a'; ctx.lineWidth = 1.6; ctx.stroke();
  }, true);
  if(p.flash > 0){ ctx.fillStyle = '#ffffff'; rr(x, y, w, h, 4); ctx.fill(); }
  // a dash arrow so it reads as "dash into me"
  const pulse = 0.5 + 0.5 * Math.sin(frame * 0.12);
  const cx = x + w / 2, cy = y + Math.min(h / 2, 44);
  ctx.strokeStyle = `rgba(255,210,63,${0.5 + 0.45 * pulse})`; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for(const dx of [-4, 3]){ ctx.beginPath(); ctx.moveTo(cx + dx - 3, cy - 5); ctx.lineTo(cx + dx + 2, cy); ctx.lineTo(cx + dx - 3, cy + 5); ctx.stroke(); }
}

// polished stone: the tentacles can't stick to it
function drawSlick(p, x, y, w, h, th){
  // v0.10.01 : le poli est gardé en image (08b), éclairé du côté de la lumière du monde
  objSpr('lisse' + w + 'x' + h, x, y, [-3, -5, w + 6, h + 8], L => {
    const c = th.slick || '#7a8aa8', lit = shade(c, 0.22), sh = shade(c, -0.32);
    rr(0, 0, w, h, 6); ctx.fillStyle = L.x > 0.1 ? gradH2(0, w, sh, c, lit) : L.x < -0.1 ? gradH2(0, w, lit, c, sh) : gradH2(0, w, sh, lit, sh); ctx.fill();
    boiteVolume(0, 0, w, h, 6, L, 0.8);
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; rr(L.x > 0.1 ? w - w * 0.24 - 2 : w * 0.24, 8, Math.min(3, w * 0.12), Math.max(4, h - 16), 1.5); ctx.fill();
    rr(0, 0, w, h, 6); ctx.strokeStyle = th.line; ctx.lineWidth = 1.7; ctx.stroke();
    rr(-1, -2, w + 2, 6, 3); ctx.fillStyle = th.top; ctx.fill(); ctx.strokeStyle = th.line; ctx.lineWidth = 1.3; ctx.stroke();
  }, true);
  // les reflets qui descendent : une bande gardée en image, posée entre les bords (Firefox recalculait au processeur ces grandes
  // formes, à chaque image : 18 ms par image au Grand Sommet)
  ctx.save(); ctx.beginPath(); ctx.rect(x + 0.9, y + 4.6, w - 1.8, h - 5.5); ctx.clip();
  for(let yy = y - 60 + ((frame * 0.3) % 90); yy < y + h + 60; yy += 90) if(yy + 12 > y && yy - 26 < y + h && onView(x, yy - 26, w, 38, 8)) objSpr('reflet' + w, x, yy, [0, -27, w, 40], () => {
    ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(w, -26); ctx.lineTo(w, -14); ctx.lineTo(0, 12); ctx.closePath(); ctx.fill(); });
  ctx.restore();
}

// gravity orbs (touch: the world turns over) and gravity lines
function drawFlip(o){
  const k = o.t, col = POWER_COLORS.gravity;
  if(o.line && o.w > o.h){
    // a horizontal band: it pushes you away, towards the side its arrows point to
    const pulse = 0.5 + 0.5 * Math.sin(frame * 0.1);
    const gh = o.h + 12, ga = ctx.globalAlpha;
    ctx.globalAlpha = ga * Math.min(1, 0.28 + 0.12 * pulse + 0.4 * k); ctx.translate(0, o.y - 6);
    ctx.fillStyle = gradGarde('fh' + gh, () => gradV(0, gh, 'rgba(255,122,224,0)', 'rgba(255,122,224,1)', 'rgba(255,122,224,0)')); ctx.fillRect(o.x, 0, o.w, gh);
    ctx.translate(0, 6 - o.y); ctx.globalAlpha = ga;
    ctx.strokeStyle = `rgba(255,190,240,${0.6 + 0.3 * pulse})`; ctx.lineWidth = 1.6; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const cy = o.y + o.h / 2, d = o.set ? (o.set > 0 ? 1 : -1) : 0;
    for(let xx = o.x + 16; xx < o.x + o.w - 8; xx += 38){
      const ph = Math.sin(frame * 0.12 + xx * 0.05) * 1.5, dd = d || (Math.floor((xx - o.x) / 38) % 2 ? 1 : -1);
      ctx.beginPath(); ctx.moveTo(xx - 5, cy - dd * 2.5 + ph * dd); ctx.lineTo(xx, cy + dd * 2.5 + ph * dd); ctx.lineTo(xx + 5, cy - dd * 2.5 + ph * dd); ctx.stroke();
    }
    return;
  }
  if(o.line){
    const pulse = 0.5 + 0.5 * Math.sin(frame * 0.1);
    const ga = ctx.globalAlpha;
    ctx.globalAlpha = ga * Math.min(1, 0.42 + 0.12 * pulse + 0.4 * k); ctx.translate(o.x, 0);
    ctx.fillStyle = gradGarde('fv' + o.w, () => gradH2(0, o.w, 'rgba(255,122,224,0)', 'rgba(255,90,210,1)', 'rgba(255,122,224,0)')); ctx.fillRect(0, o.y, o.w, o.h);
    ctx.translate(-o.x, 0); ctx.globalAlpha = ga;
    ctx.fillStyle = `rgba(255,255,255,${0.5 + 0.3 * pulse})`; ctx.fillRect(o.x + o.w / 2 - 0.75, o.y, 1.5, o.h);
    for(let i = 0; i < o.h / 60; i++){ const sy = o.y + ((i * 60 + frame * 1.2) % o.h); ctx.fillStyle = 'rgba(255,230,250,0.8)'; star(o.x + o.w / 2 + Math.sin(sy * 0.05) * 6, sy, 2.2, frame * 0.05); }
    ctx.strokeStyle = `rgba(120,10,90,${0.55 + 0.3 * pulse})`; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const cx = o.x + o.w / 2;
    for(let yy = o.y + 14; yy < o.y + o.h - 8; yy += 34){
      const up = o.set ? o.set < 0 : Math.floor((yy - o.y) / 34) % 2 === 0, ph = Math.sin(frame * 0.1 + yy * 0.05) * 2;
      ctx.beginPath();
      if(up){ ctx.moveTo(cx - 5, yy + 3 + ph); ctx.lineTo(cx, yy - 2 + ph); ctx.lineTo(cx + 5, yy + 3 + ph); }
      else { ctx.moveTo(cx - 5, yy - 3 + ph); ctx.lineTo(cx, yy + 2 + ph); ctx.lineTo(cx + 5, yy - 3 + ph); }
      ctx.stroke();
    }
    return;
  }
  const cx = o.cx, cy = o.cy + Math.sin(frame * 0.06 + o.cx) * 2;
  softGlow(cx, cy, 30, 30, '255,122,224', 0.35 + 0.35 * k + 0.1 * Math.sin(frame * 0.08));
  ctx.save(); ctx.translate(cx, cy);
  ctx.rotate(frame * 0.02);
  ctx.strokeStyle = rgba(col, 0.7); ctx.lineWidth = 1.4; ctx.setLineDash([4, 4]);
  ctx.beginPath(); ctx.arc(0, 0, 14 + k * 8, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
  ctx.restore();
  ctx.save(); ctx.translate(cx, cy); ctx.scale(1 + k * 0.21, 1 + k * 0.21);
  objSpr('orbe', 0, 0, [-12, -12, 24, 24], L => {   // v0.10.01 : une bille de verre, éclairée du bon côté
    const g = ctx.createRadialGradient(L.x * 4, L.y * 4, 1, 0, 0, 10);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.42, '#ffb8f0'); g.addColorStop(1, '#b8359c');
    ctx.beginPath(); ctx.arc(0, 0, 9.5, 0, TAU); ctx.fillStyle = g; ctx.fill(); formShade(0, 0, 9.3, 9.3, 0.7);
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.ellipse(L.x * 4.5, L.y * 5.6, 2.6, 1.3, Math.atan2(L.y, L.x) + Math.PI / 2, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(0, 0, 9.5, 0, TAU); ctx.strokeStyle = '#5a0f4a'; ctx.lineWidth = 1.3; ctx.stroke();
  });
  ctx.restore();
  // arrows: up and down (or only the direction it forces)
  ctx.strokeStyle = '#5a0f4a'; ctx.lineWidth = 1.7; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const arrow = d => { ctx.beginPath(); ctx.moveTo(cx - 3.2, cy + d * 1.2); ctx.lineTo(cx, cy + d * 4.6); ctx.lineTo(cx + 3.2, cy + d * 1.2); ctx.stroke(); };
  if(!o.set || o.set > 0) arrow(1);
  if(!o.set || o.set < 0) arrow(-1);
  if(!o.armed){ ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.beginPath(); ctx.arc(cx, cy, 11, 0, TAU); ctx.fill(); }
}

// an elliptical glow that fades out on every side (no hard edges)
// v54 : le dégradé est dessiné une fois par couleur dans une petite image (intensité 1), puis posé à la bonne taille
// avec globalAlpha = a (même résultat : les arrêts du dégradé sont proportionnels à a)
const GLOW_SPR = new Map(), GLOW_R = 128;
toilesGardees(() => GLOW_SPR.clear());
function glowSprite(rgb, lin){
  const key = lin ? 'lin|' + rgb : rgb;
  let c = GLOW_SPR.get(key);
  if(c) return c;
  c = document.createElement('canvas'); c.width = c.height = GLOW_R * 2;
  const g = toileCtx(c), gr = g.createRadialGradient(GLOW_R, GLOW_R, 0, GLOW_R, GLOW_R, GLOW_R);
  const col = rgb[0] === '#' ? hexRGB(rgb).join(',') : rgb;
  gr.addColorStop(0, `rgba(${col},1)`); if(!lin) gr.addColorStop(0.45, `rgba(${col},0.5)`); gr.addColorStop(1, `rgba(${col},0)`);
  g.fillStyle = gr; g.fillRect(0, 0, GLOW_R * 2, GLOW_R * 2);
  GLOW_SPR.set(key, c);
  return c;
}
function softGlow(cx, cy, rx, ry, rgb, a){
  if(a <= 0.003) return;
  if(LITE && rx > 160 && !CANVAS_UI && theme().dark) return;   // effets légers : les très larges lueurs (lave) sont déjà dans la carte de lumière (08e)
  if(a <= 1 && rx > 0 && ry > 0){
    const ga = ctx.globalAlpha;
    ctx.globalAlpha = ga * a;
    // effets légers : l'image du dégradé est posée sans lissage (cinq à dix fois moins cher sans carte graphique ; un dégradé
    // aussi doux n'a pas de détail à lisser)
    const li = ctx.imageSmoothingEnabled; if(LITE) ctx.imageSmoothingEnabled = false;
    ctx.drawImage(glowSprite(rgb), cx - rx, cy - ry, rx * 2, ry * 2);
    ctx.imageSmoothingEnabled = li;
    ctx.globalAlpha = ga;
    return;
  }
  ctx.save();
  ctx.translate(cx, cy); ctx.scale(rx / ry, 1);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, ry);
  g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(0.45, `rgba(${rgb},${a * 0.5})`); g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g; ctx.fillRect(-ry, -ry, ry * 2, ry * 2);
  ctx.restore();
}

// lava bubbles swell on the surface, then pop into two droplets
function lavaBubbles(n, at, seed){
  if(LITE && !CANVAS_UI) n = Math.ceil(n / 2);   // effets légers : une bulle sur deux
  for(let i = 0; i < n; i++){
    const ph = (frame * 0.012 + hash(i * 31 + seed)) % 1;
    const [bx, by] = at(i);
    if(ph < 0.82){
      const r = 0.8 + ph * 3.2;
      ctx.fillStyle = `rgba(255,214,120,${0.75 - ph * 0.4})`;
      ctx.beginPath(); ctx.arc(bx, by + 1 - r * 0.4, r, Math.PI, 0); ctx.fill();
      ctx.fillStyle = 'rgba(255,250,220,0.75)';
      ctx.beginPath(); ctx.arc(bx - r * 0.35, by - r * 0.55, Math.max(0.5, r * 0.25), 0, TAU); ctx.fill();
    } else {
      const k = (ph - 0.82) / 0.18;
      ctx.fillStyle = `rgba(255,236,170,${0.8 * (1 - k)})`;
      for(const s of [-1, 1]){ ctx.beginPath(); ctx.arc(bx + s * (2 + k * 5), by - 2 - k * 6 + k * k * 4, 1.1, 0, TAU); ctx.fill(); }
    }
  }
}

// v63 (perf) : le dégradé d'un bassin de lave, de 0 (surface − 3) à 43 px plus bas, créé une seule fois
let LAVA_POOL_GRAD = null;
function lavaPoolGrad(){
  if(!LAVA_POOL_GRAD){
    const g = LAVA_POOL_GRAD = ctx.createLinearGradient(0, 0, 0, 43);
    g.addColorStop(0, '#fff1a8'); g.addColorStop(0.12, '#ffb03a'); g.addColorStop(0.4, '#ff5a1f'); g.addColorStop(1, '#8a1408');
  }
  return LAVA_POOL_GRAD;
}
function drawLavaPool(s){
  const top = s.y + 1;
  const pulse = 0.85 + 0.15 * Math.sin(frame * 0.05 + s.x * 0.01);
  softGlow(s.x + s.w / 2, top, s.w / 2 + 34, 52, '255,120,40', 0.32 * pulse);
  // the pit cut into the ground, lit from below
  const bottom = room.h + 30;
  // v63 (perf) : seulement la partie du bassin qui est à l'écran (avant : toute sa largeur, un tableau neuf par image)
  const vx0 = Math.max(s.x, viewX - 20), vx1 = Math.min(s.x + s.w, viewX + W + 20);
  const X0 = s.x + 2, X1 = s.x + s.w - 2;
  // les points de la vague restent sur la même grille de 5 px qu'avant (rien ne bouge quand la caméra avance)
  const x0 = Math.max(X0, X0 + Math.floor((vx0 - X0) / 5) * 5), x1 = Math.min(X1, X0 + Math.ceil((vx1 - X0) / 5) * 5);
  // v0.10.01 (petits PC) : même image, deux fois moins de pixels peints. Le fond sombre ne se voit qu'au-dessus de la vague
  // (elle ne descend jamais plus bas que top + 2,6) et sur les deux bords : il n'est plus peint sous toute la lave ; et le
  // dégradé (43 px, puis sa dernière couleur) ne couvre plus que le haut : en dessous, un aplat de la même couleur
  // (un dégradé coûte bien plus cher qu'un aplat sans carte graphique ; les deux se recouvrent de 4 px : pas de couture)
  const yd = top + 3, yg = top + 40;
  ctx.fillStyle = '#2b0d0a'; ctx.fillRect(vx0, s.y - 3, vx1 - vx0, yd - s.y + 3);
  if(x0 > vx0) ctx.fillRect(vx0, yd - 1, x0 - vx0 + 1, bottom - yd + 1);   // (1 de plus : sous le bord adouci de la lave, comme avant)
  if(vx1 > x1) ctx.fillRect(x1 - 1, yd - 1, vx1 - x1 + 1, bottom - yd + 1);
  const wave = x => top + Math.sin(x * 0.06 + frame * 0.08) * 1.6 + Math.sin(x * 0.13 - frame * 0.05) * 1;
  const surf = () => { for(let x = x0; x < x1; x += 5) ctx.lineTo(x, wave(x)); ctx.lineTo(x1, wave(x1)); };
  ctx.beginPath(); ctx.moveTo(x0, Math.min(bottom, yg + 4));
  surf();
  ctx.lineTo(x1, Math.min(bottom, yg + 4)); ctx.closePath();
  // le tracé est déjà posé : le dégradé (gardé une fois pour toutes, de 0 à 43 px) suit la transformation du remplissage
  ctx.save(); ctx.translate(0, top - 3); ctx.fillStyle = lavaPoolGrad(); ctx.fill(); ctx.restore();
  if(bottom > yg){ ctx.fillStyle = '#8a1408'; ctx.fillRect(x0, yg, x1 - x0, bottom - yg); }
  // v63 : plaques de croûte refroidie qui dérivent lentement, veinées de lumière
  // v0.10.01 : croûte sombre au bord incandescent et coulées claires, dans une bande gardée en image (08b), posée sous la vague
  if(bottom > top + 4) laveCroute(x0, x1, top + 3);
  ctx.beginPath(); ctx.moveTo(x0, wave(x0) + 1.6); for(let x = x0; x < x1; x += 5) ctx.lineTo(x, wave(x) + 1.6); ctx.lineTo(x1, wave(x1) + 1.6);
  ctx.strokeStyle = 'rgba(255,224,120,0.6)'; ctx.lineWidth = 3; ctx.stroke();   // le bord lumineux
  ctx.strokeStyle = 'rgba(255,243,192,0.8)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(x0, wave(x0)); surf(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,170,90,0.55)';
  ctx.fillRect(s.x, s.y - 3, 2, top - s.y + 4); ctx.fillRect(s.x + s.w - 2, s.y - 3, 2, top - s.y + 4);
  const n = Math.max(1, Math.floor(s.w / 40));
  lavaBubbles(n, i => { const bx = s.x + 12 + (i + hash(i * 7 + (s.x | 0)) * 0.6) * (s.w - 24) / n; return [bx, wave(bx) + 1]; }, s.x | 0);
}

// v0.10.01 : une dent forgée = trois plans francs (face éclairée, tranche, face à l'ombre), des flancs un peu creusés, une base
// serrée dans une bague (ou prise dans la neige : glace du Glacier), une petite dent sombre derrière chaque creux. La matière
// change selon le monde : rouille, vert-de-gris, laiton, pointe chauffée à blanc près de la lave. Couleurs gardées par monde.
const SPIKE_COL = {}, SPIKE_USURE = {hills:'#a9673f', cave:'#3f9a8c', tower:'#a4553c', night:'#6d62a8', sky:'#d9a23c', canyon:'#bd6430', nest:'#93456a'};
function spikeCol(){
  const d = decoOf(); let c = SPIKE_COL[d];
  if(!c){
    const L = lumiere(d), gl = d === 'ice', feu = d === 'fortress' || d === 'ascent';
    const lit = gl ? '#ffffff' : mixHex('#f4f6ff', L.col, 0.3), sh = gl ? '#5f93d2' : mixHex('#6b7196', L.ombre, 0.22);
    c = SPIKE_COL[d] = {d, gl, feu, lit, sh, mid:gl ? '#bfe2fa' : mixHex(lit, sh, 0.52), fond:gl ? '#3f6db0' : mixHex('#474c6c', L.ombre, 0.35), line:gl ? '#173158' : '#1f2136',
      use:gl ? '#d9f2ff' : feu ? '#6e2a20' : SPIKE_USURE[d] || '#a4553c', bague:gl ? '#eef9ff' : d === 'sky' ? '#b98428' : mixHex('#565b7c', L.ombre, 0.3), bagueL:gl ? '#ffffff' : d === 'sky' ? '#ffe08a' : mixHex('#a3a9c8', L.col, 0.3),
      s:L.x > 0.1 ? 1 : -1, bas:L.y > 0};
  }
  return c;
}
// les dents d'une rangée, dans un repère à elle : x le long de la rangée, y négatif vers la pointe, 0 = la face du bloc.
// lit : le côté éclairé (-1 / 1) ; fixe : la base entre dans la pierre. Irrégularités tirées de hash (rien ne tremble).
function dentsPiques(n, sw, len, lit, fixe){
  const K = spikeCol(), k = Math.min(1, len / 11), by = fixe ? 2.5 : 0, T = [];
  for(let i = 0; i < n; i++){ const h = hash(i * 13 + n * 5); T.push([(i + 0.5) * sw + (hash(i * 7 + 3) - 0.5) * 0.9, -len - (h - 0.6) * 0.9 * k, h]); }
  // le second rang : de courtes dents sombres dans les creux
  ctx.fillStyle = K.fond; ctx.strokeStyle = K.line; ctx.lineWidth = 1; ctx.beginPath();
  for(let i = 1; i < n; i++){ const x = i * sw, h = (4.8 + hash(i * 11 + n) * 1.6) * k; ctx.moveTo(x - 2.6, by); ctx.lineTo(x + (hash(i * 5) - 0.5) * 0.8, -h); ctx.lineTo(x + 2.6, by); }
  ctx.fill(); ctx.stroke();
  // les lames : tous les contours, puis les plans par couleur (quatre tracés pour toute la rangée)
  const r = sw / 2 - 0.7, lame = g => { ctx.beginPath(); for(let i = 0; i < n; i++) g((i + 0.5) * sw, T[i][0], T[i][1], T[i][2]); };
  const corps = () => lame((c, tx, ty) => { ctx.moveTo(c - r, by); ctx.quadraticCurveTo(c - r * 0.52, ty * 0.42, tx, ty); ctx.quadraticCurveTo(c + r * 0.52, ty * 0.42, c + r, by); });
  corps(); ctx.strokeStyle = K.line; ctx.lineWidth = 1.8; ctx.stroke(); ctx.fillStyle = K.mid; ctx.fill();
  ctx.fillStyle = K.sh; lame((c, tx, ty) => { ctx.moveTo(c - lit * 0.6, by); ctx.lineTo(tx, ty); ctx.quadraticCurveTo(c - lit * r * 0.52, ty * 0.42, c - lit * r, by); }); ctx.fill();
  ctx.fillStyle = K.lit; lame((c, tx, ty) => { ctx.moveTo(c + lit * r * 0.36, by); ctx.lineTo(tx, ty); ctx.quadraticCurveTo(c + lit * r * 0.52, ty * 0.42, c + lit * r, by); }); ctx.fill();
  if(k < 0.6) return;
  // l'usure : rouille (ou givre) qui monte de la base, plus ou moins haut ; une ébréchure de temps en temps
  ctx.fillStyle = K.use; ctx.globalAlpha *= K.gl ? 0.7 : 0.55; lame((c, tx, ty, h) => { const m = 1.6 + h * 2.2; ctx.moveTo(c - r + 0.2, by); ctx.lineTo(c - r * 0.66, -m * 0.7); ctx.lineTo(c - r * 0.2, -m * 0.35); ctx.lineTo(c + r * 0.2, -m); ctx.lineTo(c + r * 0.62, -m * 0.5); ctx.lineTo(c + r - 0.2, by); }); ctx.fill(); ctx.globalAlpha /= K.gl ? 0.7 : 0.55;
  if(K.feu){ ctx.fillStyle = '#ff7a32'; lame((c, tx, ty) => { ctx.moveTo(tx, ty); ctx.lineTo(tx + 1.25, ty + 4.6); ctx.lineTo(tx, ty + 3.7); ctx.lineTo(tx - 1.25, ty + 4.6); }); ctx.fill(); ctx.fillStyle = '#ffe2a0'; lame((c, tx, ty) => { ctx.moveTo(tx, ty); ctx.lineTo(tx + 0.7, ty + 2.4); ctx.lineTo(tx - 0.7, ty + 2.4); }); ctx.fill(); }
  ctx.strokeStyle = K.line; ctx.lineWidth = 0.8; ctx.beginPath();
  for(let i = 0; i < n; i++) if(T[i][2] > 0.66){ const x = (i + 0.5) * sw + lit * r * 0.62, y = -len * (0.3 + T[i][2] * 0.12); ctx.moveTo(x + lit * 0.4, y); ctx.lineTo(x - lit * 1.4, y - 0.7); }
  ctx.stroke();
  // la base : une bague de fer par dent, ou un bourrelet de neige
  const bh = 2.1;
  ctx.beginPath();
  for(let i = 0; i < n; i++){ const c = (i + 0.5) * sw; if(K.gl){ ctx.moveTo(c + sw * 0.5, by); ctx.ellipse(c, by, sw * 0.5, 2.6 + T[i][2] * 1.5, 0, 0, Math.PI, true); } else { ctx.moveTo(c - r - 0.3, by); ctx.lineTo(c - r + 0.35, by - bh); ctx.lineTo(c + r - 0.35, by - bh); ctx.lineTo(c + r + 0.3, by); ctx.closePath(); } }
  ctx.fillStyle = K.bague; ctx.fill(); ctx.strokeStyle = K.line; ctx.lineWidth = K.gl ? 0.6 : 1; ctx.stroke();
  if(!K.gl){ ctx.strokeStyle = K.bagueL; ctx.lineWidth = 0.7; ctx.beginPath(); for(let i = 0; i < n; i++){ const c = (i + 0.5) * sw; ctx.moveTo(c - r + 0.9, by - bh + 0.75); ctx.lineTo(c + r - 0.9, by - bh + 0.75); } ctx.stroke(); }
}
// v0.10 (perf) : une rangée de piques sortie et immobile est gardée en image à la résolution de l'écran, posée au pixel près
// comme les plateformes (platCached). Avant : deux tracés par dent, à chaque image (des dizaines dans le Glacier).
// Le dessin direct reste pour celles qui poussent, clignotent ou voyagent sur une plateforme mobile.
const SPIKE_SPR = new Map();
toilesGardees(() => { SPIKE_SPR.clear(); for(const s of spikes) s._im = null; });
function spikeSprite(s, x0, y0, w, h, paint){
  const m = PL_M;
  if(!m || s.ride || ctx.globalAlpha !== 1 || m.b || m.c || m.a !== m.d || Math.abs(m.a - SCALE) > 1e-6 || w * m.a > 8000 || h * m.a > 8000) return false;
  const fk = spikeFixKey(s);
  if(!s._im || s._im.k !== m.a || s._im.w !== s.w || s._im.h !== s.h || s._im.f !== fk){
    const key = `${s.side || (s.down ? 'bas' : 'haut')}|${s.w}|${s.h}|${m.a}|${fk}|${spikeCol().d}`;
    let c = SPIKE_SPR.get(key);
    if(!c){
      if(SPIKE_SPR.size > 60) SPIKE_SPR.clear();
      const im = document.createElement('canvas'), keep = ctx; im.width = Math.ceil(w * m.a); im.height = Math.ceil(h * m.a);
      ctx = toileCtx(im); ctx.setTransform(m.a, 0, 0, m.a, -x0 * m.a, -y0 * m.a); ctx.lineJoin = 'round';
      try{ paint(); } finally { ctx = keep; }
      SPIKE_SPR.set(key, c = {im, k:m.a, w:s.w, h:s.h, f:fk});
    }
    s._im = c;
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(s._im.im, Math.round(m.a * x0 + m.e), Math.round(m.a * y0 + m.f));
  ctx.setTransform(m);
  return true;
}
// v0.10.01 : piques fixées à un bloc. Une rangée collée (à 2 px près) au dessus, au dessous ou à la face d'une plateforme
// est dessinée « dans » la pierre : plus de barre sombre plate, la base des dents entre un peu dans le bloc, une ombre
// le long de la rangée ; aux coins arrondis du bloc, le DESSIN de la rangée s'arrête là où la face est droite (aucune dent
// dans le vide sous l'arrondi). Les boîtes de collision ne changent pas (spikeBox). Calculé une fois par salle / bloc cassé.
const SPIKE_CORNER = 7;
function spikeFix(s){
  if(s.lava) return null;
  if(s._fixOf === platforms && s._fixSol === solids) return s._fix;
  s._fixOf = platforms; s._fixSol = solids;
  const side = !!s.side, a = side ? s.y : s.x, b = a + (side ? s.h : s.w);
  let host = null, best = 0;
  for(const p of platforms){
    if(p.gone || ((p.move || p.fall || p.free || p.lift || p.pulley || p.mech) && s.ride !== p)) continue;
    const face = side ? (s.side === 'left' ? p.x : p.x + p.w) : (s.down ? p.y + p.h : p.y);
    if(Math.abs((side ? s.x : s.y) - face) > 2) continue;
    const lo = side ? p.y : p.x, hi = lo + (side ? p.h : p.w), over = Math.min(b, hi) - Math.max(a, lo);
    if(over > best){ best = over; host = p; }
  }
  s._fk = '-';
  if(!host || best < 6) return (s._fix = null);
  const lo = side ? host.y : host.x, hi = lo + (side ? host.h : host.w), R = Math.min(SPIKE_CORNER, host.h / 2, host.w / 2);
  // côté soudé à un autre bloc (platJoins) : pas d'arrondi de ce côté
  const j0 = !side && (host._jn & 1), j1 = !side && (host._jn & 2);
  let d0 = !j0 && a >= lo - 0.5 && a < lo + R ? lo + R - a : 0, d1 = !j1 && b <= hi + 0.5 && b > hi - R ? b - (hi - R) : 0;
  const len = b - a;
  if(len - d0 - d1 < 8){ const k = Math.max(0, len - 8) / Math.max(1e-6, d0 + d1); d0 *= Math.min(1, k); d1 *= Math.min(1, k); }
  s._fix = {d0:Math.round(d0 * 2) / 2, d1:Math.round(d1 * 2) / 2};
  s._fk = 'f' + s._fix.d0 + ',' + s._fix.d1;   // clé du sprite, gardée (rien d'alloué à chaque image)
  return s._fix;
}
function spikeFixKey(s){ spikeFix(s); return s._fk || '-'; }
function drawSpikes(s){
  if(s.lava){ drawLavaPool(s); return; }
  if(s.side){
    if(spikeSprite(s, s.x - 14, s.y - 2, 28, s.h + 4, () => drawSideSpikes(s))) return;
    drawSideSpikes(s); return;
  }
  drawSpikeRow(s);
}
function drawSideSpikes(s){
    // spikes on the face of a wall, pointing sideways
    const d = s.side === 'left' ? -1 : 1, f = spikeFix(s);
    const K = spikeCol(), y0 = s.y + (f ? f.d0 : 0), hh = s.h - (f ? f.d0 + f.d1 : 0), n = Math.max(1, Math.round(hh / 10)), sh = hh / n;
    // fixées au bloc : une ombre dans la pierre le long de la rangée (pas de barre) ; sinon la barre de fer d'avant
    if(f){ const bx = d > 0 ? s.x - 4 : s.x; ctx.fillStyle = 'rgba(0,0,0,0.13)'; ctx.fillRect(bx, y0, 4, hh); ctx.fillRect(d > 0 ? s.x - 2 : s.x, y0, 2, hh); }
    else { ctx.fillStyle = '#4a4d6a'; rr(s.x - 1.5, s.y, 3, s.h, 1.5); ctx.fill(); }
    ctx.save(); ctx.transform(0, 1, -d, 0, s.x, y0); ctx.lineJoin = 'round'; dentsPiques(n, sh, 11, K.bas ? 1 : -1, !!f); ctx.restore();
}
function drawSpikeRow(s){
  if(s.pending){
    // a blinking warning strip where spikes are about to come out
    const blink = 0.35 + 0.3 * Math.sin(frame * 0.3);
    softGlow(s.x + s.w / 2, s.y, s.w / 2 + 12, 18, '255,70,70', blink * 0.7);
    ctx.fillStyle = `rgba(255,80,80,${0.5 + blink * 0.6})`; rr(s.x, s.y - 2, s.w, 3, 1.5); ctx.fill();
    for(let x = s.x + 22; x < s.x + s.w - 10; x += 45){
      ctx.beginPath(); ctx.moveTo(x, s.y - 17); ctx.lineTo(x + 7.5, s.y - 4); ctx.lineTo(x - 7.5, s.y - 4); ctx.closePath();
      ctx.fillStyle = `rgba(255,214,90,${0.55 + blink * 0.5})`; ctx.fill(); ctx.strokeStyle = 'rgba(80,20,10,0.8)'; ctx.lineWidth = 1; ctx.stroke();
      txt('!', x, s.y - 5.5, 9, '#3a1408', 700);
    }
  }
  const ap = s.appear === undefined ? 1 : easeOutBack(s.appear);
  if(ap <= 0.01) return;
  // v63 (perf) : « pousse-t-elle sous un plafond de roche ? » calculé une fois (refait seulement si les blocs changent)
  // v0.10.01 : accrochées sous n'importe quelle plateforme (glace, bois…), pas seulement sous un bloc plein, ou portées par une
  // plateforme mobile : pas de poutre ni de chaînes (avant, les chaînes traversaient la plateforme). Dessin seulement.
  if(s.down && (s._rockOf !== solids || s._rockP !== platforms)){
    s._rockOf = solids; s._rockP = platforms; const cx = s.x + s.w / 2;
    s._rock = !!s.ride || platforms.some(w => !w.fall && cx > w.x && cx < w.x + w.w && s.y - 4 > w.y && s.y - 4 < w.y + w.h);
  }
  if(s.down && !s._rock){
    // a beam hanging from two chains holds ceiling spikes (unless they grow out of a rock ceiling)
    ctx.strokeStyle = 'rgba(30,22,30,0.85)'; ctx.lineWidth = 1.6; ctx.setLineDash([3, 2]);
    ctx.beginPath(); for(const cx of [s.x + 10, s.x + s.w - 10]){ ctx.moveTo(cx, s.y - 7); ctx.lineTo(cx, s.y - 140); } ctx.stroke();
    ctx.setLineDash([]);
    rr(s.x - 3, s.y - 8, s.w + 6, 9, 3); ctx.fillStyle = '#4a3a44'; ctx.fill(); ctx.strokeStyle = '#1e1418'; ctx.lineWidth = 1.2; ctx.stroke();
  }
  if(ap === 1 && !s.pending && spikeSprite(s, s.x - 4, s.y - 15, s.w + 8, 30, () => drawTeeth(s, 1))) return;
  drawTeeth(s, ap);
}
function drawTeeth(s, ap){
  const f = spikeFix(s), x0 = s.x + (f ? f.d0 : 0), ww = s.w - (f ? f.d0 + f.d1 : 0);
  const n = Math.max(1, Math.round(ww / 10)), sw = ww / n, len = 11 * ap;
  if(f){
    // v0.10.01 : fixées au bloc : une ombre dans la pierre le long de la rangée, pas de barre ; la base des dents y entre
    ctx.fillStyle = 'rgba(0,0,0,0.13)'; ctx.fillRect(x0, s.down ? s.y - 4 : s.y, ww, 4); ctx.fillRect(x0, s.down ? s.y - 2 : s.y, ww, 2);
  } else {
    // v63 : une ombre sous la rangée (elle se détache de tous les sols), un reflet net sur la face éclairée
    ctx.fillStyle = 'rgba(0,0,0,0.22)'; rr(s.x - 1, s.down ? s.y - 3 : s.y - 1, s.w + 2, 4, 2); ctx.fill();
    ctx.fillStyle = '#4a4d6a'; rr(s.x, s.y - 1.5, s.w, 3, 1.5); ctx.fill();
  }
  ctx.save(); ctx.transform(1, 0, 0, s.down ? -1 : 1, x0, s.y); ctx.lineJoin = 'round'; dentsPiques(n, sw, len, spikeCol().s, !!f); ctx.restore();
}

function drawSpring(s){
  const comp = Math.sin((1 - s.anim) * Math.PI * 3) * s.anim * 5;
  const topY = s.y + 2 + Math.max(-3, comp), w = s.w;
  ombreSol(s.x + w / 2, s.base, w * 0.75, 0.55, 3);
  objSpr('ressort_bas' + w, s.x, s.base, [-2, -5, w + 4, 6], () => { rr(-1, -3.4, w + 2, 3.4, 1.5); ctx.fillStyle = gradV(-3.4, 0, '#8086a8', '#3a3d58', '#23253a'); ctx.fill(); });
  const fil = (x, top, base) => {
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    for(let i = 0; i <= 4; i++){ const yy = lerp(top + 3, base - 3, i / 4); ctx.lineTo(i % 2 ? x + 16 : x + 4, yy); }
    ctx.strokeStyle = '#2b2d45'; ctx.lineWidth = 3.4; ctx.stroke();
    ctx.strokeStyle = '#aab0cc'; ctx.lineWidth = 2; ctx.stroke();
    ctx.translate(0, -0.5); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 0.8; ctx.stroke(); ctx.translate(0, 0.5);
  };
  // au repos, le fil est gardé en image (une colonne en aligne une trentaine)
  if(s.anim > 0) fil(s.x, topY, s.base); else objSpr('ressort_fil' + s.h, s.x, s.base, [0, -s.h, 20, s.h + 1], () => fil(0, 2 - s.h, 0));
  // le coussin, bombé (gardé en image, 08b)
  objSpr('ressort_haut' + w, s.x, topY, [-4, -3, w + 8, 9], L => {
    rr(-2, -1, w + 4, 5.4, 2.6); ctx.fillStyle = gradV(-1, 4.4, '#ff8fab', '#ff4f7b', '#c2264f'); ctx.fill(); boiteVolume(-2, -1, w + 4, 5.4, 2.6, L, 0.7);
    ctx.fillStyle = 'rgba(255,255,255,0.8)'; rr(1, -0.1, w - 2, 1.1, 0.5); ctx.fill();
    rr(-2, -1, w + 4, 5.4, 2.6); ctx.strokeStyle = '#7a1230'; ctx.lineWidth = 1.2; ctx.stroke();
  });
}

// v0.10.01 : un ressort posé sur une plateforme, dessiné comme elle : position interpolée, tremblement, apparition
function drawSpringOn(s){
  const p = s.ride, x = s.x, y = s.y, base = s.base;
  s.x = ix(p) + s.rdx + platJitter(p); s.base = iy(p) + s.rdy; s.y = s.base - s.h;
  if(p.appear < 1){
    const k = Math.max(0.01, easeOutBack(p.appear)), cx = ix(p) + p.w / 2, cy = iy(p) + p.h / 2;
    ctx.save(); ctx.translate(cx, cy); ctx.scale(k, k); ctx.translate(-cx, -cy); drawSpring(s); ctx.restore();
  } else drawSpring(s);
  s.x = x; s.y = y; s.base = base;
}

function drawCheckpoint(c){
  if(c.ceil){ ctx.save(); ctx.translate(0, c.y); ctx.scale(1, -1); ctx.translate(0, -c.y); drawCheckpointBody(c); ctx.restore(); return; }
  drawCheckpointBody(c);
}
function drawCheckpointBody(c){
  const x = c.x + 3, base = c.y, top = c.y - 38;
  ombreSol(x, base, 10, 0.55, 2.6);
  objSpr('mat' + (c.active ? 1 : 0), x, base, [-7, -43, 14, 44], L => {   // v0.10.01 : mât rond, boule de laiton, socle de pierre (08b)
    rr(-1.5, -38, 3, 38, 1.5); ctx.fillStyle = L.x > 0.1 ? gradH2(-1.5, 1.5, '#8d86ad', '#d8d2ee', '#ffffff') : gradH2(-1.5, 1.5, '#ffffff', '#d8d2ee', '#8d86ad'); ctx.fill();
    ctx.strokeStyle = '#3a3158'; ctx.lineWidth = 1; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -38, 2.7, 0, TAU); ctx.fillStyle = c.active ? '#ffd54a' : '#bdb6d9'; ctx.fill(); formShade(0, -38, 2.7, 2.7); ctx.beginPath(); ctx.arc(0, -38, 2.7, 0, TAU); ctx.stroke();
    rr(-5.5, -3.4, 11, 3.4, 1.4); ctx.fillStyle = gradV(-3.4, 0, '#7a7199', '#3a3158'); ctx.fill();
  }, true);
  const fy = lerp(base - 16, top + 3, easeOutBack(c.raise));
  const col = c.active ? '#3fd16b' : '#d0566f';
  const seg = 6, len = 18, hgt = 11;
  ctx.beginPath();
  for(let i = 0; i <= seg; i++){ const t = i / seg; ctx.lineTo(x + 1.5 + t * len, fy + Math.sin(frame * 0.16 - t * 3) * 1.6 * t); }
  for(let i = seg; i >= 0; i--){ const t = i / seg; ctx.lineTo(x + 1.5 + t * len, fy + hgt - t * 2 + Math.sin(frame * 0.16 - t * 3 + 0.5) * 1.6 * t); }
  ctx.closePath();
  ctx.fillStyle = col; ctx.fill();
  // les plis de la toile : une bande d'ombre et une bande claire, dans le même tracé (dégradé gardé)
  ctx.translate(x, 0); ctx.fillStyle = gradGarde('toile', () => gradH2(1.5, 19.5, 'rgba(30,10,50,0.34)', 'rgba(255,255,255,0.3)', 'rgba(30,10,50,0.26)', 'rgba(255,255,255,0.22)', 'rgba(30,10,50,0.12)')); ctx.fill(); ctx.translate(-x, 0);
  ctx.strokeStyle = c.active ? '#1f6835' : '#682b37'; ctx.lineWidth = 1.1; ctx.stroke();
  if(c.active){ ctx.fillStyle = '#ffffff'; star(x + 10, fy + 5, 3.4, -Math.PI / 2); }
}

function drawSign(sg){
  if(sg.ceil){ ctx.save(); ctx.translate(0, sg.y); ctx.scale(1, -1); ctx.translate(0, -sg.y); drawSignBody(sg); ctx.restore(); return; }
  drawSignBody(sg);
}
function drawSignBody(sg){
  ombreSol(sg.x + 10, sg.y, 9, 0.5, 2.6);
  // v0.10.01 : gardé en image (08b) : planche veinée, clous, poteau rond
  objSpr('panneau', sg.x, sg.y, [-4, -35, 28, 36], L => {
    rr(8, -16, 4, 16, 1); ctx.fillStyle = L.x > 0.1 ? gradH2(8, 12, '#54331a', '#9a6a3c') : gradH2(8, 12, '#9a6a3c', '#54331a'); ctx.fill();
    ctx.fillStyle = rgba(L.ombre, 0.4); ctx.fillRect(8, -15, 4, 3);
    rr(-1, -31, 22, 16, 3); ctx.fillStyle = '#e0a764'; ctx.fill(); ctx.save(); ctx.clip();
    ctx.strokeStyle = 'rgba(122,72,30,0.38)'; ctx.lineWidth = 0.8;
    for(const v of [-27.5, -23.5, -18.5]){ ctx.beginPath(); ctx.moveTo(-1, v); ctx.quadraticCurveTo(6, v + 1.6, 11, v - 0.4); ctx.quadraticCurveTo(16, v - 1.6, 21, v + 0.6); ctx.stroke(); }
    ctx.restore(); boiteVolume(-1, -31, 22, 16, 3, L);
    ctx.fillStyle = 'rgba(255,240,210,0.6)'; ctx.fillRect(1.5, -29.8, 17, 1.1);
    for(const [a, b] of [[1.8, -28], [18.2, -28], [1.8, -18], [18.2, -18]]){ ctx.fillStyle = '#6b4526'; ctx.beginPath(); ctx.arc(a, b, 0.8, 0, TAU); ctx.fill(); }
    rr(-1, -31, 22, 16, 3); ctx.strokeStyle = '#5a3418'; ctx.lineWidth = 1.4; ctx.stroke();
    outlined('!', 10, -18.5, 12, '#ffffff', '#5a3418', 3, FD, 400, 'center');
  }, true);
}
// les panneaux et messages citent les touches choisies par le joueur (page Commandes)
// v63 : à la manette, les noms de ses boutons (13e_manette.js)
// (les boutons choisis par le joueur, SET.padKeys)
const KEYS_TXT = {get move(){ return PAD.on ? '◀ ▶' : keyName('left') + ' / ' + keyName('right'); }, get jump(){ return PAD.on ? padName(padBtn('jump')) : keyName('jump'); },
  get shoot(){ return PAD.on ? padName(padBtn('shoot')) : keyName('shoot'); }, get talk(){ return PAD.on ? padName(padBtn('talk')) : keyName('talk'); }, get dash(){ return PAD.on ? padName(padBtn('dash')) : keyName('dash'); }};
const signText = t => t.replace(/\{(\w+)\}/g, (m, k) => KEYS_TXT[k] || m);
// v0.10 (passe 3, f11) : dans la bulle, les touches sont dessinées (keycap) au lieu d'être écrites en lettres.
// Le texte d'un panneau est découpé une fois (gardé par texte) : [texte, touche, texte, touche…]
const SIGN_PARTS = new Map(), SIGN_SPLIT = /(\{\w+\}|[◀▶▲▼])/;
function signParts(t){ let p = SIGN_PARTS.get(t); if(!p){ p = t.split(SIGN_SPLIT); SIGN_PARTS.set(t, p); } return p; }
const signCap = k => PAD.on ? padCap(k) : keyName(k);
// dessine (draw) ou mesure seulement une ligne de panneau à partir de x ; renvoie sa largeur
function signLine(parts, x, y, draw){
  let cx = x;
  const cap = l => { if(draw) keycap(l, cx, y); cx += capW(l); };
  for(let i = 0; i < parts.length; i++){
    const p = parts[i];
    if(!p) continue;
    if(!(i % 2)){ ctx.font = `600 11px ${FU}`; if(draw){ ctx.fillStyle = CART.ink; ctx.textAlign = 'left'; ctx.fillText(p, cx, y - 0.5); } cx += ctx.measureText(p).width; continue; }
    if(p === '{move}'){ cap(PAD.on ? capKey('◀') : keyName('left')); cx += 3; cap(PAD.on ? capKey('▶') : keyName('right')); }
    else cap(p[0] === '{' ? signCap(p.slice(1, -1)) : capKey(p));
  }
  return cx - x;
}
function drawSignBubble(sg){
  if(sg.show <= 0.01) return;
  const parts = signParts(sg.text), keys = parts.length > 1;
  const tw = signLine(parts, 0, 0, false) + 20, bh = keys ? 27 : 22;
  const cx = sg.x + 10;
  const bx = clamp(cx - tw / 2, viewX + 10, viewX + W - 10 - tw), by = sg.ceil ? sg.y + 46 : sg.y - 46 - bh;
  const s = Math.max(0.01, easeOutBack(sg.show));
  ctx.save();
  ctx.globalAlpha = Math.min(1, sg.show * 1.5);
  // the tail points at the sign: down for a sign on the floor, up for a sign hanging from the ceiling
  const ty = sg.ceil ? by : by + bh, td = sg.ceil ? -1 : 1;
  ctx.translate(cx, ty); ctx.scale(s, s); ctx.translate(-cx, -ty);
  bdBox(bx, by, tw, bh, cx, ty + td * 7, {r:5, lw:1.4});   // v64 : bulle de BD, coins 5, ombre dure (13g_bandeaux_jeu.js)
  ctx.textBaseline = 'alphabetic';
  signLine(parts, bx + 10, by + bh / 2 + (keys ? 5 : 4.5), true);
  ctx.restore();
}

function drawDoor(){
  if(door.ceil){ ctx.save(); const my = door.y + door.h / 2; ctx.translate(0, my); ctx.scale(1, -1); ctx.translate(0, -my); drawDoorBody(); ctx.restore(); return; }
  drawDoorBody();
}
// v0.10 : d.op = ouverture du battant (0 fermé, 1 ouvert). Quand la porte se déverrouille, le cadenas tombe et le battant
// pivote (une fois qu'on la voit : 26 images, rien que du dessin). Les dégradés sont gardés (la porte ne bouge pas).
const DOOR_OPEN_T = 26;
function doorArch(x, y, w, h){ ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x, y + 9); ctx.arc(x + w / 2, y + 9, w / 2, Math.PI, 0); ctx.lineTo(x + w, y + h); ctx.closePath(); }
function boiteVolumePorte(w, h, L){   // l'ombre de l'arc sur le haut du battant, un côté éclairé (pendant une cuisson)
  ctx.save(); doorArch(0, 0, w, h); ctx.clip();
  ctx.fillStyle = gradV(9 - w / 2, 16, rgba(L.ombre, 0.6), rgba(L.ombre, 0)); ctx.fillRect(0, -w, w, w + 16);
  coteLumiere(0, -w, w, h + w, w * 0.4, L, 0.9, 0); ctx.restore();
}
function drawDoorBody(){
  const d = door, locked = doorLocked(), th = theme();
  const x = d.x, y = d.y, w = d.w, h = d.h;
  if(d.op === undefined || locked) d.op = locked ? 0 : 1;
  else if(d.op < 1 && fxTick && onView(x, y, w, h, -8)){
    if(d.op === 0) doorUnlockFx(d);
    d.op = REDUCED ? 1 : Math.min(1, d.op + (exitT > 0 ? 4 : 1) / DOOR_OPEN_T);
  }
  ombreSol(x + w / 2, y + h, w * 0.85, 0.6, 4);
  // v0.10.01 : l'encadrement, gardé en image (08b) : pierres taillées et clé de voûte, éclairées du côté de la lumière
  objSpr('porte_cadre' + w + 'x' + h, x, y, [-9, -w / 2 - 2, w + 18, h + w / 2 + 6], L => {
    const cx = w / 2, R1 = w / 2 + 5, R0 = w / 2, arc = () => { ctx.beginPath(); ctx.moveTo(-5, h); ctx.lineTo(-5, 9); ctx.arc(cx, 9, R1, Math.PI, 0); ctx.lineTo(w + 5, h); ctx.closePath(); };
    arc(); ctx.fillStyle = th.doorFrame; ctx.fill(); ctx.save(); ctx.clip();
    for(let i = 0; i < 7; i++){   // les claveaux de l'arc
      const a = Math.PI + i * Math.PI / 7, b = a + Math.PI / 7, m = (a + b) / 2, l = Math.cos(m) * L.x + Math.sin(m) * L.y;
      ctx.beginPath(); ctx.arc(cx, 9, R1 + 1, a, b); ctx.arc(cx, 9, R0 - 1, b, a, true); ctx.closePath();
      ctx.fillStyle = l > 0 ? rgba(L.col, 0.5 * l) : rgba(L.ombre, -0.45 * l); ctx.fill(); ctx.strokeStyle = rgba(th.line, 0.6); ctx.lineWidth = 0.9; ctx.stroke();
    }
    for(const s of [-1, 1]) for(let yy = 9, i = 0; yy < h; yy += 8, i++){   // les montants
      const x0 = s < 0 ? -5 : w; pierre(x0, yy, 5, 7.4, L, hash(i * 3 + s), 1); if(L.x * s < -0.1){ ctx.fillStyle = rgba(L.ombre, 0.3); ctx.fillRect(x0, yy, 5, 8); }
      ctx.fillStyle = rgba(th.line, 0.55); ctx.fillRect(x0, yy + 7.3, 5, 0.9);
    }
    ctx.restore();
    ctx.beginPath(); ctx.moveTo(cx - 3.4, 9 - R1 - 1.6); ctx.lineTo(cx + 3.4, 9 - R1 - 1.6); ctx.lineTo(cx + 2.4, 9 - R0 + 1); ctx.lineTo(cx - 2.4, 9 - R0 + 1); ctx.closePath();
    ctx.fillStyle = shade(th.doorFrame, 0.2); 
    arc(); ctx.strokeStyle = th.line; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - 3.6, 9 - R1 - 1.4); ctx.lineTo(cx + 3.6, 9 - R1 - 1.4); ctx.lineTo(cx + 2.4, 9 - R0 + 0.6); ctx.lineTo(cx - 2.4, 9 - R0 + 0.6); ctx.closePath(); ctx.fill(); ctx.lineWidth = 1.1; ctx.stroke();
    rr(-8, h - 2.6, w + 16, 3.4, 1.4); ctx.fillStyle = shade(th.doorFrame, 0.1); ctx.fill(); ctx.stroke();   // le seuil
  }, true);
  if(d.op > 0){
    // la lumière de l'autre côté : le dégradé rond est gardé en image (08b), les rayons sont peints dedans (enForme)
    enForme(x + w / 2, y + (h - w / 2 + 9) / 2, Math.hypot(w / 2, (h + w / 2) / 2) + 2, () => { objSpr('porte_lueur' + w + 'x' + h, x, y, [-2, -w / 2 - 2, w + 4, h + w / 2 + 4], () => {
      const lit = ctx.createRadialGradient(w / 2, h, 2, w / 2, h * 0.6, h); lit.addColorStop(0, '#fff6cf'); lit.addColorStop(0.45, '#ffc76a'); lit.addColorStop(1, '#a8501c');
      doorArch(0, 0, w, h); ctx.fillStyle = lit; ctx.fill();
    }, true); doorArch(x, y, w, h); }, () => {
    for(let i = 0; i < 4; i++){
      const a = -Math.PI / 2 + Math.sin(frame * 0.02 + i * 1.7) * 0.6;
      ctx.fillStyle = `rgba(255,255,230,${0.18 + 0.1 * Math.sin(frame * 0.05 + i)})`;
      ctx.beginPath(); ctx.moveTo(x + w / 2, y + h); ctx.lineTo(x + w / 2 + Math.cos(a - 0.12) * 60, y + h + Math.sin(a - 0.12) * 60); ctx.lineTo(x + w / 2 + Math.cos(a + 0.12) * 60, y + h + Math.sin(a + 0.12) * 60); ctx.closePath(); ctx.fill();
    }
    });
    ctx.strokeStyle = '#3a1f0e'; ctx.lineWidth = 1.4; doorArch(x, y, w, h); ctx.stroke();
    softGlow(x + w / 2, y + h * 0.6, 50, 50, '255,220,140', d.op * (0.25 + 0.15 * Math.sin(frame * 0.08) + d.glow * 0.5));
    if(fxTick && frame % 14 === 0) particles.push({x:x + Math.random() * w, y:y + h - 4, vx:0, vy:-0.5, life:40, max:40, color:'#fff3c4', grav:0, size:2, type:'star', rot:0, vr:0.1});
  }
  const c = Math.cos((0.5 - 0.5 * Math.cos(Math.PI * d.op)) * (Math.PI / 2 + 0.27));   // largeur apparente du battant : 1 fermé, 0 de profil, négatif rabattu dehors
  if(c > 0.02){
    ctx.save(); ctx.translate(x, 0); ctx.scale(c, 1); ctx.translate(-x, 0);
    // v0.10.01 : le battant, gardé en image (08b) : planches de teintes différentes, pentures de fer, anneau
    objSpr('porte_battant' + w + 'x' + h, x, y, [-2, -w / 2 - 2, w + 4, h + w / 2 + 4], L => {
      doorArch(0, 0, w, h); ctx.fillStyle = '#80502c'; ctx.fill(); ctx.save(); ctx.clip();
      for(let i = 0; i < 4; i++){ const X = i * w / 4, q = hash(i * 9 + 4); ctx.fillStyle = q < 0.5 ? `rgba(255,206,140,${0.24 * (0.6 - q)})` : `rgba(40,16,4,${0.4 * (q - 0.45)})`; ctx.fillRect(X, -w, w / 4, h + w);
        ctx.fillStyle = 'rgba(36,16,6,0.7)'; ctx.fillRect(X - 0.5, -w, 1, h + w); ctx.fillStyle = 'rgba(255,220,170,0.22)'; ctx.fillRect(X + 0.6, -w, 0.8, h + w);
        ctx.strokeStyle = 'rgba(48,22,8,0.35)'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(X + 3, 4 + q * 9); ctx.quadraticCurveTo(X + 2 + q * 3, 14 + q * 9, X + 3.5, 26); ctx.stroke(); }
      for(const yy of [h * 0.3, h * 0.78]){ ctx.fillStyle = rgba(L.ombre, 0.5); ctx.fillRect(0, yy + 2.6, w * 0.72, 1.6); ctx.fillStyle = gradV(yy, yy + 3, '#8b90b0', '#40435e'); rr(-2, yy, w * 0.72 + 2, 3, 1.4); ctx.fill(); }
      ctx.restore(); boiteVolumePorte(w, h, L);
      ctx.strokeStyle = '#2b2d45'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(w * 0.82, h * 0.55, 2.2, 0, TAU); ctx.stroke(); ctx.strokeStyle = '#c9cde2'; ctx.lineWidth = 1; ctx.stroke();
      doorArch(0, 0, w, h); ctx.strokeStyle = '#3a1f0e'; ctx.lineWidth = 1.4; ctx.stroke();
    });
    if(locked){
      ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
      ctx.strokeStyle = '#8d91ad'; ctx.lineWidth = 2.2; ctx.setLineDash([3, 2]);
      ctx.beginPath(); ctx.moveTo(x, y + 12); ctx.lineTo(x + w, y + h - 6); ctx.moveTo(x + w, y + 12); ctx.lineTo(x, y + h - 6); ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
    if(locked) doorLock(x + w / 2 + (d.shake > 0 ? Math.sin(frame * 1.3) * d.shake * 2.5 : 0), y + 22);   // 07b_animations.js
  } else {
    const k = Math.min(1, -c / 0.266);
    ctx.beginPath(); ctx.moveTo(x, y + 9); ctx.lineTo(x - 7 * k, y + 9 + 3 * k); ctx.lineTo(x - 7 * k, y + h - 2 * k); ctx.lineTo(x, y + h); ctx.closePath();
    ctx.fillStyle = '#7a4a28'; ctx.fill(); ctx.strokeStyle = '#3a1f0e'; ctx.lineWidth = 1.4; ctx.stroke();
  }
}

// v0.10.01 : la pièce qui tourne : un tour complet en 45 images, peintes d'un coup par drawCoin dans UNE seule grande toile, puis
// posées. Avant, chaque pièce posait trois ou quatre petites toiles (ruban, face, ruban) ; Firefox garde les toiles de moins de
// 128 px au processeur et les renvoie à la carte à chaque image : 0,15 ms par pièce, un tiers du dessin de « La Partition des
// Étoiles ». Le balancement reste libre
const PIECES = {S:0, police:false, lum:null, im:null}, PIECE_R = 18, PIECE_N = 45, PIECE_COL = 9;
toilesGardees(() => { PIECES.im = null; });
let pieceCuit = false;
function pieceLegere(c){
  const m = ctx.getTransform(), S = m.a;
  if(m.b || m.c || m.a !== m.d || Math.abs(S - SCALE) > 1e-6 || ctx.globalAlpha !== 1) return false;
  const q = Math.ceil(PIECE_R * 2 * S), police = !!INTRO.fontsOk, lum = lumObj();   // éclairée selon le monde
  if(PIECES.S !== S || PIECES.lum !== lum || PIECES.police !== police || !PIECES.im){
    PIECES.S = S; PIECES.lum = lum; PIECES.police = police; if(PIECES.im) PIECES.im.width = PIECES.im.height = 0;   // rend la mémoire
    const im = PIECES.im = document.createElement('canvas'); im.width = q * PIECE_COL; im.height = q * Math.ceil(PIECE_N / PIECE_COL);
    const prev = ctx, f = frame; ctx = toileCtx(im); pieceCuit = true;
    try{
      for(let j = 0; j < PIECE_N; j++){
        frame = j * 2; ctx.setTransform(S, 0, 0, S, (j % PIECE_COL) * q + PIECE_R * S, Math.floor(j / PIECE_COL) * q + (PIECE_R - Math.sin(frame * 0.06) * 1.5) * S);
        drawCoin({x:0, y:0, t:0});
      }
    } finally { ctx = prev; frame = f; pieceCuit = false; }
  }
  const j = Math.floor(((frame + c.t / 0.07) / 2 % PIECE_N + PIECE_N) % PIECE_N);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(PIECES.im, (j % PIECE_COL) * q, Math.floor(j / PIECE_COL) * q, q, q, Math.round(m.e + (c.x - PIECE_R) * S), Math.round(m.f + (c.y + Math.sin(frame * 0.06 + c.t) * 1.5 - PIECE_R) * S), q, q);
  ctx.setTransform(m);
  return true;
}
const PIECE_CLE = Array.from({length:25}, (_, i) => 'piece' + i);
function drawCoin(c){
  if(!CANVAS_UI && !pieceCuit && pieceLegere(c)) return;
  const bob = Math.sin(frame * 0.06 + c.t) * 1.5;
  const x = c.x, y = c.y + bob;
  const R = 8.4, sp = Math.cos(frame * 0.07 + c.t);
  // v63 : un halo doré discret derrière la pièce, et un reflet qui glisse sur sa face
  softGlow(x, y, 14, 14, '255,214,90', 0.28);
  coinBand(x, y, false);
  // v0.10.01 : bombée, éclairée du côté de la lumière du monde ; un tour = 24 largeurs gardées en image (08b), au lieu de trois ovales
  const q = Math.round(Math.abs(sp) * 24);
  objSpr(PIECE_CLE[q], x, y, [-11, -11, 22, 22], () => { coinIcon(0, 0, R, q / 24); if(q > 7) formShade(0, 0, R * q / 24, R, 0.62); });
  if(Math.abs(sp) > 0.35){
    const w = R * Math.abs(sp);
    const k = ((frame * 0.9 + c.t * 60) % 90) / 90, sx = x - w - 4 + k * (2 * w + 8);
    // v0.10 (perf) : le morceau de bande qui tient dans l'ovale de la pièce est calculé (deux cordes, deux arcs), au lieu
    // d'une découpe par pièce et par image. Bande : c1 ≤ dx + dy / 4 ≤ c1 + 2 ; ovale : dx = w cos t, dy = R sin t
    const c1 = sx + 0.5 - x, A = Math.hypot(w, R / 4), ph = Math.atan2(R / 4, w), t1 = Math.acos(clamp(c1 / A, -1, 1)), t2 = Math.acos(clamp((c1 + 2) / A, -1, 1));
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    if(t1 > t2){ ctx.beginPath(); ctx.ellipse(x, y, w, R, 0, ph + t2, ph + t1); ctx.ellipse(x, y, w, R, 0, ph - t1, ph - t2); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.arc(x - w * 0.35, y - 4.6, 1.3, 0, TAU); ctx.fill();
  }
  const g = (frame + c.t * 40) % 120;
  if(g < 14 && Math.abs(sp) > 0.5){ ctx.fillStyle = `rgba(255,255,255,${1 - g / 14})`; star(x + 2, y - 5, 3.5 * (1 - g / 14) + 1, 0); }
  coinBand(x, y + 0.4, true);
}

// a tentacle with its suckers (wall slide) and a double chevron (dash)
function wallIcon(cx, cy, s){
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
  ctx.lineCap = 'round';
  ctx.strokeStyle = HERO.deep; ctx.lineWidth = 5.4;
  ctx.beginPath(); ctx.moveTo(-5, 7); ctx.quadraticCurveTo(-6, -2, 2, -6); ctx.stroke();
  ctx.strokeStyle = HERO.body; ctx.lineWidth = 3.6; ctx.stroke();
  ctx.fillStyle = POWER_COLORS.wall;
  for(const [x, y] of [[-4.6, 3], [-3.6, -1.5], [-0.5, -4.5]]){ ctx.beginPath(); ctx.arc(x + 1.6, y + 0.6, 1.4, 0, TAU); ctx.fill(); }
  ctx.fillStyle = '#e8ffe8'; ctx.fillRect(5, -8, 2.4, 16);
  ctx.restore();
}
function dashIcon(cx, cy, s, col){
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for(const dx of [-3.5, 2.5]){
    ctx.beginPath(); ctx.moveTo(dx - 3, -5); ctx.lineTo(dx + 2.5, 0); ctx.lineTo(dx - 3, 5);
    ctx.strokeStyle = '#5a3a00'; ctx.lineWidth = 4; ctx.stroke();
    ctx.strokeStyle = col; ctx.lineWidth = 2.2; ctx.stroke();
  }
  ctx.restore();
}

function drawPowerUp(p){
  const bob = Math.sin(frame * 0.07 + p.x * 0.1) * 2.5;
  const cx = p.x + 10, cy = p.y + 10 + bob, col = POWER_COLORS[p.type];
  if(p.type === 'gem'){
    // une lueur, de fins rayons qui s'effilent, la pierre qui tourne sur elle-même (20 images), des éclats qui s'allument autour
    const f = REDUCED ? 0 : frame;
    softGlow(cx, cy, 30, 30, col, 0.42 + Math.sin(f * 0.05) * 0.08);
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(f * 0.006);
    objSpr('gemmeRais', 0, 0, [-34, -34, 68, 68], () => {
      const g = ctx.createRadialGradient(0, 0, 6, 0, 0, 33); g.addColorStop(0, 'rgba(205,246,255,0.75)'); g.addColorStop(0.55, 'rgba(159,232,255,0.22)'); g.addColorStop(1, 'rgba(159,232,255,0)');
      ctx.fillStyle = g;
      for(let i = 0; i < 12; i++){ const R = i % 2 ? 22 : 33, w = i % 2 ? 1.1 : 1.9; ctx.save(); ctx.rotate(i * TAU / 12); ctx.beginPath(); ctx.moveTo(0, -R); ctx.lineTo(w, -9); ctx.lineTo(0, 0); ctx.lineTo(-w, -9); ctx.closePath(); ctx.fill(); ctx.restore(); }
    });
    ctx.restore();
    const j = Math.floor(f / 4) % 20;
    objSpr('gemme' + j, cx, cy, [-14, -14, 28, 28], () => gemTaillee(0, 0, 11, j / 20 * TAU / 8));
    ctx.fillStyle = '#ffffff';
    for(let i = 0; i < 4; i++){
      const u = ((f + i * 31) % 124) / 124, tour = Math.floor((f + i * 31) / 124); if(u > 0.34) continue;
      const an = hash(i * 5 + tour * 3) * TAU, r = i ? 13 + hash(i + tour * 7) * 7 : 6; star(cx + Math.cos(an) * r, cy + Math.sin(an) * r * 0.85, (i ? 2.6 : 5) * Math.sin(u / 0.34 * Math.PI), -Math.PI / 2);
    }
    return;
  }
  softGlow(cx, cy, 21, 21, col, 0.4);
  // v0.10.01 : une vraie bulle (gardée en image, 08b) : fond teinté, bord épais, reflets du bon côté ; l'icône est dedans
  objSpr('bulle' + p.type, cx, cy, [-14, -14, 28, 28], L => {
    const g = ctx.createRadialGradient(L.x * 3, L.y * 3, 2, 0, 0, 12); g.addColorStop(0, 'rgba(255,255,255,0.5)'); g.addColorStop(0.7, rgba(col, 0.2)); g.addColorStop(1, rgba(col, 0.55));
    ctx.beginPath(); ctx.arc(0, 0, 11.5, 0, TAU); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = shade(col, -0.35); ctx.lineWidth = 2.2; ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = 1.3; ctx.stroke();
    const a = Math.atan2(L.y, L.x); ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(0, 0, 8.8, a - 0.55, a + 0.3); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, 8.8, a + 0.62, a + 0.68); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(0, 0, 9, a + Math.PI - 0.5, a + Math.PI + 0.5); ctx.stroke();
  });
  if(p.type === 'life') heartIcon(cx, cy - 5.5, 12, col, '#5a0d24');
  else if(p.type === 'doubleJump'){
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for(const dy of [2.5, -2.5]){
      ctx.beginPath(); ctx.moveTo(cx - 5, cy + dy + 2.5); ctx.lineTo(cx, cy + dy - 2.5); ctx.lineTo(cx + 5, cy + dy + 2.5);
      ctx.strokeStyle = '#0d4a5a'; ctx.lineWidth = 4; ctx.stroke();
      ctx.strokeStyle = col; ctx.lineWidth = 2.2; ctx.stroke();
    }
  } else if(p.type === 'wall'){
    wallIcon(cx, cy, 1);
  } else if(p.type === 'dash'){
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = col; ctx.lineWidth = 2;
    for(const dy of [-3.5, 0, 3.5]){ ctx.beginPath(); ctx.moveTo(cx - 9 + Math.abs(dy) * 0.4, cy + dy); ctx.lineTo(cx - 4.5, cy + dy); ctx.stroke(); }
    for(const dy of [2.5, -2.5]){
      ctx.beginPath(); ctx.moveTo(cx - 3, cy + dy + 2.5); ctx.lineTo(cx + 2, cy + dy - 2.5); ctx.lineTo(cx + 7, cy + dy + 2.5);
      ctx.strokeStyle = '#0d4a5a'; ctx.lineWidth = 4; ctx.stroke();
      ctx.strokeStyle = POWER_COLORS.doubleJump; ctx.lineWidth = 2.2; ctx.stroke();
    }
  } else if(p.type === 'shoot'){
    ctx.beginPath(); ctx.moveTo(cx + 1.5, cy - 7); ctx.lineTo(cx - 4.5, cy + 1); ctx.lineTo(cx - 0.5, cy + 1); ctx.lineTo(cx - 2, cy + 7); ctx.lineTo(cx + 4.5, cy - 1.5); ctx.lineTo(cx + 0.5, cy - 1.5); ctx.closePath();
    ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = '#5a2008'; ctx.lineWidth = 1.1; ctx.stroke();
  }
}

// the ficelle aux olives: a thin baguette with olives baked into the crust
function drawFicelle(x, y, len=32, rot=0, glow=true, th=6.5, gold=false){
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  if(glow){   // (perf) halo en image, dégradés gardés
    const ga = ctx.globalAlpha; ctx.globalAlpha = ga * (gold ? 0.7 : 0.55);
    ctx.drawImage(glowSprite(gold === 'crystal' ? '140,240,255' : gold ? '255,214,90' : '255,226,150', true), -len * 0.9, -len * 0.9, len * 1.8, len * 1.8);
    ctx.globalAlpha = ga;
  }
  const g = gradGarde('fic' + th + gold, () => gold === 'crystal' ? gradV(-th / 2, th / 2, '#f2fdff', '#8fe8ff', '#3a8fd0') : gold ? gradV(-th / 2, th / 2, '#fff6c0', '#ffd23f', '#b37a0c') : gradV(-th / 2, th / 2, '#f2c27a', '#d18d45', '#9a5a24'));
  rr(-len / 2, -th / 2, len, th, th / 2); ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = gold === 'crystal' ? '#1d4f7c' : '#4e2c10'; ctx.lineWidth = Math.max(1, th * 0.16); ctx.stroke();
  const n = Math.max(3, Math.round(len / 12));
  ctx.lineCap = 'round';
  for(let i = 0; i < n; i++){
    const cx = -len / 2 + len * (i + 0.5) / n;
    ctx.fillStyle = '#2d3a19'; ctx.beginPath(); ctx.ellipse(cx + th * 0.35, th * 0.05, th * 0.22, th * 0.17, 0.3, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(190,210,120,0.6)'; ctx.beginPath(); ctx.arc(cx + th * 0.3, -th * 0.03, th * 0.06, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#f8dfaa'; ctx.lineWidth = Math.max(0.8, th * 0.13);
    ctx.beginPath(); ctx.moveTo(cx - th * 0.45, th * 0.18); ctx.lineTo(cx + th * 0.05, -th * 0.28); ctx.stroke();
  }
  ctx.fillStyle = gold ? 'rgba(255,255,255,0.6)' : 'rgba(255,255,255,0.28)'; rr(-len / 2 + th * 0.6, -th * 0.38, len - th * 1.2, th * 0.18, th * 0.09); ctx.fill();
  if(gold && FIC_GLINT) ficelleGlint(0, 0, len, th);
  ctx.restore();
}
// v63 (perf) : le reflet qui passe sur une ficelle dorée (x, y = son milieu, sans rotation). FIC_GLINT = false pendant la
// cuisson d'un panneau en cache : le reflet est alors posé à part, à chaque image (panelSkin)
let FIC_GLINT = true;
function ficelleGlint(x, y, len, th){
  if(frame % 50 >= 14) return;
  ctx.fillStyle = '#ffffff'; star(x + len * 0.25, y - th * 0.3, th * 0.7 * (1 - (frame % 50) / 14), frame * 0.1);
}

function drawKey(k){
  if(k.kind === 'ficelle'){
    const cx = k.x + k.w / 2, cy = k.y + k.h / 2 + Math.sin(frame * 0.07) * 3;
    softGlow(cx, cy - 46, 24, 78, k.gold === 'crystal' ? '140,240,255' : k.gold ? '255,214,90' : '255,236,170', k.gold ? 0.42 : 0.3);
    drawFicelle(cx, cy, 34, k.fall ? k.rot : Math.sin(frame * 0.05) * 0.12, true, 7, k.gold || false);
    if(frame % 30 < 10){ ctx.fillStyle = '#ffffff'; star(cx + 10, cy - 7, 3, frame * 0.1); }
    return;
  }
  const bob = Math.sin(frame * 0.1) * 2, x = k.x, y = k.y + bob;
  softGlow(x + 9, y + 9, 22, 22, '255,224,102', 0.5);
  objSpr('cle', x, y, [-2, 2, 24, 16], () => {   // v0.10.01 : laiton bombé, gardé en image (08b)
    ctx.fillStyle = gradV(4, 15, '#fff0a0', '#ffd23f', '#c98a10'); ctx.strokeStyle = '#6a4600'; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.arc(5, 9, 5, 0, TAU); ctx.moveTo(7.2, 9); ctx.arc(5, 9, 2.2, 0, TAU, true); ctx.fill('evenodd'); ctx.stroke();
    ctx.fillRect(13, 10, 2.2, 4); ctx.strokeRect(13, 10, 2.2, 4); ctx.fillRect(16.5, 10, 2.2, 5); ctx.strokeRect(16.5, 10, 2.2, 5);
    rr(9, 7.5, 10, 3, 1); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fillRect(10, 8, 8, 0.8);
  });
  if(frame % 50 < 12){ ctx.fillStyle = '#ffffff'; star(x + 3, y + 5, 3, 0); }
}

function drawEnemy(e){
  if(e.ceil){
    ctx.save(); const my = iy(e) + e.h / 2; ctx.translate(0, my); ctx.scale(1, -1); ctx.translate(0, -my);
    drawEnemyBody(e); ctx.restore(); return;
  }
  drawEnemyBody(e);
}
// v0.10 : la démarche a du poids (il s'écrase à chaque pas, s'étire en sautillant), il se penche dans son sens, se retourne
// en pivotant, cligne des yeux et ouvre la bouche quand XELIAX approche ; e.ko = battu (corpseFx, 07b_animations.js).
// Couleurs et dégradé gardés par couleur d'ennemi.
const CRIT_LOOK = {};
function critLook(col){
  if(CRIT_LOOK[col]) return CRIT_LOOK[col];
  const g = ctx.createLinearGradient(0, -9.2, 0, 9.2);
  g.addColorStop(0, shade(col, 0.25)); g.addColorStop(1, col);
  return CRIT_LOOK[col] = {dark:shade(col, -0.55), g, col, dos:shade(col, -0.24), ventre:mixHex(mixHex(col, '#ffffff', 0.4), '#fff0d0', 0.5), pied:shade(col, -0.3), paup:shade(col, -0.12), k:'crit' + col};
}
// une boule de poils : le contour d'une ellipse, ébouriffé de petites mèches couchées vers le bas (n mèches, hauteur h)
function poilu(rx, ry, n, h, g = 1){
  ctx.beginPath();
  for(let i = 0; i <= n; i++){
    const a = -Math.PI / 2 + i * TAU / n, x = Math.cos(a), y = Math.sin(a);
    if(!i){ ctx.moveTo(x * rx, y * ry); continue; }
    const b = a - TAU / n * (x > 0 ? 0.18 : 0.82), k = 1 + h * (0.5 + hash(i * 3 + g) * 0.8) * (0.45 + 0.55 * Math.abs(x));
    ctx.lineTo(Math.cos(b) * rx * k, Math.sin(b) * ry * k + 0.4); ctx.lineTo(x * rx, y * ry);
  }
  ctx.closePath();
}
// le corps de la bestiole, gardé en image : pelage, dos plus sombre en dents de scie, ventre clair, taches
function critCorps(K, spiky){
  objSpr(K.k + (spiky ? 'h' : ''), 0, 0, [-16, -13, 32, 26], () => {
    ctx.save(); poilu(12, 9.2, 17, 0.13); ctx.fillStyle = K.g; ctx.fill(); ctx.clip();
    ctx.fillStyle = K.dos; ctx.beginPath(); ctx.moveTo(-16, -13); ctx.lineTo(16, -13); ctx.lineTo(13, -1.5);
    for(let i = 0; i <= 8; i++) ctx.lineTo(11 - i * 2.75, (i % 2 ? -4.6 : -7.4) + Math.abs(i - 4) * 0.95);
    ctx.lineTo(-13, -1.5); ctx.fill();
    ctx.fillStyle = K.ventre; ctx.beginPath(); ctx.moveTo(-8.6, 12); for(let i = 0; i <= 8; i++) ctx.lineTo(-8 + i * 2, (i % 2 ? 1.9 : 3.6) + Math.abs(i - 4) * 0.7); ctx.lineTo(8.6, 12); ctx.fill();
    ctx.fillStyle = K.dos; for(const [x, y, r] of [[-9.4, 1.6, 1.1], [-7.7, 4.2, 0.8], [9.2, 2.3, 1], [7.9, 4.6, 0.7]]){ ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
    ctx.restore();
    poilu(12, 9.2, 17, 0.13); ctx.strokeStyle = K.dark; ctx.lineWidth = 1.5; ctx.stroke();
  });
}
function drawEnemyBody(e){
  const K = critLook(CRITTER[chIndex] || '#ff8a3d'), dark = K.dark, ko = !!e.ko;
  const cx = ix(e) + e.w / 2, base = iy(e) + e.h;
  const dx = player.x + player.w / 2 - cx, dy = player.y + player.h / 2 - base + 11;
  if(e.vf === undefined){ e.vf = e.dir; e.al = 0; }
  else if(fxTick && !ko){ e.vf += (e.dir - e.vf) * 0.16; e.al += ((Math.abs(dx) < 105 && Math.abs(dy) < 60 && !player.dead ? 1 : 0) - e.al) * 0.15; }
  // il sursaute quand il aperçoit XELIAX : un petit bond, étiré, puis il retombe tassé
  if(fxTick && !ko && !REDUCED){ const vu = e.al > 0.5; if(vu && !e.vu) e.bond = 18; e.vu = vu; if(e.bond > 0) e.bond--; }
  const bu = e.bond > 0 && !ko ? 1 - e.bond / 18 : 0, saut = bu > 0 ? Math.sin(Math.min(1, bu * 1.5) * Math.PI) : 0, tasse = bu > 0.66 ? Math.sin((bu - 0.66) * 3 * Math.PI) : 0;
  const f = e.vf, al = ko ? 0 : e.al, turn = e.dir - f;                  // turn : il vient de faire demi-tour (2 → 0)
  const ph = e.t * 1.2, step = Math.sin(ph), hop = ko ? 0 : Math.abs(step), bounce = hop * 2.4 + Math.abs(turn) * 1.6 + saut * 4;
  const sq = ko ? 0 : (hop - 0.5) * 0.17 + saut * 0.12 - tasse * 0.16;                                // < 0 : écrasé au moment où il pose le pied
  if(!ko) ombreSol(cx, base, 17 - bounce, 0.55 - bounce * 0.04, 3.4 - bounce * 0.25);
  ctx.strokeStyle = dark; ctx.lineWidth = 1.3;
  for(const s of [-1, 1]){   // le pied qui avance se lève, la pointe en l'air
    const lift = ko ? 0 : Math.max(0, Math.cos(ph) * s * e.dir) * 2.4, fx = cx + s * 6 - s * step * 2.6, fy = base - 2 - lift;
    ctx.fillStyle = K.pied; ctx.beginPath(); ctx.ellipse(fx + f * 0.8, fy, 3.7, 2.1, -f * lift * 0.14, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = K.ventre; ctx.beginPath(); ctx.arc(fx + f * 3, fy + 0.5 - lift * 0.3, 0.75, 0, TAU); ctx.arc(fx + f * 1, fy + 0.9, 0.75, 0, TAU); ctx.fill();
  }
  ctx.save(); ctx.translate(cx, base - 11.3 - bounce + sq * 8);
  ctx.rotate(ko ? 0 : f * 0.07 - turn * 0.09); ctx.scale(1 - sq * 0.8, 1 + sq);
  const rx = 12, ry = 9.2, sway = f * 1.5 - step * 1.1 - turn * 1.5;     // les mèches et les piquants suivent avec du retard
  if(e.spiky){
    // hedgehog: a fan of long white spines all over its back (dressées quand XELIAX est tout près)
    // deux rangs : derrière, des piquants courts et sombres ; devant, les longs, bruns à la base, la pointe claire
    const cote = (i, da, l) => { const a = -Math.PI / 2 + (i + da) * 0.36, ca = Math.cos(a), sa = Math.sin(a), bx = ca * rx * 0.8, by = sa * ry * 0.8; return [bx - sa * 2.9, by + ca * 2.9, ca * (rx + l) + sway * 0.6, sa * (ry + l), bx + sa * 2.9, by - ca * 2.9]; };
    const long = i => 8 + al * 1.6 * (1 + Math.sin(frame * 0.5 + i) * 0.3) - (i & 1) * 0.9;
    ctx.lineJoin = 'round'; ctx.strokeStyle = dark; ctx.lineWidth = 1; ctx.fillStyle = K.dos; ctx.beginPath();
    for(let i = -4; i <= 3; i++){ const q = cote(i, 0.5, 4.4 + al); ctx.moveTo(q[0], q[1]); ctx.lineTo(q[2], q[3]); ctx.lineTo(q[4], q[5]); } ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fbf4e4'; ctx.beginPath();
    for(let i = -3; i <= 3; i++){ const q = cote(i, 0, long(i)); ctx.moveTo(q[0], q[1]); ctx.lineTo(q[2], q[3]); ctx.lineTo(q[4], q[5]); ctx.closePath(); } ctx.fill(); ctx.stroke();
    ctx.fillStyle = K.pied; ctx.beginPath();   // la base brune, en biseau
    for(let i = -3; i <= 3; i++){ const q = cote(i, 0, long(i)), u = 0.42, v = 0.56; ctx.moveTo(q[0], q[1]); ctx.lineTo(q[0] + (q[2] - q[0]) * u, q[1] + (q[3] - q[1]) * u); ctx.lineTo(q[4] + (q[2] - q[4]) * v, q[5] + (q[3] - q[5]) * v); ctx.lineTo(q[4], q[5]); } ctx.fill();
  } else {   // trois mèches souples, chacune avec un éclat
    ctx.lineJoin = 'round'; ctx.fillStyle = K.dos; ctx.strokeStyle = dark; ctx.lineWidth = 1.3; ctx.beginPath();
    for(let i = -1; i <= 1; i++){ const h = -ry - 4.7 - al - (i ? 0 : 0.8); ctx.moveTo(i * 5.6 - 3, -ry + 2.4); ctx.quadraticCurveTo(i * 6 - 1.8, h * 0.86, i * 6.4 + sway, h); ctx.quadraticCurveTo(i * 5.8 + 1.6 + sway * 0.3, h * 0.86, i * 5.6 + 3, -ry + 2.4); } ctx.fill(); ctx.stroke();
  }
  // petits bras : ils balancent en marchant, se lèvent quand il a vu XELIAX
  ctx.strokeStyle = dark; ctx.lineWidth = 1.2; ctx.fillStyle = K.pied;
  for(const s of [-1, 1]){ const ar = ko ? 2.3 : 0.5 + s * step * 0.35 + al * 1.5, ax = s * 10.6, ay = 1.6; ctx.beginPath(); ctx.ellipse(ax + s * Math.sin(ar) * 2.4, ay + Math.cos(ar) * 2.4, 1.7, 3.3, -s * ar, 0, TAU); ctx.fill(); ctx.stroke(); }
  critCorps(K, e.spiky);
  formShade(0, 0, rx, ry, 0.7);   // v0.10.01 : volume et liseré du côté de la lumière (08b)
  const ox = f * 2.2;                                                    // le visage tourne du côté où il va
  if(ko){
    for(const s of [-1, 1]){ ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(s * 4.4, -1.5, 3.4, 3.8, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = dark; ctx.lineWidth = 0.9; ctx.stroke(); }
    koEyes(0, -1.5, 4.4, 1.7, '#14082a');
    ctx.fillStyle = '#14082a'; ctx.beginPath(); ctx.ellipse(0, 5, 2.6, 1.9, 0, 0, TAU); ctx.fill();
    ctx.restore(); return;
  }
  const lx = clamp(dx * 0.05, -1.3, 1.3), ly = clamp(dy * 0.05, -1, 1), shut = (frame + (e.from || 0) * 7 | 0) % 190 < 7;
  for(const s of [-1, 1]){
    const ex = s * 4.2 + ox, ey = -1.5, R = 1 + al * 0.1;
    ctx.strokeStyle = dark;
    if(shut){ ctx.lineWidth = 1.5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(ex - 2.6, ey + 0.4); ctx.quadraticCurveTo(ex, ey + 1.8, ex + 2.6, ey + 0.4); ctx.stroke(); }
    else {
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(ex, ey, 3.1 * R, 3.5 * R, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#14082a'; ctx.beginPath(); ctx.arc(ex + lx, ey + ly + 0.4, 1.7 - al * 0.3, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(ex + lx - 0.55, ey + ly - 0.25, 0.55, 0, TAU); ctx.fill();
      // la paupière : lourde quand il se promène, oblique quand il est fâché
      const pa = Math.PI * (0.2 - al * 0.06), t = -s * al * 0.42; ctx.fillStyle = K.paup; ctx.beginPath(); ctx.ellipse(ex, ey, 3.1 * R, 3.5 * R, 0, Math.PI + pa + t, TAU - pa + t); ctx.closePath(); ctx.fill();
      ctx.lineWidth = 0.9; ctx.beginPath(); ctx.ellipse(ex, ey, 3.1 * R, 3.5 * R, 0, 0, TAU); ctx.stroke();
    }
    ctx.lineWidth = 1.4; ctx.lineCap = 'round';                          // sourcils : froncés quand il a vu XELIAX
    ctx.beginPath(); ctx.moveTo(ex - 3 * s, ey - 5.2 + al * 1.8); ctx.lineTo(ex + 2.5 * s, ey - 3.6 - al * 1.6); ctx.stroke();
  }
  const mx = ox * 0.8;
  if(e.spiky){ ctx.fillStyle = dark; ctx.beginPath(); ctx.ellipse(ox * 1.3, 1.5, 1.7, 1.2, 0, 0, TAU); ctx.fill(); }   // la truffe du hérisson
  if(al > 0.5){ ctx.fillStyle = dark; ctx.beginPath(); ctx.ellipse(mx, 4.6, 3.4, 1 + al * 1.3, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#ff6b7d'; ctx.beginPath(); ctx.ellipse(mx - 0.6, 5.7, 1.8, 0.8 * al, 0, 0, TAU); ctx.fill(); }
  else { ctx.strokeStyle = dark; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(mx - 4, 4); ctx.quadraticCurveTo(mx, 2.4, mx + 4, 4); ctx.stroke(); }
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(mx + 1, 3.3); ctx.lineTo(mx + 2.2, 5.2); ctx.lineTo(mx + 3.2, 3.5); ctx.closePath(); ctx.fill();
  ctx.restore();
}

// v0.10 : le corps monte quand les ailes battent vers le bas, elle se penche dans son vol et suit XELIAX des yeux
const BAT_COL = ['#5a3592', '#6b44a8', '#9b7bd6'];
function drawBat(b){
  const ko = !!b.ko, w = frame * 0.38 + b.t * 3, flap = ko ? -1 : Math.sin(w), up = ko ? 0.5 : Math.max(0, Math.cos(w));   // up : l'aile remonte, à demi repliée
  const x = ix(b) + b.w / 2, y = iy(b) + b.h / 2 + (ko ? 0 : Math.sin(w - 0.9) * -1.5);
  const batCol = theme().bat || BAT_COL, aileC = batCol[3] || (batCol[3] = mixHex(batCol[0], batCol[1], 0.6));
  ctx.save(); ctx.translate(x, y);
  if(!ko) ctx.rotate(clamp(Math.cos(b.t) * b.ax * b.speed * 0.13, -0.24, 0.24));
  ctx.strokeStyle = '#1e0f3a'; ctx.fillStyle = batCol[0]; ctx.lineWidth = 1.2;
  for(const s of [-1, 1]){
    ctx.save(); ctx.translate(s * 5, -1); ctx.rotate(s * (-0.35 + flap * 0.6)); ctx.scale(s * (1 - up * 0.22), 1);
    const tip = -3 - flap * 2.4 * (1 - up);                               // le bout de l'aile traîne derrière le battement
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(8, -9, 17, tip);
    ctx.quadraticCurveTo(14, tip + 3, 13, tip + 6);
    ctx.quadraticCurveTo(10, 1, 8, 4);
    ctx.quadraticCurveTo(5, 2, 2, 4);
    ctx.closePath(); ctx.fillStyle = batCol[0]; ctx.fill(); ctx.stroke();
    ctx.fillStyle = aileC; ctx.beginPath(); ctx.moveTo(5.5, -4); ctx.quadraticCurveTo(10, -6, 15.2, tip + 0.9); ctx.quadraticCurveTo(12.6, tip + 2.6, 12, tip + 4.6); ctx.closePath(); ctx.fill();   // la membrane prend la lumière près du bord
    ctx.fillStyle = '#f2e6c8'; ctx.beginPath(); ctx.moveTo(7.4, -5.6); ctx.lineTo(8.6, -9.2); ctx.lineTo(9.8, -5.4); ctx.closePath(); ctx.fill(); ctx.lineWidth = 0.7; ctx.stroke();   // la griffe du pouce
    // v0.10.01 : les doigts de l'aile, un peu plus clairs que la membrane
    ctx.strokeStyle = batCol[1]; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(1.5, -0.5); ctx.quadraticCurveTo(8, -6.6, 15.4, tip + 0.8); ctx.moveTo(4, -2); ctx.lineTo(12.4, tip + 4.4); ctx.moveTo(3, -1); ctx.lineTo(7.8, 2.6); ctx.stroke();
    ctx.strokeStyle = '#1e0f3a'; ctx.lineWidth = 1.2;
    ctx.restore();
  }
  const ear = ko ? 2 : flap * 0.9, patte = ko ? 1.5 : up * 1.4;
  // les pattes pendent, les oreilles suivent le battement
  ctx.lineWidth = 1.3; ctx.lineCap = 'round'; ctx.beginPath(); for(const s of [-1, 1]){ ctx.moveTo(s * 2.4, 5.5); ctx.lineTo(s * 2.6, 8.4 + patte); ctx.moveTo(s * 1.5, 9.3 + patte); ctx.lineTo(s * 2.6, 8.4 + patte); ctx.lineTo(s * 3.8, 9.3 + patte); } ctx.stroke();
  ctx.fillStyle = batCol[1]; ctx.lineWidth = 1.2; ctx.beginPath();
  for(const s of [-1, 1]){ ctx.moveTo(s * 1.6, -5); ctx.quadraticCurveTo(s * 2, -9 + ear, s * (5 + ear * 0.4), -11.6 + ear); ctx.quadraticCurveTo(s * 7.6, -8 + ear, s * 6.4, -3.6); ctx.closePath(); }
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#e58aa8'; ctx.beginPath(); for(const s of [-1, 1]){ ctx.moveTo(s * 3, -5.6); ctx.lineTo(s * (4.8 + ear * 0.4), -9.6 + ear); ctx.lineTo(s * 5.6, -4.8); } ctx.fill();
  objSpr('chauve' + batCol[1], 0, 0, [-11, -10, 22, 20], () => {   // le corps : boule de poils, collerette claire
    ctx.save(); poilu(7.5, 7, 13, 0.16, 5); ctx.fillStyle = batCol[1]; ctx.fill(); ctx.clip();
    ctx.fillStyle = shade(batCol[1], -0.28); ctx.beginPath(); ctx.moveTo(-9, -9); ctx.lineTo(9, -9); ctx.lineTo(8, -3); ctx.lineTo(4, -5.4); ctx.lineTo(1.6, -4); ctx.lineTo(0, -5.6); ctx.lineTo(-1.6, -4); ctx.lineTo(-4, -5.4); ctx.lineTo(-8, -3); ctx.fill();
    ctx.fillStyle = batCol[2]; ctx.beginPath(); ctx.moveTo(-5.4, 9); for(let i = 0; i <= 6; i++) ctx.lineTo(-5.1 + i * 1.7, (i % 2 ? 0.4 : 1.9) + Math.abs(i - 3) * 0.6); ctx.lineTo(5.4, 9); ctx.fill();
    ctx.restore(); poilu(7.5, 7, 13, 0.16, 5); ctx.strokeStyle = '#1e0f3a'; ctx.lineWidth = 1.3; ctx.stroke();
  });
  formShade(0, 0, 6.8, 6.3, 0.75);
  if(ko) koEyes(0, -1.5, 3, 1.5, '#ffe14d');
  else {
    const lx = clamp((player.x + player.w / 2 - x) * 0.02, -0.9, 0.9), ly = clamp((player.y + player.h / 2 - y) * 0.02, -0.8, 1), open = (frame + b.x0 * 3 | 0) % 160 < 7 ? 0.15 : 1;
    for(const s of [-1, 1]){
      const ex = s * 2.8 + b.face * 0.8;
      ctx.fillStyle = '#ffe14d'; ctx.beginPath(); ctx.ellipse(ex, -1.5, 1.9, 2.2 * open, 0, 0, TAU); ctx.fill();
      if(open === 1){ ctx.fillStyle = '#1e0f3a'; ctx.beginPath(); ctx.ellipse(ex + lx, -1.3 + ly, 0.75, 1.25, 0, 0, TAU); ctx.fill(); }
      ctx.strokeStyle = '#1e0f3a'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(ex - s * 2.1, -2.5); ctx.lineTo(ex + s * 2.2, -4.2); ctx.stroke();   // l'arcade, méchante
    }
  }
  // elle ouvre une grande gueule quand XELIAX passe tout près
  if(fxTick && !ko) b.gueule = (b.gueule || 0) + ((Math.abs(player.x + player.w / 2 - x) < 80 && Math.abs(player.y + player.h / 2 - y) < 70 && !player.dead ? 1 : 0) - (b.gueule || 0)) * 0.16;
  const go = ko ? 0.7 : b.gueule || 0;
  if(go > 0.08){ ctx.fillStyle = '#2a0a1e'; ctx.beginPath(); ctx.ellipse(0, 3.4 + go * 0.8, 2.9, 2.5 * go, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#ff6b8a'; ctx.beginPath(); ctx.ellipse(0, 4.6 + go, 1.5, 0.9 * go, 0, 0, TAU); ctx.fill(); }
  ctx.fillStyle = '#ffffff'; ctx.beginPath();
  for(const s of [-1, 1]){ ctx.moveTo(s * 2, 3); ctx.lineTo(s * 1.2, 5.5); ctx.lineTo(s * 0.4, 3); }
  ctx.fill();
  ctx.restore();
}

// v0.10 : avant de tirer elle se tasse et tremble, le canon se gonfle et rentre, les sourcils se froncent ; le coup part et
// tout le bloc recule. Elle ne blanchit plus que quand elle est touchée (avant, aussi à chaque tir).
function drawTurret(t){
  const th = theme(), x = t.x, y = t.y, cx = x + 12, cy = y + 13;
  const charge = clamp((t.t - (t.rate - 26)) / 26, 0, 1), mv = REDUCED ? 0 : 1;
  let a = 0;
  if(t.dir === 'left') a = Math.PI; else if(t.dir === 'down') a = Math.PI / 2;
  else if(t.dir === 'aim') a = Math.atan2(player.y + player.h / 2 - cy, player.x + player.w / 2 - cx);
  const kick = t.flash > 0 ? Math.min(1, t.flash / 6) : 0, recoil = kick * 4 + charge * charge * 2.5 * mv, swell = 1 + charge * 0.28 * mv;
  const kx = -Math.cos(a) * kick * 1.8 * mv + (charge > 0.35 ? Math.sin(frame * 1.7) * 0.5 * charge * mv : 0), sq = (charge * 0.08 - kick * 0.07) * mv;
  // v0.10.01 : une ombre au sol seulement si elle est posée sur quelque chose (collée au mur : aucune)
  if(platforms.some(p => !p.gone && cx > ix(p) - 4 && cx < ix(p) + p.w + 4 && Math.abs(iy(p) - y - 24) < 5)) ombreSol(cx, y + 24, 16, 0.55, 3.4);
  // le coup parti, la bouche du canon fume
  if(fxTick && t.t > 0 && t.t < 26 && t.t % 5 === 1 && fxPlace()) fxAdd('puff', cx + Math.cos(a) * 17, cy + Math.sin(a) * 17, Math.cos(a) * 0.5 + fxS() * 0.2, Math.sin(a) * 0.4 - 0.35, 24, '#cfc8d8', 2.6 + fxR() * 1.4, -0.01, 0, 0, 0.93);
  ctx.save(); ctx.translate(cx + kx, cy); ctx.rotate(a);
  // v0.10.01 : canon rond (dégradés gardés), bouche cerclée
  rr(3 - recoil, -3.6, 13, 7.2, 3); ctx.fillStyle = gradGarde('canon', () => gradV(-3.6, 3.6, '#4b4e6c', '#8a8fb0', '#2b2d45', '#1b1c2e')); ctx.fill();
  rr(13 - recoil, -4.6 * swell, 4.5, 9.2 * swell, 2); ctx.fillStyle = gradGarde('bouche', () => gradV(-4.6, 4.6, '#6d7296', '#b4b9d6', '#4a4d6a', '#2b2d45')); ctx.fill(); ctx.strokeStyle = '#15162a'; ctx.lineWidth = 1; ctx.stroke();
  if(charge > 0) softGlow(19 - recoil, 0, 4 + charge * 7, 4 + charge * 7, '255,200,100', charge);
  ctx.restore();
  ctx.save(); ctx.translate(cx + kx, y + 24); ctx.scale(1 + sq, 1 - sq);   // écrasée par rapport au sol
  // v0.10.01 : le bloc et sa coupole, gardés en image (08b) : plaques rivetées, volume, coupole bombée
  objSpr(t.flash > 6 ? 'tourelle_blanche' : 'tourelle', 0, 0, [-14, -25, 28, 27], L => {
    rr(-12, -19, 24, 19, 5); ctx.fillStyle = t.flash > 6 ? '#ffffff' : gradV(-19, 0, th.turret[0], th.turret[1]); ctx.fill();
    if(!(t.flash > 6)){
      ctx.save(); rr(-12, -19, 24, 19, 5); ctx.clip();   // la jupe de fonte, ses bandes de danger usées, une plaque rapportée
      ctx.fillStyle = shade(th.turret[1], -0.3); ctx.fillRect(-12, -4.4, 24, 5);
      ctx.fillStyle = '#e0a63a'; for(let i = 0; i < 4; i++){ if(i === 2) continue; const u = -8.5 + i * 5; ctx.beginPath(); ctx.moveTo(u, 0); ctx.lineTo(u + 2.2, -4); ctx.lineTo(u + 4.4, -4); ctx.lineTo(u + 2.2, 0); ctx.fill(); }
      ctx.restore();
      ctx.fillStyle = 'rgba(16,14,34,0.55)'; ctx.fillRect(-12, -4.9, 24, 0.9); ctx.fillStyle = shade(th.turret[0], 0.35); ctx.fillRect(-11, -5.7, 22, 0.7);
      boiteVolume(-12, -19, 24, 19, 5, L);
      ctx.fillStyle = '#171428'; rr(-9.6, -13, 19.2, 7.2, 3.2); ctx.fill(); ctx.strokeStyle = shade(th.turret[0], 0.4); ctx.lineWidth = 0.7; ctx.stroke();   // la fente du regard
      ctx.strokeStyle = 'rgba(16,14,34,0.5)'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(8.5, -17); ctx.lineTo(10.4, -14.6); ctx.moveTo(-10.6, -15.5); ctx.lineTo(-9.4, -14.8); ctx.stroke();
      for(const rx of [-9, 9]){ ctx.fillStyle = 'rgba(16,14,34,0.55)'; ctx.beginPath(); ctx.arc(rx + 0.3, -1.6, 1.1, 0, TAU); ctx.fill(); ctx.fillStyle = shade(th.turret[0], 0.45); ctx.beginPath(); ctx.arc(rx, -1.9, 0.8, 0, TAU); ctx.fill(); }
    }
    rr(-12, -19, 24, 19, 5); ctx.strokeStyle = th.line; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -15, 7.5, Math.PI, 0); ctx.closePath(); ctx.fillStyle = shade(th.turret[1], -0.2); ctx.fill();
    ctx.save(); ctx.clip(); formShade(0, -15, 7.5, 7.5, 1); ctx.restore();
    if(!(t.flash > 6)){ ctx.strokeStyle = 'rgba(16,14,34,0.55)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(-2.4, -22); ctx.quadraticCurveTo(-3.8, -18, -3.4, -15); ctx.moveTo(2.4, -22); ctx.quadraticCurveTo(3.8, -18, 3.4, -15); ctx.stroke(); ctx.strokeStyle = th.line; ctx.lineWidth = 1.5; }
    ctx.beginPath(); ctx.arc(0, -15, 7.5, Math.PI, 0); ctx.closePath(); ctx.stroke();
  });
  const lx = clamp((player.x - x) * 0.02, -1.4, 1.4), ly = clamp((player.y - y) * 0.02, -0.8, 1), shut = charge === 0 && (frame + x | 0) % 210 < 8;
  for(const s of [-1, 1]){
    if(shut){ ctx.strokeStyle = '#8f8aa8'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(s * 4.5 - 2.4, -9); ctx.lineTo(s * 4.5 + 2.4, -9); ctx.stroke(); continue; }
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(s * 4.5, -9, 2.6, 2.8, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = charge > 0.5 ? '#ff3d3d' : '#14082a'; ctx.beginPath(); ctx.arc(s * 4.5 + lx, -9 + ly, 1.3, 0, TAU); ctx.fill();
    if(charge > 0.2){ ctx.strokeStyle = '#14082a'; ctx.lineWidth = 1.5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(s * 7.6, -13.2); ctx.lineTo(s * 1.8, -13.2 + charge * 2.4); ctx.stroke(); }
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(s * 4.5 + lx - 0.5, -9.6 + ly, 0.5, 0, TAU); ctx.fill();
  }
  ctx.restore();
  if(t.hp < t.maxHp){
    for(let i = 0; i < t.maxHp; i++){ ctx.fillStyle = i < t.hp ? '#7dff9a' : 'rgba(255,255,255,0.25)'; ctx.beginPath(); ctx.arc(cx - (t.maxHp - 1) * 3 + i * 6, y + 1, 1.8, 0, TAU); ctx.fill(); }
  }
}

function drawBullet(b){
  const x = ix(b), y = iy(b);
  if(b.kind === 'wave'){
    const cx = x + b.w / 2, base = y + b.h;
    ctx.fillStyle = 'rgba(255,190,110,0.85)';
    ctx.beginPath(); ctx.ellipse(cx, base, b.w / 2 + 3, b.h, 0, Math.PI, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath(); ctx.ellipse(cx, base, b.w / 4, b.h * 0.55, 0, Math.PI, TAU); ctx.fill();
    if(fxTick && frame % 3 === 0) particles.push({x:cx, y:base - 2, vx:-b.vx * 0.2, vy:-1, life:16, max:16, color:'#ffffff', grav:0.05, size:2.5, type:'puff', drag:0.9});
    return;
  }
  if(b.kind === 'acid'){
    const cx = x + 6, cy = y + 6;
    ctx.fillStyle = 'rgba(157,255,90,0.3)'; ctx.beginPath(); ctx.arc(cx, cy, 9, 0, TAU); ctx.fill();
    ctx.fillStyle = '#7ae04a'; ctx.beginPath(); ctx.ellipse(cx, cy, 6, 5.5 + Math.sin(frame * 0.4) * 0.8, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#2a6a10'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.arc(cx - 2, cy - 2, 1.6, 0, TAU); ctx.fill();
    return;
  }
  if(b.kind === 'snow'){
    const cx = x + 7, cy = y + 7;
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(cx, cy, 7, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#7a9ac8'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = 'rgba(160,190,230,0.6)'; ctx.beginPath(); ctx.arc(cx + 2, cy + 2, 3, 0, TAU); ctx.fill();
    return;
  }
  if(b.kind === 'icicle'){
    ctx.fillStyle = '#d6f2ff'; ctx.strokeStyle = '#3a6a9a'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + b.w, y); ctx.lineTo(x + b.w / 2, y + b.h); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fillRect(x + 3, y + 2, 2, b.h * 0.5);
    return;
  }
  if(b.kind === 'fork'){
    const cx = x + 6, cy = y + 6, d = b.vy < 0 ? -1 : 1;   // les dents pointent dans le sens de la chute
    ctx.save(); ctx.translate(cx, cy); ctx.scale(1, d);
    ctx.strokeStyle = '#ff3d5a'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(0, 2); ctx.moveTo(-4, 2); ctx.lineTo(-4, 9); ctx.moveTo(0, 2); ctx.lineTo(0, 9); ctx.moveTo(4, 2); ctx.lineTo(4, 9); ctx.moveTo(-4, 2); ctx.lineTo(4, 2); ctx.stroke();
    ctx.strokeStyle = '#eef2fa'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(0, 2); ctx.moveTo(-4, 2); ctx.lineTo(-4, 9); ctx.moveTo(0, 2); ctx.lineTo(0, 9); ctx.moveTo(4, 2); ctx.lineTo(4, 9); ctx.moveTo(-4, 2); ctx.lineTo(4, 2); ctx.stroke();
    ctx.restore();
    return;
  }
  if(b.kind === 'goldfall'){
    const cx = x + 6, cy = y + 6, sq = Math.abs(Math.cos(frame * 0.12));
    softGlow(cx, cy, 16, 16, '255,224,102', 0.4);
    ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = '#7a5200'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.ellipse(cx, cy, 2 + 5 * sq, 7, 0, 0, TAU); ctx.fill(); ctx.stroke();
    if(frame % 12 < 5){ ctx.fillStyle = '#ffffff'; star(cx + 4, cy - 5, 2.5, 0); }
    return;
  }
  if(b.kind === 'trinket'){
    // shiny loot from the magpie's hoard: a spoon, a ring, a coin
    const cx = x + 6, cy = y + 6, kind = (b.seed = b.seed || 1 + Math.floor(Math.random() * 3));
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(frame * 0.3);
    ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = '#7a5200'; ctx.lineWidth = 1;
    if(kind === 1){ ctx.beginPath(); ctx.ellipse(-3, 0, 4, 3, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillRect(0, -1, 8, 2); }
    else if(kind === 2){ ctx.lineWidth = 2.4; ctx.strokeStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(0, 0, 4, 0, TAU); ctx.stroke(); ctx.fillStyle = '#7fe8ff'; ctx.beginPath(); ctx.arc(0, -4.5, 2, 0, TAU); ctx.fill(); }
    else { ctx.beginPath(); ctx.arc(0, 0, 5, 0, TAU); ctx.fill(); ctx.stroke(); }
    ctx.restore();
    if(frame % 10 < 4){ ctx.fillStyle = '#ffffff'; star(cx + 3, cy - 4, 2.5, 0); }
    return;
  }
  if(b.kind === 'bomb'){
    const cx = x + 6, cy = y + 6, blink = (FLOOR - y) < 60 && frame % 6 < 3;
    ctx.fillStyle = blink ? '#ff3d3d' : '#1a1430';
    ctx.beginPath(); ctx.arc(cx, cy, 6, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#000000'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.arc(cx - 2, cy - 2, 1.8, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#8a6a40'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(cx + 2, cy - 5); ctx.quadraticCurveTo(cx + 4, cy - 9, cx + 6, cy - 8); ctx.stroke();
    ctx.fillStyle = frame % 4 < 2 ? '#ffd54a' : '#ff6a2a'; star(cx + 6, cy - 8, 2.6, frame * 0.4);
    return;
  }
  const col = b.kind === 'turret' ? '#ffb02e' : '#ff3d7a';
  const cx = x + 5, cy = y + 5;
  // v0.10.01 : une boule de feu : traînée et lueur en image, cœur chaud, bord sombre (elle se lit sur tous les décors)
  for(let i = 3; i >= 1; i--) softGlow(cx - b.vx * i * 1.7, cy - b.vy * i * 1.7, 8 - i * 1.2, 8 - i * 1.2, col, 0.24 * (4 - i));
  softGlow(cx, cy, 11, 11, col, 0.75);
  objSpr('boule' + col, cx, cy, [-7, -7, 14, 14], () => {
    const g = ctx.createRadialGradient(-1, -1, 0.5, 0, 0, 5.4); g.addColorStop(0, '#fffdf0'); g.addColorStop(0.4, '#fff0b8'); g.addColorStop(0.72, col); g.addColorStop(1, shade(col, -0.35));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 5.2, 0, TAU); ctx.fill(); ctx.strokeStyle = shade(col, -0.62); ctx.lineWidth = 0.9; ctx.stroke();
  });
}

function drawShot(s){
  const x = ix(s), y = iy(s);
  if(s.big){
    softGlow(x + s.w / 2, y + s.h / 2, 22, 16, '255,213,74', 0.55);
    ctx.fillStyle = '#ffd54a'; rr(x - 2, y - 2, s.w + 4, s.h + 4, 7); ctx.fill();
    ctx.fillStyle = '#ffffff'; rr(x + 3, y + 2, s.w - 6, s.h - 4, 4); ctx.fill();
    if(fxTick && frame % 2 === 0) particles.push({x:x + s.w / 2, y:y + s.h / 2, vx:-s.vx * 0.1, vy:(Math.random() - 0.5), life:14, max:14, color:'#ffd54a', grav:0, size:2.6, type:'star'});
    return;
  }
  const vert = s.vy !== 0;
  for(let i = 3; i >= 1; i--){
    ctx.fillStyle = `rgba(185,162,255,${0.12 * (4 - i)})`;
    if(vert) rr(x - 1, y + i * 5, s.w + 2, s.h, 3); else rr(x - Math.sign(s.vx) * i * 5, y - 1, s.w, s.h + 2, 3);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(185,162,255,0.45)'; rr(x - 2, y - 2, s.w + 4, s.h + 4, 4); ctx.fill();
  ctx.fillStyle = '#ffffff'; rr(x, y, s.w, s.h, 2.5); ctx.fill();
}


// v64 : la constellation d'une salle (`constellation:[[[x, y], …], …]`, « La Partition des Étoiles ») : des traits fins
// entre de petites étoiles à quatre branches, derrière tout le reste. Elle dessine la trajectoire idéale (chaque étoile
// = un geste : saut, rebond, dash, orbe…) ; sobre : pas de halo, une seule couleur, un scintillement lent.
function drawConstellation(){
  const C = room && room.constellation;
  if(!C) return;
  ctx.save();
  ctx.lineWidth = 1.2; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(255,236,170,0.2)';
  for(const line of C){
    ctx.beginPath();
    for(let i = 0; i < line.length; i++){ const [x, y] = line[i]; if(i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
    ctx.stroke();
  }
  let k = 0;
  for(const line of C) for(const [x, y] of line){
    k++;
    if(!onView(x - 6, y - 6, 12, 12, 10)) continue;
    const tw = REDUCED ? 0.75 : 0.6 + 0.3 * Math.sin(frame * 0.035 + k * 1.7);
    ctx.fillStyle = `rgba(255,236,170,${tw.toFixed(3)})`;
    star4(x, y, k % 3 ? 3 : 4.2);
  }
  ctx.restore();
}
