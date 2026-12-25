// =====================================================================
//  LA CARTE DE LUMIÈRE (v0.10.01) : l'ambiance de chaque monde et tout ce qui éclaire (lave, tirs, orbes, porte, boss…)
// =====================================================================
// Une petite toile (192 × 108) réutilisée à chaque image, agrandie avec lissage par-dessus le monde, sous l'interface :
//   1. l'ambiance du monde (LUMIERE, 01c) : claire et chaude du côté de la lumière, teintée d'ombre à l'opposé ;
//   2. chaque source PERCE l'ombre (« destination-out » : ce qui est éclairé retrouve ses vraies couleurs, comme avec un
//      « multiply »), puis ajoute un peu de sa couleur.
// Le tout est posé en un seul drawImage ordinaire. Un vrai « multiply » plein écran donne presque la même image, mais coûte
// 1,7 fois plus cher sans carte graphique et oblige les autres à relire l'écran (mesuré : outils/perf/alterne.js).
// Aucune toile, aucun dégradé créé pendant le jeu (lumBase : une fois par monde ; lumSprite : une fois par couleur).
// LITE : rien dans les mondes clairs ; mondes sombres : carte refaite une image sur deux, posée sans lissage.
// Toujours 192 × 108 : en effets légers elle faisait 128 × 72, trop petite pour la carte graphique (moins de 16384 pixels). Firefox la
// peignait au processeur et relisait chaque tache de lumière depuis la carte : 25 à 90 ms par image. Un ralentissement d'un instant
// allumait les effets légers, qui bloquaient alors le jeu à 20 img/s dans tous les mondes sombres (« La Partition des Étoiles »).
const LUM_W = 192, LUM_H = 108;     // assez grande pour que Chrome la garde sur la carte graphique (plus de 128 × 129 pixels)
const LUM_BORD = 8;               // la carte dépasse un peu de l'écran : les secousses ne montrent pas de bord
const LUM = {c:null, g:null, base:new Map(), spr:new Map(), n:0, q:[], age:0, room:null};
const LUM_MAX = 40;               // sources par image, au plus
toilesGardees(() => { LUM.c = LUM.g = LUM.vue = LUM.room = null; LUM.base.clear(); LUM.spr.clear(); LUM.q = []; });

function lumToile(w, h){ const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
// une tache de lumière : pleine au centre, qui s'éteint en douceur (aucun bord visible)
function lumSprite(col){
  let c = LUM.spr.get(col);
  if(c) return c;
  c = lumToile(160, 160);
  const g = toileCtx(c), gr = g.createRadialGradient(80, 80, 0, 80, 80, 80);
  for(let i = 0; i <= 10; i++){ const d = i / 10; gr.addColorStop(d, rgba(col, (1 - d * d) * (1 - d * d))); }
  g.fillStyle = gr; g.fillRect(0, 0, 160, 160);
  c.col = col; LUM.spr.set(col, c);
  return c;
}
// l'ambiance d'un monde, sans aucune source
const LUM_NOIR = {cave:0.46, fortress:0.38, ascent:0.36, night:0.34, nest:0.34};   // ombre la plus forte de chaque monde sombre
function lumBase(deco){
  let c = LUM.base.get(deco);
  if(c) return c;
  c = lumToile(LUM_W, LUM_H);
  const g = toileCtx(c), L = lumiere(deco), dark = !!theme().dark;
  // l'axe de la lumière, d'un coin de l'écran à l'autre
  const n = Math.hypot(L.x, L.y) || 1, ux = L.x / n, uy = L.y / n, R = Math.abs(ux) * LUM_W / 2 + Math.abs(uy) * LUM_H / 2;
  const ax = (a, ...st) => { const q = g.createLinearGradient(LUM_W / 2 + ux * R, LUM_H / 2 + uy * R, LUM_W / 2 - ux * R, LUM_H / 2 - uy * R); st.forEach(([t, col, o]) => q.addColorStop(t, rgba(col, o * a))); return q; };
  if(dark){
    const D = LUM_NOIR[deco] || 0.34;
    g.fillStyle = ax(D, [0, L.ombre, 0.62], [0.45, L.ombre, 0.92], [1, L.ombre, 1]); g.fillRect(0, 0, LUM_W, LUM_H);
    g.fillStyle = ax(0.02 + 0.12 * L.force, [0, L.col, 1], [0.5, L.col, 0]); g.fillRect(0, 0, LUM_W, LUM_H);
  } else {
    // mondes clairs : les couleurs restent vives ; un souffle de soleil d'un côté, un souffle d'ombre colorée de l'autre
    g.fillStyle = ax(L.force, [0, L.col, 0.2], [0.4, L.col, 0.03], [0.55, L.ombre, 0], [1, L.ombre, 0.2]); g.fillRect(0, 0, LUM_W, LUM_H);
  }
  LUM.base.set(deco, c);
  return c;
}
// vacillement lent d'un feu (rien avec les animations réduites) ; s : pour que deux feux ne battent pas ensemble
const lumVac = s => REDUCED ? 1 : 1 + 0.05 * Math.sin(frame * 0.09 + s) + 0.03 * Math.sin(frame * 0.23 + s * 2.3);
// ajoute une source : (x, y) dans le monde, rayons, couleur, trou = part d'ombre enlevée, teinte = couleur ajoutée
function lumAdd(x, y, rx, ry, col, trou, teinte){
  if(LUM.n >= LUM_MAX || trou + teinte <= 0.01) return;
  if(x + rx < viewX || x - rx > viewX + W || y + ry < viewY || y - ry > viewY + H) return;
  const o = LUM.q[LUM.n] || (LUM.q[LUM.n] = {x:0, y:0, rx:0, ry:0, s:null, a:0, b:0});
  o.x = x; o.y = y; o.rx = rx; o.ry = ry; o.s = lumSprite(col); o.a = Math.min(1, trou); o.b = Math.min(1, teinte); LUM.n++;
}
const LUM_TIR = {acid:'#9dff5a', goldfall:'#ffe066', spit:'#9dff5a', wave:'#ffbe6e', snow:'#dff0ff', icicle:'#cfeeff', fork:'#ffd0d8'};
const LUM_BOSS = {arena:'#c86aff', ascent:'#ff5a7a', swoop:'#ffb45a', slime:'#9df07a', magpie:'#ffd9a8', yeti:'#cfeeff', gecko:'#ffd98a'};
function lumSources(){
  const G = POWER_COLORS.gravity;
  if(lampeOn() && !player.dead && idle.phase !== 'think') lumAdd(lampeX(), lampeY(), 150, 120, '#ffc870', 0.95, 0.15 * lumVac(5));   // sa lampe (07d)
  for(const s of spikes) if(s.lava && !s.pending) lumAdd(s.x + s.w / 2, s.y - 4, s.w * 0.62 + 70, 104, '#ff7a2c', 0.95, 0.34 * lumVac(s.x));
  if(room.lava && lavaY < 1e8) lumAdd(viewX + W / 2, lavaY + 10, W, 190, '#ff7a2c', 1, 0.42 * lumVac(1));
  const hf = room.hotFloor;
  if(hf && boss && boss.alive) lumAdd((hf.x0 + hf.x1) / 2, hf.y, (hf.x1 - hf.x0) * 0.62 + 50, hf.lava ? 120 : 80, '#ff7a2c', 0.9, 0.3 * lumVac(2));
  for(const f of fires){ const k = Math.min(1, f.t / 10) * Math.min(1, (f.max - f.t) / 20); if(k > 0) lumAdd(f.x + f.w / 2, FLOOR - 12, f.w * 0.6 + 60, 74, f.acid ? '#8dff5a' : '#ff9a3c', 0.9 * k, 0.32 * k * lumVac(f.seed)); }
  if(door && !(door.op < 0.05)) lumAdd(door.x + door.w / 2, door.y + door.h * 0.55, 96, 84, '#ffd88c', 0.9 * (door.op || 0), 0.26 * (door.op || 0));
  for(const o of flips){
    if(!o.line) lumAdd(o.cx, o.cy, 74 + o.t * 40, 74 + o.t * 40, G, 0.75, 0.13 + 0.2 * o.t);
    else if(o.w > o.h) lumAdd(o.x + o.w / 2, o.y + o.h / 2, o.w * 0.6 + 30, 52, G, 0.65, 0.1 + 0.2 * o.t);
    else lumAdd(o.x + o.w / 2, o.y + o.h / 2, 60, o.h * 0.6 + 30, G, 0.65, 0.1 + 0.2 * o.t);
  }
  // une gemme cachée hors de l'écran ne se trahit pas par sa lumière
  for(const p of powerUps) if(!p.got && (p.type !== 'gem' || onView(p.x, p.y, 20, 20, 0))) lumAdd(p.x + 10, p.y + 10, 84, 84, POWER_COLORS[p.type], 0.85, 0.13);
  if(key && !key.got) lumAdd(key.x + key.w / 2, key.y + key.h / 2, 78, 66, '#ffd970', 0.85, 0.2);
  for(const c of checkpoints) if(c.active) lumAdd(c.x + 8, c.y - 24, 62, 62, '#ffe2a0', 0.6, 0.08);
  for(const t of turrets) if(t.alive){ const k = clamp((t.t - (t.rate - 26)) / 26, 0, 1); if(k > 0) lumAdd(t.x + t.w / 2, t.y + t.h / 2, 48, 48, '#ff8a5a', 0.6 * k, 0.24 * k); }
  if(boss && boss.alive){
    const k = boss.appear === undefined ? 1 : boss.appear, r = Math.max(boss.w, boss.h) + 80;
    lumAdd(ix(boss) + boss.w / 2, iy(boss) + boss.h / 2, r, r, LUM_BOSS[boss.mode] || '#ffd9a8', 0.85 * k, (boss.mode === 'arena' || boss.mode === 'ascent' ? 0.12 : 0.06) * k);
  }
  for(const s of shots){ const r = s.big ? 96 : 58; lumAdd(ix(s) + s.w / 2, iy(s) + s.h / 2, r, r, s.big ? '#ffd54a' : '#c4b0ff', 0.8, s.big ? 0.34 : 0.24); }
  for(const b of bullets) lumAdd(ix(b) + b.w / 2, iy(b) + b.h / 2, 46, 46, LUM_TIR[b.kind] || '#ff9a6a', 0.75, 0.2);
}
function lumCarte(hx, hy, avec){
  const deco = decoOf(), dark = !!theme().dark;
  if(!LUM.c){ LUM.c = lumToile(LUM_W, LUM_H); LUM.g = toileCtx(LUM.c); }
  const LUM_KX = LUM_W / (W + LUM_BORD * 2), LUM_KY = LUM_H / (H + LUM_BORD * 2);
  const g = LUM.g, z = camZoom.z > 1.001 ? camZoom.z : 1;
  g.imageSmoothingEnabled = !(LITE && !CANVAS_UI);   // effets légers : des taches si douces se posent sans lissage
  LUM.n = 0;
  if(avec) lumSources();
  LUM.vue = LUM.c;
  if(!dark && !LUM.n){ LUM.vue = lumBase(deco); return; }   // monde clair, rien qui brille : l'ambiance telle quelle, sans toucher à la carte
  g.globalAlpha = 1; g.globalCompositeOperation = 'copy'; g.drawImage(lumBase(deco), 0, 0);
  const pose = (s, x, y, rx, ry) => g.drawImage(s, (x - rx + LUM_BORD) * LUM_KX, (y - ry + LUM_BORD) * LUM_KY, rx * 2 * LUM_KX, ry * 2 * LUM_KY);
  g.globalCompositeOperation = 'destination-out';
  // XELIAX : on voit toujours clair autour de lui, loin devant et loin derrière
  g.globalAlpha = dark ? 0.94 : 0.8;
  pose(lumSprite('#ffffff'), hx, hy, dark ? 370 : 300, dark ? 300 : 240);
  const kt = dark ? 1 : 0.6, kc = dark ? 1 : 0.55, mx = z === 1 ? viewX : 0, my = z === 1 ? viewY : 0;
  const P = o => { if(z === 1){ o.x -= mx; o.y -= my; } else { const q = camPoint(o.x, o.y, viewX, viewY); o.x = q[0]; o.y = q[1]; o.rx *= z; o.ry *= z; } };
  for(let i = 0; i < LUM.n; i++){ const o = LUM.q[i]; P(o); g.globalAlpha = o.a * kt; pose(o.s, o.x, o.y, o.rx, o.ry); }
  g.globalCompositeOperation = 'source-over';
  for(let i = 0; i < LUM.n; i++){ const o = LUM.q[i]; g.globalAlpha = o.b * kc; pose(o.s, o.x, o.y, o.rx, o.ry); }
}
// ce qui est tout près d'une petite source (tir, objet de pouvoir, porte, tourelle…) s'éclaire vraiment : la couleur du décor
// est multipliée au lieu d'être voilée, la pierre garde ses détails. Mondes sombres seulement, surface totale limitée
// (LUM_ECLAT, en unités de jeu au carré), rien en effets légers.
// JAMAIS « overlay » (ni un autre mode que source-over, lighter, multiply, screen, destination-out, source-atop) dans le canvas
// du jeu : Firefox ne sait pas le faire sur la carte graphique. Il relit alors l'écran entier à chaque image (550 → 70 img/s près
// d'une porte), et si ça dure il dessine pour TOUJOURS le jeu au processeur. On fait donc le même calcul en deux temps : le
// morceau d'écran est copié dans une petite toile, multiplié par la lumière (noire au bord), puis ajouté à l'écran.
const LUM_ECLAT = 26000, ECLAT = {c:null, g:null, spr:new Map(), p:[]}, ECLAT_W = 340, ECLAT_H = 168;
toilesGardees(() => { ECLAT.c = ECLAT.g = null; ECLAT.spr.clear(); ECLAT.p = []; });
// la lumière d'une source sur fond noir : ce que « overlay » ajoute aux tons sombres, d × (2c − 1)
function eclatSprite(s){
  let c = ECLAT.spr.get(s);
  if(c) return c;
  c = lumToile(160, 160);
  const g = toileCtx(c, {alpha:false}), q = g.createRadialGradient(80, 80, 0, 80, 80, 80), v = hexRGB(s.col).map(x => Math.max(0, 2 * x - 255));
  g.fillStyle = '#000'; g.fillRect(0, 0, 160, 160);
  for(let i = 0; i <= 10; i++){ const d = i / 10, k = (1 - d * d) * (1 - d * d); q.addColorStop(d, `rgb(${v.map(x => Math.round(x * k)).join(',')})`); }
  g.fillStyle = q; g.fillRect(0, 0, 160, 160);
  ECLAT.spr.set(s, c);
  return c;
}
function lumEclat(){
  let reste = LUM_ECLAT, n = 0, X = 0;
  const m = ctx.getTransform(), k = m.a, cw = ctx.canvas.width, ch = ctx.canvas.height, P = ECLAT.p;
  if(m.b || m.c) return;
  for(let i = LUM.n - 1; i >= 0; i--){   // les tirs d'abord : ils sont à la fin de la liste
    const o = LUM.q[i], r = o.rx * 0.8;
    if(o.rx > 100 || o.ry > 100 || o.b < 0.1 || r * r * 4 > reste) continue;
    const t = Math.round(r * 2 * k), x = Math.round((o.x - r) * k + m.e), y = Math.round((o.y - r) * k + m.f);
    const x0 = Math.max(0, x), y0 = Math.max(0, y), w = Math.min(cw, x + t) - x0, h = Math.min(ch, y + t) - y0;
    if(w < 1 || h < 1 || X + w > ECLAT_W * k || h > ECLAT_H * k) continue;
    reste -= r * r * 4;
    const q = P[n] || (P[n] = {}); n++;
    q.s = o.s; q.t = t; q.x = x; q.y = y; q.x0 = x0; q.y0 = y0; q.w = w; q.h = h; q.X = X; q.a = Math.min(0.55, o.b * 2.2); X += w;
  }
  if(!n) return;
  const E = ECLAT, W2 = Math.ceil(ECLAT_W * k), H2 = Math.ceil(ECLAT_H * k);
  if(!E.c){ E.c = document.createElement('canvas'); E.g = toileCtx(E.c, {alpha:false}); }
  if(E.c.width !== W2 || E.c.height !== H2){ E.c.width = W2; E.c.height = H2; }
  const g = E.g, ga = ctx.globalAlpha;
  g.globalCompositeOperation = 'source-over';
  for(let i = 0; i < n; i++){ const q = P[i]; g.drawImage(ctx.canvas, q.x0, q.y0, q.w, q.h, q.X, 0, q.w, q.h); }
  g.globalCompositeOperation = 'multiply';
  for(let i = 0; i < n; i++){ const q = P[i], c = eclatSprite(q.s), e = c.width / q.t; g.drawImage(c, (q.x0 - q.x) * e, (q.y0 - q.y) * e, q.w * e, q.h * e, q.X, 0, q.w, q.h); }
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'lighter';
  for(let i = 0; i < n; i++){ const q = P[i]; ctx.globalAlpha = ga * q.a; ctx.drawImage(E.c, q.X, 0, q.w, q.h, q.x0, q.y0, q.w, q.h); }
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = ga; ctx.setTransform(m);
}
// l'éclairage de l'image : (hx, hy) = XELIAX à l'écran. Pages du menu et fins filmées : l'ambiance seule, sans sources
const LUM_JEU = new Set(['play', 'opening', 'talk', 'pause', 'over', 'chapter', 'win']);
function drawLighting(hx, hy){
  const lite = LITE && !CANVAS_UI;
  if(!lite || theme().dark){
    // écran à 120 Hz et plus : une seule carte par étape de jeu
    if(LUM.room !== room || LUM.lite !== lite || (LUM.f !== frame && (!lite || ++LUM.age >= 2)) || camZoom.z > 1.001 || !LUM_JEU.has(state)){ LUM.age = 0; LUM.room = room; LUM.lite = lite; LUM.f = frame; lumCarte(hx, hy, LUM_JEU.has(state)); }
    const li = ctx.imageSmoothingEnabled; if(lite) ctx.imageSmoothingEnabled = false;
    ctx.drawImage(LUM.vue, -LUM_BORD, -LUM_BORD, W + LUM_BORD * 2, H + LUM_BORD * 2);
    ctx.imageSmoothingEnabled = li;
    if(!lite && theme().dark) lumEclat();
  }
  if(hud.flash > 0){   // coup reçu : le bord de l'écran rougit
    const ga = ctx.globalAlpha; ctx.globalAlpha = ga * Math.min(1, hud.flash);
    ctx.drawImage(vignetteSprite(120, 420, 'rgba(255,40,80,0.4)'), W / 2 - 420, H / 2 - 420, 840, 840); ctx.globalAlpha = ga;
  }
}

// ---------------------------------------------------------------- les ombres au sol
// Une seule image par monde (tache douce, couleur `ombre`), posée à plat sur la surface et poussée à l'opposé de la
// lumière : longue et nette au soleil, courte et ronde sous une lumière diffuse. Elle s'arrête au bord de la plateforme.
const OMB_SPR = new Map();
toilesGardees(() => OMB_SPR.clear());
function ombreSprite(col){
  let c = OMB_SPR.get(col);
  if(c) return c;
  c = lumToile(96, 24);
  const g = toileCtx(c); g.setTransform(48, 0, 0, 12, 48, 12);
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  gr.addColorStop(0, rgba(col, 1)); gr.addColorStop(0.45, rgba(col, 0.8)); gr.addColorStop(1, rgba(col, 0));
  g.fillStyle = gr; g.fillRect(-1, -1, 2, 2);
  OMB_SPR.set(col, c);
  return c;
}
// x : milieu des pieds, y : la surface, rx : demi-largeur, a : opacité, etire : longueur de l'ombre portée (1 = au sol),
// [x0, x1] : la plateforme, sens : 1 posé dessus, -1 sous un plafond (la tache reste sur la pierre, elle ne flotte pas au-dessus)
function ombrePortee(x, y, rx, a, etire, x0, x1, sens = 1){
  const L = lumiere(), s = ombreSprite(L.ombre), pousse = -L.x * L.force;
  const long = L.y < 0 ? Math.abs(pousse) * rx * 1.8 * etire : 0;   // lumière qui vient d'en bas : juste la tache de contact
  const a0 = x - rx - (pousse < 0 ? long : 0), a1 = x + rx + (pousse > 0 ? long : 0), l = Math.max(a0, x0), r = Math.min(a1, x1);
  if(r - l < 1) return;
  const k = s.width / (a1 - a0), ry = 3, ga = ctx.globalAlpha;
  ctx.globalAlpha = ga * a;
  ctx.drawImage(s, (l - a0) * k, 0, (r - l) * k, s.height, l, y + sens * 1.2 - ry, r - l, ry * 2);
  ctx.globalAlpha = ga;
}
// l'ombre portée d'un ennemi qui marche (derrière lui ; son ombre de contact est dessinée avec lui)
function ombreEnnemi(e){
  const L = lumiere(); if(Math.abs(L.x) * L.force < 0.15) return;   // lumière d'en haut ou d'en bas : rien à allonger
  const p = platforms[e.on]; if(!p || p.gone) return;
  const px = ix(p);
  ombrePortee(ix(e) + e.w / 2, iy(e) + (e.ceil ? 0 : e.h), e.w * 0.5, 0.34, 1, px + 1, px + p.w - 1, e.ceil ? -1 : 1);
}
