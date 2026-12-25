// =====================================================================
//  DRAW: INTERFACE
// =====================================================================
const STORY = [
  'La ficelle aux olives n\'est plus sur son coussin. XELIAX file la chercher.',
  'Des miettes de pain mènent sous la terre.',
  "Une odeur d'olive flotte en haut de la Tour.",
  'La ficelle aux olives est au sommet de la Forteresse.',
  'Contre la montre : une ficelle dorée brille au sommet.',
  'Une pie voleuse a chipé la ficelle aux olives ! Elle file vers le ciel.',
  'La pie s\'est cachée au fond des gorges. Il va falloir grimper.',
  'Des plumes noires sur la glace… elle n\'est plus très loin.',
  'Le nid de la pie est là-haut, en plein orage.',
];
const chName = i => CHAPTERS[i].bonus ? 'Défi final' : CHAPTERS[i].season === 2 ? `Saison 2, chapitre ${CHAPTERS[i].num}` : `Chapitre ${i + 1}`;
const roomTag = () => CHAPTERS[chIndex].bonus ? `B-${rIndex + 1}` : CHAPTERS[chIndex].season === 2 ? `S2 ${CHAPTERS[chIndex].num}-${rIndex + 1}` : `${chIndex + 1}-${rIndex + 1}`;
// how much of the ficelle recipe the people of the world have taught XELIAX
function recipeCount(){ return save.recipe.filter(Boolean).length; }
function gemsOf(season){ return (season === 2 ? save.gems.slice(S2_FIRST, S2_END + 1) : save.gems.slice(0, 4)).filter(Boolean).length; }
function recipeShort(){ const n = recipeCount(); return n === 4 ? 'complète' : `${n} étape${n > 1 ? 's' : ''} sur 4`; }

function heading(text, x, y, size, color, align='center', shadow=true){
  ctx.font = `400 ${size}px ${FD}`;
  ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  if(/\d/.test(text)) return headingDigits(text, x, y, size, color, align, shadow);
  if(shadow){ ctx.fillStyle = 'rgba(8,4,24,0.5)'; ctx.fillText(text, x + 1.2, y + 2.2); }
  ctx.fillStyle = color; ctx.fillText(text, x, y);
}
// Young Serif a des chiffres « à l'ancienne » : son 1 se lit « ı » (« Chapitre ı terminé »). Les chiffres d'un titre
// sont donc écrits en Barlow gras (chiffres droits), à la même hauteur, le reste en Young Serif.
function headingDigits(text, x, y, size, color, align, shadow){
  const runs = text.split(/(\d+)/).filter(Boolean), fonts = runs.map(r => /^\d/.test(r) ? `700 ${size * 1.06}px ${FU}` : `400 ${size}px ${FD}`);
  let w = 0; const ws = runs.map((r, i) => { ctx.font = fonts[i]; const m = ctx.measureText(r).width; w += m; return m; });
  let cx = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  ctx.textAlign = 'left';
  for(let i = 0; i < runs.length; i++){
    ctx.font = fonts[i];
    if(shadow){ ctx.fillStyle = 'rgba(8,4,24,0.5)'; ctx.fillText(runs[i], cx + 1.2, y + 2.2); }
    ctx.fillStyle = color; ctx.fillText(runs[i], cx, y);
    cx += ws[i];
  }
  ctx.textAlign = align;
}

// v64 (passe 2, A1) : les plaquettes du HUD = le cartouche des bandeaux (13g) en petit : aplat prune opaque, coins 6,
// ombre dure de 3 px, sans contour ni transparence (lisible sur la prairie claire comme dans la grotte).
// o = options de cartouche en plus (bord jaune du « Prêt ? ») ; objets réutilisés : rien n'est créé à chaque image.
const HUD_PLAQUE = {r:6, d:3, get fill(){ return PAL.prune; }};
const HUD_PRET = {r:6, d:3, lw:2, get fill(){ return PAL.prune; }, get edge(){ return PAL.jaune; }};
function pill(x, y, w, h, o = HUD_PLAQUE){ cartouche(x, y, w, h, o); }
// v0.10 (passe 3, M7) : une plaquette du HUD devient presque transparente quand XELIAX ou un ennemi passe dessous (le
// rectangle de XELIAX est élargi de 16 px : on voit aussi les piques du plafond au-dessus de lui). Trois zones : 0 = à
// gauche, 1 = à droite, 2 = barre du boss. Une seule mise à jour par étape de jeu ; aucun objet créé.
const HUD_FADE = {k:[0, 0, 0], at:-1, x:[0, 0, 0], w:[0, 0, 0], h:[24, 24, 48]};
function hudZone(i, x, w){ HUD_FADE.x[i] = x; HUD_FADE.w[i] = w; }
function hudCovers(i, o, m){
  const x = HUD_FADE.x[i] + viewX, y = 8 + viewY;
  return o.x + o.w + m > x && o.x - m < x + HUD_FADE.w[i] && o.y + o.h + m > y && o.y - m < y + HUD_FADE.h[i];
}
function updateHudFade(){
  if(HUD_FADE.at === frame) return;
  const fresh = frame < HUD_FADE.at || frame - HUD_FADE.at > 30; HUD_FADE.at = frame;
  for(let i = 0; i < 3; i++){
    let under = state === 'play' && HUD_FADE.w[i] > 0 && (hudCovers(i, player, 16) || !!(boss && boss.alive && hudCovers(i, boss, 0)));
    if(!under && state === 'play' && HUD_FADE.w[i] > 0) for(const e of enemies) if(e.alive && hudCovers(i, e, 0)){ under = true; break; }
    const k = HUD_FADE.k[i];
    HUD_FADE.k[i] = fresh ? 0 : under ? Math.min(1, k + 1 / 6) : Math.max(0, k - 1 / 24);   // s'efface vite, revient doucement
  }
}
const hudAlpha = i => 1 - 0.65 * HUD_FADE.k[i];
// v64 (passe 2, A2) : un petit drapeau du jeu, à la couleur du chapitre, devant le numéro de la salle (au lieu du voyant rond)
function hudFlag(x, y, col){
  ctx.fillStyle = PAL.creme; ctx.fillRect(x - 0.8, y - 6, 1.6, 12);
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x + 0.8, y - 6); ctx.lineTo(x + 8, y - 3.5); ctx.lineTo(x + 0.8, y - 1); ctx.closePath(); ctx.fill();
}

// v63 (menus) : palette « nuit de grenier » des menus (audit perso/audit/menus.md). XELIAX garde son indigo ; le reste vient
// de la ficelle aux olives (mie, croûte, olive) et des panneaux en bois des niveaux. Aplats et ombres dures, sans lueur ;
// coins de 6 à 8 px pour les panneaux (les boutons peuvent rester en pilule) ; sélection = jaune #ffd54a.
const PAL = {
  nuit:'#14102a', prune:'#231a3d', prune2:'#33285a', indigo:'#3b0cad', lilas:'#a99bf0', creme:'#f3ead6',
  mie:'#e9b04f', mieClair:'#f6c86a', croute:'#a86a1f', olive:'#5f6f24', oliveClair:'#a9bd52', tomate:'#e8553d', tomateClair:'#f2876b',
  jaune:'#ffd54a', encre:'#2a1a06', ombre:'#0b0716',
  texte2:'#c9bfd4', texte3:'#8f869e',   // texte secondaire / désactivé (un seul gris lilas au lieu de quatorze violets)
  bois:'#3a2616', boisFonce:'#24170d', boisClair:'#4b3220', boisTexte:'#d9b98a', fente:'#170e07',
};
// ombre dure : la même forme, décalée vers le bas, sans flou
function hardShadow(x, y, w, h, r, dy = 4, col = PAL.ombre){ rr(x, y + dy, w, h, r); ctx.fillStyle = col; ctx.fill(); }
// un panneau en planches (Paramètres, Commandes, bonus) : bois sombre, veines ; step = hauteur d'une planche (les joints
// séparent les lignes d'une liste), 0 = pas de joints
// Mis en cache (cachedSkin) : redessiné seulement si sa taille ou l'échelle de l'écran change, posé d'un seul drawImage.
function woodBoard(x, y, w, h, r = 7, step = 0, id = 'bois'){
  cachedSkin(id, `${w}|${h}|${r}|${step}`, x, y, w, h, 8, () => woodBoardDraw(x, y, w, h, r, step));
}
// v63 (menus, vitesse) : un décor de panneau dessiné une fois dans un petit canvas hors écran (à la résolution de l'écran),
// puis posé d'un seul drawImage à chaque image, avec la transformation et l'opacité en cours (zoom d'entrée, panneau
// penché…). Refait seulement quand sa clé (taille, couleur…) ou l'échelle change. Une entrée par `id`.
const SKIN_CACHE = new Map();
toilesGardees(() => SKIN_CACHE.clear());
// v63 (perf) : l'échelle de cuisson est arrondie au quart d'octave supérieur autour de SCALE. Avant, la clé suivait
// l'échelle exacte : pendant le zoom d'entrée d'un panneau (0,88 → 1, avec dépassement), le canvas était réalloué et le
// décor repeint en pleine résolution à CHAQUE image (≈ 20 Mpx en une demi-seconde sur un écran de 2100 px).
function skinScale(k){
  const q = Math.pow(2, Math.ceil(Math.log2(k / SCALE) * 4 - 1e-6) / 4) * SCALE;
  return clamp(q, 0.25, 8);
}
// v0.10.01 (fluidité) : à l'échelle exacte de l'écran, l'image est posée au pixel près, sans rééchantillonnage : deux à
// quatre fois moins cher sans carte graphique, et plus net. `glisse` = vrai pour ce qui bouge tout doucement (l'île de
// l'accueil qui flotte) : posé entre deux pixels, sinon on verrait le mouvement avancer par crans
function cachedSkin(id, key, x, y, w, h, pad, draw, glisse = false){
  const m = ctx.getTransform(), k = skinScale(clamp(Math.hypot(m.a, m.b), 0.25, 6));
  const full = `${key}|${k.toFixed(3)}`;
  let C = SKIN_CACHE.get(id);
  if(!C){ C = {c:null, k:null}; SKIN_CACHE.set(id, C); }
  const cw = Math.ceil((w + pad * 2) * k), ch = Math.ceil((h + pad * 2) * k);
  if(C.k !== full){
    toilePrete(C, cw, ch);   // (13e)
    const prev = ctx;
    ctx = C.g; ctx.setTransform(k, 0, 0, k, (pad - x) * k, (pad - y) * k); ctx.globalAlpha = 1;
    try{ ctx.save(); draw(); ctx.restore(); }
    finally{ ctx = prev; }
    C.k = full;
  }
  if(!glisse && Math.abs(m.b) < 1e-6 && Math.abs(m.c) < 1e-6 && Math.abs(m.a - k) < 1e-6 && Math.abs(m.d - k) < 1e-6){
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(C.c, Math.round(m.e + (x - pad) * k), Math.round(m.f + (y - pad) * k));
    ctx.setTransform(m);
  } else ctx.drawImage(C.c, x - pad, y - pad, cw / k, ch / k);
}
// v0.10.01 (lumière) : ce que la lampe du grenier fait au bois. (lx, ly) = où elle pend ; plus chaud près d'elle, ombre
// prune (jamais noire) au loin. Tout est peint une fois, dans l'image gardée du panneau.
const LAMPE = {x:560, y:50};
function bois(x, y, w, h, step, lx, ly, seed = 0){
  const n = step > 0 ? Math.round(h / step) : 1, ph = h / n;
  for(let j = 0; j < n; j++){   // chaque planche a sa teinte
    const v = hash(j * 13 + seed + 7) - 0.5, py = y + j * ph;
    ctx.fillStyle = PAL.bois; ctx.fillRect(x, py, w, ph + 0.5);
    ctx.fillStyle = v > 0 ? `rgba(120,72,36,${(v * 0.42).toFixed(3)})` : `rgba(18,8,16,${(-v * 0.42).toFixed(3)})`; ctx.fillRect(x, py, w, ph + 0.5);
  }
  // le fil du bois, et un nœud de temps en temps
  for(let k = 0, m = Math.floor(h / 5); k < m; k++){
    const vy = y + 3 + k * 5 + hash(k * 7 + 3 + seed) * 3, d = k % 3;
    ctx.strokeStyle = d ? `rgba(20,10,8,${0.1 + 0.1 * hash(k + seed)})` : 'rgba(255,214,160,0.055)'; ctx.lineWidth = d ? 0.8 : 1;
    ctx.beginPath(); ctx.moveTo(x, vy); ctx.bezierCurveTo(x + w * 0.3, vy + (hash(k * 3 + seed) - 0.5) * 6, x + w * 0.65, vy - 3, x + w, vy + (hash(k * 5 + seed) - 0.5) * 4); ctx.stroke();
  }
  for(let k = 0, m = Math.max(1, Math.round(w * h / 26000)); k < m; k++){
    const nx = x + (0.12 + 0.76 * hash(k * 17 + seed + 2)) * w, ny = y + (Math.floor(hash(k * 23 + seed + 5) * n) + 0.5) * ph, r = Math.min(3.4, ph * 0.16);
    for(let q = 2; q >= 0; q--){ ctx.strokeStyle = 'rgba(20,10,8,0.28)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.ellipse(nx, ny, r * (1 + q * 0.9), r * (0.5 + q * 0.38), 0, 0, TAU); ctx.stroke(); }
    ctx.fillStyle = 'rgba(20,10,8,0.45)'; ctx.beginPath(); ctx.ellipse(nx, ny, r * 0.8, r * 0.4, 0, 0, TAU); ctx.fill();
  }
  // la lampe : une nappe chaude, puis l'ombre qui gagne
  const R = Math.hypot(w, h) * 1.02, g = ctx.createRadialGradient(lx, ly, 10, lx, ly, R);
  g.addColorStop(0, 'rgba(255,184,98,0.34)'); g.addColorStop(0.35, 'rgba(255,170,90,0.13)'); g.addColorStop(0.62, 'rgba(26,12,34,0.06)'); g.addColorStop(1, 'rgba(26,12,34,0.5)');
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  if(step > 0) for(let j = 1; j < n; j++){   // les joints : une fente d'ombre, l'arête de la planche du dessous accroche la lumière
    const jy = y + j * ph;
    ctx.fillStyle = 'rgba(11,5,10,0.28)'; ctx.fillRect(x, jy - 3, w, 2); ctx.fillStyle = PAL.fente; ctx.fillRect(x, jy - 1, w, 1.6); ctx.fillStyle = 'rgba(255,214,160,0.16)'; ctx.fillRect(x, jy + 0.6, w, 1);
  }
}
// l'arête du haut éclairée, celle du bas à l'ombre : l'épaisseur d'un objet plat
function arete(x, y, w, h, r, clair = 'rgba(255,222,170,0.34)', sombre = 'rgba(11,5,16,0.38)'){
  ctx.fillStyle = clair; ctx.fillRect(x + r, y + 1, w - r * 2, 1.4);
  ctx.fillStyle = sombre; ctx.fillRect(x + r, y + h - 2.4, w - r * 2, 1.6);
}
function clou(x, y, r = 2.4){   // tête de clou : trou d'ombre, métal, reflet du côté de la lampe
  ctx.fillStyle = 'rgba(11,5,10,0.7)'; ctx.beginPath(); ctx.arc(x - 0.5, y + 1, r + 0.4, 0, TAU); ctx.fill();
  ctx.fillStyle = '#8d7c66'; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  ctx.fillStyle = '#e2cfae'; ctx.beginPath(); ctx.arc(x + r * 0.3, y - r * 0.35, r * 0.38, 0, TAU); ctx.fill();
}
function woodBoardDraw(x, y, w, h, r, step){
  hardShadow(x, y, w, h, r, 5);
  ctx.save(); rr(x, y, w, h, r); ctx.clip();
  bois(x, y, w, h, step, LAMPE.x, LAMPE.y);
  arete(x, y, w, h, r);
  ctx.restore();
  if(step > 0) for(let jy = y + step / 2; jy < y + h; jy += step) clou(x + w - 5.5, jy, 1.5);
  rr(x, y, w, h, r); ctx.strokeStyle = '#1d110b'; ctx.lineWidth = 2; ctx.stroke();
}
// la lampe du grenier, au bout de son fil, à droite des pages à panneau : c'est elle qui éclaire le bois. Pas de halo :
// seulement l'ampoule, et l'intérieur de l'abat-jour
function drawLampe(){
  const {x, y} = LAMPE;
  cachedSkin('lampe', '', x - 26, -8, 52, y + 24, 2, () => {
    ctx.fillStyle = '#0b0716'; ctx.fillRect(x - 0.9, -8, 1.8, y - 10);
    ctx.fillStyle = '#ffe9b0'; ctx.beginPath(); ctx.arc(x, y + 1, 5.2, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff8e2'; ctx.beginPath(); ctx.arc(x - 1, y + 2, 2.6, 0, TAU); ctx.fill();
    const g = ctx.createLinearGradient(x - 22, 0, x + 22, 0); g.addColorStop(0, '#1f3a34'); g.addColorStop(0.35, '#3f7a66'); g.addColorStop(0.5, '#5c9c82'); g.addColorStop(1, '#17302c');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 6, y - 16); ctx.lineTo(x + 6, y - 16); ctx.quadraticCurveTo(x + 9, y - 6, x + 22, y - 1); ctx.lineTo(x - 22, y - 1); ctx.quadraticCurveTo(x - 9, y - 6, x - 6, y - 16); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#0f1f1d'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = '#ffd98a'; ctx.beginPath(); ctx.ellipse(x, y - 0.6, 20.5, 1.7, 0, 0, TAU); ctx.fill();   // le dessous de l'abat-jour, éclairé
    ctx.fillStyle = PAL.croute; rr(x - 4.5, y - 21, 9, 6, 1.5); ctx.fill(); ctx.fillStyle = PAL.mieClair; ctx.fillRect(x - 3.5, y - 20, 2, 4);
  });
}
// le petit signe « nouveau » du jeu : une étoile dorée qui scintille (à la place de la pastille rouge des téléphones)
function newSparkle(x, y, s = 1){
  const tw = REDUCED ? 1 : 0.85 + 0.15 * Math.sin(frame * 0.12);
  ctx.save(); ctx.translate(x, y); ctx.scale(s * tw, s * tw);
  ctx.fillStyle = PAL.croute; star4(0, 1.2, 7.5);
  ctx.fillStyle = PAL.jaune; star4(0, 0, 7.5);
  ctx.restore();
}
// étoile à quatre branches (éclat), pleine
function star4(x, y, r){
  ctx.beginPath();
  for(let k = 0; k < 8; k++){ const a = -Math.PI / 2 + k * Math.PI / 4, q = k % 2 ? r * 0.3 : r; ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  ctx.closePath(); ctx.fill();
}

function drawHUD(){
  // défi bonus : le chrono seulement (un coup = raté) ; jamais la rangée de cœurs, même derrière la pause ou les résultats
  if(isSpeedrun()){ drawSrHud(); return; }
  updateHudFade();
  const ga = ctx.globalAlpha;
  ctx.globalAlpha = ga * hudAlpha(0);
  const top = 8, hh = 24;
  const slots = Math.min(8, Math.max(startLives(), lives));
  const heartsW = 14 + slots * 15 + (lives > 8 ? 24 : 0);
  // v55 : « Prêt ? » avant un boss : seuls les cœurs déjà remplis sont pleins (heartFill)
  // v64 (passe 2, A6) : pendant le remplissage, la plaquette a un bord jaune fixe (plus de contour qui pulse)
  const filling = !!cine && heartFill !== null, shown = filling ? Math.min(heartFill, lives) : lives;
  pill(8, top, heartsW, hh, filling && cine.kind === 'ready' ? HUD_PRET : HUD_PLAQUE);
  for(let i = 0; i < slots; i++){
    const cx = 22 + i * 15, cy = top + 6;
    let s = 12;
    if(i === hud.gainIdx && hud.gainT > 0) s *= 1 + Math.sin(hud.gainT * Math.PI) * 0.6;
    if(lives === 1 && i === 0) s *= 1 + Math.max(0, Math.sin(frame * 0.2)) * 0.18;
    const full = i < shown;
    // v64 (passe 2, A5, A6) : cœur vide en aplat prune bordé d'ombre, cœur plein sans reflet ; le cœur qui se remplit
    // rebondit (gainT), sans anneau autour
    heartIcon(cx, cy + (12 - s) / 2, s, full ? '#ff4d6d' : PAL.prune2, full ? '#5a0d24' : PAL.ombre);
    if(i === hud.lostIdx && hud.lostT > 0){
      const k = 1 - hud.lostT;
      ctx.save(); ctx.globalAlpha = hud.lostT;
      ctx.translate(cx, cy + 6 + k * 10); ctx.rotate(k * 0.8);
      heartIcon(-2, -6, 12, '#ff4d6d', '#5a0d24');
      ctx.restore();
    }
  }
  if(lives > 8 && shown > 8) txt('x' + lives, 22 + slots * 15, top + 16.5, 12, PAL.creme, 700, 'left');

  let x = 8 + heartsW + 6;
  ctx.font = `700 12.5px ${FU}`;
  const coinText = `${chCoins}/${chCoinsTotal}`;
  const cw = 34 + ctx.measureText(coinText).width;
  pill(x, top, cw, hh);
  const bump = 1 + Math.sin(hud.coinBump * Math.PI) * 0.35;
  hud.coinX = x + 13; hud.coinY = top + hh / 2;
  ctx.save(); ctx.translate(hud.coinX, hud.coinY); ctx.scale(bump, bump);
  coinBand(0, 0, false, 0.84); coinIcon(0, 0, 7, Math.cos(frame * 0.05)); coinBand(0, 0.3, true, 0.84);
  ctx.restore();
  ctx.save(); ctx.translate(x + 24, top + 16.5); ctx.scale(1 + hud.coinBump * 0.12, 1 + hud.coinBump * 0.12);
  txt(coinText, 0, 0, 12.5, PAL.creme, 700, 'left');
  ctx.restore();
  x += cw + 6;

  const badges = [];
  if(hasDJ || glueShowsDJ()) badges.push('dj');
  else if(room && (room.noDJ || room.glueDJ)) badges.push('djx');   // glueDJ : englué par le Roi Gluant
  if(canShoot) badges.push('shoot');
  if(hasWall) badges.push('wall');
  if(hasDash) badges.push('dash');
  if(gdir < 0) badges.push('grav');
  if(hasKey) badges.push('key');
  if(chGem) badges.push('gem');
  if(badges.length){
    const bw = 8 + badges.length * 20;
    pill(x, top, bw, hh);
    badges.forEach((b, i) => {
      const bx = x + 14 + i * 20, by = top + hh / 2;
      if(b === 'dj' || b === 'djx'){
        ctx.save(); if(b === 'djx') ctx.globalAlpha = 0.35;
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        for(const dy of [2.2, -2.2]){ ctx.beginPath(); ctx.moveTo(bx - 4, by + dy + 2); ctx.lineTo(bx, by + dy - 2); ctx.lineTo(bx + 4, by + dy + 2); ctx.strokeStyle = POWER_COLORS.doubleJump; ctx.lineWidth = 2; ctx.stroke(); }
        ctx.restore();
        glueBadge(b, bx, by);
        if(b === 'djx' && !room.glueDJ){ ctx.strokeStyle = PAL.tomate; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(bx - 6, by + 6); ctx.lineTo(bx + 6, by - 6); ctx.stroke(); }
      } else if(b === 'shoot'){
        ctx.beginPath(); ctx.moveTo(bx + 1, by - 6); ctx.lineTo(bx - 4, by + 1); ctx.lineTo(bx, by + 1); ctx.lineTo(bx - 1.5, by + 6); ctx.lineTo(bx + 4, by - 1); ctx.lineTo(bx, by - 1); ctx.closePath();
        ctx.fillStyle = POWER_COLORS.shoot; ctx.fill();
      } else if(b === 'wall'){
        wallIcon(bx, by, 0.85);
      } else if(b === 'dash'){
        ctx.save(); ctx.globalAlpha = player.dashReady && player.dashCD <= 0 ? 1 : 0.35; dashIcon(bx, by, 0.85, POWER_COLORS.dash); ctx.restore();
      } else if(b === 'grav'){
        ctx.strokeStyle = POWER_COLORS.gravity; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.beginPath(); ctx.moveTo(bx, by + 6); ctx.lineTo(bx, by - 5); ctx.moveTo(bx - 4, by - 1); ctx.lineTo(bx, by - 6); ctx.lineTo(bx + 4, by - 1); ctx.stroke();
      } else if(b === 'key'){
        ctx.fillStyle = PAL.jaune; ctx.beginPath(); ctx.arc(bx - 3, by, 3.4, 0, TAU); ctx.fill(); ctx.fillRect(bx - 1, by - 1.2, 7, 2.4); ctx.fillRect(bx + 3.5, by, 1.6, 3);
      } else objSpr('gemmeHud', bx, by, [-8, -8, 16, 16], () => gemIcon(0, 0, 6.2));
    });
  }

  hudZone(0, 8, x - 8 + (badges.length ? 8 + badges.length * 20 : 0));
  ctx.globalAlpha = ga * hudAlpha(1);
  const label = roomTag();
  const chrono = Math.max(0, elapsed - chStartTime);   // v1.0.2 : le temps du chapitre (0:00 quand on le recommence) ; le total reste pour le record de la saison
  const timeStr = SET.timer ? fmt(chrono) : '';
  ctx.font = `700 12px ${FU}`;
  const lw = ctx.measureText(label).width;
  const tw = 22 + lw + 10 + timeStr.length * 6.6 + (SET.timer ? 8 : 0) + (muted ? 16 : 0);
  const tx = W - 8 - tw;
  pill(tx, top, tw, hh); hudZone(1, tx, tw);
  hudFlag(tx + 10, top + hh / 2, CH_ACCENT[chIndex]);   // v64 (passe 2, A2) : drapeau du chapitre, plus de voyant rond
  txt(label, tx + 22, top + 16.5, 12, PAL.creme, 700, 'left');
  ctx.font = `600 12.5px ${FU}`; ctx.fillStyle = timerRunning || chrono > 0 ? PAL.creme : PAL.texte3;
  if(SET.timer) monoText(timeStr, W - 16, top + 16.5, 6.6);
  if(muted){
    const mx = tx + 22 + lw + 10, my = top + hh / 2;
    ctx.fillStyle = PAL.texte2;
    ctx.beginPath(); ctx.moveTo(mx - 4, my - 2); ctx.lineTo(mx - 1, my - 2); ctx.lineTo(mx + 2, my - 5); ctx.lineTo(mx + 2, my + 5); ctx.lineTo(mx - 1, my + 2); ctx.lineTo(mx - 4, my + 2); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = PAL.tomate; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(mx - 5, my + 5); ctx.lineTo(mx + 5, my - 5); ctx.stroke();
  }

  hudZone(2, W / 2 - 128, boss && boss.alive ? 256 : 0);
  ctx.globalAlpha = ga * hudAlpha(2);
  if(boss && boss.alive && !boss.fleeing && !bossDemo){   // pas de barre derrière la démo du boss (elle dépassait du panneau)
    // v64 (passe 2, A3) : plaquette du HUD, nom en crème, « Phase 1 » en onglet (13g), jauge en aplat tomate
    // (lilas quand le boss est invincible) avec un filet croûte en bas, traînée crème à moitié, coins 2, sans dégradé
    const bw = 236, bx = W / 2 - bw / 2, by = top + hh + 12;
    ctx.save();
    pill(bx - 10, by - 3, bw + 20, 32);
    const phaseTag = boss.mode === 'ascent' ? 'Phase 2' : 'Phase ' + (boss.phase || 1);
    ctx.font = `700 12px ${FU}`;
    cartTab(phaseTag, bx + bw + 4 - (ctx.measureText(phaseTag).width + 18), by - 14, CART.boss);
    txt(boss.name, bx + 2, by + 10, 11.5, PAL.creme, 700, 'left');
    rr(bx, by + 15, bw, 8, 2); ctx.fillStyle = PAL.ombre; ctx.fill();
    if(hud.bossTrail > 0.001){ ctx.save(); ctx.globalAlpha *= 0.5; rr(bx, by + 15, bw * hud.bossTrail, 8, 2); ctx.fillStyle = PAL.creme; ctx.fill(); ctx.restore(); }
    if(hud.bossShown > 0.001){
      const inv = boss.inv > 0 && (boss.mode === 'arena' || boss.mode === 'ascent');
      rr(bx, by + 15, bw * hud.bossShown, 8, 2); ctx.fillStyle = inv ? PAL.lilas : PAL.tomate; ctx.fill();
      ctx.fillStyle = inv ? PAL.prune2 : PAL.croute; ctx.fillRect(bx + 1, by + 21, Math.max(0, bw * hud.bossShown - 2), 2);
    }
    ctx.fillStyle = PAL.prune;
    for(let i = 1; i < boss.maxHp; i++) ctx.fillRect(bx + bw * i / boss.maxHp - 0.75, by + 15, 1.5, 8);
    ctx.restore();
  }
  ctx.globalAlpha = ga;
}

function drawFlyers(){
  for(const f of flyers){
    const t = easeInCubic(f.t);
    const tx = hud.coinX, ty = hud.coinY;
    const mx = (f.sx + tx) / 2, my = Math.min(f.sy, ty) - 60;
    const x = (1 - t) * (1 - t) * f.sx + 2 * (1 - t) * t * mx + t * t * tx;
    const y = (1 - t) * (1 - t) * f.sy + 2 * (1 - t) * t * my + t * t * ty;
    const k = 0.86 * (1 - 0.35 * t);
    coinBand(x, y, false, k); coinIcon(x, y, 8.4 * k, Math.cos(frame * 0.3)); coinBand(x, y, true, k);
  }
}

// drawBanner : voir 13g_bandeaux_jeu.js (titres de chapitre et de salle)

function drawToast(){
  if(toast.t <= 0 || state !== 'play' || finCardK(finaleT) > 0) return;   // v63 : rien par-dessus le carton « À suivre… »
  const el = toast.max - toast.t;
  const inP = clamp(el / 14, 0, 1), outA = clamp(toast.t / 12, 0, 1);
  // messages drop in under the HUD (or under the boss bar) so they never cover XELIAX
  // v64 (passe 2) : en speedrun, sous l'étiquette du chrono et sous le temps intermédiaire (jamais par-dessus)
  const baseY = isSpeedrun() ? 104 : state === 'play' && boss && boss.alive && !boss.fleeing ? 98 : 52;
  const y = baseY - 22 * (1 - easeOutCubic(inP));
  ctx.save();
  ctx.globalAlpha = outA * Math.min(1, inP * 2);
  toastBox(y);
  ctx.restore();
}
// le cartouche d'un message (en jeu et dans les menus) : y = la ligne du texte
function toastBox(y){
  const tw = txtIcW(toast.text, 13, 600) + 40;   // v64 : un toast peut porter une icône dessinée ({i:coin}…)
  cartouche(W / 2 - tw / 2, y - 16, tw, 26, HUD_PLAQUE);   // même cartouche que les bandeaux (13g) et le HUD
  // v64 (passe 2, A2) : à la place du voyant rond, une olive de la ficelle (le fil rouge du jeu)
  const ox = W / 2 - tw / 2 + 14, oy = y - 3;
  ctx.fillStyle = PAL.olive; ctx.beginPath(); ctx.ellipse(ox, oy, 4.6, 3.6, -0.5, 0, TAU); ctx.fill();
  ctx.fillStyle = PAL.oliveClair; ctx.beginPath(); ctx.ellipse(ox - 0.6, oy - 0.4, 3.2, 2.3, -0.5, 0, TAU); ctx.fill();
  ctx.fillStyle = PAL.tomate; ctx.fillRect(ox + 1.2, oy - 1.2, 2, 1.6);   // le petit piment de l'olive farcie
  txtIc(toast.text, W / 2 + 7, y + 1.5, 13, PAL.creme, 600);
}

function keycap(label, x, y){
  if(label[0] === '@') return drawPadCap(label, x, y);   // v63 : un bouton de manette (13e_manette.js)
  ctx.font = `700 11px ${FU}`;
  const w = Math.max(19, ctx.measureText(label).width + 13);
  // v64 (passe 2, A4) : touche crème, texte encre, ombre dure de 2,5 px sous la touche, coins 4 (plus de lilas) ;
  // un filet de la couleur de l'ombre la détache aussi des panneaux clairs (carnet, résultats)
  rr(x, y - 11.5, w, 19, 4); ctx.fillStyle = KEY_OMBRE; ctx.fill();
  rr(x, y - 14, w, 19, 4); ctx.fillStyle = PAL.creme; ctx.fill();
  ctx.strokeStyle = KEY_OMBRE; ctx.lineWidth = 1; ctx.stroke();
  txt(label, x + w / 2, y, 11, PAL.encre, 700);
  return w;
}
const KEY_OMBRE = '#8a7a66';   // ombre dure des touches dessinées (clavier et manette, 13e_manette.js)
const PROMPT_KEY = {'◀':'arrowleft', '▶':'arrowright', '▲':'arrowup', '▼':'arrowdown', 'Espace':' ', 'Échap':'escape'};
// a centred row of keycaps and words, e.g. [Espace] jouer
function promptLine(items, y, color='#ffffff'){
  const kw = it => capW(capKey(it.key));   // v63 : à la manette, ses boutons à la place des touches
  const tw = it => { ctx.font = `500 12.5px ${FU}`; return ctx.measureText(it.text).width; };
  const widths = items.map(it => it.key ? kw(it) : it.gap ? it.gap : tw(it));
  const total = widths.reduce((a, b) => a + b, 0) + (items.length - 1) * 6;
  let x = W / 2 - total / 2;
  items.forEach((it, i) => {
    if(it.key){
      keycap(capKey(it.key), x, y);
      // dans les menus, les touches dessinées sont de vrais boutons : un clic fait comme la touche
      const k = PROMPT_KEY[it.key];
      if(k && state === 'title' && menu.t >= 1 && !menu.splash) hit(x - 3, y - 17, widths[i] + 6, 25, {id:'pk:' + it.key, click:() => menuKey(k)});
    }
    else if(it.text) txt(it.text, x, y, 12.5, color, 500, 'left');
    x += widths[i] + 6;
  });
}

// =====================================================================
//  MENUS
//  A home page with the big title and XELIAX, the chapters laid out like
//  apps on a phone (swipe left and right), settings like a phone's
//  settings app, rolling credits, and a secret bonus folder hidden in the
//  settings. Every menu page lives in the 'title' state.
// =====================================================================
const ALL_MAIN = CHAPTERS.map((c, i) => i).filter(i => !CHAPTERS[i].bonus);
// la saison 2 n'apparaît dans le menu qu'une fois la saison 1 finie (ou si on l'a déjà commencée, ou en mode créateur)
// démo : jamais de saison 2, même avec une sauvegarde du jeu complet (les deux fichiers partagent la même sauvegarde)
const s2Visible = () => !demoOn() && !s1On() && (   // --saison1 : aucune trace de la saison 2 dans les menus (pas de spoil)
  SET.creator || save.bestCh[STORY_END] != null || save.unlocked2 > 1 || ALL_MAIN.some(i => CHAPTERS[i].season === 2 && save.bestCh[i] != null));
const s2Ouverte = () => s2Visible();
const MAIN_CH = [];
function refreshMainCh(){ MAIN_CH.length = 0; for(const i of ALL_MAIN) if(CHAPTERS[i].season !== 2 || s2Visible()) MAIN_CH.push(i); }
refreshMainCh();
const BONUS_CH = CHAPTERS.map((c, i) => i).filter(i => CHAPTERS[i].bonus);
const PAGE_PARENT = {chapters:'home', settings:'home', son:'settings', jeu:'settings', look:'settings', controls:'settings', bonus:'settings', test:'settings'};
const PAGE_DIM = {home:0, settings:0.5, son:0.56, jeu:0.56, look:0.44, controls:0.58, credits:0.62, bonus:0.4, test:0.56};
const PAGE_LAMPE = new Set(['settings', 'son', 'jeu', 'controls', 'bonus', 'test']);
const PAGE_NAME = {home:'Accueil', chapters:'Chapitres', settings:'Paramètres', son:'Son', jeu:'Jeu', look:'Couleur de XELIAX', controls:'Commandes', credits:'Crédits', bonus:'Défi final', test:'Tester (admin)'};
const TAGLINE = ['Un cristal dans l\'herbe', 'Sous terre, un roi gluant', 'Grimpe jusqu\'au Gardien', 'La ficelle est tout en haut',
  'Course contre le chrono', 'On marche au plafond', 'Glisse et saute sur les murs', 'Le dash, enfin', 'Rattrape la pie voleuse'];
const menu = {
  page:'home', from:null, t:1, dir:1,
  sel:{home:0, settings:0, son:0, jeu:0, look:0, controls:0, bonus:0, test:0}, bindWait:null, padWait:null, padWaitT:0, ctrlCol:0,
  scroll:0, drag:null, down:null, hits:[], wheel:0, wheelT:-99, bgFlash:0, nudge:0, shakeT:0,
  introT:0, mx:470, my:200, px:0, py:0, lourd:false,   // px, py : le décor suit la souris en douceur ; lourd : voir drawWorldPage
  pointerT:999, knobs:{}, fx:[],
  bubble:null, bubbleT:80, saidHi:false, fly:null, flyT:420,
  resetT:0, creditsFrom:'home', credY:0, credFast:false, secret:'', taps:0, tapT:0,
};
const homeHero = makeCharAnim(), creditsHero = makeCharAnim();
const creditNpcs = ['farine', 'gaston', 'olivia', 'levain'].map((who, i) => ({who, t:i * 1.7, blink:0}));
const APP = {size:92, step:136, seasonGap:0, y:166};
const appIndex = i => MAIN_CH.indexOf(i);
const appPos = k => k * APP.step + (MAIN_CH[k] >= S2_FIRST ? APP.seasonGap : 0);
const HOME_BTN = [{label:'Jouer', y:172, h:44, i:0}, {label:'Paramètres', y:224, h:32, i:1}, {label:'Crédits', y:263, h:32, i:2}, {label:'Quitter', y:302, h:26, i:4}];   // i : sa place dans menu.sel.home (3 = XELIAX)
const HOME_ORDRE = [0, 1, 2, 4, 3];   // l'ordre des flèches
const HOME_X = 176, HOME_BW = 212, HERO_X = 470, HERO_Y = 292;
const LIST = {x:150, y:80, w:340, rh:34};
const PAGE_FOOT = {
  settings:() => 'L\'aventure spécifique, un jeu de xeliax9',
  son:() => 'Le son démarre dès que tu appuies sur une touche.',
  jeu:() => `Chaque partie commence avec ${START_LIVES} vies.`,
};

function defaultChapter(){
  return save.lastSeason === 2 && s2Ouverte() ? S2_FIRST + Math.min(3, save.unlocked2 - 1) : Math.min(save.unlocked - 1, STORY_END);
}
function nearestApp(s){
  let best = 0, bd = 1e9;
  MAIN_CH.forEach((c, k) => { const d = Math.abs(appPos(k) - s); if(d < bd){ bd = d; best = k; } });
  return best;
}

// ---------------------------------------------------------------- navigation
function goPage(p, dir = 1){
  menu.splash = null;
  if(menu.page === p) return;
  menu.from = menu.page; menu.page = p; menu.t = REDUCED ? 1 : 0; menu.dir = dir;
  menu.drag = null; menu.down = null; menu.hits = []; menu.credFast = false; menu.bindWait = null; menu.padWait = null;
  if(p === 'controls') menu.ctrlCol = PAD.on ? 1 : 0;   // v63 : à la manette, on arrive dans la colonne de ses boutons
  if(p === 'chapters'){
    refreshMainCh();
    if(!MAIN_CH.includes(menuSel)) menuSel = defaultChapter();
    if(chIndex !== menuSel || rIndex !== 0) loadRoom(menuSel, 0);
    menu.scroll = appPos(appIndex(menuSel)) + dir * 150;
  }
  if(p === 'bonus' && !save.bonusFolderSeen){ save.bonusFolderSeen = true; persist(); }
  if(p === 'credits'){ menu.credY = 190; if(dir > 0) menu.creditsFrom = menu.from; menu.taps = 0; menu.secret = ''; }
  if(p === 'look'){ menu.sel.look = Math.max(0, SKINS.indexOf(skinOf())); titleHero.appear = 0; }
  if(p === 'jeu') menu.resetT = 0;
  if(menu.t >= 1) menu.from = null;
  SFX.menu();
}
function goBack(){
  if(menu.pauseKeys){ menu.pauseKeys = false; menu.bindWait = null; menu.padWait = null; SFX.menu(); setState('pause'); pauseGo('reglages', 't'); return; }   // page Commandes ouverte depuis la pause
  const p = menu.page === 'credits' ? menu.creditsFrom : PAGE_PARENT[menu.page];
  if(p) goPage(p, -1);
}

// ---------------------------------------------------------------- home page
function homeFocus(d){ menu.sel.home = HOME_ORDRE[(HOME_ORDRE.indexOf(menu.sel.home) + d + 5) % 5]; SFX.menu(); }
// démo en ligne : ce qui n'est pas dans la démo le dit, sans ouvrir la page
function demoNo(){ showToast('Pas disponible dans la démo', 110); SFX.hurt(); menu.shakeT = 12; }
// v0.10.01 : quitter : la partie est enregistrée, l'écran et la musique s'éteignent peu à peu (2,6 s), puis la page se ferme. Si le
// navigateur refuse qu'une page se ferme elle-même, l'écran reste noir et le dit ; n'importe quelle touche ramène au jeu
const QUITTE_MS = 2600;
function quitteJeu(){
  SFX.menu(); persistNow(); QUITTE = true; menu.quitte = performance.now(); menu.ferme = 0;
  if(ac && AU.master){ const g = AU.master.gain, t = ac.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + QUITTE_MS / 1000); }
  homeHero.hop = 1; setFace(homeHero, 'open', 60);
}
function fermeJeu(){
  menu.ferme = performance.now(); auSync();
  if(document.fullscreenElement && document.exitFullscreen){ try{ const p = document.exitFullscreen(); if(p && p.catch) p.catch(() => {}); }catch(e){} }
  try{ window.close(); }catch(e){}
}
function reviensJeu(){ QUITTE = false; menu.introT = 400; AU.lastM = -1; if(ac && AU.master) AU.master.gain.cancelScheduledValues(ac.currentTime); auSync(); }
function drawAuRevoir(act){
  const ms = performance.now() - menu.quitte, k = clamp(ms / (QUITTE_MS - 300), 0, 1);
  if(k < 1){ drawHero(homeHero, W / 2, 150, 3, {}); heading('À bientôt !', W / 2, 208, 34, PAL.creme); }
  ctx.save(); ctx.globalAlpha = k * k * (3 - 2 * k); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); ctx.restore();   // le noir passe par-dessus tout
  if(ms >= QUITTE_MS && !menu.ferme) fermeJeu();
  if(menu.ferme){   // toujours là un instant après : le navigateur a refusé
    const b = clamp((performance.now() - menu.ferme - 700) / 500, 0, 1);
    if(b > 0){ ctx.save(); ctx.globalAlpha = b; txt('Ta partie est enregistrée. Tu peux fermer cet onglet.', W / 2, 172, 14, PAL.creme, 600); promptLine([{key:'Espace'}, {text:'revenir au jeu'}], 206, PAL.texte2); ctx.restore(); }
  }
  if(act) hit(0, 0, W, H, {id:'revenir', click:reviensJeu});
}
// v0.10.01 : un raccourci du jeu sur le bureau. Une page web ne peut pas y écrire toute seule : Chrome et Edge ouvrent « Enregistrer »
// directement sur le bureau, Firefox le télécharge (il refuse les .url : c'est donc une mini-page qui ouvre le lien)
const LIEN_JEU = 'https://xeliax9.github.io/aventure-specifique/';
function raccourciFait(t){ save.raccourci = true; persist(); showToast(t, 260); SFX.key(); }
async function raccourciBureau(){
  const nom = "L'aventure spécifique.html";
  const page = `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>L'aventure spécifique</title><meta http-equiv="refresh" content="0;url=${LIEN_JEU}"></head><body style="background:#140c22;color:#f3ead6;font:18px sans-serif;text-align:center;padding-top:20vh"><a style="color:#ffd54a" href="${LIEN_JEU}">Jouer à L'aventure spécifique</a></body></html>`;
  const b = new Blob([page], {type:'text/html'});
  if(window.showSaveFilePicker){
    try{
      const f = await window.showSaveFilePicker({suggestedName:nom, startIn:'desktop', types:[{description:'Raccourci du jeu', accept:{'text/html':['.html']}}]});
      const w = await f.createWritable(); await w.write(b); await w.close();
      raccourciFait('Raccourci enregistré. Double-clique dessus pour jouer.'); return;
    }catch(e){ if(e && e.name === 'AbortError') return; }   // annulé par le joueur
  }
  const a = document.createElement('a'), u = URL.createObjectURL(b);
  a.href = u; a.download = nom; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 10000);
  raccourciFait('Raccourci téléchargé : glisse-le de tes téléchargements vers le bureau.');
}
function homeActivate(i){
  if(i === 4){ quitteJeu(); return; }
  if(demoOn() && i > 1){ demoNo(); return; }   // démo : Paramètres s'ouvre (Son, Jeu, Commandes), pas Crédits ni XELIAX
  if(i === 0){ homeHero.hop = 1; goPage('chapters'); }
  else if(i === 1) goPage('settings');
  else if(i === 2) goPage('credits');
  else openPetFromHome();
}
function openPetFromHome(){
  if(fadeDir !== 0) return;
  if(demoOn()){ demoNo(); return; }
  homeHero.hop = 1; homeHero.wobV += 0.8; setFace(homeHero, 'open', 30);
  SFX.bloop(); transition(openPet);
}
const HOME_LINES = ['On y va ? Mes tentacules gigotent.', 'J\'ai une faim… d\'olives.', 'Clique sur moi pour voir !',
  'Coucou xeliax9 !', 'Allez, encore une partie !', 'Tu as fouillé les paramètres ?'];
// phrases qui dévoilent la saison 2 (la pie, les orbes, les murs) : seulement une fois la saison 2 débloquée
const HOME_LINES_S2 = ['Si je croise la pie, je lui dis deux mots.', 'Marcher au plafond, ça chatouille.'];
function homeLine(){
  if(!menu.saidHi){ menu.saidHi = true; return 'Salut ! On joue ?'; }
  if(bonusVisible() && !save.bonusFolderSeen && Math.random() < 0.6) return 'Psst… les paramètres cachent un secret !';
  const pool = PAD.on ? HOME_LINES.filter(l => !l.startsWith('Clique')) : HOME_LINES.slice();
  if(s2Ouverte()) pool.push(...HOME_LINES_S2);
  if(skinOf().id !== 'indigo') pool.push('Tu aimes ma nouvelle couleur ?');
  if(save.s2Done && !demoOn() && !s1On()) pool.push('Ma ficelle est bien rangée. Personne n\'y touche !');
  return pick(pool);
}

// ---------------------------------------------------------------- chapters page (the apps)
function selectApp(i, quiet){
  if(i === menuSel) return;
  menuSel = i; loadRoom(i, 0); menu.bgFlash = 1;
  if(quiet) SFX.tick(); else SFX.menu();
}
function menuMove(d){
  const k = appIndex(menuSel), n = clamp(k + d, 0, MAIN_CH.length - 1);
  if(k < 0){ selectApp(defaultChapter()); return; }
  if(n === k){ menu.nudge = d * 30; SFX.thud(); return; }     // a little bounce at the ends, like a phone
  selectApp(MAIN_CH[n]);
}
function switchSeason(s){
  if(seasonOf(menuSel) === s) return;
  if(s === 2 && !s2Visible()){ menu.nudge = 30; SFX.thud(); return; }   // pas encore de saison 2
  selectApp(s === 2 ? S2_FIRST + Math.min(3, save.unlocked2 - 1) : Math.min(save.unlocked - 1, STORY_END));
}
function lockText(i){
  const c = CHAPTERS[i];
  if(demoOn() && (c.bonus || c.season === 2 || i > 1)) return 'Pas disponible dans la démo';
  if(s1On() && (c.bonus || c.season === 2)) return save.bestCh[STORY_END] != null ? 'La saison 2 arrive bientôt' : 'Bientôt disponible';   // pas un mot de la suite avant la fin
  if(c.bonus) return 'Finis la saison 2 pour débloquer ce bonus';
  return 'Termine le chapitre précédent pour le débloquer';
}
function playChapter(i){
  if(fadeDir !== 0) return;
  if(isUnlocked(i)){ initAudio(); DECOR.lance = true; if(resumeChapter(i)) return; newRun(i); if(i === 0) startOpening(); return; }   // chapitre 1 : la cinématique d'ouverture
  showToast(lockText(i), 110); SFX.hurt(); menu.shakeT = 18;
}

// ---------------------------------------------------------------- settings
function settingsRows(){
  const rows = [
    {kind:'link', id:'son', label:'Son', icon:'sound', tile:'#ff4f7b', to:'son', value:SET.sound || SET.music !== false ? '' : 'coupé'},
    {kind:'link', id:'jeu', label:'Jeu', icon:'game', tile:'#2fbf62', to:'jeu'},
    {kind:'link', id:'look', label:'Couleur de XELIAX', icon:'hero', tile:skinOf().light, to:'look', value:skinOf().name},
    {kind:'link', id:'controls', label:'Commandes', icon:'keys', tile:'#3a8dff', to:'controls'},
    {kind:'link', id:'credits', label:'Crédits', icon:'star', tile:'#ff9f0a', to:'credits', value:'xeliax9'},
  ];
  rows.push({kind:'action', id:'admin', icon:'keys', tile:'#55507a', label:SET.creator ? 'Admin connecté : se déconnecter' : 'Connexion admin', act:() => {
    if(SET.creator){ setSetting('creator', false); showToast('Admin déconnecté', 90); SFX.menu(); } else openAdmin();
  }});
  if(SET.creator) rows.push({kind:'link', id:'test', label:'Tester une salle ou un boss', icon:'game', tile:'#ffb020', to:'test'});
  if(bonusVisible()) rows.push({kind:'link', id:'bonus', label:'Défi final', icon:'secret', tile:'#c9930e', to:'bonus',
    value:(n => `${n} défi${n > 1 ? 's' : ''}`)(BONUS_CH.filter(isUnlocked).length), badge:!save.bonusFolderSeen});
  // démo : seuls Son, Jeu et Commandes s'ouvrent ; le reste dit « Pas disponible dans la démo »
  if(demoOn()) for(const r of rows) if(!['son', 'jeu', 'controls', 'admin'].includes(r.id)){ r.demoOff = true; r.value = 'Démo {i:lock}'; r.badge = false; }
  return rows;
}
// les deux volumes : les mêmes lignes dans Paramètres > Son et dans Pause > Réglages
const VOL_SON = {kind:'slider', id:'vol', label:'Volume du son', min:0, max:10, on:() => SET.sound, get:() => SET.vol, set:v => { setSetting('vol', v); if(!SET.sound) setSetting('sound', true); initAudio(); SFX.coin(); }, fmt:v => `${v * 10} %`};
const VOL_MUS = {kind:'slider', id:'volMus', label:'Volume de la musique', min:0, max:10, on:() => SET.music !== false, get:() => SET.volMus, set:v => { setSetting('volMus', v); if(SET.music === false) setSetting('music', true); initAudio(); }, fmt:v => `${v * 10} %`};
function sonRows(){
  return [
    {kind:'toggle', id:'sound', label:'Effets sonores', get:() => SET.sound, set:v => { setSetting('sound', v); if(v){ initAudio(); SFX.coin(); } }},
    VOL_SON,
    {kind:'toggle', id:'music', label:'Musique', get:() => SET.music !== false, set:v => { setSetting('music', v); initAudio(); }},   // la musique se coupe à part des bruitages
    VOL_MUS,
    {kind:'action', id:'test', label:'Écouter un petit air', act:() => { initAudio(); if(!SET.sound) setSetting('sound', true); SFX.win(); }},
  ];
}
function jeuRows(){
  const rows = [
    {kind:'toggle', id:'timer', label:'Chronomètre à l\'écran', get:() => SET.timer, set:v => setSetting('timer', v)},
    {kind:'toggle', id:'shake', label:'L\'écran tremble', get:() => SET.shake, set:v => { setSetting('shake', v); if(v) addShake(5); }},
    {kind:'toggle', id:'reduced', label:'Animations réduites', get:() => SET.reduced, set:v => setSetting('reduced', v)},
    {kind:'toggle', id:'fps', label:'Afficher les images par seconde', get:() => !!SET.fps, set:v => setSetting('fps', v)},
    // v0.10.01 (petits PC) : Auto = la qualité s'adapte au PC ; Haute = jamais baissée ; Économie = effets légers toujours (14)
    {kind:'choice', id:'quality', label:'Qualité', options:QUAL_MODES, get:qualMode, set:v => { setSetting('quality', v); qualityStart(); }, fmt:v => ({auto:'Auto', haute:'Haute', eco:'Économie'})[v]},
    {kind:'toggle', id:'cap60', label:'Limiter à 60 images/s (si ça rame)', get:() => !!SET.cap60, set:v => setSetting('cap60', v)},
    {kind:'toggle', id:'autoJump', label:'Garder le saut appuyé : saute en boucle', get:() => !!SET.autoJump, set:v => setSetting('autoJump', v)},
  ];
  // v62 : plus d'interrupteur « mode créateur » ici : il ne s'ouvre que par « Connexion admin » (Paramètres)
  rows.push({kind:'action', id:'reset', danger:true, label:menu.resetT > 0 ? 'Sûr ? Appuie encore pour tout effacer' : 'Effacer la progression', act:resetProgress});
  return rows;
}
function pageRows(p){ return p === 'settings' ? settingsRows() : p === 'son' ? sonRows() : p === 'jeu' ? jeuRows() : p === 'test' ? testRows() : []; }
function rowActivate(r){
  if(!r) return;
  if(r.demoOff){ demoNo(); return; }
  if(r.kind === 'link') goPage(r.to, 1);
  else if(r.kind === 'toggle'){ r.set(!r.get()); SFX.menu(); }
  else if(r.kind === 'choice') rowAdjust(r, 1);
  else if(r.kind === 'action') r.act();
}
function rowAdjust(r, d){
  if(!r) return;
  if(r.demoOff){ if(d > 0) demoNo(); return; }
  if(r.kind === 'toggle'){ const v = d > 0; if(r.get() !== v){ r.set(v); SFX.menu(); } }
  else if(r.kind === 'slider'){ const v = clamp(r.get() + d, r.min, r.max); if(v !== r.get()) r.set(v); }
  else if(r.kind === 'choice'){ const o = r.options, j = o.indexOf(r.get()); r.set(o[((j < 0 ? 0 : j) + d + o.length) % o.length]); SFX.menu(); }
  else if(r.kind === 'link' && d > 0) goPage(r.to, 1);
}
const sliderX = () => [LIST.x + LIST.w - 172, LIST.x + LIST.w - 64];
function sliderSet(r, px){
  const [a, b] = sliderX();
  if(px < a - 14 || px > b + 14) return false;
  const v = Math.round(clamp((px - a) / (b - a), 0, 1) * r.max);
  if(v !== r.get()) r.set(v);
  return true;
}
function rowClick(r, px){
  if(r.kind === 'slider'){ sliderSet(r, px); return; }
  rowActivate(r);
}
function resetProgress(){
  if(menu.resetT <= 0){ menu.resetT = 220; SFX.warn(); return; }
  menu.resetT = 0;
  const keep = save.settings;
  for(const k of Object.keys(save)) delete save[k];
  Object.assign(save, freshSave());
  save.settings = keep;
  if(isV1(VERSION)) save.resetV1 = true;   // sinon la remise à zéro de la 1.0.0 effacerait encore tout au lancement suivant
  persist(); applySettings();
  menuSel = defaultChapter(); loadRoom(menuSel, 0);
  showToast('Progression effacée : on repart de zéro.', 130);
  SFX.crumble(); addShake(6);
}
// v0.10 : à la manette, le bouton à presser au lieu de « clique » ; pas assez de pièces = combien il en manque
const skinHow = () => PAD.on ? `Appuie sur ${padName('a')}` : 'Clique ou appuie sur Espace';
const skinHint = s => s.price ? (save.bank >= s.price ? `${skinHow()} pour l'acheter` : `Encore ${nb(s.price - save.bank, 'pièce')} à ramasser (tu en as ${save.bank})`) : s.gems ? (gemCount() >= s.gems ? `${skinHow()} pour la débloquer` : `Trouve ${s.gems} gemmes pour la débloquer (tu en as ${gemCount()})`) : s.id === 'or' ? 'Finis la saison 1 : elle t\'attend au retour au menu' : bonusVisible() ? 'Ficelle dorée (bonus « Les Étoiles ») : elle débloque le Cristal' : s1On() && save.bestCh[STORY_END] == null ? 'Un défi secret la débloque…' : 'Finis la saison 2 : un défi secret la débloque…';
function buySkin(s){
  if(s.gems && !skinOpen(s) && gemCount() >= s.gems){   // v62 : assez de gemmes = on la débloque d'un clic (gemmes gardées)
    save.owned = save.owned || {}; save.owned[s.id] = true; persist();
    setSetting('skin', s.id); voixDit('couleur'); titleHero.hop = 1; titleHero.wobV += 0.6;
    showToast(`${s.name} débloquée grâce à tes gemmes.`, 130); SFX.key(); confetti(196, 200, 30);
    return true;
  }
  if(!s.price || skinOpen(s)) return false;
  if(save.bank < s.price){ showToast(`Il te faut ${s.price} pièces (tu en as ${save.bank}). Ramasse-en dans les niveaux.`, 130); SFX.hurt(); return true; }
  save.bank -= s.price; save.owned = save.owned || {}; save.owned[s.id] = true; persist();
  setSetting('skin', s.id); voixDit('couleur'); titleHero.hop = 1; titleHero.wobV += 0.6;
  showToast(`${s.name} achetée. XELIAX adore sa nouvelle couleur.`, 130); SFX.key(); confetti(196, 200, 30);
  return true;
}
// v0.10 : ▲ / ▼ changent de rangée dans la grille de 5 couleurs (même colonne ; en haut, on repart d'en bas, et inversement)
function lookPick(d, row){
  const n = SKINS.length;
  if(row){
    const c = menu.sel.look % 5, rows = Math.ceil(n / 5);
    let r = Math.floor(menu.sel.look / 5);
    do { r = (r + d + rows) % rows; } while(r * 5 + c >= n);
    menu.sel.look = r * 5 + c;
  } else menu.sel.look = (menu.sel.look + d + n) % n;
  const s = SKINS[menu.sel.look];
  if(skinOpen(s) && s.id !== skinOf().id){ setSetting('skin', s.id); voixDit('couleur'); titleHero.hop = 1; titleHero.wobV += 0.5; }
  SFX.menu();
}
function lookClick(j){
  menu.sel.look = j;
  const s = SKINS[j];
  if(skinOpen(s)){ if(s.id !== skinOf().id){ setSetting('skin', s.id); voixDit('couleur'); titleHero.hop = 1; titleHero.wobV += 0.5; } SFX.coin(); }
  else if(!buySkin(s)){ showToast(skinHint(s), 110); SFX.hurt(); }
}

// ---------------------------------------------------------------- credits (and the creator's secret)
const CREDITS = [
  {k:'logo', h:96}, {k:'small', t:'Créé par', h:22}, {k:'name', h:70},
  {k:'role', r:'Idée, héros et histoire', w:'xeliax9', h:52}, {k:'role', r:'Chef testeur', w:'xeliax9', h:70},
  {k:'hero', h:132}, {k:'friends', h:128},
  {k:'villains', h:164}, {k:'villains2', h:132},
  {k:'magpie', h:116}, {k:'treasure', h:96}, {k:'end', h:130},
];
const CRED_TOTAL = CREDITS.reduce((a, c) => a + c.h, 0);
const credMax = () => CRED_TOTAL - CREDITS[CREDITS.length - 1].h / 2 + 18 + H / 2;
function creatorSecret(){
  menu.taps = 0; menu.secret = '';
  if(SET.creatorFound){ showToast('Secret déjà trouvé : merci d\'avoir lu les crédits.', 120); SFX.menu(); return; }
  SET.creatorFound = true; persist();
  showToast('Secret trouvé : merci d\'avoir lu les crédits.', 170);
  SFX.power(); menuFx(W / 2, H / 2, 46);
}
function creditsTap(x, y){
  menu.taps++; menu.tapT = 100;
  tone(660 + menu.taps * 130, 0.07, 'triangle', 0.04);
  menuFx(x, y, 6);
  if(menu.taps >= 5) creatorSecret();
}
function creditsType(k){ menu.secret = (menu.secret + k).slice(-7); if(menu.secret === 'xeliax9') creatorSecret(); }

// ---------------------------------------------------------------- little sparkles drawn over the menus
function menuFx(x, y, n){
  const cols = ['#ffd54a', '#2ee6ff', '#ff6fa5', '#8cff7a', '#ff8a3d', '#b48cff'];
  for(let i = 0; i < n; i++){
    const a = Math.random() * TAU, s = 1 + Math.random() * 3.5;
    menu.fx.push({x, y, vx:Math.cos(a) * s, vy:Math.sin(a) * s - 1.5, g:0.08, life:50 + Math.random() * 30, max:80, col:cols[i % cols.length], rot:Math.random() * TAU, vr:(Math.random() - 0.5) * 0.4, star:i % 3 === 0});
  }
}
function drawMenuFx(){
  for(const f of menu.fx){
    ctx.save(); ctx.globalAlpha = clamp(f.life / 25, 0, 1); ctx.fillStyle = f.col;
    if(f.star) star(f.x, f.y, 4, f.rot);
    else { ctx.translate(f.x, f.y); ctx.rotate(f.rot); ctx.fillRect(-2, -3, 4, 6); }
    ctx.restore();
  }
}

// ---------------------------------------------------------------- update
function updateMenu(){
  if(menu.t < 1){ menu.t = Math.min(1, menu.t + 1 / 16); if(menu.t >= 1) menu.from = null; }
  if(!(menu.splash && !menu.splash.open)) menu.introT += REDUCED ? 1 : 0.42;   // the home intro lasts about 3 s
  menu.pointerT++;
  { const tx = clamp((menu.mx - W / 2) / W, -0.5, 0.5), ty = clamp((menu.my - H / 2) / H, -0.5, 0.5), dx = tx - menu.px, dy = ty - menu.py;
    menu.px = Math.abs(dx) < 0.002 ? tx : menu.px + dx * 0.18; menu.py = Math.abs(dy) < 0.002 ? ty : menu.py + dy * 0.18; }
  if(menu.splash && ++menu.splash.t >= (REDUCED ? TITLE_FADE : TITLE_OPEN)) menu.splash = null;
  if(!menu.splash && INTRO.snap) introFree();   // l'image de l'écran titre ne sert plus
  if(menu.bgFlash > 0) menu.bgFlash = Math.max(0, menu.bgFlash - 0.05);
  if(menu.shakeT > 0) menu.shakeT--;
  if(menu.resetT > 0) menu.resetT--;
  if(menu.tapT > 0 && --menu.tapT === 0) menu.taps = 0;
  menu.nudge *= 0.8;
  const p = menu.page;
  // the apps glide to the selected chapter (unless a finger is dragging them)
  if(!(menu.drag && menu.drag.moved && !menu.drag.credits) && appIndex(menuSel) >= 0){
    const target = appPos(appIndex(menuSel)) + menu.nudge;
    menu.scroll += (target - menu.scroll) * (REDUCED ? 0.5 : 0.17);
  }
  // behind the apps: a slow drift over the selected chapter's first room
  if((p === 'chapters' || menu.from === 'chapters') && room){
    const span = Math.max(0, room.w - W);
    const tx = span * (0.5 - 0.5 * Math.cos(frame * 0.0025));
    const ty = clamp(room.start.y - H * 0.6, 0, room.h - H);
    camX += (tx - camX) * 0.05; camY += (ty - camY) * 0.05;
    updateDecor(); animNpcs();
  }
  if(p === 'credits' && !(menu.drag && menu.drag.credits && menu.drag.moved))
    menu.credY = Math.min(credMax(), menu.credY + (menu.credFast ? 3.4 : 0.62));
  for(const r of pageRows(p)) if(r.kind === 'toggle'){ const v = r.get() ? 1 : 0, k = menu.knobs[r.id]; menu.knobs[r.id] = k === undefined ? v : k + (v - k) * 0.3; }
  // XELIAX follows the pointer with his eyes, or looks at the focused button
  if(menu.introT >= 16 && !menu.heroIn){ menu.heroIn = true; homeHero.appear = 0; }
  const ex = HERO_X, ey = HERO_Y - 128;
  let lx, ly;
  if(menu.pointerT < 240){ lx = menu.mx - ex; ly = menu.my - ey; }
  else if(menu.sel.home !== 3){ lx = HOME_X - ex; ly = HOME_BTN.find(b => b.i === menu.sel.home).y + 20 - ey; }
  let look;
  if(lx !== undefined){ const len = Math.hypot(lx, ly) || 1, m = Math.min(1, len / 80) * 0.95; look = {x:lx / len * m, y:ly / len * m}; }
  stepCharAnim(homeHero, {vx:0, vy:0, onGround:true, facing:1, look, wave:menu.sel.home === 3 || (frame % 520) < 100});
  if(menu.splash) stepCharAnim(creditsHero, {vx:0, vy:0, onGround:true, facing:1, wave:!menu.splash.open});
  if(p === 'look' || menu.from === 'look') stepCharAnim(titleHero, {vx:0, vy:0, onGround:true, facing:1, wave:(frame % 320) < 80});
  if(p === 'credits' || menu.from === 'credits'){
    stepCharAnim(creditsHero, {vx:0, vy:0, onGround:true, facing:1, wave:true});
    for(const n of creditNpcs){ n.t += 0.05; if(n.blink > 0) n.blink--; else if(Math.random() < 0.006) n.blink = 7; }
  }
  // what XELIAX says on the home page
  if(menu.bubble){ if(--menu.bubble.t <= 0) menu.bubble = null; }
  else if(p === 'home' && --menu.bubbleT <= 0){ const l = homeLine(), t = frTypo(l); menu.bubble = {text:t, t:230, max:230, s2:HOME_LINES_S2.includes(l) || l.startsWith('Ma ficelle')}; menu.bubbleT = 520 + Math.random() * 380; }
  // admin déconnecté ou mode créateur coupé (démo) : ce qui dévoile la saison 2 disparaît aussitôt, même en plein vol
  if(!s2Visible()) menu.fly = null;
  if(!s2Ouverte() && menu.bubble && menu.bubble.s2) menu.bubble = null;
  // now and then the magpie crosses the sky
  if(menu.fly){ menu.fly.x += menu.fly.vx; menu.fly.t++; if(menu.fly.x < -100) menu.fly = null; }
  // la pie ne traverse le ciel de l'accueil qu'une fois la saison 2 débloquée (sinon : spoiler)
  else if(--menu.flyT <= 0){ if(s2Visible()) menu.fly = {x:W + 70, y:44 + Math.random() * 46, vx:-1.6 - Math.random() * 0.6, t:0}; menu.flyT = 1100 + Math.random() * 900; }
  for(const f of menu.fx){ f.x += f.vx; f.y += f.vy; f.vy += f.g; f.vx *= 0.98; f.rot += f.vr; f.life--; }
  menu.fx = menu.fx.filter(f => f.life > 0);
  updateOr();       // la couleur Or, récompense de la saison 1 (13j)
  updateReveal();   // v55 : la révélation de la saison 2 (13d_revele_saison2.js)
  updateMenuAnims();   // v63 : animations des menus (13e_animations_menus.js)
}

// ---------------------------------------------------------------- input
function menuKey(k, rep = false){
  if(fadeDir !== 0) return;
  if(QUITTE){ if(!rep) reviensJeu(); return; }   // écran « À bientôt ! »
  if(menu.splash) return;   // l'écran titre est en train de s'ouvrir (0,7 s)
  if(menu.or){ if(!rep) orPress(!(k === 'escape' || k === 'q' || k === 'backspace' || k === 'p')); return; }
  if(menu.reveal){ if(!rep) revealPress(); return; }   // révélation de la saison 2 : toute touche la passe (après 1,5 s)
  const up = k === 'w' || k === 'arrowup', down = k === 's' || k === 'arrowdown';
  const left = k === 'a' || k === 'arrowleft', right = k === 'd' || k === 'arrowright';
  const ok = k === ' ' || k === 'enter', back = k === 'escape' || k === 'q' || k === 'backspace' || k === 'p';
  const p = menu.page;
  if(p === 'credits' && !rep && /^[a-z0-9]$/.test(k)) creditsType(k);
  if(back){ if(!rep) goBack(); return; }
  if(p === 'home'){
    if(up || left) homeFocus(-1); else if(down || right) homeFocus(1);
    else if(ok && !rep) homeActivate(menu.sel.home);
    return;
  }
  if(p === 'chapters'){
    if(rep) return;
    if(left) menuMove(-1); else if(right) menuMove(1);
    else if(ok || up) playChapter(menuSel);
    else if(down || k === 'e') switchSeason(seasonOf(menuSel) === 1 ? 2 : 1);
    return;
  }
  if(p === 'bonus'){
    if(rep) return;
    if(left || right){ const n = clamp(menu.sel.bonus + (left ? -1 : 1), 0, BONUS_CH.length - 1); if(n !== menu.sel.bonus){ menu.sel.bonus = n; SFX.menu(); } }
    else if(ok || up) playChapter(BONUS_CH[menu.sel.bonus]);
    return;
  }
  if(p === 'credits'){ if(ok || up) menu.credFast = true; return; }
  if(p === 'look' && k === 'v' && !rep){ voixBascule(); return; }
  if(p === 'look'){ if(left || right) lookPick(left ? -1 : 1); else if(up || down) lookPick(up ? -1 : 1, true); else if(ok && !rep){ const s = SKINS[menu.sel.look]; if(s && !skinOpen(s)) lookClick(menu.sel.look); else goBack(); } return; }   // v0.10 : couleur fermée = achat ou explication (avant, on quittait la page)
  if(p === 'controls'){
    const n = keyRows().length + 1, s = clamp(menu.sel.controls || 0, 0, n - 1);
    if(up){ menu.sel.controls = (s - 1 + n) % n; SFX.menu(); }
    else if(down){ menu.sel.controls = (s + 1) % n; SFX.menu(); }
    else if((left || right) && !rep){ menu.ctrlCol = menu.ctrlCol ? 0 : 1; SFX.menu(); }   // v63 : colonne Clavier / Manette
    else if(ok && !rep) controlsActivate(s);
    return;
  }
  const rows = pageRows(p), n = rows.length;
  if(!n) return;
  const s = clamp(menu.sel[p] || 0, 0, n - 1);
  if(up){ menu.sel[p] = (s - 1 + n) % n; SFX.menu(); }
  else if(down){ menu.sel[p] = (s + 1) % n; SFX.menu(); }
  else if(left || right) rowAdjust(rows[s], left ? -1 : 1);
  else if(ok && !rep) rowActivate(rows[s]);
}
function menuWheel(d){
  if(fadeDir !== 0 || menu.t < 1 || menu.reveal || menu.or) return;
  if(menu.page === 'credits'){ menu.credY = clamp(menu.credY + d * 0.5, -60, credMax()); return; }
  menu.wheel += d;
  if(Math.abs(menu.wheel) < 30 || frame - menu.wheelT < 7) return;
  const s = Math.sign(menu.wheel); menu.wheel = 0; menu.wheelT = frame;
  if(menu.page === 'chapters') menuMove(s);
  else if(menu.page === 'bonus' || menu.page === 'look') menuKey(s > 0 ? 'arrowright' : 'arrowleft');
  else if(menu.page === 'settings' || menu.page === 'son' || menu.page === 'jeu' || menu.page === 'test') menuKey(s > 0 ? 'arrowdown' : 'arrowup');
}
function hit(x, y, w, h, o){ menu.hits.push({x, y, w, h, ...o}); }
function hitAt(x, y){
  for(let i = menu.hits.length - 1; i >= 0; i--){ const h = menu.hits[i]; if(x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h; }
  return null;
}
const inCarousel = y => menu.page === 'chapters' && y > 96 && y < 254;
function menuPointerDown(x, y){
  menu.mx = x; menu.my = y; menu.pointerT = 0;
  if(menu.splash) return;
  if(menu.or){ orPointer(x, y); return; }
  if(menu.reveal){ revealPress(); return; }
  if(fadeDir !== 0 || menu.t < 1) return;
  const h = hitAt(x, y);
  menu.down = {x, y, id:h ? h.id : null, moved:false, sliding:false};
  if(inCarousel(y)) menu.drag = {x0:x, s0:menu.scroll, lx:x, v:0, moved:false};
  else if(menu.page === 'credits' && !(h && h.id === 'back')) menu.drag = {credits:true, y0:y, c0:menu.credY, moved:false};
  if(h && h.drag && h.drag(x, y)) menu.down.sliding = true;
}
function menuPointerMove(x, y, pressed){
  menu.mx = x; menu.my = y; menu.pointerT = 0;
  const d = menu.drag;
  if(d && pressed){
    if(d.credits){ if(Math.abs(y - d.y0) > 6) d.moved = true; if(d.moved) menu.credY = clamp(d.c0 - (y - d.y0), -60, credMax()); }
    else {
      if(Math.abs(x - d.x0) > 6) d.moved = true;
      if(d.moved){
        menu.scroll = d.s0 - (x - d.x0); d.v = d.v * 0.6 + (x - d.lx) * 0.4; d.lx = x;
        const k = nearestApp(menu.scroll);
        if(MAIN_CH[k] !== menuSel) selectApp(MAIN_CH[k], true);
      }
    }
  }
  if(menu.down){
    if(Math.hypot(x - menu.down.x, y - menu.down.y) > 8) menu.down.moved = true;
    if(menu.down.sliding && pressed){ const h = menu.hits.find(q => q.id === menu.down.id); if(h && h.drag) h.drag(x, y); }
  }
  const h = menu.t >= 1 && fadeDir === 0 ? hitAt(x, y) : null;
  if(h && h.hover && !(d && d.moved)) h.hover();
  canvas.style.cursor = d && d.moved ? 'grabbing' : h && h.click ? 'pointer' : inCarousel(y) ? 'grab' : '';
}
function menuPointerUp(x, y){
  const d = menu.drag, dn = menu.down;
  menu.drag = null; menu.down = null;
  if(d && d.moved){
    if(!d.credits) selectApp(MAIN_CH[nearestApp(menu.scroll - d.v * 7)], true);
    return;
  }
  if(!dn || dn.moved || dn.sliding) return;
  const h = hitAt(x, y);
  if(h && h.id === dn.id && h.click) h.click(x, y);
}

// ---------------------------------------------------------------- shared drawing bits
function navHeader(title, back, act){
  if(back){
    ctx.font = `600 13.5px ${FU}`;
    const bw = ctx.measureText(back).width + 30, bx = 14, by = 26;
    const hov = act && menu.pointerT < 600 && menu.mx >= bx - 6 && menu.mx <= bx + bw + 6 && menu.my >= by - 6 && menu.my <= by + 30;
    // v63 (menus) : bouton Retour crème (plus le bleu « lien » des téléphones), ombre dure ; le survol l'éclaire
    hardShadow(bx, by, bw, 24, 8, 2.5);
    rr(bx, by, bw, 24, 8); ctx.fillStyle = hov ? PAL.prune2 : PAL.prune; ctx.fill();
    arete(bx, by, bw, 24, 8, 'rgba(243,234,214,0.22)', 'rgba(11,7,22,0.35)');
    ctx.strokeStyle = PAL.creme; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(bx + 15, by + 7); ctx.lineTo(bx + 10, by + 12); ctx.lineTo(bx + 15, by + 17); ctx.stroke();
    txt(back, bx + 21, by + 16.5, 13.5, PAL.creme, 600, 'left');
    if(act) hit(bx - 6, by - 6, bw + 12, 36, {id:'back', click:goBack});
  }
  const tk = menuTitleK();   // un message est à sa place : le titre s'efface
  if(title && tk > 0){ ctx.save(); ctx.globalAlpha *= tk; heading(title, W / 2, 52, 24, PAL.creme); ctx.restore(); }
}
function chevronRight(x, y, col = PAL.boisTexte){
  // v63 (menus) : une petite flèche pleine (comme sur les panneaux du jeu), plus le chevron fin des réglages de téléphone
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x - 3, y - 5); ctx.lineTo(x + 3, y); ctx.lineTo(x - 3, y + 5); ctx.closePath(); ctx.fill();
}
function padlock(x, y, s, col = '#ffffff'){
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.strokeStyle = col; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-6, -2); ctx.lineTo(-6, -6); ctx.arc(0, -6, 6, Math.PI, 0); ctx.lineTo(6, -2); ctx.stroke();
  rr(-10, -3, 20, 16, 4); ctx.fillStyle = col; ctx.fill();
  ctx.fillStyle = 'rgba(20,12,44,0.75)'; ctx.beginPath(); ctx.arc(0, 3.5, 2.4, 0, TAU); ctx.fill(); ctx.fillRect(-1, 4, 2, 5);
  ctx.restore();
}
// v63 (menus) : pictogrammes des Paramètres, d'une seule couleur (celle du texte), sans tuile colorée ni reflet :
// plus les icônes d'appli d'un téléphone. Seul XELIAX garde ses couleurs (c'est lui, pas un pictogramme).
function menuGlyph(kind, cx, cy, col, s = 1){
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
  ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineWidth = 1.8; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if(kind === 'sound'){
    ctx.beginPath(); ctx.moveTo(-7, -2.5); ctx.lineTo(-4, -2.5); ctx.lineTo(0, -6.5); ctx.lineTo(0, 6.5); ctx.lineTo(-4, 2.5); ctx.lineTo(-7, 2.5); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(1, 0, 3.6, -0.8, 0.8); ctx.stroke(); ctx.beginPath(); ctx.arc(1, 0, 6.6, -0.8, 0.8); ctx.stroke();
  } else if(kind === 'game'){   // la manette, en trait
    rr(-8.5, -4.5, 17, 10, 5); ctx.stroke();
    ctx.fillRect(-6, -0.4, 5, 1.8); ctx.fillRect(-4.4, -2, 1.8, 5);
    ctx.beginPath(); ctx.arc(3.2, -0.8, 1.3, 0, TAU); ctx.arc(5.6, 1.6, 1.3, 0, TAU); ctx.fill();
  } else if(kind === 'hero'){   // XELIAX en petit, à sa couleur
    const sk = skinOf();
    ctx.fillStyle = sk.body; ctx.beginPath(); ctx.ellipse(0, 2, 8, 5.5, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = sk.deep; ctx.lineWidth = 1.2; ctx.stroke();
    for(const [ex, ey, r] of [[-2.6, -3.4, 2.6], [2.8, -1.8, 2.2]]){ ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(ex, ey, r, 0, TAU); ctx.fill(); ctx.fillStyle = '#14033f'; ctx.beginPath(); ctx.arc(ex + 0.7, ey + 0.4, r * 0.45, 0, TAU); ctx.fill(); }
  } else if(kind === 'keys'){
    ctx.lineWidth = 1.5; rr(-8.5, -5, 17, 10, 2); ctx.stroke();
    for(let r = 0; r < 2; r++) for(let c = 0; c < 4; c++) ctx.fillRect(-6.2 + c * 3.6, -2.8 + r * 3, 1.8, 1.8);
    ctx.fillRect(-4, 2.6, 8, 1.4);
  } else if(kind === 'star'){
    ctx.beginPath(); for(let k = 0; k < 10; k++){ const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 3.2 : 7.6; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill();
  } else if(kind === 'key'){   // une clé (connexion admin)
    ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(-4, 0, 3.6, 0, TAU); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-0.4, 0); ctx.lineTo(8, 0); ctx.moveTo(5, 0); ctx.lineTo(5, 3); ctx.moveTo(7.5, 0); ctx.lineTo(7.5, 2.4); ctx.stroke();
  } else if(kind === 'flag'){   // un drapeau (tester une salle)
    ctx.beginPath(); ctx.moveTo(-5, 7); ctx.lineTo(-5, -7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-4, -7); ctx.lineTo(6, -4.5); ctx.lineTo(-4, -1.5); ctx.closePath(); ctx.fill();
  } else if(kind === 'secret'){   // l'éclat du bonus secret, doré
    ctx.fillStyle = PAL.mie; star4(0, 0, 8.5);
    ctx.beginPath(); ctx.arc(6, -6, 1.2, 0, TAU); ctx.arc(-6, 5, 1, 0, TAU); ctx.fill();
  }
  ctx.restore();
}
// v63 (menus) : interrupteur aux couleurs du jeu : fente en bois sombre (NON) ou mie dorée (OUI), curseur crème carré,
// ombre dure ; k = position animée (0 → 1)
function toggleSwitch(x, y, k){
  const w = 44, h = 20;
  rr(x, y, w, h, 5); ctx.fillStyle = PAL.fente; ctx.fill();
  ctx.fillStyle = 'rgba(255,214,160,0.2)'; ctx.fillRect(x + 4, y + h + 0.6, w - 8, 1);   // la fente est creusée dans le bois : son bord du bas prend la lumière
  if(k > 0.01){ ctx.save(); ctx.globalAlpha *= k; rr(x, y, w, h, 5); ctx.fillStyle = PAL.mie; ctx.fill(); ctx.fillStyle = PAL.croute; ctx.fillRect(x + 3, y + h - 2.5, w - 6, 2.5); ctx.restore(); }
  rr(x, y, w, h, 5); ctx.strokeStyle = PAL.boisFonce; ctx.lineWidth = 1.5; ctx.stroke();
  const on = k >= 0.5;
  txt(on ? 'OUI' : 'NON', on ? x + 13 : x + w - 13, y + 13.5, 8.5, on ? PAL.encre : PAL.boisTexte, 700);
  const kx = x + 2 + k * (w - 20);
  rr(kx, y + 3, 16, 16, 3); ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fill();
  rr(kx, y + 1.5, 16, 15, 3); ctx.fillStyle = PAL.creme; ctx.fill(); ctx.fillStyle = '#cdbf9f'; ctx.fillRect(kx + 1.5, y + 13.8, 13, 2);
  ctx.fillStyle = 'rgba(42,26,6,0.25)'; ctx.fillRect(kx + 5, y + 6, 1.2, 6); ctx.fillRect(kx + 9.8, y + 6, 1.2, 6);   // deux rainures
}
// v0.10 (passe 3, F2) : un message des menus prend la place du titre de la page (le titre s'efface pendant ce temps,
// menuTitleK) : avant, il descendait par-dessus et le cachait à moitié. Même cartouche que les messages en jeu.
const menuTitleK = () => toast.t <= 0 ? 1 : 1 - Math.min(clamp((toast.max - toast.t) / 6, 0, 1), clamp(toast.t / 12, 0, 1));
function drawMenuToast(){
  if(toast.t <= 0) return;
  const el = toast.max - toast.t, inP = REDUCED ? 1 : easeOutBack(clamp(el / 16, 0, 1)), outA = clamp(toast.t / 12, 0, 1);
  const y = menu.page === 'home' ? 24 : menu.page === 'chapters' ? 34 : 41;   // à la hauteur du titre de la page
  ctx.save(); ctx.globalAlpha = outA * clamp(el / 6, 0, 1);
  toastBox(y - 14 * (1 - inP));
  ctx.restore();
}

// ---------------------------------------------------------------- app icons
// l'image de chaque chapitre (appArt) : 13i_vignettes.js
function drawAppIcon(i, cx, cy, size, o = {}){
  // v63 (menus) : une vignette à coins de 8 px, ombre dure ; choisie = bord jaune net (plus de halo ni de reflet vitré)
  const locked = !isUnlocked(i), r = 8, x = cx - size / 2, y = cy - size / 2;
  ctx.save();
  if(o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
  hardShadow(x, y, size, size, r, 5);
  ctx.save(); rr(x, y, size, size, r); ctx.clip();
  ctx.translate(x, y); ctx.scale(size / 100, size / 100);
  appArt(i);
  if(locked){ ctx.fillStyle = 'rgba(12,8,30,0.66)'; ctx.fillRect(0, 0, 100, 100); padlock(50, 48, 1.5, 'rgba(255,255,255,0.92)'); }
  ctx.restore();
  rr(x, y, size, size, r);
  ctx.strokeStyle = o.sel ? PAL.jaune : PAL.boisFonce; ctx.lineWidth = o.sel ? 3 : 1.5; ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------- home page drawing
// v0.10.01 (fluidité) : l'île est en deux images gardées (la roche, puis l'herbe et ses fleurs) ; seules les lianes
// qui se balancent sont redessinées
function homeIsland(cx, top){
  cachedSkin('ileRoche', '', cx - 110, top, 220, 94, 2, () => homeIslandRock(cx, top), true);
  homeIslandVines(cx, top);
  cachedSkin('ileHerbe', '', cx - 114, top - 18, 228, 28, 2, () => homeIslandGrass(cx, top), true);
}
// le soleil est derrière l'île : la roche est à contre-jour (prune), ses bords prennent un liseré chaud
function homeIslandRock(cx, top){
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(cx - 108, top + 2);
    ctx.quadraticCurveTo(cx - 86, top + 30, cx - 56, top + 42);
    ctx.quadraticCurveTo(cx - 34, top + 82, cx - 8, top + 74);
    ctx.quadraticCurveTo(cx + 6, top + 104, cx + 24, top + 70);
    ctx.quadraticCurveTo(cx + 66, top + 54, cx + 108, top + 2);
    ctx.closePath();
  };
  const g = ctx.createLinearGradient(0, top, 0, top + 90);
  g.addColorStop(0, '#7a4a92'); g.addColorStop(0.4, '#512c74'); g.addColorStop(1, '#241040');
  path(); ctx.fillStyle = g; ctx.fill();
  ctx.save(); path(); ctx.clip();
  // les pans de la roche : clairs vers le bord, sombres au milieu
  const pan = (col, ...q) => { ctx.fillStyle = col; ctx.beginPath(); for(let k = 0; k < q.length; k += 2) ctx.lineTo(cx + q[k], top + q[k + 1]); ctx.closePath(); ctx.fill(); };
  pan('rgba(255,190,150,0.16)', -108, 0, -74, 0, -50, 26, -62, 46, -92, 30);
  pan('rgba(20,6,40,0.28)', -74, 0, -30, 0, -34, 34, -50, 26);
  pan('rgba(255,190,150,0.10)', -50, 26, -34, 34, -26, 72, -52, 56);
  pan('rgba(20,6,40,0.24)', -34, 34, 4, 20, 10, 60, -10, 78, -26, 72);
  pan('rgba(255,190,150,0.12)', 4, 20, 40, 14, 34, 48, 10, 60);
  pan('rgba(20,6,40,0.22)', 10, 60, 34, 48, 26, 76, 6, 100, -4, 78);
  pan('rgba(255,190,150,0.18)', 40, 14, 74, 0, 108, 0, 74, 40, 34, 48);
  // l'ombre que l'herbe jette sur la roche
  const o = ctx.createLinearGradient(0, top + 4, 0, top + 20); o.addColorStop(0, 'rgba(24,8,48,0.6)'); o.addColorStop(1, 'rgba(24,8,48,0)'); ctx.fillStyle = o; ctx.fillRect(cx - 112, top, 224, 20);
  path(); ctx.strokeStyle = 'rgba(255,186,132,0.75)'; ctx.lineWidth = 2.6; ctx.stroke();
  ctx.restore();
}
function homeIslandVines(cx, top){
  ctx.strokeStyle = '#3f8a3a'; ctx.lineWidth = 2; ctx.lineCap = 'round';
  for(const [dx, len] of [[-92, 26], [-64, 40], [58, 34], [86, 22]]){
    const sw = REDUCED ? 0 : Math.sin(frame * 0.03 + dx) * 2.5;
    ctx.beginPath(); ctx.moveTo(cx + dx, top + 6); ctx.quadraticCurveTo(cx + dx + sw, top + 6 + len * 0.6, cx + dx + sw * 1.6, top + 6 + len); ctx.stroke();
    ctx.fillStyle = '#5cb84f'; ctx.beginPath(); ctx.ellipse(cx + dx + sw * 1.6, top + 6 + len, 2.4, 1.5, 0.4, 0, TAU); ctx.fill();
  }
}
function homeIslandGrass(cx, top){
  const g = ctx.createLinearGradient(0, top - 7, 0, top + 8); g.addColorStop(0, '#a4e465'); g.addColorStop(0.35, '#6cc653'); g.addColorStop(1, '#2f7a45');
  rr(cx - 112, top - 7, 224, 15, 7.5); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#22492c'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = 'rgba(255,236,176,0.8)'; ctx.fillRect(cx - 104, top - 5.6, 208, 1.4);   // le dos de l'herbe, frisé par le soleil
  for(let k = 0; k < 34; k++){   // la frange qui retombe
    const bx = cx - 105 + k * 6.3 + hash(k * 3) * 3, l = 3 + hash(k * 7) * 4; ctx.fillStyle = k % 2 ? '#3c8c48' : '#2f7a45';
    ctx.beginPath(); ctx.moveTo(bx - 2.4, top + 5); ctx.lineTo(bx, top + 7 + l); ctx.lineTo(bx + 2.4, top + 5); ctx.fill();
  }
  for(let k = 0; k < 26; k++){ const bx = cx - 104 + k * 8.4 + hash(k) * 5; if(Math.abs(bx - cx) < 50) continue; const h = 5 + hash(k + 2) * 6; ctx.fillStyle = k % 3 ? '#4fae45' : '#8edb5c'; ctx.beginPath(); ctx.moveTo(bx - 2.6, top - 5); ctx.quadraticCurveTo(bx - 0.6, top - 5 - h * 0.6, bx + (hash(k * 5) - 0.5) * 5, top - 5 - h); ctx.quadraticCurveTo(bx + 1, top - 5 - h * 0.5, bx + 2.6, top - 5); ctx.fill(); }
  for(const [dx, col, omb] of [[-84, '#ffd54a', '#d99a2a'], [-58, '#ff9ad8', '#c85c9e'], [64, '#ffffff', '#c8bfe0'], [90, '#ffd54a', '#d99a2a']]){
    ctx.strokeStyle = '#2f7a3a'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(cx + dx, top - 5); ctx.lineTo(cx + dx, top - 13); ctx.stroke();
    for(let q = 0; q < 5; q++){ const a = q / 5 * TAU - 1.57; ctx.fillStyle = Math.sin(a) > 0.2 ? omb : col; ctx.beginPath(); ctx.arc(cx + dx + Math.cos(a) * 2, top - 14 + Math.sin(a) * 2, 1.6, 0, TAU); ctx.fill(); }
    ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.arc(cx + dx, top - 14, 1.2, 0, TAU); ctx.fill();
  }
}
// une crête : aplat qui s'éclaircit vers le bas (la brume), liseré du couchant là où le soleil la frôle, sapins au bord
function homeRidge(base, amp, col, seed, pins){
  const Y = x => { const wx = x + seed * 157; return base + Math.sin(wx * 0.011 + seed) * amp + Math.sin(wx * 0.029 + seed * 2) * amp * 0.45; };
  const line = () => { ctx.beginPath(); for(let x = -40; x <= W + 40; x += 6) ctx.lineTo(x, Y(x)); };
  if(pins) for(let k = 0; k < 40; k++){   // les sapins : par bouquets
    const x = -30 + k * 18 + hash(k * 11 + seed) * 12, s = 5 + hash(k * 7 + seed) * 8, y = Y(x) + 2;
    if(hash(k * 5 + seed * 3) < 0.42 || (x > 330 && x < 610 && s > 9)) continue;
    const near = clamp(1 - Math.abs(x - HOME_SUN.x) / 240, 0, 1), sd = x < HOME_SUN.x ? 1 : -1;
    const sapin = c => { ctx.fillStyle = c; ctx.beginPath(); for(let q = 0; q < 3; q++){ const yy = y - s * (0.2 + q * 0.42), ww = s * (0.5 - q * 0.13); ctx.moveTo(x - ww, yy); ctx.lineTo(x, yy - s * 0.75); ctx.lineTo(x + ww, yy); } ctx.fill(); };
    if(near > 0.05){ ctx.save(); ctx.translate(sd * 0.9, -0.3); sapin(`rgba(255,184,120,${(0.85 * near).toFixed(2)})`); ctx.restore(); }
    sapin(col); ctx.fillRect(x - 0.6, y - s * 0.25, 1.2, s * 0.4);
  }
  const g = ctx.createLinearGradient(0, base - amp, 0, H + 10); g.addColorStop(0, col); g.addColorStop(1, mixHex(col, '#c4668a', 0.42));
  line(); ctx.lineTo(W + 40, H + 20); ctx.lineTo(-40, H + 20); ctx.closePath(); ctx.fillStyle = g; ctx.fill();
  ctx.save(); ctx.clip();
  const l = ctx.createLinearGradient(HOME_SUN.x - 270, 0, HOME_SUN.x + 270, 0); l.addColorStop(0, 'rgba(255,176,120,0)'); l.addColorStop(0.5, 'rgba(255,196,130,0.9)'); l.addColorStop(1, 'rgba(255,176,120,0)');
  ctx.strokeStyle = l; line(); ctx.globalAlpha = 0.045; for(let q = 26; q > 2; q -= 3){ ctx.lineWidth = q; ctx.stroke(); } ctx.globalAlpha = 0.8; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
}
// la lueur du couchant, en bas. Posée à la cuisson sur chaque image gardée (le ciel, les crêtes, le nuage du bas) au
// lieu d'un dégradé sur toute la largeur à chaque image : elle ne dépend que de la hauteur, le résultat est le même
function homeHaze(atop){
  const hz = ctx.createLinearGradient(0, H - 70, 0, H);
  hz.addColorStop(0, 'rgba(255,170,130,0)'); hz.addColorStop(1, 'rgba(255,170,130,0.32)');
  ctx.save(); if(atop) ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = hz; ctx.fillRect(-60, H - 70, W + 120, 100); ctx.restore();
}
// un banc de nuages du soir, loin : le ventre pris par le soleil couchant, le dos déjà à la nuit
function homeStratus(x, y, w, h, seed){
  const near = clamp(1 - Math.hypot(x + w / 2 - HOME_SUN.x, (y - HOME_SUN.y) * 1.6) / 330, 0, 1);
  const forme = dy => { ctx.beginPath(); const n = Math.round(w / 5); ctx.ellipse(x + w / 2, y + dy, w * 0.56, h * 0.22, 0, 0, TAU); for(let k = 0; k <= n; k++){ const u = k / n, r = h * (0.25 + 0.75 * Math.sin(u * Math.PI)) * (0.45 + 0.75 * hash(k * 7 + seed)); ctx.moveTo(x + u * w + r * 2, y + dy - r * 0.2); ctx.ellipse(x + u * w, y + dy - r * 0.2, r * 2, r * 0.5, 0, 0, TAU); } ctx.fill(); };
  ctx.fillStyle = `rgba(255,${Math.round(150 + 50 * near)},${Math.round(150 - 20 * near)},${(0.24 + 0.5 * near).toFixed(2)})`; forme(1.6);
  ctx.fillStyle = mixHex('#5a2b74', '#a9527f', near); ctx.globalAlpha = 0.8; forme(-0.6); ctx.globalAlpha = 1;
}
const HOME_SKY = [[0, '#0e072e'], [0.42, '#331868'], [0.75, '#a3477d'], [1, '#ff9d6c']];
const HOME_SUN = {x:HERO_X + 4, y:222, r:82};
const HOME_FAR = {cloud:'rgba(255,230,242,0.3)', cloudShade:'rgba(220,170,220,0.26)'}, HOME_NEAR = {cloud:'rgba(255,214,232,0.85)', cloudShade:'rgba(214,150,200,0.8)'};
// v0.10.01 (fluidité) : avant, toute la scène était repeinte en plein écran 60 fois par seconde (dégradé du ciel, halo,
// crêtes, brume : 15 ms par image sans carte graphique sur un écran de 2100 px, 50 ms en 4K). Le ciel et le soleil sont
// maintenant une seule image opaque, cuite une fois, et les crêtes, les îles et les nuages des images à part : la souris
// ne fait que les décaler. Seuls les étoiles, les lucioles et la pie sont vraiment redessinés.
function homeSkyBack(){
  ctx.fillStyle = skyGradient(HOME_SKY); ctx.fillRect(-40, -40, W + 80, H + 80);
  homeHaze(false);
  const {x:sx, y:sy, r} = HOME_SUN;   // the sun setting behind XELIAX's island
  softGlow(sx, sy, 330, 210, '255,150,120', 0.4);
  homeStratus(30, 214, 150, 6, 3); homeStratus(330, 128, 96, 4, 9); homeStratus(540, 112, 120, 5, 21);
  const sun = ctx.createLinearGradient(0, sy - r, 0, sy + r);
  sun.addColorStop(0, '#fff0bc'); sun.addColorStop(0.55, '#ffc083'); sun.addColorStop(1, '#ff8a5e');
  ctx.fillStyle = sun; ctx.beginPath(); ctx.arc(sx, sy, r, 0, TAU); ctx.fill();
  homeStratus(508, 196, 128, 6, 33); homeStratus(336, 236, 92, 5, 41);   // deux bancs passent devant le soleil
  // la chaîne la plus lointaine, noyée dans l'air du soir
  ctx.fillStyle = 'rgba(122,58,120,0.75)'; ctx.beginPath(); ctx.moveTo(-40, H + 20);
  for(let x = -40, k = 0; x <= W + 60; x += 34, k++) ctx.lineTo(x, 262 - (k % 2 ? 12 + hash(k * 9) * 26 : hash(k * 9) * 8));
  ctx.lineTo(W + 60, H + 20); ctx.closePath(); ctx.fill();
  const b = ctx.createLinearGradient(0, 236, 0, 290); b.addColorStop(0, 'rgba(255,160,130,0)'); b.addColorStop(1, 'rgba(255,160,130,0.42)'); ctx.fillStyle = b; ctx.fillRect(-40, 236, W + 80, 140);
}
// ce qui ne bouge qu'avec la souris : le ciel, puis les deux crêtes
function homeFixe(px, py){
  opaqueBack('accueil', 12, -px * 10, -py * 6, homeSkyBack);
  stripBack('accueilCrete1', 230, H - 222, 14, px * 14, 0, () => { homeRidge(270, 24, '#5a2a74', 1, false); homeHaze(true); });
  stripBack('accueilCrete2', 256, H - 248, 14, px * 24, 0, () => { homeRidge(300, 18, '#3d1c5c', 2, true); homeHaze(true); });
}
const VOILE = [10, 6, 28];   // la nuit posée sur l'accueil derrière les autres pages
const sousVoile = (r, g, b, d) => `rgb(${Math.round(r + (VOILE[0] - r) * d)},${Math.round(g + (VOILE[1] - g) * d)},${Math.round(b + (VOILE[2] - b) * d)})`;
const HOME_POSE = {key:'', n:0};
// v0.10.01 (fluidité) : souris immobile, le ciel, les crêtes et le voile de la page ne sont plus qu'une seule image opaque
// (avant : quatre remplissages de tout l'écran à chaque image). Ce qui bouge est dessiné par-dessus, dans ses couleurs déjà
// voilées : le résultat est le même. dim = voile de la page ; pose = la page est posée (pas de changement en cours)
function drawHomeScene(dim = 0, pose = true){
  const t = frame, k = ctx.getTransform().a || 1, q = 24 * k, px = Math.round(menu.px * q) / q, py = Math.round(menu.py * q) / q;
  const key = `${px}|${py}|${dim}`;
  HOME_POSE.n = HOME_POSE.key === key ? HOME_POSE.n + 1 : 0; HOME_POSE.key = key;
  const d = pose ? dim : 0;
  const voile = () => { if(dim > 0.003){ ctx.fillStyle = `rgba(${VOILE},${dim})`; ctx.fillRect(-20, -20, W + 40, H + 40); } };
  if(pose && HOME_POSE.n > 1) opaqueBack('accueilPose', 12, 0, 0, () => { homeFixe(px, py); voile(); }, key);
  else { homeFixe(px, py); if(pose) voile(); }
  const ga = ctx.globalAlpha;      // v54 : couleur fixe + globalAlpha (pas de chaîne rgba() par étoile)
  ctx.fillStyle = sousVoile(255, 244, 230, d);
  for(let i = 0; i < 80; i++){
    const x = ((hash(i * 13 + 5) * (W + 20) - px * 8 * (0.5 + hash(i))) % (W + 20) + W + 20) % (W + 20) - 10;
    const y = hash(i * 17 + 3) * 210 - py * 5;
    const tw = 0.5 + 0.5 * Math.sin(t * (0.02 + hash(i * 5) * 0.04) + i);
    let a = (0.25 + 0.65 * hash(i * 29)) * tw * clamp(1 - y / 240, 0, 1);
    if(a <= 0.02) continue;
    // le soleil et son halo sont déjà peints : une étoile derrière lui est cachée, dans le halo elle pâlit
    const dx = x - HOME_SUN.x + px * 10, dy = y - HOME_SUN.y + py * 6;
    if(dx * dx + dy * dy < HOME_SUN.r * HOME_SUN.r) continue;
    const q2 = Math.hypot(dx / 240, dy / 170);
    if(q2 < 1) a *= 1 - 0.35 * (q2 < 0.45 ? 1 - q2 * 1.11 : 0.5 * (1 - q2) / 0.55);
    ctx.globalAlpha = ga * a; ctx.beginPath(); ctx.arc(x, y, 0.5 + hash(i * 3) * 1.1, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = ga;
  const st = t % 600;
  if(st < 44 && !REDUCED){
    const k2 = st / 44, sx = 300 - k2 * 240, sy = 30 + k2 * 60;
    const sg = ctx.createLinearGradient(sx, sy, sx + 60, sy - 15);
    sg.addColorStop(0, `rgba(255,248,226,${0.9 * (1 - k2) * (1 - d)})`); sg.addColorStop(1, 'rgba(255,248,226,0)');
    ctx.strokeStyle = sg; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + 60, sy - 15); ctx.stroke();
  }
  // the magpie flies past now and then
  if(menu.fly){
    const f = menu.fly, fy = f.y + Math.sin(f.t * 0.06) * 6 - py * 4;
    ctx.save(); ctx.globalAlpha = ga * (1 - d); ctx.translate(f.x, fy); ctx.scale(0.7, 0.7);
    drawMagpie({x:-24, y:-20, w:48, h:40, state:'hover', phase:1, hitT:0, inv:0, face:-1, lost:true});
    ctx.restore();
  }
  // une image gardée, décalée ; sous un voile, la même déjà assombrie
  const at = (id, x, y, bx, by, bw, bh, f) => {
    ctx.save(); ctx.translate(x, y);
    cachedSkin(id, d ? 'v' + d : '', bx, by, bw, bh, 2, () => { f(); if(d){ ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = `rgba(${VOILE},${d})`; ctx.fillRect(bx - 4, by - 4, bw + 8, bh + 8); } }, true);
    ctx.restore();
  };
  at('accueilNuage2', ((t * 0.08 + 380) % (W + 200)) - 100 - px * 12, 116, -14, -16, 48, 32, () => cloud(0, 0, 0.6, HOME_FAR));
  at('accueilIle1', 96 - px * 16, 196 + Math.sin(t * 0.02) * 3, -26, -18, 52, 42, () => skyIsland(0, 0, 0.5, '#4a2470', '#8a4a92', false));
  at('accueilIle2', 604 - px * 16, 150 + Math.sin(t * 0.025 + 1) * 3, -19, -13, 38, 30, () => skyIsland(0, 0, 0.36, '#4a2468', '#8a4a86', false));
  at('accueilNuage', ((t * 0.12 + 40) % (W + 220)) - 110 - px * 18, 0, -20, 276, 72, 48, () => { cloud(0, 300, 0.9, HOME_NEAR); homeHaze(true); });
  ctx.fillStyle = sousVoile(255, 246, 200, d);
  for(let i = 0; i < 14; i++){
    const x = (hash(i * 31) * W + Math.sin(t * 0.01 + i) * 30 - px * 20 + W) % W, y = 120 + hash(i * 37) * 220 + Math.sin(t * 0.02 + i * 2) * 10;
    ctx.globalAlpha = ga * (0.3 + 0.5 * Math.max(0, Math.sin(t * 0.04 + i * 1.3)));
    ctx.beginPath(); ctx.arc(x, y, 1.3, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = ga;
  if(!pose) voile();
}
function waveTitle(text, cx, y, size, color){
  ctx.font = `400 ${size}px ${FD}`;
  const chars = [...text], ws = chars.map(ch => ctx.measureText(ch).width), total = ws.reduce((a, b) => a + b, 0);
  let x = cx - total / 2;
  chars.forEach((ch, i) => {
    const k = clamp((menu.introT - 8 - i * 2.4) / 16, 0, 1), e = k < 1 ? easeOutBack(k) : 1;
    const wy = REDUCED ? 0 : Math.sin(frame * 0.045 + i * 0.55) * 2.2;
    if(k > 0){ ctx.save(); ctx.globalAlpha *= k; heading(ch, x + ws[i] / 2, y + wy - (1 - e) * 26, size, color); ctx.restore(); }
    x += ws[i];
  });
}
function drawHomeButton(b, i, act){
  const sel = menu.sel.home === i, k = easeOutCubic(clamp((menu.introT - 28 - i * 6) / 18, 0, 1));
  if(k <= 0) return;
  const w = HOME_BW, h = b.h, x = HOME_X - w / 2 - (1 - k) * 70, y = b.y;
  ctx.save(); ctx.globalAlpha *= k;
  // v63 : le bouton choisi rebondit (uiBoing) ; refus (démo) : il secoue la tête
  // v63 (menus) : un seul signal de sélection : le bouton grandit un peu (rebond au changement) et prend un bord net ;
  // plus de pulsation continue, de dégradé ni de reflet
  const pop = sel ? 1.04 * uiBoing(uiSelAge('home', menu.sel.home), 0.09) : 1;
  if(sel && !REDUCED && menu.shakeT > 0) ctx.translate(Math.sin(menu.shakeT * 1.7) * menu.shakeT * 0.4, 0);
  ctx.translate(x + w / 2, y + h / 2); ctx.scale(pop, pop); ctx.translate(-(x + w / 2), -(y + h / 2));
  if(i === 0){
    // Jouer : aplat mie dorée, ombre dure couleur croûte (une touche qu'on enfonce)
    hardShadow(x, y, w, h, 8, 5, PAL.croute);
    rr(x, y, w, h, 8); ctx.fillStyle = sel ? PAL.mieClair : PAL.mie; ctx.fill();
    ctx.fillStyle = 'rgba(214,138,48,0.28)'; ctx.fillRect(x + 1, y + h * 0.62, w - 2, h * 0.3);   // le bas de la touche s'éloigne de la lumière
    arete(x, y + 1, w, h, 8, 'rgba(255,246,214,0.7)', 'rgba(140,82,20,0.45)');
    rr(x, y, w, h, 8); ctx.strokeStyle = sel ? PAL.creme : PAL.croute; ctx.lineWidth = sel ? 2.5 : 1.5; ctx.stroke();
    ctx.font = `400 23px ${FD}`; const lw = ctx.measureText(b.label).width, lx = x + w / 2 + 12;
    ctx.fillStyle = PAL.encre; ctx.beginPath(); const tx = lx - lw / 2 - 24, ty = y + h / 2; ctx.moveTo(tx, ty - 8); ctx.lineTo(tx + 13, ty); ctx.lineTo(tx, ty + 8); ctx.closePath(); ctx.fill();
    heading(b.label, lx, y + 30, 23, PAL.encre, 'center', false);
  } else {
    hardShadow(x, y, w, h, 8, 3);
    rr(x, y, w, h, 8); ctx.fillStyle = sel ? PAL.prune2 : PAL.prune; ctx.fill();
    ctx.fillStyle = 'rgba(11,7,22,0.22)'; ctx.fillRect(x + 1, y + h * 0.62, w - 2, h * 0.32);
    arete(x, y, w, h, 8, 'rgba(255,206,178,0.17)', 'rgba(11,7,22,0.35)');   // le couchant accroche le haut du bouton
    rr(x, y, w, h, 8); ctx.strokeStyle = sel ? PAL.jaune : 'rgba(243,234,214,0.18)'; ctx.lineWidth = sel ? 2 : 1; ctx.stroke();
    const ix0 = x + 28, iy0 = y + h / 2, ic = sel ? PAL.jaune : PAL.creme;
    if(i === 1){
      ctx.fillStyle = ic;
      ctx.beginPath(); for(let q = 0; q < 16; q++){ const a = q / 16 * TAU, r = q % 2 ? 5.6 : 7.4; ctx.lineTo(ix0 + Math.cos(a) * r, iy0 + Math.sin(a) * r); } ctx.closePath(); ctx.fill();
      ctx.fillStyle = sel ? PAL.prune2 : PAL.prune; ctx.beginPath(); ctx.arc(ix0, iy0, 2.6, 0, TAU); ctx.fill();
    } else if(i === 2){ ctx.fillStyle = PAL.jaune; star(ix0, iy0, 7.5, -Math.PI / 2); }
    else {   // une porte entrouverte
      ctx.strokeStyle = ic; ctx.lineWidth = 1.5; ctx.strokeRect(ix0 - 5, iy0 - 7, 10, 14);
      ctx.fillStyle = ic; ctx.beginPath(); ctx.moveTo(ix0 - 5, iy0 - 7); ctx.lineTo(ix0 + 1.5, iy0 - 4.5); ctx.lineTo(ix0 + 1.5, iy0 + 9); ctx.lineTo(ix0 - 5, iy0 + 7); ctx.closePath(); ctx.fill();
    }
    txt(b.label, x + w / 2 + 8, y + h / 2 + (i === 4 ? 5 : 5.5), i === 4 ? 14 : 16, sel ? PAL.jaune : PAL.creme, 600);
    // un secret à voir dans les Paramètres : une étoile dorée qui scintille au coin (plus la pastille rouge « 1 »)
    if(i === 1 && bonusVisible() && !save.bonusFolderSeen) newSparkle(x + w - 14, y + 4, 1.1);
  }
  ctx.restore();
  if(act) hit(x - 4, y - 3, w + 8, h + 6, {id:'btn' + i, click:() => homeActivate(i), hover:() => { menu.sel.home = i; }});
}
function drawHome(act){
  if(QUITTE){ drawAuRevoir(act); return; }
  const T = menu.introT, bob = REDUCED ? 0 : Math.sin(frame * 0.03) * 3, top = HERO_Y + bob;
  const ia = easeOutCubic(clamp((T - 4) / 30, 0, 1));
  ctx.save(); ctx.globalAlpha *= ia; ctx.translate(0, (1 - ia) * 70);
  homeIsland(HERO_X, top);
  ctx.restore();
  if(T >= 16){
    const hop = Math.sin(homeHero.hop * Math.PI) * 26 + uiHeroHop();   // v63 : petit saut quand on change de bouton
    ctx.fillStyle = 'rgba(30,10,40,0.3)'; ctx.beginPath(); ctx.ellipse(HERO_X, top + 1, 50 * (1 - hop / 80), 7, 0, 0, TAU); ctx.fill();
    drawHero(homeHero, HERO_X, top - hop, 4.4, {});
    if(menu.sel.home === 3){   // choisi : une étiquette dit où il mène (avant : une ellipse en pointillés qui tournait autour de lui)
      const t = demoOn() ? 'Pas dans la démo' : 'Le coin de XELIAX';
      ctx.font = `700 12px ${FU}`; cartTab(t, HERO_X - (ctx.measureText(t).width + 18) / 2, HERO_Y + 14, PAL.jaune);
    }
  }
  if(act) hit(HERO_X - 72, top - 166, 144, 172, {id:'hero', click:openPetFromHome, hover:() => { menu.sel.home = 3; }});
  // his speech bubble, above his head
  const b = menu.bubble;
  if(b && T > 40){
    const el = b.max - b.t, k = Math.min(easeOutBack(clamp(el / 14, 0, 1)), clamp(b.t / 12, 0, 1));
    if(k > 0.01){
      ctx.font = `600 13px ${FU}`;
      const tw = ctx.measureText(b.text).width + 28, bx = clamp(HERO_X + 30 - tw / 2, 336, W - 14 - tw), by = top - 196;
      ctx.save(); ctx.globalAlpha *= clamp(k, 0, 1);
      ctx.translate(HERO_X + 10, by + 32); ctx.scale(k, k); ctx.translate(-(HERO_X + 10), -(by + 32));
      // passe 2 (B5) : la même bulle qu'en jeu (bdBox : coins 6, trait encre, ombre dure), plus de pilule à ombre floue
      bdBox(bx, by, tw, 30, HERO_X + 6, by + 40, {lw:1.6, tailW:7});
      txt(b.text, bx + tw / 2, by + 20, 13, CART.ink, 600);
      ctx.restore();
    }
  }
  // the title, with the ficelle aux olives as its underline
  const tk = easeOutCubic(clamp(T / 24, 0, 1));
  ctx.save(); ctx.globalAlpha *= tk; heading('L\'aventure', HOME_X, 78 + (1 - tk) * 10, 26, '#f3ead6'); ctx.restore();
  ctx.font = `400 54px ${FD}`;
  const size = Math.min(54, 54 * 300 / Math.max(1, ctx.measureText('spécifique').width));
  waveTitle('spécifique', HOME_X, 132, size, '#ffffff');
  const fk = easeOutCubic(clamp((T - 30) / 24, 0, 1));
  if(fk === 1) bakedBack('accueilFicelle', HOME_X - 122, 142, 252, 18, 0, 0, 0, () => drawFicelle(HOME_X + 4, 151, 236, -0.015, false, 9));
  else if(fk > 0){ ctx.save(); ctx.globalAlpha *= fk; drawFicelle(HOME_X + 4, 151, 236 * (0.4 + 0.6 * fk), -0.015, false, 9); ctx.restore(); }
  HOME_BTN.forEach(bt => drawHomeButton(bt, bt.i, act));
  // signature
  const sk = easeOutCubic(clamp((T - 52) / 20, 0, 1));
  if(sk > 0){
    ctx.save(); ctx.globalAlpha *= sk;
    ctx.font = `500 12.5px ${FU}`; const a1 = 'un jeu de ', w1 = ctx.measureText(a1).width; ctx.font = `700 12.5px ${FU}`; const w2 = ctx.measureText('xeliax9').width;
    const sx = HOME_X - (w1 + w2) / 2;
    txt(a1, sx, 349, 12.5, PAL.texte2, 500, 'left'); txt('xeliax9', sx + w1, 349, 12.5, '#ffd54a', 700, 'left');
    ctx.restore();
    if(act) hit(HOME_X - 64, 337, 128, 18, {id:'sig', click:() => demoOn() ? demoNo() : goPage('credits')});
  }
  // v0.10.01 : le plein écran, dit en petit dans le coin ; plus rien une fois en plein écran
  if(T > 60 && !document.fullscreenElement && window.innerHeight < screen.height - 2) txt('F11 pour le plein écran', 12, 17, 10, PAL.texte2, 500, 'left');
  if(T > 60 && !save.raccourci && !MOBILE && save.openingSeen){   // pas avant d'avoir joué : un nouveau joueur n'en a que faire
    ctx.font = `600 10px ${FU}`; const t = 'Créer un raccourci sur le bureau', w = ctx.measureText(t).width;
    txt(t, 12, 32, 10, PAL.creme, 600, 'left'); ctx.fillStyle = PAL.texte2; ctx.fillRect(12, 34.2, w, 0.8);
    if(act) hit(8, 21, w + 8, 17, {id:'raccourci', click:raccourciBureau});
  }
  if(T > 70 && menu.pointerT > 300 && toast.t <= 0){
    ctx.save(); ctx.globalAlpha *= 0.85;
    promptLine([{key:'▲'}, {key:'▼'}, {text:'choisir'}, {gap:8}, {key:'Espace'}, {text:'valider'}], 18, PAL.texte2);
    ctx.restore();
  }
}

// ---------------------------------------------------------------- chapters page drawing
function drawWorldView(poussiere = true){
  const cx = lerp(prevCamX, camX, ALPHA), cy = lerp(prevCamY, camY, ALPHA);
  viewX = cx; viewY = cy;
  drawBackground(cx, cy);
  ctx.save(); ctx.translate(-cx, -cy); drawWorld(); ctx.restore();
  if(poussiere) drawAmbient(cx, cy);
  // v0.10.01 (fluidité) : la lumière ne bouge pas sur cette page : cuite une fois par chapitre, comme le voile
  pageLumiere();
}
function pageLumiere(){ bakedBack('chapitresLumiere', 0, 0, W, H, 0, 0, 0, () => drawLighting(W / 2, H / 2), String(menuSel)); }
let PAGE_K = null;   // le monde affiché derrière les cartes (r : sa salle)
toilesGardees(() => { PAGE_K = null; });
function drawWorldPage(ox){
  ctx.save();
  ctx.beginPath(); ctx.rect(ox, 0, W, H); ctx.clip();
  ctx.translate(ox, 0);
  // v0.10.01 (Firefox) : la caméra s'y promène, tout change à chaque étape : le monde est dessiné tout droit, comme en jeu. Avant,
  // il passait par une toile plein écran que Firefox finissait par dessiner au processeur (13 images par seconde, pour toute la
  // partie). La couche 'monde' ne sert plus que pendant un changement de page (le monde entier doit fondre d'un bloc)
  // v0.10.01 (petits PC) : effets légers : ce monde, presque caché par le voile sombre, est peint une fois par chapitre
  // choisi, à demi-résolution, puis reposé tel quel (sans carte graphique, le repeindre en pleine résolution à chaque
  // étape prenait plus de 50 ms par image)
  // v0.10.01 : sur un écran où les images n'arrivent pas à temps (plus de 19 ms en moyenne, sans être un « petit PC »),
  // ce monde est peint une fois, en pleine résolution et voile compris ; la poussière continue de flotter devant
  // la vitesse est mesurée sur cette page seulement (une lenteur venue du jeu ne compte pas), et le fond repart tout seul : une
  // seconde de lenteur le pose, trois secondes sans lenteur le relancent, deux fois au plus par visite
  const ici = performance.now(), dl = ici - (menu.lentA || 0); menu.lentA = ici;
  if(dl > 240 || menu.t < 1 || menu.page !== 'chapters'){ if(dl > 1000){ menu.lourd = false; menu.lentN = 0; } menu.lentM = 0; menu.lentT = 0; }
  else if(!LITE){
    menu.lentM = menu.lentM ? menu.lentM * 0.95 + dl * 0.05 : dl;
    const lent = menu.lentM > Math.max(perfQ.ref, 16.7) * 1.15;
    menu.lentT = lent !== !!menu.lourd ? menu.lentT + dl : 0;
    if(menu.lentT > (menu.lourd ? 3000 : 1000) && (lent || menu.lentN < 3)){ menu.lourd = lent; menu.lentN = (menu.lentN || 0) + (lent ? 1 : 0); menu.lentT = 0; }
  }
  // monde tout juste choisi : l'ancien reste affiché tant que le nouveau n'est pas prêt (08f)
  if(!PAGE_K || PAGE_K.r === room || frame - PAGE_K.at > 12 || decorPage()){
    if(PAGE_K && PAGE_K.r !== room) menu.bgFlash = 1;
    const pose = LITE || !!menu.lourd;   // pose : peint une seule fois, voile compris
    PAGE_K = {r:room, pose, k:LITE ? `page|${menuSel}` : pose ? `pose|${menuSel}` : `page|${menuSel}|${frame}`, s:LITE ? 0.5 : 1, vif:!pose && !menu.from, copie:false, at:0, f:0};
  }
  const f = 0.3 * menu.bgFlash, K = PAGE_K; K.at = frame;
  // l'ancien monde était dessiné tout droit : sa dernière image est encore dans le canvas (rien n'y est peint avant), voile compris
  if(K.vif && K.r !== room){ K.vif = false; K.copie = true; K.k = 'copie'; const L = LAYERS.get('monde'); if(L) L.k = null; }
  if(K.vif){ K.f = f; drawWorldView(); worldVeil(f); ctx.restore(); return; }
  if(K.copie){
    cachedLayer('monde', K.k, () => { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(canvas, 0, 0); });
    if(f > K.f){ const a = q => ((f - K.f) / (1 - q - K.f)).toFixed(3); skyFill('chapitresVoile2', [[0, 'rgba(10,6,28,0)'], [0.28, `rgba(10,6,28,${a(0.6)})`], [0.64, `rgba(10,6,28,${a(0.58)})`], [1, 'rgba(10,6,28,0)']], `${f}|${K.f}`, false); }   // l'éclair sombre du changement
    ctx.restore(); return;
  }
  cachedLayer('monde', K.k, K.pose ? () => { drawWorldView(K.s < 1 ? undefined : false); worldVeil(0); } : drawWorldView, K.s);
  if(!K.pose) worldVeil(f);
  else {
    if(f > 0.003){ ctx.fillStyle = `rgba(10,6,28,${f})`; ctx.fillRect(0, 0, W, H); }
    if(!LITE){ ctx.save(); ctx.globalAlpha *= 0.35; drawAmbient(camX, camY); ctx.restore(); }
  }
  ctx.restore();
}
function worldVeil(f){
  skyFill('chapitresVoile', [[0, 'rgba(10,6,28,0.86)'], [0.28, `rgba(10,6,28,${0.6 + f})`], [0.64, `rgba(10,6,28,${0.58 + f})`], [1, 'rgba(10,6,28,0.9)']], f, false);
}
function drawChapters(act){ /* drawn by the 3D card deck (#chapters) */ }

// v63 (menus) : une ligne de liste sur le panneau en bois. Texte crème, valeurs couleur bois clair ; la ligne choisie
// (sel) passe en jaune. Pictogramme d'une seule couleur, sans tuile (les champs `tile` des lignes ne servent plus).
const ROW_GLYPH = {admin:'key', test:'flag'};
function drawSlider(r, a, b, cy){
  const v = r.get(), on = r.on(), kx = a + (b - a) * v / r.max;
  rr(a, cy - 3, b - a, 6, 3); ctx.fillStyle = PAL.fente; ctx.fill();
  if(v > 0){ rr(a, cy - 3, kx - a, 6, 3); ctx.fillStyle = on ? PAL.mie : '#8a7a66'; ctx.fill(); }
  rr(kx - 6, cy - 6, 12, 15, 3); ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fill();
  ctx.fillStyle = 'rgba(255,214,160,0.2)'; ctx.fillRect(a + 2, cy + 3.6, b - a - 4, 1);
  rr(kx - 6, cy - 7.5, 12, 14, 3); ctx.fillStyle = PAL.creme; ctx.fill(); ctx.fillStyle = '#cdbf9f'; ctx.fillRect(kx - 4.5, cy + 4, 9, 1.8);
  ctx.fillStyle = 'rgba(42,26,6,0.25)'; ctx.fillRect(kx - 0.6, cy - 4, 1.2, 7);
}
function drawRow(r, x, y, w, h, sel){
  const cy = y + h / 2;
  let lx = x + 22;
  const base = r.danger ? (menu.resetT > 0 ? '#ff6a4a' : PAL.tomateClair) : r.kind === 'action' ? PAL.mie : PAL.creme;
  const col = sel && !r.danger ? PAL.jaune : base;
  if(r.icon){ menuGlyph(ROW_GLYPH[r.id] || r.icon, x + 30, cy, col); lx = x + 50; }
  txt(r.label, lx, cy + 5, 14, col, 600, 'left');
  if(r.kind === 'link'){
    chevronRight(x + w - 17, cy, sel ? PAL.jaune : PAL.boisTexte);
    let vx = x + w - 30;
    if(r.value){ vx -= txtIc(r.value, vx, cy + 4.5, 12.5, PAL.boisTexte, 500, 'right') + 10; }   // « Démo » + cadenas dessiné
    if(r.badge) newSparkle(vx - 6, cy, 0.95);   // un secret pas encore vu : l'étoile dorée du jeu
  } else if(r.kind === 'toggle'){
    const k = menu.knobs[r.id] === undefined ? (r.get() ? 1 : 0) : menu.knobs[r.id];
    toggleSwitch(x + w - 58, cy - 10, k);
  } else if(r.kind === 'slider'){
    const [a, b] = sliderX();
    drawSlider(r, a, b, cy);
    txt(r.fmt(r.get()), x + w - 14, cy + 4.5, 12.5, PAL.creme, 600, 'right');
  } else if(r.kind === 'choice'){
    const s = r.fmt(r.get());
    ctx.font = `600 13px ${FU}`; const sw = ctx.measureText(s).width, rx = x + w - 18;
    chevronRight(rx, cy, PAL.jaune);
    txt(s, rx - 12, cy + 4.5, 13, PAL.creme, 600, 'right');
    const lx2 = rx - 24 - sw; ctx.fillStyle = PAL.jaune; ctx.beginPath(); ctx.moveTo(lx2 + 3, cy - 5); ctx.lineTo(lx2 - 3, cy); ctx.lineTo(lx2 + 3, cy + 5); ctx.closePath(); ctx.fill();
  }
}
// la marque de la ligne choisie : une flèche jaune pleine dans la marge du panneau (elle glisse avec le surligneur)
function rowMarker(x, cy, k = 1){
  ctx.save(); ctx.translate(x, cy); ctx.scale(k, k);
  ctx.fillStyle = PAL.jaune; ctx.beginPath(); ctx.moveTo(-4, -6); ctx.lineTo(4, 0); ctx.lineTo(-4, 6); ctx.closePath(); ctx.fill();
  ctx.restore();
}
function drawListPage(p, act){
  const rows = pageRows(p);
  navHeader(PAGE_NAME[p], PAGE_NAME[PAGE_PARENT[p]], act);
  const {x, y, w} = LIST, rh = rows.length > 7 ? 29 : rows.length > 6 ? 31 : LIST.rh, h = rows.length * rh;
  // v63 : le cadre arrive (fondu + léger zoom), puis les lignes en cascade ; le surligneur glisse d'une ligne à l'autre
  const pk = uiIn(0, p, 0, 10), ps = 0.97 + 0.03 * easeOutCubic(pk);
  const fs = clamp(menu.sel[p] || 0, 0, rows.length - 1);
  ctx.save(); ctx.globalAlpha *= pk; ctx.translate(W / 2, y + h / 2); ctx.scale(ps, ps); ctx.translate(-W / 2, -(y + h / 2));
  // v63 (menus) : un panneau en planches (coins de 7 px, ombre dure) ; chaque ligne est une planche, les joints la séparent
  woodBoard(x, y, w, h, 7, rh);
  { const hy = y + uiHl('list:' + p, fs * rh), bb = uiBoing(uiSelAge('list:' + p, fs), 0.25);
    ctx.save(); rr(x, y, w, h, 7); ctx.clip();
    ctx.fillStyle = 'rgba(255,214,160,0.09)'; ctx.fillRect(x, hy + 1, w, rh - 1.5);   // la planche choisie, un peu plus claire
    ctx.restore();
    rowMarker(x + 9, hy + rh / 2, bb); }
  ctx.restore();
  rows.forEach((r, j) => {
    const ry = y + j * rh;
    ctx.save(); uiSlideIn(uiIn(j, p, 2, 12), 18);
    drawRow(r, x, ry, w, rh, j === fs);
    ctx.restore();
    if(act) hit(x, ry, w, rh, {id:p + ':' + r.id, click:px => rowClick(r, px), drag:r.kind === 'slider' ? px => sliderSet(r, px) : null, hover:() => { menu.sel[p] = j; }});
  });
  const foot = PAGE_FOOT[p] && PAGE_FOOT[p]();
  if(foot && rows.length <= 6) txt(foot, W / 2, y + h + 24, 11.5, PAL.texte2, 500);
  // ◀ ▶ « régler » : seulement s'il y a quelque chose à régler sur la page (pas dans la liste des Paramètres)
  const adj = rows.some(r => r.kind === 'toggle' || r.kind === 'slider' || r.kind === 'choice');
  promptLine([{key:'▲'}, {key:'▼'}, {text:'choisir'}, ...(adj ? [{gap:8}, {key:'◀'}, {key:'▶'}, {text:'régler'}] : []), {gap:8}, {key:'Espace'}, {text:'valider'}, {gap:8}, {key:'Échap'}, {text:'retour'}], 338, PAL.texte2);
}
// v62 : la couleur grisée d'une pastille pas encore obtenue (calculée une fois, gardée sur la couleur)
const greyHex = (hex, k) => { const [r, g, b] = hexRGB(hex), l = 0.3 * r + 0.59 * g + 0.11 * b, m = v => Math.round((v + (l - v) * 0.8) * k); return `rgb(${m(r)},${m(g)},${m(b)})`; };
const skinShadow = s => s._shadow || (s._shadow = Object.assign({}, s, {body:'#3a3552', deep:'#16121f', light:'#5a5470', _shadowOf:s.id}));
const skinGrey = s => s._grey || (s._grey = {light:greyHex(s.light, 0.75), body:greyHex(s.body, 0.75), deep:greyHex(s.deep, 0.75)});
// v0.10.01 : la page « Couleur de XELIAX » refaite en mercerie de grenier. Chaque couleur est une bobine de fil posée
// sur une étagère en bois (5 par planche, 3 planches : ◀ ▶ ▲ ▼ comme avant), avec son étiquette en papier épinglée au
// bord de la planche ; une couleur à acheter a une étiquette de prix nouée par une ficelle. XELIAX essaie la couleur
// dans une cabine d'essayage (rideaux de velours, tringle). La bobine choisie a un cadre jaune dans sa case (le même
// signe que la carte choisie des chapitres) et son étiquette passe au jaune ; une aiguille est piquée dans celle qu'il porte. Petites irrégularités fixes (hash) : rien n'est aligné
// au cordeau. Étagère, cabine et bobines sont cuites une fois (cachedSkin) ; seuls les textes sont écrits à chaque image.
const LOOK = {x0:350, dx:56, y0:130, dy:56, cols:5, sx:318, sw:288, top:72};
// la place d'une bobine : x = son milieu, y = le dessus de la planche ; lx, ly = le cadenas ; a = sa petite inclinaison
function lookSlot(j){
  const c = j % LOOK.cols, r = Math.floor(j / LOOK.cols), x = LOOK.x0 + c * LOOK.dx + Math.round((hash(j * 17 + 5) - 0.5) * 5), y = LOOK.y0 + r * LOOK.dy;
  return {x, y, lx:x, ly:y - 18, a:(hash(j * 31 + 2) - 0.5) * 0.09};
}
function drawLookShelf(){
  const {sx, sw, top} = LOOK, bot = LOOK.y0 + 2 * LOOK.dy + 18;
  cachedSkin('lookEtagere', `${sw}|${bot}`, sx, top, sw, bot - top, 8, () => {
    // le fond du meuble : des lattes verticales, un peu plus sombres que le bois des panneaux
    hardShadow(sx, top, sw, bot - top, 5, 4);
    rr(sx, top, sw, bot - top, 5); ctx.fillStyle = PAL.boisFonce; ctx.fill();
    ctx.save(); ctx.clip();
    // la lampe de la mercerie est au-dessus, entre la cabine et l'étagère : le fond de chaque case est sombre sous la
    // planche du dessus, éclairé vers le bas, et la lumière faiblit vers la droite
    for(let r = 0; r < 3; r++){
      const ct = r ? LOOK.y0 + (r - 1) * LOOK.dy + 14 : top + 20, cb = LOOK.y0 + r * LOOK.dy;
      const g = ctx.createLinearGradient(0, ct, 0, cb); g.addColorStop(0, '#160c0d'); g.addColorStop(0.35, '#2a1a10'); g.addColorStop(1, '#5a3a20');
      ctx.fillStyle = g; ctx.fillRect(sx, ct, sw, cb - ct);
    }
    for(let lx = sx + 22, k = 0; lx < sx + sw; lx += 24 + hash(k * 3) * 6, k++){ ctx.fillStyle = PAL.fente; ctx.fillRect(lx, top, 1.5, bot - top); ctx.fillStyle = 'rgba(255,214,160,0.07)'; ctx.fillRect(lx + 1.5, top, 1, bot - top); }
    // l'ombre de chaque bobine sur le fond, un peu à droite
    SKINS.forEach((s, j) => { const q = lookSlot(j); ctx.fillStyle = 'rgba(14,7,14,0.42)'; ctx.beginPath(); ctx.moveTo(q.x - 9, q.y); ctx.lineTo(q.x - 7, q.y - 31); ctx.lineTo(q.x + 21, q.y - 28); ctx.lineTo(q.x + 20, q.y); ctx.fill(); });
    { const g = ctx.createLinearGradient(sx, 0, sx + sw, 0); g.addColorStop(0, 'rgba(255,184,98,0.13)'); g.addColorStop(0.45, 'rgba(26,12,34,0)'); g.addColorStop(1, 'rgba(26,12,34,0.42)'); ctx.fillStyle = g; ctx.fillRect(sx, top, sw, bot - top); }
    ctx.restore();
    // le fronton (les compteurs y sont écrits), puis les trois planches : dessus clair, chant plus foncé
    rr(sx - 4, top, sw + 8, 20, 4); ctx.fillStyle = PAL.boisClair; ctx.fill(); ctx.strokeStyle = PAL.boisFonce; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = 'rgba(255,222,170,0.3)'; ctx.fillRect(sx - 1, top + 1.2, sw + 2, 1.3); ctx.fillStyle = 'rgba(11,5,10,0.35)'; ctx.fillRect(sx - 1, top + 16.5, sw + 2, 2.4);
    for(let r = 0; r < 3; r++){
      const py = LOOK.y0 + r * LOOK.dy;
      ctx.fillStyle = 'rgba(11,5,14,0.8)'; ctx.fillRect(sx - 2, py + 14, sw + 4, 3); ctx.fillStyle = 'rgba(11,5,14,0.35)'; ctx.fillRect(sx - 2, py + 17, sw + 4, 4);
      { const g = ctx.createLinearGradient(sx, 0, sx + sw, 0); g.addColorStop(0, '#a5723f'); g.addColorStop(0.5, '#74492a'); g.addColorStop(1, '#452b1a'); ctx.fillStyle = g; ctx.fillRect(sx - 2, py - 1, sw + 4, 3); }   // le dessus de la planche prend la lumière
      { const g = ctx.createLinearGradient(sx, 0, sx + sw, 0); g.addColorStop(0, '#5c3a20'); g.addColorStop(0.5, '#452c1a'); g.addColorStop(1, '#2e1d12'); ctx.fillStyle = g; ctx.fillRect(sx - 2, py + 2, sw + 4, 12); }
      for(let k = 0; k < 26; k++){ ctx.fillStyle = 'rgba(16,8,8,0.2)'; ctx.fillRect(sx + hash(k * 5 + r) * sw, py + 3 + hash(k * 3 + r * 7) * 9, 12 + hash(k) * 40, 0.8); }
      ctx.fillStyle = 'rgba(255,214,160,0.14)'; ctx.fillRect(sx - 2, py + 2, sw + 4, 1);
      ctx.strokeStyle = PAL.boisFonce; ctx.lineWidth = 1; ctx.strokeRect(sx - 2, py + 2, sw + 4, 12);
      for(let k = 0; k < 2; k++){ ctx.fillStyle = PAL.fente; ctx.beginPath(); ctx.arc(sx + 5 + k * (sw - 10), py + 8, 1.1, 0, TAU); ctx.fill(); }   // deux clous
    }
    // les montants
    for(const mx of [sx - 4, sx + sw - 4]){ { const g = ctx.createLinearGradient(mx, 0, mx + 8, 0), k = mx < sx; g.addColorStop(0, k ? '#8a5c33' : '#4a2f1c'); g.addColorStop(0.4, k ? '#5c3a20' : '#37220f'); g.addColorStop(1, '#241509'); ctx.fillStyle = g; } ctx.fillRect(mx, top + 18, 8, bot - top - 18); ctx.strokeStyle = PAL.boisFonce; ctx.lineWidth = 1.5; ctx.strokeRect(mx, top + 18, 8, bot - top - 18); }
  });
}
// une bobine (origine = le milieu du bas) : deux joues en bois, le fil enroulé de la couleur, un bout de fil qui pend
function bobbinDraw(c, legend, ghost){
  const joue = legend ? PAL.mieClair : '#c99a62', bord = legend ? PAL.croute : '#7a4c22';
  ctx.fillStyle = PAL.ombre; ctx.beginPath(); ctx.ellipse(1.5, 0.5, 16, 2.6, 0, 0, TAU); ctx.fill();
  ctx.save(); if(ghost) ctx.globalAlpha *= 0.78;
  ctx.fillStyle = c.body; ctx.fillRect(-12, -29, 24, 25);
  ctx.fillStyle = c.light; ctx.globalAlpha *= 0.55; ctx.fillRect(-9, -29, 4, 25); ctx.globalAlpha /= 0.55;
  ctx.fillStyle = c.deep; ctx.globalAlpha *= 0.5; ctx.fillRect(6, -29, 6, 25); ctx.globalAlpha /= 0.5;
  // le rouleau de fil est rond : reflet à gauche, ombre qui tourne à droite, ombre de la joue du haut
  { const ga = ctx.globalAlpha, g = ctx.createLinearGradient(-12, 0, 12, 0); g.addColorStop(0, 'rgba(24,10,40,0.42)'); g.addColorStop(0.2, 'rgba(24,10,40,0)'); g.addColorStop(0.32, 'rgba(255,240,214,0.34)'); g.addColorStop(0.46, 'rgba(255,240,214,0)'); g.addColorStop(0.66, 'rgba(24,10,40,0.08)'); g.addColorStop(1, 'rgba(24,10,40,0.6)');
    ctx.fillStyle = g; ctx.fillRect(-12, -29, 24, 25); ctx.fillStyle = 'rgba(24,10,40,0.34)'; ctx.fillRect(-12, -29, 24, 2.6); ctx.globalAlpha = ga; }
  ctx.strokeStyle = c.deep; ctx.lineWidth = 0.8; ctx.globalAlpha *= 0.4;
  for(let k = 0; k < 9; k++){ const ly = -27.5 + k * 2.7; ctx.beginPath(); ctx.moveTo(-12, ly + 0.9); ctx.lineTo(12, ly); ctx.stroke(); }
  ctx.restore();
  // le bout de fil
  ctx.strokeStyle = c.light; ctx.lineWidth = 1.3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(11, -22); ctx.bezierCurveTo(17, -18, 13, -12, 16, -6); ctx.stroke();
  const jg = ctx.createLinearGradient(-15, 0, 15, 0); jg.addColorStop(0, shade(joue, -0.12)); jg.addColorStop(0.3, shade(joue, 0.22)); jg.addColorStop(0.6, joue); jg.addColorStop(1, shade(joue, -0.42));
  for(const jy of [-34, -5]){ rr(-15, jy, 30, 5, 1.8); ctx.fillStyle = jg; ctx.fill(); ctx.strokeStyle = bord; ctx.lineWidth = 1.2; ctx.stroke(); }
  ctx.fillStyle = 'rgba(255,240,210,0.35)'; ctx.fillRect(-13, -33, 22, 1);
}
// v0.10.01 (fluidité) : une bobine posée (still) est cuite avec sa petite inclinaison : plus d'image tournée à chaque
// image pour toute l'étagère ; celle qui bouge (choisie, ou qui arrive) garde l'image droite, tournée au besoin
function bobbinSkin(j, open, q, still, draw){
  if(!still){ cachedSkin('bob' + j, open ? '1' : '0', q.x - 18, q.y - 36, 36, 39, 3, draw); return; }
  const turn = a => { ctx.translate(q.x, q.y); ctx.rotate(a); ctx.translate(-q.x, -q.y); };
  ctx.save(); turn(-q.a);
  cachedSkin('bobPosee' + j, open ? '1' : '0', q.x - 21, q.y - 39, 42, 45, 3, () => { turn(q.a); draw(); });
  ctx.restore();
}
// l'aiguille piquée dans la bobine portée
function bobbinNeedle(){
  ctx.save(); ctx.rotate(-0.55);
  ctx.strokeStyle = '#3d3a48'; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-2, -16); ctx.lineTo(-2, -42); ctx.stroke();
  ctx.strokeStyle = '#e6e2ee'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(-2, -16); ctx.lineTo(-2, -42); ctx.stroke();
  ctx.fillStyle = '#3d3a48'; ctx.fillRect(-2.4, -40, 0.8, 3);   // le chas
  ctx.restore();
}
// l'étiquette sous la bobine : papier épinglé au chant de la planche (nom) ou étiquette de prix nouée par une ficelle
// v0.10.01 (fluidité) : gardée en image (une par bobine), refaite seulement quand son texte ou sa couleur change
function lookLabel(s, j, q, open, f){
  cachedSkin('etiquette' + j, `${open}|${f}|${INTRO.fontsOk}`, q.x - 36, q.y - 8, 72, 28, 0, () => lookLabelDraw(s, j, q, open, f));
}
function lookLabelDraw(s, j, q, open, f){
  const priced = !open && (s.price || s.gems), text = priced ? (s.price ? s.price + ' {i:coin}' : s.gems + ' {i:gem}') : s.name;
  const w = Math.ceil(txtIcW(text, 9.5, 700)) + (priced ? 15 : 10), y = q.y + 3;
  ctx.save(); ctx.translate(q.x, y); ctx.rotate((hash(j * 7 + 11) - 0.5) * 0.12);
  const paper = f ? PAL.jaune : open ? PAL.creme : priced ? '#e6d6b4' : '#7d7590', ink = open || priced || f ? PAL.encre : '#2a2438';
  if(priced){
    // étiquette de prix : bout pointu à gauche, un œillet, la ficelle qui monte jusqu'au clou de la planche
    const L = -w / 2, R = w / 2;
    ctx.strokeStyle = '#d9c7a0'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(L + 5, 5.5); ctx.quadraticCurveTo(L + 1, -3, L + 8, -6.5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(L, 5.5); ctx.lineTo(L + 5, 0); ctx.lineTo(R, 0); ctx.lineTo(R, 11); ctx.lineTo(L + 5, 11); ctx.closePath();
    ctx.fillStyle = PAL.ombre; ctx.save(); ctx.translate(1, 1.5); ctx.fill(); ctx.restore();
    ctx.fillStyle = paper; ctx.fill();
    ctx.fillStyle = PAL.ombre; ctx.beginPath(); ctx.arc(L + 5, 5.5, 1.2, 0, TAU); ctx.fill();
    txtIc(text, 3.5, 9, 9.5, ink, 700);
  } else {
    ctx.fillStyle = PAL.ombre; ctx.fillRect(-w / 2 + 1, 1.5, w, 11);
    ctx.fillStyle = paper; ctx.fillRect(-w / 2, 0, w, 11);
    ctx.fillStyle = 'rgba(42,26,6,0.5)'; for(const tx of [-w / 2 + 2.2, w / 2 - 2.2]){ ctx.beginPath(); ctx.arc(tx, 2.2, 0.9, 0, TAU); ctx.fill(); }   // deux punaises, aux coins
    txt(text, 0, 9, 9.5, ink, 700);
  }
  ctx.restore();
}
// la cabine d'essayage : fond en lambris, tringle, deux rideaux de velours retenus par une embrasse (ficelle et pompon)
const CAB = {x:96, w:200, top:100};
function drawCabinBack(px, py){
  const {x, w, top} = CAB;
  cachedSkin('lookCabineFond', `${w}|${py}`, x, top, w, py - top + 4, 8, () => {
    hardShadow(x + 6, top, w - 12, py - top, 3, 4);
    ctx.fillStyle = '#2b1c13'; ctx.fillRect(x + 6, top, w - 12, py - top);
    for(let lx = x + 18, k = 0; lx < x + w - 8; lx += 15 + hash(k * 5 + 1) * 3, k++){ ctx.fillStyle = PAL.fente; ctx.fillRect(lx, top, 1.5, py - top); ctx.fillStyle = 'rgba(255,214,160,0.035)'; ctx.fillRect(lx + 1.5, top, 1, py - top); }
    // la lampe éclaire le haut du lambris ; les rideaux font de l'ombre sur les côtés, l'estrade reçoit une nappe douce
    { const g = ctx.createRadialGradient(px + 26, top - 8, 8, px + 26, top - 8, 190); g.addColorStop(0, 'rgba(255,190,108,0.42)'); g.addColorStop(0.4, 'rgba(255,170,90,0.17)'); g.addColorStop(1, 'rgba(20,8,26,0.38)'); ctx.fillStyle = g; ctx.fillRect(x + 6, top, w - 12, py - top); }
    for(const sd of [0, 1]){ const a = sd ? x + w - 6 : x + 6, b = sd ? a - 52 : a + 52, g = ctx.createLinearGradient(a, 0, b, 0); g.addColorStop(0, 'rgba(14,6,18,0.7)'); g.addColorStop(1, 'rgba(14,6,18,0)'); ctx.fillStyle = g; ctx.fillRect(Math.min(a, b), top, 52, py - top); }
    // la plinthe
    ctx.fillStyle = PAL.boisFonce; ctx.fillRect(x + 6, py - 14, w - 12, 14);
    ctx.fillStyle = 'rgba(255,214,160,0.06)'; ctx.fillRect(x + 6, py - 14, w - 12, 1);
  });
}
function cabinCurtain(x0, top, bot, w, side){
  // side = 1 : rideau de gauche (resserré vers la gauche), -1 : de droite
  const tie = top + (bot - top) * 0.52, nar = w * 0.42, ex = side > 0 ? x0 : x0 + w;
  const out = side > 0 ? x0 + w : x0, mid = ex + side * nar, foot = ex + side * w * 0.78;
  ctx.beginPath(); ctx.moveTo(ex, top); ctx.lineTo(out, top);
  ctx.bezierCurveTo(out, top + 40, mid + side * 4, tie - 30, mid, tie);
  ctx.bezierCurveTo(mid + side * 2, tie + 40, foot, bot - 40, foot + side * 3, bot);
  ctx.lineTo(ex, bot); ctx.closePath();
  ctx.fillStyle = PAL.ombre; ctx.save(); ctx.translate(side * 3, 0); ctx.fill(); ctx.restore();
  ctx.fillStyle = '#6e2236'; ctx.fill();
  ctx.save(); ctx.clip();
  // les plis : des bandes plus sombres et un filet clair, qui suivent le resserrement
  for(let k = 0; k < 5; k++){
    const u = (k + 0.5) / 5, tx = ex + side * w * u, mx2 = ex + side * nar * u, bx = ex + side * w * 0.78 * u;
    ctx.strokeStyle = k % 2 ? '#4a1424' : '#561a2c'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(tx, top); ctx.quadraticCurveTo(tx, tie - 30, mx2, tie); ctx.quadraticCurveTo(mx2, tie + 40, bx, bot); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,170,180,0.13)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(tx + side * 4, top); ctx.quadraticCurveTo(tx + side * 4, tie - 30, mx2 + side * 2, tie); ctx.quadraticCurveTo(mx2 + side * 2, tie + 40, bx + side * 4, bot); ctx.stroke();
  }
  // le velours : lumière chaude en haut, plis resserrés sous l'embrasse, bas dans l'ombre
  { const g = ctx.createLinearGradient(0, top, 0, bot); g.addColorStop(0, 'rgba(20,6,20,0.45)'); g.addColorStop(0.07, 'rgba(255,170,120,0.26)'); g.addColorStop(0.4, 'rgba(255,150,120,0.05)'); g.addColorStop(0.5, 'rgba(20,6,20,0.34)'); g.addColorStop(0.62, 'rgba(255,150,120,0.08)'); g.addColorStop(1, 'rgba(20,6,20,0.55)'); ctx.fillStyle = g; ctx.fillRect(x0 - 4, top, w + 8, bot - top); }
  { const g = ctx.createLinearGradient(ex, 0, out, 0); g.addColorStop(0, 'rgba(20,6,20,0.5)'); g.addColorStop(0.7, 'rgba(20,6,20,0)'); ctx.fillStyle = g; ctx.fillRect(x0 - 4, top, w + 8, bot - top); }
  ctx.restore();
  // l'embrasse : une ficelle couleur mie et son pompon
  ctx.strokeStyle = PAL.mie; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ex - side * 2, tie - 2); ctx.quadraticCurveTo(ex + side * nar * 0.6, tie + 5, mid + side * 3, tie - 1); ctx.stroke();
  ctx.fillStyle = PAL.croute; rr(mid + side * 2 - 3, tie + 1, 6, 10, 2); ctx.fill();
  ctx.fillStyle = PAL.mie; rr(mid + side * 2 - 3, tie, 6, 4, 2); ctx.fill();
}
function drawCabinFront(px, py){
  const {x, w, top} = CAB;
  cachedSkin('lookCabineRideaux', `${w}|${py}`, x - 8, top - 8, w + 16, py - top + 12, 8, () => {
    cabinCurtain(x, top + 4, py - 2, 40, 1);
    cabinCurtain(x + w - 40, top + 4, py - 2, 40, -1);
    // la tringle et ses anneaux
    ctx.fillStyle = PAL.ombre; ctx.fillRect(x - 6, top + 2, w + 12, 4);
    ctx.fillStyle = PAL.croute; rr(x - 6, top - 1, w + 12, 5, 2.5); ctx.fill();
    ctx.fillStyle = PAL.mieClair; ctx.fillRect(x - 4, top - 0.5, w + 8, 1);
    for(const ax of [x - 6, x + w + 6]){ ctx.fillStyle = PAL.croute; ctx.beginPath(); ctx.arc(ax, top + 1.5, 4, 0, TAU); ctx.fill(); ctx.fillStyle = PAL.mie; ctx.beginPath(); ctx.arc(ax - 1, top + 0.5, 1.6, 0, TAU); ctx.fill(); }
    for(let k = 0; k < 8; k++){ const ax = k < 4 ? x + 4 + k * 10 : x + w - 4 - (k - 4) * 10; ctx.strokeStyle = PAL.mie; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.ellipse(ax, top + 2, 2.6, 4, 0, 0, TAU); ctx.stroke(); }
  });
}
// la voix de XELIAX (01d) : une étiquette de papier au-dessus de la cabine, avec sa touche et un interrupteur
function drawVoixBouton(x, y, act){
  const on = !!SET.voix, w = 184, h = 26, x0 = x - w / 2, y0 = y - h / 2;
  ctx.fillStyle = PAL.ombre; rr(x0 + 2, y0 + 3, w, h, 4); ctx.fill();
  ctx.fillStyle = PAL.creme; rr(x0, y0, w, h, 4); ctx.fill();
  keycap('V', x0 + 7, y + 3.5);
  txt('XELIAX parle', x0 + 31, y + 4.4, 12.5, PAL.encre, 700, 'left');
  txt(on ? 'oui' : 'non', x0 + w - 43, y + 4.2, 11.5, on ? PAL.olive : '#5f4b30', 700, 'right');
  rr(x0 + w - 37, y - 6.5, 29, 13, 6.5); ctx.fillStyle = on ? PAL.olive : '#8a7a62'; ctx.fill();
  ctx.beginPath(); ctx.arc(x0 + w - (on ? 15 : 30), y, 5, 0, TAU); ctx.fillStyle = '#fffaf0'; ctx.fill();
  if(act) hit(x0, y0, w, h, {id:'voix', click:voixBascule});
}
function drawLook(act){
  navHeader(PAGE_NAME.look, 'Paramètres', act);
  const cur = skinOf(), foc = SKINS[menu.sel.look] || cur, focOpen = skinOpen(foc);
  const px = 196, py = 292;
  // la cabine d'essayage ; XELIAX pose sur son estrade en bois
  drawCabinBack(px, py);
  if(foc.legend) legendRaysAt(px, py);   // couleur légendaire : la couronne de rayons, derrière les rideaux
  drawCabinFront(px, py);
  cachedSkin('lookEstrade', '', px - 78, py - 14, 156, 42, 2, () => {
    ctx.fillStyle = PAL.ombre; ctx.beginPath(); ctx.ellipse(px, py + 9, 75, 14, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = PAL.boisFonce; ctx.fillRect(px - 74, py + 3, 148, 5); ctx.beginPath(); ctx.ellipse(px, py + 8, 74, 14, 0, 0, TAU); ctx.fill();
    const g = ctx.createRadialGradient(px + 14, py - 4, 6, px, py + 3, 76); g.addColorStop(0, '#8a5a32'); g.addColorStop(0.5, '#59381f'); g.addColorStop(1, '#2f1d11');
    ctx.save(); ctx.beginPath(); ctx.ellipse(px, py + 3, 74, 14, 0, 0, TAU); ctx.fillStyle = g; ctx.fill(); ctx.clip();
    ctx.fillStyle = 'rgba(16,8,8,0.35)'; for(let k = -4; k <= 4; k++) ctx.fillRect(px + k * 17 + (hash(k + 9) - 0.5) * 5, py - 12, 1, 30);
    ctx.restore();
    ctx.beginPath(); ctx.ellipse(px, py + 3, 74, 14, 0, 0, TAU); ctx.strokeStyle = '#1d110b'; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,214,160,0.3)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(px, py + 4.4, 73, 13.6, 0, 0.25, Math.PI - 0.25); ctx.stroke();
  });
  { const o = 1 - 0.4 * Math.sin(titleHero.hop * Math.PI); ctx.fillStyle = 'rgba(14,6,18,0.5)'; ctx.beginPath(); ctx.ellipse(px - 5, py + 2, 44 * o, 7 * o, 0, 0, TAU); ctx.fill(); }
  if(foc.legend){
    // l'étiquette « Couleur rare » pend à la tringle par deux ficelles
    ctx.strokeStyle = '#d9c7a0'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(px - 40, CAB.top + 3); ctx.lineTo(px - 40, CAB.top + 14); ctx.moveTo(px + 40, CAB.top + 3); ctx.lineTo(px + 40, CAB.top + 14); ctx.stroke();
    legendTag(px, CAB.top + 12);
  }
  const hop = Math.sin(titleHero.hop * Math.PI) * 18;
  // v62 : une couleur pas encore obtenue ne se montre jamais en clair : XELIAX en ombre grise, avec un cadenas
  // (le contour aussi est gris : skinShadow garde la forme de l'accessoire, pas ses couleurs)
  ctx.save(); uiLookPreview(px, py);   // v63 : rebond au changement de couleur, tour sur lui-même à l'achat, cadenas qui tremble
  drawHero(titleHero, px, py - hop, 3.7, focOpen ? {skin:foc} : {tint:'#3a3552', skin:skinShadow(foc)});
  if(!focOpen){ padlock(px, py - 44 - hop, 1.9, PAL.creme); if(!foc.legend) heading('?', px + 2, py - 150, 30, PAL.jaune); }   // (légendaire : l'étiquette « Couleur rare » est à sa place)
  ctx.restore();
  drawVoixBouton(px, 79, act);
  // l'étagère de la mercerie
  drawLookShelf();
  txtIc(`{i:coin} ${nb(Math.round(UIA.bank === null ? save.bank : UIA.bank), 'pièce')}      {i:gem} ${nb(Math.round(UIA.gems === null ? gemCount() : UIA.gems), 'gemme')}`, LOOK.sx + LOOK.sw / 2, LOOK.top + 14.5, 11.5, PAL.creme, 700);   // v63 : les compteurs défilent
  SKINS.forEach((s, j) => {
    const q = lookSlot(j), open = skinOpen(s), on = s.id === cur.id, f = j === menu.sel.look;
    // les bobines arrivent en cascade (petit « pop »), celle qu'on choisit rebondit dans sa case encadrée de jaune
    const pk = uiIn(j, 'look', 1.1, 12), bo = f ? uiBoing(uiSelAge('swatch', j), 0.1) : 1, ps = pk < 1 ? easeOutBack(pk) : bo;
    if(f){
      const fw = 46 * bo, fh = 39 * bo;
      rr(q.x - fw / 2, q.y - 18.5 - fh / 2, fw, fh, 5); ctx.fillStyle = 'rgba(255,214,160,0.16)'; ctx.fill();
      ctx.strokeStyle = PAL.jaune; ctx.lineWidth = 2.5; ctx.stroke();
    }
    ctx.save(); ctx.globalAlpha *= clamp(pk * 2, 0, 1);
    ctx.translate(q.x, q.y); ctx.rotate(f ? 0 : q.a); ctx.scale(ps, ps); ctx.translate(-q.x, -q.y);
    const c = open ? s : skinGrey(s);   // v62 : pas obtenue = la couleur grisée, sous un cadenas
    bobbinSkin(j, open, q, !f && pk >= 1, () => {
      ctx.translate(q.x, q.y); bobbinDraw(c, s.legend, s.ghost && open);
      if(!open){ ctx.fillStyle = 'rgba(14,9,34,0.38)'; ctx.fillRect(-12, -29, 24, 25); }
    });
    if(!open) padlock(q.lx + uiShakeX('skin' + j), q.ly, 0.62);
    if(on){ ctx.save(); ctx.translate(q.x, q.y); bobbinNeedle(); ctx.restore(); }
    if(s.legend) newSparkle(q.x + 15, q.y - 34, 0.6);
    ctx.restore();
    ctx.save(); ctx.globalAlpha *= clamp(pk * 2, 0, 1); lookLabel(s, j, q, open, f); ctx.restore();
    if(act) hit(q.x - 26, q.y - 40, 52, 56, {id:'skin' + j, click:() => lookClick(j), hover:() => { menu.sel.look = j; }});
  });
  // la fiche de la couleur : un papier crème sous l'étagère (nom, ce qu'elle a de spécial, comment l'avoir)
  const fx = LOOK.sx + 6, fy = 268, fw = LOOK.sw - 12, fh = 50;
  ctx.save(); ctx.translate(fx + fw / 2, fy); ctx.rotate(-0.008); ctx.translate(-(fx + fw / 2), -fy);
  ctx.fillStyle = PAL.ombre; ctx.fillRect(fx + 2, fy + 3, fw, fh);
  ctx.fillStyle = PAL.creme; ctx.fillRect(fx, fy, fw, fh);
  ctx.fillStyle = 'rgba(168,106,31,0.25)'; ctx.fillRect(fx + 10, fy + 23, fw - 20, 1);
  heading(foc.name, fx + 12, fy + 18, 16, PAL.encre, 'left', false);
  const status = focOpen ? (foc.id === cur.id ? 'Portée' : '') : foc.price ? `${foc.price} {i:coin}` : foc.gems ? `${foc.gems} {i:gem}` : 'Secrète';
  if(status) txtIc(status, fx + fw - 12, fy + 17.5, 12, focOpen ? PAL.olive : PAL.croute, 800, 'right');
  const hint = focOpen ? '' : skinHint(foc);
  if(foc.desc) txt(foc.desc, fx + 12, fy + (hint ? 34 : 39), 11, '#5f4b30', 600, 'left');
  if(hint) txt(hint, fx + 12, fy + (foc.desc ? 46 : 39), 11, '#8f3420', 600, 'left');
  else if(!foc.desc) txt('Une couleur de base, toujours là.', fx + 12, fy + 39, 11, '#5f4b30', 600, 'left');
  ctx.restore();
  const buy = !focOpen && !demoOn() && (foc.price ? save.bank >= foc.price : foc.gems && gemCount() >= foc.gems);   // seulement si on peut vraiment l'avoir
  promptLine([{key:'◀'}, {key:'▶'}, {key:'▲'}, {key:'▼'}, {text:'changer de couleur'}, ...(buy ? [{gap:10}, {key:'Espace'}, {text:foc.price ? 'acheter' : 'débloquer'}] : []), {gap:10}, {key:'Échap'}, {text:'retour'}], 338, PAL.texte2);
}
// page Commandes : chaque action a une touche lettre qu'on peut changer (+ des touches fixes)
const KEY_ROWS = [
  {id:'left', label:'Aller à gauche', fixed:['◀']}, {id:'right', label:'Aller à droite', fixed:['▶']},
  {id:'jump', label:'Sauter, double saut', fixed:['Espace', '▲']}, {id:'shoot', label:'Tirer (garder : super tir)', fixed:[]},
  {id:'dash', label:'Dash (▲ ▼ : diagonale)', fixed:['Maj']}, {id:'talk', label:'Parler', fixed:['▼']},
  {id:'pause', label:'Pause', fixed:['Échap']},
];
// v63 : les boutons de la manette d'une ligne : celui choisi par le joueur (SET.padKeys), puis un bouton d'appoint
// encore libre (LB pour tirer, RB pour le dash, Start pour la pause) ; ◀ ▶ = stick gauche ou croix, fixes
function padRowCaps(r){
  if(!(r.id in PAD_DEF)) return r.fixed.map(k => CAP_PAD[k] && STICK_DIR[CAP_PAD[k].slice(1)] ? CAP_PAD[k] : k);   // v0.10 : ◀ ▶ = le joystick
  const used = Object.values(SET.padKeys), main = padBtn(r.id);
  return [main, ...PAD_CODE.filter(c => c !== main && PAD_SPARE[c] === r.id && !used.includes(PAD_BTN[c])).slice(0, 1)].map(c => '@' + c);
}
// v54 : keyRows() = seulement les actions déjà reçues (pas de dash avant de l'avoir), voir 02b_pouvoirs_vus.js
// v63 : deux colonnes, Clavier (col 0) et Manette (col 1) ; la dernière ligne remet les touches ou les boutons de départ
function controlsActivate(j, col){
  const rows = keyRows();
  if(col === undefined) col = menu.ctrlCol ? 1 : 0;
  if(menu.padWait){ padBindCancel(); return; }   // un clic pendant l'attente d'un bouton : on annule
  menu.sel.controls = j; menu.ctrlCol = col;
  if(j >= rows.length){
    if(col === 1){ padKeysReset(); return; }
    SET.keys = Object.assign({}, KEY_DEF); persist(); menu.bindWait = null;
    showToast('Touches de départ remises', 90); SFX.menu(); return;
  }
  const r = rows[j];
  if(col === 1){
    menu.bindWait = null;
    if(!(r.id in PAD_DEF)){ showToast('Le stick gauche et la croix servent toujours à bouger', 110); SFX.menu(); return; }
    if(!PAD.ids.size){ showToast('Branche une manette pour changer ses boutons', 110); SFX.hurt(); return; }
    menu.padWait = r.id; menu.padWaitT = 0; PAD.waitB = false; SFX.menu(); return;
  }
  menu.bindWait = r.id; SFX.menu();
}
// la touche appuyée devient celle de l'action choisie (Échap annule) ; si une autre action l'avait, elles échangent
function bindKey(key){
  const a = menu.bindWait; menu.bindWait = null;
  if(key === 'Escape'){ SFX.menu(); return; }
  const k = key.toLowerCase(), rows = keyRows(), name = id => (rows.find(r => r.id === id) || {}).label;
  if(k.length !== 1 || k === ' '){ showToast('Choisis une lettre ou un chiffre', 100); SFX.hurt(); return; }
  if(k === 'm'){ showToast('M sert à couper le son : choisis une autre touche', 110); SFX.hurt(); return; }
  const other = Object.keys(SET.keys).find(o => o !== a && SET.keys[o] === k);
  if(other) SET.keys[other] = SET.keys[a];
  SET.keys[a] = k; persist(); SFX.coin();
  showToast(other && name(other) ? `${name(a)} : ${k.toUpperCase()} (échangée avec « ${name(other)} »)` : `${name(a)} : touche ${k.toUpperCase()}`, 130);
}
function drawControls(act){
  navHeader(PAGE_NAME.controls, menu.pauseKeys ? 'Pause' : 'Paramètres', act);
  const rows = keyRows(), x = 120, y = 84, w = 400, rh = 25, n = rows.length + 1, h = n * rh;
  const fs = clamp(menu.sel.controls || 0, 0, n - 1), col = menu.ctrlCol ? 1 : 0;
  const cx = [x + 228, x + 362], split = x + 295;   // centres des colonnes Clavier et Manette, et leur frontière
  const padIn = PAD.ids.size > 0, waiting = menu.bindWait || menu.padWait;
  txt('Clavier', cx[0], y - 8, 11, col === 0 ? PAL.jaune : PAL.texte2, 600);
  { const t = padIn && PAD.kind === 'ps' ? 'Manette PlayStation' : 'Manette';
    ctx.font = `600 11px ${FU}`; const tw = ctx.measureText(t).width;
    txt(t, Math.min(cx[1], x + w - tw / 2), y - 8, 11, col === 1 ? PAL.jaune : PAL.texte2, 600); }   // un titre long ne dépasse pas du panneau
  woodBoard(x, y, w, h, 7, rh, 'bois:commandes');   // v63 (menus) : le même panneau en planches que les Paramètres
  { const hy = y + uiHl('list:controls', fs * rh);   // v63 : le surligneur glisse d'une ligne à l'autre
    ctx.save(); rr(x, y, w, h, 7); ctx.clip();
    ctx.fillStyle = 'rgba(255,214,160,0.09)'; ctx.fillRect(x, hy + 1, w, rh - 1.5);
    ctx.restore();
    rowMarker(x + 8, hy + rh / 2, 0.8); }
  // la case choisie : un cadre autour de sa première touche (jaune ; couleur mie pendant l'attente)
  const box = (fx, fy, fw, wait) => { rr(fx - 3, fy - 13, fw + 6, 25, 7); ctx.strokeStyle = wait ? PAL.mie : PAL.jaune; ctx.lineWidth = 2; ctx.stroke(); };
  // une rangée de touches dessinées centrée en c (la première en entier, les autres un peu effacées) ; renvoie [x, largeur] de la première
  const capRow = (caps, c, cy, alpha) => {
    const ws = caps.map(capW), tot = ws.reduce((a, b) => a + b, 0) + (caps.length - 1) * 5;
    let kx = c - tot / 2; const first = [kx, ws[0]];
    caps.forEach((k, m) => { ctx.save(); ctx.globalAlpha *= (m > 0 ? 0.7 : 1) * alpha; keycap(k, kx, cy + 4); ctx.restore(); kx += ws[m] + 5; });
    return first;
  };
  const blink = Math.floor(frame / 20) % 2 ? '…' : '?';
  for(let j = 0; j < n; j++){
    const ry = y + j * rh, cy = ry + rh / 2, r = rows[j];
    if(act) for(const c of [0, 1]){
      const hx = c ? split : x, hw = c ? x + w - split : split - x;
      hit(hx, ry, hw, rh, {id:'key:' + j + ':' + c, click:() => controlsActivate(j, c), hover:() => { if(!waiting){ menu.sel.controls = j; menu.ctrlCol = c; } }});
    }
    ctx.save(); uiSlideIn(uiIn(j, 'controls', 1.6, 12), 18);   // v63 : les lignes arrivent en cascade
    if(!r){
      // dernière ligne : remettre au départ les touches (colonne Clavier) ou les boutons (colonne Manette)
      txt('Remettre au départ', x + 18, cy + 4.5, 13, j === fs ? PAL.jaune : PAL.mie, 600, 'left');
      ['les touches', 'les boutons'].forEach((t, c) => {
        const on = j === fs && c === col && !waiting;
        ctx.font = `600 12px ${FU}`; const tw = ctx.measureText(t).width;
        if(on) box(cx[c] - tw / 2 - 4, cy, tw + 8, false);
        txt(t, cx[c], cy + 4, 12, on ? PAL.jaune : PAL.mie, 600);
      });
      ctx.restore(); continue;
    }
    txt(r.label, x + 18, cy + 4.5, 13, j === fs ? PAL.jaune : PAL.creme, 600, 'left');
    // colonne Clavier : la lettre choisie, puis les touches fixes
    const kWait = menu.bindWait === r.id, pWait = menu.padWait === r.id;
    const k0 = capRow([kWait ? blink : keyName(r.id), ...r.fixed], cx[0], cy, 1);
    if(kWait || (j === fs && col === 0 && !waiting)) box(k0[0], cy, k0[1], kWait);
    // colonne Manette : le bouton choisi (effacé sans manette branchée : on le voit, sans pouvoir le changer)
    const fixedPad = !(r.id in PAD_DEF);
    const p0 = capRow(pWait ? [blink] : padRowCaps(r), cx[1], cy, padIn && !fixedPad ? 1 : 0.6);
    if(pWait) box(p0[0], cy, p0[1], true);
    else if(j === fs && col === 1 && !waiting && !fixedPad) box(p0[0], cy, p0[1], false);
    ctx.restore();
  }
  // v0.10 : « couper le son » avec sa touche dessinée, comme partout ; rien à couper au clavier quand on joue à la manette
  const mute = t => promptLine([{key:'M'}, {text:'couper le son'}, {gap:14}, {text:t}], y + h + 22, PAL.texte2);
  const foot = menu.bindWait ? 'Appuie sur la nouvelle touche… (Échap pour annuler)'
    : menu.padWait ? `Appuie sur le nouveau bouton… ${Math.max(1, Math.ceil((360 - menu.padWaitT) / 60))} s  (garde ${padName('b')} ou Échap pour annuler)`
    : PAD.on ? `Le stick et la croix font bouger ; dans les menus, ${padName('a')} valide et ${padName('b')} revient` : '';
  if(foot) txt(foot, W / 2, y + h + 20, 12.5, waiting ? PAL.mie : PAL.texte2, 500);
  else mute(padIn ? '◀ ▶ pour passer aux boutons de la manette' : 'Branche une manette pour changer ses boutons');
  if(!waiting) promptLine([{key:'▲'}, {key:'▼'}, {key:'◀'}, {key:'▶'}, {text:'choisir'}, {gap:8}, {key:'Espace'}, {text:col ? 'changer le bouton' : 'changer la touche'}, {gap:8}, {key:'Échap'}, {text:'retour'}], 338, PAL.texte2);
}
// les boss des crédits : on appelle les vraies fonctions de dessin avec un faux boss au repos (phase 1, sans flash) ;
// le joueur est déplacé le temps du dessin (les yeux regardent droit devant) et fxTick coupé (aucune particule)
const CRED_SIL = {};
toilesGardees(() => { for(const k in CRED_SIL) delete CRED_SIL[k]; });
function drawCreditBoss(mode, x, y, sc, hidden){
  const w = {slime:64, swoop:56, arena:40, gecko:40, yeti:52, magpie:48}[mode], h = {slime:48, swoop:40, arena:40, gecko:40, yeti:54, magpie:40}[mode];
  if(hidden){
    // saison 2 pas encore révélée : la vraie silhouette du boss, en ombre (peinte une seule fois), et un point d'interrogation
    const R = 80;
    let c = CRED_SIL[mode];
    if(!c){
      c = CRED_SIL[mode] = document.createElement('canvas'); c.width = c.height = R * 8;
      const keep = ctx, g = toileCtx(c);
      ctx = g; g.setTransform(4, 0, 0, 4, R * 4, R * 6);
      try { drawCreditBoss(mode, 0, 0, sc, false); } finally { ctx = keep; }
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-in'; g.fillStyle = '#0b0620'; g.fillRect(0, 0, c.width, c.height);
    }
    ctx.drawImage(c, x - R, y - R * 1.5, R * 2, R * 2);
    txt('?', x, y - (mode === 'gecko' ? 2 : mode === 'magpie' ? -8 : 18), 24, PAL.texte3, 600); return;
  }
  ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc);
  const b = {mode, w, h, x:-w / 2, y:-h, alive:true, appear:1, phase:1, hp:9, maxHp:9, enrage:0, inv:0, hitT:0, shieldT:0, t:frame, face:1, squash:0, onGround:true, state:'hover', side:-1, rdir:1,
    shots:0, shL:0, shR:0, stT:0, fireT:99, vx:0, vy:0, warn:[], noShadow:true};
  if(mode === 'slime') b.squash = 0.06 * Math.sin(frame * 0.05);
  else if(mode === 'swoop' || mode === 'arena'){ b.y = -h * 1.5 + Math.sin(frame * 0.05 + (mode === 'arena' ? 1.5 : 0)) * 4; }
  else if(mode === 'gecko'){ b.state = 'drop'; b.y = -h * 0.7; }
  else if(mode === 'yeti') b.state = 'idle';
  else if(mode === 'magpie'){ b.y = -20; b.lost = true; }
  const px = player.x, py = player.y, ft = fxTick;
  player.x = x + 400; player.y = y - 10; fxTick = false;
  try { if(mode === 'slime') drawSlime(b); else if(mode === 'swoop') drawSwoop(b); else if(mode === 'arena') drawEyeBoss(b); else if(mode === 'gecko') drawGecko(b); else if(mode === 'magpie') drawMagpie(b); else drawYeti(b); }
  finally { player.x = px; player.y = py; fxTick = ft; ctx.restore(); }
}
function drawCreditItem(c, cy, act){
  if(c.k === 'logo'){
    heading('L\'aventure', W / 2, cy - 22, 20, '#f3ead6');
    heading('spécifique', W / 2, cy + 18, 40, '#ffffff');
    drawFicelle(W / 2 + 3, cy + 32, 170, -0.015, false, 7);
  } else if(c.k === 'small') txt(c.t, W / 2, cy + 4, 12.5, PAL.texte2, 600);
  else if(c.k === 'name'){
    // passe 2 : plus de halo qui respire ni d'étoiles en orbite : le contour épais suffit, et un seul éclat au coin
    outlined('xeliax9', W / 2, cy + 15, 46, '#ffd54a', '#5a3a00', 6);
    newSparkle(W / 2 + 90, cy - 16, 1.1);
    if(act) hit(W / 2 - 96, cy - 28, 192, 56, {id:'name', click:(x, y) => creditsTap(x, y)});
  } else if(c.k === 'role'){
    txt(c.r, W / 2, cy - 7, 12, PAL.texte2, 500);
    txt(c.w, W / 2, cy + 14, 17, '#ffffff', 600);
  } else if(c.k === 'line') txt(c.t, W / 2, cy + 5, 17, '#ffffff', 600);
  else if(c.k === 'hero'){
    drawHero(creditsHero, W / 2, cy + 36, 2.7, {});
    txt('XELIAX, dans son propre rôle', W / 2, cy + 58, 13.5, '#f3ead6', 600);
  } else if(c.k === 'friends'){
    txt('Les amis', W / 2, cy - 46, 12, PAL.texte2, 500);
    const names = ['Mamie Farine', 'Gaston', 'Olivia', 'Maître Levain'];
    creditNpcs.forEach((n, j) => {
      const x = W / 2 + (j - 1.5) * 96;
      drawNpc(n, x, cy + 22, 1.7, false, j < 2 ? 1 : -1);
      txt(names[j], x, cy + 44, 12.5, '#ffffff', 600);
    });
  } else if(c.k === 'villains'){
    txt('Les méchants', W / 2, cy - 74, 12, PAL.texte2, 500);
    [['slime', 'Le Roi Gluant', 1.25], ['swoop', 'Le Gardien', 1.05], ['arena', 'Le Seigneur Pourpre', 1.15]].forEach(([m, n, sc], j) => {
      const x = W / 2 + (j - 1) * 200;
      drawCreditBoss(m, x, cy + 32, sc, false);
      txt(n, x, cy + 62, 14, '#ffffff', 600);
    });
  } else if(c.k === 'villains2'){
    const shown = s2Ouverte();
    [['gecko', 'Le Gecko Géant', 1.45], ['yeti', 'Le Yéti des Glaces', 1.0]].forEach(([m, n, sc], j) => {
      const x = W / 2 + (j ? 110 : -110);
      drawCreditBoss(m, x, cy + (m === 'gecko' ? 10 : 22), sc, !shown);
      txt(shown ? n : '???', x, cy + 46, 14, shown ? '#ffffff' : PAL.texte3, 600);
    });
  } else if(c.k === 'magpie'){
    // v0.10.01 : comme le Gecko et le Yéti : une ombre et « ??? » tant que la saison 2 n'est pas là
    const shown = s2Ouverte();
    drawCreditBoss('magpie', W / 2, cy - 14 + (shown ? Math.sin(frame * 0.06) * 4 : 0), 1.2, !shown);
    txt(shown ? 'Et La Pie Voleuse' : '???', W / 2, cy + 30, shown ? 17 : 14, shown ? '#ffffff' : PAL.texte3, 600);
    if(shown) txt(save.s2Done ? '(elle a fini par rendre la ficelle)' : '(rends-nous la ficelle !)', W / 2, cy + 48, 12, PAL.texte2, 500);
  } else if(c.k === 'treasure'){
    txt('Et la vraie star', W / 2, cy - 26, 12, PAL.texte2, 500);
    drawFicelle(W / 2, cy, 96, -0.08 + Math.sin(frame * 0.04) * 0.05, true, 12);
    txt('la ficelle aux olives', W / 2, cy + 34, 17, '#ffffff', 600);
  } else if(c.k === 'end'){
    heading('Merci d\'avoir joué', W / 2, cy, 30, '#ffe58a');
    txt('La suite bientôt : XELIAX a encore faim', W / 2, cy + 24, 12.5, PAL.texte2, 500);
  }
}
function drawCredits(act){
  navHeader('', menu.creditsFrom === 'settings' ? 'Paramètres' : 'Accueil', act);
  let y = H + 12 - menu.credY;
  for(const c of CREDITS){
    const cy = y + c.h / 2; y += c.h;
    if(cy < -90 || cy > H + 90) continue;
    const a = clamp(Math.min(cy - 58, H - 52 - Math.max(0, c.h / 2 - 30) - cy) / 40, 0, 1);
    if(a <= 0.01) continue;
    ctx.save(); ctx.globalAlpha *= a;
    drawCreditItem(c, cy, act && a > 0.5);
    ctx.restore();
  }
  if(menu.credY >= credMax() - 1) promptLine([{key:'Échap'}, {text:'revenir'}], 338, PAL.texte2);
  else promptLine([{key:'Espace'}, {text:'plus vite'}], 338, PAL.texte3);
}
function drawBonus(act){
  navHeader(PAGE_NAME.bonus, 'Paramètres', act);
  txt('Un dernier parcours contre la montre.', W / 2, 74, 12.5, PAL.texte2, 500);
  const fx = 128, fy = 88, fw = 384, fh = 214;
  woodBoard(fx, fy, fw, fh, 8, 0, 'bois:bonus');   // v63 (menus) : le dossier secret est un panneau en bois, comme les Paramètres
  BONUS_CH.forEach((i, j) => {
    const cx = W / 2 + (j - (BONUS_CH.length - 1) / 2) * 180, cy = 146, s = j === menu.sel.bonus, c = CHAPTERS[i], open = isUnlocked(i);
    let ax = cx;
    if(s && menu.shakeT > 0) ax += Math.sin(menu.shakeT * 1.7) * menu.shakeT * 0.35;
    drawAppIcon(i, ax, cy - (s ? 3 : 0) + (REDUCED || !s ? 0 : Math.sin(frame * 0.05) * 1.4), 84 * (s ? 1.14 : 1), {sel:s});
    txt(c.name, cx, cy + 68, 14.5, open ? (s ? PAL.jaune : PAL.creme) : PAL.texte3, 600);
    txt(open ? `${c.rooms.length} salles, à battre en ${fmt(c.parTime)}` : lockText(i), cx, cy + 86, 11.5, open ? PAL.texte2 : PAL.tomateClair, 500);
    if(open){
      const got = !!save.goldFicelle, label = `Ficelle dorée : ${got ? 'gagnée' : 'à gagner'}`;
      ctx.font = `600 11.5px ${FU}`; const lw = ctx.measureText(label).width;
      ctx.save(); ctx.globalAlpha *= got ? 1 : 0.45; drawFicelle(cx - lw / 2 - 14, cy + 100, 20, -0.3, false, 4.5, 'gold'); ctx.restore();
      txt(label, cx + 4, cy + 104, 11.5, got ? PAL.jaune : PAL.texte2, 600);
      // v62 : la ficelle dorée débloque deux couleurs, l'Or et le Cristal
      txt(bonusSkinsWon() ? 'Couleur Cristal débloquée' : 'Récompense : la couleur Cristal', cx, cy + 121, 11, bonusSkinsWon() ? PAL.creme : PAL.texte2, 500);
      const best = save.bestCh[i];
      if(best != null) txt(`Record ${fmt(best)}`, cx, cy + 138, 11, PAL.oliveClair, 500);
    }
    if(act) hit(cx - 82, cy - 54, 164, 186, {id:'bonus' + j, click:() => { if(menu.sel.bonus === j) playChapter(i); else { menu.sel.bonus = j; SFX.menu(); } }});
  });
  // v62 : un seul bonus, plus besoin de choisir
  const one = BONUS_CH.length === 1;
  promptLine([...(one ? [] : [{key:'◀'}, {key:'▶'}, {text:'choisir'}, {gap:8}]), {key:'Espace'}, {text:'jouer'}, {gap:8}, {key:'Échap'}, {text:'retour'}], 338, PAL.texte2);
}

// ---------------------------------------------------------------- one menu frame
function drawPageContent(p, ox, act){
  if(ox <= -W || ox >= W) return;
  ctx.save(); ctx.translate(ox, 0);
  if(p === 'home') drawHome(act);
  else if(p === 'chapters') drawChapters(act);
  else if(p === 'look') drawLook(act);
  else if(p === 'controls') drawControls(act);
  else if(p === 'credits') drawCredits(act);
  else if(p === 'bonus') drawBonus(act);
  else drawListPage(p, act);
  ctx.restore();
}
// ---------------------------------------------------------------- l'écran titre s'ouvre sur l'accueil
// v63 : l'ancienne couverture est devenue l'écran titre (13h_demarrage.js). On y entre : la ficelle sous le titre se tend,
// puis les deux moitiés de l'image figée de l'écran titre glissent (le haut monte avec la ficelle, le bas descend),
// sans lumière, et l'accueil apparaît dessous avec sa propre arrivée (menu.introT repart de 0).
// « Animations réduites » : un simple fondu.
function splashHalf(dy, y0, h){
  ctx.save();
  ctx.beginPath(); ctx.rect(-20, y0 + dy, W + 40, h); ctx.clip();   // la découpe suit son morceau
  if(INTRO.snap){ const m = ctx.getTransform(); ctx.setTransform(1, 0, 0, 1, m.e, m.f + dy * m.d); ctx.drawImage(INTRO.snap, 0, 0, canvas.width, canvas.height); }
  else { ctx.translate(0, dy); drawTitleScreen(true); }
  ctx.restore();
}
function drawSplash(){
  const sp = menu.splash; if(!sp) return;
  if(REDUCED){
    ctx.save(); ctx.globalAlpha = 1 - clamp(sp.t / TITLE_FADE, 0, 1);
    splashHalf(0, -20, H + 40); drawFicelle(W / 2 + 4, TITLE_SEAM, 270, -0.015, false, 10);
    ctx.restore();
    return;
  }
  // 0-12 : la ficelle se tend (elle s'allonge et s'amincit) ; 12-44 : les deux moitiés glissent
  const pull = easeOutCubic(clamp(sp.t / 12, 0, 1));
  const e = easeInOutCubic(clamp((sp.t - 12) / (TITLE_OPEN - 12), 0, 1));
  const up = e * (TITLE_SEAM + 40), down = e * (H - TITLE_SEAM + 30);
  splashHalf(-up, -20, TITLE_SEAM + 20);
  splashHalf(down, TITLE_SEAM, H - TITLE_SEAM + 20);
  const wob = Math.sin(sp.t * 0.9) * (1 - pull) * 1.5;
  drawFicelle(W / 2 + 4, TITLE_SEAM - up + wob, 270 + 34 * pull, -0.015 * (1 - pull), false, 10 - 2 * pull);
}
function drawMenu(){
  menu.hits = [];
  let sx = 0, sy = 0;
  if(shake > 0){ sx = shake * Math.sin(frame * 1.7) * 0.6; sy = shake * Math.cos(frame * 2.1) * 0.6; }
  ctx.save(); ctx.translate(sx, sy);
  // v63 : transition courte = la nouvelle page glisse de 56 px en apparaissant, l'ancienne recule de 36 px en s'effaçant
  const moving = menu.t < 1 && menu.from, e = moving ? easeOutCubic(clamp((menu.t * 16 + ALPHA) / 16, 0, 1)) : 1;
  const to = menu.page, from = moving ? menu.from : null;
  const oTo = moving ? menu.dir * 56 * (1 - e) : 0, oFrom = moving ? -menu.dir * 36 * e : 0;
  const homeBg = p => p !== 'chapters';
  if(homeBg(to) || (from && homeBg(from))){
    const dt = homeBg(to) ? PAGE_DIM[to] : 0, df = from && homeBg(from) ? PAGE_DIM[from] : 0;
    const dim = from ? (homeBg(to) && homeBg(from) ? lerp(df, dt, e) : homeBg(to) ? dt : df) : dt;
    drawHomeScene(dim, !from);
    // la lampe des pages à panneau : elle reste en place quand on passe de l'une à l'autre
    const la = p => PAGE_LAMPE.has(p) ? 1 : 0, lk = from ? lerp(la(from), la(to), e) : la(to);
    if(lk > 0.01){ ctx.save(); ctx.globalAlpha *= lk; if(!REDUCED) ctx.translate(0, -30 * (1 - lk)); drawLampe(); ctx.restore(); }
  }
  const faded = (a, f) => { if(a <= 0.003) return; ctx.save(); ctx.globalAlpha *= a; f(); ctx.restore(); };
  if(from === 'chapters') faded(to === 'chapters' ? 1 : 1 - e, () => drawWorldPage(0));
  if(to === 'chapters') faded(from ? e : 1, () => drawWorldPage(0));
  if(from) faded(1 - e, () => drawPageContent(from, oFrom, false));
  faded(from ? e : 1, () => drawPageContent(to, oTo, !moving && fadeDir === 0));
  drawMenuFx();
  ctx.restore();
  drawSplash();
  drawReveal();
  drawOr();
}

function overlayDim(a=0.55){
  if(DIM_BAKED) return;   // v63 (perf) : voile déjà peint dans le calque du jeu figé (render, 14_cartes_controles_boucle.js)
  ctx.fillStyle = `rgba(10,6,28,${a * clamp(stateT / 12, 0, 1)})`;
  ctx.fillRect(0, 0, W, H);
}
function panelIn(){ return REDUCED ? 1 : easeOutBack(clamp(stateT / 18, 0, 1)); }
// passe 2 (lot D) : la pause s'ouvre 50 fois par partie : le carnet arrive en 6 images, fondu + 8 px vers le bas,
// sans rebond ni changement de taille. Les écrans rares (game over, résultats, victoire) gardent leur « pop ».
const PANEL_QUICK = 6;
function panelAlpha(b){ return clamp(stateT / (b.kind === 'carnet' ? PANEL_QUICK : 10), 0, 1); }
// v63 (menus) : chaque écran a son matériau (avant : le même rectangle violet nuit à coins de 20 px partout).
//   carnet = pause (papier sombre, spirale, lignes) · pierre = game over (dalle fissurée, braises, un peu penchée)
//   bois   = fin de chapitre (planches clouées, ficelle dorée en haut) · or = victoire (aplat doré, ficelle aux olives)
// Coins de 6 à 8 px, ombres dures (sans flou), séparations par filets de 1 px. panelContent reprend la même transformation.
const PANEL_TILT = {pierre:-0.022};
// les fissures de la dalle du game over : x, y à la suite (négatif = compté depuis le bord droit / bas)
const CRACKS = [{lw:2, p:[-46, 0, -58, 22, -50, 34, -70, 58, -66, 72]}, {lw:1.6, p:[0, -58, 16, -50, 24, -36, 44, -30]}];
function panelBox(w, h, accent, y0, kind = 'carnet'){
  const x = W / 2 - w / 2, y = y0 === undefined ? H / 2 - h / 2 + 10 : y0;
  const b = {x, y, w, h, kind, tilt:PANEL_TILT[kind] || 0};
  ctx.globalAlpha = panelAlpha(b);
  panelXf(b);
  panelSkin(b, accent);
  return b;
}
function panelXf(b){
  if(b.kind === 'carnet'){   // pause : 8 px vers le bas, sans dépassement
    if(!REDUCED) ctx.translate(0, -8 * (1 - easeOutCubic(clamp(stateT / PANEL_QUICK, 0, 1))));
    return;
  }
  const s = 0.88 + 0.12 * panelIn();
  ctx.translate(W / 2, b.y + b.h / 2); ctx.scale(s, s); if(b.tilt) ctx.rotate(b.tilt); ctx.translate(-W / 2, -(b.y + b.h / 2));
}
function panelContent(b){
  ctx.globalAlpha = panelAlpha(b);
  panelXf(b);
}
function panelSkin(b, accent){
  const {x, y, w, h, kind} = b;
  // v0.10.01 (fluidité) : panneau penché et posé (game over) : cuit penché. Tourner une grande image à chaque image
  // coûtait plus que tout le reste de l'écran sans carte graphique
  if(b.tilt && stateT >= 18){
    ctx.save(); ctx.translate(W / 2, y + h / 2); ctx.rotate(-b.tilt); ctx.translate(-W / 2, -(y + h / 2));
    cachedSkin('panneauPenche', `${kind}|${w}|${h}|${accent}`, x - 4, y - 6, w + 8, h + 12, 14, () => { ctx.translate(W / 2, y + h / 2); ctx.rotate(b.tilt); ctx.translate(-W / 2, -(y + h / 2)); panelSkinDraw(b, accent); });
    ctx.restore();
  } else
  // le décor du panneau est mis en cache ; v63 (perf) : le reflet de la ficelle dorée (bois) est dessiné par-dessus à
  // chaque image (avant, il changeait la clé du cache : tout le panneau repeint 14 images sur 50)
  cachedSkin('panneau', `${kind}|${w}|${h}|${accent}`, x, y, w, h, 14, () => { FIC_GLINT = false; try{ panelSkinDraw(b, accent); } finally { FIC_GLINT = true; } });
  if(kind === 'bois') ficelleGlint(W / 2, y + 1, w - 60, 8);
  if(kind === 'pierre'){   // les braises scintillent : dessinées à chaque image, par-dessus
    const ga = ctx.globalAlpha;
    for(let k = 0; k < 18; k++){
      const ex = x + 8 + hash(k * 11 + 1) * (w - 16), ey = y + h - 4 - hash(k * 5 + 2) * 9, fl = REDUCED ? 1 : 0.55 + 0.45 * Math.sin(frame * (0.05 + hash(k) * 0.08) + k * 1.7);
      ctx.globalAlpha = ga * fl;
      ctx.fillStyle = k % 3 === 0 ? PAL.jaune : k % 3 === 1 ? '#ff8a3c' : PAL.tomate;
      ctx.fillRect(ex, ey, 2 + hash(k * 3) * 2.5, 2 + hash(k * 3) * 2.5);
    }
    ctx.globalAlpha = ga;
  }
}
function panelSkinDraw(b, accent){
  const {x, y, w, h, kind} = b;
  if(kind === 'carnet'){
    hardShadow(x, y, w, h, 6, 7);
    // les pages du dessous dépassent un peu, chacune dans l'ombre de celle d'avant
    for(const [d, c] of [[4.5, '#171029'], [2.4, '#2c2249']]){ rr(x + d * 0.4, y + d, w, h, 6); ctx.fillStyle = c; ctx.fill(); }
    ctx.save(); rr(x, y, w, h, 6); ctx.clip();
    const g = ctx.createRadialGradient(x + w * 0.62, y - 30, 20, x + w * 0.62, y - 30, h * 1.35);   // la lampe, en haut à droite
    g.addColorStop(0, '#473668'); g.addColorStop(0.45, '#2a2048'); g.addColorStop(1, '#1b1433'); ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    for(let k = 0; k < 90; k++){ ctx.fillStyle = k % 2 ? 'rgba(243,234,214,0.035)' : 'rgba(11,7,22,0.12)'; ctx.fillRect(x + hash(k * 3 + 1) * w, y + hash(k * 7 + 2) * h, 1 + hash(k) * 5, 0.8); }   // le grain du papier
    ctx.fillStyle = 'rgba(243,234,214,0.08)';   // les lignes du carnet (filets de 1 px)
    for(let ly = y + 92; ly < y + h - 14; ly += 25) ctx.fillRect(x + 18, ly, w - 36, 1);
    ctx.fillStyle = 'rgba(11,7,22,0.3)'; ctx.fillRect(x, y + 13, w, 5);   // la spirale jette son ombre sur la page
    // le coin du bas à droite se soulève
    ctx.fillStyle = '#120c24'; ctx.beginPath(); ctx.moveTo(x + w - 25, y + h); ctx.lineTo(x + w, y + h - 25); ctx.lineTo(x + w, y + h); ctx.fill();
    ctx.restore();
    ctx.fillStyle = 'rgba(11,7,22,0.4)'; ctx.beginPath(); ctx.moveTo(x + w - 27, y + h); ctx.quadraticCurveTo(x + w - 24, y + h - 20, x + w, y + h - 27); ctx.lineTo(x + w - 23, y + h - 25); ctx.fill();
    const cg = ctx.createLinearGradient(x + w - 22, y + h - 22, x + w - 8, y + h - 8); cg.addColorStop(0, '#6a5890'); cg.addColorStop(1, '#3a2d5e');
    ctx.fillStyle = cg; ctx.beginPath(); ctx.moveTo(x + w - 23, y + h - 1); ctx.quadraticCurveTo(x + w - 23, y + h - 19, x + w - 20, y + h - 20); ctx.quadraticCurveTo(x + w - 14, y + h - 22, x + w - 1, y + h - 23); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(243,234,214,0.2)'; ctx.fillRect(x + 6, y + 0.8, w - 12, 1.2);
    for(let sx = x + 26; sx < x + w - 16; sx += 22){   // la spirale : trou, anneau de métal, reflet
      ctx.fillStyle = PAL.ombre; ctx.beginPath(); ctx.arc(sx, y + 11, 3, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(11,7,22,0.45)'; rr(sx - 3.4, y - 3, 4, 16, 2); ctx.fill();
      rr(sx - 2, y - 6, 4, 18, 2); ctx.fillStyle = '#77708f'; ctx.fill();
      ctx.fillStyle = '#a9a2bf'; ctx.fillRect(sx - 0.8, y - 5, 1.8, 14); ctx.fillStyle = '#f3ead6'; ctx.fillRect(sx - 0.2, y - 4.4, 1, 6);
    }
  } else if(kind === 'pierre'){
    hardShadow(x, y, w, h, 7, 6);
    ctx.save(); rr(x, y, w, h, 7); ctx.clip();
    // la pierre : froide en haut, rougie en bas par les braises qui l'éclairent
    { const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#454052'); g.addColorStop(0.5, '#322d3b'); g.addColorStop(0.78, '#3a2830'); g.addColorStop(1, '#7a3420'); ctx.fillStyle = g; ctx.fillRect(x, y, w, h); }
    for(let k = 0; k < 150; k++){   // les éclats de taille : un creux d'ombre, son bord éclairé
      const px = x + hash(k * 3 + 1) * w, py = y + 12 + hash(k * 7 + 2) * (h - 30), l = 2 + hash(k * 5) * 7;
      ctx.fillStyle = 'rgba(16,12,24,0.2)'; ctx.fillRect(px, py, l, 1.2); ctx.fillStyle = py > y + h * 0.6 ? 'rgba(255,150,90,0.10)' : 'rgba(210,200,235,0.08)'; ctx.fillRect(px, py + (py > y + h * 0.6 ? -1 : 1.2), l, 0.9);
    }
    ctx.fillStyle = '#5a5468'; ctx.fillRect(x, y, w, 7); ctx.fillStyle = '#7a7390'; ctx.fillRect(x, y, w, 1.8); ctx.fillStyle = 'rgba(16,12,24,0.45)'; ctx.fillRect(x, y + 7, w, 1.6);   // l'arête du haut, taillée en biseau
    ctx.fillStyle = '#4a1a12'; ctx.fillRect(x, y + h - 14, w, 14);   // le lit de braises au pied de la dalle (les braises : panelSkin)
    ctx.fillStyle = '#ff9a5a'; ctx.globalAlpha = 0.55; ctx.fillRect(x, y + h - 15.4, w, 1.4); ctx.globalAlpha = 1;
    for(let k = 0; k < 34; k++){ ctx.fillStyle = k % 3 ? '#6e2814' : '#2a0f0e'; ctx.beginPath(); ctx.ellipse(x + (k + hash(k)) * w / 34, y + h - 3 - hash(k * 3) * 7, 5 + hash(k * 5) * 5, 3.4, 0, 0, TAU); ctx.fill(); }
    // deux fissures (dessinées une fois pour toutes : mêmes points à chaque image)
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for(const c of CRACKS) for(const [dx, dy, col, lw] of [[0, 0, '#1a171f', c.lw], [1.2, 1, 'rgba(255,255,255,0.07)', 1]]){
      ctx.beginPath();
      for(let i = 0; i < c.p.length; i += 2){ const px = x + (c.p[i] < 0 ? w + c.p[i] : c.p[i]) + dx, py = y + (c.p[i + 1] < 0 ? h + c.p[i + 1] : c.p[i + 1]) + dy; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
      ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.stroke();
    }
    ctx.restore();
    rr(x, y, w, h, 7); ctx.strokeStyle = '#1d1a22'; ctx.lineWidth = 2; ctx.stroke();
  } else if(kind === 'bois'){
    hardShadow(x, y, w, h, 7, 7);
    ctx.save(); rr(x, y, w, h, 7); ctx.clip();
    bois(x, y, w, h, 0, x + w / 2, y - 24, 11);
    ctx.fillStyle = 'rgba(11,5,16,0.34)'; rr(x + 32, y + 1, w - 62, 7.5, 3.75); ctx.fill();   // l'ombre de la ficelle dorée sur les planches
    for(const yy of [y + 88, y + h - 36]){   /* deux joints : sous le titre, au-dessus de la touche */ ctx.fillStyle = 'rgba(11,5,10,0.3)'; ctx.fillRect(x, yy - 2.5, w, 2.5); ctx.fillStyle = PAL.fente; ctx.fillRect(x, yy, w, 1.8); ctx.fillStyle = 'rgba(255,214,160,0.18)'; ctx.fillRect(x, yy + 1.8, w, 1); }
    arete(x, y, w, h, 7);
    ctx.restore();
    rr(x, y, w, h, 7); ctx.strokeStyle = PAL.boisFonce; ctx.lineWidth = 2.5; ctx.stroke();
    for(const [nx, ny] of [[x + 12, y + 14], [x + w - 12, y + 14], [x + 12, y + h - 12], [x + w - 12, y + h - 12]]){   // les clous
      clou(nx, ny, 2.8);
    }
    drawFicelle(W / 2, y + 1, w - 60, 0, false, 8, true);   // la ficelle dorée posée sur le haut du panneau
  } else if(kind === 'or'){
    hardShadow(x, y, w, h, 8, 6, PAL.croute);
    hardShadow(x, y + 6, w, h, 8, 3);
    ctx.save(); rr(x, y, w, h, 8); ctx.clip();
    // une plaque de laiton : la lampe la frappe en haut, le métal brossé file de gauche à droite
    { const g = ctx.createLinearGradient(x, y, x + w * 0.35, y + h); g.addColorStop(0, '#f8d184'); g.addColorStop(0.4, '#ecb556'); g.addColorStop(1, '#d1913a'); ctx.fillStyle = g; ctx.fillRect(x, y, w, h); }
    for(let k = 0; k < 120; k++){ ctx.fillStyle = k % 2 ? 'rgba(255,246,214,0.13)' : 'rgba(122,74,18,0.07)'; ctx.fillRect(x + (hash(k * 3) - 0.2) * w, y + hash(k * 7 + 1) * h, 40 + hash(k) * 120, 0.8); }
    ctx.fillStyle = 'rgba(122,74,18,0.35)'; rr(x + 32, y + 1.5, w - 62, 8, 4); ctx.fill();   // l'ombre de la ficelle
    arete(x, y, w, h, 8, 'rgba(255,250,226,0.8)', 'rgba(122,74,18,0.5)');
    ctx.restore();
    // le filet gravé : un trait d'ombre, son reflet juste dessous
    rr(x + 7.8, y + 12.9, w - 14, h - 19, 4); ctx.strokeStyle = 'rgba(255,246,214,0.6)'; ctx.lineWidth = 1; ctx.stroke();
    rr(x + 7, y + 12, w - 14, h - 19, 4); ctx.strokeStyle = 'rgba(122,74,18,0.7)'; ctx.lineWidth = 1; ctx.stroke();
    rr(x, y, w, h, 8); ctx.strokeStyle = '#7a4a12'; ctx.lineWidth = 2; ctx.stroke();
    drawFicelle(W / 2, y + 1, w - 60, 0, false, 9);   // la ficelle aux olives retrouvée, posée sur le haut
  }
}
const counted = (v, delay) => v * easeOutCubic(clamp((stateT - delay) / 40, 0, 1));

let pauseBtns = [];   // les lignes de la pause sont aussi des boutons : un clic fait comme la touche
// v0.10.01 : la pause en catégories. Page principale ('') : reprendre, recommencer, réglages, menu ; « Recommencer » et
// « Réglages » s'ouvrent dans le même carnet. PAD.sel = la ligne choisie, au clavier (▲ ▼ ◀ ▶) comme à la manette.
// Les lettres d'avant marchent toujours depuis la page principale (C : le chapitre, T : les touches, M : le son).
const PAUSE = {page:'', kb:false, drag:null};
const PAUSE_NOM = {'':'Pause', recommencer:'Recommencer', reglages:'Réglages'};
function pauseGo(page, touche){
  PAUSE.page = page; PAUSE.drag = null; PAUSE.kb = false;
  PAD.sel = touche ? Math.max(0, pauseRows().findIndex(r => r.k === touche)) : 0;
  if(page || touche) PAUSE.kb = true;
}
function pauseBack(){ const k = {recommencer:'r', reglages:'s'}[PAUSE.page]; SFX.menu(); pauseGo('', k); }
function pauseRows(){
  const reprendre = {k:'p', label:'Reprendre', act:() => setState('play')};
  const son = {k:'m', label:muted ? 'Activer le son' : 'Couper le son', act:() => setMuted(!muted)};
  if(finaleT > 0) return [reprendre, son];   // v63 : pendant la scène de fin, ni recommencer ni quitter
  const retour = {k:'échap', label:'Retour', act:pauseBack};
  if(PAUSE.page === 'recommencer') return [{k:'r', label:'La salle', act:pauseRestartRoom}, {k:'c', label:'Le chapitre', act:pauseRestart}, retour];
  if(PAUSE.page === 'reglages') return [{slider:VOL_SON}, {slider:VOL_MUS}, {k:'t', label:PAD.on ? 'Changer les boutons' : 'Changer les touches', act:openPauseKeys}, son, retour];
  // boss : un seul choix ; dans un bonus, R relance tout le défi aussitôt et C la salle
  const again = room.boss ? [{k:'r', label:'Recommencer le combat', act:pauseRestart}]
    : isSpeedrun() ? [{k:'r', label:'Recommencer le défi', act:srRestart}, {k:'c', label:'Recommencer la salle', act:pauseRestartRoom}]
    : [{k:'r', label:'Recommencer', plus:true, act:() => { SFX.menu(); pauseGo('recommencer'); }}];
  return [reprendre, ...again, {k:'s', label:'Réglages', plus:true, act:() => { SFX.menu(); pauseGo('reglages'); }}, {k:'q', label:'Retour au menu', act:backToMenu}];
}
function pauseMove(d){ const n = pauseRows().length; PAD.sel = ((PAD.sel + d) % n + n) % n; PAUSE.kb = true; SFX.menu(); }
function pauseAdjust(d){ const r = pauseRows()[PAD.sel]; if(!r || !r.slider) return false; rowAdjust(r.slider, d); return true; }
// une touche du clavier pendant la pause ; vrai = c'est fait
function pauseKey(k, repeat){
  if(k === 'arrowup' || k === 'arrowdown'){ pauseMove(k === 'arrowup' ? -1 : 1); return true; }
  if(k === 'arrowleft' || k === 'arrowright') return pauseAdjust(k === 'arrowleft' ? -1 : 1);
  if(repeat) return true;
  if(k === ' ' || k === 'enter'){ const r = pauseRows()[PAD.sel]; if(r && r.act) r.act(); return true; }
  if(k === 'escape' && PAUSE.page){ pauseBack(); return true; }
  const r = pauseRows().find(q => q.k === k); if(r){ r.act(); return true; }
  return !!PAUSE.page && k === 'w';
}
const pauseSlide = (r, px) => { const v = Math.round(clamp((px - r.a) / (r.b - r.a), 0, 1) * r.slider.max); if(v !== r.slider.get()) r.slider.set(v); };
function pausePointer(x, y){
  const i = pauseBtns.findIndex(q => x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h), q = pauseBtns[i];
  if(!q){ if(!PAUSE.page) confirmAction(); return; }   // un clic à côté : reprendre, mais pas depuis les réglages
  if(q.slider){ PAD.sel = i; if(x >= q.a - 14 && x <= q.b + 14){ PAUSE.drag = q; pauseSlide(q, x); } } else q.act();
}
function drawPause(){
  overlayDim(0.55);
  ctx.save();
  const fin = finaleT > 0, rows = pauseRows(), pad = PAD.on, ps = clamp(PAD.sel, 0, rows.length - 1), regl = rows.some(r => r.slider);
  // v63 : à la manette, la ligne choisie est surlignée (pas de lettres : on valide avec A)
  const b = panelBox(320, 108 + rows.length * 25 + (pad ? 22 : 0), CH_ACCENT[chIndex], undefined, 'carnet');
  heading(PAUSE_NOM[fin ? '' : PAUSE.page], W / 2, b.y + 48, 32, PAL.creme);
  // passe 2 (lot D) : le nom du chapitre (comme sur les cartes), sans le score qui n'aide à rien ici
  txt(fin ? (steal ? 'Fin de la saison 1 : la suite arrive…' : 'La scène de fin continue après la pause') : `${chapter.name}, salle ${rIndex + 1}`, W / 2, b.y + 70, 12.5, PAL.texte2, 500);
  pauseBtns = [];
  const x0 = b.x + (regl ? 44 : 78);   // les curseurs prennent plus de place
  // ligne sous la souris : calculée une seule fois (appeler uiSelAge ligne par ligne la remettait à zéro à chaque image : la ligne tremblait)
  const hovI = pad ? -1 : rows.findIndex((_, i) => { const ry = b.y + 104 + i * 25; return menu.mx >= x0 - 12 && menu.mx <= b.x + b.w - 20 && menu.my >= ry - 15 && menu.my <= ry + 9; });
  const hovAge = uiSelAge('pauseHover', hovI);
  rows.forEach((r, i) => {
    const ry = b.y + 104 + i * 25;
    // passe 2 (lot D) : les lignes sont posées d'emblée (plus de cascade à chaque pause) ; celle sous la souris se décale un peu
    // v63 (menus) : ligne choisie (souris, clavier ou manette) = texte jaune + flèche jaune dans la marge du carnet, sans pastille
    const hov = i === hovI, on = hov || ((pad || PAUSE.kb && hovI < 0) && i === ps), col = on ? PAL.jaune : pad ? PAL.texte2 : PAL.creme;
    ctx.save();
    if(on) rowMarker(pad && i > 0 && !regl ? x0 + 18 : x0 - 12, ry - 4, 0.85);   // à la manette, les lignes sans bouton : la flèche juste avant le texte
    if(r.slider){
      const a = b.x + 188, e = b.x + 258;
      txt(r.slider.label, x0, ry, 13, col, 600, 'left');
      drawSlider(r.slider, a, e, ry - 4);
      txt(r.slider.fmt(r.slider.get()), b.x + b.w - 20, ry, 12.5, PAL.creme, 600, 'right');
      pauseBtns.push({x:x0 - 12, y:ry - 15, w:b.x + b.w - 8 - x0, h:24, slider:r.slider, a, b:e});
    } else {
      if(hov) ctx.translate(3 * uiBoing(hovAge, 0.3), 0);
      const kw = pad ? (i === 0 && !PAUSE.page ? keycap(padCap('pause'), x0, ry) : regl ? -10 : 19) : keycap(r.k === 'échap' ? 'Échap' : r.k.toUpperCase(), x0, ry);
      const lx = x0 + (pad ? kw : Math.max(kw, 21)) + 10;
      txt(r.label, lx, ry, 13, col, 600, 'left');
      if(r.plus){ ctx.font = `600 13px ${FU}`; chevronRight(lx + ctx.measureText(r.label).width + 12, ry - 4, col); }
      pauseBtns.push({x:x0 - 12, y:ry - 15, w:b.x + b.w - 34 - x0, h:24, act:r.act});
    }
    ctx.restore();
  });
  if(pad) promptLine([{key:'▲'}, {key:'▼'}, {text:'choisir'}, {gap:8}, ...(rows[ps].slider ? [{key:'◀'}, {key:'▶'}, {text:'régler'}] : [{key:'@a'}, {text:'valider'}]), {gap:8}, {key:'@b'}, {text:PAUSE.page ? 'retour' : 'reprendre'}], b.y + 104 + rows.length * 25 + 8, PAL.texte2);
  ctx.restore();
}

function drawGameOver(){
  overlayDim(0.62);
  ctx.save();
  const b = panelBox(330, 210, '#ff4d6d', H / 2 - 92, 'pierre');
  ctx.restore();
  ctx.save();
  panelContent(b);
  drawHero(uiHero, W / 2, b.y + 4 + Math.sin(frame * 0.04) * 1.5, 1.8, {});
  heading('Game over', W / 2, b.y + 72, 34, PAL.tomateClair);
  // v0.10 : le nom du chapitre, comme dans la pause et sur les cartes
  txt(`XELIAX est tombé dans « ${chapter.name} », salle ${rIndex + 1}`, W / 2, b.y + 94, 12.5, PAL.texte2, 500);
  const again = room.boss ? (boss && boss.mode === 'ascent' && currentPhase() === 'escape' ? 'reprendre la fuite' : 'recommencer le combat') : chapter.bonus ? 'recommencer la salle' : 'recommencer le chapitre';
  promptLine([{key:'Espace'}, {text:again}], b.y + 134, PAL.creme); promptLine([{key:'Q'}, {text:'menu'}], b.y + 162, PAL.texte2);
  ctx.restore();
}

function drawChapterClear(){
  if(clearInfo && clearInfo.teaser){ drawTeaser(); return; }
  overlayDim(0.6);
  if(!clearInfo) return;
  haloOr(W / 2 - 175, H / 2 - 104, 350, 238);
  ctx.save();
  const b = panelBox(350, 238, CH_ACCENT[chIndex], H / 2 - 104, 'bois');
  ctx.restore();
  ctx.save();
  panelContent(b);
  drawHero(uiHero, W / 2, b.y + 2 - Math.abs(Math.sin(frame * 0.16)) * 10, 1.8, {});
  // passe 2 (lot D) : titre crème à l'ombre dure (plus de lilas néon sur le bois) ; la couleur du chapitre passe sur
  // l'onglet qui porte son nom, et sur les confettis du tampon
  drawClearStamp(clearInfo.bonus ? 'Défi final réussi !' : `Chapitre ${chNum(chIndex)} terminé`, W / 2, b.y + 50, CH_ACCENT[chIndex]);
  if(clearInfo.bonus) txt(!clearInfo.fast ? 'Trop lent pour la ficelle : R pour retenter.' : clearInfo.newSkins ? 'La ficelle dorée est à toi : la couleur Cristal est débloquée.' : 'La ficelle dorée est à toi.', W / 2, b.y + 74, 12.5, PAL.boisTexte, 500);
  else { ctx.font = `700 12px ${FU}`; cartTab(chapter.name, W / 2 - (ctx.measureText(chapter.name).width + 18) / 2, b.y + 60, CH_ACCENT[chIndex]); }
  const rows = [
    [!clearInfo.bonus && chapter.starTime ? `Temps < ${tempsCourt(chapter.starTime)}` : 'Temps', fmt(counted(clearInfo.time, 10)), clearInfo.newBest && stateT > 50 ? 'Record' : ''],
    clearInfo.bonus ? ['Médaille', stateT > 40 ? (clearInfo.medal ? clearInfo.medal[0].toUpperCase() + clearInfo.medal.slice(1) : 'aucune') : '', '']
      : ['Pièces', `${Math.round(counted(clearInfo.coins, 20))} sur ${clearInfo.total}`, clearInfo.coins === clearInfo.total && stateT > 60 ? 'Toutes les pièces' : ''],
    [clearInfo.bonus ? 'Ficelle dorée' : 'Gemme secrète', stateT > 40 ? (clearInfo.bonus ? (clearInfo.fast ? 'gagnée' : 'trop lent') : clearInfo.gem ? 'trouvée' : 'manquée') : '', ''],
    clearInfo.bonus ? ['À battre', chapter.parTime ? fmt(chapter.parTime) : '', ''] : chapter.season === 2 ? ['Pouvoirs', stateT > 45 ? ['gravité', hasWall && 'murs', hasDash && 'dash'].filter(Boolean).join(', ') : '', ''] : ['Recette', stateT > 45 ? recipeShort() : '', ''],
    ['Score', String(Math.round(counted(score, 30))), ''],
  ];
  rows.forEach(([k, v, tag], i) => {
    const ry = b.y + 109 + i * 20;
    ctx.save(); uiSlideIn(uiInState(i, 8, 4, 12), 0, 8);   // v63 : les lignes montent l'une après l'autre
    txt(k, b.x + 58, ry, 12.5, PAL.boisTexte, 500, 'left');
    txt(v, b.x + b.w - 58, ry, 13.5, PAL.creme, 700, 'right');
    if(i < 3 && !clearInfo.bonus) drawClearStar(i, b.x + b.w - 36, ry - 4.5);   // v0.10.01 : une étoile par réussite, au bout de sa ligne
    if(i === 1 && clearInfo.medal && v){ ctx.font = `700 13.5px ${FU}`; const mw = ctx.measureText(v).width; ctx.save(); ctx.translate(b.x + b.w - 58 - mw - 14, ry - 7.5); ctx.scale(0.85, 0.85); srMedalIcon(0, 0, SR_MEDAL_COL[clearInfo.medal]); ctx.restore(); }   // la médaille dessinée à côté de son nom
    if(tag){ ctx.font = `700 10px ${FU}`; const tw = ctx.measureText(tag).width + 12; uiTagPop(tag, b.x + b.w - 58 - 112 - tw / 2, ry - 3.5); hardShadow(b.x + b.w - 58 - 112 - tw, ry - 11, tw, 15, 3, 2, PAL.croute); rr(b.x + b.w - 58 - 112 - tw, ry - 11, tw, 15, 3); ctx.fillStyle = PAL.jaune; ctx.fill(); txt(tag, b.x + b.w - 58 - 112 - tw / 2, ry, 10, PAL.encre, 700); }
    ctx.restore();
  });
  const nextTxt = clearInfo.bonus ? 'retour au menu' : demoOn() && !isUnlocked(chIndex + 1) ? 'fin de la démo' : 'chapitre suivant';
  // fin de la démo : un bouton pour donner son avis (page GitHub des retours, comme les amis l'ont fait)
  // passe 2 (lot D) : il est posé dans la bande du bas du panneau, à droite de « Espace », qui ne clignote plus
  feedbackBtn = null;
  const fbOn = demoOn() && !clearInfo.bonus && !isUnlocked(chIndex + 1) && stateT >= 45;
  if(stateT >= 45){
    let shift = 0, fb = null;
    if(fbOn){
      const cap = PAD.on ? '@y' : 'A', label = 'Donne ton avis';
      ctx.font = `700 12.5px ${FU}`;
      const lw = ctx.measureText(label).width, cw = capW(cap), bw = cw + lw + 28, bh = 23;   // (capW change la police : le texte est mesuré avant)
      ctx.font = `500 12.5px ${FU}`;
      const pw = capW(capKey('Espace')) + 6 + ctx.measureText(nextTxt).width, gap = 16;
      shift = -(bw + gap) / 2;   // la ligne « Espace » glisse à gauche, le bouton prend la droite
      fb = {x:W / 2 + shift + pw / 2 + gap, y:b.y + b.h - 31, w:bw, h:bh, cap, cw, label};
    }
    ctx.save(); ctx.translate(shift, 0);
    promptLine([{key:'Espace'}, {text:nextTxt}], b.y + b.h - 15, PAL.creme);
    ctx.restore();
    if(fb){
      const {x:bx, y:by, w:bw, h:bh} = fb;
      const hov = menu.mx >= bx && menu.mx <= bx + bw && menu.my >= by && menu.my <= by + bh;
      hardShadow(bx, by, bw, bh, 6, 3, PAL.croute);   // aplat mie dorée, coins 6, ombre dure ; le survol l'éclaire
      rr(bx, by, bw, bh, 6); ctx.fillStyle = hov ? PAL.mieClair : PAL.mie; ctx.fill();
      ctx.strokeStyle = PAL.croute; ctx.lineWidth = 1.5; ctx.stroke();
      keycap(fb.cap, bx + 10, by + 16);
      txt(fb.label, bx + 10 + fb.cw + 8, by + 16, 12.5, PAL.encre, 700, 'left');
      feedbackBtn = {x:bx, y:by, w:bw, h:bh};
    }
  }
  ctx.restore();
}
// v62 : le titre de fin de chapitre se pose comme un tampon (1,6 → 1), puis un anneau et des confettis partent de lui.
// Tout est calculé d'après stateT (aucune particule ni tableau créé ici) ; animations réduites : le titre est posé d'emblée.
// v63 (menus) : confettis aux couleurs du jeu (miettes, olives, croûte, crème, indigo de XELIAX) plutôt que l'arc-en-ciel
// passe 2 (lot D) : le titre est crème à l'ombre dure (PAL.fente) ; col = couleur du chapitre, pour l'anneau (le seul
// anneau qui s'élargit du jeu) et un confetti sur trois
const STAMP_T = 12, STAMP_COLS = ['#ffd54a', '#f3ead6', '#a9bd52', '#e9b04f', '#7b56ff', '#c98a3a'];
function stampTitle(text, x, y){ heading(text, x + 2, y + 2, 27, PAL.fente, 'center', false); heading(text, x, y, 27, PAL.creme, 'center', false); }
function drawClearStamp(text, x, y, col){
  const t = REDUCED ? 99 : stateT + ALPHA;
  if(t < STAMP_T){
    const e = easeOutBack(clamp(t / STAMP_T, 0, 1)), s = 1.6 - 0.6 * e;
    ctx.save(); ctx.globalAlpha *= clamp(t / 4, 0, 1);
    ctx.translate(x, y - 9); ctx.scale(s, s); stampTitle(text, 0, 9);
    ctx.restore();
    return;
  }
  const u = t - STAMP_T;
  if(u < 22){   // l'anneau part de derrière le titre
    const k = u / 22;
    ctx.save(); ctx.globalAlpha *= 1 - k; ctx.strokeStyle = col; ctx.lineWidth = 3 * (1 - k) + 0.5;
    ctx.beginPath(); ctx.ellipse(x, y - 9, 120 + 70 * easeOutCubic(k), 24 + 26 * easeOutCubic(k), 0, 0, TAU); ctx.stroke();
    ctx.restore();
  }
  stampTitle(text, x, y);
  if(u > 70) return;
  ctx.save();
  for(let i = 0; i < 26; i++){
    const a = -Math.PI / 2 + (hash(i * 7 + 3) - 0.5) * 2.6, sp = 2.2 + hash(i * 13 + 1) * 3.4;
    const px = x + (hash(i * 5) - 0.5) * 120 + Math.cos(a) * sp * u * 1.6, py = y - 9 + Math.sin(a) * sp * u * 0.9 + 0.045 * u * u;
    ctx.globalAlpha = clamp((70 - u) / 25, 0, 1);
    ctx.fillStyle = i % 3 === 0 ? col : STAMP_COLS[i % 6];
    ctx.save(); ctx.translate(px, py); ctx.rotate(u * 0.15 * (hash(i) - 0.5) * 4 + i);
    ctx.fillRect(-1.5, -2.5, 3, 5); ctx.restore();
  }
  ctx.restore();
}
let feedbackBtn = null;
const FEEDBACK_URL = 'https://github.com/Xeliax9/aventure-specifique/issues/new?title=' + encodeURIComponent('Mon avis sur la démo')
  + '&body=' + encodeURIComponent('Version : ' + VERSION + '\n\nCe qui m\'a plu :\n\nCe qui ne va pas / bugs :\n\nIdées :\n');
function openFeedback(){ SFX.menu(); window.open(FEEDBACK_URL, '_blank', 'noopener'); }

// passe 2 (lot D) : une seule pluie de confettis (~3 s, d'après stateT) au lieu d'une pluie sans fin ; ensuite, de temps
// en temps, une miette se détache de la ficelle posée sur le panneau (winCrumbs). Animations réduites : ni l'une ni l'autre.
const WIN_RAIN = 180;
function drawWinRain(){
  const t = stateT + ALPHA;
  if(REDUCED || t > WIN_RAIN + 20) return;
  for(let i = 0; i < 60; i++){
    const k = t - hash(i * 3) * 50;   // chacun part un peu après les autres, depuis le haut de l'écran
    if(k <= 0) continue;
    const sp = 2.4 + hash(i * 7) * 1.8;
    const y = -10 - hash(i * 5) * 60 + k * sp;
    if(y > H + 10) continue;
    const x = hash(i * 11) * W + Math.sin(k * 0.05 + i) * 12;
    ctx.save(); ctx.translate(x, y); ctx.rotate(k * 0.05 * (hash(i) - 0.5) * 4);
    ctx.fillStyle = STAMP_COLS[i % STAMP_COLS.length]; ctx.fillRect(-2, -3, 4, 6);
    ctx.restore();
  }
}
const WIN_CRUMB = 80;   // une miette toutes les 80 images (~1,3 s)
function winCrumbs(b){
  const t = stateT + ALPHA - WIN_RAIN;
  if(REDUCED || t <= 0) return;
  const n = Math.floor(t / WIN_CRUMB), u = t - n * WIN_CRUMB;
  if(u > 40) return;
  const x = b.x + 40 + hash(n * 17 + 3) * (b.w - 80), y = b.y + 4 + 0.035 * u * u;
  ctx.save(); ctx.globalAlpha *= clamp((40 - u) / 14, 0, 1);
  ctx.translate(x, y); ctx.rotate(u * 0.08 * (hash(n) < 0.5 ? -1 : 1));
  ctx.fillStyle = n % 2 ? PAL.croute : PAL.olive; ctx.fillRect(-1.5, -1.5, 3, 3);   // une miette ou un éclat d'olive (lisibles sur l'or)
  ctx.restore();
}
function drawWin(){
  if(defiAnnonce()){ drawDefi(); return; }
  overlayDim(0.55);
  drawWinRain();
  if(!clearInfo) return;
  ctx.save();
  const b = panelBox(370, clearInfo.bonusNew ? 251 : 226, PAL.jaune, H / 2 - (clearInfo.bonusNew ? 90 : 78), 'or');   // v0.10 : moins haut, la ficelle que tient XELIAX ne sort plus de l'écran
  ctx.restore();
  ctx.save();
  panelContent(b);
  drawHero(uiHero, W / 2, b.y + 2 - Math.abs(Math.sin(frame * 0.16)) * 10, 1.6, {ficelle:true});
  const s2 = clearInfo.season === 2;
  // sur l'or : titre brun foncé avec un reflet crème net (gravé), textes à l'encre
  { const t = s2 ? 'Saison 2 terminée !' : 'Victoire !', sz = s2 ? 32 : 38; heading(t, W / 2 + 1, b.y + 63.5, sz, '#fff0c4', 'center', false); heading(t, W / 2, b.y + 62, sz, '#4a2306', 'center', false); }
  txt(s2 ? 'La pie a rendu la ficelle aux olives.' : 'XELIAX a retrouvé la ficelle aux olives.', W / 2, b.y + 83, 13, '#5a3510', 600);
  const rows = [
    // v1.0.1 : le temps du chapitre et son étoile (starTime), comme à la fin des autres chapitres
    [chapter.starTime ? `${chapter.name} < ${tempsCourt(chapter.starTime)}` : chapter.name, fmt(counted(clearInfo.time, 10))],
    ['Toute la saison', runFromStart ? (clearInfo.runBest ? `${fmt(elapsed)}, record` : `${fmt(elapsed)} (record ${fmt(s2 ? save.bestRun2 : save.bestRun)})`) : 'compté depuis le chapitre 1'],
    ['Gemmes', `${gemsOf(s2 ? 2 : 1)} sur 4`],
    s2 ? ['Pouvoirs', 'gravité, murs, dash'] : ['Recette', recipeShort()],
    ['Score', String(Math.round(counted(score, 30)))],
  ];
  rows.forEach(([k, v], i) => {
    const ry = b.y + 109 + i * 20;
    ctx.save(); uiSlideIn(uiInState(i, 10, 4, 12), 0, 8);   // v63 : les lignes montent l'une après l'autre
    if(i > 0){ ctx.fillStyle = 'rgba(122,74,18,0.3)'; ctx.fillRect(b.x + 52, ry - 15, b.w - 104, 1); }   // filets de 1 px
    txt(k, b.x + 52, ry, 12.5, '#5a3510', 600, 'left');
    txt(v, b.x + b.w - 52, ry, 13, PAL.encre, 700, 'right');
    if(i === 0) drawClearStar(0, b.x + b.w - 34, ry - 4.5);
    ctx.restore();
  });
  if(clearInfo.bonusNew && stateT > 60){
    ctx.save(); ctx.globalAlpha = clamp((stateT - 60) / 20, 0, 1);
    ctx.fillStyle = PAL.croute; star(b.x + 43, b.y + 207.5, 6, -Math.PI / 2);
    txt('Tes amis te préparent un défi final…', b.x + 54, b.y + 212, 12, '#5a3510', 700, 'left');
    ctx.restore();
  }
  if(stateT >= 45) promptLine([{key:'Espace'}, {text:s2 && !demoOn() ? 'continuer' : 'retour au menu'}], b.y + b.h - 14, PAL.encre);
  winCrumbs(b);
  ctx.restore();
}

// the iris: a circle closes on XELIAX, then opens on the next room
function drawIris(){
  if(fade <= 0) return;
  const e = easeInOutCubic(clamp(fade, 0, 1));
  const r = (1 - e) * 760;
  let cx = W / 2, cy = H / 2;
  // v62 : en sortie de salle (XELIAX entre dans la porte), l'iris se ferme sur la porte
  if(state === 'play' && room && fadeDir > 0 && exitT > 0 && door && camZoom.z === 1){ cx = clamp(door.x + door.w / 2 - viewX, 0, W); cy = clamp(door.y + door.h / 2 + (door.ceil ? -4 : 4) - viewY, 0, H); }
  else if(state === 'play' && room && !player.dead){ cx = clamp(ix(player) + player.w / 2 - viewX, 0, W); cy = clamp(iy(player) + player.h / 2 - viewY - 4, 0, H); }
  ctx.fillStyle = '#0d0820';
  ctx.beginPath(); ctx.rect(0, 0, W, H);
  if(r > 0.5) ctx.arc(cx, cy, r, 0, TAU, true);
  ctx.fill('evenodd');
  if(r > 0.5 && r < 200){ ctx.strokeStyle = irisColor(); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.stroke(); }
}
// v62 : le liseré de l'iris prend la couleur du chapitre (chaîne gardée en cache, pas recréée à chaque image)
let IRIS_CH = -2, IRIS_COL = 'rgba(123,86,255,0.6)';
function irisColor(){
  const ci = state === 'title' ? -1 : chIndex;
  if(ci !== IRIS_CH){ IRIS_CH = ci; IRIS_COL = ci >= 0 && CH_ACCENT[ci] ? rgba(CH_ACCENT[ci], 0.7) : 'rgba(123,86,255,0.6)'; }
  return IRIS_COL;
}

