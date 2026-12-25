// v0.10.01 : le décor du coin de XELIAX, dessiné comme à la main (mur, fenêtre, étagère, boiseries, lampe, comptoir, premier plan).
// Tout est cuit une fois (petBackLayer, petCuit, dans 11) : le détail ne coûte rien pendant le jeu. Pas de flou, pas de découpe.
// Le trait est vivant : plus gras dessous et du côté de l'ombre, un peu tremblé, il dépasse aux angles. Tout le hasard vient
// de `hash` (graine fixe) : rien ne bouge d'une image à l'autre. XELIAX reste devant : traits bruns et fins, couleurs passées.

// ---------------------------------------------------------------- le crayon
const DC_TRAIT = '#643619';
const dcN = (s, t) => { const i = Math.floor(t), f = t - i; return lerp(hash(s * 131 + i), hash(s * 131 + i + 1), f * f * (3 - 2 * f)) * 2 - 1; };
const dcR = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
function dcO(x, y, rx, ry, a0 = 0, a1 = TAU, rot = 0){   // ovale ou arc
  const n = Math.max(6, Math.ceil(22 * Math.abs(a1 - a0) / TAU) + (rx > 14 ? 6 : 0)), out = [], c = Math.cos(rot), s = Math.sin(rot), plein = a1 - a0 >= TAU;
  for(let i = 0; i < n + (plein ? 0 : 1); i++){ const a = a0 + (a1 - a0) * i / n, u = Math.cos(a) * rx, v = Math.sin(a) * ry; out.push([x + u * c - v * s, y + u * s + v * c]); }
  return out;
}
function dcB(...p){   // courbe de Bézier (3 ou 4 points)
  const out = [], P = p.length === 3 ? [p[0], [0, 1].map(k => (p[0][k] + 2 * p[1][k]) / 3), [0, 1].map(k => (p[2][k] + 2 * p[1][k]) / 3), p[2]] : p;
  for(let i = 0; i <= 10; i++){ const t = i / 10, u = 1 - t, q = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; out.push([0, 1].map(k => q.reduce((a, v, j) => a + v * P[j][k], 0))); }
  return out;
}
// une suite de points → des traits (coupés aux angles), rééchantillonnés et un peu tremblés
function dcSuite(p, j, s, ferme){
  const n = p.length, runs = []; let r = [];
  const q = p.map((v, i) => [v[0] + (hash(s * 7 + i) - 0.5) * j, v[1] + (hash(s * 11 + i) - 0.5) * j]);
  const tourne = i => { const a = q[(i - 1 + n) % n], b = q[i % n], c = q[(i + 1) % n]; let d = Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]); d = Math.abs(d); return Math.min(d, TAU - d) > 0.6; };
  for(let i = 0; i < n + (ferme ? 1 : 0); i++){
    r.push(q[i % n]);
    if(i > 0 && i < n + (ferme ? 0 : -1) && tourne(i)){ runs.push(r); r = [q[i]]; }
  }
  runs.push(r);
  return runs.filter(r => r.length > 1).map((r, k) => {
    let L = 0; const l = [0]; for(let i = 1; i < r.length; i++) l.push(L += Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1]));
    const m = Math.max(2, Math.ceil(L / clamp(L / 24, 0.45, 2.6))), out = []; let i = 1;
    for(let t = 0; t <= m; t++){
      const d = L * t / m; while(i < r.length - 1 && l[i] < d) i++;
      const a = r[i - 1], b = r[i], w = l[i] - l[i - 1] || 1, u = (d - l[i - 1]) / w, e = Math.min(1, d / 6, (L - d) / 6) * j * dcN(s + k * 17, d / 13);
      out.push([lerp(a[0], b[0], u) - (b[1] - a[1]) / w * e, lerp(a[1], b[1], u) + (b[0] - a[0]) / w * e]);
    }
    return out;
  });
}
// un trait plein, d'épaisseur variable ; sens = 1 ou -1 : de quel côté est le dehors (0 : trait libre)
function dcPlume(r, w, c, s, sens, depasse){
  const n = r.length - 1, G = [], D = [];
  for(let i = 0; i <= n; i++){
    const a = r[Math.max(0, i - 1)], b = r[Math.min(n, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, tx = (b[0] - a[0]) / l, ty = (b[1] - a[1]) / l;
    const ombre = sens ? 0.78 + 0.5 * clamp((ty * 0.5 - tx * 0.86) * sens, -0.7, 1) : 0.85, bout = Math.min(1, 0.35 + Math.min(i, n - i) * 0.3);
    const e = w * (ombre + 0.2 * dcN(s + 5, i / 5)) * (depasse >= 0 ? bout : 1) / 2, o = i === 0 ? -Math.max(0, depasse) : i === n ? Math.max(0, depasse) : 0;
    const x = r[i][0] + tx * o, y = r[i][1] + ty * o; G.push([x - ty * e, y + tx * e]); D.push([x + ty * e, y - tx * e]);
  }
  ctx.fillStyle = c; ctx.beginPath(); for(const v of G.concat(D.reverse())) ctx.lineTo(v[0], v[1]); ctx.closePath(); ctx.fill();
}
// une forme : aplat + contour. o : w (épaisseur, 0 = sans contour), t (couleur du trait), j (tremblé), s (graine)
function dcF(p, c, o = {}){
  const s = o.s || Math.round(p[0][0] * 7 + p[0][1] * 13 + p.length), w = o.w === undefined ? 1.15 : o.w, xs = p.map(v => v[0]), ys = p.map(v => v[1]);
  const g = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)), runs = dcSuite(p, Math.min(o.j === undefined ? 0.6 : o.j, g * 0.045), s, true);   // les petites choses tremblent moins
  if(c){ ctx.fillStyle = c; ctx.beginPath(); for(const r of runs) for(const v of r) ctx.lineTo(v[0], v[1]); ctx.closePath(); ctx.fill(); }
  if(!w) return;
  let A = 0; for(let i = 0; i < p.length; i++){ const a = p[i], b = p[(i + 1) % p.length]; A += a[0] * b[1] - b[0] * a[1]; }
  runs.forEach((r, i) => dcPlume(r, w, o.t || DC_TRAIT, s + i, A > 0 ? 1 : -1, runs.length > 1 ? Math.min(0.7, g * 0.05) : -1));
}
// un trait libre
function dcL(p, w = 0.9, c = DC_TRAIT, j = 0.5){ const s = Math.round(p[0][0] * 5 + p[0][1] * 17); dcSuite(p, j, s, false).forEach((r, i) => dcPlume(r, w, c, s + i, 0, 0)); }
// le fil du bois : quelques traits choisis, groupés, pas un partout
function dcBois(x, y, w, h, n, s, c = 'rgba(100,54,25,0.4)'){
  for(let i = 0; i < n; i++){
    const l = w * (0.18 + hash(s + i * 3) * 0.4), a = x + hash(s + i * 5 + 1) * (w - l), b = y + h * (i + 0.5 + (hash(s + i) - 0.5) * 0.7) / n;
    dcL([[a, b], [a + l * 0.5, b + (hash(s + i * 9) - 0.5) * 1.2], [a + l, b]], 0.7, c, 0.4);
  }
}
function dcNoeud(x, y, r, c = 'rgba(100,54,25,0.5)'){ dcF(dcO(x, y, r, r * 0.62), c, {w:0}); dcL(dcO(x, y, r * 1.9, r * 1.25, 0.4, 4.4), 0.6, c, 0.3); dcL(dcO(x, y, r * 2.8, r * 1.7, 3.6, 6.6), 0.5, c, 0.3); }
function dcClou(x, y){ dcF(dcO(x, y, 1.1, 1), '#6a5346', {w:0}); ctx.fillStyle = 'rgba(255,240,210,0.7)'; ctx.fillRect(x - 0.6, y - 0.7, 0.7, 0.6); }

// ---------------------------------------------------------------- le fond
// ce que XELIAX sait déjà : tant que la saison 1 n'est pas finie, pas un mot sur la pie (comme pour les coups de téléphone)
const petPieVue = () => save.bestCh[3] != null;
// les quatre carreaux de la fenêtre
function petVitres(){
  const w = PET_WIN.w / 2 - 4, h = PET_WIN.h / 2 - 4;
  return [0, 1, 2, 3].map(i => [PET_WIN.x + (i % 2) * (w + 8), PET_WIN.y + (i >> 1) * (h + 8), w, h]);
}
// deux sources : le jour, le soleil entre par la fenêtre et se couche sur le mur ; la lampe découpe un cône franc.
// La nuit, il ne reste que la lampe et un peu de lune. lampe = faux : éteinte
function drawPetBackSharp(lampe = true){
  const night = petNight();
  dcMur(night);
  dcLumiere(night, lampe);
  dcLambris(night, lampe);
  dcAccroches(night);
  dcFenetre(night);
  dcEtagere(night);
  ctx.fillStyle = night ? 'rgba(120,84,92,0.15)' : 'rgba(246,220,176,0.17)'; ctx.fillRect(0, 0, W, H);   // un voile : le fond recule derrière XELIAX
}
function dcMur(night){
  ctx.fillStyle = '#edd0a0'; ctx.fillRect(0, 0, W, H);
  // les bandes : posées à l'œil, donc pas tout à fait de la même largeur ; passées par le soleil près de la fenêtre
  for(let i = 0; i < 12; i++){
    const x = -12 + i * 56 + (hash(i * 7) - 0.5) * 7, w = 25 + hash(i * 3 + 1) * 5, pres = x < 250;
    dcF(dcR(x, -4, w, 244), pres ? '#f0d9ae' : '#f4dcb0', {w:0, j:1.4, s:i + 3});
    dcL([[x - 3, -4], [x - 2.6 + hash(i), 240]], 0.8, pres ? 'rgba(178,116,62,0.22)' : 'rgba(178,116,62,0.42)', 1.2);
    // un épi peint au pochoir de loin en loin ; certains sont presque partis
    for(let k = 0; k < 6; k++){
      const q = hash(i * 13 + k * 5); if(q < 0.16) continue;
      dcEpi(x + w / 2 + (hash(i + k * 9) - 0.5) * 2, 22 + k * 40 + (i % 2) * 20, (q - 0.5) * 0.24, `rgba(184,122,62,${pres ? 0.24 : q < 0.4 ? 0.26 : 0.46})`);
    }
  }
  // un raccord raté entre deux lés, et le papier qui se décolle dans le coin
  dcL([[443, 18], [443.6, 90], [442.8, 236]], 0.8, 'rgba(120,70,34,0.5)', 0.8);
  dcF([[W + 3, 206], [W + 3, 238], [616, 238], ...dcB([616, 238], [622, 220], [W + 3, 206])], '#c9a578', {w:0.9});   // le plâtre
  dcL([[628, 225], [633, 230], [631, 236]], 0.7, 'rgba(110,66,34,0.6)'); dcF([[W + 3, 203], ...dcB([W + 3, 203], [624, 212], [616, 237]), ...dcB([616, 237], [609, 230], [611, 218]), ...dcB([611, 218], [620, 206], [W + 3, 203])], '#f8e8c6', {w:1.1});   // le papier roulé, vu de dos
  // une ancienne fuite, au plafond à droite
  dcF([...dcB([566, 2], [560, 26], [580, 30]), ...dcB([580, 30], [592, 46], [604, 28]), ...dcB([604, 28], [628, 26], [622, 2])], 'rgba(170,106,52,0.16)', {w:0.9, t:'rgba(150,88,40,0.34)'});
  ctx.fillStyle = night ? 'rgba(42,22,64,0.3)' : 'rgba(150,84,40,0.12)'; ctx.fillRect(0, 0, W, H);   // la pénombre : c'est la lumière qui révèle le mur
  // la corniche et son ombre, une forme franche
  dcF([[-4, -4], [W + 4, -4], [W + 4, 15], [470, 13.4], [250, 15.4], [-4, 13]], 'rgba(92,44,24,0.3)', {w:0, j:1});
  dcF(dcR(-6, -6, W + 12, 13), night ? '#7d5038' : '#a4693c', {});
  dcL([[-4, 3.2], [W + 4, 2.6]], 0.8, night ? '#a87a5c' : '#d39a62');
}
function dcEpi(x, y, r, c){
  ctx.save(); ctx.translate(x, y); ctx.rotate(r);
  dcL([[0, 8], [0.6, 0], [0, -6]], 0.8, c, 0.3);
  for(let k = 0; k < 3; k++) for(const d of [-1, 1]) dcF([[0, 1 - k * 3.2], [d * 2.4, -1.6 - k * 3.2], [d * 2.2, -4.4 - k * 3.2], [d * 0.3, -1.8 - k * 3.2]], c, {w:0, j:0.4, s:k * 3 + d + 9 + Math.round(x)});
  ctx.restore();
}
function dcLumiere(night, lampe){
  if(!night) for(let i = 0; i < 2; i++) for(let j = 0; j < 2; j++){   // les quatre carreaux de soleil, couchés sur le mur
    const x = 262 + i * 82, y = 118 + j * 66 + i * 20; dcF([[x, y], [x + 72, y + 17], [x + 72, y + 75], [x, y + 58]], 'rgba(255,238,176,0.5)', {w:0, j:1.6});
  }
  if(!lampe) return;
  const lx = PET_LAMP.x, c = a => `rgba(255,212,128,${night ? a : a * 0.62})`;
  dcF([[lx - 21, 57], [lx + 21, 57], ...dcB([lx + 21, 57], [lx + 190, 118], [W + 10, 268]), [W + 10, H], [-10, H], ...dcB([-10, 236], [lx - 130, 118], [lx - 21, 57])], c(0.24), {w:0, j:1.2});
  dcF([[lx - 16, 57], [lx + 16, 57], ...dcB([lx + 16, 57], [lx + 110, 128], [lx + 196, H]), [lx - 176, H], ...dcB([lx - 176, H], [lx - 96, 128], [lx - 16, 57])], c(0.24), {w:0, j:1.2});
}
// le soubassement : des lames de récupération, aucune de la même largeur, et une qui a été changée
function dcLambris(night, lampe){
  let x = -8, i = 0;
  const T = night ? ['#9a6040', '#92593a', '#a16746'] : ['#c4844c', '#b97743', '#cc8f57'];
  while(x < W){
    const w = 24 + hash(i * 5 + 2) * 23, neuve = i === 13;
    dcF(dcR(x, 240, w, H - 236), neuve ? (night ? '#b98a62' : '#dcae78') : T[Math.floor(hash(i * 3 + 7) * 3)], {w:1.05, s:i + 40});
    ctx.fillStyle = 'rgba(255,222,170,0.2)'; ctx.fillRect(x + 1.6, 248, 1.2, 40);
    if(hash(i * 11) > 0.35) for(let k = 0; k < 2; k++){ const a = x + 5 + hash(i + k * 7) * (w - 10); dcL([[a, 250 + hash(i * k) * 8], [a + 0.9, 264], [a - 0.4, 276 + hash(i + k) * 14]], 0.7, 'rgba(100,54,25,0.38)', 0.7); }
    if(i % 5 === 2) dcNoeud(x + w * 0.55, 262 + hash(i) * 8, 1.7);
    dcClou(x + 4.2, 251.5); if(hash(i * 17) > 0.25) dcClou(x + w - 4, 252 + hash(i));
    x += w; i++;
  }
  // un coup de chariot, le bois clair dessous
  dcF([[566, 256], [577, 254], [580, 258], [571, 260]], night ? '#c39a74' : '#e6bd8a', {w:0.7});
  dcL([[558, 259], [584, 256]], 0.8, 'rgba(100,54,25,0.5)');
  dcF([[-4, 247], [W + 4, 247], [W + 4, 250.4], [300, 249.6], [-4, 250.8]], 'rgba(80,38,14,0.36)', {w:0});
  dcF(dcR(-6, 234, 420, 10), night ? '#aa7049' : '#d89c60', {j:0.9}); dcF(dcR(413, 234.8, 240, 10), night ? '#a56c47' : '#d3955a', {j:0.9});   // la cimaise, en deux longueurs
  dcL([[-4, 236.4], [408, 236.6]], 1, night ? '#cf9a70' : '#f2c68e'); dcL([[417, 237.4], [W + 4, 236.8]], 1, night ? '#cf9a70' : '#f2c68e');
  dcBois(0, 238, 410, 5, 3, 21); dcBois(420, 238, 210, 5, 2, 31); dcClou(408, 239.6); dcClou(418, 240);
  dcF([[596, 233.6], [604, 233.8], [602, 237], [598, 236]], night ? '#6d4430' : '#a06535', {w:0.7});   // une entaille
  if(night) return;
  dcF([[182, 244], [214, 244], [226, H], [190, H]], 'rgba(255,232,170,0.16)', {w:0});
}
// ce qui est punaisé ou pendu : la photo de Gaston, l'ardoise, l'avis de recherche
function dcAccroches(night){
  const ombre = (p, dx = 3, dy = 3.4) => dcF(p.map(v => [v[0] + dx, v[1] + dy]), 'rgba(84,40,20,0.28)', {w:0});
  // la photo, un peu de travers : Gaston, son casque et un grand sourire
  ctx.save(); ctx.translate(213, 101); ctx.rotate(-0.07);
  dcL([[-10, -21], [0, -31], [9, -21]], 0.8, '#7a5236'); dcClou(0, -31.4);
  ombre(dcR(-17, -21, 34, 41));
  dcF(dcR(-17, -21, 34, 41), night ? '#7c4e32' : '#96603a', {w:1.3}); dcF(dcR(-13.4, -17.4, 26.8, 33.8), '#efe0bf', {w:0.7});
  dcF(dcR(-11, -15, 22, 25), '#a9b7a0', {w:0.6}); dcF([[-11, 4], [-4, 1], [5, 4], [11, 2], [11, 10], [-11, 10]], '#7f8f74', {w:0});
  dcF(dcO(0.4, 2, 8.2, 7.6), '#8f7a69', {w:0.9, t:'#3f2d24'});
  dcF(dcO(1.6, 6.2, 4.6, 2.8), '#b8a596', {w:0});
  dcF([[-8.6, -0.4], ...dcO(0, -1, 7.6, 7.6, Math.PI, TAU), [8.8, -0.6], [8.6, 1.2], [-8.4, 1.4]], '#eebb38', {w:0.9, t:'#6d4a10'}); dcF(dcO(3.6, -4.4, 1.9, 1.9), '#fff3c4', {w:0.7, t:'#6d4a10'});
  dcL(dcO(0.6, 3.6, 1.2, 1.1, Math.PI, TAU), 0.8, '#3f2d24', 0.1); dcL(dcO(4.8, 3.4, 1.2, 1.1, Math.PI, TAU), 0.8, '#3f2d24', 0.1);
  dcF(dcO(7.4, 5.6, 2.5, 1.9), '#eb9fae', {w:0.7, t:'#3f2d24'}); dcL(dcB([-1, 7], [2, 9.6], [5, 7.4]), 0.8, '#3f2d24', 0.1);
  dcL([[-7, 13.4], [-2, 12.4], [1, 13.8], [6, 12.6]], 0.8, '#7a5236', 0.5);   // sa signature
  dcL([[4, -15], [9, -6], [7.6, 1]], 0.5, 'rgba(255,255,255,0.75)');
  ctx.restore();
  // l'ardoise du boulanger
  ctx.save(); ctx.translate(329, 59); ctx.rotate(0.025);
  dcL([[-22, -20], [1, -36], [24, -20]], 0.8, '#7a5236'); dcClou(1, -36.4);
  ombre(dcR(-37, -21, 74, 43), 3.4, 4);
  dcF(dcR(-37, -21, 74, 43), night ? '#8c5b3b' : '#ab7344', {w:1.35, j:1});
  dcF(dcR(-32.4, -16.6, 65, 34), '#3f4640', {w:0.9});
  dcF([[-30, 8], [-8, 3], [14, 9], [30, 4], [30, 15], [-30, 15]], 'rgba(228,232,216,0.1)', {w:0}); dcF([[-28, -13], [-6, -15], [6, -9], [-20, -7]], 'rgba(228,232,216,0.09)', {w:0});   // la craie effacée d'hier
  dcBois(-36, 17.4, 72, 4, 2, 77); dcBois(-36, -21, 72, 4, 2, 78);
  const [a, b] = petPieVue() ? ['Ne pas ouvrir', 'à la pie !'] : ['Ne pas jongler', 'avec les olives !'];
  ctx.rotate(-0.03); txt(a, 0, -2.6, 9.2, '#efeada', 600); txt(b, 0, 8.8, 9.2, '#efeada', 600);
  dcL([[-16, 12.6], [2, 11.4], [17, 12.4]], 0.9, 'rgba(239,234,218,0.85)', 0.9);
  dcF(dcR(19, 16, 8, 2.4), '#efeada', {w:0.6}); ctx.restore();   // la craie, posée sur le cadre
  if(!petPieVue()){   // la marque claire d'un cadre enlevé, et son clou
    dcF(dcR(383, 62, 40, 54), night ? 'rgba(226,196,176,0.34)' : 'rgba(255,242,208,0.62)', {w:0.7, t:'rgba(120,70,34,0.34)'}); dcClou(403, 59); dcL([[403, 60], [403.6, 66]], 0.6, 'rgba(120,70,34,0.5)');
    return;
  }
  // l'avis de recherche : XELIAX a dessiné la pie de mémoire
  ctx.save(); ctx.translate(404, 88); ctx.rotate(0.045);
  const f = [[-23, -30], [23, -31], [23.6, 26], [18, 31], [-22, 30]];
  ombre(f, 2.4, 3); dcF(f, '#f3e4bf', {w:1.1}); dcF([[23.6, 26], [18, 31], [17, 25]], '#d9bd8c', {w:0.9});   // un coin corné
  txt('Recherchée', 0, -20.6, 8.2, '#8e2a22', 700); dcL([[-18, -17.4], [2, -18], [18, -17]], 0.9, '#8e2a22', 0.7);
  const n = '#2c2740';
  dcF([[-6, 3], [-18, 11], [-16.6, 13.6], [-3, 8]], n, {w:0.6, t:n});   // la queue
  dcF(dcO(0, 3, 8.4, 6.2, 0, TAU, 0.3), n, {w:0.8, t:n}); dcF(dcO(3, 6.4, 4.2, 2.8, 0, TAU, 0.4), '#f7efdc', {w:0});
  dcF(dcO(7, -5, 5, 4.6), n, {w:0.8, t:n}); dcF([[11, -6.6], [18.6, -4], [11, -2.6]], '#d99a35', {w:0.7});
  dcF(dcO(8, -6, 1.7, 1.8), '#ffffff', {w:0}); dcF(dcO(8.4, -5.8, 0.8, 0.8), n, {w:0}); dcL([[4.6, -9.4], [9.8, -8]], 1.1, '#8e2a22', 0.2);   // l'air méchant
  dcL([[-5, 1], [0, 5], [-7, 7]], 0.8, '#5a68a4', 0.5); dcL([[-1, 9], [-2, 14]], 0.8, '#c07f28', 0.3); dcL([[3, 9], [4, 14]], 0.8, '#c07f28', 0.3);
  dcF([[13, -1.6], [21, -4.6], [21.6, -2.6], [13.6, 0.6]], '#d69a4c', {w:0.7});   // la ficelle, dans son bec
  txt('Prime : 1 olive', -2, 23.6, 7, '#5a2a10', 600);
  dcF([[-4.6, -33], [5, -34], [5.4, -28.6], [-4.4, -27.8]], 'rgba(214,170,96,0.92)', {w:0.6});   // le papier collant
  ctx.restore();
}
// la fenêtre, sur les Plaines : le moulin, le village, le chemin, et là-bas l'arbre avec un gros nid
function dcFenetre(night){
  const wx = PET_WIN.x, wy = PET_WIN.y, ww = PET_WIN.w, wh = PET_WIN.h, C = (j, n) => night ? n : j, tr = C('#6d7a55', '#1c2c44'), V = petVitres();
  dcF([[wx - 5, wy - 4], [wx + ww + 15, wy - 5], [wx + ww + 15, wy + wh + 12], [wx - 5, wy + wh + 12]], 'rgba(84,40,20,0.26)', {w:0});   // l'ombre du cadre sur le mur
  ctx.fillStyle = C('#93cbe0', '#1d2b5e'); ctx.fillRect(wx, wy, ww, wh);
  dcF([[wx, wy + 38], [wx + 40, wy + 33], [wx + 92, wy + 40], [wx + ww, wy + 34], [wx + ww, wy + wh], [wx, wy + wh]], C('#b9dfe2', '#2a3b74'), {w:0});
  const lune = [wx + 108, wy + 27];
  if(night){
    for(let k = 0; k < 15; k++){
      const x = wx + 6 + (k * 53) % (ww - 12), y = wy + 6 + (k * 37) % 42; if(Math.hypot(x - lune[0], y - lune[1]) < 18) continue;
      ctx.fillStyle = k % 4 ? 'rgba(236,232,210,0.7)' : '#f6efd2'; if(k % 4) ctx.fillRect(x, y, 1.1, 1.1); else { dcL([[x - 2.2, y], [x + 2.2, y]], 0.9, '#f6efd2', 0.1); dcL([[x, y - 2.4], [x, y + 2.4]], 0.9, '#f6efd2', 0.1); }
    }
    dcF([...dcO(lune[0], lune[1], 12, 12, 0.333, 4.56), ...dcO(lune[0] + 6, lune[1] - 5, 10.4, 10.4, 3.862, 1.031)], '#f1dfa8', {w:0.8, t:'#b9a472'});
    dcF(dcO(lune[0] - 7.6, lune[1] + 2, 1.8, 1.5), '#dcc78c', {w:0}); dcF(dcO(lune[0] - 3.4, lune[1] + 8, 1.4, 1.1), '#dcc78c', {w:0});
  } else {
    dcF(dcO(lune[0], lune[1], 10.5, 10.2), '#f8dc86', {w:0.8, t:'#d3a24c'});
  }
  // un long nuage qui s'effiloche, tiré par le vent, devant le soleil ou la lune
  dcF([[wx + 82, wy + 37], ...dcB([wx + 84, wy + 31], [wx + 92, wy + 27], [wx + 97, wy + 32]), ...dcB([wx + 97, wy + 32], [wx + 98, wy + 21], [wx + 114, wy + 21], [wx + 116, wy + 31]), ...dcB([wx + 116, wy + 31], [wx + 122, wy + 25], [wx + 132, wy + 28], [wx + 131, wy + 34]), ...dcB([wx + 131, wy + 34], [wx + 142, wy + 32], [wx + 158, wy + 37]), [wx + 138, wy + 38.6], [wx + 108, wy + 37.6]], C('#fbf5e4', '#4a5a90'), {w:0.7, t:C('#a9c4c6', '#6d7cb0')});
  dcF([[wx + 2, wy + 20], ...dcB([wx + 6, wy + 14], [wx + 14, wy + 12], [wx + 18, wy + 17]), [wx + 34, wy + 21], [wx + 14, wy + 22.4]], C('#fbf5e4', '#3d4d84'), {w:0});
  // les collines du fond, le bois, puis les champs
  dcF([[wx, wy + 62], ...dcB([wx, wy + 62], [wx + 30, wy + 48], [wx + 66, wy + 62]), ...dcB([wx + 66, wy + 62], [wx + 104, wy + 54], [wx + ww, wy + 66]), [wx + ww, wy + 90], [wx, wy + 90]], C('#a6cdb0', '#33506a'), {w:0.7, t:tr});
  dcF([[wx, wy + 78], ...dcB([wx, wy + 78], [wx + 20, wy + 62], [wx + 52, wy + 70]), ...dcB([wx + 52, wy + 70], [wx + 90, wy + 82], [wx + ww, wy + 72]), [wx + ww, wy + wh], [wx, wy + wh]], C('#b7cf7c', '#35564f'), {w:0.8, t:tr});
  dcF([[wx + 85, wy + 86], [wx + 118, wy + 84.6], [wx + 111, wy + 98], [wx + 80, wy + 99]], C('#e0c266', '#575a4a'), {w:0.6, t:tr});   // un champ de blé
  for(let k = 0; k < 5; k++) dcL([[wx + 89 + k * 6.2, wy + 86.6], [wx + 84 + k * 6, wy + 97.6]], 0.6, C('#b98e38', '#3f4438'), 0.4);
  // le chemin qui monte au moulin
  dcF([[wx + 62, wy + wh], ...dcB([wx + 62, wy + wh], [wx + 58, wy + 92], [wx + 38, wy + 84]), ...dcB([wx + 38, wy + 84], [wx + 26, wy + 78], [wx + 24, wy + 70]), [wx + 27, wy + 70], ...dcB([wx + 27, wy + 70], [wx + 34, wy + 78], [wx + 46, wy + 82]), ...dcB([wx + 46, wy + 82], [wx + 72, wy + 90], [wx + 82, wy + wh])], C('#e8d3a0', '#6a6f78'), {w:0.6, t:tr});
  // le village : trois maisons de guingois et un clocher
  const maison = (x, y, w, h, toit, feu) => {
    dcF([[x, y], [x + 0.4, y - h], [x + w, y - h + 0.6], [x + w, y]], C('#f6e7c6', '#76789a'), {w:0.75, t:C('#7d5a3c', '#1c2440')});
    dcF([[x - 1.8, y - h + 0.6], [x + w * 0.42, y - h * 1.9], [x + w + 1.8, y - h + 1]], C(toit, '#4a4268'), {w:0.8, t:C('#7d5a3c', '#1c2440')});
    if(feu !== false) dcF(dcR(x + w * 0.52, y - h * 0.72, 2.2, 2.6), C('#8a6a52', '#ffd070'), {w:0, j:0.3});
  };
  maison(wx + 86, wy + 82, 9, 7, '#c2714c'); maison(wx + 105, wy + 83, 11, 8, '#b5603f'); maison(wx + 119, wy + 81, 8, 6, '#cf8a55', false);
  dcF([[wx + 98, wy + 83], [wx + 98.4, wy + 72], [wx + 103, wy + 72], [wx + 103, wy + 83]], C('#eeddb8', '#6c6e92'), {w:0.75, t:C('#7d5a3c', '#1c2440')}); dcF([[wx + 97, wy + 72.4], [wx + 100.8, wy + 62], [wx + 104.4, wy + 72.4]], C('#7f8f9e', '#3a3c60'), {w:0.75, t:C('#5b5148', '#1c2440')});
  // le moulin, sur sa butte : une aile a perdu une latte
  const mx = wx + 26, my = wy + 35;
  dcF([[mx - 8.6, wy + 73], [mx - 5.4, my + 1], [mx + 5.2, my + 1], [mx + 8.4, wy + 73]], C('#f7e8c8', '#8385a6'), {w:1, t:C('#7d5a3c', '#1c2440')});
  dcF([[mx + 2, my + 1], [mx + 5.2, my + 1], [mx + 8.4, wy + 73], [mx + 3.4, wy + 73]], C('#d9bd92', '#5f6188'), {w:0});
  dcF([[mx - 7, my + 2], ...dcB([mx - 6.4, my - 4], [mx, my - 12], [mx + 6.4, my - 4]), [mx + 7, my + 2]], C('#b5603f', '#473f66'), {w:0.95, t:C('#7d5a3c', '#1c2440')});
  dcF(dcR(mx - 2, wy + 64, 4.4, 8.6), C('#8a5a38', '#ffd070'), {w:0.7});
  for(let q = 0; q < 4; q++){
    ctx.save(); ctx.translate(mx + 0.6, my - 1); ctx.rotate(0.42 + q * Math.PI / 2 + (hash(q) - 0.5) * 0.08);
    dcL([[0, 0], [22, 0.4]], 1.2, C('#6d4a30', '#1c2440'), 0.3); dcF([[5, 0.6], [21, 0.6], [21, 5.4], [5, 4.4]], C('#fbf3de', '#a3a5c0'), {w:0.7, t:C('#7d5a3c', '#1c2440')});
    for(let k = 0; k < 4; k++) if(q !== 1 || k !== 2) dcL([[8 + k * 3.6, 0.8], [8 + k * 3.6, 4.8]], 0.5, C('#7d5a3c', '#1c2440'), 0.2);
    ctx.restore();
  }
  dcF(dcO(mx + 0.6, my - 1, 1.7, 1.7), C('#7d5a3c', '#1c2440'), {w:0});
  // l'arbre mort et le nid, où quelque chose brille
  const ax = wx + 138, ay = wy + 101, at = C('#6f5340', '#141d34');
  dcF([[ax - 3.6, ay], ...dcB([ax - 2.4, ay - 8], [ax - 3, ay - 16], [ax - 1.6, ay - 26]), [ax + 1.2, ay - 26], ...dcB([ax + 1.2, ay - 26], [ax + 1.4, ay - 12], [ax + 3.8, ay])], C('#8d6c52', '#25304e'), {w:0.8, t:at});
  dcL([[ax - 1, ay - 19], [ax - 8, ay - 27], [ax - 9, ay - 33]], 1.5, at); dcL([[ax, ay - 23], [ax + 6, ay - 31], [ax + 5, ay - 36]], 1.5, at); dcL([[ax + 4, ay - 28], [ax + 10, ay - 31]], 1, at); dcL([[ax - 6, ay - 25], [ax - 12, ay - 26]], 1, at);
  dcF([[ax - 7.4, ay - 32], ...dcB([ax - 6, ay - 25], [ax + 4, ay - 24.6], [ax + 6, ay - 32]), [ax - 1, ay - 30.6]], C('#a07b4c', '#33395a'), {w:0.9, t:at});
  for(const [a, b, c, d] of [[-9.6, -31, -2, -28], [-1, -27, 8, -30.6], [-6, -26.6, 2, -29]]) dcL([[ax + a, ay + b], [ax + c, ay + d]], 0.7, at, 0.4);
  ctx.fillStyle = C('#fff3b0', '#ffe28a'); star(ax + 1, ay - 33, 2.5, 0.3);
  // le pré devant : hautes herbes, une barrière à qui il manque une planche
  dcF([[wx, wy + 100], ...dcB([wx, wy + 100], [wx + 24, wy + 92], [wx + 56, wy + 104]), ...dcB([wx + 88, wy + 102], [wx + 120, wy + 90], [wx + ww, wy + 96]), [wx + ww, wy + wh], [wx, wy + wh]], C('#8db560', '#27423f'), {w:0.9, t:tr});
  for(let k = 0; k < 4; k++){ const x = wx + 6 + k * 12, y = wy + 103 + (k % 2); dcF([[x, y + 6], [x + 0.4, y - 7 - k % 2], [x + 2.8, y - 7.6], [x + 3, y + 6]], C('#c39a68', '#4c566c'), {w:0.7, t:C('#7d5a3c', '#16213a')}); }
  dcL([[wx + 4, wy + 99], [wx + 30, wy + 101.6]], 1.4, C('#a87d50', '#3c465e')); dcL([[wx + 4, wy + 104], [wx + 47, wy + 106]], 1.4, C('#a87d50', '#3c465e'));
  for(let k = 0; k < 11; k++){ const x = wx + 84 + k * 6 + hash(k) * 4, y = wy + 108; dcL([[x, y], [x + (hash(k * 3) - 0.4) * 4, y - 5 - hash(k * 5) * 4]], 0.8, C('#5f8a3e', '#16302f'), 0.4); }
  // la vitre : l'ombre du cadre, un seul reflet, le coin fendu recollé au papier, la farine et trois doigts
  for(const [x, y, w, h] of V){ ctx.fillStyle = 'rgba(30,24,50,0.2)'; ctx.fillRect(x, y, w, 2.8); ctx.fillRect(x, y, 2.6, h); }
  { const [x, y, w, h] = V[0]; dcF([[x + 50, y], [x + 60, y], [x + 44, y + h], [x + 34, y + h]], C('rgba(255,255,255,0.22)', 'rgba(200,210,255,0.09)'), {w:0}); }
  { const [x, y, w] = V[1], X = x + w, c = C('rgba(255,255,255,0.95)', 'rgba(214,222,255,0.7)');
    dcL([[X - 23, y], [X - 17, y + 9], [X - 18.6, y + 14], [X - 8, y + 23], [X, y + 27]], 0.9, c, 0.6); dcL([[X - 18.6, y + 14], [X - 26, y + 21], [X - 27, y + 27]], 0.7, c, 0.6); dcL([[X - 17, y + 9], [X - 5, y + 6]], 0.6, c, 0.6);
    ctx.save(); ctx.translate(X - 15, y + 14); ctx.rotate(0.78); dcF(dcR(-11, -2.7, 22, 5.4), C('#e3c48a', '#a08a6e'), {w:0.8}); ctx.rotate(-1.5); dcF([[-9, -2.5], [9, -3], [8.4, 2.4], [-9.6, 2.8]], C('#ecd09a', '#ab9576'), {w:0.8}); ctx.restore(); }
  { const [x, y, w, h] = V[2], f = C('rgba(255,252,242,0.6)', 'rgba(220,220,236,0.24)');
    dcF([[x, y + h], [x, y + h - 5], [x + 12, y + h - 3], [x + 30, y + h - 6], [x + 50, y + h - 2.4], [x + w, y + h - 3.6], [x + w, y + h]], f, {w:0, j:1.4});
    dcF(dcO(x + 55, y + h - 14, 4.6, 4, 0, TAU, 0.2), f, {w:0}); for(const [a, b, r] of [[49.6, -20, 0.5], [54.6, -22.4, 0.05], [60, -20.6, -0.4]]) dcF(dcO(x + a, y + h + b, 1.7, 3, 0, TAU, -r), f, {w:0}); }
  // le cadre : quatre planches qui ne tombent pas tout à fait juste
  const bois = C('#a26d40', '#8a573a'), clair = C('#d29c62', '#b98a66'), som = C('#8a5830', '#6f452e');
  dcF([[wx + ww / 2 - 4, wy - 2], [wx + ww / 2 + 4, wy - 2], [wx + ww / 2 + 4.4, wy + wh + 2], [wx + ww / 2 - 4, wy + wh + 2]], bois, {}); dcF(dcR(wx - 2, wy + wh / 2 - 4, ww + 4, 8), bois, {});
  for(const [a, b] of [[0, wh / 2 - 5], [wh / 2 + 5, wh]]) dcL([[wx + ww / 2 + 2, wy + a], [wx + ww / 2 + 2.2, wy + b]], 1.1, clair, 0.3); dcL([[wx, wy + wh / 2 - 2], [wx + ww, wy + wh / 2 - 2.2]], 1.1, clair, 0.3);
  dcF([[wx - 11, wy - 4], [wx, wy - 3], [wx, wy + wh + 3], [wx - 10, wy + wh + 10]], bois, {w:1.25}); dcF([[wx + ww, wy - 3], [wx + ww + 10, wy - 5], [wx + ww + 11, wy + wh + 10], [wx + ww, wy + wh + 3]], som, {w:1.3});
  dcF([[wx - 13, wy - 11], [wx + ww + 12, wy - 9.4], [wx + ww + 12.6, wy], [wx - 12.4, wy]], bois, {w:1.3, j:0.9});
  dcL([[wx - 11, wy - 8.6], [wx + ww + 10, wy - 7.4]], 1.1, clair); dcL([[wx - 8.6, wy + 3], [wx - 8.2, wy + wh + 4]], 1.1, clair);
  dcBois(wx - 8, wy - 7, ww + 14, 6, 3, 51); dcNoeud(wx + 104, wy - 4.4, 1.5); dcClou(wx - 7, wy - 4.6); dcClou(wx + ww + 6, wy - 3.8); dcClou(wx + ww / 2, wy + wh / 2);
  dcL([[wx + ww + 4, wy + 20], [wx + ww + 5.6, wy + 40], [wx + ww + 4.6, wy + 58]], 0.7, 'rgba(70,34,14,0.5)'); dcL([[wx + ww + 7, wy + 34], [wx + ww + 7.4, wy + 74]], 0.6, 'rgba(70,34,14,0.4)');
  dcF([[wx - 1, wy + wh], [wx + ww + 1, wy + wh - 0.6], [wx + ww + 1, wy + wh + 9], [wx - 1, wy + wh + 9]], bois, {w:1.1}); dcL([[wx + 2, wy + wh + 2], [wx + ww - 2, wy + wh + 1.8]], 1, clair);
  // le rebord, usé là où il s'accoude
  dcF([[wx - 14, wy + wh + 16], [wx + ww + 18, wy + wh + 16], [wx + ww + 14, wy + wh + 21], [wx - 8, wy + wh + 22]], 'rgba(84,40,20,0.3)', {w:0});
  dcF([[wx - 18, wy + wh + 6], [wx + ww + 16, wy + wh + 7], [wx + ww + 17, wy + wh + 17], [wx - 17, wy + wh + 16]], bois, {w:1.35, j:0.9});
  dcL([[wx - 16, wy + wh + 8.6], [wx + ww + 14, wy + wh + 9.4]], 1.4, clair); dcF([[wx + 58, wy + wh + 7.4], [wx + 104, wy + wh + 7.6], [wx + 96, wy + wh + 10.6], [wx + 66, wy + wh + 10.4]], C('#e6bd86', '#cba07c'), {w:0});
  dcBois(wx - 14, wy + wh + 10, ww + 26, 6, 3, 61);
  // le pot fêlé : un noyau d'olive qu'il a planté, et qui a pris
  const px = wx - 8, py = wy + wh + 8;
  dcF(dcO(px + 4, py + 1, 11, 2.2), 'rgba(70,34,14,0.34)', {w:0});
  dcL(dcB([px, py - 16], [px - 3, py - 28], [px + 3, py - 42]), 1.3, C('#7a6a3c', '#4b4e3e'));
  for(const [a, b, r, l] of [[-3, -25, 2.7, 6], [2, -27, -0.4, 6.4], [-3.4, -33, 3.7, 6], [3, -36, -0.9, 5.6], [1.6, -44, -1.9, 5.6]]){ const c = Math.cos(r), s = Math.sin(r); dcF(dcO(px + a + c * l * 0.6, py + b + s * l * 0.6, l * 0.72, 1.9, 0, TAU, r), C('#8a9c58', '#4d6650'), {w:0.75, t:C('#525f30', '#22332c')}); }
  dcF(dcO(px + 6.4, py - 22, 2.2, 2.8, 0, TAU, 0.2), C('#6f8a34', '#46603c'), {w:0.75, t:C('#46551e', '#22332c')});
  dcF([[px - 8, py - 13], [px + 8.4, py - 13], [px + 6, py], [px - 6, py]], C('#c9744a', '#8d5444'), {w:1.2}); dcF([[px + 3, py - 13], [px + 8.4, py - 13], [px + 6, py], [px + 2, py]], C('#a95b38', '#714036'), {w:0});
  dcF([[px - 9.6, py - 17], [px + 5, py - 17.4], [px + 7, py - 15], [px + 9.6, py - 17], [px + 9, py - 12], [px - 9, py - 12]], C('#d68557', '#9a5f4c'), {w:1.2});
  dcL([[px - 3, py - 12], [px - 1, py - 8], [px - 3.6, py - 5], [px - 2, py - 1]], 1, '#5a2a18', 0.4);
}
// l'étagère : en bas le pain, en haut les bocaux ; la planche du haut plie sous le poids
function dcEtagere(night){
  const sx = PET_SHELF.x, sy = PET_SHELF.y + 36, sw = PET_SHELF.w, plein = pet.shelfGone <= 0, om = 'rgba(84,40,20,0.27)', C = (j, n) => night ? n : j;
  const bois = C('#a26d40', '#8a573a'), clair = C('#dba76c', '#b98a66'), plie = x => 3 * Math.sin(clamp((x - sx) / sw, 0, 1) * Math.PI), y2 = sy - 56;
  // les ombres sur le mur
  dcF([[sx + 6, sy + 8], [sx + sw + 6, sy + 8], [sx + sw + 4, sy + 16], [sx + 8, sy + 16]], om, {w:0}); dcF([[sx + 6, y2 + 6], [sx + sw + 5, y2 + 6], [sx + sw + 4, y2 + 13], [sx + sw / 2, y2 + 17], [sx + 8, y2 + 13]], om, {w:0});
  for(const [x, w, h] of [[8, 25, 36], [44, 17, 26], [71, 27, 31], [112, 24, 29]]) dcF(dcR(sx + x + 5, y2 - h + 4 + plie(sx + x), w, h), om, {w:0});
  if(plein) dcF(dcO(sx + 46, sy - 6, 36, 7, 0, TAU, -0.08), om, {w:0}); dcF(dcO(sx + 82, sy - 6, 20, 12), om, {w:0}); dcF(dcO(sx + 126, sy - 7, 24, 7), om, {w:0});
  // les équerres : du fer à gauche, un bout de bois à droite depuis que l'autre a cassé
  for(const y of [sy + 9, y2 + 8]){
    dcF([[sx + 13, y], [sx + 17, y], [sx + 17, y + 17], [sx + 13, y + 17]], '#5b4a42', {w:0.9}); dcL(dcB([sx + 17, y + 14], [sx + 27, y + 12], [sx + 28, y]), 1.7, '#5b4a42', 0.3); dcClou(sx + 15, y + 5); dcClou(sx + 15, y + 13);
    dcF([[sx + sw - 24, y], [sx + sw - 12, y], [sx + sw - 21, y + 16], [sx + sw - 25, y + 14]], C('#c0895a', '#a16c4a'), {w:1}); dcClou(sx + sw - 21, y + 5);
  }
  // la planche du bas
  dcF([[sx - 1, sy], [sx + sw, sy - 0.6], [sx + sw + 1, sy + 9], [sx, sy + 10]], bois, {w:1.3, j:0.9}); dcL([[sx + 1, sy + 2.4], [sx + sw - 2, sy + 1.8]], 1.3, clair); dcBois(sx + 3, sy + 3, sw - 8, 7, 3, 91); dcNoeud(sx + 96, sy + 6, 1.4);
  // celle du haut, cintrée
  const haut = dcB([sx, y2], [sx + sw / 2, y2 + 6.4], [sx + sw, y2 - 0.4]), bas = dcB([sx + sw + 0.6, y2 + 7.6], [sx + sw / 2, y2 + 14], [sx - 0.6, y2 + 8]);
  dcF([...haut, ...bas], bois, {w:1.3}); dcL(dcB([sx + 2, y2 + 2], [sx + sw / 2, y2 + 8.2], [sx + sw - 2, y2 + 1.6]), 1.2, clair); dcL(dcB([sx + 40, y2 + 6.6], [sx + 70, y2 + 9], [sx + 104, y2 + 7.4]), 0.7, 'rgba(100,54,25,0.5)');
  // en bas : la baguette (celle qui tombe), la miche entamée, et la ficelle mise de côté dans son sachet
  if(plein) drawBaguette(sx + 40, sy - 8.6, 70, -0.08, 13);
  dcMiche(sx + 84, sy - 0.4, C);
  drawFicelle(sx + 124, sy - 9, 48, -0.16, false, 7.4);
  dcF([[sx + 112, sy - 13], [sx + 116, sy - 15], [sx + 119, sy - 12.6], [sx + 122, sy - 15.4], [sx + 146, sy - 18.6], [sx + 147.6, sy - 1], [sx + 113, sy - 0.4]], C('#e2c08a', '#b6946e'), {w:1.15});
  dcL([[sx + 140, sy - 16.6], [sx + 138, sy - 8], [sx + 141, sy - 2]], 0.7, 'rgba(100,54,25,0.5)'); txt('à moi', sx + 128, sy - 5.4, 8, '#7a2e20', 700);
  // la farine renversée au bord
  dcF([[sx + 88, sy + 0.6], [sx + 98, sy - 0.8], [sx + 112, sy + 0.4], [sx + 110, sy + 1.8], ...dcB([sx + 107, sy + 2], [sx + 106.6, sy + 7], [sx + 105, sy + 2.2]), [sx + 100, sy + 2.6], ...dcB([sx + 99, sy + 2.6], [sx + 98, sy + 5], [sx + 97, sy + 2.2])], C('#fdf5e2', '#cdbcb0'), {w:0});
  dcBocaux(sx, y2, plie, C);
}
function dcMiche(x, y, C){
  dcF([[x - 18, y], ...dcB([x - 20, y - 6], [x - 14, y - 17], [x + 1, y - 17]), ...dcB([x + 1, y - 17], [x + 18, y - 16], [x + 19, y - 5]), [x + 17, y]], '#c07c3c', {w:1.35, t:'#553013'});
  dcF([[x - 16, y - 1], ...dcB([x - 6, y - 4], [x + 10, y - 4], [x + 18, y - 5]), [x + 16, y - 0.6]], '#9b5a27', {w:0});
  dcF([[x - 14, y - 9], ...dcB([x - 10, y - 15], [x - 4, y - 16], [x + 3, y - 15.6]), [x - 6, y - 12]], '#dba058', {w:0});
  for(const [a, b] of [[-9, 0], [-1.6, -1.4], [6.4, -0.6]]) dcF([[x + a, y - 7 + b], [x + a + 3, y - 12 + b], [x + a + 6, y - 14 + b], [x + a + 4.4, y - 10 + b], [x + a + 1.6, y - 6 + b]], '#f4d9a4', {w:0.7, t:'#7a4518'});
  ctx.fillStyle = 'rgba(255,248,230,0.75)'; for(let k = 0; k < 14; k++) ctx.fillRect(x - 13 + hash(k * 3 + 2) * 26, y - 14 + hash(k * 7 + 4) * 9, 0.9, 0.8);
}
function dcBocaux(sx, y2, plie, C){
  const verre = C('rgba(250,247,232,0.55)', 'rgba(214,206,214,0.36)');
  // la farine : le plus grand, un chiffon ficelé en guise de couvercle, des doigts blancs dessus
  let x = sx + 8, y = y2 + plie(sx + 20) + 0.8;
  dcF([[x + 1, y - 30], [x + 24, y - 30], [x + 25, y], [x, y]], verre, {w:1.15}); dcF([[x + 2, y - 20], [x + 9, y - 23], [x + 16, y - 19], [x + 23.4, y - 21], [x + 23.6, y - 1.4], [x + 1.6, y - 1.4]], C('#fbf1da', '#cfc0b6'), {w:0});
  dcF([[x - 2, y - 27], [x + 1, y - 34], [x + 7, y - 37], [x + 18, y - 37], [x + 24, y - 34], [x + 27, y - 26], [x + 22, y - 28.6], [x + 17, y - 26], [x + 11, y - 28.6], [x + 5, y - 26]], C('#d98a6a', '#a06456'), {w:1.1}); dcL([[x, y - 30.6], [x + 12, y - 31.6], [x + 25, y - 30.4]], 1.1, '#f0dcb4');
  dcL([[x + 12, y - 31], [x + 15, y - 25], [x + 13.6, y - 22]], 0.8, '#f0dcb4'); dcF(dcR(x + 2.6, y - 15.4, 20.4, 9), '#f4e6c4', {w:0.8}); txt('farine', x + 12.8, y - 8.8, 7, '#5a2a10', 600);
  // les olives : petit, trapu, presque vide (il se sert)
  x = sx + 43; y = y2 + plie(sx + 52) + 1;
  dcF([...dcB([x + 2, y - 20], [x - 1, y - 14], [x, y]), ...dcB([x + 18, y], [x + 19, y - 14], [x + 16, y - 20])], verre, {w:1.1}); dcF([[x + 1.4, y - 9.6], [x + 17, y - 9.2], [x + 16.8, y - 1.4], [x + 1.6, y - 1.4]], C('rgba(190,196,110,0.75)', 'rgba(120,130,92,0.75)'), {w:0});
  for(const [a, b, r] of [[5, -3.6, 0.2], [12.4, -3.8, -0.4], [8.6, -7.6, 0.6]]){ dcF(dcO(x + a, y + b, 3, 2.4, 0, TAU, r), C('#7d9440', '#5d7044'), {w:0.75, t:'#44521f'}); ctx.fillStyle = '#c4492f'; ctx.fillRect(x + a + 1, y + b - 0.8, 1.3, 1.3); }
  dcF([[x + 2.4, y - 24], [x + 16, y - 24.6], [x + 15, y - 19], [x + 3.4, y - 19]], C('#c9a06a', '#9b7756'), {w:1}); ctx.fillStyle = 'rgba(100,54,25,0.55)'; for(const [a, b] of [[5, -22], [8, -21], [11, -23], [13, -20.6]]) ctx.fillRect(x + a, y + b, 1, 0.8);   // un bouchon de liège
  // sa collection de noyaux, pleine à ras bord
  x = sx + 70; y = y2 + plie(sx + 84) + 0.8;
  dcF([[x + 2, y - 25], [x + 25, y - 25], [x + 27, y - 20], [x + 26.6, y], [x, y], [x, y - 20]], verre, {w:1.15});
  for(let k = 0; k < 34; k++){ const r = Math.floor(k / 6), a = 3.6 + (k % 6) * 4 + (r % 2) * 1.6, b = -2.6 - r * 3.5; if(a > 24.4) continue; dcF(dcO(x + a, y + b, 2.1, 1.5, 0, TAU, hash(k * 7) * 3), ['#8a5a30', '#a16d3c', '#744824'][k % 3], {w:0.5, t:'#43260f', j:0.3}); }
  dcF([[x + 0.6, y - 30], [x + 26, y - 31], [x + 26.4, y - 25.6], [x + 0.8, y - 25]], C('#8f8f84', '#6d6a70'), {w:1.1}); dcL([[x + 2.4, y - 28.6], [x + 24, y - 29.4]], 0.9, C('#c9c8b8', '#9a96a0')); dcF(dcR(x + 1.6, y - 14.8, 24.4, 9), '#f4e6c4', {w:0.8}); txt('noyaux', x + 13.9, y - 8.2, 7, '#5a2a10', 600);
  // un reste du Roi Gluant, qui regarde
  x = sx + 111; y = y2 + plie(sx + 122) + 0.6;
  dcF([[x + 1, y - 23], [x + 23, y - 23], [x + 24, y], [x, y]], verre, {w:1.15});
  dcF([[x + 1.4, y - 1.4], [x + 1.6, y - 13], ...dcB([x + 6, y - 19], [x + 10, y - 13], [x + 14, y - 16]), ...dcB([x + 14, y - 16], [x + 19, y - 18], [x + 22.6, y - 12]), [x + 22.8, y - 1.4]], C('#7fb95a', '#4f8052'), {w:0.8, t:'#3c6a2c'});
  dcF([[x + 1.4, y - 1.4], [x + 1.8, y - 5], [x + 12, y - 3.6], [x + 22.6, y - 6], [x + 22.8, y - 1.4]], C('#5f9a44', '#3d6843'), {w:0});
  for(const [a, b, r] of [[8, -9, 2.6], [15.4, -9.8, 3.1]]){ dcF(dcO(x + a, y + b, r, r * 1.1), '#fbf7e6', {w:0.7, t:'#2c4a20'}); dcF(dcO(x + a - 0.9, y + b + 0.5, 1.1, 1.2), '#22301c', {w:0}); }
  dcL(dcB([x + 9.6, y - 4], [x + 12, y - 5.6], [x + 14.6, y - 4]), 0.9, '#22301c', 0.1);
  dcF([[x - 0.4, y - 28], [x + 24, y - 28.4], [x + 24.4, y - 22.4], [x, y - 22]], C('#b5603f', '#7f463a'), {w:1.1}); dcL([[x + 2, y - 26.4], [x + 21, y - 26.8]], 0.9, C('#e09a72', '#ae7464'));
  for(const [a, h] of [[sx + 11.4, 24], [sx + 72.4, 19], [sx + 114, 17]]) dcL([[a, y2 - h + 1], [a - 0.4, y2 - 2]], 0.9, 'rgba(255,255,255,0.7)', 0.4);
}

// ---------------------------------------------------------------- la lampe
// l'abat-jour émaillé a pris des coups ; le fil est torsadé. Immobile : une image gardée ; elle se balance : dessinée
function drawPetLamp(){
  const lx = PET_LAMP.x;
  if(pet.lampSw < 0.02){ petCuit('coinLampe', lx - 68, 0, 136, 72, pet.dark + '', () => { ctx.translate(lx, 0); dcLampe(0); }); return; }
  ctx.save(); ctx.translate(lx, 0); ctx.rotate(Math.sin(frame * 0.12) * pet.lampSw * 0.3); dcLampe(petNuit()); ctx.restore();
}
function dcLampe(k){
  const c = v => petSombre(v, k), t = c('#33291f');
  dcL([[0.4, 0], [-0.6, 14], [0.6, 27], [0, 39]], 2.6, c('#54402f'), 0.3);
  ctx.fillStyle = c('#b08a5c'); ctx.beginPath(); for(let y = 1; y < 37; y += 3.4){ ctx.moveTo(-1.3, y + 1.8); ctx.lineTo(1.3, y); ctx.lineTo(1.3, y + 1); ctx.lineTo(-1.3, y + 2.8); } ctx.fill();   // les deux brins
  if(!pet.dark) dcF(dcO(0, 58.6, 21, 3.4), c('#ffe2a0'), {w:0});
  dcF(dcO(0, 59, 6, 6.4, -0.1, Math.PI + 0.1), c(pet.dark ? '#a08e74' : '#fff2c4'), {w:0.8, t:c(pet.dark ? '#5a4a3a' : '#c98f3a')});
  dcF([[-3.6, 36], [3.4, 36], [4, 42], [-4, 42]], c('#8a6a42'), {w:1, t});   // la douille
  dcF([[-6, 41], [6, 41], ...dcB([6, 41], [9, 49], [22, 56.6]), [-22, 57.4], ...dcB([-22, 57.4], [-9, 49], [-6, 41])], c('#5d7562'), {w:1.5, t});
  dcF([[1, 42], [6, 41.6], ...dcB([6, 41.6], [9, 49], [21, 56]), [6, 56.4], [4, 49]], c('#465b4c'), {w:0});
  dcF([[-5, 43], [-2.6, 43], [-7, 50], [-14, 55], [-17, 55]], c('#93a78c'), {w:0});
  dcF([[7, 50.4], [10.6, 50.2], [12, 53], [8.6, 54.4], [6.6, 52.6]], c('#2f2a26'), {w:0}); dcF([[-13.4, 53], [-10.6, 52], [-9.4, 54.4], [-12, 55.4]], c('#2f2a26'), {w:0});   // l'émail a sauté
  dcF([[-22.6, 56], [22.6, 55.4], [23, 58.6], [-22.8, 59]], c('#ece0c4'), {w:1, t}); dcF([[13, 55.8], [17.4, 55.6], [16.6, 58.6], [14, 58.4]], c('#7a4a30'), {w:0});
}

// ---------------------------------------------------------------- le comptoir et le premier plan
// le comptoir cache les jambes de XELIAX ; les aliments y sont posés. Cuit une fois, en bandeau de toute la largeur
function drawPetCounter(){
  petCuit('coinComptoir', 0, PET_COUNTER - 12, W, H - PET_COUNTER + 12, petNight() + '', () => { petCounterDraw(); drawPetFront(); });
}
function petCounterDraw(){
  const y0 = PET_COUNTER, y1 = 338, night = petNight(), C = (j, n) => night ? n : j;
  ctx.fillStyle = C('#c88d55', '#bd824f'); ctx.fillRect(0, y0, W, y1 - y0);
  // trois planches, coupées à des endroits différents, chacune sa couleur
  const P = [[-4, 0, 246, 15, '#cf955b', '#c48853'], [242, 0, 410, 15, '#c4884f', '#b87d4a'], [-4, 15, 430, 19, '#c78c54', '#bc814d'], [426, 15, 226, 19, '#d29a62', '#c78c57'], [-4, 34, 150, 23, '#c18449', '#b57945'], [146, 34, 500, 23, '#cb9158', '#c08551']];
  P.forEach(([x, y, w, h, a, b], i) => {
    dcF(dcR(x, y0 + y, w, h), C(a, b), {w:1, j:0.7, t:'rgba(92,48,20,0.75)', s:i + 200});
    dcL([[x + 3, y0 + y + 1.9], [x + w - 3, y0 + y + 1.7]], 0.9, 'rgba(255,226,170,0.5)'); dcBois(x + 6, y0 + y + 3, w - 12, h - 5, 3, i * 31 + 7, 'rgba(108,58,24,0.38)');
    dcClou(x + 7, y0 + y + h / 2); if(x + w < W) dcClou(x + w - 5, y0 + y + h / 2 + 1);
  });
  dcNoeud(566, y0 + 25, 2.4, 'rgba(100,54,25,0.55)'); dcNoeud(24, y0 + 9, 2, 'rgba(100,54,25,0.55)');
  if(!night) for(const x of [64, 170]) dcF([[x, y0], [x + 84, y0], [x + 136, y1], [x + 44, y1]], 'rgba(255,240,184,0.24)', {w:0, j:1});
  // les deux bouts du comptoir sont hors de la lumière
  dcF([[-4, y0 - 2], [30, y0 - 2], [62, y1 + 2], [-4, y1 + 2]], C('rgba(80,38,18,0.2)', 'rgba(48,20,38,0.34)'), {w:0, j:1.5}); dcF([[W + 4, y0 - 2], [604, y0 - 2], [574, y1 + 2], [W + 4, y1 + 2]], C('rgba(80,38,18,0.2)', 'rgba(48,20,38,0.34)'), {w:0, j:1.5});
  // la vie du comptoir : entailles de couteau, ronds de verre, farine, miettes
  for(const [a, b, c, d] of [[566, 294, 581, 288], [570, 297, 588, 290.6], [573, 299, 584, 295], [44, 317, 60, 311]]){ dcL([[a, y0 + b - 282], [c, y0 + d - 282]], 1.1, 'rgba(84,42,16,0.62)', 0.3); dcL([[a + 0.4, y0 + b - 281], [c, y0 + d - 281]], 0.6, 'rgba(255,226,176,0.6)', 0.3); }
  dcL(dcO(582, 316, 10, 4.6, 0.5, 5.9), 1.3, 'rgba(96,48,20,0.4)', 0.5); dcL(dcO(577, 320, 10, 4.6, 2.2, 7), 1, 'rgba(96,48,20,0.3)', 0.5);
  dcF([[16, 290], [30, 286.6], [44, 289], [60, 287], [72, 291], [60, 295], [46, 293.6], [34, 297], [22, 294]], 'rgba(255,248,230,0.62)', {w:0, j:2}); dcL([[36, 292.6], [50, 289.6]], 1.4, C('#c88d55', '#bd824f'), 0.8); dcL([[40, 294], [54, 291]], 1.2, C('#c88d55', '#bd824f'), 0.8);
  for(let k = 0; k < 26; k++){ const x = k < 14 ? 14 + hash(k * 3) * 66 : 440 + hash(k * 5) * 160, y = y0 + 2.6 + hash(k * 7) * (k < 14 ? 13 : 3); ctx.fillStyle = k % 3 ? 'rgba(255,248,230,0.85)' : '#8f5522'; ctx.fillRect(x, y, 1 + hash(k), 0.9); }
  // le nez du plateau : arrondi par les coudes, un éclat ; puis la face, à l'ombre
  ctx.fillStyle = C('#6e3d1e', '#653720'); ctx.fillRect(0, y1 + 4, W, H - y1 - 4);
  for(const x of [52, 176, 341, 452, 590]) dcL([[x, y1 + 5], [x + 0.8, H + 2]], 1.2, '#4c2611', 0.4);
  dcF([[-4, y1 + 5], [W + 4, y1 + 5], [W + 4, y1 + 8], [410, y1 + 7.4], [190, y1 + 8.4], [-4, y1 + 7.6]], 'rgba(40,16,6,0.5)', {w:0});
  dcF(dcR(-6, y1 - 0.4, W + 12, 5.8), C('#e2ad74', '#d59f6a'), {w:1.1, j:0.8}); dcL([[-4, y1 + 1.2], [W + 4, y1 + 1]], 1.1, 'rgba(255,240,206,0.75)');
  dcF([[571, y1 - 0.6], [579, y1 - 0.4], [577, y1 + 3], [573, y1 + 2.4]], '#a86c3a', {w:0.8}); dcF([[205, y1 + 5.4], [212, y1 + 5.2], [210, y1 + 2.8]], '#a86c3a', {w:0.7});
}
// au premier plan, coupés par le bord de l'écran : une corbeille de croissants et le pot d'olives en confiture
function drawPetFront(){
  ctx.save(); ctx.translate(-60, 300);
  dcF(dcO(66, 54, 62, 17), 'rgba(74,36,16,0.34)', {w:0}); dcF(dcO(60, 45, 57, 13), '#5a3418', {w:0});
  for(const [x, y, r, s] of [[44, 32, 0.2, 1.5], [96, 37, 0.5, 1.4], [76, 27, -0.16, 1.55]]){ ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.scale(s, s); drawFood('croissant', 0, 0, 1, 0); ctx.restore(); }
  // l'osier : des brins passés devant, puis derrière les montants
  const bord = x => 45 + 12 * (1 - ((x - 60) / 58) ** 2);
  dcF([[2, 45], ...dcB([2, 45], [60, 69], [118, 45]), [107, 74], [13, 74]], '#8f5c2e', {w:0});
  for(let j = 0; j < 3; j++) for(let i = 4; i < 10; i++){
    const x = 5 + i * 11.6 + (j % 2) * 5.8, y = bord(Math.min(x, 116)) + 6 + j * 5.6; if(x > 112 - j * 3) continue;
    dcF(dcO(x, y, 6.6, 2.7, 0, TAU, -0.012 * (x - 60)), ['#c98f52', '#bc7f43', '#d49e62'][(i + j) % 3], {w:0.95, t:'#5a3210', j:0.7});
  }
  for(let i = 5; i < 16; i++){ const x = 4 + i * 7.4; if(x > 118) continue; dcF(dcO(x, bord(x) - 0.4, 5.2, 3.3, 0, TAU, -0.55 - 0.012 * (x - 60)), i % 2 ? '#d8a468' : '#c78c50', {w:1.05, t:'#5a3210'}); }
  dcL([[112, 50], [121, 53], [124, 50]], 1.3, '#a8713c');   // un brin qui s'échappe
  ctx.restore();
  // le pot : tissu à carreaux et ficelle, une coulure, une étiquette
  ctx.save(); ctx.translate(600, 286);
  dcF([[-5, 24], [6, 22], [6, 80], [-9, 80]], 'rgba(74,36,16,0.34)', {w:0});
  dcF([[5, 14], [52, 14], [54, 78], [3, 78]], '#8e2b30', {w:1.7, t:'#43121a'}); dcF([[4.4, 48], [16, 44], [30, 47], [54, 43], [54, 78], [3.4, 78]], '#741f29', {w:0});
  dcF([[8, 24], [11.4, 24], [10.6, 44], [7.6, 44]], '#c96a5e', {w:0});
  dcF([[14, 34], [54, 32], [54, 56], [15, 57]], '#f1e2c0', {w:1.1}); dcF(dcO(31, 45, 6, 7.4, 0, TAU, 0.3), '#7d9440', {w:1.1, t:'#3d4a1c'}); dcF(dcO(33, 40.4, 2.2, 1.7), '#c4492f', {w:0.7});
  dcF([[-3, 20], [-1, 8], [5, 2], [30, 0], [58, 0], [58, 22], [50, 18], [42, 23], [33, 18.6], [24, 23], [15, 18.6], [7, 23]], '#efe0c2', {w:1.5, t:'#5a3a24'});
  for(const [a, b] of [[4, 5], [15, 16], [27, 27], [38, 39]]) dcF([[a, 3], [a + 4.6, 2], [b + 5, 17], [b, 18]], 'rgba(178,72,52,0.55)', {w:0});
  dcF([[-1, 7.4], [58, 5], [58, 8.8], [-1.6, 11.4]], 'rgba(178,72,52,0.55)', {w:0});
  dcL([[-0.6, 15], [20, 16.4], [58, 14.4]], 1.7, '#a8713c'); dcL([[13, 16], [9, 22], [11, 27]], 1.2, '#a8713c'); dcL([[13, 16], [18, 21], [17, 25]], 1.2, '#a8713c');
  ctx.restore();
}
