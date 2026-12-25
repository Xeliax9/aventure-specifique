// =====================================================================
//  v0.10.01 : LES OBJETS DU COIN DE XELIAX, dessinés comme à la main (aliments, téléphone et son fil, supports, étiquettes, planchettes).
//  Pas de dégradé ni de reflet plaqué : des aplats (2 ou 3 tons), un trait plus gras dessous et du côté de l'ombre, une matière à
//  chacun. Les irrégularités viennent de `hash` (graine fixe) et chaque dessin est une liste de tracés gardés : rien ne tremble.
// =====================================================================
const OB_ENCRE = '#472310', OB_VERT = '#22350f', OB_ROUGE = '#4a0f12';
const OB = {};                 // les dessins gardés : clé -> liste de [tracé, couleur]
let OB_PALE = 0;               // aliment pas encore acheté : ses couleurs tirent vers celle du comptoir
const obGarde = (cle, faire) => OB[cle] || (OB[cle] = faire());
function obPose(L){ for(const [p, c] of L){ ctx.fillStyle = OB_PALE ? mixHex(c, '#b98552', OB_PALE) : c; ctx.fill(p); } }

// une courbe douce qui passe par tous les points
function obLisse(p, ferme = true, n = 6){
  const N = p.length, o = [], at = i => ferme ? p[(i + N) % N] : p[clamp(i, 0, N - 1)];
  for(let i = 0; i < (ferme ? N : N - 1); i++){
    const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
    for(let k = 0; k < n; k++){
      const t = k / n, t2 = t * t, t3 = t2 * t;
      o.push([0, 1].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3)));
    }
  }
  if(!ferme) o.push(p[N - 1]);
  return o;
}
function obPath(q){ const P = new Path2D(); q.forEach(([x, y], i) => i ? P.lineTo(x, y) : P.moveTo(x, y)); P.closePath(); return P; }
const obBruit = (g, t) => { const i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f); return lerp(hash(g * 131 + i), hash(g * 131 + i + 1), u); };
// le même contour, élargi : la forme d'encre posée dessous fait le trait (gras en bas à droite, fin vers la lumière)
function obBord(q, ep, g = 1){
  const N = q.length; let aire = 0;
  for(let i = 0; i < N; i++){ const a = q[i], b = q[(i + 1) % N]; aire += a[0] * b[1] - b[0] * a[1]; }
  const s = aire > 0 ? 1 : -1;
  let c = 0;
  return q.map((p, i) => {
    const a = q[(i - 1 + N) % N], b = q[(i + 1) % N], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = dy / l * s, ny = -dx / l * s;
    c += l / 2;
    const w = ep * (0.62 + 0.62 * Math.max(0, nx * 0.4 + ny * 0.9) + 0.34 * obBruit(g, c * 0.4));
    return [p[0] + nx * w, p[1] + ny * w];
  });
}
// un coup de crayon : fin au départ, plein au milieu, fin à l'arrivée
function obCoup(pts, ep, plein = 0.45){
  const q = obLisse(pts, false, 5), N = q.length, A = [], B = [];
  q.forEach((p, i) => {
    const a = q[Math.max(0, i - 1)], b = q[Math.min(N - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, u = i / (N - 1);
    const w = ep / 2 * (0.16 + 0.84 * Math.pow(Math.sin(Math.PI * Math.pow(u, Math.log(0.5) / Math.log(plein))), 0.7));
    A.push([p[0] - dy / l * w, p[1] + dx / l * w]); B.unshift([p[0] + dy / l * w, p[1] - dx / l * w]);
  });
  return obPath(A.concat(B));
}
// le carnet : on y ajoute des formes, des aplats et des coups de crayon
function obCarnet(encre = OB_ENCRE){
  const L = [];
  return {L,
    forme(pts, col, ep = 1, g = 1, lisse = 6){ const q = lisse ? obLisse(pts, true, lisse) : pts; L.push([obPath(obBord(q, ep, g)), encre], [obPath(q), col]); return q; },
    aplat(pts, col, lisse = 5){ L.push([obPath(lisse ? obLisse(pts, true, lisse) : pts), col]); },
    coup(pts, ep, col = encre, plein){ L.push([obCoup(pts, ep, plein), col]); },
    point(x, y, r, col = encre, g = 1){ this.aplat([0, 1, 2, 3, 4].map(k => { const a = k * TAU / 5 + g, d = r * (0.8 + 0.45 * hash(g * 17 + k)); return [x + Math.cos(a) * d, y + Math.sin(a) * d * 0.85]; }), col, 3); }};
}
// un boudin le long d'un axe : P(u, v), u le long (0 à 1), v en travers (-1 en haut, 1 en bas)
function obBoudin(axe, r, n = 44){
  const q = obLisse(axe, false, 14), N = q.length - 1;
  const P = (u, v) => {
    const f = clamp(u, 0, 1) * N, i = Math.min(N - 1, Math.floor(f)), a = q[i], b = q[i + 1], t = f - i, a0 = q[Math.max(0, i - 1)], b1 = q[Math.min(N, i + 2)];
    const dx = b1[0] - a0[0], dy = b1[1] - a0[1], l = Math.hypot(dx, dy) || 1, R = r(clamp(u, 0, 1)) * v;
    return [lerp(a[0], b[0], t) - dy / l * R, lerp(a[1], b[1], t) + dx / l * R];
  };
  const bande = (u0, u1, v0, v1, m = 16) => { const F = v => typeof v === 'function' ? v : () => v, A = [], B = [], a = F(v0), b = F(v1); for(let k = 0; k <= m; k++){ const u = lerp(u0, u1, k / m); A.push(P(u, a(u))); B.unshift(P(u, b(u))); } return A.concat(B); };
  return {P, bande, bord:bande(0, 1, -1, 1, n)};
}

// ---------------------------------------------------------------- les aliments
// la baguette : croûte à 3 tons, grignes longues en biais (la mie pâle, l'oreille brûlée qui se soulève), farine. k = longueur / épaisseur
function obBaguette(k, fin){
  const C = obCarnet(), h = 5.5 * k, ond = fin ? 1.1 : 0.45, e = 2 + k * 1.1, g = fin ? 5 : 3;
  const T = obBoudin([[-h, 0.7], [-h * 0.5, -ond * 0.6], [0, ond * 0.7], [h * 0.52, ond * 0.2], [h, -ond]], u => 5.25 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(2 * u - 1), e)), 0.6) * (0.92 + 0.13 * obBruit(g, u * 7)));
  C.L.push([obPath(obBord(T.bord, fin ? 1.25 : 1.05, g)), OB_ENCRE], [obPath(T.bord), fin ? '#cf8b43' : '#d99a48']);
  C.aplat(T.bande(0.02, 0.985, u => 0.36 + 0.3 * obBruit(g + 2, u * 9), 0.97), fin ? '#a5622a' : '#b16f2c', 0);
  C.aplat(T.bande(0.9, 0.985, -0.75, 0.8), '#8f4e1e', 0);                                    // le bout trop cuit
  C.aplat(T.bande(0.1, 0.42, -0.86, u => -0.5 - 0.16 * obBruit(g + 4, u * 14)), '#edbd6e', 0);   // la lumière, d'un seul côté
  const n = clamp(Math.round(k * (fin ? 0.8 : 1.15)), 2, 7);
  for(let i = 0; i < n; i++){
    const c = (i + 0.62 + (hash(g * 9 + i) - 0.5) * 0.2) / (n + 0.25), d = 0.43 / n * (0.88 + 0.3 * hash(i * 5 + g)), P = T.P;
    C.aplat([P(c - d, 0.44), P(c - d * 0.45, -0.16), P(c + d * 0.4, -0.58), P(c + d, -0.66), P(c + d * 0.55, -0.12), P(c - d * 0.3, 0.42)], '#f6e0ab', 4);
    C.aplat([P(c - d * 0.8, 0.44), P(c + d * 0.1, 0.12), P(c + d * 0.9, -0.55), P(c + d * 0.55, -0.1), P(c - d * 0.3, 0.42)], '#dfae66', 4);
    C.coup([P(c - d * 1.04, 0.48), P(c - d * 0.45, -0.22), P(c + d * 0.42, -0.66), P(c + d * 1.06, -0.7)], 1.15, '#6b3512', 0.6);
  }
  if(fin) for(let i = 0; i < 4; i++){                                                      // les olives prises dans la croûte
    const [x, y] = T.P((i + 0.68 + 0.16 * hash(i + 40)) / 4.35, 0.22 - 0.5 * hash(i + 3));
    C.aplat([[x - 2.5, y + 0.3], [x - 0.4, y - 2], [x + 2.4, y - 0.7], [x + 1.7, y + 1.7], [x - 1.3, y + 1.8]], '#7a4318', 4);
    C.aplat([[x - 1.9, y + 0.2], [x - 0.2, y - 1.5], [x + 1.9, y - 0.5], [x + 1.2, y + 1.3], [x - 1, y + 1.3]], '#36431c', 4);
    C.coup([[x - 1, y - 0.2], [x, y - 0.85], [x + 0.9, y - 0.6]], 0.6, '#97a657');
  }
  else for(let i = 0; i < 9; i++){ const [x, y] = T.P(0.12 + 0.72 * hash(i * 3 + 1), -0.72 + hash(i * 7) * 0.5); C.point(x, y, 0.3 + 0.28 * hash(i), '#fbeed0', i); }   // la farine
  return C.L;
}
function drawBaguette(x, y, len, rot, th){
  const k = Math.round(len / th * 5) / 5;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(th / 11, th / 11);
  obPose(obGarde('pain' + k, () => obBaguette(k)));
  ctx.restore();
}
const OB_ALIMENTS = {
  ficelle(){ return obBaguette(5.4, true); },
  // le croissant : une pointe plus longue que l'autre, des tours de pâte qui se chevauchent, le feuilletage en traits fins
  croissant(){
    const C = obCarnet(), S = [0, 0.13, 0.27, 0.43, 0.61, 0.76, 0.89, 1];
    const T = obBoudin([[-15.4, 7.6], [-11, 0.9], [-1, -2.8], [8.8, -0.4], [13.6, 6.4]], u => {
      let i = 0; while(i < 6 && u > S[i + 1]) i++;
      const f = (u - S[i]) / (S[i + 1] - S[i]); return (1.1 + 6.1 * Math.pow(Math.sin(Math.PI * clamp(u, 0.02, 0.98)), 0.75)) * (0.88 + 0.17 * Math.pow(Math.sin(Math.PI * f), 0.6));
    }, 84);
    C.L.push([obPath(obBord(T.bord, 1.05, 8)), OB_ENCRE], [obPath(T.bord), '#dd9a45']);
    C.aplat(T.bande(0.03, 0.97, u => 0.3 + 0.22 * obBruit(9, u * 11), 0.96, 40), '#b46a27', 0);
    for(let i = 0; i < 7; i++){
      const a = S[i], b = S[i + 1], sens = i < 3 ? -1 : i > 3 ? 1 : 0, P = T.P, w = b - a;
      C.aplat([P(a + w * 0.3, -0.84), P(a + w * 0.72, -0.86), P(a + w * 0.68 + sens * 0.02, -0.3), P(a + w * 0.4 + sens * 0.02, -0.18)], i === 1 || i === 3 ? '#f4c877' : '#e9b05c', 4);
      for(let k = 0; k < 3; k++){ const u = a + w * (0.24 + k * 0.25), v = -0.7 + 0.3 * hash(i * 5 + k); if(w > 0.12) C.coup([P(u, v), P(u + sens * 0.022, v + 0.4), P(u + sens * 0.012, v + 0.75 + 0.3 * hash(i + k * 9))], 0.5, '#a65c20'); }
      if(i){ const c = i < 4 ? -1 : 1; C.coup([P(a, -1.02), P(a + c * 0.026, -0.4), P(a + c * 0.028, 0.35), P(a - c * 0.004, 1)], 1.15, '#5f2f10', 0.6); }
    }
    C.coup([T.P(0.02, 0), T.P(0.09, 0.15)], 0.9, '#7b3f15');
    return C.L;
  },
  // l'olive : peau brillante (un seul éclat, coudé), le poivron qui dépasse du trou
  olive(){
    const C = obCarnet(OB_VERT);
    C.forme([[-1.2, -9.1], [4, -7.8], [7.1, -2.4], [6.6, 4], [2.4, 8.8], [-2.8, 8.5], [-6.7, 4], [-7.2, -2], [-5, -7]], '#869f36', 1.05, 4);
    C.aplat([[6.9, -2.2], [6.5, 4], [2.3, 8.6], [-2.8, 8.3], [-5.8, 5], [-1.6, 5.9], [2.8, 3.2], [4.9, -2.6]], '#5b7422');
    C.aplat([[-5.9, -2.6], [-4.2, -6], [-1.9, -6.2], [-3.9, -2.8], [-4.3, 1.4], [-5.8, 1.2]], '#adc158');
    C.coup([[-4.6, 1.2], [-4.9, -1.8], [-3.6, -4.4]], 1.5, '#f3f3cf', 0.6); C.point(-3.7, 3.1, 0.55, '#f3f3cf', 3);
    C.aplat([[-2.4, -7.5], [0.6, -9.4], [4.2, -7.5], [3.6, -5], [0.4, -4.4], [-2, -5.6]], '#33451a');
    C.aplat([[-1.6, -7.5], [-0.2, -9.9], [2, -9.5], [3.6, -7.2], [2.8, -5.7], [0.4, -5.3], [-1.3, -6.1]], '#d3402c');
    C.coup([[-0.3, -6.2], [0.9, -7.6], [0.7, -9.1]], 0.7, '#86201c'); C.coup([[1.7, -8.6], [2.6, -7.4]], 0.6, '#f39470');
    for(let i = 0; i < 4; i++) C.point(-0.8 + hash(i + 20) * 4.4, -1.5 + hash(i + 31) * 6, 0.3, '#5b7422', i);
    return C.L;
  },
  // le piment : tordu, pincé, la queue cassée
  piment(){
    const V = obCarnet(OB_VERT), C = obCarnet(OB_ROUGE);
    const T = obBoudin([[-10, -4.4], [-4, -4.8], [1.5, -1.2], [5.6, -0.2], [9.6, 3.6], [13.8, 3.2], [15.6, 6.6]], u => (0.35 + 4.5 * Math.pow(1 - u, 0.62)) * (0.86 + 0.24 * obBruit(12, u * 6)) * (u < 0.06 ? 0.72 + u * 4.6 : 1));
    C.L.push([obPath(obBord(T.bord, 1.05, 6)), OB_ROUGE], [obPath(T.bord), '#d23428']);
    C.aplat(T.bande(0, 0.97, u => 0.2 + 0.3 * obBruit(14, u * 8), 0.95), '#98191f', 0);
    C.aplat(T.bande(0.09, 0.3, -0.72, -0.34), '#f0795a', 0); C.aplat(T.bande(0.35, 0.47, -0.66, -0.36), '#f0795a', 0);
    C.coup([T.P(0.08, -0.55), T.P(0.17, -0.62), T.P(0.25, -0.58)], 0.85, '#ffe3cf');
    for(const [u, d] of [[0.31, 0.1], [0.52, 0.08], [0.66, 0.06]]) C.coup([T.P(u, -0.85), T.P(u + d * 0.4, -0.25), T.P(u + d * 0.3, 0.3)], 0.75, '#7c1318');
    V.forme([[-13.9, -6.6], [-10.6, -9], [-7.6, -8.4], [-8.7, -6.2], [-5.4, -5], [-8.3, -3.6], [-6.7, -0.6], [-10.4, -1.2], [-12.9, -2.4]], '#5d8f32', 0.95, 7, 3);
    V.aplat([[-13, -4], [-9.6, -4], [-7.8, -1.2], [-10.4, -1.4], [-12.7, -2.6]], '#3f6a22', 3);
    V.forme([[-13.2, -4.4], [-15.4, -6.8], [-15.9, -9.6], [-13.4, -12.4], [-11.9, -11.6], [-13.7, -9.3], [-13, -7.4], [-11.6, -5.9]], '#6f9e3a', 0.85, 9, 4);
    V.coup([[-14.5, -7.2], [-14.7, -9.2], [-13.2, -11.3]], 0.6, '#a8c566');
    return C.L.concat(V.L);
  },
  // le brocoli : un pied coupé de biais, des bouquets tous différents, un qui penche
  brocoli(){
    const C = obCarnet(OB_VERT);
    C.forme([[-3.4, 1], [-3, 6], [-3.9, 11], [0.4, 12.2], [4.2, 10.4], [3, 6.4], [6.8, 2.6], [5.4, 0.4], [1, 2.4]], '#a9c46a', 1, 2, 4);
    C.aplat([[0.8, 3], [3, 6.4], [4, 10.3], [0.6, 11.8], [1.4, 7]], '#7d9d45', 4);
    C.aplat([[-3.6, 10.6], [0.2, 9.8], [3.9, 10.2], [0.5, 11.9]], '#dbe6ae', 4);
    C.coup([[-1.7, 3], [-1.5, 6], [-2, 9]], 0.6, '#7d9d45'); C.coup([[3.4, 5.4], [2, 3.8], [1.4, 1.8]], 0.7, '#5d7a30');
    const bouquet = (x, y, r, g, a = 0) => {
      const n = 7 + Math.floor(hash(g) * 3), q = [];
      for(let i = 0; i < n; i++) for(const [t, d] of [[0, 0.8], [0.32, 1.02], [0.68, 1.04]]){ const an = (i + t) / n * TAU + a, D = r * d * (0.88 + 0.26 * hash(g * 7 + i)); q.push([x + Math.cos(an) * D, y + Math.sin(an) * D * 0.88]); }
      C.forme(q, '#4a8230', 0.95, g, 3);
      C.aplat([[x - r * 0.7, y + r * 0.42], [x, y + r * 0.5], [x + r * 0.56, y - r * 0.1], [x + r * 0.84, y + r * 0.1], [x + r * 0.48, y + r * 0.7], [x - r * 0.24, y + r * 0.8]], '#305c21', 4);
      C.aplat([[x - r * 0.68, y - r * 0.12], [x - r * 0.4, y - r * 0.66], [x + r * 0.16, y - r * 0.72], [x - r * 0.08, y - r * 0.3], [x - r * 0.36, y - r * 0.16]], '#6ea23f', 4);
      for(let i = 0; i < 6; i++){ const an = hash(g * 3 + i) * TAU, d = r * 0.62 * Math.sqrt(hash(g + i * 11)), px = x + Math.cos(an) * d, py = y + Math.sin(an) * d * 0.85, w = 0.7 + 0.5 * hash(i + g); C.coup([[px - w, py + w * 0.4], [px, py - w * 0.5], [px + w, py + w * 0.35]], 0.55, i % 3 ? '#23471a' : '#a3c662'); }
    };
    bouquet(-7.6, -0.4, 4.5, 21, 0.3); bouquet(7.9, -2.6, 4, 34, 0.9); bouquet(0.6, -6.2, 6, 47); bouquet(-3, 1, 3.7, 58, 0.5); bouquet(4.4, 1.6, 3.4, 63, 0.2);
    return C.L;
  },
  // le verre : un verre à facettes de cantine (l'eau, qui bouge, est peinte par drawFood entre le fond et le devant)
  verreFond(){ const C = obCarnet('#2c4a5c'); C.forme([[-7.6, -10.6], [0, -11.4], [7.7, -10.4], [6.9, 0], [5.7, 9.9], [0, 10.8], [-5.5, 10]], '#d5e2de', 0.95, 3, 4); C.aplat([[-7, -10.4], [0, -11], [7.1, -10.2], [0, -8.9]], '#aebfbd', 4); return C.L; },
  verre(){
    const C = obCarnet('#2c4a5c');
    C.aplat([[-5.2, 7.7], [0, 8.4], [5.6, 7.6], [5.4, 9.7], [0, 10.5], [-5.2, 9.8]], '#e9f1ea', 4);
    C.coup([[-4.5, 9], [0, 9.7], [4.6, 8.9]], 0.6, '#6f97a6');
    for(const [a, b] of [[-3, -2.3], [2.4, 2]]) C.coup([[a, -5.5], [(a + b) / 2, 1], [b, 7.6]], 0.6, '#4f86a0');
    C.aplat([[-5.9, -7.4], [-4.5, -7.2], [-4, 1.5], [-4.7, 2.2]], '#f6fbf4', 0); C.coup([[-4.3, 4], [-4, 6.4]], 0.9, '#f6fbf4');
    C.coup([[-7.6, -10.5], [-3, -8.9], [3, -8.8], [7.6, -10.3]], 0.8, '#2c4a5c'); C.coup([[5.4, -7], [4.9, -3]], 0.6, '#f6fbf4');
    return C.L;
  },
  // le combiné, couché, les deux coupelles vers le bas ; réparé au sparadrap
  combine(){
    const C = obCarnet(OB_ROUGE), T = obBoudin([[-10.6, -2.2], [-6, -5.2], [0, -6.2], [6, -5.3], [10.6, -2.4]], u => 2.15 - 0.35 * Math.sin(Math.PI * u) + 0.15 * obBruit(2, u * 5));
    C.L.push([obPath(obBord(T.bord, 0.95, 3)), OB_ROUGE], [obPath(T.bord), '#cb382c']);
    C.aplat(T.bande(0.1, 0.9, 0.22, 0.96), '#98201f', 0);
    C.coup([T.P(0.24, -0.5), T.P(0.38, -0.62), T.P(0.5, -0.6)], 0.6, '#f0896a');
    C.forme([[-13.2, -2.5], [-15.6, -2.2], [-15.7, -0.5], [-13.2, -0.2]], '#5f1518', 0.7, 6, 6);                 // la gaine d'où part le fil
    for(const [s, g] of [[-1, 4], [1, 9]]){
      const X = q => q.map(([x, y]) => [x * s, y]);
      C.forme(X([[7.3, -4.7], [9.8, -6], [12.6, -4.7], [13.5, -1.4], [14.3, 1.5], [10.6, 2.4], [6.6, 1.7], [6.9, -1.4]]), '#cb382c', 0.95, g, 12);
      C.aplat(X(s > 0 ? [[11, -4.8], [12.4, -4.5], [13.3, -1.3], [14, 1.3], [10.6, 2.2], [11.7, -1]] : [[7.1, -3.4], [8.8, -2.6], [9.4, 1.9], [6.8, 1.6], [7, -1.4]]), '#98201f', 10);
      C.aplat(X([[6.3, 1.2], [10.5, 1.9], [14.6, 1], [14.3, 2.9], [10.5, 3.8], [6.6, 3]]), '#5f1518', 8);        // la bague vissée
      for(let k = 0; k < 4; k++) C.coup(X([[7.6 + k * 1.75, 1.8], [7.7 + k * 1.72, 3.2]]), 0.45, '#b5483a');
      C.coup(X(s > 0 ? [[8.2, -3.2], [9.2, -4.6], [10.4, -4.8]] : [[12.2, -3], [11.4, -4.4], [10.2, -4.9]]), 0.75, '#f0896a');
    }
    C.coup([[8.6, -0.9], [9.8, -1.6], [10.3, -0.8]], 0.4, '#e9b79a');                                       // une éraflure
    // le sparadrap
    const P = T.P; C.aplat([P(0.55, -1.22), P(0.68, -1.14), P(0.7, 1.2), P(0.565, 1.14)], '#7a5633', 0); C.aplat([P(0.56, -1.12), P(0.67, -1.06), P(0.69, 1.08), P(0.575, 1.04)], '#ecd8ae', 0);
    C.coup([P(0.6, -0.9), P(0.61, 0), P(0.62, 0.9)], 0.35, '#b89a6c'); C.coup([P(0.665, -0.7), P(0.675, 0.6)], 0.4, '#c9ab7a');
    return C.L;
  },
  // le vieux téléphone à cadran, sans son combiné
  telephone(){
    const C = obCarnet(OB_ROUGE);
    for(const s of [-1, 1]) C.forme([[s * 5, -3], [s * 5.4, -6.2], [s * 7, -6.4], [s * 7.1, -4.4], [s * 8.6, -4.6], [s * 8.4, -2.2]], '#98201f', 0.7, 5 + s, 3);   // la fourche
    C.forme([[-13.8, 9.9], [-12.7, 5.4], [-9.6, 1], [-8.2, -2.7], [-5, -3.5], [5.2, -3.7], [8.4, -2.6], [9.8, 1.2], [12.9, 5.6], [13.7, 9.8], [0, 10.7]], '#cb382c', 1.05, 6, 4);
    C.aplat([[5.8, -3], [8.2, -2.4], [9.5, 1.3], [12.6, 5.7], [13.3, 9.5], [6.6, 10.1], [8.4, 5.6], [6.8, 0.4]], '#98201f', 4);
    C.aplat([[-13.5, 8.4], [0, 9.4], [13.4, 8.2], [13.6, 9.9], [0, 10.7], [-13.7, 9.9]], '#5f1518', 3);
    C.coup([[-10.6, 4.6], [-8.6, 1.4], [-7.4, -1.6]], 0.95, '#f0896a', 0.6); C.coup([[-3.6, -2.7], [0, -2.9], [2.6, -2.8]], 0.55, '#f0896a');
    const rond = (r, g) => { const q = []; for(let i = 0; i < 12; i++){ const a = i / 12 * TAU, d = r * (0.96 + 0.08 * hash(g + i)); q.push([0.1 + Math.cos(a) * d, 3.6 + Math.sin(a) * d * 0.95]); } return q; };
    C.forme(rond(5.35, 1), '#efe0bd', 0.75, 3, 3); C.aplat([[5.2, 3], [4.4, 6.4], [1, 8.4], [-3, 7.6], [1, 7.4], [3.9, 5.6]], '#cdb685', 4);
    for(let k = 0; k < 9; k++){ const a = -2.5 + k * 0.56; C.point(0.1 + Math.cos(a) * 3.75, 3.6 + Math.sin(a) * 3.55, 0.78, OB_ROUGE, k); }
    C.aplat(rond(1.75, 30), '#cb382c', 3); C.coup([[-0.9, 3.4], [0.2, 3], [1.1, 3.5]], 0.5, '#efe0bd');
    C.coup([[2.9, 7.4], [4.6, 7], [5.7, 7.9]], 0.95, '#4a2a18');                                        // la butée
    C.aplat([[-11.4, 7.3], [-9.6, 6.3], [-9, 7.6], [-10.2, 8.2]], '#e9b79a', 3);                              // la peinture écaillée
    return C.L;
  },
};
const obAliment = id => obPose(obGarde(id, OB_ALIMENTS[id]));
function drawFood(id, x, y, s=1, rot=0){
  if(id === 'pain'){ drawBaguette(x, y, 36 * s, rot - 0.35, 11 * s); return; }
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  if(id === 'ficelle'){ ctx.rotate(-0.35); ctx.scale(7 / 11, 7 / 11); obAliment(id); }
  else if(id === 'tel'){
    const ph = pet.phone, ring = ph && (ph.stage === 'ring' || (ph.stage === 'incoming' && ph.t % 45 < 26)) ? Math.sin(frame * 1.6) : 0;
    ctx.rotate(ring * 0.05); obAliment('telephone');
    if(!onPhone()){
      petFil(-14.6, -4.6, -12.6, 7.4, 26, {r:1.5, ep:0.9, tours:8, creux:-6});
      ctx.translate(0, -4 - Math.abs(ring) * 1.6); ctx.rotate(ring * 0.13); obAliment('combine');   // il sonne : le combiné saute sur sa fourche
    }
  } else if(id === 'eau'){
    obAliment('verreFond');
    const v = Math.sin(frame * 0.1) * 0.6;
    ctx.fillStyle = OB_PALE ? mixHex('#5aa7c9', '#b98552', OB_PALE) : '#5aa7c9'; ctx.beginPath(); ctx.moveTo(-6.5, -4.4 + v); ctx.quadraticCurveTo(0, -3 + v * 0.4, 6.7, -4.4 - v); ctx.lineTo(5.4, 8.6); ctx.quadraticCurveTo(0, 9.6, -5.2, 8.6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = OB_PALE ? mixHex('#9fd6e2', '#b98552', OB_PALE) : '#9fd6e2'; ctx.beginPath(); ctx.moveTo(-6.5, -4.4 + v); ctx.quadraticCurveTo(0, -5.7 + v, 6.7, -4.4 - v); ctx.quadraticCurveTo(0, -3 + v * 0.4, -6.5, -4.4 + v); ctx.fill();
    obAliment('verre');
  } else obAliment(id);
  ctx.restore();
}

// ---------------------------------------------------------------- le fil du téléphone
// Un vrai ressort : le nombre de tours et la longueur de fil ne changent pas ; quand on l'étire, les tours s'écartent et maigrissent.
// Les demi-tours de derrière sont peints d'abord (sombres), ceux de devant par-dessus. o.creux : écarte le ventre du fil sur le côté.
function petFil(x0, y0, x1, y1, repos, o = {}){
  const r0 = o.r || 3.5, ep = o.ep || 1.9, tours = o.tours || 17, k = o.nuit || 0, sol = o.sol || 1e9;
  const d = Math.hypot(x1 - x0, y1 - y0), mou = Math.sqrt(Math.max(0, repos * repos - d * d)) * 0.62, cx = o.creux || 0;
  // l'axe : il pend sous les deux bouts, et se couche s'il touche le comptoir
  const Q = [], M = 26;
  for(let i = 0; i <= M; i++){ const u = i / M, w = 1 - u, b = 3 * w * w * u, c = 3 * w * u * u; let y = (w * w * w + b) * y0 + (c + u * u * u) * y1 + (b + c) * mou; if(y > sol) y = sol + (1 - Math.exp(-(y - sol) / 9)) * 4; Q.push([(w * w * w + b) * x0 + (c + u * u * u) * x1 + (b + c) * cx, y]); }
  const S = [0]; for(let i = 1; i <= M; i++) S.push(S[i - 1] + Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]));
  const L = S[M], pas = L / tours, tour = TAU * r0 * 1.05, r = Math.max(r0 * 0.3, Math.min(r0, Math.sqrt(Math.max(0, tour * tour - pas * pas)) / TAU));
  const n = 10, N = tours * n, av = new Path2D(), ar = new Path2D(), ec = new Path2D();
  let j = 0, etat = 0;
  for(let i = 0; i <= N; i++){
    const u = i / N, s = u * L; while(j < M - 1 && S[j + 1] < s) j++;
    const a = Q[j], b = Q[j + 1], t = (s - S[j]) / (S[j + 1] - S[j] || 1), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, tx = (b[0] - a[0]) / l, ty = (b[1] - a[1]) / l;
    const bout = Math.min(1, Math.min(u, 1 - u) * tours / 1.2), an = i / n * TAU, c = Math.cos(an) * r * bout, f = Math.sin(an) * r * 0.5 * bout;   // les deux bouts sont droits
    const x = lerp(a[0], b[0], t) - ty * c + tx * f, y = lerp(a[1], b[1], t) + tx * c + ty * f, m = i % n, devant = m <= n / 2;
    if(i === 0) av.moveTo(x, y);
    else if(devant){ if(m === 0){ ar.lineTo(x, y); av.moveTo(x, y); } else av.lineTo(x, y); if(m === n / 2) ar.moveTo(x, y); }
    else ar.lineTo(x, y);
    if(m === 1) ec.moveTo(x, y); else if(m === 2 || m === 3) ec.lineTo(x, y);
  }
  ctx.save(); ctx.lineJoin = ctx.lineCap = 'round';
  const trace = (P, c, w) => { ctx.strokeStyle = petSombre(c, k); ctx.lineWidth = w; ctx.stroke(P); };
  trace(ar, OB_ROUGE, ep * 1.45); trace(ar, '#84191c', ep * 0.7);
  trace(av, OB_ROUGE, ep * 1.75); trace(av, '#cb382c', ep); trace(ec, '#f0896a', ep * 0.32);
  ctx.restore();
}

// ---------------------------------------------------------------- le plateau : chaque chose sur son support
// Repère : (0, 0) = le milieu du haut de la case (trayX + 26, TRAY.y) ; l'aliment est à y 20, l'étiquette vers y 41.
const obRond = (x, y, rx, ry, g, n = 16) => { const q = []; for(let i = 0; i < n; i++){ const a = i / n * TAU, d = 0.965 + 0.07 * hash(g * 31 + i); q.push([x + Math.cos(a) * rx * d, y + Math.sin(a) * ry * d]); } return q; };
// chaque support rend {fond, devant, pied} : ce qui passe derrière l'aliment, ce qui passe devant, la forme de son ombre
const OB_SUPPORTS = {
  ficelle(e){   // la planche à pain, entaillée
    const C = obCarnet(), P = [[-26, 17], [-23, 13.5], [17, 9], [20, 11], [27, 10], [29, 13], [28, 16.6], [21.6, 18], [21, 23], [-18, 30], [-25, 28.6]];
    C.L.push([obPath(obBord(obLisse(P.map(([x, y]) => [x, y + 2.6]), true, 4), e, 2)), OB_ENCRE]); C.aplat(P.map(([x, y]) => [x, y + 2.6]), '#9a6231', 4); C.aplat(P, '#e4bd80', 4);
    C.aplat(obRond(25.4, 13.3, 1.5, 1.2, 3, 8), '#7a4a22', 3);
    C.coup([[-22, 18], [-4, 15.6], [14, 13.4]], 0.6, '#c89550'); C.coup([[-20, 26], [-2, 23], [18, 20]], 0.7, '#c89550'); C.coup([[-13, 28], [4, 25.2]], 0.5, '#c89550');
    for(const [x, y, a] of [[-15, 26.4, 5], [-11.5, 26.6, 4], [9, 22.8, 6], [12.4, 22.6, 4]]) C.coup([[x, y], [x + a, y - 3.4]], 0.7, '#8f5a2a');
    // une plume de la pie : elle rôde encore autour de la ficelle
    C.forme([[8, 26.4], [13, 22.4], [20, 19.6], [26.6, 19.4], [24, 23], [17.6, 26], [11.4, 27.4]], '#2b2a3a', 0.6, 4, 4); C.aplat([[9, 26.4], [13.4, 23.2], [18.4, 21], [17.4, 24.6], [12, 26.9]], '#eee6d6', 4);
    C.coup([[3.6, 28.8], [12, 25.4], [25.4, 20]], 0.7, '#8d8a96', 0.4); C.coup([[20.6, 24.4], [20.4, 22.4]], 0.5, '#6f7f9c');
    return {fond:C.L, pied:P};
  },
  pain(e){   // le papier de la boulangerie, froissé, deux liserés rouges
    const C = obCarnet(), P = [[-25, 20], [-21, 11], [-12, 13], [-3, 8.6], [9, 9.6], [17, 6], [25, 10], [22, 17], [26, 24], [13, 26], [6, 31], [-6, 28], [-17, 32], [-20, 26]];
    C.forme(P, '#efe3c8', e, 5, 0);
    C.aplat([[-20, 26], [-17, 32], [-6, 28], [6, 31], [13, 26], [4, 26.5], [-7, 24.4]], '#cdb993', 0); C.aplat([[17, 6], [25, 10], [22, 17], [18, 12]], '#d9c8a4', 0);
    C.coup([[-21, 11.6], [-13, 17], [-9, 24]], 0.6, '#b59f78'); C.coup([[9, 10], [13, 17], [12, 25]], 0.6, '#b59f78');
    C.coup([[-23.6, 18.6], [-20.4, 13.4]], 1, '#b5483a', 0.5); C.coup([[-22.2, 21.8], [-18, 14.4]], 0.7, '#b5483a', 0.5); C.coup([[23, 23.4], [19.4, 15]], 1, '#b5483a', 0.5);
    return {fond:C.L, pied:P};
  },
  croissant(e){   // l'assiette en émail, ébréchée
    const C = obCarnet('#2f3540'), P = obRond(0, 22.4, 24.5, 9.2, 4);
    C.forme(P, '#4d6788', e, 3, 3); C.aplat(obRond(0, 21.8, 22.8, 7.9, 6), '#efe7d6', 3); C.aplat(obRond(0.6, 23, 16.6, 5, 7), '#cfc4ae', 3); C.aplat(obRond(0, 23.8, 16, 4.6, 9), '#e4dac5', 3);
    C.aplat([[-20.4, 26.4], [-17.8, 27], [-16.6, 29], [-19.4, 28.6]], '#2f3540', 3); C.point(18.4, 26.2, 0.9, '#2f3540', 5);
    for(const [x, y] of [[-12.6, 25.6], [13.6, 24], [10, 27.2], [-16, 22.6]]) C.point(x, y, 0.75, '#c98233', x);
    return {fond:C.L, pied:P};
  },
  olive(e){   // la coupelle en terre, et ses olives
    const C = obCarnet(), D = obCarnet(), P = [[-19, 19], [19, 18.4], [16.6, 26], [10, 31.4], [-9.6, 31.8], [-16.4, 26.6]];
    C.L.push([obPath(obBord(obRond(0, 18.6, 19, 6, 2), e, 2)), OB_ENCRE]); C.aplat(obRond(0, 18.6, 19, 6, 2), '#b0623a', 3); C.aplat(obRond(0, 18.9, 16.6, 4.7, 5), '#5a2c18', 3);
    D.forme([[-19.2, 18.4], [-10, 22.6], [0, 23.8], [10, 22.4], [19.2, 18], [16.8, 26], [10, 31.4], [0, 32.2], [-9.6, 31.8], [-16.6, 26.6]], '#b9693f', e, 7, 4);
    D.aplat([[18.4, 19.4], [16.4, 26], [9.8, 31], [0, 31.8], [-7, 31.6], [5, 29], [12, 24]], '#8a4526', 4);
    D.coup([[-15.6, 23.4], [-6, 26.6], [6, 26.8], [15.4, 23]], 1.5, '#ecd9b0', 0.5);
    for(let k = 0; k < 6; k++) D.coup([[-11.6 + k * 4.4, 28.4 - Math.abs(k - 2.5) * 0.5], [-10 + k * 4.4, 29.4 - Math.abs(k - 2.5) * 0.5]], 0.8, '#ecd9b0');
    return {fond:C.L, devant:D.L, pied:P, olives:true};
  },
  piment(e){   // le torchon à rayures bleues, plié vite
    const C = obCarnet(), P = [[-25, 14], [-10, 11.4], [6, 12.6], [22, 9.4], [25, 16], [23.4, 25], [10, 27], [-4, 31.6], [-22, 29], [-26, 22]];
    C.forme(P, '#eadcc0', e, 9, 4);
    C.aplat([[-25.4, 22], [-12, 24.4], [6, 22.4], [24, 18.6], [23.2, 25], [10, 27], [-4, 31.4], [-21.6, 28.8]], '#cbb890', 4);
    for(const [a, w] of [[-19, 1.7], [-15.6, 0.8], [13.4, 0.8], [17.4, 1.7]]) C.coup([[a, 12.4 - a * 0.06], [a - 1.4, 20], [a + 0.4, 28 - Math.max(0, a) * 0.15]], w, '#4d6788', 0.5);
    C.coup([[-24.6, 21.6], [-10, 24.6], [8, 22.4], [24, 18.4]], 0.9, '#7b6440'); C.coup([[-6, 13], [-3, 17], [-6, 22]], 0.6, '#a8946c');
    for(let k = 0; k < 5; k++) C.coup([[-20 + k * 3.4, 29.2 + k * 0.4], [-20.6 + k * 3.4, 31.6 + k * 0.4]], 0.6, '#cbb890');   // les franges
    return {fond:C.L, pied:P};
  },
  brocoli(e){   // la cagette du marché
    const C = obCarnet(), D = obCarnet(), P = [[-21, 19], [21, 18], [22, 32], [-20, 33]];
    C.forme([[-20, 13.6], [-16.6, 13.2], [16.8, 12.4], [20.4, 12.8], [20, 24], [-20, 25]], '#6d3f1e', e, 2, 0);
    D.forme([[-21.6, 19.6], [21.4, 17.8], [21.8, 23], [-21.2, 24.6]], '#d5a263', e, 6, 0); D.forme([[-21, 26.2], [22, 25.2], [21.6, 30.8], [-20.6, 32]], '#c18c4e', e, 11, 0);
    D.forme([[-19.6, 16.8], [-15.4, 16.6], [-15.2, 32.6], [-19.2, 32.8]], '#e0b377', e * 0.8, 3, 0); D.forme([[15.8, 15.6], [19.8, 15.2], [20, 31.6], [16, 31.8]], '#b57d43', e * 0.8, 4, 0);
    D.coup([[-12, 21.2], [2, 20.8], [12, 20]], 0.6, '#9a6231'); D.coup([[-8, 29.6], [6, 28.6], [14, 28.6]], 0.6, '#8f5a2a');
    for(const [x, y] of [[-17.4, 21.6], [-17.2, 28.8], [17.8, 20], [18, 28]]) D.point(x, y, 0.7, '#4a2a18', x);
    return {fond:C.L, devant:D.L, pied:P};
  },
  eau(e){   // le dessous de verre en carton, avec les ronds des verres d'avant
    const C = obCarnet(), P = obRond(-0.6, 27, 17.6, 6.4, 8, 20);
    C.L.push([obPath(obBord(obLisse(P.map(([x, y]) => [x, y + 1.2]), true, 3), e, 4)), OB_ENCRE]); C.aplat(P.map(([x, y]) => [x, y + 1.2]), '#a98a5c', 3); C.aplat(P, '#e6d3a8', 3);
    const cerne = (x, y, rx, ry, c, g) => { const q = obLisse(obRond(x, y, rx, ry, g), true, 3); C.L.push([(() => { const p = obPath(q); p.addPath(obPath(q.map(([a, b]) => [x + (a - x) * 0.88 + 0.3, y + (b - y) * 0.84]).reverse())); return p; })(), c]); };
    cerne(-0.6, 27, 15.4, 5.2, '#b5483a', 3); cerne(5.4, 28, 8.4, 3, '#c7ab78', 5);
    return {fond:C.L, pied:P};
  },
  tel(e){   // le socle, et le bloc où l'on note les commandes
    const C = obCarnet(), P = [[-20, 24], [19.6, 23.4], [23, 31.6], [-22.8, 32.2]];
    C.forme([[-19.6, 23.4], [19.4, 22.8], [23.2, 30.2], [22.8, 33.2], [-22.6, 33.8], [-23, 30.8]], '#6f4122', e, 3, 0); C.aplat([[-19.4, 23.8], [19.2, 23.2], [22.6, 30], [-22.4, 30.6]], '#a3683a', 0);
    C.coup([[-18, 27.6], [-4, 27], [6, 27.4], [20, 26.8]], 0.6, '#7a4a26');
    C.forme([[14.4, 25.6], [21.4, 24.6], [25.6, 30.6], [17.8, 32]], '#efe3c8', 0.8, 5, 0); C.coup([[17, 27], [21.4, 26.3]], 0.7, '#8a7452'); C.coup([[18, 28.8], [21, 28.3]], 0.7, '#8a7452');
    return {fond:C.L, pied:P};
  },
};
// les étiquettes en carton : inclinaison, décalage, couleur, et ce qui arrive à chacune
const OB_ETIQ = {
  ficelle:{a:-0.081, x:-1, y:0.6, c:'#e3cc9a', m:'trou'}, pain:{a:0.0473, x:1, y:0, c:'#f2e6c9', m:'pli'}, croissant:{a:-0.0338, x:0, y:1, c:'#ecd9b2', m:'pince'}, olive:{a:0.0945, x:1.4, y:0.4, c:'#e9dcbb', m:'pique'},
  piment:{a:-0.0607, x:-1.6, y:0.8, c:'#f0dfb8', m:'corne'}, brocoli:{a:0.0675, x:0.6, y:1.2, c:'#dcc598', m:'mordu'}, eau:{a:-0.027, x:0, y:0.4, c:'#eee5cf', m:'tache'}, tel:{a:0.0405, x:-0.8, y:1, c:'#f2e6c9', m:'scotch'},
};
function obEtiquette(id, w, sel){
  const E = OB_ETIQ[id], C = obCarnet(), g = id.length * 7 + id.charCodeAt(0), h = 6.7, l = w / 2, z = k => (hash(g + k) - 0.5) * 1.3;
  let q = [[-l + z(1), -h + z(2)], [-l * 0.3, -h + z(3) * 0.5], [l * 0.4, -h + z(4) * 0.6], [l + z(5), -h + z(6)], [l + z(7) * 0.6, h * 0.1], [l + z(8), h + z(9)], [0, h + z(10) * 0.6], [-l + z(11), h + z(12)], [-l + z(13) * 0.6, 0]];
  if(E.m === 'mordu') q.splice(3, 2, [l - 4.6, -h], [l - 3.6, -h + 2], [l - 1.8, -h + 2.2], [l - 1.4, -h + 4], [l + 0.2, -h + 4.6]);
  if(E.m === 'corne') q.splice(3, 1, [l - 4.6, -h], [l, -h + 4.4]);
  if(E.m === 'trou') q.splice(0, 1, [-l, -h + 2.6], [-l + 2.4, -h]);
  if(E.m === 'pique') C.coup([[-l + 5, -h - 9], [-l + 5.6, 0], [-l + 5.4, h + 2]], 1.5, '#8a5a2c', 0.5);
  C.forme(q, sel ? '#ffe08a' : E.c, sel ? 1.7 : 0.8, g, 0);
  const s = sel ? '#e0b04e' : '#bfa26c';
  C.coup([[-l + 3, h - 1.3], [0, h - 1], [l - 3, h - 1.4]], 0.9, s, 0.7);
  if(E.m === 'trou'){ C.point(-l + 2.6, -h + 3.2, 0.9, '#5a3418', 2); C.coup([[-l + 2.6, -h + 3], [-l - 1, -h - 1.6], [-l + 3, -h - 5]], 0.8, '#8a5a2c'); }
  if(E.m === 'pli') C.coup([[l * 0.5, -h + 0.3], [l * 0.55, 0], [l * 0.48, h - 0.4]], 0.6, s);
  if(E.m === 'pince') C.forme([[l - 5.6, -h - 4.4], [l - 2.6, -h - 4.6], [l - 2.4, -h + 1.5], [l - 5.4, -h + 1.7]], '#b9783f', 0.7, 5, 0);
  if(E.m === 'corne') C.forme([[l - 4.6, -h], [l, -h + 4.4], [l - 4.2, -h + 4]], '#cdb27c', 0.5, 3, 0);
  if(E.m === 'tache'){ C.aplat([[-l + 0.8, 1.6], [-l + 5, 2.8], [-l + 7.6, h - 0.8], [-l + 1, h - 0.6]], sel ? '#f0cb70' : '#d5cdb4', 4); }
  if(E.m === 'scotch') for(const d of [-1, 1]) C.aplat([[d * (l - 4), -h - 1.8], [d * (l + 2.4), -h + 2.2], [d * (l + 1), -h + 4.4], [d * (l - 5.6), -h + 0.4]], '#c9b88e', 0);
  return C.L;
}
function obCadenas(){
  const C = obCarnet();
  C.L.push([obCoup([[-4.4, 1], [-4.6, -3.4], [-2.6, -6.2], [0.2, -6.9], [3, -6], [4.7, -3.2], [4.4, 1]], 3.6), OB_ENCRE], [obCoup([[-4.4, 0.6], [-4.6, -3.2], [-2.6, -5.9], [0.2, -6.6], [3, -5.7], [4.7, -3], [4.4, 0.6]], 1.6), '#c9c2b4']);
  C.forme([[-7, -0.8], [7.1, -1.2], [7.3, 4], [6.4, 9.4], [-6.2, 9.8], [-7.2, 4]], '#dda63c', 1.3, 4, 2); C.aplat([[4, -0.8], [7, -1], [7.1, 4], [6.2, 9.2], [-5.8, 9.5], [2.6, 7]], '#a8701f', 3);
  C.coup([[-5.4, 1], [-5.5, 4], [-5, 6.6]], 0.9, '#f7dc8c'); C.point(0, 3.2, 1.7, OB_ENCRE, 2); C.coup([[0, 3.4], [0.2, 7]], 1.7, OB_ENCRE, 0.6);
  return C.L;
}
// v0.10.01 (perf) : une seule image gardée ; seuls l'eau (qui bouge) et le téléphone (qui sonne) sont des images à part
function drawPetTray(){
  petCuit('coinPlateau', trayX(0) - 6, TRAY.y - 12, FOODS.length * (TRAY.w + TRAY.gap) + 4, TRAY.h + 18, pet.sel + '|' + FOODS.map(foodOpen).join(), petTrayDraw);
  FOODS.forEach((f, i) => {
    if(f.id !== 'eau' && f.id !== 'tel') return;
    const cx = trayX(i) + TRAY.w / 2, cy = TRAY.y + 19, ph = pet.phone, sonne = f.phone && ph && (ph.stage === 'ring' || (ph.stage === 'incoming' && ph.t % 45 < 26));
    const key = f.phone ? (sonne ? frame : onPhone()) : Math.round(Math.sin(frame * 0.1) * 4);
    petCuit(f.phone ? 'coinTel' : 'coinEau', cx - 26, cy - 20, 52, 34, key, () => { drawFood(f.id, cx, cy, 1, 0); if(sonne && ph.stage === 'incoming') petSonnerie(cx, cy); }, i === pet.sel ? -5 : 0);
  });
}
function petSonnerie(cx, cy){
  for(const s of [-1, 1]) obPose([[obCoup([[cx + s * 18, cy - 13], [cx + s * 21, cy - 8], [cx + s * 19.6, cy - 3]], 1.8), OB_ROUGE], [obCoup([[cx + s * 22, cy - 16], [cx + s * 25.2, cy - 9], [cx + s * 23.6, cy - 1]], 1.8), OB_ROUGE]]);
}
function petTrayDraw(){
  FOODS.forEach((f, i) => {
    const sel = i === pet.sel, lift = sel ? -5 : 0, cx = trayX(i) + TRAY.w / 2, ferme = !foodOpen(f);
    const S = obGarde('support' + f.id + sel, () => OB_SUPPORTS[f.id](sel ? 1.9 : 0.95)), ombre = obGarde('ombre' + f.id, () => obPath(obLisse(S.pied, true, 4)));
    ctx.save(); ctx.translate(cx, TRAY.y);
    // l'ombre s'éloigne de la lampe ; soulevé, l'objet la laisse sur le comptoir
    ctx.save(); ctx.translate((cx - PET_LAMP.x) * 0.012 * (sel ? 1.6 : 1), sel ? 5.5 : 3.6); ctx.fillStyle = sel ? 'rgba(58,26,10,0.5)' : 'rgba(58,26,10,0.36)'; ctx.fill(ombre); ctx.restore();
    ctx.translate(0, lift);
    obPose(S.fond);
    if(ferme) OB_PALE = 0.6;
    if(S.olives) for(const [x, y, r] of [[-10.6, 16, -0.9], [10.8, 16.6, 1.2], [5.4, 14.4, 0.5]]) drawFood('olive', x, y, 0.72, r);
    if(f.id !== 'eau' && f.id !== 'tel') drawFood(f.id, f.id === 'olive' ? -2 : 0, f.id === 'olive' ? 15 : f.id === 'brocoli' ? 12 : 19, f.id === 'brocoli' ? 1.05 : 1, f.id === 'olive' ? -0.25 : 0);
    OB_PALE = 0;
    if(S.devant) obPose(S.devant);
    if(ferme){ ctx.save(); ctx.translate(0, 18); obPose(obGarde('cadenas', obCadenas)); ctx.restore(); }
    // l'étiquette : de travers ; choisie, elle se redresse
    const E = OB_ETIQ[f.id], mot = ferme ? f.price + ' {i:coin}' : f.name;
    const mw = txtIcW(mot, 10.5, 700), fs = Math.min(10.5, 10.5 * (TRAY.w - 7) / mw), w = Math.min(TRAY.w, Math.max(34, mw + 9));
    ctx.translate(E.x, 40.5 + E.y); ctx.rotate(sel ? 0 : E.a);
    obPose(obGarde('etiq' + f.id + sel + Math.round(w), () => obEtiquette(f.id, Math.round(w), sel)));
    ctx.textRendering = 'geometricPrecision';   // penchées, les lettres restent bien alignées
    txtIc(mot, 0, 3.4, fs, ferme ? '#7a4300' : '#472310', 700);
    ctx.restore();
  });
}

// ---------------------------------------------------------------- les miettes et les noyaux
function obMiette(p){
  if(p.forme === undefined) p.forme = pet.miettes = ((pet.miettes || 0) + 1) % 3;
  const k = 'miette' + p.forme;
  const L = obGarde(k, () => { const g = p.forme * 9 + 2, q = [0, 1, 2, 3, 4].map(i => { const a = i / 5 * TAU, d = 1.3 + 1.1 * hash(g + i); return [Math.cos(a) * d, Math.sin(a) * d]; }); return [obPath(obBord(q, 0.5, g)), obPath(q), obPath([q[1], q[2], q[3], [0.1, 0.2]])]; });
  ctx.fillStyle = 'rgba(50,24,8,0.75)'; ctx.fill(L[0]); ctx.fillStyle = p.color; ctx.fill(L[1]); ctx.fillStyle = 'rgba(70,30,8,0.3)'; ctx.fill(L[2]);
}
function obNoyau(){ obPose(obGarde('noyau', () => { const C = obCarnet(); C.forme([[0, -4.3], [2.3, -1.6], [2.5, 1.6], [0.3, 4.2], [-2.2, 1.8], [-2.4, -1.4]], '#a87240', 0.9, 3, 4); C.aplat([[1.2, -2.6], [2.3, -1], [2.3, 1.6], [0.3, 3.9], [0.9, 0.6]], '#744521', 3); C.coup([[-1, -2.4], [-1.3, 0], [-0.7, 2.4]], 0.6, '#5a3218'); C.coup([[0.4, -3], [0.3, 0], [0.5, 2.6]], 0.5, '#5a3218'); return C.L; })); }

// ---------------------------------------------------------------- les planchettes du haut
// une planchette de bois sciée à la main, avec ses clous. k = lampe éteinte (0 à 1)
function obPlanchette(x, y, w, h, g, k, o = {}){
  const C = obCarnet(k ? mixHex('#2e1408', PET_NOIR, 0.5 * k) : '#2e1408'), z = i => (hash(g * 13 + i) - 0.5) * 1.8, c = a => k ? mixHex(a, PET_NOIR, 0.5 * k) : a;
  const q = [[x + z(1), y + z(2)], [x + w * 0.36, y + z(3) * 0.5], [x + w * 0.71, y + z(4) * 0.5], [x + w + z(5), y + z(6)], [x + w + z(7) * 0.7, y + h * 0.52], [x + w + z(8), y + h + z(9)], [x + w * 0.58, y + h + z(10) * 0.5], [x + w * 0.22, y + h + z(11) * 0.5], [x + z(12), y + h + z(13)], [x + z(14) * 0.6, y + h * 0.4]];
  ctx.save(); ctx.translate(1.6, 2.8); ctx.fillStyle = 'rgba(58,26,8,0.4)'; ctx.fill(obPath(q)); ctx.restore();
  C.forme(q, c(o.fond || '#6d3f21'), 1.1, g, 0);
  const L = [];
  for(let i = 0; i < 3; i++){ const a = x + 5 + hash(g + i * 5) * w * 0.45, b = Math.min(x + w - 4, a + w * (0.2 + 0.34 * hash(g + i * 3))), yy = y + h * (0.17 + i * 0.32); L.push([[a, yy], [(a + b) / 2, yy + z(i + 20) * 0.7], [b, yy + z(i + 30) * 0.4]]); }
  for(const t of L) C.coup(t, 0.9, c(o.fil || '#57301a'));
  if(o.clous !== false) for(const [i, a, b] of [[0, x + 4.2, y + 4.6], [1, x + w - 4.4, y + h - 5]]){ C.point(a, b, 1.35, c('#2e1408'), g + i); C.point(a - 0.3, b - 0.4, 0.55, c('#c9a06a'), g + i); }
  obPose(C.L);
}
// la touche à presser : un bout de carton (les boutons de manette gardent leur dessin)
function obTouche(label, x, y){
  if(label[0] === '@') return keycap(label, x, y);
  const w = capW(label), C = obCarnet('#2e1408');
  C.forme([[x + 0.4, y - 13.4], [x + w * 0.6, y - 14], [x + w - 0.2, y - 13.2], [x + w + 0.3, y - 4], [x + w - 0.5, y + 4.6], [x + w * 0.4, y + 5], [x, y + 4.4], [x - 0.3, y - 5]], '#efe0bd', 0.8, 6, 0);
  C.coup([[x + 3, y + 3], [x + w / 2, y + 3.5], [x + w - 3, y + 2.9]], 0.9, '#c0a26c', 0.7);
  obPose(C.L); txt(label, x + w / 2, y - 0.4, 11, '#2e1408', 700);
}
// le titre et la jauge « Ventre » : l'enseigne, et l'ardoise des pains déjà mangés pendue dessous
function obTitre(k){
  const c = (a, b = 0.5) => k ? mixHex(a, PET_NOIR, b * k) : a;
  ctx.font = `400 19px ${FD}`; const w = ctx.measureText('Le coin de XELIAX').width + 26;
  const F = obCarnet(c('#2e1408')); for(const x of [40, 172]) F.coup([[x, 34], [x + 0.6, 42], [x - 0.4, 50]], 1.6, c('#8a5a2c'), 0.5); obPose(F.L);
  obPlanchette(16, 11, w, 29, 3, k);
  heading('Le coin de XELIAX', 16 + w / 2, 32, 19, '#f7e6bd', 'center', false);
  obPlanchette(24, 45.5, 172, 21, 7, k, {fond:'#e3cc9a', fil:'#cdb27c', clous:false});
  txt('Ventre', 33, 60, 12, k ? '#241006' : '#5a2a10', 700, 'left');
  for(let i = 0; i < 5; i++){
    const plein = clamp(pet.full - i, 0, 1), x = 85 + i * 23.4, y = 56 + (hash(i + 5) - 0.5) * 1.6, r = -0.25 + (hash(i + 9) - 0.5) * 0.16;
    OB_PALE = 0;
    if(plein === 1) drawBaguette(x, y, 20.5, r, 7);
    else obJauge(x, y, r, plein, c);
  }
}
// pas encore mangé : juste le contour au crayon ; une moitié : le pain rompu
function obJauge(x, y, r, plein, c){
  const T = obGarde('jaugeT', () => obBoudin([[-10, 0.3], [0, -0.2], [10, 0]], u => 3.3 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(2 * u - 1), 5)), 0.6), 30));
  ctx.save(); ctx.translate(x, y); ctx.rotate(r);
  ctx.strokeStyle = c('#8a6a3c'); ctx.lineWidth = 1.1; ctx.lineCap = 'round'; ctx.setLineDash([3.4, 2.3]); ctx.stroke(obPath(T.bord)); ctx.setLineDash([]);
  if(plein) obPose(obGarde('jaugeDemi', () => { const C = obCarnet(), q = T.bande(0, 0.5, -1, 1, 16); q.splice(17, 0, [1.4, -1.6], [0, -0.4], [1.6, 0.8], [0.4, 2]); C.forme(q, '#d99a48', 0.75, 3, 0); C.aplat(T.bande(0.03, 0.47, 0.3, 0.95), '#b16f2c', 0); C.coup([[-7, 1], [-4, -1.6]], 1.3, '#f6e0ab'); C.coup([[-3, 1], [-0.6, -1.4]], 1.3, '#f6e0ab'); return C.L; }));
  ctx.restore();
}
